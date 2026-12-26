/* Variações da A3 (2026-12-26): cobrinhas claras passam com o nome do app, e a tela se abre por dentro delas. Todas começam do que o Android mostra
sozinho ao tocar no ícone (laranja com a marca parada no centro), para não haver salto. Duram perto de 1 s e tocam enquanto os dados
chegam. As rodadas anteriores (A, B e C; A1 a A4) estão no histórico desta pasta. */
import { tracosCobrinha } from '@geg-labs/core';
import type { CSSProperties } from 'react';
import { Glifo } from '../../src/marca/logo';

export type Versao = '1' | '2' | '3' | '4';
const { caixa, tracos } = tracosCobrinha('atravessa', 0.3, 20);
const DUAS = { caixa: `0 0 ${caixa[0]} ${caixa[1]}`, ds: tracos.map((t) => t.d) };
/** Uma cobra só, de cima a baixo, em S. */
const UMA = {
  caixa: '0 0 390 844',
  ds: ['M-60 90 C 120 -10, 460 60, 400 230 S -40 300, 0 470 S 440 520, 390 670 S 120 850, -70 790'],
};

const Tracos = ({ ds }: { ds: string[] }) => (
  <>
    {ds.map((d, i) => (
      <path key={i} d={d} pathLength={1} style={{ '--i': i } as CSSProperties} />
    ))}
  </>
);
const TUDO = { x: -400, y: -700, width: 1300, height: 2300 };
/** O laranja com furos na forma das cobrinhas: o que se vê por eles é o app. */
const Furado = ({ id, forma, aneis = 1 }: { id: string; forma: typeof DUAS; aneis?: number }) => (
  <svg className="ab-tela" viewBox={forma.caixa} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <mask id={id} maskUnits="userSpaceOnUse" {...TUDO}>
      <rect {...TUDO} fill="#fff" />
      <g className="ab-furos">
        <Tracos ds={forma.ds} />
      </g>
    </mask>
    <g mask={`url(#${id})`}>
      <rect className="ab-cor" {...TUDO} />
      {Array.from({ length: aneis }, (_, k) => (
        <g key={k} className="ab-rastro" style={{ '--k': k } as CSSProperties}>
          <Tracos ds={forma.ds} />
        </g>
      ))}
    </g>
  </svg>
);

export function Abertura({ v }: { v: Versao }) {
  return (
    <div className={`ab ab-${v}`}>
      <Furado id={`ab-m${v}`} forma={v === '3' ? UMA : DUAS} aneis={v === '2' ? 3 : 1} />
      <div className="ab-marca">
        <Glifo tamanho={84} />
        <p className="ab-nome">GEG Tracker</p>
      </div>
    </div>
  );
}
