/**
 * Regras da tarefa que não são progresso (DOMAIN.md §3 Task, §4 e §6, E11–E15).
 */
import type { Day, EstimateUnit, Priority, TaskStatus } from './types';

/** Pendente = ainda pode ser feita: `todo`, `doing`, `paused`. */
export function isPending(status: TaskStatus): boolean {
  return status === 'todo' || status === 'doing' || status === 'paused';
}

export interface SubtaskStatusFacts {
  status: TaskStatus;
  completedDay?: Day | null;
  cancelledDay?: Day | null;
}

export interface DerivedStatus {
  status: TaskStatus;
  /** Preenchido quando o status derivado é `done`: o dia da última subtarefa concluída. */
  completedDay: Day | null;
  /** Preenchido quando o status derivado é `cancelled`: o dia da última subtarefa cancelada. */
  cancelledDay: Day | null;
}

function maxOf(days: (Day | null | undefined)[]): Day | null {
  let max: Day | null = null;
  for (const d of days) if (d != null && (max == null || d > max)) max = d;
  return max;
}

/**
 * Status da tarefa-mãe, derivado das subtarefas (DOMAIN.md §4, E11). Ignorando as canceladas:
 * todas canceladas → `cancelled`; todas as demais `done` → `done`; alguma `doing` → `doing`;
 * alguma `paused` → `paused`; alguma `done` e o resto `todo` → `doing`; senão → `todo`.
 * Sem subtarefas → `null` (o status da tarefa é o dela mesma).
 */
export function deriveParentStatus(subtasks: SubtaskStatusFacts[]): DerivedStatus | null {
  if (subtasks.length === 0) return null;
  const live = subtasks.filter((s) => s.status !== 'cancelled');
  const none = { completedDay: null, cancelledDay: null };
  if (live.length === 0) {
    return {
      status: 'cancelled',
      completedDay: null,
      cancelledDay: maxOf(subtasks.map((s) => s.cancelledDay)),
    };
  }
  if (live.every((s) => s.status === 'done')) {
    return {
      status: 'done',
      completedDay: maxOf(live.map((s) => s.completedDay)),
      cancelledDay: null,
    };
  }
  if (live.some((s) => s.status === 'doing')) return { status: 'doing', ...none };
  if (live.some((s) => s.status === 'paused')) return { status: 'paused', ...none };
  if (live.some((s) => s.status === 'done')) return { status: 'doing', ...none };
  return { status: 'todo', ...none };
}

export interface QuickFacts {
  isQuick: boolean;
  estimateValue?: number | null;
  estimateUnit?: EstimateUnit | null;
}

/** Limite inicial de "rápida", em minutos (preferência do usuário). */
export const DEFAULT_QUICK_LIMIT_MINUTES = 15;

/**
 * Rápida = marcada à mão **ou** estimativa em minutos/horas até o limite (E12).
 * Dia, semana e mês nunca contam como rápida: não há conversão.
 */
export function isQuick(task: QuickFacts, limitMinutes = DEFAULT_QUICK_LIMIT_MINUTES): boolean {
  if (task.isQuick) return true;
  const { estimateValue: v, estimateUnit: u } = task;
  if (v == null || u == null) return false;
  if (u === 'minute') return v <= limitMinutes;
  if (u === 'hour') return v * 60 <= limitMinutes;
  return false;
}

/** Ordem de prioridade: 0 primeiro, 4 por último entre as definidas, vazia depois de todas (E13). */
export function comparePriority(
  a: Priority | null | undefined,
  b: Priority | null | undefined,
): number {
  return (a ?? 5) - (b ?? 5);
}

export interface GoalLinkFacts {
  taskId: string;
  goalId: string;
  periodType: 'month' | 'year';
  periodKey: string;
}

/**
 * No máximo um objetivo **mensal** por tarefa em cada período (E14). Devolve o vínculo ativo que
 * impede o novo, ou `null`. Objetivos anuais não entram na regra.
 */
export function monthlyGoalConflict(
  active: GoalLinkFacts[],
  candidate: GoalLinkFacts,
): GoalLinkFacts | null {
  if (candidate.periodType !== 'month') return null;
  return (
    active.find(
      (l) =>
        l.taskId === candidate.taskId &&
        l.periodType === 'month' &&
        l.periodKey === candidate.periodKey &&
        l.goalId !== candidate.goalId,
    ) ?? null
  );
}

export type MoveResult =
  { ok: true; categoryId: string | null } | { ok: false; reason: 'self' | 'parent_is_descendant' };

/**
 * Mover uma tarefa para dentro de outra (E15), em qualquer nível. Só não pode fechar um ciclo: a nova mãe não é
 * a própria tarefa nem está dentro dela. `parentAncestorIds`: as mães da nova mãe, até o primeiro nível. A tarefa
 * leva as subtarefas, e todas assumem a área da nova mãe.
 */
export function moveUnder(
  taskId: string,
  parent: { id: string; categoryId: string | null },
  parentAncestorIds: readonly string[],
): MoveResult {
  if (taskId === parent.id) return { ok: false, reason: 'self' };
  if (parentAncestorIds.includes(taskId)) return { ok: false, reason: 'parent_is_descendant' };
  return { ok: true, categoryId: parent.categoryId };
}

export interface Estimate {
  value: number;
  unit: EstimateUnit;
}

/**
 * Soma de estimativas (E35), do maior para o menor. Minutos e horas se juntam; dias, semanas e meses não se convertem,
 * então cada unidade fica com a sua soma.
 */
export function sumEstimates(xs: readonly Estimate[]): Estimate[] {
  const of = (u: EstimateUnit) => xs.reduce((n, x) => (x.unit === u ? n + x.value : n), 0);
  const round = (n: number) => Math.round(n * 100) / 100;
  const minutes = round(of('hour') * 60 + of('minute'));
  const parts: Estimate[] = [
    { value: round(of('month')), unit: 'month' },
    { value: round(of('week')), unit: 'week' },
    { value: round(of('day')), unit: 'day' },
    { value: Math.floor(minutes / 60), unit: 'hour' },
    { value: round(minutes % 60), unit: 'minute' },
  ];
  return parts.filter((p) => p.value > 0);
}

export interface Positioned {
  id: string;
  /** Sem posição ainda (acabou de ser criada): vem depois das outras. */
  position: number | null;
}

/**
 * Posições novas para levar `id` ao lugar `to` entre as irmãs, dadas na ordem atual (E36). Em geral só a que se moveu
 * muda, para um valor entre as vizinhas; sem espaço entre elas, todas são numeradas de novo.
 */
export function reposition(
  siblings: readonly Positioned[],
  id: string,
  to: number,
): { id: string; position: number }[] {
  const from = siblings.findIndex((s) => s.id === id);
  if (from < 0 || from === to || to < 0 || to >= siblings.length) return [];
  const rest = siblings.filter((s) => s.id !== id);
  const before = to > 0 ? rest[to - 1]!.position : -Infinity;
  const after = to < rest.length ? rest[to]!.position : Infinity;
  if (before != null && after != null) {
    const position =
      before === -Infinity
        ? after - 1000
        : after === Infinity
          ? before + 1000
          : (before + after) / 2;
    if (position > before && position < after) return [{ id, position }];
  }
  const order = [...rest.slice(0, to), siblings[from]!, ...rest.slice(to)];
  return order.map((s, i) => ({ id: s.id, position: (i + 1) * 1000 }));
}
