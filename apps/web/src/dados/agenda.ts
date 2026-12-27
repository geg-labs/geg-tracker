/**
 * Google Agenda: só leitura, só eventos de dia inteiro. Dois jeitos de ligar: pela conta do Google, lida pelo servidor
 * (ADR 30), ou pela agenda que já está no celular, lida pelo app Android (ADR 31). Aqui ficam o último estado e a volta da
 * autorização do Google, que chega pelo endereço (site) ou pelo Android (app).
 */
import type { CalendarChoice, CalendarEvent, CalendarState } from '@geg/schemas';
import { useSyncExternalStore } from 'react';
import { agendaDoCelular, enviarDoCelular, escolherNoCelular, NATIVO } from '../nativo/nativo';
import { api, ErroApi } from './api';

export type EventoAgenda = CalendarEvent;
const VAZIO: CalendarState = {
  available: false,
  connected: false,
  expired: false,
  source: null,
  events: [],
};
let estado: CalendarState = VAZIO;
let leu = 0;
/** Muda a cada estado novo: uma leitura que começou antes dele já não vale. */
let vez = 0;
const ouvintes = new Set<() => void>();
function por(e: CalendarState): CalendarState {
  estado = e;
  vez++;
  leu = Date.now();
  ouvintes.forEach((f) => f());
  return e;
}
export const estadoAgenda = () => estado;
export const useAgenda = () =>
  useSyncExternalStore((f) => {
    ouvintes.add(f);
    return () => void ouvintes.delete(f);
  }, estadoAgenda);
/** Os eventos de um dia (`YYYY-MM-DD`). */
export const eventosDe = (a: CalendarState, dia: string) =>
  a.events.filter((e) => e.start <= dia && dia <= e.end);

/** Lê de novo se passou `idade`. A tela nunca espera por isto, e uma falha deixa o que já estava. */
export async function lerAgenda(idade = 0): Promise<void> {
  if (Date.now() - leu < idade) return;
  await ler();
  // O celular é quem sabe o que mudou na agenda dele.
  if (!NATIVO || estado.source !== 'device') return;
  const r = await enviarDoCelular(false).catch(() => null);
  if (r?.mudou) await ler();
}
async function ler(): Promise<void> {
  const esta = vez;
  await api.agenda().then(
    (e) => void (esta === vez && por(e)),
    () => {},
  );
}
/** Saiu da conta: os eventos dela não ficam para a próxima. */
export const esquecerAgenda = () => {
  por(VAZIO);
  leu = 0;
};

/** Leva ao Google. No Android abre o navegador: o Google não aceita o pedido de dentro de um app. */
export async function conectarAgenda(): Promise<void> {
  const { url } = await api.conectarAgenda(NATIVO ? 'app' : 'web');
  window.location.href = url;
}
export const desconectarAgenda = () =>
  api.desconectarAgenda().then(() => por({ ...VAZIO, available: estado.available }));

/** Liga à agenda deste celular. Falso se a pessoa não deixou ler. */
export async function conectarCelular(): Promise<boolean> {
  if (!(await agendaDoCelular(true)).pode) return false;
  await enviarDoCelular(true);
  por(await api.agenda());
  return true;
}

export async function agendas(): Promise<CalendarChoice[]> {
  if (estado.source !== 'device') return api.agendas();
  const a = await agendaDoCelular(false);
  if (!a.pode) throw new Error('sem permissão');
  return a.agendas;
}
export async function escolherAgendas(ids: string[]): Promise<void> {
  if (estado.source !== 'device') return void por(await api.escolherAgendas(ids));
  await escolherNoCelular(ids);
  await enviarDoCelular(true);
  por(await api.agenda());
}

let volta: string | null = null;
let aoVoltar: (() => void) | null = null;
/** `agenda?code=…&state=…`, como veio do Google pelo servidor. */
export function voltouDoGoogle(onde: string): void {
  volta = onde.slice(onde.indexOf('?') + 1);
  aoVoltar?.();
}
/** No site a volta vem no endereço: sai dele antes de qualquer outra coisa. */
export function lerVoltaDoEndereco(): void {
  if (!window.location.hash.startsWith('#agenda?')) return;
  voltouDoGoogle(window.location.hash);
  window.history.replaceState(null, '', window.location.pathname);
}
/** Com a conta aberta, termina a ligação que estiver esperando. `avisar` recebe a frase do resultado. */
export function terminarVolta(avisar: (s: string) => void): () => void {
  const terminar = async () => {
    if (!volta) return;
    const q = new URLSearchParams(volta);
    volta = null;
    const code = q.get('code');
    const state = q.get('state');
    if (!code || !state) return avisar('O Google Agenda não foi conectado');
    try {
      por(await api.terminarAgenda(code, state));
      avisar('Google Agenda conectado');
    } catch (e) {
      const negou = e instanceof ErroApi && e.codigo === 'calendar_denied';
      avisar(
        negou
          ? 'Faltou permitir a leitura da agenda na tela do Google · tente de novo'
          : 'Não deu para conectar o Google Agenda · tente de novo',
      );
    }
  };
  aoVoltar = () => void terminar();
  void terminar();
  return () => {
    aoVoltar = null;
  };
}
