import type { Day } from './types';

/** Algo que se quer fazer por gosto (DOMAIN.md §5.14). */
export interface LeisureLike {
  /** Quanto leva, em minutos; `null` cabe em qualquer tempo. */
  minutes: number | null;
  /** Feito uma vez, sai da lista. */
  once: boolean;
  /** Dia da última vez; `null` é nunca. */
  lastDay: Day | null;
}

/**
 * A ordem das sugestões: a que não se faz há mais tempo vem antes (nunca feita primeiro) e, a cada três, uma é das que se
 * fazem uma vez só. Empate: a ordem da lista.
 */
export function leisureQueue<T extends LeisureLike>(items: T[], available: number | null): T[] {
  const fits = items.filter(
    (x) => available == null || x.minutes == null || x.minutes <= available,
  );
  const day = (x: T) => x.lastDay ?? '';
  const often = fits
    .filter((x) => !x.once)
    .sort((a, b) => (day(a) < day(b) ? -1 : day(a) > day(b) ? 1 : 0));
  const once = fits.filter((x) => x.once);
  const out: T[] = [];
  while (often.length || once.length) out.push(...often.splice(0, 2), ...once.splice(0, 1));
  return out;
}
