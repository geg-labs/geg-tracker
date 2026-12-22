/* Rodada 4: uma coluna só (M) com a lateral da O. Os botões da lateral ficam sempre no mesmo lugar, à direita. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icone } from '@geg-labs/react';
import { CampoData } from '../../src/tela/calendario';
import { deIso } from '../../src/tela/detalhe';
import { ehRapida } from '../../src/tela/dados';
import { curto, dataLonga, diaDe } from '../../src/tela/inicio/pecas';
import { Ic, IconeDeArea } from '../../src/tela/icones';
import { DIAS } from '../../src/tela/visoes';
import { carga, duracao, Mai, nomeDia } from './combinado';
import { coisa, Txt, type Coisa, type Dia } from './dia';
import { Anel, Dias, Item, Marca, Registro, resumoHabs, rotuloHab, pronto, type HabHoje, type PH } from './habitos3';
import { Secao, Tarefas, useR3, type R3 } from './nucleo3';

type P = { d: Dia; verSemana: () => void };
const ha = (d: number) => (d === -1 ? 'ontem' : `há ${-d} dias`);
const plural = (n: number, um: string, varios: string) => (n === 1 ? um : `${n} ${varios}`);

/* ------------------------------------------------------------------ frase: só o que pede atenção */
function Recado({ r, abrir }: { r: R3; abrir: () => void }) {
  const v = r.vencem, q = r.replanejar.length;
  if (!v.length && !q)
    return <p className="r-resumo">{r.fim ? 'Você terminou tudo o que planejou para hoje.' : r.plano.length ? (r.feitas.length ? `${r.plano.length === 1 ? 'Falta 1 tarefa' : `Faltam ${r.plano.length} tarefas`} para terminar o seu dia.` : `Você planejou ${plural(r.plano.length, 'uma tarefa', 'tarefas')} para hoje.`) : 'Você ainda não planejou nada para hoje.'}</p>;
  return (
    <p className="r-resumo">
      {v.length > 0 && <>{v.length === 1 ? <b>{v[0]!.titulo}</b> : <b>{v.length} tarefas</b>} {v.length === 1 ? 'vence' : 'vencem'} hoje e ainda não {v.length === 1 ? 'está' : 'estão'} no seu plano. </>}
      {q > 0 && <><button type="button" className="u-link" onClick={abrir}>{plural(q, 'Uma tarefa', 'tarefas')}</button> {q === 1 ? 'precisa' : 'precisam'} de um novo dia.</>}
    </p>
  );
}

/* ------------------------------------------------------------------ agenda: hoje e os próximos sete dias */
export function Agenda({ r, ate = 7, so }: { r: R3; ate?: number; so?: number }) {
  const evs = r.d.agenda.filter((e) => (so != null ? e.dia === so : e.dia >= 0 && e.dia <= ate));
  // O mesmo evento em dias seguidos vira um só, com começo e fim.
  const juntos: { titulo: string; de: number; ate: number }[] = [];
  for (const e of [...evs].sort((a, b) => a.dia - b.dia)) {
    const antes = juntos.find((j) => j.titulo === e.titulo && j.ate === e.dia - 1);
    if (antes) antes.ate = e.dia;
    else juntos.push({ titulo: e.titulo, de: e.dia, ate: e.dia });
  }
  if (!juntos.length) return null;
  const sem = (d: number) => DIAS[diaDe(d).getDay()];
  return (
    <ul className="u-agenda" aria-label="Eventos">
      {juntos.map((j) => (
        <li key={j.titulo + j.de} data-hoje={j.de === 0 ? '' : undefined}>
          <span className="u-folhinha" aria-hidden="true"><small>{sem(j.de)}</small><b>{diaDe(j.de).getDate()}</b></span>
          <span><b>{j.titulo}</b><small>{j.de === 0 ? 'hoje' : j.ate > j.de ? `${sem(j.de)} e ${sem(j.ate)}` : j.de === 1 ? 'amanhã' : `em ${j.de} dias`}</small></span>
          {/anivers/i.test(j.titulo) && <span className="u-tipo"><IconeDeArea nome="presente" tamanho={15} estilo="contorno" /></span>}
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ hábitos */
/** Ao apontar, o ícone vira o que o toque faz: concluir (✓) ou somar (+). */
export function AnelAcao({ h, hs, celular, tam }: PH & { h: HabHoje; tam: number }) {
  const soma = h.tipo === 'quantidade';
  return (
    <Marca h={h} hs={hs} celular={celular} classe="hb-marca u-anel">
      <Anel h={h} tam={tam} icone />
      <svg className="u-acao" viewBox="0 0 16 16" aria-hidden="true" data-pronto={pronto(h) ? '' : undefined}>
        <path d={soma ? 'M8 3.500v9M3.500 8h9' : h.tipo === 'escala' ? 'M4 12l.7-2.600 5.900-5.900 1.900 1.900-5.900 5.900z' : h.hoje === 1 ? 'M4 7h5.500a2.800 2.800 0 0 1 0 5.600H7M6.300 4.300L3.600 7l2.700 2.700' : 'M3.600 8.400l2.900 2.900 5.900-6.300'} />
      </svg>
    </Marca>
  );
}
export const HabFaixa = ({ hs, celular }: PH) => (
  <ul className="hb-aneis u-habs" aria-label="Hábitos de hoje">
    {hs.lista.map((h) => (
      <Item key={h.id} h={h} className="hb-an">
        <AnelAcao h={h} hs={hs} celular={celular} tam={38} />
        <span><b>{h.nome}</b><Registro h={h} hs={hs} celular={celular}>{rotuloHab(h)}</Registro></span>
      </Item>
    ))}
  </ul>
);
export const HabLista = ({ hs, celular }: PH) => (
  <ul className="u-hablista" aria-label="Hábitos de hoje">
    {hs.lista.map((h) => (
      <Item key={h.id} h={h} className="hb-an">
        <AnelAcao h={h} hs={hs} celular={celular} tam={38} />
        <span><b>{h.nome}</b><Registro h={h} hs={hs} celular={celular}>{rotuloHab(h)}</Registro></span>
        <Dias h={h} />
      </Item>
    ))}
  </ul>
);

/* ------------------------------------------------------------------ progresso do que foi proposto */
export function Progresso({ r }: { r: R3 }) {
  const f = r.feitas.length, t = f + r.plano.length;
  if (!t) return null;
  return (
    <span className="u-prog" role="img" aria-label={`${f} de ${t} tarefas feitas`}>
      <span><i style={{ width: `${(f / t) * 100}%` }} /></span>{f} de {t} feitas
    </span>
  );
}

/* ------------------------------------------------------------------ recolher pela esquerda */
export function Recolhe({ titulo, n, aberta: inicial, lado, children, ...r }: { titulo: string; n?: number; aberta?: boolean; lado?: ReactNode; children: ReactNode } & Record<string, unknown>) {
  const [aberta, setAberta] = useState(!!inicial);
  return (
    <section className="r-sec u-rec" aria-label={titulo} {...r}>
      <h3><button type="button" aria-expanded={aberta} onClick={() => setAberta(!aberta)}><Icone nome="chev" tamanho={14} />{titulo}{n ? <small>{n}</small> : null}</button>{lado}</h3>
      {aberta && children}
    </section>
  );
}

/* ------------------------------------------------------------------ replanejar: de onde veio e para onde vai */
export function origem(x: Coisa): string {
  if (x.obj) return `Objetivo abaixo do ritmo: ${x.fato}`;
  const plano = x.t?.plano && 'dia' in x.t.plano ? x.t.plano.dia : undefined;
  const prazo = x.t?.prazo;
  const p = plano != null ? `planejada para ${curto(plano)}` : 'sem dia planejado';
  return prazo != null && prazo < 0 ? `Venceu ${ha(prazo)}, ${p}` : `${Mai(p)}, ${ha(plano!)}`;
}
function EscolherDia({ x, r, depois }: { x: Coisa; r: R3; depois: () => void }) {
  const ir = (n: number) => { r.m.mover(x, n); depois(); };
  const sug = r.m.sugestao.get(x.id);
  return (
    <div className="u-dias" role="group" aria-label={`Novo dia para ${x.titulo}`}>
      <div>
        {[0, 1, 2, 3, 4, 5, 6].map((n) => {
          const q = n === 0 ? r.plano.length : r.m.doDia(n).length;
          return (
            <button key={n} type="button" className="r-fd" data-hoje={n === 0 ? '' : undefined} onClick={() => ir(n)} aria-label={`${nomeDia(n)}, ${q} tarefas${sug === n ? ', sugerido' : ''}`}>
              <small>{n === 0 ? 'hoje' : DIAS[diaDe(n).getDay()]}</small><b>{diaDe(n).getDate()}</b><small>{q || '–'}</small>{sug === n && <i aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      <p><span className="u-leg"><i aria-hidden="true" />sugestão</span><CampoData valor={null} aoEscolher={(d) => ir(deIso(d))} /></p>
    </div>
  );
}
function PainelReplanejar({ r }: { r: R3 }) {
  const xs = r.replanejar;
  const [qual, setQual] = useState<string | null>(xs[0]?.id ?? null);
  if (!xs.length) return <p className="k-nada">Nenhuma tarefa ficou para trás.</p>;
  const grupos: [string, Coisa[]][] = [
    ['Passaram do prazo', xs.filter((x) => x.tom === 'venceu')],
    ['Planejadas e não feitas', xs.filter((x) => x.tom !== 'venceu' && !x.obj)],
    ['De objetivos do mês', xs.filter((x) => x.obj)],
  ];
  const ordem = grupos.flatMap(([, g]) => g);
  const proxima = (x: Coisa) => setQual(ordem[ordem.findIndex((y) => y.id === x.id) + 1]?.id ?? null);
  return (
    <>
      {grupos.map(([t, g]) => g.length > 0 && (
        <Secao key={t} titulo={t} n={g.length}>
          <Tarefas novo xs={g} r={r} rotulo={t} estreita embaixo={(x) => (
            <div className="u-origem">
              <button type="button" aria-expanded={qual === x.id} aria-label={`${origem(x)}. Escolher novo dia para ${x.titulo}`} onClick={() => setQual(qual === x.id ? null : x.id)}><Icone nome="chev" tamanho={13} />{origem(x)}</button>
              {qual === x.id && <EscolherDia x={x} r={r} depois={() => proxima(x)} />}
            </div>
          )} />
        </Secao>
      ))}
      {xs.length > 1 && <p className="r-nota"><Txt aoClicar={r.usarSugestoes}>Usar a sugestão em todas</Txt></p>}
    </>
  );
}

/* ------------------------------------------------------------------ os outros painéis */
function PainelDias({ r, verSemana }: { r: R3; verSemana: () => void }) {
  return (
    <>
      {[1, 2, 3, 4, 5, 6, 7].map((n) => {
        const xs = r.m.doDia(n);
        const ev = r.d.agenda.filter((e) => e.dia === n);
        return (
          <Recolhe key={n} titulo={n === 1 ? 'Amanhã' : Mai(nomeDia(n))} n={xs.length} aberta={n < 4 && xs.length + ev.length > 0} {...r.m.soltar(n)}
            lado={xs.length > 0 ? <small className="r-cabe">{duracao(carga(xs))}</small> : <small className="r-cabe">livre</small>}>
            {ev.map((e) => <p key={e.id} className="u-ev"><Icone nome="cal" tamanho={14} />{e.titulo}</p>)}
            {xs.length > 0 ? <Tarefas novo xs={xs} r={r} rotulo={nomeDia(n)} estreita /> : !ev.length && <p className="k-nada">Nada planejado.</p>}
          </Recolhe>
        );
      })}
      <Txt aoClicar={verSemana}>Ver a semana inteira</Txt>
    </>
  );
}
function PainelTempo({ r }: { r: R3 }) {
  const [min, setMin] = useState<number | null>(null);
  const [outro, setOutro] = useState(false);
  const fixos = [15, 30, 60];
  const cabem = r.d.sugestoes.filter(({ t }) => min == null || ehRapida(t, min)).slice(0, 8).map((s) => coisa(s));
  const B = (v: number | null, t: string) => <button key={t} type="button" aria-pressed={min === v && !outro} onClick={() => { setOutro(false); setMin(v !== null && min === v ? null : v); }}>{t}</button>;
  return (
    <>
      <div className="u-tempos" role="group" aria-label="Quanto tempo você tem">
        {B(null, 'Qualquer')}{fixos.map((v) => B(v, duracao(v)))}
        {outro ? (
          <label><input autoFocus inputMode="numeric" aria-label="Minutos" placeholder="45" onChange={(e) => { const n = parseInt(e.target.value, 10); setMin(n > 0 ? n : null); }} /> min</label>
        ) : <button type="button" aria-label="Outro tempo" title="Outro tempo" onClick={() => { setOutro(true); setMin(null); }}><Icone nome="plus" tamanho={15} /></button>}
      </div>
      {cabem.length ? (
        <Tarefas novo xs={cabem} r={r} rotulo="Tarefas que cabem" estreita fim={(x) => <button type="button" className="u-mais" title="Pôr no plano de hoje" aria-label={`Pôr ${x.titulo} no plano de hoje`} onClick={() => r.m.mover(x, 0)}><Icone nome="plus" tamanho={16} /></button>} />
      ) : <p className="k-nada">Nenhuma tarefa com estimativa cabe nesse tempo.</p>}
    </>
  );
}

/* ------------------------------------------------------------------ a tela */
type Aba = 'replanejar' | 'habitos' | 'dias' | 'tempo' | 'feitas';
const TEXTO: Record<Aba, [string, string]> = {
  replanejar: ['Escolher um novo dia', 'Ficaram para trás ou precisam de ritmo. O número embaixo de cada dia é o de tarefas que ele já tem.'],
  habitos: ['Hábitos de hoje', 'Toque no círculo para registrar, ou no valor para ajustar.'],
  dias: ['Próximos dias', 'O que já está planejado. Arraste uma tarefa para mudar o dia.'],
  tempo: ['Tenho um tempo livre', 'Tarefas sem dia que cabem no tempo que você tem.'],
  feitas: ['Feitas hoje', 'Para reabrir uma tarefa, mude o estado dela.'],
};
function Tela4({ d, verSemana, habitosAoLado }: P & { habitosAoLado?: boolean }) {
  const r = useR3(d, verSemana);
  const [aba, setAba] = useState<Aba | null>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const [moldura, setMoldura] = useState<HTMLElement | null>(null);
  useEffect(() => setMoldura(raiz.current?.closest<HTMLElement>('.moldura') ?? null), []);
  const [titulo, texto] = TEXTO[aba ?? 'dias'];
  const [v, setV] = useState('');
  const fechar = () => setAba(null);
  const B = (k: Aba, t: string, icone: ReactNode, n?: ReactNode) => (
    <button type="button" aria-pressed={aba === k} onClick={() => setAba(aba === k ? null : k)}><span>{icone}{n ? <small>{n}</small> : null}</span>{t}</button>
  );
  const painel = aba && (
    <div key={aba} className="u-painel">
      <header><h2>{titulo}</h2><button type="button" className="r-bt" aria-label="Fechar" onClick={fechar}><Icone nome="x" tamanho={16} /></button></header>
      <p className="u-exp">{d.celular && aba === 'dias' ? 'O que já está planejado.' : texto}</p>
      {aba === 'replanejar' && <PainelReplanejar r={r} />}
      {aba === 'habitos' && <HabLista hs={r.hs} celular={d.celular} />}
      {aba === 'dias' && <PainelDias r={r} verSemana={verSemana} />}
      {aba === 'tempo' && <PainelTempo r={r} />}
      {aba === 'feitas' && (r.feitas.length ? <Tarefas novo xs={r.feitas} r={r} rotulo="Feitas hoje" estreita /> : <p className="k-nada">Nada concluído ainda.</p>)}
    </div>
  );
  return (
    <div className="r r-u" ref={raiz} data-aberta={aba ? '' : undefined}>
      <main>
        <header className="r-topo"><div><h2>{dataLonga(0)}</h2><Recado r={r} abrir={() => setAba('replanejar')} /></div></header>
        <Agenda r={r} />
        {!habitosAoLado && <HabFaixa hs={r.hs} celular={d.celular} />}
        <Secao titulo="Plano de hoje" lado={<Progresso r={r} />} {...r.m.soltar(0)}>
          {r.plano.length > 0 ? <Tarefas novo xs={r.plano} r={r} rotulo="Plano de hoje" ordena /> : <p className="k-nada">{r.fim ? 'Tudo feito. As tarefas concluídas estão em "Feitas hoje".' : 'Escreva uma tarefa, ou escolha uma em "Tempo livre".'}</p>}
          <form className="u-add" onSubmit={(e) => { e.preventDefault(); if (v.trim()) r.m.acrescentar(v.trim()); setV(''); }}>
            <Icone nome="plus" tamanho={15} />
            <input value={v} onChange={(e) => setV(e.target.value)} placeholder="Acrescentar tarefa" aria-label="Acrescentar tarefa ao plano de hoje" />
          </form>
        </Secao>
        {r.vencem.length > 0 && (
          <Secao titulo="Vence hoje, fora do plano" n={r.vencem.length} classe="r-vencem">
            <Tarefas novo xs={r.vencem} r={r} rotulo="Vence hoje, fora do plano" fim={(x) => <button type="button" className="u-mais" title="Pôr no plano de hoje" aria-label={`Pôr ${x.titulo} no plano de hoje`} onClick={() => r.m.mover(x, 0)}><Icone nome="plus" tamanho={16} /></button>} />
          </Secao>
        )}
      </main>
      {!d.celular && <aside aria-label={titulo} inert={!aba}>{painel}</aside>}
      <nav className="u-trilho" aria-label="Mais do dia">
        {B('replanejar', 'Replanejar', <Icone nome="refresh" tamanho={19} />, r.replanejar.length)}
        {habitosAoLado && B('habitos', 'Hábitos', <Ic nome="repetir" tamanho={19} />, resumoHabs(r.hs).replace(' de ', '/'))}
        {B('dias', 'Próximos dias', <Icone nome="cal" tamanho={19} />)}
        {B('tempo', 'Tempo livre', <Icone nome="timer" tamanho={19} />)}
        {B('feitas', 'Feitas hoje', <Icone nome="check" tamanho={19} />, r.feitas.length)}
      </nav>
      {d.celular && aba && moldura && createPortal(
        <div className="k u-casca" data-larg="celular">
          <div className="folha-veu" onClick={fechar} />
          <div className="folha r" role="dialog" aria-label={titulo}><div className="folha-alca" aria-hidden="true" /><div className="folha-corpo">{painel}</div></div>
        </div>, moldura)}
    </div>
  );
}
export const ColunaEGaveta = (p: P) => <Tela4 {...p} />;
export const ColunaEHabitosAoLado = (p: P) => <Tela4 {...p} habitosAoLado />;
