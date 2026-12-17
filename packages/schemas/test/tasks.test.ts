import { describe, expect, it } from 'vitest';
import { OccurrenceBatch, OccurrencePut, Recurrence, UpdateTask } from '../src';

const mensal = {
  mode: 'calendar',
  freq: 'month',
  interval: 1,
  monthDay: 5,
  dateRole: 'deadline',
  start: '2026-10-05',
} as const;

describe('Recurrence', () => {
  it('aceita a regra mensal com número de vezes e sem fim', () => {
    expect(Recurrence.parse({ ...mensal, count: 3, until: null })).toMatchObject({ count: 3 });
  });
  it('recusa intervalo zero, dia da semana fora de 0–6 e fim antes do começo', () => {
    expect(Recurrence.safeParse({ ...mensal, interval: 0 }).success).toBe(false);
    expect(Recurrence.safeParse({ ...mensal, freq: 'week', weekdays: [7] }).success).toBe(false);
    expect(Recurrence.safeParse({ ...mensal, until: '2026-10-04' }).success).toBe(false);
  });
  it('recusa campos desconhecidos', () => {
    expect(Recurrence.safeParse({ ...mensal, byDay: 1 }).success).toBe(false);
  });
  it('UpdateTask aceita tirar a regra (null)', () => {
    expect(UpdateTask.parse({ recurrence: null, deadline: '2026-12-05' })).toEqual({
      recurrence: null,
      deadline: '2026-12-05',
    });
  });
});

describe('ocorrências', () => {
  it('completedDay só com done', () => {
    expect(OccurrencePut.safeParse({ status: 'done', completedDay: '2026-12-06' }).success).toBe(
      true,
    );
    expect(OccurrencePut.safeParse({ status: 'skipped', completedDay: '2026-12-06' }).success).toBe(
      false,
    );
  });
  it('lote aceita desfazer (status null) e limita a 200 itens', () => {
    const item = {
      taskId: '0190f3c2-7d7a-7cc0-8000-000000000001',
      day: '2026-12-05',
      status: null,
    };
    expect(OccurrenceBatch.safeParse({ items: [item] }).success).toBe(true);
    expect(OccurrenceBatch.safeParse({ items: Array(201).fill(item) }).success).toBe(false);
  });
});
