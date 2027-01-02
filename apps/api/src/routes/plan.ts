/**
 * Hábitos, objetivos e revisão. Uma leitura com tudo o que está vivo e uma gravação em lote de linhas
 * inteiras, idempotente pelo id. O progresso nunca é gravado: a tela deriva dos registros e das datas.
 */
import {
  PlanBatch,
  ReviewData,
  type EntryRow,
  type GoalItemRow,
  type GoalRow,
  type GoalStepRow,
  type LeisureRow,
  type PlanChangeRow,
  type PlanDto,
  type TargetRow,
  type TrackerRow,
} from '@geg/schemas';
import { and, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm';
import type { SQLiteColumn } from 'drizzle-orm/sqlite-core';
import { Hono } from 'hono';
import type { z } from 'zod';
import { requireAuth } from '../auth/middleware';
import { getDb, type Db } from '../db/client';
import {
  activityLog,
  categories,
  entries,
  goalItems,
  goals,
  goalSteps,
  leisureItems,
  periodReviews,
  tasks,
  trackers,
  trackerTargets,
} from '../db/schema';
import type { AppBindings } from '../env';
import { ApiError, body, chunks, runBatch, type Statement } from '../http';

type Rows = z.output<typeof PlanBatch>;

export const planRoutes = new Hono<AppBindings>();
planRoutes.use('*', requireAuth);
planRoutes.onError((err, c) => {
  if (err instanceof ApiError) return c.json({ error: err.code }, err.status);
  throw err;
});

planRoutes.get('/', async (c) => {
  const db = getDb(c.env.DB);
  const u = c.get('user').id;
  const [ts, gs, es, os, is, ss, rs, ls, ps] = await db.batch([
    db
      .select()
      .from(trackers)
      .where(and(eq(trackers.userId, u), isNull(trackers.deletedAt))),
    db.select().from(trackerTargets).where(eq(trackerTargets.userId, u)),
    db
      .select()
      .from(entries)
      .where(and(eq(entries.userId, u), isNull(entries.deletedAt), isNotNull(entries.trackerId)))
      .orderBy(entries.createdAt, entries.id),
    db
      .select()
      .from(goals)
      .where(and(eq(goals.userId, u), isNull(goals.deletedAt)))
      .orderBy(goals.createdAt, goals.id),
    db
      .select()
      .from(goalItems)
      .where(and(eq(goalItems.userId, u), isNull(goalItems.removedAt)))
      .orderBy(goalItems.linkedAt, goalItems.id),
    db
      .select()
      .from(goalSteps)
      .where(and(eq(goalSteps.userId, u), isNull(goalSteps.deletedAt)))
      .orderBy(goalSteps.sortOrder, goalSteps.id),
    db.select().from(periodReviews).where(eq(periodReviews.userId, u)),
    db
      .select()
      .from(leisureItems)
      .where(and(eq(leisureItems.userId, u), isNull(leisureItems.deletedAt)))
      .orderBy(leisureItems.createdAt, leisureItems.id),
    db
      .select({ taskId: activityLog.entityId, at: activityLog.at, changes: activityLog.changes })
      .from(activityLog)
      .where(
        and(
          eq(activityLog.userId, u),
          eq(activityLog.entity, 'task'),
          eq(activityLog.action, 'plan'),
        ),
      )
      .orderBy(activityLog.at, activityLog.id),
  ]);
  const dto: PlanDto = {
    trackers: ts.map((t): TrackerRow => ({
      id: t.id,
      categoryId: t.categoryId,
      name: t.name,
      unit: t.unit,
      valueType: t.valueType === 'boolean' ? 'boolean' : 'number',
      kind: t.kind,
      icon: t.icon,
      step: t.step,
      reminder: (t.reminder as TrackerRow['reminder']) ?? null,
      sortOrder: t.sortOrder,
      colorScale: (t.colorScale as TrackerRow['colorScale']) ?? null,
      createdAt: t.createdAt,
      archivedAt: t.archivedAt,
      deleted: false,
    })),
    targets: gs.map((t) => ({
      id: t.id,
      trackerId: t.trackerId,
      effectiveFrom: t.effectiveFrom,
      frequency: t.frequency as TargetRow['frequency'],
      dailyGoal: t.dailyGoal,
    })),
    entries: es.map((e): EntryRow => ({
      id: e.id,
      trackerId: e.trackerId!,
      day: e.day,
      state: e.state,
      value: e.value,
      createdAt: e.createdAt,
      deleted: false,
    })),
    goals: os.map((g): GoalRow => ({
      id: g.id,
      title: g.title,
      motivation: g.motivation,
      periodType: g.periodType,
      periodKey: g.periodKey,
      categoryId: g.categoryId,
      priority: g.priority as GoalRow['priority'],
      parentGoalId: g.parentGoalId,
      continuedFromId: g.continuedFromId,
      trackMode: g.trackMode,
      sortOrder: g.sortOrder,
      createdAt: g.createdAt,
      deleted: false,
    })),
    items: is.map((i): GoalItemRow => ({
      id: i.id,
      goalId: i.goalId,
      taskId: i.taskId,
      trackerId: i.trackerId,
      commitment: i.commitment,
      originalCommitment: i.originalCommitment,
      plan: i.plan,
      linkedAt: i.linkedAt,
      sortOrder: i.sortOrder,
      removed: false,
    })),
    steps: ss.map((s): GoalStepRow => ({
      id: s.id,
      goalId: s.goalId,
      title: s.title,
      sortOrder: s.sortOrder,
      doneDay: s.doneDay,
      month: s.month,
      amount: s.amount,
      initial: s.initial as GoalStepRow['initial'],
      dropped: s.dropped,
      settled: s.settled,
      categoryId: s.categoryId,
      monthGoalId: s.monthGoalId,
      deleted: false,
    })),
    leisure: ls.map((l): LeisureRow => ({
      id: l.id,
      name: l.name,
      icon: l.icon,
      minutes: l.minutes,
      once: l.once,
      lastDay: l.lastDay,
      createdAt: l.createdAt,
      deleted: false,
    })),
    planChanges: ps.map((p): PlanChangeRow => ({
      taskId: p.taskId,
      at: p.at,
      ...(p.changes as Pick<PlanChangeRow, 'from' | 'to'>),
    })),
    reviews: rs.map((r) => ({
      id: r.id,
      periodType: r.periodType,
      periodKey: r.periodKey,
      data: ReviewData.parse(r.draftData ?? {}),
    })),
  };
  return c.json(dto);
});

type Owned =
  | typeof trackers
  | typeof goals
  | typeof categories
  | typeof tasks
  | typeof goalItems
  | typeof goalSteps
  | typeof leisureItems
  | typeof entries;

/** Donos dos ids que já existem. */
async function owners(db: Db, table: Owned, ids: string[]): Promise<Map<string, string>> {
  const t = table as { id: SQLiteColumn; userId: SQLiteColumn };
  const out = new Map<string, string>();
  for (const part of chunks([...new Set(ids)])) {
    const rows = await db
      .select({ id: t.id, userId: t.userId })
      .from(table)
      .where(inArray(t.id, part));
    for (const r of rows) out.set(r.id as string, r.userId as string);
  }
  return out;
}

const some = (xs: (string | null)[]) => xs.filter((x): x is string => x != null);

/** Nenhuma linha é de outra pessoa, e tudo o que é citado existe (na base ou no próprio lote). */
async function check(db: Db, userId: string, b: Rows): Promise<void> {
  const own = async (table: Owned, writing: string[], cited: string[]) => {
    if (writing.length + cited.length === 0) return;
    const found = await owners(db, table, [...writing, ...cited]);
    if (writing.some((id) => found.has(id) && found.get(id) !== userId))
      throw new ApiError('id_conflict', 409);
    const here = new Set(writing);
    if (cited.some((id) => !here.has(id) && found.get(id) !== userId))
      throw new ApiError('invalid_reference', 409);
  };
  await Promise.all([
    own(
      categories,
      [],
      some([...b.trackers, ...b.goals, ...b.steps].map((x) => x.categoryId ?? null)),
    ),
    own(tasks, [], some(b.items.map((i) => i.taskId))),
    own(
      trackers,
      b.trackers.map((t) => t.id),
      some([
        ...b.targets.map((t) => t.trackerId),
        ...b.entries.map((e) => e.trackerId),
        ...b.items.map((i) => i.trackerId),
      ]),
    ),
    own(
      goals,
      b.goals.map((g) => g.id),
      some([
        ...b.goals.flatMap((g) => [g.parentGoalId, g.continuedFromId]),
        ...b.items.map((i) => i.goalId),
        ...b.steps.flatMap((s) => [s.goalId, s.monthGoalId ?? null]),
      ]),
    ),
    own(
      entries,
      b.entries.map((e) => e.id),
      [],
    ),
    own(
      goalItems,
      b.items.map((i) => i.id),
      [],
    ),
    own(
      goalSteps,
      b.steps.map((s) => s.id),
      [],
    ),
    own(
      leisureItems,
      b.leisure.map((l) => l.id),
      [],
    ),
  ]);
}

/** Um objetivo do mesmo lote vem depois de quem ele cita (chaves estrangeiras). */
function parentsFirst(gs: Rows['goals']): Rows['goals'] {
  const byId = new Map(gs.map((g) => [g.id, g]));
  const out = new Set<Rows['goals'][number]>();
  const path = new Set<string>();
  const put = (g: Rows['goals'][number]) => {
    if (out.has(g)) return;
    if (path.has(g.id)) throw new ApiError('invalid_reference', 409);
    path.add(g.id);
    for (const id of [g.parentGoalId, g.continuedFromId]) {
      const other = id ? byId.get(id) : undefined;
      if (other) put(other);
    }
    out.add(g);
  };
  gs.forEach(put);
  return [...out];
}

planRoutes.post('/batch', body(PlanBatch), async (c) => {
  const b = c.req.valid('json');
  const db = getDb(c.env.DB);
  const userId = c.get('user').id;
  await check(db, userId, b);
  const now = Date.now();
  const gone = (x: boolean) => (x ? now : null);
  const stmts: Statement[] = [];
  /** Insere ou atualiza; a condição do dono vale também na atualização. */
  for (const { deleted, createdAt, ...t } of b.trackers) {
    const set = { ...t, deletedAt: gone(deleted), updatedAt: now };
    stmts.push(
      db
        .insert(trackers)
        .values({ ...set, userId, createdAt })
        .onConflictDoUpdate({ target: trackers.id, set, setWhere: eq(trackers.userId, userId) }),
    );
  }
  for (const { deleted, createdAt, ...g } of parentsFirst(b.goals)) {
    const set = { ...g, deletedAt: gone(deleted), updatedAt: now };
    stmts.push(
      db
        .insert(goals)
        .values({ ...set, userId, createdAt })
        .onConflictDoUpdate({ target: goals.id, set, setWhere: eq(goals.userId, userId) }),
    );
  }
  for (const { id, ...t } of b.targets) {
    const set = { ...t, updatedAt: now };
    stmts.push(
      db
        .insert(trackerTargets)
        .values({ ...set, id, userId, createdAt: now })
        .onConflictDoUpdate({
          target: [trackerTargets.trackerId, trackerTargets.effectiveFrom],
          set,
          setWhere: eq(trackerTargets.userId, userId),
        }),
    );
  }
  for (const { removed, ...i } of b.items) {
    const set = { ...i, removedAt: gone(removed), updatedAt: now };
    stmts.push(
      db
        .insert(goalItems)
        .values({ ...set, userId, createdAt: now })
        .onConflictDoUpdate({ target: goalItems.id, set, setWhere: eq(goalItems.userId, userId) }),
    );
  }
  for (const { deleted, ...s } of b.steps) {
    const set = { ...s, deletedAt: gone(deleted), updatedAt: now };
    stmts.push(
      db
        .insert(goalSteps)
        .values({ ...set, userId, createdAt: now })
        .onConflictDoUpdate({ target: goalSteps.id, set, setWhere: eq(goalSteps.userId, userId) }),
    );
  }
  for (const { deleted, createdAt, ...e } of b.entries) {
    const set = { ...e, deletedAt: gone(deleted), updatedAt: now };
    stmts.push(
      db
        .insert(entries)
        .values({ ...set, userId, createdAt })
        .onConflictDoUpdate({ target: entries.id, set, setWhere: eq(entries.userId, userId) }),
    );
  }
  for (const { deleted, createdAt, ...l } of b.leisure) {
    const set = { ...l, deletedAt: gone(deleted), updatedAt: now };
    stmts.push(
      db
        .insert(leisureItems)
        .values({ ...set, userId, createdAt })
        .onConflictDoUpdate({
          target: leisureItems.id,
          set,
          setWhere: eq(leisureItems.userId, userId),
        }),
    );
  }
  for (const { id, data, ...r } of b.reviews) {
    stmts.push(
      db
        .insert(periodReviews)
        .values({ ...r, id, userId, draftData: data, createdAt: now, updatedAt: now })
        .onConflictDoUpdate({
          target: [periodReviews.userId, periodReviews.periodType, periodReviews.periodKey],
          set: { draftData: sql`excluded.draft_data`, updatedAt: now },
        }),
    );
  }
  await runBatch(db, stmts);
  return c.body(null, 204);
});
