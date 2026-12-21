import { Icone } from '@geg-labs/react';
import type { NomeIcone } from '@geg-labs/core';

/** Versões preenchidas dos ícones de área. O conjunto do DS só tem contorno (proposta ao DS: variante cheia).
`cheio`: forma preenchida na cor da área · `recorte`: detalhes desenhados na cor do fundo, por cima. */
const CHEIOS: Partial<
  Record<NomeIcone, { cheio: string; recorte?: string; furo?: [number, number, number] }>
> = {
  heart: { cheio: 'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z' },
  folder: { cheio: 'M3 6h6l2 2h10v11H3z' },
  leaf: { cheio: 'M5 19C5 9 11 4 20 4c0 9-5 15-15 15z', recorte: 'M6.5 17.5l7-7' },
  book: { cheio: 'M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z', recorte: 'M6.2 19H20' },
  globe: {
    cheio: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z',
    recorte: 'M4 12h16M12 4c2.6 3 2.6 13 0 16M12 4c-2.6 3-2.6 13 0 16',
  },
  img: {
    cheio: 'M3 5h18v14H3z',
    recorte: 'M8 10.6a1.6 1.6 0 1 0 0-3.2a1.6 1.6 0 0 0 0 3.2zM20 15l-4-4-9 8',
  },
  gear: {
    cheio:
      'M12 5.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13zM12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1',
    furo: [12, 12, 2.6],
  },
};

export type EstiloIcone = 'contorno' | 'cheio';

export function IconeDeArea({
  nome,
  tamanho,
  estilo,
}: {
  nome: NomeIcone;
  tamanho: number;
  estilo: EstiloIcone;
}) {
  const c = CHEIOS[nome];
  if (estilo === 'contorno' || !c) return <Icone nome={nome} tamanho={tamanho} />;
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamanho}
      height={tamanho}
      aria-hidden="true"
      focusable="false"
      className="geg-icone icone-cheio"
    >
      <path
        d={c.cheio}
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {c.recorte && (
        <path
          d={c.recorte}
          fill="none"
          stroke="var(--recorte, var(--geg-superficie))"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {c.furo && (
        <circle
          cx={c.furo[0]}
          cy={c.furo[1]}
          r={c.furo[2]}
          fill="var(--recorte, var(--geg-superficie))"
        />
      )}
    </svg>
  );
}

/** Ícones que o conjunto do DS ainda não tem (proposta ao DS em DESIGN_FEEDBACK). Mesmo traço do `Icone`. */
const EXTRAS = {
  /** Repetição de tarefa: duas setas em laço. Distinto de `refresh`, que é Hábitos. */
  repetir: 'M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3',
} as const;

export type NomeIconeApp = NomeIcone | keyof typeof EXTRAS;

/** `Icone` do DS, mais os ícones próprios do app. */
export function Ic({ nome, tamanho = 20 }: { nome: NomeIconeApp; tamanho?: number }) {
  if (!(nome in EXTRAS)) return <Icone nome={nome as NomeIcone} tamanho={tamanho} />;
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamanho}
      height={tamanho}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="geg-icone"
      aria-hidden="true"
      focusable="false"
    >
      <path d={EXTRAS[nome as keyof typeof EXTRAS]} />
    </svg>
  );
}

/** Engrenagem com dentes (a "gear" do DS lembra um sol; proposta no DESIGN_FEEDBACK). */
const ENGRENAGEM = (() => {
  const n = 8,
    ext = 10,
    int = 7.6,
    p: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2,
      d = Math.PI / n;
    const pt = (r: number, t: number) =>
      `${(12 + r * Math.cos(t)).toFixed(2)} ${(12 + r * Math.sin(t)).toFixed(2)}`;
    p.push(
      pt(int, a - d * 0.95),
      pt(ext, a - d * 0.5),
      pt(ext, a + d * 0.5),
      pt(int, a + d * 0.95),
    );
  }
  return `M${p.join('L')}Z`;
})();
export function IconeEngrenagem({ tamanho = 19 }: { tamanho?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamanho}
      height={tamanho}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ENGRENAGEM} />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
