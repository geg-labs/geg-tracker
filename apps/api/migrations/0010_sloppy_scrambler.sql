ALTER TABLE `goal_items` ADD `sort_order` integer;--> statement-breakpoint
ALTER TABLE `trackers` ADD `sort_order` integer;--> statement-breakpoint
-- "flame" era o padrão da criação, não uma escolha: esses hábitos passam a usar o ícone da área.
UPDATE `trackers` SET `icon` = NULL WHERE `kind` = 'habit' AND `icon` = 'flame';
