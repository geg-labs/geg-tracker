/* O que está em comparação na demonstração. */
import { createContext } from 'react';

export interface Versoes {
  /** O andamento da meta em Hábitos: risco sob os dias, barrinha curta ou ponto. */ andamento: 'risco' | 'curta' | 'ponto';
  /** Trocar de mês: nome que abre os meses, faixa de meses ou botão Hoje. */ meses: 'menu' | 'faixa' | 'hoje';
  /** Da tela para os números dela: fim das abas, aba própria ou ícone ao lado do título. */ caminho: 'fim' | 'aba' | 'icone';
  /** Resumo dos objetivos: trajetórias, placar dos meses ou anel. */ objetivos: 'trajetorias' | 'placar' | 'anel';
}
export const PADRAO: Versoes = { andamento: 'risco', meses: 'menu', caminho: 'fim', objetivos: 'trajetorias' };
export const Versao = createContext<Versoes>(PADRAO);
