import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import type { AppBindings } from './env';
import { authRoutes } from './routes/auth';
import { categoryRoutes } from './routes/categories';
import { meRoutes } from './routes/me';
import { planRoutes } from './routes/plan';
import { taskRoutes } from './routes/tasks';

export const app = new Hono<AppBindings>().basePath('/api/v1');

app.use('*', secureHeaders());

app.get('/health', (c) => c.json({ ok: true }));
app.route('/auth', authRoutes);

// Rotas de recursos: cada uma usa `requireAuth` e filtra por `user_id`.
app.route('/me', meRoutes);
app.route('/categories', categoryRoutes);
app.route('/tasks', taskRoutes);
app.route('/plan', planRoutes);

app.notFound((c) => c.json({ error: 'not_found' }, 404));
app.onError((err, c) => {
  console.error(err);
  return c.json({ error: 'internal_error' }, 500);
});
