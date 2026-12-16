import type { CSSProperties } from 'react';
import { amplitudeAssenta, caminhoOnda } from '@geg-labs/core';

export type EstiloBarra = 'fina' | 'tingida' | 'segmentada' | 'onda';
export type CorProg = 'area' | 'neutra';
/** Acima deste total, a segmentada mostra este número de segmentos e arredonda os preenchidos. */
export const MAX_SEGMENTOS = 6;
export type NumProg = 'pct' | 'cont' | 'nenhum';
export type Prog = { feitas: number; total: number };
/** Tons da área (tonsDaArea): forte ≥ 3:1 contra a superfície e o suave. */
export type TonsProg = { forte: string; suave: string };

export const fracao = (p: Prog) => (p.total ? p.feitas / p.total : 0);

/** Onda suave e parada: amplitude de 1 px (metade da cobrinha), traço de 2 px, sem animação; assenta em 100%. */
function OndaSuave({ v }: { v: number }) {
  const w = 48,
    y = 4,
    x1 = v * w,
    amp = amplitudeAssenta(v, 1);
  return (
    <svg className="pg-onda" viewBox={`0 0 ${w} 8`} width={w} height="8" aria-hidden="true">
      {x1 < w && (
        <path
          className="pg-trilho-linha"
          d={`M${Math.min(w - 1, x1 + 3)} ${y}H${w - 1}`}
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />
      )}
      {x1 > 0 && (
        <path
          d={caminhoOnda(1, Math.max(1, x1 - 1), y, amp, 10, 0, 1)}
          stroke="var(--pg-cor)"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />
      )}
    </svg>
  );
}

/** Barra segmentada: um segmento por item até MAX_SEGMENTOS. Acima disso, MAX_SEGMENTOS segmentos, com os
preenchidos arredondados (7/18 → 2 de 6); nunca mostra cheio antes de 100% nem vazio depois do primeiro item. */
export function segmentos(p: Prog): { n: number; cheios: number } {
  if (p.total <= MAX_SEGMENTOS) return { n: p.total, cheios: p.feitas };
  let cheios = Math.round(fracao(p) * MAX_SEGMENTOS);
  if (p.feitas > 0) cheios = Math.max(1, cheios);
  if (p.feitas < p.total) cheios = Math.min(MAX_SEGMENTOS - 1, cheios);
  return { n: MAX_SEGMENTOS, cheios };
}
function Segmentos({ p }: { p: Prog }) {
  const { n, cheios } = segmentos(p);
  return (
    <span className="pg-segs" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <i key={i} data-feito={i < cheios || undefined} />
      ))}
    </span>
  );
}

/** Progresso de objetivo ou de tarefa com subtarefas, na cor da área. Sem `p`, a célula fica vazia. */
export function IndicadorProg({
  p,
  v,
  num,
  cor,
  titulo,
  tons,
}: {
  p?: Prog;
  v: EstiloBarra;
  num: NumProg;
  cor: CorProg;
  titulo: string;
  tons?: TonsProg;
}) {
  if (!p) return null;
  const frac = fracao(p);
  const pct = Math.round(frac * 100);
  const estilo = (
    cor === 'area' && tons ? { '--pg-cor': tons.forte, '--pg-suave': tons.suave } : undefined
  ) as CSSProperties | undefined;
  return (
    <span
      className="pg"
      data-v={v}
      data-cor={cor}
      style={estilo}
      role="img"
      aria-label={`Progresso de ${titulo}: ${p.feitas} de ${p.total}, ${pct}%`}
      title={`${p.feitas} de ${p.total} · ${pct}%`}
    >
      {(v === 'fina' || v === 'tingida') && (
        <span className="pg-trilho" aria-hidden="true">
          <i style={{ width: `${pct}%` }} />
        </span>
      )}
      {v === 'segmentada' && <Segmentos p={p} />}
      {v === 'onda' && <OndaSuave v={frac} />}
      {num !== 'nenhum' && (
        <span className="pg-num">{num === 'pct' ? `${pct}%` : `${p.feitas}/${p.total}`}</span>
      )}
    </span>
  );
}
