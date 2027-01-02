/* O modelo da tela para hábitos e objetivos: cada item traz os registros do mês, e tudo o que aparece sai deles. */
import { uuidv7, type ColorScale, type HabitReminder } from '@geg/schemas';
import type { Duracao, Plano, Prioridade, Status } from '../dados';
import { janelaMes, progressoItem, type JanelaMes } from './ritmo';
import type { NomeIconeArea } from '../icones';
import type { ItemObjetivo, Objetivo } from './ritmo';

export type Registro = [dia: number, quanto: number];
export interface Item extends ItemObjetivo {
  /** O que foi feito em cada dia do mês; `feito` é sempre a soma. */ log: Registro[];
  /** A tarefa ou o hábito por trás do item; sem ele, os dois têm o mesmo id. */ ref?: string;
  icone?: NomeIconeArea;
  /** Progresso que se conta de um em um; sem ele, o "+" pergunta o valor. */ passo?: number;
  /** Subtarefas: marcadas como em Tarefas (status), com o dia em que foram concluídas. */ subs?: {
    id?: string;
    titulo: string;
    status: Status;
    dia: number | null;
  }[];
  /** Tarefa: o mesmo que ela tem na tela Tarefas. */ status?: Status;
  prio?: Prioridade;
  prazo?: number;
  plano?: Plano;
  tempo?: Duracao;
  /** Hábito com quantidade: quanto vale um dia cumprido. Sem ele, o dia é sim ou não. */ porDia?: {
    meta: number;
    un: string;
    passo?: number;
  };
  /** Hábito com quantidade: cores dos dias; sem ela, a da área. */ escala?: ColorScale;
  /** Hábito sem meta do dia: cada dia soma o que foi feito; `compromisso` é o total do mês, 0 se não houver. */ livre?: boolean;
  /** Amostra: um dia comum, para sortear os meses anteriores. */ tipico?: number;
  /** Hábito: dias pulados. Não contam e não quebram a sequência. */ pulos?: number[];
  /** Hábito: a que horas avisar. Presente e vazio = tirar. */ lembrete?: HabitReminder;
  /** Hábito fora de objetivo: a área é dele. */ area?: string;
  /** Amostra: dias cumpridos nos meses anteriores, o último é o mês passado; `null` antes de existir. */ hist?: (
    number | null
  )[];
  /** Mês seguinte: o mesmo item no mês atual, para sugerir a meta. */ base?: Item;
  /** Dia do mês em que entrou: o ritmo conta daí. */ desde?: number;
  /** Meta trocada no meio do mês: vale a nova, guarda a antiga. */ antes?: number;
  /** Lugar dentro do objetivo, depois de arrastado. */ ordem?: number;
  /** Hábito: a área de onde vem o ícone, quando ele não tem um próprio. */ daArea?: string;
  /** Hábito: lugar na lista de hábitos. */ ordemHab?: number;
}
export interface Obj extends Omit<Objetivo, 'itens'> {
  itens: Item[];
  /** O objetivo do ano de que este faz parte. */ anual?: string;
  /** Como veio do mês anterior. */ leva?: Leva;
  /** Lugar na ordem manual. */ ordem?: number;
}

export const porPrio = <T extends { prio?: Prioridade }>(xs: T[]) =>
  [...xs].sort((a, b) => (a.prio ?? 9) - (b.prio ?? 9));
/** Como uma lista de objetivos é ordenada. */
export type Ordem = 'prioridade' | 'manual';
/** A ordem que a pessoa arrastou; o que nunca foi movido fica no fim, como já estava. */
export const naOrdem = <T extends { ordem?: number }>(xs: T[]) =>
  [...xs].sort((a, b) => (a.ordem ?? 1e6) - (b.ordem ?? 1e6));
/** Põe um no lugar de outro, na ordem que está na tela. Ex.: A, B, C com C no lugar de A → C, A, B. */
export function trocarLugar<T extends { id: string }>(xs: T[], id: string, de: string): T[] {
  const k = xs.findIndex((o) => o.id === de),
    x = xs.find((o) => o.id === id);
  if (!x || k < 0) return xs;
  const ys = xs.filter((o) => o !== x);
  ys.splice(k, 0, x);
  return ys;
}
/** O mesmo, guardando o lugar de cada um. */
export const porNoLugar = <T extends { id: string; ordem?: number }>(
  xs: T[],
  id: string,
  de: string,
): T[] => trocarLugar(xs, id, de).map((o, ordem) => ({ ...o, ordem }));
/** Troca os registros e refaz a soma. */
export const comLog = (i: Item, log: Registro[]): Item => ({
  ...i,
  log,
  feito: ate({ ...i, log }, 31),
});
/** Realizado até o fim do dia `d`: soma, ou dias cumpridos no hábito. */
export const ate = (i: Item, d: number) =>
  i.tipo === 'habito' && !i.livre
    ? Array.from({ length: d }, (_, k) => k + 1).filter((x) => noDiaD(i, x) >= metaDia(i)).length
    : Math.round(i.log.reduce((s, [x, q]) => s + (x <= d ? q : 0), 0) * 100) / 100;
/** Quanto vale um dia cumprido. Sem meta, qualquer registro conta. */
export const metaDia = (i: Item) => (i.livre ? 0.0001 : (i.porDia?.meta ?? 1));
/** Soma um valor por dia, como 60 km ou 200 páginas; não conta dias. */
export const somaValor = (i: Item) => i.tipo === 'quantidade' || !!i.livre;
/** O dia mais forte: dá a escala das cores. Ex.: maior dia 40 → 10 páginas ficam no 1º de 4 tons, 25 no 3º. */
export const forte = (i: Item) => {
  const p = i.porDia?.passo ?? 1;
  return (
    Math.ceil(Math.max((i.tipico ?? 0) * 1.8, p * 6, ...i.log.map(([d]) => noDiaD(i, d))) / p) * p
  );
};
export const tomDia = (i: Item, q: number, max = forte(i)) =>
  `${Math.max(1, Math.ceil(Math.min(1, q / max) * 4)) * 25}%`;
/** As escalas dos dias, do menor para o maior valor, em cinco cores que servem aos dois temas. */
export const ESCALAS: [ColorScale, string, string[]][] = [
  ['green-red', 'Verde a vermelho', ['#4fae6a', '#9cbd4f', '#e3c34a', '#e8954a', '#df6257']],
  ['red-green', 'Vermelho a verde', ['#df6257', '#e8954a', '#e3c34a', '#9cbd4f', '#4fae6a']],
  ['blue-orange', 'Azul a laranja', ['#5a9bdc', '#8fbfe0', '#d9cdb4', '#eba968', '#e07f3c']],
  ['yellow-purple', 'Amarelo a roxo', ['#eed45c', '#eca862', '#e0837f', '#c576a8', '#a07bd0']],
];
/** Cor do dia numa escala: quinto a quinto da meta do dia ou, sem meta, do dia mais forte. Nada sem escala ou sem registro. */
export const corDia = (i: Item, q: number, max = i.livre ? forte(i) : (i.porDia?.meta ?? 0)) => {
  if (!i.escala || !i.porDia || q <= 0 || !max) return undefined;
  return ESCALAS.find(([k]) => k === i.escala)?.[2][
    Math.max(0, Math.ceil(Math.min(1, q / max) * 5 - 1e-9) - 1)
  ];
};
export const noDiaD = (i: Item, d: number) => i.log.reduce((s, [x, q]) => s + (x === d ? q : 0), 0);
/** A janela do ritmo do item: o mês, ou desde que ele foi criado. */
export const janelaDe = (i: Item): JanelaMes => {
  const j = janelaMes();
  return i.desde
    ? { ...j, inicio: `${j.inicio.slice(0, 8)}${String(i.desde).padStart(2, '0')}` }
    : j;
};
export const statusDoItem = (i: Item): Status =>
  i.subs
    ? i.subs.every((s) => s.status === 'done')
      ? 'done'
      : i.subs.some((s) => s.status === 'done' || s.status === 'doing')
        ? 'doing'
        : 'todo'
    : progressoItem(i) >= 1
      ? 'done'
      : (i.status ?? (i.feito > 0 ? 'doing' : 'todo'));

/** Toque no anel: marca ou desmarca o dia. */
export const marcarDia = (i: Item, d: number): Item => {
  const m = metaDia(i);
  return comLog({ ...i, pulos: i.pulos?.filter((x) => x !== d) }, [
    ...i.log.filter(([y]) => y !== d),
    ...(noDiaD(i, d) >= m ? [] : [[d, m] as Registro]),
  ]);
};
export const pularDia = (i: Item, d: number): Item =>
  comLog(
    {
      ...i,
      pulos: i.pulos?.includes(d) ? i.pulos.filter((x) => x !== d) : [...(i.pulos ?? []), d],
    },
    i.log.filter(([y]) => y !== d),
  );
/** Toque num dia da régua ou do calendário, como no Início: vazio → feito → pulado → vazio. */
export const girarDia = (i: Item, d: number): Item =>
  i.pulos?.includes(d) || noDiaD(i, d) >= metaDia(i) ? pularDia(i, d) : marcarDia(i, d);
export const id = () => uuidv7();
/** A meta de um hábito num mês inteiro, quando ele nasceu no meio de um. Ex.: 7 dias, criado no dia 25 de 31 → 31 de 31. */
export const emMesInteiro = (
  n: number,
  desde: number | undefined,
  dias: number,
  diasDepois: number,
) =>
  desde && desde > 1
    ? Math.min(diasDepois, Math.max(1, Math.round((n * diasDepois) / (dias - desde + 1))))
    : n;
export type Leva = 'resto' | 'igual' | 'nao';
/** Leva um objetivo para o mês seguinte: só o que falta (32 de 60 km → 28 km) ou tudo de novo. Hábito volta inteiro. */
export const levar = (o: Obj, leva: 'resto' | 'igual'): Obj => ({
  ...o,
  id: id(),
  continua: o.id,
  leva,
  itens: o.itens
    .filter(
      (i) => leva === 'igual' || i.tipo === 'habito' || !i.compromisso || i.feito < i.compromisso,
    )
    .map((i) => {
      const inteiro = leva === 'igual' || i.tipo === 'habito',
        tarefa = i.tipo === 'tarefa';
      const subs = i.subs
        ?.filter((s) => inteiro || s.status !== 'done')
        .map((s) =>
          inteiro ? { titulo: s.titulo, status: 'todo' as const, dia: null } : { ...s, dia: null },
        );
      const compromisso =
        i.tipo === 'habito' && !i.livre
          ? emMesInteiro(i.compromisso, i.desde, janelaMes().dias, janelaMes(1).dias)
          : inteiro
            ? i.compromisso
            : Math.max(0, Math.round((i.compromisso - i.feito) * 100) / 100);
      // O hábito é o mesmo de um mês para o outro, e a tarefa por terminar também. O que se conta começa do zero.
      const ref = i.tipo === 'habito' || (tarefa && !inteiro) ? (i.ref ?? i.id) : undefined;
      // O nome acompanha a meta: "Correr 60 km" com 32 feitos vira "Correr 28 km".
      const titulo =
        i.tipo === 'quantidade'
          ? i.titulo.replace(new RegExp(`\\b${i.compromisso}\\b`), String(compromisso))
          : i.titulo;
      return {
        ...i,
        id: id(),
        ref,
        titulo,
        base: i,
        feito: 0,
        log: [],
        pulos: undefined,
        antes: undefined,
        desde: undefined,
        status: tarefa && !inteiro ? i.status : undefined,
        subs,
        compromisso,
      };
    }),
});
