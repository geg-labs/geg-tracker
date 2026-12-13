import { and, count, eq, gt, lt } from 'drizzle-orm';
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import { loginAttempts } from '../db/schema';

export const WINDOW_MS = 15 * 60 * 1000;
export const MAX_FAILURES_PER_IP = 5;
export const MAX_FAILURES_PER_USERNAME = 20;

/** Verdadeiro se o login deve ser bloqueado antes mesmo de verificar a senha. */
export async function isLoginBlocked(
  db: DrizzleD1Database<Record<string, unknown>>,
  ip: string,
  username: string,
  now: number,
): Promise<boolean> {
  const since = now - WINDOW_MS;
  const [byIp, byUser] = await db.batch([
    db
      .select({ n: count() })
      .from(loginAttempts)
      .where(
        and(
          eq(loginAttempts.ip, ip),
          eq(loginAttempts.success, false),
          gt(loginAttempts.at, since),
        ),
      ),
    db
      .select({ n: count() })
      .from(loginAttempts)
      .where(
        and(
          eq(loginAttempts.username, username),
          eq(loginAttempts.success, false),
          gt(loginAttempts.at, since),
        ),
      ),
  ]);
  return (
    (byIp[0]?.n ?? 0) >= MAX_FAILURES_PER_IP || (byUser[0]?.n ?? 0) >= MAX_FAILURES_PER_USERNAME
  );
}

/** Remove tentativas com mais de um dia. */
export function pruneAttempts(db: DrizzleD1Database<Record<string, unknown>>, now: number) {
  return db.delete(loginAttempts).where(lt(loginAttempts.at, now - 24 * 60 * 60 * 1000));
}
