/* Editor da regra de repetição: janela grande que abre direto do campo "Repetir" (detalhe e criação rápida).
DOMAIN.md §3 "Recorrência". Edita um rascunho: "Salvar" aplica tudo de uma vez, "Cancelar" descarta.

Rodada 3: três alternativas de desenho para a mesma lógica (`useRascunho`), escolhidas por `definirVarianteRepetir`:
- `blocos`: a frequência em quatro blocos ilustrados, com um cartão de detalhes ligado ao bloco escolhido;
- `calendario`: um calendário mostra as próximas vezes, e os dias são escolhidos tocando nele;
- `lista`: lista de ajustes com o valor atual à direita; cada um abre no lugar (a frequência é um seletor de duas
  colunas). */
import { Alerta, Botao, Icone, Segmentado } from '@geg-labs/react';
import type { NomeIcone } from '@geg-labs/core';
import {
  TITLE_VARIABLES,
  occurrenceTitle,
  occurrencesBetween,
  pendingOccurrences,
  weekday,
} from '@geg/domain';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { CampoData, GradeCalendario } from './calendario';
import { Janela } from './controles';
import { diaRel, fimRegra, hojeIso, resumoRegra, type Regra, type Registro } from './repeticao';
import { INICIO_SEMANA, rotuloPrazo } from './visoes';

export type VarianteRepetir = 'blocos' | 'calendario' | 'lista';
let VARIANTE: VarianteRepetir = 'blocos';
/** Rodada de alternativas: qual desenho o editor usa. */
export const definirVarianteRepetir = (v: VarianteRepetir) => {
  VARIANTE = v;
};

const LETRAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const NOMES_DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESES_LONGOS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];
const DIAS_NO_MES = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const UNIDADES: { v: Regra['freq']; um: string; varios: string; todo: string; adj: string }[] = [
  { v: 'day', um: 'dia', varios: 'dias', todo: 'Todo dia', adj: 'Diária' },
  { v: 'week', um: 'semana', varios: 'semanas', todo: 'Toda semana', adj: 'Semanal' },
  { v: 'month', um: 'mês', varios: 'meses', todo: 'Todo mês', adj: 'Mensal' },
  { v: 'year', um: 'ano', varios: 'anos', todo: 'Todo ano', adj: 'Anual' },
];
const un = (f: Regra['freq'], n: number) => {
  const u = UNIDADES.find((x) => x.v === f)!;
  return n === 1 ? u.um : u.varios;
};
const EXEMPLO_VAR: Record<(typeof TITLE_VARIABLES)[number], string> = {
  Mês: 'dezembro',
  Data: '05/12',
  Ano: '2026',
  Semana: 'semana 51',
};
const p2 = (n: number) => String(n).padStart(2, '0');

/** Regra nova: toda semana no dia da semana de `inicio`. */
function nova(inicio: string, dateRole: Regra['dateRole']): Regra {
  return {
    mode: 'calendar',
    freq: 'week',
    interval: 1,
    weekdays: [weekday(inicio)],
    dateRole,
    start: inicio,
  };
}

/** O que muda as datas das vezes (mudar recomeça hoje); papel da data, término e título não. */
const frequencia = (r: Regra, anoMD: string) =>
  JSON.stringify([
    r.mode,
    r.freq,
    r.interval,
    r.weekdays ?? null,
    r.monthDay ?? null,
    r.freq === 'year' ? anoMD : null,
  ]);

/** Primeiro dia ≥ `de` com mês-dia `md` (anual). */
function proximoAno(md: string, de: string): string {
  const d = `${de.slice(0, 4)}-${md}`;
  return d >= de ? d : `${Number(de.slice(0, 4)) + 1}-${md}`;
}

/* ------------------------------------------------------------------ lógica comum */

interface Props {
  regra?: Regra;
  registros: Registro[];
  /** Título da série (o modelo, com as variáveis). */
  titulo: string;
  /** Primeiro dia de uma regra nova (a data da tarefa, ou hoje). */
  inicio: string;
  papelPadrao: Regra['dateRole'];
  /** Vezes atrasadas que somem se as datas mudarem (a regra recomeça hoje). */
  atrasadas: number;
  celular: boolean;
  aoSalvar: (r: Regra, titulo: string) => void;
  aoRemover: () => void;
  aoFechar: () => void;
}

function useRascunho(p: Props) {
  const hoje = hojeIso();
  const [r, setR] = useState<Regra>(() => p.regra ?? nova(p.inicio, p.papelPadrao));
  const [tit, setTit] = useState(p.titulo);
  const md0 = (p.regra?.start ?? p.inicio).slice(5);
  const [anoMD, setAnoMD] = useState(md0 === '02-29' ? '02-28' : md0);
  const mudar = (m: Partial<Regra>) => setR((x) => ({ ...x, ...m }));
  /** Base do dia da semana/do mês ao trocar a unidade. */
  const base = p.regra ? hoje : p.inicio;
  const mudouDatas =
    !!p.regra && frequencia(p.regra, p.regra.start.slice(5)) !== frequencia(r, anoMD);
  const inicio = p.regra ? (mudouDatas ? hoje : p.regra.start) : p.inicio;
  const final: Regra = {
    ...r,
    start:
      r.freq === 'year' && r.mode === 'calendar' && (mudouDatas || !p.regra)
        ? proximoAno(anoMD, inicio)
        : inicio,
  };
  const proxima = pendingOccurrences(
    final,
    mudouDatas ? [] : p.registros,
    hoje,
    INICIO_SEMANA,
  ).find((x) => x.day >= hoje)?.day;
  const termina: 'nunca' | 'data' | 'vezes' = r.count ? 'vezes' : r.until ? 'data' : 'nunca';
  const mudarUnidade = (v: Regra['freq']) =>
    mudar({
      freq: v,
      weekdays: v === 'week' ? (r.weekdays ?? [weekday(base)]) : undefined,
      monthDay: v === 'month' ? (r.monthDay ?? Number(base.slice(8))) : undefined,
    });
  const alternarDia = (i: number) => {
    const ds = r.weekdays ?? [];
    const x = ds.includes(i) ? ds.filter((d) => d !== i) : [...ds, i].sort();
    if (x.length) mudar({ weekdays: x });
  };
  /** Texto curto dos dias escolhidos (seg e qui · dia 5 · 5 de jan). */
  const textoDias =
    r.freq === 'week'
      ? (r.weekdays ?? []).map((d) => CURTOS[d]).join(', ')
      : r.freq === 'month'
        ? r.monthDay === 31
          ? 'último dia'
          : `dia ${r.monthDay ?? Number(r.start.slice(8))}`
        : r.freq === 'year'
          ? `${Number(anoMD.slice(3))} de ${MESES[Number(anoMD.slice(0, 2)) - 1]}`
          : '';
  return {
    hoje,
    r,
    mudar,
    tit,
    setTit,
    anoMD,
    setAnoMD,
    final,
    proxima,
    termina,
    mudouDatas,
    mudarUnidade,
    alternarDia,
    textoDias,
  };
}
type Rascunho = ReturnType<typeof useRascunho>;

/* ------------------------------------------------------------------ peças */

/** Número com − e + (sem a setinha do navegador). */
function Estepe({
  valor,
  min,
  max,
  rotulo,
  aoMudar,
}: {
  valor: number;
  min: number;
  max: number;
  rotulo: string;
  aoMudar: (n: number) => void;
}) {
  const [txt, setTxt] = useState(String(valor));
  useEffect(() => setTxt(String(valor)), [valor]);
  const por = (n: number) => aoMudar(Math.min(max, Math.max(min, n)));
  const salvar = () => {
    const n = Math.round(Number(txt));
    if (txt && n >= min && n <= max) aoMudar(n);
    else setTxt(String(valor));
  };
  return (
    <span className="rp-estepe" role="group" aria-label={rotulo}>
      <button
        type="button"
        aria-label="Menos"
        disabled={valor <= min}
        onClick={() => por(valor - 1)}
      >
        −
      </button>
      <input
        type="text"
        inputMode="numeric"
        value={txt}
        aria-label={rotulo}
        onChange={(e) => setTxt(e.target.value.replace(/\D/g, ''))}
        onBlur={salvar}
        onKeyDown={(e) => e.key === 'Enter' && salvar()}
      />
      <button
        type="button"
        aria-label="Mais"
        disabled={valor >= max}
        onClick={() => por(valor + 1)}
      >
        +
      </button>
    </span>
  );
}

/** Opções com nome e explicação, uma por linha, com marca de rádio. */
function Escolhas<T extends string>({
  rotulo,
  valor,
  opcoes,
  aoMudar,
  cartao,
}: {
  rotulo: string;
  valor: T;
  opcoes: { v: T; titulo: string; nota: string; extra?: ReactNode }[];
  aoMudar: (v: T) => void;
  /** Em cartões lado a lado (senão, lista). */
  cartao?: boolean;
}) {
  return (
    <div className={cartao ? 'rp-cartoes' : 'rp-escolhas'} role="radiogroup" aria-label={rotulo}>
      {opcoes.map((o) => (
        <div key={o.v} className="rp-escolha" data-marcada={valor === o.v ? '' : undefined}>
          <button
            type="button"
            role="radio"
            aria-checked={valor === o.v}
            className="rp-escolha-btn"
            onClick={() => aoMudar(o.v)}
          >
            <span className="rp-marca" aria-hidden="true" />
            <span className="rp-escolha-txt">
              <b>{o.titulo}</b>
              {o.nota && <span>{o.nota}</span>}
            </span>
          </button>
          {o.extra && valor === o.v && <div className="rp-escolha-extra">{o.extra}</div>}
        </div>
      ))}
    </div>
  );
}

/** Dias da semana em círculos (vários). */
function DiasSemana({ x }: { x: Rascunho }) {
  const ordem = [0, 1, 2, 3, 4, 5, 6].map((i) => (i + INICIO_SEMANA) % 7);
  return (
    <div className="rp-sem" role="group" aria-label="Dias da semana">
      {ordem.map((i) => (
        <button
          key={i}
          type="button"
          aria-pressed={(x.r.weekdays ?? []).includes(i)}
          aria-label={NOMES_DIAS[i]}
          title={NOMES_DIAS[i]}
          onClick={() => x.alternarDia(i)}
        >
          {LETRAS[i]}
        </button>
      ))}
    </div>
  );
}

/** Dia do mês: grade de 1 a 30 e "Último dia" (31 = último dia do mês). */
function GradeMes({ x }: { x: Rascunho }) {
  const atual = x.r.monthDay ?? Number(x.r.start.slice(8));
  return (
    <div className="rp-grade" role="radiogroup" aria-label="Dia do mês">
      {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
        <button
          key={d}
          type="button"
          role="radio"
          aria-checked={atual === d}
          onClick={() => x.mudar({ monthDay: d })}
        >
          {d}
        </button>
      ))}
      <button
        type="button"
        role="radio"
        className="rp-grade-ult"
        aria-checked={atual === 31}
        onClick={() => x.mudar({ monthDay: 31 })}
      >
        Último dia
      </button>
    </div>
  );
}

/** Anual: o mês (grade de 12) e o dia. */
function DataAno({ x }: { x: Rascunho }) {
  const m = Number(x.anoMD.slice(0, 2));
  const d = Number(x.anoMD.slice(3));
  const max = DIAS_NO_MES[m - 1]!;
  return (
    <div className="rp-ano">
      <div className="rp-meses" role="radiogroup" aria-label="Mês">
        {MESES.map((nome, i) => (
          <button
            key={nome}
            type="button"
            role="radio"
            aria-checked={m === i + 1}
            onClick={() => x.setAnoMD(`${p2(i + 1)}-${p2(Math.min(d, DIAS_NO_MES[i]!))}`)}
          >
            {nome}
          </button>
        ))}
      </div>
      <div className="rp-ano-dia">
        <span>Dia</span>
        <Estepe
          valor={d}
          min={1}
          max={max}
          rotulo="Dia"
          aoMudar={(n) => x.setAnoMD(`${p2(m)}-${p2(n)}`)}
        />
        <span className="rp-un">de {MESES_LONGOS[m - 1]}</span>
      </div>
    </div>
  );
}

/** Ilustração de cada frequência: um pedaço de calendário com as vezes marcadas. */
function GlifoFreq({ f }: { f: Regra['freq'] }) {
  const cel = (col: number, lin: number, cheio: boolean, k: string, w = 5, h = 5, gap = 2) => (
    <rect
      key={k}
      x={col * (w + gap)}
      y={lin * (h + gap)}
      width={w}
      height={h}
      rx={1.5}
      className={cheio ? 'g-cheio' : 'g-vazio'}
    />
  );
  const cels: ReactNode[] = [];
  if (f === 'year')
    for (let l = 0; l < 3; l++)
      for (let c = 0; c < 4; c++) cels.push(cel(c, l, l === 0 && c === 1, `${l}${c}`, 10, 7, 3));
  else
    for (let l = 0; l < 3; l++)
      for (let c = 0; c < 7; c++)
        cels.push(
          cel(c, l, f === 'day' ? true : f === 'week' ? c === 1 : l === 0 && c === 4, `${l}${c}`),
        );
  return (
    <svg className="rp-glifo" viewBox="0 0 49 19" aria-hidden="true">
      {cels}
    </svg>
  );
}

/** Calendário com as vezes marcadas; tocar num dia escolhe o dia da regra. */
function Calendario({ x }: { x: Rascunho }) {
  const escolhe = x.r.mode === 'calendar' && x.r.freq !== 'day';
  const escolher = (d: string) => {
    if (x.r.freq === 'week') x.alternarDia(weekday(d));
    else if (x.r.freq === 'month') {
      const [a, m] = d.split('-').map(Number) as [number, number];
      const fim = Number(d.slice(8)) === new Date(Date.UTC(a, m, 0)).getUTCDate() && m !== 2;
      x.mudar({ monthDay: fim && Number(d.slice(8)) >= 30 ? 31 : Number(d.slice(8)) });
    } else if (x.r.freq === 'year') x.setAnoMD(d.slice(5) === '02-29' ? '02-28' : d.slice(5));
  };
  return (
    <GradeCalendario
      inicial={x.proxima ?? x.hoje}
      marcados={(de, ate) =>
        new Set(
          x.r.mode === 'calendar'
            ? occurrencesBetween(x.final, de, ate, INICIO_SEMANA)
            : x.proxima
              ? [x.proxima]
              : [],
        )
      }
      aoEscolher={escolhe ? escolher : undefined}
      nota={
        x.r.mode === 'after_done'
          ? 'A próxima vez depende de quando você concluir a anterior.'
          : x.r.freq === 'week'
            ? 'Toque num dia para incluir ou tirar aquele dia da semana.'
            : x.r.freq === 'month'
              ? 'Toque num dia para escolher o dia do mês.'
              : x.r.freq === 'year'
                ? 'Toque num dia para escolher a data de cada ano.'
                : 'Os dias marcados são as próximas vezes.'
      }
    />
  );
}

/* ------------------------------------------------------------------ partes que se repetem */

const opcoesModo = [
  {
    v: 'calendar' as const,
    titulo: 'Em datas fixas',
    nota: 'Todo dia 5, toda segunda… A data não muda se você atrasar.',
  },
  {
    v: 'after_done' as const,
    titulo: 'Depois de feita',
    nota: 'Conta a partir de quando você conclui. Ex.: trocar a escova 3 meses depois da última troca.',
  },
];
const opcoesPapel = [
  {
    v: 'deadline' as const,
    titulo: 'Prazo',
    nota: 'Passou do dia, fica atrasada e aparece em Prazos.',
  },
  {
    v: 'planned' as const,
    titulo: 'Dia planejado',
    nota: 'Só sugere quando fazer; passar do dia não atrasa.',
  },
];

function OpcoesFim({ x }: { x: Rascunho }) {
  const { r, mudar, hoje } = x;
  return (
    <Escolhas
      rotulo="Até quando"
      valor={x.termina}
      aoMudar={(v) =>
        mudar(
          v === 'nunca'
            ? { until: null, count: null }
            : v === 'data'
              ? { until: r.until ?? hoje, count: null }
              : { until: null, count: r.count ?? 10 },
        )
      }
      opcoes={[
        { v: 'nunca', titulo: 'Sempre', nota: '' },
        {
          v: 'data',
          titulo: 'Até um dia',
          nota: '',
          extra: (
            <CampoData
              valor={r.until}
              min={hoje}
              rotulo="Escolher o último dia"
              abertoDeInicio={!r.until}
              aoEscolher={(d) => mudar({ until: d })}
            />
          ),
        },
        {
          v: 'vezes',
          titulo: 'Um número de vezes',
          nota: '',
          extra: (
            <span className="rp-junto">
              <Estepe
                valor={r.count ?? 10}
                min={1}
                max={999}
                rotulo="Quantas vezes"
                aoMudar={(n) => mudar({ count: n })}
              />
              <span className="rp-un">{r.count === 1 ? 'vez' : 'vezes'}</span>
            </span>
          ),
        },
      ]}
    />
  );
}

function CampoTitulo({ x }: { x: Rascunho }) {
  const campo = useRef<HTMLInputElement>(null);
  const inserir = (v: string) => {
    const el = campo.current;
    const i = el?.selectionStart ?? x.tit.length;
    const j = el?.selectionEnd ?? i;
    const antes = x.tit.slice(0, i);
    const meio = `${antes && !antes.endsWith(' ') ? ' ' : ''}{${v}}`;
    x.setTit(antes + meio + x.tit.slice(j));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(i + meio.length, i + meio.length);
    });
  };
  return (
    <div className="rp-tit">
      <input
        ref={campo}
        className="rp-titulo"
        value={x.tit}
        aria-label="Título de cada vez"
        onChange={(e) => x.setTit(e.target.value)}
      />
      <div className="rp-vars" role="group" aria-label="Inserir no título">
        {TITLE_VARIABLES.map((v) => (
          <button
            key={v}
            type="button"
            className="rp-var"
            title={`Vira o valor de cada vez, ex.: ${EXEMPLO_VAR[v]}`}
            onClick={() => inserir(v)}
          >
            + {v}
          </button>
        ))}
      </div>
      <p className="rp-previa">
        {x.proxima ? (
          <>
            Próxima vez: <b>{occurrenceTitle(x.tit, x.proxima) || '—'}</b>
          </>
        ) : (
          'Não há próxima vez.'
        )}
      </p>
    </div>
  );
}

/** Intervalo numa frase curta: "A cada [− 2 +] semanas" ou "Espera [− 3 +] meses depois de concluir". */
function Intervalo({ x }: { x: Rascunho }) {
  const { r } = x;
  return (
    <div className="rp-intervalo">
      <span>{r.mode === 'calendar' ? 'A cada' : 'Espera'}</span>
      <Estepe
        valor={r.interval}
        min={1}
        max={99}
        rotulo="Intervalo"
        aoMudar={(n) => x.mudar({ interval: n })}
      />
      <span>
        {un(r.freq, r.interval)}
        {r.mode === 'after_done' && ' depois de concluir'}
      </span>
    </div>
  );
}

const Secao = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <section className="rp-sec">
    <h3>{titulo}</h3>
    {children}
  </section>
);

/** Papel da data, término e título, iguais nas alternativas em seções. */
function Restante({ x, cartao }: { x: Rascunho; cartao?: boolean }) {
  return (
    <>
      <Secao titulo="Cada vez tem">
        <Escolhas
          cartao={cartao}
          rotulo="Cada vez tem"
          valor={x.r.dateRole}
          aoMudar={(v) => x.mudar({ dateRole: v })}
          opcoes={opcoesPapel}
        />
      </Secao>
      <Secao titulo="Até quando">
        <OpcoesFim x={x} />
      </Secao>
      <Secao titulo="Título de cada vez">
        <CampoTitulo x={x} />
      </Secao>
    </>
  );
}

/* ------------------------------------------------------------------ alternativa A: blocos */

function CorpoBlocos({ x }: { x: Rascunho }) {
  const { r } = x;
  const detalhe =
    r.mode === 'calendar' && r.freq === 'week' ? (
      <>
        <span className="rp-det-rot">Em quais dias</span>
        <DiasSemana x={x} />
      </>
    ) : r.mode === 'calendar' && r.freq === 'month' ? (
      <>
        <span className="rp-det-rot">Em qual dia do mês</span>
        <GradeMes x={x} />
      </>
    ) : r.mode === 'calendar' && r.freq === 'year' ? (
      <>
        <span className="rp-det-rot">Em qual data</span>
        <DataAno x={x} />
      </>
    ) : null;
  return (
    <>
      <Secao titulo="Como conta">
        <Segmentado
          rotulo="Como conta"
          valor={r.mode}
          aoMudar={(v) => x.mudar({ mode: v as Regra['mode'] })}
          opcoes={[
            { valor: 'calendar', rotulo: 'Em datas fixas' },
            { valor: 'after_done', rotulo: 'Depois de feita' },
          ]}
        />
        <p className="rp-nota">{opcoesModo.find((o) => o.v === r.mode)!.nota}</p>
      </Secao>
      <Secao titulo={r.mode === 'calendar' ? 'Frequência' : 'Quanto tempo depois'}>
        <div className="rp-blocos" role="radiogroup" aria-label="Frequência">
          {UNIDADES.map((u) => (
            <button
              key={u.v}
              type="button"
              role="radio"
              aria-checked={r.freq === u.v}
              className="rp-bloco"
              onClick={() => x.mudarUnidade(u.v)}
            >
              <GlifoFreq f={u.v} />
              <b>
                {r.mode === 'calendar' ? u.todo : u.varios[0]!.toUpperCase() + u.varios.slice(1)}
              </b>
            </button>
          ))}
        </div>
        <div className="rp-det" data-freq={r.freq}>
          {detalhe}
          <Intervalo x={x} />
        </div>
      </Secao>
      <Restante x={x} cartao />
    </>
  );
}

/* ------------------------------------------------------------------ alternativa B: calendário */

function CorpoCalendario({ x, celular }: { x: Rascunho; celular: boolean }) {
  const { r } = x;
  const esquerda = (
    <>
      <Secao titulo="Como conta">
        <Escolhas
          rotulo="Como conta"
          valor={r.mode}
          aoMudar={(v) => x.mudar({ mode: v })}
          opcoes={opcoesModo}
        />
      </Secao>
      <Secao titulo="Frequência">
        <Segmentado
          rotulo="Frequência"
          valor={r.freq}
          aoMudar={(v) => x.mudarUnidade(v as Regra['freq'])}
          opcoes={UNIDADES.map((u) => ({
            valor: u.v,
            rotulo: r.mode === 'calendar' ? u.adj : u.varios[0]!.toUpperCase() + u.varios.slice(1),
          }))}
        />
        <Intervalo x={x} />
        {r.mode === 'calendar' && r.freq !== 'day' && (
          <p className="rp-escolhido">
            <Icone nome="cal" tamanho={14} />
            {r.freq === 'week' ? 'Nos dias: ' : r.freq === 'month' ? 'No ' : 'Em '}
            <b>{x.textoDias}</b>
          </p>
        )}
      </Secao>
    </>
  );
  return (
    <div className="rp-duas">
      {celular ? (
        <>
          <Calendario x={x} />
          {esquerda}
        </>
      ) : (
        <>
          <div className="rp-col">{esquerda}</div>
          <div className="rp-col rp-col--cal">
            <Calendario x={x} />
          </div>
        </>
      )}
      <div className="rp-col-toda">
        <Restante x={x} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ alternativa C: lista */

/** Coluna de um seletor de duas colunas (como uma roda). */
function Roda<T extends string | number>({
  rotulo,
  opcoes,
  valor,
  aoMudar,
}: {
  rotulo: string;
  opcoes: { v: T; r: string }[];
  valor: T;
  aoMudar: (v: T) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>('[aria-selected=true]');
    if (el && ref.current) ref.current.scrollTop = el.offsetTop - ref.current.clientHeight / 2 + 18;
  }, [valor]);
  return (
    <div ref={ref} className="rp-roda" role="listbox" aria-label={rotulo}>
      {opcoes.map((o) => (
        <button
          key={String(o.v)}
          type="button"
          role="option"
          aria-selected={o.v === valor}
          onClick={() => aoMudar(o.v)}
        >
          {o.r}
        </button>
      ))}
    </div>
  );
}

function CorpoLista({ x }: { x: Rascunho }) {
  const { r } = x;
  const [aberta, setAberta] = useState<string | null>('freq');
  const linha = (id: string, icone: NomeIcone, rotulo: string, valor: string, corpo: ReactNode) => (
    <div className="rp-li" data-aberta={aberta === id ? '' : undefined}>
      <button
        type="button"
        className="rp-li-cab"
        aria-expanded={aberta === id}
        onClick={() => setAberta(aberta === id ? null : id)}
      >
        <span className="rp-li-ic">
          <Icone nome={icone} tamanho={16} />
        </span>
        <span className="rp-li-rot">{rotulo}</span>
        <span className="rp-li-val">{valor}</span>
        <Icone nome="chev" tamanho={16} />
      </button>
      {aberta === id && <div className="rp-li-corpo">{corpo}</div>}
    </div>
  );
  const freqTxt =
    r.mode === 'after_done'
      ? `${r.interval} ${un(r.freq, r.interval)} depois`
      : r.interval === 1
        ? UNIDADES.find((u) => u.v === r.freq)!.todo
        : `A cada ${r.interval} ${un(r.freq, r.interval)}`;
  return (
    <div className="rp-lista">
      {linha(
        'modo',
        'refresh',
        'Como conta',
        r.mode === 'calendar' ? 'Em datas fixas' : 'Depois de feita',
        <Escolhas
          rotulo="Como conta"
          valor={r.mode}
          aoMudar={(v) => x.mudar({ mode: v })}
          opcoes={opcoesModo}
        />,
      )}
      {linha(
        'freq',
        'timer',
        'Frequência',
        freqTxt,
        <div className="rp-rodas">
          <span className="rp-rodas-rot">{r.mode === 'calendar' ? 'A cada' : 'Espera'}</span>
          <Roda
            rotulo="Quantos"
            valor={r.interval}
            aoMudar={(n) => x.mudar({ interval: n })}
            opcoes={Array.from({ length: 30 }, (_, i) => ({ v: i + 1, r: String(i + 1) }))}
          />
          <Roda
            rotulo="Unidade"
            valor={r.freq}
            aoMudar={(v) => x.mudarUnidade(v)}
            opcoes={UNIDADES.map((u) => ({ v: u.v, r: un(u.v, r.interval) }))}
          />
          {r.mode === 'after_done' && <span className="rp-rodas-rot">depois de concluir</span>}
        </div>,
      )}
      {r.mode === 'calendar' &&
        r.freq !== 'day' &&
        linha(
          'dias',
          'cal',
          r.freq === 'week' ? 'Em quais dias' : r.freq === 'month' ? 'Dia do mês' : 'Data',
          x.textoDias,
          r.freq === 'week' ? (
            <DiasSemana x={x} />
          ) : r.freq === 'month' ? (
            <GradeMes x={x} />
          ) : (
            <DataAno x={x} />
          ),
        )}
      {linha(
        'papel',
        'bell',
        'Cada vez tem',
        r.dateRole === 'deadline' ? 'Prazo' : 'Dia planejado',
        <Escolhas
          rotulo="Cada vez tem"
          valor={r.dateRole}
          aoMudar={(v) => x.mudar({ dateRole: v })}
          opcoes={opcoesPapel}
        />,
      )}
      {linha('fim', 'check', 'Até quando', fimRegra(x.final), <OpcoesFim x={x} />)}
      {linha('titulo', 'tag', 'Título de cada vez', x.tit, <CampoTitulo x={x} />)}
    </div>
  );
}

/* ------------------------------------------------------------------ editor */

export function EditorRepetir(p: Props) {
  const x = useRascunho(p);
  const v = VARIANTE;
  const rodape = (
    <>
      {p.regra && (
        <Botao variante="fantasma" neutro aoPressionar={p.aoRemover}>
          Não repetir mais
        </Botao>
      )}
      <span className="rp-esp" />
      <Botao variante="fantasma" aoPressionar={p.aoFechar}>
        Cancelar
      </Botao>
      <Botao
        variante="primario"
        desativado={!!p.titulo.trim() && !x.tit.trim()}
        aoPressionar={() => p.aoSalvar(x.final, x.tit.trim())}
      >
        Salvar
      </Botao>
    </>
  );
  return (
    <Janela
      titulo="Repetir"
      celular={p.celular}
      aoFechar={p.aoFechar}
      rodape={rodape}
      classe={`janela--rp janela--${v}`}
    >
      <div className="rp-resumo" aria-live="polite">
        <Icone nome="refresh" tamanho={18} />
        <span className="rp-resumo-txt">
          <b>{resumoRegra(x.final)}</b>
          <span>
            {x.r.dateRole === 'deadline' ? 'Prazo' : 'Dia planejado'} · {fimRegra(x.final)}
            {x.proxima && ` · próxima ${rotuloPrazo(diaRel(x.proxima)).toLowerCase()}`}
          </span>
        </span>
      </div>
      {v === 'blocos' && <CorpoBlocos x={x} />}
      {v === 'calendario' && <CorpoCalendario x={x} celular={p.celular} />}
      {v === 'lista' && <CorpoLista x={x} />}
      {x.mudouDatas && p.atrasadas > 0 && (
        <Alerta tom="aviso" titulo="As datas recomeçam hoje" className="rp-alerta">
          {p.atrasadas === 1
            ? 'A vez atrasada da regra antiga deixa de aparecer.'
            : `As ${p.atrasadas} vezes atrasadas da regra antiga deixam de aparecer.`}{' '}
          O que já foi feito continua no histórico.
        </Alerta>
      )}
    </Janela>
  );
}
