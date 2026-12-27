/** Conversa com o Google Agenda, só leitura (ADR 30). */
import { addDays } from '@geg/domain';
import type { CalendarEvent } from '@geg/schemas';

export interface Client {
  id: string;
  secret: string;
}
const SCOPE = 'https://www.googleapis.com/auth/calendar.readonly';
const API = 'https://www.googleapis.com/calendar/v3';
const TIMEOUT = 8000;

/** O Google não aceita mais a autorização: a pessoa a retirou, ou ela venceu. */
export class Revoked extends Error {}

export function authUrl(c: Client, redirect: string, state: string): string {
  const q = new URLSearchParams({
    client_id: c.id,
    redirect_uri: redirect,
    response_type: 'code',
    scope: SCOPE,
    // Sem isto o Google só manda a autorização duradoura na primeira vez.
    access_type: 'offline',
    prompt: 'consent',
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

interface Tokens {
  access_token: string;
  refresh_token?: string;
  scope?: string;
}
async function token(c: Client, p: Record<string, string>): Promise<Tokens> {
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ client_id: c.id, client_secret: c.secret, ...p }),
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (r.ok) return r.json();
  const { error } = (await r.json().catch(() => ({}))) as { error?: string };
  if (error === 'invalid_grant') throw new Revoked();
  throw new Error(`google token ${r.status} ${error ?? ''}`);
}

/** Troca o código pela autorização duradoura. Nulo se a pessoa não liberou a leitura da agenda. */
export async function exchange(c: Client, code: string, redirect: string): Promise<string | null> {
  const t = await token(c, { grant_type: 'authorization_code', code, redirect_uri: redirect });
  return t.refresh_token && t.scope?.split(' ').includes(SCOPE) ? t.refresh_token : null;
}

export const access = async (c: Client, refresh: string): Promise<string> =>
  (await token(c, { grant_type: 'refresh_token', refresh_token: refresh })).access_token;

/** Retira a autorização no Google. Se falhar, a daqui é apagada do mesmo jeito. */
export async function revoke(refresh: string): Promise<void> {
  await fetch('https://oauth2.googleapis.com/revoke', {
    method: 'POST',
    body: new URLSearchParams({ token: refresh }),
    signal: AbortSignal.timeout(TIMEOUT),
  }).catch(() => {});
}

/** Todas as páginas de uma lista, até o limite. */
async function pages<T>(accessToken: string, path: string, q: URLSearchParams): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < 5; i++) {
    const r = await fetch(`${API}${path}?${q}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(TIMEOUT),
    });
    // Uma agenda que saiu da conta não derruba as outras.
    if (r.status === 404) return out;
    if (!r.ok) throw new Error(`google calendar ${r.status}`);
    const p = (await r.json()) as { items?: T[]; nextPageToken?: string };
    out.push(...(p.items ?? []));
    if (!p.nextPageToken) break;
    q.set('pageToken', p.nextPageToken);
  }
  return out;
}

export interface GoogleCalendar {
  id: string;
  summary: string;
  summaryOverride?: string;
  selected?: boolean;
  primary?: boolean;
}
export const calendars = (accessToken: string) =>
  pages<GoogleCalendar>(
    accessToken,
    '/users/me/calendarList',
    new URLSearchParams({
      maxResults: '250',
      fields: 'nextPageToken,items(id,summary,summaryOverride,selected,primary)',
    }),
  );

export interface GoogleEvent {
  id: string;
  summary?: string;
  status?: string;
  start?: { date?: string };
  end?: { date?: string };
  attendees?: { self?: boolean; responseStatus?: string }[];
}

/** Só os de dia inteiro que a pessoa não recusou. No Google o fim é o dia seguinte ao último. */
export function allDay(items: GoogleEvent[]): CalendarEvent[] {
  return items.flatMap((e) => {
    const start = e.start?.date;
    if (!start || e.status === 'cancelled') return [];
    if (e.attendees?.some((a) => a.self && a.responseStatus === 'declined')) return [];
    const last = e.end?.date ? addDays(e.end.date, -1) : start;
    return [
      {
        id: e.id,
        title: e.summary?.trim() || 'Sem título',
        start,
        end: last < start ? start : last,
      },
    ];
  });
}

/** Eventos de dia inteiro das agendas entre dois dias, sem repetir o que está em mais de uma. */
export async function events(
  accessToken: string,
  ids: string[],
  from: string,
  to: string,
): Promise<CalendarEvent[]> {
  const lists = await Promise.all(
    ids.map((id) => {
      const q = new URLSearchParams({
        // Um dia de folga de cada lado: o Google filtra pelo fuso da agenda.
        timeMin: `${addDays(from, -1)}T00:00:00Z`,
        timeMax: `${addDays(to, 2)}T00:00:00Z`,
        singleEvents: 'true',
        maxResults: '2500',
        fields:
          'nextPageToken,items(id,summary,status,start/date,end/date,attendees(self,responseStatus))',
      });
      // Ficam de fora o local de trabalho e os horários de foco.
      for (const t of ['default', 'birthday', 'fromGmail', 'outOfOffice'])
        q.append('eventTypes', t);
      return pages<GoogleEvent>(accessToken, `/calendars/${encodeURIComponent(id)}/events`, q);
    }),
  );
  return within(lists.flatMap(allDay), from, to);
}

/** O que toca o intervalo, em ordem, sem repetir o que está em mais de uma agenda. */
export function within(all: CalendarEvent[], from: string, to: string): CalendarEvent[] {
  const seen = new Set<string>();
  return all
    .filter((e) => {
      const key = `${e.title}/${e.start}/${e.end}`;
      return e.end >= from && e.start <= to && !seen.has(key) && !!seen.add(key);
    })
    .sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
}
