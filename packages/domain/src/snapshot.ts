import type { GoalProgress } from './progress/goal';

export type Outcome = 'achieved' | 'partial' | 'not_achieved' | 'abandoned';

export interface SnapshotItem {
  id: string;
  status: 'applicable' | 'not_applicable';
  reason?: string;
  numerator?: number;
  denominator?: number;
  value?: number;
}

export interface GoalSnapshotData {
  periodProgress: number | null;
  cumulativeProgress: number | null;
  items: SnapshotItem[];
}

const EPS = 1e-9;

/** Monta os dados imutáveis de um GoalSnapshot (DOMAIN.md §3, §5.8). */
export function buildSnapshot(
  period: GoalProgress,
  cumulativeProgress: number | null,
): GoalSnapshotData {
  return {
    periodProgress: period.value,
    cumulativeProgress,
    items: period.items.map(({ id, progress }) =>
      progress.status === 'applicable'
        ? {
            id,
            status: 'applicable',
            numerator: progress.numerator,
            denominator: progress.denominator,
            value: progress.value,
          }
        : { id, status: 'not_applicable', reason: progress.reason },
    ),
  };
}

function near(a: number | null | undefined, b: number | null | undefined): boolean {
  if (a == null || b == null) return a == b;
  return Math.abs(a - b) < EPS;
}

/**
 * Verdadeiro quando o cálculo ao vivo diverge do snapshot (por registros retroativos).
 * A UI mostra o aviso e oferece reabrir o período.
 */
export function snapshotDiverges(snapshot: GoalSnapshotData, live: GoalSnapshotData): boolean {
  if (!near(snapshot.periodProgress, live.periodProgress)) return true;
  if (snapshot.items.length !== live.items.length) return true;
  const byId = new Map(live.items.map((i) => [i.id, i]));
  return snapshot.items.some((s) => {
    const l = byId.get(s.id);
    return (
      !l ||
      l.status !== s.status ||
      !near(l.numerator, s.numerator) ||
      !near(l.denominator, s.denominator)
    );
  });
}

/** Outcome do fechamento automático (DOMAIN.md §5.8). */
export function autoOutcome(periodProgress: number | null): Outcome {
  if (periodProgress == null || periodProgress <= EPS) return 'not_achieved';
  return periodProgress >= 1 - EPS ? 'achieved' : 'partial';
}
