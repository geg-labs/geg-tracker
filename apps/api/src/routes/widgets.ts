/**
 * Widgets do Android (ARCHITECTURE.md, ADR 28): o resumo pronto para desenhar e o toque que registra direto da tela
 * inicial. Tudo sai de `widgetSummary` (domínio); nenhum progresso é gravado.
 */
import { addDays, logicalDay, widgetSummary, type WidgetFacts } from '@geg/domain';
import { WidgetTap } from '@geg/schemas';
import { and, eq, gte, inArray, isNotNull, isNull, or } from 'drizzle-orm';
import { Hono, type Context } from 'hono';
import { requireAuth } from '../auth/middleware';
import { getDb, type Db } from '../db/client';
import {
  categories,
  entries,
  goalItems,
  goals,
  taskOccurrences,
  tasks,
  trackers,
  trackerTargets,
} from '../db/schema';
import type { AppBindings } from '../env';
import { ApiError, body, runBatch, type Statement } from '../http';
import { requestStatus } from '../tasks/apply';
import { PENDING, Workset } from '../tasks/workset';
import { ctxOf, markStatements, seriesOf } from './tasks';

async function summary(c: Context<AppBindings>) {
  const db = getDb(c.env.DB);
  const { userId: u, today, weekStart } = ctxOf(c);
  const { timezone, dayStart } = c.get('user');
  const month = `${today.slice(0, 7)}-01`;
  const week = addDays(today, -6);
  const [cs, ts, os, hs, gs, es, ms, is] = await db.batch([
    db.select().from(categories).where(eq(categories.userId, u)),
    db
      .select()
      .from(tasks)
      .where(
        and(
          eq(tasks.userId, u),
          isNull(tasks.deletedAt),
          isNull(tasks.archivedAt),
          or(
            inArray(tasks.status, [...PENDING]),
            gte(tasks.completedDay, month),
            gte(tasks.cancelledDay, month),
          ),
        ),
      )
      .orderBy(tasks.createdAt, tasks.id),
    db.select().from(taskOccurrences).where(eq(taskOccurrences.userId, u)),
    db
      .select()
      .from(trackers)
      .where(and(eq(trackers.userId, u), isNull(trackers.deletedAt)))
      .orderBy(trackers.createdAt, trackers.id),
    db.select().from(trackerTargets).where(eq(trackerTargets.userId, u)),
    db
      .select()
      .from(entries)
      .where(
        and(
          eq(entries.userId, u),
          isNull(entries.deletedAt),
          isNotNull(entries.trackerId),
          gte(entries.day, week < month ? week : month),
        ),
      ),
    db
      .select()
      .from(goals)
      .where(
        and(
          eq(goals.userId, u),
          isNull(goals.deletedAt),
          eq(goals.periodType, 'month'),
          eq(goals.periodKey, today.slice(0, 7)),
        ),
      )
      .orderBy(goals.createdAt, goals.id),
    db
      .select()
      .from(goalItems)
      .where(and(eq(goalItems.userId, u), isNull(goalItems.removedAt)))
      .orderBy(goalItems.linkedAt, goalItems.id),
  ]);
  const s = widgetSummary({
    today,
    weekStart,
    tasks: ts as WidgetFacts['tasks'],
    occurrences: os.map((o) => ({ ...o, day: o.occurrenceDay })),
    trackers: hs.map((t) => ({
      ...t,
      valueType: t.valueType === 'boolean' ? 'boolean' : 'number',
      createdDay: logicalDay(t.createdAt, timezone, dayStart),
    })),
    targets: gs as WidgetFacts['targets'],
    entries: es as WidgetFacts['entries'],
    goals: ms,
    items: is,
  });
  const areas = new Map(cs.map((x) => [x.id, x]));
  /** A cor e o ícone da área; o hábito com ícone próprio fica com o dele. */
  const look = <T extends { categoryId: string | null; icon?: string | null }>({
    categoryId,
    ...x
  }: T) => {
    const a = categoryId ? areas.get(categoryId) : undefined;
    return { ...x, color: a?.color ?? 'default', icon: x.icon ?? a?.icon ?? 'folder' };
  };
  return {
    ...s,
    tasks: s.tasks.map(look),
    habits: s.habits.map(look),
    goals: s.goals.map(look),
    quantities: s.quantities.map(look),
  };
}

/** Hábito ou quantidade vivos, da própria pessoa. */
async function checkTracker(db: Db, userId: string, id: string): Promise<void> {
  const t = await db
    .select({ id: trackers.id })
    .from(trackers)
    .where(and(eq(trackers.userId, userId), eq(trackers.id, id), isNull(trackers.deletedAt)))
    .get();
  if (!t) throw new ApiError('not_found', 404);
}

export const widgetRoutes = new Hono<AppBindings>();
widgetRoutes.use('*', requireAuth);
widgetRoutes.onError((err, c) => {
  if (err instanceof ApiError) return c.json({ error: err.code }, err.status);
  throw err;
});

widgetRoutes.get('/', async (c) => c.json(await summary(c)));

/** Registra o toque e devolve o resumo novo. */
widgetRoutes.post('/tap', body(WidgetTap), async (c) => {
  const tap = c.req.valid('json');
  const db = getDb(c.env.DB);
  const ctx = ctxOf(c);
  // O widget ainda mostrava o dia anterior: não grava no dia errado, só atualiza.
  if (tap.day !== ctx.today) return c.json(await summary(c));
  if (tap.type === 'task') {
    if (tap.repeats) {
      await seriesOf(db, ctx.userId, [tap.id]);
      const status = tap.done ? 'done' : null;
      await runBatch(db, markStatements(db, ctx, { taskId: tap.id, day: tap.day, status }));
    } else {
      const ws = await Workset.load(db, ctx, [tap.id]);
      const t = ws.require(tap.id);
      if ((t.status === 'done') !== tap.done) requestStatus(ws, t, tap.done ? 'done' : 'todo');
      await runBatch(db, ws.statements(db));
    }
    return c.json(await summary(c));
  }
  await checkTracker(db, ctx.userId, tap.id);
  const ofDay = and(
    eq(entries.userId, ctx.userId),
    eq(entries.trackerId, tap.id),
    eq(entries.day, tap.day),
    isNull(entries.deletedAt),
  );
  const drop = { deletedAt: ctx.now, updatedAt: ctx.now };
  const stmts: Statement[] =
    tap.type === 'clear'
      ? [db.update(entries).set(drop).where(ofDay)]
      : [
          // Um dia pulado deixa de ser.
          db
            .update(entries)
            .set(drop)
            .where(and(ofDay, eq(entries.state, 'skipped'))),
          db
            .insert(entries)
            .values({
              id: tap.entryId,
              userId: ctx.userId,
              trackerId: tap.id,
              day: tap.day,
              state: 'value',
              value: tap.amount,
              createdAt: ctx.now,
              updatedAt: ctx.now,
            })
            .onConflictDoNothing({ target: entries.id }),
        ];
  await runBatch(db, stmts);
  return c.json(await summary(c));
});
