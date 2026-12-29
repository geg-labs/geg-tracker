/* Escolher o ícone de uma área ou de um hábito: busca por nome ou assunto e a grade. O nome aparece na hora ao apontar ou
focar, fora do painel, para a rolagem não o cortar. */
import { Icone } from '@geg-labs/react';
import { useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { buscarIcones, IconeDeArea, type NomeIconeArea } from './icones';
import './seletor-icone.css';

export function SeletorIcone({
  valor,
  aoEscolher,
  tom,
}: {
  valor: NomeIconeArea;
  aoEscolher: (n: NomeIconeArea) => void;
  /** Cor do escolhido. */ tom?: string;
}) {
  const [busca, setBusca] = useState('');
  const [dica, setDica] = useState<{ nome: string; x: number; y: number; em: Element } | null>(
    null,
  );
  const grade = useRef<HTMLDivElement>(null);
  const achados = buscarIcones(busca);
  const mostrar = (nome: string, b: HTMLElement) => {
    const r = b.getBoundingClientRect();
    setDica({ nome, x: r.left + r.width / 2, y: r.top, em: b.closest('.pagina') ?? document.body });
  };
  const sumir = () => setDica(null);
  return (
    <div className="si" style={tom ? ({ '--si-tom': tom } as CSSProperties) : undefined}>
      <label className="si-busca">
        <Icone nome="search" tamanho={15} />
        <input
          type="search"
          aria-label="Buscar ícone"
          placeholder="Buscar ícone"
          value={busca}
          onChange={(e) => {
            setBusca(e.target.value);
            sumir();
            grade.current?.scrollTo(0, 0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && busca) {
              e.stopPropagation();
              setBusca('');
            } else if (e.key === 'Enter' && busca.trim() && achados[0]) {
              e.preventDefault();
              aoEscolher(achados[0][0]);
            }
          }}
        />
      </label>
      <div
        ref={grade}
        className="si-grade"
        role="radiogroup"
        aria-label="Ícone"
        onScroll={sumir}
        onPointerLeave={sumir}
      >
        {achados.map(([n, nome]) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={n === valor}
            aria-label={nome}
            onPointerEnter={(e) => e.pointerType === 'mouse' && mostrar(nome, e.currentTarget)}
            onFocus={(e) =>
              e.currentTarget.matches(':focus-visible') && mostrar(nome, e.currentTarget)
            }
            onBlur={sumir}
            onClick={() => aoEscolher(n)}
          >
            <IconeDeArea nome={n} tamanho={18} estilo="contorno" />
          </button>
        ))}
        {!achados.length && <p>Nenhum ícone com esse nome.</p>}
      </div>
      {dica &&
        createPortal(
          <span className="si-dica" style={{ left: dica.x, top: dica.y }} aria-hidden="true">
            {dica.nome}
          </span>,
          dica.em,
        )}
    </div>
  );
}
