/* Abertura: as cobrinhas claras passam com a marca e o nome (escolhida: a 1 das variações da A3, 2026-12-26). O usuário não gostou do app
se revelando por dentro delas; aqui estão três passagens simples para o app. Todas começam do que o Android mostra sozinho ao tocar no
ícone (a cor com a marca parada no centro), para não haver salto. As rodadas anteriores estão no histórico desta pasta. */
import { tracosCobrinha } from '@geg-labs/core';
import type { CSSProperties } from 'react';
import { Glifo } from '../../src/marca/logo';

export type Versao = '1' | '2' | '3';
const { caixa, tracos } = tracosCobrinha('atravessa', 0.3, 20);

export function Abertura({ v }: { v: Versao }) {
  return (
    <div className={`ab ab-${v}`}>
      <svg
        className="ab-tela"
        viewBox={`0 0 ${caixa[0]} ${caixa[1]}`}
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        {tracos.map((t, i) => (
          <path key={i} d={t.d} pathLength={1} style={{ '--i': i } as CSSProperties} />
        ))}
      </svg>
      <div className="ab-marca">
        <Glifo tamanho={84} />
        <p className="ab-nome">GEG Tracker</p>
      </div>
    </div>
  );
}
