import { addDays, diffDays } from './time';
import type { Day } from './types';

export interface PaceInput {
  /** Meta ou compromisso. */
  target: number;
  /** Realizado até hoje (dentro da janela). */
  realized: number;
  start: Day;
  end: Day;
  today: Day;
}

export interface Pace {
  elapsedDays: number;
  totalDays: number;
  remainingDays: number;
  /** Quantidade esperada até hoje no ritmo linear. */
  expected: number;
  expectedRatio: number;
  realizedRatio: number;
  /** Por dia. */
  currentRate: number;
  /** Por dia; nulo quando não há dias restantes e ainda falta algo. */
  requiredRate: number | null;
  /** Quantidade prevista no fim, mantendo o ritmo atual. */
  forecast: number;
  /** Data estimada de conclusão; nula se o ritmo é zero. Igual a hoje se já atingiu. */
  estimatedCompletion: Day | null;
}

const EPS = 1e-9;

/** Ritmo e previsão lineares (DOMAIN.md §5.7). São sempre estimativas. */
export function pace(input: PaceInput): Pace {
  const { target, realized, start, end } = input;
  const totalDays = diffDays(start, end) + 1;
  const today = input.today < start ? start : input.today > end ? end : input.today;
  const elapsedDays = Math.max(diffDays(start, today) + 1, 1);
  const remainingDays = totalDays - elapsedDays;
  const missing = Math.max(target - realized, 0);
  const currentRate = realized / elapsedDays;

  let estimatedCompletion: Day | null;
  if (missing <= EPS) estimatedCompletion = input.today;
  else if (currentRate <= 0) estimatedCompletion = null;
  else estimatedCompletion = addDays(input.today, Math.ceil(missing / currentRate - EPS));

  return {
    elapsedDays,
    totalDays,
    remainingDays,
    expected: (target * elapsedDays) / totalDays,
    expectedRatio: elapsedDays / totalDays,
    realizedRatio: target > 0 ? realized / target : 0,
    currentRate,
    requiredRate: missing <= EPS ? 0 : remainingDays > 0 ? missing / remainingDays : null,
    forecast: realized + currentRate * remainingDays,
    estimatedCompletion,
  };
}
