/**
 * Schema D1 (Drizzle). Espelha DOMAIN.md §3. Regras:
 * - toda tabela de dados do usuário tem `user_id` (multiusuário futuro);
 * - IDs UUIDv7 gerados no cliente; instantes em ms UTC (`*_at`); dias lógicos `YYYY-MM-DD` (`*_day`);
 * - nenhum "valor atual" ou "progresso" persistido, exceto em `goal_snapshots` (imutáveis).
 */
import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
  type AnySQLiteColumn,
} from 'drizzle-orm/sqlite-core';

const timestamps = {
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
};

const owner = () =>
  text('user_id')
    .notNull()
    .references(() => users.id);

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  username: text('username').notNull().unique(),
  name: text('name').notNull(),
  timezone: text('timezone').notNull().default('America/Sao_Paulo'),
  dayStart: text('day_start').notNull().default('04:00'),
  /** 0 = domingo … 6 = sábado. */
  weekStart: integer('week_start').notNull().default(0),
  /** JSON validado por `UserPreferences` (@geg/schemas); nulo = todos os padrões. */
  preferences: text('preferences', { mode: 'json' }),
  passwordHash: text('password_hash').notNull(),
  passwordSalt: text('password_salt').notNull(),
  passwordIterations: integer('password_iterations').notNull(),
  ...timestamps,
});

export const categories = sqliteTable(
  'categories',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    parentId: text('parent_id').references((): AnySQLiteColumn => categories.id),
    name: text('name').notNull(),
    color: text('color'),
    icon: text('icon'),
    sortOrder: integer('sort_order').notNull().default(0),
    archivedAt: integer('archived_at'),
    deletedAt: integer('deleted_at'),
    ...timestamps,
  },
  (t) => [index('categories_user_parent_idx').on(t.userId, t.parentId)],
);

export const tasks = sqliteTable(
  'tasks',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    parentTaskId: text('parent_task_id').references((): AnySQLiteColumn => tasks.id),
    categoryId: text('category_id').references(() => categories.id),
    title: text('title').notNull(),
    /** 0 (máxima) a 4 (baixa); nulo = sem prioridade. */
    priority: integer('priority'),
    estimateValue: real('estimate_value'),
    estimateUnit: text('estimate_unit', { enum: ['minute', 'hour', 'day', 'week', 'month'] }),
    /** Lugar entre as irmãs de mesma prioridade; nulo = o da criação (`created_at`). */
    sortOrder: real('sort_order'),
    isQuick: integer('is_quick', { mode: 'boolean' }).notNull().default(false),
    kind: text('kind', { enum: ['binary', 'quantity'] }).notNull(),
    unit: text('unit'),
    target: real('target'),
    /** Com subtarefas, é o status derivado delas (DOMAIN.md §4), gravado no mesmo batch. */
    status: text('status', { enum: ['todo', 'doing', 'paused', 'done', 'cancelled'] })
      .notNull()
      .default('todo'),
    createdDay: text('created_day').notNull(),
    completedAt: integer('completed_at'),
    completedDay: text('completed_day'),
    cancelledAt: integer('cancelled_at'),
    cancelledDay: text('cancelled_day'),
    plannedDate: text('planned_date'),
    /** Dia em que começa a semana planejada; só quando não há `planned_date`. */
    plannedWeek: text('planned_week'),
    targetDate: text('target_date'),
    deadline: text('deadline'),
    /** JSON: { freq, interval, by_weekday?, by_monthday?, until? } */
    recurrence: text('recurrence', { mode: 'json' }),
    /** JSON `TaskReminder`: a que horas avisar, contando de qual data. */
    reminder: text('reminder', { mode: 'json' }),
    /** Aparece também em Pra mim (DOMAIN.md §5.14). */
    leisure: integer('leisure', { mode: 'boolean' }).notNull().default(false),
    archivedAt: integer('archived_at'),
    deletedAt: integer('deleted_at'),
    ...timestamps,
  },
  (t) => [
    index('tasks_user_status_idx').on(t.userId, t.status),
    index('tasks_user_completed_day_idx').on(t.userId, t.completedDay),
    index('tasks_user_planned_idx').on(t.userId, t.plannedDate),
    index('tasks_user_planned_week_idx').on(t.userId, t.plannedWeek),
    index('tasks_parent_idx').on(t.parentTaskId),
    check(
      'tasks_status_check',
      sql`${t.status} in ('todo', 'doing', 'paused', 'done', 'cancelled')`,
    ),
    check('tasks_priority_check', sql`${t.priority} is null or ${t.priority} between 0 and 4`),
    check(
      'tasks_estimate_check',
      sql`(${t.estimateValue} is null) = (${t.estimateUnit} is null) and (${t.estimateUnit} is null or ${t.estimateUnit} in ('minute', 'hour', 'day', 'week', 'month'))`,
    ),
    check('tasks_planned_check', sql`${t.plannedDate} is null or ${t.plannedWeek} is null`),
    check('tasks_kind_check', sql`${t.kind} in ('binary', 'quantity')`),
  ],
);

/** Notas da tarefa em blocos (DOMAIN.md §3 TaskNote). Substituem `tasks.description`. */
export const taskNotes = sqliteTable(
  'task_notes',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    taskId: text('task_id')
      .notNull()
      .references(() => tasks.id),
    type: text('type', { enum: ['note', 'reminder', 'idea', 'question', 'link'] }).notNull(),
    body: text('body').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    deletedAt: integer('deleted_at'),
    ...timestamps,
  },
  (t) => [
    index('task_notes_task_idx').on(t.taskId, t.sortOrder),
    check(
      'task_notes_type_check',
      sql`${t.type} in ('note', 'reminder', 'idea', 'question', 'link')`,
    ),
  ],
);

export const taskOccurrences = sqliteTable(
  'task_occurrences',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    taskId: text('task_id')
      .notNull()
      .references(() => tasks.id),
    occurrenceDay: text('occurrence_day').notNull(),
    status: text('status', { enum: ['done', 'skipped'] }).notNull(),
    completedDay: text('completed_day'),
    ...timestamps,
  },
  (t) => [uniqueIndex('task_occurrences_task_day_uq').on(t.taskId, t.occurrenceDay)],
);

export const trackers = sqliteTable(
  'trackers',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    categoryId: text('category_id').references(() => categories.id),
    name: text('name').notNull(),
    description: text('description'),
    unit: text('unit'),
    valueType: text('value_type', { enum: ['boolean', 'number', 'duration', 'scale'] }).notNull(),
    aggregation: text('aggregation', { enum: ['sum', 'last'] })
      .notNull()
      .default('sum'),
    /** `habit`: registrado por dia, vive entre os meses. `progress`: número que um objetivo soma. */
    kind: text('kind', { enum: ['habit', 'progress'] })
      .notNull()
      .default('habit'),
    icon: text('icon'),
    /** Quanto vale um toque no "+"; nulo = a tela pergunta. */
    step: real('step'),
    /** JSON `HabitReminder`: a que horas avisar, e em que dias da semana. */
    reminder: text('reminder', { mode: 'json' }),
    /** Hábito: lugar na lista de hábitos; nulo vai para o fim. */
    sortOrder: integer('sort_order'),
    /** Hábito com quantidade: escala de cores dos dias; nulo usa a cor da área. */
    colorScale: text('color_scale'),
    archivedAt: integer('archived_at'),
    deletedAt: integer('deleted_at'),
    ...timestamps,
  },
  (t) => [index('trackers_user_idx').on(t.userId)],
);

export const trackerTargets = sqliteTable(
  'tracker_targets',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    trackerId: text('tracker_id')
      .notNull()
      .references(() => trackers.id),
    effectiveFrom: text('effective_from').notNull(),
    /** JSON: { type: 'daily' } | { type: 'weekdays', days } | { type: 'weekly_count', count } | { type: 'period_days', count } | { type: 'period_total', total } */
    frequency: text('frequency', { mode: 'json' }).notNull(),
    dailyGoal: real('daily_goal'),
    ...timestamps,
  },
  (t) => [uniqueIndex('tracker_targets_tracker_from_uq').on(t.trackerId, t.effectiveFrom)],
);

export const entries = sqliteTable(
  'entries',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    taskId: text('task_id').references(() => tasks.id),
    trackerId: text('tracker_id').references(() => trackers.id),
    day: text('day').notNull(),
    state: text('state', { enum: ['value', 'zero', 'skipped'] }).notNull(),
    value: real('value'),
    note: text('note'),
    deletedAt: integer('deleted_at'),
    ...timestamps,
  },
  (t) => [
    index('entries_user_day_idx').on(t.userId, t.day),
    index('entries_tracker_day_idx').on(t.trackerId, t.day),
    index('entries_task_day_idx').on(t.taskId, t.day),
    check('entries_one_target_check', sql`(${t.taskId} is null) <> (${t.trackerId} is null)`),
    check('entries_state_check', sql`${t.state} in ('value', 'zero', 'skipped')`),
  ],
);

export const goals = sqliteTable(
  'goals',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    title: text('title').notNull(),
    description: text('description'),
    motivation: text('motivation'),
    periodType: text('period_type', { enum: ['month', 'year'] }).notNull(),
    periodKey: text('period_key').notNull(),
    categoryId: text('category_id').references(() => categories.id),
    /** Como a da tarefa (0–4 ou nulo), independente dela. */
    priority: integer('priority'),
    parentGoalId: text('parent_goal_id').references((): AnySQLiteColumn => goals.id),
    continuedFromId: text('continued_from_id').references((): AnySQLiteColumn => goals.id),
    status: text('status', { enum: ['planned', 'active', 'closed'] })
      .notNull()
      .default('planned'),
    outcome: text('outcome', { enum: ['achieved', 'partial', 'not_achieved', 'abandoned'] }),
    outcomeNote: text('outcome_note'),
    /** Só no anual: como ele anda. `number` tem um GoalItem próprio; `steps`, as linhas de `goal_steps`. */
    trackMode: text('track_mode', { enum: ['number', 'steps', 'direction'] }),
    /** Lugar na ordem manual; nulo vai para o fim, na ordem em que nasceu. */
    sortOrder: integer('sort_order'),
    deletedAt: integer('deleted_at'),
    ...timestamps,
  },
  (t) => [
    index('goals_user_period_idx').on(t.userId, t.periodType, t.periodKey),
    index('goals_continued_from_idx').on(t.continuedFromId),
    index('goals_parent_idx').on(t.parentGoalId),
    check('goals_priority_check', sql`${t.priority} is null or ${t.priority} between 0 and 4`),
  ],
);

export const goalItems = sqliteTable(
  'goal_items',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    goalId: text('goal_id')
      .notNull()
      .references(() => goals.id),
    taskId: text('task_id').references(() => tasks.id),
    trackerId: text('tracker_id').references(() => trackers.id),
    commitment: real('commitment'),
    /** Compromisso antes da primeira mudança no período: vale o novo, o antigo fica guardado. */
    originalCommitment: real('original_commitment'),
    /** JSON { 'YYYY-MM-DD': quantidade }: dias agendados. É plano, nunca conta como feito. */
    plan: text('plan', { mode: 'json' }).$type<Record<string, number>>(),
    weight: real('weight').notNull().default(1),
    linkedAt: integer('linked_at').notNull(),
    /** Lugar dentro do objetivo; nulo vai para o fim, na ordem em que entrou. */
    sortOrder: integer('sort_order'),
    removedAt: integer('removed_at'),
    ...timestamps,
  },
  (t) => [
    index('goal_items_goal_idx').on(t.goalId),
    index('goal_items_task_idx').on(t.taskId),
    index('goal_items_tracker_idx').on(t.trackerId),
    check('goal_items_one_target_check', sql`(${t.taskId} is null) <> (${t.trackerId} is null)`),
  ],
);

/**
 * Passos de um objetivo anual e o plano do ano: em que mês cada um entra (`month`) e quanto do número cabe em cada
 * mês (`amount`). `done_day` é a data de conclusão; o progresso deriva dela. Sem `goal_id`, é só daquele mês.
 */
export const goalSteps = sqliteTable(
  'goal_steps',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    goalId: text('goal_id').references(() => goals.id),
    title: text('title').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    doneDay: text('done_day'),
    /** 'YYYY-MM' em que se pretende fazer. É intenção: nunca conta como feito. */
    month: text('month'),
    amount: real('amount'),
    /** Como estava no plano inicial, guardado uma vez: JSON { month, amount, title }. */
    initial: text('initial', { mode: 'json' }),
    /** Saiu do plano, mas continua no inicial. */
    dropped: integer('dropped', { mode: 'boolean' }).notNull().default(false),
    /** O que faltou no mês fechado já foi decidido. */
    settled: integer('settled', { mode: 'boolean' }).notNull().default(false),
    /** Só sem objetivo do ano. */
    categoryId: text('category_id').references(() => categories.id),
    /** O objetivo do mês que nasceu dele. */
    monthGoalId: text('month_goal_id').references(() => goals.id),
    deletedAt: integer('deleted_at'),
    ...timestamps,
  },
  (t) => [index('goal_steps_goal_idx').on(t.goalId, t.sortOrder)],
);

/** O que se quer fazer por gosto (DOMAIN.md §5.14). */
export const leisureItems = sqliteTable(
  'leisure_items',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    name: text('name').notNull(),
    icon: text('icon'),
    minutes: integer('minutes'),
    once: integer('once', { mode: 'boolean' }).notNull().default(false),
    lastDay: text('last_day'),
    deletedAt: integer('deleted_at'),
    ...timestamps,
  },
  (t) => [index('leisure_items_user_idx').on(t.userId)],
);

export const periodReviews = sqliteTable(
  'period_reviews',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    periodType: text('period_type', { enum: ['month', 'year'] }).notNull(),
    periodKey: text('period_key').notNull(),
    status: text('status', { enum: ['draft', 'completed'] })
      .notNull()
      .default('draft'),
    currentStep: integer('current_step').notNull().default(1),
    draftData: text('draft_data', { mode: 'json' }),
    notes: text('notes'),
    completedAt: integer('completed_at'),
    autoClosed: integer('auto_closed', { mode: 'boolean' }).notNull().default(false),
    ...timestamps,
  },
  (t) => [uniqueIndex('period_reviews_period_uq').on(t.userId, t.periodType, t.periodKey)],
);

/** Imutável: só é substituído quando o período é reaberto e revisado de novo. */
export const goalSnapshots = sqliteTable(
  'goal_snapshots',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    goalId: text('goal_id')
      .notNull()
      .references(() => goals.id),
    reviewId: text('review_id')
      .notNull()
      .references(() => periodReviews.id),
    periodProgress: real('period_progress'),
    cumulativeProgress: real('cumulative_progress'),
    items: text('items', { mode: 'json' }).notNull(),
    outcome: text('outcome', {
      enum: ['achieved', 'partial', 'not_achieved', 'abandoned'],
    }).notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('goal_snapshots_goal_idx').on(t.goalId, t.reviewId)],
);

export const reminders = sqliteTable(
  'reminders',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    targetType: text('target_type', { enum: ['task', 'tracker'] }).notNull(),
    targetId: text('target_id').notNull(),
    /** JSON: horário diário ou deslocamento relativo a planned_date/deadline. */
    rule: text('rule', { mode: 'json' }).notNull(),
    enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
    lastSentAt: integer('last_sent_at'),
    ...timestamps,
  },
  (t) => [index('reminders_user_enabled_idx').on(t.userId, t.enabled)],
);

export const pushDevices = sqliteTable('push_devices', {
  id: text('id').primaryKey(),
  userId: owner(),
  expoPushToken: text('expo_push_token').notNull().unique(),
  platform: text('platform').notNull(),
  lastSeenAt: integer('last_seen_at').notNull(),
  ...timestamps,
});

export const activityLog = sqliteTable(
  'activity_log',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    entity: text('entity').notNull(),
    entityId: text('entity_id').notNull(),
    action: text('action').notNull(),
    changes: text('changes', { mode: 'json' }),
    at: integer('at').notNull(),
  },
  (t) => [index('activity_log_entity_idx').on(t.entity, t.entityId)],
);

/** O id é o SHA-256 (hex) do token; o token em si nunca é armazenado. */
export const sessions = sqliteTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    client: text('client', { enum: ['web', 'app'] }).notNull(),
    createdAt: integer('created_at').notNull(),
    lastUsedAt: integer('last_used_at').notNull(),
    expiresAt: integer('expires_at').notNull(),
  },
  (t) => [index('sessions_user_idx').on(t.userId)],
);

export const loginAttempts = sqliteTable(
  'login_attempts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    ip: text('ip').notNull(),
    username: text('username').notNull(),
    success: integer('success', { mode: 'boolean' }).notNull(),
    at: integer('at').notNull(),
  },
  (t) => [
    index('login_attempts_ip_idx').on(t.ip, t.at),
    index('login_attempts_username_idx').on(t.username, t.at),
  ],
);

/** Ligação com a agenda (ADR 30 e 31): uma por usuário, apagada ao desconectar. */
export const calendarLinks = sqliteTable('calendar_links', {
  userId: owner().primaryKey(),
  /** `device`: quem lê a agenda é o app Android, que manda os eventos para `cache`. */
  source: text('source', { enum: ['google', 'device'] })
    .notNull()
    .default('google'),
  /** Cifrado (`calendar/secrets.ts`): quem lê o banco não consegue usá-lo. Vazio em `device`. */
  refreshToken: text('refresh_token').notNull(),
  /** Ids das agendas escolhidas; nulo = as marcadas no Google. */
  calendars: text('calendars', { mode: 'json' }),
  /** O Google recusou a autorização. */
  expiredAt: integer('expired_at'),
  /** Últimos eventos lidos (`CalendarEvent[]`) e quando. */
  cache: text('cache', { mode: 'json' }),
  cachedAt: integer('cached_at'),
  ...timestamps,
});
