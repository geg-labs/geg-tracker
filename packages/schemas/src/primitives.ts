import { z } from 'zod';

const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Identificador UUIDv7 gerado no cliente. */
export const Id = z.string().regex(UUID_V7, 'UUIDv7 inválido');

/** Dia lógico `YYYY-MM-DD` (ver DOMAIN.md §2). */
export const Day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato YYYY-MM-DD')
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
  }, 'Data inexistente');

/** Instante em ms UTC. */
export const Instant = z.number().int().nonnegative();

/** Hora de virada do dia `HH:MM`. */
export const DayStart = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Formato HH:MM');

export const PeriodType = z.enum(['month', 'year']);

/** `2026-01` para mês, `2026` para ano. */
export const PeriodKey = z.string().regex(/^\d{4}(-(0[1-9]|1[0-2]))?$/);

export type Id = z.infer<typeof Id>;
export type Day = z.infer<typeof Day>;
export type Instant = z.infer<typeof Instant>;
export type PeriodType = z.infer<typeof PeriodType>;
