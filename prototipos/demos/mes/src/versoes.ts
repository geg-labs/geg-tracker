/* O que está em comparação na demonstração. */
import { createContext } from 'react';

export interface Versoes {
  /** Como a página diz que janeiro ainda é rascunho, sem mexer no resto. */ rascunho: 'mes' | 'acao' | 'aba' | 'tracejado';
  /** Editar e Revisão, no celular. No computador ficam lado a lado no fim das abas. */ acoes: 'menu' | 'icones' | 'fim';
  /** Mensal ou Anual, no celular, sem uma linha a mais no topo. */ topo: 'linha' | 'periodo' | 'dentro';
  /** Linha do tempo: pelos objetivos do ano, com um mês em foco, ou de cima para baixo. */ tempo: 'anual' | 'foco' | 'lista';
}
export const PADRAO: Versoes = { rascunho: 'mes', acoes: 'menu', topo: 'linha', tempo: 'anual' };
export const Versao = createContext<Versoes>(PADRAO);
