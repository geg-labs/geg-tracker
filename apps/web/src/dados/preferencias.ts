/**
 * Preferências da conta (API, códigos em inglês) ⇄ configuração da tela (protótipo, em português).
 * Puro. O mapa é a única fonte: cada chave da tela tem o par na API e os valores dos dois lados.
 */
import type { PreferencesPatch, TaskColumn, UserPreferences } from '@geg/schemas';
import type { Config } from '../tela/configuracoes';
import type { Coluna } from '../tela/controles';
import type { ConfigPrincipais } from '../tela/visoes';

/** Preferências de exibição da linha (`Config.prefs` da tela). */
const PREFS = {
  prio: ['priorityDisplay', { numero: 'number', pilula: 'pill' }],
  status: ['statusDisplay', { pilula: 'pill', compacto: 'compact' }],
  destaque: ['doingHighlight', { nenhum: 'none', fundo: 'row' }],
  fazendo: ['doingColor', { marca: 'brand', ambar: 'amber', neutro: 'neutral' }],
  icone: ['areaIcon', { contorno: 'outline', cheio: 'filled' }],
  posCompacto: ['compactStatusPosition', { inicio: 'start', fim: 'after_priority' }],
  barra: [
    'progressStyle',
    { fina: 'thin', tingida: 'tinted', segmentada: 'segmented', onda: 'wave' },
  ],
  numero: ['progressNumber', { nenhum: 'none', pct: 'percent', cont: 'fraction' }],
  corProg: ['progressColor', { area: 'area', neutra: 'neutral' }],
  fundoOk: ['doneBackground', { nenhum: 'none', neutro: 'neutral', verde: 'green' }],
  cabecalhos: ['columnHeaders', { ocultos: 'hidden', visiveis: 'visible' }],
  anim: ['animations', { origem: 'on', nenhuma: 'off' }],
  nav: ['navTransition', { suave: 'smooth', cobrinha: 'snake' }],
  ordemAnos: ['yearGoalOrder', { prioridade: 'priority', manual: 'manual' }],
  ordemMes: ['monthGoalOrder', { prioridade: 'priority', manual: 'manual' }],
  praMim: ['leisure', { nao: 'off', sim: 'on' }],
  navFundo: ['navHighlight', { cor: 'color', fundo: 'background' }],
} as const satisfies Record<string, [keyof UserPreferences, Record<string, string>]>;

/** Demais campos da `Config` da tela que são escolhas fechadas. */
const CAMPOS = {
  tema: ['theme', { escuro: 'dark', claro: 'light' }],
  cor: [
    'accentColor',
    {
      laranja: 'orange',
      terracota: 'terracotta',
      verde: 'green',
      petroleo: 'teal',
      azul: 'blue',
      tokyo: 'tokyo',
      roxo: 'purple',
      rosa: 'pink',
    },
  ],
  formaD: ['detailDesktop', { lateral: 'side_panel', dialogo: 'dialog' }],
  addD: ['addDesktop', { 'linha-fim': 'end_row', barra: 'toolbar' }],
  addC: ['addMobile', { 'fab-mini': 'fab', barra: 'toolbar', 'linha-fim': 'end_row' }],
  posC: ['mobileControls', { topo: 'top', base: 'bottom' }],
  folhasC: ['mobileOptions', { junto: 'anchored', folha: 'sheet' }],
} as const satisfies Record<string, [keyof UserPreferences, Record<string, string>]>;

const COLUNA: Record<Coluna, TaskColumn> = {
  area: 'area',
  objetivo: 'goal',
  progresso: 'progress',
  tempo: 'estimate',
  plano: 'plan',
  prazo: 'deadline',
};

const inverso = (m: Record<string, string>) =>
  Object.fromEntries(Object.entries(m).map(([k, v]) => [v, k]));

export function configDe(p: UserPreferences): Config {
  const prefs: Record<string, string> = {};
  for (const [k, [chave, m]] of Object.entries(PREFS)) prefs[k] = inverso(m)[p[chave] as string]!;
  const c: Record<string, unknown> = { prefs, subFim: p.subtaskAtEnd, caixaHover: p.hoverCheckbox };
  for (const [k, [chave, m]] of Object.entries(CAMPOS)) c[k] = inverso(m)[p[chave] as string];
  const col = inverso(COLUNA) as Record<TaskColumn, Coluna>;
  c.cols = new Set(p.visibleColumns.map((x) => col[x]));
  return c as unknown as Config;
}

export const principaisDe = (p: UserPreferences): ConfigPrincipais => ({
  niveis: [...p.mainLevels],
  dias: p.mainDeadlineDays,
  limiteRapida: p.quickLimitMinutes,
});

/** Só o que mudou entre duas configurações da tela, no formato da API. */
export function patchPreferencias(
  a: Config,
  b: Config,
  pa?: ConfigPrincipais,
  pb?: ConfigPrincipais,
): PreferencesPatch {
  const out: Record<string, unknown> = {};
  for (const [k, [chave, m]] of Object.entries(PREFS)) {
    const v = b.prefs[k];
    if (v !== a.prefs[k] && v != null) out[chave] = (m as Record<string, string>)[v];
  }
  for (const [k, [chave, m]] of Object.entries(CAMPOS)) {
    const v = b[k as keyof typeof CAMPOS];
    if (v !== a[k as keyof typeof CAMPOS]) out[chave] = (m as Record<string, string>)[v];
  }
  if (a.subFim !== b.subFim) out.subtaskAtEnd = b.subFim;
  if (a.caixaHover !== b.caixaHover) out.hoverCheckbox = b.caixaHover;
  const cols = (s: Set<Coluna>) => [...s].map((x) => COLUNA[x]).sort();
  if (JSON.stringify(cols(a.cols)) !== JSON.stringify(cols(b.cols)))
    out.visibleColumns = cols(b.cols);
  if (pa && pb) {
    if (JSON.stringify(pa.niveis) !== JSON.stringify(pb.niveis)) out.mainLevels = pb.niveis;
    if (pa.dias !== pb.dias) out.mainDeadlineDays = pb.dias;
    if (pa.limiteRapida !== pb.limiteRapida) out.quickLimitMinutes = pb.limiteRapida;
  }
  return out as PreferencesPatch;
}
