/**
 * Fatos de entrada do motor de domínio. São estruturas simples, desacopladas do ORM:
 * a API (ou o app) converte suas linhas para estes tipos antes de calcular.
 * Ver DOMAIN.md §3.
 */

/** Dia lógico `YYYY-MM-DD`. */
export type Day = string;

export type TaskStatus = 'open' | 'done' | 'cancelled';

export interface TaskFacts {
  id: string;
  kind: 'binary' | 'quantity';
  status: TaskStatus;
  createdDay: Day;
  completedDay?: Day | null;
  cancelledDay?: Day | null;
  /** Apenas `quantity`. Nulo = só acompanhamento. */
  target?: number | null;
}

/** Subtarefas são sempre binárias (DOMAIN.md §3, Task). */
export interface SubtaskFacts {
  id: string;
  status: TaskStatus;
  createdDay: Day;
  completedDay?: Day | null;
  cancelledDay?: Day | null;
}

export type EntryState = 'value' | 'zero' | 'skipped';

export interface EntryFacts {
  day: Day;
  state: EntryState;
  /** Número; booleano = 1; duração em minutos; escala 1–5. Nulo para `skipped`. */
  value?: number | null;
  /** Instante de criação (ms). Desempata a agregação `last`. */
  createdAt?: number;
}

export type TrackerAggregation = 'sum' | 'last';

export interface TrackerFacts {
  id: string;
  aggregation: TrackerAggregation;
}

export type TrackerFrequency =
  | { type: 'daily' }
  | { type: 'weekdays'; days: number[] } // 0 = domingo … 6 = sábado
  | { type: 'weekly_count'; count: number }
  | { type: 'period_total'; total: number };

export interface TrackerTargetFacts {
  effectiveFrom: Day;
  frequency: TrackerFrequency;
  /** Valor diário mínimo para o dia ser cumprido. Nulo = basta registrar um valor. */
  dailyGoal?: number | null;
}

export type GoalItemInput =
  | {
      id: string;
      kind: 'task';
      weight?: number;
      task: TaskFacts;
      subtasks?: SubtaskFacts[];
      entries?: EntryFacts[];
      /** `binary` sem subtarefas: 1 (ou nulo); com subtarefas: ignorado; `quantity`: obrigatório. */
      commitment?: number | null;
    }
  | {
      id: string;
      kind: 'tracker';
      weight?: number;
      tracker: TrackerFacts;
      entries: EntryFacts[];
      targets: TrackerTargetFacts[];
      commitment: number;
    };
