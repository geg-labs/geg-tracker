/* Editor da regra de repetição: janela grande que abre direto do campo "Repetir" (detalhe e criação rápida).
DOMAIN.md §3 "Recorrência". Edita um rascunho: "Salvar" aplica tudo de uma vez, "Cancelar" descarta.


Desenho escolhido na rodada 3 (alternativa "lista"): lista de ajustes com o valor atual à direita; cada um abre no
lugar, e os mais usados (frequência e dias) já começam abertos. */
import { Alerta, Botao, Icone } from '@geg-labs/react';
import { TITLE_VARIABLES, occurrenceTitle, pendingOccurrences, weekday } from '@geg/domain';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { CampoData } from './calendario';
import { Ic, type NomeIconeApp } from './icones';
import { Janela } from './controles';
import { diaRel, fimRegra, hojeIso, resumoRegra, type Regra, type Registro } from './repeticao';
import { INICIO_SEMANA, rotuloPrazo } from './visoes';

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
}: {
  rotulo: string;
  valor: T;
  opcoes: { v: T; titulo: string; nota: string; extra?: ReactNode }[];
  aoMudar: (v: T) => void;
}) {
  return (
    <div className="rp-escolhas" role="radiogroup" aria-label={rotulo}>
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

/* ------------------------------------------------------------------ lista */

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
  // Abertos de início: o que quase sempre se ajusta (frequência e dias). O resto mostra o valor e abre ao tocar.
  const [abertas, setAbertas] = useState<ReadonlySet<string>>(() => new Set(['freq', 'dias']));
  const alternar = (id: string) =>
    setAbertas((a) => {
      const n = new Set(a);
      if (!n.delete(id)) n.add(id);
      return n;
    });
  const linha = (
    id: string,
    icone: NomeIconeApp,
    rotulo: string,
    valor: string,
    corpo: ReactNode,
  ) => (
    <div className="rp-li" data-aberta={abertas.has(id) ? '' : undefined}>
      <button
        type="button"
        className="rp-li-cab"
        aria-expanded={abertas.has(id)}
        onClick={() => alternar(id)}
      >
        <span className="rp-li-ic">
          <Ic nome={icone} tamanho={16} />
        </span>
        <span className="rp-li-rot">{rotulo}</span>
        <span className="rp-li-val">{valor}</span>
        <Icone nome="chev" tamanho={16} />
      </button>
      {abertas.has(id) && <div className="rp-li-corpo">{corpo}</div>}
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
        'repetir',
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
      classe="janela--rp janela--lista"
    >
      <div className="rp-resumo" aria-live="polite">
        <Ic nome="repetir" tamanho={18} />
        <span className="rp-resumo-txt">
          <b>{resumoRegra(x.final)}</b>
          <span>
            {x.r.dateRole === 'deadline' ? 'Prazo' : 'Dia planejado'} · {fimRegra(x.final)}
            {x.proxima && ` · próxima ${rotuloPrazo(diaRel(x.proxima)).toLowerCase()}`}
          </span>
        </span>
      </div>
      <CorpoLista x={x} />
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
