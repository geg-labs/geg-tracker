/* Um número grande e o que ele quer dizer. Em escolha: a explicação inteira antes dele, só um rótulo curto ao lado, ou como está no site. */
import { createContext, useContext, type ReactNode } from 'react';

export type JeitoNumero = 'site' | 'antes' | 'curto';
export const JeitoDoNumero = createContext<JeitoNumero>('site');

export function Numero({
  frase,
  valor,
  curto,
  extra,
  site,
}: {
  /** Explica o número sozinha, antes dele. */ frase?: string;
  valor: ReactNode;
  /** Duas ou três palavras que se leem com o número. */ curto: string;
  /** A conta ou a comparação. */ extra?: ReactNode;
  site: ReactNode;
}) {
  const jeito = useContext(JeitoDoNumero);
  if (jeito === 'site')
    return (
      <p className="rv-num">
        <b>{valor}</b>
        <span>{site}</span>
      </p>
    );
  return jeito === 'antes' ? (
    <>
      {frase && <p className="rv-frase">{frase}</p>}
      <p className="rv-num">
        <b>{valor}</b>
        <span>{extra}</span>
      </p>
    </>
  ) : (
    <>
      <p className="rv-num" data-curto="">
        <b>{valor}</b>
        <strong>{curto}</strong>
      </p>
      {extra && <p className="rv-extra">{extra}</p>}
    </>
  );
}
