CREATE TABLE `leisure_items` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`icon` text,
	`minutes` integer,
	`once` integer DEFAULT false NOT NULL,
	`last_day` text,
	`deleted_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `leisure_items_user_idx` ON `leisure_items` (`user_id`);--> statement-breakpoint
ALTER TABLE `tasks` ADD `leisure` integer DEFAULT false NOT NULL;