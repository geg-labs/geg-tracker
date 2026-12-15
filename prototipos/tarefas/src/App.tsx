import { cloneElement, useEffect, useId, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import { Botao, BotaoIcone, Caixa, Dica, GegProvider, Icone, Segmentado, useGeg } from '@geg-labs/react';
import { createPortal } from 'react-dom';
import { COLUNAS_PADRAO, Controles, type Anim, type Coluna, type EstadoControles, type OpcoesInteracao, type PosControles, type LadoFolhas } from './controles';
import { CONFIG_INICIAL, SEM_FILTRO, VISOES, herdar, montar, nFiltros, rotuloFechada, rotuloPrazo, type Bloco, type Linha, type Visao } from './visoes';
import perfil from './perfil.json';
import { BotaoNova, Criar, type FormaAdd, type ModoCriar } from './criar';
import { AREAS, TAREFAS, progDe, rotuloTempo, statusDe, type Area, type Prioridade, type Status, type Tarefa } from './dados';
import { tonsDaArea } from './areas';
import { GlifoStatus, Pilula, SeletorStatus, pendente, rotuloStatus, type EstiloStatus } from './status';
import { SeletorPrio, type EstiloPrio } from './prioridade';
import { IndicadorProg, type CorProg, type EstiloBarra, type NumProg } from './progresso';
import { IconeDeArea, type EstiloIcone } from './icones';
import { Detalhe, RecipienteDetalhe, acharTarefa, adicionarSub, aplicar, remover, type Acoes, type FormaDetalhe, type FormaDetalheCel } from './detalhe';
import { BarraLote, escolhidas, mover, type AplicarLote, type SelC, type SelD } from './lote';
import { MenuLinha, NovaSub, clonar, inserirApos, localizar, reinserir, rotuloPlanoAcao, useSegurar, type AcoesMenu, type AlvoMenu, type Local, type ModoMenu } from './menu-linha';

const PERFIL = { ...perfil, cabecalho: { estilo: 'neutro' }, cobrinha: { ...perfil.cobrinha, posicao: 'nenhuma' } };
type Largura = 'celular' | 'desktop';

type CorFazendo = 'marca' | 'ambar' | 'neutro';
type Destaque = 'nenhum' | 'fundo';
type Cabecalhos = 'ocultos' | 'visiveis';
type FundoConcluida = 'nenhum' | 'neutro' | 'verde';
type PosCompacto = 'inicio' | 'fim';

type Prefs = {
  prio: EstiloPrio; status: EstiloStatus; destaque: Destaque; fazendo: CorFazendo;
  icone: EstiloIcone; posCompacto: PosCompacto; barra: EstiloBarra; numero: NumProg; corProg: CorProg; fundoOk: FundoConcluida; cabecalhos: Cabecalhos; anim: Anim;
};

/** Dica rica da área (a Dica do DS só aceita texto): nome na cor da área e, se houver, o objetivo do mês.
Abre ao passar o mouse ou focar; Esc fecha. Proposta ao DS: Dica com conteúdo (DESIGN_FEEDBACK). */
function DicaArea({ a, cor, objetivo, estilo, children }: { a: Area; cor: { texto: string; forte: string; suave: string }; objetivo?: string; estilo: EstiloIcone; children: ReactElement<Record<string, unknown>> }) {
  const [v, setV] = useState(false);
  const id = useId();
  useEffect(() => {
    if (!v) return;
    const t = (e: KeyboardEvent) => e.key === 'Escape' && setV(false);
    document.addEventListener('keydown', t);
    return () => document.removeEventListener('keydown', t);
  }, [v]);
  return (
    <span className="dica-area-ancora" onMouseEnter={() => setV(true)} onMouseLeave={() => setV(false)} onFocus={() => setV(true)} onBlur={() => setV(false)}>
      {cloneElement(children, { 'aria-describedby': v ? id : undefined })}
      {v && (
        <span role="tooltip" id={id} className="dica-area" data-objetivo={objetivo ? '' : undefined}>
          <span className="dica-area-nome" style={{ color: cor.texto }}>
            <span className="dica-area-icone" style={{ color: cor.forte }}><IconeDeArea nome={a.icone} tamanho={14} estilo={estilo} /></span>
            {a.nome}
          </span>
          {objetivo && (
            <span className="dica-area-obj">
              <span className="dica-area-rotulo">
                Objetivo do mês
              </span>
              <b>{objetivo}</b>
            </span>
          )}
        </span>
      )}
    </span>
  );
}

/** Ícone da área. Tarefa de um objetivo mensal: ícone menor num círculo no tom suave da área; a dica diz qual. */
function IconeArea({ a, objetivo, estilo }: { a?: Area; objetivo?: string; estilo: EstiloIcone }) {
  const { modo, tema } = useGeg();
  if (!a) return <span className="ln-area" />;
  const t = tonsDaArea(a.cor, modo, tema.cores.superficie);
  const texto = objetivo ? `${a.nome} · objetivo do mês: ${objetivo}` : a.nome;
  const estiloSpan = { color: t.forte, background: objetivo ? t.suave : undefined, '--recorte': objetivo ? t.suave : undefined } as CSSProperties;
  return (
    <DicaArea a={a} cor={t} objetivo={objetivo} estilo={estilo}>
      <span className="ln-area" data-circulo={objetivo ? '' : undefined} style={estiloSpan}>
        <IconeDeArea nome={a.icone} tamanho={objetivo ? 13 : 17} estilo={estilo} /><span className="geg-oculto">{texto}</span>
      </span>
    </DicaArea>
  );
}

function NomeArea({ a }: { a?: Area }) {
  const { modo, tema } = useGeg();
  if (!a) return <span className="ln-area-nome" />;
  return <span className="ln-area-nome" aria-hidden="true" style={{ color: tonsDaArea(a.cor, modo, tema.cores.superficie).texto }}>{a.nome}</span>;
}

/** Status que vem das subtarefas: mostrado igual, mas não abre menu. */
function StatusDerivado({ s, titulo, curta, estilo }: { s: Status; titulo: string; curta?: boolean; estilo: EstiloStatus }) {
  const r = `Status de ${titulo}: ${rotuloStatus(s)}, vem das subtarefas`;
  return (
    <Dica texto="Vem das subtarefas">
      <span className="st-derivado" data-e={estilo} role="img" aria-label={r} tabIndex={0}>
        {estilo === 'compacto' ? <GlifoStatus s={s} /> : <Pilula s={s} curta={curta} />}
      </span>
    </Dica>
  );
}

type Mudar = (id: string, campo: Partial<Tarefa>) => void;
type Ctx = {
  larg: Largura; prefs: Prefs; mudar: Mudar; abertos: Set<string>; alternar: (id: string) => void; data?: 'prazo' | 'fechada'; abrir: (id: string) => void; aberta: string | null; nova?: string | null;
  /** 8c: menu da linha e subtarefa no fim da lista. */
  /** Colunas visíveis no computador. */ cols: Set<Coluna>;
  /** 8d: seleção em lote. */ sel: Set<string>; selecionando: boolean; selHover: boolean; alternarSel: (id: string, intervalo: boolean) => void;
  abrirMenu: (id: string, linha: HTMLElement, x?: number, y?: number, teclado?: boolean) => void; menuEm?: string; subEm: string | null; subFim: boolean; addSub: (paiId: string, titulo: string) => void; fecharSub: () => void;
};

/** Data da linha: prazo (visualização Prazos ou ordem por prazo) ou conclusão (Concluídas). */
function DataLinha({ t, mae, tipo }: { t: Tarefa; mae?: Tarefa; tipo: 'prazo' | 'fechada' }) {
  const d = tipo === 'prazo' ? (t.prazo ?? mae?.prazo) : t.fechada;
  if (d == null) return <span className="ln-data" />;
  const txt = tipo === 'prazo' ? rotuloPrazo(d) : rotuloFechada(d);
  return <span className="ln-data" data-tom={tipo === 'prazo' && d < 0 ? 'atraso' : tipo === 'prazo' && d === 0 ? 'hoje' : undefined}>{txt}</span>;
}

function No({ l, nivel, c }: { l: Linha; nivel: number; c: Ctx }) {
  const { t, mae, contexto } = l;
  const { larg, prefs, mudar, abertos, alternar } = c;
  const area = AREAS.find((a) => a.id === t.area);
  const { modo, tema } = useGeg();
  const tons = area ? tonsDaArea(area.cor, modo, tema.cores.superficie) : undefined;
  const prog = progDe(t);
  const temFilhos = !!t.filhos?.length;
  const aberto = temFilhos && abertos.has(t.id) !== !!contexto;
  const filhos: Linha[] = l.filhos ?? (t.filhos ?? []).map((f) => ({ t: f, mae: t }));
  const data = c.data && <DataLinha t={t} mae={mae} tipo={c.data} />;
  const ctx = contexto ? <span className="ln-ctx">{l.filhos!.length} de {t.filhos!.length} subtarefas</span> : null;
  const refMae = mae && nivel === 0 ? <span className="ln-mae" title={mae.titulo}>em {mae.titulo}</span> : null;
  const s = statusDe(t);
  const status = temFilhos
    ? <StatusDerivado s={s} titulo={t.titulo} curta={larg === 'celular'} estilo={prefs.status} />
    : <SeletorStatus estilo={prefs.status} valor={s} titulo={t.titulo} curta={larg === 'celular'} aoMudar={(x: Status) => mudar(t.id, { status: x })} />;
  const seg = useSegurar((el) => c.abrirMenu(t.id, el));
  const celular = larg === 'celular';
  /** Mostra a lista de subtarefas: aberta, ou com o campo de nova subtarefa pedido pelo menu. */
  const lista = aberto || (c.subEm === t.id && nivel === 0 && !mae);
  const podeSub = nivel === 0 && !mae && !contexto;
  const indicador = <IndicadorProg p={prog} v={prefs.barra} num={prefs.numero} cor={prefs.corProg} titulo={t.titulo} tons={tons} />;
  return (
    <li className="no">
      <div className="ln" data-id={t.id} data-s={s} data-nivel={nivel} data-contexto={contexto ? '' : undefined} data-aberta={c.aberta === t.id ? '' : undefined} data-nova={c.nova === t.id ? '' : undefined} data-menu={c.menuEm === t.id ? '' : undefined} data-sel={c.sel.has(t.id) ? '' : undefined} style={{ '--nivel': nivel, '--ln-hover': tons?.suave, '--ln-forte': tons?.forte } as CSSProperties} data-fechada={!pendente(s) || undefined}
        onClickCapture={(ev) => { if (celular && seg.segurou()) { ev.stopPropagation(); ev.preventDefault(); } }}
        onClick={(ev) => {
          const x = ev.target as HTMLElement;
          if (x.closest('input, label, [role=menu], [role=dialog]')) return;
          // selecionando, tocar na linha (ou no título) marca; Ctrl/⌘+clique também, no computador
          if (c.selecionando || (larg === 'desktop' && (ev.metaKey || ev.ctrlKey))) { if (!x.closest('.ln-exp, .st-ancora, .ln-prio, .ln-status, .ln-status-c')) { ev.preventDefault(); c.alternarSel(t.id, ev.shiftKey); } return; }
          if (!x.closest('button, [tabindex]')) c.abrir(t.id);
        }}
        onContextMenu={(ev) => { ev.preventDefault(); const tecl = ev.clientX === 0 && ev.clientY === 0; c.abrirMenu(t.id, ev.currentTarget, tecl ? undefined : ev.clientX, tecl ? undefined : ev.clientY, tecl); }}
        onKeyDown={(ev) => { if (ev.shiftKey && ev.key === 'F10') { ev.preventDefault(); c.abrirMenu(t.id, ev.currentTarget, undefined, undefined, true); } }}
        {...(celular ? { onPointerDown: seg.onPointerDown, onPointerMove: seg.onPointerMove, onPointerUp: seg.onPointerUp, onPointerCancel: seg.onPointerCancel } : {})}>
        {temFilhos ? (
          <button type="button" className="ln-exp" aria-expanded={aberto} aria-label={`${aberto ? 'Recolher' : 'Expandir'} subtarefas de ${t.titulo}`} onClick={() => alternar(t.id)}>
            <Icone nome="chev" tamanho={14} />
          </button>
        ) : <span className="ln-exp" />}
        {prefs.status === 'compacto' && prefs.posCompacto === 'inicio' && <span className="ln-status-c">{status}</span>}
        <span className="ln-marca">
          <IconeArea a={area} objetivo={t.objetivo} estilo={prefs.icone} />
          {(c.selecionando || c.selHover) && (
            <span className="ln-caixa" onClickCapture={(ev) => { ev.preventDefault(); ev.stopPropagation(); c.alternarSel(t.id, ev.shiftKey); }}>
              <Caixa rotulo={`Selecionar ${t.titulo}`} rotuloOculto marcado={c.sel.has(t.id)} />
            </span>
          )}
        </span>
        {larg === 'celular' ? (
          <span className="ln-corpo">
            <span className="ln-titulo"><button type="button" className="ln-abrir" onClick={(ev) => { if (!c.selecionando && !ev.metaKey && !ev.ctrlKey) { ev.stopPropagation(); c.abrir(t.id); } }}>{t.titulo}</button>{ctx}</span>
            {(prog || data || refMae) && <span className="ln-meta">{prog && indicador}{data}{refMae}</span>}
          </span>
        ) : <span className="ln-titulo"><button type="button" className="ln-titulo-txt ln-abrir" onClick={(ev) => { if (!c.selecionando && !ev.metaKey && !ev.ctrlKey) { ev.stopPropagation(); c.abrir(t.id); } }}>{t.titulo}</button>{ctx}{refMae}</span>}
        {larg === 'desktop' && c.cols.has('area') && <NomeArea a={area} />}
        {larg === 'desktop' && c.cols.has('objetivo') && <span className="ln-obj" title={t.objetivo ?? mae?.objetivo}>{t.objetivo ?? mae?.objetivo}</span>}
        {larg === 'desktop' && c.cols.has('progresso') && <span className="ln-prog">{indicador}</span>}
        {larg === 'desktop' && c.cols.has('tempo') && <span className="ln-tempo">{t.tempo ? rotuloTempo(t.tempo) : t.rapida ? 'Rápida' : ''}</span>}
        {larg === 'desktop' && c.cols.has('plano') && <span className="ln-plano" data-tom={t.plano && 'dia' in t.plano && t.plano.dia === 0 ? 'hoje' : undefined}>{t.plano && <Icone nome="sun" tamanho={12} />}{!t.plano ? '' : 'dia' in t.plano ? rotuloPrazo(t.plano.dia) : t.plano.semana === 0 ? 'Esta semana' : 'Próx. semana'}</span>}
        {larg === 'desktop' && data}
        <span className="ln-prio" data-e={prefs.prio}><SeletorPrio estilo={prefs.prio} valor={t.prio} titulo={t.titulo} aoMudar={(p: Prioridade) => mudar(t.id, { prio: p })} /></span>
        {prefs.status === 'pilula' && <span className="ln-status">{status}</span>}
        {prefs.status === 'compacto' && prefs.posCompacto === 'fim' && <span className="ln-status-c ln-status-c--fim">{status}</span>}
      </div>
      {lista && (
        <ul aria-label={`Subtarefas de ${t.titulo}`}>
          {aberto && filhos.map((f) => <No key={f.t.id} l={f} nivel={nivel + 1} c={c} />)}
          {podeSub && <NovaSub mae={t} nivel={nivel + 1} abrirJa={c.subEm === t.id} fixa={c.subFim && aberto} adicionar={(x) => c.addSub(t.id, x)} aoFechar={c.fecharSub} />}
        </ul>
      )}
    </li>
  );
}

function Lista({ blocos, c }: { blocos: Bloco[]; c: Ctx }) {
  const { larg, prefs } = c;
  return (
    <div className="lista" data-selecao={c.selecionando ? 'ativa' : c.selHover ? 'hover' : undefined} data-larg={larg} data-cor={prefs.fazendo} data-num={prefs.numero} data-destaque={prefs.destaque} data-fok={prefs.fundoOk} data-status={prefs.status}>
      {larg === 'desktop' && prefs.cabecalhos === 'visiveis' && (
        <div className="lista-cab" aria-hidden="true">
          <span className="c-exp" />
          {prefs.status === 'compacto' && prefs.posCompacto === 'inicio' && <span className="c-status-c" />}
          <span className="c-area" /><span className="c-titulo">Tarefa</span>{c.cols.has('area') && <span className="c-area-nome">Área</span>}{c.cols.has('objetivo') && <span className="c-obj">Objetivo</span>}{c.cols.has('progresso') && <span className="c-prog">Progresso</span>}{c.cols.has('tempo') && <span className="c-tempo">Tempo</span>}{c.cols.has('plano') && <span className="c-plano">Planejada</span>}
          {c.data && <span className="c-data">{c.data === 'prazo' ? 'Prazo' : 'Concluída'}</span>}
          <span className="c-prio" data-e={prefs.prio}>Prior.</span>
          {prefs.status === 'pilula' && <span className="c-status">Status</span>}
          {prefs.status === 'compacto' && prefs.posCompacto === 'fim' && <span className="c-status-c ln-status-c--fim" />}
        </div>
      )}
      {blocos.map((b, i) => (
        <section key={b.titulo ?? i} className="bloco" aria-label={b.titulo}>
          {b.titulo && <h3 className="bloco-tit" data-tom={b.tom}>{b.titulo}<span>{b.linhas.length}</span></h3>}
          <ul aria-label={b.titulo ?? 'Tarefas'}>
            {b.linhas.map((l) => <No key={l.t.id} l={l} nivel={0} c={c} />)}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Tela: controles + lista, com estado próprio (cada moldura é independente). */
/** Ações a mais da tela (8c): duplicar devolve o id da cópia; restaurar desfaz a exclusão. */
type AcoesTela = { duplicar: (id: string) => string | undefined; restaurar: (l: Local) => void; /** lote: troca a lista inteira (aplicar e desfazer) */ substituir: (f: (ts: Tarefa[]) => Tarefa[]) => void };
type Aviso = { texto: string; desfazer?: () => void; n: number };

function Tela({ larg, opc, prefs, tarefas, acoes, extras, forma, inicial, add, subFim, selD, selC }: {
  larg: Largura; opc: OpcoesInteracao; prefs: Prefs; tarefas: Tarefa[]; acoes: Acoes; extras: AcoesTela; forma: FormaDetalhe | FormaDetalheCel; inicial?: string; add: FormaAdd;
  subFim: boolean; selD: SelD; selC: SelC;
}) {
  const mudar = acoes.mudar;
  const [aberta, setAberta] = useState<string | null>(inicial ?? null);
  const raiz = useRef<HTMLDivElement>(null);
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  useEffect(() => setAncora(raiz.current?.closest<HTMLElement>('.moldura') ?? null), []);
  const fechar = () => { const id = aberta; setAberta(null); if (id) requestAnimationFrame(() => raiz.current?.querySelector<HTMLElement>(`[data-id="${id}"] .ln-abrir`)?.focus({ preventScroll: true })); };
  const achada = aberta ? acharTarefa(tarefas, aberta) : undefined;
  /** Abrir uma subtarefa mostra a linha dela na lista. */
  const abrir = (id: string) => {
    const a = acharTarefa(tarefas, id);
    if (a?.mae) setAbertos((x) => new Set(x).add(a.mae!.id));
    setAberta(id);
  };
  const [e, setE] = useState<EstadoControles>({ visao: 'principais', filtros: SEM_FILTRO, ordem: 'prioridade', modo: 'arvore', cfg: CONFIG_INICIAL });
  const [recentes, setRecentes] = useState<Set<string>>(() => new Set());
  const [novas, setNovas] = useState<Set<string>>(() => new Set());
  const [nova, setNova] = useState<string | null>(null);
  const [criando, setCriando] = useState(false);
  const [varias, setVarias] = useState(false);
  // Atalho no computador: N abre a criação (fora de campos de texto).
  useEffect(() => {
    if (larg !== 'desktop') return;
    const k = (ev: KeyboardEvent) => {
      const x = ev.target as HTMLElement;
      if (ev.key.toLowerCase() !== 'n' || ev.metaKey || ev.ctrlKey || ev.altKey || x.closest('input, textarea, [contenteditable], [role=dialog]')) return;
      ev.preventDefault(); setCriando(true);
    };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [larg]);
  useEffect(() => { if (!nova) return; const x = setTimeout(() => setNova(null), 1600); return () => clearTimeout(x); }, [nova]);
  const criar = (t: Tarefa) => {
    acoes.criar(t);
    setNovas((n) => new Set(n).add(t.id));
    setNova(t.id);
    requestAnimationFrame(() => raiz.current?.querySelector(`[data-id="${t.id}"]`)?.scrollIntoView({ block: 'nearest' }));
  };
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set());
  const [cols, setCols] = useState<Set<Coluna>>(() => new Set(COLUNAS_PADRAO));
  const alternarCol = (x: Coluna) => setCols((a) => { const n = new Set(a); if (n.has(x)) n.delete(x); else n.add(x); return n; });
  // 8c: menu da linha, campo de subtarefa pedido pelo menu e aviso com desfazer
  const [menu, setMenu] = useState<AlvoMenu | null>(null);
  const [subEm, setSubEm] = useState<string | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  useEffect(() => { if (!aviso) return; const x = setTimeout(() => setAviso(null), 5000); return () => clearTimeout(x); }, [aviso]);
  const avisar = (texto: string, desfazer?: () => void) => setAviso((a) => ({ texto, desfazer, n: (a?.n ?? 0) + 1 }));
  const modoMenu: ModoMenu = larg === 'desktop' ? 'cursor' : 'junto';
  const abrirMenu = (id: string, linha: HTMLElement, cx?: number, cy?: number, teclado?: boolean) => {
    if (!ancora) return;
    const m = ancora.getBoundingClientRect(); const lr = linha.getBoundingClientRect();
    const ox = m.left + ancora.clientLeft, oy = m.top + ancora.clientTop;
    // celular: abaixo da tarefa; acima se embaixo não couber o menu (~300 px)
    const lado = m.bottom - lr.bottom < 300 && lr.top - m.top > m.bottom - lr.bottom ? 'cima' : 'baixo';
    const x = modoMenu === 'cursor' ? (cx ?? lr.left + 48) - ox : lr.left + 6 - ox;
    const y = modoMenu === 'cursor' ? (cy ?? lr.bottom) - oy : lado === 'cima' ? lr.top - oy : lr.bottom - oy;
    setMenu({ id, x, y, linha, teclado, lado: modoMenu === 'junto' ? lado : undefined });
  };
  const fecharMenu = () => {
    const id = menu?.id; setMenu(null);
    if (id) requestAnimationFrame(() => { if (!raiz.current?.contains(document.activeElement) || document.activeElement === document.body) raiz.current?.querySelector<HTMLElement>(`[data-id="${id}"] .ln-abrir`)?.focus({ preventScroll: true }); });
  };
  const acoesMenu: AcoesMenu = {
    planejar: (id, p) => {
      const ant = acharTarefa(tarefas, id)?.t.plano;
      mudar(id, { plano: p });
      avisar(rotuloPlanoAcao(p), () => mudar(id, { plano: ant }));
    },
    addSub: (id) => { setAbertos((x) => new Set(x).add(id)); setSubEm(id); },
    duplicar: (id) => {
      const nid = extras.duplicar(id); if (!nid) return;
      setNovas((n) => new Set(n).add(nid)); setNova(nid);
      requestAnimationFrame(() => raiz.current?.querySelector(`[data-id="${nid}"]`)?.scrollIntoView({ block: 'nearest' }));
      avisar('Tarefa duplicada', () => acoes.excluir(nid));
    },
    abrir: (id) => abrir(id),
    excluir: (id) => {
      const l = localizar(tarefas, id); if (!l) return;
      if (aberta === id || achada?.mae?.id === id) setAberta(null);
      acoes.excluir(id);
      avisar(l.t.filhos?.length ? `Tarefa e ${l.t.filhos.length} subtarefas excluídas` : 'Tarefa excluída', () => extras.restaurar(l));
    },
  };
  const alvoMenu = menu ? acharTarefa(tarefas, menu.id) : undefined;

  // 8d: seleção em lote
  const [sel, setSel] = useState<Set<string>>(() => new Set());
  const [selAtiva, setSelAtiva] = useState(false);
  const ancoraSel = useRef<string | null>(null);
  const selecionando = selAtiva || sel.size > 0;
  const selHover = larg === 'desktop' && selD === 'hover';
  const sairSel = () => { setSel(new Set()); setSelAtiva(false); ancoraSel.current = null; };
  const visiveis = () => [...(raiz.current?.querySelectorAll<HTMLElement>('.lista .ln[data-id]') ?? [])].map((x) => x.dataset.id!);
  const alternarSel = (id: string, intervalo: boolean) => {
    setSelAtiva(true);
    const v = visiveis(), i = v.indexOf(ancoraSel.current ?? ''), j = v.indexOf(id);
    setSel((a) => {
      const n = new Set(a);
      if (intervalo && i >= 0 && j >= 0) for (const x of v.slice(Math.min(i, j), Math.max(i, j) + 1)) n.add(x);
      else if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
    ancoraSel.current = id;
  };
  useEffect(() => {
    if (!selecionando) return;
    const k = (ev: KeyboardEvent) => { if (ev.key === 'Escape' && !menu && !(ev.target as HTMLElement).closest('[role=dialog], .painel, input')) sairSel(); };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  });
  const lote = escolhidas(tarefas, sel);
  /** Aplica a mudança às selecionadas e avisa, com desfazer (volta a lista de antes). */
  const emLote = (texto: string, f: (ts: Tarefa[]) => Tarefa[]) => {
    const antes = tarefas;
    extras.substituir(f);
    avisar(texto, () => extras.substituir(() => antes));
  };
  const nSel = (n: number) => (n === 1 ? '1 tarefa' : `${n} tarefas`);
  const ap: AplicarLote = {
    plano: (p) => emLote(`${nSel(lote.length)} · ${rotuloPlanoAcao(p).toLowerCase()}`, (ts) => lote.reduce((r, x) => aplicar(r, x.t.id, { plano: p }), ts)),
    status: (st) => { const fs = lote.filter((x) => !x.t.filhos?.length); if (!pendente(st)) setRecentes((r) => new Set([...r, ...fs.map((x) => x.t.id)])); emLote(`${nSel(fs.length)} · ${rotuloStatus(st).toLowerCase()}`, (ts) => fs.reduce((r, x) => aplicar(r, x.t.id, { status: st }), ts)); },
    prio: (pr) => emLote(`${nSel(lote.length)} · ${pr == null ? 'sem prioridade' : `prioridade ${pr}`}`, (ts) => lote.reduce((r, x) => aplicar(r, x.t.id, { prio: pr }), ts)),
    area: (a) => { const tp = lote.filter((x) => !x.mae); emLote(`${nSel(tp.length)} · ${a ? AREAS.find((y) => y.id === a)!.nome : 'sem área'}`, (ts) => tp.reduce((r, x) => aplicar(r, x.t.id, { area: a }), ts)); },
    mover: (maeId) => {
      const r = mover(tarefas, lote.map((x) => x.t.id), maeId);
      if (maeId) setAbertos((x) => new Set(x).add(maeId));
      const destino = maeId ? `em ${acharTarefa(tarefas, maeId)?.t.titulo}` : 'no primeiro nível';
      emLote(`${nSel(r.movidas)} ${destino}${r.puladas ? ` · ${r.puladas} ficou como estava` : ''}`, () => r.ts);
    },
    excluir: () => {
      const ids = new Set(lote.filter((x) => !(x.mae && sel.has(x.mae.id))).map((x) => x.t.id));
      if (aberta && (ids.has(aberta) || (achada?.mae && ids.has(achada.mae.id)))) setAberta(null);
      emLote(`${nSel(ids.size)} excluída${ids.size === 1 ? '' : 's'}`, (ts) => [...ids].reduce((r, id) => remover(r, id), ts));
      sairSel();
    },
  };
  if (selC === 'menu' || larg === 'desktop') acoesMenu.selecionar = (id) => { setSelAtiva(true); setSel(new Set([id])); ancoraSel.current = id; };
  const alternar = (id: string) => setAbertos((a) => { const n = new Set(a); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const mudarE = (m: Partial<EstadoControles>) => {
    if (m.visao && m.visao !== e.visao) { setRecentes(new Set()); setNovas(new Set()); setAbertos(new Set()); }
    setE((x) => ({ ...x, ...m }));
  };
  const mudarT: Mudar = (id, campo) => {
    if (campo.status && !pendente(campo.status)) setRecentes((r) => new Set(r).add(id));
    mudar(id, campo);
  };
  const { blocos, total } = montar(tarefas, { ...e, recentes, novas });
  const her = herdar(e);
  const podeCriar = e.visao !== 'concluidas';
  const celular = larg === 'celular';
  /** Onde a criação abre. Na barra, segue a configuração das opções (junto do botão ou folha). */
  const modo: ModoCriar = add === 'barra' ? (celular && opc.folhas === 'folha' ? 'folha' : 'pop') : celular ? 'folha' : 'linha';
  const criacao = podeCriar && <Criar key={`${e.visao}|${JSON.stringify(e.filtros)}`} celular={celular} her={her} tarefas={tarefas} criar={criar} ancora={ancora} base={celular && opc.pos === 'base'} forma={add} modo={modo} aberto={criando} setAberto={setCriando} varias={varias} setVarias={setVarias} />;
  const fim = add === 'linha-fim';
  const data = e.visao === 'concluidas' ? 'fechada' : e.visao === 'prazos' || e.ordem === 'prazo' || (larg === 'desktop' && cols.has('prazo')) ? 'prazo' : undefined;
  const filtrado = nFiltros(e.filtros) > 0 || !!e.filtros.busca;
  const contagens = Object.fromEntries(VISOES.map((v) => [v.valor, montar(tarefas, { ...e, visao: v.valor, filtros: SEM_FILTRO, recentes: new Set() }).total])) as Record<Visao, number>;
  const base = larg === 'celular' && opc.pos === 'base';
  const botaoSel = (celular ? selC === 'botao' : selD === 'botao') && (celular
    ? <BotaoIcone icone="check" rotulo={selecionando ? 'Sair da seleção' : 'Selecionar'} tamanhoIcone={18} className="lt-gatilho" aria-pressed={selecionando} aoPressionar={() => (selecionando ? sairSel() : setSelAtiva(true))} />
    : <Botao variante="fantasma" neutro tamanho="pequeno" icone="check" className="lt-gatilho" aria-pressed={selecionando} aoPressionar={() => (selecionando ? sairSel() : setSelAtiva(true))}>{selecionando ? 'Cancelar' : 'Selecionar'}</Botao>);
  const controles = <Controles larg={larg} e={e} mudar={mudarE} contagens={contagens} tarefas={tarefas} opc={opc} colunas={{ sel: cols, alternar: alternarCol }} extra={(add === 'barra' && podeCriar) || botaoSel ? (
    <>
      {botaoSel}
      {add === 'barra' && podeCriar && (
        <span className="geg-menu-ancora cr-ancora">
          <BotaoNova celular={larg === 'celular'} aberto={criando} aoPressionar={() => setCriando(!criando)} />
          {modo === 'pop' && criacao}
        </span>
      )}
    </>
  ) : undefined} />;
  const detalhe = (
    <RecipienteDetalhe forma={forma} aberto={!!achada} fechar={fechar} rotulo={achada?.t.titulo ?? ''} ancora={ancora}>
      {achada && <Detalhe t={achada.t} mae={achada.mae} tarefas={tarefas} acoes={{ ...acoes, mudar: mudarT }} abrir={abrir} fechar={fechar} celular={larg === 'celular'} forma={forma} cor={prefs.fazendo} />}
    </RecipienteDetalhe>
  );
  const recuo = prefs.status === 'compacto' && prefs.posCompacto === 'inicio' ? 52 : 22;
  return (
    <div ref={raiz} className="tela" data-lote={selecionando ? '' : undefined} data-detalhe={achada ? forma : undefined} style={{ '--recuo-titulo': `${recuo}px` } as CSSProperties}>
      <div className="tela-princ" data-pos={base ? 'base' : undefined}>
      {!base && controles}
      <div className="tela-lista">
        {total === 0 ? (
          <p className="vazio">
            {filtrado ? 'Nenhuma tarefa com esses filtros.' : 'Nenhuma tarefa aqui.'}
            {filtrado && <button type="button" onClick={() => mudarE({ filtros: SEM_FILTRO })}>Limpar filtros</button>}
          </p>
        ) : <Lista blocos={blocos} c={{ larg, prefs, mudar: mudarT, abertos, alternar, data, abrir, aberta, nova, cols, sel, selecionando, selHover, alternarSel, abrirMenu, menuEm: menu?.id, subEm, subFim, addSub: acoes.addSub, fecharSub: () => setSubEm(null) }} />}
        {fim && !selecionando && criacao}
      </div>
      {base && controles}
      </div>
      {celular && !fim && modo === 'folha' && !achada && !selecionando && criacao}
      {detalhe}
      {menu && alvoMenu && ancora && <MenuLinha alvo={menu} t={alvoMenu.t} mae={alvoMenu.mae} modo={modoMenu} ancora={ancora} acoes={acoesMenu} fechar={fecharMenu} />}
      {selecionando && ancora && <BarraLote sel={lote} tarefas={tarefas} total={visiveis().length || total} celular={celular} base={base} ancora={ancora} ap={ap} todas={() => setSel(new Set(visiveis()))} sair={sairSel} />}
      {aviso && ancora && createPortal(
        <div key={aviso.n} className="aviso-acao" role="status" data-base={base ? '' : undefined} data-lote={selecionando ? '' : undefined}>
          <span>{aviso.texto}</span>
          {aviso.desfazer && <Botao variante="fantasma" tamanho="pequeno" aoPressionar={() => { aviso.desfazer!(); setAviso(null); }}>Desfazer</Botao>}
        </div>, ancora)}
    </div>
  );
}


type OpcaoSeg = { valor: string; rotulo: string };
function Pref<K extends keyof Prefs>({ k, rotulo, opcoes, prefs, setPrefs, classe }: { k: K; rotulo: string; opcoes: OpcaoSeg[]; prefs: Prefs; setPrefs: (f: (p: Prefs) => Prefs) => void; classe?: string }) {
  return (
    <span className={['pref', classe].filter(Boolean).join(' ')}>
      {rotulo} <Segmentado rotulo={rotulo} valor={prefs[k] as string} aoMudar={(x) => setPrefs((p) => ({ ...p, [k]: x }))} opcoes={opcoes} />
    </span>
  );
}

export function App() {
  const [tema, setTema] = useState<'claro' | 'escuro'>('escuro');
  const [prefs, setPrefs] = useState<Prefs>({
    prio: 'numero', status: 'pilula', destaque: 'nenhum', fazendo: 'marca',
    icone: 'contorno', posCompacto: 'inicio', barra: 'fina', numero: 'nenhum', corProg: 'area', fundoOk: 'nenhum', cabecalhos: 'ocultos', anim: 'origem',
  });
  const [tarefas, setTarefas] = useState(TAREFAS);
  const acoes: Acoes = {
    mudar: (id, campo) => setTarefas((ts) => aplicar(ts, id, campo)),
    addSub: (paiId, titulo) => setTarefas((ts) => adicionarSub(ts, paiId, titulo)),
    excluir: (id) => setTarefas((ts) => remover(ts, id)),
    criar: (t) => setTarefas((ts) => [t, ...ts]),
  };
  const extras: AcoesTela = {
    duplicar: (id) => { const a = acharTarefa(tarefas, id); if (!a) return undefined; const c = clonar(a.t); setTarefas((ts) => inserirApos(ts, id, c)); return c.id; },
    restaurar: (l) => setTarefas((ts) => reinserir(ts, l)),
    substituir: (f) => setTarefas(f),
  };
  const [subFim, setSubFim] = useState(false);
  const [selD, setSelD] = useState<SelD>('hover');
  const [selC, setSelC] = useState<SelC>('menu');
  const [formaD, setFormaD] = useState<FormaDetalhe>('lateral');
  const formaC: FormaDetalheCel = 'pagina';
  const [posC, setPosC] = useState<PosControles>('topo');
  const [folhasC, setFolhasC] = useState<LadoFolhas>('junto');
  const [addD, setAddD] = useState<FormaAdd>('linha-fim');
  const [addC, setAddC] = useState<FormaAdd>('fab-mini');
  const opc: OpcoesInteracao = { seletor: 'folha', filtro: 'etapas', ordem: 'menu' };
  const opcC: OpcoesInteracao = { ...opc, pos: posC, folhas: folhasC };
  const p = { prefs, setPrefs };

  return (
    <GegProvider perfil={PERFIL} tema={tema} className="pagina">
      <div data-anim={prefs.anim}>
      <header className="topo">
        <p className="sobre">GEG Tracker · tela Tarefas · componente 8d · em avaliação</p>
        <h1>Seleção em lote</h1>
        <p>
          Marque várias tarefas e mude todas de uma vez: planejar, status, prioridade, área, mover para outra tarefa-mãe ou
          excluir, sempre com desfazer. Compare as formas de entrar na seleção.
        </p>
      </header>

      <div className="opcoes-detalhe" role="group" aria-label="Seleção em lote">
        <span className="pref"><b className="novo">Novo</b> Selecionar no computador <Segmentado rotulo="Selecionar no computador" valor={selD} aoMudar={(x) => setSelD(x as SelD)} opcoes={[{ valor: 'hover', rotulo: 'Caixa ao passar o mouse' }, { valor: 'botao', rotulo: 'Botão na barra' }]} /></span>
        <span className="pref">Selecionar no celular <Segmentado rotulo="Selecionar no celular" valor={selC} aoMudar={(x) => setSelC(x as SelC)} opcoes={[{ valor: 'menu', rotulo: 'Segurar → Selecionar' }, { valor: 'botao', rotulo: 'Botão na barra' }]} /></span>
      </div>

      <div className="opcoes-detalhe" role="group" aria-label="Menu da linha">
        <span className="pref"><b className="novo">Preferência</b> Subtarefa no fim da lista <Segmentado rotulo="Subtarefa no fim da lista" valor={subFim ? 'com' : 'sem'} aoMudar={(x) => setSubFim(x === 'com')} opcoes={[{ valor: 'com', rotulo: 'Com' }, { valor: 'sem', rotulo: 'Sem' }]} /></span>
      </div>

      <div className="opcoes-detalhe" role="group" aria-label="Botão de adicionar">
        <span className="pref">Adicionar no computador <Segmentado rotulo="Adicionar no computador" valor={addD} aoMudar={(x) => setAddD(x as FormaAdd)} opcoes={[{ valor: 'linha-fim', rotulo: 'Linha no fim' }, { valor: 'barra', rotulo: 'Na barra' }]} /></span>
        <span className="pref">Adicionar no celular <Segmentado rotulo="Adicionar no celular" valor={addC} aoMudar={(x) => setAddC(x as FormaAdd)} opcoes={[{ valor: 'fab-mini', rotulo: 'Botão discreto' }, { valor: 'linha-fim', rotulo: 'No fim da lista' }, { valor: 'barra', rotulo: 'Na barra' }]} /></span>
      </div>
      <div className="opcoes-detalhe" role="group" aria-label="Opções do detalhe">
        <span className="pref">Detalhe no computador <Segmentado rotulo="Detalhe no computador" valor={formaD} aoMudar={(x) => setFormaD(x as FormaDetalhe)} opcoes={[{ valor: 'lateral', rotulo: 'Painel ao lado' }, { valor: 'dialogo', rotulo: 'Janela central' }]} /></span>
      </div>
      <div className="opcoes-detalhe opcoes-uma-mao" role="group" aria-label="Uso com uma mão (celular)">
        <span className="pref"><b className="novo">Novo</b> Controles no celular <Segmentado rotulo="Controles no celular" valor={posC} aoMudar={(x) => setPosC(x as PosControles)} opcoes={[{ valor: 'topo', rotulo: 'Em cima' }, { valor: 'base', rotulo: 'Embaixo' }]} /></span>
        <span className="pref">Opções abrem <Segmentado rotulo="Opções abrem" valor={folhasC} aoMudar={(x) => setFolhasC(x as LadoFolhas)} opcoes={[{ valor: 'junto', rotulo: 'Junto do botão' }, { valor: 'folha', rotulo: 'Folha embaixo' }]} /></span>
      </div>

      <div className="controles">
        <Segmentado rotulo="Tema" valor={tema} aoMudar={(x) => setTema(x as 'claro' | 'escuro')} opcoes={[{ valor: 'claro', rotulo: 'Claro' }, { valor: 'escuro', rotulo: 'Escuro' }]} />
      </div>


      <details className="prefs">
        <summary>Preferências de exibição da tabela (aprovadas)</summary>
        <Pref k="prio" rotulo="Prioridade" opcoes={[{ valor: 'numero', rotulo: 'Número' }, { valor: 'pilula', rotulo: 'Pílula' }]} {...p} />
        <Pref k="status" rotulo="Status" opcoes={[{ valor: 'pilula', rotulo: 'Pílula' }, { valor: 'compacto', rotulo: 'Compacto' }]} {...p} />
        <Pref k="posCompacto" rotulo="Posição do compacto" opcoes={[{ valor: 'inicio', rotulo: 'No início' }, { valor: 'fim', rotulo: 'Após a prioridade' }]} {...p} />
        <Pref k="destaque" rotulo='Destaque de "Fazendo"' opcoes={[{ valor: 'nenhum', rotulo: 'Nenhum' }, { valor: 'fundo', rotulo: 'Fundo na linha' }]} {...p} />
        <Pref k="fazendo" rotulo='Cor de "Fazendo"' opcoes={[{ valor: 'marca', rotulo: 'Marca' }, { valor: 'ambar', rotulo: 'Âmbar' }, { valor: 'neutro', rotulo: 'Neutro' }]} {...p} />
        <Pref k="fundoOk" rotulo='Fundo de "Concluída"' opcoes={[{ valor: 'nenhum', rotulo: 'Nenhum' }, { valor: 'neutro', rotulo: 'Neutro' }, { valor: 'verde', rotulo: 'Verde' }]} {...p} />
        <Pref k="icone" rotulo="Ícone da área" opcoes={[{ valor: 'contorno', rotulo: 'Contorno' }, { valor: 'cheio', rotulo: 'Preenchido' }]} {...p} />
        <Pref k="barra" rotulo="Barra de progresso" classe="pref--barra" opcoes={[{ valor: 'fina', rotulo: 'Fina' }, { valor: 'tingida', rotulo: 'Tingida' }, { valor: 'segmentada', rotulo: 'Segmentada' }, { valor: 'onda', rotulo: 'Onda suave' }]} {...p} />
        <Pref k="numero" rotulo="Número do progresso" classe="pref--num" opcoes={[{ valor: 'nenhum', rotulo: 'Sem número' }, { valor: 'pct', rotulo: '40%' }, { valor: 'cont', rotulo: '2/5' }]} {...p} />
        <Pref k="corProg" rotulo="Cor do progresso" opcoes={[{ valor: 'area', rotulo: 'Da área' }, { valor: 'neutra', rotulo: 'Neutra clara' }]} {...p} />
        <Pref k="cabecalhos" rotulo="Títulos das colunas" opcoes={[{ valor: 'ocultos', rotulo: 'Ocultos' }, { valor: 'visiveis', rotulo: 'Visíveis' }]} {...p} />
          <Pref k="anim" rotulo="Animações" opcoes={[{ valor: 'origem', rotulo: 'Ligadas' }, { valor: 'nenhuma', rotulo: 'Desligadas' }]} {...p} />
      </details>

      <section className="variante">
        <div className="variante-texto">
          <h2>O que cada opção faz</h2>
          <p><b>Selecionar no computador</b> · <b>Caixa ao passar o mouse</b>: a caixa aparece no lugar do ícone da área; marcar uma liga a seleção. <b>Botão na barra</b>: “Selecionar” liga a seleção e mostra as caixas. Nos dois: Shift marca um intervalo, Ctrl/⌘+clique marca uma linha, e o menu do botão direito tem “Selecionar”.</p>
          <p><b>Selecionar no celular</b> · <b>Segurar → Selecionar</b>: segure a tarefa e escolha “Selecionar” no menu. <b>Botão na barra</b>: o ✓ na barra liga a seleção. Selecionando, tocar numa linha marca ou desmarca.</p>
          <p><b>Ações em lote</b> · a barra embaixo mostra quantas estão marcadas, “Todas” e as ações. Tarefa com subtarefas segue as subtarefas no status; subtarefa segue a área da tarefa-mãe; tarefa com subtarefas não vira subtarefa (são só dois níveis). Ao mover, a subtarefa passa a ter a área da nova mãe. Esc ou ✕ sai da seleção.</p>
          <p><b>Sem reordenar</b> · as subtarefas seguem a mesma ordem da lista (prioridade, prazo ou antiguidade).</p>
          <p><b>Menu no computador</b> · lista com <b>Planejar ▸</b> numa linha só; as opções abrem num submenu ao lado (seta para a direita também abre).</p>
          <p><b>Menu no celular</b> · abre junto da tarefa, logo abaixo dela (acima, se não couber); a tarefa se destaca e o resto escurece. <b>Planejar</b> troca o conteúdo do menu no lugar, com voltar.</p>
          <p><b>Colunas (computador)</b> · as de hoje ficam por padrão; em <b>Ordenar → Colunas</b> dá para ligar Área, Objetivo, Tempo, Planejada e Prazo (sempre), ou desligar o Progresso.</p>
          <p><b>Subtarefa no fim da lista</b> · preferência, desligada por padrão: com ela, toda lista de subtarefas aberta termina em “+ Adicionar subtarefa”, como no Notion. Sem ela, o campo aparece pelo menu. Enter adiciona e o campo continua aberto; Esc fecha.</p>
          <p><b>Desfazer</b> · planejar, duplicar e excluir mostram um aviso embaixo com “Desfazer” por 5 segundos. Duplicar cria uma cópia “a fazer” logo abaixo, com as subtarefas.</p>
          <p><b>Onde fica</b> · no computador, a linha <b>+ Nova tarefa</b> no fim da lista (padrão) ou <b>+ Nova</b> na barra. No celular, o <b>botão discreto</b> no canto (padrão), uma linha no fim da lista ou <b>+</b> na barra. Teclado: <b>N</b> abre a criação.</p>
          <p><b>Na barra</b> · a criação segue as opções do celular: <b>junto do botão</b> abre um painel preso a ele (para baixo com a barra em cima, para cima com ela embaixo); <b>folha embaixo</b> abre a folha.</p>
          <p><b>Criar várias</b> · no painel e na folha. Desligado, o painel fecha depois de criar; ligado, ele continua aberto para a próxima. Na linha da lista, o campo sempre continua aberto.</p>
          <p><b>Propriedades</b> · botões compactos embaixo do campo: área, prioridade, prazo, planejada, tempo e objetivo, já preenchidos com o que veio da visualização e dos filtros. Em Prazos, só cria com prazo. No painel e na folha, as opções aparecem no lugar, com “voltar”.</p>
          <p><b>Depois de criar</b> · a tarefa ganha um destaque suave na cor da área e fica na lista até trocar de visualização.</p>
          <p><b>Tempo com unidade</b> · no detalhe e na criação: número + min, h, dias, semanas ou meses, guardado como você escreveu. Até 15 min entra em Rápidas; dias, semanas e meses nunca.</p>
          <p><b>Área da tarefa-mãe</b> · trocar a área dela leva as subtarefas junto. A área também pode ficar vazia (Sem área).</p>
        </div>
        <div className="molduras">
          <figure>
            <figcaption>Celular · 375 × 720</figcaption>
            <div className="moldura moldura--celular"><div className="rolagem"><Tela key={formaC} larg="celular" opc={opcC} prefs={prefs} tarefas={tarefas} acoes={acoes} extras={extras} forma={formaC} add={addC} subFim={subFim} selD={selD} selC={selC} /></div></div>
          </figure>
          <figure>
            <figcaption>Desktop</figcaption>
            <div className="moldura moldura--desktop"><Tela key={formaD} larg="desktop" opc={opc} prefs={prefs} tarefas={tarefas} acoes={acoes} extras={extras} forma={formaD} add={addD} subFim={subFim} selD={selD} selC={selC} /></div>
          </figure>
        </div>
      </section>
      </div>
    </GegProvider>
  );
}
