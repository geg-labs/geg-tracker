/* Datas do Início, em dias a partir de hoje. */
import { DIAS, HOJE } from '../visoes';

const NOMES_DIA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const MESES_LONGOS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
]; // prettier-ignore

export const diaDe = (rel: number) => {
  const x = new Date(HOJE);
  x.setDate(x.getDate() + rel);
  return x;
};
/** "Quarta, 16 de dezembro". */
export const dataLonga = (rel: number) => {
  const d = diaDe(rel);
  return `${NOMES_DIA[d.getDay()]}, ${d.getDate()} de ${MESES_LONGOS[d.getMonth()]}`;
};
/** "qua, 16". */
export const curto = (rel: number) => `${DIAS[diaDe(rel).getDay()]}, ${diaDe(rel).getDate()}`;
/** "hoje", "amanhã", "sex, 18". */
export const nomeDia = (rel: number) => (rel === 0 ? 'hoje' : rel === 1 ? 'amanhã' : curto(rel));
export const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
