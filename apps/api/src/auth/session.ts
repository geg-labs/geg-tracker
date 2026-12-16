import { and, eq, gt } from 'drizzle-orm';
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import { sessions, users } from '../db/schema';
import type { AuthUser } from '../env';
import { toBase64Url, toHex } from './encoding';

export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
/** Só renova a expiração se passou mais que isto desde o último uso (evita escrita a cada request). */
const RENEW_AFTER_MS = 60 * 60 * 1000;
export const SESSION_COOKIE = 'geg_session';

export function newSessionToken(): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}

export async function sessionIdFromToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return toHex(new Uint8Array(digest));
}

export async function validateSession(
  db: DrizzleD1Database<Record<string, unknown>>,
  token: string,
  now: number,
): Promise<{ user: AuthUser; sessionId: string } | null> {
  const id = await sessionIdFromToken(token);
  const row = await db
    .select({
      sessionId: sessions.id,
      lastUsedAt: sessions.lastUsedAt,
      id: users.id,
      name: users.name,
      timezone: users.timezone,
      dayStart: users.dayStart,
      weekStart: users.weekStart,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, id), gt(sessions.expiresAt, now)))
    .get();
  if (!row) return null;

  if (now - row.lastUsedAt > RENEW_AFTER_MS) {
    await db
      .update(sessions)
      .set({ lastUsedAt: now, expiresAt: now + SESSION_TTL_MS })
      .where(eq(sessions.id, id));
  }
  const { sessionId, id: userId, name, timezone, dayStart, weekStart } = row;
  return { sessionId, user: { id: userId, name, timezone, dayStart, weekStart } };
}
