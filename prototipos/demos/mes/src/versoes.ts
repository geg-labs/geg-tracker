/* O que está em comparação na demonstração. */
import { createContext } from 'react';

export interface Versoes {
  /** Trocar entre mês e ano, em Objetivos e na Revisão. */ topo: 'nomes' | 'icone' | 'letras';
  /** Como o objetivo do ano aparece no mensal. */ vinculo: 'icone' | 'trilho' | 'motivo';
  /** Cor do status da tarefa. */ cor: 'padrao' | 'area';
  /** De onde vem a ideia de impacto, em Revisão › Áreas. */ impacto: 'nota' | 'resposta' | 'registros';
}
export const PADRAO: Versoes = { topo: 'nomes', vinculo: 'icone', cor: 'padrao', impacto: 'nota' };
export const Versao = createContext<Versoes>(PADRAO);
