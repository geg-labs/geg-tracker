/** Chamadas à API (mesma origem; sessão no cookie `__Host-`). Tipos de `@geg/schemas`. */
import type {
  CategoryDto,
  CreateCategory,
  CreateTask,
  MeResponse,
  NoteInput,
  OccurrenceBatch,
  PlanBatch,
  PlanDto,
  PreferencesPatch,
  TaskList,
  UpdateCategory,
  UpdateTask,
  UserPreferences,
} from '@geg/schemas';

export class ErroApi extends Error {
  constructor(
    readonly status: number,
    readonly codigo: string,
  ) {
    super(`${status} ${codigo}`);
  }
}

/** Chamado quando a sessão expira (401): o app volta ao login. */
let aoSair: () => void = () => {};
export const quandoSair = (f: () => void) => {
  aoSair = f;
};

async function chamar<T>(metodo: string, caminho: string, corpo?: unknown): Promise<T> {
  const r = await fetch(`/api/v1${caminho}`, {
    method: metodo,
    credentials: 'same-origin',
    headers: corpo === undefined ? {} : { 'Content-Type': 'application/json' },
    ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }),
  });
  if (r.status === 401 && caminho !== '/auth/login') aoSair();
  if (!r.ok) {
    const e = (await r.json().catch(() => ({}))) as { error?: string };
    throw new ErroApi(r.status, e.error ?? 'erro');
  }
  return (r.status === 204 ? undefined : await r.json()) as T;
}

export const api = {
  entrar: (username: string, password: string) =>
    chamar<unknown>('POST', '/auth/login', { username, password, mode: 'cookie' }),
  sair: () => chamar<void>('POST', '/auth/logout'),
  eu: () => chamar<MeResponse>('GET', '/me'),
  preferencias: (p: PreferencesPatch) => chamar<UserPreferences>('PATCH', '/me/preferences', p),

  areas: () => chamar<CategoryDto[]>('GET', '/categories'),
  criarArea: (c: CreateCategory) => chamar<CategoryDto>('POST', '/categories', c),
  mudarArea: (id: string, c: UpdateCategory) =>
    chamar<CategoryDto>('PATCH', `/categories/${id}`, c),
  excluirArea: (id: string) => chamar<void>('DELETE', `/categories/${id}`),

  plano: () => chamar<PlanDto>('GET', '/plan'),
  gravarPlano: (b: PlanBatch) => chamar<void>('POST', '/plan/batch', b),

  tarefas: () => chamar<TaskList>('GET', '/tasks'),
  historico: (from: string, to: string) =>
    chamar<TaskList>('GET', `/tasks/history?from=${from}&to=${to}`),
  criar: (t: CreateTask) => chamar<TaskList>('POST', '/tasks', t),
  mudar: (id: string, p: UpdateTask) => chamar<TaskList>('PATCH', `/tasks/${id}`, p),
  lote: (ids: string[], patch: UpdateTask | { delete: true }) =>
    chamar<unknown>('POST', '/tasks/batch', { ids, patch }),
  excluir: (id: string) => chamar<{ deletedIds: string[] }>('DELETE', `/tasks/${id}`),
  restaurar: (id: string) => chamar<TaskList>('POST', `/tasks/${id}/restore`),
  notas: (id: string, notes: NoteInput[]) =>
    chamar<unknown>('PUT', `/tasks/${id}/notes`, { notes }),
  vezes: (itens: OccurrenceBatch['items']) =>
    itens.length === 1 && itens[0]!.status === null
      ? chamar<void>('DELETE', `/tasks/${itens[0]!.taskId}/occurrences/${itens[0]!.day}`)
      : itens.length === 1
        ? chamar<unknown>('PUT', `/tasks/${itens[0]!.taskId}/occurrences/${itens[0]!.day}`, {
            status: itens[0]!.status,
            ...(itens[0]!.completedDay ? { completedDay: itens[0]!.completedDay } : {}),
          })
        : chamar<unknown>('POST', '/tasks/occurrences/batch', { items: itens }),
};
