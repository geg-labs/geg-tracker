import { describe, expect, it } from 'vitest';
import {
  adherence,
  addDays,
  autoOutcome,
  clipWindow,
  dailyRecords,
  defaultTrackerCommitment,
  diffDays,
  fulfilledDays,
  itemProgress,
  logicalDay,
  nextPeriodKey,
  pace,
  periodTotal,
  periodWindow,
  quantityCompletionDay,
  subtaskCounts,
  trackerMeasure,
  weekday,
  type TrackerTargetFacts,
} from '../src';
import { binaryTask, subtask, value } from './helpers';

describe('time', () => {
  it('aritmética de dias atravessa mês, ano e 29/fev', () => {
    expect(addDays('2025-12-31', 1)).toBe('2026-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(diffDays('2026-01-01', '2026-12-31')).toBe(364);
    expect(weekday('2026-01-05')).toBe(1); // segunda
  });

  it('virada às 04:00 respeita horário de verão (America/New_York, 08/mar/2026)', () => {
    const tz = 'America/New_York';
    // 03:30 EDT existe logo após o salto 02:00→03:00 e ainda é antes da virada.
    expect(logicalDay(Date.parse('2026-03-08T03:30:00-04:00'), tz)).toBe('2026-03-07');
    expect(logicalDay(Date.parse('2026-03-08T04:00:00-04:00'), tz)).toBe('2026-03-08');
  });

  it('virada à meia-noite = dia de calendário', () => {
    expect(logicalDay(Date.parse('2026-03-03T00:10:00-03:00'), 'America/Sao_Paulo', '00:00')).toBe(
      '2026-03-03',
    );
  });
});

describe('period', () => {
  it('janelas de mês e ano', () => {
    expect(periodWindow('month', '2028-02')).toEqual({ start: '2028-02-01', end: '2028-02-29' });
    expect(periodWindow('year', '2026')).toEqual({ start: '2026-01-01', end: '2026-12-31' });
    expect(nextPeriodKey('month', '2026-12')).toBe('2027-01');
    expect(() => periodWindow('month', '2026-13')).toThrow();
  });

  it('recorte até hoje', () => {
    const jan = periodWindow('month', '2026-01');
    expect(clipWindow(jan, '2026-01-10')).toEqual({ start: '2026-01-01', end: '2026-01-10' });
    expect(clipWindow(jan, '2025-12-31')).toBeNull();
  });
});

describe('subtarefas', () => {
  const jan = periodWindow('month', '2026-01');
  it('cancelada depois da janela continua no denominador daquele período', () => {
    const s = [
      subtask('a', { cancelledDay: '2026-02-03' }),
      subtask('b', { completedDay: '2026-01-04' }),
    ];
    expect(subtaskCounts(s, jan)).toEqual({ numerator: 1, denominator: 2 });
  });
  it('criada depois da janela não entra', () => {
    expect(subtaskCounts([subtask('a', { createdDay: '2026-02-01' })], jan)).toEqual({
      numerator: 0,
      denominator: 0,
    });
  });
});

describe('itens', () => {
  const jan = periodWindow('month', '2026-01');
  it('tarefa cancelada → não aplicável', () => {
    const t = binaryTask('x', { status: 'cancelled', cancelledDay: '2026-01-09' });
    expect(itemProgress({ id: 'i', kind: 'task', task: t }, jan)).toEqual({
      status: 'not_applicable',
      reason: 'cancelled',
    });
  });
  it('compromisso zero → não aplicável', () => {
    const t = {
      id: 'q',
      kind: 'quantity' as const,
      status: 'todo' as const,
      createdDay: '2026-01-01',
      target: 10,
    };
    expect(itemProgress({ id: 'i', kind: 'task', task: t, commitment: 0 }, jan)).toMatchObject({
      status: 'not_applicable',
      reason: 'zero_denominator',
    });
  });
  it('conclusão automática de quantitativa no dia em que atinge a meta', () => {
    const entries = [value('2026-01-02', 4), value('2026-01-05', 3), value('2026-01-07', 5)];
    expect(quantityCompletionDay({ target: 10 }, entries)).toBe('2026-01-07');
    expect(quantityCompletionDay({ target: 20 }, entries)).toBeNull();
  });
});

describe('trackers', () => {
  it('agregação "last" usa o último registro do dia', () => {
    const r = dailyRecords({ aggregation: 'last' }, [
      value('2026-01-02', 7, 200),
      value('2026-01-02', 6.5, 100),
    ]);
    expect(r.get('2026-01-02')).toEqual({ state: 'value', value: 7 });
  });

  it('valor tem precedência sobre "pulado" no mesmo dia', () => {
    const r = dailyRecords({ aggregation: 'sum' }, [
      { day: '2026-01-02', state: 'skipped' },
      value('2026-01-02', 1),
    ]);
    expect(r.get('2026-01-02')?.state).toBe('value');
  });

  it('weekdays: só seg/qua/sex são elegíveis', () => {
    const t: TrackerTargetFacts[] = [
      { effectiveFrom: '2026-01-01', frequency: { type: 'weekdays', days: [1, 3, 5] } },
    ];
    const r = dailyRecords({ aggregation: 'sum' }, [value('2026-01-05'), value('2026-01-06')]);
    expect(adherence(r, t, { start: '2026-01-05', end: '2026-01-11' })).toMatchObject({
      fulfilled: 1,
      eligible: 3,
    });
  });

  it('weekly_count: 3×/semana avaliado por semana', () => {
    const t: TrackerTargetFacts[] = [
      { effectiveFrom: '2026-01-01', frequency: { type: 'weekly_count', count: 3 } },
    ];
    const r = dailyRecords({ aggregation: 'sum' }, [
      value('2026-01-05'),
      value('2026-01-07'),
      value('2026-01-09'), // semana 05–11: cumprida
      value('2026-01-12'), // semana 12–18: só 1
    ]);
    expect(adherence(r, t, { start: '2026-01-05', end: '2026-01-18' })).toMatchObject({
      fulfilled: 1,
      eligible: 2,
    });
    // Semana em andamento ainda não cumprida não conta como falha.
    expect(adherence(r, t, { start: '2026-01-05', end: '2026-01-14' })).toMatchObject({
      fulfilled: 1,
      eligible: 1,
    });
  });

  it('period_days conta dias cumpridos, em qualquer dia do mês', () => {
    const t: TrackerTargetFacts[] = [
      { effectiveFrom: '2026-01-01', frequency: { type: 'period_days', count: 20 }, dailyGoal: 2 },
    ];
    const jan = periodWindow('month', '2026-01');
    const r = dailyRecords({ aggregation: 'sum' }, [
      { day: '2026-01-02', state: 'value', value: 2 },
      { day: '2026-01-03', state: 'value', value: 1.5 },
      { day: '2026-01-04', state: 'skipped' },
    ]);
    expect(fulfilledDays(r, t, jan)).toBe(1);
    expect(defaultTrackerCommitment(t, jan)).toBe(20);
    expect(trackerMeasure(t, jan)).toBe('days');
    expect(adherence(r, t, jan).rate).toBeNull();
  });

  it('period_total soma valores e define o compromisso padrão', () => {
    const t: TrackerTargetFacts[] = [
      { effectiveFrom: '2026-01-01', frequency: { type: 'period_total', total: 1200 } },
    ];
    const jan = periodWindow('month', '2026-01');
    const r = dailyRecords({ aggregation: 'sum' }, [
      value('2026-01-02', 90),
      value('2026-01-02', 30),
    ]);
    expect(periodTotal(r, jan)).toBe(120);
    expect(defaultTrackerCommitment(t, jan)).toBe(1200);
  });

  it('compromisso padrão diário = dias do período', () => {
    const t: TrackerTargetFacts[] = [{ effectiveFrom: '2025-01-01', frequency: { type: 'daily' } }];
    expect(defaultTrackerCommitment(t, periodWindow('month', '2026-02'))).toBe(28);
  });
});

describe('ritmo e outcome', () => {
  it('meta já atingida: ritmo necessário 0 e conclusão hoje', () => {
    const p = pace({
      target: 10,
      realized: 12,
      start: '2026-01-01',
      end: '2026-01-31',
      today: '2026-01-20',
    });
    expect(p.requiredRate).toBe(0);
    expect(p.estimatedCompletion).toBe('2026-01-20');
  });
  it('ritmo zero: sem data estimada; último dia: ritmo necessário indefinido', () => {
    const p = pace({
      target: 10,
      realized: 0,
      start: '2026-01-01',
      end: '2026-01-31',
      today: '2026-01-31',
    });
    expect(p.estimatedCompletion).toBeNull();
    expect(p.requiredRate).toBeNull();
  });
  it('outcome automático', () => {
    expect(autoOutcome(1)).toBe('achieved');
    expect(autoOutcome(0.4)).toBe('partial');
    expect(autoOutcome(0)).toBe('not_achieved');
    expect(autoOutcome(null)).toBe('not_achieved');
  });
});
