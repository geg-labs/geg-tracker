/* Mês, rodada 3: Progresso, Registrar, Análise e Mês seguinte. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Abas, Botao } from '@geg-labs/react';
import { IcArea, Painel } from '../../src/tela/controles';
import { Ic, type NomeIconeApp } from '../../src/tela/icones';
import { janelaMes, progressoItem, progressoObjetivo, ritmoObjetivo, type Situacao } from '../../src/tela/mes/ritmo';
import { GlifoStatus } from '../../src/tela/status';
import { comLog, continuar, DEZEMBRO, JANEIRO, porPrio, type Item, type Obj } from './dados';
import { curva, fmt, media, pct } from './contas';
import { AnelItem, areaDe, Calendario, Chev, conta, Gat, NOME, Quanto, Regua, statusItem, Trilho, useTom, type Barra, type Forma } from './pecas';
import { Lista, NovoObjetivo } from './lista';
import { Analise } from './analise';
import './mes.css';

/* ------------------------------------------------------------------ topo de Progresso */
function Resumo({ objs, forma }: { objs: Obj[]; forma: Forma }) {
  const { dia, dias } = janelaMes();
  const m = dia / dias, v = media(objs.map(progressoObjetivo));
  const O = <span><b>{pct(v)}</b> dos objetivos</span>, M = <span><b>{pct(m)}</b> do mês</span>;
  if (forma === 'texto') return <div className="mn-res" data-f="texto">{O}{M}</div>;
  if (forma === 'linha')
    return <div className="mn-res" data-f="linha"><div>{O}{M}</div><Trilho v={v} esp={m} rotulo={`${pct(v)} dos objetivos, ${pct(m)} do mês`} /></div>;
  if (forma === 'anel') {
    const r = 19, c = 2 * Math.PI * r, a = m * 2 * Math.PI - Math.PI / 2;
    const p = (k: number) => `${23 + Math.cos(a) * k} ${23 + Math.sin(a) * k}`;
    return (
      <div className="mn-res" data-f="anel">
        <svg viewBox="0 0 46 46" width="46" height="46" aria-hidden="true"><circle cx="23" cy="23" r={r} className="mn-r0" /><circle cx="23" cy="23" r={r} className="mn-r1" strokeDasharray={`${v * c} ${c}`} transform="rotate(-90 23 23)" /><path d={`M${p(14.5)}L${p(23)}`} className="mn-r2" /></svg>
        <div>{O}{M}</div>
      </div>
    );
  }
  const ys = curva(objs), W = 132, H = 40, X = (k: number) => (k / (dias - 1)) * W, Y = (q: number) => 3 + (1 - q) * (H - 6);
  const l = (de: number, ate: number) => ys.slice(de, ate).map((q, k) => `${k ? 'L' : 'M'}${X(de + k)} ${Y(q)}`).join('');
  return (
    <div className="mn-res" data-f="curva">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true"><path d={`M0 ${Y(0)}L${W} ${Y(1)}`} className="mn-ideal" /><path d={l(dia - 1, dias)} className="mn-prev" /><path d={l(0, dia)} className="mn-real" /><circle cx={X(dia - 1)} cy={Y(ys[dia - 1]!)} r="3.500" className="mn-pto" /></svg>
      <div>{O}{M}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ Registrar */
type MudarItem = (oid: string, iid: string, f: (i: Item) => Item, aviso?: string) => void;
function LinhaRegistro({ i, o, celular, tom, item }: { i: Item; o: Obj; celular: boolean; tom: CSSProperties; item: MudarItem }) {
  const [aberta, setAberta] = useState(false);
  const { dia } = janelaMes();
  const mudar = (f: (x: Item) => Item, aviso?: string) => item(o.id, i.id, f, aviso);
  const v = progressoItem(i);
  const hoje = i.log.some(([d]) => d === dia);
  const somar = (n: number) => mudar((x) => comLog(x, [...x.log, [dia, n]]), `${i.titulo}: ${fmt(i.feito + n)} de ${fmt(i.compromisso)} ${i.unidade}`);
  const marcar = (d: number) => mudar((x) => comLog(x, x.log.some(([y]) => y === d) ? x.log.filter(([y]) => y !== d) : [...x.log, [d, 1]]));
  const nome = <><span className="mn-tit">{i.titulo}</span><small><IcArea a={areaDe(o)} tam={12} />{o.titulo}</small></>;
  const anel = <AnelItem i={i} acao />;
  return (
    <li style={tom}>
      <div className="mn-reg" data-tipo={i.tipo} data-ok={v >= 1 ? '' : undefined}>
        {i.subs ? <button type="button" className="mn-seta" aria-expanded={aberta} aria-label={`Subtarefas de ${i.titulo}`} onClick={() => setAberta(!aberta)}><Chev /></button> : <span />}
        {i.tipo === 'tarefa' ? (
          i.subs ? <span className="mn-ctl"><GlifoStatus s={statusItem(i)} tam={18} /></span>
            : <button type="button" className="mn-ctl" aria-pressed={v >= 1} aria-label={`Concluir ${i.titulo}`} onClick={() => mudar((x) => comLog(x, x.feito ? [] : [[dia, 1]]))}><GlifoStatus s={statusItem(i)} tam={18} /></button>
        ) : i.tipo === 'habito' ? <button type="button" className="mn-ctl" aria-pressed={hoje} aria-label={`${i.titulo} hoje`} title={hoje ? 'Desmarcar hoje' : 'Marcar hoje'} onClick={() => marcar(dia)}>{anel}</button>
          : i.passo ? <button type="button" className="mn-ctl" aria-label={`Mais ${i.passo} em ${i.titulo}`} title={`Mais ${i.passo}`} onClick={() => somar(i.passo!)}>{anel}</button>
          : (
            <Painel rotulo={`Registrar ${i.titulo}`} titulo={i.titulo} largura={240} alinhar="esquerda" folha={celular} gatilho={<Gat className="mn-ctl" aria-label={`Registrar ${i.titulo}`} title="Registrar">{anel}</Gat>}>
              {(fechar) => <Quanto i={i} registrar={somar} fechar={fechar} />}
            </Painel>
          )}
        {i.tipo === 'habito' && celular
          ? <Painel rotulo={`Dias de ${i.titulo}`} titulo={i.titulo} folha gatilho={<Gat className="mn-nome mn-abre">{nome}</Gat>}>{() => <Calendario i={i} tom={tom} marcar={marcar} />}</Painel>
          : <span className="mn-nome">{nome}</span>}
        {i.tipo === 'habito' ? <Regua i={i} marcar={celular ? undefined : marcar} /> : conta(i) ? <Trilho v={v} rotulo={conta(i)} /> : <span className="mn-sem" />}
        <span className="mn-conta" key={i.feito}>{conta(i)}</span>
      </div>
      {aberta && (
        <ul className="mn-subs">
          {i.subs!.map((s, n) => (
            <li key={s.titulo}><button type="button" className="mn-ctl" aria-pressed={s.dia != null} aria-label={`Concluir ${s.titulo}`} onClick={() => mudar((x) => { const subs = x.subs!.map((y, k) => (k === n ? { ...y, dia: y.dia == null ? dia : null } : y)); return { ...comLog(x, subs.flatMap((y) => (y.dia == null ? [] : [[y.dia, 1] as [number, number]]))), subs }; })}><GlifoStatus s={s.dia != null ? 'done' : 'todo'} /></button><span data-ok={s.dia != null ? '' : undefined}>{s.titulo}</span></li>
          ))}
        </ul>
      )}
    </li>
  );
}
function Registrar({ objs, celular, item }: { objs: Obj[]; celular: boolean; item: MudarItem }) {
  const tom = useTom();
  // Quem cumpriu desce para o fim só na próxima vez que a aba abrir: marcar não faz a linha pular.
  const [prontos] = useState(() => new Set(objs.flatMap((o) => o.itens.filter((i) => progressoItem(i) >= 1).map((i) => i.id))));
  const [ver, setVer] = useState(false);
  const todos = objs.flatMap((o) => o.itens.map((i) => ({ o, i })));
  const feitos = todos.filter(({ i }) => prontos.has(i.id));
  const lista = (xs: typeof todos, rotulo: string) => <ul className="mn-lista" aria-label={rotulo}>{xs.map(({ o, i }) => <LinhaRegistro key={i.id} o={o} i={i} celular={celular} tom={tom(o)} item={item} />)}</ul>;
  return (
    <>
      {lista(todos.filter(({ i }) => !prontos.has(i.id)), 'Itens para registrar')}
      {feitos.length > 0 && <button type="button" className="mn-cumpridos" aria-expanded={ver} onClick={() => setVer(!ver)}><Chev />Cumpridos <small>{feitos.length}</small></button>}
      {ver && lista(feitos, 'Itens cumpridos')}
    </>
  );
}

/* ------------------------------------------------------------------ a tela */
type Parte = 'progresso' | 'registrar' | 'analise' | 'seguinte';
const PARTES: [Parte, string, NomeIconeApp][] = [['progresso', 'Progresso', 'alvo'], ['registrar', 'Registrar', 'check'], ['analise', 'Análise', 'chart'], ['seguinte', 'Mês seguinte', 'seta']];
export function MesNovo({ larg, barra, forma }: { larg: 'celular' | 'desktop'; barra: Barra; forma: Forma }) {
  const celular = larg === 'celular';
  const tom = useTom();
  const [parte, setParte] = useState<Parte>('progresso');
  const [editando, setEditando] = useState(false);
  const [objs, setObjs] = useState(DEZEMBRO);
  const [jan, setJan] = useState(JANEIRO);
  const [so, setSo] = useState<Situacao | null>(null);
  const [novos, setNovos] = useState<Set<string>>(() => new Set());
  const [aviso, setAviso] = useState<{ txt: string; antes: Obj[]; n: number } | null>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  useEffect(() => setAncora(raiz.current?.closest<HTMLElement>('.moldura') ?? null), []);
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(null), 5000); return () => clearTimeout(t); }, [aviso]);
  const item: MudarItem = (oid, iid, f, txt) => {
    if (txt) setAviso((a) => ({ txt, antes: objs, n: (a?.n ?? 0) + 1 }));
    setObjs((xs) => xs.map((o) => (o.id === oid ? { ...o, itens: o.itens.map((i) => (i.id === iid ? f(i) : i)) } : o)));
  };
  /** Trocar de parte arruma a lista: ordem por prioridade e sem nada em branco. */
  const arrumar = () => { const f = (xs: Obj[]) => porPrio(xs.filter((o) => o.titulo.trim())); setObjs(f); setJan(f); setNovos(new Set()); setSo(null); setAviso(null); };
  const criar = (por: typeof setObjs) => (o: Obj) => { setSo(null); por((x) => [...x, o]); setNovos((s) => new Set(s).add(o.id)); };
  const j = janelaMes();
  const com = objs.map((o) => ({ o, sit: ritmoObjetivo(o, j).situacao }));
  const sits = (['abaixo', 'no-ritmo', 'cumprido', 'sem-previsao'] as const).map((s) => ({ s, n: com.filter((x) => x.sit === s).length })).filter((x) => x.n);
  const filtro = so && sits.some((x) => x.s === so) ? so : null;
  const restam = objs.filter((o) => progressoObjetivo(o) < 1 && !jan.some((x) => x.continua === o.titulo));
  const rotulo = ([v, nome, ic]: (typeof PARTES)[number]) => {
    const n = v === 'seguinte' && jan.length;
    return (celular
      ? <span className="in-aba"><Ic nome={ic} tamanho={18} />{n ? <small>{n}</small> : null}<span className="geg-oculto">{nome}</span></span>
      : <span className="in-aba">{nome}{n ? <span className="seletor-n">{n}</span> : null}</span>) as unknown as string;
  };
  return (
    <div ref={raiz} className="tela in mn" data-larg={larg}>
      <div className="tela-princ">
        <header className="in-topo">
          <div className="mn-titulo">
            <h2>{editando ? 'Editar dezembro' : parte === 'seguinte' ? 'Janeiro de 2027' : 'Dezembro de 2026'}</h2>
            {editando ? <Botao tamanho="pequeno" aoPressionar={() => { arrumar(); setEditando(false); }}>Pronto</Botao>
              : parte === 'progresso' && <button type="button" className="in-txt" onClick={() => { arrumar(); setEditando(true); }}>Editar</button>}
          </div>
          {editando ? <p className="mn-aviso">O mês já começou: se você mudar uma meta, vale a nova, e a antiga fica guardada.</p>
            : <Abas rotulo="Partes do mês" valor={parte} aoMudar={(v) => { arrumar(); setParte(v as Parte); }} abas={PARTES.map((x) => ({ valor: x[0], rotulo: rotulo(x) }))} />}
        </header>
        <div className="tela-lista in-corpo" key={editando ? 'ed' : parte}>
          {celular && !editando && (parte === 'registrar' || parte === 'analise') && <h3 className="in-nome">{PARTES.find((x) => x[0] === parte)![1]}</h3>}
          {parte === 'progresso' && (
            <>
              {!editando && (
                <div className="mn-topo" data-f={forma}>
                  <Resumo objs={objs} forma={forma} />
                  <div className="mn-filtros" role="group" aria-label="Filtrar por situação">
                    {sits.map(({ s, n }) => <button key={s} type="button" aria-pressed={filtro === s} onClick={() => setSo(filtro === s ? null : s)}><i className="mn-ponto" data-sit={s} />{NOME[s]} <small>{n}</small></button>)}
                  </div>
                </div>
              )}
              <Lista key={editando ? 'e' : 'v'} rotulo="Objetivos de dezembro" modo={editando ? 'editar' : 'ver'} objs={com.filter((x) => !filtro || x.sit === filtro).map((x) => x.o)} por={setObjs} barra={barra} celular={celular} novos={novos} />
              <NovoObjetivo criar={criar(setObjs)} celular={celular} />
              {!editando && <p className="mn-legenda"><span className="mn-trilho">{barra === 'linha' ? <em style={{ left: '50%' }} /> : <u style={{ left: 0, width: '100%' }} />}</span>{barra === 'linha' ? 'onde você devia estar hoje' : 'o que já devia estar feito'}</p>}
            </>
          )}
          {parte === 'registrar' && <Registrar objs={objs} celular={celular} item={item} />}
          {parte === 'analise' && <Analise objs={objs} celular={celular} />}
          {parte === 'seguinte' && (
            <>
              <Lista rotulo="Objetivos de janeiro" modo="plano" objs={jan} por={setJan} celular={celular} novos={novos} />
              <NovoObjetivo criar={criar(setJan)} celular={celular} />
              {restam.length > 0 && (
                <section className="in-sec mn-cont" aria-label="Continuar de dezembro">
                  <header><h3>Continuar de dezembro <small>{restam.length}</small></h3></header>
                  <ul className="mn-lista">
                    {restam.map((o) => (
                      <li key={o.id} style={tom(o)}><div className="mn-ln"><span /><IcArea a={areaDe(o)} tam={17} /><span className="mn-tit">{o.titulo}</span><span className="mn-qtd">{pct(progressoObjetivo(o))} feito</span><span className="mn-pct"><button type="button" className="in-txt" aria-label={`Continuar ${o.titulo} em janeiro`} onClick={() => setJan((x) => [...x, continuar(o)])}>Continuar</button></span></div></li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>
      </div>
      {aviso && ancora && createPortal(
        <div key={aviso.n} className="aviso-acao" role="status"><span>{aviso.txt}</span><Botao variante="fantasma" tamanho="pequeno" aoPressionar={() => { setObjs(aviso.antes); setAviso(null); }}>Desfazer</Botao></div>, ancora)}
    </div>
  );
}
