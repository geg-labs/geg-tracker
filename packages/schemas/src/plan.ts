import { z } from 'zod';
import { Day, Id, Instant, PeriodKey, PeriodType, Priority } from './primitives';
import { HabitReminder } from './reminders';

/**
 * Hábitos, objetivos e revisão. A tela muda na hora e manda as linhas inteiras que mudaram
 * (`POST /plan/batch`); gravar de novo a mesma linha não muda nada. Excluir é `deleted: true`.
 */
const Title = z.string().trim().max(200);
const Quantity = z.number().finite().nonnegative();

/** Cores dos dias de um hábito com quantidade, do menor para o maior valor. Sem ela, a cor da área. */
export const COLOR_SCALES = ['green-red', 'red-green', 'blue-orange', 'yellow-purple'] as const;
export type ColorScale = (typeof COLOR_SCALES)[number];

export const TrackerRow = z.object({
  id: Id,
  categoryId: Id.nullable(),
  name: Title,
  unit: z.string().trim().max(40).nullable(),
  valueType: z.enum(['boolean', 'number']),
  kind: z.enum(['habit', 'progress']),
  icon: z.string().trim().max(40).nullable(),
  step: Quantity.nullable(),
  /** Só no hábito. Ausente (telas antigas): fica como estava. */
  reminder: HabitReminder.nullable().optional(),
  /** Lugar na lista de hábitos. Ausente (telas antigas): fica como estava. */
  sortOrder: z.number().int().nullable().optional(),
  /** Só no hábito. Ausente (telas antigas): fica como estava. */
  colorScale: z.enum(COLOR_SCALES).nullable().optional(),
  /** Dia em que nasceu: antes dele não há o que cobrar. */
  createdAt: Instant,
  archivedAt: Instant.nullable(),
  deleted: z.boolean(),
});

/** Meta mensal do hábito: dias cumpridos ou total somado. */
export const HabitFrequency = z.discriminatedUnion('type', [
  z.object({ type: z.literal('period_days'), count: Quantity }),
  z.object({ type: z.literal('period_total'), total: Quantity }),
]);

export const TargetRow = z.object({
  id: Id,
  trackerId: Id,
  effectiveFrom: Day,
  frequency: HabitFrequency,
  dailyGoal: Quantity.nullable(),
});

export const EntryRow = z
  .object({
    id: Id,
    trackerId: Id,
    day: Day,
    state: z.enum(['value', 'zero', 'skipped']),
    value: Quantity.nullable(),
    createdAt: Instant,
    deleted: z.boolean(),
  })
  .refine((e) => (e.state === 'value') === (e.value != null), 'value só com state "value"');

export const GoalRow = z
  .object({
    id: Id,
    title: Title,
    motivation: z.string().trim().max(2000).nullable(),
    periodType: PeriodType,
    periodKey: PeriodKey,
    categoryId: Id.nullable(),
    priority: Priority.nullable(),
    parentGoalId: Id.nullable(),
    continuedFromId: Id.nullable(),
    /** Só no anual. */
    trackMode: z.enum(['number', 'steps', 'direction']).nullable(),
    /** Lugar na ordem manual. Quem não manda (APK antigo) deixa como estava. */
    sortOrder: z.number().int().nullable().optional(),
    createdAt: Instant,
    deleted: z.boolean(),
  })
  .refine((g) => (g.periodType === 'year') === (g.periodKey.length === 4), 'período incoerente')
  .refine((g) => (g.periodType === 'year') === (g.trackMode != null), 'trackMode só no anual');

export const GoalItemRow = z
  .object({
    id: Id,
    goalId: Id,
    taskId: Id.nullable(),
    trackerId: Id.nullable(),
    commitment: Quantity.nullable(),
    originalCommitment: Quantity.nullable(),
    plan: z.record(Day, Quantity).nullable(),
    linkedAt: Instant,
    /** Lugar dentro do objetivo. Ausente (telas antigas): fica como estava. */
    sortOrder: z.number().int().nullable().optional(),
    removed: z.boolean(),
  })
  .refine((i) => (i.taskId == null) !== (i.trackerId == null), 'tarefa ou tracker, um só');

const MonthKey = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
/** Um passo do objetivo do ano, ou a parte do número que cabe num mês. O plano é intenção: não conta como feito. */
export const GoalStepRow = z.object({
  id: Id,
  /** Nulo: só daquele mês, sem objetivo do ano. */
  goalId: Id.nullable(),
  title: Title,
  sortOrder: z.number().int(),
  doneDay: Day.nullable(),
  // Ausentes (telas antigas): ficam como estavam.
  month: MonthKey.nullable().optional(),
  amount: Quantity.nullable().optional(),
  /** Como estava no plano inicial; guardado uma vez. */
  initial: z
    .object({ month: MonthKey, amount: Quantity.nullable(), title: Title })
    .nullable()
    .optional(),
  /** Saiu do plano, mas continua no inicial. */
  dropped: z.boolean().optional(),
  /** O que faltou no mês fechado já foi decidido. */
  settled: z.boolean().optional(),
  /** Só sem objetivo do ano. */
  categoryId: Id.nullable().optional(),
  /** O objetivo do mês que nasceu dele. */
  monthGoalId: Id.nullable().optional(),
  deleted: z.boolean(),
});

/** O que a pessoa decidiu ao fechar o mês. */
export const ReviewData = z.object({
  /** Como foi cada área: 1 mal, 2 normal, 3 bem. */
  areas: z.record(Id, z.union([z.literal(1), z.literal(2), z.literal(3)])).default({}),
  /** Objetivos que não seguem para o mês seguinte. */
  ended: z.array(Id).max(200).default([]),
  /** Objetivos do mês seguinte que vieram deste: só o que faltava, ou tudo de novo. */
  carried: z.record(Id, z.enum(['rest', 'same'])).default({}),
  /** O mês seguinte já foi decidido. */
  decided: z.boolean().default(false),
  /** Só no ano: quando o plano inicial foi guardado e a meta de cada objetivo naquele dia. */
  yearPlan: z.object({ day: Day, targets: z.record(Id, Quantity) }).optional(),
});

export const ReviewRow = z.object({
  id: Id,
  periodType: PeriodType,
  periodKey: PeriodKey,
  data: ReviewData,
});

/** Algo que se quer fazer por gosto, na aba Tempo livre. Não é tarefa: não tem data, prioridade nem atraso. */
export const LeisureRow = z.object({
  id: Id,
  name: Title,
  icon: z.string().trim().max(40).nullable(),
  /** Quanto leva; vazio cabe em qualquer tempo. */
  minutes: z.number().int().positive().max(1440).nullable(),
  /** Feito uma vez, sai da lista. */
  once: z.boolean(),
  /** Dia da última vez. Só serve para variar as sugestões. */
  lastDay: Day.nullable(),
  createdAt: Instant,
  deleted: z.boolean(),
});

/** Linhas a gravar, no máximo 200 por vez, num único batch atômico. */
export const PlanBatch = z
  .object({
    trackers: z.array(TrackerRow).default([]),
    targets: z.array(TargetRow).default([]),
    entries: z.array(EntryRow).default([]),
    goals: z.array(GoalRow).default([]),
    items: z.array(GoalItemRow).default([]),
    steps: z.array(GoalStepRow).default([]),
    reviews: z.array(ReviewRow).default([]),
    leisure: z.array(LeisureRow).default([]),
  })
  .strict()
  .refine((b) => Object.values(b).reduce((s, xs) => s + xs.length, 0) <= 200, 'até 200 linhas');

/** O plano de uma tarefa mudou: o de antes e o de depois. Só leitura; quem grava é a rota das tarefas. */
export interface PlanChangeRow {
  taskId: string;
  at: number;
  from: { date: string | null; week: string | null };
  to: { date: string | null; week: string | null };
}

/** Tudo o que está vivo (sem as linhas excluídas). */
export interface PlanDto {
  trackers: TrackerRow[];
  targets: TargetRow[];
  entries: EntryRow[];
  goals: GoalRow[];
  items: GoalItemRow[];
  steps: GoalStepRow[];
  reviews: ReviewRow[];
  leisure: LeisureRow[];
  planChanges?: PlanChangeRow[];
}

export type TrackerRow = z.infer<typeof TrackerRow>;
export type TargetRow = z.infer<typeof TargetRow>;
export type EntryRow = z.infer<typeof EntryRow>;
export type GoalRow = z.infer<typeof GoalRow>;
export type GoalItemRow = z.infer<typeof GoalItemRow>;
export type GoalStepRow = z.infer<typeof GoalStepRow>;
export type ReviewData = z.infer<typeof ReviewData>;
export type ReviewRow = z.infer<typeof ReviewRow>;
export type LeisureRow = z.infer<typeof LeisureRow>;
export type PlanBatch = z.input<typeof PlanBatch>;
