/* Prioridade 0–4 (ou vazia) — aprovado: número no quadrado tingido; pílula como preferência, com escala de cor própria, separada da marca, das áreas e dos status. */
import { oklch, contraste } from '@geg-labs/core';
import { useGeg } from '@geg-labs/react';
import type { Prioridade } from './dados';
import { SeletorMenu, type Opcao } from './status';

type Nivel = { p: Exclude<Prioridade, null>; rotulo: string; matiz: number; croma: number };
export const NIVEIS: readonly [Nivel, Nivel, Nivel, Nivel, Nivel] = [
  { p: 0, rotulo: 'Máxima', matiz: 305, croma: 0.15 }, // roxo
  { p: 1, rotulo: 'Muito alta', matiz: 25, croma: 0.15 }, // vermelho
  { p: 2, rotulo: 'Alta', matiz: 48, croma: 0.14 }, // laranja
  { p: 3, rotulo: 'Moderada', matiz: 88, croma: 0.11 }, // ocre
  { p: 4, rotulo: 'Baixa', matiz: 250, croma: 0.035 }, // cinza-azulado
];
export const rotuloPrio = (p: Prioridade) =>
  p == null ? 'Sem prioridade' : `${p} · ${NIVEIS[p].rotulo}`;

export type TonsPrio = {
  suave: string;
  forte: string;
  texto: string;
  razaoTexto: number;
  razaoForte: number;
};
const cache = new Map<string, TonsPrio>();

/** suave: fundo do quadrado · forte: ponto/barra (≥ 3:1) · texto: número (≥ 4,5:1 sobre a superfície e sobre o suave). */
export function tonsPrio(
  p: Exclude<Prioridade, null>,
  modo: 'claro' | 'escuro',
  superficie: string,
): TonsPrio {
  const k = `${p}|${modo}|${superficie}`;
  const c = cache.get(k);
  if (c) return c;
  const { matiz: h, croma: C } = NIVEIS[p];
  const escuro = modo === 'escuro';
  const suave = escuro ? oklch(0.32, C * 0.55, h) : oklch(0.93, C * 0.35, h);
  const passa = (cor: string, min: number) =>
    contraste(cor, superficie) >= min && contraste(cor, suave) >= min;
  let Lf = escuro ? 0.7 : 0.6,
    forte = oklch(Lf, C, h);
  for (let i = 0; i < 40 && !passa(forte, 3); i++) {
    Lf += escuro ? 0.01 : -0.01;
    forte = oklch(Lf, C, h);
  }
  let Lt = escuro ? 0.82 : 0.47,
    texto = oklch(Lt, C, h);
  for (let i = 0; i < 40 && !passa(texto, 4.5); i++) {
    Lt += escuro ? 0.01 : -0.01;
    texto = oklch(Lt, C, h);
  }
  const r = {
    suave,
    forte,
    texto,
    razaoTexto: Math.min(contraste(texto, superficie), contraste(texto, suave)),
    razaoForte: Math.min(contraste(forte, superficie), contraste(forte, suave)),
  };
  cache.set(k, r);
  return r;
}

export const IGUAL_A_MAE = 'Igual à da tarefa-mãe';
export type EstiloPrio = 'numero' | 'pilula';

/** Número: quadrado tingido com o número (padrão, como no Notion) · Pílula: número + nome do nível. */
export function IndicadorPrio({ p, estilo = 'numero' }: { p: Prioridade; estilo?: EstiloPrio }) {
  const { modo, tema } = useGeg();
  if (p == null)
    return (
      <span aria-hidden="true" className="pr" data-e={estilo} data-vazio="">
        –
      </span>
    );
  const t = tonsPrio(p, modo, tema.cores.superficie);
  return (
    <span
      aria-hidden="true"
      className="pr"
      data-e={estilo}
      style={{ background: t.suave, color: t.texto }}
    >
      <b>{p}</b>
      {estilo === 'pilula' && <span>{NIVEIS[p].rotulo}</span>}
    </span>
  );
}

export function SeletorPrio({
  valor,
  aoMudar,
  titulo,
  estilo,
  daMae,
}: {
  valor: Prioridade;
  aoMudar: (p: Prioridade) => void;
  titulo: string;
  estilo: EstiloPrio;
  /** Subtarefa: a prioridade que vem da mãe enquanto ela não tem a sua. */ daMae?: Prioridade;
}) {
  const opcoes: Opcao<Prioridade>[] = [
    ...NIVEIS.map((n) => ({
      v: n.p as Prioridade,
      rotulo: n.rotulo,
      inicio: <IndicadorPrio p={n.p} />,
    })),
    {
      v: null,
      rotulo: daMae == null ? 'Sem prioridade' : IGUAL_A_MAE,
      inicio: <IndicadorPrio p={daMae ?? null} />,
      separarAntes: true,
    },
  ];
  return (
    <SeletorMenu
      valor={valor}
      opcoes={opcoes}
      aoMudar={aoMudar}
      rotulo={`Prioridade de ${titulo}`}
      classe="pr-gatilho"
      alinhar="direita"
      gatilho={<IndicadorPrio p={valor ?? daMae ?? null} estilo={estilo} />}
    />
  );
}
