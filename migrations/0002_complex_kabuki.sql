CREATE TABLE `requisitos_catalogo` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tipo` text NOT NULL,
	`descripcion` text NOT NULL,
	`monto_centavos` integer,
	`activo` integer DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE `solicitud_requisitos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`solicitud_id` integer NOT NULL,
	`catalogo_id` integer,
	`tipo` text NOT NULL,
	`descripcion` text NOT NULL,
	`monto_centavos` integer,
	`blob_url` text,
	`verificado` integer DEFAULT false NOT NULL,
	`verificado_por` text,
	`verificado_en` integer DEFAULT (unixepoch()),
	`creado_en` integer DEFAULT (unixepoch()),
	FOREIGN KEY (`solicitud_id`) REFERENCES `solicitudes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`catalogo_id`) REFERENCES `requisitos_catalogo`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
ALTER TABLE `password_reset_tokens` ADD `tipo` text DEFAULT 'recuperacion' NOT NULL;--> statement-breakpoint
ALTER TABLE `solicitudes` ADD `visitante_dni` text;--> statement-breakpoint
ALTER TABLE `solicitudes` ADD `aprobada_en` integer DEFAULT (unixepoch());--> statement-breakpoint
ALTER TABLE `solicitudes` ADD `aprobada_por` text;--> statement-breakpoint
ALTER TABLE `solicitudes` ADD `usuario_creado_id` integer REFERENCES usuarios(id);