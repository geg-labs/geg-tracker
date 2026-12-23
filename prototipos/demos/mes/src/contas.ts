/* Curva do mês, previsão, "onde devia estar" e cenários. A previsão é linear, a do domínio (`pace`): quem fez 9 em 16 dias
segue nesse passo até o dia 31. Tarefa de concluir não tem ritmo: a previsão a deixa como está. */
import { janelaMes, progressoItem } from '../../src/tela/mes/ritmo';
import { ate, noDiaD, type Item, type Obj } from './dados';

export const media = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);
export const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
export const um = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
/** 1 aula, 2 aulas; 1 real, 2 reais. */
export const unidade = (n: number, u = '') => (n !== 1 ? u : u === 'reais' ? 'real' : u === 'vezes' ? 'vez' : /^[a-zà-ú]{3,}s$/i.test(u) ? u.slice(0, -1) : u);
export const pct = (x: number) => `${Math.round(x * 100)}%`;
const fracao = (q: number, i: Item) => (i.compromisso > 0 ? Math.min(q / i.compromisso, 1) : 0);

/** Quanto do item já devia estar feito hoje: a parte do mês que passou desde que ele entrou. Tarefa vale o que está feito.
Ex.: criado no dia 1º, hoje 16 de 31 → 52%. Criado hoje → 1 de 16 dias → 6%. */
export function esperado(i: Item): number {
  const { dia, dias } = janelaMes(), d = i.desde ?? 1;
  return i.tipo === 'tarefa' ? progressoItem(i) : (dia - d + 1) / (dias - d + 1);
}
const porDia = (i: Item) => i.feito / (janelaMes().dia - (i.desde ?? 1) + 1);
/** O máximo que ainda dá: num hábito, um por dia que resta, com hoje se ainda não foi marcado. */
const teto = (i: Item) => (i.tipo === 'habito' ? i.feito + janelaMes().dias - janelaMes().dia + (noDiaD(i, janelaMes().dia) >= (i.porDia?.meta ?? 1) ? 0 : 1) : Infinity);

/** Fração do item no fim do dia `d`: real até hoje, prevista depois. */
export function noDia(i: Item, d: number): number {
  const { dia } = janelaMes();
  if (d <= dia) return fracao(ate(i, d), i);
  return i.tipo === 'tarefa' ? progressoItem(i) : fracao(i.feito + porDia(i) * (d - dia), i);
}
export const objNoDia = (o: Obj, d: number) => media(o.itens.map((i) => noDia(i, d)));
/** Um ponto por dia, do 1º ao último. */
export const curva = (objs: Obj[]) => Array.from({ length: janelaMes().dias }, (_, k) => media(objs.map((o) => objNoDia(o, k + 1))));

/** O que falta e quanto por semana: 9 de 20 dias no dia 16 de 31 → faltam 11 em 15 dias → 5,1 por semana; previsão 17. */
export function detalhe(i: Item) {
  const { dia, dias } = janelaMes();
  const falta = Math.max(0, i.compromisso - i.feito);
  const semana = dias > dia ? (falta / (dias - dia)) * 7 : falta;
  const r = porDia(i);
  const fim = r > 0 ? dia + Math.ceil(falta / r) : Infinity;
  return { falta, semana, agora: r * 7, cumpre: fim <= dias ? fim : null, previsto: Math.floor(Math.min(i.feito + r * (dias - dia), teto(i)) + 1e-9), cabe: teto(i) >= i.compromisso };
}

/* ------------------------------------------------------------------ cenários */
/** Daqui até o fim do mês: seguir como está, acelerar até cumprir, ou deixar parado. */
export type Escolha = 'manter' | 'cumprir' | 'pausar';
/** Quanto o item terá no fim do mês em cada escolha. Ex.: 4 de 12 treinos no dia 16 → manter 7,75, cumprir 12, pausar 4. */
export function fimEm(i: Item, e: Escolha): number {
  const { dia, dias } = janelaMes();
  if (e === 'pausar' || i.feito >= i.compromisso) return i.feito;
  if (e === 'cumprir') return Math.min(i.compromisso, teto(i));
  return i.tipo === 'tarefa' ? i.feito : Math.min(i.compromisso, teto(i), i.feito + porDia(i) * (dias - dia));
}
export const objEm = (o: Obj, e: Escolha) => media(o.itens.map((i) => fracao(fimEm(i, e), i)));
export function curvaEm(objs: Obj[], qual: (o: Obj) => Escolha): number[] {
  const { dia, dias } = janelaMes();
  return curva(objs).map((v, k) => {
    const d = k + 1;
    return d <= dia ? v : media(objs.map((o) => media(o.itens.map((i) => fracao(i.feito + ((fimEm(i, qual(o)) - i.feito) * (d - dia)) / (dias - dia), i)))));
  });
}
export interface Semana { de: number; ate: number; linhas: { o: Obj; i: Item; quanto: number }[] }
/** Divide o que falta pelas semanas que restam; o arredondamento é acumulado, então a soma sempre fecha.
Ex.: 8 treinos em 3 + 7 + 5 dias → 2, 3 e 3. */
export function cronograma(objs: Obj[], qual: (o: Obj) => Escolha, inicioSemana: number, dow: (d: number) => number): Semana[] {
  const { dia, dias } = janelaMes();
  const semanas: Semana[] = [];
  for (let d = dia + 1; d <= dias; d++) {
    if (!semanas.length || dow(d) === inicioSemana) semanas.push({ de: d, ate: d, linhas: [] });
    semanas[semanas.length - 1]!.ate = d;
  }
  for (const o of objs) for (const i of o.itens) {
    const total = fimEm(i, qual(o)) - i.feito;
    const grao = i.compromisso >= 500 ? 10 : 1;
    let antes = 0;
    for (const s of semanas) {
      const acumulado = s.ate === dias ? Math.floor(total + 1e-9) : Math.round((total * (s.ate - dia)) / (dias - dia) / grao) * grao;
      if (acumulado > antes) s.linhas.push({ o, i, quanto: acumulado - antes });
      antes = Math.max(antes, acumulado);
    }
  }
  return semanas;
}
