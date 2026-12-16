import { zValidator } from '@hono/zod-validator';
import type { BatchItem } from 'drizzle-orm/batch';
import type { z } from 'zod';
import type { Db } from './db/client';

/** Validação de entrada: qualquer erro vira `400 invalid_request` (mesmo formato do auth). */
export const body = <T extends z.ZodType>(schema: T) =>
  zValidator('json', schema, (result, c) => {
    if (!result.success) return c.json({ error: 'invalid_request' }, 400);
  });

export const query = <T extends z.ZodType>(schema: T) =>
  zValidator('query', schema, (result, c) => {
    if (!result.success) return c.json({ error: 'invalid_request' }, 400);
  });

/** Erro de regra de negócio, levado até a rota e respondido como `{ error }`. */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    readonly status: 400 | 404 | 409,
  ) {
    super(code);
  }
}

export type Statement = BatchItem<'sqlite'>;

/** Executa as operações num único `batch()` atômico (AGENTS, regra 7). Lista vazia não faz nada. */
export async function runBatch(db: Db, stmts: Statement[]): Promise<void> {
  if (stmts.length === 0) return;
  await db.batch(stmts as [Statement, ...Statement[]]);
}

/** Divide uma lista para consultas `IN (...)`: a D1 aceita até 100 parâmetros por consulta. */
export function chunks<T>(xs: T[], size = 90): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < xs.length; i += size) out.push(xs.slice(i, i + size));
  return out;
}
