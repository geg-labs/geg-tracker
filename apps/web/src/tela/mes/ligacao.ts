/* De que objetivo cada tarefa é. A mesma tarefa pode estar no mês e no rascunho do seguinte: vale o do mês. */
import type { ObjetivoDaTarefa } from '../ao-lado';
import type { Obj } from './dados';

export function objetivoDaTarefa(
  { objs, jan }: { objs: Obj[]; jan: Obj[] },
  id: string,
): ObjetivoDaTarefa | undefined {
  for (const [mes, xs] of [objs, jan].entries()) {
    const o = xs.find((x) => x.itens.some((i) => i.tipo === 'tarefa' && (i.ref ?? i.id) === id));
    if (o) return { id: o.id, titulo: o.titulo, area: o.area, mes: mes as 0 | 1 };
  }
}
