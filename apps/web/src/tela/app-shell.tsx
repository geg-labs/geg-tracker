/* Componente 8e: a tela Tarefas dentro do app. Navegação de cinco destinos (PROPOSTA_PLANEJAMENTO §2):
Início · Tarefas · Mês · Hábitos · Revisão — lateral no computador, barra inferior no celular (componentes do
DS, escolhidos pela largura do aparelho). Configurações: as da tabela abrem pela engrenagem de Tarefas; as gerais
(aparência, áreas, conta) pela engrenagem no pé da lateral, e uma leva à outra.
O conteúdo fica num contêiner próprio (`.moldura`), onde se prendem folhas, menus, avisos e a barra de lote.

Destaque do destino ativo (análise do usuário, 2026-12-21): a pílula do DS sai e entra um indicador próprio,
medido sobre o item ativo, que permite transições entre os itens. Em validação (`definirVarianteNav`, demo em
prototipos/demos/navegacao). */
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Lateral, NavegacaoInferior, Vazio, type DestinoNav } from '@geg-labs/react';
import { Logo } from '../marca/logo';
import { IconeEngrenagem } from './icones';
import './nav.css';

export interface VarianteNav {
  /** barra fina ao lado · fundo neutro · cobrinha sob o nome · ponto */
  destaque: 'barra' | 'neutro' | 'cobra' | 'ponto';
  /** desliza de um item ao outro · esmaece · cobrinha que rasteja · riscado no item novo */
  transicao: 'desliza' | 'esmaece' | 'rasteja' | 'risca';
}
let VARIANTE_NAV: VarianteNav = { destaque: 'barra', transicao: 'desliza' };
export const definirVarianteNav = (v: VarianteNav) => {
  VARIANTE_NAV = v;
};

type Ret = { x: number; y: number; w: number; h: number };
type Medida = { item: Ret; icone: Ret; rotulo: Ret; largo: boolean; lateral: boolean };

/** Onde fica o indicador de cada destaque, a partir do item ativo medido. */
function caixaDe(d: VarianteNav['destaque'], m: Medida): Ret {
  const { item, icone, rotulo, largo, lateral } = m;
  const cx = icone.x + icone.w / 2;
  switch (d) {
    case 'barra':
      return lateral
        ? { x: item.x + 1, y: item.y + item.h * 0.2, w: 3, h: item.h * 0.6 }
        : { x: cx - 14, y: item.y - 5, w: 28, h: 3 };
    case 'neutro':
      return largo ? item : icone;
    case 'cobra':
      return { x: rotulo.x - 2, y: rotulo.y + rotulo.h + (largo ? 0 : 1), w: rotulo.w + 4, h: 7 };
    case 'ponto':
      return largo
        ? { x: item.x + item.w - 18, y: item.y + item.h / 2 - 3, w: 6, h: 6 }
        : { x: cx - 3, y: icone.y - 7, w: 6, h: 6 };
  }
}

const ONDA =
  'M0 3.5 Q 6.25 0.5 12.5 3.5 T 25 3.5 T 37.5 3.5 T 50 3.5 T 62.5 3.5 T 75 3.5 T 87.5 3.5 T 100 3.5';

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

export type Destino = 'inicio' | 'tarefas' | 'mes' | 'habitos' | 'revisao';
const DESTINOS: DestinoNav[] = [
  { valor: 'inicio', rotulo: 'Início', icone: 'home' },
  { valor: 'tarefas', rotulo: 'Tarefas', icone: 'check' },
  { valor: 'mes', rotulo: 'Mês', icone: 'cal' },
  { valor: 'habitos', rotulo: 'Hábitos', icone: 'refresh' },
  { valor: 'revisao', rotulo: 'Revisão', icone: 'chart' },
];
const TEXTO: Record<Exclude<Destino, 'tarefas'>, string> = {
  inicio: 'Hoje e Semana: executar o dia e distribuir a semana.',
  mes: 'Objetivos do mês, ritmo e rascunho do próximo mês.',
  habitos: 'Consistência, histórico e mapas de calor.',
  revisao: 'Fechamento mensal, estatísticas e comparações.',
};

/** Aparelho: navegação do app + conteúdo. `tarefas` recebe como abrir as Configurações. */
export function Aparelho({
  larg,
  tarefas,
  configuracoes,
  inicio,
  mes,
  destinoInicial = 'tarefas',
}: {
  larg: 'celular' | 'desktop';
  tarefas: (abrirConfig: () => void) => ReactNode;
  configuracoes: (voltar: () => void, escopo: 'geral' | 'tarefas', outra: () => void) => ReactNode;
  /** Início (Hoje e Semana); sem ele, o destino mostra "em breve". */
  inicio?: (irTarefas: () => void) => ReactNode;
  /** Mês (protótipo); sem ele, "em breve". */
  mes?: ReactNode;
  destinoInicial?: Destino;
}) {
  const [destino, setDestino] = useState<Destino>(destinoInicial);
  const [config, setConfig] = useState<'geral' | 'tarefas' | null>(null);
  const ir = (d: string) => {
    setDestino(d as Destino);
    setConfig(null);
  };
  const v = VARIANTE_NAV;

  // Indicador do destino ativo: mede o item na navegação visível (lateral ou barra de baixo).
  const raiz = useRef<HTMLDivElement>(null);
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
        rotulo: rel(item.querySelector('span')),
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
    const caixa = caixaDe(v.destaque, medida);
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
  const caixa = medida && caixaDe(v.destaque, medida);
  const estilo = (c: Ret) => ({ left: c.x, top: c.y, width: c.w, height: c.h });
  const indicador = (c: Ret, extra = '', chave?: string | number) => (
    <span key={chave} className={`nav-ind${extra}`} style={estilo(c)} aria-hidden="true">
      {v.destaque === 'cobra' && (
        <svg viewBox="0 0 100 7" preserveAspectRatio="none">
          <path d={ONDA} pathLength={1} />
        </svg>
      )}
    </span>
  );
  // Esmaecer, riscar e rastejar remontam o indicador no item novo; deslizar move o mesmo.
  const remonta = v.transicao !== 'desliza';

  const conteudo = config ? (
    configuracoes(
      () => setConfig(null),
      config,
      () => setConfig(config === 'geral' ? 'tarefas' : 'geral'),
    )
  ) : destino === 'tarefas' ? (
    tarefas(() => setConfig('tarefas'))
  ) : destino === 'inicio' && inicio ? (
    inicio(() => ir('tarefas'))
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
      data-destaque={v.destaque}
      data-transicao={v.transicao}
      data-pronto={pronto ? '' : undefined}
      data-config-geral={config === 'geral' ? '' : undefined}
    >
      <div className="geg-estrutura">
        <div className="nav-lateral">
          <Lateral {...nav} marca={<Logo tamanho={30} />} nome="GEG Tracker" />
          <button
            type="button"
            className="nav-config"
            aria-pressed={config === 'geral'}
            onClick={() => setConfig(config === 'geral' ? null : 'geral')}
          >
            <IconeEngrenagem tamanho={20} />
            <span>Configurações</span>
          </button>
        </div>
        <div className="geg-estrutura-principal">
          <div className={`moldura moldura--${larg}`}>
            {larg === 'celular' ? <div className="rolagem">{conteudo}</div> : conteudo}
          </div>
          <NavegacaoInferior {...nav} />
        </div>
      </div>
      {antes &&
        caixa &&
        v.transicao === 'esmaece' &&
        indicador(antes.caixa, ' nav-ind--sai', `s${antes.chave}`)}
      {antes && caixa && v.transicao === 'rasteja' && medida && (
        <Rastro key={antes.chave} de={antes.caixa} para={caixa} m={medida} />
      )}
      {caixa &&
        indicador(caixa, antes && remonta ? ' nav-ind--entra' : '', remonta ? destino : 'fixo')}
    </div>
  );
}
