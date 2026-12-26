import { addDays } from '@geg/domain';
import { uuidv7 } from '@geg/schemas';
import { beforeEach, describe, expect, it } from 'vitest';
import { newClient, resetDb, today, type Client } from './helpers';

let a: Client;
beforeEach(async () => {
  await resetDb();
  a = await newClient('a');
});

const day = today();
const month = day.slice(0, 7);
const task = async (p: object) => {
  const id = uuidv7();
  expect((await a.req('POST', '/tasks', { id, title: 'Tarefa', ...p })).status).toBe(201);
  return id;
};
const habit = async (p: object = {}, target: object = {}) => {
  const id = uuidv7();
  const r = await a.req('POST', '/plan/batch', {
    trackers: [
      {
        id,
        categoryId: null,
        name: 'Ler',
        unit: null,
        valueType: 'boolean',
        kind: 'habit',
        icon: 'book',
        step: null,
        createdAt: Date.now() - 40 * 86_400_000,
        archivedAt: null,
        deleted: false,
        ...p,
      },
    ],
    targets: [
      {
        id: uuidv7(),
        trackerId: id,
        effectiveFrom: `${month}-01`,
        frequency: { type: 'period_days', count: 20 },
        dailyGoal: null,
        ...target,
      },
    ],
  });
  expect(r.status).toBe(204);
  return id;
};
const tap = (p: object, c = a) => c.json('POST', '/widgets/tap', { day, ...p });

describe('widgets', () => {
  it('tarefa de hoje: conclui, reabre e leva a cor da área', async () => {
    const area = uuidv7();
    await a.req('POST', '/categories', { id: area, name: 'Casa', color: 'green', icon: 'home' });
    const id = await task({ categoryId: area, plan: { type: 'day', day } });
    await task({ plan: { type: 'day', day: addDays(day, 1) } });
    const { body } = await a.json('GET', '/widgets');
    expect(body.tasks).toEqual([
      expect.objectContaining({ id, day: null, done: false, color: 'green', icon: 'home' }),
    ]);
    const t = { type: 'task', id, repeats: false };
    expect((await tap({ ...t, done: true })).body.tasks[0].done).toBe(true);
    // Repetir o mesmo toque não muda nada.
    expect((await tap({ ...t, done: true })).body.tasks[0].done).toBe(true);
    expect((await tap({ ...t, done: false })).body.tasks[0].done).toBe(false);
  });

  it('tarefa que repete: marca só a vez de hoje', async () => {
    const id = await task({
      recurrence: {
        mode: 'calendar',
        freq: 'day',
        interval: 1,
        dateRole: 'planned',
        start: addDays(day, -2),
      },
    });
    const { body } = await a.json('GET', '/widgets');
    expect(body.tasks).toEqual([expect.objectContaining({ id, day, done: false })]);
    const r = await tap({ type: 'task', id, repeats: true, done: true });
    expect(r.body.tasks).toEqual([expect.objectContaining({ id, day, done: true })]);
    const list = await a.json('GET', '/tasks');
    expect(list.body.occurrences).toHaveLength(1);
  });

  it('hábito: soma por toque, o mesmo toque não conta duas vezes, e limpar zera o dia', async () => {
    const id = await habit(
      { name: 'Água', valueType: 'number', unit: 'copos', step: 2 },
      { dailyGoal: 8 },
    );
    const entryId = uuidv7();
    const add = { type: 'add', id, amount: 2, entryId };
    await tap(add);
    let { body } = await tap(add);
    expect(body.habits[0]).toMatchObject({ value: 2, goal: 8, step: 2, done: 0, commitment: 20 });
    expect(body.habits[0].week.at(-1)).toBe(0.25);
    ({ body } = await tap({ ...add, amount: 6, entryId: uuidv7() }));
    expect(body.habits[0]).toMatchObject({ value: 8, done: 1 });
    ({ body } = await tap({ type: 'clear', id }));
    expect(body.habits[0]).toMatchObject({ value: 0, done: 0 });
  });

  it('dia que já virou: não grava, só atualiza', async () => {
    const id = await habit();
    const r = await tap({ type: 'add', id, amount: 1, entryId: uuidv7(), day: addDays(day, -1) });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ day, habits: [{ value: 0, week: [0, 0, 0, 0, 0, 0, 0] }] });
  });

  it('ninguém vê nem toca no que é de outra pessoa', async () => {
    const id = await habit();
    const t = await task({ plan: { type: 'day', day } });
    const b = await newClient('b');
    expect((await b.json('GET', '/widgets')).body).toMatchObject({ tasks: [], habits: [] });
    expect((await tap({ type: 'add', id, amount: 1, entryId: uuidv7() }, b)).status).toBe(404);
    expect((await tap({ type: 'clear', id }, b)).status).toBe(404);
    expect((await tap({ type: 'task', id: t, repeats: false, done: true }, b)).status).toBe(404);
    expect((await a.json('GET', '/widgets')).body.habits[0].value).toBe(0);
  });
});
