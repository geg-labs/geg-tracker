import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import type { AppBindings } from './env';
import { authRoutes } from './routes/auth';

export const app = new Hono<AppBindings>().basePath('/api/v1');

app.use('*', secureHeaders());

app.get('/health', (c) => c.json({ ok: true }));
app.route('/auth', authRoutes);

// Rotas de recursos (etapa 3+) ficam atrás de `requireAuth`.

app.notFound((c) => c.json({ error: 'not_found' }, 404));
app.onError((err, c) => {
  console.error(err);
  return c.json({ error: 'internal_error' }, 500);
});
