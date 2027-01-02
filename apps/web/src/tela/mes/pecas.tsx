import { LinhaTopo } from '../topo';
import {
  useContext,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react';
import { Botao, BotaoIcone, Icone, Menu, useGeg } from '@geg-labs/react';
import { tonsDaArea } from '../areas';
import { IcArea, Op, Painel } from '../controles';
import { AREAS, areaPorId, SEM_AREA, type Prioridade } from '../dados';
import { Ic, IconeDeArea, type NomeIconeApp, type NomeIconeArea } from '../icones';
import { janelaMes, progressoItem, type Situacao } from './ritmo';
import { SeletorPrio } from '../prioridade';
import { AbrirTarefa } from '../ao-lado';
import { GlifoStatus } from '../status';
import { DIAS, HOJE, INICIO_SEMANA } from '../visoes';
import {
  corDia,
  forte,
  metaDia,
  noDiaD,
  statusDoItem,
  tomDia,
  type Item,
  type Ordem,
} from './dados';
import { diasDoMes } from './historico';
import { Agenda, diasDe } from './agenda';
import { fmt, pct, unidade } from './contas';

export const areaDe = (o: { area: string }) => areaPorId(o.area) ?? SEM_AREA;
/** Criado sem o número, para definir depois: até lá, fica fora da conta do objetivo. */
export const semMeta = (i: Item) => i.tipo === 'quantidade' && !i.compromisso;
export const conta = (i: Item) =>
  i.subs
    ? `${i.feito} de ${i.compromisso} subtarefas`
    : i.livre && !i.compromisso
      ? `${fmt(i.feito)} ${i.unidade}`
      : i.tipo === 'tarefa'
        ? ''
        : semMeta(i)
          ? i.feito
            ? `${fmt(i.feito)} ${i.unidade}, sem meta`
            : 'Definir meta'
          : `${fmt(i.feito)} de ${fmt(i.compromisso)} ${i.unidade ?? ''}`.trim();

/** Cor da área: a do hover da linha (`--ln-hover`, como em Tarefas) e a das barras (`--cor`). */
export function useTom() {
  const { modo, tema } = useGeg();
  return (o: { area: string }) => {
    const t = tonsDaArea(areaDe(o).cor, modo, tema.cores.superficie);
    return { '--ln-hover': t.suave, '--ln-forte': t.forte, '--cor': t.forte } as CSSProperties;
  };
}
/** Botão que abre um Painel do app. */
export const Gat = ({
  aoPressionar,
  ...r
}: ComponentProps<'button'> & { aoPressionar?: () => void }) => (
  <button type="button" {...r} onClick={aoPressionar} />
);

/** `esp`: onde devia estar hoje (risco). `ate`: aonde chega se continuar assim (parte clara). `dica` aparece ao apontar. */
export function Trilho({
  v,
  esp,
  ate,
  rotulo,
  dica,
}: {
  v: number;
  esp?: number;
  ate?: number;
  rotulo: string;
  dica?: ReactNode;
}) {
  return (
    <span className="mn-tr">
      <span className="mn-trilho" role="img" aria-label={rotulo}>
        {ate != null && <s style={{ width: pct(ate) }} />}
        <i style={{ width: pct(v) }} />
        {esp != null && v < 1 && <em style={{ left: pct(esp) }} />}
      </span>
      {dica && (
        <span className="mn-dica" role="tooltip">
          {dica}
        </span>
      )}
    </span>
  );
}
/** Dica de uma linha: nome à esquerda, número à direita. */
export const Par = ({
  a,
  b,
  tom,
}: {
  a: ReactNode;
  b: ReactNode;
  tom?: 'forte' | 'risco' | 'feito' | 'ate';
}) => (
  <span className="mn-par" data-t={tom}>
    <span>{a}</span>
    <b>{b}</b>
  </span>
);

/** Os dias do mês. Ao apontar, cada quadrado diz o dia. Com `marcar`, cada dia até hoje é um botão. */
export function Regua({
  i,
  marcar,
  mes = 0,
  sel,
}: {
  i: Item;
  marcar?: (d: number) => void;
  /** 0 é o mês atual; -1, o anterior. */ mes?: number;
  sel?: number | null;
}) {
  const { dia, dias } = diasDoMes(mes);
  const max = i.livre ? forte(i) : 0;
  const agenda = useContext(Agenda),
    marcado = mes ? undefined : diasDe(agenda, i.id);
  const dow = (d: number) => new Date(HOJE.getFullYear(), HOJE.getMonth() + mes, d).getDay();
  return (
    <span
      className="mn-regua"
      role={marcar ? 'group' : 'img'}
      aria-label={marcar ? `Dias de ${i.titulo}` : conta(i)}
    >
      {Array.from({ length: dias }, (_, k) => k + 1).map((d) => {
        const q = noDiaD(i, d),
          m = metaDia(i),
          ok = q >= m;
        const pulado = i.pulos?.includes(d);
        const n = i.livre && q > 0 ? tomDia(i, q, max) : undefined,
          c = corDia(i, q, max || undefined);
        const p = {
          'data-n': n,
          'data-cor': c ? '' : undefined,
          style: n || c ? ({ '--n': n, '--dia': c } as CSSProperties) : undefined,
          'data-pulado': pulado ? '' : undefined,
          'data-sel': sel === d ? '' : undefined,
          'data-ok': ok && !i.livre ? '' : undefined,
          'data-parte': !ok && q > 0 ? '' : undefined,
          'data-hoje': !mes && d === dia ? '' : undefined,
          'data-vem': d > dia ? '' : undefined,
          'data-perdeu': d < dia && !q && !pulado && marcado?.includes(d) ? '' : undefined,
          'data-ag': d > dia && marcado?.includes(d) ? '' : undefined,
          'data-semana': d > 1 && dow(d) === INICIO_SEMANA ? '' : undefined,
          'data-dica': `${DIAS[dow(d)]}, ${d}${pulado ? ', pulado' : ''}${i.porDia && d <= dia && !pulado ? (i.livre ? (q ? `: ${fmt(q)} ${unidade(q, i.porDia.un)}` : '') : `: ${fmt(q)} de ${fmt(m)} ${i.porDia.un}`) : ''}${d > dia && marcado?.includes(d) ? ', agendado' : ''}${d < dia && !q && marcado?.includes(d) ? ', agendado e sem registro' : ''}`,
        };
        return marcar && d <= dia ? (
          <button
            key={d}
            type="button"
            {...p}
            aria-pressed={ok}
            aria-label={`${i.titulo}, ${DIAS[dow(d)]} ${d}${pulado ? ', pulado' : ''}`}
            onClick={() => marcar(d)}
          >
            <i />
          </button>
        ) : (
          <span key={d} {...p}>
            <i />
          </span>
        );
      })}
    </span>
  );
}
/** O mês como calendário, para marcar com o dedo. */
export function Calendario({
  i,
  tom,
  marcar,
  mes = 0,
  sel,
}: {
  i: Item;
  tom?: CSSProperties;
  marcar?: (d: number) => void;
  mes?: number;
  sel?: number | null;
}) {
  const { dia, dias } = diasDoMes(mes);
  const vazio =
    (new Date(HOJE.getFullYear(), HOJE.getMonth() + mes, 1).getDay() - INICIO_SEMANA + 7) % 7;
  return (
    <div className="mn-cal" style={tom}>
      {[0, 1, 2, 3, 4, 5, 6].map((n) => (
        <small key={n}>{DIAS[(n + INICIO_SEMANA) % 7]!.slice(0, 1).toUpperCase()}</small>
      ))}
      {Array.from({ length: vazio }, (_, n) => (
        <span key={`v${n}`} />
      ))}
      {Array.from({ length: dias }, (_, n) => n + 1).map((d) => {
        const q = noDiaD(i, d),
          ok = q >= metaDia(i),
          pulado = i.pulos?.includes(d),
          n = i.livre && q > 0 ? tomDia(i, q) : undefined,
          c = corDia(i, q);
        const p = {
          'data-d': d,
          'data-n': n,
          'data-cor': c ? '' : undefined,
          style: n || c ? ({ '--n': n, '--dia': c } as CSSProperties) : undefined,
          'data-ok': ok && !i.livre ? '' : undefined,
          'data-parte': !ok && q > 0 ? '' : undefined,
          'data-pulado': pulado ? '' : undefined,
          'data-vem': d > dia ? '' : undefined,
          'data-hoje': !mes && d === dia ? '' : undefined,
          'data-sel': sel === d ? '' : undefined,
        };
        return marcar && d <= dia ? (
          <button
            key={d}
            type="button"
            {...p}
            aria-pressed={ok}
            aria-label={`${d}${pulado ? ', pulado' : ''}`}
            onClick={() => marcar(d)}
          >
            {d}
          </button>
        ) : (
          <span key={d} {...p}>
            {d}
          </span>
        );
      })}
    </div>
  );
}

/** O anel dos hábitos do Início: ícone dentro; ao apontar, mostra o ✓ ou o +; marcado, continua no ✓. */
export function AnelItem({ i, tam = 30, acao }: { i: Item; tam?: number; acao?: boolean }) {
  const hab = i.tipo === 'habito';
  const v = i.livre
    ? i.compromisso
      ? progressoItem(i)
      : i.feito && noDiaD(i, janelaMes().dia)
        ? 1
        : 0
    : hab
      ? Math.min(noDiaD(i, janelaMes().dia) / metaDia(i), 1)
      : progressoItem(i);
  const r = (tam - 3) / 2,
    c = 2 * Math.PI * r,
    m = tam / 2;
  return (
    <span
      className="mn-anel"
      style={{ width: tam, height: tam }}
      data-pronto={v >= 1 ? '' : undefined}
    >
      <svg width={tam} height={tam} aria-hidden="true">
        <circle cx={m} cy={m} r={r} className="mn-aro" />
        {v > 0 && (
          <circle
            cx={m}
            cy={m}
            r={r}
            className="mn-arco"
            strokeDasharray={`${c * v} ${c}`}
            transform={`rotate(-90 ${m} ${m})`}
          />
        )}
      </svg>
      {hab && <IconeDeArea nome={iconeDe(i)} tamanho={Math.round(tam * 0.5)} estilo="contorno" />}
      {acao && (
        <svg
          className="mn-acao"
          data-fica={hab ? undefined : ''}
          viewBox="0 0 16 16"
          aria-hidden="true"
        >
          <path
            d={hab && !i.porDia ? 'M3.600 8.400l2.900 2.900 5.900-6.300' : 'M8 3.500v9M3.500 8h9'}
          />
        </svg>
      )}
    </span>
  );
}
/** O ícone do hábito é o da área, como no resto do app; o próprio, só se a pessoa escolher um. */
export const iconeDe = (i: Item): NomeIconeArea =>
  i.icone ?? (i.tipo === 'habito' ? (areaPorId(i.daArea ?? i.area)?.icone ?? 'flame') : 'chart');
/** O que o item é: a bolinha de Tarefas, ou o ícone do hábito ou do progresso. */
/** O anel de quem anda aos poucos: o mesmo ao escolher "Com progresso" e na linha do item. */
export const Anelzinho = () => (
  <svg className="md-anel" width="17" height="17" viewBox="0 0 17 17" aria-hidden="true">
    <circle cx="8.5" cy="8.5" r="6.8" />
    <path d="M8.5 1.7a6.8 6.8 0 0 1 6.5 8.8" />
  </svg>
);
export const Marca = ({ i }: { i: Item }) =>
  i.tipo === 'tarefa' ? (
    <GlifoStatus s={statusDoItem(i)} tam={16} />
  ) : i.tipo === 'quantidade' ? (
    <Anelzinho />
  ) : (
    <span className="mn-ic">
      <IconeDeArea nome={iconeDe(i)} tamanho={16} estilo="contorno" />
    </span>
  );
/** A linha de um item. Se ele é uma tarefa, clicar nela abre o detalhe, como em Tarefas. */
export function LinhaDaTarefa({
  i,
  children,
  ...resto
}: { i: Item } & ComponentProps<'div'> & { [k: `data-${string}`]: string | undefined }) {
  const { aberta, abrir } = useContext(AbrirTarefa),
    id = i.ref ?? i.id;
  if (i.tipo !== 'tarefa') return <div {...resto}>{children}</div>;
  return (
    <div
      {...resto}
      data-id={id}
      data-aberta={aberta === id ? '' : undefined}
      onClick={(e) => {
        const x = (e.target as HTMLElement).closest(
          'button, input, .painel, .geg-menu, .folha, .folha-veu',
        );
        if (!x || !e.currentTarget.contains(x)) abrir(id);
      }}
    >
      {children}
    </div>
  );
}
export const NomeDaTarefa = ({ i }: { i: Item }) => {
  const { abrir } = useContext(AbrirTarefa);
  return (
    <button type="button" className="ln-abrir" onClick={() => abrir(i.ref ?? i.id)}>
      {i.titulo}
    </button>
  );
};
/** O prazo que a tarefa traz de Tarefas. */
export function Extras({ i }: { i: Item }) {
  if (i.prazo == null) return null;
  const d = new Date(HOJE.getFullYear(), HOJE.getMonth(), HOJE.getDate() + i.prazo);
  return (
    <span className="mn-extras">
      <small>
        até {d.getDate()} {d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}
      </small>
    </span>
  );
}

/** Quanto registrar agora: aceita vírgula. */
export function Quanto({
  i,
  registrar,
  fechar,
}: {
  i: Item;
  registrar: (n: number) => void;
  fechar: () => void;
}) {
  const [t, setT] = useState('');
  const n = Number(t.replace(',', '.')) || 0;
  const enviar = () => {
    if (n > 0) {
      registrar(n);
      fechar();
    }
  };
  return (
    <form
      className="mn-quanto"
      onSubmit={(e) => {
        e.preventDefault();
        enviar();
      }}
    >
      <label>
        <input
          inputMode="decimal"
          size={1}
          aria-label={`Quanto registrar em ${i.unidade}`}
          placeholder="0"
          value={t}
          onChange={(e) => /^\d*[.,]?\d*$/.test(e.target.value) && setT(e.target.value)}
        />
        <span>{i.unidade}</span>
      </label>
      <p>
        {n > 0 ? 'Vai para' : 'Está em'} {fmt(i.feito + n)}
        {i.compromisso > 0 && ` de ${fmt(i.compromisso)}`}
      </p>
      <Botao desativado={n <= 0} aoPressionar={enviar}>
        Registrar
      </Botao>
    </form>
  );
}

/** Texto que se edita no lugar, do tamanho do que está escrito. */
export function Campo({
  valor,
  mudar,
  rotulo,
  dica,
  classe = '',
  foco,
  numero,
  exige,
  quebra,
}: {
  valor: string;
  mudar: (v: string) => void;
  rotulo: string;
  dica?: string;
  classe?: string;
  foco?: boolean;
  numero?: boolean;
  /** Não fica em branco: apagar tudo e sair traz de volta o que estava. */ exige?: boolean;
  /** Nome comprido desce de linha em vez de cortar. */ quebra?: boolean;
}) {
  const [vazio, setVazio] = useState(false);
  const comum = {
    className: `mn-campo ${classe}`,
    'aria-label': rotulo,
    placeholder: dica,
    autoFocus: foco,
    value: vazio ? '' : valor,
    onBlur: () => setVazio(false),
    onKeyDown: (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        e.currentTarget.blur();
      }
    },
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const x = e.target.value,
        v = numero ? x.replace(/\D/g, '') : x.replace(/\n/g, ' '),
        nada = !!exige && (numero ? !Number(v) : !v.trim());
      setVazio(nada);
      if (!nada) mudar(v);
    },
  };
  return quebra ? (
    <textarea {...comum} rows={1} />
  ) : (
    <input
      {...comum}
      inputMode={numero ? 'decimal' : undefined}
      onFocus={numero ? (e) => e.target.select() : undefined}
    />
  );
}
export function SeletorArea({
  area,
  mudar,
  celular,
  titulo,
  children,
}: {
  area: string;
  mudar: (a: string) => void;
  celular: boolean;
  titulo: string;
  children?: ReactNode;
}) {
  const a = areaDe({ area });
  const tom = useTom();
  return (
    <Painel
      rotulo={`Área de ${titulo}`}
      titulo="Área"
      largura={200}
      alinhar="esquerda"
      folha={celular}
      gatilho={
        <Gat
          className="mn-area"
          style={tom({ area })}
          aria-label={`Área: ${a.nome}`}
          title="Trocar a área"
        >
          <IcArea a={a} tam={17} />
          {children}
        </Gat>
      }
    >
      {(fechar) =>
        AREAS.map((x) => (
          <Op
            key={x.id}
            inicio={<IcArea a={x} />}
            rotulo={x.nome}
            radio
            marcado={x.id === area}
            aoPressionar={() => {
              mudar(x.id);
              fechar();
            }}
          />
        ))
      }
    </Painel>
  );
}
export const Prio = ({
  p,
  titulo,
  mudar,
}: {
  p: Prioridade;
  titulo: string;
  mudar: (p: Prioridade) => void;
}) => <SeletorPrio valor={p} titulo={titulo} estilo="numero" aoMudar={mudar} />;
export const Chev = () => <Icone nome="chev" tamanho={14} />;
export const NOME: Record<Situacao, string> = {
  abaixo: 'Abaixo do ideal',
  'no-ritmo': 'Em dia',
  cumprido: 'Cumpridos',
  'sem-previsao': '',
};

/** O "…" de Áreas e de Tarefas, no fim da linha. */
export const MaisAcoes = ({
  nome,
  acoes,
}: {
  nome: string;
  acoes: ComponentProps<typeof Menu>['itens'];
}) => (
  <Menu
    gatilho={
      <BotaoIcone
        className="mn-mais"
        icone="more"
        rotulo={`Mais ações de ${nome}`}
        tamanhoIcone={17}
      />
    }
    itens={acoes}
  />
);

/** Mover sem arrastar, no menu da linha: para o lugar da de cima ou da de baixo. */
export const acoesMover = (
  xs: { id: string }[],
  id: string,
  mover: (id: string, vizinha: string) => void,
): ComponentProps<typeof Menu>['itens'] => {
  const k = xs.findIndex((x) => x.id === id);
  return (
    [
      ['Mover para cima', xs[k - 1]],
      ['Mover para baixo', xs[k + 1]],
    ] as const
  ).flatMap(([rotulo, v]) => (v ? [{ rotulo, aoPressionar: () => mover(id, v.id) }] : []));
};

/** Atalho para a parte da Revisão que fala desta tela. */
export const IrRevisao = ({ de, ir }: { de: string; ir: () => void }) => (
  <button type="button" className="ir-rev" aria-label={`Revisão ${de}`} onClick={ir}>
    <Icone nome="chart" tamanho={18} />
    <span>Revisão</span>
    <Icone nome="chev" tamanho={14} />
  </button>
);
export interface Ordenar {
  modo: Ordem;
  mudar: (m: Ordem) => void;
}
interface Acoes {
  de: string;
  ir: () => void;
  celular: boolean;
  /** O Plano só com as bolas, sem os nomes. */ compacto?: {
    ligado: boolean;
    mudar: (x: boolean) => void;
  };
  /** Como a lista de objetivos é ordenada. */ ordem?: Ordenar;
  /** No lugar do caminho para a Revisão, no computador. */ fim?: ReactNode;
}
const ORDENS: [Ordem, string, string][] = [
  ['prioridade', 'Por prioridade', 'Ordenar por prioridade'],
  ['manual', 'Manual', 'Usar a minha ordem'],
];
/** As abas da página, com Editar e o caminho para a Revisão no fim da linha. */
export function LinhaAbas({
  children,
  de,
  ir,
  ordem,
  compacto,
  celular,
  fim,
}: Acoes & { children: ReactNode }) {
  return (
    <LinhaTopo>
      {children}
      <span className="ab-fim">
        {!celular ? (
          <>
            {compacto && (
              <button
                type="button"
                className="in-mais ab-compacto"
                aria-pressed={compacto.ligado}
                aria-label="Ver compacto"
                title={compacto.ligado ? 'Ver com os nomes' : 'Ver compacto'}
                onClick={() => compacto.mudar(!compacto.ligado)}
              >
                <svg
                  viewBox="0 0 18 18"
                  width="18"
                  height="18"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  {[4, 9, 14].flatMap((y, k) =>
                    [3.5, 9, 14.5].map((x, n) => (
                      <circle key={`${x}${y}`} cx={x} cy={y} r={(k + n) % 2 ? 0.9 : 1.9} />
                    )),
                  )}
                </svg>
              </button>
            )}
            {ordem && (
              <Painel
                rotulo="Ordenar"
                largura={200}
                alinhar="direita"
                gatilho={<BotaoIcone icone="sort" rotulo="Ordenar" tamanhoIcone={18} />}
              >
                {(fechar) =>
                  ORDENS.map(([v, rotulo]) => (
                    <Op
                      key={v}
                      rotulo={rotulo}
                      marcado={ordem.modo === v}
                      aoPressionar={() => {
                        ordem.mudar(v);
                        fechar();
                      }}
                    />
                  ))
                }
              </Painel>
            )}
            {fim ?? <IrRevisao de={de} ir={ir} />}
          </>
        ) : (
          <Menu
            gatilho={<BotaoIcone icone="more" rotulo="Mais ações da página" tamanhoIcone={19} />}
            itens={[
              ...(compacto
                ? [
                    {
                      rotulo: compacto.ligado ? 'Ver com os nomes' : 'Ver compacto',
                      icone: 'cal' as const,
                      aoPressionar: () => compacto.mudar(!compacto.ligado),
                    },
                  ]
                : []),
              ...(ordem
                ? ORDENS.filter(([v]) => v !== ordem.modo).map(([v, , mudar]) => ({
                    rotulo: mudar,
                    icone: 'sort' as const,
                    aoPressionar: () => ordem.mudar(v),
                  }))
                : []),
              { rotulo: 'Ver na Revisão', icone: 'chart' as const, aoPressionar: ir },
            ]}
          />
        )}
      </span>
    </LinhaTopo>
  );
}
/* Ícones de aba que o conjunto ainda não tem: quatro partes (Geral) e o mapa de dias (Ano). */
const DE_ABA = {
  partes: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  mapa: 'M4 5h.01M9.300 5h.01M14.700 5h.01M20 5h.01M4 12h.01M9.300 12h.01M14.700 12h.01M20 12h.01M4 19h.01M9.300 19h.01M14.700 19h.01M20 19h.01',
};
export type IconeAba = NomeIconeApp | keyof typeof DE_ABA;
/** Aba do topo. No celular é só o ícone, e a ativa mostra o nome; no computador, sempre o nome. */
export function rotuloAba({
  celular,
  ativa,
  nome,
  icone,
  n,
}: {
  celular: boolean;
  ativa: boolean;
  nome: string;
  icone: IconeAba;
  n?: number;
}) {
  // O DS tipa o rótulo como texto, mas aceita conteúdo (DESIGN_FEEDBACK).
  return (celular ? (
    <span className="in-aba">
      {icone in DE_ABA ? (
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth={icone === 'mapa' ? 3.6 : 2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d={DE_ABA[icone as keyof typeof DE_ABA]} />
        </svg>
      ) : (
        <Ic nome={icone as NomeIconeApp} tamanho={18} />
      )}
      {n ? <small>{n}</small> : null}
      <span className={ativa ? 'in-aba-nome' : 'geg-oculto'}>{nome}</span>
    </span>
  ) : (
    <span className="in-aba">
      {nome}
      {n ? <span className="seletor-n">{n}</span> : null}
    </span>
  )) as unknown as string;
}

/** Uma seta de cada lado do nome; vale para mês e ano. */
export const Seta = ({
  d,
  rotulo,
  para,
  aoPressionar,
}: {
  d: -1 | 1;
  rotulo: string;
  para: boolean;
  aoPressionar: () => void;
}) => (
  <button
    type="button"
    className="nm-seta"
    data-d={d}
    aria-label={rotulo}
    disabled={para}
    onClick={aoPressionar}
  >
    <Icone nome="chev" tamanho={16} />
  </button>
);

/** Quanto da meta já foi, numa pizza do tamanho de uma letra. Ex.: 9 de 20 → 45% dela. */
export const Andamento = ({ v, dica }: { v: number; dica: string }) => (
  <span className="hb-and" role="img" aria-label={dica} title={dica}>
    <svg viewBox="0 0 14 14" width="13" height="13" aria-hidden="true">
      <circle cx="7" cy="7" r="7" className="hb-fundo" />
      <circle
        cx="7"
        cy="7"
        r="3.500"
        className="hb-fatia"
        strokeDasharray={`${3.5 * 2 * Math.PI * v} 99`}
        transform="rotate(-90 7 7)"
      />
    </svg>
  </span>
);
