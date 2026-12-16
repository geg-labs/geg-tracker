import { uuidv7 } from '@geg/schemas';
import { beforeEach, describe, expect, it } from 'vitest';
import { newClient, resetDb, type Client } from './helpers';

let a: Client;
beforeEach(async () => {
  await resetDb();
  a = await newClient();
});

describe('/me e preferências', () => {
  it('GET /me traz semana e preferências com os padrões', async () => {
    const r = await a.json('GET', '/me');
    expect(r.body).toMatchObject({
      weekStart: 0,
      preferences: { priorityDisplay: 'number', mainLevels: [0, 1] },
    });
  });

  it('PATCH guarda só o que mudou; valor inválido → 400', async () => {
    let r = await a.json('PATCH', '/me/preferences', {
      doingColor: 'amber',
      visibleColumns: ['area', 'deadline'],
    });
    expect(r.body).toMatchObject({
      doingColor: 'amber',
      visibleColumns: ['area', 'deadline'],
      theme: 'dark',
    });
    r = await a.json('PATCH', '/me/preferences', { theme: 'light' });
    expect(r.body).toMatchObject({ doingColor: 'amber', theme: 'light' });
    expect((await a.json('PATCH', '/me/preferences', { theme: 'roxo' })).status).toBe(400);
    expect((await a.json('PATCH', '/me/preferences', { chaveNova: 1 })).status).toBe(400);
    expect((await a.json('GET', '/me')).body.preferences.theme).toBe('light');
  });
});

describe('áreas', () => {
  it('CRUD com dois níveis', async () => {
    const mae = uuidv7();
    const filha = uuidv7();
    expect(
      (
        await a.json('POST', '/categories', {
          id: mae,
          name: 'Saúde',
          color: 'green',
          icon: 'heart',
        })
      ).status,
    ).toBe(201);
    expect(
      (await a.json('POST', '/categories', { id: filha, name: 'Treino', parentId: mae })).status,
    ).toBe(201);
    expect(
      (await a.json('POST', '/categories', { id: uuidv7(), name: 'Neta', parentId: filha })).body,
    ).toEqual({ error: 'invalid_parent' });
    expect(
      (await a.json('POST', '/categories', { id: uuidv7(), name: 'x', color: 'azul' })).status,
    ).toBe(400);
    const r = await a.json('PATCH', `/categories/${mae}`, { color: '#337EA9', archived: true });
    expect(r.body).toMatchObject({ color: '#337EA9', archivedAt: expect.any(Number) });
    expect((await a.json('GET', '/categories')).body).toHaveLength(2);
  });

  it('não exclui área com subáreas ou tarefas pendentes', async () => {
    const cat = uuidv7();
    await a.json('POST', '/categories', { id: cat, name: 'Saúde' });
    const t = uuidv7();
    await a.json('POST', '/tasks', { id: t, title: 'x', categoryId: cat });
    expect((await a.json('DELETE', `/categories/${cat}`)).body).toEqual({
      error: 'category_in_use',
    });
    await a.json('PATCH', `/tasks/${t}`, { status: 'done' });
    expect((await a.json('DELETE', `/categories/${cat}`)).status).toBe(204);
    expect((await a.json('GET', '/categories')).body).toEqual([]);
  });
});
