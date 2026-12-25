import { useContext, useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import { Botao, BotaoIcone, Icone, Menu, useGeg } from '@geg-labs/react';
import { tonsDaArea } from '../../src/tela/areas';
import { IcArea, Op, Painel } from '../../src/tela/controles';
import { AREAS, areaPorId, SEM_AREA, type Prioridade } from '../../src/tela/dados';
import { Ic, IconeDeArea, type NomeIconeApp } from '../../src/tela/icones';
import { janelaMes, progressoItem, type Situacao } from '../../src/tela/mes/ritmo';
import { IndicadorPrio, SeletorPrio } from '../../src/tela/prioridade';
import { GlifoStatus } from '../../src/tela/status';
import { DIAS, HOJE, INICIO_SEMANA } from '../../src/tela/visoes';
import { forte, metaDia, noDiaD, statusDoItem, tomDia, type Item } from './dados';
import { diasDoMes, MESES, nomeMes } from './historico';
import { Agenda, diasDe } from './agenda';
import { fmt, pct, unidade } from './contas';
import { Versao } from './versoes';

export const areaDe = (o: { area: string }) => areaPorId(o.area) ?? SEM_AREA;
export const conta = (i: Item) => (i.subs ? `${i.feito} de ${i.compromisso} subtarefas` : i.livre && !i.compromisso ? `${fmt(i.feito)} ${i.unidade}` : i.tipo === 'tarefa' ? '' : `${fmt(i.feito)} de ${fmt(i.compromisso)} ${i.unidade ?? ''}`.trim());

/** Cor da área: a do hover da linha (`--ln-hover`, como em Tarefas) e a das barras (`--cor`). */
export function useTom() {
  const { modo, tema } = useGeg();
  return (o: { area: string }) => {
    const t = tonsDaArea(areaDe(o).cor, modo, tema.cores.superficie);
    return { '--ln-hover': t.suave, '--cor': t.forte } as CSSProperties;
  };
}
/** Botão que abre um Painel do app. */
export const Gat = ({ aoPressionar, ...r }: ComponentProps<'button'> & { aoPressionar?: () => void }) => <button type="button" {...r} onClick={aoPressionar} />;

/** `esp`: onde devia estar hoje (risco). `ate`: aonde chega se continuar assim (parte clara). `dica` aparece ao apontar. */
export function Trilho({ v, esp, ate, rotulo, dica }: { v: number; esp?: number; ate?: number; rotulo: string; dica?: ReactNode }) {
  return (
    <span className="mn-tr">
      <span className="mn-trilho" role="img" aria-label={rotulo}>
        {ate != null && <s style={{ width: pct(ate) }} />}
        <i style={{ width: pct(v) }} />
        {esp != null && v < 1 && <em style={{ left: pct(esp) }} />}
      </span>
      {dica && <span className="mn-dica" role="tooltip">{dica}</span>}
    </span>
  );
}
/** Dica de uma linha: nome à esquerda, número à direita. */
export const Par = ({ a, b, tom }: { a: ReactNode; b: ReactNode; tom?: 'forte' | 'risco' | 'feito' | 'ate' }) => <span className="mn-par" data-t={tom}><span>{a}</span><b>{b}</b></span>;

/** Os dias do mês. Ao apontar, cada quadrado diz o dia. Com `marcar`, cada dia até hoje é um botão. */
export function Regua({ i, marcar, mes = 0, sel }: { i: Item; marcar?: (d: number) => void; /** 0 é o mês atual; -1, o anterior. */ mes?: number; sel?: number | null }) {
  const { dia, dias } = diasDoMes(mes);
  const max = i.livre ? forte(i) : 0;
  const agenda = useContext(Agenda), marcado = mes ? undefined : diasDe(agenda, i.id);
  const dow = (d: number) => new Date(HOJE.getFullYear(), HOJE.getMonth() + mes, d).getDay();
  return (
    <span className="mn-regua" role={marcar ? 'group' : 'img'} aria-label={marcar ? `Dias de ${i.titulo}` : conta(i)}>
      {Array.from({ length: dias }, (_, k) => k + 1).map((d) => {
        const q = noDiaD(i, d), m = metaDia(i), ok = q >= m;
        const pulado = i.pulos?.includes(d);
        const n = i.livre && q > 0 ? tomDia(i, q, max) : undefined;
        const p = { 'data-n': n, style: n && ({ '--n': n } as CSSProperties) || undefined, 'data-pulado': pulado ? '' : undefined, 'data-sel': sel === d ? '' : undefined, 'data-ok': ok && !i.livre ? '' : undefined, 'data-parte': !ok && q > 0 ? '' : undefined, 'data-hoje': !mes && d === dia ? '' : undefined, 'data-vem': d > dia ? '' : undefined, 'data-perdeu': d < dia && !q && !pulado && marcado?.includes(d) ? '' : undefined, 'data-ag': d > dia && marcado?.includes(d) ? '' : undefined, 'data-semana': d > 1 && dow(d) === INICIO_SEMANA ? '' : undefined, 'data-dica': `${DIAS[dow(d)]}, ${d}${pulado ? ', pulado' : ''}${i.porDia && d <= dia && !pulado ? (i.livre ? (q ? `: ${fmt(q)} ${unidade(q, i.porDia.un)}` : '') : `: ${fmt(q)} de ${fmt(m)} ${i.porDia.un}`) : ''}${d > dia && marcado?.includes(d) ? ', agendado' : ''}${d < dia && !q && marcado?.includes(d) ? ', agendado e sem registro' : ''}` };
        return marcar && d <= dia
          ? <button key={d} type="button" {...p} aria-pressed={ok} aria-label={`${i.titulo}, ${DIAS[dow(d)]} ${d}${pulado ? ', pulado' : ''}`} onClick={() => marcar(d)}><i /></button>
          : <span key={d} {...p}><i /></span>;
      })}
    </span>
  );
}
/** O mês como calendário, para marcar com o dedo. */
export function Calendario({ i, tom, marcar, mes = 0, sel }: { i: Item; tom?: CSSProperties; marcar?: (d: number) => void; mes?: number; sel?: number | null}) {
  const { dia, dias } = diasDoMes(mes);
  const vazio = (new Date(HOJE.getFullYear(), HOJE.getMonth() + mes, 1).getDay() - INICIO_SEMANA + 7) % 7;
  return (
    <div className="mn-cal" style={tom}>
      {[0, 1, 2, 3, 4, 5, 6].map((n) => <small key={n}>{DIAS[(n + INICIO_SEMANA) % 7]!.slice(0, 1).toUpperCase()}</small>)}
      {Array.from({ length: vazio }, (_, n) => <span key={`v${n}`} />)}
      {Array.from({ length: dias }, (_, n) => n + 1).map((d) => {
        const q = noDiaD(i, d), ok = q >= metaDia(i), pulado = i.pulos?.includes(d), n = i.livre && q > 0 ? tomDia(i, q) : undefined;
        const p = { 'data-d': d, 'data-n': n, style: n && ({ '--n': n } as CSSProperties) || undefined, 'data-ok': ok && !i.livre ? '' : undefined, 'data-parte': !ok && q > 0 ? '' : undefined, 'data-pulado': pulado ? '' : undefined, 'data-vem': d > dia ? '' : undefined, 'data-hoje': !mes && d === dia ? '' : undefined, 'data-sel': sel === d ? '' : undefined };
        return marcar && d <= dia ? <button key={d} type="button" {...p} aria-pressed={ok} aria-label={`${d}${pulado ? ', pulado' : ''}`} onClick={() => marcar(d)}>{d}</button> : <span key={d} {...p}>{d}</span>;
      })}
    </div>
  );
}

/** O anel dos hábitos do Início: ícone dentro; ao apontar, mostra o ✓ ou o +; marcado, continua no ✓. */
export function AnelItem({ i, tam = 30, acao }: { i: Item; tam?: number; acao?: boolean }) {
  const hab = i.tipo === 'habito';
  const v = i.livre ? (i.compromisso ? progressoItem(i) : i.feito && noDiaD(i, janelaMes().dia) ? 1 : 0) : hab ? Math.min(noDiaD(i, janelaMes().dia) / metaDia(i), 1) : progressoItem(i);
  const r = (tam - 3) / 2, c = 2 * Math.PI * r, m = tam / 2;
  return (
    <span className="mn-anel" style={{ width: tam, height: tam }} data-pronto={v >= 1 ? '' : undefined}>
      <svg width={tam} height={tam} aria-hidden="true">
        <circle cx={m} cy={m} r={r} className="mn-aro" />
        {v > 0 && <circle cx={m} cy={m} r={r} className="mn-arco" strokeDasharray={`${c * v} ${c}`} transform={`rotate(-90 ${m} ${m})`} />}
      </svg>
      <IconeDeArea nome={iconeDe(i)} tamanho={Math.round(tam * 0.5)} estilo="contorno" />
      {acao && <svg className="mn-acao" viewBox="0 0 16 16" aria-hidden="true"><path d={hab && !i.porDia ? 'M3.600 8.400l2.900 2.900 5.900-6.300' : 'M8 3.500v9M3.500 8h9'} /></svg>}
    </span>
  );
}
/** O que o item é: a bolinha de Tarefas, ou o ícone do hábito ou do progresso. */
export const iconeDe = (i: Item) => i.icone ?? (i.tipo === 'habito' ? 'flame' : 'chart');
export const Marca = ({ i }: { i: Item }) => (i.tipo === 'tarefa' ? <GlifoStatus s={statusDoItem(i)} tam={16} /> : <span className="mn-ic"><IconeDeArea nome={iconeDe(i)} tamanho={16} estilo="contorno" /></span>);
/** O que a tarefa traz de Tarefas: prioridade e prazo. */
export function Extras({ i }: { i: Item }) {
  if (i.prio == null && i.prazo == null) return null;
  const d = i.prazo == null ? null : new Date(HOJE.getFullYear(), HOJE.getMonth(), HOJE.getDate() + i.prazo);
  return <span className="mn-extras">{i.prio != null && <IndicadorPrio p={i.prio} />}{d && <small>até {d.getDate()} {d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</small>}</span>;
}

/** Quanto registrar agora: aceita vírgula. */
export function Quanto({ i, registrar, fechar }: { i: Item; registrar: (n: number) => void; fechar: () => void }) {
  const [t, setT] = useState('');
  const n = Number(t.replace(',', '.')) || 0;
  const enviar = () => { if (n > 0) { registrar(n); fechar(); } };
  return (
    <form className="mn-quanto" onSubmit={(e) => { e.preventDefault(); enviar(); }}>
      <label><input inputMode="decimal" size={1} aria-label={`Quanto registrar em ${i.unidade}`} placeholder="0" value={t} onChange={(e) => /^\d*[.,]?\d*$/.test(e.target.value) && setT(e.target.value)} /><span>{i.unidade}</span></label>
      <p>{n > 0 ? `Vai para ${fmt(i.feito + n)} de ${fmt(i.compromisso)}` : `Está em ${fmt(i.feito)} de ${fmt(i.compromisso)}`}</p>
      <Botao desativado={n <= 0} aoPressionar={enviar}>Registrar</Botao>
    </form>
  );
}

/** Texto que se edita no lugar, do tamanho do que está escrito. */
export function Campo({ valor, mudar, rotulo, dica, classe = '', foco, numero }: { valor: string; mudar: (v: string) => void; rotulo: string; dica?: string; classe?: string; foco?: boolean; numero?: boolean }) {
  return (
    <input className={`mn-campo ${classe}`} aria-label={rotulo} placeholder={dica} autoFocus={foco} value={valor} inputMode={numero ? 'decimal' : undefined}
      onFocus={numero ? (e) => e.target.select() : undefined}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.currentTarget.blur(); } }}
      onChange={(e) => mudar(numero ? e.target.value.replace(/\D/g, '') : e.target.value)} />
  );
}
export function SeletorArea({ area, mudar, celular, titulo, children }: { area: string; mudar: (a: string) => void; celular: boolean; titulo: string; children?: ReactNode }) {
  const a = areaDe({ area });
  return (
    <Painel rotulo={`Área de ${titulo}`} titulo="Área" largura={200} alinhar="esquerda" folha={celular} gatilho={<Gat className="mn-area" aria-label={`Área: ${a.nome}`} title="Trocar a área"><IcArea a={a} tam={17} />{children}</Gat>}>
      {(fechar) => AREAS.map((x) => <Op key={x.id} inicio={<IcArea a={x} />} rotulo={x.nome} radio marcado={x.id === area} aoPressionar={() => { mudar(x.id); fechar(); }} />)}
    </Painel>
  );
}
export const Prio = ({ p, titulo, mudar }: { p: Prioridade; titulo: string; mudar: (p: Prioridade) => void }) => <SeletorPrio valor={p} titulo={titulo} estilo="numero" aoMudar={mudar} />;
export const Chev = () => <Icone nome="chev" tamanho={14} />;
export const NOME: Record<Situacao, string> = { abaixo: 'Abaixo do ideal', 'no-ritmo': 'Em dia', cumprido: 'Cumpridos', 'sem-previsao': '' };

/** O "…" de Áreas e de Tarefas, no fim da linha. */
export const MaisAcoes = ({ nome, acoes }: { nome: string; acoes: ComponentProps<typeof Menu>['itens'] }) => <Menu gatilho={<BotaoIcone className="mn-mais" icone="more" rotulo={`Mais ações de ${nome}`} tamanhoIcone={17} />} itens={acoes} />;

/** Atalho para a parte da Revisão que fala desta tela. */
export const IrRevisao = ({ de, ir }: { de: string; ir: () => void }) => <button type="button" className="ir-rev" aria-label={`Revisão ${de}`} onClick={ir}><Icone nome="chart" tamanho={18} /><span>Revisão</span><Icone nome="chev" tamanho={14} /></button>;
interface Acoes { de: string; ir: () => void; editar?: () => void; celular: boolean }
/** As abas da página, com Editar e o caminho para a Revisão no fim da linha. */
export function LinhaAbas({ children, de, ir, editar, celular }: Acoes & { children: ReactNode }) {
  const { acoes: v } = useContext(Versao);
  return (
    <div className="ab-lin">{children}{(!celular || v !== 'fim') && <span className="ab-fim" data-v={celular ? v : undefined}>
      {!celular ? <>{editar && <button type="button" className="in-txt" onClick={editar}>Editar</button>}<IrRevisao de={de} ir={ir} /></>
        : v === 'menu' ? <Menu gatilho={<BotaoIcone icone="more" rotulo="Mais ações da página" tamanhoIcone={19} />} itens={[...(editar ? [{ rotulo: 'Editar', icone: 'edit' as const, aoPressionar: editar }] : []), { rotulo: 'Ver na Revisão', icone: 'chart' as const, aoPressionar: ir }]} />
          : <>{editar && <button type="button" aria-label="Editar" onClick={editar}><Icone nome="edit" tamanho={18} /></button>}<button type="button" aria-label={`Revisão ${de}`} onClick={ir}><Icone nome="chart" tamanho={18} /></button></>}
    </span>}</div>
  );
}
/** No celular, na versão "no fim da página": os dois caminhos vêm depois da lista, por extenso. */
export function FimAcoes({ de, ir, editar, celular }: Acoes) {
  const { acoes } = useContext(Versao);
  return celular && acoes === 'fim' ? <p className="ir-fim">{editar && <button type="button" onClick={editar}><Icone nome="edit" tamanho={16} />Editar</button>}<button type="button" aria-label={`Revisão ${de}`} onClick={ir}><Icone nome="chart" tamanho={16} />Ver na Revisão</button></p> : null;
}

/* Ícones de aba que o conjunto ainda não tem: quatro partes (Geral) e o mapa de dias (Ano). */
const DE_ABA = { partes: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', mapa: 'M4 5h.01M9.300 5h.01M14.700 5h.01M20 5h.01M4 12h.01M9.300 12h.01M14.700 12h.01M20 12h.01M4 19h.01M9.300 19h.01M14.700 19h.01M20 19h.01' };
export type IconeAba = NomeIconeApp | keyof typeof DE_ABA;
/** Aba do topo. No celular é só o ícone, e a ativa mostra o nome; no computador, sempre o nome. */
export function rotuloAba({ celular, ativa, nome, icone, n, aberto }: { celular: boolean; ativa: boolean; nome: string; icone: IconeAba; n?: number; /** Número tracejado: ainda é rascunho. */ aberto?: boolean }) {
  const marca = aberto ? '' : undefined;
  // O DS tipa o rótulo como texto, mas aceita conteúdo (DESIGN_FEEDBACK).
  return (celular
    ? <span className="in-aba">{icone in DE_ABA ? <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth={icone === 'mapa' ? 3.6 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={DE_ABA[icone as keyof typeof DE_ABA]} /></svg> : <Ic nome={icone as NomeIconeApp} tamanho={18} />}{n ? <small data-aberto={marca}>{n}</small> : null}<span className={ativa ? 'in-aba-nome' : 'geg-oculto'}>{nome}</span></span>
    : <span className="in-aba">{nome}{n ? <span className="seletor-n" data-aberto={marca}>{n}</span> : null}</span>) as unknown as string;
}

/** Uma seta de cada lado do nome; vale para mês e ano. */
export const Seta = ({ d, rotulo, para, aoPressionar }: { d: -1 | 1; rotulo: string; para: boolean; aoPressionar: () => void }) => <button type="button" className="nm-seta" data-d={d} aria-label={rotulo} disabled={para} onClick={aoPressionar}><Icone nome="chev" tamanho={16} /></button>;

/** Mensal ou Anual. */
export interface Alcance { rotulo: string; nomes: [string, string]; anual: boolean; mudar: (anual: boolean) => void }
const Troca = ({ a, curto }: { a: Alcance; curto?: boolean }) => <span className="ex-per" role="group" aria-label={a.rotulo}>{a.nomes.map((nome, k) => <button key={nome} type="button" aria-label={nome} aria-pressed={a.anual === !!k} onClick={() => a.mudar(!!k)}>{curto ? ['Mês', 'Ano'][k] : nome}</button>)}</span>;
/** Na versão "dentro da página", a troca abre o conteúdo em vez de ocupar o topo. */
export function TrocaDentro({ a, celular }: { a: Alcance; celular: boolean }) { return useContext(Versao).topo === 'dentro' && celular ? <div className="per-dentro"><Troca a={a} /></div> : null; }

interface Periodo { nome: string; /** Um passo para trás e para a frente; `null` no fim do caminho. Sem setas quando falta. */ andar?: [(() => void) | null, (() => void) | null]; /** Volta ao mês atual tocando no nome. */ voltar?: () => void; nota?: string; tracejado?: boolean }
/** O período da página, à direita do título: o alcance, as setas e o nome, que volta para o mês atual. */
export function Topo({ a, celular, nome, andar, voltar, nota, tracejado }: Periodo & { a?: Alcance; celular: boolean }) {
  const { topo } = useContext(Versao), v = celular && a ? topo : null, un = a?.anual ? 'ano' : 'mês', volta = `Voltar para o ${un} atual`;
  const texto = <span aria-live="polite">{v === 'linha' && !a!.anual ? nome.slice(0, 3) : nome}</span>, embaixo = nota && <small>{nota}</small>;
  return (
    <span className="mn-acoes rv-topo" data-v={v ?? undefined}>
      {a && (!v || v === 'linha') && <Troca a={a} curto={v === 'linha'} />}
      <span className={andar ? 'nm' : 'nm nm-fixo'} data-tracejado={tracejado ? '' : undefined}>
        {andar && <Seta d={-1} rotulo={a?.anual ? 'Ano anterior' : 'Mês anterior'} para={!andar[0]} aoPressionar={() => andar[0]?.()} />}
        {v === 'periodo'
          ? <Painel rotulo={a!.rotulo} titulo={a!.rotulo} largura={220} alinhar="direita" folha gatilho={<Gat className="nm-nome nm-abre" aria-label={`${nome}. ${a!.rotulo}`}>{texto}<Icone nome="chevd" tamanho={13} />{embaixo}</Gat>}>{(fechar) => <>{a!.nomes.map((x, k) => <Op key={x} rotulo={x} radio marcado={a!.anual === !!k} aoPressionar={() => { a!.mudar(!!k); fechar(); }} />)}{voltar && <Op rotulo={volta} aoPressionar={() => { voltar(); fechar(); }} />}</>}</Painel>
          : voltar ? <button type="button" className="nm-nome" aria-label={volta} title={volta} onClick={voltar}>{texto}</button> : <b>{texto}{embaixo}</b>}
        {andar && <Seta d={1} rotulo={a?.anual ? 'Próximo ano' : 'Próximo mês'} para={!andar[1]} aoPressionar={() => andar[1]?.()} />}
      </span>
    </span>
  );
}
/** O mês da página, de `min` até o atual. */
export const doMes = (mes: number, mudar: (m: number) => void, min = -MESES): Periodo => ({ nome: nomeMes(mes), andar: [mes > min ? () => mudar(mes - 1) : null, mes ? () => mudar(mes + 1) : null], voltar: mes ? () => mudar(0) : undefined });

/** Quanto da meta já foi, numa pizza do tamanho de uma letra. Ex.: 9 de 20 → 45% dela. */
export const Andamento = ({ v, dica }: { v: number; dica: string }) => <span className="hb-and" role="img" aria-label={dica} title={dica}><svg viewBox="0 0 14 14" width="13" height="13" aria-hidden="true"><circle cx="7" cy="7" r="7" className="hb-fundo" /><circle cx="7" cy="7" r="3.500" className="hb-fatia" strokeDasharray={`${3.5 * 2 * Math.PI * v} 99`} transform="rotate(-90 7 7)" /></svg></span>;
