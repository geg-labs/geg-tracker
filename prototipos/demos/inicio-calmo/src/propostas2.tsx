/* Rodada 2: frase, combinado e dias amadurecidos (F a J) e duas maneiras de juntá-los no tempo (K e L). */
import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Cobras } from '../../src/marca/cobras';
import { curto, dataLonga, diaDe } from '../../src/tela/inicio/pecas';
import { DIAS } from '../../src/tela/visoes';
import { Tempo, Txt, type Coisa, type Dia } from './dia';
import {
  Acrescentar, carga, COSTUMA, Decisao, diaPorExtenso, duracao, FOLGA, Frase, HabitosLinha, It, Its, Mai, MaisDoDia, nomeDia, num, pl, useCombinado,
  type Comb, type Foco,
} from './combinado';

type P = { d: Dia; verSemana: () => void };
const Data = ({ d }: { d: Dia }) => (
  <p className="q-data"><b>{dataLonga(0)}</b>{d.eventos.length > 0 && <span> · {d.eventos.map((e) => e.titulo).join(' · ')}</span>}</p>
);

/* ================================================================== F · Frase e lista */
export function FraseELista({ d, verSemana }: P) {
  const m = useCombinado(d);
  const [foco, setFoco] = useState<Foco | null>(null);
  const decidindo = foco === 'decidir' && m.decidir.length > 0;
  const ids = foco === 'vencem' ? m.hoje.filter((x) => x.tom === 'hoje') : null;
  const tudo = decidindo ? m.hoje : [...m.hoje, ...m.decidir];
  const xs = ids ? [...ids, ...tudo.filter((x) => !ids.includes(x))] : tudo;
  return (
    <main className="q">
      <Data d={d} />
      <h2 className="q-frase"><Frase m={m} foco={foco} setFoco={setFoco} /></h2>
      {decidindo && <div className="f-decidir"><Decisao m={m} aoFim={() => setFoco(null)} depois={() => setFoco(null)} /></div>}
      <Its xs={xs} m={m} apaga={(x) => !!ids && !ids.includes(x)} />
      <Acrescentar m={m} />
      <HabitosLinha d={d} />
      <MaisDoDia m={m} verSemana={verSemana} />
    </main>
  );
}

/* ================================================================== G · Frase em linhas */
let abertasG = new Set(['hoje']); // lembra o que ficou aberto; no app, por conta
export function FraseEmLinhas({ d, verSemana }: P) {
  const m = useCombinado(d);
  const [ab, setAb] = useState(abertasG);
  const alternar = (k: string) => setAb((s) => {
    const n = new Set(s);
    if (!n.delete(k)) n.add(k);
    return (abertasG = n);
  });
  const faltam = d.habitos.filter((h) => !h.hoje);
  const nomes = (xs: { titulo: string }[]) => xs.map((x) => x.titulo).join(', ');
  const prazo = d.proximos.at(-1)?.t?.prazo;
  const linhas: { k: string; n: number | null; txt: string; previa: string; corpo: ReactNode; some?: boolean }[] = [
    { k: 'hoje', n: m.hoje.length, txt: !m.hoje.length ? (d.feitas.length ? 'para hoje, tudo feito' : 'para hoje') : `para hoje${m.vencem ? `, ${num(m.vencem)} ${m.vencem === 1 ? 'vence' : 'vencem'}` : ''}`, previa: m.hoje.length ? nomes(m.hoje) : d.feitas.length ? 'tudo feito' : 'nada planejado', corpo: <><Its xs={m.hoje} m={m} /><Acrescentar m={m} /></> },
    { k: 'decidir', n: m.decidir.length, txt: m.decidir.length === 1 ? 'pede um dia' : 'pedem um dia', previa: nomes(m.decidir), corpo: <Decisao m={m} aoFim={() => alternar('decidir')} depois={() => alternar('decidir')} />, some: !m.decidir.length },
    { k: 'habitos', n: faltam.length, txt: faltam.length === 1 ? 'hábito falta' : faltam.length ? 'hábitos faltam' : 'hábitos em dia', previa: faltam.map((h) => h.nome).join(', '), corpo: <HabitosLinha d={d} /> },
    { k: 'proximos', n: d.proximos.length, txt: `${d.proximos.length === 1 ? 'prazo' : 'prazos'} até dia ${prazo != null ? diaDe(prazo).getDate() : ''}`, previa: nomes(d.proximos), corpo: <><Its xs={d.proximos} m={m} /><Txt aoClicar={verSemana}>Ver a semana</Txt></>, some: !d.proximos.length },
    { k: 'feitas', n: d.feitas.length, txt: d.feitas.length === 1 ? 'feita' : 'feitas', previa: nomes(d.feitas), corpo: <Its xs={d.feitas} m={m} feita />, some: !d.feitas.length },
    { k: 'tempo', n: null, txt: 'tempo livre?', previa: 'veja o que cabe', corpo: <Tempo d={d} inicial={30} /> },
  ];
  return (
    <main className="q g">
      <Data d={d} />
      {linhas.filter((l) => !l.some).map((l) => (
        <section key={l.k} data-k={l.k} data-aberta={ab.has(l.k) ? '' : undefined}>
          <button type="button" className="g-linha" aria-expanded={ab.has(l.k)} onClick={() => alternar(l.k)}>
            <b>{l.n ?? '+'}</b><span>{l.txt}</span>{!ab.has(l.k) && <em>{l.previa}</em>}
          </button>
          {ab.has(l.k) && <div className="g-corpo">{l.corpo}</div>}
        </section>
      ))}
    </main>
  );
}

/* ================================================================== H · Até aqui */
/** Uma lista e uma linha que se arrasta. Acima dela é hoje; abaixo espera, sem mudar de data. */
function Regua({ m, abaixoFechado }: { m: Comb; abaixoFechado?: boolean }) {
  const { d } = m;
  const [dentro, setDentro] = useState<Set<string>>(() => new Set([...m.hoje, ...m.decidir.filter((x) => m.sugestao.get(x.id) === 0)].map((x) => x.id)));
  const [tiradas, setTiradas] = useState<Coisa[]>([]);
  const [ver, setVer] = useState(false);
  const [arrasta, setArrasta] = useState<number | null>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const vivos = [...m.hoje, ...m.decidir];
  const foraDoPlano = tiradas.filter((x) => !vivos.some((v) => v.id === x.id) && d.p.linhas.some((t) => t.id === x.id && t.status !== 'done' && !(t.plano && 'dia' in t.plano)));
  const todos = [...vivos, ...foraDoPlano];
  const tirada = (x: Coisa) => tiradas.some((t) => t.id === x.id);
  const cima = todos.filter((x) => dentro.has(x.id) || (m.hoje.includes(x) && !tirada(x)));
  const baixo = todos.filter((x) => !cima.includes(x));
  const lista = [...cima, ...baixo];
  const minimo = cima.filter((x) => x.tom === 'hoje').length;
  const levar = (n: number) => {
    const corte = Math.max(minimo, Math.min(lista.length, n));
    const novo = lista.slice(0, corte);
    novo.filter((x) => !cima.includes(x) || !m.hoje.includes(x)).forEach((x) => d.planejar(x, { dia: 0 }));
    const saem = lista.slice(corte).filter((x) => m.hoje.includes(x));
    saem.forEach((x) => (x.obj ? d.esquecer(x.id) : d.planejar(x, x.tom === 'venceu' ? undefined : { semana: 0 })));
    setTiradas((t) => [...t.filter((x) => !novo.some((y) => y.id === x.id)), ...saem]);
    setDentro(new Set(novo.map((x) => x.id)));
  };
  const indice = (y: number) => [...caixa.current!.querySelectorAll('.q-it')].filter((e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2 < y; }).length;
  const mover = (e: PointerEvent) => arrasta != null && setArrasta(Math.max(minimo, indice(e.clientY)));
  const tecla = (e: KeyboardEvent) => {
    const p = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
    if (p) { e.preventDefault(); levar(cima.length + p); }
  };
  const n = arrasta ?? cima.length;
  const acima = lista.slice(0, n), abaixo = lista.slice(n);
  const min = carga(acima);
  const recolhe = abaixoFechado && !ver && arrasta == null;
  const linha = (
    <div className="h-linha" data-arrasta={arrasta != null ? '' : undefined}>
      <span role="slider" tabIndex={0} aria-label="Até onde vai o dia" aria-valuemin={minimo} aria-valuemax={lista.length} aria-valuenow={n} aria-valuetext={`${num(n)} hoje, cerca de ${duracao(min)}`}
        onKeyDown={tecla} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setArrasta(cima.length); }} onPointerMove={mover}
        onPointerUp={() => { if (arrasta != null) levar(arrasta); setArrasta(null); }} onPointerCancel={() => setArrasta(null)} />
      <p>
        <b>até aqui, {n ? `${num(n)}, cerca de ${duracao(min)}` : 'nada'}</b>
        {n === minimo && minimo > 0 ? <small>o que vence hoje fica</small> : min > COSTUMA + FOLGA && <small>costumam caber {duracao(COSTUMA)}</small>}
      </p>
      <Txt rotulo="Cabe menos" aoClicar={() => levar(cima.length - 1)}>menos</Txt>
      <Txt rotulo="Cabe mais" aoClicar={() => levar(cima.length + 1)}>mais</Txt>
    </div>
  );
  if (!lista.length) return null;
  return (
    <div className="h-regua" ref={caixa}>
      <ul className="k-lista h-cima">{acima.map((x) => <It key={x.id} x={x} m={m} />)}</ul>
      {linha}
      {abaixo.length > 0 && (recolhe ? (
        <button type="button" className="h-espera" onClick={() => setVer(true)}>{Mai(pl(abaixo.length, 'espera', 'esperam'))}: {abaixo.map((x) => x.titulo).join(', ')}</button>
      ) : <ul className="k-lista h-baixo">{abaixo.map((x) => <It key={x.id} x={x} m={m} />)}</ul>)}
    </div>
  );
}
export function AteAqui({ d, verSemana }: P) {
  const m = useCombinado(d);
  return (
    <main className="q">
      <header className="k-topo"><h2>{dataLonga(0)}</h2><p>{d.eventos.map((e) => e.titulo).join(' · ')}</p></header>
      {!m.hoje.length && <p className="k-frase">{d.feitas.length ? 'Tudo feito por hoje.' : 'Nada planejado para hoje.'}</p>}
      <Regua m={m} abaixoFechado={d.feitas.length > 1} />
      <Acrescentar m={m} />
      <HabitosLinha d={d} />
      <MaisDoDia m={m} verSemana={verSemana} />
    </main>
  );
}

/* ================================================================== I · Só o que falta decidir */
export function SoDecidir({ d, verSemana }: P) {
  const m = useCombinado(d);
  const [aberto, setAberto] = useState(d.feitas.length < 2);
  const q = m.decidir.length;
  return (
    <main className="q i">
      <Data d={d} />
      {q > 0 && (aberto ? (
        <section className="i-bloco">
          <h2>{Mai(num(q))} {q === 1 ? 'coisa pede um dia' : 'coisas pedem um dia'}</h2>
          <Decisao m={m} aoFim={() => setAberto(false)} depois={() => setAberto(false)} />
        </section>
      ) : <Txt aoClicar={() => setAberto(true)}>{Mai(num(q))} {q === 1 ? 'pede' : 'pedem'} um dia</Txt>)}
      <section className="i-dia" data-espera={q > 0 && aberto ? '' : undefined}>
        {!(q > 0 && aberto) && <h2>{m.hoje.length ? `${d.feitas.length ? (m.hoje.length === 1 ? 'Falta' : 'Faltam') : 'Hoje,'} ${num(m.hoje.length)}` : d.feitas.length ? 'Tudo feito por hoje' : 'Nada planejado para hoje'}</h2>}
        {q > 0 && aberto && m.hoje.length > 0 && <h3>Já no dia</h3>}
        <Its xs={m.hoje} m={m} />
        <Acrescentar m={m} />
      </section>
      <HabitosLinha d={d} />
      <MaisDoDia m={m} verSemana={verSemana} />
    </main>
  );
}

/* ================================================================== J e K · Dias */
type Aberto = number | 'passado' | 'antes' | 'depois' | 'sem';
const Num = ({ de, ate = de }: { de: number; ate?: number }) => (
  <span className="j-num"><small>{de !== ate ? '' : de === 1 ? 'amanhã' : DIAS[diaDe(de).getDay()]}</small><b>{diaDe(de).getDate()}{ate !== de && `–${diaDe(ate).getDate()}`}</b></span>
);
const Faixa = ({ atual, abrir, k, rot, children, medida }: { atual: Aberto; abrir: (k: Aberto) => void; k: Aberto; rot: ReactNode; children: ReactNode; medida?: string }) => (
  <button type="button" className="j-faixa" aria-expanded={atual === k} onClick={() => abrir(k)}>{rot}<span className="j-txt">{children}</span>{medida && <small className="j-med">{medida}</small>}</button>
);
const Rot = ({ t }: { t: string }) => <span className="j-num"><small>{t}</small></span>;
function Dias({ d, verSemana, junto }: P & { junto?: boolean }) {
  const m = useCombinado(d);
  const fim = !m.hoje.length && d.feitas.length > 0 && !m.decidir.length;
  const [ab, setAb] = useState<Aberto | null>(null);
  const [adiou, setAdiou] = useState(d.feitas.length > 1);
  // Em K o que está aberto acompanha o momento: primeiro o que pede um dia; no fim, amanhã.
  const padrao: Aberto = junto && m.decidir.length && !adiou ? 'antes' : junto && fim ? 1 : 0;
  const atual = ab ?? padrao;
  const abrir = (k: Aberto) => { setAb(atual === k ? 0 : k); m.setSel(null); };
  const venceram = m.decidir.filter((x) => x.tom === 'venceu').length;
  const tras = m.decidir.filter((x) => !x.tom).length;
  const objs = m.decidir.length - venceram - tras;
  const texto = [venceram && pl(venceram, 'venceu', 'venceram'), tras && pl(tras, 'ficou para trás', 'ficaram para trás'), objs && `${pl(objs, 'objetivo pede', 'objetivos pedem')} ritmo`].filter(Boolean) as string[];
  const nomes = (xs: Coisa[]) => xs.map((x, i) => <span key={x.id} data-vence={x.fato === 'vence' ? '' : undefined}>{i > 0 && ', '}{x.titulo}</span>);

  type Fila = { de: number; ate: number; xs: Coisa[]; ev: string[] };
  const fila: Fila[] = [];
  for (let r = 1; r <= 7; r++) {
    const xs = m.doDia(r), ev = d.agenda.filter((e) => e.dia === r).map((e) => e.titulo), u = fila.at(-1);
    if (!xs.length && !ev.length && u && !u.xs.length && !u.ev.length && !m.levando && atual !== r) u.ate = r;
    else fila.push({ de: r, ate: r, xs, ev });
  }
  const depois = m.futuro.filter((f) => f.dia > 7).sort((a, b) => a.dia - b.dia);
  return (
    <main className="q j" data-levando={m.levando ? '' : undefined}>
      {m.passado.length > 0 && (
        <section data-q="passado"><Faixa atual={atual} abrir={abrir} k="passado" rot={<Num de={-3} ate={-1} />}>{pl(m.passado.length, 'feita', 'feitas')}</Faixa>
          {atual === 'passado' && <div className="j-corpo"><Its xs={m.passado} m={m} feita /></div>}</section>
      )}
      {m.decidir.length > 0 && (
        <section data-q="antes"><Faixa atual={atual} abrir={abrir} k="antes" rot={<Rot t="antes" />}>{atual === 'antes' ? <strong>{Mai(texto.join(', '))}</strong> : <><strong>{Mai(texto.join(', '))}</strong></>}</Faixa>
          {atual === 'antes' && <div className="j-corpo">{junto ? <Decisao m={m} aoFim={() => { setAdiou(true); setAb(null); }} depois={() => { setAdiou(true); setAb(null); }} /> : <><Its xs={m.decidir} m={m} /><Txt aoClicar={() => { m.dar(m.decidir.map((x) => [x, m.sugestao.get(x.id) ?? 0]), 'Tudo tem um dia'); setAb(0); }}>Espalhar pelos dias</Txt></>}</div>}</section>
      )}
      <section data-q="hoje" data-aberto={atual === 0 ? '' : undefined} {...m.soltar(0)}>
        <button type="button" className="j-hoje" aria-expanded={atual === 0} onClick={() => setAb(0)}>
          <b>{diaDe(0).getDate()}</b><small>{diaPorExtenso(0).toLowerCase()}</small>
        </button>
        <div className="j-corpo">
          {d.eventos.length > 0 && <p className="j-ev">{d.eventos.map((e) => e.titulo).join(' · ')}</p>}
          {junto ? <h2 className="j-frase"><Frase m={{ ...m, decidir: [] }} /></h2> : !m.hoje.length && <p className="k-frase">{d.feitas.length ? 'Tudo feito por hoje.' : 'Nada planejado para hoje.'}</p>}
          {atual === 0 ? (
            <><Its xs={m.hoje} m={m} /><Acrescentar m={m} /><HabitosLinha d={d} />{d.feitas.length > 0 && <Feitas m={m} />}</>
          ) : m.hoje.length > 0 && <p className="j-resumo">{nomes(m.hoje)}</p>}
        </div>
      </section>
      {fila.map((f) => {
        const livre = !f.xs.length && !f.ev.length;
        return (
          <section key={f.de} data-livre={livre ? '' : undefined} data-aberto={atual === f.de ? '' : undefined} {...m.soltar(f.de)}>
            <Faixa atual={atual} abrir={abrir} k={f.de} rot={<Num de={f.de} ate={f.ate} />} medida={f.xs.length ? duracao(carga(f.xs)) : undefined}>
              {livre ? (f.ate !== f.de ? 'livres' : 'livre') : <>{f.ev.length > 0 && <i>{f.ev.join(', ')}</i>}{atual !== f.de && f.ev.length > 0 && f.xs.length > 0 && ' · '}{atual !== f.de && nomes(f.xs)}{atual === f.de && !f.ev.length && diaPorExtenso(f.de)}</>}
            </Faixa>
            {atual === f.de && f.xs.length > 0 && <div className="j-corpo"><Its xs={f.xs} m={m} /></div>}
          </section>
        );
      })}
      {depois.length > 0 && (
        <section><Faixa atual={atual} abrir={abrir} k="depois" rot={<Rot t="depois" />}>{atual !== 'depois' && depois.map((f, i) => `${i ? ', ' : ''}${f.x.titulo}`).join('')}</Faixa>
          {atual === 'depois' && <div className="j-corpo"><Its xs={depois.map((f) => ({ ...f.x, fato: curto(f.dia) }))} m={m} /></div>}</section>
      )}
      <section data-q="sem"><Faixa atual={atual} abrir={abrir} k="sem" rot={<Rot t="sem dia" />}>Com um tempo livre, o que cabe?</Faixa>
        {atual === 'sem' && <div className="j-corpo"><Tempo d={d} inicial={30} /><Txt aoClicar={verSemana}>Ver a semana em colunas</Txt></div>}</section>
    </main>
  );
}
function Feitas({ m }: { m: Comb }) {
  const [v, setV] = useState(false);
  return <div className="j-feitas"><Txt ativo={v} aoClicar={() => setV(!v)}>{Mai(pl(m.d.feitas.length, 'feita', 'feitas'))}</Txt>{v && <Its xs={m.d.feitas} m={m} feita />}</div>;
}
export const DiasEmLinha = (p: P) => <Dias {...p} />;
export const DiasECombinado = (p: P) => <Dias {...p} junto />;

/* ================================================================== L · Três momentos */
function FaixaDias({ m }: { m: Comb }) {
  const [dia, setDia] = useState<number | null>(null);
  const xs = dia == null ? [] : m.doDia(dia);
  return (
    <div className="l-dias">
      {dia != null && <div className="l-aberto"><h3>{Mai(nomeDia(dia))}</h3>{xs.length ? <Its xs={xs} m={m} /> : <p className="k-nada">Livre.</p>}</div>}
      <div className="l-faixa" role="group" aria-label="Próximos dias">
        {[1, 2, 3, 4, 5, 6, 7].map((r) => {
          const n = m.doDia(r), ev = m.d.agenda.some((e) => e.dia === r);
          return (
            <button key={r} type="button" aria-pressed={dia === r} data-livre={n.length || ev ? undefined : ''} onClick={() => setDia(dia === r ? null : r)} {...m.soltar(r)}
              aria-label={`${nomeDia(r)}, ${n.length ? pl(n.length, 'tarefa', 'tarefas') : 'livre'}`}>
              <small>{r === 1 ? 'amanhã' : DIAS[diaDe(r).getDay()]}</small><b>{diaDe(r).getDate()}</b><small>{n.length || (ev ? '·' : '')}</small>
            </button>
          );
        })}
      </div>
    </div>
  );
}
export function TresMomentos({ d, verSemana }: P) {
  const m = useCombinado(d);
  const [comecou, setComecou] = useState(d.feitas.length > 1);
  const fim = !m.hoje.length && d.feitas.length > 0 && !(m.decidir.length && !comecou);
  const manha = !fim && m.decidir.length > 0 && !comecou;
  const amanha = m.doDia(1);
  if (fim)
    return (
      <main className="l l-fim">
        <Cobras className="b-cobras" largura={1} />
        <div>
          <Data d={d} />
          <h2>Tudo feito por hoje.</h2>
          <p className="l-lista">{d.feitas.map((x) => x.titulo).join(', ')}.</p>
          <HabitosLinha d={d} />
        </div>
        <div>
          {amanha.length > 0 && <p className="l-amanha">Amanhã já tem {num(amanha.length)}, cerca de {duracao(carga(amanha))}.</p>}
          <FaixaDias m={m} />
        </div>
      </main>
    );
  return (
    <main className="q l" data-fase={manha ? 'manha' : 'dia'}>
      <Data d={d} />
      {manha ? (
        <>
          <h2 className="q-frase">O que cabe hoje?</h2>
          <Regua m={m} />
          <div className="q-fim l-comecar">
            <button type="button" className="q-ok" onClick={() => { m.dar(m.decidir.filter((x) => m.sugestao.get(x.id) === 0 && !d.planos[x.id]).map((x) => [x, 0])); setComecou(true); }}>Começar</button>
            <p>Ou conclua qualquer uma: o dia já está valendo.</p>
          </div>
        </>
      ) : (
        <>
          <h2 className="q-frase"><Frase m={{ ...m, decidir: [] }} /></h2>
          <div className="l-grande"><Its xs={m.hoje} m={m} /></div>
          <Acrescentar m={m} />
          <HabitosLinha d={d} />
          {m.decidir.length > 0 && <Txt aoClicar={() => setComecou(false)}>{Mai(pl(m.decidir.length, 'ficou', 'ficaram'))} de fora</Txt>}
          <MaisDoDia m={m} verSemana={verSemana} proximos={false} />
          <FaixaDias m={m} />
        </>
      )}
    </main>
  );
}
