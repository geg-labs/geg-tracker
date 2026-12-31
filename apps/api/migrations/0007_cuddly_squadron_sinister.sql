-- Editada à mão: a cópia leva só as colunas que a tabela antiga tinha (a gerada citava as novas, e o SQLite leria
-- o nome delas como texto).
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_goal_steps` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`goal_id` text,
	`title` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`done_day` text,
	`month` text,
	`amount` real,
	`initial` text,
	`dropped` integer DEFAULT false NOT NULL,
	`settled` integer DEFAULT false NOT NULL,
	`category_id` text,
	`month_goal_id` text,
	`deleted_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`goal_id`) REFERENCES `goals`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`month_goal_id`) REFERENCES `goals`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_goal_steps`("id", "user_id", "goal_id", "title", "sort_order", "done_day", "deleted_at", "created_at", "updated_at") SELECT "id", "user_id", "goal_id", "title", "sort_order", "done_day", "deleted_at", "created_at", "updated_at" FROM `goal_steps`;--> statement-breakpoint
DROP TABLE `goal_steps`;--> statement-breakpoint
ALTER TABLE `__new_goal_steps` RENAME TO `goal_steps`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `goal_steps_goal_idx` ON `goal_steps` (`goal_id`,`sort_order`);