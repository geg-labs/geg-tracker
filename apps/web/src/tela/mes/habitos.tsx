/* Hábitos: um toque marca hoje, a régua mostra o mês e abrir o hábito traz o calendário e a sequência.
Hábitos dos objetivos e hábitos soltos na mesma lista; o que se marca aqui aparece no Mês. */
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import { createPortal } from 'react-dom';
import { Abas, Botao, BotaoIcone, Icone, Menu } from '@geg-labs/react';
import { IcArea, Op, Painel } from '../controles';
import { IconeDeArea, ICONES_DE_AREA } from '../icones';
import { janelaMes } from './ritmo';
import { HOJE } from '../visoes';
import { nomeDia } from './agenda';
import { OpsLembreteHabito, resumoHabito } from '../lembrete';
import { Criador, Restam } from './criador';
import {
  comLog,
  girarDia,
  marcarDia,
  metaDia,
  noDiaD,
  pularDia,
  type Item,
  type Obj,
} from './dados';
import { detalhe, esperado, fmt, pct, ritmoQueFalta, unidade } from './contas';
import { ANO, ANTES, diasDoMes, MESES, noMes, sequencia, textoSeq } from './historico';
import { Ano } from './ano';
import type { Anos } from './anual';
import type { Plano } from './agenda';
import type { Notas } from './impacto';
import type { FormaMedida } from './medida';
import {
  Andamento,
  AnelItem,
  areaDe,
  Calendario,
  Campo,
  Chev,
  Gat,
  iconeDe,
  LinhaAbas,
  rotuloAba,
  SeletorArea,
  useTom,
} from './pecas';
import { TopoPeriodo } from './periodo';
import { Dia, ReguaDias } from './registrar';
import type { Ligar } from './revisao';
import './habitos.css';

type Troca<T> = Dispatch<SetStateAction<T>>;
/** O que as três telas leem e mudam. No app, cada mudança é salva na conta; nas demonstrações, é estado local. */
export interface Dados {
  objs: Obj[];
  setObjs: Troca<Obj[]>;
  /** Hábitos fora dos objetivos do mês. */ soltos: Item[];
  setSoltos: Troca<Item[]>;
  /** O rascunho do mês seguinte. */ jan: Obj[];
  setJan: Troca<Obj[]>;
  anos: Anos;
  setAnos: Troca<Anos>;
  /** Dias agendados; no mês seguinte, dias da semana. `null`: nada agendado. */ plano: Plano | null;
  setPlano: (p: Plano | null) => void;
  planoJan: Plano | null;
  setPlanoJan: (p: Plano | null) => void;
  /** Como foi cada área, mês a mês. */ notas: Notas;
  setNotas: (n: Notas) => void;
  /** Objetivos que não seguem para o mês seguinte, e se ele já foi decidido. */ fora: string[];
  setFora: (ids: string[]) => void;
  decidido: boolean;
  setDecidido: (x: boolean) => void;
  /** Tirar um hábito de vez: arquivado, ele guarda os registros e pode voltar. */ arquivados: Item[];
  tirar: (i: Item, como: 'arquivar' | 'excluir') => void;
  voltar: (i: Item) => void;
}
export interface Hab {
  i: Item;
  o: Obj | null;
  area: string;
}
export const habitosDe = (d: Pick<Dados, 'objs' | 'soltos'>): Hab[] => [
  ...d.objs.flatMap((o) =>
    o.itens.filter((i) => i.tipo === 'habito').map((i) => ({ i, o, area: o.area })),
  ),
  ...d.soltos.map((i) => ({ i, o: null, area: i.area ?? '' })),
];

function Fatos({ i, mes, verAno }: { i: Item; mes: number; verAno: () => void }) {
  const s = sequencia(i),
    d = detalhe(i),
    pulos = i.pulos?.length ?? 0,
    un = i.unidade ?? '';
  const dias = new Set(i.log.filter(([, q]) => q > 0).map(([x]) => x)),
    maior = [...dias].reduce((m, x) => (noDiaD(i, x) > noDiaD(i, m) ? x : m), [...dias][0] ?? 0);
  const linhas: [string, string][] = i.livre
    ? [
        [
          'Total',
          i.compromisso
            ? `${fmt(i.feito)} de ${fmt(i.compromisso)} ${un}`
            : `${fmt(i.feito)} ${un}`,
        ],
        ['Dias com registro', String(dias.size)],
        ...(dias.size
          ? ([
              ['Média por dia', `${fmt(Math.round(i.feito / dias.size))} ${un}`],
              ['Maior dia', `${fmt(noDiaD(i, maior))} no dia ${maior}`],
            ] as [string, string][])
          : []),
      ]
    : [
        ...(mes
          ? []
          : ([
              ['Sequência', textoSeq(s.atual, s.un)],
              ['Melhor', textoSeq(s.melhor, s.un)],
            ] as [string, string][])),
        ['Meta', `${i.feito} de ${i.compromisso} dias`],
      ];
  if (!mes && i.compromisso && d.falta > 0)
    linhas.push(['Para cumprir', d.cabe ? ritmoQueFalta(i, i.livre) : 'não cabe mais']);
  if (pulos > 0) linhas.push(['Pulados', String(pulos)]);
  return (
    <div className="hb-fatos">
      <dl>
        {linhas.map(([a, b]) => (
          <div key={a}>
            <dt>{a}</dt>
            <dd>{b}</dd>
          </div>
        ))}
      </dl>
      <button type="button" className="nb hb-evo" onClick={verAno}>
        Ver o ano
        <Icone nome="chev" tamanho={13} />
      </button>
    </div>
  );
}

/** O dia na folha do celular; o teclado só sobe se a pessoa tocar no número. */
function FolhaDia({
  titulo,
  tom,
  fechar,
  children,
}: {
  titulo: string;
  tom: CSSProperties;
  fechar: () => void;
  children: ReactNode;
}) {
  const eu = useRef<HTMLSpanElement>(null),
    caixa = useRef<HTMLDivElement>(null);
  const [onde, setOnde] = useState<HTMLElement | null>(null);
  useEffect(() => setOnde(eu.current?.closest<HTMLElement>('.moldura') ?? null), []);
  useEffect(() => {
    if (onde) caixa.current?.focus({ preventScroll: true });
  }, [onde]);
  return (
    <span ref={eu}>
      {onde &&
        createPortal(
          <>
            <div className="folha-veu" aria-hidden="true" onClick={fechar} />
            <div
              ref={caixa}
              className="folha"
              role="dialog"
              aria-modal="true"
              aria-label={titulo}
              tabIndex={-1}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  fechar();
                }
              }}
            >
              <div className="folha-alca" aria-hidden="true" />
              <div className="folha-cab">
                <b>{titulo}</b>
                <Botao variante="fantasma" tamanho="pequeno" aoPressionar={fechar}>
                  Pronto
                </Botao>
              </div>
              <div className="folha-corpo hb-folha-dia" style={tom}>
                {children}
              </div>
            </div>
          </>,
          onde,
        )}
    </span>
  );
}

interface Linha {
  h: Hab;
  mes: number;
  celular: boolean;
  mudar: (f: (i: Item) => Item, aviso?: string) => void;
  verAno: () => void;
}
/** Hoje num toque: marca o dia ou soma um passo. */
function Hoje({ h: { i, area }, celular, mudar }: Pick<Linha, 'h' | 'mudar' | 'celular'>) {
  const tom = useTom(),
    [aberto, setAberto] = useState(false);
  const { dia } = janelaMes(),
    q = noDiaD(i, dia),
    feito = q >= metaDia(i),
    passo = i.porDia && (i.porDia.passo ?? i.porDia.meta);
  const anotar = `Anotar hoje em ${i.titulo}`,
    editor = (fechar: () => void) => <Dia i={i} d={dia} mudar={mudar} fechar={fechar} />;
  if (i.livre && celular)
    return (
      <>
        <button
          type="button"
          className="mn-ctl"
          aria-label={anotar}
          onClick={() => setAberto(true)}
        >
          <AnelItem i={i} acao />
        </button>
        {aberto && (
          <FolhaDia
            titulo={`${i.titulo} · hoje`}
            tom={tom({ area })}
            fechar={() => setAberto(false)}
          >
            {editor(() => setAberto(false))}
          </FolhaDia>
        )}
      </>
    );
  if (i.livre)
    return (
      <Painel
        rotulo={anotar}
        largura={250}
        alinhar="esquerda"
        gatilho={
          <Gat className="mn-ctl" aria-label={anotar} title="Anotar hoje">
            <AnelItem i={i} acao />
          </Gat>
        }
      >
        {(fechar) => editor(fechar)}
      </Painel>
    );
  return passo ? (
    <button
      type="button"
      className="mn-ctl"
      aria-label={`Mais ${fmt(passo)} em ${i.titulo}`}
      title={`Mais ${fmt(passo)} ${i.porDia!.un}`}
      onClick={() =>
        mudar(
          (x) =>
            comLog({ ...x, pulos: x.pulos?.filter((y) => y !== dia) }, [...x.log, [dia, passo]]),
          `${i.titulo}: ${fmt(q + passo)} de ${fmt(metaDia(i))} ${i.porDia!.un} hoje`,
        )
      }
    >
      <AnelItem i={i} acao />
    </button>
  ) : (
    <button
      type="button"
      className="mn-ctl"
      aria-pressed={feito}
      aria-label={`${i.titulo} hoje`}
      title={feito ? 'Desmarcar hoje' : 'Marcar hoje'}
      onClick={() => mudar((x) => marcarDia(x, dia))}
    >
      <AnelItem i={i} acao />
    </button>
  );
}
/** Sob o nome: o objetivo, o que foi feito hoje e a sequência. No celular, quando não cabe tudo, o objetivo dá lugar ao resto. */
function Resto({ h: { i, o, area }, mes, celular }: { h: Hab; mes: number; celular: boolean }) {
  const { dia } = janelaMes(),
    s = sequencia(i);
  const partes = mes
    ? []
    : [
        i.pulos?.includes(dia)
          ? 'pulado hoje'
          : i.livre
            ? noDiaD(i, dia)
              ? `${fmt(noDiaD(i, dia))} ${unidade(noDiaD(i, dia), i.porDia!.un)} hoje`
              : ''
            : i.porDia
              ? `${fmt(noDiaD(i, dia))} de ${fmt(i.porDia.meta)} ${i.porDia.un}`
              : '',
        s.atual > 1 && !i.livre
          ? `${textoSeq(s.atual, s.un)} ${s.un === 'dia' ? 'seguidos' : 'seguidas'}`
          : '',
      ].filter(Boolean);
  const nome = o?.titulo ?? areaDe({ area }).nome,
    some = celular && partes.length > 0 && [nome, ...partes].join(' · ').length > 34;
  return (
    <small>
      <IcArea a={areaDe({ area })} tam={12} />
      {some ? <span className="geg-oculto">{nome}</span> : <span data-o="">{nome}</span>}
      {partes.map((x, k) => (
        <span key={x}>
          {some && !k ? '' : '· '}
          {x}
        </span>
      ))}
    </small>
  );
}
/** Ex.: 9 de 20 no dia 16 de 31 → o ideal é 10,3 → "1 abaixo do ideal". */
function andar(i: Item) {
  if (i.feito >= i.compromisso) return 'meta cumprida';
  const n = Math.round(esperado(i) * i.compromisso - i.feito);
  return n > 0 ? `${fmt(n)} abaixo do ideal` : 'em dia';
}
const parteDe = (i: Item) => (i.compromisso ? Math.min(1, i.feito / i.compromisso) : 0);
/** Só o que foi feito; a meta aparece ao apontar o sinal e ao abrir o hábito. */
function Conta({ i, mes }: { i: Item; mes: number }) {
  const v = parteDe(i),
    un = i.livre ? i.unidade : 'dias';
  return (
    <span className="hb-conta">
      <span>
        {!!i.compromisso && (
          <Andamento
            v={v}
            dica={`${pct(v)} da meta de ${fmt(i.compromisso)} ${un}${mes ? '' : `, ${andar(i)}`}`}
          />
        )}
        <b key={i.feito}>{fmt(i.feito)}</b> {unidade(i.feito, un)}
      </span>
    </span>
  );
}

function EmLinha({
  h,
  mes,
  celular,
  mudar,
  verAno,
  aberto,
  abrir,
}: Linha & { aberto: boolean; abrir: () => void }) {
  const tom = useTom(),
    { i } = h,
    { dia } = janelaMes();
  const [sel, setSel] = useState<number | null>(null);
  const tocar = mes
    ? undefined
    : (d: number) => {
        if (i.porDia) setSel(sel === d ? null : d);
        else mudar((x) => girarDia(x, d));
      };
  const editor = sel != null && !mes && i.porDia && (
    <Dia i={i} d={sel} mudar={mudar} fechar={() => setSel(null)} />
  );
  return (
    <li style={tom({ area: h.area })}>
      <div
        className="mn-reg hb-lin"
        data-fechado={mes ? '' : undefined}
        onClick={(e) =>
          !(e.target as HTMLElement).closest(
            'button:not(.hb-nome), .rg-caixa, .geg-menu, .painel, .folha, .folha-veu',
          ) && abrir()
        }
      >
        {mes ? (
          <span className="mn-ctl">
            <span className="mn-ic">
              <IconeDeArea nome={iconeDe(i)} tamanho={18} estilo="contorno" />
            </span>
          </span>
        ) : (
          <Hoje h={h} celular={celular} mudar={mudar} />
        )}
        <button
          type="button"
          className="mn-nome hb-nome"
          aria-expanded={aberto}
          aria-label={`${aberto ? 'Fechar' : 'Abrir'} ${i.titulo}`}
        >
          <span className="mn-tit">
            {i.titulo}
            <Chev />
          </span>
          <Resto h={h} mes={mes} celular={celular} />
        </button>
        <span className="hb-dias">
          <ReguaDias i={i} mes={mes} mudar={celular || mes ? undefined : mudar} />
        </span>
        <Conta i={i} mes={mes} />
        {!mes && (
          <Menu
            gatilho={
              <BotaoIcone
                className="mn-mais"
                icone="more"
                rotulo={`Mais ações de ${i.titulo}`}
                tamanhoIcone={17}
              />
            }
            itens={[
              ...(i.livre
                ? []
                : [
                    {
                      rotulo: i.pulos?.includes(dia) ? 'Não pular hoje' : 'Pular hoje',
                      icone: 'chev' as const,
                      aoPressionar: () => mudar((x) => pularDia(x, dia)),
                    },
                  ]),
              { rotulo: 'Ver o ano', icone: 'chart', aoPressionar: verAno },
            ]}
          />
        )}
      </div>
      {aberto && (
        <div className="hb-dentro">
          <Calendario i={i} mes={mes} marcar={tocar} sel={mes ? null : sel} />
          <Fatos i={i} mes={mes} verAno={verAno} />
          {editor &&
            (celular ? (
              <FolhaDia
                titulo={`${i.titulo} · ${nomeDia(sel!)}`}
                tom={tom({ area: h.area })}
                fechar={() => setSel(null)}
              >
                {editor}
              </FolhaDia>
            ) : (
              editor
            ))}
        </div>
      )}
    </li>
  );
}
/** Editar: nome, ícone, meta e objetivo no lugar, como em Editar do Mês. */
function LinhaEdita({
  h,
  objs,
  celular,
  mudar,
  mover,
  areaPor,
  tirar,
}: {
  h: Hab;
  objs: Obj[];
  celular: boolean;
  mudar: Linha['mudar'];
  mover: (oid: string | null) => void;
  areaPor: (a: string) => void;
  tirar: (como: 'arquivar' | 'excluir') => void;
}) {
  const tom = useTom(),
    { i, o } = h;
  const por = (c: Partial<Item>) => mudar((x) => ({ ...x, ...c }));
  return (
    <li className="hb-ed" style={tom({ area: h.area })}>
      <Painel
        rotulo={`Ícone de ${i.titulo}`}
        titulo="Ícone"
        largura={276}
        alinhar="esquerda"
        folha={celular}
        gatilho={
          <Gat
            className="hb-ic"
            aria-label={`Trocar o ícone de ${i.titulo}`}
            title="Trocar o ícone"
          >
            <IconeDeArea nome={iconeDe(i)} tamanho={18} estilo="contorno" />
          </Gat>
        }
      >
        {(f) => (
          <div className="md-icones">
            {ICONES_DE_AREA.map(([n, r]) => (
              <button
                key={n}
                type="button"
                className="nb"
                aria-label={r}
                title={r}
                aria-pressed={n === iconeDe(i)}
                onClick={() => {
                  por({ icone: n });
                  f();
                }}
              >
                <IconeDeArea nome={n} tamanho={18} estilo="contorno" />
              </button>
            ))}
          </div>
        )}
      </Painel>
      <span className="mn-tit">
        <Campo
          valor={i.titulo}
          rotulo={`Nome de ${i.titulo}`}
          mudar={(titulo) => por({ titulo })}
        />
      </span>
      <span className="mn-it-nome hb-metas">
        <small>
          {i.livre ? (
            <span>
              <Campo
                numero
                valor={i.compromisso ? String(i.compromisso) : ''}
                dica="sem total"
                rotulo={`Total no mês de ${i.titulo}`}
                mudar={(x) => por({ compromisso: Number(x) })}
              />{' '}
              {i.unidade} no mês
            </span>
          ) : (
            <span>
              <Campo
                numero
                valor={i.compromisso ? String(i.compromisso) : ''}
                rotulo={`Meta de ${i.titulo}`}
                mudar={(x) =>
                  por({
                    compromisso: Math.min(diasDoMes(0).dias, Number(x)),
                    antes: i.antes ?? i.compromisso,
                  })
                }
              />{' '}
              dias no mês
            </span>
          )}
          {i.porDia && !i.livre && (
            <span>
              <Campo
                numero
                valor={i.porDia.meta ? String(i.porDia.meta) : ''}
                rotulo={`Meta do dia de ${i.titulo}`}
                mudar={(x) =>
                  mudar((y) => comLog({ ...y, porDia: { ...y.porDia!, meta: Number(x) } }, y.log))
                }
              />{' '}
              {i.porDia.un} por dia
            </span>
          )}
        </small>
      </span>
      <span className="hb-onde">
        <Painel
          rotulo={`Objetivo de ${i.titulo}`}
          titulo="Objetivo"
          largura={280}
          alinhar="esquerda"
          folha={celular}
          gatilho={
            <Gat
              className="hb-obj"
              aria-label={`Objetivo de ${i.titulo}: ${o?.titulo ?? 'nenhum'}`}
            >
              <span>{o?.titulo ?? 'Sem objetivo'}</span>
              <Icone nome="chevd" tamanho={12} />
            </Gat>
          }
        >
          {(f) => (
            <>
              <Op
                rotulo="Sem objetivo"
                radio
                marcado={!o}
                aoPressionar={() => {
                  mover(null);
                  f();
                }}
              />
              {objs.map((x) => (
                <Op
                  key={x.id}
                  inicio={<IcArea a={areaDe(x)} />}
                  rotulo={x.titulo}
                  radio
                  marcado={x.id === o?.id}
                  aoPressionar={() => {
                    mover(x.id);
                    f();
                  }}
                />
              ))}
            </>
          )}
        </Painel>
        <Painel
          rotulo={`Lembrete de ${i.titulo}`}
          titulo="Lembrete"
          largura={368}
          alinhar="esquerda"
          folha={celular}
          gatilho={
            <Gat
              className="hb-obj"
              aria-label={`Lembrete de ${i.titulo}: ${i.lembrete ? resumoHabito(i.lembrete) : 'nenhum'}`}
            >
              <Icone nome="bell" tamanho={13} />
              <span>{i.lembrete ? resumoHabito(i.lembrete) : 'Lembrete'}</span>
            </Gat>
          }
        >
          {() => <OpsLembreteHabito r={i.lembrete} aoMudar={(lembrete) => por({ lembrete })} />}
        </Painel>
        {!o && <SeletorArea area={h.area} titulo={i.titulo} celular={celular} mudar={areaPor} />}
      </span>
      <Menu
        gatilho={
          <BotaoIcone
            className="mn-mais"
            icone="more"
            rotulo={`Mais ações de ${i.titulo}`}
            tamanhoIcone={17}
          />
        }
        itens={[
          { rotulo: 'Arquivar', icone: 'box', aoPressionar: () => tirar('arquivar') },
          { rotulo: 'Excluir', icone: 'trash', perigo: true, aoPressionar: () => tirar('excluir') },
        ]}
      />
    </li>
  );
}

export function Habitos({
  larg,
  medida,
  ligar,
}: {
  larg: 'celular' | 'desktop';
  medida: FormaMedida;
  ligar: Ligar;
}) {
  const celular = larg === 'celular',
    { dados } = ligar;
  const { objs, setObjs, soltos, setSoltos } = dados;
  const [mes, setMes] = useState(0);
  const [parte, setParte] = useState<'mes' | 'ano'>('mes');
  /** Hábito que abriu o ano. */
  const [foco, setFoco] = useState<string | null>(null);
  const verAno = (id: string) => () => {
    setFoco(id);
    setParte('ano');
  };
  const [editando, setEditando] = useState(false);
  const [criando, setCriando] = useState(false);
  const [aberto, setAberto] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ txt: string; desfazer: () => void; n: number } | null>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  useEffect(() => setAncora(raiz.current?.closest<HTMLElement>('.moldura') ?? null), []);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 5000);
    return () => clearTimeout(t);
  }, [aviso]);
  const avisar = (txt: string) =>
    setAviso((a) => ({
      txt,
      desfazer: () => {
        setObjs(objs);
        setSoltos(soltos);
      },
      n: (a?.n ?? 0) + 1,
    }));
  /** Aplica `f` onde o hábito estiver; `null` o tira de lá. */
  const trocar = (id: string, f: (i: Item) => Item | null) => {
    const em = (xs: Item[]) => xs.flatMap((x) => (x.id === id ? (f(x) ?? []) : x));
    setObjs((xs) =>
      xs.map((o) => (o.itens.some((x) => x.id === id) ? { ...o, itens: em(o.itens) } : o)),
    );
    setSoltos(em);
  };
  const mudar =
    (id: string): Linha['mudar'] =>
    (f, txt) => {
      if (txt) avisar(txt);
      trocar(id, f);
    };
  const mover = (h: Hab, oid: string | null) => {
    trocar(h.i.id, () => null);
    if (oid)
      setObjs((xs) =>
        xs.map((o) =>
          o.id === oid ? { ...o, itens: [...o.itens, { ...h.i, area: undefined }] } : o,
        ),
      );
    else setSoltos((xs) => [...xs, { ...h.i, area: h.area }]);
  };
  const revisar = () => {
    ligar.mudar({ mes: parte === 'ano' ? 0 : Math.max(-MESES, mes) });
    ligar.abrir('habitos');
  };
  const todos = habitosDe(dados);
  const lista = todos.flatMap((h) => {
    const i = noMes(h.i, mes);
    return i ? [{ ...h, i }] : [];
  });
  const { dia, dias } = diasDoMes(mes);
  const primeiro = new Date(HOJE.getFullYear(), HOJE.getMonth() + mes, 1).getDay();
  return (
    <Restam value={janelaMes().dias - janelaMes().dia + 1}>
      <div ref={raiz} className="tela in mn hb" data-larg={larg}>
        <div className="tela-princ">
          <header className="in-topo">
            <div className="mn-titulo">
              <h2>{editando ? 'Editar hábitos' : 'Hábitos'}</h2>
              {editando ? (
                <Botao
                  tamanho="pequeno"
                  aoPressionar={() => {
                    setEditando(false);
                    setCriando(false);
                    setAviso(null);
                  }}
                >
                  Pronto
                </Botao>
              ) : (
                <>
                  {parte === 'ano' ? (
                    <b className="nm-ano">{HOJE.getFullYear()}</b>
                  ) : (
                    <TopoPeriodo
                      celular={celular}
                      a={{
                        anual: false,
                        mes,
                        ano: 0,
                        meses: [-ANO - 12 * ANTES, 0],
                        anos: [0, 0],
                        irMes: (m) => {
                          setMes(m);
                          setAviso(null);
                        },
                      }}
                    />
                  )}
                </>
              )}
            </div>
            {!editando && (
              <LinhaAbas
                de="dos hábitos"
                ir={revisar}
                celular={celular}
                editar={() => setEditando(true)}
              >
                <Abas
                  rotulo="Partes dos hábitos"
                  valor={parte}
                  aoMudar={(v) => {
                    setParte(v as 'mes' | 'ano');
                    setFoco(null);
                    setAviso(null);
                  }}
                  abas={(
                    [
                      ['mes', 'Mês', 'cal'],
                      ['ano', 'Ano', 'mapa'],
                    ] as const
                  ).map(([valor, nome, icone]) => ({
                    valor,
                    rotulo: rotuloAba({ celular, ativa: valor === parte, nome, icone }),
                  }))}
                />
              </LinhaAbas>
            )}
          </header>
          <div className="tela-lista in-corpo" key={editando ? 'e' : `${parte}`}>
            {editando ? (
              <>
                <ul className="mn-lista" aria-label="Hábitos">
                  {todos.map((h) => (
                    <LinhaEdita
                      key={h.i.id}
                      h={h}
                      objs={objs}
                      celular={celular}
                      mudar={mudar(h.i.id)}
                      mover={(oid) => mover(h, oid)}
                      areaPor={(area) => trocar(h.i.id, (x) => ({ ...x, area }))}
                      tirar={(como) => {
                        setAviso((a) => ({
                          txt: `${h.i.titulo} foi ${como === 'arquivar' ? 'arquivado' : 'excluído'}`,
                          desfazer: () => {
                            dados.voltar(h.i);
                            setObjs(objs);
                            setSoltos(soltos);
                          },
                          n: (a?.n ?? 0) + 1,
                        }));
                        trocar(h.i.id, () => null);
                        dados.tirar(h.i, como);
                      }}
                    />
                  ))}
                </ul>
                {criando ? (
                  <Criador
                    tipo="habito"
                    area=""
                    celular={celular}
                    forma={medida}
                    criar={(i, area) => setSoltos((xs) => [...xs, { ...i, area }])}
                    fechar={() => setCriando(false)}
                  />
                ) : (
                  <div className="mn-add">
                    <button type="button" className="nb" onClick={() => setCriando(true)}>
                      <Icone nome="plus" tamanho={14} />
                      Hábito
                    </button>
                  </div>
                )}
                {dados.arquivados.length > 0 && (
                  <section className="ao-sobra" aria-label="Arquivados">
                    <h4>Arquivados</h4>
                    <ul className="ao-lista">
                      {dados.arquivados.map((i) => (
                        <li key={i.id}>
                          <IconeDeArea nome={iconeDe(i)} tamanho={16} estilo="contorno" />
                          <span>{i.titulo}</span>
                          <button
                            type="button"
                            className="ao-levar"
                            aria-label={`Trazer ${i.titulo} de volta`}
                            onClick={() => dados.voltar(i)}
                          >
                            Voltar
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </>
            ) : !todos.length ? (
              <>
                <p className="ao-vazio">Nenhum hábito ainda.</p>
                {criando ? (
                  <Criador
                    tipo="habito"
                    area=""
                    celular={celular}
                    forma={medida}
                    criar={(i, area) => setSoltos((xs) => [...xs, { ...i, area }])}
                    fechar={() => setCriando(false)}
                  />
                ) : (
                  <div className="mn-add">
                    <button type="button" className="nb" onClick={() => setCriando(true)}>
                      <Icone nome="plus" tamanho={14} />
                      Hábito
                    </button>
                  </div>
                )}
              </>
            ) : parte === 'ano' ? (
              <Ano
                habitos={todos}
                foco={foco}
                irMes={(m) => {
                  setMes(m);
                  setParte('mes');
                }}
              />
            ) : (
              <>
                {!celular && (
                  <div className="mn-reg hb-cab" aria-hidden="true">
                    <span />
                    <span />
                    <span className="mn-regua">
                      {Array.from({ length: dias }, (_, k) => k + 1).map((d) => (
                        <small
                          key={d}
                          data-semana={d > 1 && (primeiro + d - 1) % 7 === 0 ? '' : undefined}
                        >
                          {/* o começo da semana cede o lugar quando encosta no dia de hoje */}
                          {(!mes && d === dia) ||
                          ((d === 1 || (primeiro + d - 1) % 7 === 0) &&
                            (mes || Math.abs(d - dia) > 2)) ? (
                            !mes && d === dia ? (
                              <b>{d}</b>
                            ) : (
                              d
                            )
                          ) : (
                            ''
                          )}
                        </small>
                      ))}
                    </span>
                  </div>
                )}
                <ul className="mn-lista" aria-label="Hábitos">
                  {lista.map((h) => (
                    <EmLinha
                      key={h.i.id}
                      h={h}
                      mes={mes}
                      celular={celular}
                      mudar={mudar(h.i.id)}
                      verAno={verAno(h.i.id)}
                      aberto={aberto === h.i.id}
                      abrir={() => setAberto(aberto === h.i.id ? null : h.i.id)}
                    />
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
        {aviso &&
          ancora &&
          createPortal(
            <div key={aviso.n} className="aviso-acao" role="status">
              <span>{aviso.txt}</span>
              <Botao
                variante="fantasma"
                tamanho="pequeno"
                aoPressionar={() => {
                  aviso.desfazer();
                  setAviso(null);
                }}
              >
                Desfazer
              </Botao>
            </div>,
            ancora,
          )}
      </div>
    </Restam>
  );
}
