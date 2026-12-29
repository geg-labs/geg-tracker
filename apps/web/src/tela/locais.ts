/* Onde uma tarefa está na árvore, para tirar e devolver ao mesmo lugar. */
import { percorrer, type Tarefa } from './dados';

export interface Local {
  t: Tarefa;
  maeId?: string;
  i: number;
}
export function localizar(ts: Tarefa[], id: string): Local | undefined {
  const x = percorrer(ts).find((x) => x.t.id === id);
  if (!x) return undefined;
  const mae = x.maes.at(-1);
  return { t: x.t, maeId: mae?.id, i: (mae?.filhos ?? ts).indexOf(x.t) };
}
/** Devolve a tarefa excluída ao mesmo lugar. */
export function reinserir(ts: Tarefa[], l: Local): Tarefa[] {
  const em = (xs: Tarefa[]) => [...xs.slice(0, l.i), l.t, ...xs.slice(l.i)];
  if (!l.maeId) return em(ts);
  return ts.map((t) =>
    t.id === l.maeId
      ? { ...t, filhos: em(t.filhos ?? []) }
      : t.filhos
        ? { ...t, filhos: reinserir(t.filhos, l) }
        : t,
  );
}
