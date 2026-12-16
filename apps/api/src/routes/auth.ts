import { zValidator } from '@hono/zod-validator';
import { LoginRequest, type LoginResponse } from '@geg/schemas';
import { eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { deleteCookie, setCookie } from 'hono/cookie';
import { requireAuth } from '../auth/middleware';
import { DUMMY_HASH, verifyPassword } from '../auth/password';
import { isLoginBlocked, pruneAttempts } from '../auth/rate-limit';
import {
  newSessionToken,
  SESSION_COOKIE,
  SESSION_TTL_MS,
  sessionIdFromToken,
} from '../auth/session';
import { getDb } from '../db/client';
import { loginAttempts, sessions, users } from '../db/schema';
import type { AppBindings } from '../env';
import { meBody } from './me';

export const authRoutes = new Hono<AppBindings>();

authRoutes.post(
  '/login',
  zValidator('json', LoginRequest, (result, c) => {
    if (!result.success) return c.json({ error: 'invalid_request' }, 400);
  }),
  async (c) => {
    const { username, password, mode } = c.req.valid('json');
    const db = getDb(c.env.DB);
    const now = Date.now();
    const ip = c.req.header('CF-Connecting-IP') ?? 'unknown';

    if (await isLoginBlocked(db, ip, username, now)) {
      c.header('Retry-After', '900');
      return c.json({ error: 'too_many_attempts' }, 429);
    }

    const user = await db.select().from(users).where(eq(users.username, username)).get();
    const ok = await verifyPassword(
      password,
      user
        ? { hash: user.passwordHash, salt: user.passwordSalt, iterations: user.passwordIterations }
        : DUMMY_HASH,
    );

    if (!user || !ok) {
      await db.batch([
        db.insert(loginAttempts).values({ ip, username, success: false, at: now }),
        pruneAttempts(db, now),
      ]);
      return c.json({ error: 'invalid_credentials' }, 401);
    }

    const token = newSessionToken();
    const expiresAt = now + SESSION_TTL_MS;
    await db.batch([
      db.insert(sessions).values({
        id: await sessionIdFromToken(token),
        userId: user.id,
        client: mode === 'token' ? 'app' : 'web',
        createdAt: now,
        lastUsedAt: now,
        expiresAt,
      }),
      db.insert(loginAttempts).values({ ip, username, success: true, at: now }),
    ]);

    if (mode === 'cookie') {
      setCookie(c, SESSION_COOKIE, token, {
        prefix: 'host',
        httpOnly: true,
        secure: true,
        sameSite: 'Lax',
        path: '/',
        maxAge: SESSION_TTL_MS / 1000,
      });
    }
    const body: LoginResponse = {
      user: { id: user.id, name: user.name },
      expiresAt,
      ...(mode === 'token' ? { token } : {}),
    };
    return c.json(body);
  },
);

authRoutes.post('/logout', requireAuth, async (c) => {
  await getDb(c.env.DB)
    .delete(sessions)
    .where(eq(sessions.id, c.get('sessionId')));
  deleteCookie(c, SESSION_COOKIE, { prefix: 'host', path: '/', secure: true });
  return c.body(null, 204);
});

/** Mantida por compatibilidade; igual a `GET /me`. */
authRoutes.get('/me', requireAuth, async (c) => c.json(await meBody(c)));
