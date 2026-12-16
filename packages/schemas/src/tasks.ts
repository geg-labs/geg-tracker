import { z } from 'zod';
import { Day, EstimateUnit, Id, Instant, NoteType, Priority, TaskStatus } from './primitives';

export const Estimate = z.object({ value: z.number().positive().max(100_000), unit: EstimateUnit });

/** Planejar (DOMAIN.md §3 Task): dia, só a semana (qualquer dia dela) ou limpar. */
export const PlanAction = z.discriminatedUnion('type', [
  z.object({ type: z.literal('day'), day: Day }),
  z.object({ type: z.literal('week'), day: Day }),
  z.object({ type: z.literal('clear') }),
]);

export const TaskDto = z.object({
  id: Id,
  parentTaskId: Id.nullable(),
  categoryId: Id.nullable(),
  title: z.string(),
  priority: Priority.nullable(),
  estimate: Estimate.nullable(),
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

/** Lista de tarefas com as notas (achatadas, ligadas por `taskId`). */
export const TaskList = z.object({ tasks: z.array(TaskDto), notes: z.array(NoteDto) });

const Title = z.string().trim().min(1).max(500);
export const NoteInput = z.object({ id: Id, type: NoteType, body: z.string().max(20_000) });

export const CreateTask = z.object({
  id: Id,
  parentTaskId: Id.nullable().optional(),
  categoryId: Id.nullable().optional(),
  title: Title,
  priority: Priority.nullable().optional(),
  estimate: Estimate.nullable().optional(),
  isQuick: z.boolean().optional(),
  status: TaskStatus.optional(),
  plan: PlanAction.optional(),
  targetDate: Day.nullable().optional(),
  deadline: Day.nullable().optional(),
  notes: z.array(NoteInput).max(200).optional(),
});

export const UpdateTask = z
  .object({
    title: Title,
    priority: Priority.nullable(),
    estimate: Estimate.nullable(),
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
    archived: z.boolean(),
  })
  .partial()
  .strict();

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
