import { env } from 'cloudflare:workers';
import { logicalDay } from '@geg/domain';
import { uuidv7 } from '@geg/schemas';
import { app } from '../src/app';
import { newSessionToken, sessionIdFromToken } from '../src/auth/session';
import { getDb } from '../src/db/client';
import { sessions, users } from '../src/db/schema';

/** Limpa as tabelas usadas nos testes, na ordem das chaves estrangeiras. */
export async function resetDb() {
  for (const t of [
    'calendar_links',
    'activity_log',
    'goal_snapshots',
    'period_reviews',
    'leisure_items',
    'goal_steps',
    'goal_items',
    'goals',
    'entries',
    'tracker_targets',
    'trackers',
    'task_notes',
    'task_occurrences',
    'tasks',
    'categories',
    'sessions',
    'login_attempts',
    'users',
  ]) {
    await env.DB.exec(`DELETE FROM ${t}`);
  }
}

// Corpo JSON livre nos testes: cada teste afirma só os campos que importam.
/* eslint-disable @typescript-eslint/no-explicit-any */
export interface Client {
  userId: string;
  req: (method: string, path: string, body?: unknown) => Promise<Response>;
  json: <T = any>(
    method: string,
    path: string,
    body?: unknown,
  ) => Promise<{ status: number; body: T }>;
}

/** Cria um usuário com sessão (Bearer) e devolve um cliente da API. */
export async function newClient(username = 'geg', bindings: object = env): Promise<Client> {
  const db = getDb(env.DB);
  const now = Date.now();
  const userId = uuidv7();
  await db.insert(users).values({
    id: userId,
    username,
    name: username,
    passwordHash: 'x',
    passwordSalt: 'x',
    passwordIterations: 1,
    createdAt: now,
    updatedAt: now,
  });
  const token = newSessionToken();
  await db.insert(sessions).values({
    id: await sessionIdFromToken(token),
    userId,
    client: 'app',
    createdAt: now,
    lastUsedAt: now,
    expiresAt: now + 3_600_000,
  });
  const req = async (method: string, path: string, body?: unknown) =>
    app.request(
      `/api/v1${path}`,
      {
        method,
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      },
      bindings,
    );
  return {
    userId,
    req,
    json: async (method, path, body) => {
      const res = await req(method, path, body);
      return { status: res.status, body: (res.status === 204 ? null : await res.json()) as any };
    },
  };
}

/* eslint-enable @typescript-eslint/no-explicit-any */

/** Dia lógico de hoje no fuso padrão do usuário de teste. */
export const today = () => logicalDay(Date.now(), 'America/Sao_Paulo', '04:00');
