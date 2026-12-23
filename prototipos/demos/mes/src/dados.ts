/* O exemplo do app com o que a rodada 3 precisa: o registro de cada dia (de onde saem os hábitos, a curva e a previsão),
ícone de hábito e de progresso, subtarefas e o passo do "+". */
import { OBJETIVOS_EXEMPLO, PROXIMO_EXEMPLO } from '../../src/tela/mes/exemplo';
import type { NomeIconeArea } from '../../src/tela/icones';
import type { ItemObjetivo, Objetivo } from '../../src/tela/mes/ritmo';

export type Registro = [dia: number, quanto: number];
export interface Item extends ItemObjetivo {
  /** O que foi feito em cada dia do mês; `feito` é sempre a soma. */ log: Registro[];
  icone?: NomeIconeArea;
  /** Progresso que se conta de um em um; sem ele, o "+" pergunta o valor. */ passo?: number;
  subs?: { titulo: string; dia: number | null }[];
  /** Meta trocada no meio do mês: vale a nova, guarda a antiga. */ antes?: number;
}
export interface Obj extends Omit<Objetivo, 'itens'> { itens: Item[] }

const um = (...ds: number[]): Registro[] => ds.map((d) => [d, 1]);
const MAIS: Record<string, Partial<Item>> = {
  'Praticar 15 minutos': { log: um(1, 2, 3, 5, 7, 8, 10, 12, 14), icone: 'conversa' },
  Treinos: { log: um(2, 5, 9, 13), icone: 'esporte' },
  'Jantar sem celular': { log: um(1, 2, 4, 5, 6, 8, 9, 11, 13, 15), icone: 'comida' },
  'Aulas com professor': { log: um(2, 4, 7, 9, 11, 14), icone: 'estudo', passo: 1 },
  Guardar: { log: [[1, 600], [5, 400], [10, 500], [15, 300]], icone: 'dinheiro' },
  Quilômetros: { log: [[2, 6], [5, 8], [9, 8], [13, 10]], icone: 'montanha' },
  'Livros terminados': { log: um(6, 15), icone: 'book', passo: 1 },
  'Encontrar parceiro de conversação': { log: um(3) },
  'Doar roupas que não uso': { log: um(12) },
  'Cortar assinaturas': { log: um(4, 9), subs: [{ titulo: 'Revista digital', dia: 4 }, { titulo: 'Streaming que ninguém usa', dia: 9 }, { titulo: 'Academia antiga', dia: null }, { titulo: 'Seguro do celular velho', dia: null }] },
};
const item = (i: ItemObjetivo): Item => ({ ...i, ...MAIS[i.titulo], log: i.feito ? (MAIS[i.titulo]?.log ?? []) : [] });
const obj = (o: Objetivo): Obj => ({ ...o, itens: o.itens.map(item) });
export const porPrio = (xs: Obj[]) => [...xs].sort((a, b) => (a.prio ?? 9) - (b.prio ?? 9));
export const DEZEMBRO = porPrio(OBJETIVOS_EXEMPLO.map(obj));
export const JANEIRO = PROXIMO_EXEMPLO.map(obj);

/** Troca os registros e refaz a soma. */
export const comLog = (i: Item, log: Registro[]): Item => ({ ...i, log, feito: Math.round(log.reduce((s, x) => s + x[1], 0) * 100) / 100 });

let n = 0;
export const id = () => `novo${++n}`;
/** Leva o que falta de um objetivo para o mês seguinte. */
export const continuar = (o: Obj): Obj => ({
  ...o,
  id: id(),
  continua: o.titulo,
  itens: o.itens
    .filter((i) => i.tipo === 'habito' || i.feito < i.compromisso)
    .map((i) => ({ ...i, id: id(), feito: 0, log: [], antes: undefined, subs: i.subs?.filter((s) => s.dia == null), compromisso: i.tipo === 'habito' ? i.compromisso : i.compromisso - i.feito })),
});
