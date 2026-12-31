/* No app, a tarefa de um objetivo é a mesma de Tarefas. Aqui os dois lados são estados de exemplo: um lê o outro. */
import { statusDoItem, type Item, type Obj } from '../../src/tela/mes/dados';
import type { Tarefa } from '../../src/tela/dados';

const id = (i: Item) => i.ref ?? i.id;
const subId = (i: Item, k: number) => i.subs![k]!.id ?? `${id(i)}-s${k}`;

/** As tarefas com o que os objetivos dizem delas. */
export function comObjetivos(ts: Tarefa[], os: Obj[]): Tarefa[] {
  const r = [...ts];
  for (const o of os)
    for (const i of o.itens) {
      if (i.tipo !== 'tarefa') continue;
      const k = r.findIndex((t) => t.id === id(i)), era = r[k];
      const status = statusDoItem(i);
      const t: Tarefa = {
        ...(era ?? { id: id(i), area: o.area, plano: i.plano, tempo: i.tempo, prazo: i.prazo }),
        titulo: i.titulo,
        prio: i.prio ?? null,
        status,
        fechada: status === 'done' ? (era?.fechada ?? 0) : undefined,
        filhos: i.subs?.map((s, n) => ({
          ...(era?.filhos?.find((f) => f.id === subId(i, n)) ?? { id: subId(i, n), area: o.area, prio: null }),
          titulo: s.titulo,
          status: s.status,
        })),
      };
      if (k < 0) r.push(t);
      else r[k] = t;
    }
  return r;
}

/** Os objetivos com o que as tarefas têm agora. A excluída sai. */
export const daTarefa = (os: Obj[], ts: Tarefa[]): Obj[] =>
  os.map((o) => ({
    ...o,
    itens: o.itens.flatMap((i): Item[] => {
      if (i.tipo !== 'tarefa') return [i];
      const t = ts.find((x) => x.id === id(i));
      if (!t) return [];
      const subs = t.filhos?.length
        ? t.filhos.map((f) => ({
            id: f.id,
            titulo: f.titulo,
            status: f.status,
            dia: i.subs?.find((s, n) => subId(i, n) === f.id)?.dia ?? (f.status === 'done' ? 16 : null),
          }))
        : undefined;
      return [{ ...i, titulo: t.titulo, prio: t.prio, prazo: t.prazo, plano: t.plano, tempo: t.tempo, status: t.status, subs, feito: subs ? i.feito : t.status === 'done' ? 1 : 0 }];
    }),
  }));
