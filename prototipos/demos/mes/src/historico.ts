/* Os meses anteriores de cada hábito, a sequência e o que falta. Os dias dos meses fechados são sorteados a partir de `hist`
(amostra); no app viriam dos registros. */
import { HOJE, INICIO_SEMANA } from '../../src/tela/visoes';
import { metaDia, noDiaD, type Item, type Registro } from './dados';

export const MESES = 5;
/** Até janeiro. */
export const ANO = HOJE.getMonth();
const data = (mes: number, d = 1) => new Date(HOJE.getFullYear(), HOJE.getMonth() + mes, d);
export const diasDoMes = (mes: number) => { const dias = data(mes + 1, 0).getDate(); return { dias, dia: mes ? dias : HOJE.getDate() }; };
export const nomeMes = (mes: number, curto = false) => { const n = data(mes).toLocaleDateString('pt-BR', { month: curto ? 'short' : 'long' }).replace('.', ''); return curto ? n : n[0]!.toUpperCase() + n.slice(1); };
const sorte = (s: string) => { let h = 7; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 2654435761) ^ (h >>> 13); return (h >>> 0) / 2 ** 32; };

/** O hábito como estava em outro mês; `null` se ele ainda não existia. */
export function noMes(i: Item, mes: number): Item | null {
  if (!mes) return i;
  const n = i.hist?.at(mes);
  if (n == null) return null;
  const { dias } = diasDoMes(mes), m = metaDia(i);
  const ordem = Array.from({ length: dias }, (_, k) => k + 1).sort((a, b) => sorte(`${i.id}${mes}/${a}`) - sorte(`${i.id}${mes}/${b}`));
  if (i.livre) {
    const p = i.porDia!.passo ?? 1, log = ordem.slice(0, n).map((d): Registro => [d, Math.max(p, Math.round(((i.tipico ?? p) * (0.3 + 1.5 * sorte(`${i.id}${d}.${mes}`))) / p) * p)]);
    return { ...i, log, feito: log.reduce((s, [, q]) => s + q, 0) };
  }
  const log: Registro[] = ordem.slice(0, n).map((d) => [d, m]);
  if (i.porDia) log.push(...ordem.slice(n, n + 4).map((d): Registro => [d, m / 2]));
  return { ...i, log, feito: n, compromisso: Math.min(i.compromisso, dias), pulos: ordem.slice(-1) };
}
type Estado = 'feito' | 'pulado' | null | undefined;
/** O que houve `n` dias atrás; `undefined` antes do começo do histórico. */
function haDias(i: Item, n: number, meses: Map<number, Item | null>): Estado {
  const d = new Date(HOJE.getFullYear(), HOJE.getMonth(), HOJE.getDate() - n);
  const mes = (d.getFullYear() - HOJE.getFullYear()) * 12 + d.getMonth() - HOJE.getMonth();
  if (!meses.has(mes)) meses.set(mes, mes < -ANO ? null : noMes(i, mes));
  const x = meses.get(mes);
  if (!x || (!mes && i.desde && d.getDate() < i.desde)) return undefined;
  return x.pulos?.includes(d.getDate()) ? 'pulado' : noDiaD(x, d.getDate()) >= metaDia(i) ? 'feito' : null;
}
/** Quantos dias por semana a meta pede. Ex.: 12 de 31 dias → 3; 31 de 31 → 7. */
export const porSemanaDe = (i: Item) => Math.min(7, Math.max(1, Math.round((i.compromisso * 7) / diasDoMes(0).dias)));
/** Sequência atual e a melhor. Hábito de 6 ou 7 dias por semana conta dias; os outros, semanas que chegaram à meta.
Pulado não conta nem quebra; hoje ainda vazio não quebra; a semana em andamento só entra se já chegou à meta.
Ex.: diário com 6 a 11 feitos, 12 pulado, 13 a 15 feitos e hoje vazio → 9 dias. */
export function sequencia(i: Item): { atual: number; melhor: number; un: 'dia' | 'semana' } {
  const meses = new Map<number, Item | null>(), alvo = porSemanaDe(i), un = alvo >= 6 ? 'dia' : 'semana';
  const passos: Estado[] = [];
  if (un === 'dia') for (let n = 0; n < 366; n++) { const e = haDias(i, n, meses); if (e === undefined) break; passos.push(e); }
  else {
    const desde = (HOJE.getDay() - INICIO_SEMANA + 7) % 7;
    for (let s = 0; s < 53; s++) {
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

export interface DiaDoAno { mes: number; dia: number; dow: number; q: number; est: 'antes' | 'vem' | 'vazio' | 'pulado' | 'feito' | 'parte' }
/** Os 365 dias, de 1º de janeiro a 31 de dezembro. */
export function anoDe(i: Item): DiaDoAno[] {
  return Array.from({ length: 12 }, (_, k) => k - HOJE.getMonth()).flatMap((mes) => {
    const x = mes > 0 ? null : noMes(i, mes), dias = data(mes + 1, 0).getDate(), p = data(mes).getDay();
    return Array.from({ length: dias }, (_, k): DiaDoAno => {
      const dia = k + 1, q = x ? noDiaD(x, dia) : 0, vem = mes > 0 || (!mes && dia > HOJE.getDate());
      return { mes, dia, dow: (p + k) % 7, q, est: vem ? 'vem' : !x || (!mes && !!i.desde && dia < i.desde) ? 'antes' : x.pulos?.includes(dia) ? 'pulado' : q >= metaDia(i) ? 'feito' : q > 0 ? 'parte' : 'vazio' };
    });
  });
}
/** O mês de um hábito, de 0 a 1 da meta; `null` se não havia hábito ou total. */
export const noHab = (i: Item, m: number) => { const x = noMes(i, m); return { v: x?.compromisso ? Math.min(1, x.feito / x.compromisso) : null }; };
