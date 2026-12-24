/* O explorador da Revisão: escolhe-se o que ver (medida e período), e a lista embaixo é a legenda e o filtro. Sem ninguém marcado,
a linha é de todos juntos; marcados, cada um ganha a sua, na cor da área. */
import { useMemo, type ReactNode } from 'react';
import { IcArea } from '../../src/tela/controles';
import { AREAS } from '../../src/tela/dados';
import { IconeDeArea } from '../../src/tela/icones';
import { HOJE, INICIO_SEMANA } from '../../src/tela/visoes';
import { fmt, media, pct, um } from './contas';
import { metaDia, noDiaD, type Item, type Obj } from './dados';
import type { Hab } from './habitos';
import { diasDoMes, MESES, noMes, nomeMes } from './historico';
import { Fio, Linhas, type Serie } from './linhas';
import { objetivosDe } from './objetivos-resumo';
import { iconeDe, useTom } from './pecas';
import { feitas, type Feita } from './revisao-dados';

/** Um mês ou uma semana. `dias` só vai até hoje; `total` conta o período inteiro. */
export interface Janela { rot: string; nome: string; mes: number; dias: [mes: number, dia: number][]; total: number; corre: boolean }
export type Per = 'mes' | 'semana';
/** Os seis meses da amostra, ou as 12 semanas que terminam no fim do mês em foco. */
export function janelas(per: Per, mes: number): Janela[] {
  if (per === 'mes') return Array.from({ length: MESES + 1 }, (_, k) => k - MESES).map((m) => { const { dia, dias } = diasDoMes(m); return { rot: nomeMes(m, true), nome: nomeMes(m), mes: m, dias: Array.from({ length: dia }, (_, d): [number, number] => [m, d + 1]), total: dias, corre: !m }; });
  const fim = new Date(HOJE.getFullYear(), HOJE.getMonth() + mes, diasDoMes(mes).dia), comeco = new Date(HOJE.getFullYear(), HOJE.getMonth() - MESES, 1);
  const seg = fim.getDate() - ((fim.getDay() - INICIO_SEMANA + 7) % 7);
  return Array.from({ length: 12 }, (_, k) => new Date(fim.getFullYear(), fim.getMonth(), seg - 7 * (11 - k))).filter((d) => d >= comeco).map((d) => {
    const ds = Array.from({ length: 7 }, (_, k) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + k)), ult = ds[6]!, ate = ds.filter((x) => x <= HOJE);
    const curto = (x: Date) => x.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
    return { rot: `${d.getDate()}/${d.getMonth() + 1}`, nome: `${d.getDate()}${d.getMonth() === ult.getMonth() ? '' : ` de ${curto(d)}`} a ${ult.getDate()} de ${curto(ult)}`, mes, dias: ate.map((x): [number, number] => [x.getMonth() - HOJE.getMonth(), x.getDate()]), total: 7, corre: ate.length < 7 };
  });
}

/** O que se pode ver. `ids` vazio é tudo junto. `soma`: o período em andamento ainda cresce, então ganha previsão. */
export interface Medidor { id: string; nome: string; /** Ao lado do número. */ nota: string; texto: (n: number) => string; max?: number; soma?: boolean; soMes?: boolean; /** Onde o período termina, quando somar tudo antes erraria. */ fim?: (ids: string[], j: Janela) => number | null; valor: (ids: string[], j: Janela) => number | null }
export interface LinhaVer { id: string; nome: string; area: string; icone: ReactNode }

const horasT = (n: number) => `${fmt(Math.round(n))} h`;
/** Ex.: 26 tarefas em 16 de 31 dias → 50 no fim do mês. */
const previsao = (m: Medidor, v: number, j: Janela) => Math.min(m.max ?? Infinity, (v / j.dias.length) * j.total);
const tarefasEm = (ids: string[], j: Janela) => { const ds = new Set(j.dias.map(([m, d]) => m * 100 + d)); return feitas().filter((f) => ds.has(f.mes * 100 + f.dia) && (!ids.length || ids.includes(f.area))); };
const parte = (xs: (boolean | null)[]) => { const ys = xs.filter((x) => x != null); return ys.length ? ys.filter(Boolean).length / ys.length : null; };
const dasTarefas = (f: (xs: Feita[]) => number | null) => (ids: string[], j: Janela) => f(tarefasEm(ids, j));
export const M_TAREFAS: Medidor[] = [
  { id: 'feitas', nome: 'Concluídas', nota: 'tarefas', texto: (n) => fmt(Math.round(n)), soma: true, valor: dasTarefas((xs) => xs.length) },
  { id: 'espera', nome: 'Dias até concluir', nota: 'dias, em média, desde criar', texto: um, valor: dasTarefas((xs) => (xs.length ? media(xs.map((x) => x.espera)) : null)) },
  { id: 'horas', nome: 'Horas', nota: 'em tarefas concluídas', texto: horasT, soma: true, valor: dasTarefas((xs) => xs.reduce((s, x) => s + x.horas, 0)) },
  { id: 'prazo', nome: 'Prazo cumprido', nota: 'dos prazos obrigatórios', texto: pct, max: 1, valor: dasTarefas((xs) => parte(xs.map((x) => x.prazo))) },
  { id: 'alvo', nome: 'Data alvo cumprida', nota: 'das datas alvo', texto: pct, max: 1, valor: dasTarefas((xs) => parte(xs.map((x) => x.alvo))) },
];
export const L_AREAS = (): LinhaVer[] => AREAS.map((a) => ({ id: a.id, nome: a.nome, area: a.id, icone: <IcArea a={a} tam={16} /> }));

/** A parte da meta cumprida no período. A meta do mês é repartida por igual pelos dias.
Ex.: 20 dias em 31 pedem 4,5 por semana; 4 feitos na semana → 89%. */
function parteDaMeta(i: Item, j: Janela, ver: (i: Item, m: number) => Item | null): number | null {
  const ms = [...new Set(j.dias.map(([m]) => m))], xs = new Map(ms.map((m) => [m, ver(i, m)]));
  if (!i.compromisso || ms.some((m) => !xs.get(m))) return null;
  const feito = j.dias.reduce((s, [m, d]) => { const x = xs.get(m)!, q = noDiaD(x, d); return s + (i.livre ? q : q >= metaDia(x) ? 1 : 0); }, 0);
  const alvo = j.total === 7 ? (i.compromisso * 7) / diasDoMes(ms[0]!).dias : xs.get(ms[0]!)!.compromisso;
  return Math.min(1, feito / alvo);
}
export function medidoresHab(habs: Hab[]): Medidor[] {
  const guarda = new Map<string, Item | null>(), ver = (i: Item, m: number) => { const k = `${i.id}/${m}`; if (!guarda.has(k)) guarda.set(k, noMes(i, m)); return guarda.get(k)!; };
  const de = (ids: string[]) => (ids.length ? habs.filter((h) => ids.includes(h.i.id)) : habs);
  const junta = (xs: (number | null)[]) => { const ys = xs.filter((x) => x != null); return ys.length ? media(ys) : null; };
  return [
    { id: 'meta', nome: 'Parte da meta', nota: 'da meta, em média', texto: pct, max: 1, soma: true, valor: (ids, j) => junta(de(ids).map((h) => parteDaMeta(h.i, j, ver))),
      /* cada um para nos 100%, e só depois vem a média: 30% e 90% no dia 16 de 31 → 58% e 100% → 79% */ fim: (ids, j) => junta(de(ids).map((h) => { const v = parteDaMeta(h.i, j, ver); return v == null ? null : Math.min(1, (v / j.dias.length) * j.total); })) },
    { id: 'dias', nome: 'Dias feitos', nota: 'dias por hábito', texto: um, soma: true, valor: (ids, j) => junta(de(ids).map((h) => { const xs = j.dias.map(([m, d]) => { const x = ver(h.i, m); return x && (h.i.livre ? noDiaD(x, d) > 0 : noDiaD(x, d) >= metaDia(x)); }); return xs.some((x) => x == null) ? null : xs.filter(Boolean).length; })) },
  ];
}
export const linhasHab = (habs: Hab[]): LinhaVer[] => habs.map(({ i, area }) => ({ id: i.id, nome: i.titulo, area, icone: <IconeDeArea nome={iconeDe(i)} tamanho={16} estilo="contorno" /> }));
/** Por área, tudo o que o app sabe dela. */
export function medidoresArea(habs: Hab[], objs: Obj[]): Medidor[] {
  const meta = medidoresHab(habs)[0]!, tar = (id: string) => M_TAREFAS.find((m) => m.id === id)!;
  return [
    tar('horas'), tar('feitas'), tar('espera'),
    { ...meta, id: 'habitos', nome: 'Hábitos', nota: 'da meta dos hábitos', fim: (ids, j) => meta.fim!(habs.filter((h) => !ids.length || ids.includes(h.area)).map((h) => h.i.id), j), valor: (ids, j) => { const hs = habs.filter((h) => !ids.length || ids.includes(h.area)); return hs.length ? meta.valor(hs.map((h) => h.i.id), j) : null; } },
    { id: 'objetivos', nome: 'Objetivos', nota: 'de progresso médio', texto: pct, max: 1, soma: true, soMes: true, fim: (ids) => { const os = objetivosDe(objs, 0).filter((o) => !ids.length || ids.includes(o.area)); return os.length ? media(os.map((o) => o.fim!)) : null; }, valor: (ids, j) => { const os = objetivosDe(objs, j.mes).filter((o) => !ids.length || ids.includes(o.area)); return os.length ? media(os.map((o) => o.v)) : null; } },
  ];
}

/** Uma linha pronta para o gráfico, com a previsão do período em andamento. */
export const serieDe = (m: Medidor, js: Janela[], ids: string[], nome: string, cor: string, id = nome): Serie => { const vs = js.map((j) => m.valor(ids, j)), u = js.at(-1)!, v = vs.at(-1); return { id, nome, cor, vs, fim: m.soma && u.corre && v != null ? (m.fim ? m.fim(ids, u) : previsao(m, v, u)) : null }; };
export const PRINCIPAL = 'var(--geg-primaria)';

export interface Ver { met?: string; sel?: string[] }
export function Explorar({ medidores, linhas, todos, mes, per, ver, mudar, ir }: { medidores: Medidor[]; linhas: LinhaVer[]; /** Nome da linha de todos juntos. */ todos: string; mes: number; per: Per; ver: Ver; mudar: (v: Ver & { per?: Per }) => void; ir: (m: number) => void }) {
  const tom = useTom(), m = medidores.find((x) => x.id === ver.met) ?? medidores[0]!, p = m.soMes ? 'mes' : per, sel = ver.sel ?? [];
  const js = useMemo(() => janelas(p, mes), [p, mes]), foco = p === 'mes' ? mes + MESES : js.length - 1;
  const cor = (area: string) => (tom({ area }) as Record<string, string>)['--cor']!;
  const cada = useMemo(() => linhas.map((l) => ({ l, vs: js.map((j) => m.valor([l.id], j)) })).filter((x) => x.vs.some((v) => v != null)).sort((a, b) => (b.vs[foco] ?? -1) - (a.vs[foco] ?? -1)), [linhas, js, m, foco]);
  const marcados = cada.filter((x) => sel.includes(x.l.id));
  const series = marcados.length ? marcados.map(({ l }) => serieDe(m, js, [l.id], l.nome, cor(l.area), l.id)) : [serieDe(m, js, [], todos, PRINCIPAL)];
  const total = m.valor(marcados.map((x) => x.l.id), js[foco]!), texto = (v: number | null) => (v == null ? '–' : m.texto(v));
  const trocar = (id: string) => mudar({ sel: sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id] });
  return (
    <section className="ex" aria-label="Explorar">
      <div className="ex-filtros">
        <div className="ex-mets" role="group" aria-label="O que ver">{medidores.map((x) => <button key={x.id} type="button" aria-pressed={x === m} onClick={(e) => { e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' }); mudar({ met: x.id }); }}>{x.nome}</button>)}</div>
        {!m.soMes && <div className="ex-per" role="group" aria-label="Período">{(['mes', 'semana'] as const).map((x) => <button key={x} type="button" aria-pressed={x === p} onClick={() => mudar({ per: x })}>{x === 'mes' ? 'Meses' : 'Semanas'}</button>)}</div>}
      </div>
      <div className="ex-corpo">
        <div className="ex-graf">
          <p className="rv-num"><b>{texto(total)}</b><span>{m.nota}{js[foco]!.corre ? ' · até hoje' : ''}</span></p>
          <Linhas series={series} xs={js.map((j) => ({ rot: j.rot, nome: j.nome, ir: p === 'mes' ? () => ir(j.mes) : undefined }))} foco={foco} texto={m.texto} max={m.max} altura={210} rotulo={`${m.nome}, ${p === 'mes' ? 'por mês' : 'por semana'}`} />
          <p className="ex-leg">{marcados.length > 1 ? marcados.map(({ l }) => <span key={l.id}><i style={{ background: cor(l.area) }} />{l.nome}</span>) : null}{series.some((s) => s.fim != null) && <span><i data-prev="" />se continuar assim</span>}</p>
        </div>
        <ul className="ex-lin" aria-label="Filtrar">
          <li><button type="button" aria-pressed={!marcados.length} onClick={() => mudar({ sel: [] })}><i /><span className="nome">{todos}</span><b>{texto(m.valor([], js[foco]!))}</b></button></li>
          {cada.map(({ l, vs }) => <li key={l.id} style={tom(l)}><button type="button" aria-pressed={sel.includes(l.id)} onClick={() => trocar(l.id)}><i />{l.icone}<span className="nome" title={l.nome}>{l.nome}</span><Fio vs={vs} max={m.max} /><b>{texto(vs[foco]!)}</b></button></li>)}
        </ul>
      </div>
    </section>
  );
}
