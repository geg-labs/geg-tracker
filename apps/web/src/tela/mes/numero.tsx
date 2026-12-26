/* Um número grande, o rótulo curto que se lê com ele e a explicação como legenda, entre ele e o gráfico ou a lista. */
import type { ReactNode } from 'react';

export const Numero = ({ valor, children }: { valor: ReactNode; children: ReactNode }) => (
  <p className="rv-num">
    <b>{valor}</b>
    <span>{children}</span>
  </p>
);
export const Legenda = ({ children }: { children: ReactNode }) => (
  <p className="rv-leg">{children}</p>
);
