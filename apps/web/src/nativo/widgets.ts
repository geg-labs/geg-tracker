/**
 * O que os widgets do Android pegam das telas: cores do tema, tom de cada área, traço dos ícones e a cobrinha. O Android
 * guarda isto e desenha com o app fechado; os dados ele busca sozinho em `GET /widgets` (ADR 28).
 */
import {
  criarTemas,
  ICONES,
  tracosCobrinha,
  type NomeIcone,
  type PerfilEntrada,
} from '@geg-labs/core';
import { CORES, perfilCom, type CorPrincipal } from '../marca/cores';
import { PALETA, tonsDaArea } from '../tela/areas';
import { DE_AREA, ICONES_DE_AREA } from '../tela/icones';

export interface AparenciaWidgets {
  superficie: string;
  texto: string;
  texto2: string;
  primaria: string;
  primariaTexto: string;
  sobrePrimaria: string;
  /** Tom base (cobrinha) e o tom fundo, para o widget de cor cheia. */
  base: string;
  funda: string;
  /** Cor da área como está gravada → tom que passa no contraste neste tema. */
  tons: Record<string, string>;
  icones: Record<string, string>;
  cobrinha: { largura: number; altura: number; tracos: string[] };
}

export function aparenciaDosWidgets(
  cor: CorPrincipal,
  tema: 'claro' | 'escuro',
  coresDasAreas: string[],
): AparenciaWidgets {
  const c = criarTemas(perfilCom(cor) as PerfilEntrada)[tema].cores;
  const { caixa, tracos } = tracosCobrinha('atravessa', 0.3, 20);
  const cores = new Set([...Object.keys(PALETA), ...coresDasAreas]);
  return {
    superficie: c.superficie,
    texto: c.texto,
    texto2: c['texto-2'],
    primaria: c.primaria,
    primariaTexto: c['primaria-texto'],
    sobrePrimaria: c['sobre-primaria'],
    base: CORES[cor].base,
    funda: CORES[cor].claro,
    tons: Object.fromEntries([...cores].map((x) => [x, tonsDaArea(x, tema, c.superficie).forte])),
    icones: Object.fromEntries(
      ICONES_DE_AREA.map(([n]) => [
        n,
        n in DE_AREA ? DE_AREA[n as keyof typeof DE_AREA] : ICONES[n as NomeIcone],
      ]),
    ),
    cobrinha: { largura: caixa[0], altura: caixa[1], tracos: tracos.map((t) => t.d) },
  };
}
