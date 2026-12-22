/**
 * O que mudou entre duas versões da lista da tela, como operações da API. Cada ação da tela (do protótipo)
 * só troca o estado local; a sincronização compara antes × depois e manda o necessário. Assim todas as
 * ações, inclusive "Desfazer", viram chamadas sem código específico para cada uma. Puro.
 */
import type { CreateTask, UpdateTask } from '@geg/schemas';
import { percorrer, type Tarefa } from '../tela/dados';
import {
  criacaoDe,
  notasMudaram,
  notasPara,
  patchDe,
  vezesMudaram,
  type Hoje,
  type MarcaVez,
} from './adaptar';

export type Operacao =
  | { tipo: 'criar'; corpo: CreateTask }
  | { tipo: 'restaurar'; id: string }
  | { tipo: 'mudar'; ids: string[]; patch: UpdateTask }
  | { tipo: 'notas'; id: string; notas: ReturnType<typeof notasPara> }
  | { tipo: 'excluir'; ids: string[] }
  | { tipo: 'vezes'; itens: MarcaVez[] };

interface Item {
  t: Tarefa;
  mae: string | null;
}

/** Achata a árvore, com as mães antes das subtarefas. */
function achatar(ts: Tarefa[]): Map<string, Item> {
  return new Map(percorrer(ts).map(({ t, maes }) => [t.id, { t, mae: maes.at(-1)?.id ?? null }]));
}

/** Campos que a API aceita em lote (`POST /tasks/batch`). */
const EM_LOTE = new Set(['status', 'priority', 'categoryId', 'plan', 'deadline']);

/**
 * Operações para levar `antes` a `depois`. `excluidas`: ids excluídos nesta sessão (voltar a aparecer
 * é "restaurar", não "criar"). Mudanças iguais em várias tarefas viram uma operação só (lote).
 */
export function diferencas(
  h: Hoje,
  antes: Tarefa[],
  depois: Tarefa[],
  excluidas: ReadonlySet<string>,
): Operacao[] {
  const a = achatar(antes);
  const d = achatar(depois);
  const ops: Operacao[] = [];
  const mudancas = new Map<string, { ids: string[]; patch: UpdateTask }>();
  const vezes: MarcaVez[] = [];

  /** Sumiu junto com uma tarefa que agora volta (a mãe, ou uma mãe acima dela): volta com ela. */
  const voltaCom = (mae: string | null): boolean =>
    mae != null && !a.has(mae) && (excluidas.has(mae) || voltaCom(d.get(mae)?.mae ?? null));

  for (const [id, x] of d) {
    const velho = a.get(id);
    if (!velho) {
      if (excluidas.has(id)) ops.push({ tipo: 'restaurar', id });
      else if (!voltaCom(x.mae)) {
        ops.push({ tipo: 'criar', corpo: criacaoDe(h, x.t, x.mae) });
        vezes.push(...vezesMudaram({ ...x.t, registros: [] }, x.t));
      }
      continue;
    }
    const patch = patchDe(h, velho.t, x.t, velho.mae, x.mae);
    if (Object.keys(patch).length) {
      const chave = Object.keys(patch).every((k) => EM_LOTE.has(k))
        ? JSON.stringify(patch)
        : `só:${id}`;
      const g = mudancas.get(chave);
      if (g) g.ids.push(id);
      else mudancas.set(chave, { ids: [id], patch });
    }
    if (notasMudaram(velho.t, x.t)) ops.push({ tipo: 'notas', id, notas: notasPara(x.t.notas) });
    vezes.push(...vezesMudaram(velho.t, x.t));
  }
  for (const g of mudancas.values()) ops.push({ tipo: 'mudar', ...g });
  // Depois da regra (criada ou mudada), os registros das vezes, num lote de até 200.
  for (let i = 0; i < vezes.length; i += 200)
    ops.push({ tipo: 'vezes', itens: vezes.slice(i, i + 200) });

  const sumidas = [...a.keys()].filter((id) => !d.has(id));
  const fora = new Set(sumidas);
  // A subtarefa cuja mãe também sumiu sai junto com ela.
  const excluir = sumidas.filter((id) => {
    const m = a.get(id)!.mae;
    return !(m && fora.has(m));
  });
  if (excluir.length) ops.push({ tipo: 'excluir', ids: excluir });
  return ops;
}
