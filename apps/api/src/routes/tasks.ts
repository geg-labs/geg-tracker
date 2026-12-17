import { addDays, diffDays, logicalDay } from '@geg/domain';
import {
  BatchUpdate,
  CreateTask,
  Day,
  HistoryQuery,
  NotesPut,
  OccurrenceBatch,
  OccurrencePut,
  UpdateTask,
  uuidv7,
  type OccurrenceDto,
  type TaskList,
} from '@geg/schemas';
import { and, between, eq, gte, inArray, isNotNull, isNull, ne, or } from 'drizzle-orm';
import { Hono, type Context } from 'hono';
import { requireAuth } from '../auth/middleware';
import { getDb, type Db } from '../db/client';
import { activityLog, taskNotes, taskOccurrences, tasks } from '../db/schema';
import type { AppBindings } from '../env';
import { ApiError, body, chunks, query, runBatch, type Statement } from '../http';
import {
  applyUpdate,
  checkCategory,
  newRow,
  requestStatus,
  setCategory,
  setPlan,
} from '../tasks/apply';
import {
  childrenOf,
  noteDto,
  PENDING,
  toDto,
  Workset,
  type Ctx,
  type NoteRow,
  type TaskRow,
} from '../tasks/workset';

/** Dias de concluídas/canceladas que vêm na lista (decisão do usuário; o resto vem pelo histórico). */
export const RECENT_DAYS = 30;

function ctxOf(c: Context<AppBindings>): Ctx {
  const u = c.get('user');
  const now = Date.now();
  return {
    userId: u.id,
    now,
    today: logicalDay(now, u.timezone, u.dayStart),
    weekStart: u.weekStart,
  };
}

async function notesOf(db: Db, userId: string, taskIds: string[]): Promise<NoteRow[]> {
  const out: NoteRow[] = [];
  for (const part of chunks([...new Set(taskIds)])) {
    out.push(
      ...(await db
        .select()
        .from(taskNotes)
        .where(
          and(
            eq(taskNotes.userId, userId),
            inArray(taskNotes.taskId, part),
            isNull(taskNotes.deletedAt),
          ),
        )
        .orderBy(taskNotes.taskId, taskNotes.sortOrder)),
    );
  }
  return out;
}

type OccurrenceRow = typeof taskOccurrences.$inferSelect;
const occurrenceDto = (o: OccurrenceRow): OccurrenceDto => ({
  taskId: o.taskId,
  day: o.occurrenceDay,
  status: o.status,
  completedDay: o.completedDay,
});

/** Todos os registros das séries dadas (o cálculo das vezes pendentes precisa deles desde o começo). */
async function occurrencesOf(db: Db, userId: string, taskIds: string[]): Promise<OccurrenceRow[]> {
  const out: OccurrenceRow[] = [];
  for (const part of chunks([...new Set(taskIds)])) {
    out.push(
      ...(await db
        .select()
        .from(taskOccurrences)
        .where(and(eq(taskOccurrences.userId, userId), inArray(taskOccurrences.taskId, part)))
        .orderBy(taskOccurrences.taskId, taskOccurrences.occurrenceDay)),
    );
  }
  return out;
}

/** Monta a resposta: as tarefas, as subtarefas que faltarem, as notas e os registros das séries. */
async function listOf(db: Db, userId: string, rows: TaskRow[]): Promise<TaskList> {
  const byId = new Map(rows.map((r) => [r.id, r]));
  const tops = rows.filter((r) => r.parentTaskId == null).map((r) => r.id);
  for (const k of await childrenOf(db, userId, tops)) if (!byId.has(k.id)) byId.set(k.id, k);
  const all = [...byId.values()].sort(
    (a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1),
  );
  const notes = await notesOf(
    db,
    userId,
    all.map((r) => r.id),
  );
  const series = all.filter((r) => r.recurrence != null).map((r) => r.id);
  const occurrences = series.length ? await occurrencesOf(db, userId, series) : [];
  return {
    tasks: all.map(toDto),
    notes: notes.map(noteDto),
    occurrences: occurrences.map(occurrenceDto),
  };
}

function noteRows(
  ctx: Ctx,
  taskId: string,
  notes: { id: string; type: NoteRow['type']; body: string }[],
) {
  return notes.map((n, i) => ({
    id: n.id,
    userId: ctx.userId,
    taskId,
    type: n.type,
    body: n.body,
    sortOrder: i,
    createdAt: ctx.now,
    updatedAt: ctx.now,
  }));
}

/** Ids de nota já usados por outra tarefa ou outro usuário. */
async function noteIdsTaken(db: Db, ids: string[], taskId: string): Promise<boolean> {
  for (const part of chunks(ids)) {
    const hit = await db
      .select({ id: taskNotes.id })
      .from(taskNotes)
      .where(and(inArray(taskNotes.id, part), ne(taskNotes.taskId, taskId)))
      .get();
    if (hit) return true;
  }
  return false;
}

export const taskRoutes = new Hono<AppBindings>();
taskRoutes.use('*', requireAuth);
taskRoutes.onError((err, c) => {
  if (err instanceof ApiError) return c.json({ error: err.code }, err.status);
  throw err;
});

/** Pendentes + concluídas/canceladas nos últimos 30 dias (dias lógicos), com subtarefas e notas. */
taskRoutes.get('/', async (c) => {
  const db = getDb(c.env.DB);
  const ctx = ctxOf(c);
  const cutoff = addDays(ctx.today, -RECENT_DAYS);
  const archived = c.req.query('archived') === '1';
  const rows = await db
    .select()
    .from(tasks)
    .where(
      and(
        eq(tasks.userId, ctx.userId),
        isNull(tasks.deletedAt),
        archived ? isNotNull(tasks.archivedAt) : isNull(tasks.archivedAt),
        or(
          inArray(tasks.status, [...PENDING]),
          gte(tasks.completedDay, cutoff),
          gte(tasks.cancelledDay, cutoff),
        ),
      ),
    );
  return c.json(await listOf(db, ctx.userId, rows));
});

/** Concluídas ou canceladas numa janela de dias lógicos (no máximo 366 dias). */
taskRoutes.get('/history', query(HistoryQuery), async (c) => {
  const { from, to } = c.req.valid('query');
  if (to < from || diffDays(from, to) > 366) throw new ApiError('invalid_request', 400);
  const db = getDb(c.env.DB);
  const userId = c.get('user').id;
  const rows = await db
    .select()
    .from(tasks)
    .where(
      and(
        eq(tasks.userId, userId),
        isNull(tasks.deletedAt),
        or(between(tasks.completedDay, from, to), between(tasks.cancelledDay, from, to)),
      ),
    );
  return c.json(await listOf(db, userId, rows));
});

/** Cria tarefa ou subtarefa. Idempotente pelo id gerado no cliente. */
taskRoutes.post('/', body(CreateTask), async (c) => {
  const input = c.req.valid('json');
  const db = getDb(c.env.DB);
  const ctx = ctxOf(c);
  const existing = await db.select().from(tasks).where(eq(tasks.id, input.id)).get();
  if (existing) {
    if (existing.userId !== ctx.userId) throw new ApiError('id_conflict', 409);
    return c.json(await listOf(db, ctx.userId, [existing]));
  }
  if (!input.parentTaskId) await checkCategory(db, ctx.userId, input.categoryId);
  const notes = input.notes ?? [];
  if (
    notes.length &&
    (await noteIdsTaken(
      db,
      notes.map((n) => n.id),
      input.id,
    ))
  ) {
    throw new ApiError('id_conflict', 409);
  }
  const ws = await Workset.load(db, ctx, [], {
    extraIds: input.parentTaskId ? [input.parentTaskId] : [],
  });
  const row = newRow(ws, input);
  ws.add(row);
  const stmts: Statement[] = ws.statements(db);
  for (const n of noteRows(ctx, row.id, notes)) stmts.push(db.insert(taskNotes).values(n));
  await runBatch(db, stmts);
  return c.json(
    {
      tasks: ws.changed().map(toDto),
      notes: noteRows(ctx, row.id, notes).map((n) => noteDto({ ...n, deletedAt: null })),
    } satisfies TaskList,
    201,
  );
});

taskRoutes.patch('/:id', body(UpdateTask), async (c) => {
  const patch = c.req.valid('json');
  const db = getDb(c.env.DB);
  const ctx = ctxOf(c);
  const id = c.req.param('id');
  if (patch.categoryId) await checkCategory(db, ctx.userId, patch.categoryId);
  const ws = await Workset.load(db, ctx, [id], {
    extraIds: patch.parentTaskId ? [patch.parentTaskId] : [],
  });
  applyUpdate(ws, ws.require(id), patch);
  await runBatch(db, ws.statements(db));
  return c.json({ tasks: ws.changed().map(toDto), notes: [] } satisfies TaskList);
});

/** Ação em lote: valida tudo antes e aplica num único batch. */
taskRoutes.post('/batch', body(BatchUpdate), async (c) => {
  const { ids: rawIds, patch } = c.req.valid('json');
  const ids = [...new Set(rawIds)];
  const db = getDb(c.env.DB);
  const ctx = ctxOf(c);
  if (patch.categoryId) await checkCategory(db, ctx.userId, patch.categoryId);
  const ws = await Workset.load(db, ctx, ids);
  const rows = ids.map((id) => ws.require(id));
  const selected = new Set(ids);
  const stmts: Statement[] = [];
  if (patch.delete) {
    const gone = softDelete(ws, rows);
    stmts.push(...ws.statements(db), ...deleteNotes(db, ctx, gone));
    await runBatch(db, stmts);
    return c.json({ deletedIds: gone });
  }
  for (const r of rows) {
    if (patch.status !== undefined) requestStatus(ws, r, patch.status);
    if (patch.priority !== undefined) r.priority = patch.priority;
    if (patch.categoryId !== undefined) {
      // A subtarefa cuja mãe também está na seleção segue a mãe.
      if (!(r.parentTaskId != null && selected.has(r.parentTaskId)))
        setCategory(ws, r, patch.categoryId);
    }
    if (patch.plan !== undefined) setPlan(ws, r, patch.plan);
    if (patch.deadline !== undefined) r.deadline = patch.deadline;
  }
  await runBatch(db, ws.statements(db));
  return c.json({ tasks: ws.changed().map(toDto), notes: [] } satisfies TaskList);
});

/** Exclusão lógica das tarefas, das subtarefas e das notas; devolve os ids, para o "Desfazer". */
function softDelete(ws: Workset, rows: TaskRow[]): string[] {
  const gone = new Set<string>();
  for (const r of rows) {
    for (const x of [r, ...ws.children(r.id)]) {
      if (x.deletedAt != null) continue;
      x.deletedAt = ws.ctx.now;
      gone.add(x.id);
      ws.affectParentOf(x);
    }
    ws.log(r.id, 'delete', {});
  }
  return [...gone];
}

function deleteNotes(db: Db, ctx: Ctx, taskIds: string[]): Statement[] {
  return chunks(taskIds).map((part) =>
    db
      .update(taskNotes)
      .set({ deletedAt: ctx.now, updatedAt: ctx.now })
      .where(
        and(
          eq(taskNotes.userId, ctx.userId),
          inArray(taskNotes.taskId, part),
          isNull(taskNotes.deletedAt),
        ),
      ),
  );
}

taskRoutes.delete('/:id', async (c) => {
  const db = getDb(c.env.DB);
  const ctx = ctxOf(c);
  const id = c.req.param('id');
  const ws = await Workset.load(db, ctx, [id]);
  const gone = softDelete(ws, [ws.require(id)]);
  await runBatch(db, [...ws.statements(db), ...deleteNotes(db, ctx, gone)]);
  return c.json({ deletedIds: gone });
});

/** Desfaz a exclusão: volta a tarefa e o que foi excluído junto com ela (mesmo instante). */
taskRoutes.post('/:id/restore', async (c) => {
  const db = getDb(c.env.DB);
  const ctx = ctxOf(c);
  const id = c.req.param('id');
  const ws = await Workset.load(db, ctx, [id], { withDeleted: true });
  const r = ws.get(id);
  if (!r) throw new ApiError('not_found', 404);
  if (r.deletedAt == null) return c.json(await listOf(db, ctx.userId, [r]));
  if (r.parentTaskId != null) {
    const parent = ws.get(r.parentTaskId);
    if (!parent || parent.deletedAt != null) throw new ApiError('invalid_parent', 409);
  }
  const at = r.deletedAt;
  const kids = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.userId, ctx.userId), eq(tasks.parentTaskId, id), eq(tasks.deletedAt, at)));
  const back = [r.id, ...kids.map((k) => k.id)];
  const stmts: Statement[] = chunks(back).flatMap((part) => [
    db
      .update(tasks)
      .set({ deletedAt: null, updatedAt: ctx.now })
      .where(and(eq(tasks.userId, ctx.userId), inArray(tasks.id, part))),
    db
      .update(taskNotes)
      .set({ deletedAt: null, updatedAt: ctx.now })
      .where(
        and(
          eq(taskNotes.userId, ctx.userId),
          inArray(taskNotes.taskId, part),
          eq(taskNotes.deletedAt, at),
        ),
      ),
  ]);
  r.deletedAt = null;
  ws.affectParentOf(r);
  ws.log(id, 'restore', {});
  stmts.push(...ws.statements(db));
  await runBatch(db, stmts);
  const restored = await db
    .select()
    .from(tasks)
    .where(
      and(
        eq(tasks.userId, ctx.userId),
        or(eq(tasks.id, id), r.parentTaskId ? eq(tasks.id, r.parentTaskId) : undefined),
      ),
    );
  return c.json(await listOf(db, ctx.userId, restored));
});

/** Duplica logo abaixo: mesma tarefa em `todo`, com subtarefas (em `todo`) e notas. */
taskRoutes.post('/:id/duplicate', async (c) => {
  const db = getDb(c.env.DB);
  const ctx = ctxOf(c);
  const id = c.req.param('id');
  const ws = await Workset.load(db, ctx, [id]);
  const src = ws.require(id);
  const family = [src, ...ws.children(id)];
  const notes = await notesOf(
    db,
    ctx.userId,
    family.map((r) => r.id),
  );
  const ids = new Map(family.map((r) => [r.id, uuidv7(ctx.now)]));
  const copies: TaskRow[] = family.map((r) => ({
    ...r,
    id: ids.get(r.id)!,
    parentTaskId: r.id === id ? r.parentTaskId : ids.get(id)!,
    status: 'todo',
    createdDay: ctx.today,
    completedAt: null,
    completedDay: null,
    cancelledAt: null,
    cancelledDay: null,
    archivedAt: null,
    deletedAt: null,
    createdAt: ctx.now,
    updatedAt: ctx.now,
  }));
  for (const k of copies) ws.add(k);
  ws.log(ids.get(id)!, 'duplicate', { from: id });
  const newNotes = notes.map((n) => ({
    ...n,
    id: uuidv7(ctx.now),
    taskId: ids.get(n.taskId)!,
    createdAt: ctx.now,
    updatedAt: ctx.now,
  }));
  const stmts = ws.statements(db);
  for (const n of newNotes) stmts.push(db.insert(taskNotes).values(n));
  await runBatch(db, stmts);
  return c.json(
    { tasks: ws.changed().map(toDto), notes: newNotes.map(noteDto) } satisfies TaskList,
    201,
  );
});

/** Substitui as notas da tarefa (blocos na ordem enviada). */
taskRoutes.put('/:id/notes', body(NotesPut), async (c) => {
  const { notes } = c.req.valid('json');
  const db = getDb(c.env.DB);
  const ctx = ctxOf(c);
  const id = c.req.param('id');
  const task = await db
    .select({ id: tasks.id })
    .from(tasks)
    .where(and(eq(tasks.id, id), eq(tasks.userId, ctx.userId), isNull(tasks.deletedAt)))
    .get();
  if (!task) throw new ApiError('not_found', 404);
  if (new Set(notes.map((n) => n.id)).size !== notes.length)
    throw new ApiError('invalid_request', 400);
  if (
    notes.length &&
    (await noteIdsTaken(
      db,
      notes.map((n) => n.id),
      id,
    ))
  )
    throw new ApiError('id_conflict', 409);
  const rows = noteRows(ctx, id, notes);
  await runBatch(db, [
    db.delete(taskNotes).where(and(eq(taskNotes.userId, ctx.userId), eq(taskNotes.taskId, id))),
    ...rows.map((n) => db.insert(taskNotes).values(n)),
  ]);
  return c.json(rows.map((n) => noteDto({ ...n, deletedAt: null })));
});

/* ------------------------------------------------------------------ vezes das séries */

/** Séries vivas do usuário, pelos ids; `404` se alguma não existe e `409 not_recurring` se não repete. */
async function seriesOf(db: Db, userId: string, ids: string[]): Promise<Map<string, TaskRow>> {
  const out = new Map<string, TaskRow>();
  for (const part of chunks([...new Set(ids)])) {
    const rows = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.userId, userId), inArray(tasks.id, part), isNull(tasks.deletedAt)));
    rows.forEach((r) => out.set(r.id, r));
  }
  for (const id of ids) {
    const r = out.get(id);
    if (!r) throw new ApiError('not_found', 404);
    if (r.recurrence == null) throw new ApiError('not_recurring', 409);
  }
  return out;
}

type Mark = {
  taskId: string;
  day: string;
  status: 'done' | 'skipped' | null;
  completedDay?: string;
};

/** INSERT ou UPDATE (pela chave tarefa + dia) ou DELETE do registro, mais a linha do ActivityLog. */
function markStatements(db: Db, ctx: Ctx, m: Mark): Statement[] {
  const log = db.insert(activityLog).values({
    id: uuidv7(ctx.now),
    userId: ctx.userId,
    entity: 'task',
    entityId: m.taskId,
    action: m.status == null ? 'occurrence_clear' : 'occurrence',
    changes: { day: m.day, status: m.status, completedDay: m.completedDay ?? null },
    at: ctx.now,
  });
  if (m.status == null) {
    return [
      db
        .delete(taskOccurrences)
        .where(
          and(
            eq(taskOccurrences.userId, ctx.userId),
            eq(taskOccurrences.taskId, m.taskId),
            eq(taskOccurrences.occurrenceDay, m.day),
          ),
        ),
      log,
    ];
  }
  const completedDay = m.status === 'done' ? (m.completedDay ?? ctx.today) : null;
  return [
    db
      .insert(taskOccurrences)
      .values({
        id: uuidv7(ctx.now),
        userId: ctx.userId,
        taskId: m.taskId,
        occurrenceDay: m.day,
        status: m.status,
        completedDay,
        createdAt: ctx.now,
        updatedAt: ctx.now,
      })
      .onConflictDoUpdate({
        target: [taskOccurrences.taskId, taskOccurrences.occurrenceDay],
        set: { status: m.status, completedDay, updatedAt: ctx.now },
      }),
    log,
  ];
}

function dayParam(c: Context<AppBindings>): string {
  const day = c.req.param('day');
  if (!day || !Day.safeParse(day).success) throw new ApiError('invalid_request', 400);
  return day;
}

/** Marca uma vez da série como feita (no dia `completedDay`, padrão hoje) ou pulada. */
taskRoutes.put('/:id/occurrences/:day', body(OccurrencePut), async (c) => {
  const { status, completedDay } = c.req.valid('json');
  const db = getDb(c.env.DB);
  const ctx = ctxOf(c);
  const id = c.req.param('id');
  const day = dayParam(c);
  await seriesOf(db, ctx.userId, [id]);
  await runBatch(db, markStatements(db, ctx, { taskId: id, day, status, completedDay }));
  return c.json({
    taskId: id,
    day,
    status,
    completedDay: status === 'done' ? (completedDay ?? ctx.today) : null,
  } satisfies OccurrenceDto);
});

/** Desfaz o registro da vez (ela volta a ficar pendente, ou atrasada). */
taskRoutes.delete('/:id/occurrences/:day', async (c) => {
  const db = getDb(c.env.DB);
  const ctx = ctxOf(c);
  const id = c.req.param('id');
  const day = dayParam(c);
  await seriesOf(db, ctx.userId, [id]);
  await runBatch(db, markStatements(db, ctx, { taskId: id, day, status: null }));
  return c.body(null, 204);
});

/** Várias vezes de uma vez (seleção em lote): valida tudo antes e aplica num único batch. */
taskRoutes.post('/occurrences/batch', body(OccurrenceBatch), async (c) => {
  const { items } = c.req.valid('json');
  const db = getDb(c.env.DB);
  const ctx = ctxOf(c);
  if (items.some((i) => i.status !== 'done' && i.completedDay !== undefined))
    throw new ApiError('invalid_request', 400);
  const keys = new Set(items.map((i) => `${i.taskId}@${i.day}`));
  if (keys.size !== items.length) throw new ApiError('invalid_request', 400);
  await seriesOf(
    db,
    ctx.userId,
    items.map((i) => i.taskId),
  );
  await runBatch(
    db,
    items.flatMap((i) => markStatements(db, ctx, i)),
  );
  const rows = await occurrencesOf(
    db,
    ctx.userId,
    items.map((i) => i.taskId),
  );
  return c.json({
    occurrences: rows.filter((o) => keys.has(`${o.taskId}@${o.occurrenceDay}`)).map(occurrenceDto),
  });
});
