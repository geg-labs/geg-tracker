/* Os meses anteriores, a sequência e o ano de cada hábito. O que passou vem de uma `Fonte`: no app, os registros da conta; nas
demonstrações, uma amostra. */
import { HOJE, INICIO_SEMANA } from '../visoes';
import { metaDia, noDiaD, type Item } from './dados';

export const MESES = 5;
/** O mês de hoje, 0 é janeiro; o ano; e quantos anos antes dele têm registro (até 3). Acertados por `definirFonte`. */
export let ANO = HOJE.getMonth();
export let ANO_ATUAL = HOJE.getFullYear();
export let ANTES = 0;

/** Uma tarefa concluída, com o que a Revisão mede dela. */
export interface Feita {
  area: string;
  /** 0 é o mês de hoje, -1 o anterior. */ mes: number;
  dia: number;
  dow: number;
  /** Dias entre criar e concluir. */ espera: number;
  horas: number;
  /** Prazo obrigatório cumprido; `null` se não tinha. */ prazo: boolean | null;
  /** Vez de uma tarefa que repete. */ serie?: boolean;
  /** Data alvo cumprida; é estimativa, por isso não se soma ao prazo. */ alvo: boolean | null;
}
/** Uma tarefa que entrou na lista; `cancelada`: quando saiu sem ser feita. */
export interface Criada extends Quando {
  area: string;
  cancelada?: Quando;
}
/** Uma vez em que a tarefa foi para depois (DOMAIN §5.10). */
export interface Adiada extends Quando {
  id: string;
  titulo: string;
  area: string;
  aberta: boolean;
}
/** Uma tarefa no plano de um dia que já fechou. */
export interface NoPlano extends Quando {
  area: string;
  /** Saiu no próprio dia. */ feita: boolean;
}
interface Quando {
  mes: number;
  dia: number;
}
/** Um objetivo que veio de outros meses; `desde` é a distância do primeiro. */
export interface Segue {
  id: string;
  titulo: string;
  area: string;
  meses: number;
  desde: number;
}
/** Um objetivo de um mês que passou. `ys`: o progresso no fim de cada dia. */
export interface Passado {
  titulo: string;
  area: string;
  v: number;
  ys: number[];
  anual?: string;
}
export interface Fonte {
  /** O hábito como estava em outro mês; `null` se ele ainda não existia. */ habito: (
    i: Item,
    mes: number,
  ) => Item | null;
  objetivos: (mes: number) => Passado[];
  feitas: () => Feita[];
  criadas: () => Criada[];
  adiadas: () => Adiada[];
  planejadas: () => NoPlano[];
  /** As tarefas que tiveram data no mês, inclusive as que saíram dele. */ comPlano: (
    mes: number,
  ) => { id: string; area: string }[];
  seguem: (mes: number) => Segue[];
  /** Quantos anos antes do atual têm registro. */ anos: number;
  /** Só nas demonstrações: quanto o ano `a` foi do atual, para ter o que comparar. */ parteDoAnoAnterior?: (
    medida: string,
    id: string,
    a: number,
    comTeto: boolean,
  ) => number | null;
}
export let FONTE: Fonte = {
  habito: () => null,
  objetivos: () => [],
  feitas: () => [],
  criadas: () => [],
  adiadas: () => [],
  planejadas: () => [],
  comPlano: () => [],
  seguem: () => [],
  anos: 0,
};
/** Troca a fonte e acerta as datas pelo hoje de `visoes`. */
export function definirFonte(f: Fonte) {
  FONTE = f;
  ANO = HOJE.getMonth();
  ANO_ATUAL = HOJE.getFullYear();
  ANTES = Math.min(3, f.anos);
}
const data = (mes: number, d = 1) => new Date(HOJE.getFullYear(), HOJE.getMonth() + mes, d);
export const diasDoMes = (mes: number) => {
  const dias = data(mes + 1, 0).getDate();
  return { dias, dia: mes ? dias : HOJE.getDate() };
};
export const nomeMes = (mes: number, curto = false) => {
  const n = data(mes)
    .toLocaleDateString('pt-BR', { month: curto ? 'short' : 'long' })
    .replace('.', '');
  return curto ? n : n[0]!.toUpperCase() + n.slice(1);
};
/** No meio da frase: "dezembro". */
export const mesMin = (mes: number) => nomeMes(mes).toLowerCase();
/** O hábito como estava em outro mês; `null` se ele ainda não existia. */
export const noMes = (i: Item, mes: number): Item | null => (mes ? FONTE.habito(i, mes) : i);
type Estado = 'feito' | 'pulado' | null | undefined;
/** O que houve `n` dias atrás; `undefined` antes do começo do histórico. */
function haDias(i: Item, n: number, meses: Map<number, Item | null>): Estado {
  const d = new Date(HOJE.getFullYear(), HOJE.getMonth(), HOJE.getDate() - n);
  const mes = (d.getFullYear() - HOJE.getFullYear()) * 12 + d.getMonth() - HOJE.getMonth();
  if (!meses.has(mes)) meses.set(mes, noMes(i, mes));
  const x = meses.get(mes);
  if (!x || (x.desde && d.getDate() < x.desde)) return undefined;
  return x.pulos?.includes(d.getDate())
    ? 'pulado'
    : noDiaD(x, d.getDate()) >= metaDia(i)
      ? 'feito'
      : null;
}
/** Quantos dias por semana a meta pede. Ex.: 12 de 31 dias → 3; 31 de 31 → 7. */
export const porSemanaDe = (i: Item) =>
  Math.min(7, Math.max(1, Math.round((i.compromisso * 7) / diasDoMes(0).dias)));
/** Sequência atual e a melhor. Hábito de 6 ou 7 dias por semana conta dias; os outros, semanas que chegaram à meta.
Pulado não conta nem quebra; hoje ainda vazio não quebra; a semana em andamento só entra se já chegou à meta.
Ex.: diário com 6 a 11 feitos, 12 pulado, 13 a 15 feitos e hoje vazio → 9 dias. */
export function sequencia(i: Item): { atual: number; melhor: number; un: 'dia' | 'semana' } {
  const meses = new Map<number, Item | null>(),
    alvo = porSemanaDe(i),
    un = alvo >= 6 ? 'dia' : 'semana';
  const passos: Estado[] = [];
  if (un === 'dia')
    for (let n = 0; n < 366; n++) {
      const e = haDias(i, n, meses);
      if (e === undefined) break;
      passos.push(e);
    }
  else {
    const desde = (HOJE.getDay() - INICIO_SEMANA + 7) % 7;
    for (let s = 0; s < 53; s++) {
      const dias = Array.from({ length: 7 }, (_, k) => desde - k + s * 7)
        .filter((n) => n >= 0)
        .map((n) => haDias(i, n, meses));
      if (dias.every((e) => e === undefined)) break;
      const livres = 7 - dias.filter((e) => e === 'pulado').length;
      passos.push(
        !livres
          ? 'pulado'
          : dias.filter((e) => e === 'feito').length >= Math.ceil((alvo * livres) / 7)
            ? 'feito'
            : null,
      );
    }
  }
  if (passos[0] === null) passos.shift();
  let atual = 0,
    melhor = 0,
    corre = 0,
    aberta = true;
  for (const e of passos) {
    if (e === 'feito') {
      corre++;
      melhor = Math.max(melhor, corre);
      if (aberta) atual = corre;
    } else if (e === null) {
      corre = 0;
      aberta = false;
    }
  }
  return { atual, melhor, un };
}
export const textoSeq = (n: number, un: 'dia' | 'semana') =>
  `${n} ${un === 'dia' ? (n === 1 ? 'dia' : 'dias') : n === 1 ? 'semana' : 'semanas'}`;

export interface DiaDoAno {
  mes: number;
  dia: number;
  dow: number;
  q: number;
  est: 'antes' | 'vem' | 'vazio' | 'pulado' | 'feito' | 'parte';
}
/** Os 365 dias, de 1º de janeiro a 31 de dezembro. */
export function anoDe(i: Item): DiaDoAno[] {
  return Array.from({ length: 12 }, (_, k) => k - HOJE.getMonth()).flatMap((mes) => {
    const x = mes > 0 ? null : noMes(i, mes),
      dias = data(mes + 1, 0).getDate(),
      p = data(mes).getDay();
    return Array.from({ length: dias }, (_, k): DiaDoAno => {
      const dia = k + 1,
        q = x ? noDiaD(x, dia) : 0,
        vem = mes > 0 || (!mes && dia > HOJE.getDate());
      return {
        mes,
        dia,
        dow: (p + k) % 7,
        q,
        est: vem
          ? 'vem'
          : !x || (!!x.desde && dia < x.desde)
            ? 'antes'
            : x.pulos?.includes(dia)
              ? 'pulado'
              : q >= metaDia(i)
                ? 'feito'
                : q > 0
                  ? 'parte'
                  : 'vazio',
      };
    });
  });
}
/** O mês de um hábito, de 0 a 1 da meta; `null` se não havia hábito ou total. */
export const noHab = (i: Item, m: number) => {
  const x = noMes(i, m);
  return { v: x?.compromisso ? Math.min(1, x.feito / x.compromisso) : null };
};
