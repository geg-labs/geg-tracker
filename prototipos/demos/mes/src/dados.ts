/* O exemplo do app com o que a rodada 3 precisa: o registro de cada dia (de onde saem os hábitos, a curva e a previsão),
ícone de hábito e de progresso, subtarefas e o passo do "+". */
import { OBJETIVOS_EXEMPLO, PROXIMO_EXEMPLO } from '../../src/tela/mes/exemplo';
import type { Duracao, Plano, Prioridade, Status } from '../../src/tela/dados';
import { janelaMes, progressoItem, type JanelaMes } from '../../src/tela/mes/ritmo';
import type { NomeIconeArea } from '../../src/tela/icones';
import type { ItemObjetivo, Objetivo } from '../../src/tela/mes/ritmo';

export type Registro = [dia: number, quanto: number];
export interface Item extends ItemObjetivo {
  /** O que foi feito em cada dia do mês; `feito` é sempre a soma. */ log: Registro[];
  icone?: NomeIconeArea;
  /** Progresso que se conta de um em um; sem ele, o "+" pergunta o valor. */ passo?: number;
  /** Subtarefas: marcadas como em Tarefas (status), com o dia em que foram concluídas. */ subs?: { titulo: string; status: Status; dia: number | null }[];
  /** Tarefa: o mesmo que ela tem na tela Tarefas. */ status?: Status;
  prio?: Prioridade;
  prazo?: number;
  plano?: Plano;
  tempo?: Duracao;
  /** Hábito com quantidade: quanto vale um dia cumprido. Sem ele, o dia é sim ou não. */ porDia?: { meta: number; un: string; passo?: number };
  /** Hábito: dias pulados. Não contam e não quebram a sequência. */ pulos?: number[];
  /** Hábito fora de objetivo: a área é dele. */ area?: string;
  /** Dias cumpridos nos cinco meses anteriores (julho a novembro); `null` antes de existir. */ hist?: (number | null)[];
  /** Mês seguinte: o mesmo item no mês atual, para sugerir a meta. */ base?: Item;
  /** Dia do mês em que entrou: o ritmo conta daí. */ desde?: number;
  /** Meta trocada no meio do mês: vale a nova, guarda a antiga. */ antes?: number;
}
export interface Obj extends Omit<Objetivo, 'itens'> { itens: Item[]; /** Como veio do mês anterior. */ leva?: Leva }

const um = (...ds: number[]): Registro[] => ds.map((d) => [d, 1]);
const MAIS: Record<string, Partial<Item>> = {
  'Praticar 15 minutos': { log: um(1, 2, 3, 5, 7, 8, 10, 12, 14), icone: 'conversa', pulos: [11], hist: [null, null, 8, 12, 15] },
  Treinos: { log: um(2, 5, 9, 13), icone: 'esporte', hist: [9, 11, 12, 10, 8] },
  'Jantar sem celular': { log: um(1, 2, 4, 5, 6, 8, 9, 11, 13, 15), icone: 'comida', hist: [null, 10, 12, 15, 18] },
  'Aulas com professor': { log: um(2, 4, 7, 9, 11, 14), icone: 'estudo', passo: 1 },
  Guardar: { log: [[1, 600], [5, 400], [10, 500], [15, 300]], icone: 'dinheiro' },
  Quilômetros: { log: [[2, 6], [5, 8], [9, 8], [13, 10]], icone: 'montanha', titulo: 'Correr 60 km' },
  'Livros terminados': { log: um(6, 15), icone: 'book', passo: 1 },
  'Encontrar parceiro de conversação': { log: um(3) },
  'Doar roupas que não uso': { log: um(12) },
  'Cortar assinaturas': { log: um(4, 9), subs: [{ titulo: 'Revista digital', status: 'done', dia: 4 }, { titulo: 'Streaming que ninguém usa', status: 'done', dia: 9 }, { titulo: 'Academia antiga', status: 'todo', dia: null }, { titulo: 'Seguro do celular velho', status: 'todo', dia: null }] },
};
const item = (i: ItemObjetivo): Item => ({ ...i, ...MAIS[i.titulo], log: i.feito ? (MAIS[i.titulo]?.log ?? []) : [] });
const obj = (o: Objetivo): Obj => ({ ...o, itens: o.itens.map(item) });
export const porPrio = (xs: Obj[]) => [...xs].sort((a, b) => (a.prio ?? 9) - (b.prio ?? 9));
/** Troca os registros e refaz a soma. */
export const comLog = (i: Item, log: Registro[]): Item => ({ ...i, log, feito: ate({ ...i, log }, 31) });
/** Realizado até o fim do dia `d`: soma, ou dias cumpridos no hábito. */
export const ate = (i: Item, d: number) => (i.tipo === 'habito' ? Array.from({ length: d }, (_, k) => k + 1).filter((x) => noDiaD(i, x) >= (i.porDia?.meta ?? 1)).length : Math.round(i.log.reduce((s, [x, q]) => s + (x <= d ? q : 0), 0) * 100) / 100);
export const noDiaD = (i: Item, d: number) => i.log.reduce((s, [x, q]) => s + (x === d ? q : 0), 0);
/** A janela do ritmo do item: o mês, ou desde que ele foi criado. */
export const janelaDe = (i: Item): JanelaMes => { const j = janelaMes(); return i.desde ? { ...j, inicio: `${j.inicio.slice(0, 8)}${String(i.desde).padStart(2, '0')}` } : j; };
export const statusDoItem = (i: Item): Status => (i.subs ? (i.subs.every((s) => s.status === 'done') ? 'done' : i.subs.some((s) => s.status === 'done' || s.status === 'doing') ? 'doing' : 'todo') : progressoItem(i) >= 1 ? 'done' : (i.status ?? (i.feito > 0 ? 'doing' : 'todo')));

const AGUA: Item = { id: 'agua', titulo: 'Beber água', tipo: 'habito', icone: 'cafe', compromisso: 25, unidade: 'dias', feito: 0, log: [], porDia: { meta: 2, un: 'litros', passo: 0.25 }, hist: [12, 15, 14, 20, 23] };
const agua = () => comLog(AGUA, ([[1, 2], [2, 2], [3, 1.5], [4, 2], [5, 2], [6, 1], [7, 2], [8, 2.25], [9, 2], [10, 2], [11, 0.75], [12, 2], [13, 2], [14, 2], [15, 1.25], [16, 0.5]] as Registro[]));
export const DEZEMBRO = porPrio(OBJETIVOS_EXEMPLO.map(obj)).map((o) => (o.id === 'o3' ? { ...o, itens: [...o.itens, agua()] } : o));
/** Hábitos que não são de nenhum objetivo. */
const solto = (i: Partial<Item> & { titulo: string; compromisso: number; log: Registro[] }): Item => comLog({ id: `s-${i.titulo}`, tipo: 'habito', unidade: 'dias', feito: 0, ...i }, i.log);
export const SOLTOS: Item[] = [
  solto({ titulo: 'Escrever no diário', area: 'pessoas', icone: 'note', compromisso: 31, log: um(1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 13, 14, 15), pulos: [12], hist: [14, 18, 22, 25, 27] }),
  solto({ titulo: 'Ler', area: 'estudos', icone: 'book', compromisso: 20, porDia: { meta: 20, un: 'páginas', passo: 5 }, log: [[1, 20], [2, 25], [4, 20], [5, 10], [6, 30], [8, 20], [9, 20], [11, 25], [12, 10], [13, 20], [15, 30]], hist: [16, 14, 11, 9, 13] }),
  solto({ titulo: 'Cozinhar em casa', area: 'casa', icone: 'comida', compromisso: 13, log: um(1, 3, 6, 7, 10, 12, 13, 15), hist: [null, null, null, 9, 12] }),
];
/** Toque no anel: marca ou desmarca o dia. */
export const marcarDia = (i: Item, d: number): Item => { const m = i.porDia?.meta ?? 1; return comLog({ ...i, pulos: i.pulos?.filter((x) => x !== d) }, [...i.log.filter(([y]) => y !== d), ...(noDiaD(i, d) >= m ? [] : [[d, m] as Registro])]); };
export const pularDia = (i: Item, d: number): Item => comLog({ ...i, pulos: i.pulos?.includes(d) ? i.pulos.filter((x) => x !== d) : [...(i.pulos ?? []), d] }, i.log.filter(([y]) => y !== d));
/** Toque num dia da régua ou do calendário, como no Início: vazio → feito → pulado → vazio. */
export const girarDia = (i: Item, d: number): Item => (i.pulos?.includes(d) || noDiaD(i, d) >= (i.porDia?.meta ?? 1) ? pularDia(i, d) : marcarDia(i, d));
const baseDe = (t: string) => DEZEMBRO.flatMap((o) => o.itens).find((i) => i.titulo === t);
export const JANEIRO: Obj[] = PROXIMO_EXEMPLO.map(obj).map((o) => ({ ...o, leva: o.continua ? ('resto' as const) : undefined, itens: o.itens.map((i) => ({ ...i, base: baseDe(i.titulo) })) }));

let n = 0;
export const id = () => `novo${++n}`;
export type Leva = 'resto' | 'igual' | 'nao';
/** Leva um objetivo para o mês seguinte: só o que falta (32 de 60 km → 28 km) ou tudo de novo. Hábito volta inteiro. */
export const levar = (o: Obj, leva: 'resto' | 'igual'): Obj => ({
  ...o,
  id: id(),
  continua: o.titulo,
  leva,
  itens: o.itens
    .filter((i) => leva === 'igual' || i.tipo === 'habito' || i.feito < i.compromisso)
    .map((i) => {
      const subs = i.subs?.filter((s) => leva === 'igual' || s.status !== 'done').map((s) => ({ ...s, status: 'todo' as const, dia: null }));
      const compromisso = leva === 'igual' || i.tipo === 'habito' ? i.compromisso : i.compromisso - i.feito;
      // O nome acompanha a meta: "Correr 60 km" com 32 feitos vira "Correr 28 km".
      return { ...i, id: id(), titulo: i.titulo.replace(new RegExp(`\\b${i.compromisso}\\b`), String(compromisso)), base: i, feito: 0, log: [], antes: undefined, desde: undefined, status: undefined, subs, compromisso };
    }),
});
