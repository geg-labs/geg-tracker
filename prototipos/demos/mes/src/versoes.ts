/* O que está em comparação na demonstração. */
import { createContext } from 'react';

export interface Versoes {
  /** O andamento da meta em Hábitos, à esquerda do número: anel, pizza, tracinhos, ou nada (só ao abrir). */ andamento: 'anel' | 'pizza' | 'tracos' | 'nada';
  /** A volta para o mês atual: o dia de hoje, uma seta, ou o próprio nome do mês. */ volta: 'dia' | 'seta' | 'nome';
  /** Comparar anos na Revisão: a tela toda vira anual, ou Anos junto de Meses e Semanas. */ anos: 'tela' | 'grafico';
}
export const PADRAO: Versoes = { andamento: 'anel', volta: 'dia', anos: 'tela' };
export const Versao = createContext<Versoes>(PADRAO);
