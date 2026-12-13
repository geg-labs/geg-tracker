import { getCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';
import { getDb } from '../db/client';
import type { AppBindings } from '../env';
import { SESSION_COOKIE, validateSession } from './session';

/** Token da sessão: `Authorization: Bearer` (app Android) ou cookie `__Host-` (web). */
export function readToken(header: string | undefined, cookie: string | undefined): string | null {
  if (header?.startsWith('Bearer ')) return header.slice(7).trim() || null;
  return cookie ?? null;
}

/** Exige sessão válida. Ver ARCHITECTURE.md §6. */
export const requireAuth = createMiddleware<AppBindings>(async (c, next) => {
  const token = readToken(c.req.header('Authorization'), getCookie(c, SESSION_COOKIE, 'host'));
  const session = token ? await validateSession(getDb(c.env.DB), token, Date.now()) : null;
  if (!session) return c.json({ error: 'unauthorized' }, 401);
  c.set('user', session.user);
  c.set('sessionId', session.sessionId);
  await next();
});
