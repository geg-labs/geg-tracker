/* O exemplo do app com o que a rodada 2 precisa: os dias de cada hábito, subtarefas e o passo do "+". */
import { OBJETIVOS_EXEMPLO, PROXIMO_EXEMPLO } from '../../src/tela/mes/exemplo';
import type { ItemObjetivo, Objetivo } from '../../src/tela/mes/ritmo';

export interface Item extends ItemObjetivo {
  /** Hábito: dias do mês cumpridos. */ dias?: number[];
  /** Quantidade que se conta de um em um; sem ele, o "+" pergunta o valor. */ passo?: number;
  subs?: { titulo: string; ok: boolean }[];
  /** Combinado mudado no meio do mês: vale o novo, guarda o antigo. */ antes?: number;
}
export interface Obj extends Omit<Objetivo, 'itens'> { itens: Item[] }

const DIAS: Record<string, number[]> = {
  'Praticar 15 minutos': [1, 2, 3, 5, 7, 8, 10, 12, 14],
  Treinos: [2, 5, 9, 13],
  'Jantar sem celular': [1, 2, 4, 5, 6, 8, 9, 11, 13, 15],
};
const SUBS: Record<string, [string, boolean][]> = {
  'Cortar assinaturas': [['Revista digital', true], ['Streaming que ninguém usa', true], ['Academia antiga', false], ['Seguro do celular velho', false]],
};
const item = (i: ItemObjetivo): Item => ({
  ...i,
  dias: i.tipo === 'habito' ? (i.feito ? DIAS[i.titulo] : []) : undefined,
  passo: i.unidade === 'aulas' || i.unidade === 'livros' ? 1 : undefined,
  subs: SUBS[i.titulo]?.map(([titulo, ok]) => ({ titulo, ok })),
});
const obj = (o: Objetivo): Obj => ({ ...o, itens: o.itens.map(item) });
const prio = (o: Obj) => o.prio ?? 9;
export const DEZEMBRO = OBJETIVOS_EXEMPLO.map(obj).sort((a, b) => prio(a) - prio(b));
export const JANEIRO = PROXIMO_EXEMPLO.map(obj);

let n = 0;
export const id = () => `novo${++n}`;
/** Leva o que falta de um objetivo para o mês seguinte. */
export const continuar = (o: Obj): Obj => ({
  ...o,
  id: id(),
  continua: o.titulo,
  itens: o.itens
    .filter((i) => i.tipo === 'habito' || i.feito < i.compromisso)
    .map((i) => ({
      ...i,
      id: id(),
      feito: 0,
      antes: undefined,
      dias: i.dias && [],
      subs: i.subs?.filter((s) => !s.ok),
      compromisso: i.tipo === 'habito' ? i.compromisso : i.compromisso - i.feito,
    })),
});
