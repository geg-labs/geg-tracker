/* Cores das áreas: paleta do Notion ou cor livre. Só o matiz (e um teto de croma) é usado;
   luminosidade vem do tema, e cada tom é ajustado até passar no contraste. */
import { oklch, paraOklch, contraste, ehHex } from '@geg-labs/core';
import type { CorNotion } from './dados';

export const NOTION: Record<CorNotion, { rotulo: string; hex: string }> = {
  default: { rotulo: 'Padrão', hex: '#787774' },
  gray: { rotulo: 'Cinza', hex: '#9B9A97' },
  brown: { rotulo: 'Marrom', hex: '#9F6B53' },
  orange: { rotulo: 'Laranja', hex: '#D9730D' },
  yellow: { rotulo: 'Amarelo', hex: '#CB912F' },
  green: { rotulo: 'Verde', hex: '#448361' },
  blue: { rotulo: 'Azul', hex: '#337EA9' },
  purple: { rotulo: 'Roxo', hex: '#9065B0' },
  pink: { rotulo: 'Rosa', hex: '#C14C8A' },
  red: { rotulo: 'Vermelho', hex: '#D44C47' },
};
export const hexDaCor = (cor: string) =>
  ehHex(cor) ? cor : (NOTION[cor as CorNotion]?.hex ?? NOTION.default.hex);
export const nomeDaCor = (cor: string) =>
  ehHex(cor) ? `Personalizada ${cor.toUpperCase()}` : (NOTION[cor as CorNotion]?.rotulo ?? cor);

export interface Tons {
  suave: string;
  forte: string;
  texto: string;
  razaoForte: number;
  razaoTexto: number;
}
const cache = new Map<string, Tons>();

/** suave: fundo do círculo e da tag · forte: ícone e série de gráfico (≥ 3:1) · texto: rótulo tingido (≥ 4,5:1). */
export function tonsDaArea(cor: string, modo: 'claro' | 'escuro', superficie: string): Tons {
  const k = `${cor}|${modo}|${superficie}`;
  const c = cache.get(k);
  if (c) return c;
  const [, C0, h] = paraOklch(hexDaCor(cor));
  const C = Math.min(C0, 0.13);
  const escuro = modo === 'escuro';
  const suave = escuro ? oklch(0.34, C * 0.45, h) : oklch(0.945, C * 0.3, h);
  const passa = (cor2: string, min: number) =>
    contraste(cor2, superficie) >= min && contraste(cor2, suave) >= min;
  let Lf = escuro ? 0.68 : 0.6,
    forte = oklch(Lf, C, h);
  for (let i = 0; i < 40 && !passa(forte, 3); i++) {
    Lf += escuro ? 0.01 : -0.01;
    forte = oklch(Lf, C, h);
  }
  let Lt = escuro ? 0.78 : 0.48,
    texto = oklch(Lt, C * 0.9, h);
  for (let i = 0; i < 40 && !passa(texto, 4.5); i++) {
    Lt += escuro ? 0.01 : -0.01;
    texto = oklch(Lt, C * 0.9, h);
  }
  const r = {
    suave,
    forte,
    texto,
    razaoForte: Math.min(contraste(forte, superficie), contraste(forte, suave)),
    razaoTexto: Math.min(contraste(texto, superficie), contraste(texto, suave)),
  };
  cache.set(k, r);
  return r;
}
