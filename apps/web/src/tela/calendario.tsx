/* Calendário do app: substitui o seletor de data nativo do sistema em todo lugar que pede um dia (prazo, planejar,
"até um dia" da repetição) e mostra as vezes no editor Repetir. Dias em `YYYY-MM-DD`; a semana começa no dia
escolhido nas preferências (INICIO_SEMANA). */
import { Icone } from '@geg-labs/react';
import { weekday } from '@geg/domain';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { hojeIso } from './repeticao';
import { DIAS, INICIO_SEMANA, MESES } from './visoes';

const LETRAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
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
const p2 = (n: number) => String(n).padStart(2, '0');

/** "qui, 5 nov" (com o ano se não for o deste ano). */
export function dataLonga(d: string): string {
  const [a, m, dd] = d.split('-').map(Number) as [number, number, number];
  const ano = a !== Number(hojeIso().slice(0, 4)) ? ` ${a}` : '';
  return `${DIAS[weekday(d)]}, ${dd} ${MESES[m - 1]}${ano}`;
}

/**
 * Um mês em grade. `marcados`: dias em destaque (vezes de uma repetição); `selecionado`: o dia escolhido.
 * Sem `aoEscolher`, os dias não são clicáveis.
 */
export function GradeCalendario({
  inicial,
  selecionado,
  marcados,
  min,
  aoEscolher,
  nota,
  mesControlado,
}: {
  /** Mês mostrado de início (qualquer dia dele). */
  inicial: string;
  selecionado?: string | null;
  marcados?: (primeiro: string, ultimo: string) => Set<string>;
  min?: string;
  aoEscolher?: (d: string) => void;
  nota?: ReactNode;
  /** Mês controlado por fora (opcional). */
  mesControlado?: [string, (m: string) => void];
}) {
  const proprio = useState(inicial.slice(0, 7));
  const [mes, setMes] = mesControlado ?? proprio;
  const hoje = hojeIso();
  const [a, m] = mes.split('-').map(Number) as [number, number];
  const primeiro = `${mes}-01`;
  const ultimo = `${mes}-${p2(new Date(Date.UTC(a, m, 0)).getUTCDate())}`;
  const vezes = marcados?.(primeiro, ultimo) ?? new Set<string>();
  const recuo = (weekday(primeiro) - INICIO_SEMANA + 7) % 7;
  const dias: (string | null)[] = [
    ...Array.from({ length: recuo }, () => null),
    ...Array.from({ length: Number(ultimo.slice(8)) }, (_, i) => `${mes}-${p2(i + 1)}`),
  ];
  const andar = (n: number) => {
    const t = a * 12 + (m - 1) + n;
    setMes(`${Math.floor(t / 12)}-${p2((t % 12) + 1)}`);
  };
  const ordem = [0, 1, 2, 3, 4, 5, 6].map((i) => (i + INICIO_SEMANA) % 7);
  return (
    <div className="cal">
      <div className="cal-cab">
        <button type="button" aria-label="Mês anterior" onClick={() => andar(-1)}>
          <Icone nome="chev" tamanho={16} />
        </button>
        <b aria-live="polite">
          {MESES_LONGOS[m - 1]} {a}
        </b>
        <button type="button" aria-label="Próximo mês" onClick={() => andar(1)}>
          <Icone nome="chev" tamanho={16} />
        </button>
      </div>
      <div className="cal-grade" role="group" aria-label={`${MESES_LONGOS[m - 1]} de ${a}`}>
        {ordem.map((i) => (
          <span key={`c${i}`} className="cal-sem" aria-hidden="true">
            {LETRAS[i]}
          </span>
        ))}
        {dias.map((d, i) =>
          d ? (
            <button
              key={d}
              type="button"
              className="cal-dia"
              data-vez={vezes.has(d) ? '' : undefined}
              data-hoje={d === hoje ? '' : undefined}
              data-passado={d < hoje ? '' : undefined}
              aria-pressed={selecionado ? d === selecionado : undefined}
              aria-current={d === hoje ? 'date' : undefined}
              disabled={!aoEscolher || (!!min && d < min)}
              aria-label={`${dataLonga(d)}${vezes.has(d) ? ', tem vez' : ''}`}
              onClick={() => aoEscolher?.(d)}
            >
              {Number(d.slice(8))}
            </button>
          ) : (
            <span key={`v${i}`} />
          ),
        )}
      </div>
      {nota && <p className="cal-nota">{nota}</p>}
    </div>
  );
}

/**
 * Campo de data: um botão com o dia escolhido que abre o calendário logo abaixo, no lugar (dentro do painel ou da
 * folha), em vez do seletor nativo do sistema.
 */
export function CampoData({
  valor,
  aoEscolher,
  min,
  rotulo = 'Escolher dia',
  abertoDeInicio,
}: {
  valor?: string | null;
  aoEscolher: (d: string) => void;
  min?: string;
  rotulo?: string;
  abertoDeInicio?: boolean;
}) {
  const [aberto, setAberto] = useState(!!abertoDeInicio);
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (aberto && !abertoDeInicio) caixa.current?.scrollIntoView?.({ block: 'nearest' });
  }, [aberto, abertoDeInicio]);
  return (
    <div className="cd" ref={caixa} data-aberto={aberto ? '' : undefined}>
      <button
        type="button"
        className="cd-gat"
        aria-expanded={aberto}
        onClick={() => setAberto((x) => !x)}
      >
        <Icone nome="cal" tamanho={16} />
        <span className={valor ? 'cd-val' : 'cd-vazio'}>{valor ? dataLonga(valor) : rotulo}</span>
        <Icone nome="chev" tamanho={14} />
      </button>
      {aberto && (
        <GradeCalendario
          inicial={valor ?? hojeIso()}
          selecionado={valor}
          min={min}
          aoEscolher={(d) => {
            aoEscolher(d);
            setAberto(false);
          }}
        />
      )}
    </div>
  );
}
