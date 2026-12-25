/* O que está em comparação na demonstração. */
import { createContext } from 'react';

export interface Versoes {
  /** O desenho do status da tarefa. */ bolinha: 'volta' | 'cobrinha' | 'quadrado' | 'pizza' | 'atual';
  /** Como o objetivo do ano aparece no mensal. */ vinculo: 'barra' | 'nome';
  /** De onde vem a ideia de impacto, em Revisão › Áreas. */ impacto: 'nota' | 'resposta' | 'registros';
  /** Mensal ou Anual, no celular, sem uma linha a mais no topo. */ topo: 'linha' | 'periodo' | 'dentro';
}
export const PADRAO: Versoes = { bolinha: 'volta', vinculo: 'barra', impacto: 'nota', topo: 'linha' };
export const Versao = createContext<Versoes>(PADRAO);
