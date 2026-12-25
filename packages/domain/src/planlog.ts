/**
 * O que as mudanças de plano de uma tarefa dizem (DOMAIN.md §5.10): quantas vezes ela foi adiada e em que dias esteve
 * no plano. Cada mudança guarda o plano de antes e o de depois; nada disso é um contador salvo.
 */
import { addDays } from './time';
import type { Day } from './types';

/** Um dia, uma semana (o dia em que começa) ou nada. */
export interface PlanSpot {
  date: Day | null;
  week: Day | null;
}
export interface PlanChange {
  /** Dia lógico em que o plano mudou. */
  day: Day;
  from: PlanSpot;
  to: PlanSpot;
}

/** Uma mudança por dia: do plano que o dia encontrou ao que ele deixou. Ida e volta no mesmo dia não é mudança. */
export function dailyPlanChanges(changes: PlanChange[]): PlanChange[] {
  const byDay = new Map<Day, PlanChange>();
  for (const c of changes) {
    const seen = byDay.get(c.day);
    byDay.set(c.day, seen ? { ...seen, to: c.to } : c);
  }
  return [...byDay.values()].filter(
    ({ from, to }) => from.date !== to.date || from.week !== to.week,
  );
}

/** Foi para depois. Tirar a data, ou trocar o dia pela mesma semana, não é adiar. */
export function isPostponement({ from, to }: PlanChange): boolean {
  const end = from.date ?? (from.week && addDays(from.week, 6));
  const start = to.date ?? to.week;
  return end != null && start != null && start > end;
}

export const postponements = (changes: PlanChange[]): PlanChange[] =>
  dailyPlanChanges(changes).filter(isPostponement);

/** Os dias em que a tarefa esteve no plano: o de agora e os que ela deixou no próprio dia ou depois. */
export function plannedDays(current: Day | null, changes: PlanChange[]): Day[] {
  const left = dailyPlanChanges(changes).flatMap(({ day, from }) =>
    from.date != null && day >= from.date ? [from.date] : [],
  );
  return [...new Set(current == null ? left : [...left, current])].sort();
}
