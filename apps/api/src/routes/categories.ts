import { CreateCategory, UpdateCategory, type CategoryDto } from '@geg/schemas';
import { and, eq, inArray, isNull } from 'drizzle-orm';
import { Hono } from 'hono';
import { requireAuth } from '../auth/middleware';
import { getDb, type Db } from '../db/client';
import { categories, tasks } from '../db/schema';
import type { AppBindings } from '../env';
import { ApiError, body } from '../http';

type Row = typeof categories.$inferSelect;

const toDto = (r: Row): CategoryDto => ({
  id: r.id,
  parentId: r.parentId,
  name: r.name,
  color: r.color,
  icon: r.icon,
  sortOrder: r.sortOrder,
  archivedAt: r.archivedAt,
});

const live = (userId: string) => and(eq(categories.userId, userId), isNull(categories.deletedAt));

async function find(db: Db, userId: string, id: string): Promise<Row | undefined> {
  return db
    .select()
    .from(categories)
    .where(and(live(userId), eq(categories.id, id)))
    .get();
}

/** Dois níveis: a mãe existe, é do usuário e não é subárea; uma área com subáreas não vira subárea. */
async function checkParent(db: Db, userId: string, id: string, parentId: string): Promise<void> {
  if (parentId === id) throw new ApiError('invalid_parent', 409);
  const parent = await find(db, userId, parentId);
  if (!parent || parent.parentId != null) throw new ApiError('invalid_parent', 409);
  const child = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(live(userId), eq(categories.parentId, id)))
    .get();
  if (child) throw new ApiError('invalid_parent', 409);
}

export const categoryRoutes = new Hono<AppBindings>();
categoryRoutes.use('*', requireAuth);
categoryRoutes.onError((err, c) => {
  if (err instanceof ApiError) return c.json({ error: err.code }, err.status);
  throw err;
});

categoryRoutes.get('/', async (c) => {
  const rows = await getDb(c.env.DB)
    .select()
    .from(categories)
    .where(live(c.get('user').id))
    .orderBy(categories.sortOrder, categories.name);
  return c.json(rows.map(toDto));
});

categoryRoutes.post('/', body(CreateCategory), async (c) => {
  const input = c.req.valid('json');
  const db = getDb(c.env.DB);
  const userId = c.get('user').id;
  const existing = await db.select().from(categories).where(eq(categories.id, input.id)).get();
  if (existing) {
    if (existing.userId !== userId) throw new ApiError('id_conflict', 409);
    return c.json(toDto(existing));
  }
  if (input.parentId) await checkParent(db, userId, input.id, input.parentId);
  const now = Date.now();
  const row = await db
    .insert(categories)
    .values({
      id: input.id,
      userId,
      parentId: input.parentId ?? null,
      name: input.name,
      color: input.color ?? null,
      icon: input.icon ?? null,
      sortOrder: input.sortOrder ?? 0,
      createdAt: now,
      updatedAt: now,
    })
    .returning()
    .get();
  return c.json(toDto(row), 201);
});

categoryRoutes.patch('/:id', body(UpdateCategory), async (c) => {
  const patch = c.req.valid('json');
  const db = getDb(c.env.DB);
  const userId = c.get('user').id;
  const id = c.req.param('id');
  const current = await find(db, userId, id);
  if (!current) throw new ApiError('not_found', 404);
  if (patch.parentId) await checkParent(db, userId, id, patch.parentId);
  const now = Date.now();
  const { archived, ...rest } = patch;
  const row = await db
    .update(categories)
    .set({
      ...rest,
      ...(archived === undefined
        ? {}
        : { archivedAt: archived ? (current.archivedAt ?? now) : null }),
      updatedAt: now,
    })
    .where(and(live(userId), eq(categories.id, id)))
    .returning()
    .get();
  return c.json(toDto(row));
});

/** Exclusão lógica. Recusada se a área tiver subáreas ou tarefas pendentes. */
categoryRoutes.delete('/:id', async (c) => {
  const db = getDb(c.env.DB);
  const userId = c.get('user').id;
  const id = c.req.param('id');
  if (!(await find(db, userId, id))) throw new ApiError('not_found', 404);
  const [child, task] = await Promise.all([
    db
      .select({ id: categories.id })
      .from(categories)
      .where(and(live(userId), eq(categories.parentId, id)))
      .get(),
    db
      .select({ id: tasks.id })
      .from(tasks)
      .where(
        and(
          eq(tasks.userId, userId),
          eq(tasks.categoryId, id),
          isNull(tasks.deletedAt),
          inArray(tasks.status, ['todo', 'doing', 'paused']),
        ),
      )
      .get(),
  ]);
  if (child || task) throw new ApiError('category_in_use', 409);
  const now = Date.now();
  await db
    .update(categories)
    .set({ deletedAt: now, updatedAt: now })
    .where(and(live(userId), eq(categories.id, id)));
  return c.body(null, 204);
});
