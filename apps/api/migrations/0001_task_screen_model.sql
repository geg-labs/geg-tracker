-- Modelo da tela Tarefas (TAREFAS.md §9, DOMAIN.md §3–§4). Gerada pelo drizzle-kit e corrigida à mão
-- antes de qualquer aplicação: o INSERT gerado lia colunas novas da tabela antiga. Mapeia os valores
-- antigos (status open → todo; prioridade high/medium/low → 2/3/4, none → nulo) e copia a descrição
-- não vazia para uma nota (o id da nota reaproveita o da tarefa, que é UUIDv7 e único).
PRAGMA defer_foreign_keys = on;--> statement-breakpoint
CREATE TABLE `task_notes` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`task_id` text NOT NULL,
	`type` text NOT NULL,
	`body` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`deleted_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "task_notes_type_check" CHECK("task_notes"."type" in ('note', 'reminder', 'idea', 'question', 'link'))
);
--> statement-breakpoint
CREATE INDEX `task_notes_task_idx` ON `task_notes` (`task_id`,`sort_order`);--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_tasks` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`parent_task_id` text,
	`category_id` text,
	`title` text NOT NULL,
	`priority` integer,
	`estimate_value` real,
	`estimate_unit` text,
	`is_quick` integer DEFAULT false NOT NULL,
	`kind` text NOT NULL,
	`unit` text,
	`target` real,
	`status` text DEFAULT 'todo' NOT NULL,
	`created_day` text NOT NULL,
	`completed_at` integer,
	`completed_day` text,
	`cancelled_at` integer,
	`cancelled_day` text,
	`planned_date` text,
	`planned_week` text,
	`target_date` text,
	`deadline` text,
	`recurrence` text,
	`archived_at` integer,
	`deleted_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`parent_task_id`) REFERENCES `tasks`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "tasks_status_check" CHECK("__new_tasks"."status" in ('todo', 'doing', 'paused', 'done', 'cancelled')),
	CONSTRAINT "tasks_priority_check" CHECK("__new_tasks"."priority" is null or "__new_tasks"."priority" between 0 and 4),
	CONSTRAINT "tasks_estimate_check" CHECK(("__new_tasks"."estimate_value" is null) = ("__new_tasks"."estimate_unit" is null) and ("__new_tasks"."estimate_unit" is null or "__new_tasks"."estimate_unit" in ('minute', 'hour', 'day', 'week', 'month'))),
	CONSTRAINT "tasks_planned_check" CHECK("__new_tasks"."planned_date" is null or "__new_tasks"."planned_week" is null),
	CONSTRAINT "tasks_kind_check" CHECK("__new_tasks"."kind" in ('binary', 'quantity'))
);
--> statement-breakpoint
INSERT INTO `__new_tasks`("id", "user_id", "parent_task_id", "category_id", "title", "priority", "is_quick", "kind", "unit", "target", "status", "created_day", "completed_at", "completed_day", "cancelled_at", "cancelled_day", "planned_date", "target_date", "deadline", "recurrence", "archived_at", "deleted_at", "created_at", "updated_at") SELECT "id", "user_id", "parent_task_id", "category_id", "title", CASE "priority" WHEN 'high' THEN 2 WHEN 'medium' THEN 3 WHEN 'low' THEN 4 ELSE NULL END, 0, "kind", "unit", "target", CASE "status" WHEN 'open' THEN 'todo' ELSE "status" END, "created_day", "completed_at", "completed_day", "cancelled_at", "cancelled_day", "planned_date", "target_date", "deadline", "recurrence", "archived_at", "deleted_at", "created_at", "updated_at" FROM `tasks`;--> statement-breakpoint
INSERT INTO `task_notes`("id", "user_id", "task_id", "type", "body", "sort_order", "created_at", "updated_at") SELECT "id", "user_id", "id", 'note', "description", 0, "created_at", "updated_at" FROM `tasks` WHERE trim(coalesce("description", '')) <> '';--> statement-breakpoint
DROP TABLE `tasks`;--> statement-breakpoint
ALTER TABLE `__new_tasks` RENAME TO `tasks`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `tasks_user_status_idx` ON `tasks` (`user_id`,`status`);--> statement-breakpoint
CREATE INDEX `tasks_user_completed_day_idx` ON `tasks` (`user_id`,`completed_day`);--> statement-breakpoint
CREATE INDEX `tasks_user_planned_idx` ON `tasks` (`user_id`,`planned_date`);--> statement-breakpoint
CREATE INDEX `tasks_user_planned_week_idx` ON `tasks` (`user_id`,`planned_week`);--> statement-breakpoint
CREATE INDEX `tasks_parent_idx` ON `tasks` (`parent_task_id`);--> statement-breakpoint
CREATE TABLE `__new_goals` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`motivation` text,
	`period_type` text NOT NULL,
	`period_key` text NOT NULL,
	`category_id` text,
	`priority` integer,
	`parent_goal_id` text,
	`continued_from_id` text,
	`status` text DEFAULT 'planned' NOT NULL,
	`outcome` text,
	`outcome_note` text,
	`deleted_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`parent_goal_id`) REFERENCES `goals`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`continued_from_id`) REFERENCES `goals`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "goals_priority_check" CHECK("__new_goals"."priority" is null or "__new_goals"."priority" between 0 and 4)
);
--> statement-breakpoint
INSERT INTO `__new_goals`("id", "user_id", "title", "description", "motivation", "period_type", "period_key", "category_id", "priority", "parent_goal_id", "continued_from_id", "status", "outcome", "outcome_note", "deleted_at", "created_at", "updated_at") SELECT "id", "user_id", "title", "description", "motivation", "period_type", "period_key", "category_id", CASE "priority" WHEN 'high' THEN 2 WHEN 'medium' THEN 3 WHEN 'low' THEN 4 ELSE NULL END, "parent_goal_id", "continued_from_id", "status", "outcome", "outcome_note", "deleted_at", "created_at", "updated_at" FROM `goals`;--> statement-breakpoint
DROP TABLE `goals`;--> statement-breakpoint
ALTER TABLE `__new_goals` RENAME TO `goals`;--> statement-breakpoint
CREATE INDEX `goals_user_period_idx` ON `goals` (`user_id`,`period_type`,`period_key`);--> statement-breakpoint
CREATE INDEX `goals_continued_from_idx` ON `goals` (`continued_from_id`);--> statement-breakpoint
CREATE INDEX `goals_parent_idx` ON `goals` (`parent_goal_id`);--> statement-breakpoint
ALTER TABLE `users` ADD `week_start` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `preferences` text;