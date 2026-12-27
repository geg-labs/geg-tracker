import { env } from 'cloudflare:workers';
import { addDays } from '@geg/domain';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app';
import { allDay } from '../src/calendar/google';
import { newClient, resetDb, today, type Client } from './helpers';

const day = today();
const SCOPE = 'https://www.googleapis.com/auth/calendar.readonly';
let a: Client;
/** O Google de mentira: o que ele responde e o que lhe pediram. */
let g: {
  code: string;
  scope: string;
  revoked: boolean;
  down: boolean;
  events: Record<string, object[]>;
  calls: string[];
};

beforeEach(async () => {
  await resetDb();
  a = await newClient('a');
  g = { code: 'ok', scope: SCOPE, revoked: false, down: false, events: {}, calls: [] };
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const u = new URL(url);
    g.calls.push(u.pathname);
    if (g.down) return new Response('{}', { status: 503 });
    if (u.pathname === '/token') {
      const p = init!.body as URLSearchParams;
      const bad = g.revoked || (p.has('code') && p.get('code') !== g.code);
      if (bad) return Response.json({ error: 'invalid_grant' }, { status: 400 });
      return Response.json({
        access_token: 'curto',
        scope: g.scope,
        ...(p.has('code') ? { refresh_token: 'duradouro' } : {}),
      });
    }
    if (u.pathname === '/revoke') return new Response();
    if (u.pathname.endsWith('/calendarList'))
      return Response.json({
        items: [
          { id: 'feriados', summary: 'Feriados', selected: true },
          { id: 'eu', summary: 'eu', selected: true, primary: true },
          { id: 'time', summary: 'Time' },
        ],
      });
    return Response.json({ items: g.events[decodeURIComponent(u.pathname.split('/')[4]!)] ?? [] });
  });
});
afterEach(() => vi.unstubAllGlobals());

const stateOf = async (c: Client, client = 'web') => {
  const r = await c.json('POST', '/calendar/connect', { client });
  expect(r.status).toBe(200);
  return new URL(r.body.url).searchParams.get('state')!;
};
const connect = async (c: Client) =>
  c.json('POST', '/calendar/finish', { code: 'ok', state: await stateOf(c) });
const oneDay = (id: string, title: string, d = day) => ({
  id,
  summary: title,
  start: { date: d },
  end: { date: addDays(d, 1) },
});

describe('Google Agenda', () => {
  it('conecta, lê os eventos e guarda a autorização cifrada', async () => {
    g.events = {
      eu: [oneDay('1', 'Viagem'), { id: '2', summary: 'Reunião', start: {}, end: {} }],
      feriados: [oneDay('3', 'Feriado', addDays(day, 2)), oneDay('4', 'Viagem')],
      time: [oneDay('5', 'Do time')],
    };
    expect((await a.json('GET', '/calendar')).body.connected).toBe(false);
    const { body } = await connect(a);
    expect(body).toMatchObject({ available: true, connected: true, expired: false });
    // A agenda desmarcada no Google fica de fora, e o que está em duas aparece uma vez.
    expect(body.events.map((e: { title: string }) => e.title)).toEqual(['Viagem', 'Feriado']);
    const row = await env.DB.prepare('SELECT * FROM calendar_links').first();
    expect(JSON.stringify(row)).not.toContain('duradouro');
    expect(row!.user_id).toBe(a.userId);
  });

  it('não volta ao Google antes da hora, e com ele fora do ar mostra o que já sabia', async () => {
    g.events = { eu: [oneDay('1', 'Viagem')] };
    await connect(a);
    g.calls = [];
    expect((await a.json('GET', '/calendar')).body.events).toHaveLength(1);
    expect(g.calls).toEqual([]);
    await env.DB.exec('UPDATE calendar_links SET cached_at = 0');
    g.down = true;
    const r = await a.json('GET', '/calendar');
    expect(r.body).toMatchObject({ expired: false });
    expect(r.body.events).toHaveLength(1);
  });

  it('escolhe as agendas', async () => {
    g.events = { eu: [oneDay('1', 'Viagem')], time: [oneDay('5', 'Do time')] };
    await connect(a);
    const l = await a.json('GET', '/calendar/calendars');
    expect(l.body).toEqual([
      { id: 'eu', name: 'Minha agenda', chosen: true },
      { id: 'feriados', name: 'Feriados', chosen: true },
      { id: 'time', name: 'Time', chosen: false },
    ]);
    const r = await a.json('PUT', '/calendar/calendars', { ids: ['time'] });
    expect(r.body.events.map((e: { title: string }) => e.title)).toEqual(['Do time']);
    expect((await a.json('PUT', '/calendar/calendars', { ids: [] })).body.events).toEqual([]);
  });

  it('só a sessão que pediu termina a ligação', async () => {
    const b = await newClient('b');
    const state = await stateOf(a);
    for (const [c, s] of [
      [b, state],
      [a, `${state}x`],
      [a, 'x.y'],
    ] as const)
      expect((await c.json('POST', '/calendar/finish', { code: 'ok', state: s })).body).toEqual({
        error: 'invalid_state',
      });
    expect((await env.DB.prepare('SELECT * FROM calendar_links').all()).results).toEqual([]);
    // E a ligação de um não aparece para o outro.
    await connect(a);
    expect((await b.json('GET', '/calendar')).body.connected).toBe(false);
    expect((await b.req('GET', '/calendar/calendars')).status).toBe(404);
  });

  it('sem liberar a leitura, não conecta', async () => {
    g.scope = 'openid';
    expect((await connect(a)).body).toEqual({ error: 'calendar_denied' });
  });

  it('autorização retirada no Google: pede para conectar de novo', async () => {
    g.events = { eu: [oneDay('1', 'Viagem')] };
    await connect(a);
    await env.DB.exec('UPDATE calendar_links SET cached_at = 0');
    g.revoked = true;
    expect((await a.json('GET', '/calendar')).body).toMatchObject({ expired: true });
    g.calls = [];
    expect((await a.json('GET', '/calendar')).body).toMatchObject({ expired: true });
    expect(g.calls).toEqual([]);
    g.revoked = false;
    expect((await connect(a)).body).toMatchObject({ expired: false });
  });

  it('desconectar apaga tudo, aqui e no Google', async () => {
    await connect(a);
    g.calls = [];
    expect((await a.req('DELETE', '/calendar')).status).toBe(204);
    expect(g.calls).toEqual(['/revoke']);
    expect((await env.DB.prepare('SELECT * FROM calendar_links').all()).results).toEqual([]);
  });

  it('a volta do Google leva ao site ou ao app, sem gravar nada', async () => {
    const volta = (q: string) => app.request(`/api/v1/calendar/callback?${q}`, {}, env);
    const web = await volta(`code=c&state=${await stateOf(a)}`);
    expect(web.headers.get('Location')).toMatch(/^\/#agenda\?code=c&state=/);
    const cel = await (await volta(`code=c%22%3E&state=${await stateOf(a, 'app')}`)).text();
    expect(cel).toContain('intent://agenda?code=c%22%3E&amp;state=');
    expect(cel).toContain('package=br.com.geglabs.tracker;end');
    expect((await volta('error=access_denied&state=falso')).headers.get('Location')).toBe(
      '/#agenda?erro=1',
    );
  });

  it('sem o cliente do Google configurado, a ligação não é oferecida', async () => {
    const c = await newClient('c', { DB: env.DB });
    expect((await c.json('GET', '/calendar')).body.available).toBe(false);
    expect((await c.req('POST', '/calendar/connect', { client: 'web' })).status).toBe(409);
  });

  const doCelular = (title: string, d = day) => ({ id: title, title, start: d, end: d });
  it('agenda do celular: conecta sem o cliente do Google, atualiza e desliga', async () => {
    const c = await newClient('c', { DB: env.DB });
    const nova = [doCelular('Viagem'), doCelular('Viagem'), doCelular('Velho', addDays(day, -30))];
    const mandar = (connect: boolean, events: object[]) =>
      c.json('PUT', '/calendar/device', { connect, events });
    // Sem ligação, uma atualização atrasada não liga nada.
    expect((await mandar(false, nova)).body.connected).toBe(false);
    const { body } = await mandar(true, nova);
    expect(body).toMatchObject({ available: false, connected: true, source: 'device' });
    expect(body.events.map((e: { title: string }) => e.title)).toEqual(['Viagem']);
    await mandar(false, [doCelular('Outro')]);
    expect((await c.json('GET', '/calendar')).body.events[0].title).toBe('Outro');
    expect((await a.json('GET', '/calendar')).body.connected).toBe(false);
    expect((await c.req('DELETE', '/calendar')).status).toBe(204);
    expect((await mandar(false, nova)).body.connected).toBe(false);
    expect(g.calls).toEqual([]);
  });

  it('trocar de um jeito para o outro: vale só o último, e a autorização do Google é retirada', async () => {
    g.events = { eu: [oneDay('1', 'Do Google')] };
    await connect(a);
    const put = (on: boolean) =>
      a.json('PUT', '/calendar/device', { connect: on, events: [doCelular('Do celular')] });
    // O celular que ficou para trás não derruba a ligação com o Google.
    expect((await put(false)).body).toMatchObject({ source: 'google' });
    g.calls = [];
    expect((await put(true)).body).toMatchObject({ source: 'device' });
    expect(g.calls).toEqual(['/revoke']);
    expect((await a.req('GET', '/calendar/calendars')).status).toBe(404);
    const r = await connect(a);
    expect(r.body).toMatchObject({ source: 'google' });
    expect(r.body.events[0].title).toBe('Do Google');
  });

  it('dia inteiro: o fim do Google é o dia seguinte; recusados e cancelados saem', () => {
    const e = (p: object) => ({ ...oneDay('x', 'X', '2026-12-28'), ...p });
    expect(allDay([e({ end: { date: '2027-01-02' } })])[0]).toMatchObject({
      start: '2026-12-28',
      end: '2027-01-01',
    });
    expect(allDay([e({ summary: ' ' })])[0]!.title).toBe('Sem título');
    expect(allDay([e({ status: 'cancelled' })])).toEqual([]);
    expect(allDay([e({ attendees: [{ self: true, responseStatus: 'declined' }] })])).toEqual([]);
  });
});
