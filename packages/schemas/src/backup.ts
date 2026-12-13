import { z } from 'zod';

/** Versão atual do formato de backup. Incrementar a cada mudança incompatível. */
export const BACKUP_SCHEMA_VERSION = 1;

/**
 * Envelope do backup completo (ARCHITECTURE.md §7). As tabelas são validadas
 * individualmente na restauração (etapa 7).
 */
export const BackupEnvelope = z.object({
  schema_version: z.number().int().positive(),
  exported_at: z.number().int(),
  app: z.literal('geg-tracker'),
  data: z.record(z.string(), z.array(z.record(z.string(), z.unknown()))),
});

export type BackupEnvelope = z.infer<typeof BackupEnvelope>;
