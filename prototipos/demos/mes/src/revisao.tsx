/* Revisão, rodada 2: como o mês foi e como se compara aos anteriores. O mês atual vai até hoje; a parte clara é onde ele
termina se continuar assim, o mesmo sentido da Análise do Mês. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Abas, Icone } from '@geg-labs/react';
import { IcArea } from '../../src/tela/controles';
import { AREAS } from '../../src/tela/dados';
import { IconeDeArea } from '../../src/tela/icones';
import { progressoObjetivo } from '../../src/tela/mes/ritmo';
import { DIAS, HOJE, INICIO_SEMANA } from '../../src/tela/visoes';
import { fmt, media, objNoDia, pct } from './contas';
import { metaDia, noDiaD } from './dados';
import { idealDe, situacao } from './lista';
import { habitosDe, type Dados, type Hab } from './habitos';
import { Colunas, noHab, serie, type Ponto } from './colunas';
import { diasDoMes, MESES, nomeMes, noMes } from './historico';
import { areaDe, Chev, iconeDe, NavMes, Par, Trilho, useTom } from './pecas';
import { OBJETIVOS, TAREFAS, TEMPO } from './revisao-dados';
import './revisao.css';

/** Mês fechado se compara com o anterior; o atual ainda não terminou, então só diz até onde vai. */
function Numero({ v, antes, mes, pontos, nota }: { v: number; antes: number | null; mes: number; pontos?: boolean; nota?: ReactNode }) {
  const n = (x: number) => (pontos ? Math.round(x * 100) : x), d = antes == null ? null : n(v) - n(antes);
  return <p className="rv-num"><b>{pontos ? pct(v) : v}</b><span>{nota}{!mes ? 'até hoje' : d == null ? '' : d === 0 ? `igual a ${nomeMes(mes - 1).toLowerCase()}` : `${d > 0 ? '+' : '−'}${Math.abs(d)}${pontos ? (Math.abs(d) === 1 ? ' ponto' : ' pontos') : ''} em relação a ${nomeMes(mes - 1).toLowerCase()}`}</span></p>;
}

function LinhaHabito({ h, mes, ir, aberto, abrir }: { h: Hab; mes: number; ir: (m: number) => void; aberto: boolean; abrir: () => void }) {
  const tom = useTom(), { i } = h, solto = i.livre && !i.compromisso, v = noHab(i, mes).v, a = mes > -MESES ? noHab(i, mes - 1).v : null;
  const x = noMes(i, mes), d = mes && v != null && a != null ? Math.round(v * 100) - Math.round(a * 100) : null;
  const eu = useRef<HTMLLIElement>(null);
  useEffect(() => { if (aberto) eu.current?.scrollIntoView({ block: 'nearest' }); }, [aberto]);
  return (
    <li ref={eu} style={tom({ area: h.area })}>
      <button type="button" className="mn-reg rv-hab" aria-expanded={aberto} onClick={abrir}>
        <span className="mn-ic"><IconeDeArea nome={iconeDe(i)} tamanho={17} estilo="contorno" /></span>
        <span className="mn-tit">{i.titulo}<Chev /></span>
        {!aberto && <Colunas {...serie(i)} mes={mes} rotulo={`Evolução de ${i.titulo}`} mini />}
        <span className="rv-v"><b>{solto && x ? fmt(x.feito) : v == null ? '–' : pct(v)}</b>{x && <small>{solto ? i.unidade : d == null ? `${x.feito} de ${x.compromisso}` : d === 0 ? 'igual' : `${d > 0 ? '+' : '−'}${Math.abs(d)}`}</small>}</span>
      </button>
      {aberto && <div className="rv-evo"><Colunas {...serie(i)} mes={mes} ir={ir} rotulo={`Evolução de ${i.titulo}`} /></div>}
    </li>
  );
}
const Prazo = ({ nome, c: [a, b] }: { nome: string; c: [number, number] }) => <li><span>{nome}</span><Trilho v={a / b} rotulo={`${a} de ${b}`} /><span className="rv-v"><b>{pct(a / b)}</b><small>{a} de {b}</small></span></li>;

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

export type AbaRevisao = 'geral' | 'habitos' | 'tarefas' | 'objetivos';
export interface Rev { aba: AbaRevisao; mes: number }
const ABAS: [AbaRevisao, string][] = [['geral', 'Geral'], ['habitos', 'Hábitos'], ['tarefas', 'Tarefas'], ['objetivos', 'Objetivos']];
const SITS = [['abaixo', 'Abaixo do ideal'], ['no-ritmo', 'Em dia'], ['cumprido', 'Cumpridos']] as const;

export function Revisao({ larg, dados, rev: { aba, mes }, mudar }: { larg: 'celular' | 'desktop'; dados: Dados; /** Aba e mês ficam no app: os atalhos das outras telas chegam no lugar certo. */ rev: Rev; mudar: (r: Partial<Rev>) => void }) {
  const tom = useTom(), setMes = (m: number) => mudar({ mes: m });
  const [foco, focar] = useState<string | null>(null);
  const objs = (m: number) => (m ? OBJETIVOS[m]! : dados.objs.map((o) => ({ titulo: o.titulo, area: o.area, v: progressoObjetivo(o) })));
  const taxa = (m: number): Ponto => ({ v: media(objs(m).map((o) => o.v)), ate: m ? undefined : media(dados.objs.map((o) => objNoDia(o, diasDoMes(0).dias))) });
  const { dia, dias } = diasDoMes(0);
  const feitas = (m: number): Ponto => ({ v: TAREFAS[m]!.feitas, ate: m ? undefined : Math.round((TAREFAS[0]!.feitas / dia) * dias) });
  const habs = habitosDe(dados);
  const notas = (m: number) => habs.flatMap((h) => noHab(h.i, m).v ?? []);
  const mediaHab = (m: number) => { const xs = notas(m); return xs.length ? media(xs) : null; };
  const pontoHab = (m: number): Ponto => ({ v: mediaHab(m), ate: m ? undefined : media(habs.flatMap((h) => noHab(h.i, 0).ate ?? [])) });
  const antes = <T,>(f: (m: number) => T) => (mes > -MESES ? f(mes - 1) : null);
  const os = [...objs(mes)].sort((a, b) => b.v - a.v), cumpridos = (m: number) => objs(m).filter((o) => o.v >= 1).length;
  const t = TAREFAS[mes]!, tAntes = antes((m) => TAREFAS[m]!);
  const horas = TEMPO[mes]!, ant = antes((m) => TEMPO[m]!);
  const maxH = Math.max(...Object.values(horas), ...Object.values(ant ?? {}));
  const areas = AREAS.filter((a) => horas[a.id]).sort((a, b) => horas[b.id]! - horas[a.id]!);
  /** Objetivos cumpridos em cada área, de julho até o mês em foco. */
  const porArea = AREAS.flatMap((a) => { const xs = Array.from({ length: mes + MESES + 1 }, (_, k) => k - MESES).flatMap((m) => objs(m).filter((o) => o.area === a.id)); return xs.length ? [{ a, n: xs.filter((o) => o.v >= 1).length, de: xs.length }] : []; }).sort((x, y) => y.n / y.de - x.n / x.de);

  const titulo = (nome: string, para: AbaRevisao) => <h3>{aba === 'geral' ? <button type="button" className="rv-ir" onClick={() => mudar({ aba: para })}>{nome}<Icone nome="chev" tamanho={14} /></button> : nome}</h3>;
  const resumoObjs = (
    <section aria-label="Objetivos">
      {titulo('Objetivos', 'objetivos')}
      <Numero v={taxa(mes).v!} antes={antes((m) => taxa(m).v)} mes={mes} pontos nota="progresso médio · " />
      <div className="rv-par"><Colunas de={taxa} max={1} texto={pct} mes={mes} ir={setMes} rotulo="Média dos objetivos por mês" /><ul className="rv-lin"><Prazo nome="Cumpridos" c={[cumpridos(mes), os.length]} /></ul></div>
    </section>
  );
  const resumoTarefas = (
    <section aria-label="Tarefas">
      {titulo('Tarefas concluídas', 'tarefas')}
      <Numero v={t.feitas} antes={antes((m) => TAREFAS[m]!.feitas)} mes={mes} />
      <div className="rv-par"><Colunas de={feitas} texto={String} mes={mes} ir={setMes} rotulo="Tarefas concluídas por mês" /><ul className="rv-lin"><Prazo nome="Prazo cumprido" c={t.prazo} /><Prazo nome="Data alvo cumprida" c={t.alvo} /></ul></div>
    </section>
  );
  const resumoHabs = (
    <section aria-label="Hábitos">
      {titulo('Hábitos', 'habitos')}
      <Numero v={mediaHab(mes) ?? 0} antes={antes(mediaHab)} mes={mes} pontos nota="média das metas · " />
      <div className="rv-par"><Colunas de={pontoHab} max={1} texto={pct} mes={mes} ir={setMes} rotulo="Média dos hábitos por mês" /><ul className="rv-lin"><Prazo nome="Metas cumpridas" c={[notas(mes).filter((v) => v >= 1).length, notas(mes).length]} /></ul></div>
    </section>
  );
  const tempo = (
    <section aria-label="Tempo por área">
      {titulo('Tempo por área', 'tarefas')}
      <Numero v={Object.values(horas).reduce((s, x) => s + x, 0)} antes={ant && Object.values(ant).reduce((s, x) => s + x, 0)} mes={mes} nota="horas em tarefas concluídas · " />
      <ul className="rv-lin rv-tempo">{areas.map((a) => <li key={a.id} style={tom({ area: a.id })}><span><IcArea a={a} tam={15} />{a.nome}</span><Trilho v={horas[a.id]! / maxH} esp={mes && ant ? ant[a.id]! / maxH : undefined} rotulo={`${horas[a.id]} horas`} dica={ant && <><Par a={nomeMes(mes)} b={`${horas[a.id]} h`} tom="feito" /><Par a={nomeMes(mes - 1)} b={`${ant[a.id]} h`} tom={mes ? 'risco' : undefined} /></>} /><span className="rv-v"><b>{horas[a.id]} h</b></span></li>)}</ul>
      {!!mes && ant && <small className="rv-nota">O risco é {nomeMes(mes - 1).toLowerCase()}.</small>}
    </section>
  );
  const corpo: Record<AbaRevisao, ReactNode> = {
    geral: <>{resumoObjs}{resumoTarefas}{resumoHabs}{tempo}</>,
    habitos: (
      <>
        <div className="rv-lado">
          {resumoHabs}
          <section aria-label="Hábitos por dia da semana"><h3>Por dia da semana<small>parte dos hábitos feita</small></h3><Semana vs={porDiaDaSemana(habs, mes)} texto={pct} rotulo="Parte dos hábitos cumprida em cada dia da semana" /></section>
        </div>
        <section aria-label="Cada hábito"><h3>Cada hábito</h3><ul className="mn-lista">{habs.map((h) => <LinhaHabito key={h.i.id} h={h} mes={mes} ir={setMes} aberto={foco === h.i.id} abrir={() => focar(foco === h.i.id ? null : h.i.id)} />)}</ul></section>
      </>
    ),
    tarefas: (
      <>
        <div className="rv-lado">
          {resumoTarefas}
          <section aria-label="Até concluir"><h3>Até concluir</h3><Numero v={t.espera} antes={tAntes && tAntes.espera} mes={mes} nota="dias, em média, desde criar · " /><ul className="rv-lin"><li><span>Canceladas</span><span /><span className="rv-v"><b>{t.canceladas}</b></span></li></ul></section>
        </div>
        <div className="rv-lado">
          <section aria-label="Tarefas por dia da semana"><h3>Por dia da semana<small>tarefas concluídas</small></h3><Semana vs={t.semana} texto={String} rotulo="Tarefas concluídas em cada dia da semana" /></section>
          {tempo}
        </div>
      </>
    ),
    objetivos: (
      <>
        <div className="rv-lado">
          {resumoObjs}
          <section aria-label="Cumpridos por área"><h3>Cumpridos por área{mes > -MESES && <small>desde julho</small>}</h3><ul className="rv-lin rv-tempo">{porArea.map(({ a, n, de }) => <li key={a.id} style={tom({ area: a.id })}><span><IcArea a={a} tam={15} />{a.nome}</span><Trilho v={n / de} rotulo={`${n} de ${de}`} /><span className="rv-v"><b>{n} de {de}</b></span></li>)}</ul></section>
        </div>
        <section aria-label="Cada objetivo">
          <h3>Cada objetivo</h3>
          {!mes && <p className="rv-sits">{SITS.map(([s, nome]) => <span key={s}><i className="mn-ponto" data-sit={s} />{nome} <small>{dados.objs.filter((o) => situacao(o) === s).length}</small></span>)}</p>}
          <ul className="rv-lin rv-objs">{os.map((o) => { const real = !mes && dados.objs.find((x) => x.titulo === o.titulo); return <li key={o.titulo} style={tom(o)}><span><IcArea a={areaDe(o)} tam={15} /><span>{o.titulo}</span></span><Trilho v={o.v} esp={real ? idealDe(real) : undefined} rotulo={pct(o.v)} /><span className="rv-v">{o.v >= 1 ? <Icone nome="check" tamanho={16} /> : <b>{pct(o.v)}</b>}</span></li>; })}</ul>
        </section>
      </>
    ),
  };
  return (
    <div className="tela in mn hb rv" data-larg={larg}>
      <div className="tela-princ">
        <header className="in-topo">
          <div className="mn-titulo"><h2>Revisão</h2><span className="hb-nav">{!!mes && <button type="button" className="in-txt rv-atual" onClick={() => setMes(0)}>Mês atual</button>}<NavMes mes={mes} mudar={setMes} /></span></div>
          <Abas rotulo="Partes da revisão" valor={aba} aoMudar={(v) => mudar({ aba: v as AbaRevisao })} abas={ABAS.map(([valor, rotulo]) => ({ valor, rotulo }))} />
        </header>
        <div className="tela-lista in-corpo" key={aba}>
          {!mes && <span className="mn-chave"><i />hoje<i data-ate="" />fim do mês, se continuar assim</span>}
          <div className="rv-corpo">{corpo[aba]}</div>
        </div>
      </div>
    </div>
  );
}
