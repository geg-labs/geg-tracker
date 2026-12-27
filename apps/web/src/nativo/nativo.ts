/**
 * O que só existe no app Android (build com `--mode android`; ver ARCHITECTURE §6 e ADR 27). No site, `NATIVO` é falso
 * e nada disto entra no pacote.
 *
 * Do lado do Android responde o plugin `Geg` (`android/…/GegPlugin.java`): sessão cifrada, cor da abertura do sistema e
 * cor das barras. Uma falha do plugin nunca trava o app: no pior caso, a pessoa entra de novo.
 */
import { CORES, type CorPrincipal } from '../marca/cores';
import { useSyncExternalStore } from 'react';
import type { AparenciaWidgets } from './widgets';

export const NATIVO = import.meta.env.VITE_NATIVO === '1';
/** Endereço da API: no site é a mesma origem. */
export const API = NATIVO ? (import.meta.env.VITE_API as string) : '';

export interface AgendaDoCelular {
  pode: boolean;
  agendas: { id: string; name: string; chosen: boolean }[];
}

/** Só ver; perguntar se nunca perguntou; perguntar enquanto o Android deixar; ou, se não deixa mais, abrir os ajustes. */
type Pedir = '' | 'se-nunca' | 'marcar' | 'ligar';

interface PluginGeg {
  /** Sessão guardada e quanto a marca do sistema fica abaixo do centro da nossa tela (px de CSS). */
  inicio(): Promise<{ token?: string; desvio: number; ir?: string }>;
  guardarSessao(o: { token: string }): Promise<void>;
  apagarSessao(): Promise<void>;
  /** A tela já está desenhada: o Android tira a abertura dele. */
  pronto(): Promise<void>;
  barras(o: { fundo: string; escuro: boolean }): Promise<void>;
  corAbertura(o: { cor: string; base: string }): Promise<void>;
  /** Cores e ícones para os widgets da tela inicial, e de onde eles buscam os dados. */
  widgets(o: AparenciaWidgets & { api: string }): Promise<void>;
  /** Algo foi salvo na conta: os widgets e os lembretes buscam de novo. */
  mudou(): Promise<void>;
  /** Os avisos deste app aparecem neste celular? `pedir`: quanto insistir (ver o plugin). */
  avisos(o: { pedir: Pedir }): Promise<{ pode: boolean }>;
  /** A agenda deste celular (`Agenda.java`): se dá para ler e quais agendas há nele. `pedir`: pergunta à pessoa. */
  agenda(o: { pedir: boolean }): Promise<AgendaDoCelular>;
  agendaEscolher(o: { ids: string[] }): Promise<void>;
  /** Manda os eventos para a conta. `conectar`: a ligação passa a ser deste celular. `mudou`: a conta recebeu algo novo. */
  agendaEnviar(o: { conectar: boolean }): Promise<{ mudou: boolean }>;
}

let plugin: PluginGeg | null = null;
let sessao: string | null = null;
export const token = () => sessao;

/** Antes de desenhar: lê a sessão guardada. */
export async function prepararNativo(): Promise<void> {
  if (!NATIVO) return;
  const { registerPlugin } = await import('@capacitor/core');
  plugin = registerPlugin<PluginGeg>('Geg');
  const r = await plugin.inicio().catch(() => null);
  sessao = r?.token ?? null;
  document.documentElement.style.setProperty('--ab-desvio', `${r?.desvio ?? 0}px`);
  window.gegVoltar = voltar;
  window.gegIr = pedirIr;
  if (r?.ir) pedirIr(r.ir);
}

export function definirSessao(t: string | null): void {
  sessao = t;
  if (t) void plugin?.guardarSessao({ token: t }).catch(() => {});
  else void plugin?.apagarSessao().catch(() => {});
}

export const telaPronta = () => void plugin?.pronto().catch(() => {});
export const barras = (fundo: string, escuro: boolean) =>
  void plugin?.barras({ fundo, escuro }).catch(() => {});
export const corAbertura = (cor: CorPrincipal) =>
  void plugin?.corAbertura({ cor, base: CORES[cor].base }).catch(() => {});

export const aparenciaNosWidgets = (a: AparenciaWidgets) =>
  void plugin?.widgets({ ...a, api: API }).catch(() => {});

/** Depois de gravar algo na conta. Várias gravações seguidas viram uma busca só. */
let espera: ReturnType<typeof setTimeout> | undefined;
export function salvou(): void {
  if (!NATIVO) return;
  clearTimeout(espera);
  espera = setTimeout(() => void plugin?.mudou().catch(() => {}), 1500);
}

/* Lembretes: o aviso só aparece com a permissão do Android. */
let pode: boolean | null = null;
const ouvintes = new Set<() => void>();
async function verAvisos(pedir: Pedir) {
  const r = await plugin?.avisos({ pedir }).catch(() => null);
  if (!r || r.pode === pode) return;
  pode = r.pode;
  ouvintes.forEach((f) => f());
}
export const pedirAvisos = (pedir: Exclude<Pedir, ''>) => void verAvisos(pedir);
/** Os avisos estão ligados? `null`: ainda não se sabe (ou é o site). Volta a olhar quando a pessoa volta ao app. */
export const useAvisos = () =>
  useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      const ver = () => void (document.visibilityState === 'visible' && verAvisos(''));
      ver();
      document.addEventListener('visibilitychange', ver);
      return () => {
        ouvintes.delete(f);
        document.removeEventListener('visibilitychange', ver);
      };
    },
    () => pode,
  );

/* Toque num widget ou num aviso: ele diz aonde ir. Se as telas ainda não estão prontas (app abrindo, ou sem conta), o pedido espera. */
export type IrDoWidget = 'inicio' | 'habitos' | 'mes' | 'nova' | `tarefa/${string}`;
let pedido: IrDoWidget | null = null;
let aoPedir: ((d: IrDoWidget) => void) | null = null;
const semPlugin = () => Promise.reject(new Error('sem plugin'));
export const agendaDoCelular = (pedir: boolean) => plugin?.agenda({ pedir }) ?? semPlugin();
export const escolherNoCelular = (ids: string[]) => plugin?.agendaEscolher({ ids }) ?? semPlugin();
export const enviarDoCelular = (conectar: boolean) =>
  plugin?.agendaEnviar({ conectar }) ?? semPlugin();

/** A volta do Google Agenda não é um lugar para ir: segue para quem termina a ligação (`dados/agenda.ts`). */
let daAgenda: ((onde: string) => void) | null = null;
let agenda: string | null = null;
export function ouvirAgenda(f: (onde: string) => void): void {
  daAgenda = f;
  if (agenda) f(agenda);
  agenda = null;
}
function pedirIr(d: string) {
  if (d.startsWith('agenda?')) {
    if (daAgenda) daAgenda(d);
    else agenda = d;
    return;
  }
  pedido = d as IrDoWidget;
  if (aoPedir) entregar(aoPedir);
}
function entregar(f: (d: IrDoWidget) => void) {
  const d = pedido;
  pedido = null;
  if (d) f(d);
}
export function ouvirWidgets(f: (d: IrDoWidget) => void): () => void {
  aoPedir = f;
  entregar(f);
  return () => {
    if (aoPedir === f) aoPedir = null;
  };
}
/** "Nova tarefa" no widget: o Início abre já escrevendo. */
let nova = false;
export const pedirNova = () => void (nova = true);
export function pegarNova(): boolean {
  const n = nova;
  nova = false;
  return n;
}

/** Toque no aviso de uma tarefa: o Início abre com ela. */
let tarefa: string | null = null;
export const pedirTarefa = (id: string) => void (tarefa = id);
export function pegarTarefa(): string | null {
  const t = tarefa;
  tarefa = null;
  return t;
}

declare global {
  interface Window {
    /** Chamado pelo Android quando um widget é tocado com o app já aberto. */
    gegIr?: (onde: string) => void;
    /** Botão Voltar do Android: verdadeiro se o app tratou; falso, o Android põe o app em segundo plano. */
    gegVoltar?: () => boolean;
  }
}

const visivel = (e: Element) => e.getClientRects().length > 0;
/** Menus, janelas e folhas, na ordem em que foram abertos. */
const ABERTOS = '[role=dialog], [role=menu], .painel';
/** O "voltar" das páginas (detalhe da tarefa, configurações). */
const VOLTAR = '.dtc-voltar, .cfg-voltar';
let teimoso: Element | null = null;

/** Voltar fecha um passo por vez: o que está por cima, a página, e depois vai ao Início. */
export function voltar(): boolean {
  const pagina = [...document.querySelectorAll<HTMLElement>(VOLTAR)].filter(visivel).at(-1);
  const aberto = [...document.querySelectorAll<HTMLElement>(ABERTOS)]
    .filter((e) => visivel(e) && !(pagina && e.contains(pagina)) && e !== teimoso)
    .at(-1);
  if (aberto) {
    const foco = document.activeElement;
    const alvo = foco && aberto.contains(foco) ? foco : aberto;
    alvo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    // O que não fechar com Esc não pode prender a pessoa: a próxima vez passa adiante.
    setTimeout(() => {
      teimoso = aberto.isConnected && visivel(aberto) ? aberto : null;
    }, 400);
    return true;
  }
  if (pagina) {
    pagina.click();
    return true;
  }
  const [inicio] = document.querySelectorAll<HTMLElement>(
    '.nav-base .geg-nav button, .nav-base .geg-nav a',
  );
  if (inicio && inicio.getAttribute('aria-current') !== 'page') {
    inicio.click();
    return true;
  }
  return false;
}
