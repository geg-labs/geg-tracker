/**
 * Semana planejada (PROPOSTA_PLANEJAMENTO.md §5 e §7; DOMAIN.md §6, E16).
 * A chave da semana é o dia em que ela começa (`users.week_start`, padrão 0 = domingo).
 */
import { addDays, weekday } from './time';
import type { Day } from './types';

/** Dia em que começa a semana de `day`. */
export function weekOf(day: Day, weekStart = 0): Day {
  return addDays(day, -((weekday(day) - weekStart + 7) % 7));
}

export interface PlanFacts {
  plannedDate: Day | null;
  plannedWeek: Day | null;
}

export type PlanAction = { type: 'day'; day: Day } | { type: 'week'; day: Day } | { type: 'clear' };

/**
 * Planejar: definir o dia limpa a semana (ela é derivada do dia); "só na semana" limpa o dia.
 * `week` aceita qualquer dia da semana e guarda o dia em que ela começa.
 */
export function plan(action: PlanAction, weekStart = 0): PlanFacts {
  if (action.type === 'day') return { plannedDate: action.day, plannedWeek: null };
  if (action.type === 'week')
    return { plannedDate: null, plannedWeek: weekOf(action.day, weekStart) };
  return { plannedDate: null, plannedWeek: null };
}

/** Semana efetiva da tarefa: a guardada ou a do dia planejado. */
export function effectiveWeek(p: PlanFacts, weekStart = 0): Day | null {
  if (p.plannedWeek != null) return p.plannedWeek;
  return p.plannedDate != null ? weekOf(p.plannedDate, weekStart) : null;
}
