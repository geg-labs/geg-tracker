import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import type { AppBindings } from './env';
import { authRoutes } from './routes/auth';
import { calendarRoutes } from './routes/calendar';
import { categoryRoutes } from './routes/categories';
import { meRoutes } from './routes/me';
import { planRoutes } from './routes/plan';
import { taskRoutes } from './routes/tasks';
import { widgetRoutes } from './routes/widgets';

export const app = new Hono<AppBindings>().basePath('/api/v1');

app.use('*', secureHeaders());
// App Android: as telas estão dentro do APK (origem fixa do Capacitor) e a sessão vai no Bearer. Sem `credentials`:
// o cookie do site nunca é aceito de outra origem.
app.use(
  '*',
  cors({
    origin: 'https://localhost',
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowHeaders: ['Authorization', 'Content-Type'],
    maxAge: 7200,
  }),
);

app.get('/health', (c) => c.json({ ok: true }));
app.route('/auth', authRoutes);

// Rotas de recursos: cada uma usa `requireAuth` e filtra por `user_id`.
app.route('/me', meRoutes);
app.route('/categories', categoryRoutes);
app.route('/tasks', taskRoutes);
app.route('/plan', planRoutes);
app.route('/widgets', widgetRoutes);
app.route('/calendar', calendarRoutes);

app.notFound((c) => c.json({ error: 'not_found' }, 404));
app.onError((err, c) => {
  console.error(err);
  return c.json({ error: 'internal_error' }, 500);
});
