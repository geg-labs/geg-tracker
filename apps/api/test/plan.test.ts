import { uuidv7, type PlanDto } from '@geg/schemas';
import { beforeEach, describe, expect, it } from 'vitest';
import { newClient, resetDb, type Client } from './helpers';

let a: Client;
beforeEach(async () => {
  await resetDb();
  a = await newClient('a');
});

const at = 1_700_000_000_000;
const tracker = (p: object = {}) => ({
  id: uuidv7(),
  categoryId: null,
  name: 'Ler',
  unit: null,
  valueType: 'boolean',
  kind: 'habit',
  icon: 'book',
  step: null,
  reminder: { at: '21:00', weekdays: [1, 3] },
  sortOrder: null,
  colorScale: null,
  createdAt: at,
  archivedAt: null,
  deleted: false,
  ...p,
});
const goal = (p: object = {}) => ({
  id: uuidv7(),
  title: 'Correr 60 km',
  motivation: null,
  periodType: 'month',
  periodKey: '2026-12',
  categoryId: null,
  priority: 1,
  parentGoalId: null,
  continuedFromId: null,
  trackMode: null,
  createdAt: at,
  deleted: false,
  ...p,
});
const entry = (trackerId: string, p: object = {}) => ({
  id: uuidv7(),
  trackerId,
  day: '2026-12-10',
  state: 'value',
  value: 1,
  createdAt: at,
  deleted: false,
  ...p,
});
const item = (goalId: string, p: object) => ({
  id: uuidv7(),
  goalId,
  taskId: null,
  trackerId: null,
  commitment: 60,
  originalCommitment: null,
  plan: null,
  linkedAt: at,
  sortOrder: null,
  removed: false,
  ...p,
});
const save = async (c: Client, body: object) => (await c.json('POST', '/plan/batch', body)).status;
const load = async (c: Client) => (await c.json<PlanDto>('GET', '/plan')).body;

describe('plano: hábitos, objetivos e revisão', () => {
  it('grava e devolve um objetivo com tudo o que é dele, num lote só', async () => {
    const t = tracker({ kind: 'progress', valueType: 'number', unit: 'km' });
    const year = goal({ periodType: 'year', periodKey: '2026', trackMode: 'steps' });
    // O mensal vem antes do anual que ele cita: a API põe na ordem.
    const month = goal({ parentGoalId: year.id });
    const target = {
      id: uuidv7(),
      trackerId: t.id,
      effectiveFrom: '2026-12-01',
      frequency: { type: 'period_days', count: 20 },
      dailyGoal: null,
    };
    const step = {
      id: uuidv7(),
      goalId: year.id,
      title: 'Passo',
      sortOrder: 0,
      doneDay: '2026-12-02',
      month: '2026-03',
      amount: null,
      initial: { month: '2026-02', amount: null, title: 'Passo' },
      dropped: false,
      settled: true,
      categoryId: null,
      monthGoalId: month.id,
      deleted: false,
    };
    const review = {
      id: uuidv7(),
      periodType: 'month',
      periodKey: '2026-12',
      data: { areas: {}, ended: [month.id], carried: {}, decided: true },
    };
    const i = item(month.id, {
      trackerId: t.id,
      originalCommitment: 80,
      plan: { '2026-12-20': 5 },
    });
    const e = entry(t.id, { value: 8 });
    const lote = {
      trackers: [t],
      goals: [month, year],
      targets: [target],
      items: [i],
      steps: [step],
      entries: [e],
      reviews: [review],
    };
    expect(await save(a, lote)).toBe(204);
    // De novo: idempotente.
    expect(await save(a, lote)).toBe(204);
    const p = await load(a);
    expect(p.trackers).toEqual([t]);
    expect(p.goals.map((g) => g.id).sort()).toEqual([month.id, year.id].sort());
    expect(p.targets).toEqual([target]);
    expect(p.items).toEqual([i]);
    expect(p.steps).toEqual([step]);
    expect(p.entries).toEqual([e]);
    expect(p.reviews).toEqual([review]);
  });

  it('guarda a escala de cores do hábito, e uma tela antiga não a apaga', async () => {
    const t = tracker(),
      escala = async () => (await load(a)).trackers.find((x) => x.id === t.id)?.colorScale;
    expect(await save(a, { trackers: [{ ...t, colorScale: 'green-red' }] })).toBe(204);
    expect(await save(a, { trackers: [{ ...t, colorScale: undefined }] })).toBe(204);
    expect(await escala()).toBe('green-red');
    expect(await save(a, { trackers: [{ ...t, colorScale: null }] })).toBe(204);
    expect(await escala()).toBeNull();
  });

  it('guarda o lugar do objetivo, do item e do hábito, e uma tela antiga não o apaga', async () => {
    const t = tracker(),
      g = goal(),
      i = item(g.id, { trackerId: t.id });
    const sortOrder = 2;
    expect(
      await save(a, {
        trackers: [{ ...t, sortOrder }],
        goals: [{ ...g, sortOrder }],
        items: [{ ...i, sortOrder }],
      }),
    ).toBe(204);
    const antiga = <T extends object>(x: T) => ({ ...x, sortOrder: undefined });
    expect(await save(a, { trackers: [antiga(t)], goals: [antiga(g)], items: [antiga(i)] })).toBe(
      204,
    );
    const p = await load(a);
    const de = (xs: { id: string; sortOrder?: number | null }[], id: string) =>
      xs.find((x) => x.id === id)?.sortOrder;
    expect([de(p.trackers, t.id), de(p.goals, g.id), de(p.items, i.id)]).toEqual([2, 2, 2]);
  });

  it('plano do ano: sem objetivo, por uma tela antiga e o plano inicial guardado', async () => {
    const step = {
      id: uuidv7(),
      goalId: null,
      title: 'Renovar o passaporte',
      sortOrder: 0,
      doneDay: null,
      deleted: false,
    };
    const plano = {
      month: '2027-06',
      amount: 30,
      initial: { month: '2027-05', amount: 20, title: '' },
      dropped: true,
      settled: true,
      categoryId: null,
      monthGoalId: null,
    };
    expect(await save(a, { steps: [{ ...step, ...plano }] })).toBe(204);
    // Quem não conhece o plano muda o resto e não o apaga.
    expect(await save(a, { steps: [{ ...step, title: 'Passaporte' }] })).toBe(204);
    expect((await load(a)).steps).toEqual([{ ...step, ...plano, title: 'Passaporte' }]);
    const review = {
      id: uuidv7(),
      periodType: 'year',
      periodKey: '2027',
      data: {
        areas: {},
        ended: [],
        carried: {},
        decided: false,
        yearPlan: { day: '2026-12-31', targets: { [uuidv7()]: 400 } },
      },
    };
    await save(a, { reviews: [review] });
    expect((await load(a)).reviews).toEqual([review]);
  });

  it('plano do ano: não cita objetivo nem área de outra pessoa', async () => {
    const b = await newClient('b');
    const g = goal();
    await save(b, { goals: [g] });
    const step = {
      id: uuidv7(),
      goalId: null,
      title: 'x',
      sortOrder: 0,
      doneDay: null,
      month: '2027-01',
      deleted: false,
    };
    expect(await save(a, { steps: [{ ...step, monthGoalId: g.id }] })).toBe(409);
    expect(await save(a, { steps: [{ ...step, categoryId: uuidv7() }] })).toBe(409);
  });

  it('excluir tira da leitura e restaurar traz de volta', async () => {
    const t = tracker();
    const e = entry(t.id);
    await save(a, { trackers: [t], entries: [e] });
    await save(a, { trackers: [{ ...t, deleted: true }], entries: [{ ...e, deleted: true }] });
    expect(await load(a)).toMatchObject({ trackers: [], entries: [] });
    await save(a, { trackers: [t], entries: [e] });
    expect(await load(a)).toMatchObject({ trackers: [{ id: t.id }], entries: [{ id: e.id }] });
  });

  it('uma meta por hábito e dia de início, e uma revisão por período', async () => {
    const t = tracker();
    const meta = (count: number) => ({
      id: uuidv7(),
      trackerId: t.id,
      effectiveFrom: '2026-12-01',
      frequency: { type: 'period_days', count },
      dailyGoal: null,
    });
    const rev = (decided: boolean) => ({
      id: uuidv7(),
      periodType: 'month',
      periodKey: '2026-12',
      data: { areas: {}, ended: [], carried: {}, decided },
    });
    expect(await save(a, { trackers: [t], targets: [meta(20)], reviews: [rev(false)] })).toBe(204);
    expect(await save(a, { targets: [meta(12)], reviews: [rev(true)] })).toBe(204);
    const p = await load(a);
    expect(p.targets).toHaveLength(1);
    expect(p.targets[0]!.frequency).toEqual({ type: 'period_days', count: 12 });
    expect(p.reviews).toHaveLength(1);
    expect(p.reviews[0]!.data.decided).toBe(true);
  });

  it('não lê, não grava e não cita o que é de outra pessoa', async () => {
    const b = await newClient('b');
    const t = tracker();
    const g = goal();
    await save(a, { trackers: [t], goals: [g] });
    expect(await load(b)).toMatchObject({ trackers: [], goals: [] });
    expect(await save(b, { trackers: [{ ...t, name: 'meu' }] })).toBe(409);
    expect(await save(b, { entries: [entry(t.id)] })).toBe(409);
    expect(await save(b, { goals: [goal({ parentGoalId: g.id })] })).toBe(409);
    expect(await save(b, { goals: [goal({ categoryId: uuidv7() })] })).toBe(409);
    const taskId = uuidv7();
    await a.json('POST', '/tasks', { id: taskId, title: 'x' });
    const mine = goal();
    expect(await save(b, { goals: [mine], items: [item(mine.id, { taskId })] })).toBe(409);
    expect((await load(a)).trackers[0]!.name).toBe('Ler');
    expect((await load(b)).goals).toEqual([]);
  });

  it('recusa linhas incoerentes', async () => {
    const t = tracker();
    const g = goal();
    expect(await save(a, { trackers: [t], entries: [entry(t.id, { value: null })] })).toBe(400);
    expect(await save(a, { goals: [goal({ periodKey: '2026' })] })).toBe(400);
    expect(await save(a, { goals: [goal({ trackMode: 'number' })] })).toBe(400);
    expect(await save(a, { goals: [g], items: [item(g.id, {})] })).toBe(400);
    expect(await save(a, { entries: Array.from({ length: 201 }, () => entry(t.id)) })).toBe(400);
  });

  it('Pra mim: guarda, muda e tira, só para quem é dono', async () => {
    const b = await newClient('b');
    const l = {
      id: uuidv7(),
      name: 'Tocar violão',
      icon: 'music',
      minutes: 30,
      once: false,
      lastDay: null,
      createdAt: at,
      deleted: false,
    };
    expect(await save(a, { leisure: [l] })).toBe(204);
    expect((await load(a)).leisure).toEqual([l]);
    expect((await load(b)).leisure).toEqual([]);
    expect(await save(b, { leisure: [{ ...l, name: 'meu' }] })).toBe(409);
    await save(a, { leisure: [{ ...l, lastDay: '2026-12-31' }] });
    expect((await load(a)).leisure).toEqual([{ ...l, lastDay: '2026-12-31' }]);
    await save(a, { leisure: [{ ...l, deleted: true }] });
    expect((await load(a)).leisure).toEqual([]);
  });

  it('exige sessão', async () => {
    const { app } = await import('../src/app');
    const { env } = await import('cloudflare:workers');
    expect((await app.request('/api/v1/plan', {}, env)).status).toBe(401);
  });

  it('mudar o plano de uma tarefa deixa o antes e o depois, só para quem é dono', async () => {
    const b = await newClient('b');
    const t = uuidv7();
    const dia = (day: string) => ({ plan: { type: 'day', day } });
    await a.json('POST', '/tasks', { id: t, title: 'Imposto', ...dia('2026-12-14') });
    await a.json('PATCH', `/tasks/${t}`, { title: 'Declarar imposto' });
    expect((await load(a)).planChanges).toEqual([]);
    await a.json('PATCH', `/tasks/${t}`, dia('2026-12-16'));
    await a.json('PATCH', `/tasks/${t}`, dia('2026-12-16'));
    await a.json('POST', '/tasks/batch', { ids: [t], patch: { plan: { type: 'clear' } } });
    const em = (date: string | null) => ({ date, week: null });
    expect((await load(a)).planChanges).toMatchObject([
      { taskId: t, from: em('2026-12-14'), to: em('2026-12-16') },
      { taskId: t, from: em('2026-12-16'), to: em(null) },
    ]);
    expect((await load(b)).planChanges).toEqual([]);
  });
});
