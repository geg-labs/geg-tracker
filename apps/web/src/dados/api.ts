/** Chamadas à API. No site, mesma origem e sessão no cookie `__Host-`; no app Android, Bearer. Tipos de `@geg/schemas`. */
import type {
  CalendarChoice,
  CalendarState,
  CategoryDto,
  CreateCategory,
  CreateTask,
  LoginResponse,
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
import { API, definirSessao, NATIVO, salvou, token } from '../nativo/nativo';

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
  const t = token();
  const r = await fetch(`${API}/api/v1${caminho}`, {
    method: metodo,
    credentials: 'same-origin',
    headers: {
      ...(corpo === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(t ? { Authorization: `Bearer ${t}` } : {}),
    },
    ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }),
  });
  if (r.status === 401 && caminho !== '/auth/login') {
    // Só se a sessão recusada ainda é a atual: uma resposta atrasada não derruba quem acabou de entrar.
    if (NATIVO && t && token() === t) definirSessao(null);
    aoSair();
  }
  if (!r.ok) {
    const e = (await r.json().catch(() => ({}))) as { error?: string };
    throw new ErroApi(r.status, e.error ?? 'erro');
  }
  if (metodo !== 'GET' && !caminho.startsWith('/auth')) salvou();
  return (r.status === 204 ? undefined : await r.json()) as T;
}

export const api = {
  entrar: async (username: string, password: string) => {
    const mode = NATIVO ? 'token' : 'cookie';
    const r = await chamar<LoginResponse>('POST', '/auth/login', { username, password, mode });
    if (r.token) definirSessao(r.token);
  },
  sair: async () => {
    await chamar<void>('POST', '/auth/logout').finally(() => {
      if (NATIVO) definirSessao(null);
    });
  },
  eu: () => chamar<MeResponse>('GET', '/me'),
  preferencias: (p: PreferencesPatch) => chamar<UserPreferences>('PATCH', '/me/preferences', p),

  areas: () => chamar<CategoryDto[]>('GET', '/categories'),
  criarArea: (c: CreateCategory) => chamar<CategoryDto>('POST', '/categories', c),
  mudarArea: (id: string, c: UpdateCategory) =>
    chamar<CategoryDto>('PATCH', `/categories/${id}`, c),
  excluirArea: (id: string) => chamar<void>('DELETE', `/categories/${id}`),

  plano: () => chamar<PlanDto>('GET', '/plan'),
  gravarPlano: (b: PlanBatch) => chamar<void>('POST', '/plan/batch', b),

  agenda: () => chamar<CalendarState>('GET', '/calendar'),
  conectarAgenda: (client: 'web' | 'app') =>
    chamar<{ url: string }>('POST', '/calendar/connect', { client }),
  terminarAgenda: (code: string, state: string) =>
    chamar<CalendarState>('POST', '/calendar/finish', { code, state }),
  agendas: () => chamar<CalendarChoice[]>('GET', '/calendar/calendars'),
  escolherAgendas: (ids: string[]) => chamar<CalendarState>('PUT', '/calendar/calendars', { ids }),
  desconectarAgenda: () => chamar<void>('DELETE', '/calendar'),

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
