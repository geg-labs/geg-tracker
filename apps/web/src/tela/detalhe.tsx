/* Componente 8a: detalhe da tarefa (aprovado). Painel ao lado (padrão) ou janela central no computador, tela cheia no
celular, propriedades em blocos (agora · quando · onde). Valor que não se edita ali leva cadeado com o motivo na dica;
valor herdado da tarefa-mãe leva um ramo pequeno. Cada propriedade abre um painel (folha no celular) com as opções. */
import {
  forwardRef,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as KE,
  type ReactNode,
  useContext,
} from 'react';
import { createPortal } from 'react-dom';
import { BotaoIcone, Dica, Icone, Menu, Segmentado, useGeg } from '@geg-labs/react';
import type { NomeIcone } from '@geg-labs/core';
import { uuidv7 } from '@geg/schemas';
import {
  AREAS,
  SEM_AREA,
  UNIDADES,
  areaPorId,
  ehRapida,
  filhosDe,
  maeDe,
  rotuloTempoDe,
  maeHerdada,
  percorrer,
  progDe,
  COM_OBJETIVOS,
  rotuloTempo,
  statusDe,
  type Duracao,
  type Unidade,
  type Nota,
  type Plano,
  type Prioridade,
  type Status,
  type Tarefa,
  type TipoNota,
} from './dados';
import { tonsDaArea } from './areas';
import {
  Pilula,
  STATUS,
  STATUS_VEZ,
  SeletorStatus,
  StatusDerivado,
  pendente,
  rotuloVez,
} from './status';
import { CampoData } from './calendario';
import { OpsLembrete, resumoLembrete } from './lembrete';
import { EditorRepetir } from './repetir';
import { diaAbs, hojeIso, resumoRegra, rotuloRegra } from './repeticao';
import { IndicadorPrio, NIVEIS, tonsPrio, IGUAL_A_MAE } from './prioridade';
import { arrastavel } from './arrastar';
import { IndicadorProg } from './progresso';
import { ComJanela, ComPraMim, Glifo, Grupo, IcArea, Op, Painel, useTons } from './controles';
import {
  DIAS,
  HOJE,
  MESES,
  ateDiaDaSemana,
  ateFimDaSemana,
  ateFimDoMes,
  rotuloPrazo,
} from './visoes';
import type { ObjetivoDaTarefa } from './ao-lado';
import { observarDicas } from './encaixe';
import { Ic, type NomeIconeApp } from './icones';

export type FormaDetalhe = 'lateral' | 'dialogo';
export type FormaDetalheCel = 'pagina';
export type Acoes = {
  mudar: (id: string, campo: Partial<Tarefa>) => void;
  criar: (t: Tarefa) => void;
  addSub: (paiId: string, titulo: string) => void;
  excluir: (id: string) => void;
  /** Muda o lugar da subtarefa entre as irmãs de mesma prioridade. */
  mover: (id: string, para: { vizinha: string } | { passo: number }) => void;
};

/* ------------------------------------------------------------------ dados */
/** A tarefa pelo id, a mãe direta (com o que herda) e todas as mães, do primeiro nível para baixo. */
export function acharTarefa(
  ts: Tarefa[],
  id: string,
): { t: Tarefa; mae?: Tarefa; maes: Tarefa[] } | undefined {
  const x = percorrer(ts).find((x) => x.t.id === id);
  if (x) return { t: x.t, mae: maeHerdada(x.maes), maes: x.maes };
  // A série virou linhas (passou a repetir) ou a vez voltou a ser tarefa comum (deixou de repetir).
  const v = ts.find((t) => t.vez?.serie === id) ?? ts.find((t) => t.id === id.split('@')[0]);
  return v && { t: v, maes: [] };
}
/** Muda uma tarefa. Trocar a área da tarefa-mãe leva as subtarefas junto (decisão do usuário; DOMAIN §8). */
export const comArea = (t: Tarefa, area: string): Tarefa => ({
  ...t,
  area,
  ...(t.filhos ? { filhos: t.filhos.map((f) => comArea(f, area)) } : {}),
});
export const aplicar = (ts: Tarefa[], id: string, campo: Partial<Tarefa>): Tarefa[] =>
  ts.map((t) =>
    t.id === id
      ? {
          ...t,
          ...campo,
          ...(campo.area !== undefined && t.filhos
            ? { filhos: t.filhos.map((f) => comArea(f, campo.area as string)) }
            : {}),
        }
      : t.filhos
        ? { ...t, filhos: aplicar(t.filhos, id, campo) }
        : t,
  );
export const remover = (ts: Tarefa[], id: string): Tarefa[] =>
  ts
    .filter((t) => t.id !== id)
    .map((t) => (t.filhos ? { ...t, filhos: remover(t.filhos, id) } : t));
export const adicionarSub = (ts: Tarefa[], paiId: string, titulo: string): Tarefa[] =>
  ts.map((t) =>
    t.id === paiId
      ? {
          ...t,
          filhos: [
            ...(t.filhos ?? []),
            {
              id: uuidv7(),
              titulo,
              area: t.area,
              prio: null,
              status: 'todo' as Status,
              criada: 0,
              ordem: Date.now(),
            },
          ],
        }
      : t.filhos
        ? { ...t, filhos: adicionarSub(t.filhos, paiId, titulo) }
        : t,
  );

/* ------------------------------------------------------------------ datas (relativas a hoje: HOJE em visoes.ts) */
const pad = (n: number) => String(n).padStart(2, '0');
const diaDe = (d: number) => {
  const x = new Date(HOJE);
  x.setDate(x.getDate() + d);
  return x;
};
export const iso = (d: number) => {
  const x = diaDe(d);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
};
export const deIso = (s: string) =>
  Math.round((new Date(`${s}T00:00`).getTime() - HOJE.getTime()) / 864e5);
export const dataCurta = (d: number) => {
  const x = diaDe(d);
  return `${DIAS[x.getDay()]}, ${x.getDate()} ${MESES[x.getMonth()]}`;
};
/** Rótulo relativo e, quando ele não diz o dia, a data ao lado. */
function Dia({ d, tom }: { d: number; tom?: boolean }) {
  const r = rotuloPrazo(d);
  const completa = d <= 1;
  return (
    <span
      className="dp-dia"
      data-tom={tom ? (d < 0 ? 'atraso' : d === 0 ? 'hoje' : undefined) : undefined}
    >
      {r}
      {completa && <small>{dataCurta(d)}</small>}
    </span>
  );
}
const rotuloPlano = (p: Plano) =>
  'dia' in p ? null : p.semana === 0 ? 'Esta semana' : 'Próxima semana';

/* ------------------------------------------------------------------ peças comuns */
/** Opções de dia: atalhos, um campo de data e "sem". */
function OpsDia({
  atalhos,
  valor,
  aoMudar,
  rotuloSem,
  fechar,
}: {
  atalhos: { r: string; d: number; i: NomeIcone }[];
  valor?: number;
  aoMudar: (d: number | undefined) => void;
  rotuloSem: string;
  fechar: () => void;
}) {
  return (
    <>
      <Grupo>
        {atalhos.map((a) => (
          <Op
            key={a.r}
            radio
            inicio={<Icone nome={a.i} tamanho={16} />}
            rotulo={a.r}
            extra={<span className="op-n">{dataCurta(a.d)}</span>}
            marcado={valor === a.d}
            aoPressionar={() => {
              aoMudar(a.d);
              fechar();
            }}
          />
        ))}
      </Grupo>
      <Grupo titulo="Outro dia">
        <CampoData
          valor={valor != null ? iso(valor) : null}
          aoEscolher={(d) => {
            aoMudar(deIso(d));
            fechar();
          }}
        />
      </Grupo>
      {valor != null && (
        <Grupo>
          <Op
            radio
            inicio={<Icone nome="x" tamanho={16} />}
            rotulo={rotuloSem}
            aoPressionar={() => {
              aoMudar(undefined);
              fechar();
            }}
          />
        </Grupo>
      )}
    </>
  );
}

/** Opções de Tempo: marcar como rápida e quanto leva (número + unidade, guardado como foi escrito), com atalhos.
Usado no detalhe e na criação rápida. */
const ATALHOS_TEMPO: Duracao[] = [
  { n: 15, un: 'min' },
  { n: 30, un: 'min' },
  { n: 1, un: 'h' },
  { n: 2, un: 'h' },
  { n: 1, un: 'd' },
  { n: 1, un: 'sem' },
];
export function OpsTempo({
  tempo,
  soma,
  rapida,
  aoMudar,
  fechar,
}: {
  tempo?: Duracao;
  /** Quanto somam as subtarefas; é o que vale sem um tempo escrito. */ soma?: string;
  rapida: boolean;
  aoMudar: (c: { tempo?: Duracao; rapida?: boolean }) => void;
  fechar?: () => void;
}) {
  const [n, setN] = useState(tempo ? String(tempo.n) : '');
  const [un, setUn] = useState<Unidade>(tempo?.un ?? 'min');
  useEffect(() => {
    setN(tempo ? String(tempo.n) : '');
    if (tempo) setUn(tempo.un);
  }, [tempo]);
  const salvar = (v: string, u: Unidade) => {
    const x = Number(v.replace(',', '.'));
    aoMudar({ tempo: v && x > 0 ? { n: x, un: u } : undefined });
  };
  const igual = (a: Duracao) => !!tempo && a.n === tempo.n && a.un === tempo.un;
  return (
    <>
      <Grupo>
        <Op
          inicio={<Icone nome="timer" tamanho={16} />}
          rotulo="Marcar como rápida"
          marcado={rapida}
          aoPressionar={() => aoMudar({ rapida: !rapida })}
        />
      </Grupo>
      <Grupo titulo="Quanto tempo leva">
        <div className="dp-dur">
          <input
            className="dp-dur-n"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            value={n}
            placeholder="0"
            aria-label="Quanto tempo leva"
            onChange={(e) => setN(e.target.value)}
            onBlur={() => salvar(n, un)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') salvar(n, un);
            }}
          />
          <Segmentado
            rotulo="Unidade"
            valor={un}
            aoMudar={(x) => {
              setUn(x as Unidade);
              if (n) salvar(n, x as Unidade);
            }}
            opcoes={UNIDADES.map((u) => ({ valor: u.un, rotulo: u.curto }))}
          />
        </div>
        <div className="dp-dur-atalhos">
          {ATALHOS_TEMPO.map((a) => (
            <button
              key={`${a.n}${a.un}`}
              type="button"
              className="dp-dur-at"
              aria-pressed={igual(a)}
              onClick={() => aoMudar({ tempo: a })}
            >
              {rotuloTempo(a)}
            </button>
          ))}
        </div>
        <span className="grp-nota">
          Até 15 min entra em Rápidas. Dias, semanas e meses ficam como você escreveu.
        </span>
      </Grupo>
      {tempo && (
        <Grupo>
          <Op
            radio
            inicio={<Icone nome={soma ? 'branch' : 'x'} tamanho={16} />}
            rotulo={soma ? 'Usar a soma das subtarefas' : 'Sem estimativa'}
            extra={soma ? <span className="op-n">{soma}</span> : undefined}
            aoPressionar={() => {
              aoMudar({ tempo: undefined });
              fechar?.();
            }}
          />
        </Grupo>
      )}
    </>
  );
}

/** Título que cresce com o texto; Enter confirma. `modelo`: numa vez de tarefa que repete, o título da série
(com as variáveis, ex. "{Mês}"), que é o que se edita. */
function Titulo({
  valor,
  modelo = valor,
  aoMudar,
}: {
  valor: string;
  modelo?: string;
  aoMudar: (v: string) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [v, setV] = useState(valor);
  useEffect(() => setV(valor), [valor]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el) {
      el.style.height = '0';
      el.style.height = `${el.scrollHeight}px`;
    }
  }, [v]);
  const salvar = () => {
    const x = v.trim();
    if (x && x !== modelo) aoMudar(x);
    else setV(valor);
  };
  return (
    <textarea
      ref={ref}
      className="dt-titulo"
      rows={1}
      value={v}
      onFocus={() => setV(modelo)}
      aria-label="Título da tarefa"
      onChange={(e) => setV(e.target.value.replace(/\n/g, ''))}
      onBlur={salvar}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          (e.target as HTMLTextAreaElement).blur();
        }
        if (e.key === 'Escape') {
          setV(valor);
          e.stopPropagation();
          (e.target as HTMLTextAreaElement).blur();
        }
      }}
    />
  );
}

/** "1 de 3" ao lado da subtarefa que tem as suas próprias. */
function ContagemSub({ t }: { t: Tarefa }) {
  const p = progDe(t);
  return p ? (
    <span className="dt-sub-n">
      {p.feitas} de {p.total}
    </span>
  ) : null;
}

function NovaSub({ aoCriar }: { aoCriar: (t: string) => void }) {
  const [v, setV] = useState('');
  return (
    <label className="dt-nova">
      <Icone nome="plus" tamanho={16} />
      <input
        value={v}
        placeholder="Adicionar subtarefa"
        aria-label="Adicionar subtarefa"
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && v.trim()) {
            aoCriar(v.trim());
            setV('');
          }
          if (e.key === 'Escape' && v) {
            setV('');
            e.stopPropagation();
          }
        }}
      />
    </label>
  );
}

/* ------------------------------------------------------------------ peças */
export type Ops = ReactNode | ((fechar: () => void) => ReactNode);
export type IdProp =
  | 'status'
  | 'prio'
  | 'area'
  | 'objetivo'
  | 'plano'
  | 'prazo'
  | 'tempo'
  | 'alvo'
  | 'repete'
  | 'lembrete';
/** Uma propriedade, desenhada como bloco. `fixo`: motivo de não se editar aqui.
`herdado`: de onde vem o valor mostrado, quando a tarefa não tem um próprio. */
const HERDADO = { mae: 'Herdada da tarefa-mãe', subs: 'Soma das subtarefas' };
export interface D {
  id: IdProp;
  icone: NomeIconeApp;
  rotulo: string;
  vazio: boolean;
  valor: ReactNode;
  texto: string;
  fixo?: string;
  herdado?: 'mae' | 'subs';
  ops?: Ops;
  largura?: number;
  /** Abre uma janela grande no lugar do painel (configuração com várias partes, como Repetir). */
  janela?: (fechar: () => void, celular: boolean) => ReactNode;
}
type Ctx = { celular: boolean };

/** Gatilho de uma propriedade (bloco ou botão "+"). */
const Gat = forwardRef<
  HTMLButtonElement,
  {
    classe: string;
    rotulo: string;
    vazio?: boolean;
    aoPressionar?: () => void;
    children: ReactNode;
    titulo?: string;
  }
>(function Gat({ classe, rotulo, vazio, aoPressionar, children, titulo, ...r }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      className={classe}
      data-vazio={vazio ? '' : undefined}
      aria-label={rotulo}
      title={titulo}
      onClick={aoPressionar}
      {...r}
    >
      {children}
    </button>
  );
});

/** Valor que não se edita aqui: cadeado com o motivo na dica. */
function Travado({
  motivo,
  classe,
  children,
}: {
  motivo: string;
  classe: string;
  children: ReactNode;
}) {
  return (
    <span className={`${classe} trav`}>
      {children}
      <Dica texto={motivo}>
        <span className="trav-ic" tabIndex={0} role="img" aria-label="Não editável aqui">
          <Icone nome="lock" tamanho={12} />
        </span>
      </Dica>
    </span>
  );
}

/** Uma propriedade: abre as opções, ou fica travada. */
function Campo({
  d,
  c,
  classe,
  children,
  alinhar = 'direita',
}: {
  d: D;
  c: Ctx;
  classe: string;
  children: ReactNode;
  alinhar?: 'direita' | 'esquerda';
}) {
  if (d.fixo)
    return (
      <Travado motivo={d.fixo} classe={classe}>
        {children}
      </Travado>
    );
  const rotulo = `${d.rotulo}: ${d.vazio ? 'vazio' : d.texto}${d.herdado ? `, ${HERDADO[d.herdado].toLowerCase()}` : ''}`;
  if (d.janela)
    return (
      <ComJanela
        gatilho={
          <Gat classe={classe} rotulo={rotulo} vazio={d.vazio}>
            {children}
          </Gat>
        }
        janela={(fechar) => d.janela!(fechar, c.celular)}
      />
    );
  return (
    <Painel
      rotulo={d.rotulo}
      titulo={c.celular ? d.rotulo : undefined}
      folha={c.celular}
      alinhar={alinhar}
      largura={d.largura ?? 280}
      gatilho={
        <Gat
          classe={classe}
          rotulo={rotulo}
          vazio={d.vazio}
          titulo={d.herdado && HERDADO[d.herdado]}
        >
          {children}
        </Gat>
      }
    >
      {d.ops}
    </Painel>
  );
}

/** Valor que vem da tarefa-mãe ou das subtarefas: com um ramo pequeno. */
function Mostrar({ d, n }: { d: D; c: Ctx; n?: ReactNode }) {
  const x = n ?? d.valor;
  if (!d.herdado) return <>{x}</>;
  return (
    <span className="hd">
      {x}
      <Icone nome="branch" tamanho={12} className="hd-ic" />
    </span>
  );
}

interface DoObjetivo {
  /** O objetivo de que ela faz parte. */ objetivo?: ObjetivoDaTarefa;
  verObjetivo?: (o: ObjetivoDaTarefa) => void;
}
/** O objetivo da tarefa, com a área dele. Tocar leva até ele. */
function BlocoObjetivo({
  objetivo: o,
  verObjetivo,
}: Required<Pick<DoObjetivo, 'objetivo'>> & DoObjetivo) {
  const dentro = (
    <>
      <span className="db-rot">
        <Ic nome="alvo" tamanho={13} />
        Objetivo
      </span>
      <span className="db-val">
        <IcArea a={areaPorId(o.area) ?? SEM_AREA} />
        <span className="dp-quebra">{o.titulo}</span>
      </span>
    </>
  );
  return verObjetivo ? (
    <button
      type="button"
      className="db-bloco db-objetivo"
      title="Ver em Objetivos"
      aria-label={`Objetivo: ${o.titulo}. Ver em Objetivos`}
      onClick={() => verObjetivo(o)}
    >
      {dentro}
    </button>
  ) : (
    <div className="db-bloco db-objetivo" data-parado="">
      {dentro}
    </div>
  );
}

/** Blocos: propriedades agrupadas pelo que respondem (agora · quando · onde), em blocos tocáveis. */
function EstiloBlocos({
  por,
  alvo,
  c,
  t,
  mudar,
  objetivo,
  verObjetivo,
}: {
  por: Record<IdProp, D>;
  alvo: D;
  c: Ctx;
  t: Tarefa;
  mudar: (campo: Partial<Tarefa>) => void;
} & DoObjetivo) {
  const praMim = useContext(ComPraMim);
  const grupos: [string, D[]][] = [
    ['Agora', [por.status, por.prio]],
    [
      'Quando',
      [por.plano, por.prazo, por.repete, por.lembrete, por.tempo, ...(alvo.vazio ? [] : [alvo])],
    ],
    ['Onde', COM_OBJETIVOS ? [por.area, por.objetivo] : [por.area]],
  ];
  return (
    <div className="db">
      {grupos.map(([nome, ds]) => (
        <section key={nome} className="db-grupo" aria-label={nome}>
          <div className="db-cab">
            <h4 className="db-tit">{nome}</h4>
            {nome === 'Quando' && alvo.vazio && (
              <Campo d={alvo} c={c} classe="db-mais">
                <Icone nome="plus" tamanho={12} />
                Ideal até
              </Campo>
            )}
          </div>
          <div className="db-grade">
            {ds.map((d) => (
              <Campo key={d.id} d={d} c={c} classe="db-bloco" alinhar="esquerda">
                <span className="db-rot">
                  <Ic nome={d.icone} tamanho={13} />
                  {d.rotulo}
                </span>
                <span className="db-val">
                  {d.vazio ? (
                    <span className="db-def">{d.fixo ? 'Nenhum' : 'Definir'}</span>
                  ) : (
                    <Mostrar d={d} c={c} />
                  )}
                </span>
              </Campo>
            ))}
            {nome === 'Onde' && objetivo && (
              <BlocoObjetivo objetivo={objetivo} verObjetivo={verObjetivo} />
            )}
            {nome === 'Onde' && praMim && (
              <button
                type="button"
                className="db-bloco dt-pramim"
                aria-pressed={!!t.lazer}
                aria-label="Pra mim"
                title={t.lazer ? 'Tirar de Pra mim' : 'Mostrar em Pra mim, em Tempo livre'}
                onClick={() => mudar({ lazer: !t.lazer })}
              >
                <span className="db-rot">
                  <Icone nome="heart" tamanho={13} />
                  Pra mim
                </span>
                <span className="db-val">
                  {t.lazer ? 'Sim' : <span className="db-def">Não</span>}
                </span>
              </button>
            )}
          </div>
        </section>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ notas com modelo */
const TIPOS: { tipo: TipoNota; rotulo: string; icone: NomeIcone; dica: string }[] = [
  { tipo: 'nota', rotulo: 'Nota', icone: 'note', dica: 'Escrever uma nota…' },
  { tipo: 'lembrete', rotulo: 'Lembrete', icone: 'bell', dica: 'Do que lembrar…' },
  { tipo: 'ideia', rotulo: 'Ideia', icone: 'flask', dica: 'Uma ideia…' },
  { tipo: 'duvida', rotulo: 'Dúvida', icone: 'info', dica: 'O que falta saber…' },
  { tipo: 'link', rotulo: 'Link', icone: 'ext', dica: 'Cole um link e diga do que se trata…' },
];
const tipoDe = (t: TipoNota) => TIPOS.find((x) => x.tipo === t)!;

function BlocoNota({
  n,
  focar,
  mudar,
  remover,
}: {
  n: Nota;
  focar: boolean;
  mudar: (x: Partial<Nota>) => void;
  remover: () => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [v, setV] = useState(n.texto);
  useEffect(() => setV(n.texto), [n.texto]);
  useEffect(() => {
    if (focar) ref.current?.focus({ preventScroll: true });
  }, [focar]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el) {
      el.style.height = '0';
      el.style.height = `${el.scrollHeight}px`;
    }
  }, [v]);
  const tp = tipoDe(n.tipo);
  return (
    <div className="nt" data-tipo={n.tipo}>
      <Menu
        gatilho={
          <BotaoIcone
            icone={tp.icone}
            rotulo={`${tp.rotulo}: mudar tipo ou remover`}
            tamanhoIcone={15}
            className="nt-ic"
          />
        }
        alinhar="esquerda"
        itens={[
          ...TIPOS.map((x) => ({
            rotulo: x.rotulo,
            icone: x.icone,
            aoPressionar: () => mudar({ tipo: x.tipo }),
          })),
          { rotulo: 'Remover', icone: 'trash' as NomeIcone, perigo: true, aoPressionar: remover },
        ]}
      />
      <div className="nt-corpo">
        {n.tipo !== 'nota' && <span className="nt-tipo">{tp.rotulo}</span>}
        <textarea
          ref={ref}
          rows={1}
          className="nt-txt"
          value={v}
          placeholder={tp.dica}
          aria-label={tp.rotulo}
          onChange={(e) => setV(e.target.value)}
          onBlur={() => {
            if (!v.trim()) remover();
            else if (v !== n.texto) mudar({ texto: v });
          }}
        />
      </div>
    </div>
  );
}

function Notas({ notas, aoMudar }: { notas: Nota[]; aoMudar: (n: Nota[]) => void }) {
  const [foco, setFoco] = useState<string | null>(null);
  const add = (tipo: TipoNota) => {
    const id = uuidv7();
    aoMudar([...notas, { id, tipo, texto: '' }]);
    setFoco(id);
  };
  return (
    <div className="nts">
      {notas.map((n) => (
        <BlocoNota
          key={n.id}
          n={n}
          focar={foco === n.id}
          mudar={(x) => aoMudar(notas.map((y) => (y.id === n.id ? { ...y, ...x } : y)))}
          remover={() => aoMudar(notas.filter((y) => y.id !== n.id))}
        />
      ))}
      <div className="nts-add" role="group" aria-label="Adicionar nota">
        {TIPOS.map((x) => (
          <button
            key={x.tipo}
            type="button"
            className="nts-tipo"
            data-tipo={x.tipo}
            onClick={() => add(x.tipo)}
          >
            <Icone nome={x.icone} tamanho={14} />
            {x.rotulo}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ conteúdo do detalhe */
/** Propriedades de uma tarefa (status, prioridade, quando, onde) com as opções de cada uma. Usado no detalhe e,
sobre um rascunho, na criação rápida. */
export function useProps(
  t: Tarefa,
  mae: Tarefa | undefined,
  tarefas: Tarefa[],
  m: (campo: Partial<Tarefa>) => void,
) {
  const { modo, tema } = useGeg();
  const tons = useTons();
  const sup = tema.cores.superficie;
  const area = areaPorId(t.area) ?? SEM_AREA;
  const ta = tonsDaArea(area.cor, modo, sup);
  const s = statusDe(t);
  const temFilhos = !!t.filhos?.length;
  const prog = progDe(t);
  const objetivos = [
    ...new Map(
      tarefas
        .filter((x) => x.objetivo)
        .map((x) => [x.objetivo!, { titulo: x.objetivo!, area: areaPorId(x.area) ?? SEM_AREA }]),
    ).values(),
  ];
  const objetivo = t.objetivo ?? mae?.objetivo;
  const objArea = objetivos.find((o) => o.titulo === objetivo)?.area ?? area;
  const rapida = ehRapida(t);
  const tempo = rotuloTempoDe(t);
  const soma = temFilhos ? rotuloTempoDe({ filhos: t.filhos }) : '';
  const prio = t.prio ?? mae?.prio ?? null;
  const prazo = t.prazo ?? mae?.prazo;
  const rotStatus = STATUS.find((x) => x.v === s)!.rotulo;

  const ds: D[] = [
    {
      id: 'status',
      icone: 'check',
      rotulo: 'Status',
      vazio: false,
      valor: <Pilula s={s} />,
      texto: rotStatus,
      fixo: temFilhos
        ? `Vem das subtarefas: ${prog!.feitas} de ${prog!.total} concluídas. Muda sozinho conforme elas avançam.`
        : undefined,
      ops: (f) => (
        <Grupo>
          {STATUS.map((x) => (
            <Op
              key={x.v}
              radio
              tom={tons.status(x.v)}
              inicio={<Glifo s={x.v} />}
              rotulo={x.rotulo}
              marcado={s === x.v}
              aoPressionar={() => {
                m({ status: x.v, ...(pendente(x.v) ? { fechada: undefined } : { fechada: 0 }) });
                f();
              }}
            />
          ))}
        </Grupo>
      ),
    },
    {
      id: 'prio',
      icone: 'flame',
      rotulo: 'Prioridade',
      vazio: prio == null,
      herdado: t.prio == null && prio != null ? 'mae' : undefined,
      valor: prio != null && <IndicadorPrio p={prio} estilo="pilula" />,
      texto: prio != null ? `${prio} ${NIVEIS[prio].rotulo}` : '',
      ops: (f) => (
        <Grupo>
          {[...NIVEIS.map((n) => n.p as Prioridade), null].map((p) => (
            <Op
              key={String(p)}
              radio
              tom={p == null ? undefined : tonsPrio(p, modo, sup).suave}
              inicio={<IndicadorPrio p={p ?? mae?.prio ?? null} />}
              rotulo={
                p != null ? NIVEIS[p].rotulo : mae?.prio == null ? 'Sem prioridade' : IGUAL_A_MAE
              }
              marcado={t.prio === p}
              aoPressionar={() => {
                m({ prio: p });
                f();
              }}
            />
          ))}
        </Grupo>
      ),
    },
    {
      id: 'plano',
      icone: 'sun',
      rotulo: 'Planejada',
      vazio: !t.plano,
      texto: t.plano ? ('dia' in t.plano ? rotuloPrazo(t.plano.dia) : rotuloPlano(t.plano)!) : '',
      valor:
        t.plano &&
        ('dia' in t.plano ? <Dia d={t.plano.dia} /> : <span>{rotuloPlano(t.plano)}</span>),
      ops: (f) => (
        <>
          <Grupo>
            <Op
              radio
              inicio={<Icone nome="sun" tamanho={16} />}
              rotulo="Hoje"
              extra={<span className="op-n">{dataCurta(0)}</span>}
              marcado={!!t.plano && 'dia' in t.plano && t.plano.dia === 0}
              aoPressionar={() => {
                m({ plano: { dia: 0 } });
                f();
              }}
            />
            <Op
              radio
              inicio={<Icone nome="chev" tamanho={16} />}
              rotulo="Amanhã"
              extra={<span className="op-n">{dataCurta(1)}</span>}
              marcado={!!t.plano && 'dia' in t.plano && t.plano.dia === 1}
              aoPressionar={() => {
                m({ plano: { dia: 1 } });
                f();
              }}
            />
          </Grupo>
          <Grupo titulo="Sem dia definido">
            <Op
              radio
              inicio={<Icone nome="box" tamanho={16} />}
              rotulo="Esta semana"
              extra={<span className="op-n">até sáb, 19</span>}
              marcado={!!t.plano && 'semana' in t.plano && t.plano.semana === 0}
              aoPressionar={() => {
                m({ plano: { semana: 0 } });
                f();
              }}
            />
            <Op
              radio
              inicio={<Icone nome="box" tamanho={16} />}
              rotulo="Próxima semana"
              extra={<span className="op-n">20–26 dez</span>}
              marcado={!!t.plano && 'semana' in t.plano && t.plano.semana === 1}
              aoPressionar={() => {
                m({ plano: { semana: 1 } });
                f();
              }}
            />
          </Grupo>
          <Grupo titulo="Outro dia">
            <CampoData
              valor={t.plano && 'dia' in t.plano ? iso(t.plano.dia) : null}
              aoEscolher={(d) => {
                m({ plano: { dia: deIso(d) } });
                f();
              }}
            />
          </Grupo>
          {t.plano && (
            <Grupo>
              <Op
                radio
                inicio={<Icone nome="x" tamanho={16} />}
                rotulo="Sem plano"
                aoPressionar={() => {
                  m({ plano: undefined });
                  f();
                }}
              />
            </Grupo>
          )}
        </>
      ),
    },
    {
      id: 'prazo',
      icone: 'cal',
      rotulo: 'Prazo',
      vazio: prazo == null,
      herdado: t.prazo == null && prazo != null ? 'mae' : undefined,
      valor: prazo != null && <Dia d={prazo} tom />,
      texto: prazo != null ? rotuloPrazo(prazo) : '',
      ops: (f) => (
        <OpsDia
          valor={t.prazo}
          fechar={f}
          rotuloSem="Sem prazo"
          aoMudar={(d) => m({ prazo: d })}
          atalhos={[
            { r: 'Hoje', d: 0, i: 'sun' },
            { r: 'Amanhã', d: 1, i: 'chev' },
            { r: 'Sexta', d: ateDiaDaSemana(5), i: 'cal' },
            { r: 'Em uma semana', d: 7, i: 'cal' },
          ]}
        />
      ),
    },
    {
      id: 'tempo',
      icone: 'timer',
      rotulo: 'Tempo',
      largura: 344,
      vazio: !t.rapida && !tempo,
      herdado: !t.tempo && tempo ? 'subs' : undefined,
      texto: [rapida && 'Rápida', tempo].filter(Boolean).join(', '),
      valor: (
        <span className="dp-tempo">
          {tempo && <span>{tempo}</span>}
          {rapida && <span className="dp-rapida">Rápida</span>}
        </span>
      ),
      ops: (f) => (
        <OpsTempo tempo={t.tempo} soma={soma} rapida={!!t.rapida} aoMudar={m} fechar={f} />
      ),
    },
    {
      id: 'area',
      icone: 'tag',
      rotulo: 'Área',
      vazio: !t.area,
      texto: area.nome,
      valor: (
        <>
          <IcArea a={area} />
          <span style={{ color: ta.texto }}>{area.nome}</span>
        </>
      ),
      fixo: mae
        ? 'Subtarefas ficam na área da tarefa-mãe. Para trocar, mude a área dela.'
        : undefined,
      ops: (f) => (
        <>
          <Grupo>
            {AREAS.map((a) => (
              <Op
                key={a.id}
                radio
                tom={tons.area(a)}
                inicio={<IcArea a={a} />}
                rotulo={a.nome}
                marcado={t.area === a.id}
                aoPressionar={() => {
                  m({ area: a.id });
                  f();
                }}
              />
            ))}
          </Grupo>
          <Grupo>
            <Op
              radio
              inicio={<span className="ic-vazio" />}
              rotulo="Sem área"
              marcado={!t.area}
              aoPressionar={() => {
                m({ area: '' });
                f();
              }}
            />
          </Grupo>
        </>
      ),
    },
    {
      id: 'objetivo',
      icone: 'star',
      rotulo: 'Objetivo do mês',
      vazio: !objetivo,
      texto: objetivo ?? '',
      largura: 300,
      valor: (
        <>
          <IcArea a={objArea} circulo />
          <span className="dp-quebra">{objetivo}</span>
        </>
      ),
      fixo: mae
        ? 'O objetivo vem da tarefa-mãe: a subtarefa conta para o mesmo objetivo.'
        : undefined,
      ops: (f) => (
        <>
          <Grupo>
            {objetivos.map((o) => (
              <Op
                key={o.titulo}
                radio
                tom={tons.area(o.area)}
                inicio={<IcArea a={o.area} circulo />}
                rotulo={o.titulo}
                marcado={objetivo === o.titulo}
                aoPressionar={() => {
                  m({ objetivo: o.titulo });
                  f();
                }}
              />
            ))}
          </Grupo>
          <Grupo>
            <Op
              radio
              inicio={<span className="ic-vazio" />}
              rotulo="Sem objetivo"
              marcado={!objetivo}
              aoPressionar={() => {
                m({ objetivo: undefined });
                f();
              }}
            />
          </Grupo>
        </>
      ),
    },
  ];
  const regra = t.repete;
  const atrasadas = t.vez
    ? tarefas.filter(
        (x) => x.vez?.serie === t.vez!.serie && x.status === 'todo' && x.vez.dia < hojeIso(),
      ).length
    : 0;
  const dataPadrao = t.prazo ?? (t.plano && 'dia' in t.plano ? t.plano.dia : 0);
  ds.push({
    id: 'repete',
    icone: 'repetir',
    rotulo: 'Repetir',
    largura: 344,
    vazio: !regra,
    valor: regra && <span>{resumoRegra(regra)}</span>,
    texto: regra ? rotuloRegra(regra) : '',
    fixo: temFilhos
      ? 'Tarefa com subtarefas não repete.'
      : mae
        ? 'Subtarefa não repete; a repetição é da tarefa.'
        : undefined,
    janela: (fechar, celular) => (
      <EditorRepetir
        regra={regra}
        registros={t.registros ?? []}
        titulo={t.vez?.modelo ?? t.titulo}
        inicio={diaAbs(dataPadrao)}
        papelPadrao={t.prazo == null && t.plano ? 'planned' : 'deadline'}
        atrasadas={atrasadas}
        celular={celular}
        aoFechar={fechar}
        aoRemover={() => {
          m({ repete: undefined });
          fechar();
        }}
        aoSalvar={(r, titulo) => {
          m({
            repete: r,
            ...(titulo !== (t.vez?.modelo ?? t.titulo) ? { titulo } : {}),
            ...(t.vez ? {} : { prazo: undefined, plano: undefined }),
          });
          fechar();
        }}
      />
    ),
  });
  ds.push({
    id: 'lembrete',
    icone: 'bell',
    rotulo: 'Lembrete',
    largura: 368,
    vazio: !t.lembrete,
    valor: t.lembrete && <span>{resumoLembrete(t)}</span>,
    texto: t.lembrete ? resumoLembrete(t) : '',
    ops: <OpsLembrete t={t} aoMudar={(lembrete) => m({ lembrete })} />,
  });
  if (t.vez) {
    // Vez de uma tarefa que repete: a data vem da regra; status só pendente, feita ou pulada.
    const motivo = `A data vem da repetição (${resumoRegra(t.repete!)}). Para mudar, edite Repetir.`;
    for (const d of ds)
      if (d.id === 'plano' || d.id === 'prazo') {
        d.fixo = motivo;
        d.herdado = undefined;
      }
    const st = ds.find((d) => d.id === 'status')!;
    st.valor = <Pilula s={s} vez />;
    st.texto = rotuloVez(s);
    st.ops = (f) => (
      <Grupo>
        {STATUS_VEZ.map((x) => (
          <Op
            key={x.v}
            radio
            tom={tons.status(x.v)}
            inicio={<Glifo s={x.v} />}
            rotulo={x.rotulo}
            marcado={s === x.v}
            aoPressionar={() => {
              m({ status: x.v, ...(pendente(x.v) ? { fechada: undefined } : { fechada: 0 }) });
              f();
            }}
          />
        ))}
      </Grupo>
    );
  }
  const por = Object.fromEntries(ds.map((d) => [d.id, d])) as Record<IdProp, D>;
  const alvo: D = {
    id: 'alvo',
    icone: 'ruler',
    rotulo: 'Ideal até',
    vazio: t.alvo == null,
    valor: t.alvo != null && <Dia d={t.alvo} />,
    texto: t.alvo != null ? rotuloPrazo(t.alvo) : '',
    ops: (f) => (
      <>
        <p className="grp-nota grp-nota--topo">
          Quando você gostaria de terminar. Diferente do prazo, não fica atrasada.
        </p>
        <OpsDia
          valor={t.alvo}
          fechar={f}
          rotuloSem="Sem data ideal"
          aoMudar={(d) => m({ alvo: d })}
          atalhos={[
            { r: 'Fim desta semana', d: ateFimDaSemana(), i: 'cal' },
            { r: 'Fim do mês', d: ateFimDoMes(), i: 'cal' },
          ]}
        />
      </>
    ),
  };
  return { por, alvo, area, ta, prog, temFilhos };
}

export function Detalhe({
  t,
  mae,
  tarefas,
  acoes,
  abrir,
  fechar,
  celular,
  forma,
  cor,
  objetivo,
  verObjetivo,
}: {
  t: Tarefa;
  mae?: Tarefa;
  tarefas: Tarefa[];
  acoes: Acoes;
  abrir: (id: string) => void;
  fechar: () => void;
  celular: boolean;
  forma: string;
  cor: string;
} & DoObjetivo) {
  const m = (campo: Partial<Tarefa>) => acoes.mudar(t.id, campo);
  const c: Ctx = { celular };
  const { por, alvo, area, ta, prog, temFilhos } = useProps(t, mae, tarefas, m);
  const notas =
    t.notas ??
    (t.descricao ? [{ id: `${t.id}-d`, tipo: 'nota' as TipoNota, texto: t.descricao }] : []);
  const fechavel = forma !== 'pagina';
  const prioMae = t.prio ?? mae?.prio ?? null;

  return (
    <div
      className="dt"
      data-cor={cor}
      style={
        {
          '--dt-tom': ta.suave,
          '--ln-forte': area.id ? ta.forte : undefined,
        } as CSSProperties
      }
    >
      <div className="dt-barra">
        {mae ? (
          <button type="button" className="dt-mae" onClick={() => abrir(mae.id)} title={mae.titulo}>
            <Icone nome="chev" tamanho={14} />
            <span>{mae.titulo}</span>
          </button>
        ) : (
          <span className="dt-local">
            <IcArea a={area} circulo={!!t.objetivo} />
            <span className="dt-local-txt">
              {area.nome}
              {t.objetivo && ` · ${t.objetivo}`}
            </span>
          </span>
        )}
        <span className="dt-acoes">
          <Menu
            gatilho={<BotaoIcone icone="more" rotulo="Mais ações" tamanhoIcone={18} />}
            itens={[
              {
                rotulo: 'Excluir tarefa',
                icone: 'trash',
                perigo: true,
                aoPressionar: () => {
                  acoes.excluir(t.id);
                  fechar();
                },
              },
            ]}
          />
          {fechavel && (
            <BotaoIcone icone="x" rotulo="Fechar detalhe" tamanhoIcone={18} aoPressionar={fechar} />
          )}
        </span>
      </div>

      <Titulo valor={t.titulo} modelo={t.vez?.modelo} aoMudar={(titulo) => m({ titulo })} />

      <div className="dt-props-box">
        <EstiloBlocos
          por={por}
          alvo={alvo}
          c={c}
          t={t}
          mudar={m}
          objetivo={objetivo}
          verObjetivo={verObjetivo}
        />
      </div>

      {!t.repete && (
        <section className="dt-sec dt-sec--subs" aria-label="Subtarefas">
          <h3 className="dt-sec-tit">
            Subtarefas
            {prog && (
              <>
                <span className="dt-sec-n">
                  {prog.feitas} de {prog.total}
                </span>
                <IndicadorProg
                  p={prog}
                  v="fina"
                  num="nenhum"
                  cor="area"
                  titulo={t.titulo}
                  tons={ta}
                />
              </>
            )}
          </h3>
          {temFilhos && (
            <ul className="dt-subs">
              {filhosDe(maeDe(t, mae)).map((f) => (
                <li
                  key={f.id}
                  className="dt-sub"
                  data-s={statusDe(f)}
                  {...arrastavel(f.id, f.prio ?? prioMae, celular, (vizinha) =>
                    acoes.mover(f.id, { vizinha }),
                  )}
                >
                  {f.filhos?.length ? (
                    <StatusDerivado s={statusDe(f)} titulo={f.titulo} estilo="compacto" />
                  ) : (
                    <SeletorStatus
                      estilo="compacto"
                      valor={f.status}
                      titulo={f.titulo}
                      aoMudar={(x: Status) =>
                        acoes.mudar(f.id, {
                          status: x,
                          ...(pendente(x) ? { fechada: undefined } : { fechada: 0 }),
                        })
                      }
                    />
                  )}
                  <button type="button" className="dt-sub-tit" onClick={() => abrir(f.id)}>
                    {f.titulo}
                  </button>
                  <ContagemSub t={f} />
                  {(f.prio ?? prioMae) != null && <IndicadorPrio p={f.prio ?? prioMae} />}
                  <Icone nome="chev" tamanho={14} className="dt-sub-ir" />
                </li>
              ))}
            </ul>
          )}
          <NovaSub aoCriar={(titulo) => acoes.addSub(t.id, titulo)} />
        </section>
      )}

      <section className="dt-sec dt-sec--notas" aria-label="Notas">
        <h3 className="dt-sec-tit">Notas</h3>
        <Notas notas={notas} aoMudar={(n) => m({ notas: n, descricao: undefined })} />
      </section>

      <p className="dt-rodape">
        Criada {t.criada ? `há ${t.criada} dias` : 'hoje'} · {dataCurta(-(t.criada ?? 0))}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ recipientes */
/** Painel ao lado: dentro da tela, a lista encolhe. Janela central e tela cheia: por cima, na moldura. */
export function RecipienteDetalhe({
  forma,
  aberto,
  fechar,
  rotulo,
  ancora,
  voltar = 'Tarefas',
  children,
}: {
  forma: FormaDetalhe | FormaDetalheCel;
  aberto: boolean;
  fechar: () => void;
  rotulo: string;
  ancora: HTMLElement | null;
  /** De onde o detalhe foi aberto (rótulo do voltar, no celular). */
  voltar?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (aberto) ref.current?.focus({ preventScroll: true });
  }, [aberto, rotulo, ancora]);
  useEffect(() => (aberto ? observarDicas(ref.current) : undefined), [aberto, ancora]);
  if (!aberto) return null;
  const tecla = (e: KE) => {
    if (e.key === 'Escape') {
      // Com um menu do DS aberto, o Esc é dele: fecha só o menu.
      if (ref.current?.querySelector('.geg-menu')) return;
      e.stopPropagation();
      fechar();
    }
  };
  const caixa = (
    <div
      ref={ref}
      tabIndex={-1}
      role={forma === 'lateral' ? 'region' : 'dialog'}
      aria-modal={forma === 'lateral' ? undefined : true}
      aria-label={`Detalhe: ${rotulo}`}
      className={`dtc dtc--${forma}`}
      onKeyDown={tecla}
    >
      {forma === 'pagina' && (
        <div className="dtc-topo dtc-topo--pagina">
          <button type="button" className="dtc-voltar" onClick={fechar}>
            <Icone nome="chev" tamanho={18} />
            {voltar}
          </button>
        </div>
      )}
      <div className="dtc-corpo">{children}</div>
    </div>
  );
  if (forma === 'lateral') return caixa;
  if (!ancora) return null;
  return createPortal(
    <>
      {forma === 'dialogo' && (
        <div className="dtc-veu dtc-veu--dialogo" aria-hidden="true" onMouseDown={fechar} />
      )}
      {caixa}
    </>,
    ancora,
  );
}
