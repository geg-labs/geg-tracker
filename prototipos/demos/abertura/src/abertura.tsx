/* As três aberturas. Todas começam do que o Android mostra sozinho ao tocar no ícone (uma cor e a marca parada no centro), para não
haver salto, e terminam no app. Duram perto de 1 s e não atrasam nada: tocam enquanto os dados chegam. */
import { tracosCobrinha } from '@geg-labs/core';
import type { CSSProperties } from 'react';
import { Glifo } from '../../src/marca/logo';

export type Versao = 'A' | 'B' | 'C';
const { caixa, tracos } = tracosCobrinha('atravessa', 0.3, 20);
const Cobras = () => (
  <>
    {tracos.map((t, i) => (
      <path key={i} d={t.d} pathLength={1} style={{ '--i': i } as CSSProperties} />
    ))}
  </>
);
const Nome = () => <p className="ab-nome">GEG Tracker</p>;

export function Abertura({ v }: { v: Versao }) {
  const caixaSvg = {
    viewBox: `0 0 ${caixa[0]} ${caixa[1]}`,
    preserveAspectRatio: 'xMidYMid slice',
    'aria-hidden': true,
  } as const;
  if (v === 'B')
    return (
      <div className="ab ab-b">
        <svg className="ab-cobras" {...caixaSvg}>
          <Cobras />
        </svg>
        <div className="ab-marca">
          <Glifo tamanho={84} />
          <Nome />
        </div>
      </div>
    );
  if (v === 'C')
    return (
      <div className="ab ab-c">
        <div className="ab-marca">
          <svg className="ab-barras" width="84" height="84" viewBox="0 0 116 116" aria-hidden="true">
            <rect x="0" y="36" width="29" height="80" />
            <rect x="44" y="0" width="28" height="116" />
            <rect x="87" y="65" width="29" height="51" />
          </svg>
          <Nome />
        </div>
      </div>
    );
  return (
    <div className="ab ab-a">
      <svg className="ab-abre" {...caixaSvg}>
        <mask id="ab-mascara" maskUnits="userSpaceOnUse" x="-300" y="-600" width="1100" height="1500">
          <rect x="-300" y="-600" width="1100" height="1500" fill="#fff" />
          <g className="ab-furos">
            <Cobras />
          </g>
        </mask>
        <rect className="ab-cor" x="-300" y="-600" width="1100" height="1500" mask="url(#ab-mascara)" />
      </svg>
      <div className="ab-marca">
        <Glifo tamanho={84} />
      </div>
    </div>
  );
}
