/* Início: Hoje e Semana (PROPOSTA_PLANEJAMENTO §2–4), rodada 2 (análise do usuário, ANALISE_USUARIO §3c). As regras
estão em grupos.ts; a aparência tem alternativas (`definirVarianteInicio`) para o usuário escolher na demonstração.
Trabalha sobre as mesmas linhas da tela Tarefas (cada vez de uma série é uma linha) e muda pelas mesmas ações; o
detalhe é o da tela Tarefas. Objetivos e agenda só aparecem quando há dados (hoje, só na demonstração). */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Abas, Botao, BotaoIcone, Dica, Icone } from '@geg-labs/react';
import { Janela, IcArea } from '../controles';
import { areaPorId, rotuloTempo, SEM_AREA, type Status, type Tarefa } from '../dados';
import {
  Detalhe,
  RecipienteDetalhe,
  acharTarefa,
  type Acoes,
  type FormaDetalhe,
  type FormaDetalheCel,
} from '../detalhe';
import { ritmoItem, janelaMes, type ItemObjetivo, type Objetivo } from '../mes/ritmo';
import { IndicadorPrio } from '../prioridade';
import { SeletorMenu, SeletorStatus, StatusDerivado, pendente } from '../status';
import { Ic, type NomeIconeApp } from '../icones';
import { DIAS, HOJE, INICIO_SEMANA, MESES, rotuloPrazo } from '../visoes';
import { montarHoje, montarSemana, semPlano, type Dia, type Item } from './grupos';
import './inicio.css';

/* ------------------------------------------------------------------ alternativas da rodada */
export interface VarianteInicio {
  /** S1 abas como em Tarefas · S2 título que abre um menu · S3 palavras com cobrinha. */
  seletor: 'abas' | 'titulo' | 'cobrinha';
  /** Concluídas fora do plano do dia: P1 não aparecem · P2 "+1 fora do plano". */
  extra: 'sem' | 'rotulo';
  /** Dia sem nada: V1 a seção some · V2 "Para hoje" com "Vazio". */
  vazio: 'some' | 'vazio';
  /** Nomes das seções. */
  nomes: 'N1' | 'N2';
  /** Objetivos: E1 bloco próprio · E2 misturados na lista do dia. */
  objetivos: 'bloco' | 'misturado';
}
export const VARIANTE_INICIAL: VarianteInicio = {
  seletor: 'abas',
  extra: 'rotulo',
  vazio: 'some',
  nomes: 'N1',
  objetivos: 'bloco',
};
let VARIANTE = VARIANTE_INICIAL;
export const definirVarianteInicio = (v: VarianteInicio) => {
  VARIANTE = v;
};
const NOMES = {
  N1: { proximos: 'Vence em breve', sugestoes: 'Sugestões', foco: 'Para esta semana' },
  N2: { proximos: 'Prazos chegando', sugestoes: 'Pode adiantar', foco: 'Falta escolher o dia' },
};

/** Evento de dia inteiro do calendário. */
export interface Evento {
  id: string;
  titulo: string;
  /** Dias a partir de hoje. */
  dia: number;
}
export interface PropsInicio {
  larg: 'celular' | 'desktop';
  /** Linhas da tela Tarefas (séries já expandidas). */
  linhas: Tarefa[];
  acoes: Acoes;
  forma: FormaDetalhe | FormaDetalheCel;
  /** Preferência "Fazendo" da conta, usada pelo detalhe. */
  cor: string;
  /** Leva para a tela Tarefas. */
  irTarefas: () => void;
  objetivos?: Objetivo[];
  agenda?: Evento[];
}
type PropsAba = Pick<PropsInicio, 'larg' | 'linhas' | 'irTarefas' | 'agenda'> & {
  mudar: Acoes['mudar'];
  abrir: (id: string) => void;
  seletor: ReactNode;
  objetivos: ItemDoDia[];
  registrar: (id: string) => void;
};

/* ------------------------------------------------------------------ datas */
const diaDe = (rel: number) => {
  const x = new Date(HOJE);
  x.setDate(x.getDate() + rel);
  return x;
};
const NOMES_DIA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const LETRA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const MESES_LONGOS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
]; // prettier-ignore
const dataLonga = (rel: number) => {
  const d = diaDe(rel);
  return `${NOMES_DIA[d.getDay()]}, ${d.getDate()} de ${MESES_LONGOS[d.getMonth()]}`;
};
const curto = (rel: number) => {
  const d = diaDe(rel);
  return `${DIAS[d.getDay()]}, ${d.getDate()}`;
};
const curtoMes = (rel: number) => {
  const d = diaDe(rel);
  return `${d.getDate()} ${MESES[d.getMonth()]}`;
};
const rotuloProximo = (d: number) =>
  d === 1 ? 'amanhã' : d <= 3 ? `em ${d} dias` : curto(d).replace(',', '');

/* ------------------------------------------------------------------ seletor Hoje / Semana */
type Aba = 'hoje' | 'semana';
const ABAS: { valor: Aba; rotulo: string }[] = [
  { valor: 'hoje', rotulo: 'Hoje' },
  { valor: 'semana', rotulo: 'Semana' },
];
function SeletorAba({ aba, mudar }: { aba: Aba; mudar: (a: Aba) => void }) {
  if (VARIANTE.seletor === 'abas')
    return (
      <Abas rotulo="Início" abas={ABAS} valor={aba} aoMudar={(x) => mudar(x as Aba)} className="in-abas" />
    ); // prettier-ignore
  if (VARIANTE.seletor === 'titulo')
    return (
      <SeletorMenu<Aba>
        valor={aba}
        rotulo="Início"
        classe="in-titulo-gat"
        aoMudar={mudar}
        gatilho={
          <span className="in-titulo">
            {ABAS.find((a) => a.valor === aba)!.rotulo}
            <Icone nome="chev" tamanho={18} />
          </span>
        }
        opcoes={ABAS.map((a) => ({
          v: a.valor,
          rotulo: a.rotulo,
          inicio: <Icone nome={a.valor === 'hoje' ? 'sun' : 'cal'} tamanho={16} />,
        }))}
      />
    );
  return (
    <div className="in-palavras" role="tablist" aria-label="Início">
      {ABAS.map((a) => (
        <button
          key={a.valor}
          type="button"
          role="tab"
          aria-selected={aba === a.valor}
          className="in-palavra"
          onClick={() => mudar(a.valor)}
        >
          {a.rotulo}
          {aba === a.valor && (
            <svg viewBox="0 0 48 8" aria-hidden="true">
              <path pathLength={1} d="M2 4q5.5-5 11 0t11 0 11 0 11 0" />
            </svg>
          )}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ peças comuns */
const fechar = (s: Status): Partial<Tarefa> =>
  pendente(s) ? { status: s, fechada: undefined } : { status: s, fechada: 0 };

function StatusDe({ t, mudar }: { t: Tarefa; mudar: Acoes['mudar'] }) {
  // Quem tem subtarefas segue o status delas.
  if (t.filhos?.length) return <StatusDerivado s={t.status} titulo={t.titulo} estilo="compacto" />;
  return (
    <SeletorStatus
      valor={t.status}
      aoMudar={(s) => mudar(t.id, fechar(s))}
      titulo={t.titulo}
      estilo="compacto"
      vez={!!t.vez}
    />
  );
}

function LinhaInicio({
  it,
  p,
  meta,
  depois,
}: {
  it: Item;
  p: Pick<PropsAba, 'mudar' | 'abrir'>;
  /** Texto pequeno sob o título (motivo da sugestão, onde está planejada…). */
  meta?: ReactNode;
  /** Algo à direita, antes da prioridade (menu de dia, data). */
  depois?: ReactNode;
}) {
  const { t, mae } = it;
  const a = areaPorId(t.area || mae?.area) ?? SEM_AREA;
  return (
    <li className="in-ln" data-id={t.id} data-fechada={pendente(t.status) ? undefined : ''}>
      <StatusDe t={t} mudar={p.mudar} />
      <IcArea a={a} />
      <span className="in-ln-txt">
        <span className="in-ln-tit">
          <button type="button" className="ln-abrir in-abrir" onClick={() => p.abrir(t.id)}>
            {t.titulo}
          </button>
          {t.vez && <Ic nome="repetir" tamanho={12} />}
        </span>
        {(meta || mae) && (
          <span className="in-ln-meta">
            {mae && <span>em {mae.titulo}</span>}
            {meta}
          </span>
        )}
      </span>
      {depois}
      {t.prio != null && <IndicadorPrio p={t.prio} />}
    </li>
  );
}

type Tom = 'atrasadas' | 'prazo' | 'plano' | 'calmo';
function Secao({
  icone,
  tom = 'calmo',
  titulo,
  nota,
  n,
  children,
  acao,
}: {
  icone: NomeIconeApp;
  tom?: Tom;
  titulo: string;
  /** Uma frase curta que explica a seção. */
  nota?: string;
  n?: number;
  children: ReactNode;
  acao?: ReactNode;
}) {
  return (
    <section className="in-sec" data-tom={tom} aria-label={titulo}>
      <h3 className="in-sec-tit">
        <span className="in-sec-ic" aria-hidden="true">
          <Ic nome={icone} tamanho={14} />
        </span>
        {titulo}
        {n != null && n > 0 && <span className="in-sec-n">{n}</span>}
        {acao && <span className="in-sec-acao">{acao}</span>}
      </h3>
      {nota && <p className="in-nota">{nota}</p>}
      {children}
    </section>
  );
}

/** Placar: só com algo planejado. A barra acompanha o texto, que diz do que é a conta. */
function Placar({ feitas, total, extras = 0 }: { feitas: number; total: number; extras?: number }) {
  const mostrarExtra = extras > 0 && VARIANTE.extra === 'rotulo';
  if (!total && !mostrarExtra) return null;
  return (
    <div className="in-placar">
      {total > 0 && (
        <>
          <span className="in-barra" aria-hidden="true">
            <i style={{ width: `${(feitas / total) * 100}%` }} />
          </span>
          <span>
            <b>{feitas}</b> de {total} {total === 1 ? 'feita' : 'feitas'}
          </span>
        </>
      )}
      {mostrarExtra && (
        <span className="in-extra">
          {total > 0 ? '+' : ''}
          {extras} {extras === 1 ? 'feita' : 'feitas'} fora do plano
        </span>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ objetivos e agenda (exemplo) */
export interface ItemDoDia {
  i: ItemObjetivo;
  o: Objetivo;
  feitoHoje: boolean;
}
const LIMITE_OBJETIVOS = 3;
/** Itens que pedem algo hoje: abaixo do ritmo, os de maior prioridade primeiro, no máximo 3 (PROPOSTA). */
function itensDoDia(objs: Objetivo[]): { i: ItemObjetivo; o: Objetivo }[] {
  const j = janelaMes();
  return [...objs]
    .sort((a, b) => (a.prio ?? 9) - (b.prio ?? 9))
    .flatMap((o) => o.itens.map((i) => ({ i, o })))
    .filter(({ i }) => ritmoItem(i, j).situacao === 'abaixo')
    .slice(0, LIMITE_OBJETIVOS);
}
function LinhaObjetivo({ x, registrar }: { x: ItemDoDia; registrar: (id: string) => void }) {
  const { i, o, feitoHoje } = x;
  const feito = i.feito + (feitoHoje ? 1 : 0);
  return (
    <li className="in-ln in-ln--obj">
      <button
        type="button"
        className="in-reg"
        aria-pressed={feitoHoje}
        aria-label={feitoHoje ? `Desfazer ${i.titulo} hoje` : `Registrar ${i.titulo} hoje`}
        onClick={() => registrar(i.id)}
      >
        <Icone nome={feitoHoje ? 'check' : 'plus'} tamanho={14} />
      </button>
      <IcArea a={areaPorId(o.area) ?? SEM_AREA} circulo />
      <span className="in-ln-txt">
        <span className="in-ln-tit">{i.titulo}</span>
        <span className="in-ln-meta">{o.titulo}</span>
      </span>
      <span className="in-quando">
        {feito.toLocaleString('pt-BR')} de {i.compromisso.toLocaleString('pt-BR')} {i.unidade}
      </span>
    </li>
  );
}
function Agenda({ eventos }: { eventos: Evento[] }) {
  return (
    <ul className="in-agenda">
      {eventos.map((e) => (
        <li key={e.id}>{e.titulo}</li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ Hoje */
function Hoje(p: PropsAba) {
  const { larg, linhas, mudar, irTarefas, agenda, objetivos, registrar } = p;
  const v = VARIANTE;
  const nomes = NOMES[v.nomes];
  const h = useMemo(() => montarHoje(linhas), [linhas]);
  const [pag, setPag] = useState(0);
  const [maisProx, setMaisProx] = useState(false);
  const [replanejar, setReplanejar] = useState(false);
  const itens = (id: string) => h.grupos.find((g) => g.id === id)!.itens;
  const [atrasadas, prazoHoje, planoHoje, proximos] = [
    itens('atrasadas'),
    itens('prazoHoje'),
    itens('planoHoje'),
    itens('proximos'),
  ];
  const misturados = v.objetivos === 'misturado' ? objetivos : [];
  const vazio = !atrasadas.length && !prazoHoje.length && !planoHoje.length && !misturados.length;
  const nPag = Math.max(1, Math.ceil(h.sugestoes.length / 3));
  const sugs = h.sugestoes.slice((pag % nPag) * 3, (pag % nPag) * 3 + 3);
  const eventos = (agenda ?? []).filter((e) => e.dia === 0);
  const lista = (its: Item[], meta?: (it: Item) => ReactNode) => (
    <ul className="in-lista">
      {its.map((it) => (
        <LinhaInicio key={it.t.id} it={it} p={p} meta={meta?.(it)} />
      ))}
    </ul>
  );

  const principal = (
    <>
      {h.anteriores.length > 0 && (
        <button type="button" className="in-aviso" onClick={() => setReplanejar(true)}>
          <Icone nome="info" tamanho={16} />
          <span>
            {h.anteriores.length === 1
              ? '1 tarefa ficou de dias anteriores'
              : `${h.anteriores.length} tarefas ficaram de dias anteriores`}
          </span>
          <b>Replanejar</b>
        </button>
      )}
      {atrasadas.length > 0 && (
        <Secao icone="alert" tom="atrasadas" titulo="Atrasadas" n={atrasadas.length}>
          {lista(atrasadas, (it) => (
            <span className="in-atraso">{rotuloPrazo(it.t.prazo!)}</span>
          ))}
        </Secao>
      )}
      {prazoHoje.length > 0 && (
        <Secao icone="bandeira" tom="prazo" titulo="Prazo hoje" n={prazoHoje.length}>
          {lista(prazoHoje)}
        </Secao>
      )}
      {(planoHoje.length > 0 || misturados.length > 0 || (vazio && v.vazio === 'vazio')) && (
        <Secao icone="sun" tom="plano" titulo="Para hoje" n={planoHoje.length + misturados.length}>
          {vazio ? (
            <p className="in-vazio">Vazio</p>
          ) : (
            <ul className="in-lista">
              {planoHoje.map((it) => (
                <LinhaInicio key={it.t.id} it={it} p={p} />
              ))}
              {misturados.map((x) => (
                <LinhaObjetivo key={x.i.id} x={x} registrar={registrar} />
              ))}
            </ul>
          )}
        </Secao>
      )}
      {v.objetivos === 'bloco' && objetivos.length > 0 && (
        <Secao icone="alvo" titulo="Objetivos hoje" n={objetivos.length}>
          <ul className="in-lista">
            {objetivos.map((x) => (
              <LinhaObjetivo key={x.i.id} x={x} registrar={registrar} />
            ))}
          </ul>
        </Secao>
      )}
    </>
  );
  const temPrincipal =
    !vazio || v.vazio === 'vazio' || h.anteriores.length > 0 || objetivos.length > 0;

  return (
    <div className="in-hoje">
      <header className="in-cab" data-seletor={v.seletor}>
        {p.seletor}
        <div className="in-cab-sub">
          <h2 className="in-data">{dataLonga(0)}</h2>
          <Placar {...h.placar} />
        </div>
      </header>

      <div className="in-corpo" data-so={temPrincipal ? undefined : ''}>
        {temPrincipal && <div className="in-col-princ">{principal}</div>}
        <div className="in-col-lado">
          {eventos.length > 0 && (
            <Secao icone="cal" titulo="Agenda">
              <Agenda eventos={eventos} />
            </Secao>
          )}
          {proximos.length > 0 && (
            <Secao
              icone="bandeira"
              titulo={nomes.proximos}
              n={proximos.length}
              acao={
                proximos.length > 3 && (
                  <button type="button" className="in-link" onClick={() => setMaisProx((x) => !x)}>
                    {maisProx ? 'Menos' : `Mais ${proximos.length - 3}`}
                  </button>
                )
              }
            >
              <ul className="in-lista in-lista--compacta">
                {(maisProx ? proximos : proximos.slice(0, 3)).map((it) => (
                  <LinhaInicio
                    key={it.t.id}
                    it={it}
                    p={p}
                    depois={<span className="in-quando">{rotuloProximo(it.t.prazo!)}</span>}
                  />
                ))}
              </ul>
            </Secao>
          )}
          {sugs.length > 0 && (
            <Secao
              icone="ideia"
              titulo={nomes.sugestoes}
              acao={
                nPag > 1 && (
                  <button type="button" className="in-link" onClick={() => setPag((x) => x + 1)}>
                    Outras
                  </button>
                )
              }
            >
              <ul className="in-lista in-lista--sug">
                {sugs.map((s) => (
                  <LinhaInicio
                    key={s.t.id}
                    it={s}
                    p={p}
                    meta={s.motivo ? <span>{s.motivo}</span> : undefined}
                  />
                ))}
              </ul>
            </Secao>
          )}
          <button type="button" className="in-ir" onClick={irTarefas}>
            Abrir a tela Tarefas
            <Ic nome="seta" tamanho={16} />
          </button>
        </div>
      </div>

      {replanejar && (
        <Janela
          titulo="Replanejar"
          celular={larg === 'celular'}
          aoFechar={() => setReplanejar(false)}
          rodape={
            <>
              <span className="rp-esp" />
              <Botao variante="primario" aoPressionar={() => setReplanejar(false)}>
                Pronto
              </Botao>
            </>
          }
        >
          <p className="in-janela-txt">
            Estavam planejadas para dias que já passaram. Escolha onde cada uma fica.
          </p>
          <ul className="in-repl">
            {h.anteriores.map((it) => (
              <li key={it.t.id}>
                <span className="in-repl-tit">
                  {it.t.titulo}
                  <small>planejada para {curto((it.t.plano as { dia: number }).dia)}</small>
                </span>
                <div className="in-repl-ops" role="group" aria-label={`Replanejar ${it.t.titulo}`}>
                  <Botao
                    variante="contorno"
                    aoPressionar={() => mudar(it.t.id, { plano: { dia: 0 } })}
                  >
                    Hoje
                  </Botao>
                  <Botao
                    variante="contorno"
                    aoPressionar={() => mudar(it.t.id, { plano: { semana: 0 } })}
                  >
                    Esta semana
                  </Botao>
                  <Botao
                    variante="fantasma"
                    aoPressionar={() => mudar(it.t.id, { plano: undefined })}
                  >
                    Sem plano
                  </Botao>
                </div>
              </li>
            ))}
            {h.anteriores.length === 0 && <li className="in-vazio">Tudo replanejado.</li>}
          </ul>
        </Janela>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Semana */
function MenuDia({ it, dias, mudar }: { it: Item; dias: number[]; mudar: Acoes['mudar'] }) {
  const atual = it.t.plano && 'dia' in it.t.plano ? it.t.plano.dia : null;
  return (
    <SeletorMenu<number | null>
      valor={atual}
      rotulo={`Dia de ${it.t.titulo}`}
      classe="in-dia-gat"
      alinhar="direita"
      aoMudar={(d) => d != null && mudar(it.t.id, { plano: { dia: d } })}
      gatilho={<span>Escolher dia</span>}
      opcoes={dias.map((d) => ({
        v: d,
        rotulo: `${NOMES_DIA[diaDe(d).getDay()]}, ${diaDe(d).getDate()}${d === 0 ? ' · hoje' : ''}`,
        inicio: <Icone nome={d === 0 ? 'sun' : 'cal'} tamanho={16} />,
      }))}
    />
  );
}

/** Marcas do calendário: cada forma diz uma coisa, e a legenda usa as mesmas. */
type TipoMarca = 'plano' | 'prazo' | 'ideal' | 'agenda';
const ROTULO_MARCA: Record<TipoMarca, string> = {
  plano: 'Planejada',
  prazo: 'Prazo',
  ideal: 'Ideal até',
  agenda: 'Agenda',
};
function Marca({ tipo, ok }: { tipo: TipoMarca; ok?: boolean }) {
  return (
    <i className="in-marca" data-m={tipo} data-ok={ok ? '' : undefined} aria-hidden="true">
      {tipo === 'prazo' && <Ic nome="bandeira" tamanho={11} />}
    </i>
  );
}
function Legenda({ tipos }: { tipos: TipoMarca[] }) {
  if (!tipos.length) return null;
  return (
    <ul className="in-legenda" aria-label="Legenda">
      {tipos.map((t) => (
        <li key={t}>
          <Marca tipo={t} />
          {ROTULO_MARCA[t]}
        </li>
      ))}
    </ul>
  );
}
const plural = (n: number, um: string, varios: string) =>
  n ? `${n} ${n === 1 ? um : varios}` : '';

function Semana(p: PropsAba) {
  const { larg, linhas, mudar, objetivos, registrar, agenda = [] } = p;
  const nomes = NOMES[VARIANTE.nomes];
  const [desloc, setDesloc] = useState(0);
  const [diaSel, setDiaSel] = useState<number | null>(null);
  const [escolher, setEscolher] = useState(false);
  const s = useMemo(
    () => montarSemana(linhas, HOJE.getDay(), INICIO_SEMANA, desloc),
    [linhas, desloc],
  );
  const rels = s.dias.map((d) => d.rel);
  const a = diaDe(rels[0]!);
  const b = diaDe(rels[6]!);
  const rotulo =
    a.getMonth() === b.getMonth()
      ? `${a.getDate()}–${b.getDate()} ${MESES[b.getMonth()]}`
      : `${a.getDate()} ${MESES[a.getMonth()]} – ${b.getDate()} ${MESES[b.getMonth()]}`;
  const futuros = rels.filter((r) => r >= 0);
  const desk = larg === 'desktop';
  const ir = (n: number) => {
    setDesloc((d) => d + n);
    setDiaSel(null);
  };
  const eventosDe = (rel: number) => agenda.filter((e) => e.dia === rel);
  const ondePlanejada = (t: Tarefa) =>
    t.plano && 'dia' in t.plano ? (
      <span>planejada {curto(t.plano.dia)}</span>
    ) : t.plano?.semana === desloc ? (
      <span>sem dia ainda</span>
    ) : null;
  const tipos = (['plano', 'prazo', 'ideal', 'agenda'] as TipoMarca[]).filter((t) =>
    s.dias.some((d) =>
      t === 'plano'
        ? d.planejadas.length
        : t === 'prazo'
          ? d.prazos.length
          : t === 'ideal'
            ? d.ideais.length
            : eventosDe(d.rel).length,
    ),
  );
  const resumoDia = (d: Dia) =>
    [
      plural(d.planejadas.length, 'planejada', 'planejadas'),
      plural(d.prazos.length, 'prazo', 'prazos'),
      d.ideais.length ? `${d.ideais.length} ideal até` : '',
      ...eventosDe(d.rel).map((e) => e.titulo),
    ]
      .filter(Boolean)
      .join(' · ') || 'Livre';

  const foco = (s.foco.length > 0 || desloc >= 0) && (
    <Secao
      icone="sun"
      tom="plano"
      titulo={desloc === 0 || VARIANTE.nomes === 'N2' ? nomes.foco : 'Para essa semana'}
      nota={
        VARIANTE.nomes === 'N1'
          ? 'O que você separou para a semana, ainda sem dia.'
          : 'Você separou para a semana; escolha quando fazer.'
      }
      n={s.foco.length}
    >
      <ul className="in-lista">
        {s.foco.map((it) => (
          <LinhaInicio
            key={it.t.id}
            it={it}
            p={p}
            depois={
              pendente(it.t.status) && futuros.length > 0 ? (
                <MenuDia it={it} dias={futuros} mudar={mudar} />
              ) : undefined
            }
          />
        ))}
      </ul>
      {desloc >= 0 && (
        <button type="button" className="in-todas" onClick={() => setEscolher(true)}>
          <Icone nome="plus" tamanho={14} />
          Separar tarefas
        </button>
      )}
    </Secao>
  );
  /** Prazos com o dia numa coluna à esquerda, só na primeira linha de cada dia. */
  const porData = (its: Item[], comMes?: boolean) => (
    <ul className="in-lista in-datas">
      {its.map((it, k) => {
        const d = it.t.prazo!;
        const novo = k === 0 || its[k - 1]!.t.prazo !== d;
        return (
          <div key={it.t.id} className="in-data-ln" role="presentation">
            <span className="in-data-dia" data-atraso={d < 0 ? '' : undefined}>
              {novo && (d < 0 || d === 0 ? rotuloPrazo(d) : comMes ? curtoMes(d) : curto(d))}
            </span>
            <LinhaInicio it={it} p={p} meta={ondePlanejada(it.t)} />
          </div>
        );
      })}
    </ul>
  );
  const prazos = (s.prazos.length > 0 || s.depois.length > 0) && (
    <Secao icone="bandeira" tom="prazo" titulo="Prazos" n={s.prazos.length}>
      {s.prazos.length > 0 && porData(s.prazos)}
      {s.depois.length > 0 && (
        <>
          <h4 className="in-subtit">Depois desta semana</h4>
          {porData(s.depois.slice(0, 5), true)}
        </>
      )}
    </Secao>
  );
  const demoradas = s.demoradas.length > 0 && (
    <Secao
      icone="timer"
      titulo="Demoradas"
      nota="Levam 2 h ou mais e ainda não têm dia."
      n={s.demoradas.length}
    >
      <ul className="in-lista">
        {s.demoradas.slice(0, 5).map((it) => (
          <LinhaInicio
            key={it.t.id}
            it={it}
            p={p}
            meta={<span>{rotuloTempo(it.t.tempo!)}</span>}
            depois={
              futuros.length > 0 ? <MenuDia it={it} dias={futuros} mudar={mudar} /> : undefined
            }
          />
        ))}
      </ul>
    </Secao>
  );
  const objs = desloc === 0 && objetivos.length > 0 && (
    <Secao icone="alvo" titulo="Objetivos abaixo do ritmo" n={objetivos.length}>
      <ul className="in-lista">
        {objetivos.map((x) => (
          <LinhaObjetivo key={x.i.id} x={x} registrar={registrar} />
        ))}
      </ul>
    </Secao>
  );
  const dia = s.dias.find((d) => d.rel === diaSel);

  return (
    <div className="in-semana">
      <header className="in-cab" data-seletor={VARIANTE.seletor}>
        {p.seletor}
        <div className="in-cab-sub">
          <div className="in-sem-nav">
            <BotaoIcone
              icone="chev"
              rotulo="Semana anterior"
              className="in-ant"
              aoPressionar={() => ir(-1)}
            />
            <h2 className="in-data">{rotulo}</h2>
            <BotaoIcone icone="chev" rotulo="Próxima semana" aoPressionar={() => ir(1)} />
            {desloc !== 0 && (
              <button type="button" className="in-link" onClick={() => ir(-desloc)}>
                Esta semana
              </button>
            )}
          </div>
          <Placar {...s.placar} />
        </div>
      </header>

      {desk ? (
        <div className="in-colunas" role="list" aria-label="Dias">
          {s.dias.map((d) => {
            const dt = diaDe(d.rel);
            return (
              <div
                key={d.rel}
                className="in-col"
                role="listitem"
                data-hoje={d.rel === 0 ? '' : undefined}
                data-passado={d.rel < 0 ? '' : undefined}
              >
                <div className="in-col-cab">
                  <small>{DIAS[dt.getDay()]}</small>
                  <b>{dt.getDate()}</b>
                </div>
                {eventosDe(d.rel).map((e) => (
                  <div key={e.id} className="in-col-evento">
                    {e.titulo}
                  </div>
                ))}
                {[
                  // A planejada para o mesmo dia já leva a marca no cartão.
                  ...d.prazos.map((x) => ({ x, tipo: 'prazo' as const })),
                  ...d.ideais.map((x) => ({ x, tipo: 'ideal' as const })),
                ]
                  .filter(({ x }) => !d.planejadas.some((y) => y.t.id === x.t.id))
                  .map(({ x, tipo }) => (
                    <Dica key={tipo + x.t.id} texto={`${ROTULO_MARCA[tipo]}: ${x.t.titulo}`}>
                      <button
                        type="button"
                        className="in-col-marca"
                        data-m={tipo}
                        data-fechada={pendente(x.t.status) ? undefined : ''}
                        onClick={() => p.abrir(x.t.id)}
                      >
                        <Marca tipo={tipo} />
                        <span>{x.t.titulo}</span>
                      </button>
                    </Dica>
                  ))}
                {d.planejadas.map((x) => (
                  <div
                    key={x.t.id}
                    className="in-cartao"
                    data-fechada={pendente(x.t.status) ? undefined : ''}
                  >
                    <StatusDe t={x.t} mudar={mudar} />
                    <button
                      type="button"
                      className="ln-abrir in-cartao-tit"
                      onClick={() => p.abrir(x.t.id)}
                    >
                      {x.t.titulo}
                    </button>
                    {(x.t.prazo === d.rel || x.t.alvo === d.rel) && (
                      <Marca tipo={x.t.prazo === d.rel ? 'prazo' : 'ideal'} />
                    )}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="in-faixa" role="group" aria-label="Dias da semana">
          {s.dias.map((d) => {
            const dt = diaDe(d.rel);
            return (
              <button
                key={d.rel}
                type="button"
                aria-pressed={diaSel === d.rel}
                aria-label={`${NOMES_DIA[dt.getDay()]}, ${dt.getDate()}: ${resumoDia(d)}`}
                data-hoje={d.rel === 0 ? '' : undefined}
                data-passado={d.rel < 0 ? '' : undefined}
                onClick={() => setDiaSel(diaSel === d.rel ? null : d.rel)}
              >
                <small>{LETRA[dt.getDay()]}</small>
                <b>{dt.getDate()}</b>
                <span className="in-marcas">
                  {d.prazos.length > 0 && <Marca tipo="prazo" />}
                  {d.planejadas.length > 0 && (
                    <Marca tipo="plano" ok={d.planejadas.every((x) => !pendente(x.t.status))} />
                  )}
                  {d.ideais.length > 0 && <Marca tipo="ideal" />}
                  {eventosDe(d.rel).length > 0 && <Marca tipo="agenda" />}
                </span>
              </button>
            );
          })}
        </div>
      )}
      <Legenda tipos={desk ? tipos.filter((t) => t === 'prazo' || t === 'ideal') : tipos} />

      {dia ? (
        <Secao
          icone="cal"
          tom="plano"
          titulo={dataLonga(dia.rel)}
          acao={
            <button type="button" className="in-link" onClick={() => setDiaSel(null)}>
              Ver a semana
            </button>
          }
        >
          {eventosDe(dia.rel).length > 0 && <Agenda eventos={eventosDe(dia.rel)} />}
          {dia.prazos.length + dia.ideais.length + dia.planejadas.length > 0 ? (
            <ul className="in-lista">
              {(
                [
                  ['prazo', dia.prazos],
                  ['ideal', dia.ideais],
                  [
                    'plano',
                    dia.planejadas.filter(
                      (x) => ![...dia.prazos, ...dia.ideais].some((y) => y.t.id === x.t.id),
                    ),
                  ],
                ] as [TipoMarca, Item[]][]
              ).flatMap(([tipo, its]) =>
                its.map((it) => (
                  <LinhaInicio
                    key={tipo + it.t.id}
                    it={it}
                    p={p}
                    depois={
                      <span className="in-quando">
                        <Marca tipo={tipo} />
                        {ROTULO_MARCA[tipo]}
                      </span>
                    }
                  />
                )),
              )}
            </ul>
          ) : (
            !eventosDe(dia.rel).length && <p className="in-vazio">Livre</p>
          )}
        </Secao>
      ) : (
        <div className="in-blocos">
          {foco}
          {prazos}
          {demoradas}
          {objs}
        </div>
      )}

      {escolher && (
        <Separar linhas={linhas} semana={desloc} p={p} aoFechar={() => setEscolher(false)} />
      )}
    </div>
  );
}

/** Separar tarefas sem plano para a semana. As marcadas continuam na lista até fechar, para dar para desfazer. */
function Separar({
  linhas,
  semana,
  p,
  aoFechar,
}: {
  linhas: Tarefa[];
  semana: number;
  p: PropsAba;
  aoFechar: () => void;
}) {
  const [opcoes] = useState(() => semPlano(linhas));
  const [busca, setBusca] = useState('');
  const [marcadas, setMarcadas] = useState<Set<string>>(() => new Set());
  const norm = (x: string) => x.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const achadas = opcoes.filter((o) => norm(o.t.titulo).includes(norm(busca.trim())));
  const alternar = (id: string) => {
    const tem = marcadas.has(id);
    p.mudar(id, { plano: tem ? undefined : { semana } });
    setMarcadas((m) => {
      const n = new Set(m);
      if (tem) n.delete(id);
      else n.add(id);
      return n;
    });
  };
  return (
    <Janela
      titulo="Separar para a semana"
      celular={p.larg === 'celular'}
      aoFechar={aoFechar}
      rodape={
        <>
          <span className="rp-esp" />
          <Botao variante="primario" aoPressionar={aoFechar}>
            {marcadas.size ? `Pronto · ${marcadas.size}` : 'Pronto'}
          </Botao>
        </>
      }
    >
      <input
        className="in-busca"
        type="search"
        placeholder="Buscar tarefa"
        aria-label="Buscar tarefa"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
      />
      <ul className="in-lista in-separar">
        {achadas.map(({ t, mae }) => (
          <li key={t.id}>
            <button
              type="button"
              className="in-ln"
              aria-pressed={marcadas.has(t.id)}
              onClick={() => alternar(t.id)}
            >
              <span className="in-reg" aria-hidden="true">
                <Icone nome={marcadas.has(t.id) ? 'check' : 'plus'} tamanho={14} />
              </span>
              <IcArea a={areaPorId(t.area) ?? SEM_AREA} />
              <span className="in-ln-txt">
                <span className="in-ln-tit">{t.titulo}</span>
                {mae && <span className="in-ln-meta">em {mae.titulo}</span>}
              </span>
              {t.prio != null && <IndicadorPrio p={t.prio} />}
            </button>
          </li>
        ))}
        {!achadas.length && (
          <li className="in-vazio">
            {opcoes.length
              ? 'Nenhuma tarefa com esse nome.'
              : 'Tudo o que está aberto já tem plano.'}
          </li>
        )}
      </ul>
    </Janela>
  );
}

/* ------------------------------------------------------------------ Início */
export function Inicio({
  larg,
  linhas,
  acoes,
  forma,
  cor,
  irTarefas,
  objetivos,
  agenda,
}: PropsInicio) {
  // Ao entrar no Início, sempre Hoje; a escolha vale só enquanto a tela está aberta.
  const [aba, setAba] = useState<Aba>('hoje');
  const [aberta, setAberta] = useState<string | null>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  useEffect(() => setAncora(raiz.current?.closest<HTMLElement>('.moldura') ?? null), []);
  const achada = aberta ? acharTarefa(linhas, aberta) : undefined;
  const fecharDetalhe = () => {
    const id = aberta;
    setAberta(null);
    requestAnimationFrame(() =>
      raiz.current
        ?.querySelector<HTMLElement>(`[data-id="${id}"] .ln-abrir`)
        ?.focus({ preventScroll: true }),
    );
  };
  // Os itens do dia ficam fixos enquanto a tela está aberta: registrar não faz a linha sumir.
  const [doDia] = useState(() => itensDoDia(objetivos ?? []));
  const [feitos, setFeitos] = useState<Set<string>>(() => new Set());
  const registrar = (id: string) =>
    setFeitos((f) => {
      const n = new Set(f);
      if (!n.delete(id)) n.add(id);
      return n;
    });
  const p: PropsAba = {
    larg,
    linhas,
    irTarefas,
    agenda,
    mudar: acoes.mudar,
    abrir: setAberta,
    seletor: <SeletorAba aba={aba} mudar={setAba} />,
    objetivos: doDia.map((x) => ({ ...x, feitoHoje: feitos.has(x.i.id) })),
    registrar,
  };
  return (
    <div ref={raiz} className="tela in-tela" data-detalhe={achada ? forma : undefined}>
      <div className="inicio" data-larg={larg}>
        {aba === 'hoje' ? <Hoje {...p} /> : <Semana {...p} />}
      </div>
      <RecipienteDetalhe
        forma={forma}
        aberto={!!achada}
        fechar={fecharDetalhe}
        rotulo={achada?.t.titulo ?? ''}
        ancora={ancora}
        voltar="Início"
      >
        {achada && (
          <Detalhe
            t={achada.t}
            mae={achada.mae}
            tarefas={linhas}
            acoes={acoes}
            abrir={setAberta}
            fechar={fecharDetalhe}
            celular={larg === 'celular'}
            forma={forma}
            cor={cor}
          />
        )}
      </RecipienteDetalhe>
    </div>
  );
}
