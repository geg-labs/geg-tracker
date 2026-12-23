/* Curva do mês e previsão. A previsão é linear, a do domínio (`pace`): quem fez 9 em 16 dias segue nesse passo até o dia 31.
Tarefa de concluir não tem ritmo, então a previsão a deixa como está. */
import { janelaMes, progressoItem } from '../../src/tela/mes/ritmo';
import type { Item, Obj } from './dados';

export const media = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);
export const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
export const pct = (x: number) => `${Math.round(x * 100)}%`;
const fracao = (q: number, i: Item) => (i.compromisso > 0 ? Math.min(q / i.compromisso, 1) : 0);

/** Fração do item no fim do dia `d`: real até hoje, prevista depois. */
export function noDia(i: Item, d: number): number {
  const { dia } = janelaMes();
  if (d <= dia) return fracao(i.log.reduce((s, [x, q]) => s + (x <= d ? q : 0), 0), i);
  return i.tipo === 'tarefa' ? progressoItem(i) : fracao((i.feito / dia) * d, i);
}
export const objNoDia = (o: Obj, d: number) => media(o.itens.map((i) => noDia(i, d)));
/** Um ponto por dia, do 1º ao último. */
export const curva = (objs: Obj[]) => Array.from({ length: janelaMes().dias }, (_, k) => media(objs.map((o) => objNoDia(o, k + 1))));

/** O que falta e quanto por semana: 9 de 20 dias no dia 16 de 31 → faltam 11 em 15 dias → 5,1 por semana; previsão 17. */
export function detalhe(i: Item) {
  const { dia, dias } = janelaMes();
  const falta = Math.max(0, i.compromisso - i.feito);
  const semana = dias > dia ? (falta / (dias - dia)) * 7 : falta;
  const teto = i.tipo === 'habito' ? i.feito + dias - dia : Infinity;
  const fim = i.feito > 0 ? Math.ceil((i.compromisso * dia) / i.feito) : Infinity;
  return { falta, semana, cumpre: fim <= dias ? fim : null, previsto: Math.floor(Math.min((i.feito / dia) * dias, teto)), cabe: i.feito + (dias - dia) >= i.compromisso || i.tipo !== 'habito' };
}
