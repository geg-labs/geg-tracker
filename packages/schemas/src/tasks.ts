import { z } from 'zod';
import { Day, EstimateUnit, Id, Instant, NoteType, Priority, TaskStatus } from './primitives';
import { TaskReminder } from './reminders';

export const Estimate = z.object({ value: z.number().positive().max(100_000), unit: EstimateUnit });

/** Planejar (DOMAIN.md §3 Task): dia, só a semana (qualquer dia dela) ou limpar. */
export const PlanAction = z.discriminatedUnion('type', [
  z.object({ type: z.literal('day'), day: Day }),
  z.object({ type: z.literal('week'), day: Day }),
  z.object({ type: z.literal('clear') }),
]);

/**
 * Regra de repetição (DOMAIN.md §3 "Recorrência"). A tarefa com regra é a série; as vezes são virtuais e só os
 * registros (feita/pulada) são gravados, em `task_occurrences`.
 */
export const Recurrence = z
  .object({
    mode: z.enum(['calendar', 'after_done']),
    freq: z.enum(['day', 'week', 'month', 'year']),
    interval: z.number().int().min(1).max(999),
    weekdays: z.array(z.number().int().min(0).max(6)).min(1).max(7).optional(),
    monthDay: z.number().int().min(1).max(31).optional(),
    dateRole: z.enum(['deadline', 'planned']),
    start: Day,
    until: Day.nullable().optional(),
    count: z.number().int().min(1).max(10_000).nullable().optional(),
  })
  .strict()
  .refine((r) => r.until == null || r.until >= r.start, {
    message: 'until antes de start',
    path: ['until'],
  });

/** Registro de uma vez da série: feita (com o dia em que foi feita) ou pulada. */
export const OccurrenceStatus = z.enum(['done', 'skipped']);
export const OccurrenceDto = z.object({
  taskId: Id,
  day: Day,
  status: OccurrenceStatus,
  completedDay: Day.nullable(),
});

export const TaskDto = z.object({
  id: Id,
  parentTaskId: Id.nullable(),
  categoryId: Id.nullable(),
  title: z.string(),
  priority: Priority.nullable(),
  estimate: Estimate.nullable(),
  /** Lugar entre as irmãs de mesma prioridade; nulo = o da criação (`createdAt`). */
  sortOrder: z.number().nullable(),
  isQuick: z.boolean(),
  kind: z.enum(['binary', 'quantity']),
  status: TaskStatus,
  createdDay: Day,
  completedAt: Instant.nullable(),
  completedDay: Day.nullable(),
  cancelledAt: Instant.nullable(),
  cancelledDay: Day.nullable(),
  plannedDate: Day.nullable(),
  plannedWeek: Day.nullable(),
  targetDate: Day.nullable(),
  deadline: Day.nullable(),
  recurrence: Recurrence.nullable(),
  reminder: TaskReminder.nullable(),
  /** Aparece também em Pra mim, na aba Tempo livre. */
  leisure: z.boolean(),
  archivedAt: Instant.nullable(),
  createdAt: Instant,
  updatedAt: Instant,
});

export const NoteDto = z.object({
  id: Id,
  taskId: Id,
  type: NoteType,
  body: z.string(),
  sortOrder: z.number().int(),
});

/** Lista de tarefas com as notas e os registros das séries (achatados, ligados por `taskId`). */
export const TaskList = z.object({
  tasks: z.array(TaskDto),
  notes: z.array(NoteDto),
  occurrences: z.array(OccurrenceDto).optional(),
});

const Title = z.string().trim().min(1).max(500);
export const NoteInput = z.object({ id: Id, type: NoteType, body: z.string().max(20_000) });

export const CreateTask = z.object({
  id: Id,
  parentTaskId: Id.nullable().optional(),
  categoryId: Id.nullable().optional(),
  title: Title,
  priority: Priority.nullable().optional(),
  estimate: Estimate.nullable().optional(),
  sortOrder: z.number().nullable().optional(),
  isQuick: z.boolean().optional(),
  status: TaskStatus.optional(),
  plan: PlanAction.optional(),
  targetDate: Day.nullable().optional(),
  deadline: Day.nullable().optional(),
  recurrence: Recurrence.nullable().optional(),
  reminder: TaskReminder.nullable().optional(),
  leisure: z.boolean().optional(),
  notes: z.array(NoteInput).max(200).optional(),
});

export const UpdateTask = z
  .object({
    title: Title,
    priority: Priority.nullable(),
    estimate: Estimate.nullable(),
    sortOrder: z.number().nullable(),
    isQuick: z.boolean(),
    categoryId: Id.nullable(),
    /** Mover: outra mãe, ou `null` para virar tarefa de primeiro nível. */
    parentTaskId: Id.nullable(),
    status: TaskStatus,
    /** Dia de conclusão retroativo (só com a tarefa concluída ou sendo concluída). */
    completedDay: Day,
    plan: PlanAction,
    targetDate: Day.nullable(),
    deadline: Day.nullable(),
    /** Regra de repetição; `null` volta a ser tarefa comum (com as datas enviadas no mesmo pedido). */
    recurrence: Recurrence.nullable(),
    reminder: TaskReminder.nullable(),
    leisure: z.boolean(),
    archived: z.boolean(),
  })
  .partial()
  .strict();

/** Marca uma vez da série (`PUT /tasks/:id/occurrences/:day`). `completedDay` só com `done` (padrão: hoje). */
export const OccurrencePut = z
  .object({ status: OccurrenceStatus, completedDay: Day.optional() })
  .strict()
  .refine((o) => o.status === 'done' || o.completedDay === undefined, {
    message: 'completedDay só com done',
  });

/** Várias vezes de uma vez, num único `batch()`. `status: null` desfaz o registro. */
export const OccurrenceBatch = z.object({
  items: z
    .array(
      z
        .object({
          taskId: Id,
          day: Day,
          status: OccurrenceStatus.nullable(),
          completedDay: Day.optional(),
        })
        .strict(),
    )
    .min(1)
    .max(200),
});

/** Ação em lote (seleção 8d): um único `batch()`; um item inválido não aplica nada. */
export const BatchUpdate = z.object({
  ids: z.array(Id).min(1).max(200),
  patch: z
    .object({
      status: TaskStatus,
      priority: Priority.nullable(),
      categoryId: Id.nullable(),
      plan: PlanAction,
      deadline: Day.nullable(),
      delete: z.literal(true),
    })
    .partial()
    .strict()
    .refine((p) => Object.keys(p).length > 0, 'patch vazio'),
});

export const NotesPut = z.object({ notes: z.array(NoteInput).max(200) });

export const HistoryQuery = z.object({ from: Day, to: Day });

export type Estimate = z.infer<typeof Estimate>;
export type PlanAction = z.infer<typeof PlanAction>;
export type TaskDto = z.infer<typeof TaskDto>;
export type NoteDto = z.infer<typeof NoteDto>;
export type TaskList = z.infer<typeof TaskList>;
export type NoteInput = z.infer<typeof NoteInput>;
export type CreateTask = z.infer<typeof CreateTask>;
export type UpdateTask = z.infer<typeof UpdateTask>;
export type BatchUpdate = z.infer<typeof BatchUpdate>;
export type Recurrence = z.infer<typeof Recurrence>;
export type OccurrenceDto = z.infer<typeof OccurrenceDto>;
export type OccurrencePut = z.infer<typeof OccurrencePut>;
export type OccurrenceBatch = z.infer<typeof OccurrenceBatch>;
