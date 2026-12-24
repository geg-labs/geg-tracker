/* Comparar anos. 2026 sai dos registros; 2023 a 2025 são amostra, derivados dele, para dar o que comparar. */
import { diasDoMes } from './historico';
import { doAno, mesesDoAno, type Janela, type Medidor } from './explorar';
import { ANO_ATUAL, parteDoAno } from './anual';
import { media } from './contas';

export const ANTES = 3;
/** Um ponto por ano: 0 é o atual, -1 o anterior. */
export const janelasDeAno = (): Janela[] => Array.from({ length: ANTES + 1 }, (_, k) => k - ANTES).map((a) => ({ rot: String(ANO_ATUAL + a), nome: String(ANO_ATUAL + a), mes: 0, ano: a, dias: [], total: 365, corre: !a }));
const sorte = (s: string) => { let h = 7; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 2654435761) ^ (h >>> 13); return (h >>> 0) / 2 ** 32; };
/** Quanto o ano `a` foi do atual. Cada um cresce no seu passo; "dias até concluir" vai no sentido contrário. */
const parte = (m: Medidor, id: string, a: number) => { const g = 0.06 + 0.2 * sorte(`${id}/${m.id}`), t = 0.9 + 0.2 * sorte(`${a}${id}${m.id}`); return m.id === 'espera' ? (1 - a * g) * t : Math.max(0.15, 1 + a * g) * t; };
/** Se já existia: hábito criado em 2026 não tem anos anteriores. */
const havia = (id: string, a: number, js: Janela[], m: Medidor) => a === 0 || (m.valor([id], js[0]!) != null && sorte(`desde${id}`) > (-a - 1) * 0.35);

export function anual(m: Medidor, ids: string[]): Medidor {
  const js = mesesDoAno(), guarda = new Map<string, number | null>(), corrido = m.soma && !m.max;
  const de = (id: string, a: number) => { const k = `${id}/${a}`; if (!guarda.has(k)) { const v = doAno(m, [id], js); guarda.set(k, v == null || (m.max && m.id !== 'objetivos' && !havia(id, a, js, m)) ? null : a ? Math.min(m.max ?? Infinity, (corrido ? v / parteDoAno() : v) * parte(m, id, a)) : v); } return guarda.get(k)!; };
  const valor = (xs: string[], a: number) => { if (!a) return doAno(m, xs, js); const vs = (xs.length ? xs : ids).map((x) => de(x, a)).filter((v) => v != null); return !vs.length ? null : corrido && m.id !== 'dias' ? vs.reduce((s, v) => s + v, 0) : media(vs); };
  return { ...m, soma: corrido, fim: (xs) => { const v = valor(xs, 0); return v == null ? null : v / parteDoAno(); }, valor: (xs, j) => valor(xs, j.ano ?? 0) };
}
/** Os 12 meses de um ano. Nos anteriores, o total do ano repartido: somados, os meses dão o ano. */
export function mesesDe(m: Medidor, am: Medidor, ids: string[], a: number): (number | null)[] {
  if (!a) return mesesDoAno().map((j) => m.valor(ids, j));
  const v = am.valor(ids, { ...janelasDeAno()[0]!, ano: a });
  if (v == null) return Array<null>(12).fill(null);
  const ps = Array.from({ length: 12 }, (_, k) => 0.65 + 0.7 * sorte(`${k}.${a}${m.id}${ids.join()}`) + (k === 11 ? -0.1 : 0)), soma = ps.reduce((s, x) => s + x, 0);
  return ps.map((p) => (m.soma && !m.max ? (v * p) / soma : Math.min(m.max ?? Infinity, v * (0.8 + (p - 0.65) * 0.57))));
}
/** Dezembro termina em 31 dias, e hoje é dia 16. */
export const fimDoMes = (v: number) => (v / diasDoMes(0).dia) * diasDoMes(0).dias;
