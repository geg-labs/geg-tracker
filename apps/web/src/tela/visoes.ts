/* Regras das visualizações, filtros, ordenação e modos (TAREFAS §4 e §5). Puro: sem React. */
import {
  ehRapida,
  filhosDe,
  maeDe,
  maeHerdada,
  percorrer,
  statusDe,
  type Status,
  type Tarefa,
} from './dados';
import { pendente } from './status';

export type Visao = 'principais' | 'todas' | 'rapidas' | 'prazos' | 'concluidas';
export type Ordem = 'prioridade' | 'prazo' | 'pendencia';
export type Modo = 'arvore' | 'plana';
export type PrioFiltro = '0' | '1' | '2' | '3' | '4' | 'vazia';

export const VISOES: { valor: Visao; rotulo: string }[] = [
  { valor: 'principais', rotulo: 'Principais' },
  { valor: 'todas', rotulo: 'Todas' },
  { valor: 'rapidas', rotulo: 'Rápidas' },
  { valor: 'prazos', rotulo: 'Prazos' },
  { valor: 'concluidas', rotulo: 'Concluídas' },
];
export const ORDENS: { valor: Ordem; rotulo: string }[] = [
  { valor: 'prioridade', rotulo: 'Prioridade' },
  { valor: 'prazo', rotulo: 'Prazo' },
  { valor: 'pendencia', rotulo: 'Mais antigas' },
];

export interface Filtros {
  busca: string;
  areas: string[];
  /** Títulos de objetivo; '' = sem objetivo. */ objetivos: string[];
  prios: PrioFiltro[];
  status: Status[];
  /** Filtro rápido: só os níveis escolhidos em Principais, sem a regra de prazo. */ prioritarias: boolean;
  canceladas: boolean;
}
export const SEM_FILTRO: Filtros = {
  busca: '',
  areas: [],
  objetivos: [],
  prios: [],
  status: [],
  prioritarias: false,
  canceladas: false,
};
export const nFiltros = (f: Filtros) =>
  f.areas.length +
  f.objetivos.length +
  f.prios.length +
  f.status.length +
  (f.prioritarias ? 1 : 0) +
  (f.canceladas ? 1 : 0);

export interface ConfigPrincipais {
  niveis: number[];
  dias: number;
  limiteRapida: number;
}
export const CONFIG_INICIAL: ConfigPrincipais = { niveis: [0, 1], dias: 7, limiteRapida: 15 };

export interface Linha {
  t: Tarefa;
  mae?: Tarefa;
  contexto?: boolean;
  filhos?: Linha[];
}
export interface Bloco {
  titulo?: string;
  tom?: 'atraso';
  linhas: Linha[];
}

/** Subtarefa herda da mãe o que não tem: prioridade, prazo, objetivo. */
const ef = (t: Tarefa, mae?: Tarefa) => ({
  prio: t.prio ?? mae?.prio ?? null,
  prazo: t.prazo ?? mae?.prazo,
  objetivo: t.objetivo ?? mae?.objetivo,
});
const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export interface Entrada {
  visao: Visao;
  filtros: Filtros;
  ordem: Ordem;
  modo: Modo;
  cfg: ConfigPrincipais;
  /** Concluídas nesta visita: continuam na lista até trocar de visualização. */ recentes: Set<string>;
  /** Criadas nesta visita: aparecem mesmo que um filtro as esconda. */ novas?: Set<string>;
}

export function montar(tarefas: Tarefa[], e: Entrada): { blocos: Bloco[]; total: number } {
  const { visao, filtros: f, cfg, recentes } = e;
  const pend = (t: Tarefa) =>
    pendente(statusDe(t)) || percorrer([t]).some((x) => recentes.has(x.t.id));

  const naVisao = (t: Tarefa, mae?: Tarefa): boolean => {
    const x = ef(t, mae);
    switch (visao) {
      case 'principais':
        return (
          pend(t) &&
          ((x.prio != null && cfg.niveis.includes(x.prio)) ||
            (x.prazo != null && x.prazo <= cfg.dias))
        );
      case 'todas':
        return pend(t);
      case 'rapidas':
        return pend(t) && ehRapida(t, cfg.limiteRapida);
      case 'prazos':
        return pend(t) && x.prazo != null;
      case 'concluidas': {
        const s = statusDe(t);
        return s === 'done' || (f.canceladas && s === 'cancelled');
      }
    }
  };
  const passa = (t: Tarefa, mae?: Tarefa): boolean => {
    const x = ef(t, mae);
    if (f.busca && !norm(t.titulo).includes(norm(f.busca.trim()))) return false;
    if (f.areas.length && !f.areas.includes(t.area)) return false;
    if (f.objetivos.length && !f.objetivos.includes(x.objetivo ?? '')) return false;
    if (
      f.prios.length &&
      !f.prios.includes(x.prio == null ? 'vazia' : (String(x.prio) as PrioFiltro))
    )
      return false;
    if (f.status.length && !f.status.includes(statusDe(t))) return false;
    if (f.prioritarias && !(x.prio != null && cfg.niveis.includes(x.prio))) return false;
    return true;
  };
  const ok = (t: Tarefa, mae?: Tarefa) =>
    (!!e.novas?.has(t.id) && pendente(statusDe(t))) || (naVisao(t, mae) && passa(t, mae));

  let linhas: Linha[] = [];
  if (e.modo === 'plana') {
    // Lista plana: só as folhas (tarefas sem subtarefas e subtarefas), a mãe vira referência. Sem duplicação.
    for (const { t, maes } of percorrer(tarefas)) {
      const mae = maeHerdada(maes);
      if (!t.filhos?.length && ok(t, mae)) linhas.push({ t, mae });
    }
  } else {
    // Filtro que acha subtarefa: as mães acima dela aparecem como contexto, abertas, só com o que foi encontrado.
    const buscar = (t: Tarefa, mae?: Tarefa): Linha[] => {
      if (ok(t, mae)) return [{ t, mae }];
      const filhos = filhosDe(maeDe(t, mae)).flatMap((s) => buscar(s, maeDe(t, mae)));
      return filhos.length ? [{ t, mae, contexto: true, filhos }] : [];
    };
    linhas = tarefas.flatMap((t) => buscar(t));
  }

  const chave = (l: Linha) => ef(l.t, l.mae);
  const porPrio = (a: Linha, b: Linha) => (chave(a).prio ?? 9) - (chave(b).prio ?? 9);
  const porPrazo = (a: Linha, b: Linha) => (chave(a).prazo ?? 1e9) - (chave(b).prazo ?? 1e9);
  const porIdade = (a: Linha, b: Linha) => (b.t.criada ?? 0) - (a.t.criada ?? 0);
  const ordens = {
    prioridade: [porPrio, porPrazo],
    prazo: [porPrazo, porPrio],
    pendencia: [porIdade, porPrio],
  };
  const cmp = (fs: ((a: Linha, b: Linha) => number)[]) => (a: Linha, b: Linha) => {
    for (const g of fs) {
      const r = g(a, b);
      if (r) return r;
    }
    return 0;
  };

  const contar = (ls: Linha[]): number =>
    ls.reduce((n, l) => n + (l.contexto ? contar(l.filhos!) : 1), 0);
  const total = contar(linhas);

  if (visao === 'prazos') {
    linhas.sort(cmp([porPrazo, porPrio]));
    const faixas: [string, (d: number) => boolean, Bloco['tom']?][] = [
      ['Atrasadas', (d) => d < 0, 'atraso'],
      ['Hoje', (d) => d === 0],
      ['Próximos 7 dias', (d) => d > 0 && d <= 7],
      ['Depois', (d) => d > 7],
    ];
    return {
      total,
      blocos: faixas
        .map(([titulo, em, tom]) => ({
          titulo,
          tom,
          linhas: linhas.filter((l) => em(chave(l).prazo!)),
        }))
        .filter((b) => b.linhas.length),
    };
  }
  if (visao === 'concluidas') {
    const quando = (l: Linha): number =>
      l.t.fechada ?? Math.min(...(l.filhos ?? []).map(quando), 99);
    linhas.sort((a, b) => quando(a) - quando(b));
    const faixas: [string, (d: number) => boolean][] = [
      ['Hoje', (d) => d === 0],
      ['Ontem', (d) => d === 1],
      ['Esta semana', (d) => d > 1 && d <= 7],
      ['Antes', (d) => d > 7],
    ];
    return {
      total,
      blocos: faixas
        .map(([titulo, em]) => ({ titulo, linhas: linhas.filter((l) => em(quando(l))) }))
        .filter((b) => b.linhas.length),
    };
  }
  linhas = [...linhas].sort(cmp(ordens[e.ordem]));
  return { total, blocos: [{ linhas }] };
}

/** Hoje (dia lógico do usuário, à meia-noite local) e o dia em que a semana começa (0 = domingo).
 * Definidos pela raiz do app ao carregar; a tela guarda datas como dias relativos a hoje. */
export let HOJE = new Date();
export let INICIO_SEMANA = 0;
export function definirHoje(dia: string, inicioSemana: number) {
  const [a, m, d] = dia.split('-').map(Number) as [number, number, number];
  HOJE = new Date(a, m - 1, d);
  INICIO_SEMANA = inicioSemana;
}
/** Dias até o próximo dia da semana `alvo` (0 = hoje, se já for ele). */
export const ateDiaDaSemana = (alvo: number) => (alvo - HOJE.getDay() + 7) % 7;
/** Dias até o último dia desta semana e deste mês. */
export const ateFimDaSemana = () => ateDiaDaSemana((INICIO_SEMANA + 6) % 7);
export const ateFimDoMes = () =>
  new Date(HOJE.getFullYear(), HOJE.getMonth() + 1, 0).getDate() - HOJE.getDate();

/** Rótulo curto de um dia relativo a hoje. */
export const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const MESES = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];
export function rotuloPrazo(d: number): string {
  if (d === 0) return 'Hoje';
  if (d === 1) return 'Amanhã';
  if (d === -1) return 'Ontem';
  if (d < 0) return `Há ${-d} dias`;
  const x = new Date(HOJE);
  x.setDate(x.getDate() + d);
  return d <= 6 ? `${DIAS[x.getDay()]}, ${x.getDate()}` : `${x.getDate()} ${MESES[x.getMonth()]}`;
}
export const rotuloFechada = (d: number) => (d === 0 ? 'Hoje' : d === 1 ? 'Ontem' : `Há ${d} dias`);

/** Criação rápida: o que a tarefa nova herda da visualização e dos filtros ativos (TAREFAS §8, 8b).
Um único valor filtrado vira a propriedade (área, objetivo, prioridade, status pendente). Em Rápidas nasce rápida; em
Prazos pede o prazo; em Principais, sem prioridade filtrada, nasce com o nível mais brando da configuração, para
aparecer na lista em que foi criada. Concluídas não cria. */
export interface Heranca {
  campos: Partial<Tarefa>;
  pedePrazo: boolean;
  origem: string[];
}
export function herdar(e: { visao: Visao; filtros: Filtros; cfg: ConfigPrincipais }): Heranca {
  const f = e.filtros;
  const campos: Partial<Tarefa> = {};
  const origem: string[] = [];
  if (f.areas.length === 1) {
    campos.area = f.areas[0];
    origem.push('área');
  }
  if (f.objetivos.length === 1 && f.objetivos[0]) {
    campos.objetivo = f.objetivos[0];
    origem.push('objetivo');
  }
  if (f.prios.length === 1) {
    campos.prio = f.prios[0] === 'vazia' ? null : (Number(f.prios[0]) as 0);
    origem.push('prioridade');
  } else if (f.prioritarias || e.visao === 'principais') {
    campos.prio = Math.max(...e.cfg.niveis) as 0;
    origem.push('prioridade');
  }
  const st = f.status[0];
  if (f.status.length === 1 && st && pendente(st)) {
    campos.status = st;
    origem.push('status');
  }
  if (e.visao === 'rapidas') {
    campos.rapida = true;
    origem.push('rápida');
  }
  return { campos, pedePrazo: e.visao === 'prazos', origem };
}
