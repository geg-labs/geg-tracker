/* Mês: objetivos do mês e ritmo (PRODUCT §5–7, DOMAIN §3 Goal/GoalItem e §5). PROTÓTIPO, rodada 1: os objetivos
ainda não existem na API nem no estado da tela, então o protótipo usa este modelo simplificado (cada item já traz
o realizado no mês e o compromisso). A previsão é a do domínio (`pace`, linear e sempre estimativa). */
import { pace, type Pace } from '@geg/domain';
import type { Prioridade } from '../dados';
import { HOJE } from '../visoes';

/** Tarefa (de conclusão; com subtarefas, conta as subtarefas), quantidade (registros) ou hábito (dias cumpridos). */
export type TipoItem = 'tarefa' | 'quantidade' | 'habito';

export interface ItemObjetivo {
  id: string;
  titulo: string;
  tipo: TipoItem;
  /** Realizado no mês: 0/1 na tarefa simples, subtarefas concluídas, soma dos registros ou dias cumpridos. */
  feito: number;
  /** Compromisso do mês (DOMAIN §3 GoalItem); 1 na tarefa simples. */
  compromisso: number;
  /** "aulas", "páginas"… (hábito: "dias"). */
  unidade?: string;
}

export interface Objetivo {
  id: string;
  titulo: string;
  motivacao?: string;
  area: string;
  prio: Prioridade;
  /** Objetivo anual de onde veio. */
  anual?: string;
  /** Objetivo do mês anterior que este continua. */
  continua?: string;
  itens: ItemObjetivo[];
}

export interface JanelaMes {
  inicio: string;
  fim: string;
  hoje: string;
  /** Dia do mês (1…) e total de dias. */
  dia: number;
  dias: number;
}

const dd = (n: number) => String(n).padStart(2, '0');
const chave = (d: Date) => `${d.getFullYear()}-${dd(d.getMonth() + 1)}-${dd(d.getDate())}`;

/** O mês de hoje (ou `desloc` meses depois). */
export function janelaMes(desloc = 0): JanelaMes {
  const a = new Date(HOJE.getFullYear(), HOJE.getMonth() + desloc, 1);
  const dias = new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate();
  return {
    inicio: chave(a),
    fim: chave(new Date(a.getFullYear(), a.getMonth(), dias)),
    hoje: chave(HOJE),
    dia: desloc === 0 ? HOJE.getDate() : 0,
    dias,
  };
}

/** Fração do item (0–1). */
export const progressoItem = (i: ItemObjetivo) =>
  i.compromisso > 0 ? Math.min(i.feito / i.compromisso, 1) : 0;

/** Só entra na conta o que tem meta: hábito sem total aparece no objetivo, mas não muda o progresso. */
export const contam = <T extends ItemObjetivo>(is: T[]): T[] => is.filter((i) => i.compromisso > 0);
/** Média dos itens que têm meta, com peso 1 (DOMAIN §5.3). Ex.: 50%, 100% e um hábito sem total → 75%. */
export function progressoObjetivo(o: Objetivo): number {
  const xs = contam(o.itens);
  return xs.length ? xs.reduce((s, i) => s + progressoItem(i), 0) / xs.length : 0;
}

export type Situacao = 'cumprido' | 'no-ritmo' | 'abaixo' | 'sem-previsao';

export interface Ritmo {
  situacao: Situacao;
  /** Frase curta para a tela. */
  frase: string;
  pace?: Pace;
}

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ','));
const dataCurta = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

/**
 * Ritmo de um item (PRODUCT §7). Tarefa de conclusão não tem previsão no MVP. Quantidade e hábito:
 * cumprido quando feito ≥ compromisso; no ritmo quando a previsão linear termina até o fim do mês;
 * senão abaixo, com o necessário por semana. Ex.: 6 de 20 aulas no dia 16 de 31 → ritmo 0,375/dia,
 * previsão 6 + 0,375 × 15 = 11,6 < 20 → abaixo; faltam 14 em 15 dias → 6,5 por semana.
 */
export function ritmoItem(i: ItemObjetivo, j: JanelaMes): Ritmo {
  if (i.feito >= i.compromisso && i.compromisso > 0)
    return { situacao: 'cumprido', frase: 'Compromisso cumprido' };
  if (i.tipo === 'tarefa') return { situacao: 'sem-previsao', frase: '' };
  const p = pace({
    target: i.compromisso,
    realized: i.feito,
    start: j.inicio,
    end: j.fim,
    today: j.hoje,
  });
  if (p.estimatedCompletion != null && p.estimatedCompletion <= j.fim)
    return {
      situacao: 'no-ritmo',
      frase: `No ritmo: termina por volta de ${dataCurta(p.estimatedCompletion)}`,
      pace: p,
    };
  const un = i.unidade ?? '';
  const semana =
    p.requiredRate == null
      ? null
      : Math.min(p.requiredRate * 7, i.tipo === 'habito' ? 7 : Infinity);
  return {
    situacao: 'abaixo',
    frase:
      semana == null
        ? `Faltam ${fmt(i.compromisso - i.feito)} ${un}`.trim()
        : `Precisa de ${fmt(Math.round(semana * 10) / 10)} ${un} por semana`.replace('  ', ' '),
    pace: p,
  };
}

/** Situação do objetivo: a pior entre os itens com previsão; cumprido só quando todos os itens estão cumpridos. */
export function ritmoObjetivo(o: Objetivo, j: JanelaMes): { situacao: Situacao; abaixo: number } {
  const rs = o.itens.map((i) => ritmoItem(i, j).situacao);
  const abaixo = rs.filter((s) => s === 'abaixo').length;
  if (rs.length && rs.every((s) => s === 'cumprido')) return { situacao: 'cumprido', abaixo };
  if (abaixo) return { situacao: 'abaixo', abaixo };
  if (rs.some((s) => s === 'no-ritmo')) return { situacao: 'no-ritmo', abaixo };
  return { situacao: 'sem-previsao', abaixo };
}
