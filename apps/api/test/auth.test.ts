import { env } from 'cloudflare:workers';
import { uuidv7 } from '@geg/schemas';
import { beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { hashPassword } from '../src/auth/password';
import { MAX_FAILURES_PER_IP } from '../src/auth/rate-limit';
import { newSessionToken, sessionIdFromToken } from '../src/auth/session';
import { getDb } from '../src/db/client';
import { sessions, users } from '../src/db/schema';

const PASSWORD = 'correct horse battery staple';
let userId: string;

beforeEach(async () => {
  const db = getDb(env.DB);
  const now = Date.now();
  userId = uuidv7();
  const h = await hashPassword(PASSWORD);
  await db.delete(sessions);
  await env.DB.exec('DELETE FROM login_attempts');
  await db.delete(users);
  await db.insert(users).values({
    id: userId,
    username: 'geg',
    name: 'Geg',
    passwordHash: h.hash,
    passwordSalt: h.salt,
    passwordIterations: h.iterations,
    createdAt: now,
    updatedAt: now,
  });
});

function login(body: Record<string, unknown>, ip = '203.0.113.7') {
  return app.request(
    '/api/v1/auth/login',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
      body: JSON.stringify(body),
    },
    env,
  );
}

function cookieFrom(res: Response): string {
  const raw = res.headers.get('Set-Cookie') ?? '';
  return raw.split(';')[0]!;
}

describe('auth', () => {
  it('health não exige sessão', async () => {
    const res = await app.request('/api/v1/health', {}, env);
    expect(res.status).toBe(200);
  });

  it('rotas protegidas retornam 401 sem sessão', async () => {
    expect((await app.request('/api/v1/auth/me', {}, env)).status).toBe(401);
  });

  it('login web define cookie __Host- seguro e dá acesso a /me', async () => {
    const res = await login({ username: 'geg', password: PASSWORD });
    expect(res.status).toBe(200);
    const setCookie = res.headers.get('Set-Cookie') ?? '';
    expect(setCookie).toMatch(/^__Host-geg_session=/);
    expect(setCookie).toMatch(/HttpOnly/);
    expect(setCookie).toMatch(/Secure/);
    expect(setCookie).toMatch(/SameSite=Lax/);
    expect(setCookie).toMatch(/Path=\//);
    expect(((await res.json()) as { token?: string }).token).toBeUndefined();

    const me = await app.request('/api/v1/auth/me', { headers: { Cookie: cookieFrom(res) } }, env);
    expect(me.status).toBe(200);
    expect(await me.json()).toMatchObject({ id: userId, name: 'Geg', dayStart: '04:00' });
  });

  it('login em modo token devolve Bearer; o banco guarda só o hash', async () => {
    const res = await login({ username: 'geg', password: PASSWORD, mode: 'token' });
    const { token } = (await res.json()) as { token: string };
    expect(token).toBeTruthy();
    expect(res.headers.get('Set-Cookie')).toBeNull();
    const rows = await getDb(env.DB).select().from(sessions);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.id).toBe(await sessionIdFromToken(token));
    expect(rows[0]!.id).not.toBe(token);
    const me = await app.request(
      '/api/v1/auth/me',
      { headers: { Authorization: `Bearer ${token}` } },
      env,
    );
    expect(me.status).toBe(200);
  });

  it('senha errada e usuário inexistente dão a mesma resposta genérica', async () => {
    const a = await login({ username: 'geg', password: 'errada' });
    const b = await login({ username: 'ninguem', password: 'errada' });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(await a.json()).toEqual(await b.json());
  });

  it('corpo inválido → 400', async () => {
    expect((await login({ username: '' })).status).toBe(400);
  });

  it(`bloqueia após ${MAX_FAILURES_PER_IP} falhas, mesmo com a senha certa`, async () => {
    for (let i = 0; i < MAX_FAILURES_PER_IP; i++) {
      expect((await login({ username: 'geg', password: 'errada' })).status).toBe(401);
    }
    const blocked = await login({ username: 'geg', password: PASSWORD });
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('Retry-After')).toBe('900');
    // Outro IP ainda consegue entrar.
    expect((await login({ username: 'geg', password: PASSWORD }, '198.51.100.1')).status).toBe(200);
  });

  it('sessão expirada é rejeitada', async () => {
    const token = newSessionToken();
    const past = Date.now() - 1000;
    await getDb(env.DB)
      .insert(sessions)
      .values({
        id: await sessionIdFromToken(token),
        userId,
        client: 'app',
        createdAt: past - 10,
        lastUsedAt: past - 10,
        expiresAt: past,
      });
    const me = await app.request(
      '/api/v1/auth/me',
      { headers: { Authorization: `Bearer ${token}` } },
      env,
    );
    expect(me.status).toBe(401);
  });

  it('logout revoga a sessão', async () => {
    const res = await login({ username: 'geg', password: PASSWORD, mode: 'token' });
    const { token } = (await res.json()) as { token: string };
    const headers = { Authorization: `Bearer ${token}` };
    const out = await app.request('/api/v1/auth/logout', { method: 'POST', headers }, env);
    expect(out.status).toBe(204);
    expect((await app.request('/api/v1/auth/me', { headers }, env)).status).toBe(401);
  });

  it('respostas incluem headers de segurança', async () => {
    const res = await app.request('/api/v1/health', {}, env);
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

  describe('app Android (outra origem)', () => {
    const ORIGEM = 'https://localhost';
    const previa = (origin: string) =>
      app.request(
        '/api/v1/tasks/x',
        {
          method: 'OPTIONS',
          headers: {
            Origin: origin,
            'Access-Control-Request-Method': 'PATCH',
            'Access-Control-Request-Headers': 'authorization,content-type',
          },
        },
        env,
      );

    it('libera a origem do app, sem cookie', async () => {
      const r = await previa(ORIGEM);
      expect(r.status).toBe(204);
      expect(r.headers.get('Access-Control-Allow-Origin')).toBe(ORIGEM);
      expect(r.headers.get('Access-Control-Allow-Methods')).toContain('PATCH');
      expect(r.headers.get('Access-Control-Allow-Headers')).toContain('Authorization');
      expect(r.headers.get('Access-Control-Allow-Credentials')).toBeNull();
    });

    it('não libera outra origem', async () => {
      const r = await previa('https://exemplo.com');
      expect(r.headers.get('Access-Control-Allow-Origin')).toBeNull();
    });
  });
});
