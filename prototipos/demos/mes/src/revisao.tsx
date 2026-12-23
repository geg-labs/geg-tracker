/* Revisão, rodada 1: como o mês foi e como se compara aos anteriores. O mês atual vai até hoje; a parte clara é onde ele
termina se continuar assim, o mesmo sentido da Análise do Mês. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icone } from '@geg-labs/react';
import { IcArea } from '../../src/tela/controles';
import { AREAS } from '../../src/tela/dados';
import { IconeDeArea } from '../../src/tela/icones';
import { progressoObjetivo } from '../../src/tela/mes/ritmo';
import { detalhe, media, objNoDia, pct } from './contas';
import type { Item } from './dados';
import { habitosDe, type Dados, type Hab } from './habitos';
import { diasDoMes, MESES, nomeMes, noMes } from './historico';
import { areaDe, Chev, iconeDe, NavMes, Par, Trilho, useTom } from './pecas';
import { OBJETIVOS, TAREFAS, TEMPO } from './revisao-dados';
import './revisao.css';

export type FormaRevisao = 'painel' | 'relatorio';
const TODOS = Array.from({ length: MESES + 1 }, (_, k) => k - MESES);
interface Ponto { v: number | null; /** Mês atual: onde termina se continuar assim. */ ate?: number }

/** Uma coluna por mês. O mês em foco tem cor; os outros são contexto. Tocar numa coluna vai para o mês dela. */
function Colunas({ de, max, texto, mes, ir, rotulo, mini }: { de: (m: number) => Ponto; max?: number; texto: (n: number) => string; mes: number; ir?: (m: number) => void; rotulo: string; mini?: boolean }) {
  const ps = TODOS.map((m) => ({ m, ...de(m) }));
  const topo = max ?? Math.max(...ps.map((p) => Math.max(p.v ?? 0, p.ate ?? 0)), 1);
  return (
    <div className="rv-cols" role="group" aria-label={rotulo} data-mini={mini ? '' : undefined}>
      {ps.map(({ m, v, ate }) => {
        const dentro = (
          <>
            <span className="rv-col">
              {v != null && <b style={{ bottom: `${(Math.max(v, ate ?? 0) / topo) * 100}%` }} data-fim={ate != null ? '' : undefined}>{texto(ate ?? v)}</b>}
              {ate != null && <s style={{ height: `${(ate / topo) * 100}%` }} />}
              {v != null && <i style={{ height: `${(v / topo) * 100}%` }} />}
            </span>
            {!mini && <small>{nomeMes(m, true)}</small>}
          </>
        );
        const p = { 'data-foco': m === mes ? '' : undefined, 'data-sem': v == null ? '' : undefined, title: mini && v != null ? `${nomeMes(m)}: ${texto(v)}` : ate != null ? `Hoje ${texto(v ?? 0)}, no fim do mês ${texto(ate)}` : undefined };
        return ir && v != null ? <button key={m} type="button" {...p} aria-label={`${nomeMes(m)}: ${texto(v)}`} aria-pressed={m === mes} onClick={() => ir(m)}>{dentro}</button> : <span key={m} {...p}>{dentro}</span>;
      })}
    </div>
  );
}
/** Mês fechado se compara com o anterior; o atual ainda não terminou, então só diz até onde vai. */
function Numero({ v, antes, mes, pontos, nota }: { v: number; antes: number | null; mes: number; pontos?: boolean; nota?: ReactNode }) {
  const n = (x: number) => (pontos ? Math.round(x * 100) : x), d = antes == null ? null : n(v) - n(antes);
  return <p className="rv-num"><b>{pontos ? pct(v) : v}</b><span>{nota}{!mes ? 'até hoje' : d == null ? '' : d === 0 ? `igual a ${nomeMes(mes - 1).toLowerCase()}` : `${d > 0 ? '+' : '−'}${Math.abs(d)}${pontos ? (Math.abs(d) === 1 ? ' ponto' : ' pontos') : ''} em relação a ${nomeMes(mes - 1).toLowerCase()}`}</span></p>;
}
const noHab = (i: Item, m: number): Ponto => { const x = noMes(i, m); return x ? { v: Math.min(1, x.feito / x.compromisso), ate: m ? undefined : Math.min(1, detalhe(x).previsto / x.compromisso) } : { v: null }; };

function LinhaHabito({ h, mes, ir, aberto, abrir }: { h: Hab; mes: number; ir: (m: number) => void; aberto: boolean; abrir: () => void }) {
  const tom = useTom(), { i } = h, v = noHab(i, mes).v, a = mes > -MESES ? noHab(i, mes - 1).v : null;
  const x = noMes(i, mes), d = mes && v != null && a != null ? Math.round(v * 100) - Math.round(a * 100) : null;
  const eu = useRef<HTMLLIElement>(null);
  useEffect(() => { if (aberto) eu.current?.scrollIntoView({ block: 'nearest' }); }, [aberto]);
  return (
    <li ref={eu} style={tom({ area: h.area })}>
      <button type="button" className="mn-reg rv-hab" aria-expanded={aberto} onClick={abrir}>
        <span className="mn-ic"><IconeDeArea nome={iconeDe(i)} tamanho={17} estilo="contorno" /></span>
        <span className="mn-tit">{i.titulo}<Chev /></span>
        {!aberto && <Colunas de={(m) => noHab(i, m)} max={1} texto={pct} mes={mes} rotulo={`Evolução de ${i.titulo}`} mini />}
        <span className="rv-v"><b>{v == null ? '–' : pct(v)}</b>{x && <small>{d == null ? `${x.feito} de ${x.compromisso}` : d === 0 ? 'igual' : `${d > 0 ? '+' : '−'}${Math.abs(d)}`}</small>}</span>
      </button>
      {aberto && <div className="rv-evo"><Colunas de={(m) => noHab(i, m)} max={1} texto={pct} mes={mes} ir={ir} rotulo={`Evolução de ${i.titulo}`} /></div>}
    </li>
  );
}
const Prazo = ({ nome, c: [a, b] }: { nome: string; c: [number, number] }) => <li><span>{nome}</span><Trilho v={a / b} rotulo={`${a} de ${b}`} /><span className="rv-v"><b>{pct(a / b)}</b><small>{a} de {b}</small></span></li>;

export function Revisao({ larg, forma, dados, foco, focar }: { larg: 'celular' | 'desktop'; forma: FormaRevisao; dados: Dados; foco: string | null; focar: (id: string | null) => void }) {
  const celular = larg === 'celular', tom = useTom();
  const [mes, setMes] = useState(0);
  const objs = (m: number) => (m ? OBJETIVOS[m]! : dados.objs.map((o) => ({ titulo: o.titulo, area: o.area, v: progressoObjetivo(o) })));
  const taxa = (m: number): Ponto => ({ v: media(objs(m).map((o) => o.v)), ate: m ? undefined : media(dados.objs.map((o) => objNoDia(o, diasDoMes(0).dias))) });
  const { dia, dias } = diasDoMes(0);
  const feitas = (m: number): Ponto => ({ v: TAREFAS[m]!.feitas, ate: m ? undefined : Math.round((TAREFAS[0]!.feitas / dia) * dias) });
  const habs = habitosDe(dados);
  const mediaHab = (m: number) => { const xs = habs.flatMap((h) => noHab(h.i, m).v ?? []); return xs.length ? media(xs) : null; };
  const antes = <T,>(f: (m: number) => T) => (mes > -MESES ? f(mes - 1) : null);
  const os = [...objs(mes)].sort((a, b) => b.v - a.v), cumpridos = os.filter((o) => o.v >= 1).length;
  const t = TAREFAS[mes]!;
  const horas = TEMPO[mes]!, ant = antes((m) => TEMPO[m]!);
  const maxH = Math.max(...Object.values(horas), ...Object.values(ant ?? {}));
  const areas = AREAS.filter((a) => horas[a.id]).sort((a, b) => horas[b.id]! - horas[a.id]!);
  const relatorio = forma === 'relatorio';
  const listaObjs = <ul className="rv-lin">{os.map((o) => <li key={o.titulo} style={tom(o)}><span><IcArea a={areaDe(o)} tam={15} /><span>{o.titulo}</span></span><Trilho v={o.v} rotulo={pct(o.v)} /><span className="rv-v">{o.v >= 1 ? <Icone nome="check" tamanho={16} /> : <b>{pct(o.v)}</b>}</span></li>)}</ul>;
  const chave = !mes && <span className="mn-chave"><i />hoje<i data-ate="" />fim do mês, se continuar assim</span>;
  return (
    <div className="tela in mn hb rv" data-larg={larg} data-forma={forma}>
      <div className="tela-princ">
        <header className="in-topo"><div className="mn-titulo"><h2>Revisão</h2><span className="hb-nav"><NavMes mes={mes} mudar={setMes} /></span></div></header>
        <div className="tela-lista in-corpo">
          {chave}
          <div className="rv-corpo" key={forma}>
            <section aria-label="Objetivos">
              <h3>Objetivos</h3>
              <Numero v={taxa(mes).v!} antes={antes((m) => taxa(m).v)} mes={mes} pontos nota={relatorio ? `${cumpridos} de ${os.length} cumpridos · ` : 'progresso médio · '} />
              <div className="rv-par"><Colunas de={taxa} max={1} texto={pct} mes={mes} ir={setMes} rotulo="Média dos objetivos por mês" />{relatorio ? listaObjs : <ul className="rv-lin"><Prazo nome="Cumpridos" c={[cumpridos, os.length]} /></ul>}</div>
            </section>
            <section aria-label="Tarefas">
              <h3>Tarefas concluídas</h3>
              <Numero v={t.feitas} antes={antes((m) => TAREFAS[m]!.feitas)} mes={mes} />
              <div className="rv-par"><Colunas de={feitas} texto={String} mes={mes} ir={setMes} rotulo="Tarefas concluídas por mês" /><ul className="rv-lin"><Prazo nome="Prazo cumprido" c={t.prazo} /><Prazo nome="Data alvo cumprida" c={t.alvo} /></ul></div>
            </section>
            <section aria-label="Hábitos">
              <h3>Hábitos</h3>
              <Numero v={mediaHab(mes) ?? 0} antes={antes(mediaHab)} mes={mes} pontos nota="média das metas · " />
              <ul className="mn-lista">{habs.map((h) => <LinhaHabito key={h.i.id} h={h} mes={mes} ir={setMes} aberto={foco === h.i.id} abrir={() => focar(foco === h.i.id ? null : h.i.id)} />)}</ul>
            </section>
            <section aria-label="Tempo por área">
              <h3>Tempo por área</h3>
              <Numero v={Object.values(horas).reduce((s, x) => s + x, 0)} antes={ant && Object.values(ant).reduce((s, x) => s + x, 0)} mes={mes} nota="horas em tarefas concluídas · " />
              <ul className="rv-lin rv-tempo">{areas.map((a) => <li key={a.id} style={tom({ area: a.id })}><span><IcArea a={a} tam={15} />{a.nome}</span><Trilho v={horas[a.id]! / maxH} esp={mes && ant ? ant[a.id]! / maxH : undefined} rotulo={`${horas[a.id]} horas`} dica={ant && <><Par a={nomeMes(mes)} b={`${horas[a.id]} h`} tom="feito" /><Par a={nomeMes(mes - 1)} b={`${ant[a.id]} h`} tom={mes ? 'risco' : undefined} /></>} /><span className="rv-v"><b>{horas[a.id]} h</b></span></li>)}</ul>
              {!!mes && ant && !celular && <small className="rv-nota">O risco é {nomeMes(mes - 1).toLowerCase()}.</small>}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
