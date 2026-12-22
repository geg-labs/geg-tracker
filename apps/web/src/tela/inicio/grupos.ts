/* Regras do Início (Hoje e Semana), PROPOSTA_PLANEJAMENTO §3–4. PROTÓTIPO: ficam aqui, sobre as linhas da tela
(datas relativas a hoje), até o usuário aprovar a rodada; depois viram domínio em packages/domain, com exemplos
no DOMAIN.md. Recebem as linhas já expandidas (cada vez de uma série é uma linha, ver repeticao.ts). */
import { pendente } from '../status';
import { percorrer, statusDe, type Tarefa } from '../dados';

export interface Item {
  t: Tarefa;
  /** Tarefa-mãe, quando o item é uma subtarefa. */
  mae?: Tarefa;
}

/** Tarefas e subtarefas numa lista só (a mãe com subtarefas também entra, com o status derivado). */
export function achatar(ts: Tarefa[]): Item[] {
  return percorrer(ts).map(({ t, maes }) => ({
    t: t.filhos?.length ? { ...t, status: statusDe(t) } : t,
    mae: maes.at(-1),
  }));
}

const aberta = (t: Tarefa) => pendente(statusDe(t));
const diaPlano = (t: Tarefa) => (t.plano && 'dia' in t.plano ? t.plano.dia : undefined);
const semanaPlano = (t: Tarefa) => (t.plano && 'semana' in t.plano ? t.plano.semana : undefined);
/** Fechada hoje (concluída ou cancelada/pulada). */
const fechadaHoje = (t: Tarefa) => !aberta(t) && t.fechada === 0;

/* ------------------------------------------------------------------ Hoje */

export type IdGrupo = 'atrasadas' | 'prazoHoje' | 'planoHoje' | 'proximos';
export interface Grupo {
  id: IdGrupo;
  titulo: string;
  itens: Item[];
}
export interface Sugestao extends Item {
  pontos: number;
  /** Os dois fatores que mais pesaram, fora a prioridade, que a linha já mostra ("parada há 6 semanas"). Vazio
   * quando não há o que dizer. */
  motivo: string;
}
export interface Hoje {
  grupos: Grupo[];
  /** Abertas com o dia planejado no passado: não voltam sozinhas (aviso para replanejar). */
  anteriores: Item[];
  /** Todas, da mais pontuada à menos; a tela mostra 3 por vez. */
  sugestoes: Sugestao[];
  placar: { feitas: number; total: number };
  /** Tudo o que foi concluído hoje, planejado ou não (sem as mães, que seguem as subtarefas). */
  feitas: Item[];
}

const TITULOS: Record<IdGrupo, string> = {
  atrasadas: 'Atrasadas',
  prazoHoje: 'Prazo hoje',
  planoHoje: 'Para hoje',
  proximos: 'Vence em breve',
};

/**
 * Cada tarefa aparece uma vez, no primeiro grupo cuja regra casar (§3.1):
 * atrasadas (aberta e prazo < hoje) · prazo hoje · planejei para hoje · próximos prazos (1–7 dias, abertas) ·
 * aviso "ficaram de dias anteriores" (aberta e dia planejado < hoje) · se sobrar tempo (sugestões).
 * Fechadas hoje continuam no grupo (riscadas), para o placar fazer sentido; fechadas antes somem.
 *
 * Placar (§3.2): contadas = prazo hoje ∪ planejadas hoje (cada uma uma vez; a atrasada planejada hoje conta).
 * Com `atrasadasContam` (questão 4), as atrasadas abertas não planejadas para hoje também contam.
 * feitas = contadas concluídas. O que foi concluído hoje fora das contadas aparece em `feitas`, sem mudar o placar.
 * Hábitos entram na etapa 4.
 */
export interface RegrasHoje {
  /** Questão 4 (em aberto): a atrasada que não foi planejada para hoje também entra no placar? */
  atrasadasContam?: boolean;
  /** Questão 5 (em aberto): quanto o foco da semana soma na sugestão (proposta: 2). */
  pesoFoco?: number;
}

export function montarHoje(linhas: Tarefa[], regras: RegrasHoje = {}): Hoje {
  const itens = achatar(linhas);
  const vistos = new Set<string>();
  const grupo = (id: IdGrupo, regra: (t: Tarefa) => boolean): Grupo => {
    const g = itens.filter(
      ({ t }) => !vistos.has(t.id) && (aberta(t) || fechadaHoje(t)) && regra(t),
    );
    g.forEach(({ t }) => vistos.add(t.id));
    return { id, titulo: TITULOS[id], itens: ordenar(g) };
  };
  const grupos = [
    grupo('atrasadas', (t) => aberta(t) && t.prazo != null && t.prazo < 0),
    grupo('prazoHoje', (t) => t.prazo === 0),
    grupo('planoHoje', (t) => diaPlano(t) === 0),
    grupo('proximos', (t) => aberta(t) && t.prazo != null && t.prazo >= 1 && t.prazo <= 7),
  ];
  // O que vence em breve vem por data: a pergunta ali é "o que chega primeiro".
  grupos[3]!.itens.sort((a, b) => a.t.prazo! - b.t.prazo!);
  const anteriores = itens.filter(({ t }) => {
    const d = diaPlano(t);
    return !vistos.has(t.id) && aberta(t) && d != null && d < 0;
  });
  anteriores.forEach(({ t }) => vistos.add(t.id));

  const atrasada = (t: Tarefa) => t.prazo != null && t.prazo < 0 && aberta(t);
  const contadas = itens.filter(
    ({ t }) =>
      t.prazo === 0 || diaPlano(t) === 0 || (regras.atrasadasContam === true && atrasada(t)),
  );
  const placar = {
    feitas: contadas.filter(({ t }) => statusDe(t) === 'done').length,
    total: contadas.filter(({ t }) => statusDe(t) !== 'cancelled').length,
  };

  const candidatas = itens.filter(({ t }) => {
    const s = semanaPlano(t);
    return (
      !vistos.has(t.id) &&
      aberta(t) &&
      diaPlano(t) == null &&
      (s == null || s === 0) &&
      !t.filhos?.length
    );
  });
  const sugestoes = candidatas
    .map((i) => ({ ...i, ...pontuar(i.t, regras.pesoFoco) }))
    .sort((a, b) => b.pontos - a.pontos || (b.t.criada ?? 0) - (a.t.criada ?? 0));
  const feitas = itens.filter(
    ({ t }) => statusDe(t) === 'done' && t.fechada === 0 && !t.filhos?.length,
  );
  return { grupos, anteriores, sugestoes, placar, feitas };
}

/** Dentro do grupo: abertas antes das fechadas; depois prioridade (0 = máxima, vazia por último) e data. */
function ordenar(g: Item[]): Item[] {
  const p = (t: Tarefa) => t.prio ?? 9;
  const d = (t: Tarefa) => t.prazo ?? diaPlano(t) ?? 99;
  return [...g].sort(
    (a, b) => Number(!aberta(a.t)) - Number(!aberta(b.t)) || p(a.t) - p(b.t) || d(a.t) - d(b.t),
  );
}

/**
 * Pontos de uma sugestão (§3.3, adaptado à prioridade 0–4 do app):
 *   peso(prioridade) × 2, com peso = 4 − nível (0 → 4 … 4 → 0; sem prioridade → 0)
 * + (prazo em ≤ 14 dias ? (14 − dias) / 2 : 0)
 * + min(dias desde a criação / 14, 3)
 * + (no foco da semana ? pesoFoco : 0), pesoFoco = 2 na proposta (questão 5 compara com 4)
 * Ex.: prioridade 1 (muito alta), criada há 45 dias, no foco, sem prazo → 3×2 + 3 + 2 = 11.
 */
export function pontuar(t: Tarefa, pesoFoco = 2): { pontos: number; motivo: string } {
  const f: { v: number; txt: string }[] = [];
  if (t.prazo != null && t.prazo >= 0 && t.prazo <= 14)
    f.push({ v: (14 - t.prazo) / 2, txt: `prazo em ${t.prazo} ${t.prazo === 1 ? 'dia' : 'dias'}` });
  const idade = t.criada ?? 0;
  if (idade >= 7) {
    const sem = Math.floor(idade / 7);
    f.push({
      v: Math.min(idade / 14, 3),
      txt: `parada há ${sem} ${sem === 1 ? 'semana' : 'semanas'}`,
    });
  }
  if (semanaPlano(t) === 0) f.push({ v: pesoFoco, txt: 'separada para a semana' });
  const prio = t.prio != null ? (4 - t.prio) * 2 : 0;
  const pontos = prio + f.reduce((s, x) => s + x.v, 0) + (idade < 7 ? idade / 14 : 0);
  const motivo = [...f]
    .sort((a, b) => b.v - a.v)
    .slice(0, 2)
    .map((x) => x.txt)
    .join(' · ');
  return { pontos: Math.round(pontos * 10) / 10, motivo };
}

/* ------------------------------------------------------------------ Semana */

/** Demorada: estimativa de 2 h ou mais (dias, semanas e meses sempre são). Ex.: 90 min → não; 120 min → sim. */
export const demorada = (t: Tarefa) =>
  !!t.tempo &&
  (t.tempo.un === 'min' ? t.tempo.n >= 120 : t.tempo.un === 'h' ? t.tempo.n >= 2 : true);

/** O que dá para separar para uma semana: aberta, sem plano, sem subtarefas e que não é a vez de uma série. */
export const semPlano = (linhas: Tarefa[]): Item[] =>
  ordenar(achatar(linhas).filter(({ t }) => aberta(t) && !t.plano && !t.vez && !t.filhos?.length));

export interface Dia {
  /** Dias a partir de hoje. */
  rel: number;
  planejadas: Item[];
  prazos: Item[];
  /** "Ideal até" neste dia (sem prazo obrigatório no mesmo dia). */
  ideais: Item[];
}
export interface Semana {
  /** Dias da semana (do primeiro dia configurado ao último), relativos a hoje. */
  dias: Dia[];
  /** Planejadas para a semana, sem dia. */
  foco: Item[];
  /** Prazos da semana (e atrasados), em ordem de data, com onde estão planejados. */
  prazos: Item[];
  /** Prazos das duas semanas seguintes, em ordem de data. */
  depois: Item[];
  /** Demoradas (2 h ou mais) abertas e ainda sem dia, da maior prioridade à menor. */
  demoradas: Item[];
  placar: { feitas: number; total: number };
}

/**
 * Semana `desloc` (0 = esta) a partir do primeiro dia `inicio` (0 = domingo), com hoje no dia da semana `hojeDow`.
 * Foco: plano na semana, sem dia. Por dia: planejadas naquele dia. Prazos: prazo dentro da semana; na semana
 * atual também os atrasados. Depois: prazo nos 14 dias após a semana. Demoradas: estimativa de 2 h ou mais, sem dia
 * nem prazo já listado. Placar: planejadas na semana (foco + por dia) concluídas de todas elas.
 */
export function montarSemana(
  linhas: Tarefa[],
  hojeDow: number,
  inicio: number,
  desloc = 0,
): Semana {
  const primeiro = -((hojeDow - inicio + 7) % 7) + 7 * desloc;
  const ultimo = primeiro + 6;
  const itens = achatar(linhas).filter(({ t }) => !t.filhos?.length);
  const viva = (t: Tarefa) => aberta(t) || (t.fechada != null && t.fechada <= 7);
  const dias: Dia[] = Array.from({ length: 7 }, (_, i) => {
    const rel = primeiro + i;
    return {
      rel,
      planejadas: ordenar(itens.filter(({ t }) => viva(t) && diaPlano(t) === rel)),
      prazos: ordenar(itens.filter(({ t }) => viva(t) && t.prazo === rel)),
      ideais: ordenar(itens.filter(({ t }) => aberta(t) && t.alvo === rel && t.prazo !== rel)),
    };
  });
  const foco = ordenar(itens.filter(({ t }) => viva(t) && semanaPlano(t) === desloc));
  const prazos = itens
    .filter(
      ({ t }) =>
        t.prazo != null &&
        ((t.prazo >= primeiro && t.prazo <= ultimo && viva(t)) ||
          (desloc === 0 && t.prazo < primeiro && aberta(t))),
    )
    .sort((a, b) => a.t.prazo! - b.t.prazo!);
  const depois = itens
    .filter(({ t }) => aberta(t) && t.prazo != null && t.prazo > ultimo && t.prazo <= ultimo + 14)
    .sort((a, b) => a.t.prazo! - b.t.prazo!);
  const listadas = new Set([...foco, ...prazos, ...depois].map(({ t }) => t.id));
  const demoradas = ordenar(
    itens.filter(({ t }) => aberta(t) && demorada(t) && diaPlano(t) == null && !listadas.has(t.id)),
  );
  const planejadas = [...foco, ...dias.flatMap((d) => d.planejadas)];
  return {
    dias,
    foco,
    prazos,
    depois,
    demoradas,
    placar: {
      feitas: planejadas.filter(({ t }) => statusDe(t) === 'done').length,
      total: planejadas.filter(({ t }) => statusDe(t) !== 'cancelled').length,
    },
  };
}
