import { PreferencesPatch, readPreferences, type MeResponse } from '@geg/schemas';
import { eq } from 'drizzle-orm';
import { Hono, type Context } from 'hono';
import { requireAuth } from '../auth/middleware';
import { getDb } from '../db/client';
import { users } from '../db/schema';
import type { AppBindings } from '../env';
import { body } from '../http';

/** Corpo de `/me`: dados da sessão + preferências completas (com os padrões). */
export async function meBody(c: Context<AppBindings>): Promise<MeResponse> {
  const user = c.get('user');
  const row = await getDb(c.env.DB)
    .select({ preferences: users.preferences })
    .from(users)
    .where(eq(users.id, user.id))
    .get();
  return { ...user, preferences: readPreferences(row?.preferences) };
}

export const meRoutes = new Hono<AppBindings>();
meRoutes.use('*', requireAuth);

meRoutes.get('/', async (c) => c.json(await meBody(c)));

/** Salva só as chaves enviadas e devolve as preferências completas. */
meRoutes.patch('/preferences', body(PreferencesPatch), async (c) => {
  const patch = c.req.valid('json');
  const db = getDb(c.env.DB);
  const userId = c.get('user').id;
  const row = await db
    .select({ preferences: users.preferences })
    .from(users)
    .where(eq(users.id, userId))
    .get();
  const current = row?.preferences;
  const stored = { ...(current != null && typeof current === 'object' ? current : {}), ...patch };
  await db
    .update(users)
    .set({ preferences: stored, updatedAt: Date.now() })
    .where(eq(users.id, userId));
  return c.json(readPreferences(stored));
});
