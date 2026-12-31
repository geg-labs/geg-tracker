/* Componente 8e: Configurações (abre pela engrenagem no cabeçalho, fora da navegação).
Rodada 2: as preferências ficam agrupadas por títulos (sem caixas em volta) e cada uma começa fechada, mostrando
só o nome e o valor atual. Aberta, mostra a explicação e os cartões de opção com prévia (a própria linha da tabela
quando dá; um esquema quando é posição na tela) e a marca "Padrão". */
import { useId, useState, type CSSProperties, type ReactNode } from 'react';
import { Caixa, Icone } from '@geg-labs/react';
import { COLUNAS, type Coluna, type LadoFolhas, type PosControles } from './controles';
import type { FormaAdd } from './criar';
import type { FormaDetalhe } from './detalhe';
import { Ic } from './icones';
import { CORES, type CorPrincipal } from '../marca/cores';

export type Tema = 'claro' | 'escuro';
/** Amostra: a linha real da tabela, com as preferências da opção (fornecida pela tela). */
export type TipoAmostra = 'prio' | 'fazendo' | 'feita' | 'prog' | 'area' | 'mae' | 'colunas';
export type PropsAmostra = {
  tipo: TipoAmostra;
  prefs?: Record<string, string>;
  subFim?: boolean;
  hover?: boolean;
  cols?: Set<Coluna>;
};

export interface Config {
  tema: Tema;
  cor: CorPrincipal;
  prefs: Record<string, string>;
  formaD: FormaDetalhe;
  addD: FormaAdd;
  addC: FormaAdd;
  posC: PosControles;
  folhasC: LadoFolhas;
  subFim: boolean;
  caixaHover: boolean;
  cols: Set<Coluna>;
}

type Opcao<V> = { v: V; rotulo: string; padrao?: boolean; previa?: ReactNode };

/** Cartões de opção: um radiogroup em que cada opção mostra a prévia. */
function Escolhas<V extends string | boolean>({
  rotulo,
  valor,
  opcoes,
  aoMudar,
}: {
  rotulo: string;
  valor: V;
  opcoes: Opcao<V>[];
  aoMudar: (v: V) => void;
}) {
  return (
    <div className="cfg-opcoes" role="radiogroup" aria-label={rotulo}>
      {opcoes.map((o) => (
        <button
          key={String(o.v)}
          type="button"
          role="radio"
          aria-checked={o.v === valor}
          className="cfg-op"
          onClick={() => aoMudar(o.v)}
        >
          {o.previa && (
            <span className="cfg-previa" aria-hidden="true">
              {o.previa}
            </span>
          )}
          <span className="cfg-op-rot">
            <i className="cfg-radio" aria-hidden="true" />
            {o.rotulo}
            {o.padrao && <small>Padrão</small>}
          </span>
        </button>
      ))}
    </div>
  );
}

/** Voltar (diz para onde) e o nome da página. */
export function Cabecalho({
  titulo,
  voltar,
  origem,
}: {
  titulo: string;
  voltar: () => void;
  origem?: string;
}) {
  return (
    <header className="cfg-cab">
      <button
        type="button"
        className="cfg-voltar"
        onClick={voltar}
        aria-label={origem ? `Voltar para ${origem}` : 'Voltar'}
      >
        <Icone nome="chev" tamanho={18} />
        {origem && <span>{origem}</span>}
      </button>
      <h2>{titulo}</h2>
    </header>
  );
}
/** Uma preferência: fechada mostra o nome e o valor atual; aberta, a explicação e as opções. */
export function Linha({
  titulo,
  texto,
  resumo,
  children,
}: {
  titulo: string;
  texto?: string;
  resumo?: string;
  children: ReactNode;
}) {
  const [aberta, setAberta] = useState(false);
  const id = useId();
  return (
    <div className="cfg-linha" data-aberta={aberta ? '' : undefined}>
      <button
        type="button"
        className="cfg-linha-cab"
        aria-expanded={aberta}
        aria-controls={id}
        onClick={() => setAberta(!aberta)}
      >
        <b>{titulo}</b>
        {resumo && <span className="cfg-resumo">{resumo}</span>}
        <Icone nome="chevd" tamanho={16} />
      </button>
      {aberta && (
        <div id={id} className="cfg-corpo">
          {texto && <p className="cfg-texto">{texto}</p>}
          {children}
        </div>
      )}
    </div>
  );
}
/** Rótulo da opção escolhida (para o resumo da linha fechada). */
const atual = <V,>(opcoes: { v: V; rotulo: string }[], v: V) =>
  opcoes.find((x) => x.v === v)?.rotulo ?? '';

/* ---------------------------------------------------------------- esquemas de posição na tela */
const L = ({ n = 4, mais }: { n?: number; mais?: boolean }) => (
  <>
    {Array.from({ length: n }, (_, i) => (
      <i key={i} className="esq-l" />
    ))}
    {mais && <i className="esq-l esq-mais" />}
  </>
);
/** Computador: lista com barra em cima; `lado` = painel ao lado, `janela` = janela central. */
function EsqPc({
  detalhe,
  nova,
  mais,
}: {
  detalhe?: 'lado' | 'janela';
  nova?: boolean;
  mais?: boolean;
}) {
  return (
    <span className="esq esq--pc" data-d={detalhe}>
      <span className="esq-corpo">
        <i className="esq-barra">{nova && <i className="esq-nova" />}</i>
        <L n={4} mais={mais} />
      </span>
      {detalhe === 'lado' && <i className="esq-painel" />}
      {detalhe === 'janela' && (
        <>
          <i className="esq-veu" />
          <i className="esq-janela" />
        </>
      )}
    </span>
  );
}
/** Celular: barra em cima ou embaixo; criação no canto, no fim da lista ou na barra; opções junto ou em folha. */
function EsqCel({
  base,
  fab,
  mais,
  nova,
  pop,
  folha,
}: {
  base?: boolean;
  fab?: boolean;
  mais?: boolean;
  nova?: boolean;
  pop?: boolean;
  folha?: boolean;
}) {
  return (
    <span className="esq esq--cel" data-base={base ? '' : undefined}>
      <i className="esq-barra" data-destaque={base !== undefined && !nova ? '' : undefined}>
        {nova && <i className="esq-nova" />}
      </i>
      <span className="esq-corpo">
        <L n={5} mais={mais} />
      </span>
      {fab && <i className="esq-fab" />}
      {pop && <i className="esq-pop" />}
      {folha && (
        <>
          <i className="esq-veu" />
          <i className="esq-folha" />
        </>
      )}
      <i className="esq-nav" />
    </span>
  );
}

/** Navegação em miniatura: parada (destaque da tela atual) ou trocando de tela em laço. */
function EsqNav({ fundo, troca }: { fundo?: boolean; troca?: 'suave' | 'cobrinha' }) {
  return (
    <span className="esq-nv" data-fundo={fundo ? '' : undefined} data-troca={troca}>
      {(['home', 'check', 'alvo'] as const).map((i, k) => (
        <span key={i} className="esq-nv-item">
          <Ic nome={i} tamanho={13} />
          {['Início', 'Tarefas', 'Objetivos'][k]}
        </span>
      ))}
      {troca === 'cobrinha' && (
        <svg viewBox="0 0 8 24" aria-hidden="true">
          <path pathLength={1} d="M4 0Q8 3 4 6T4 12T4 18T4 24" />
        </svg>
      )}
    </span>
  );
}
/** Um painel que entra e sai (ligadas) ou só aparece e some (desligadas). */
function EsqAnim({ ligada }: { ligada?: boolean }) {
  return (
    <span className="esq esq--pc">
      <span className="esq-corpo">
        <i className="esq-barra" />
        <L n={4} />
      </span>
      <i className="esq-painel esq-painel--laco" data-ligada={ligada ? '' : undefined} />
    </span>
  );
}

/** Cor principal: amostras redondas (radiogroup), cada uma com o nome embaixo. */
function Cores({ valor, aoMudar }: { valor: CorPrincipal; aoMudar: (c: CorPrincipal) => void }) {
  return (
    <div className="cfg-cores" role="radiogroup" aria-label="Cor principal">
      {(Object.keys(CORES) as CorPrincipal[]).map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={c === valor}
          className="cfg-cor"
          onClick={() => aoMudar(c)}
        >
          {/* miniatura do app na cor: item de navegação, texto e botão */}
          <span
            className="cfg-cor-amostra"
            style={{ '--c': CORES[c].base } as CSSProperties}
            aria-hidden="true"
          >
            <span className="cfg-cor-nav">
              <i />
              <i />
              <i />
            </span>
            <span className="cfg-cor-corpo">
              <i />
              <i />
              <b>{c === valor && <Icone nome="check" tamanho={12} />}</b>
            </span>
          </span>
          <span className="cfg-cor-nome">
            {CORES[c].nome}
            {c === 'laranja' && <small> · padrão</small>}
          </span>
        </button>
      ))}
    </div>
  );
}

/** Configurações gerais (aparência, áreas, conta) ou só as da tabela de tarefas; sem `escopo`, tudo junto
(as demonstrações). `outra` leva à outra página. */
export function Configuracoes({
  cfg,
  mudar,
  voltar,
  Amostra,
  celular,
  extra,
  sair,
  escopo,
  outra,
  ajuda,
  origem,
}: {
  cfg: Config;
  mudar: (m: Partial<Config>) => void;
  voltar: () => void;
  Amostra: (p: PropsAmostra) => ReactNode;
  celular: boolean;
  /** Grupos do app depois dos de exibição (ex.: Áreas). */ extra?: ReactNode;
  /** Sair da conta, no fim da página. */ sair?: () => void;
  escopo?: 'geral' | 'tarefas';
  outra?: () => void;
  /** Abre a página de Ajuda. */ ajuda?: () => void;
  /** Para onde o voltar leva (nome da tela ou da outra página). */ origem?: string;
}) {
  const geral = escopo !== 'tarefas';
  const tabela = escopo !== 'geral';
  const pref = (k: string) => (v: string) => mudar({ prefs: { ...cfg.prefs, [k]: v } });
  const am = (tipo: TipoAmostra, k: string, v: string) => (
    <Amostra tipo={tipo} prefs={{ ...cfg.prefs, [k]: v }} />
  );
  const alternarCol = (c: Coluna) => {
    const n = new Set(cfg.cols);
    if (n.has(c)) n.delete(c);
    else n.add(c);
    mudar({ cols: n });
  };
  const o = {
    tema: [
      {
        v: 'claro' as Tema,
        rotulo: 'Claro',
        previa: (
          <span className="esq-tema" data-t="claro">
            <i />
            <i />
            <i />
          </span>
        ),
      },
      {
        v: 'escuro' as Tema,
        rotulo: 'Escuro',
        padrao: true,
        previa: (
          <span className="esq-tema" data-t="escuro">
            <i />
            <i />
            <i />
          </span>
        ),
      },
    ],
    anim: [
      { v: 'origem', rotulo: 'Ligadas', padrao: true, previa: <EsqAnim ligada /> },
      { v: 'nenhuma', rotulo: 'Desligadas', previa: <EsqAnim /> },
    ],
    nav: [
      { v: 'suave', rotulo: 'Suave', padrao: true, previa: <EsqNav troca="suave" /> },
      { v: 'cobrinha', rotulo: 'Cobrinha', previa: <EsqNav troca="cobrinha" /> },
    ],
    praMim: [
      { v: 'nao', rotulo: 'Desligado', padrao: true },
      { v: 'sim', rotulo: 'Ligado' },
    ],
    navFundo: [
      { v: 'cor', rotulo: 'Só a cor', padrao: true, previa: <EsqNav /> },
      { v: 'fundo', rotulo: 'Cor e fundo', previa: <EsqNav fundo /> },
    ],
    prio: [
      { v: 'numero', rotulo: 'Número', padrao: true, previa: am('prio', 'prio', 'numero') },
      { v: 'pilula', rotulo: 'Pílula', previa: am('prio', 'prio', 'pilula') },
    ],
    status: [
      {
        v: 'compacto',
        rotulo: 'Círculo',
        padrao: true,
        previa: am('fazendo', 'status', 'compacto'),
      },
      { v: 'pilula', rotulo: 'Pílula', previa: am('fazendo', 'status', 'pilula') },
    ],
    fazendo: [
      { v: 'marca', rotulo: 'Marca', padrao: true, previa: am('fazendo', 'fazendo', 'marca') },
      { v: 'ambar', rotulo: 'Âmbar', previa: am('fazendo', 'fazendo', 'ambar') },
      { v: 'neutro', rotulo: 'Neutro', previa: am('fazendo', 'fazendo', 'neutro') },
    ],
    destaque: [
      {
        v: 'nenhum',
        rotulo: 'Só a pílula',
        padrao: true,
        previa: am('fazendo', 'destaque', 'nenhum'),
      },
      { v: 'fundo', rotulo: 'Fundo na linha', previa: am('fazendo', 'destaque', 'fundo') },
    ],
    fundoOk: [
      { v: 'nenhum', rotulo: 'Nenhum', padrao: true, previa: am('feita', 'fundoOk', 'nenhum') },
      { v: 'neutro', rotulo: 'Neutro', previa: am('feita', 'fundoOk', 'neutro') },
      { v: 'verde', rotulo: 'Verde', previa: am('feita', 'fundoOk', 'verde') },
    ],
    icone: [
      { v: 'contorno', rotulo: 'Contorno', padrao: true, previa: am('area', 'icone', 'contorno') },
      { v: 'cheio', rotulo: 'Preenchido', previa: am('area', 'icone', 'cheio') },
    ],
    barra: [
      { v: 'fina', rotulo: 'Fina', padrao: true, previa: am('prog', 'barra', 'fina') },
      { v: 'tingida', rotulo: 'Tingida', previa: am('prog', 'barra', 'tingida') },
      { v: 'segmentada', rotulo: 'Segmentada', previa: am('prog', 'barra', 'segmentada') },
      { v: 'onda', rotulo: 'Onda suave', previa: am('prog', 'barra', 'onda') },
    ],
    numero: [
      { v: 'nenhum', rotulo: 'Sem número', padrao: true, previa: am('prog', 'numero', 'nenhum') },
      { v: 'pct', rotulo: 'Porcentagem', previa: am('prog', 'numero', 'pct') },
      { v: 'cont', rotulo: 'Feitas/total', previa: am('prog', 'numero', 'cont') },
    ],
    corProg: [
      { v: 'area', rotulo: 'Da área', padrao: true, previa: am('prog', 'corProg', 'area') },
      { v: 'neutra', rotulo: 'Neutra', previa: am('prog', 'corProg', 'neutra') },
    ],
    cab: [
      {
        v: 'ocultos',
        rotulo: 'Ocultos',
        padrao: true,
        previa: am('colunas', 'cabecalhos', 'ocultos'),
      },
      { v: 'visiveis', rotulo: 'Visíveis', previa: am('colunas', 'cabecalhos', 'visiveis') },
    ],
    detalhe: [
      {
        v: 'lateral' as FormaDetalhe,
        rotulo: 'Painel ao lado',
        padrao: true,
        previa: <EsqPc detalhe="lado" />,
      },
      {
        v: 'dialogo' as FormaDetalhe,
        rotulo: 'Janela central',
        previa: <EsqPc detalhe="janela" />,
      },
    ],
    addD: [
      {
        v: 'linha-fim' as FormaAdd,
        rotulo: 'Linha no fim da lista',
        padrao: true,
        previa: <EsqPc mais />,
      },
      { v: 'barra' as FormaAdd, rotulo: '“+ Nova” na barra', previa: <EsqPc nova /> },
    ],
    addC: [
      { v: 'fab-mini' as FormaAdd, rotulo: 'Botão no canto', padrao: true, previa: <EsqCel fab /> },
      { v: 'linha-fim' as FormaAdd, rotulo: 'Fim da lista', previa: <EsqCel mais /> },
      { v: 'barra' as FormaAdd, rotulo: '“+” na barra', previa: <EsqCel nova /> },
    ],
    posC: [
      {
        v: 'topo' as PosControles,
        rotulo: 'Em cima',
        padrao: true,
        previa: <EsqCel base={false} />,
      },
      { v: 'base' as PosControles, rotulo: 'Embaixo', previa: <EsqCel base /> },
    ],
    folhasC: [
      { v: 'junto' as LadoFolhas, rotulo: 'Junto do botão', padrao: true, previa: <EsqCel pop /> },
      { v: 'folha' as LadoFolhas, rotulo: 'Folha embaixo', previa: <EsqCel folha /> },
    ],
    subFim: [
      {
        v: false,
        rotulo: 'Desligado',
        padrao: true,
        previa: <Amostra tipo="mae" prefs={cfg.prefs} subFim={false} />,
      },
      { v: true, rotulo: 'Ligado', previa: <Amostra tipo="mae" prefs={cfg.prefs} subFim /> },
    ],
    caixa: [
      {
        v: false,
        rotulo: 'Desligada',
        padrao: true,
        previa: <Amostra tipo="area" prefs={cfg.prefs} />,
      },
      { v: true, rotulo: 'Ligada', previa: <Amostra tipo="area" prefs={cfg.prefs} hover /> },
    ],
  };
  const P = cfg.prefs as Record<
    | 'anim'
    | 'nav'
    | 'navFundo'
    | 'praMim'
    | 'ordemAnos'
    | 'ordemMes'
    | 'barra'
    | 'cabecalhos'
    | 'corProg'
    | 'destaque'
    | 'fazendo'
    | 'fundoOk'
    | 'icone'
    | 'numero'
    | 'prio'
    | 'status',
    string
  >;
  const nomesCols =
    COLUNAS.filter((x) => cfg.cols.has(x.c))
      .map((x) => x.r)
      .join(', ') || 'Só o título';
  return (
    <div className="cfg" data-celular={celular ? '' : undefined}>
      <Cabecalho
        titulo={
          escopo === 'tarefas'
            ? 'Configurações da tabela'
            : escopo === 'geral'
              ? 'Configurações gerais'
              : 'Configurações'
        }
        voltar={voltar}
        origem={origem}
      />
      {outra && (
        <button type="button" className="cfg-outra" onClick={outra}>
          <span>
            <b>{escopo === 'tarefas' ? 'Configurações gerais' : 'Configurações da tabela'}</b>
            <small>
              {escopo === 'tarefas'
                ? 'Tema, cor principal, áreas e conta'
                : 'Colunas, prioridade, status, progresso e criação de tarefas'}
            </small>
          </span>
          <Icone nome="chev" tamanho={16} />
        </button>
      )}
      {geral && ajuda && (
        <button type="button" className="cfg-outra" onClick={ajuda}>
          <span>
            <b>Ajuda</b>
            <small>Perguntas sobre cada parte do app</small>
          </span>
          <Icone nome="chev" tamanho={16} />
        </button>
      )}

      {geral && (
        <section className="cfg-grupo" aria-labelledby="cfg-g1">
          <h3 id="cfg-g1">Aparência</h3>
          <Linha titulo="Tema" resumo={atual(o.tema, cfg.tema)}>
            <Escolhas
              rotulo="Tema"
              valor={cfg.tema}
              aoMudar={(v) => mudar({ tema: v })}
              opcoes={o.tema}
            />
          </Linha>
          <Linha
            titulo="Cor principal"
            texto="A cor de botões, destaques e seleção em todo o app."
            resumo={CORES[cfg.cor]?.nome ?? CORES.laranja.nome}
          >
            <Cores valor={cfg.cor} aoMudar={(c) => mudar({ cor: c })} />
          </Linha>
          <Linha
            titulo="Animações"
            texto="Painéis, folhas e o destaque da tarefa criada entram e saem com movimento."
            resumo={atual(o.anim, P.anim)}
          >
            <Escolhas rotulo="Animações" valor={P.anim} aoMudar={pref('anim')} opcoes={o.anim} />
          </Linha>
          <Linha
            titulo="Ao trocar de tela"
            texto="Suave: o destaque muda de cor com calma. Cobrinha: uma cobrinha corre até a tela nova."
            resumo={atual(o.nav, P.nav)}
          >
            <Escolhas
              rotulo="Ao trocar de tela"
              valor={P.nav}
              aoMudar={pref('nav')}
              opcoes={o.nav}
            />
          </Linha>
          <Linha
            titulo="Destaque da tela atual"
            texto="Na navegação, a tela em que você está fica com o texto e o ícone na cor principal. Com fundo, ganha também um fundo cinza suave, que ajuda quem distingue mal as cores."
            resumo={atual(o.navFundo, P.navFundo)}
          >
            <Escolhas
              rotulo="Destaque da tela atual"
              valor={P.navFundo}
              aoMudar={pref('navFundo')}
              opcoes={o.navFundo}
            />
          </Linha>
        </section>
      )}

      {geral && (
        <section className="cfg-grupo" aria-labelledby="cfg-inicio">
          <h3 id="cfg-inicio">Início</h3>
          <Linha
            titulo="Pra mim"
            texto="Em Tempo livre, sugere coisas que você gosta de fazer, ao lado das tarefas que cabem. Uma tarefa também pode ser marcada para aparecer lá."
            resumo={atual(o.praMim, P.praMim)}
          >
            <Escolhas
              rotulo="Pra mim"
              valor={P.praMim}
              aoMudar={pref('praMim')}
              opcoes={o.praMim}
            />
          </Linha>
        </section>
      )}

      {tabela && (
        <>
          <section className="cfg-grupo" aria-labelledby="cfg-g2">
            <h3 id="cfg-g2">Prioridade e status</h3>
            <Linha
              titulo="Prioridade"
              texto="Só o número, ou o número com o nome do nível."
              resumo={atual(o.prio, P.prio)}
            >
              <Escolhas rotulo="Prioridade" valor={P.prio} aoMudar={pref('prio')} opcoes={o.prio} />
            </Linha>
            <Linha
              titulo="Status"
              texto="Só o círculo no começo da linha, ou uma pílula com o nome."
              resumo={atual(o.status, P.status)}
            >
              <Escolhas
                rotulo="Status"
                valor={P.status}
                aoMudar={pref('status')}
                opcoes={o.status}
              />
            </Linha>
            <Linha titulo='Cor de "Fazendo"' resumo={atual(o.fazendo, P.fazendo)}>
              <Escolhas
                rotulo='Cor de "Fazendo"'
                valor={P.fazendo}
                aoMudar={pref('fazendo')}
                opcoes={o.fazendo}
              />
            </Linha>
            <Linha
              titulo='Destaque de "Fazendo"'
              texto="Além do status, um fundo suave na linha inteira."
              resumo={atual(o.destaque, P.destaque)}
            >
              <Escolhas
                rotulo='Destaque de "Fazendo"'
                valor={P.destaque}
                aoMudar={pref('destaque')}
                opcoes={o.destaque}
              />
            </Linha>
            <Linha
              titulo='Fundo de "Concluída"'
              texto="Em Concluídas e nas tarefas que você acabou de concluir."
              resumo={atual(o.fundoOk, P.fundoOk)}
            >
              <Escolhas
                rotulo='Fundo de "Concluída"'
                valor={P.fundoOk}
                aoMudar={pref('fundoOk')}
                opcoes={o.fundoOk}
              />
            </Linha>
          </section>

          <section className="cfg-grupo" aria-labelledby="cfg-g3">
            <h3 id="cfg-g3">Área e progresso</h3>
            <Linha titulo="Ícone da área" resumo={atual(o.icone, P.icone)}>
              <Escolhas
                rotulo="Ícone da área"
                valor={P.icone}
                aoMudar={pref('icone')}
                opcoes={o.icone}
              />
            </Linha>
            <Linha
              titulo="Barra de progresso"
              texto="Em tarefas com subtarefas."
              resumo={atual(o.barra, P.barra)}
            >
              <Escolhas
                rotulo="Barra de progresso"
                valor={P.barra}
                aoMudar={pref('barra')}
                opcoes={o.barra}
              />
            </Linha>
            <Linha titulo="Número do progresso" resumo={atual(o.numero, P.numero)}>
              <Escolhas
                rotulo="Número do progresso"
                valor={P.numero}
                aoMudar={pref('numero')}
                opcoes={o.numero}
              />
            </Linha>
            <Linha titulo="Cor do progresso" resumo={atual(o.corProg, P.corProg)}>
              <Escolhas
                rotulo="Cor do progresso"
                valor={P.corProg}
                aoMudar={pref('corProg')}
                opcoes={o.corProg}
              />
            </Linha>
          </section>

          {!celular && (
            <section className="cfg-grupo" aria-labelledby="cfg-g4">
              <h3 id="cfg-g4">
                Colunas da tabela <small>só no computador</small>
              </h3>
              <Linha
                titulo="Colunas visíveis"
                texto="Também em Ordenar → Colunas."
                resumo={nomesCols}
              >
                <div className="cfg-cols">
                  <div className="cfg-caixas">
                    {COLUNAS.map((x) => (
                      <Caixa
                        key={x.c}
                        rotulo={x.nota ? `${x.r} (${x.nota})` : x.r}
                        marcado={cfg.cols.has(x.c)}
                        aoMudar={() => alternarCol(x.c)}
                      />
                    ))}
                  </div>
                  <span className="cfg-previa cfg-previa--larga" aria-hidden="true">
                    <Amostra
                      tipo="colunas"
                      prefs={{ ...cfg.prefs, cabecalhos: 'visiveis' }}
                      cols={cfg.cols}
                    />
                  </span>
                </div>
              </Linha>
              <Linha titulo="Títulos das colunas" resumo={atual(o.cab, P.cabecalhos)}>
                <Escolhas
                  rotulo="Títulos das colunas"
                  valor={P.cabecalhos}
                  aoMudar={pref('cabecalhos')}
                  opcoes={o.cab}
                />
              </Linha>
            </section>
          )}

          <section className="cfg-grupo" aria-labelledby="cfg-g5">
            <h3 id="cfg-g5">Criar tarefas</h3>
            {!celular && (
              <Linha
                titulo="Adicionar no computador"
                texto="A tecla N também abre a criação."
                resumo={atual(o.addD, cfg.addD)}
              >
                <Escolhas
                  rotulo="Adicionar tarefa no computador"
                  valor={cfg.addD}
                  aoMudar={(v) => mudar({ addD: v })}
                  opcoes={o.addD}
                />
              </Linha>
            )}
            <Linha
              titulo={celular ? 'Adicionar' : 'Adicionar no celular'}
              resumo={atual(o.addC, cfg.addC)}
            >
              <Escolhas
                rotulo="Adicionar tarefa no celular"
                valor={cfg.addC}
                aoMudar={(v) => mudar({ addC: v })}
                opcoes={o.addC}
              />
            </Linha>
            <Linha
              titulo="Subtarefa no fim da lista"
              texto="Uma linha “+ Adicionar subtarefa” no fim de cada lista de subtarefas aberta. Sem ela, use o menu da tarefa."
              resumo={atual(o.subFim, cfg.subFim)}
            >
              <Escolhas
                rotulo="Adicionar subtarefa no fim"
                valor={cfg.subFim}
                aoMudar={(v) => mudar({ subFim: v })}
                opcoes={o.subFim}
              />
            </Linha>
          </section>

          {!celular && (
            <section className="cfg-grupo" aria-labelledby="cfg-g6">
              <h3 id="cfg-g6">Abrir e selecionar</h3>
              <Linha
                titulo="Detalhe da tarefa"
                texto="No celular, o detalhe abre em tela cheia."
                resumo={atual(o.detalhe, cfg.formaD)}
              >
                <Escolhas
                  rotulo="Detalhe da tarefa"
                  valor={cfg.formaD}
                  aoMudar={(v) => mudar({ formaD: v })}
                  opcoes={o.detalhe}
                />
              </Linha>
              <Linha
                titulo="Caixa ao passar o mouse"
                texto="Para selecionar várias. Sem ela, use “Selecionar” na barra ou no menu da tarefa."
                resumo={atual(o.caixa, cfg.caixaHover)}
              >
                <Escolhas
                  rotulo="Caixa ao passar o mouse"
                  valor={cfg.caixaHover}
                  aoMudar={(v) => mudar({ caixaHover: v })}
                  opcoes={o.caixa}
                />
              </Linha>
            </section>
          )}

          <section className="cfg-grupo" aria-labelledby="cfg-g7">
            <h3 id="cfg-g7">Barra de controles{!celular && <small>no celular</small>}</h3>
            <Linha
              titulo="Posição"
              texto="Embaixo fica mais perto do polegar."
              resumo={atual(o.posC, cfg.posC)}
            >
              <Escolhas
                rotulo="Barra de controles no celular"
                valor={cfg.posC}
                aoMudar={(v) => mudar({ posC: v })}
                opcoes={o.posC}
              />
            </Linha>
            <Linha
              titulo="Opções abrem"
              texto="Filtros, ordem e visualização."
              resumo={atual(o.folhasC, cfg.folhasC)}
            >
              <Escolhas
                rotulo="Opções abrem no celular"
                valor={cfg.folhasC}
                aoMudar={(v) => mudar({ folhasC: v })}
                opcoes={o.folhasC}
              />
            </Linha>
          </section>
        </>
      )}
      {geral && extra}
      {geral && sair && (
        <section className="cfg-grupo cfg-conta" aria-labelledby="cfg-conta">
          <h3 id="cfg-conta">Conta</h3>
          <button type="button" className="cfg-linha-cab cfg-sair" onClick={sair}>
            <b>Sair</b>
            <span className="cfg-resumo">Encerra a sessão neste aparelho</span>
            <Icone nome="ext" tamanho={16} />
          </button>
        </section>
      )}
    </div>
  );
}
