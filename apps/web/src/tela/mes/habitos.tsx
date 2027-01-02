/* Hábitos: um toque marca hoje, a régua mostra o mês e abrir o hábito traz o calendário e a sequência.
Hábitos dos objetivos e hábitos soltos na mesma lista; o que se marca aqui aparece no Mês. */
import type { ColorScale } from '@geg/schemas';
import { Topo } from '../topo';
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
import type { Gosto } from '../dados';
import { IconeDeArea } from '../icones';
import { SeletorIcone } from '../seletor-icone';
import { janelaMes } from './ritmo';
import { HOJE } from '../visoes';
import { nomeDia } from './agenda';
import { OpsLembreteHabito, resumoHabito } from '../lembrete';
import { Criador, Restam } from './criador';
import {
  comLog,
  ESCALAS,
  girarDia,
  marcarDia,
  metaDia,
  noDiaD,
  pularDia,
  trocarLugar,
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
import { arrastarLinha, Pega } from '../arrastar';
import {
  acoesMover,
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
import type { Esqueletos } from './esqueleto';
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
  /** O plano do ano, deste e do próximo. */ esqueletos: Esqueletos;
  setEsqueletos: Troca<Esqueletos>;
  /** Pra mim, na aba Tempo livre. */ gostos: Gosto[];
  setGostos: Troca<Gosto[]>;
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
export const habitosDe = (d: Pick<Dados, 'objs' | 'soltos'>): Hab[] =>
  [
    ...d.objs.flatMap((o) =>
      o.itens.filter((i) => i.tipo === 'habito').map((i) => ({ i, o, area: o.area })),
    ),
    ...d.soltos.map((i) => ({ i, o: null, area: i.area ?? '' })),
  ].sort((a, b) => (a.i.ordemHab ?? 1e6) - (b.i.ordemHab ?? 1e6));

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
        ['Feito', `${i.feito} de ${i.compromisso} dias`],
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
  ajustes,
  tirar,
  irmaos,
  mover,
}: Linha & {
  /** A lista inteira, para mover. */ irmaos: { id: string }[];
  mover: (id: string, vizinha: string) => void;
  aberto: boolean;
  abrir: () => void;
  ajustes: ReactNode;
  tirar: (como: 'arquivar' | 'excluir') => void;
}) {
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
    <li style={tom({ area: h.area })} {...(!mes && arrastarLinha(i.id, celular, mover))}>
      <div
        className="mn-reg hb-lin"
        data-fechado={mes ? '' : undefined}
        onClick={(e) =>
          !(e.target as HTMLElement).closest(
            'button:not(.hb-nome), input, textarea, .rg-caixa, .geg-menu, .painel, .folha, .folha-veu',
          ) && abrir()
        }
      >
        {!mes && !celular && <Pega fora />}
        {mes ? (
          <span className="mn-ctl">
            <span className="mn-ic">
              <IconeDeArea nome={iconeDe(i)} tamanho={18} estilo="contorno" />
            </span>
          </span>
        ) : (
          <Hoje h={h} celular={celular} mudar={mudar} />
        )}
        {aberto && !mes ? (
          <span className="mn-nome">
            <span className="mn-tit hb-tit">
              <Campo
                exige
                quebra={celular}
                valor={i.titulo}
                rotulo={`Nome de ${i.titulo}`}
                mudar={(titulo) => mudar((x) => ({ ...x, titulo }))}
              />
              <button
                type="button"
                className="hb-fecha"
                aria-expanded
                aria-label={`Fechar ${i.titulo}`}
                onClick={abrir}
              >
                <Chev />
              </button>
            </span>
            <Resto h={h} mes={mes} celular={celular} />
          </span>
        ) : (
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
        )}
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
              ...acoesMover(irmaos, i.id, mover),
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
              { rotulo: 'Arquivar', icone: 'box', aoPressionar: () => tirar('arquivar') },
              {
                rotulo: 'Excluir',
                icone: 'trash',
                perigo: true,
                aoPressionar: () => tirar('excluir'),
              },
            ]}
          />
        )}
      </div>
      {aberto && (
        <div className="hb-dentro">
          <Calendario i={i} mes={mes} marcar={tocar} sel={mes ? null : sel} />
          <Fatos i={i} mes={mes} verAno={verAno} />
          {!mes && (celular || !editor) && ajustes}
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
/** No hábito aberto, o que se ajusta: meta, objetivo, área, lembrete e ícone. O nome edita na própria linha. */
function Ajustes({
  h,
  objs,
  celular,
  mudar,
  mover,
  areaPor,
}: {
  h: Hab;
  objs: Obj[];
  celular: boolean;
  mudar: Linha['mudar'];
  mover: (oid: string | null) => void;
  areaPor: (a: string) => void;
}) {
  const { i, o } = h;
  const cor = (useTom()({ area: h.area }) as Record<string, string>)['--cor']!;
  const por = (c: Partial<Item>) => mudar((x) => ({ ...x, ...c }));
  const meta = (n: number) =>
    mudar((x) => {
      const v = Math.min(diasDoMes(0).dias, n),
        orig = x.antes ?? x.compromisso;
      return { ...x, compromisso: v, antes: v === orig ? undefined : orig };
    });
  const linhas: [string, ReactNode][] = [
    i.livre
      ? [
          'Total no mês',
          <>
            <Campo
              numero
              valor={i.compromisso ? String(i.compromisso) : ''}
              dica="sem total"
              rotulo={`Total no mês de ${i.titulo}`}
              mudar={(x) => por({ compromisso: Number(x) })}
            />{' '}
            {i.unidade}
          </>,
        ]
      : [
          'Meta do mês',
          <>
            <Campo
              numero
              exige
              valor={i.compromisso ? String(i.compromisso) : ''}
              rotulo={`Meta de ${i.titulo}`}
              mudar={(x) => meta(Number(x))}
            />{' '}
            dias
          </>,
        ],
    ...(i.antes != null && !i.livre
      ? ([
          [
            `Era ${fmt(i.antes)}`,
            <button
              key="v"
              type="button"
              className="nb mn-volta"
              aria-label={`Voltar a meta de ${i.titulo} para ${fmt(i.antes)}`}
              onClick={() => meta(i.antes!)}
            >
              Voltar
            </button>,
          ],
        ] as [string, ReactNode][])
      : []),
    ...(i.porDia && !i.livre
      ? ([
          [
            'Por dia',
            <>
              <Campo
                numero
                exige
                valor={i.porDia.meta ? String(i.porDia.meta) : ''}
                rotulo={`Meta do dia de ${i.titulo}`}
                mudar={(x) =>
                  mudar((y) => comLog({ ...y, porDia: { ...y.porDia!, meta: Number(x) } }, y.log))
                }
              />{' '}
              {i.porDia.un}
            </>,
          ],
        ] as [string, ReactNode][])
      : []),
    [
      'Objetivo',
      <Painel
        rotulo={`Objetivo de ${i.titulo}`}
        titulo="Objetivo"
        largura={280}
        alinhar="direita"
        folha={celular}
        gatilho={
          <Gat className="hb-obj" aria-label={`Objetivo de ${i.titulo}: ${o?.titulo ?? 'nenhum'}`}>
            <span>{o?.titulo ?? 'Nenhum'}</span>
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
      </Painel>,
    ],
    ...(o
      ? []
      : ([
          [
            'Área',
            <SeletorArea area={h.area} titulo={i.titulo} celular={celular} mudar={areaPor}>
              <span>{areaDe({ area: h.area }).nome}</span>
            </SeletorArea>,
          ],
        ] as [string, ReactNode][])),
    [
      'Lembrete',
      <Painel
        rotulo={`Lembrete de ${i.titulo}`}
        titulo="Lembrete"
        largura={368}
        alinhar="direita"
        folha={celular}
        gatilho={
          <Gat
            className="hb-obj"
            aria-label={`Lembrete de ${i.titulo}: ${i.lembrete ? resumoHabito(i.lembrete) : 'nenhum'}`}
          >
            <span>{i.lembrete ? resumoHabito(i.lembrete) : 'Nenhum'}</span>
            <Icone nome="chevd" tamanho={12} />
          </Gat>
        }
      >
        {() => <OpsLembreteHabito r={i.lembrete} aoMudar={(lembrete) => por({ lembrete })} />}
      </Painel>,
    ],
    ...(i.porDia
      ? ([
          [
            'Cores dos dias',
            <Painel
              rotulo={`Cores dos dias de ${i.titulo}`}
              titulo="Cores dos dias"
              largura={270}
              alinhar="direita"
              folha={celular}
              gatilho={
                <Gat
                  className="hb-obj"
                  aria-label={`Cores dos dias de ${i.titulo}: ${ESCALAS.find(([k]) => k === i.escala)?.[1] ?? 'da área'}`}
                >
                  {i.escala ? <Amostra escala={i.escala} cor={cor} /> : <span>Da área</span>}
                  <Icone nome="chevd" tamanho={12} />
                </Gat>
              }
            >
              {(f) =>
                [undefined, ...ESCALAS.map(([k]) => k)].map((k) => (
                  <Op
                    key={k ?? 'area'}
                    rotulo={ESCALAS.find(([x]) => x === k)?.[1] ?? 'Da área'}
                    extra={<Amostra escala={k} cor={cor} />}
                    radio
                    marcado={k === i.escala}
                    aoPressionar={() => {
                      por({ escala: k });
                      f();
                    }}
                  />
                ))
              }
            </Painel>,
          ],
        ] as [string, ReactNode][])
      : []),
    [
      'Ícone',
      <Painel
        rotulo={`Ícone de ${i.titulo}`}
        titulo="Ícone"
        largura={300}
        alinhar="direita"
        folha={celular}
        gatilho={
          <Gat
            className="hb-obj"
            aria-label={`Ícone de ${i.titulo}: ${i.icone ? 'próprio' : 'o da área'}. Usar outro`}
          >
            <IconeDeArea nome={iconeDe(i)} tamanho={17} estilo="contorno" />
            <span>{i.icone ? 'Trocar ícone' : 'Usar outro ícone'}</span>
          </Gat>
        }
      >
        {(f) => (
          <>
            {i.icone && (
              <Op
                inicio={<Icone nome="refresh" tamanho={15} />}
                rotulo="Voltar ao da área"
                aoPressionar={() => {
                  por({ icone: undefined });
                  f();
                }}
              />
            )}
            <SeletorIcone
              valor={iconeDe(i)}
              aoEscolher={(n) => {
                por({ icone: n });
                f();
              }}
            />
          </>
        )}
      </Painel>,
    ],
  ];
  return (
    <div className="hb-fatos hb-ajustes">
      <dl>
        {linhas.map(([a, b]) => (
          <div key={a}>
            <dt>{a}</dt>
            <dd>{b}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** As cinco cores, do menor para o maior valor; sem escala, os tons da área. O painel abre fora da linha: a cor vem junto. */
function Amostra({ escala, cor }: { escala?: ColorScale; cor: string }) {
  const cores =
    ESCALAS.find(([k]) => k === escala)?.[2] ??
    [20, 40, 60, 80, 100].map((n) => `color-mix(in srgb, ${cor} ${n}%, var(--geg-superficie))`);
  return (
    <span className="hb-escala" aria-hidden="true">
      {cores.map((c) => (
        <i key={c} style={{ '--c': c } as CSSProperties} />
      ))}
    </span>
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
  const [criando, setCriando] = useState(false),
    [verArquivados, setVerArquivados] = useState(false);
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
          o.id === oid
            ? { ...o, itens: [...o.itens, { ...h.i, area: undefined, ordem: undefined }] }
            : o,
        ),
      );
    else setSoltos((xs) => [...xs, { ...h.i, area: h.area }]);
  };
  /** O lugar na lista é do hábito, esteja ele num objetivo ou solto. */
  const reordenar = (id: string, vizinha: string) => {
    const lugar = new Map(
      trocarLugar(
        todos.map((h) => h.i),
        id,
        vizinha,
      ).map((i, k) => [i.id, k]),
    );
    const em = (xs: Item[]) =>
      xs.map((i) => (lugar.has(i.id) ? { ...i, ordemHab: lugar.get(i.id) } : i));
    setObjs((xs) => xs.map((o) => ({ ...o, itens: em(o.itens) })));
    setSoltos(em);
  };
  const tirar = (i: Item, como: 'arquivar' | 'excluir') => {
    setAviso((a) => ({
      txt: `${i.titulo} foi ${como === 'arquivar' ? 'arquivado' : 'excluído'}`,
      desfazer: () => {
        dados.voltar(i);
        setObjs(objs);
        setSoltos(soltos);
      },
      n: (a?.n ?? 0) + 1,
    }));
    trocar(i.id, () => null);
    dados.tirar(i, como);
  };
  /** No fim da lista: criar e os arquivados. */
  const pe = (
    <>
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
        <button type="button" className="cr-linha mn-nova" onClick={() => setCriando(true)}>
          <span className="cr-mais">
            <Icone nome="plus" tamanho={16} />
          </span>
          Novo hábito
        </button>
      )}
      {dados.arquivados.length > 0 && (
        <section className="ao-sobra" aria-label="Arquivados">
          <button
            type="button"
            className="nb hb-arq"
            aria-expanded={verArquivados}
            onClick={() => setVerArquivados(!verArquivados)}
          >
            <Chev />
            Arquivados <small>{dados.arquivados.length}</small>
          </button>
          {verArquivados && (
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
          )}
        </section>
      )}
    </>
  );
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
          <Topo
            titulo={
              <>
                <h2>Hábitos</h2>
              </>
            }
            lado={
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
            }
          >
            <LinhaAbas de="dos hábitos" ir={revisar} celular={celular}>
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
          </Topo>
          <div className="tela-lista in-corpo" key={parte}>
            {!todos.length && parte === 'mes' ? (
              <>
                <p className="ao-vazio">Nenhum hábito ainda.</p>
                {pe}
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
                      tirar={(como) => tirar(h.i, como)}
                      irmaos={todos.map((x) => x.i)}
                      mover={reordenar}
                      ajustes={
                        <Ajustes
                          h={h}
                          objs={objs}
                          celular={celular}
                          mudar={mudar(h.i.id)}
                          mover={(oid) => mover(h, oid)}
                          areaPor={(area) => trocar(h.i.id, (x) => ({ ...x, area }))}
                        />
                      }
                      aberto={aberto === h.i.id}
                      abrir={() => setAberto(aberto === h.i.id ? null : h.i.id)}
                    />
                  ))}
                </ul>
                {!mes && pe}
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
