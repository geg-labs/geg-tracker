/* Componente 8a: detalhe da tarefa. Mesmo conteúdo em todas as formas (painel lateral, sobreposto, diálogo;
folha ou tela cheia no celular). Cada propriedade abre um painel (folha no celular) com as opções. */
import { forwardRef, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as KE, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BotaoIcone, Icone, Menu, Segmentado, useGeg } from '@geg-labs/react';
import type { NomeIcone } from '@geg-labs/core';
import { AREAS, progDe, statusDe, type Plano, type Prioridade, type Status, type Tarefa } from './dados';
import { tonsDaArea } from './areas';
import { Pilula, STATUS, SeletorStatus, pendente } from './status';
import { IndicadorPrio, NIVEIS, tonsPrio } from './prioridade';
import { IndicadorProg } from './progresso';
import { Glifo, Grupo, IcArea, Op, Painel, useTons } from './controles';
import { DIAS, HOJE, MESES, rotuloPrazo } from './visoes';

export type FormaDetalhe = 'lateral' | 'sobreposto' | 'dialogo';
export type FormaDetalheCel = 'folha' | 'pagina';
export type Acoes = {
  mudar: (id: string, campo: Partial<Tarefa>) => void;
  addSub: (paiId: string, titulo: string) => void;
  excluir: (id: string) => void;
};

/* ------------------------------------------------------------------ dados */
export function acharTarefa(ts: Tarefa[], id: string): { t: Tarefa; mae?: Tarefa } | undefined {
  for (const t of ts) {
    if (t.id === id) return { t };
    const f = t.filhos?.find((x) => x.id === id);
    if (f) return { t: f, mae: t };
  }
  return undefined;
}
/** Muda uma tarefa. Trocar a área da tarefa-mãe leva as subtarefas junto (elas não têm área própria na tela). */
export const aplicar = (ts: Tarefa[], id: string, campo: Partial<Tarefa>): Tarefa[] =>
  ts.map((t) => (t.id === id
    ? { ...t, ...campo, ...(campo.area && t.filhos ? { filhos: t.filhos.map((f) => ({ ...f, area: campo.area! })) } : {}) }
    : t.filhos ? { ...t, filhos: aplicar(t.filhos, id, campo) } : t));
export const remover = (ts: Tarefa[], id: string): Tarefa[] =>
  ts.filter((t) => t.id !== id).map((t) => (t.filhos ? { ...t, filhos: remover(t.filhos, id) } : t));
let seq = 0;
export const adicionarSub = (ts: Tarefa[], paiId: string, titulo: string): Tarefa[] =>
  ts.map((t) => (t.id === paiId ? { ...t, filhos: [...(t.filhos ?? []), { id: `n${++seq}`, titulo, area: t.area, prio: null, status: 'todo' as Status, criada: 0 }] } : t));

/* ------------------------------------------------------------------ datas (relativas a hoje, 14/12/2026) */
const pad = (n: number) => String(n).padStart(2, '0');
const diaDe = (d: number) => { const x = new Date(HOJE); x.setDate(x.getDate() + d); return x; };
const iso = (d: number) => { const x = diaDe(d); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; };
const deIso = (s: string) => Math.round((new Date(`${s}T00:00`).getTime() - HOJE.getTime()) / 864e5);
const dataCurta = (d: number) => { const x = diaDe(d); return `${DIAS[x.getDay()]}, ${x.getDate()} ${MESES[x.getMonth()]}`; };
/** Rótulo relativo e, quando ele não diz o dia, a data ao lado. */
function Dia({ d, tom }: { d: number; tom?: boolean }) {
  const r = rotuloPrazo(d);
  const completa = d <= 1;
  return (
    <span className="dp-dia" data-tom={tom ? (d < 0 ? 'atraso' : d === 0 ? 'hoje' : undefined) : undefined}>
      {r}{completa && <small>{dataCurta(d)}</small>}
    </span>
  );
}
const rotuloPlano = (p: Plano) => ('dia' in p ? null : p.semana === 0 ? 'Esta semana' : 'Próxima semana');

/* ------------------------------------------------------------------ peças */
/** Valor de uma propriedade: parece texto; ao tocar, abre as opções. */
const Valor = forwardRef<HTMLButtonElement, { vazio?: boolean; children: ReactNode; aoPressionar?: () => void; rotulo: string }>(
  function Valor({ vazio, children, aoPressionar, rotulo, ...r }, ref) {
    return (
      <button ref={ref} type="button" className="dp-btn" data-vazio={vazio ? '' : undefined} aria-label={rotulo} onClick={aoPressionar} {...r}>
        {vazio ? 'Vazio' : children}
      </button>
    );
  },
);

function Prop({ icone, rotulo, children }: { icone: NomeIcone; rotulo: string; children: ReactNode }) {
  return (
    <div className="dp">
      <span className="dp-rot"><Icone nome={icone} tamanho={15} />{rotulo}</span>
      <span className="dp-val">{children}</span>
    </div>
  );
}

/** Opções de dia: atalhos, um campo de data e "sem". */
function OpsDia({ atalhos, valor, aoMudar, rotuloSem, fechar }: { atalhos: { r: string; d: number; i: NomeIcone }[]; valor?: number; aoMudar: (d: number | undefined) => void; rotuloSem: string; fechar: () => void }) {
  return (
    <>
      <Grupo>
        {atalhos.map((a) => <Op key={a.r} radio inicio={<Icone nome={a.i} tamanho={16} />} rotulo={a.r} extra={<span className="op-n">{dataCurta(a.d)}</span>} marcado={valor === a.d} aoPressionar={() => { aoMudar(a.d); fechar(); }} />)}
      </Grupo>
      <Grupo titulo="Outro dia">
        <label className="dp-campo-data">
          <Icone nome="cal" tamanho={16} />
          <input type="date" value={valor != null ? iso(valor) : ''} onChange={(e) => { if (e.target.value) { aoMudar(deIso(e.target.value)); fechar(); } }} aria-label="Escolher data" />
        </label>
      </Grupo>
      {valor != null && <Grupo><Op radio inicio={<Icone nome="x" tamanho={16} />} rotulo={rotuloSem} aoPressionar={() => { aoMudar(undefined); fechar(); }} /></Grupo>}
    </>
  );
}

/** Título que cresce com o texto; Enter confirma. */
function Titulo({ valor, aoMudar }: { valor: string; aoMudar: (v: string) => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [v, setV] = useState(valor);
  useEffect(() => setV(valor), [valor]);
  useLayoutEffect(() => { const el = ref.current; if (el) { el.style.height = '0'; el.style.height = `${el.scrollHeight}px`; } }, [v]);
  const salvar = () => { const x = v.trim(); if (x && x !== valor) aoMudar(x); else setV(valor); };
  return (
    <textarea ref={ref} className="dt-titulo" rows={1} value={v} aria-label="Título da tarefa"
      onChange={(e) => setV(e.target.value.replace(/\n/g, ''))} onBlur={salvar}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLTextAreaElement).blur(); } if (e.key === 'Escape') { setV(valor); e.stopPropagation(); (e.target as HTMLTextAreaElement).blur(); } }} />
  );
}

function Notas({ valor, aoMudar }: { valor?: string; aoMudar: (v: string) => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [v, setV] = useState(valor ?? '');
  useEffect(() => setV(valor ?? ''), [valor]);
  useLayoutEffect(() => { const el = ref.current; if (el) { el.style.height = '0'; el.style.height = `${Math.max(el.scrollHeight, 44)}px`; } }, [v]);
  return <textarea ref={ref} className="dt-notas" placeholder="Adicionar notas…" value={v} aria-label="Notas" onChange={(e) => setV(e.target.value)} onBlur={() => v !== (valor ?? '') && aoMudar(v)} />;
}

function NovaSub({ aoCriar }: { aoCriar: (t: string) => void }) {
  const [v, setV] = useState('');
  return (
    <label className="dt-nova">
      <Icone nome="plus" tamanho={16} />
      <input value={v} placeholder="Adicionar subtarefa" aria-label="Adicionar subtarefa" onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && v.trim()) { aoCriar(v.trim()); setV(''); } if (e.key === 'Escape' && v) { setV(''); e.stopPropagation(); } }} />
    </label>
  );
}

/* ------------------------------------------------------------------ conteúdo do detalhe */
export function Detalhe({ t, mae, tarefas, acoes, abrir, fechar, celular, forma }: {
  t: Tarefa; mae?: Tarefa; tarefas: Tarefa[]; acoes: Acoes; abrir: (id: string) => void; fechar: () => void; celular: boolean; forma: string;
}) {
  const { modo, tema } = useGeg();
  const tons = useTons();
  const sup = tema.cores.superficie;
  const area = AREAS.find((a) => a.id === t.area)!;
  const ta = tonsDaArea(area.cor, modo, sup);
  const s = statusDe(t);
  const temFilhos = !!t.filhos?.length;
  const prog = progDe(t);
  const m = (campo: Partial<Tarefa>) => acoes.mudar(t.id, campo);
  const objetivos = [...new Map(tarefas.filter((x) => x.objetivo).map((x) => [x.objetivo!, { titulo: x.objetivo!, area: AREAS.find((a) => a.id === x.area)! }])).values()];
  const objetivo = t.objetivo ?? mae?.objetivo;
  const objArea = objetivos.find((o) => o.titulo === objetivo)?.area ?? area;
  const prazo = t.prazo;
  const [mais, setMais] = useState(false);
  const painel = { folha: celular, alinhar: 'direita' as const, largura: 280 };
  const rapida = !!t.rapida || (t.min != null && t.min <= 15);

  return (
    <div className="dt" style={{ '--dt-tom': ta.suave } as CSSProperties}>
      <div className="dt-barra">
        {mae ? (
          <button type="button" className="dt-mae" onClick={() => abrir(mae.id)} title={mae.titulo}>
            <Icone nome="chev" tamanho={14} /><span>{mae.titulo}</span>
          </button>
        ) : <span className="dt-local"><IcArea a={area} circulo={!!t.objetivo} /><span className="dt-local-txt">{area.nome}{t.objetivo && ` · ${t.objetivo}`}</span></span>}
        <span className="dt-acoes">
          <Menu gatilho={<BotaoIcone icone="more" rotulo="Mais ações" tamanhoIcone={18} />} itens={[
            { rotulo: 'Excluir tarefa', icone: 'trash', perigo: true, aoPressionar: () => { acoes.excluir(t.id); fechar(); } },
          ]} />
          {forma !== 'folha' && forma !== 'pagina' && <BotaoIcone icone="x" rotulo="Fechar detalhe" tamanhoIcone={18} aoPressionar={fechar} />}
        </span>
      </div>

      <Titulo valor={t.titulo} aoMudar={(titulo) => m({ titulo })} />

      <div className="dt-props">
        <Prop icone="check" rotulo="Status">
          {temFilhos ? (
            <span className="dp-fixo"><Pilula s={s} /><small>vem das subtarefas</small></span>
          ) : (
            <Painel rotulo="Status" titulo={celular ? 'Status' : undefined} {...painel} gatilho={<Valor rotulo={`Status: ${STATUS.find((x) => x.v === s)!.rotulo}`}><Pilula s={s} /></Valor>}>
              {(f) => <Grupo>{STATUS.map((x) => <Op key={x.v} radio tom={tons.status(x.v)} inicio={<Glifo s={x.v} />} rotulo={x.rotulo} marcado={s === x.v} aoPressionar={() => { m({ status: x.v, ...(pendente(x.v) ? { fechada: undefined } : { fechada: 0 }) }); f(); }} />)}</Grupo>}
            </Painel>
          )}
        </Prop>
        <Prop icone="flame" rotulo="Prioridade">
          <Painel rotulo="Prioridade" titulo={celular ? 'Prioridade' : undefined} {...painel} gatilho={<Valor rotulo="Prioridade" vazio={t.prio == null && mae?.prio == null}>{t.prio != null ? <IndicadorPrio p={t.prio} estilo="pilula" /> : <span className="dp-herdado"><IndicadorPrio p={mae!.prio!} estilo="pilula" /><small>da tarefa-mãe</small></span>}</Valor>}>
            {(f) => (
              <Grupo>
                {[...NIVEIS.map((n) => n.p as Prioridade), null].map((p) => (
                  <Op key={String(p)} radio tom={p == null ? undefined : tonsPrio(p, modo, sup).suave} inicio={<IndicadorPrio p={p} />} rotulo={p == null ? 'Sem prioridade' : NIVEIS[p].rotulo} marcado={t.prio === p} aoPressionar={() => { m({ prio: p }); f(); }} />
                ))}
              </Grupo>
            )}
          </Painel>
        </Prop>
        <Prop icone="tag" rotulo="Área">
          {mae ? <span className="dp-fixo"><IcArea a={area} /><span style={{ color: ta.texto }}>{area.nome}</span><small>da tarefa-mãe</small></span> : (
            <Painel rotulo="Área" titulo={celular ? 'Área' : undefined} {...painel} gatilho={<Valor rotulo={`Área: ${area.nome}`}><IcArea a={area} /><span style={{ color: ta.texto }}>{area.nome}</span></Valor>}>
              {(f) => <Grupo>{AREAS.map((a) => <Op key={a.id} radio tom={tons.area(a)} inicio={<IcArea a={a} />} rotulo={a.nome} marcado={t.area === a.id} aoPressionar={() => { m({ area: a.id }); f(); }} />)}</Grupo>}
            </Painel>
          )}
        </Prop>
        <Prop icone="star" rotulo="Objetivo do mês">
          {mae ? (
            <span className="dp-fixo">{objetivo ? <><IcArea a={objArea} circulo /><span>{objetivo}</span></> : <span className="dp-nada">Nenhum</span>}<small>da tarefa-mãe</small></span>
          ) : (
            <Painel rotulo="Objetivo do mês" titulo={celular ? 'Objetivo do mês' : undefined} {...painel} largura={300} gatilho={<Valor rotulo="Objetivo do mês" vazio={!objetivo}><IcArea a={objArea} circulo /><span className="dp-quebra">{objetivo}</span></Valor>}>
              {(f) => (
                <>
                  <Grupo>{objetivos.map((o) => <Op key={o.titulo} radio tom={tons.area(o.area)} inicio={<IcArea a={o.area} circulo />} rotulo={o.titulo} marcado={objetivo === o.titulo} aoPressionar={() => { m({ objetivo: o.titulo }); f(); }} />)}</Grupo>
                  <Grupo><Op radio inicio={<span className="ic-vazio" />} rotulo="Sem objetivo" marcado={!objetivo} aoPressionar={() => { m({ objetivo: undefined }); f(); }} /></Grupo>
                </>
              )}
            </Painel>
          )}
        </Prop>
        <Prop icone="cal" rotulo="Prazo">
          <Painel rotulo="Prazo" titulo={celular ? 'Prazo' : undefined} {...painel} gatilho={<Valor rotulo="Prazo" vazio={prazo == null && mae?.prazo == null}>{prazo != null ? <Dia d={prazo} tom /> : mae?.prazo != null && <span className="dp-herdado"><Dia d={mae.prazo} tom /><small>da tarefa-mãe</small></span>}</Valor>}>
            {(f) => <OpsDia valor={prazo} fechar={f} rotuloSem="Sem prazo" aoMudar={(d) => m({ prazo: d })} atalhos={[{ r: 'Hoje', d: 0, i: 'sun' }, { r: 'Amanhã', d: 1, i: 'chev' }, { r: 'Sexta', d: 4, i: 'cal' }, { r: 'Em uma semana', d: 7, i: 'cal' }]} />}
          </Painel>
        </Prop>
        <Prop icone="sun" rotulo="Planejada">
          <Painel rotulo="Planejar" titulo={celular ? 'Planejar' : undefined} {...painel} gatilho={
            <Valor rotulo="Planejada" vazio={!t.plano}>{t.plano && ('dia' in t.plano ? <Dia d={t.plano.dia} /> : <span>{rotuloPlano(t.plano)}</span>)}</Valor>
          }>
            {(f) => (
              <>
                <Grupo>
                  <Op radio inicio={<Icone nome="sun" tamanho={16} />} rotulo="Hoje" extra={<span className="op-n">{dataCurta(0)}</span>} marcado={!!t.plano && 'dia' in t.plano && t.plano.dia === 0} aoPressionar={() => { m({ plano: { dia: 0 } }); f(); }} />
                  <Op radio inicio={<Icone nome="chev" tamanho={16} />} rotulo="Amanhã" extra={<span className="op-n">{dataCurta(1)}</span>} marcado={!!t.plano && 'dia' in t.plano && t.plano.dia === 1} aoPressionar={() => { m({ plano: { dia: 1 } }); f(); }} />
                </Grupo>
                <Grupo titulo="Sem dia definido">
                  <Op radio inicio={<Icone nome="box" tamanho={16} />} rotulo="Esta semana" extra={<span className="op-n">até sáb, 19</span>} marcado={!!t.plano && 'semana' in t.plano && t.plano.semana === 0} aoPressionar={() => { m({ plano: { semana: 0 } }); f(); }} />
                  <Op radio inicio={<Icone nome="box" tamanho={16} />} rotulo="Próxima semana" extra={<span className="op-n">20–26 dez</span>} marcado={!!t.plano && 'semana' in t.plano && t.plano.semana === 1} aoPressionar={() => { m({ plano: { semana: 1 } }); f(); }} />
                </Grupo>
                <Grupo titulo="Outro dia">
                  <label className="dp-campo-data">
                    <Icone nome="cal" tamanho={16} />
                    <input type="date" value={t.plano && 'dia' in t.plano ? iso(t.plano.dia) : ''} aria-label="Escolher dia" onChange={(e) => { if (e.target.value) { m({ plano: { dia: deIso(e.target.value) } }); f(); } }} />
                  </label>
                </Grupo>
                {t.plano && <Grupo><Op radio inicio={<Icone nome="x" tamanho={16} />} rotulo="Sem plano" aoPressionar={() => { m({ plano: undefined }); f(); }} /></Grupo>}
              </>
            )}
          </Painel>
        </Prop>
        <Prop icone="timer" rotulo="Rápida">
          <Painel rotulo="Rápida e estimativa" titulo={celular ? 'Rápida e estimativa' : undefined} {...painel} gatilho={
            <Valor rotulo="Rápida e estimativa" vazio={!t.rapida && t.min == null}>
              {rapida && <span className="dp-rapida">Rápida</span>}{t.min != null && <span>{t.min} min</span>}
            </Valor>
          }>
            <Grupo><Op inicio={<Icone nome="timer" tamanho={16} />} rotulo="Marcar como rápida" marcado={!!t.rapida} aoPressionar={() => m({ rapida: !t.rapida })} /></Grupo>
            <Grupo titulo="Estimativa">
              <div className="dp-seg">
                <Segmentado rotulo="Estimativa" valor={t.min == null ? '–' : String(t.min)} aoMudar={(v) => m({ min: v === '–' ? undefined : Number(v) })}
                  opcoes={['–', '5', '10', '15', '30', '60'].map((v) => ({ valor: v, rotulo: v === '–' ? '–' : `${v}` }))} />
              </div>
              <span className="grp-nota">Até 15 min entra em Rápidas.</span>
            </Grupo>
          </Painel>
        </Prop>
        {mais && (
          <>
            <Prop icone="ruler" rotulo="Data alvo">
              <Painel rotulo="Data alvo" titulo={celular ? 'Data alvo' : undefined} {...painel} gatilho={<Valor rotulo="Data alvo" vazio={t.alvo == null}>{t.alvo != null && <Dia d={t.alvo} />}</Valor>}>
                {(f) => <OpsDia valor={t.alvo} fechar={f} rotuloSem="Sem data alvo" aoMudar={(d) => m({ alvo: d })} atalhos={[{ r: 'Fim desta semana', d: 5, i: 'cal' }, { r: 'Fim do mês', d: 17, i: 'cal' }]} />}
              </Painel>
            </Prop>
            <Prop icone="plus" rotulo="Criada">
              <span className="dp-fixo"><span>{t.criada ? `Há ${t.criada} dias` : 'Hoje'}</span><small>{dataCurta(-(t.criada ?? 0))}</small></span>
            </Prop>
          </>
        )}
        <button type="button" className="dt-mais" aria-expanded={mais} onClick={() => setMais((x) => !x)}>
          <Icone nome={mais ? 'chevd' : 'chev'} tamanho={14} />{mais ? 'Menos propriedades' : 'Mais propriedades'}
        </button>
      </div>

      {!mae && (
        <section className="dt-sec" aria-label="Subtarefas">
          <h3 className="dt-sec-tit">
            Subtarefas
            {prog && <><span className="dt-sec-n">{prog.feitas} de {prog.total}</span><IndicadorProg p={prog} v="fina" num="nenhum" cor="area" titulo={t.titulo} tons={ta} /></>}
          </h3>
          {temFilhos && (
            <ul className="dt-subs">
              {t.filhos!.map((f) => (
                <li key={f.id} className="dt-sub" data-s={f.status}>
                  <SeletorStatus estilo="compacto" valor={f.status} titulo={f.titulo} aoMudar={(x: Status) => acoes.mudar(f.id, { status: x, ...(pendente(x) ? { fechada: undefined } : { fechada: 0 }) })} />
                  <button type="button" className="dt-sub-tit" onClick={() => abrir(f.id)}>{f.titulo}</button>
                  {f.prio != null && <IndicadorPrio p={f.prio} />}
                  <Icone nome="chev" tamanho={14} className="dt-sub-ir" />
                </li>
              ))}
            </ul>
          )}
          <NovaSub aoCriar={(titulo) => acoes.addSub(t.id, titulo)} />
        </section>
      )}

      <section className="dt-sec" aria-label="Notas">
        <h3 className="dt-sec-tit">Notas</h3>
        <Notas valor={t.descricao} aoMudar={(descricao) => m({ descricao })} />
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ recipientes */
/** Lateral: dentro da tela, ao lado da lista. Os outros vão por cima, na moldura. */
export function RecipienteDetalhe({ forma, aberto, fechar, rotulo, ancora, children }: {
  forma: FormaDetalhe | FormaDetalheCel; aberto: boolean; fechar: () => void; rotulo: string; ancora: HTMLElement | null; children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (aberto) ref.current?.focus({ preventScroll: true }); }, [aberto, rotulo, ancora]);
  if (!aberto) return null;
  const tecla = (e: KE) => { if (e.key === 'Escape') { e.stopPropagation(); fechar(); } };
  const caixa = (
    <div ref={ref} tabIndex={-1} role={forma === 'lateral' ? 'complementary' : 'dialog'} aria-modal={forma === 'lateral' ? undefined : true}
      aria-label={`Detalhe: ${rotulo}`} className={`dtc dtc--${forma}`} onKeyDown={tecla}>
      {forma === 'folha' && (
        <div className="dtc-topo">
          <div className="folha-alca" aria-hidden="true" />
          <button type="button" className="dtc-pronto" onClick={fechar}>Pronto</button>
        </div>
      )}
      {forma === 'pagina' && (
        <div className="dtc-topo dtc-topo--pagina">
          <button type="button" className="dtc-voltar" onClick={fechar}><Icone nome="chev" tamanho={18} />Tarefas</button>
        </div>
      )}
      <div className="dtc-corpo">{children}</div>
    </div>
  );
  if (forma === 'lateral') return caixa;
  if (!ancora) return null;
  return createPortal(
    <>
      {forma !== 'pagina' && <div className={`dtc-veu dtc-veu--${forma}`} aria-hidden="true" onMouseDown={fechar} />}
      {caixa}
    </>,
    ancora,
  );
}

