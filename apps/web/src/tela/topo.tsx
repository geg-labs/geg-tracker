/* O cabeçalho de toda tela: a linha do título e a das abas, com alturas fixas (base.css). O que entra à direita do título ou das
abas não muda a altura: trocar de tela não pode mexer as abas de lugar. */
import type { ReactNode } from 'react';

export function Topo({
  titulo,
  lado,
  children,
}: {
  /** O `h2`. */ titulo: ReactNode;
  /** À direita do título. */ lado?: ReactNode;
  /** A linha das abas (`LinhaTopo`). */ children?: ReactNode;
}) {
  return (
    <header className="cabeca">
      <div className="topo-tit">
        {titulo}
        {lado}
      </div>
      {children}
    </header>
  );
}
/** As abas e o que fica à direita delas. */
export const LinhaTopo = ({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) => <div className={`topo-abas ${className}`}>{children}</div>;
