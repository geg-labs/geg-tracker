/* O que cada parte do Início mostra (DOMAIN.md §5.9), a partir das linhas da tela: datas relativas a hoje e cada vez
de uma série como uma linha (repeticao.ts). Onde a tarefa entra e o dia sugerido são regras do domínio
(`placeInDay`, `suggestDays`); aqui ficam a ordem, as sugestões de tempo livre e os textos. */
import { placeInDay, suggestDays, type DayPlacement } from '@geg/domain';
import { pendente } from '../status';
import { ehRapida, maeHerdada, percorrer, statusDe, type Plano, type Tarefa } from '../dados';
import { curto, maiuscula } from './datas';

export interface Item {
  t: Tarefa;
  /** Tarefa-mãe, quando o item é uma subtarefa. */
  mae?: Tarefa;
}

/** Tarefas e subtarefas numa lista só (a mãe com subtarefas também entra, com o status derivado). */
export const achatar = (ts: Tarefa[]): Item[] =>
  percorrer(ts).map(({ t, maes }) => ({
    t: t.filhos?.length ? { ...t, status: statusDe(t) } : t,
    mae: maeHerdada(maes),
  }));

/** As abertas marcadas para Pra mim, ou dentro de uma marcada. Da que repete, só a vez que já chegou. */
export const minhas = (ts: Tarefa[]): Tarefa[] =>
  percorrer(ts)
    .filter(
      ({ t, maes }) =>
        !t.filhos?.length &&
        pendente(t.status) &&
        [t, ...maes].some((x) => x.lazer) &&
        (!t.vez || (t.prazo ?? diaPlano(t) ?? 0) <= 0),
    )
    .map(({ t }) => t);

const diaPlano = (t: Tarefa) => (t.plano && 'dia' in t.plano ? t.plano.dia : null);
const semanaPlano = (t: Tarefa) => (t.plano && 'semana' in t.plano ? t.plano.semana : null);

/** Lugar da tarefa aberta. A vez de uma série já tem o dia dela: a de hoje está no plano, seja prazo ou não. */
export function lugar(t: Tarefa): DayPlacement<number> {
  if (t.vez && (t.prazo ?? diaPlano(t)) === 0) return { kind: 'plan' };
  const fatos = {
    plannedDate: diaPlano(t),
    plannedWeek: semanaPlano(t),
    deadline: t.prazo ?? null,
  };
  return placeInDay(fatos, 0, 0);
}

export interface Sugestao extends Item {
  pontos: number;
}
export interface Inicio {
  /** Abertas planejadas para hoje. */
  plano: Item[];
  /** Vencem hoje e não estão no plano. */
  vencem: Item[];
  /** Ficaram para trás: sem um dia que ainda valha. */
  replanejar: Item[];
  /** Abertas num dia à frente (o planejado ou, sem ele, o do prazo). */
  futuro: { it: Item; dia: number }[];
  /** Planejadas para esta semana, sem dia nem prazo à frente. */
  semDia: Item[];
  /** Planejadas para uma semana à frente, sem dia. */
  outraSemana: Item[];
  /** Para o tempo livre: abertas sem dia, da mais pontuada à menos. */
  sugestoes: Sugestao[];
  /** Com subtarefas e sem data nenhuma: não cabem num tempo livre, mas dá para pôr num dia. */
  maesSemDia: Sugestao[];
  /** Concluídas hoje, planejadas ou não (sem as mães, que seguem as subtarefas). */
  feitas: Item[];
  /** Do plano de hoje, quantas já foram feitas. */
  progresso: { feitas: number; total: number };
}

const prio = ({ t, mae }: Item) => t.prio ?? mae?.prio ?? 9;
const porPrazo = (a: Item, b: Item) => (a.t.prazo ?? 999) - (b.t.prazo ?? 999) || prio(a) - prio(b);

export function montarInicio(linhas: Tarefa[]): Inicio {
  const r: Inicio = {
    plano: [],
    vencem: [],
    replanejar: [],
    futuro: [],
    semDia: [],
    outraSemana: [],
    sugestoes: [],
    maesSemDia: [],
    feitas: [],
    progresso: { feitas: 0, total: 0 },
  };
  let doPlanoFeitas = 0;
  for (const it of achatar(linhas)) {
    const { t } = it;
    if (!pendente(t.status)) {
      // Sem `fechada`: acabou de ser concluída e o servidor ainda não respondeu; vale hoje.
      if (t.status !== 'done' || t.filhos?.length || (t.fechada ?? 0) !== 0) continue;
      r.feitas.push(it);
      if (lugar(t).kind === 'plan') doPlanoFeitas++;
      continue;
    }
    const l = lugar(t);
    if (l.kind === 'plan') r.plano.push(it);
    else if (l.kind === 'due') r.vencem.push(it);
    else if (l.kind === 'replan') r.replanejar.push(it);
    else if (l.kind === 'scheduled') r.futuro.push({ it, dia: l.day });
    else if (l.kind === 'week') (semanaPlano(t) === 0 ? r.semDia : r.outraSemana).push(it);
    else if (l.kind === 'none' && t.filhos?.length && !t.vez)
      r.maesSemDia.push({ ...it, pontos: pontuar(t, it.mae) });
    const livre =
      l.kind === 'none' || l.kind === 'week' || (l.kind === 'scheduled' && diaPlano(t) == null);
    if (livre && !t.vez && !t.filhos?.length && (semanaPlano(t) ?? 0) === 0)
      r.sugestoes.push({ ...it, pontos: pontuar(t, it.mae) });
  }
  // No plano: primeiro o que vence hoje, depois as vencidas, depois a prioridade.
  const peso = (t: Tarefa) => (t.prazo === 0 ? 0 : t.prazo != null && t.prazo < 0 ? 1 : 2);
  r.plano.sort((a, b) => peso(a.t) - peso(b.t) || prio(a) - prio(b));
  r.vencem.sort((a, b) => prio(a) - prio(b));
  r.replanejar.sort(porPrazo);
  r.semDia.sort((a, b) => prio(a) - prio(b));
  r.sugestoes.sort((a, b) => b.pontos - a.pontos || (b.t.criada ?? 0) - (a.t.criada ?? 0));
  r.progresso = { feitas: doPlanoFeitas, total: doPlanoFeitas + r.plano.length };
  return r;
}

/** O que pode entrar no dia, para escolher de uma vez (DOMAIN §5.9). As que repetem têm dia próprio: só aparecem em `ja`. */
export interface Escolha {
  /** Já no plano de hoje. */
  ja: Item[];
  vence: Item[];
  atras: Item[];
  /** Desta semana sem dia e, depois, as sem dia, da mais pontuada à menos. */
  ideias: Item[];
  amanha: Item[];
  /** Planejadas para daqui a 2 a 7 dias. */
  proximos: Item[];
  /** Depois disso, e as das próximas semanas sem dia. */
  depois: Item[];
}
export function paraEscolher(d: Inicio): Escolha {
  const usadas = new Set<string>();
  const novas = (xs: Item[]) =>
    xs.filter(({ t }) => !t.vez && !usadas.has(t.id) && !!usadas.add(t.id));
  const futuro = [...d.futuro].sort((a, b) => a.dia - b.dia);
  const dias = (de: number, ate: number) =>
    novas(futuro.filter((f) => f.dia >= de && f.dia <= ate).map((f) => f.it));
  return {
    ja: d.plano,
    vence: novas(d.vencem),
    atras: novas(d.replanejar),
    ideias: novas([
      ...d.semDia,
      ...[...d.sugestoes, ...d.maesSemDia].sort((a, b) => b.pontos - a.pontos),
    ]),
    amanha: dias(1, 1),
    proximos: dias(2, 7),
    depois: [...dias(8, Infinity), ...novas(d.outraSemana)],
  };
}
/** Alguma tarefa já foi posta em hoje, feita ou não? As que repetem entram sozinhas e não contam. */
export const diaEscolhido = (d: Inicio): boolean =>
  [...d.plano, ...d.feitas].some(({ t }) => !t.vez && lugar(t).kind === 'plan');

/**
 * Pontos de uma sugestão (PROPOSTA_PLANEJAMENTO §3.3, adaptado à prioridade 0–4 do app):
 *   (4 − nível) × 2 (sem prioridade → 0) + (prazo em ≤ 14 dias ? (14 − dias) / 2 : 0)
 * + min(dias desde a criação / 14, 3) + (planejada para a semana ? 2 : 0)
 * Ex.: prioridade 1, criada há 45 dias, na semana, sem prazo → 6 + 3 + 2 = 11.
 */
export function pontuar(t: Tarefa, mae?: Tarefa): number {
  const p = t.prio ?? mae?.prio;
  const pontos =
    (p != null ? (4 - p) * 2 : 0) +
    (t.prazo != null && t.prazo >= 0 && t.prazo <= 14 ? (14 - t.prazo) / 2 : 0) +
    Math.min((t.criada ?? 0) / 14, 3) +
    (semanaPlano(t) === 0 ? 2 : 0);
  return Math.round(pontos * 10) / 10;
}

/** Minutos para somar o dia: o tempo escrito ou, sem ele, o das subtarefas abertas; rápida 5, sem estimativa 15; dias, semanas e meses contam 2 h do dia. */
export function minutos(t: Tarefa): number {
  if (t.tempo) return t.tempo.un === 'min' ? t.tempo.n : t.tempo.un === 'h' ? t.tempo.n * 60 : 120;
  const fs = t.filhos?.filter((f) => pendente(statusDe(f)));
  if (fs?.length) return fs.reduce((s, f) => s + minutos(f), 0);
  return ehRapida(t) ? 5 : 15;
}
export const carga = (xs: Item[]) => xs.reduce((s, x) => s + minutos(x.t), 0);
/** "25 min", "1 h", "2 h 30". */
export function duracao(min: number): string {
  if (min < 60) return `${Math.max(5, Math.round(min / 5) * 5)} min`;
  const q = Math.round(min / 30) / 2;
  return `${Math.floor(q)} h${q % 1 ? ' 30' : ''}`;
}

/** Dia sugerido para cada uma que ficou para trás, contando o que já há em hoje e nos sete dias seguintes. */
export function sugerirDias(i: Inicio, xs: Item[]): Map<string, number> {
  const usado = Array.from({ length: 8 }, (_, d) =>
    d === 0
      ? carga([...i.plano, ...i.vencem, ...i.feitas])
      : carga(i.futuro.filter((f) => f.dia === d).map((f) => f.it)),
  );
  const dias = suggestDays(
    xs.map((x) => minutos(x.t)),
    usado,
  );
  return new Map(xs.map((x, n) => [x.t.id, dias[n]!]));
}

const ha = (d: number) => (d === -1 ? 'ontem' : `há ${-d} dias`);
/** Por que está em Replanejar: "Venceu há 11 dias, sem dia planejado", "Planejada para seg, 14, há 2 dias". */
export function origem(t: Tarefa): string {
  const d = diaPlano(t);
  const s = semanaPlano(t);
  if (t.vez)
    return t.prazo != null
      ? `Venceu ${ha(t.prazo)}, repete`
      : `Planejada para ${curto(d!)}, ${ha(d!)}, repete`;
  const p =
    d != null
      ? `planejada para ${curto(d)}`
      : s != null
        ? s === -1
          ? 'planejada para a semana passada'
          : `planejada para ${-s} semanas atrás`
        : 'sem dia planejado';
  if (t.prazo != null && t.prazo < 0) return `Venceu ${ha(t.prazo)}, ${p}`;
  return d != null ? `${maiuscula(p)}, ${ha(d)}` : maiuscula(p);
}

/** Como o campo e o aviso chamam o novo plano: "Amanhã", "Sex, 18", "Esta semana". */
export const nomePlano = (p: Plano | undefined, dia: (n: number) => string): string =>
  !p
    ? 'Sem dia'
    : 'dia' in p
      ? maiuscula(dia(p.dia))
      : p.semana === 0
        ? 'Esta semana'
        : 'Próxima semana';
