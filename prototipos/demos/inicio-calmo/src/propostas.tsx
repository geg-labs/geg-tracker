/* As cinco propostas. Mesmo dia, mesmas ações; muda o que aparece primeiro e o que espera ser pedido. */
import { Fragment, useState, type DragEvent, type ReactNode } from 'react';
import { Botao } from '@geg-labs/react';
import { Cobras } from '../../src/marca/cobras';
import { curto, dataLonga, diaDe, LETRA, NOMES_DIA } from '../../src/tela/inicio/pecas';
import { pendente } from '../../src/tela/status';
import { MESES } from '../../src/tela/visoes';
import { Caixa, coisa, Decidir, Habitos, Linha, Lista, OutroDia, Tempo, Txt, type Coisa, type Dia } from './dia';

type P = { d: Dia; verSemana: () => void };
const N = ['nenhuma', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze'];
const num = (n: number, masc?: boolean) => (masc && n === 1 ? 'um' : masc && n === 2 ? 'dois' : (N[n] ?? String(n)));
const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const juntar = (xs: ReactNode[]) =>
  xs.map((x, i) => <Fragment key={i}>{i > 0 && (i === xs.length - 1 ? ' e ' : ', ')}{x}</Fragment>);

/* ------------------------------------------------------------------ gavetas: o secundário, um por vez */
type Gav = 'proximos' | 'tempo' | 'atras' | 'feito' | 'habitos' | 'resto';
function Gaveta({ qual, d, resto }: { qual: Gav; d: Dia; resto?: Coisa[] }) {
  if (qual === 'proximos') return <Lista xs={d.proximos} d={d} />;
  if (qual === 'tempo') return <Tempo d={d} inicial={30} />;
  if (qual === 'atras') return <Decidir d={d} />;
  if (qual === 'habitos') return <Habitos d={d} dias />;
  if (qual === 'resto') return <Lista xs={resto ?? []} d={d} />;
  return d.feitas.length ? <Lista xs={d.feitas} d={d} feita /> : <p className="k-nada">Ainda nada. O dia é seu.</p>;
}
const TITULO: Record<Gav, string> = {
  proximos: 'Próximos dias',
  tempo: 'Tempo livre',
  atras: 'Ficaram para trás',
  feito: 'Feito hoje',
  habitos: 'Hábitos',
  resto: 'Fora do combinado',
};
const conta = (g: Gav, d: Dia, resto = 0) =>
  g === 'proximos' ? d.proximos.length : g === 'atras' ? d.anteriores.length : g === 'feito' ? d.feitas.length : g === 'habitos' ? d.habitos.filter((h) => !h.hoje).length : g === 'resto' ? resto : 0;
function Palavras({ gs, g, setG, d, verSemana, resto }: { gs: Gav[]; g: Gav | null; setG: (g: Gav | null) => void; d: Dia; verSemana: () => void; resto?: number }) {
  return (
    <nav className="k-palavras" aria-label="Mais do dia">
      {gs.filter((x) => x === 'tempo' || conta(x, d, resto) > 0).map((x) => (
        <Txt key={x} ativo={g === x} aoClicar={() => setG(g === x ? null : x)}>
          {TITULO[x]}
          {conta(x, d, resto) > 0 && <small>{conta(x, d, resto)}</small>}
        </Txt>
      ))}
      <Txt aoClicar={verSemana}>Semana</Txt>
    </nav>
  );
}
const Vazio = ({ d }: { d: Dia }) => <p className="k-frase">{d.feitas.length ? 'Tudo feito por hoje.' : 'Nada planejado para hoje.'}</p>;

/* ================================================================== A · Enxuta */
export function Enxuta({ d, verSemana }: P) {
  const [atras, setAtras] = useState(false);
  const [feito, setFeito] = useState(false);
  const [dia, setDia] = useState<number | null>(null);
  const grupos = ([['Já venceram', d.venceram], ['Vencem hoje', d.vencemHoje], ['Planejei', d.quero]] as const).filter(([, xs]) => xs.length);
  const s = d.semana.dias.find((x) => x.rel === dia);
  const doDia = s ? [...new Map([...s.prazos, ...s.planejadas].filter(({ t }) => pendente(t.status)).map((i) => [i.t.id, coisa(i, i.t.prazo === s.rel ? 'vence' : '')])).values()] : d.proximos.slice(0, 4);
  return (
    <>
      <header className="k-topo">
        <h2>{dataLonga(0)}</h2>
        <p>{[...d.eventos.map((e) => e.titulo), d.placar.total ? `${d.placar.feitas} de ${d.placar.total} feitas` : ''].filter(Boolean).join(' · ')}</p>
      </header>
      <div className="a-corpo">
        <main>
          {!d.fila.length && <Vazio d={d} />}
          {grupos.map(([nome, xs]) => (
            <section key={nome} data-g={nome === 'Já venceram' ? 'venceu' : undefined}>
              <h3>{nome}</h3>
              <ul className="k-lista">
                {xs.map((x) => (
                  <Linha key={x.id} x={x} d={d} area fato={x.tom === 'venceu' ? x.fato!.replace('venceu ', '') : x.tom === 'hoje' ? '' : x.fato} acoes={x.t && <Txt aoClicar={() => d.levar(x, 1)}>Amanhã</Txt>} />
                ))}
              </ul>
            </section>
          ))}
          <footer>
            {d.anteriores.length > 0 && <Txt ativo={atras} aoClicar={() => setAtras(!atras)}>{maiuscula(num(d.anteriores.length))} de dias anteriores para decidir</Txt>}
            {atras && <Decidir d={d} />}
            {d.feitas.length > 0 && <Txt ativo={feito} aoClicar={() => setFeito(!feito)}>{maiuscula(num(d.feitas.length))} {d.feitas.length === 1 ? 'feita' : 'feitas'} hoje</Txt>}
            {feito && <Lista xs={d.feitas} d={d} feita />}
          </footer>
        </main>
        <aside>
          <section>
            <h3>{s ? curto(s.rel) : 'Próximos dias'}<Txt aoClicar={verSemana}>Semana</Txt></h3>
            <div className="a-dias" role="group" aria-label="Dias da semana">
              {d.semana.dias.map((x) => (
                <button key={x.rel} type="button" aria-pressed={dia === x.rel} data-hoje={x.rel === 0 ? '' : undefined} data-passado={x.rel < 0 ? '' : undefined} data-prazo={x.rel > 0 && x.prazos.length ? '' : undefined}
                  aria-label={`${NOMES_DIA[diaDe(x.rel).getDay()]}, ${diaDe(x.rel).getDate()}${x.prazos.length ? `, ${x.prazos.length} prazos` : ''}`}
                  onClick={() => setDia(dia === x.rel || x.rel === 0 ? null : x.rel)}>
                  <small>{LETRA[diaDe(x.rel).getDay()]}</small>{diaDe(x.rel).getDate()}
                </button>
              ))}
            </div>
            {doDia.length ? <Lista xs={doDia} d={d} /> : <p className="k-nada">Livre.</p>}
          </section>
          <section><h3>Hábitos</h3><Habitos d={d} /></section>
          <section><h3>Quanto tempo você tem?</h3><Tempo d={d} /></section>
        </aside>
      </div>
    </>
  );
}

/* ================================================================== B · Palco */
export function Palco({ d, verSemana }: P) {
  const [fim, setFim] = useState<string[]>([]);
  const [g, setG] = useState<Gav | null>(null);
  const [outro, setOutro] = useState(false);
  const [todas, setTodas] = useState(false);
  const vez = (x: Coisa) => fim.lastIndexOf(x.id);
  const ordem = [...d.fila].sort((a, b) => vez(a) - vez(b));
  const x = ordem[0];
  const resto = ordem.slice(1);
  const passos = x?.t?.filhos?.map((t) => coisa({ t, mae: x.t }));
  const trazer = (y: Coisa) => (setFim((f) => [...f.filter((i) => i !== y.id), ...ordem.slice(0, ordem.indexOf(y)).map((o) => o.id)]), setOutro(false));
  return (
    <div className="b">
      <main className="b-palco" data-saindo={x && d.saindo.has(x.id) ? '' : undefined}>
        <Cobras className="b-cobras" largura={1} />
        <p className="b-data">{dataLonga(0)}{d.eventos.length > 0 && <span> · {d.eventos.map((e) => e.titulo).join(', ')}</span>}</p>
        {x ? (
          <div className="b-vez" key={x.id} data-id={x.id}>
            <p className="b-fato" data-tom={x.tom}>{x.fato ? maiuscula(x.fato) : 'Planejada para hoje'}{x.obj && ` · ${x.obj.o.titulo}`}</p>
            <h2>{x.t ? <button type="button" className="ln-abrir" onClick={() => d.abrir(x)}>{x.titulo}</button> : x.titulo}</h2>
            {passos && <ul className="k-lista b-passos">{passos.map((y) => <Linha key={y.id} x={y} d={d} feita={!pendente(y.t!.status)} />)}</ul>}
            <div className="b-acoes">
              {!passos && <Botao variante="primario" aoPressionar={() => d.concluir(x)}>{x.obj ? 'Registrar' : 'Concluir'}</Botao>}
              {resto.length > 0 && <Txt aoClicar={() => (setFim((f) => [...f, x.id]), setOutro(false))}>Depois</Txt>}
              {x.t && <Txt ativo={outro} aoClicar={() => setOutro(!outro)}>Outro dia</Txt>}
            </div>
            {outro && <OutroDia x={x} d={d} depois={() => setOutro(false)} />}
          </div>
        ) : <div className="b-vez"><h2>{d.feitas.length ? 'Tudo feito por hoje.' : 'Nada planejado para hoje.'}</h2></div>}
        <Palavras gs={['habitos', 'proximos', 'tempo', 'atras', 'feito']} g={g} setG={setG} d={d} verSemana={verSemana} />
      </main>
      <aside className="b-lado">
        {g ? (
          <><h3>{TITULO[g]}<Txt aoClicar={() => setG(null)}>Fechar</Txt></h3><Gaveta qual={g} d={d} /></>
        ) : resto.length > 0 && (
          <>
            <h3>Em seguida</h3>
            <ol>
              {(todas ? resto : resto.slice(0, 5)).map((y) => (
                <li key={y.id} data-tom={y.tom}><button type="button" onClick={() => trazer(y)}>{y.titulo}</button></li>
              ))}
            </ol>
            {resto.length > 5 && <Txt aoClicar={() => setTodas(!todas)}>{todas ? 'Mostrar menos' : `e mais ${num(resto.length - 5)}`}</Txt>}
          </>
        )}
      </aside>
    </div>
  );
}

/* ================================================================== C · Em palavras */
/** Trecho clicável que quebra de linha como texto (um <button> não quebra e solta a pontuação). */
const Trechinho = ({ classe, aoClicar, children, ...r }: { classe: string; aoClicar: () => void; children: ReactNode; 'data-k'?: string; 'aria-expanded'?: boolean; 'aria-label'?: string }) => (
  <span role="button" tabIndex={0} className={classe} onClick={aoClicar} {...r}
    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); aoClicar(); } }}>{children}</span>
);
const noDia = (rel: number) => {
  const w = diaDe(rel).getDay();
  return rel === 1 ? 'amanhã' : rel > 6 ? `em ${curto(rel)}` : `${w === 0 || w === 6 ? 'no' : 'na'} ${NOMES_DIA[w]!.toLowerCase()}`;
};
type Trecho = 'venceram' | 'hoje' | 'quero' | 'proximos' | 'atras' | 'feito' | 'tempo';
export function EmPalavras({ d, verSemana }: P) {
  const [ab, setAb] = useState<Trecho | null>(() => (d.venceram.length ? 'venceram' : d.vencemHoje.length ? 'hoje' : d.quero.length ? 'quero' : null));
  const T = (k: Trecho, txt: string) => (
    <Trechinho key={k} classe="c-palavra" data-k={k} aria-expanded={ab === k} aoClicar={() => setAb(ab === k ? null : k)}>{txt}</Trechinho>
  );
  const nv = d.venceram.length, nh = d.vencemHoje.length, nq = d.quero.length;
  const frases = [
    nv && T('venceram', `${maiuscula(num(nv))} ${nv === 1 ? 'tarefa já venceu' : 'tarefas já venceram'}`),
    nh && T('hoje', `${nv ? num(nh) : maiuscula(num(nh))} ${nh === 1 ? 'vence' : 'vencem'} hoje`),
    nq && T('quero', `${nv || nh ? num(nq) : maiuscula(num(nq))} ${nq === 1 ? 'está planejada' : 'estão planejadas'}`),
  ].filter(Boolean) as ReactNode[];
  const faltam = d.habitos.filter((h) => !h.hoje);
  const aberto = (ks: Trecho[]) => {
    if (!ab || !ks.includes(ab)) return null;
    const xs = { venceram: d.venceram, hoje: d.vencemHoje, quero: d.quero, proximos: d.proximos, feito: d.feitas, atras: [], tempo: [] }[ab];
    return (
      <div className="c-aberto" key={ab}>
        {ab === 'atras' ? <Decidir d={d} /> : ab === 'tempo' ? <Tempo d={d} inicial={30} /> : <Lista xs={xs} d={d} feita={ab === 'feito'} acoes={ab === 'feito' ? undefined : (x) => x.t && <Txt aoClicar={() => d.levar(x, 1)}>Amanhã</Txt>} />}
      </div>
    );
  };
  const primeiro = d.proximos[0]?.t?.prazo;
  return (
    <main className="c">
      <p className="c-hoje">
        Hoje é {dataLonga(0).toLowerCase()}{d.eventos.length > 0 && <>: {juntar(d.eventos.map((e) => e.titulo))}</>}.
      </p>
      <p className="c-fala">
        {frases.length ? <>{juntar(frases)}.</> : d.feitas.length ? 'Tudo feito por hoje.' : 'Nada planejado para hoje.'}
      </p>
      {aberto(['venceram', 'hoje', 'quero'])}
      <p className="c-fala c-fala--2">
        {faltam.length ? <>Dos hábitos, {faltam.length === 1 ? 'falta' : 'faltam'} {juntar(faltam.map((h) => (
          <Trechinho key={h.id} classe="c-habito" aria-label={`Marcar ${h.nome}`} aoClicar={() => d.marcarHabito(h.id)}>{h.nome.charAt(0).toLowerCase() + h.nome.slice(1)}</Trechinho>
        )))}.</> : 'Hábitos em dia.'}
        {d.feitas.length > 0 && <> Você já fez {T('feito', d.feitas.length === 1 ? 'uma coisa' : `${num(d.feitas.length)} coisas`)}.</>}
      </p>
      {aberto(['feito'])}
      <p className="c-fala c-fala--3">
        {d.proximos.length > 0 && <>Nos próximos dias há {T('proximos', `${num(d.proximos.length, true)} ${d.proximos.length === 1 ? 'prazo' : 'prazos'}`)}, o primeiro {noDia(primeiro!)}. </>}
        {d.anteriores.length > 0 && <>{T('atras', `${maiuscula(num(d.anteriores.length))} de dias anteriores`)} {d.anteriores.length === 1 ? 'espera' : 'esperam'} uma decisão. </>}
        Se sobrar um tempo, {T('tempo', 'veja o que cabe')}. Ou olhe <Trechinho classe="c-palavra" aoClicar={verSemana}>a semana inteira</Trechinho>.
      </p>
      {aberto(['proximos', 'atras', 'tempo'])}
    </main>
  );
}

/* ================================================================== D · Linha dos dias */
export function LinhaDosDias({ d, verSemana }: P) {
  const [sel, setSel] = useState<string | null>(null);
  const [abertos, setAbertos] = useState<Set<number>>(() => new Set());
  const [tras, setTras] = useState(false);
  const [alvo, setAlvo] = useState<number | null>(null);
  const [levando, setLevando] = useState<Coisa | null>(null);
  const linhas = d.p.linhas;
  const dias = Array.from({ length: 9 }, (_, i) => i + 1).map((rel) => {
    const xs = linhas.flatMap((t) => {
      if (!pendente(t.status)) return [];
      // Uma tarefa, um lugar: no dia em que você planejou fazer; sem plano, no dia do prazo.
      const plano = t.plano && 'dia' in t.plano && t.plano.dia > 0 ? t.plano.dia : undefined;
      if ((plano ?? t.prazo) !== rel) return [];
      return [coisa({ t }, t.prazo === rel ? 'vence' : t.prazo != null && t.prazo > rel ? `vence ${curto(t.prazo)}` : '')];
    });
    return { rel, xs, ev: d.agenda.filter((e) => e.dia === rel) };
  });
  const soltar = (rel: number) => ({
    'data-alvo': alvo === rel ? '' : undefined,
    onDragOver: (e: DragEvent) => { if (levando) { e.preventDefault(); setAlvo(rel); } },
    onDragLeave: () => setAlvo((a) => (a === rel ? null : a)),
    onDrop: (e: DragEvent) => { e.preventDefault(); if (levando) d.levar(levando, rel); setAlvo(null); setLevando(null); },
  });
  const item = (x: Coisa) => (
    <li key={x.id} className="k-ln" data-id={x.id} data-tom={x.tom} data-sel={sel === x.id ? '' : undefined} data-saindo={d.saindo.has(x.id) ? '' : undefined}
      draggable={!!x.t} onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', x.titulo); setLevando(x); }} onDragEnd={() => (setLevando(null), setAlvo(null))}>
      <Caixa x={x} d={d} />
      <button type="button" className="k-tit" aria-expanded={sel === x.id} onClick={() => setSel(sel === x.id ? null : x.id)}>{x.titulo}</button>
      {x.fato && <span className="k-fato">{x.fato}</span>}
      {sel === x.id && (
        <span className="d-acoes">
          {x.t ? <><Txt aoClicar={() => d.abrir(x)}>Detalhes</Txt><OutroDia x={x} d={d} depois={() => setSel(null)} /></> : <span className="k-nada">{x.obj!.o.titulo}</span>}
        </span>
      )}
    </li>
  );
  const nTras = d.venceram.length + d.anteriores.length;
  return (
    <main className="d" data-levando={levando ? '' : undefined}>
      {nTras > 0 && (
        <section className="d-dia" data-q="tras">
          <h3><small>antes</small></h3>
          <div>
            <button type="button" className="d-resumo" aria-expanded={tras} onClick={() => setTras(!tras)}>
              {maiuscula([d.venceram.length && `${num(d.venceram.length)} ${d.venceram.length === 1 ? 'venceu' : 'venceram'}`, d.anteriores.length && `${num(d.anteriores.length)} ${d.anteriores.length === 1 ? 'ficou' : 'ficaram'} para trás`].filter(Boolean).join(' e '))}
              {!tras && <em>{[...d.venceram, ...d.anteriores].map((x) => x.titulo).join(', ')}</em>}
            </button>
            {tras && <><ul className="k-lista">{d.venceram.map(item)}</ul>{d.anteriores.length > 0 && <Decidir d={d} />}</>}
          </div>
        </section>
      )}
      <section className="d-dia" data-q="hoje" {...soltar(0)}>
        <h2><b>{diaDe(0).getDate()}</b><small>hoje, {NOMES_DIA[diaDe(0).getDay()]!.toLowerCase()}</small></h2>
        <div>
          {d.eventos.length > 0 && <p className="d-ev">{d.eventos.map((e) => e.titulo).join(' · ')}</p>}
          {d.vencemHoje.length + d.quero.length ? <ul className="k-lista">{[...d.vencemHoje, ...d.quero].map(item)}</ul> : <Vazio d={d} />}
          <Habitos d={d} />
          {d.feitas.length > 0 && <Lista xs={d.feitas} d={d} feita />}
        </div>
      </section>
      {dias.map(({ rel, xs, ev }) => {
        const ab = abertos.has(rel);
        const dt = diaDe(rel);
        return (
          <section key={rel} className="d-dia" data-livre={xs.length + ev.length ? undefined : ''} {...soltar(rel)}>
            <h3><b>{dt.getDate()}</b><small>{rel === 1 ? 'amanhã' : NOMES_DIA[dt.getDay()]!.slice(0, 3).toLowerCase()}{dt.getDate() === 1 ? ` ${MESES[dt.getMonth()]}` : ''}</small></h3>
            <div>
              {xs.length + ev.length === 0 ? <p className="k-nada">livre</p> : (
                <>
                  {ev.length > 0 && <p className="d-ev">{ev.map((e) => e.titulo).join(' · ')}</p>}
                  {xs.length > 0 && (ab ? <ul className="k-lista">{xs.map(item)}</ul> : (
                    <button type="button" className="d-resumo" aria-expanded={false} onClick={() => setAbertos((s) => new Set(s).add(rel))}>
                      <em>{xs.map((x, i) => <Fragment key={x.id}>{i > 0 && ', '}{x.fato === 'vence' ? <strong>{x.titulo}</strong> : x.titulo}</Fragment>)}</em>
                    </button>
                  ))}
                </>
              )}
            </div>
          </section>
        );
      })}
      <section className="d-dia" data-q="sem">
        <h3><small>sem dia</small></h3>
        <div><p className="d-perg">Com um tempo livre, o que cabe?</p><Tempo d={d} /><Txt aoClicar={verSemana}>Ver a semana em colunas</Txt></div>
      </section>
    </main>
  );
}

/* ================================================================== E · Combinado do dia */
const CABEM = 5;
export function Combinado({ d, verSemana }: P) {
  const [ids, setIds] = useState<string[]>(() => d.fila.slice(0, CABEM).map((x) => x.id));
  const [fazendo, setFazendo] = useState(() => d.fila.length <= CABEM);
  const [g, setG] = useState<Gav | null>(null);
  const todas = [...d.fila, ...d.feitas];
  const escolhidas = ids.map((i) => todas.find((x) => x.id === i)).filter(Boolean) as Coisa[];
  const fora = d.fila.filter((x) => !ids.includes(x.id));
  const alternar = (id: string) => setIds((s) => (s.includes(id) ? s.filter((i) => i !== id) : [...s, id]));
  const foraHoje = fora.filter((x) => x.tom === 'hoje').length;
  if (!fazendo)
    return (
      <div className="e-montar">
        <main>
          <h2>O que cabe hoje?</h2>
          <p className="e-sub">{maiuscula(num(d.fila.length))} coisas pedem o seu dia. Escolha umas {num(CABEM)}; o resto espera sem cobrar.</p>
          <ul className="e-opcoes">
            {d.fila.map((x) => (
              <li key={x.id} data-tom={x.tom}>
                <button type="button" aria-pressed={ids.includes(x.id)} onClick={() => alternar(x.id)}><span>{x.titulo}</span>{x.fato && <small>{x.fato}</small>}</button>
              </li>
            ))}
          </ul>
        </main>
        <aside>
          <h3>{dataLonga(0)}</h3>
          <ol>
            {Array.from({ length: Math.max(CABEM, escolhidas.length) }, (_, i) => escolhidas[i]).map((x, i) => (
              <li key={x?.id ?? i} data-vaga={x ? undefined : ''}>{x ? x.titulo : 'livre'}</li>
            ))}
          </ol>
          <div className="e-comecar">
            <Botao variante="primario" desativado={!escolhidas.length} aoPressionar={() => setFazendo(true)}>Começar o dia</Botao>
            {foraHoje > 0 && <p>{maiuscula(num(foraHoje))} de fora {foraHoje === 1 ? 'vence' : 'vencem'} hoje.</p>}
            {escolhidas.length > CABEM && <p>Passou de {num(CABEM)}. Tem certeza de que cabe?</p>}
          </div>
        </aside>
      </div>
    );
  const feita = (x: Coisa) => d.feitas.some((f) => f.id === x.id);
  const faltam = escolhidas.filter((x) => !feita(x)).length;
  return (
    <main className="e-fazer">
      <header className="k-topo">
        <h2>{dataLonga(0)}</h2>
        <p>{[...d.eventos.map((e) => e.titulo), escolhidas.length ? (faltam ? `faltam ${num(faltam)}`.replace('faltam uma', 'falta uma') : 'combinado cumprido') : ''].filter(Boolean).join(' · ')}</p>
      </header>
      {!escolhidas.length && <Vazio d={d} />}
      <ol className="e-lista">
        {escolhidas.map((x) => (
          <li key={x.id} data-id={x.id} data-feita={feita(x) ? '' : undefined} data-saindo={d.saindo.has(x.id) ? '' : undefined}>
            <Caixa x={x} d={d} feita={feita(x)} />
            {x.t ? <button type="button" className="ln-abrir" onClick={() => d.abrir(x)}>{x.titulo}</button> : <span>{x.titulo}</span>}
            {!feita(x) && x.tom && <small data-tom={x.tom}>{x.fato}</small>}
          </li>
        ))}
      </ol>
      <Palavras gs={['habitos', 'resto', 'proximos', 'tempo', 'atras', 'feito']} g={g} setG={setG} d={d} verSemana={verSemana} resto={fora.length} />
      {g && <div className="e-gaveta"><Gaveta qual={g} d={d} resto={fora} /></div>}
      <Txt aoClicar={() => (setFazendo(false), setG(null))}>Mudar o combinado</Txt>
    </main>
  );
}
