import { Topo } from './topo';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { Botao, Dica } from '@geg-labs/react';
import {
  COLUNAS_PADRAO,
  Controles,
  type Coluna,
  type EstadoControles,
  type OpcoesInteracao,
  ComPraMim,
} from './controles';
import {
  SEM_FILTRO,
  VISOES,
  herdar,
  montar,
  nFiltros,
  type ConfigPrincipais,
  type Visao,
} from './visoes';
import { BotaoNova, Criar, type FormaAdd, type ModoCriar } from './criar';
import { areaPorId, type Status, type Tarefa, moverIrma } from './dados';
import { pendente, rotuloStatus } from './status';
import { IconeEngrenagem } from './icones';
import {
  acharTarefa,
  adicionarSub,
  aplicar,
  remover,
  type Acoes,
  type FormaDetalhe,
  type FormaDetalheCel,
} from './detalhe';
import { DetalheAoLado, TarefasDaConta, type ObjetivoDaTarefa } from './ao-lado';
import { useAcoesLinha, useTeclaNova, type AcoesTela } from './acoes-linha';
import { Lista, type Ctx, type Largura, type Mudar, type Prefs } from './linhas';
import { BarraLote, escolhidas, mover, type AplicarLote } from './lote';
import { Ajuda } from './ajuda';
import { Aparelho, type Destino } from './app-shell';
import { Inicio } from './inicio/inicio';
import { expandir, recolher } from './repeticao';
import { Configuracoes, type Config, type PropsAmostra } from './configuracoes';
import { reinserir } from './locais';
import { clonar, inserirApos, rotuloPlanoAcao } from './menu-linha';

/** Tela: controles + lista, com estado próprio (cada moldura é independente). */
function Tela({
  larg,
  opc,
  prefs,
  tarefas,
  acoes,
  extras,
  forma,
  inicial,
  add,
  subFim,
  caixaHover,
  cols,
  alternarCol,
  abrirConfig,
  noTitulo,
  principais,
  mudarPrincipais,
}: {
  larg: Largura;
  opc: OpcoesInteracao;
  prefs: Prefs;
  tarefas: Tarefa[];
  acoes: Acoes;
  extras: AcoesTela;
  forma: FormaDetalhe | FormaDetalheCel;
  inicial?: string;
  add: FormaAdd;
  subFim: boolean;
  caixaHover: boolean;
  /** 8e: colunas e engrenagem vêm do app (preferências da conta). */ cols: Set<Coluna>;
  alternarCol: (c: Coluna) => void;
  abrirConfig: () => void;
  /** O que mais houver na linha do título. */ noTitulo?: ReactNode;
  /** O que entra em Principais (preferência da conta). */ principais: ConfigPrincipais;
  mudarPrincipais: (c: ConfigPrincipais) => void;
}) {
  const mudar = acoes.mudar;
  const {
    raiz,
    ancora,
    aberta,
    setAberta,
    achada,
    abrir,
    fechar,
    abertos,
    setAbertos,
    alternar,
    menu,
    abrirMenu,
    subEm,
    setSubEm,
    avisar,
    camadas,
    useTeclasDaLista,
  } = useAcoesLinha({
    larg,
    tarefas,
    acoes,
    extras,
    inicial,
    duplicada: (id) => mostrarNova(id),
  });
  const [e0, setE] = useState<Omit<EstadoControles, 'cfg'>>({
    visao: 'principais',
    filtros: SEM_FILTRO,
    ordem: 'prioridade',
    modo: 'arvore',
  });
  const e: EstadoControles = { ...e0, cfg: principais };
  const [recentes, setRecentes] = useState<Set<string>>(() => new Set());
  const [novas, setNovas] = useState<Set<string>>(() => new Set());
  const [nova, setNova] = useState<string | null>(null);
  const [criando, setCriando] = useState(false);
  const [varias, setVarias] = useState(false);
  useTeclaNova(larg, () => setCriando(true));
  useEffect(() => {
    if (!nova) return;
    const x = setTimeout(() => setNova(null), 1600);
    return () => clearTimeout(x);
  }, [nova]);
  const mostrarNova = (id: string) => {
    setNovas((n) => new Set(n).add(id));
    setNova(id);
    requestAnimationFrame(() =>
      raiz.current?.querySelector(`[data-id="${id}"]`)?.scrollIntoView({ block: 'nearest' }),
    );
  };
  const criar = (t: Tarefa) => {
    acoes.criar(t);
    mostrarNova(t.id);
  };

  // 8d: seleção em lote
  const [sel, setSel] = useState<Set<string>>(() => new Set());
  const [selAtiva, setSelAtiva] = useState(false);
  const ancoraSel = useRef<string | null>(null);
  const selecionando = selAtiva || sel.size > 0;
  const selHover = larg === 'desktop' && caixaHover;
  const sairSel = () => {
    setSel(new Set());
    setSelAtiva(false);
    ancoraSel.current = null;
  };
  const visiveis = () =>
    [...(raiz.current?.querySelectorAll<HTMLElement>('.lista .ln[data-id]') ?? [])].map(
      (x) => x.dataset.id!,
    );
  const alternarSel = (id: string, intervalo: boolean) => {
    setSelAtiva(true);
    const v = visiveis(),
      i = v.indexOf(ancoraSel.current ?? ''),
      j = v.indexOf(id);
    setSel((a) => {
      const n = new Set(a);
      if (intervalo && i >= 0 && j >= 0)
        for (const x of v.slice(Math.min(i, j), Math.max(i, j) + 1)) n.add(x);
      else if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
    ancoraSel.current = id;
  };
  useEffect(() => {
    if (!selecionando) return;
    const k = (ev: KeyboardEvent) => {
      if (
        ev.key === 'Escape' &&
        !menu &&
        !(ev.target as HTMLElement).closest('[role=dialog], .painel, input')
      )
        sairSel();
    };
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
    plano: (p) => {
      // A data de uma vez vem da repetição: planejar em lote não mexe nelas.
      const ps = lote.filter((x) => !x.t.vez);
      const fora = lote.length - ps.length;
      emLote(
        `${nSel(ps.length)} · ${rotuloPlanoAcao(p).toLowerCase()}${fora ? ` · ${fora} repetida${fora === 1 ? '' : 's'} ficou como estava` : ''}`,
        (ts) => ps.reduce((r, x) => aplicar(r, x.t.id, { plano: p }), ts),
      );
    },
    status: (st) => {
      const fs = lote.filter((x) => !x.t.filhos?.length);
      if (!pendente(st)) setRecentes((r) => new Set([...r, ...fs.map((x) => x.t.id)]));
      emLote(`${nSel(fs.length)} · ${rotuloStatus(st).toLowerCase()}`, (ts) =>
        fs.reduce((r, x) => aplicar(r, x.t.id, { status: st }), ts),
      );
    },
    prio: (pr) =>
      emLote(`${nSel(lote.length)} · ${pr == null ? 'sem prioridade' : `prioridade ${pr}`}`, (ts) =>
        lote.reduce((r, x) => aplicar(r, x.t.id, { prio: pr }), ts),
      ),
    area: (a) => {
      const tp = lote.filter((x) => !x.mae);
      emLote(`${nSel(tp.length)} · ${a ? areaPorId(a)?.nome : 'sem área'}`, (ts) =>
        tp.reduce((r, x) => aplicar(r, x.t.id, { area: a }), ts),
      );
    },
    mover: (maeId) => {
      const r = mover(
        tarefas,
        lote.map((x) => x.t.id),
        maeId,
      );
      if (maeId) setAbertos((x) => new Set(x).add(maeId));
      const destino = maeId ? `em ${acharTarefa(tarefas, maeId)?.t.titulo}` : 'no primeiro nível';
      emLote(
        `${nSel(r.movidas)} ${destino}${r.puladas ? ` · ${r.puladas} ficou como estava` : ''}`,
        () => r.ts,
      );
    },
    excluir: () => {
      const ids = new Set(
        lote.filter((x) => !x.maes.some((m) => sel.has(m.id))).map((x) => x.t.id),
      );
      if (aberta && (ids.has(aberta) || achada?.maes.some((m) => ids.has(m.id)))) setAberta(null);
      emLote(`${nSel(ids.size)} excluída${ids.size === 1 ? '' : 's'}`, (ts) =>
        [...ids].reduce((r, id) => remover(r, id), ts),
      );
      sairSel();
    },
  };
  const selecionar = (id: string) => {
    setSelAtiva(true);
    setSel(new Set([id]));
    ancoraSel.current = id;
  };
  const mudarE = (m: Partial<EstadoControles>) => {
    if (m.visao && m.visao !== e.visao) {
      setRecentes(new Set());
      setNovas(new Set());
      setAbertos(new Set());
    }
    const { cfg, ...resto } = m;
    if (cfg) mudarPrincipais(cfg);
    setE((x) => ({ ...x, ...resto }));
  };
  const mudarT: Mudar = (id, campo) => {
    if (campo.status && !pendente(campo.status)) setRecentes((r) => new Set(r).add(id));
    mudar(id, campo);
  };
  useTeclasDaLista(mudarT, {
    ativa: sel.size > 0,
    alternar: (id) => alternarSel(id, false),
    intervalo: (de, ate) => {
      const v = visiveis();
      const [i, j] = [v.indexOf(de), v.indexOf(ate)];
      setSelAtiva(true);
      setSel(new Set(v.slice(Math.min(i, j), Math.max(i, j) + 1)));
      ancoraSel.current = de;
    },
    todas: () => {
      setSelAtiva(true);
      setSel(new Set(visiveis()));
    },
    excluir: ap.excluir,
  });
  const { blocos, total } = montar(tarefas, { ...e, recentes, novas });
  const her = herdar(e);
  const podeCriar = e.visao !== 'concluidas';
  const celular = larg === 'celular';
  /** Onde a criação abre. Na barra, segue a configuração das opções (junto do botão ou folha). */
  const modo: ModoCriar =
    add === 'barra'
      ? celular && opc.folhas === 'folha'
        ? 'folha'
        : 'pop'
      : celular
        ? 'folha'
        : 'linha';
  const criacao = podeCriar && (
    <Criar
      key={`${e.visao}|${JSON.stringify(e.filtros)}`}
      celular={celular}
      her={her}
      tarefas={tarefas}
      criar={criar}
      ancora={ancora}
      base={celular && opc.pos === 'base'}
      forma={add}
      modo={modo}
      aberto={criando}
      setAberto={setCriando}
      varias={varias}
      setVarias={setVarias}
    />
  );
  const fim = add === 'linha-fim';
  const data =
    e.visao === 'concluidas'
      ? 'fechada'
      : e.visao === 'prazos' || e.ordem === 'prazo' || (larg === 'desktop' && cols.has('prazo'))
        ? 'prazo'
        : undefined;
  const filtrado = nFiltros(e.filtros) > 0 || !!e.filtros.busca;
  const contagens = Object.fromEntries(
    VISOES.map((v) => [
      v.valor,
      montar(tarefas, { ...e, visao: v.valor, filtros: SEM_FILTRO, recentes: new Set() }).total,
    ]),
  ) as Record<Visao, number>;
  const base = larg === 'celular' && opc.pos === 'base';
  const botaoSel = !celular && (
    <Botao
      variante="fantasma"
      neutro
      tamanho="pequeno"
      icone="check"
      className="lt-gatilho"
      aria-pressed={selecionando}
      aoPressionar={() => (selecionando ? sairSel() : setSelAtiva(true))}
    >
      {selecionando ? 'Cancelar' : 'Selecionar'}
    </Botao>
  );
  const controles = (
    <Controles
      larg={larg}
      e={e}
      mudar={mudarE}
      contagens={contagens}
      tarefas={tarefas}
      opc={opc}
      colunas={{ sel: cols, alternar: alternarCol }}
      extra={
        <>
          {botaoSel}
          {add === 'barra' && podeCriar && (
            <span className="geg-menu-ancora cr-ancora">
              <BotaoNova
                celular={larg === 'celular'}
                aberto={criando}
                aoPressionar={() => setCriando(!criando)}
              />
              {modo === 'pop' && criacao}
            </span>
          )}
          <Dica texto="Configurações da tabela">
            <button
              type="button"
              className="geg-botao-icone tela-config"
              aria-label="Configurações da tabela"
              onClick={abrirConfig}
            >
              <IconeEngrenagem />
            </button>
          </Dica>
        </>
      }
    />
  );
  const detalhe = (
    <DetalheAoLado
      achada={achada}
      tarefas={tarefas}
      acoes={{ ...acoes, mudar: mudarT }}
      forma={forma}
      prefs={prefs}
      abrir={abrir}
      fechar={fechar}
      ancora={ancora}
    />
  );
  const recuo = prefs.status === 'compacto' && prefs.posCompacto === 'inicio' ? 52 : 22;
  return (
    <div
      ref={raiz}
      className="tela"
      data-lote={selecionando ? '' : undefined}
      data-detalhe={achada ? forma : undefined}
      style={{ '--recuo-titulo': `${recuo}px` } as CSSProperties}
    >
      <div className="tela-princ" data-pos={base ? 'base' : undefined}>
        <Topo titulo={<h2>Tarefas</h2>} lado={noTitulo}>
          {!base && controles}
        </Topo>
        <div className="tela-lista">
          {total === 0 ? (
            <p className="vazio">
              {filtrado ? 'Nenhuma tarefa com esses filtros.' : 'Nenhuma tarefa aqui.'}
              {filtrado && (
                <button type="button" onClick={() => mudarE({ filtros: SEM_FILTRO })}>
                  Limpar filtros
                </button>
              )}
            </p>
          ) : (
            <Lista
              blocos={blocos}
              c={{
                larg,
                prefs,
                mudar: mudarT,
                abertos,
                alternar,
                data,
                abrir,
                aberta,
                nova,
                cols,
                sel,
                selecionando,
                selHover,
                alternarSel,
                abrirMenu,
                menuEm: menu?.id,
                subEm,
                subFim,
                addSub: acoes.addSub,
                mover: acoes.mover,
                fecharSub: () => setSubEm(null),
              }}
            />
          )}
          {fim && !selecionando && criacao}
        </div>
        {base && controles}
      </div>
      {celular && !fim && modo === 'folha' && !achada && !selecionando && criacao}
      {detalhe}
      {selecionando && ancora && (
        <BarraLote
          sel={lote}
          tarefas={tarefas}
          total={visiveis().length || total}
          celular={celular}
          base={base}
          ancora={ancora}
          ap={ap}
          todas={() => setSel(new Set(visiveis()))}
          sair={sairSel}
        />
      )}
      {camadas({ selecionar, base, lote: selecionando })}
    </div>
  );
}

/* ------------------------------------------------------------------ 8e: amostras das Configurações */
const sub = (id: string, titulo: string, status: Status): Tarefa => ({
  id,
  titulo,
  area: 'amostra-organizacao',
  prio: null,
  status,
});
const AMOSTRAS: Record<PropsAmostra['tipo'], Tarefa> = {
  prio: {
    id: 'am-prio',
    titulo: 'Orçamento do mês',
    area: 'amostra-financas',
    prio: 1,
    status: 'todo',
  },
  fazendo: {
    id: 'am-faz',
    titulo: 'Gravar aula 3',
    area: 'amostra-projetos',
    prio: 2,
    status: 'doing',
  },
  feita: {
    id: 'am-ok',
    titulo: 'Marcar dentista',
    area: 'amostra-saude',
    prio: 3,
    status: 'done',
    fechada: 0,
  },
  area: {
    id: 'am-area',
    titulo: 'Ligar para a avó',
    area: 'amostra-pessoas',
    prio: 2,
    status: 'todo',
  },
  prog: {
    id: 'am-prog',
    titulo: 'Mudança',
    area: 'amostra-organizacao',
    prio: 1,
    status: 'todo',
    filhos: [
      sub('am-p1', 'Caixas', 'done'),
      sub('am-p2', 'Transportadora', 'done'),
      sub('am-p3', 'Endereço novo', 'todo'),
      sub('am-p4', 'Internet', 'todo'),
      sub('am-p5', 'Limpeza', 'todo'),
    ],
  },
  mae: {
    id: 'am-mae',
    titulo: 'Mudança',
    area: 'amostra-organizacao',
    prio: 1,
    status: 'todo',
    filhos: [sub('am-m1', 'Transportadora', 'done'), sub('am-m2', 'Endereço novo', 'todo')],
  },
  colunas: {
    id: 'am-col',
    titulo: 'Estudar para a prova',
    area: 'amostra-estudos',
    prio: 1,
    status: 'doing',
    objetivo: 'Passar em cálculo',
    tempo: { n: 2, un: 'h' },
    plano: { dia: 0 },
    prazo: 3,
    filhos: [sub('am-c1', 'Lista 1', 'done'), sub('am-c2', 'Lista 2', 'todo')],
  },
};
const nada = () => {};
/** A própria linha da tabela, sem interação, com as preferências da opção. */
function Amostra({ tipo, prefs, subFim = false, hover = false, cols }: PropsAmostra) {
  const t = AMOSTRAS[tipo];
  const desktop = tipo === 'colunas';
  const c: Ctx = {
    larg: desktop ? 'desktop' : 'celular',
    prefs: prefs as Prefs,
    mudar: nada,
    abertos: new Set(tipo === 'mae' ? [t.id] : []),
    alternar: nada,
    data: desktop && cols?.has('prazo') ? 'prazo' : undefined,
    abrir: nada,
    aberta: null,
    cols: cols ?? new Set(COLUNAS_PADRAO),
    sel: new Set(),
    selecionando: hover,
    selHover: false,
    alternarSel: nada,
    abrirMenu: nada,
    subEm: null,
    subFim,
    addSub: nada,
    fecharSub: nada,
  };
  return (
    <div className="amostra" data-tipo={tipo} inert>
      <Lista blocos={[{ linhas: [{ t }] }]} c={c} />
    </div>
  );
}

/** Tela Tarefas + Configurações dentro da navegação, com os dados e as preferências da conta. */
export function App({
  larg,
  tarefas,
  setTarefas,
  historia,
  cfg,
  mudar,
  principais,
  mudarPrincipais,
  sair,
  areas,
  comInicio,
  mes,
  telas,
  noTitulo,
  noInicio,
  gostos,
  objetivos,
  destinoInicial,
}: {
  larg: Largura;
  tarefas: Tarefa[];
  setTarefas: (f: (ts: Tarefa[]) => Tarefa[]) => void;
  /** Desfazer e refazer pelo teclado; sem ele, as teclas não fazem nada. */
  historia?: AcoesTela['historia'];
  cfg: Config;
  mudar: (m: Partial<Config>) => void;
  principais: ConfigPrincipais;
  mudarPrincipais: (c: ConfigPrincipais) => void;
  sair: () => void;
  /** Gestão das áreas, mostrada nas Configurações. */
  areas: ReactNode;
  /** Início; sem ele, o destino mostra "em breve" (demonstrações antigas). */
  comInicio?: boolean;
  /** Objetivos, para demonstrações antigas; no app, vem em `telas`. */
  mes?: ReactNode;
  /** Objetivos, Hábitos e Revisão. */
  telas?: ComponentProps<typeof Aparelho>['telas'];
  /** O que mais houver na linha do título de Tarefas (só nos protótipos). */
  noTitulo?: (ir: (d: Destino) => void) => ReactNode;
  /** No alto de Hoje, no Início. */
  noInicio?: (ir: (d: Destino) => void) => ReactNode;
  /** Pra mim, na aba Tempo livre; só aparece se estiver ligada nas Configurações. */
  gostos?: ComponentProps<typeof Inicio>['gostos'];
  /** De que objetivo cada tarefa é, e como abri-lo. */
  objetivos?: {
    de: (id: string) => ObjetivoDaTarefa | undefined;
    ver: (o: ObjetivoDaTarefa) => void;
  };
  destinoInicial?: Destino;
}) {
  const prefs = cfg.prefs as Prefs;
  const alternarCol = (x: Coluna) => {
    const n = new Set(cfg.cols);
    if (n.has(x)) n.delete(x);
    else n.add(x);
    mudar({ cols: n });
  };
  // A tela trabalha sobre as linhas (cada tarefa que repete vira as suas vezes); o estado guarda as séries.
  const linhas = useMemo(() => expandir(tarefas), [tarefas]);
  const setLinhas = (f: (ls: Tarefa[]) => Tarefa[]) =>
    setTarefas((ts) => {
      const ls = expandir(ts);
      const n = f(ls);
      return n === ls ? ts : recolher(ts, n);
    });
  const acoes: Acoes = {
    mudar: (id, campo) => setLinhas((ts) => aplicar(ts, id, campo)),
    addSub: (paiId, titulo) => setLinhas((ts) => adicionarSub(ts, paiId, titulo)),
    excluir: (id) => setLinhas((ts) => remover(ts, id)),
    criar: (t) => setLinhas((ts) => [t, ...ts]),
    mover: (id, para) => setLinhas((ts) => moverIrma(ts, id, para)),
  };
  const extras: AcoesTela = {
    duplicar: (id) => {
      const a = acharTarefa(linhas, id);
      if (!a) return undefined;
      const c = clonar(a.t);
      setLinhas((ts) => inserirApos(ts, id, c));
      return c.id;
    },
    restaurar: (l) => setLinhas((ts) => reinserir(ts, l)),
    substituir: (f) => setLinhas(f),
    historia,
  };
  const praMim = !!gostos && cfg.prefs.praMim === 'sim';
  const celular = larg === 'celular';
  const opc: OpcoesInteracao = {
    seletor: 'folha',
    filtro: 'etapas',
    ordem: 'menu',
    ...(celular ? { pos: cfg.posC, folhas: cfg.folhasC } : {}),
  };
  const forma: FormaDetalhe | FormaDetalheCel = celular ? 'pagina' : cfg.formaD;
  /** As telas que mostram tarefas dividem as da conta. */
  const comTarefas = (ir: (d: Destino) => void, tela: ReactNode) => (
    <TarefasDaConta
      value={{
        tarefas: linhas,
        acoes,
        forma,
        prefs,
        objetivoDe: objetivos?.de,
        verObjetivo:
          objetivos &&
          ((o) => {
            objetivos.ver(o);
            ir('mes');
          }),
      }}
    >
      {tela}
    </TarefasDaConta>
  );
  return (
    <ComPraMim.Provider value={praMim}>
      <div className="app-raiz" data-anim={prefs.anim}>
        <Aparelho
          larg={larg}
          destinoInicial={destinoInicial}
          transicao={prefs.nav === 'cobrinha' ? 'cobrinha' : 'suave'}
          destaque={prefs.navFundo === 'fundo' ? 'neutro' : 'cor'}
          mes={mes}
          telas={telas?.mes ? { ...telas, mes: (ir) => comTarefas(ir, telas.mes!(ir)) } : telas}
          inicio={
            comInicio
              ? (ir) =>
                  comTarefas(
                    ir,
                    <Inicio
                      noTopo={noInicio?.(ir)}
                      gostos={praMim ? gostos : undefined}
                      larg={larg}
                      linhas={linhas}
                      acoes={acoes}
                      forma={forma}
                      extras={extras}
                      prefs={prefs}
                    />,
                  )
              : undefined
          }
          configuracoes={(voltar, escopo, outra, origem, ajuda) =>
            escopo === 'ajuda' ? (
              <Ajuda celular={celular} voltar={voltar} origem={origem} />
            ) : (
              <Configuracoes
                cfg={cfg}
                mudar={mudar}
                voltar={voltar}
                Amostra={Amostra}
                celular={celular}
                extra={areas}
                sair={sair}
                escopo={escopo}
                outra={outra}
                ajuda={ajuda}
                origem={origem}
              />
            )
          }
          tarefas={(abrirConfig, ir) =>
            comTarefas(
              ir,
              <Tela
                key={`${larg}|${forma}`}
                larg={larg}
                opc={opc}
                forma={forma}
                add={celular ? cfg.addC : cfg.addD}
                abrirConfig={abrirConfig}
                noTitulo={noTitulo?.(ir)}
                prefs={prefs}
                tarefas={linhas}
                acoes={acoes}
                extras={extras}
                subFim={cfg.subFim}
                caixaHover={cfg.caixaHover}
                cols={cfg.cols}
                alternarCol={alternarCol}
                principais={principais}
                mudarPrincipais={mudarPrincipais}
              />,
            )
          }
        />
      </div>
    </ComPraMim.Provider>
  );
}
