import type { EntryFacts, SubtaskFacts, TaskFacts } from '../src';

export function binaryTask(id: string, opts: Partial<TaskFacts> = {}): TaskFacts {
  const status = opts.status ?? (opts.completedDay ? 'done' : 'open');
  return { id, kind: 'binary', createdDay: '2025-11-20', ...opts, status };
}

export function subtask(id: string, opts: Partial<SubtaskFacts> = {}): SubtaskFacts {
  const status =
    opts.status ?? (opts.completedDay ? 'done' : opts.cancelledDay ? 'cancelled' : 'open');
  return { id, createdDay: '2025-11-20', ...opts, status };
}

export function value(day: string, v = 1, createdAt = 0): EntryFacts {
  return { day, state: 'value', value: v, createdAt };
}

/** `n` entries de valor 1 a partir de `firstDay`, um por dia. */
export function series(firstDay: string, n: number): EntryFacts[] {
  const [y, m, d] = firstDay.split('-').map(Number);
  return Array.from({ length: n }, (_, i) => {
    const date = new Date(Date.UTC(y!, m! - 1, d! + i));
    return value(date.toISOString().slice(0, 10));
  });
}
