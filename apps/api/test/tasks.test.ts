import { env } from 'cloudflare:workers';
import { addDays } from '@geg/domain';
import { uuidv7, type TaskDto } from '@geg/schemas';
import { beforeEach, describe, expect, it } from 'vitest';
import { getDb } from '../src/db/client';
import { tasks } from '../src/db/schema';
import { newClient, resetDb, today, type Client } from './helpers';

let a: Client;

beforeEach(async () => {
  await resetDb();
  a = await newClient('a');
});

async function create(c: Client, body: Record<string, unknown>) {
  const id = uuidv7();
  const res = await c.json('POST', '/tasks', { id, title: 't', ...body });
  expect(res.status).toBe(201);
  return id;
}

async function list(c: Client, path = '/tasks') {
  const res = await c.json<{ tasks: TaskDto[]; notes: { taskId: string; body: string }[] }>(
    'GET',
    path,
  );
  expect(res.status).toBe(200);
  return res.body;
}

const byId = async (c: Client, id: string) => (await list(c)).tasks.find((t) => t.id === id);

describe('tarefas: criar e editar', () => {
  it('cria com padrões e devolve na lista, com notas', async () => {
    const id = await create(a, {
      title: 'Ligar para a avó',
      priority: 1,
      estimate: { value: 10, unit: 'minute' },
      notes: [{ id: uuidv7(), type: 'idea', body: 'domingo' }],
    });
    const l = await list(a);
    expect(l.tasks).toHaveLength(1);
    expect(l.tasks[0]).toMatchObject({
      id,
      status: 'todo',
      priority: 1,
      createdDay: today(),
      estimate: { value: 10, unit: 'minute' },
    });
    expect(l.notes).toEqual([
      expect.objectContaining({ taskId: id, body: 'domingo', type: 'idea' }),
    ]);
  });

  it('criar é idempotente pelo id', async () => {
    const id = uuidv7();
    expect((await a.json('POST', '/tasks', { id, title: 'x' })).status).toBe(201);
    expect((await a.json('POST', '/tasks', { id, title: 'x' })).status).toBe(200);
    expect((await list(a)).tasks).toHaveLength(1);
  });

  it('entrada inválida → 400', async () => {
    expect((await a.json('POST', '/tasks', { id: uuidv7(), title: '', priority: 5 })).status).toBe(
      400,
    );
    expect((await a.json('POST', '/tasks', { id: 'x', title: 'a' })).status).toBe(400);
  });

  it('concluir grava o dia lógico; reabrir limpa; conclusão retroativa', async () => {
    const id = await create(a, {});
    let r = await a.json('PATCH', `/tasks/${id}`, { status: 'done' });
    expect(r.body.tasks[0]).toMatchObject({ status: 'done', completedDay: today() });
    r = await a.json('PATCH', `/tasks/${id}`, { completedDay: '2026-01-05' });
    expect(r.body.tasks[0].completedDay).toBe('2026-01-05');
    r = await a.json('PATCH', `/tasks/${id}`, { status: 'paused' });
    expect(r.body.tasks[0]).toMatchObject({
      status: 'paused',
      completedDay: null,
      completedAt: null,
    });
    expect((await a.json('PATCH', `/tasks/${id}`, { completedDay: '2026-01-05' })).status).toBe(
      400,
    );
  });

  it('planejar: dia limpa a semana; só a semana guarda o domingo', async () => {
    const id = await create(a, {});
    let r = await a.json('PATCH', `/tasks/${id}`, { plan: { type: 'week', day: '2026-12-16' } });
    expect(r.body.tasks[0]).toMatchObject({ plannedDate: null, plannedWeek: '2026-12-13' });
    r = await a.json('PATCH', `/tasks/${id}`, { plan: { type: 'day', day: '2026-12-17' } });
    expect(r.body.tasks[0]).toMatchObject({ plannedDate: '2026-12-17', plannedWeek: null });
  });
});

describe('tarefa-mãe com subtarefas', () => {
  it('status derivado: concluir todas → done no dia da última; reabrir uma → doing', async () => {
    const d3 = addDays(today(), -3);
    const d1 = addDays(today(), -1);
    const mae = await create(a, {});
    const subs = [
      await create(a, { parentTaskId: mae }),
      await create(a, { parentTaskId: mae }),
      await create(a, { parentTaskId: mae }),
    ];
    await a.json('PATCH', `/tasks/${subs[0]}`, { status: 'done', completedDay: d3 });
    expect((await byId(a, mae))?.status).toBe('doing');
    await a.json('PATCH', `/tasks/${subs[1]}`, { status: 'done', completedDay: d1 });
    await a.json('PATCH', `/tasks/${subs[2]}`, { status: 'cancelled' });
    expect(await byId(a, mae)).toMatchObject({ status: 'done', completedDay: d1 });
    await a.json('PATCH', `/tasks/${subs[1]}`, { status: 'todo' });
    expect(await byId(a, mae)).toMatchObject({ status: 'doing', completedDay: null });
  });

  it('status da mãe não se edita direto', async () => {
    const mae = await create(a, {});
    await create(a, { parentTaskId: mae });
    const r = await a.json('PATCH', `/tasks/${mae}`, { status: 'done' });
    expect(r).toEqual({ status: 409, body: { error: 'derived_status' } });
  });

  it('subtarefa nova numa mãe concluída a reabre', async () => {
    const mae = await create(a, {});
    const s1 = await create(a, { parentTaskId: mae });
    await a.json('PATCH', `/tasks/${s1}`, { status: 'done' });
    expect((await byId(a, mae))?.status).toBe('done');
    await create(a, { parentTaskId: mae });
    expect((await byId(a, mae))?.status).toBe('doing');
  });

  it('área: trocar a da mãe leva as subtarefas; a subtarefa não troca sozinha', async () => {
    const saude = uuidv7();
    const estudos = uuidv7();
    await a.json('POST', '/categories', { id: saude, name: 'Saúde' });
    await a.json('POST', '/categories', { id: estudos, name: 'Estudos' });
    const mae = await create(a, { categoryId: saude });
    const s = await create(a, { parentTaskId: mae });
    expect((await byId(a, s))?.categoryId).toBe(saude);
    await a.json('PATCH', `/tasks/${mae}`, { categoryId: estudos });
    expect((await byId(a, s))?.categoryId).toBe(estudos);
    expect((await a.json('PATCH', `/tasks/${s}`, { categoryId: saude })).body).toEqual({
      error: 'subtask_category',
    });
  });

  it('mover entre mães recalcula as duas e assume a área da nova', async () => {
    const cat = uuidv7();
    await a.json('POST', '/categories', { id: cat, name: 'Estudos' });
    const m1 = await create(a, {});
    const m2 = await create(a, { categoryId: cat });
    const s1 = await create(a, { parentTaskId: m1 });
    const s2 = await create(a, { parentTaskId: m1 });
    await a.json('PATCH', `/tasks/${s1}`, { status: 'done' });
    expect((await byId(a, m1))?.status).toBe('doing');
    await a.json('PATCH', `/tasks/${s2}`, { parentTaskId: m2 });
    expect((await byId(a, m1))?.status).toBe('done');
    expect(await byId(a, s2)).toMatchObject({ parentTaskId: m2, categoryId: cat });
    expect((await byId(a, m2))?.status).toBe('todo');
    // Mãe com subtarefas entra em outra e leva a área para todas.
    expect((await a.json('PATCH', `/tasks/${m1}`, { parentTaskId: s2 })).status).toBe(200);
    expect(await byId(a, s1)).toMatchObject({ parentTaskId: m1, categoryId: cat });
    // Sem ciclo: nem para dentro dela mesma, nem de uma descendente.
    for (const alvo of [m2, s2, s1])
      expect((await a.json('PATCH', `/tasks/${m2}`, { parentTaskId: alvo })).body).toEqual({
        error: 'invalid_parent',
      });
  });
});

describe('lugar da subtarefa (E36)', () => {
  it('nulo ao criar; o que se manda fica, e só o dono muda', async () => {
    const mae = await create(a, {});
    const s1 = await create(a, { parentTaskId: mae });
    const s2 = await create(a, { parentTaskId: mae, sortOrder: 2000 });
    expect((await byId(a, s1))!.sortOrder).toBeNull();
    expect((await byId(a, s2))!.sortOrder).toBe(2000);
    expect((await a.json('PATCH', `/tasks/${s2}`, { sortOrder: 1500.5 })).status).toBe(200);
    expect((await byId(a, s2))!.sortOrder).toBe(1500.5);
    const b = await newClient('b');
    expect((await b.json('PATCH', `/tasks/${s2}`, { sortOrder: 1 })).status).toBe(404);
    expect((await byId(a, s2))!.sortOrder).toBe(1500.5);
  });
});

describe('subtarefas em vários níveis (E26)', () => {
  /** Viagem › (Destino, Reservas › (Voo, Hotel)). */
  async function viagem() {
    const raiz = await create(a, { title: 'Viagem' });
    const destino = await create(a, { parentTaskId: raiz, title: 'Destino' });
    const reservas = await create(a, { parentTaskId: raiz, title: 'Reservas' });
    const voo = await create(a, { parentTaskId: reservas, title: 'Voo' });
    const hotel = await create(a, { parentTaskId: reservas, title: 'Hotel' });
    return { raiz, destino, reservas, voo, hotel };
  }
  const status = async (id: string) => (await byId(a, id))?.status;

  it('o status sobe até o primeiro nível, e volta', async () => {
    const v = await viagem();
    await a.json('PATCH', `/tasks/${v.voo}`, { status: 'done' });
    expect([await status(v.reservas), await status(v.raiz)]).toEqual(['doing', 'doing']);
    await a.json('POST', '/tasks/batch', { ids: [v.destino, v.hotel], patch: { status: 'done' } });
    expect([await status(v.reservas), await status(v.raiz)]).toEqual(['done', 'done']);
    await a.json('PATCH', `/tasks/${v.hotel}`, { status: 'todo' });
    expect([await status(v.reservas), await status(v.raiz)]).toEqual(['doing', 'doing']);
  });

  it('a área da raiz desce a todos os níveis', async () => {
    const v = await viagem();
    const cat = uuidv7();
    await a.json('POST', '/categories', { id: cat, name: 'Lazer' });
    await a.json('PATCH', `/tasks/${v.raiz}`, { categoryId: cat });
    expect((await byId(a, v.hotel))?.categoryId).toBe(cat);
  });

  it('excluir leva todos os níveis; restaurar traz de volta', async () => {
    const v = await viagem();
    const antes = (await list(a)).tasks.length;
    await a.json('DELETE', `/tasks/${v.raiz}`);
    expect((await list(a)).tasks).toHaveLength(antes - 5);
    await a.json('POST', `/tasks/${v.raiz}/restore`);
    expect((await list(a)).tasks).toHaveLength(antes);
    expect((await byId(a, v.voo))?.parentTaskId).toBe(v.reservas);
  });

  it('excluir a neta pendente conclui as de cima; restaurar reabre', async () => {
    const v = await viagem();
    for (const id of [v.destino, v.voo]) await a.json('PATCH', `/tasks/${id}`, { status: 'done' });
    await a.json('DELETE', `/tasks/${v.hotel}`);
    expect([await status(v.reservas), await status(v.raiz)]).toEqual(['done', 'done']);
    await a.json('POST', `/tasks/${v.hotel}/restore`);
    expect([await status(v.reservas), await status(v.raiz)]).toEqual(['doing', 'doing']);
  });

  it('duplicar copia a árvore com as mães certas', async () => {
    const v = await viagem();
    const r = await a.json('POST', `/tasks/${v.raiz}/duplicate`);
    const copia = r.body.tasks as TaskDto[];
    expect(copia).toHaveLength(5);
    const de = (t: string) => copia.find((x) => x.title === t)!;
    expect(de('Voo').parentTaskId).toBe(de('Reservas').id);
    expect(de('Reservas').parentTaskId).toBe(de('Viagem').id);
  });
});

describe('lote, excluir, restaurar, duplicar, notas', () => {
  it('lote conclui 3 de uma vez; um id inválido não aplica nada', async () => {
    const ids = [await create(a, {}), await create(a, {}), await create(a, {})];
    const r = await a.json('POST', '/tasks/batch', { ids, patch: { status: 'done', priority: 0 } });
    expect(r.status).toBe(200);
    expect((await list(a)).tasks.every((t) => t.status === 'done' && t.priority === 0)).toBe(true);
    const outro = [await create(a, {}), uuidv7()];
    expect(
      (await a.json('POST', '/tasks/batch', { ids: outro, patch: { status: 'done' } })).status,
    ).toBe(404);
    expect((await byId(a, outro[0]!))?.status).toBe('todo');
  });

  it('lote com mãe que tem subtarefas e status → nada aplicado', async () => {
    const solta = await create(a, {});
    const mae = await create(a, {});
    await create(a, { parentTaskId: mae });
    const r = await a.json('POST', '/tasks/batch', {
      ids: [solta, mae],
      patch: { status: 'done' },
    });
    expect(r).toEqual({ status: 409, body: { error: 'derived_status' } });
    expect((await byId(a, solta))?.status).toBe('todo');
  });

  it('excluir leva subtarefas e notas; restaurar traz de volta', async () => {
    const mae = await create(a, { notes: [{ id: uuidv7(), type: 'note', body: 'n' }] });
    const s = await create(a, { parentTaskId: mae });
    const del = await a.json('DELETE', `/tasks/${mae}`);
    expect(new Set(del.body.deletedIds)).toEqual(new Set([mae, s]));
    expect((await list(a)).tasks).toHaveLength(0);
    expect((await a.json('POST', `/tasks/${mae}/restore`)).status).toBe(200);
    const l = await list(a);
    expect(l.tasks.map((t) => t.id).sort()).toEqual([mae, s].sort());
    expect(l.notes).toHaveLength(1);
  });

  it('excluir a última subtarefa pendente conclui a mãe; restaurar reabre', async () => {
    const mae = await create(a, {});
    const s1 = await create(a, { parentTaskId: mae });
    const s2 = await create(a, { parentTaskId: mae });
    await a.json('PATCH', `/tasks/${s1}`, { status: 'done' });
    await a.json('DELETE', `/tasks/${s2}`);
    expect((await byId(a, mae))?.status).toBe('done');
    await a.json('POST', `/tasks/${s2}/restore`);
    expect((await byId(a, mae))?.status).toBe('doing');
  });

  it('duplicar copia em todo, com subtarefas e notas', async () => {
    const mae = await create(a, {
      title: 'Mudança',
      notes: [{ id: uuidv7(), type: 'link', body: 'x' }],
    });
    const s = await create(a, { parentTaskId: mae, title: 'Transportadora' });
    await a.json('PATCH', `/tasks/${s}`, { status: 'done' });
    const r = await a.json('POST', `/tasks/${mae}/duplicate`);
    expect(r.status).toBe(201);
    const copia = r.body.tasks.find((t: TaskDto) => t.parentTaskId == null);
    expect(copia).toMatchObject({ title: 'Mudança', status: 'todo' });
    expect(r.body.tasks.find((t: TaskDto) => t.parentTaskId === copia.id)).toMatchObject({
      title: 'Transportadora',
      status: 'todo',
    });
    expect(r.body.notes).toEqual([expect.objectContaining({ taskId: copia.id, type: 'link' })]);
    expect((await list(a)).tasks).toHaveLength(4);
  });

  it('notas: PUT substitui a lista, na ordem enviada', async () => {
    const id = await create(a, { notes: [{ id: uuidv7(), type: 'note', body: 'velha' }] });
    const n1 = uuidv7();
    const r = await a.json('PUT', `/tasks/${id}/notes`, {
      notes: [
        { id: n1, type: 'question', body: 'primeira' },
        { id: uuidv7(), type: 'reminder', body: 'segunda' },
      ],
    });
    expect(r.body.map((n: { body: string; sortOrder: number }) => [n.body, n.sortOrder])).toEqual([
      ['primeira', 0],
      ['segunda', 1],
    ]);
    expect((await list(a)).notes.map((n) => n.body)).toEqual(['primeira', 'segunda']);
  });
});

describe('lista: pendentes + 30 dias, e histórico', () => {
  it('concluída há 29 dias vem; há 31 não vem, mas aparece no histórico', async () => {
    const recente = await create(a, {});
    const antiga = await create(a, {});
    const d29 = addDays(today(), -29);
    const d31 = addDays(today(), -31);
    await a.json('PATCH', `/tasks/${recente}`, { status: 'done', completedDay: d29 });
    await a.json('PATCH', `/tasks/${antiga}`, { status: 'done', completedDay: d31 });
    expect((await list(a)).tasks.map((t) => t.id)).toEqual([recente]);
    const h = await list(a, `/tasks/history?from=${d31}&to=${d31}`);
    expect(h.tasks.map((t) => t.id)).toEqual([antiga]);
    expect((await a.json('GET', `/tasks/history?from=2024-01-01&to=2026-01-01`)).status).toBe(400);
  });

  it('mãe pendente traz a subtarefa concluída há muito tempo', async () => {
    const mae = await create(a, {});
    const s1 = await create(a, { parentTaskId: mae });
    await create(a, { parentTaskId: mae });
    await a.json('PATCH', `/tasks/${s1}`, { status: 'done', completedDay: '2025-01-01' });
    expect((await list(a)).tasks).toHaveLength(3);
  });

  it('arquivadas só com ?archived=1', async () => {
    const id = await create(a, {});
    await a.json('PATCH', `/tasks/${id}`, { archived: true });
    expect((await list(a)).tasks).toHaveLength(0);
    expect((await list(a, '/tasks?archived=1')).tasks).toHaveLength(1);
  });
});

describe('isolamento entre usuários', () => {
  it('B não lê nem altera as tarefas e áreas de A', async () => {
    const b = await newClient('b');
    const cat = uuidv7();
    await a.json('POST', '/categories', { id: cat, name: 'Saúde' });
    const id = await create(a, {
      categoryId: cat,
      notes: [{ id: uuidv7(), type: 'note', body: 'segredo' }],
    });
    expect((await list(b)).tasks).toHaveLength(0);
    expect((await b.json('GET', '/categories')).body).toEqual([]);
    expect((await b.json('PATCH', `/tasks/${id}`, { title: 'x' })).status).toBe(404);
    expect((await b.json('DELETE', `/tasks/${id}`)).status).toBe(404);
    expect((await b.json('POST', `/tasks/${id}/duplicate`)).status).toBe(404);
    expect((await b.json('PUT', `/tasks/${id}/notes`, { notes: [] })).status).toBe(404);
    expect(
      (await b.json('POST', '/tasks/batch', { ids: [id], patch: { status: 'done' } })).status,
    ).toBe(404);
    expect((await b.json('POST', '/tasks', { id, title: 'roubo' })).status).toBe(409);
    expect(
      (await b.json('POST', '/tasks', { id: uuidv7(), title: 'x', categoryId: cat })).body,
    ).toEqual({ error: 'invalid_category' });
    expect((await b.json('PATCH', `/categories/${cat}`, { name: 'x' })).status).toBe(404);
    const row = await getDb(env.DB).select().from(tasks).get();
    expect(row?.title).toBe('t');
  });

  it('marca a tarefa para Pra mim, e quem não manda o campo não muda nada', async () => {
    const id = await create(a, { title: 'Plantar os temperos' });
    expect((await byId(a, id))?.leisure).toBe(false);
    await a.json('PATCH', `/tasks/${id}`, { leisure: true });
    await a.json('PATCH', `/tasks/${id}`, { title: 'Plantar temperos' });
    expect(await byId(a, id)).toMatchObject({ title: 'Plantar temperos', leisure: true });
  });
});
