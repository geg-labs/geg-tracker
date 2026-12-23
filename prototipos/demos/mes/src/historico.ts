/* Os meses anteriores de cada hábito, a sequência e o que falta. Os dias dos meses fechados são sorteados a partir de `hist`
(amostra); no app viriam dos registros. */
import { HOJE, INICIO_SEMANA } from '../../src/tela/visoes';
import { noDiaD, type Item, type Registro } from './dados';

export const MESES = 5;
const data = (mes: number, d = 1) => new Date(HOJE.getFullYear(), HOJE.getMonth() + mes, d);
export const diasDoMes = (mes: number) => { const dias = data(mes + 1, 0).getDate(); return { dias, dia: mes ? dias : HOJE.getDate() }; };
export const nomeMes = (mes: number, curto = false) => { const n = data(mes).toLocaleDateString('pt-BR', { month: curto ? 'short' : 'long' }).replace('.', ''); return curto ? n : n[0]!.toUpperCase() + n.slice(1); };
const sorte = (s: string) => { let h = 7; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 2654435761) ^ (h >>> 13); return (h >>> 0) / 2 ** 32; };

/** O hábito como estava em outro mês; `null` se ele ainda não existia. */
export function noMes(i: Item, mes: number): Item | null {
  if (!mes) return i;
  const n = i.hist?.[MESES + mes];
  if (n == null) return null;
  const { dias } = diasDoMes(mes), m = i.porDia?.meta ?? 1;
  const ordem = Array.from({ length: dias }, (_, k) => k + 1).sort((a, b) => sorte(`${i.id}${mes}/${a}`) - sorte(`${i.id}${mes}/${b}`));
  const log: Registro[] = ordem.slice(0, n).map((d) => [d, m]);
  if (i.porDia) log.push(...ordem.slice(n, n + 4).map((d): Registro => [d, m / 2]));
  return { ...i, log, feito: n, compromisso: Math.min(i.compromisso, dias), pulos: ordem.slice(-1) };
}
type Estado = 'feito' | 'pulado' | null | undefined;
/** O que houve `n` dias atrás; `undefined` antes do começo do histórico. */
function haDias(i: Item, n: number, meses: Map<number, Item | null>): Estado {
  const d = new Date(HOJE.getFullYear(), HOJE.getMonth(), HOJE.getDate() - n);
  const mes = (d.getFullYear() - HOJE.getFullYear()) * 12 + d.getMonth() - HOJE.getMonth();
  if (!meses.has(mes)) meses.set(mes, mes < -MESES ? null : noMes(i, mes));
  const x = meses.get(mes);
  if (!x || (!mes && i.desde && d.getDate() < i.desde)) return undefined;
  return x.pulos?.includes(d.getDate()) ? 'pulado' : noDiaD(x, d.getDate()) >= (i.porDia?.meta ?? 1) ? 'feito' : null;
}
/** Quantos dias por semana a meta pede. Ex.: 12 de 31 dias → 3; 31 de 31 → 7. */
export const porSemanaDe = (i: Item) => Math.min(7, Math.max(1, Math.round((i.compromisso * 7) / diasDoMes(0).dias)));
/** Sequência atual e a melhor. Hábito de 6 ou 7 dias por semana conta dias; os outros, semanas que chegaram à meta.
Pulado não conta nem quebra; hoje ainda vazio não quebra; a semana em andamento só entra se já chegou à meta.
Ex.: diário com 6 a 11 feitos, 12 pulado, 13 a 15 feitos e hoje vazio → 9 dias. */
export function sequencia(i: Item): { atual: number; melhor: number; un: 'dia' | 'semana' } {
  const meses = new Map<number, Item | null>(), alvo = porSemanaDe(i), un = alvo >= 6 ? 'dia' : 'semana';
  const passos: Estado[] = [];
  if (un === 'dia') for (let n = 0; n < 200; n++) { const e = haDias(i, n, meses); if (e === undefined) break; passos.push(e); }
  else {
    const desde = (HOJE.getDay() - INICIO_SEMANA + 7) % 7;
    for (let s = 0; s < 28; s++) {
      const dias = Array.from({ length: 7 }, (_, k) => desde - k + s * 7).filter((n) => n >= 0).map((n) => haDias(i, n, meses));
      if (dias.every((e) => e === undefined)) break;
      const livres = 7 - dias.filter((e) => e === 'pulado').length;
      passos.push(!livres ? 'pulado' : dias.filter((e) => e === 'feito').length >= Math.ceil((alvo * livres) / 7) ? 'feito' : null);
    }
  }
  if (passos[0] === null) passos.shift();
  let atual = 0, melhor = 0, corre = 0, aberta = true;
  for (const e of passos) {
    if (e === 'feito') { corre++; melhor = Math.max(melhor, corre); if (aberta) atual = corre; }
    else if (e === null) { corre = 0; aberta = false; }
  }
  return { atual, melhor, un };
}
export const textoSeq = (n: number, un: 'dia' | 'semana') => `${n} ${un === 'dia' ? (n === 1 ? 'dia' : 'dias') : n === 1 ? 'semana' : 'semanas'}`;
