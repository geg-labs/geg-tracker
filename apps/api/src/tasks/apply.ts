/** Aplicação das mudanças de tarefa sobre o Workset (regras em DOMAIN.md §3–§4). */
import { moveUnder, plan } from '@geg/domain';
import type { CreateTask, Recurrence, UpdateTask } from '@geg/schemas';
import { and, eq, isNull } from 'drizzle-orm';
import type { Db } from '../db/client';
import { categories } from '../db/schema';
import { ApiError } from '../http';
import type { TaskRow, Workset } from './workset';

/** A área existe, é do usuário e não foi excluída. */
export async function checkCategory(db: Db, userId: string, id: string | null | undefined) {
  if (id == null) return;
  const row = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.id, id), eq(categories.userId, userId), isNull(categories.deletedAt)))
    .get();
  if (!row) throw new ApiError('invalid_category', 409);
}

/** Área: tarefa de primeiro nível muda e leva as subtarefas; subtarefa segue a mãe. */
export function setCategory(ws: Workset, r: TaskRow, categoryId: string | null) {
  if (r.parentTaskId != null) {
    if (categoryId !== r.categoryId) throw new ApiError('subtask_category', 409);
    return;
  }
  r.categoryId = categoryId;
  for (const k of ws.descendants(r.id)) k.categoryId = categoryId;
}

/** Mover, com as subtarefas, para outra mãe em qualquer nível (ou para o primeiro nível, com `null`). */
export function move(ws: Workset, r: TaskRow, parentId: string | null) {
  if (parentId === r.parentTaskId) return;
  const oldParent = r.parentTaskId;
  if (parentId != null) {
    const parent = ws.get(parentId);
    if (!parent || parent.deletedAt != null) throw new ApiError('invalid_parent', 409);
    if (parent.recurrence != null || r.recurrence != null)
      throw new ApiError('recurring_task', 409);
    const res = moveUnder(r.id, parent, ws.ancestorIds(parent.id));
    if (!res.ok) throw new ApiError('invalid_parent', 409);
    r.categoryId = res.categoryId;
    for (const k of ws.descendants(r.id)) k.categoryId = res.categoryId;
  }
  r.parentTaskId = parentId;
  ws.affectParent(oldParent);
  ws.affectParent(parentId);
  ws.log(r.id, 'move', { from: oldParent, to: parentId });
}

/** Status pedido pelo usuário: recusado na mãe com subtarefas (status derivado). */
export function requestStatus(
  ws: Workset,
  r: TaskRow,
  status: TaskRow['status'],
  completedDay?: string,
) {
  if (ws.hasChildren(r.id)) {
    if (status === r.status && completedDay === undefined) return;
    throw new ApiError('derived_status', 409);
  }
  ws.setStatus(r, status, completedDay);
}

export function setPlan(ws: Workset, r: TaskRow, action: NonNullable<UpdateTask['plan']>) {
  const p = plan(action, ws.ctx.weekStart);
  r.plannedDate = p.plannedDate;
  r.plannedWeek = p.plannedWeek;
}

/**
 * Regra de repetição (DOMAIN.md §3 "Recorrência"). Só tarefa de primeiro nível e sem subtarefas repete
 * (`409 recurring_task`). A série não tem datas próprias: cada vez tem a sua, calculada da regra. Tirar a regra
 * (`null`) deixa a tarefa comum, com as datas que vierem no mesmo pedido.
 */
export function setRecurrence(ws: Workset, r: TaskRow, rec: Recurrence | null) {
  if (rec != null) {
    if (r.parentTaskId != null || ws.hasChildren(r.id)) throw new ApiError('recurring_task', 409);
    r.deadline = null;
    r.plannedDate = null;
    r.plannedWeek = null;
  }
  const from = r.recurrence;
  if (JSON.stringify(from ?? null) === JSON.stringify(rec)) return;
  r.recurrence = rec;
  ws.log(r.id, 'recurrence', { from, to: rec });
}

export function applyUpdate(ws: Workset, r: TaskRow, patch: UpdateTask) {
  if (patch.completedDay !== undefined && patch.status !== undefined && patch.status !== 'done') {
    throw new ApiError('invalid_request', 400);
  }
  if (patch.parentTaskId !== undefined) move(ws, r, patch.parentTaskId);
  if (patch.categoryId !== undefined) setCategory(ws, r, patch.categoryId);
  if (patch.status !== undefined) {
    requestStatus(ws, r, patch.status, patch.completedDay);
  } else if (patch.completedDay !== undefined) {
    if (r.status !== 'done') throw new ApiError('invalid_request', 400);
    requestStatus(ws, r, 'done', patch.completedDay);
  }
  if (patch.title !== undefined) r.title = patch.title;
  if (patch.priority !== undefined) r.priority = patch.priority;
  if (patch.estimate !== undefined) {
    r.estimateValue = patch.estimate?.value ?? null;
    r.estimateUnit = patch.estimate?.unit ?? null;
  }
  if (patch.sortOrder !== undefined) r.sortOrder = patch.sortOrder;
  if (patch.isQuick !== undefined) r.isQuick = patch.isQuick;
  if (patch.plan !== undefined) setPlan(ws, r, patch.plan);
  if (patch.targetDate !== undefined) r.targetDate = patch.targetDate;
  if (patch.deadline !== undefined) r.deadline = patch.deadline;
  if (patch.reminder !== undefined) r.reminder = patch.reminder;
  if (patch.leisure !== undefined) r.leisure = patch.leisure;
  if (patch.archived !== undefined)
    r.archivedAt = patch.archived ? (r.archivedAt ?? ws.ctx.now) : null;
  // Por último: com regra, as datas da série são limpas mesmo que tenham vindo no pedido.
  if (patch.recurrence !== undefined) setRecurrence(ws, r, patch.recurrence);
}

/** Linha nova a partir da criação; a subtarefa herda a área da mãe. */
export function newRow(ws: Workset, input: CreateTask): TaskRow {
  const { userId, now, today } = ws.ctx;
  let categoryId = input.categoryId ?? null;
  if (input.parentTaskId) {
    const parent = ws.get(input.parentTaskId);
    if (!parent || parent.deletedAt != null) {
      throw new ApiError('invalid_parent', 409);
    }
    if (parent.recurrence != null || input.recurrence != null)
      throw new ApiError('recurring_task', 409);
    categoryId = parent.categoryId;
  }
  const rec = input.recurrence ?? null;
  const p = input.plan
    ? plan(input.plan, ws.ctx.weekStart)
    : { plannedDate: null, plannedWeek: null };
  const status = input.status ?? 'todo';
  return {
    id: input.id,
    userId,
    parentTaskId: input.parentTaskId ?? null,
    categoryId,
    title: input.title,
    priority: input.priority ?? null,
    estimateValue: input.estimate?.value ?? null,
    estimateUnit: input.estimate?.unit ?? null,
    sortOrder: input.sortOrder ?? null,
    isQuick: input.isQuick ?? false,
    kind: 'binary',
    unit: null,
    target: null,
    status,
    createdDay: today,
    completedAt: status === 'done' ? now : null,
    completedDay: status === 'done' ? today : null,
    cancelledAt: status === 'cancelled' ? now : null,
    cancelledDay: status === 'cancelled' ? today : null,
    plannedDate: rec ? null : p.plannedDate,
    plannedWeek: rec ? null : p.plannedWeek,
    targetDate: input.targetDate ?? null,
    deadline: rec ? null : (input.deadline ?? null),
    recurrence: rec,
    reminder: input.reminder ?? null,
    leisure: input.leisure ?? false,
    archivedAt: null,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}
