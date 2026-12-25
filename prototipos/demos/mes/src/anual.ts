/* Objetivos do ano. O progresso vem só do que é do próprio objetivo: um número (que os meses vão somando) ou passos. Os
objetivos mensais ligados a ele aparecem como resumo, sem entrar na conta, para nada ser contado duas vezes. */
import { createContext } from 'react';
import { HOJE } from '../../src/tela/visoes';
import { id, type Obj } from './dados';
import { ANO, diasDoMes } from './historico';
import { objetivosDe } from './objetivos-resumo';

export const ANO_ATUAL = HOJE.getFullYear();
export interface Passo { id: string; titulo: string; /** Mês em que foi feito, 0 é janeiro. */ mes: number | null }
export type Como = 'numero' | 'passos' | 'direcao';
export interface ObjAno { id: string; titulo: string; area: string; motivo?: string; como: Como; meta: number; un: string; /** O que cada mês somou, de janeiro a dezembro. */ meses: number[]; passos: Passo[]; /** Meses que já fecharam: os objetivos mensais que eram dele. Os abertos guardam o vínculo em `Obj.anual`. */ mensais: string[]; /** O mesmo objetivo no ano anterior. */ de?: string }
/** Este ano e o próximo. */
export type Anos = [ObjAno[], ObjAno[]];

const base = (o: Partial<ObjAno> & { titulo: string; area: string }): ObjAno => ({ id: id(), como: 'numero', meta: 0, un: '', meses: [], passos: [], mensais: [], ...o });
export const vazio = (): ObjAno => base({ titulo: '', area: '' });
const passo = (titulo: string, mes: number | null = null): Passo => ({ id: id(), titulo, mes });
export const novoPasso = (titulo: string) => passo(titulo);
export const ANOS: Anos = [[
  base({ titulo: 'Ler 12 livros', area: 'estudos', meta: 12, un: 'livros', meses: [1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1], motivo: 'Voltar a ter um livro sempre por perto.', mensais: ['Ler um romance', 'Ler dois livros'] }),
  base({ titulo: 'Guardar 12 mil reais', area: 'financas', meta: 12000, un: 'reais', meses: [0, 500, 0, 800, 900, 700, 1000, 1100, 1500, 900, 1200], motivo: 'Ter seis meses de contas pagos.', mensais: ['Guardar para a viagem', 'Quitar o cartão', 'Montar a reserva de emergência'] }),
  base({ titulo: 'Correr 400 km', area: 'saude', meta: 400, un: 'km', meses: [0, 0, 20, 28, 35, 30, 38, 45, 40, 44, 31], motivo: 'Chegar aos 10 km sem parar.', mensais: ['Correr 3 km', 'Correr 5 km', 'Correr 8 km', 'Correr 45 km', 'Correr 10 km'] }),
  base({ titulo: 'Arrumar a casa toda', area: 'casa', como: 'passos', passos: [passo('Trocar a mesa da cozinha', 2), passo('Trocar os armários', 4), passo('Pintar o quarto', 9), passo('Iluminação da sala')], mensais: ['Trocar a mesa da cozinha', 'Trocar os armários', 'Pintar o quarto'] }),
  base({ titulo: 'Mudar de área na empresa', area: 'carreira', como: 'passos', passos: [passo('Terminar o curso de planilhas', 7), passo('Portfólio atualizado', 9), passo('Conversar com a liderança'), passo('Candidatura enviada')], mensais: ['Conversar sobre a mudança de área', 'Curso de planilhas', 'Atualizar o portfólio'] }),
  base({ titulo: 'Conversar em inglês sem travar', area: 'estudos', como: 'direcao', motivo: 'Viajar e trabalhar sem depender de tradução.', mensais: ['Rever inglês básico', 'Inglês: começar as aulas', 'Inglês: conversar 5 vezes', 'Desenvolver conversação em inglês'] }),
  base({ titulo: 'Estar mais com a família', area: 'pessoas', como: 'direcao', motivo: 'Ver quem eu gosto mais do que nas festas.', mensais: ['Aniversário da mãe', 'Viagem de feriado', 'Visitar os avós', 'Jantar em família toda semana', 'Mais presença com a família'] }),
], []];

export const donoDe = (lista: ObjAno[], anual?: string) => (anual ? lista.find((o) => o.id === anual || o.de === anual) : undefined);
/** Na amostra, liga os objetivos do mês aos do ano pelo nome. */
export const comAnual = (xs: Obj[]): Obj[] => xs.map((o) => ({ ...o, anual: ANOS[0].find((a) => a.mensais.some((t) => t === o.titulo || t === o.continua))?.id }));
/** Os objetivos do ano à escolha na página (do ano do mês que está aberto) e como ir até um deles. */
export const DoAno = createContext<{ ano: number; lista: ObjAno[]; objs: Obj[]; abrir: (id: string) => void }>({ ano: 0, lista: [], objs: [], abrir: () => {} });

/** Do mês aberto, o que está ligado ao objetivo e se conta na mesma unidade: é isso que soma no ano. */
export const vivos = (o: ObjAno, objs: Obj[]) => (o.como === 'numero' ? objs.filter((x) => x.anual === o.id).flatMap((x) => x.itens).filter((i) => i.tipo !== 'tarefa' && i.unidade === o.un) : []);
/** O que cada mês somou; dezembro vem dos objetivos do mês ligados a ele. Ex.: 311 km até novembro e 32 em dezembro → 343 de 400 → 86%. */
export function porMes(o: ObjAno, objs: Obj[]): number[] {
  const vivo = vivos(o, objs).reduce((s, i) => s + i.feito, 0);
  return Array.from({ length: 12 }, (_, m) => (o.meses[m] ?? 0) + (m === ANO ? vivo : 0));
}
export const feitoNoAno = (o: ObjAno, objs: Obj[]) => porMes(o, objs).reduce((s, x) => s + x, 0);
/** `null`: direção não tem porcentagem. */
export const progressoAno = (o: ObjAno, objs: Obj[]): number | null => (o.como === 'direcao' ? null : o.como === 'passos' ? (o.passos.length ? o.passos.filter((p) => p.mes != null).length / o.passos.length : 0) : o.meta ? Math.min(1, feitoNoAno(o, objs) / o.meta) : 0);
const inicio = new Date(ANO_ATUAL, 0, 1).getTime(), fimAno = new Date(ANO_ATUAL + 1, 0, 1).getTime();
/** A parte do ano que passou, com hoje. Ex.: 16 de dezembro → dia 350 de 365 → 96%. */
export const parteDoAno = () => (HOJE.getTime() + 864e5 - inicio) / (fimAno - inicio);
/** Até onde chega no passo do ano. Ex.: 343 km em 350 dias → 358 em 365. */
export const previsto = (v: number) => v / parteDoAno();

/** Um objetivo mensal na linha do tempo. O que continua em meses seguidos é uma faixa só. */
export interface Faixa { titulo: string; area: string; de: number; ate: number; v: number; /** O objetivo do ano. */ dono?: string }
export function faixasDe(objs: Obj[], lista: ObjAno[]): Faixa[] {
  const fs: Faixa[] = [];
  for (let m = 0; m <= ANO; m++) for (const o of objetivosDe(objs, m - ANO)) {
    const dono = (m === ANO ? donoDe(lista, objs.find((x) => x.titulo === o.titulo)?.anual) : lista.find((a) => a.mensais.includes(o.titulo)))?.id;
    const antes = fs.find((f) => f.titulo === o.titulo && f.ate === m - 1);
    if (antes) Object.assign(antes, { ate: m, v: o.v, dono }); else fs.push({ titulo: o.titulo, area: o.area, de: m, ate: m, v: o.v, dono });
  }
  return fs;
}
export const faixasDeJaneiro = (jan: Obj[], lista: ObjAno[]): Faixa[] => jan.filter((o) => o.titulo.trim()).map((o) => ({ titulo: o.titulo, area: o.area, de: 0, ate: 0, v: 0, dono: donoDe(lista, o.anual)?.id }));
/** Encaixa cada faixa na primeira fila livre. */
export function filas(fs: Faixa[]): (Faixa & { fila: number })[] {
  const livre: number[] = [];
  return [...fs].sort((a, b) => a.de - b.de || b.ate - a.ate).map((f) => { let n = livre.findIndex((x) => x < f.de); if (n < 0) n = livre.length; livre[n] = f.ate; return { ...f, fila: n }; });
}
export const NOMES_MES = Array.from({ length: 12 }, (_, m) => new Date(ANO_ATUAL, m, 1).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''));
export const mesPorExtenso = (m: number) => new Date(ANO_ATUAL, m, 1).toLocaleDateString('pt-BR', { month: 'long' });
/** Hoje, medido em meses desde janeiro. Ex.: 16 de dezembro → 11,5. */
export const hojeEmMeses = () => ANO + (diasDoMes(0).dia - 0.5) / diasDoMes(0).dias;
export const quando = (f: Faixa, curto = false) => { const n = curto ? (m: number) => NOMES_MES[m]! : mesPorExtenso; return f.de === f.ate ? n(f.de) : `${n(f.de)} a ${n(f.ate)}`; };
