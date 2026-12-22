/* Mês, rodada 2: abas como as do Início (Progresso, Registrar, janeiro), linhas como as de Tarefas. A régua de dias do
topo é a mesma peça que marca os hábitos em Registrar. */
import { useEffect, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Abas, Botao, Icone, Segmentado, useGeg } from '@geg-labs/react';
import { tonsDaArea } from '../../src/tela/areas';
import { IcArea, Op, Painel } from '../../src/tela/controles';
import { AREAS, areaPorId, SEM_AREA } from '../../src/tela/dados';
import { janelaMes, progressoItem, progressoObjetivo, ritmoItem, ritmoObjetivo, type Situacao } from '../../src/tela/mes/ritmo';
import { IndicadorPrio, SeletorPrio } from '../../src/tela/prioridade';
import { GlifoStatus } from '../../src/tela/status';
import { DIAS, HOJE, INICIO_SEMANA } from '../../src/tela/visoes';
import { continuar, DEZEMBRO, id, JANEIRO, type Item, type Obj } from './dados';
import './mes-novo.css';

export type Barra = 'situacao' | 'cobrinha' | 'listrado';
export type HabNoMes = 'dias' | 'hoje';

const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const pct = (x: number) => `${Math.round(x * 100)}%`;
const areaDe = (o: Obj) => areaPorId(o.area) ?? SEM_AREA;
const conta = (i: Item) => (i.compromisso === 1 && i.tipo === 'tarefa' ? '' : `${fmt(i.feito)} de ${fmt(i.compromisso)} ${i.unidade ?? ''}`.trim());
/** Quanto do item já devia estar feito hoje. Tarefa não tem ritmo: vale o que está feito. */
const esperado = (i: Item) => (i.tipo === 'tarefa' ? progressoItem(i) : janelaMes().dia / janelaMes().dias);
const media = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);
const NOME: Record<Situacao, string> = { abaixo: 'Abaixo', 'no-ritmo': 'No ritmo', cumprido: 'Cumpridos', 'sem-previsao': 'Sem ritmo' };

function useCor() {
  const { modo, tema } = useGeg();
  return (o: Obj) => tonsDaArea(areaDe(o).cor, modo, tema.cores.superficie).forte;
}

/* ------------------------------------------------------------------ peças */
/** Botão que abre um Painel do app. */
const Gat = ({ aoPressionar, ...r }: ComponentProps<'button'> & { aoPressionar?: () => void }) => <button type="button" {...r} onClick={aoPressionar} />;

function Trilho({ v, esp, cor, sit, barra, rotulo }: { v: number; esp: number; cor: string; sit: Situacao; barra: Barra; rotulo: string }) {
  const falta = Math.max(0, esp - v);
  return (
    <span className="mn-trilho" data-barra={barra} data-sit={sit} role="img" aria-label={rotulo} style={{ '--cor': cor } as CSSProperties}>
      <i style={{ width: pct(v) }} />
      {barra === 'listrado' && falta > 0.01 && <u style={{ left: pct(v), width: pct(falta) }} />}
      {barra === 'cobrinha' && sit !== 'cumprido' && sit !== 'sem-previsao' && (
        <svg viewBox="0 0 8 20" style={{ left: pct(esp) }}><path d="M4 1c3.500 3-3.500 6 0 9s-3.500 6 0 9" /></svg>
      )}
    </span>
  );
}

/** Os dias do mês: feitos, hoje e os que vêm. Com `marcar`, cada dia até hoje é um botão. */
function Regua({ feitos, marcar, nome, cor }: { feitos: (d: number) => boolean; marcar?: (d: number) => void; nome?: string; cor?: string }) {
  const { dia, dias } = janelaMes();
  const xs = Array.from({ length: dias }, (_, i) => i + 1);
  const dow = (d: number) => new Date(HOJE.getFullYear(), HOJE.getMonth(), d).getDay();
  return (
    <span className="mn-regua" style={cor ? ({ '--cor': cor } as CSSProperties) : undefined} role={marcar ? 'group' : undefined} aria-label={marcar ? `Dias de ${nome}` : undefined} aria-hidden={marcar ? undefined : true}>
      {xs.map((d) => {
        const p = { 'data-ok': feitos(d) ? '' : undefined, 'data-hoje': d === dia ? '' : undefined, 'data-vem': d > dia ? '' : undefined, 'data-semana': d > 1 && dow(d) === INICIO_SEMANA ? '' : undefined };
        return marcar && d <= dia
          ? <button key={d} type="button" {...p} aria-pressed={feitos(d)} aria-label={`${nome}, ${DIAS[dow(d)]} ${d}`} title={`${DIAS[dow(d)]}, ${d}`} onClick={() => marcar(d)}><i /></button>
          : <span key={d} {...p}><i /></span>;
      })}
    </span>
  );
}

/** O mês como calendário, para marcar com o dedo. */
function Calendario({ i, cor, marcar }: { i: Item; cor: string; marcar: (d: number) => void }) {
  const { dia, dias } = janelaMes();
  const vazio = (new Date(HOJE.getFullYear(), HOJE.getMonth(), 1).getDay() - INICIO_SEMANA + 7) % 7;
  return (
    <div className="mn-cal" style={{ '--cor': cor } as CSSProperties}>
      {[0, 1, 2, 3, 4, 5, 6].map((n) => <small key={n}>{DIAS[(n + INICIO_SEMANA) % 7]!.slice(0, 1).toUpperCase()}</small>)}
      {Array.from({ length: vazio }, (_, n) => <span key={`v${n}`} />)}
      {Array.from({ length: dias }, (_, n) => n + 1).map((d) => (
        <button key={d} type="button" disabled={d > dia} aria-pressed={!!i.dias?.includes(d)} data-hoje={d === dia ? '' : undefined} onClick={() => marcar(d)}>{d}</button>
      ))}
    </div>
  );
}

/** Quanto registrar agora: aceita vírgula. */
function Quanto({ i, registrar, fechar }: { i: Item; registrar: (n: number) => void; fechar: () => void }) {
  const [t, setT] = useState('');
  const n = Number(t.replace(',', '.')) || 0;
  const enviar = () => { if (n > 0) { registrar(n); fechar(); } };
  return (
    <form className="mn-quanto" onSubmit={(e) => { e.preventDefault(); enviar(); }}>
      <label><input autoFocus inputMode="decimal" aria-label={`Quanto registrar em ${i.unidade}`} placeholder="0" value={t} onChange={(e) => /^\d*[.,]?\d*$/.test(e.target.value) && setT(e.target.value)} /><span>{i.unidade}</span></label>
      <p>{n > 0 ? `Vai para ${fmt(i.feito + n)} de ${fmt(i.compromisso)}` : `Hoje está em ${fmt(i.feito)} de ${fmt(i.compromisso)}`}</p>
      <Botao desativado={n <= 0} aoPressionar={enviar}>Registrar</Botao>
    </form>
  );
}

/* ------------------------------------------------------------------ estado */
interface Ctl {
  objs: Obj[];
  celular: boolean;
  barra: Barra;
  hab: HabNoMes;
  item: (oid: string, iid: string, f: (i: Item) => Item, aviso?: string) => void;
}
const comDias = (i: Item, d: number): Item => {
  const dias = i.dias!.includes(d) ? i.dias!.filter((x) => x !== d) : [...i.dias!, d].sort((a, b) => a - b);
  return { ...i, dias, feito: dias.length };
};

/* ------------------------------------------------------------------ Progresso */
function Topo({ objs }: { objs: Obj[] }) {
  const { dia, dias } = janelaMes();
  const feito = media(objs.map(progressoObjetivo));
  return (
    <div className="mn-numeros">
      <div><b>{pct(dia / dias)}</b><span>do mês passou</span><Regua feitos={(d) => d <= dia} /></div>
      <div><b>{pct(feito)}</b><span>dos objetivos feitos</span><span className="mn-trilho" data-barra="geral"><i style={{ width: pct(feito) }} /></span></div>
    </div>
  );
}
function LinhaItem({ i, o, c, cor }: { i: Item; o: Obj; c: Ctl; cor: string }) {
  const r = ritmoItem(i, janelaMes());
  const v = progressoItem(i);
  return (
    <li className="mn-item">
      <span className="mn-it-nome">{i.titulo}{r.situacao === 'abaixo' && <small>{r.frase.charAt(0).toLowerCase() + r.frase.slice(1)}</small>}{i.antes != null && <small>ajustado de {fmt(i.antes)} para {fmt(i.compromisso)}</small>}</span>
      {conta(i) ? <Trilho v={v} esp={esperado(i)} cor={cor} sit={r.situacao} barra={c.barra} rotulo={`${o.titulo}, ${i.titulo}: ${conta(i)}`} /> : <span />}
      <span className="mn-conta">{conta(i) || (v === 1 ? 'feita' : 'a fazer')}</span>
    </li>
  );
}
function Progresso({ c, novo }: { c: Ctl; novo: (t: string) => void }) {
  const cor = useCor();
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set());
  const [so, setSo] = useState<Situacao | null>(null);
  const j = janelaMes();
  const com = c.objs.map((o) => ({ o, sit: ritmoObjetivo(o, j).situacao }));
  const sits = (['abaixo', 'no-ritmo', 'cumprido', 'sem-previsao'] as const).map((s) => ({ s, n: com.filter((x) => x.sit === s).length })).filter((x) => x.n);
  const filtro = so && sits.some((x) => x.s === so) ? so : null;
  return (
    <>
      <Topo objs={c.objs} />
      <div className="mn-filtros" role="group" aria-label="Filtrar por situação">
        {sits.map(({ s, n }) => <button key={s} type="button" aria-pressed={filtro === s} onClick={() => setSo(filtro === s ? null : s)}><i className="mn-ponto" data-sit={s} />{NOME[s]} <small>{n}</small></button>)}
      </div>
      <ul className="mn-lista" aria-label="Objetivos de dezembro">
        {com.filter((x) => !filtro || x.sit === filtro).map(({ o, sit }) => {
          const ab = abertos.has(o.id);
          const v = progressoObjetivo(o);
          return (
            <li key={o.id} data-aberto={ab ? '' : undefined}>
              <button type="button" className="mn-ln" aria-expanded={ab} onClick={() => setAbertos((s) => { const n = new Set(s); if (!n.delete(o.id)) n.add(o.id); return n; })}>
                <Icone nome="chev" tamanho={14} />
                <IcArea a={areaDe(o)} tam={17} />
                <span className="mn-tit">{o.titulo}</span>
                <Trilho v={v} esp={media(o.itens.map((i) => Math.max(progressoItem(i), esperado(i))))} cor={cor(o)} sit={sit} barra={c.barra} rotulo={`${pct(v)}, ${NOME[sit].toLowerCase()}`} />
                <span className="mn-pct">{sit === 'cumprido' ? <Icone nome="check" tamanho={16} /> : pct(v)}</span>
              </button>
              {ab && (
                <div className="mn-dentro">
                  {o.motivacao && <p>{o.motivacao}</p>}
                  <ul>{o.itens.map((i) => <LinhaItem key={i.id} i={i} o={o} c={c} cor={cor(o)} />)}</ul>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <Novo rotulo="Novo objetivo" criar={novo} />
      {c.barra !== 'situacao' && (
        <p className="mn-legenda">
          {c.barra === 'listrado' ? <><span className="mn-trilho" data-barra="listrado"><u style={{ left: 0, width: '100%' }} /></span>o que já devia estar feito até hoje</> : <><span className="mn-trilho" data-barra="cobrinha"><svg viewBox="0 0 8 20" style={{ left: '50%' }}><path d="M4 1c3.500 3-3.500 6 0 9s-3.500 6 0 9" /></svg></span>onde você devia estar hoje</>}
        </p>
      )}
    </>
  );
}
function Novo({ rotulo, criar }: { rotulo: string; criar: (t: string) => void }) {
  const [t, setT] = useState<string | null>(null);
  if (t == null) return <button type="button" className="mn-novo" onClick={() => setT('')}><Icone nome="plus" tamanho={16} />{rotulo}</button>;
  return (
    <form className="mn-novo" onSubmit={(e) => { e.preventDefault(); if (t.trim()) criar(t.trim()); setT(null); }}>
      <Icone nome="plus" tamanho={16} />
      <input autoFocus aria-label={rotulo} placeholder={rotulo} value={t} onChange={(e) => setT(e.target.value)} onBlur={() => !t.trim() && setT(null)} onKeyDown={(e) => e.key === 'Escape' && setT(null)} />
    </form>
  );
}

/* ------------------------------------------------------------------ Registrar */
function Anel({ v, cor, children }: { v: number; cor: string; children: ReactNode }) {
  const C = 2 * Math.PI * 11;
  return (
    <span className="mn-anel" data-cheio={v >= 1 ? '' : undefined} style={{ '--cor': cor } as CSSProperties}>
      <svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="11" /><circle cx="13" cy="13" r="11" strokeDasharray={`${Math.min(v, 1) * C} ${C}`} data-v={v > 0 ? '' : undefined} /></svg>
      {children}
    </span>
  );
}
function LinhaRegistro({ i, o, c }: { i: Item; o: Obj; c: Ctl }) {
  const cor = useCor()(o);
  const [aberta, setAberta] = useState(false);
  const mudar = (f: (x: Item) => Item, aviso?: string) => c.item(o.id, i.id, f, aviso);
  const v = progressoItem(i);
  const { dia } = janelaMes();
  const hoje = !!i.dias?.includes(dia);
  const somar = (n: number) => mudar((x) => ({ ...x, feito: x.feito + n }), `${i.titulo}: mais ${fmt(n)} ${i.unidade}`);
  const marcar = (d: number) => mudar((x) => comDias(x, d));
  const nome = <><span className="mn-tit">{i.titulo}</span><small><IcArea a={areaDe(o)} tam={12} />{o.titulo}</small></>;
  const mais = <Anel v={v} cor={cor}><Icone nome="plus" tamanho={14} /></Anel>;
  return (
    <li>
      <div className="mn-reg" data-tipo={i.tipo} data-ok={v >= 1 ? '' : undefined}>
        {i.subs ? <button type="button" className="mn-seta" aria-expanded={aberta} aria-label={`Subtarefas de ${i.titulo}`} onClick={() => setAberta(!aberta)}><Icone nome="chev" tamanho={14} /></button> : <span />}
        {i.tipo === 'tarefa' ? (
          i.subs ? <span className="mn-ctl"><GlifoStatus s={v >= 1 ? 'done' : v > 0 ? 'doing' : 'todo'} tam={18} /></span>
            : <button type="button" className="mn-ctl" aria-pressed={v >= 1} aria-label={`Concluir ${i.titulo}`} onClick={() => mudar((x) => ({ ...x, feito: x.feito ? 0 : 1 }))}><GlifoStatus s={v >= 1 ? 'done' : 'todo'} tam={18} /></button>
        ) : i.tipo === 'habito' ? (
          <button type="button" className="mn-ctl" aria-pressed={hoje} aria-label={`${i.titulo} hoje`} title={hoje ? 'Feito hoje' : 'Marcar hoje'} onClick={() => marcar(dia)}>
            <span className="mn-hoje" data-ok={hoje ? '' : undefined} style={{ '--cor': cor } as CSSProperties}><Icone nome="check" tamanho={14} /></span>
          </button>
        ) : i.passo ? (
          <button type="button" className="mn-ctl" aria-label={`Mais ${i.passo} em ${i.titulo}`} title={`Mais ${i.passo}`} onClick={() => somar(i.passo!)}>{mais}</button>
        ) : (
          <Painel rotulo={`Registrar ${i.titulo}`} titulo={i.titulo} largura={240} alinhar="esquerda" folha={c.celular} gatilho={<Gat className="mn-ctl" aria-label={`Registrar ${i.titulo}`} title="Registrar">{mais}</Gat>}>
            {(fechar) => <Quanto i={i} registrar={somar} fechar={fechar} />}
          </Painel>
        )}
        {i.tipo === 'habito' && c.celular && c.hab === 'dias' ? (
          <Painel rotulo={`Dias de ${i.titulo}`} titulo={i.titulo} folha gatilho={<Gat className="mn-nome mn-abre">{nome}</Gat>}>{() => <Calendario i={i} cor={cor} marcar={marcar} />}</Painel>
        ) : <span className="mn-nome">{nome}</span>}
        {i.tipo === 'habito' && c.hab === 'dias'
          ? <Regua feitos={(d) => !!i.dias!.includes(d)} marcar={c.celular ? undefined : marcar} nome={i.titulo} cor={cor} />
          : conta(i) ? <Trilho v={v} esp={0} cor={cor} sit="sem-previsao" barra="listrado" rotulo={conta(i)} /> : <span className="mn-sem" />}
        <span className="mn-conta" key={i.feito}>{conta(i)}</span>
      </div>
      {aberta && (
        <ul className="mn-subs">
          {i.subs!.map((s, n) => (
            <li key={s.titulo}><button type="button" className="mn-ctl" aria-pressed={s.ok} aria-label={`Concluir ${s.titulo}`} onClick={() => mudar((x) => { const subs = x.subs!.map((y, m) => (m === n ? { ...y, ok: !y.ok } : y)); return { ...x, subs, feito: subs.filter((y) => y.ok).length }; })}><GlifoStatus s={s.ok ? 'done' : 'todo'} /></button><span data-ok={s.ok ? '' : undefined}>{s.titulo}</span></li>
          ))}
        </ul>
      )}
    </li>
  );
}
function Registrar({ c }: { c: Ctl }) {
  // Quem cumpriu desce para o fim só na próxima vez que a aba abrir: marcar não faz a linha pular.
  const [prontos] = useState(() => new Set(c.objs.flatMap((o) => o.itens.filter((i) => progressoItem(i) >= 1).map((i) => i.id))));
  const [ver, setVer] = useState(false);
  const todos = c.objs.flatMap((o) => o.itens.map((i) => ({ o, i })));
  const faltam = todos.filter(({ i }) => !prontos.has(i.id));
  const feitos = todos.filter(({ i }) => prontos.has(i.id));
  const { dia, dias } = janelaMes();
  const lista = (xs: typeof todos, rotulo: string) => <ul className="mn-lista" aria-label={rotulo}>{xs.map(({ o, i }) => <LinhaRegistro key={i.id} o={o} i={i} c={c} />)}</ul>;
  return (
    <>
      {!c.celular && c.hab === 'dias' && (
        <div className="mn-reg mn-escala" aria-hidden="true"><span /><span /><span /><span className="mn-regua">{Array.from({ length: dias }, (_, n) => n + 1).map((d) => {
          const w = new Date(HOJE.getFullYear(), HOJE.getMonth(), d).getDay() === INICIO_SEMANA;
          return <span key={d} data-semana={d > 1 && w ? '' : undefined} data-hoje={d === dia ? '' : undefined}>{d === 1 || w || d === dia ? d : ''}</span>;
        })}</span><span /></div>
      )}
      {lista(faltam, 'Itens para registrar')}
      {feitos.length > 0 && <button type="button" className="mn-cumpridos" aria-expanded={ver} onClick={() => setVer(!ver)}><Icone nome="chev" tamanho={14} />Cumpridos <small>{feitos.length}</small></button>}
      {ver && lista(feitos, 'Itens cumpridos')}
    </>
  );
}

/* ------------------------------------------------------------------ Janeiro */
function Janeiro({ dez, jan, setJan }: { dez: Obj[]; jan: Obj[]; setJan: (f: (x: Obj[]) => Obj[]) => void }) {
  const restam = dez.filter((o) => progressoObjetivo(o) < 1 && !jan.some((x) => x.continua === o.titulo));
  const combinado = (i: Item) => (i.tipo === 'tarefa' ? (i.compromisso > 1 ? `${i.compromisso} partes` : '') : `${fmt(i.compromisso)} ${i.unidade}`);
  return (
    <>
      <section className="in-sec" aria-label="Rascunho de janeiro">
        <header><h3>Rascunho</h3><span className="mn-dica">Começa a valer em 1º de janeiro</span></header>
        <ul className="mn-lista">
          {jan.map((o) => (
            <li key={o.id} className="mn-rasc">
              <IcArea a={areaDe(o)} tam={17} />
              <div><span className="mn-tit">{o.titulo}</span><small>{o.continua && 'Continua · '}{o.itens.map((i) => [i.titulo, combinado(i)].filter(Boolean).join(', ')).join(' · ') || 'Sem itens ainda'}</small></div>
              {o.prio != null ? <IndicadorPrio p={o.prio} /> : <span />}
              <button type="button" className="in-mais" aria-label={`Tirar ${o.titulo} do rascunho`} title="Tirar do rascunho" onClick={() => setJan((x) => x.filter((y) => y.id !== o.id))}><Icone nome="x" tamanho={15} /></button>
            </li>
          ))}
        </ul>
        <Novo rotulo="Novo objetivo" criar={(titulo) => setJan((x) => [...x, { id: id(), titulo, area: '', prio: null, itens: [] }])} />
      </section>
      {restam.length > 0 && (
        <section className="in-sec" aria-label="Continuar de dezembro">
          <header><h3>Continuar de dezembro <small>{restam.length}</small></h3></header>
          <ul className="mn-lista">
            {restam.map((o) => (
              <li key={o.id} className="mn-rasc">
                <IcArea a={areaDe(o)} tam={17} />
                <div><span className="mn-tit">{o.titulo}</span><small>{pct(progressoObjetivo(o))} feito</small></div>
                {o.prio != null ? <IndicadorPrio p={o.prio} /> : <span />}
                <button type="button" className="in-mais" aria-label={`Continuar ${o.titulo} em janeiro`} title="Levar o que falta" onClick={() => setJan((x) => [...x, continuar(o)])}><Icone nome="plus" tamanho={16} /></button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ Editar */
function NovoItem({ criar }: { criar: (i: Item) => void }) {
  const [ab, setAb] = useState(false);
  const [t, setT] = useState('');
  const [tipo, setTipo] = useState<Item['tipo']>('tarefa');
  const [q, setQ] = useState('10');
  const [un, setUn] = useState('');
  if (!ab) return <button type="button" className="in-txt mn-additem" onClick={() => setAb(true)}>Adicionar item</button>;
  return (
    <form className="mn-form" onSubmit={(e) => { e.preventDefault(); if (!t.trim()) return; criar({ id: id(), titulo: t.trim(), tipo, feito: 0, compromisso: tipo === 'tarefa' ? 1 : Number(q) || 1, unidade: tipo === 'habito' ? 'dias' : tipo === 'quantidade' ? un || 'vezes' : undefined, dias: tipo === 'habito' ? [] : undefined, passo: tipo === 'quantidade' && !un ? 1 : undefined }); setAb(false); setT(''); }}>
      <input autoFocus aria-label="Nome do item" placeholder="Nome do item" value={t} onChange={(e) => setT(e.target.value)} />
      <Segmentado rotulo="Tipo" valor={tipo} aoMudar={(x) => setTipo(x as Item['tipo'])} opcoes={[{ valor: 'tarefa', rotulo: 'Tarefa' }, { valor: 'quantidade', rotulo: 'Quantidade' }, { valor: 'habito', rotulo: 'Hábito' }]} />
      {tipo !== 'tarefa' && <label><input inputMode="numeric" aria-label="Quanto no mês" value={q} onChange={(e) => setQ(e.target.value.replace(/\D/g, ''))} />{tipo === 'habito' ? 'dias no mês' : <input aria-label="Unidade" placeholder="aulas, km…" value={un} onChange={(e) => setUn(e.target.value)} />}</label>}
      <span><button type="submit" className="in-txt">Adicionar</button><button type="button" className="in-txt" onClick={() => setAb(false)}>Cancelar</button></span>
    </form>
  );
}
function Editar({ celular, objs, setObjs, foco }: { celular: boolean; objs: Obj[]; setObjs: (f: (x: Obj[]) => Obj[]) => void; foco: string | null }) {
  const focou = useRef(false);
  const [de] = useState(() => new Map(objs.flatMap((o) => o.itens.map((i) => [i.id, i.antes ?? i.compromisso]))));
  const mudarO = (oid: string, f: (o: Obj) => Obj) => setObjs((xs) => xs.map((o) => (o.id === oid ? f(o) : o)));
  return (
    <>
      <p className="mn-aviso">O mês já começou. Se você mudar uma meta, vale a nova, e a antiga fica guardada para a revisão.</p>
      {objs.map((o) => (
        <section key={o.id} className="mn-ed" aria-label={o.titulo}>
          <Painel rotulo={`Área de ${o.titulo}`} titulo="Área" largura={200} alinhar="esquerda" folha={celular} gatilho={<Gat className="mn-ed-area" aria-label={`Área: ${areaDe(o).nome}`} title="Trocar a área"><IcArea a={areaDe(o)} tam={17} /></Gat>}>
            {(fechar) => AREAS.map((a) => <Op key={a.id} inicio={<IcArea a={a} />} rotulo={a.nome} radio marcado={a.id === o.area} aoPressionar={() => { mudarO(o.id, (x) => ({ ...x, area: a.id })); fechar(); }} />)}
          </Painel>
          <div>
            <span className="mn-ed-prio"><SeletorPrio valor={o.prio} titulo={o.titulo} aoMudar={(p) => mudarO(o.id, (x) => ({ ...x, prio: p }))} /></span>
            <input className="mn-ed-tit" aria-label="Título do objetivo" ref={(el) => { if (el && o.id === foco && !focou.current) { focou.current = true; el.focus(); el.scrollIntoView({ block: 'center' }); } }} value={o.titulo} onChange={(e) => mudarO(o.id, (x) => ({ ...x, titulo: e.target.value }))} />
            <input className="mn-ed-mot" aria-label={`Motivação de ${o.titulo}`} placeholder="Por que isso importa?" value={o.motivacao ?? ''} onChange={(e) => mudarO(o.id, (x) => ({ ...x, motivacao: e.target.value }))} />
            <ul>
              {o.itens.map((i) => {
                const antes = de.get(i.id);
                const mudou = antes != null && antes !== i.compromisso;
                const por = (n: number) => mudarO(o.id, (x) => ({ ...x, itens: x.itens.map((y) => (y.id === i.id ? { ...y, compromisso: n, antes: antes != null && n !== antes ? antes : undefined } : y)) }));
                return (
                  <li key={i.id}>
                    <span>{i.titulo}{mudou && <small>era {fmt(antes)} <button type="button" className="in-txt" onClick={() => por(antes)}>Voltar</button></small>}</span>
                    {i.tipo !== 'tarefa' && <label><input inputMode="numeric" aria-label={`Meta de ${i.titulo}`} value={i.compromisso || ''} onFocus={(e) => e.target.select()} onChange={(e) => por(Number(e.target.value.replace(/\D/g, '')))} />{i.unidade}</label>}
                    <button type="button" className="in-mais" aria-label={`Tirar ${i.titulo}`} title="Tirar do objetivo" onClick={() => mudarO(o.id, (x) => ({ ...x, itens: x.itens.filter((y) => y.id !== i.id) }))}><Icone nome="x" tamanho={14} /></button>
                  </li>
                );
              })}
            </ul>
            <NovoItem criar={(i) => mudarO(o.id, (x) => ({ ...x, itens: [...x.itens, i] }))} />
          </div>
        </section>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ a tela */
type Parte = 'progresso' | 'registrar' | 'janeiro';
export function MesNovo({ larg, barra, hab }: { larg: 'celular' | 'desktop'; barra: Barra; hab: HabNoMes }) {
  const celular = larg === 'celular';
  const [parte, setParte] = useState<Parte>('progresso');
  const [editando, setEditando] = useState<{ foco: string | null } | null>(null);
  const [objs, setObjs] = useState(DEZEMBRO);
  const [jan, setJan] = useState(JANEIRO);
  const [aviso, setAviso] = useState<{ txt: string; antes: Obj[]; n: number } | null>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  useEffect(() => setAncora(raiz.current?.closest<HTMLElement>('.moldura') ?? null), []);
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(null), 5000); return () => clearTimeout(t); }, [aviso]);
  const c: Ctl = {
    objs, celular, barra, hab,
    item: (oid, iid, f, txt) => {
      if (txt) setAviso((a) => ({ txt, antes: objs, n: (a?.n ?? 0) + 1 }));
      setObjs((xs) => xs.map((o) => (o.id === oid ? { ...o, itens: o.itens.map((i) => (i.id === iid ? f(i) : i)) } : o)));
    },
  };
  const abas = [
    { valor: 'progresso', rotulo: 'Progresso' },
    { valor: 'registrar', rotulo: 'Registrar' },
    { valor: 'janeiro', rotulo: (<span className="in-aba">Janeiro{jan.length > 0 && <span className="seletor-n">{jan.length}</span>}</span>) as unknown as string },
  ];
  return (
    <div ref={raiz} className="tela in mn" data-larg={larg}>
      <div className="tela-princ">
        <header className="in-topo">
          <h2>{editando ? 'Editar dezembro' : 'Dezembro de 2026'}</h2>
          {editando ? <div className="mn-abas mn-abas--ed"><Botao tamanho="pequeno" aoPressionar={() => { setObjs((xs) => xs.filter((o) => o.titulo.trim())); setEditando(null); }}>Pronto</Botao></div> : (
            <div className="mn-abas">
              <Abas rotulo="Partes do mês" valor={parte} aoMudar={(v) => setParte(v as Parte)} abas={abas} />
              {parte !== 'janeiro' && <button type="button" className="in-txt" onClick={() => setEditando({ foco: null })}>Editar</button>}
            </div>
          )}
        </header>
        <div className="tela-lista in-corpo" key={editando ? 'ed' : parte}>
          {editando ? <Editar celular={celular} objs={objs} setObjs={setObjs} foco={editando.foco} />
            : parte === 'progresso' ? <Progresso c={c} novo={(titulo) => { const o: Obj = { id: id(), titulo, area: '', prio: null, itens: [] }; setObjs((x) => [...x, o]); setEditando({ foco: o.id }); }} />
            : parte === 'registrar' ? <Registrar c={c} />
            : <Janeiro dez={objs} jan={jan} setJan={setJan} />}
        </div>
      </div>
      {aviso && ancora && createPortal(
        <div key={aviso.n} className="aviso-acao" role="status"><span>{aviso.txt}</span><Botao variante="fantasma" tamanho="pequeno" aoPressionar={() => { setObjs(aviso.antes); setAviso(null); }}>Desfazer</Botao></div>, ancora)}
    </div>
  );
}
