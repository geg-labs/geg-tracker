/* Revisão, rodada 3: compara meses, áreas e hábitos entre si. O que é de um hábito ou de um dia só fica na página dele. */
import { useMemo, useContext, type ReactNode } from 'react';
import { Abas, Icone } from '@geg-labs/react';
import { IcArea } from '../../src/tela/controles';
import { AREAS } from '../../src/tela/dados';
import { IconeDeArea, type NomeIconeArea } from '../../src/tela/icones';
import { DIAS, HOJE, INICIO_SEMANA } from '../../src/tela/visoes';
import { media, pct } from './contas';
import { metaDia, noDiaD } from './dados';
import { Explorar, janelas, L_AREAS, linhasHab, M_TAREFAS, medidoresArea, medidoresHab, PRINCIPAL, serieDe, type Medidor, type Per, type Ver } from './explorar';
import { habitosDe, type Dados, type Hab } from './habitos';
import { diasDoMes, MESES, noMes, nomeMes } from './historico';
import { insights, type AbaRevisao, type Dica } from './insights';
import { Fio, Linhas } from './linhas';
import { Anel, objetivosDe, Placar, Trajetorias } from './objetivos-resumo';
import { NavMes, Trilho, useTom } from './pecas';
import { feitas } from './revisao-dados';
import { Versao } from './versoes';
import './revisao.css';

export type { AbaRevisao };
export interface Rev { aba: AbaRevisao; mes: number; per: Per; /** Medida e filtro de cada aba. */ ver: Partial<Record<AbaRevisao, Ver>> }
export const REV: Rev = { aba: 'geral', mes: 0, per: 'mes', ver: {} };
const ABAS: [AbaRevisao, string][] = [['geral', 'Geral'], ['objetivos', 'Objetivos'], ['tarefas', 'Tarefas'], ['habitos', 'Hábitos'], ['areas', 'Áreas']];
export interface Ligar { dados: Dados; rev: Rev; mudar: (r: Partial<Rev>) => void; /** Abre uma parte, já com a medida e o filtro. */ abrir: (aba: AbaRevisao, ver?: Ver) => void }

/** Sete colunas, uma por dia da semana; a mais alta tem cor. */
function Semana({ vs, texto, rotulo }: { vs: number[]; texto: (n: number) => string; rotulo: string }) {
  const topo = Math.max(...vs), ds = Array.from({ length: 7 }, (_, k) => (k + INICIO_SEMANA) % 7);
  return <div className="rv-cols rv-sem" role="group" aria-label={rotulo}>{ds.map((d) => <span key={d} data-foco={topo > 0 && vs[d] === topo ? '' : undefined} aria-label={`${DIAS[d]}: ${texto(vs[d]!)}`}><span className="rv-col"><b style={{ bottom: `${topo ? (vs[d]! / topo) * 100 : 0}%` }}>{texto(vs[d]!)}</b><i style={{ height: `${topo ? (vs[d]! / topo) * 100 : 0}%` }} /></span><small>{DIAS[d]}</small></span>)}</div>;
}
/** Em cada dia da semana, a parte dos hábitos cumprida. Pulado e hábito que não existia ficam fora.
Ex.: 5 hábitos em 3 segundas, 9 feitos e 1 pulado → 9 de 14 → 64%. */
function porDiaDaSemana(habs: Hab[], mes: number) {
  const { dia } = diasDoMes(mes), feito = Array<number>(7).fill(0), total = Array<number>(7).fill(0);
  for (const { i } of habs) {
    const x = noMes(i, mes);
    if (!x) continue;
    for (let d = mes ? 1 : (x.desde ?? 1); d <= dia; d++) {
      const w = new Date(HOJE.getFullYear(), HOJE.getMonth() + mes, d).getDay();
      if (x.pulos?.includes(d)) continue;
      total[w]!++;
      if (noDiaD(x, d) >= metaDia(x)) feito[w]!++;
    }
  }
  return feito.map((f, w) => (total[w] ? f / total[w]! : 0));
}

function Insights({ ds, abrir, aqui }: { ds: Dica[]; abrir: Ligar['abrir']; /** Aba onde a lista está. */ aqui: AbaRevisao }) {
  const tom = useTom();
  if (!ds.length) return null;
  return (
    <section className="is" aria-label="Insights">
      <h3>Insights</h3>
      <ul>{ds.map((d) => {
        const a = d.area && AREAS.find((x) => x.id === d.area), dentro = <><span className="is-ic">{d.icone ? <IconeDeArea nome={d.icone as NomeIconeArea} tamanho={17} estilo="contorno" /> : a ? <IcArea a={a} tam={17} /> : null}</span><span><b>{d.titulo}</b><small>{d.detalhe}</small></span></>;
        return <li key={d.id} style={d.area ? tom({ area: d.area }) : undefined}>{d.met || d.de !== aqui ? <button type="button" onClick={() => abrir(d.de, d.met ? { met: d.met, sel: d.sel } : undefined)}>{dentro}<Icone nome="chev" tamanho={14} /></button> : <p>{dentro}</p>}</li>;
      })}</ul>
    </section>
  );
}

/** O conteúdo de uma parte: vale na Revisão e, numa das versões, dentro da própria página. */
export function Parte({ aba, larg, dados, rev, mudar, abrir }: Ligar & { aba: AbaRevisao; larg: 'celular' | 'desktop' }) {
  const tom = useTom(), { objetivos: forma } = useContext(Versao), { mes, per } = rev, { objs, soltos } = dados;
  const setMes = (m: number) => mudar({ mes: m });
  const habs = useMemo(() => habitosDe({ objs, soltos }), [objs, soltos]), ds = useMemo(() => insights(habs, objs, mes), [habs, objs, mes]);
  const mHab = useMemo(() => medidoresHab(habs), [habs]), mArea = useMemo(() => medidoresArea(habs, objs), [habs, objs]), lHab = useMemo(() => linhasHab(habs), [habs]), lArea = useMemo(L_AREAS, []);
  const os = [...objetivosDe(objs, mes)].sort((a, b) => b.v - a.v), js = useMemo(() => janelas('mes', 0), []), foco = mes + MESES;
  const ver = rev.ver[aba] ?? {}, mudarVer = ({ per: p, ...v }: Ver & { per?: Per }) => mudar({ ...(p && { per: p }), ver: { ...rev.ver, [aba]: { ...ver, ...v } } });
  const xs = js.map((j) => ({ rot: j.rot, nome: j.nome, ir: () => setMes(j.mes) }));
  const titulo = (nome: string, para: AbaRevisao, v?: Ver) => <h3><button type="button" className="rv-ir" onClick={() => abrir(para, v)}>{nome}<Icone nome="chev" tamanho={14} /></button></h3>;
  const numero = (m: Medidor, nota = m.nota) => { const v = m.valor([], js[foco]!), a = mes > -MESES && mes ? m.valor([], js[foco - 1]!) : null, d = v == null || a == null ? null : m.max ? Math.round(v * 100) - Math.round(a * 100) : Math.round(v) - Math.round(a); return <p className="rv-num"><b>{v == null ? '–' : m.texto(v)}</b><span>{nota}{!mes ? ' · até hoje' : d == null ? '' : ` · ${d === 0 ? 'igual a' : `${d > 0 ? '+' : '−'}${Math.abs(d)} contra`} ${nomeMes(mes - 1).toLowerCase()}`}</span></p>; };
  const linha = (m: Medidor, nome: string) => <Linhas series={[serieDe(m, js, [], nome, PRINCIPAL)]} xs={xs} foco={foco} texto={m.texto} max={m.max} rotulo={`${nome} por mês`} />;
  const resumo = (r: boolean) => (forma === 'placar' ? <Placar objs={objs} mes={mes} ir={setMes} resumo={r} /> : forma === 'anel' ? <Anel os={os} /> : <Trajetorias os={os} mes={mes} resumo={r} />);
  const cumpridos = <p className="rv-num"><b>{os.filter((o) => o.v >= 1).length} de {os.length}</b><span>cumpridos · {pct(media(os.map((o) => o.v)))} de progresso médio</span></p>;
  const mObj = mArea.find((m) => m.id === 'objetivos')!, horas = mArea[0]!;
  const so = ds.filter((d) => d.de === aba), filtro = ver.sel ?? [];
  const explorar = (medidores: Medidor[], linhas: typeof lHab, todos: string) => <Explorar medidores={medidores} linhas={linhas} todos={todos} mes={mes} per={per} ver={ver} mudar={mudarVer} ir={setMes} />;
  const corpo = (): ReactNode => {
    if (aba === 'geral') return (
      <>
        <Insights ds={['longe', 'lenta', 'sobe', 'prazo', 'juntos', 'ganhou'].flatMap((id) => ds.find((d) => d.id === id) ?? [])} abrir={abrir} aqui={aba} />
        <section aria-label="Objetivos">{titulo('Objetivos', 'objetivos')}{forma !== 'anel' && cumpridos}{resumo(true)}</section>
        <section aria-label="Tarefas">{titulo('Tarefas concluídas', 'tarefas')}{numero(M_TAREFAS[0]!)}{linha(M_TAREFAS[0]!, 'Tarefas concluídas')}</section>
        <section aria-label="Hábitos">{titulo('Hábitos', 'habitos')}{numero(mHab[0]!)}{linha(mHab[0]!, 'Hábitos')}</section>
        <section aria-label="Tempo por área">{titulo('Tempo por área', 'areas', { met: 'horas' })}{numero(horas)}<ul className="ex-lin rv-areas">{AREAS.map((a) => ({ a, vs: js.map((j) => horas.valor([a.id], j)) })).sort((p, q) => (q.vs[foco] ?? 0) - (p.vs[foco] ?? 0)).map(({ a, vs }) => <li key={a.id} style={tom({ area: a.id })}><button type="button" onClick={() => abrir('areas', { met: 'horas', sel: [a.id] })}><IcArea a={a} tam={16} /><span className="nome">{a.nome}</span><Fio vs={vs} /><b>{horas.texto(vs[foco] ?? 0)}</b></button></li>)}</ul></section>
      </>
    );
    if (aba === 'tarefas') { const fs = feitas().filter((f) => f.mes === mes && (!filtro.length || filtro.includes(f.area))); return <>{explorar(M_TAREFAS, lArea, 'Todas as áreas')}<Insights ds={so} abrir={abrir} aqui={aba} /><section aria-label="Tarefas por dia da semana"><h3>Por dia da semana<small>tarefas concluídas</small></h3><Semana vs={DIAS.map((_, w) => fs.filter((f) => f.dow === w).length)} texto={String} rotulo="Tarefas concluídas em cada dia da semana" /></section></>; }
    if (aba === 'habitos') return <>{explorar(mHab, lHab, 'Todos os hábitos')}<Insights ds={so} abrir={abrir} aqui={aba} /><section aria-label="Hábitos por dia da semana"><h3>Por dia da semana<small>parte dos hábitos feita</small></h3><Semana vs={porDiaDaSemana(filtro.length ? habs.filter((h) => filtro.includes(h.i.id)) : habs, mes)} texto={pct} rotulo="Parte dos hábitos cumprida em cada dia da semana" /></section></>;
    if (aba === 'areas') return <>{explorar(mArea, lArea, 'Todas as áreas')}<Insights ds={ds.filter((d) => d.area && d.de !== 'habitos' && d.id !== 'longe')} abrir={abrir} aqui={aba} /></>;
    const porArea = AREAS.flatMap((a) => { const ys = js.slice(0, foco + 1).flatMap((j) => objetivosDe(objs, j.mes).filter((o) => o.area === a.id)); return ys.length ? [{ a, n: ys.filter((o) => o.v >= 1).length, de: ys.length }] : []; }).sort((x, y) => y.n / y.de - x.n / x.de);
    return (
      <>
        <section className="ex" aria-label="Objetivos do mês"><h3>{nomeMes(mes)}</h3>{forma !== 'anel' && cumpridos}{resumo(false)}</section>
        <Insights ds={so} abrir={abrir} aqui={aba} />
        <section aria-label="Progresso médio"><h3>Progresso médio</h3>{linha(mObj, 'Progresso médio')}</section>
        <section aria-label="Cumpridos por área"><h3>Cumpridos por área{mes > -MESES && <small>desde julho</small>}</h3><ul className="rv-lin rv-tempo">{porArea.map(({ a, n, de }) => <li key={a.id} style={tom({ area: a.id })}><span><IcArea a={a} tam={15} />{a.nome}</span><Trilho v={n / de} rotulo={`${n} de ${de}`} /><span className="rv-v"><b>{n} de {de}</b></span></li>)}</ul></section>
      </>
    );
  };
  return <div className="rv" data-larg={larg}><div className="rv-corpo" data-aba={aba} key={aba}>{corpo()}</div></div>;
}

export function Revisao({ larg, ...l }: Ligar & { larg: 'celular' | 'desktop' }) {
  const { caminho } = useContext(Versao), { rev, mudar } = l;
  // Com o relatório dentro de cada página, aqui fica só o que cruza tudo.
  const abas = ABAS.filter(([a]) => caminho !== 'aba' || a === 'geral' || a === 'areas'), aba = abas.some(([a]) => a === rev.aba) ? rev.aba : 'geral';
  return (
    <div className="tela in mn hb" data-larg={larg}>
      <div className="tela-princ">
        <header className="in-topo">
          <div className="mn-titulo"><h2>Revisão</h2><NavMes mes={rev.mes} celular={larg === 'celular'} mudar={(mes) => mudar({ mes })} /></div>
          <Abas rotulo="Partes da revisão" valor={aba} aoMudar={(v) => mudar({ aba: v as AbaRevisao })} abas={abas.map(([valor, rotulo]) => ({ valor, rotulo }))} />
        </header>
        <div className="tela-lista in-corpo" key={aba}><Parte {...l} aba={aba} larg={larg} /></div>
      </div>
    </div>
  );
}
