CREATE TABLE `goal_steps` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`goal_id` text NOT NULL,
	`title` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`done_day` text,
	`deleted_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`goal_id`) REFERENCES `goals`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `goal_steps_goal_idx` ON `goal_steps` (`goal_id`,`sort_order`);--> statement-breakpoint
ALTER TABLE `goal_items` ADD `original_commitment` real;--> statement-breakpoint
ALTER TABLE `goal_items` ADD `plan` text;--> statement-breakpoint
ALTER TABLE `goals` ADD `track_mode` text;--> statement-breakpoint
ALTER TABLE `trackers` ADD `kind` text DEFAULT 'habit' NOT NULL;--> statement-breakpoint
ALTER TABLE `trackers` ADD `icon` text;--> statement-breakpoint
ALTER TABLE `trackers` ADD `step` real;