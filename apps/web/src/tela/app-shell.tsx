/* Componente 8e: a tela Tarefas dentro do app. Navegação de cinco destinos (PROPOSTA_PLANEJAMENTO §2):
Início · Tarefas · Hábitos · Objetivos · Revisão — lateral no computador, barra inferior no celular (componentes do
DS, escolhidos pela largura do aparelho). Configurações: as da tabela abrem pela engrenagem de Tarefas; as gerais
(aparência, áreas, conta) pela engrenagem no pé da lateral ou por "Ajustes" na barra do celular, e uma leva à outra.
O conteúdo fica num contêiner próprio (`.moldura`), onde se prendem folhas, menus, avisos e a barra de lote.

Destaque do destino ativo (análise do usuário, 2026-12-21): a pílula do DS sai. Decidido: só a cor (texto e
ícone na cor principal), trocando com suavidade; a cobrinha que rasteja até o item novo é preferência da conta.
O fundo neutro segue como alternativa na demo (prototipos/demos/navegacao). */
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Lateral, NavegacaoInferior, Vazio, type DestinoNav } from '@geg-labs/react';
import { Logo } from '../marca/logo';
import { NATIVO, ouvirWidgets, pedirNova, pedirTarefa } from '../nativo/nativo';
import { IconeEngrenagem } from './icones';
import { PainelAtalhos } from './atalhos';
import { comando, comCamada, pedir, solta, useTeclas } from './teclas';
import './nav.css';

/** Destaque do destino ativo (preferência da conta): só a cor (texto e ícone na cor principal; padrão) ou cor e
um fundo neutro leve atrás do item, para quem distingue mal as cores. */
export type DestaqueNav = 'cor' | 'neutro';
/** Ao trocar de tela (preferência da conta): suave (padrão) ou a cobrinha que rasteja até o item novo. */
export type TransicaoNav = 'suave' | 'cobrinha';

type Ret = { x: number; y: number; w: number; h: number };
type Medida = { item: Ret; icone: Ret; largo: boolean; lateral: boolean };

/** Caixa do destaque: o fundo neutro cobre a linha (lateral larga) ou o ícone; na cor só, o próprio item. */
const caixaDe = (d: DestaqueNav, m: Medida): Ret => (d === 'neutro' && !m.largo ? m.icone : m.item);

/** Rastro da cobrinha entre o item antigo e o novo (transição "rasteja"). Corre por um trilho fora dos nomes:
a margem esquerda dos itens na lateral, a borda de cima da barra de baixo. */
function Rastro({ de, para, m }: { de: Ret; para: Ret; m: Medida }) {
  const lateral = m.lateral;
  const trilho = lateral ? m.item.x + 2 : m.item.y - 4;
  const a = lateral ? { x: trilho, y: de.y + de.h / 2 } : { x: de.x + de.w / 2, y: trilho };
  const b = lateral ? { x: trilho, y: para.y + para.h / 2 } : { x: para.x + para.w / 2, y: trilho };
  const pad = 8;
  const x = Math.min(a.x, b.x) - pad;
  const y = Math.min(a.y, b.y) - pad;
  const w = Math.abs(a.x - b.x) + pad * 2;
  const h = Math.abs(a.y - b.y) + pad * 2;
  // Onda ao longo do eixo do movimento: vertical na lateral, horizontal na barra de baixo.
  const n = 6;
  const pts: string[] = [];
  for (let i = 0; i <= n * 2; i++) {
    const t = i / (n * 2);
    const px = a.x + (b.x - a.x) * t - x;
    const py = a.y + (b.y - a.y) * t - y;
    const amp = i % 2 ? (i % 4 === 1 ? 4 : -4) : 0;
    pts.push(lateral ? `${px + amp} ${py}` : `${px} ${py + amp}`);
  }
  let d = `M${pts[0]}`;
  for (let i = 1; i < pts.length; i += 2) d += ` Q${pts[i]} ${pts[i + 1]}`;
  return (
    <svg className="nav-rastro" style={{ left: x, top: y, width: w, height: h }} aria-hidden="true">
      <path d={d} pathLength={1} />
    </svg>
  );
}

type PaginaConfig = 'geral' | 'tarefas' | 'ajuda';
export const TITULO_CONFIG: Record<PaginaConfig, string> = {
  geral: 'Configurações gerais',
  tarefas: 'Configurações da tabela',
  ajuda: 'Ajuda',
};

export type Destino = 'inicio' | 'tarefas' | 'mes' | 'habitos' | 'revisao';
const DESTINOS: DestinoNav[] = [
  { valor: 'inicio', rotulo: 'Início', icone: 'home' },
  { valor: 'tarefas', rotulo: 'Tarefas', icone: 'check' },
  { valor: 'habitos', rotulo: 'Hábitos', icone: 'refresh' },
  // O alvo não está no conjunto do DS: o nav.css desenha no lugar deste (proposta no DESIGN_FEEDBACK).
  { valor: 'mes', rotulo: 'Objetivos', icone: 'cal' },
  { valor: 'revisao', rotulo: 'Revisão', icone: 'chart' },
];
const TEXTO: Record<Exclude<Destino, 'tarefas'>, string> = {
  inicio: 'Executar o dia e distribuir a semana.',
  mes: 'Objetivos do ano e do mês, ritmo e rascunho do próximo mês.',
  habitos: 'Consistência, histórico e mapas de calor.',
  revisao: 'Fechamento mensal, estatísticas e comparações.',
};

/** Aparelho: navegação do app + conteúdo. `tarefas` recebe como abrir as Configurações e como ir a outro destino. */
export function Aparelho({
  larg,
  tarefas,
  configuracoes,
  inicio,
  mes,
  telas,
  destinoInicial = 'tarefas',
  transicao = 'suave',
  destaque = 'cor',
}: {
  larg: 'celular' | 'desktop';
  tarefas: (abrirConfig: () => void, ir: (d: Destino) => void) => ReactNode;
  /** `outra` só vem quando a outra página não é a de onde se veio (aí quem leva a ela é o voltar). */
  configuracoes: (
    voltar: () => void,
    escopo: PaginaConfig,
    outra: (() => void) | undefined,
    origem: string,
    ajuda: () => void,
  ) => ReactNode;
  /** Início (Hoje e Semana); sem ele, o destino mostra "em breve". */
  inicio?: (ir: (d: Destino) => void) => ReactNode;
  /** Mês (protótipo); sem ele, "em breve". */
  mes?: ReactNode;
  /** Hábitos e Revisão (protótipos); recebem como ir a outro destino. Sem elas, "em breve". */
  telas?: Partial<Record<Destino, (ir: (d: Destino) => void) => ReactNode>>;
  destinoInicial?: Destino;
  transicao?: TransicaoNav;
  destaque?: DestaqueNav;
}) {
  const [destino, setDestino] = useState<Destino>(destinoInicial);
  // Caminho das configurações abertas: voltar desfaz um passo de cada vez.
  const [caminho, setCaminho] = useState<PaginaConfig[]>([]);
  const config = caminho.at(-1) ?? null;
  const raiz = useRef<HTMLDivElement>(null);
  // Cada página das configurações começa do alto.
  useLayoutEffect(() => {
    raiz.current?.querySelector('.rolagem')?.scrollTo(0, 0);
  }, [config]);
  /** A outra página, aberta a partir das gerais, continua em Configurações na navegação. */
  const emConfig = caminho.includes('geral');
  const ir = (d: string) => {
    setDestino(d as Destino);
    setCaminho([]);
  };
  const [atalhos, setAtalhos] = useState(false);
  useTeclas(larg === 'desktop', (ev) => {
    const buscar = () => {
      if (!pedir('busca')) ir('tarefas');
    };
    if (comando(ev) && !ev.shiftKey && !comCamada()) {
      if (ev.key.toLowerCase() === 'k') buscar();
      else if (ev.key === ',') setCaminho(['geral']);
      else return false;
      return true;
    }
    if (!solta(ev) || ev.repeat) return false;
    const d = DESTINOS[Number(ev.key) - 1];
    if (d) ir(d.valor);
    else if (ev.key === '?') setAtalhos(true);
    else if (ev.key === '/') buscar();
    else if (ev.key.toLowerCase() === 'n') {
      if (!pedir('nova')) ir('tarefas');
    } else if (ev.key === 'Escape' && config) setCaminho((c) => c.slice(0, -1));
    else return false;
    return true;
  });
  /** Muda a cada "nova tarefa" ou aviso tocado: o Início recomeça em Hoje, já escrevendo ou com a tarefa aberta. */
  const [novas, setNovas] = useState(0);
  useEffect(() => {
    if (!NATIVO) return;
    return ouvirWidgets((d) => {
      const tarefa = d.startsWith('tarefa/');
      if (tarefa) pedirTarefa(d.slice(7));
      if (d === 'nova') pedirNova();
      if (d === 'nova' || tarefa) setNovas((n) => n + 1);
      ir(d === 'nova' || tarefa ? 'inicio' : d);
    });
  }, []);

  // Indicador do destino ativo: mede o item na navegação visível (lateral ou barra de baixo).
  const [medida, setMedida] = useState<Medida | null>(null);
  const [antes, setAntes] = useState<{ caixa: Ret; chave: number } | null>(null);
  const ultima = useRef<{ destino: Destino; caixa: Ret; lateral: boolean } | null>(null);
  const [pronto, setPronto] = useState(false);
  useLayoutEffect(() => {
    const r = raiz.current;
    if (!r) return;
    const medir = () => {
      const base = r.getBoundingClientRect();
      const nav = [...r.querySelectorAll<HTMLElement>('.geg-lateral, .geg-nav')].find(
        (n) => n.getBoundingClientRect().width > 0,
      );
      const item = nav?.querySelector<HTMLElement>('[aria-current=page]');
      if (!nav || !item) return setMedida(null);
      const rel = (e: Element | null | undefined): Ret => {
        const b = (e ?? item).getBoundingClientRect();
        return { x: b.left - base.left, y: b.top - base.top, w: b.width, h: b.height };
      };
      const it = rel(item);
      setMedida({
        item: it,
        icone: rel(item.querySelector('i')),
        lateral: nav.classList.contains('geg-lateral'),
        largo: nav.classList.contains('geg-lateral') && it.w > 120,
      });
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(r);
    return () => ro.disconnect();
  }, [destino, larg]);
  useLayoutEffect(() => {
    if (!medida) return;
    const caixa = caixaDe(destaque, medida);
    const u = ultima.current;
    if (u && u.destino !== destino) setAntes({ caixa: u.caixa, chave: Date.now() });
    ultima.current = { destino, caixa, lateral: medida.lateral };
    if (!pronto) requestAnimationFrame(() => setPronto(true));
  }, [medida]);
  useLayoutEffect(() => {
    if (!antes) return;
    const x = setTimeout(() => setAntes(null), 560);
    return () => clearTimeout(x);
  }, [antes]);
  const caixa = medida && caixaDe(destaque, medida);
  const cobrinha = transicao === 'cobrinha';
  // O fundo neutro desliza de um item ao outro; com a cobrinha, surge no item novo quando ela chega.
  const fundo = caixa && destaque === 'neutro' && (
    <span
      key={cobrinha ? destino : 'fixo'}
      className={`nav-ind${antes && cobrinha ? ' nav-ind--entra' : ''}`}
      style={{ left: caixa.x, top: caixa.y, width: caixa.w, height: caixa.h }}
      aria-hidden="true"
    />
  );

  const conteudo = config ? (
    configuracoes(
      () => setCaminho((c) => c.slice(0, -1)),
      config,
      caminho.length > 1
        ? undefined
        : () => setCaminho((c) => [...c, config === 'geral' ? 'tarefas' : 'geral']),
      caminho.length > 1
        ? TITULO_CONFIG[caminho.at(-2)!]
        : DESTINOS.find((d) => d.valor === destino)!.rotulo,
      () => setCaminho((c) => [...c, 'ajuda']),
    )
  ) : telas?.[destino] ? (
    telas[destino](ir)
  ) : destino === 'tarefas' ? (
    tarefas(() => setCaminho(['tarefas']), ir)
  ) : destino === 'inicio' && inicio ? (
    <Fragment key={novas}>{inicio(ir)}</Fragment>
  ) : destino === 'mes' && mes ? (
    mes
  ) : (
    <div className="em-breve">
      <Vazio
        titulo={DESTINOS.find((d) => d.valor === destino)!.rotulo}
        texto={
          <>
            {TEXTO[destino]}
            <br />
            Em breve: esta tela ainda vai ser refinada.
          </>
        }
      />
    </div>
  );
  const nav = { itens: DESTINOS, valor: destino, aoMudar: ir, rotulo: 'Principal' };
  return (
    <div
      ref={raiz}
      className={`aparelho aparelho--${larg}`}
      data-destaque={destaque}
      data-transicao={transicao}
      data-pronto={pronto ? '' : undefined}
      data-config-geral={emConfig ? '' : undefined}
    >
      <div className="geg-estrutura">
        <div className="nav-lateral">
          <Lateral {...nav} marca={<Logo tamanho={30} />} nome="GEG Tracker" />
          <button
            type="button"
            className="nav-config"
            aria-pressed={emConfig}
            onClick={() => setCaminho(config === 'geral' ? [] : ['geral'])}
          >
            <IconeEngrenagem tamanho={20} />
            <span>Configurações</span>
          </button>
        </div>
        <div className="geg-estrutura-principal">
          <div className={`moldura moldura--${larg}`}>
            {larg === 'celular' ? <div className="rolagem">{conteudo}</div> : conteudo}
          </div>
          <div className="nav-base">
            <NavegacaoInferior {...nav} />
            <button
              type="button"
              className="nav-ajustes"
              aria-pressed={emConfig}
              onClick={() => setCaminho(config === 'geral' ? [] : ['geral'])}
            >
              <IconeEngrenagem tamanho={20} />
              <span>Ajustes</span>
            </button>
          </div>
        </div>
      </div>
      {antes && caixa && cobrinha && medida && (
        <Rastro key={antes.chave} de={antes.caixa} para={caixa} m={medida} />
      )}
      {fundo}
      {atalhos && <PainelAtalhos fechar={() => setAtalhos(false)} />}
    </div>
  );
}
