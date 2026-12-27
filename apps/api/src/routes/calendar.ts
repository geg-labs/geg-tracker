import { addDays } from '@geg/domain';
import {
  CalendarChoose,
  CalendarConnect,
  CalendarDevice,
  CalendarFinish,
  type CalendarChoice,
  type CalendarEvent,
  type CalendarState,
} from '@geg/schemas';
import { and, eq } from 'drizzle-orm';
import { Hono, type Context } from 'hono';
import { requireAuth } from '../auth/middleware';
import * as google from '../calendar/google';
import { readState, seal, signState, unseal } from '../calendar/secrets';
import { getDb } from '../db/client';
import { calendarLinks } from '../db/schema';
import type { AppBindings } from '../env';
import { ApiError, body } from '../http';
import { ctxOf } from './tasks';

type Ctx = Context<AppBindings>;
type Link = typeof calendarLinks.$inferSelect;
/** Quantos dias ficam prontos: uma semana para trás e quatro meses para a frente. */
const BACK = 7;
const AHEAD = 120;
/** Uma ida ao Google a cada 10 minutos, no máximo. */
const FRESH_MS = 10 * 60_000;
const STATE_MS = 10 * 60_000;
const PACKAGE = 'br.com.geglabs.tracker';

function clientOf(c: Ctx): google.Client | null {
  const id = c.env.GOOGLE_CLIENT_ID?.trim();
  const secret = c.env.GOOGLE_CLIENT_SECRET?.trim();
  return id && secret ? { id, secret } : null;
}
function mustClient(c: Ctx): google.Client {
  const g = clientOf(c);
  if (!g) throw new ApiError('calendar_unavailable', 409);
  return g;
}
const redirectOf = (c: Ctx) => `${new URL(c.req.url).origin}/api/v1/calendar/callback`;
const mine = (c: Ctx) => eq(calendarLinks.userId, c.get('user').id);
const linkOf = (c: Ctx) => getDb(c.env.DB).select().from(calendarLinks).where(mine(c)).get();
const update = (c: Ctx, set: Partial<Link>) =>
  getDb(c.env.DB)
    .update(calendarLinks)
    .set({ ...set, updatedAt: Date.now() })
    .where(mine(c));

/** Acesso de curta duração; se o Google recusar a autorização, a ligação fica marcada como vencida. */
async function accessOf(c: Ctx, g: google.Client, link: Link): Promise<string> {
  try {
    const refresh = await unseal(g.secret, link.userId, link.refreshToken);
    if (!refresh) throw new google.Revoked();
    return await google.access(g, refresh);
  } catch (e) {
    if (e instanceof google.Revoked) await update(c, { expiredAt: Date.now() });
    throw e;
  }
}

/** As escolhidas no app; sem escolha, as que estão marcadas no próprio Google Agenda. */
const chosen = (link: Link, all: google.GoogleCalendar[]) => {
  const ids = link.calendars as string[] | null;
  return all.filter((k) => (ids ? ids.includes(k.id) : k.selected)).slice(0, 20);
};

async function state(c: Ctx): Promise<CalendarState> {
  const g = clientOf(c);
  const available = g != null;
  const link = await linkOf(c);
  // Ligação do Google sem o cliente configurado: não há como ler nem como refazer.
  if (!link || (link.source === 'google' && !g))
    return { available, connected: false, expired: false, source: null, events: [] };
  const { today, now } = ctxOf(c);
  const from = addDays(today, -BACK);
  const cached = (link.cache as CalendarEvent[] | null) ?? [];
  const kept = (expired: boolean): CalendarState => ({
    available,
    connected: true,
    expired,
    source: link.source,
    events: cached.filter((e) => e.end >= from),
  });
  if (link.source === 'device' || !g) return kept(false);
  if (link.expiredAt != null) return kept(true);
  if (link.cachedAt != null && now - link.cachedAt < FRESH_MS) return kept(false);
  try {
    const token = await accessOf(c, g, link);
    const ids = chosen(link, await google.calendars(token)).map((k) => k.id);
    const events = await google.events(token, ids, from, addDays(today, AHEAD));
    await update(c, { cache: events, cachedAt: now });
    return { available, connected: true, expired: false, source: 'google', events };
  } catch (e) {
    if (e instanceof google.Revoked) return kept(true);
    // Google fora do ar: vale o que já se sabia.
    console.error(e);
    return kept(false);
  }
}

export const calendarRoutes = new Hono<AppBindings>();
calendarRoutes.onError((err, c) => {
  if (err instanceof ApiError) return c.json({ error: err.code }, err.status);
  if (err instanceof google.Revoked) return c.json({ error: 'calendar_expired' }, 409);
  throw err;
});

/**
 * O Google devolve a pessoa aqui, sem a sessão do app. Nada é gravado: o código segue para a tela, que o entrega em
 * `/finish` com a sessão dela. No site vai depois do `#`, que não sai do navegador; no Android, por um endereço que só
 * o nosso app abre.
 */
calendarRoutes.get('/callback', async (c) => {
  const g = mustClient(c);
  const s = c.req.query('state') ?? '';
  const st = await readState(g.secret, s, Date.now());
  const code = c.req.query('code');
  const q = new URLSearchParams(st && code ? { code, state: s } : { erro: '1' }).toString();
  c.header('Cache-Control', 'no-store');
  if (st?.client !== 'app') return c.redirect(`/#agenda?${q}`);
  const back = `intent://agenda?${q}#Intent;scheme=geg-tracker;package=${PACKAGE};end`;
  return c.html(`<!doctype html><html lang="pt-BR"><meta charset="utf-8">
<meta name="viewport" content="width=device-width"><title>GEG Tracker</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#1c1613;font:600 16px system-ui}
a{padding:14px 26px;border-radius:99px;background:#d98242;color:#1c1613;text-decoration:none}</style>
<a id="v" href="${back.replace(/&/g, '&amp;')}">Voltar ao GEG Tracker</a>
<script>location.href=document.getElementById('v').href</script></html>`);
});

calendarRoutes.use('*', requireAuth);

calendarRoutes.get('/', async (c) => c.json(await state(c)));

/** Endereço do Google onde a pessoa autoriza. */
calendarRoutes.post('/connect', body(CalendarConnect), async (c) => {
  const g = mustClient(c);
  const signed = await signState(g.secret, {
    user: c.get('user').id,
    session: c.get('sessionId'),
    client: c.req.valid('json').client,
    exp: Date.now() + STATE_MS,
  });
  return c.json({ url: google.authUrl(g, redirectOf(c), signed) });
});

calendarRoutes.post('/finish', body(CalendarFinish), async (c) => {
  const g = mustClient(c);
  const { code, state: s } = c.req.valid('json');
  const userId = c.get('user').id;
  const now = Date.now();
  const st = await readState(g.secret, s, now);
  // Só a sessão que pediu pode terminar: ninguém liga a própria agenda à conta de outra pessoa.
  if (st?.user !== userId || st.session !== c.get('sessionId'))
    throw new ApiError('invalid_state', 400);
  const refresh = await google.exchange(g, code, redirectOf(c));
  if (!refresh) throw new ApiError('calendar_denied', 409);
  const fresh = {
    source: 'google' as const,
    refreshToken: await seal(g.secret, userId, refresh),
    expiredAt: null,
    cachedAt: null,
    updatedAt: now,
  };
  await getDb(c.env.DB)
    .insert(calendarLinks)
    .values({ userId, createdAt: now, ...fresh })
    .onConflictDoUpdate({ target: calendarLinks.userId, set: fresh });
  return c.json(await state(c));
});

calendarRoutes.get('/calendars', async (c) => {
  const g = mustClient(c);
  const link = await linkOf(c);
  if (link?.source !== 'google') throw new ApiError('not_found', 404);
  const all = await google.calendars(await accessOf(c, g, link));
  const on = new Set(chosen(link, all).map((k) => k.id));
  return c.json(
    all
      .sort((a, b) => Number(!!b.primary) - Number(!!a.primary))
      .map<CalendarChoice>((k) => ({
        id: k.id,
        name: k.primary ? 'Minha agenda' : (k.summaryOverride ?? k.summary),
        chosen: on.has(k.id),
      })),
  );
});

calendarRoutes.put('/calendars', body(CalendarChoose), async (c) => {
  await getDb(c.env.DB)
    .update(calendarLinks)
    .set({ calendars: c.req.valid('json').ids, cachedAt: null, updatedAt: Date.now() })
    .where(and(mine(c), eq(calendarLinks.source, 'google')));
  return c.json(await state(c));
});

/**
 * O app Android manda os eventos da agenda do celular. Com `connect`, a ligação passa a ser do celular. Sem ele, não
 * desfaz o que se escolheu em outro lugar: a resposta diz qual é a ligação de agora, e o app para de mandar.
 */
calendarRoutes.put('/device', body(CalendarDevice), async (c) => {
  const { connect, events } = c.req.valid('json');
  const { today, now } = ctxOf(c);
  const link = await linkOf(c);
  if (!connect && link?.source !== 'device') return c.json(await state(c));
  const set = {
    source: 'device' as const,
    refreshToken: '',
    calendars: null,
    expiredAt: null,
    cache: google.within(events, addDays(today, -BACK), addDays(today, AHEAD)),
    cachedAt: now,
    updatedAt: now,
  };
  if (connect)
    await getDb(c.env.DB)
      .insert(calendarLinks)
      .values({ userId: c.get('user').id, createdAt: now, ...set })
      .onConflictDoUpdate({ target: calendarLinks.userId, set });
  else await update(c, set);
  await forget(c, link);
  return c.json(await state(c));
});

/** Retira no Google a autorização de uma ligação que acabou. */
async function forget(c: Ctx, link: Link | undefined): Promise<void> {
  const g = clientOf(c);
  if (!g || !link?.refreshToken) return;
  const refresh = await unseal(g.secret, link.userId, link.refreshToken);
  if (refresh) await google.revoke(refresh);
}

/** Desliga: apaga a autorização, as escolhas e os eventos guardados, aqui e no Google. */
calendarRoutes.delete('/', async (c) => {
  const link = await linkOf(c);
  await getDb(c.env.DB).delete(calendarLinks).where(mine(c));
  await forget(c, link);
  return c.body(null, 204);
});
