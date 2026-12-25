/* O que está em comparação na demonstração. */
import { createContext } from 'react';

/** Trocar entre mês e ano, em Objetivos e na Revisão. */
export type Troca = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
export interface Versoes { troca: Troca }
export const PADRAO: Versoes = { troca: 'A' };
export const Versao = createContext<Versoes>(PADRAO);
