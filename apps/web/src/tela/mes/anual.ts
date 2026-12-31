/* Objetivos do ano. O progresso vem só do que é do próprio objetivo: um número (que os meses vão somando) ou passos. Os
objetivos mensais ligados a ele aparecem como resumo, sem entrar na conta, para nada ser contado duas vezes. */
import { createContext } from 'react';
import type { Prioridade } from '../dados';
import { HOJE } from '../visoes';
import { id, porPrio, type Obj } from './dados';
import { ANO, ANO_ATUAL, diasDoMes } from './historico';
import { objetivosDe } from './objetivos-resumo';

export { ANO_ATUAL };
export interface Passo {
  id: string;
  titulo: string;
  /** Mês em que foi feito, 0 é janeiro. */ mes: number | null;
  /** Feito pelo objetivo do mês que nasceu dele, sem marcar aqui. */ viaMes?: boolean;
}
export type Como = 'numero' | 'passos' | 'direcao';
export interface ObjAno {
  id: string;
  titulo: string;
  area: string;
  prio?: Prioridade;
  /** Lugar na ordem manual. */ ordem?: number;
  motivo?: string;
  como: Como;
  meta: number;
  un: string;
  /** O que cada mês somou, de janeiro a dezembro. */ meses: number[];
  passos: Passo[];
  /** O mesmo objetivo no ano anterior. */ de?: string;
}
/** Este ano e o próximo. */
export type Anos = [ObjAno[], ObjAno[]];
export type OrdemAnos = 'prioridade' | 'manual';
/** Por prioridade, a empatada segue a ordem manual; o que nunca foi movido vai para o fim, na ordem em que nasceu. */
export const ordenarAnos = (anos: Anos, modo: OrdemAnos): Anos =>
  anos.map((xs) => {
    const ys = [...xs].sort((a, b) => (a.ordem ?? 1e6) - (b.ordem ?? 1e6));
    return modo === 'manual' ? ys : porPrio(ys);
  }) as Anos;
/** Põe um objetivo no lugar de outro, na ordem que está na tela. */
export function porNoLugar(xs: ObjAno[], id: string, de: string): ObjAno[] {
  const k = xs.findIndex((o) => o.id === de),
    x = xs.find((o) => o.id === id);
  if (!x || k < 0) return xs;
  const ys = xs.filter((o) => o !== x);
  ys.splice(k, 0, x);
  return ys.map((o, ordem) => ({ ...o, ordem }));
}

const base = (o: Partial<ObjAno> & { titulo: string; area: string }): ObjAno => ({
  id: id(),
  como: 'numero',
  meta: 0,
  un: '',
  meses: [],
  passos: [],
  ...o,
});
export const vazio = (): ObjAno => base({ titulo: '', area: '' });
const passo = (titulo: string, mes: number | null = null): Passo => ({ id: id(), titulo, mes });
export const novoPasso = (titulo: string) => passo(titulo);
export const donoDe = (lista: ObjAno[], anual?: string) =>
  anual ? lista.find((o) => o.id === anual || o.de === anual) : undefined;
/** Os objetivos do ano à escolha na página (do ano do mês que está aberto) e como ir até um deles. */
export const DoAno = createContext<{
  ano: number;
  lista: ObjAno[];
  objs: Obj[];
  abrir: (id: string) => void;
}>({ ano: 0, lista: [], objs: [], abrir: () => {} });

/** Do mês aberto, o que está ligado ao objetivo e se conta na mesma unidade: é isso que soma no ano. */
export const vivos = (o: ObjAno, objs: Obj[]) =>
  o.como === 'numero'
    ? objs
        .filter((x) => x.anual && (x.anual === o.id || x.anual === o.de))
        .flatMap((x) => x.itens)
        .filter((i) => i.tipo !== 'tarefa' && i.unidade === o.un)
    : [];
/** O que cada mês somou; dezembro vem dos objetivos do mês ligados a ele. Ex.: 311 km até novembro e 32 em dezembro → 343 de 400 → 86%. */
export function porMes(o: ObjAno, objs: Obj[]): number[] {
  const vivo = vivos(o, objs).reduce((s, i) => s + i.feito, 0);
  return Array.from({ length: 12 }, (_, m) => (o.meses[m] ?? 0) + (m === ANO ? vivo : 0));
}
export const feitoNoAno = (o: ObjAno, objs: Obj[]) => porMes(o, objs).reduce((s, x) => s + x, 0);
/** `null`: direção não tem porcentagem. */
export const progressoAno = (o: ObjAno, objs: Obj[]): number | null =>
  o.como === 'direcao'
    ? null
    : o.como === 'passos'
      ? o.passos.length
        ? o.passos.filter((p) => p.mes != null).length / o.passos.length
        : 0
      : o.meta
        ? Math.min(1, feitoNoAno(o, objs) / o.meta)
        : 0;
/** A parte do ano que passou, com hoje. Ex.: 16 de dezembro → dia 350 de 365 → 96%. */
export const parteDoAno = () => {
  const inicio = new Date(ANO_ATUAL, 0, 1).getTime();
  return (HOJE.getTime() + 864e5 - inicio) / (new Date(ANO_ATUAL + 1, 0, 1).getTime() - inicio);
};
/** Até onde chega no passo do ano. Ex.: 343 km em 350 dias → 358 em 365. */
export const previsto = (v: number) => v / parteDoAno();

/** Um objetivo mensal na linha do tempo. O que continua em meses seguidos é uma faixa só. */
export interface Faixa {
  titulo: string;
  area: string;
  de: number;
  ate: number;
  v: number;
  /** O objetivo do ano. */ dono?: string;
}
export function faixasDe(objs: Obj[], lista: ObjAno[]): Faixa[] {
  const fs: Faixa[] = [];
  for (let m = 0; m <= ANO; m++)
    for (const o of objetivosDe(objs, m - ANO)) {
      const dono = donoDe(lista, o.anual)?.id;
      const antes = fs.find((f) => f.titulo === o.titulo && f.ate === m - 1);
      if (antes) Object.assign(antes, { ate: m, v: o.v, dono });
      else fs.push({ titulo: o.titulo, area: o.area, de: m, ate: m, v: o.v, dono });
    }
  return fs;
}
export const NOMES_MES = Array.from({ length: 12 }, (_, m) =>
  new Date(2026, m, 1).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
);
export const mesPorExtenso = (m: number) =>
  new Date(2026, m, 1).toLocaleDateString('pt-BR', { month: 'long' });
/** Hoje, medido em meses desde janeiro. Ex.: 16 de dezembro → 11,5. */
export const hojeEmMeses = () => ANO + (diasDoMes(0).dia - 0.5) / diasDoMes(0).dias;
export const quando = (f: Faixa, curto = false) => {
  const n = curto ? (m: number) => NOMES_MES[m]! : mesPorExtenso;
  return f.de === f.ate ? n(f.de) : `${n(f.de)} a ${n(f.ate)}`;
};
