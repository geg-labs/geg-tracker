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

/** Ícones de área que o DS não tem (proposta ao DS em DESIGN_FEEDBACK), no mesmo traço do `Icone`. */
export const DE_AREA = {
  trabalho: 'M3 8h18v12H3zM8 8V4h8v4M3 13h18',
  estudo: 'M2 9l10-5 10 5-10 5zM6 11.5V16c3 3 9 3 12 0v-4.5M22 9v6',
  codigo: 'M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14',
  alvo: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8zM12 12h.01',
  ideia: 'M9 18h6M10 21h4M9 18c0-3-3-4-3-8.5a6 6 0 0 1 12 0C18 14 15 15 15 18',
  trofeu: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H3.5c0 3 1 5 4 5M17 6h3.5c0 3-1 5-4 5M12 14v6M8 20h8',
  dinheiro:
    'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM15 9.3c-1-1.6-6-1.4-6 .8 0 2.3 6 1.4 6 3.8 0 2.2-5 2.4-6 .8M12 6.5v11',
  carteira:
    'M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7a3 3 0 0 1 3-3h11v3M16.5 13.5h.01',
  compras: 'M5 8h14l1 13H4zM8.5 11V7a3.5 3.5 0 0 1 7 0v4',
  presente:
    'M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7C7.5 7 7 3 9.3 3 11.5 3 12 7 12 7s.5-4 2.7-4C17 3 16.5 7 12 7z',
  saude: 'M3 12h4l3-7 4 14 3-7h4',
  esporte: 'M7 7v10M3.5 9.5v5M17 7v10M20.5 9.5v5M7 12h10',
  bicicleta:
    'M6 13a4 4 0 1 0 0 8a4 4 0 0 0 0-8zM18 13a4 4 0 1 0 0 8a4 4 0 0 0 0-8zM6 17l3.5-7H15l3 7M9.5 10l3 7H6M8 7h3M15 10l-1-4h2.5',
  planta: 'M12 21v-9M12 12c0-5-3-7-8-7 0 5 3 7 8 7zM12 15c0-4 3-6 8-6 0 4-3 6-8 6z',
  espirito:
    'M12 19c-4-4-4-9 0-14 4 5 4 10 0 14zM12 19c-5 1-9-2-10-7.5 2.5-.3 4.5.3 6.5 1.500M12 19c5 1 9-2 10-7.5-2.5-.3-4.5.3-6.5 1.5',
  comida: 'M7 3v18M4 3v4a3 3 0 0 0 6 0V3M17 21V3c-3 1-4 5-4 10h4',
  cafe: 'M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.500a2.5 2.5 0 0 1 0 5H17M8 3v2.500M13 3v2.5',
  viagem: 'M21 3 3 10l7 4 4 7zM21 3 10 14',
  mala: 'M5 8h14v12H5zM9 8V4h6v4M9.5 12v4M14.5 12v4',
  montanha: 'M2 20 9 7l4 7 3-4 6 10z',
  carro: 'M3 17v-5l2.5-6h13L21 12v5zM3 12h18M6.5 17v2.500M17.5 17v2.5',
  pet: 'M12 12c-3 0-5 3-5 5.5 0 3 3 2 5 2s5 1 5-2c0-2.5-2-5.5-5-5.500zM5 10.500v1M9.3 5.500v1.500M14.7 5.500v1.500M19 10.500v1',
  jogo: 'M7.5 7h9a5 5 0 0 1 5 5c0 5.5-3 7-5.5 3.500H8C5.5 19 2.5 17.5 2.5 12a5 5 0 0 1 5-5zM8 10v4M6 12h4M16 12h.01',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3zM12 10a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7z',
  arte: 'M20 4 10.5 13.500M4 20c0-4 1-6.5 4-6.500a2.7 2.7 0 0 1 2.7 2.700C10.7 19.5 7.5 20 4 20z',
  roupa: 'M8 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5-3c-1 3-7 3-8 0z',
  ferramenta:
    'M20 7.500a4.8 4.8 0 0 1-6.5 5L7 19a2.1 2.1 0 0 1-3-3l6.5-6.500a4.8 4.8 0 0 1 6-6L13.5 6.500l3 3z',
  conversa: 'M4 5h16v11h-8l-4 4v-4H4z',
} as const;
export type NomeIconeArea = NomeIcone | keyof typeof DE_AREA;

/** Ícones oferecidos para as áreas, com nome (dica e leitor de tela), por assunto. */
export const ICONES_DE_AREA: [NomeIconeArea, string][] = [
  ['home', 'Casa'],
  ['heart', 'Coração'],
  ['user', 'Pessoa'],
  ['users', 'Pessoas'],
  ['pet', 'Pets'],
  ['conversa', 'Conversa'],
  ['trabalho', 'Trabalho'],
  ['folder', 'Pasta'],
  ['box', 'Caixa'],
  ['alvo', 'Alvo'],
  ['chart', 'Gráfico'],
  ['codigo', 'Código'],
  ['ferramenta', 'Ferramenta'],
  ['ideia', 'Ideia'],
  ['estudo', 'Estudo'],
  ['book', 'Livro'],
  ['note', 'Anotações'],
  ['flask', 'Ciência'],
  ['calc', 'Calculadora'],
  ['dinheiro', 'Dinheiro'],
  ['carteira', 'Carteira'],
  ['compras', 'Compras'],
  ['presente', 'Presente'],
  ['saude', 'Saúde'],
  ['esporte', 'Esporte'],
  ['bicicleta', 'Bicicleta'],
  ['espirito', 'Espiritualidade'],
  ['leaf', 'Natureza'],
  ['planta', 'Planta'],
  ['sun', 'Sol'],
  ['moon', 'Sono'],
  ['comida', 'Comida'],
  ['cafe', 'Café'],
  ['viagem', 'Viagem'],
  ['mala', 'Mala'],
  ['globe', 'Mundo'],
  ['montanha', 'Montanha'],
  ['carro', 'Carro'],
  ['music', 'Música'],
  ['jogo', 'Jogos'],
  ['camera', 'Câmera'],
  ['img', 'Imagem'],
  ['arte', 'Arte'],
  ['roupa', 'Roupa'],
  ['trofeu', 'Troféu'],
  ['star', 'Estrela'],
  ['flame', 'Fogo'],
  ['bell', 'Lembrete'],
  ['tag', 'Etiqueta'],
];

export type EstiloIcone = 'contorno' | 'cheio';

export function IconeDeArea({
  nome,
  tamanho,
  estilo,
}: {
  nome: NomeIconeArea;
  tamanho: number;
  estilo: EstiloIcone;
}) {
  if (nome in DE_AREA) return <Traco d={DE_AREA[nome as keyof typeof DE_AREA]} tamanho={tamanho} />;
  const doDs = nome as NomeIcone;
  const c = CHEIOS[doDs];
  if (estilo === 'contorno' || !c) return <Icone nome={doDs} tamanho={tamanho} />;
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
  /** Prazo obrigatório nos calendários do Início. */
  bandeira: 'M5 22V3M5 4h13l-3 4.5 3 4.5H5',
  alvo: DE_AREA.alvo,
  ideia: DE_AREA.ideia,
  seta: 'M5 12h14M13 6l6 6-6 6',
  repetir: 'M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3',
} as const;

export type NomeIconeApp = NomeIcone | keyof typeof EXTRAS;

/** `Icone` do DS, mais os ícones próprios do app. */
export function Ic({ nome, tamanho = 20 }: { nome: NomeIconeApp; tamanho?: number }) {
  if (!(nome in EXTRAS)) return <Icone nome={nome as NomeIcone} tamanho={tamanho} />;
  return <Traco d={EXTRAS[nome as keyof typeof EXTRAS]} tamanho={tamanho} />;
}

function Traco({ d, tamanho }: { d: string; tamanho: number }) {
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
      <path d={d} />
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
