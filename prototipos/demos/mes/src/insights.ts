/* Insights prontos: frases curtas calculadas dos registros até o mês em foco. Cada uma só aparece quando há diferença que
valha a pena, e leva ao gráfico que a mostra. "Andam juntos" é coincidência de dias, não causa. */
import { AREAS } from '../../src/tela/dados';
import { fmt, media, pct, um } from './contas';
import { metaDia, noDiaD, type Obj } from './dados';
import type { Hab } from './habitos';
import { diasDoMes, MESES, noHab, noMes, nomeMes } from './historico';
import { objetivosDe } from './objetivos-resumo';
import { iconeDe } from './pecas';
import { feitas } from './revisao-dados';

export type AbaRevisao = 'geral' | 'objetivos' | 'tarefas' | 'habitos' | 'areas';
export interface Dica { id: string; de: Exclude<AbaRevisao, 'geral'>; area?: string; icone: string; titulo: string; detalhe: string; /** O gráfico que mostra isso. */ met?: string; sel?: string[] }
const LONGOS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const meses = (ate: number) => Array.from({ length: ate + MESES + 1 }, (_, k) => k - MESES);
const cheio = (h: Hab, m: number, d: number) => { const x = noMes(h.i, m); return !!x && noDiaD(x, d) >= metaDia(x); };

/** Dos dias com A, em quantos houve B, contra os dias sem A. Ex.: 80% e 50% → 30 pontos de diferença. */
function juntos(habs: Hab[], mes: number) {
  const dias = meses(mes).slice(-3).flatMap((m) => Array.from({ length: diasDoMes(m).dia }, (_, k): [number, number] => [m, k + 1]));
  let melhor: { a: Hab; b: Hab; com: number; sem: number } | null = null;
  for (const a of habs) for (const b of habs) {
    if (a === b) continue;
    const ds = dias.filter(([m]) => noMes(a.i, m) && noMes(b.i, m)), com = ds.filter(([m, d]) => cheio(a, m, d)), sem = ds.filter(([m, d]) => !cheio(a, m, d));
    if (com.length < 12 || sem.length < 12) continue;
    const f = (xs: [number, number][]) => xs.filter(([m, d]) => cheio(b, m, d)).length / xs.length, c = f(com), s = f(sem);
    if (c - s > 0.15 && (!melhor || c - s > melhor.com - melhor.sem)) melhor = { a, b, com: c, sem: s };
  }
  return melhor;
}
export function insights(habs: Hab[], objs: Obj[], mes: number): Dica[] {
  const ds: Dica[] = [], fs = feitas().filter((f) => f.mes <= mes), nomeArea = (id: string) => AREAS.find((a) => a.id === id)?.nome ?? '';
  // tarefas
  const esperas = AREAS.map((a) => ({ a: a.id, xs: fs.filter((f) => f.area === a.id).map((f) => f.espera) })).filter((x) => x.xs.length >= 3).map((x) => ({ a: x.a, v: media(x.xs) })).sort((p, q) => q.v - p.v);
  if (esperas[0]) { const outras = media(fs.filter((f) => f.area !== esperas[0]!.a).map((f) => f.espera)); if (esperas[0].v > outras * 1.3) ds.push({ id: 'lenta', de: 'tarefas', area: esperas[0].a, icone: '', titulo: `${nomeArea(esperas[0].a)} demora mais para sair`, detalhe: `${um(esperas[0].v)} dias até concluir desde julho; as outras, ${um(outras)}`, met: 'espera', sel: [esperas[0].a] }); }
  const com = fs.filter((f) => f.prazo != null), sem = fs.filter((f) => f.prazo == null);
  if (com.length > 4 && sem.length > 4) { const c = media(com.map((f) => f.espera)), s = media(sem.map((f) => f.espera)); if (s > c * 1.25) ds.push({ id: 'prazo', de: 'tarefas', icone: 'cal', titulo: 'Com prazo, sai mais rápido', detalhe: `${um(c)} dias com prazo, ${um(s)} sem`, met: 'espera', sel: [] }); }
  const porDia = LONGOS.map((_, w) => fs.filter((f) => f.dow === w).length), topo = porDia.indexOf(Math.max(...porDia));
  if (porDia[topo]! / fs.length > 0.17) ds.push({ id: 'dia', de: 'tarefas', icone: 'check', titulo: `${LONGOS[topo]} é o dia que mais rende`, detalhe: `${pct(porDia[topo]! / fs.length)} das tarefas concluídas`, met: 'feitas', sel: [] });
  // hábitos
  const subindo = habs.flatMap((h) => { const vs = meses(mes < 0 ? mes : -1).map((m) => noHab(h.i, m).v); let n = 0; while (n + 1 < vs.length && vs.at(-1 - n) != null && vs.at(-2 - n) != null && vs.at(-1 - n)! > vs.at(-2 - n)!) n++; return n >= 2 ? [{ h, n, de: vs.at(-1 - n)!, ate: vs.at(-1)! }] : []; }).sort((a, b) => b.ate - b.de - (a.ate - a.de))[0];
  if (subindo) ds.push({ id: 'sobe', de: 'habitos', area: subindo.h.area, icone: iconeDe(subindo.h.i), titulo: `${subindo.h.i.titulo} sobe há ${subindo.n} meses`, detalhe: `de ${pct(subindo.de)} para ${pct(subindo.ate)} da meta`, met: 'meta', sel: [subindo.h.i.id] });
  const j = juntos(habs, mes);
  if (j) ds.push({ id: 'juntos', de: 'habitos', area: j.b.area, icone: iconeDe(j.b.i), titulo: `${j.a.i.titulo} e ${j.b.i.titulo.toLowerCase()} andam juntos`, detalhe: `${pct(j.com)} dos dias com um têm o outro; sem ele, ${pct(j.sem)}`, met: 'meta', sel: [j.a.i.id, j.b.i.id] });
  // objetivos
  const os = objetivosDe(objs, mes);
  if (!mes) { const longe = os.filter((o) => o.fim! < 0.995).sort((a, b) => a.fim! - b.fim!); if (longe[0]) ds.push({ id: 'longe', de: 'objetivos', area: longe[0].area, icone: '', titulo: longe.length === 1 ? 'Um objetivo não fecha neste ritmo' : `${longe.length} objetivos não fecham neste ritmo`, detalhe: `o mais longe é ${longe[0].titulo}, com ${pct(longe[0].fim!)} no fim` }); }
  const areas = AREAS.map((a) => { const xs = meses(Math.min(mes, -1)).flatMap((m) => objetivosDe(objs, m).filter((o) => o.area === a.id)); return { a: a.id, n: xs.filter((o) => o.v >= 1).length, de: xs.length }; }).filter((x) => x.de >= 3).sort((p, q) => p.n / p.de - q.n / q.de)[0];
  if (areas && areas.n / areas.de < 0.5) ds.push({ id: 'metade', de: 'objetivos', area: areas.a, icone: '', titulo: `Em ${nomeArea(areas.a)}, poucos objetivos fecham`, detalhe: `${areas.n} de ${areas.de} cumpridos desde julho` });
  // áreas
  const fechado = Math.min(mes, -1), horas = (a: string, m: number) => fs.filter((f) => f.area === a && f.mes === m).reduce((s, f) => s + f.horas, 0);
  if (fechado > -MESES) { const g = AREAS.map((a) => ({ a: a.id, v: horas(a.id, fechado), m: media(meses(fechado - 1).map((m) => horas(a.id, m))) })).sort((p, q) => q.v - q.m - (p.v - p.m))[0]!; if (g.v - g.m > 2) ds.push({ id: 'ganhou', de: 'areas', area: g.a, icone: '', titulo: `${nomeArea(g.a)} ganhou espaço em ${nomeMes(fechado).toLowerCase()}`, detalhe: `${fmt(Math.round(g.v))} horas, ${fmt(Math.round(g.v - g.m))} a mais que a média`, met: 'horas', sel: [g.a] }); }
  return ds;
}
