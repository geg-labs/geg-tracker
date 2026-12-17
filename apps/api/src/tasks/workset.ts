/**
 * Conjunto de tarefas carregadas para uma escrita: a tarefa, a mãe e as subtarefas (as "famílias").
 * As mudanças são feitas em memória; `statements()` gera os INSERT/UPDATE das linhas alteradas e o
 * ActivityLog, para um único `batch()`. O status da mãe é recalculado pelo domínio
 * (`deriveParentStatus`, DOMAIN.md §4) depois de todas as mudanças.
 */
import { deriveParentStatus } from '@geg/domain';
import type { NoteDto, Priority, Recurrence, TaskDto } from '@geg/schemas';
import { uuidv7 } from '@geg/schemas';
import { and, eq, inArray, isNull } from 'drizzle-orm';
import type { Db } from '../db/client';
import type { taskNotes } from '../db/schema';
import { activityLog, tasks } from '../db/schema';
import { ApiError, chunks, type Statement } from '../http';

export type TaskRow = typeof tasks.$inferSelect;
export type NoteRow = typeof taskNotes.$inferSelect;

export interface Ctx {
  userId: string;
  now: number;
  /** Dia lógico atual do usuário. */
  today: string;
  weekStart: number;
}

export const PENDING = ['todo', 'doing', 'paused'] as const;

export function toDto(r: TaskRow): TaskDto {
  return {
    id: r.id,
    parentTaskId: r.parentTaskId,
    categoryId: r.categoryId,
    title: r.title,
    priority: r.priority as Priority | null,
    estimate:
      r.estimateValue != null && r.estimateUnit != null
        ? { value: r.estimateValue, unit: r.estimateUnit }
        : null,
    isQuick: r.isQuick,
    kind: r.kind,
    status: r.status,
    createdDay: r.createdDay,
    completedAt: r.completedAt,
    completedDay: r.completedDay,
    cancelledAt: r.cancelledAt,
    cancelledDay: r.cancelledDay,
    plannedDate: r.plannedDate,
    plannedWeek: r.plannedWeek,
    targetDate: r.targetDate,
    deadline: r.deadline,
    recurrence: (r.recurrence as Recurrence | null) ?? null,
    archivedAt: r.archivedAt,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

export const noteDto = (n: NoteRow): NoteDto => ({
  id: n.id,
  taskId: n.taskId,
  type: n.type,
  body: n.body,
  sortOrder: n.sortOrder,
});

/** Campos que uma escrita pode mudar (o resto é fixo depois de criado). */
const MUTABLE = [
  'parentTaskId',
  'categoryId',
  'title',
  'priority',
  'estimateValue',
  'estimateUnit',
  'isQuick',
  'status',
  'completedAt',
  'completedDay',
  'cancelledAt',
  'cancelledDay',
  'plannedDate',
  'plannedWeek',
  'targetDate',
  'deadline',
  'recurrence',
  'archivedAt',
  'deletedAt',
] as const satisfies readonly (keyof TaskRow)[];

const pick = (r: TaskRow) => JSON.stringify(MUTABLE.map((k) => r[k]));

/** Busca tarefas por id (em blocos de até 90 parâmetros). */
async function byIds(
  db: Db,
  userId: string,
  ids: string[],
  withDeleted = false,
): Promise<TaskRow[]> {
  const out: TaskRow[] = [];
  for (const part of chunks([...new Set(ids)])) {
    out.push(
      ...(await db
        .select()
        .from(tasks)
        .where(
          and(
            eq(tasks.userId, userId),
            inArray(tasks.id, part),
            withDeleted ? undefined : isNull(tasks.deletedAt),
          ),
        )),
    );
  }
  return out;
}

/** Subtarefas (não excluídas) das mães dadas. */
export async function childrenOf(db: Db, userId: string, parentIds: string[]): Promise<TaskRow[]> {
  const out: TaskRow[] = [];
  for (const part of chunks([...new Set(parentIds)])) {
    out.push(
      ...(await db
        .select()
        .from(tasks)
        .where(
          and(eq(tasks.userId, userId), inArray(tasks.parentTaskId, part), isNull(tasks.deletedAt)),
        )),
    );
  }
  return out;
}

export class Workset {
  private rows = new Map<string, TaskRow>();
  private original = new Map<string, string>();
  private inserted = new Set<string>();
  private parentsToRecompute = new Set<string>();
  private logs: (typeof activityLog.$inferInsert)[] = [];

  private constructor(readonly ctx: Ctx) {}

  /**
   * Carrega as tarefas dadas (e, com `withDeleted`, as excluídas), as mães delas, `extraIds`
   * (ex.: a nova mãe de um movimento) e as subtarefas não excluídas de todas as de primeiro nível.
   */
  static async load(
    db: Db,
    ctx: Ctx,
    ids: string[],
    opts: { extraIds?: string[]; withDeleted?: boolean } = {},
  ): Promise<Workset> {
    const ws = new Workset(ctx);
    const first = await byIds(db, ctx.userId, ids, opts.withDeleted);
    first.forEach((r) => ws.keep(r));
    const more = [...first.map((r) => r.parentTaskId), ...(opts.extraIds ?? [])].filter(
      (id): id is string => id != null && !ws.rows.has(id),
    );
    (await byIds(db, ctx.userId, more)).forEach((r) => ws.keep(r));
    const tops = [...ws.rows.values()].filter((r) => r.parentTaskId == null).map((r) => r.id);
    (await childrenOf(db, ctx.userId, tops)).forEach((r) => ws.keep(r));
    return ws;
  }

  private keep(r: TaskRow) {
    if (this.rows.has(r.id)) return;
    this.rows.set(r.id, { ...r });
    this.original.set(r.id, pick(r));
  }

  get(id: string): TaskRow | undefined {
    return this.rows.get(id);
  }

  /** Tarefa viva (não excluída) ou `404 not_found`. */
  require(id: string): TaskRow {
    const r = this.rows.get(id);
    if (!r || r.deletedAt != null) throw new ApiError('not_found', 404);
    return r;
  }

  children(parentId: string): TaskRow[] {
    return [...this.rows.values()].filter(
      (r) => r.parentTaskId === parentId && r.deletedAt == null,
    );
  }

  hasChildren(id: string): boolean {
    return this.children(id).length > 0;
  }

  add(r: TaskRow) {
    this.rows.set(r.id, r);
    this.inserted.add(r.id);
    if (r.parentTaskId) this.parentsToRecompute.add(r.parentTaskId);
  }

  /** Marca a mãe da tarefa (se houver) para ter o status recalculado. */
  affectParentOf(r: TaskRow) {
    if (r.parentTaskId) this.parentsToRecompute.add(r.parentTaskId);
  }

  affectParent(parentId: string | null) {
    if (parentId) this.parentsToRecompute.add(parentId);
  }

  log(entityId: string, action: string, changes: Record<string, unknown>) {
    this.logs.push({
      id: uuidv7(this.ctx.now),
      userId: this.ctx.userId,
      entity: 'task',
      entityId,
      action,
      changes,
      at: this.ctx.now,
    });
  }

  /** Status de tarefa sem subtarefas: grava as datas de conclusão e cancelamento (DOMAIN.md §4). */
  setStatus(r: TaskRow, status: TaskRow['status'], completedDay?: string, derived = false) {
    const { now, today } = this.ctx;
    const from = r.status;
    if (
      status === from &&
      !(status === 'done' && completedDay && completedDay !== r.completedDay)
    ) {
      return;
    }
    if (status === 'done') {
      if (from !== 'done') r.completedAt = now;
      r.completedDay = completedDay ?? (from === 'done' ? r.completedDay : today);
      r.cancelledAt = null;
      r.cancelledDay = null;
    } else if (status === 'cancelled') {
      if (from !== 'cancelled') r.cancelledAt = now;
      r.cancelledDay = completedDay ?? (from === 'cancelled' ? r.cancelledDay : today);
      r.completedAt = null;
      r.completedDay = null;
    } else {
      r.completedAt = r.completedDay = r.cancelledAt = r.cancelledDay = null;
    }
    r.status = status;
    if (from !== status)
      this.log(r.id, 'status', { from, to: status, ...(derived ? { derived } : {}) });
    else this.log(r.id, 'completed_day', { to: r.completedDay });
    this.affectParentOf(r);
  }

  /** Recalcula o status das mães marcadas a partir das subtarefas vivas. */
  private recomputeParents() {
    for (const id of this.parentsToRecompute) {
      const p = this.rows.get(id);
      if (!p || p.deletedAt != null) continue;
      const kids = this.children(id);
      const d = deriveParentStatus(kids);
      if (!d) continue;
      const day =
        d.status === 'done'
          ? d.completedDay
          : d.status === 'cancelled'
            ? d.cancelledDay
            : undefined;
      const sameDay =
        d.status === 'done'
          ? p.completedDay === day
          : d.status === 'cancelled'
            ? p.cancelledDay === day
            : true;
      if (p.status === d.status && sameDay) continue;
      // A mãe nunca é subtarefa, então isto não volta a marcar outra mãe.
      this.setStatus(p, d.status, day ?? undefined, true);
    }
    this.parentsToRecompute.clear();
  }

  /** Linhas alteradas ou criadas, depois do recálculo das mães. */
  changed(): TaskRow[] {
    this.recomputeParents();
    return [...this.rows.values()].filter(
      (r) => this.inserted.has(r.id) || this.original.get(r.id) !== pick(r),
    );
  }

  statements(db: Db): Statement[] {
    const { userId, now } = this.ctx;
    const out: Statement[] = [];
    for (const r of this.changed()) {
      if (this.inserted.has(r.id)) {
        out.push(db.insert(tasks).values({ ...r, updatedAt: now }));
        continue;
      }
      r.updatedAt = now;
      const set = Object.fromEntries(MUTABLE.map((k) => [k, r[k]])) as Partial<TaskRow>;
      out.push(
        db
          .update(tasks)
          .set({ ...set, updatedAt: now })
          .where(and(eq(tasks.id, r.id), eq(tasks.userId, userId))),
      );
    }
    // Uma linha por INSERT: a D1 aceita até 100 parâmetros por consulta.
    for (const l of this.logs) out.push(db.insert(activityLog).values(l));
    return out;
  }
}
