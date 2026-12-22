/**
 * Onde uma tarefa aberta aparece no Início (DOMAIN.md §5.9) e em que dia sugerir as que ficaram para trás.
 * Aceita dias absolutos (`YYYY-MM-DD`) ou relativos a hoje (números): só compara.
 */
export interface DayFacts<D> {
  plannedDate: D | null;
  /** Semana planejada (o dia em que começa, ou a distância da atual). */
  plannedWeek: D | null;
  deadline: D | null;
}

export type DayPlacement<D> =
  /** Planejada para hoje: está no plano do dia. */
  | { kind: 'plan' }
  /** Vence hoje e não está no plano. */
  | { kind: 'due' }
  /** Ficou para trás: precisa de um novo dia. */
  | { kind: 'replan' }
  /** Aparece num dia à frente: o planejado ou, sem ele, o do prazo. */
  | { kind: 'scheduled'; day: D }
  /** Planejada para esta semana ou outra à frente, sem dia. */
  | { kind: 'week' }
  | { kind: 'none' };

/**
 * O dia planejado manda: adiada para outro dia, a tarefa sai de hoje mesmo vencida. Sem dia planejado (ou com um que
 * já passou), vale o prazo; vencida só sai de "replanejar" com um plano que ainda não passou.
 */
export function placeInDay<D extends string | number>(
  t: DayFacts<D>,
  today: D,
  week: D,
): DayPlacement<D> {
  const { plannedDate: day, plannedWeek, deadline } = t;
  if (day != null && day > today) return { kind: 'scheduled', day };
  if (day === today) return { kind: 'plan' };
  if (deadline === today) return { kind: 'due' };
  if (day != null) return { kind: 'replan' };
  if (plannedWeek != null && plannedWeek >= week)
    return deadline != null && deadline > today
      ? { kind: 'scheduled', day: deadline }
      : { kind: 'week' };
  if (plannedWeek != null || (deadline != null && deadline < today)) return { kind: 'replan' };
  return deadline != null ? { kind: 'scheduled', day: deadline } : { kind: 'none' };
}

/**
 * Sugere um dia (0 = hoje) para cada tarefa, na ordem dada, pelos minutos estimados. `used` são os minutos já
 * ocupados em cada dia. Hoje enche até `capacity`; nos dias seguintes só até a metade, para sobrar espaço. Se não
 * couber em nenhum, vai para o último.
 */
export function suggestDays(minutes: number[], used: number[], capacity = 240): number[] {
  const load = [...used];
  return minutes.map((m) => {
    const i = load.findIndex((u, d) => u + m <= (d === 0 ? capacity : capacity / 2));
    const day = i < 0 ? load.length - 1 : i;
    load[day]! += m;
    return day;
  });
}
