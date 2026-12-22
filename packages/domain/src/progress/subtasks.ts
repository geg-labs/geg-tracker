import { inWindow, type Window } from '../period';
import type { SubtaskFacts } from '../types';

export interface SubtaskCounts {
  numerator: number;
  denominator: number;
}

/**
 * Folhas de uma árvore de subtarefas (DOMAIN.md §5.2, E26): as subtarefas, em qualquer nível, que não têm
 * subtarefas. São elas que contam no progresso da mãe; uma subtarefa com subtarefas conta pelas dela.
 */
export function leavesOf<T>(root: T, childrenOf: (t: T) => readonly T[] | undefined): T[] {
  return (childrenOf(root) ?? []).flatMap((k) =>
    childrenOf(k)?.length ? leavesOf(k, childrenOf) : [k],
  );
}

/**
 * Progresso de subtarefas numa janela (DOMAIN.md §5.2).
 *
 * Recebe as folhas (`leavesOf`). Entram no denominador as subtarefas que, durante a janela, estavam pendentes ou foram concluídas:
 * - criadas até o fim da janela;
 * - não concluídas antes do início da janela;
 * - não canceladas até o fim da janela.
 * O numerador conta as concluídas dentro da janela.
 */
export function subtaskCounts(subtasks: SubtaskFacts[], w: Window): SubtaskCounts {
  let numerator = 0;
  let denominator = 0;
  for (const s of subtasks) {
    if (s.createdDay > w.end) continue;
    if (s.completedDay != null && s.completedDay < w.start) continue;
    if (s.cancelledDay != null && s.cancelledDay <= w.end) continue;
    denominator++;
    if (inWindow(s.completedDay, w)) numerator++;
  }
  return { numerator, denominator };
}
