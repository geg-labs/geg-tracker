import { env } from 'cloudflare:workers';
import { addDays } from '@geg/domain';
import { uuidv7, type OccurrenceDto, type TaskDto } from '@geg/schemas';
import { beforeEach, describe, expect, it } from 'vitest';
import { newClient, resetDb, today, type Client } from './helpers';

let a: Client;
let b: Client;

beforeEach(async () => {
  await resetDb();
  a = await newClient('a');
  b = await newClient('b');
});

const mensal = (start: string) => ({
  mode: 'calendar',
  freq: 'month',
  interval: 1,
  monthDay: 5,
  dateRole: 'deadline',
  start,
  until: null,
});

async function serie(c: Client, extra: Record<string, unknown> = {}) {
  const id = uuidv7();
  const res = await c.json('POST', '/tasks', {
    id,
    title: 'Pagar aluguel {Mês}',
    recurrence: mensal('2026-10-05'),
    ...extra,
  });
  expect(res.status).toBe(201);
  return id;
}

type Lista = { tasks: TaskDto[]; occurrences: OccurrenceDto[] };
const lista = async (c: Client) => (await c.json<Lista>('GET', '/tasks')).body;

describe('séries: regra na tarefa', () => {
  it('cria a série sem datas próprias e devolve a regra', async () => {
    const id = await serie(a, { deadline: '2026-10-05', plan: { type: 'day', day: today() } });
    const t = (await lista(a)).tasks.find((x) => x.id === id)!;
    expect(t.recurrence).toMatchObject({ freq: 'month', monthDay: 5, dateRole: 'deadline' });
    expect(t).toMatchObject({ deadline: null, plannedDate: null, plannedWeek: null });
  });

  it('tirar a regra volta a ser tarefa comum, com a data da vez', async () => {
    const id = await serie(a);
    const r = await a.json('PATCH', `/tasks/${id}`, { recurrence: null, deadline: '2026-12-05' });
    expect(r.status).toBe(200);
    expect(r.body.tasks[0]).toMatchObject({ recurrence: null, deadline: '2026-12-05' });
  });

  it('subtarefa não repete, e série não ganha subtarefa (409 recurring_task)', async () => {
    const id = await serie(a);
    const sub = await a.json('POST', '/tasks', { id: uuidv7(), title: 's', parentTaskId: id });
    expect(sub).toMatchObject({ status: 409, body: { error: 'recurring_task' } });
    const mae = uuidv7();
    await a.json('POST', '/tasks', { id: mae, title: 'mãe' });
    await a.json('POST', '/tasks', { id: uuidv7(), title: 'filha', parentTaskId: mae });
    const r = await a.json('PATCH', `/tasks/${mae}`, { recurrence: mensal(today()) });
    expect(r).toMatchObject({ status: 409, body: { error: 'recurring_task' } });
  });

  it('recusa regra inválida (fim antes do começo)', async () => {
    const r = await a.json('POST', '/tasks', {
      id: uuidv7(),
      title: 'x',
      recurrence: { ...mensal('2026-10-05'), until: '2026-10-01' },
    });
    expect(r.status).toBe(400);
  });
});

describe('séries: vezes feitas e puladas', () => {
  it('marca feita (hoje por padrão), troca para pulada e desfaz', async () => {
    const id = await serie(a);
    const put = await a.json('PUT', `/tasks/${id}/occurrences/2026-10-05`, { status: 'done' });
    expect(put).toMatchObject({ status: 200, body: { status: 'done', completedDay: today() } });
    await a.json('PUT', `/tasks/${id}/occurrences/2026-11-05`, {
      status: 'done',
      completedDay: '2026-11-04',
    });
    await a.json('PUT', `/tasks/${id}/occurrences/2026-11-05`, { status: 'skipped' });
    let l = await lista(a);
    expect(l.occurrences).toEqual([
      { taskId: id, day: '2026-10-05', status: 'done', completedDay: today() },
      { taskId: id, day: '2026-11-05', status: 'skipped', completedDay: null },
    ]);
    expect((await a.req('DELETE', `/tasks/${id}/occurrences/2026-11-05`)).status).toBe(204);
    l = await lista(a);
    expect(l.occurrences.map((o) => o.day)).toEqual(['2026-10-05']);
  });

  it('recusa tarefa que não repete, dia inválido e completedDay em pulada', async () => {
    const comum = uuidv7();
    await a.json('POST', '/tasks', { id: comum, title: 'comum' });
    expect(
      await a.json('PUT', `/tasks/${comum}/occurrences/2026-10-05`, { status: 'done' }),
    ).toMatchObject({ status: 409, body: { error: 'not_recurring' } });
    const id = await serie(a);
    expect((await a.json('PUT', `/tasks/${id}/occurrences/ontem`, { status: 'done' })).status).toBe(
      400,
    );
    expect(
      (
        await a.json('PUT', `/tasks/${id}/occurrences/2026-10-05`, {
          status: 'skipped',
          completedDay: '2026-10-05',
        })
      ).status,
    ).toBe(400);
  });

  it('lote é atômico: um item de outra pessoa não aplica nada', async () => {
    const minha = await serie(a);
    const dela = await serie(b);
    const r = await a.json('POST', '/tasks/occurrences/batch', {
      items: [
        { taskId: minha, day: '2026-10-05', status: 'done' },
        { taskId: dela, day: '2026-10-05', status: 'done' },
      ],
    });
    expect(r.status).toBe(404);
    expect((await lista(a)).occurrences).toEqual([]);
    const ok = await a.json('POST', '/tasks/occurrences/batch', {
      items: [
        { taskId: minha, day: '2026-10-05', status: 'done', completedDay: '2026-10-04' },
        { taskId: minha, day: '2026-11-05', status: 'skipped' },
      ],
    });
    expect(ok.status).toBe(200);
    expect(ok.body.occurrences).toHaveLength(2);
    const desfaz = await a.json('POST', '/tasks/occurrences/batch', {
      items: [{ taskId: minha, day: '2026-11-05', status: null }],
    });
    expect(desfaz.status).toBe(200);
    expect((await lista(a)).occurrences.map((o) => o.day)).toEqual(['2026-10-05']);
  });

  it('cada um só vê e mexe nas próprias séries', async () => {
    const dela = await serie(b);
    await b.json('PUT', `/tasks/${dela}/occurrences/2026-10-05`, { status: 'done' });
    expect(
      (await a.json('PUT', `/tasks/${dela}/occurrences/2026-11-05`, { status: 'done' })).status,
    ).toBe(404);
    expect((await a.req('DELETE', `/tasks/${dela}/occurrences/2026-10-05`)).status).toBe(404);
    expect((await lista(a)).occurrences).toEqual([]);
    expect((await lista(b)).occurrences).toHaveLength(1);
    const rows = await env.DB.prepare('SELECT count(*) AS n FROM activity_log WHERE action = ?')
      .bind('occurrence')
      .first<{ n: number }>();
    expect(rows?.n).toBe(1);
  });

  it('a série encerrada (until no passado) continua na lista com os registros', async () => {
    const id = await serie(a);
    await a.json('PUT', `/tasks/${id}/occurrences/2026-10-05`, { status: 'done' });
    await a.json('PATCH', `/tasks/${id}`, {
      recurrence: {
        ...mensal('2026-10-05'),
        until: addDays(today(), -1) > '2026-10-05' ? addDays(today(), -1) : '2026-10-05',
      },
    });
    const l = await lista(a);
    expect(l.tasks.find((t) => t.id === id)?.recurrence?.until).toBeTruthy();
    expect(l.occurrences).toHaveLength(1);
  });
});
