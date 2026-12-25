/* O que está em comparação na demonstração. */
import { createContext } from 'react';

export interface Versoes {
  /** Como a página diz que janeiro ainda é rascunho, sem mexer no resto. */ rascunho: 'mes' | 'acao' | 'aba' | 'tracejado';
  /** Onde fica o caminho para a Revisão. */ revisao: 'juntos' | 'menu' | 'fim';
  /** Linha do tempo: pelos objetivos do ano, com um mês em foco, ou de cima para baixo. */ tempo: 'anual' | 'foco' | 'lista';
}
export const PADRAO: Versoes = { rascunho: 'mes', revisao: 'juntos', tempo: 'anual' };
export const Versao = createContext<Versoes>(PADRAO);
