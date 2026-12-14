import { cloneElement, useEffect, useId, useState, type CSSProperties, type ReactElement } from 'react';
import { Dica, GegProvider, Icone, Segmentado, useGeg } from '@geg-labs/react';
import { Controles, type EstadoControles, type OpcoesInteracao } from './controles';
import { CONFIG_INICIAL, SEM_FILTRO, VISOES, montar, nFiltros, rotuloFechada, rotuloPrazo, type Bloco, type Linha, type Visao } from './visoes';
import perfil from './perfil.json';
import { AREAS, TAREFAS, progDe, statusDe, type Area, type Prioridade, type Status, type Tarefa } from './dados';
import { tonsDaArea } from './areas';
import { GlifoStatus, Pilula, SeletorStatus, pendente, rotuloStatus, type EstiloStatus } from './status';
import { SeletorPrio, type EstiloPrio } from './prioridade';
import { IndicadorProg, type CorProg, type EstiloBarra, type NumProg } from './progresso';
import { IconeDeArea, type EstiloIcone } from './icones';

const PERFIL = { ...perfil, cabecalho: { estilo: 'neutro' }, cobrinha: { ...perfil.cobrinha, posicao: 'nenhuma' } };
type Largura = 'celular' | 'desktop';

type CorFazendo = 'marca' | 'ambar' | 'neutro';
type Destaque = 'nenhum' | 'fundo';
type NomeAreaPref = 'oculto' | 'coluna';
type Cabecalhos = 'ocultos' | 'visiveis';
type FundoConcluida = 'nenhum' | 'neutro' | 'verde';
type PosCompacto = 'inicio' | 'fim';

type Prefs = {
  prio: EstiloPrio; status: EstiloStatus; destaque: Destaque; fazendo: CorFazendo; nomeArea: NomeAreaPref;
  icone: EstiloIcone; posCompacto: PosCompacto; barra: EstiloBarra; numero: NumProg; corProg: CorProg; fundoOk: FundoConcluida; cabecalhos: Cabecalhos;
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

type Mudar = (id: string, campo: Partial<Pick<Tarefa, 'status' | 'prio'>>) => void;
type Ctx = { larg: Largura; prefs: Prefs; mudar: Mudar; abertos: Set<string>; alternar: (id: string) => void; data?: 'prazo' | 'fechada' };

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
  const indicador = <IndicadorProg p={prog} v={prefs.barra} num={prefs.numero} cor={prefs.corProg} titulo={t.titulo} tons={tons} />;
  return (
    <li className="no">
      <div className="ln" data-s={s} data-nivel={nivel} data-contexto={contexto ? '' : undefined} style={{ '--nivel': nivel, '--ln-hover': tons?.suave } as CSSProperties} data-fechada={!pendente(s) || undefined}>
        {temFilhos ? (
          <button type="button" className="ln-exp" aria-expanded={aberto} aria-label={`${aberto ? 'Recolher' : 'Expandir'} subtarefas de ${t.titulo}`} onClick={() => alternar(t.id)}>
            <Icone nome="chev" tamanho={14} />
          </button>
        ) : <span className="ln-exp" />}
        {prefs.status === 'compacto' && prefs.posCompacto === 'inicio' && <span className="ln-status-c">{status}</span>}
        <IconeArea a={area} objetivo={t.objetivo} estilo={prefs.icone} />
        {larg === 'celular' ? (
          <span className="ln-corpo">
            <span className="ln-titulo">{t.titulo}{ctx}</span>
            {(prog || data || refMae) && <span className="ln-meta">{prog && indicador}{data}{refMae}</span>}
          </span>
        ) : <span className="ln-titulo"><span className="ln-titulo-txt">{t.titulo}</span>{ctx}{refMae}</span>}
        {prefs.nomeArea === 'coluna' && larg === 'desktop' && <NomeArea a={area} />}
        {larg === 'desktop' && <span className="ln-prog">{indicador}</span>}
        {larg === 'desktop' && data}
        <span className="ln-prio" data-e={prefs.prio}><SeletorPrio estilo={prefs.prio} valor={t.prio} titulo={t.titulo} aoMudar={(p: Prioridade) => mudar(t.id, { prio: p })} /></span>
        {prefs.status === 'pilula' && <span className="ln-status">{status}</span>}
        {prefs.status === 'compacto' && prefs.posCompacto === 'fim' && <span className="ln-status-c ln-status-c--fim">{status}</span>}
      </div>
      {aberto && (
        <ul aria-label={`Subtarefas de ${t.titulo}`}>
          {filhos.map((f) => <No key={f.t.id} l={f} nivel={nivel + 1} c={c} />)}
        </ul>
      )}
    </li>
  );
}

function Lista({ blocos, c }: { blocos: Bloco[]; c: Ctx }) {
  const { larg, prefs } = c;
  return (
    <div className="lista" data-larg={larg} data-cor={prefs.fazendo} data-num={prefs.numero} data-destaque={prefs.destaque} data-fok={prefs.fundoOk} data-status={prefs.status}>
      {larg === 'desktop' && prefs.cabecalhos === 'visiveis' && (
        <div className="lista-cab" aria-hidden="true">
          <span className="c-exp" />
          {prefs.status === 'compacto' && prefs.posCompacto === 'inicio' && <span className="c-status-c" />}
          <span className="c-area" /><span className="c-titulo">Tarefa</span>{prefs.nomeArea === 'coluna' && <span className="c-area-nome">Área</span>}<span className="c-prog">Progresso</span>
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
function Tela({ larg, opc, prefs, tarefas, mudar }: { larg: Largura; opc: OpcoesInteracao; prefs: Prefs; tarefas: Tarefa[]; mudar: Mudar }) {
  const [e, setE] = useState<EstadoControles>({ visao: 'principais', filtros: SEM_FILTRO, ordem: 'prioridade', modo: 'arvore', cfg: CONFIG_INICIAL });
  const [recentes, setRecentes] = useState<Set<string>>(() => new Set());
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set());
  const alternar = (id: string) => setAbertos((a) => { const n = new Set(a); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const mudarE = (m: Partial<EstadoControles>) => {
    if (m.visao && m.visao !== e.visao) { setRecentes(new Set()); setAbertos(new Set()); }
    setE((x) => ({ ...x, ...m }));
  };
  const mudarT: Mudar = (id, campo) => {
    if (campo.status && !pendente(campo.status)) setRecentes((r) => new Set(r).add(id));
    mudar(id, campo);
  };
  const { blocos, total } = montar(tarefas, { ...e, recentes });
  const data = e.visao === 'concluidas' ? 'fechada' : e.visao === 'prazos' || e.ordem === 'prazo' ? 'prazo' : undefined;
  const filtrado = nFiltros(e.filtros) > 0 || !!e.filtros.busca;
  const contagens = Object.fromEntries(VISOES.map((v) => [v.valor, montar(tarefas, { ...e, visao: v.valor, filtros: SEM_FILTRO, recentes: new Set() }).total])) as Record<Visao, number>;
  const recuo = prefs.status === 'compacto' && prefs.posCompacto === 'inicio' ? 80 : 50;
  return (
    <div className="tela" style={{ '--recuo-titulo': `${recuo}px` } as CSSProperties}>
      <Controles larg={larg} e={e} mudar={mudarE} contagens={contagens} tarefas={tarefas} opc={opc} />
      {total === 0 ? (
        <p className="vazio">
          {filtrado ? 'Nenhuma tarefa com esses filtros.' : 'Nenhuma tarefa aqui.'}
          {filtrado && <button type="button" onClick={() => mudarE({ filtros: SEM_FILTRO })}>Limpar filtros</button>}
        </p>
      ) : <Lista blocos={blocos} c={{ larg, prefs, mudar: mudarT, abertos, alternar, data }} />}
    </div>
  );
}

const mapear = (ts: Tarefa[], id: string, campo: Partial<Tarefa>): Tarefa[] =>
  ts.map((t) => (t.id === id ? { ...t, ...campo } : t.filhos ? { ...t, filhos: mapear(t.filhos, id, campo) } : t));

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
    prio: 'numero', status: 'pilula', destaque: 'nenhum', fazendo: 'marca', nomeArea: 'oculto',
    icone: 'contorno', posCompacto: 'inicio', barra: 'fina', numero: 'nenhum', corProg: 'area', fundoOk: 'neutro', cabecalhos: 'ocultos',
  });
  const [tarefas, setTarefas] = useState(TAREFAS);
  const mudar: Mudar = (id, campo) => setTarefas((ts) => mapear(ts, id, campo));
  const [opc, setOpc] = useState<OpcoesInteracao>({ anim: 'origem', seletor: 'menu', filtro: 'lista', ordem: 'menu' });
  const o = <K extends keyof OpcoesInteracao>(k: K, rotulo: string, opcoes: { valor: OpcoesInteracao[K]; rotulo: string }[]) => (
    <span className="pref">{rotulo} <Segmentado rotulo={rotulo} valor={opc[k]} aoMudar={(x) => setOpc((v) => ({ ...v, [k]: x }))} opcoes={opcoes} /></span>
  );
  const p = { prefs, setPrefs };

  return (
    <GegProvider perfil={PERFIL} tema={tema} className="pagina">
      <div data-anim={opc.anim}>
      <header className="topo">
        <p className="sobre">GEG Tracker · tela Tarefas · componente 7 de 8 · interação</p>
        <h1>Controles</h1>
        <p>
          A aparência A está escolhida. Agora é a interação: escolha abaixo a animação, o seletor de visualização do
          celular, o formato do filtro e o de ordenar/modo. Tudo funciona nas duas molduras.
        </p>
      </header>

      <div className="controles">
        <Segmentado rotulo="Tema" valor={tema} aoMudar={(x) => setTema(x as 'claro' | 'escuro')} opcoes={[{ valor: 'claro', rotulo: 'Claro' }, { valor: 'escuro', rotulo: 'Escuro' }]} />
      </div>

      <section className="prefs prefs--opc" aria-label="Opções de interação">
        <b>Opções de interação</b>
        {o('anim', 'Animação', [{ valor: 'origem', rotulo: 'Cresce do botão' }, { valor: 'opacidade', rotulo: 'Só aparece' }, { valor: 'nenhuma', rotulo: 'Nenhuma' }])}
        {o('seletor', 'Visualização no celular', [{ valor: 'menu', rotulo: 'Menu' }, { valor: 'abas', rotulo: 'Abas' }, { valor: 'folha', rotulo: 'Folha' }])}
        {o('filtro', 'Filtro', [{ valor: 'lista', rotulo: 'Lista' }, { valor: 'grade', rotulo: 'Grade' }, { valor: 'etapas', rotulo: 'Etapas' }])}
        {o('ordem', 'Ordenar e modo', [{ valor: 'menu', rotulo: 'Menu' }, { valor: 'barra', rotulo: 'Na barra' }, { valor: 'segmentos', rotulo: 'Ícones' }])}
      </section>

      <details className="prefs">
        <summary>Preferências de exibição da tabela (aprovadas)</summary>
        <Pref k="prio" rotulo="Prioridade" opcoes={[{ valor: 'numero', rotulo: 'Número' }, { valor: 'pilula', rotulo: 'Pílula' }]} {...p} />
        <Pref k="status" rotulo="Status" opcoes={[{ valor: 'pilula', rotulo: 'Pílula' }, { valor: 'compacto', rotulo: 'Compacto' }]} {...p} />
        <Pref k="posCompacto" rotulo="Posição do compacto" opcoes={[{ valor: 'inicio', rotulo: 'No início' }, { valor: 'fim', rotulo: 'Após a prioridade' }]} {...p} />
        <Pref k="destaque" rotulo='Destaque de "Fazendo"' opcoes={[{ valor: 'nenhum', rotulo: 'Nenhum' }, { valor: 'fundo', rotulo: 'Fundo na linha' }]} {...p} />
        <Pref k="fazendo" rotulo='Cor de "Fazendo"' opcoes={[{ valor: 'marca', rotulo: 'Marca' }, { valor: 'ambar', rotulo: 'Âmbar' }, { valor: 'neutro', rotulo: 'Neutro' }]} {...p} />
        <Pref k="fundoOk" rotulo='Fundo de "Concluída"' opcoes={[{ valor: 'nenhum', rotulo: 'Nenhum' }, { valor: 'neutro', rotulo: 'Neutro' }, { valor: 'verde', rotulo: 'Verde' }]} {...p} />
        <Pref k="icone" rotulo="Ícone da área" opcoes={[{ valor: 'contorno', rotulo: 'Contorno' }, { valor: 'cheio', rotulo: 'Preenchido' }]} {...p} />
        <Pref k="nomeArea" rotulo="Nome da área" classe="pref--nome" opcoes={[{ valor: 'oculto', rotulo: 'Ao passar o mouse' }, { valor: 'coluna', rotulo: 'Coluna' }]} {...p} />
        <Pref k="barra" rotulo="Barra de progresso" classe="pref--barra" opcoes={[{ valor: 'fina', rotulo: 'Fina' }, { valor: 'tingida', rotulo: 'Tingida' }, { valor: 'segmentada', rotulo: 'Segmentada' }, { valor: 'onda', rotulo: 'Onda suave' }]} {...p} />
        <Pref k="numero" rotulo="Número do progresso" classe="pref--num" opcoes={[{ valor: 'nenhum', rotulo: 'Sem número' }, { valor: 'pct', rotulo: '40%' }, { valor: 'cont', rotulo: '2/5' }]} {...p} />
        <Pref k="corProg" rotulo="Cor do progresso" opcoes={[{ valor: 'area', rotulo: 'Da área' }, { valor: 'neutra', rotulo: 'Neutra clara' }]} {...p} />
        <Pref k="cabecalhos" rotulo="Títulos das colunas" opcoes={[{ valor: 'ocultos', rotulo: 'Ocultos' }, { valor: 'visiveis', rotulo: 'Visíveis' }]} {...p} />
      </details>

      <section className="variante">
        <div className="variante-texto">
          <h2>O que cada opção faz</h2>
          <p><b>Animação</b> · Cresce do botão: o painel nasce do canto do botão que o abriu, rápido · Só aparece: surge sem movimento · Nenhuma.</p>
          <p><b>Visualização no celular</b> · Menu: lista curta com ícone e quantas tarefas · Abas: as mesmas do computador, roláveis, sem abrir nada · Folha: sobe de baixo, com alvos grandes.</p>
          <p><b>Filtro</b> · Lista: uma linha por opção, com o ícone ou a cor de cada uma · Grade: ícones das áreas, quadrados de prioridade e status lado a lado, mais compacta · Etapas: primeiro escolhe o tipo, depois as opções; a menor.</p>
          <p><b>Ordenar e modo</b> · Menu: um botão com a ordem atual abre ordem e modo juntos · Na barra: ordem num botão e o modo num ícone que alterna · Ícones: um painel pequeno com dois seletores de ícone.</p>
          <p>No celular, filtro e ordem sempre abrem como folha que sobe de baixo. A busca abre por cima da barra sem empurrar os ícones.</p>
        </div>
        <div className="molduras">
          <figure>
            <figcaption>Celular · 375 × 720</figcaption>
            <div className="moldura moldura--celular"><div className="rolagem"><Tela larg="celular" opc={opc} prefs={prefs} tarefas={tarefas} mudar={mudar} /></div></div>
          </figure>
          <figure>
            <figcaption>Desktop</figcaption>
            <div className="moldura moldura--desktop"><Tela larg="desktop" opc={opc} prefs={prefs} tarefas={tarefas} mudar={mudar} /></div>
          </figure>
        </div>
      </section>
      </div>
    </GegProvider>
  );
}
