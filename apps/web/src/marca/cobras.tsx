/* Cobrinhas da identidade (traços do design system, posição "atravessa"), com dois movimentos locais: `deriva`
(deslizam devagar, para o painel do login) e `desenho` (são traçadas na tela, para a animação de entrar).
O DS desenha a Cobrinha parada; o movimento é proposta em DESIGN_FEEDBACK. */
import { tracosCobrinha } from '@geg-labs/core';
import { useGeg } from '@geg-labs/react';
import type { CSSProperties } from 'react';

export function Cobras({
  movimento,
  largura = 1,
  className,
}: {
  movimento?: 'deriva' | 'desenho';
  /** Multiplica a espessura dos traços. */
  largura?: number;
  className?: string;
}) {
  const { tema } = useGeg();
  const { caixa, tracos } = tracosCobrinha(
    'atravessa',
    tema.cobrinha.opacidade,
    tema.cobrinha.traco,
  );
  return (
    <svg
      className={['cobras', className].filter(Boolean).join(' ')}
      data-movimento={movimento}
      viewBox={`0 0 ${caixa[0]} ${caixa[1]}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      {tracos.map((t, i) => (
        <path
          key={i}
          d={t.d}
          stroke="currentColor"
          strokeOpacity={movimento === 'desenho' ? 1 : t.opacidade}
          strokeWidth={t.largura * largura}
          strokeLinecap="round"
          fill="none"
          pathLength={1}
          style={{ '--i': i } as CSSProperties}
        />
      ))}
    </svg>
  );
}
