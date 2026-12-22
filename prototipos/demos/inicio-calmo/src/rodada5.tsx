/* Rodada 5: sem lateral. Seis jeitos de abrir, por cima, o que não é de agora; hábitos são um eixo à parte (Ctx.lugarHab). */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icone } from '@geg-labs/react';
import { Criar } from '../../src/tela/criar';
import { IcArea, Painel } from '../../src/tela/controles';
import { ehRapida, type Tarefa } from '../../src/tela/dados';
import { acharTarefa } from '../../src/tela/detalhe';
import { Ic, IconeDeArea } from '../../src/tela/icones';
import { achatar } from '../../src/tela/inicio/grupos';
import { curto, dataLonga, diaDe } from '../../src/tela/inicio/pecas';
import { OpcoesPlano } from '../../src/tela/menu-linha';
import { GlifoStatus, pendente } from '../../src/tela/status';
import { DIAS } from '../../src/tela/visoes';
import { carga, duracao, Mai, nomeDia } from './combinado';
import { coisa, Txt, type Coisa, type Dia, type LugarHab } from './dia';
import { cumpre, Gat, HabLinhas, Item, Marca, pronto, Registro, resumoHabs, rotuloHab, fracaoHab, type PH } from './habitos3';
import { Linhas } from './linhas6';
import { Secao, useR3, type R3 } from './nucleo3';
import { Agenda, AnelAcao, HabFaixa, HabLista, origem, Progresso, Recolhe } from './rodada4';

type P = { d: Dia; verSemana: () => void };
export type Aba = 'replanejar' | 'semana' | 'tempo' | 'habitos' | 'feitas';
const NOME: Record<Aba, string> = { replanejar: 'Replanejar', semana: 'Semana', tempo: 'Tempo livre', habitos: 'Hábitos', feitas: 'Feitas hoje' };
const TITULO: Record<Aba, string> = { replanejar: 'Escolha um novo dia', semana: 'Próximos sete dias', tempo: 'Tarefas que cabem no seu tempo', habitos: 'Hábitos de hoje', feitas: 'Feitas hoje' };
export const icone = (a: Aba, tamanho = 18): ReactNode =>
  a === 'habitos' ? <Ic nome="repetir" tamanho={tamanho} /> : <Icone nome={({ replanejar: 'refresh', semana: 'cal', tempo: 'timer', feitas: 'check' } as const)[a]} tamanho={tamanho} />;
const plural = (n: number, um: string, varios: string) => (n === 1 ? um : `${n} ${varios}`);

/* ------------------------------------------------------------------ acrescentar: o mesmo da tela Tarefas */
function Nova({ r, dia = 0 }: { r: R3; dia?: number }) {
  const [aberto, setAberto] = useState(false);
  const [varias, setVarias] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  useEffect(() => setAncora(raiz.current?.closest<HTMLElement>('.moldura') ?? null), []);
  return (
    <div ref={raiz} className="v-nova">
      <Criar celular={r.celular} her={{ campos: { plano: { dia } }, pedePrazo: false, origem: [] }} tarefas={r.d.p.linhas} criar={r.d.p.acoes.criar} ancora={ancora}
        forma="linha-fim" modo={r.celular ? 'folha' : 'linha'} aberto={aberto} setAberto={setAberto} varias={varias} setVarias={setVarias} />
    </div>
  );
}

/* ------------------------------------------------------------------ replanejar: muda, avisa e continua ali até sair */
function LinhaReplan({ x, r }: { x: Coisa; r: R3 }) {
  const { d } = r;
  const t = x.t && acharTarefa(d.p.linhas, x.id)?.t;
  const plano: Tarefa['plano'] = x.obj ? d.planos[x.id] : t?.plano;
  const de: Tarefa['plano'] = x.t?.plano;
  const mudou = JSON.stringify(plano) !== JSON.stringify(de) || (!!x.obj && x.id in d.planos);
  const dia = !plano ? 'Sem dia' : 'dia' in plano ? Mai(plano.dia < 2 ? nomeDia(plano.dia) : curto(plano.dia)) : plano.semana === 0 ? 'Esta semana' : 'Próxima semana';
  const volta = () => (x.obj ? d.esquecer(x.id) : d.planejar(x, de));
  return (
    <div className="v-rep" data-mudou={mudou ? '' : undefined}>
      <Linhas semData xs={[t ? { ...x, t } : x]} r={r} rotulo={x.titulo} />
      <p aria-live="polite">
        {mudou ? <span key={dia} className="v-mudou"><Icone nome="check" tamanho={14} />{plano ? `Foi para ${plano && 'semana' in plano && plano.semana > 0 ? 'a ' : ''}${dia.toLowerCase()}` : 'Ficou sem dia'}<Txt aoClicar={volta}>Desfazer</Txt></span> : origem(x)}
      </p>
      <Painel rotulo={`Novo dia para ${x.titulo}`} titulo="Novo dia" largura={264} folha={r.celular}
        gatilho={<Gat className="v-dia" aria-label={`Novo dia para ${x.titulo}: ${mudou ? dia : 'escolher'}`}>{mudou ? dia : 'Escolher dia'}<Icone nome="chevd" tamanho={14} /></Gat>}>
        {(fechar) => <OpcoesPlano valor={mudou ? plano : undefined} fechar={fechar} escolher={(p) => d.planejar(x, p)} semPlano />}
      </Painel>
    </div>
  );
}
function Replanejar({ r }: { r: R3 }) {
  // A lista é a de quando a seção abriu: quem mudou de dia só sai na próxima vez.
  const [xs] = useState(() => r.replanejar);
  const [sug] = useState(() => new Map(r.m.sugestao));
  if (!xs.length) return <p className="k-nada">Nenhuma tarefa ficou para trás.</p>;
  const faltam = r.replanejar.filter((x) => xs.some((y) => y.id === x.id));
  return (
    <>
      <div className="v-reps">{xs.map((x) => <LinhaReplan key={x.id} x={x} r={r} />)}</div>
      <p className="r-nota">
        {faltam.length ? <Txt aoClicar={() => faltam.forEach((x) => r.d.planejar(x, { dia: sug.get(x.id) ?? 0 }))}>Sugerir um dia para {faltam.length === xs.length ? 'todas' : `as ${faltam.length} que faltam`}</Txt> : <span>Todas têm um novo dia. Elas saem daqui quando você fechar.</span>}
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ semana inteira, na largura toda */
function Semana({ r }: { r: R3 }) {
  const [de, setDe] = useState(0);
  const dias = [0, 1, 2, 3, 4, 5, 6].map((n) => n + de);
  const doDia = (n: number) => (n === 0 ? [...r.plano, ...r.vencem] : r.m.doDia(n));
  const soltas = achatar(r.d.p.linhas).filter(({ t }) => pendente(t.status) && t.plano && 'semana' in t.plano && t.plano.semana === 0 && !(t.prazo != null && t.prazo < 7)).map((i) => coisa(i));
  return (
    <div className="v-semana lista" data-cor={(r.c.prefs as { fazendo: string }).fazendo}>
      <nav aria-label="Trocar de semana">
        <button type="button" className="r-bt v-ant" aria-label="Sete dias antes" disabled={de === 0} onClick={() => setDe(de - 7)}><Icone nome="chev" tamanho={16} /></button>
        <span>{curto(de)} a {curto(de + 6)}</span>
        <button type="button" className="r-bt" aria-label="Sete dias depois" onClick={() => setDe(de + 7)}><Icone nome="chev" tamanho={16} /></button>
      </nav>
      <div className="v-dias">
        {dias.map((n) => {
          const xs = doDia(n);
          const ev = r.d.agenda.filter((e) => e.dia === n);
          return (
            <section key={n} aria-label={nomeDia(n)} data-hoje={n === 0 ? '' : undefined} {...r.m.soltar(n)}>
              <header><small>{n === 0 ? 'hoje' : DIAS[diaDe(n).getDay()]}</small><b>{diaDe(n).getDate()}</b>{xs.length > 0 && <small>{duracao(carga(xs))}</small>}</header>
              {ev.map((e) => <p key={e.id}>{e.titulo}</p>)}
              <ul>
                {xs.map((x) => (
                  <li key={x.id} data-saindo={r.d.saindo.has(x.id) ? '' : undefined} {...r.m.pegar(x)}>
                    <button type="button" aria-label={`Concluir ${x.titulo}`} onClick={() => r.mudar(x.id, { status: 'done' })}><GlifoStatus s={r.tarefa(x).status} /></button>
                    <button type="button" lang="pt-BR" onClick={() => x.t && r.d.abrir(x)}>{x.titulo} <IcArea a={x.area} tam={13} /></button>
                  </li>
                ))}
              </ul>
              {!xs.length && !ev.length && <span className="v-livre">livre</span>}
            </section>
          );
        })}
      </div>
      {de === 0 && soltas.length > 0 && <Secao titulo="Nesta semana, sem dia" n={soltas.length}><Linhas xs={soltas} r={r} rotulo="Nesta semana, sem dia" /></Secao>}
    </div>
  );
}

/* ------------------------------------------------------------------ tempo livre */
function Tempo({ r, inicial = null }: { r: R3; inicial?: number | null }) {
  const [min, setMin] = useState<number | null>(inicial);
  const [outro, setOutro] = useState(false);
  const cabem = r.d.sugestoes.filter(({ t }) => min == null || ehRapida(t, min)).slice(0, 8).map((s) => coisa(s));
  const B = (v: number | null, t: string) => <button key={t} type="button" aria-pressed={min === v && !outro} onClick={() => { setOutro(false); setMin(min === v ? null : v); }}>{t}</button>;
  return (
    <>
      <div className="u-tempos" role="group" aria-label="Quanto tempo você tem">
        {B(null, 'Qualquer')}{[15, 30, 60].map((v) => B(v, duracao(v)))}
        {outro ? <label><input autoFocus inputMode="numeric" aria-label="Minutos" placeholder="45" onChange={(e) => { const n = parseInt(e.target.value, 10); setMin(n > 0 ? n : null); }} /> min</label>
          : <button type="button" aria-label="Outro tempo" title="Outro tempo" onClick={() => { setOutro(true); setMin(null); }}><Icone nome="plus" tamanho={15} /></button>}
      </div>
      {cabem.length ? <Linhas xs={cabem} r={r} rotulo="Tarefas que cabem" fim={(x) => <MaisHoje x={x} r={r} />} /> : <p className="k-nada">Nenhuma tarefa com estimativa cabe nesse tempo.</p>}
    </>
  );
}
const MaisHoje = ({ x, r }: { x: Coisa; r: R3 }) => (
  <button type="button" className="u-mais" title="Pôr no plano de hoje" aria-label={`Pôr ${x.titulo} no plano de hoje`} onClick={() => r.m.mover(x, 0)}><Icone nome="plus" tamanho={16} /></button>
);
export function Conteudo({ a, r, tempo }: { a: Aba; r: R3; tempo?: number | null }) {
  if (a === 'replanejar') return <Replanejar r={r} />;
  if (a === 'semana') return <Semana r={r} />;
  if (a === 'tempo') return <Tempo r={r} inicial={tempo} />;
  if (a === 'habitos') return <HabLista hs={r.hs} celular={r.celular} />;
  return r.feitas.length ? <Linhas xs={r.feitas} r={r} rotulo="Feitas hoje" /> : <p className="k-nada">Nada concluído ainda.</p>;
}
/** Seção aberta. `presa`: tem o fundo do botão que a abriu. */
const Aberta = ({ a, r, fechar, presa, tempo }: { a: Aba; r: R3; fechar?: () => void; presa?: boolean; tempo?: number | null }) => (
  <section key={a} className="v-aberta" data-presa={presa ? '' : undefined} data-a={a} aria-label={TITULO[a]}>
    <header><h3>{TITULO[a]}</h3>{fechar && <button type="button" className="r-bt" aria-label="Fechar" onClick={fechar}><Icone nome="x" tamanho={15} /></button>}</header>
    <Conteudo a={a} r={r} tempo={tempo} />
  </section>
);

/* ------------------------------------------------------------------ hábitos: sete lugares */
const Pilulas = ({ hs, celular }: PH) => (
  <ul className="v-pilulas" aria-label="Hábitos de hoje">
    {hs.lista.map((h) => (
      <Item key={h.id} h={h} className="v-pil">
        <i style={{ width: `${pronto(h) ? 100 : fracaoHab(h) * 100}%` }} />
        <Marca h={h} hs={hs} celular={celular} classe="v-pil-b">{pronto(h) ? <Icone nome="check" tamanho={15} /> : <IconeDeArea nome={h.icone} tamanho={15} estilo="contorno" />}{h.nome}</Marca>
        <Registro h={h} hs={hs} celular={celular}>{rotuloHab(h)}</Registro>
      </Item>
    ))}
  </ul>
);
function Faltam({ hs, celular }: PH) {
  const ok = hs.lista.filter((h) => pronto(h) || h.hoje === 'pulado').map((h) => h.id);
  const [fora, setFora] = useState(ok);
  const [ver, setVer] = useState(false);
  const chave = ok.join();
  // O recém-registrado fica um instante, para o toque ter resposta, e então sai.
  useEffect(() => { const t = setTimeout(() => setFora(chave ? chave.split(',') : []), 1100); return () => clearTimeout(t); }, [chave]);
  const lista = hs.lista.filter((h) => ver || !fora.includes(h.id) || !ok.includes(h.id));
  return (
    <div className="v-faltam">
      {lista.length > 0 && <HabFaixa hs={{ ...hs, lista }} celular={celular} />}
      {fora.length > 0 && <button type="button" className="k-txt" aria-expanded={ver} onClick={() => setVer(!ver)}><Icone nome="chev" tamanho={13} />{lista.length ? plural(ok.length, '1 já registrado', 'já registrados') : 'Todos os hábitos registrados'}</button>}
    </div>
  );
}
export const Barra = ({ hs, celular }: PH) => (
  <ul className="v-barra" aria-label="Hábitos de hoje">
    {hs.lista.map((h) => <Item key={h.id} h={h} className="hb-an"><AnelAcao h={h} hs={hs} celular={celular} tam={34} /><Registro h={h} hs={hs} celular={celular}><b>{h.nome}</b></Registro></Item>)}
  </ul>
);
const Grade = ({ hs, celular }: PH) => (
  <div className="v-grade" role="table" aria-label="Hábitos nos últimos sete dias">
    <div role="row"><span />{[-6, -5, -4, -3, -2, -1, 0].map((n) => <small key={n} role="columnheader" data-hoje={n === 0 ? '' : undefined}>{n === 0 ? 'hoje' : DIAS[diaDe(n).getDay()]}<b>{diaDe(n).getDate()}</b></small>)}</div>
    <ul>
      {hs.lista.map((h) => (
        <Item key={h.id} h={h} className="v-gr">
          <span><b>{h.nome}</b><Registro h={h} hs={hs} celular={celular}>{rotuloHab(h)}</Registro></span>
          {h.antes.map((v, i) => <button key={i} type="button" data-v={v === 'pulado' ? 'pulado' : cumpre(h, v) ? 'ok' : v ? 'parte' : undefined} aria-label={`${h.nome}, ${curto(i - 6)}: ${v === 'pulado' ? 'pulado' : cumpre(h, v) ? 'feito' : v ? 'em parte' : 'sem registro'}`} onClick={() => hs.porAntes(h, i)}><i /></button>)}
          <AnelAcao h={h} hs={hs} celular={celular} tam={28} />
        </Item>
      ))}
    </ul>
  </div>
);
/** Onde os hábitos entram: a escolha da página ou, em "layout", a da própria estrutura. */
export function useHab(r: R3, natural: LugarHab | 'secao') {
  const escolha = r.c.lugarHab;
  const lugar = escolha === 'layout' ? natural : escolha;
  const p: PH = { hs: r.hs, celular: r.celular };
  return {
    secao: lugar === 'secao',
    titulo: lugar === 'titulo',
    topo: lugar === 'aneis' ? <HabFaixa {...p} /> : lugar === 'pilulas' ? <Pilulas {...p} /> : lugar === 'faltam' ? <Faltam {...p} /> : lugar === 'grade' ? <Grade {...p} /> : null,
    lista: lugar === 'lista' ? <div className="v-hablinhas"><HabLinhas {...p} /></div> : null,
    pe: lugar === 'barra' ? <Barra {...p} /> : null,
  };
}
type Hab = ReturnType<typeof useHab>;

/* ------------------------------------------------------------------ o que todas têm */
function Topo({ r, h, children }: { r: R3; h: Hab; children?: ReactNode }) {
  const [ver, setVer] = useState(false);
  return (
    <>
      <header className="v-topo">
        <h2>{dataLonga(0)}</h2>
        {h.titulo && <button type="button" className="v-habbt" aria-expanded={ver} onClick={() => setVer(!ver)}><Ic nome="repetir" tamanho={16} /><span>Hábitos</span> <b>{resumoHabs(r.hs).replace(' de ', '/')}</b><Icone nome="chevd" tamanho={14} /></button>}
        {children}
      </header>
      {h.titulo && ver && <Aberta a="habitos" r={r} fechar={() => setVer(false)} presa />}
    </>
  );
}
function Recado({ r, abrir }: { r: R3; abrir?: () => void }) {
  const v = r.vencem, q = r.replanejar.length;
  if (!v.length && !q) return <p className="r-resumo">{r.fim ? 'Você terminou tudo o que planejou para hoje.' : r.plano.length ? `${r.plano.length === 1 ? 'Falta 1 tarefa' : `Faltam ${r.plano.length} tarefas`} para terminar o seu dia.` : 'Você ainda não planejou nada para hoje.'}</p>;
  const t = plural(q, 'Uma tarefa', 'tarefas');
  return (
    <p className="r-resumo">
      {v.length > 0 && <><b>{v.length === 1 ? v[0]!.titulo : `${v.length} tarefas`}</b> {v.length === 1 ? 'vence' : 'vencem'} hoje e ainda não {v.length === 1 ? 'está' : 'estão'} no seu plano. </>}
      {q > 0 && <>{abrir ? <button type="button" className="u-link" onClick={abrir}>{t}</button> : t} {q === 1 ? 'precisa' : 'precisam'} de um novo dia.</>}
    </p>
  );
}
export function Hoje({ r, h }: { r: R3; h: Hab }) {
  return (
    <>
      {h.topo}
      <Secao titulo="Plano de hoje" lado={<Progresso r={r} />} {...r.m.soltar(0)}>
        {r.plano.length > 0 ? <Linhas xs={r.plano} r={r} rotulo="Plano de hoje" ordena /> : <p className="k-nada">{r.fim ? 'Tudo feito por hoje.' : 'Nada planejado ainda.'}</p>}
        <Nova r={r} />
      </Secao>
      {h.lista && <Secao titulo="Hábitos">{h.lista}</Secao>}
      {r.vencem.length > 0 && <Secao titulo="Vence hoje, fora do plano" n={r.vencem.length} classe="r-vencem"><Linhas xs={r.vencem} r={r} rotulo="Vence hoje, fora do plano" fim={(x) => <MaisHoje x={x} r={r} />} /></Secao>}
      {h.pe}
    </>
  );
}
export const conta = (a: Aba, r: R3) => (a === 'replanejar' ? r.replanejar.length || '' : a === 'feitas' ? r.feitas.length || '' : a === 'habitos' ? resumoHabs(r.hs).replace(' de ', '/') : '');
const abas = (h: Hab): Aba[] => ['replanejar', 'semana', 'tempo', ...(h.secao ? (['habitos'] as const) : []), 'feitas'];
/** Uma seção aberta por vez; abrir a mesma fecha. Se os hábitos saírem das seções, a deles fecha. */
function useAba(h: Hab) {
  const [a, setA] = useState<Aba | null>(null);
  const aba = a === 'habitos' && !h.secao ? null : a;
  return [aba, (n: Aba | null) => setA(n === aba ? null : n)] as const;
}

/* ------------------------------------------------------------------ T · faixa que abre */
export function FaixaQueAbre({ d, verSemana }: P) {
  const r = useR3(d, verSemana), h = useHab(r, 'secao');
  const [aba, ir] = useAba(h);
  return (
    <div className="r v" data-larga={aba === 'semana' ? '' : undefined}>
      <Topo r={r} h={h} /><Recado r={r} abrir={() => ir('replanejar')} />{aba !== 'semana' && <Agenda r={r} />}
      <div className="v-faixa" data-aberta={aba ?? undefined}>
        <div role="group" aria-label="Mais do dia">
          {abas(h).map((a) => <button key={a} type="button" aria-expanded={aba === a} onClick={() => ir(a)}>{icone(a)}<span>{NOME[a]}</span>{conta(a, r) !== '' && <small>{conta(a, r)}</small>}</button>)}
        </div>
        {aba && <Aberta key={aba} a={aba} r={r} presa />}
      </div>
      {aba !== 'semana' && <Hoje r={r} h={h} />}
    </div>
  );
}
/* ------------------------------------------------------------------ U · abas, como em Tarefas */
export function AbasNoTopo({ d, verSemana }: P) {
  const r = useR3(d, verSemana), h = useHab(r, 'aneis');
  const [aba, setAba] = useState<Aba | 'hoje'>('hoje');
  const lista: (Aba | 'hoje')[] = ['hoje', 'semana', 'replanejar', 'tempo', 'feitas'];
  return (
    <div className="r v" data-larga={aba === 'semana' ? '' : undefined}>
      <Topo r={r} h={h} />
      <div className="v-abas" role="tablist" aria-label="Partes do dia">
        {lista.map((a) => <button key={a} type="button" role="tab" aria-selected={aba === a} onClick={() => setAba(a)}>{a === 'hoje' ? 'Hoje' : NOME[a]}{a !== 'hoje' && conta(a, r) !== '' && <small>{conta(a, r)}</small>}</button>)}
      </div>
      {aba === 'hoje' ? <><Recado r={r} abrir={() => setAba('replanejar')} /><Agenda r={r} /><Hoje r={r} h={h} /></> : <div key={aba} className="v-pagina"><Conteudo a={aba} r={r} /></div>}
    </div>
  );
}
/* ------------------------------------------------------------------ V · a frase abre */
export function FraseQueAbre({ d, verSemana }: P) {
  const r = useR3(d, verSemana), h = useHab(r, 'secao');
  const [aba, ir] = useAba(h);
  const T = (a: Aba, t: string) => <button type="button" className="v-trecho" aria-expanded={aba === a} onClick={() => ir(a)}>{t}<Icone nome="chevd" tamanho={13} /></button>;
  const f = r.feitas.length, q = r.replanejar.length;
  return (
    <div className="r v" data-larga={aba === 'semana' ? '' : undefined}>
      <Topo r={r} h={h} />
      <p className="v-frase">
        {f > 0 ? <>Você já fez {T('feitas', plural(f, '1 tarefa', 'tarefas'))}</> : 'Seu dia está começando'}
        {h.secao && <> {f > 0 ? 'e registrou' : 'e você registrou'} {T('habitos', `${resumoHabs(r.hs)} hábitos`)}</>}.{' '}
        {q > 0 && <>{T('replanejar', plural(q, 'Uma tarefa', 'tarefas'))} {q === 1 ? 'precisa' : 'precisam'} de um novo dia. </>}
        Veja {T('semana', 'a semana')} ou {T('tempo', 'o que cabe num tempo livre')}.
      </p>
      {aba && <Aberta key={aba} a={aba} r={r} fechar={() => ir(null)} presa />}
      {aba !== 'semana' && <><Agenda r={r} /><Hoje r={r} h={h} /></>}
    </div>
  );
}
/* ------------------------------------------------------------------ W · blocos com prévia */
export function BlocosComPrevia({ d, verSemana }: P) {
  const r = useR3(d, verSemana), h = useHab(r, 'secao');
  const [aba, ir] = useAba(h);
  const [tempo, setTempo] = useState<number | null>(null);
  const n = r.replanejar;
  const dias = [0, 1, 2, 3, 4, 5, 6].map((x) => (x === 0 ? r.plano.length + r.vencem.length : r.m.doDia(x).length));
  const max = Math.max(1, ...dias);
  const B = (a: Aba, previa: ReactNode, solta?: ReactNode) => (
    <div key={a} data-aberta={aba === a ? '' : undefined}>
      <button type="button" aria-expanded={aba === a} onClick={() => { setTempo(null); ir(a); }}><span className="v-bl-t">{NOME[a]}{conta(a, r) !== '' && <small>{conta(a, r)}</small>}<Icone nome="chevd" tamanho={14} /></span>{previa}</button>
      {solta}
    </div>
  );
  return (
    <div className="r v" data-larga={aba === 'semana' ? '' : undefined}>
      <Topo r={r} h={h} /><Recado r={r} abrir={() => ir('replanejar')} />{aba !== 'semana' && <Agenda r={r} />}
      <div className="v-blocos">
        {B('replanejar', <span className="v-bl-p">{n.length ? n.slice(0, 2).map((x) => <span key={x.id}>{x.titulo}</span>) : 'Nada ficou para trás'}</span>)}
        {B('semana', <span className="v-bl-b" aria-hidden="true">{dias.map((q, i) => <span key={i} data-hoje={i === 0 ? '' : undefined}><i style={{ height: 4 + (q / max) * 22 }} />{DIAS[diaDe(i).getDay()]![0]}</span>)}</span>)}
        {B('tempo', null, <span className="v-bl-m">{[15, 30, 60].map((m) => <button key={m} type="button" onClick={() => { setTempo(m); if (aba !== 'tempo') ir('tempo'); }}>{duracao(m)}</button>)}</span>)}
        {h.secao ? B('habitos', null, <ul className="v-bl-h">{r.hs.lista.map((x) => <Item key={x.id} h={x} className=""><AnelAcao h={x} hs={r.hs} celular={r.celular} tam={22} /></Item>)}</ul>)
          : B('feitas', <span className="v-bl-p">{r.feitas.length ? r.feitas.slice(0, 2).map((x) => <span key={x.id}>{x.titulo}</span>) : 'Nada ainda'}</span>)}
      </div>
      {aba && <Aberta key={`${aba}${tempo}`} a={aba} r={r} fechar={() => ir(null)} presa tempo={tempo} />}
      {aba !== 'semana' && <Hoje r={r} h={h} />}
      {aba !== 'semana' && h.secao && r.feitas.length > 0 && <Recolhe titulo="Feitas hoje" n={r.feitas.length}><Linhas xs={r.feitas} r={r} rotulo="Feitas hoje" /></Recolhe>}
    </div>
  );
}
/* ------------------------------------------------------------------ X · os dias são o menu */
export function DiasNoTopo({ d, verSemana }: P) {
  const r = useR3(d, verSemana), h = useHab(r, 'lista');
  const [dia, setDia] = useState<number | 'tras' | 'semana'>(0);
  const xs = typeof dia === 'number' && dia > 0 ? r.m.doDia(dia) : [];
  const ev = r.d.agenda.filter((e) => e.dia === dia);
  return (
    <div className="r v" data-larga={dia === 'semana' ? '' : undefined}>
      <Topo r={r} h={h} />
      <div className="v-tempo" role="tablist" aria-label="Dias">
        <button type="button" role="tab" aria-selected={dia === 'tras'} onClick={() => setDia('tras')}><small>para trás</small><b>{r.replanejar.length}</b><small>{r.replanejar.length ? 'replanejar' : 'em dia'}</small></button>
        {[0, 1, 2, 3, 4, 5, 6].map((n) => {
          const q = n === 0 ? r.plano.length + r.vencem.length : r.m.doDia(n).length;
          const e = r.d.agenda.filter((x) => x.dia === n);
          return (
            <button key={n} type="button" role="tab" aria-selected={dia === n} data-hoje={n === 0 ? '' : undefined} title={e.map((x) => x.titulo).join(', ') || undefined} onClick={() => setDia(n)} {...r.m.soltar(n)}>
              <small>{n === 0 ? 'hoje' : DIAS[diaDe(n).getDay()]}</small><b>{diaDe(n).getDate()}</b><small>{q ? plural(q, '1 tarefa', 'tarefas') : 'livre'}</small>{e.length > 0 && <i aria-label="Tem evento" />}
            </button>
          );
        })}
        <button type="button" role="tab" aria-selected={dia === 'semana'} onClick={() => setDia('semana')}><small>ver</small><Icone nome="cal" tamanho={19} /><small>semana</small></button>
      </div>
      {dia === 0 ? (
        <>
          <Recado r={r} abrir={() => setDia('tras')} /><Agenda r={r} so={0} /><Hoje r={r} h={h} />
          <Recolhe titulo="Tempo livre"><Tempo r={r} /></Recolhe>
          {r.feitas.length > 0 && <Recolhe titulo="Feitas hoje" n={r.feitas.length}><Linhas xs={r.feitas} r={r} rotulo="Feitas hoje" /></Recolhe>}
        </>
      ) : dia === 'tras' ? <Aberta key="r" a="replanejar" r={r} /> : dia === 'semana' ? <Aberta key="s" a="semana" r={r} /> : (
        <Secao key={dia} titulo={dia === 1 ? 'Amanhã' : dataLonga(dia)} lado={xs.length ? <small className="r-cabe">{duracao(carga(xs))}</small> : undefined}>
          {ev.length > 0 && <Agenda r={r} so={dia} />}
          {xs.length > 0 ? <Linhas xs={xs} r={r} rotulo={nomeDia(dia)} /> : <p className="k-nada">Nada planejado.</p>}
          <Nova key={dia} r={r} dia={dia} />
        </Secao>
      )}
    </div>
  );
}
/* ------------------------------------------------------------------ Y · linhas que abrem */
export function LinhasQueAbrem({ d, verSemana }: P) {
  const r = useR3(d, verSemana), h = useHab(r, 'secao');
  const [ab, setAb] = useState<Set<Aba>>(() => new Set());
  const alternar = (a: Aba) => setAb((s) => { const n = new Set(s); if (!n.delete(a)) n.add(a); return n; });
  const semana = [1, 2, 3, 4, 5, 6].reduce((s, n) => s + r.m.doDia(n).length, 0);
  const resumo: Record<Aba, ReactNode> = {
    replanejar: r.replanejar.length ? r.replanejar.slice(0, 3).map((x) => x.titulo).join(', ') : 'nada ficou para trás',
    semana: `${plural(semana, '1 tarefa', 'tarefas')} nos próximos dias`,
    tempo: '15 min, 30 min, 1 h ou outro', habitos: null,
    feitas: r.feitas.slice(0, 3).map((x) => x.titulo).join(', ') || 'nada ainda',
  };
  return (
    <div className="r v" data-larga={ab.has('semana') ? '' : undefined}>
      <Topo r={r} h={h} /><Recado r={r} abrir={() => alternar('replanejar')} /><Agenda r={r} />
      <div className="v-linhas">
        {abas(h).map((a) => (
          <div key={a} data-aberta={ab.has(a) ? '' : undefined}>
            <div>
              <button type="button" aria-expanded={ab.has(a)} onClick={() => alternar(a)}><Icone nome="chev" tamanho={14} /><b>{NOME[a]}</b>{conta(a, r) !== '' && <small>{conta(a, r)}</small>}{resumo[a] && <span>{resumo[a]}</span>}</button>
              {a === 'habitos' && !ab.has(a) && <ul className="v-bl-h">{r.hs.lista.map((x) => <Item key={x.id} h={x} className=""><AnelAcao h={x} hs={r.hs} celular={r.celular} tam={26} /></Item>)}</ul>}
            </div>
            {ab.has(a) && <div className="v-dentro"><Conteudo a={a} r={r} /></div>}
          </div>
        ))}
      </div>
      <Hoje r={r} h={h} />
    </div>
  );
}
