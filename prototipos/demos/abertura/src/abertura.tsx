/* Variações da A (escolhida em 2026-12-26): o laranja se abre em cobrinhas e o app aparece por trás. Todas começam do que o Android mostra
sozinho ao tocar no ícone (laranja com a marca parada no centro), para não haver salto. Duram perto de 1 s e tocam enquanto os dados
chegam. As versões B e C da primeira rodada estão no commit anterior desta pasta. */
import { tracosCobrinha } from '@geg-labs/core';
import type { CSSProperties } from 'react';
import { Glifo } from '../../src/marca/logo';

export type Versao = 'A1' | 'A2' | 'A3' | 'A4';
const { caixa, tracos } = tracosCobrinha('atravessa', 0.3, 20);
const DUAS = { caixa: `0 0 ${caixa[0]} ${caixa[1]}`, ds: tracos.map((t) => t.d) };
/** Uma cobra só, de cima a baixo, em S. */
const UMA = {
  caixa: '0 0 390 844',
  ds: ['M-60 90 C 120 -10, 460 60, 400 230 S -40 300, 0 470 S 440 520, 390 670 S 120 850, -70 790'],
};
const ONDA = 'C 90 330, 130 540, 220 450 S 330 330, 430 400';

const Tracos = ({ ds }: { ds: string[] }) => (
  <>
    {ds.map((d, i) => (
      <path key={i} d={d} pathLength={1} style={{ '--i': i } as CSSProperties} />
    ))}
  </>
);
const TUDO = { x: -400, y: -700, width: 1300, height: 2300 };
/** O laranja com furos na forma das cobrinhas: o que se vê por eles é o app. */
const Furado = ({ id, forma }: { id: string; forma: typeof DUAS }) => (
  <svg className="ab-tela" viewBox={forma.caixa} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <mask id={id} maskUnits="userSpaceOnUse" {...TUDO}>
      <rect {...TUDO} fill="#fff" />
      <g className="ab-furos">
        <Tracos ds={forma.ds} />
      </g>
    </mask>
    <g mask={`url(#${id})`}>
      <rect className="ab-cor" {...TUDO} />
      <g className="ab-rastro">
        <Tracos ds={forma.ds} />
      </g>
    </g>
  </svg>
);

export function Abertura({ v }: { v: Versao }) {
  return (
    <div className={`ab ab-${v.toLowerCase()}`}>
      {v === 'A4' ? (
        <svg className="ab-tela" viewBox="0 0 390 844" preserveAspectRatio="none" aria-hidden="true">
          <path className="ab-cima" d={`M-40 -200 V 430 ${ONDA} V -200 Z`} />
          <path className="ab-baixo" d={`M-40 1044 V 430 ${ONDA} V 1044 Z`} />
          <path className="ab-fresta" d={`M-40 430 ${ONDA}`} pathLength={1} />
        </svg>
      ) : (
        <Furado id={`ab-${v}`} forma={v === 'A2' ? UMA : DUAS} />
      )}
      <div className="ab-marca">
        <Glifo tamanho={84} />
        {v === 'A3' && <p className="ab-nome">GEG Tracker</p>}
      </div>
    </div>
  );
}
