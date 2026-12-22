/* Cores das áreas: paleta do app ou cor livre. Só o matiz (e um teto de croma) é usado;
   luminosidade vem do tema, e cada tom é ajustado até passar no contraste. */
import { oklch, paraOklch, contraste, ehHex } from '@geg-labs/core';
import type { CorArea } from './dados';

/** Paleta própria: as chaves gravadas não mudam, mas os matizes são outros que os do Notion, e bem separados. */
export const PALETA: Record<CorArea, { rotulo: string; hex: string }> = {
  red: { rotulo: 'Coral', hex: '#E0604C' },
  orange: { rotulo: 'Tangerina', hex: '#DB8436' },
  yellow: { rotulo: 'Mostarda', hex: '#BE9A2C' },
  green: { rotulo: 'Folha', hex: '#5F944A' },
  blue: { rotulo: 'Anil', hex: '#4C74CC' },
  purple: { rotulo: 'Lavanda', hex: '#7D63C9' },
  pink: { rotulo: 'Framboesa', hex: '#C9497F' },
  brown: { rotulo: 'Cacau', hex: '#94705C' },
  gray: { rotulo: 'Pedra', hex: '#96938C' },
  default: { rotulo: 'Grafite', hex: '#6E7680' },
};
/** Tons a mais, gravados como cor livre. */
export const EXTRAS_PALETA: { rotulo: string; hex: string }[] = [
  { rotulo: 'Lagoa', hex: '#2F9490' },
  { rotulo: 'Uva', hex: '#A653AE' },
];
export const hexDaCor = (cor: string) =>
  ehHex(cor) ? cor : (PALETA[cor as CorArea]?.hex ?? PALETA.default.hex);
export const nomeDaCor = (cor: string) =>
  ehHex(cor)
    ? (EXTRAS_PALETA.find((x) => x.hex === cor.toUpperCase())?.rotulo ?? 'Personalizada')
    : (PALETA[cor as CorArea]?.rotulo ?? cor);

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
