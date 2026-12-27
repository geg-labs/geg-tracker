import { z } from 'zod';
import { Day } from './primitives';

export const TimeOfDay = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Formato HH:MM');

/**
 * Lembrete da tarefa (DOMAIN.md §5.12): numa hora, contada de uma das datas dela, ou num dia fixo. Na tarefa que repete,
 * a data é a de cada vez.
 */
export const TaskReminder = z.union([
  z
    .object({
      on: z.enum(['planned', 'target', 'deadline']),
      /** Dias antes da data; 0 = no próprio dia. */
      before: z.number().int().min(0).max(30),
      at: TimeOfDay,
    })
    .strict(),
  z.object({ on: z.literal('date'), day: Day, at: TimeOfDay }).strict(),
]);

/** Lembrete do hábito: todo dia, ou só em alguns dias da semana (0 = domingo). */
export const HabitReminder = z
  .object({
    at: TimeOfDay,
    weekdays: z.array(z.number().int().min(0).max(6)).min(1).max(7).optional(),
  })
  .strict();

export type TaskReminder = z.infer<typeof TaskReminder>;
export type HabitReminder = z.infer<typeof HabitReminder>;
