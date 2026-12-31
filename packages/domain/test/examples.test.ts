/**
 * Exemplos de referência do DOMAIN.md §6. Cada `describe` corresponde a um exemplo;
 * alterar uma regra exige atualizar o DOMAIN.md e este arquivo no mesmo commit.
 */
import { describe, expect, it } from 'vitest';
import {
  adherence,
  buildSnapshot,
  comparePriority,
  chainCumulativeProgress,
  dailyMean,
  dailyRecords,
  defaultQuantityCommitment,
  deriveParentStatus,
  effectiveWeek,
  goalPeriodProgress,
  isFulfilled,
  isQuick,
  itemProgress,
  leavesOf,
  plannedYear,
  splitAmount,
  spreadLeftover,
  spreadMissing,
  logicalDay,
  monthlyGoalConflict,
  moveUnder,
  nextOccurrence,
  occurrencesBetween,
  isoWeek,
  occurrenceTitle,
  pendingOccurrences,
  pace,
  periodWindow,
  reposition,
  sumEstimates,
  placeInDay,
  suggestDays,
  type DayFacts,
  plan,
  recordingRate,
  snapshotDiverges,
  subtaskCounts,
  targetOn,
  weekOf,
  type EntryFacts,
  type GoalItemInput,
  type OccurrenceRecord,
  type Priority,
  type Recurrence,
  type SubtaskStatusFacts,
  type TaskFacts,
  type TrackerTargetFacts,
  dailyPlanChanges,
  plannedDays,
  postponements,
  type PlanSpot,
  widgetSummary,
  type WidgetFacts,
  instantOf,
  upcomingReminders,
  type ReminderFacts,
} from '../src';
import { binaryTask, series, subtask, value } from './helpers';

const DEC = periodWindow('month', '2025-12');
const JAN = periodWindow('month', '2026-01');

const taskItem = (task: TaskFacts, extra: Partial<GoalItemInput> = {}): GoalItemInput =>
  ({ id: `item-${task.id}`, kind: 'task', task, ...extra }) as GoalItemInput;

describe('E1 — continuação com tarefas', () => {
  const selecionar = binaryTask('selecionar', { completedDay: '2025-12-05' });
  const identidade = binaryTask('identidade', { completedDay: '2025-12-12' });
  const site = binaryTask('site');
  const publicar = binaryTask('publicar');
  const dez = [selecionar, identidade, site, publicar];

  it('dezembro fecha em 50%', () => {
    expect(
      goalPeriodProgress(
        dez.map((t) => taskItem(t)),
        DEC,
      ).value,
    ).toBe(0.5);
  });

  it('janeiro começa em 0% e o acumulado da cadeia continua 50%', () => {
    const jan = [site, publicar].map((t) => taskItem(t));
    expect(goalPeriodProgress(jan, JAN).value).toBe(0);
    expect(
      chainCumulativeProgress(
        dez.map((task) => ({ task })),
        '2026-01-01',
      ),
    ).toBe(0.5);
  });

  it('concluir "Desenvolver site" em 10/jan → janeiro 50%, acumulado 75%, dezembro intacto', () => {
    const siteDone = { ...site, status: 'done' as const, completedDay: '2026-01-10' };
    const jan = [siteDone, publicar].map((t) => taskItem(t));
    expect(goalPeriodProgress(jan, JAN).value).toBe(0.5);
    const chain = [selecionar, identidade, siteDone, publicar].map((task) => ({ task }));
    expect(chainCumulativeProgress(chain, '2026-01-10')).toBe(0.75);
    // Recalcular dezembro ao vivo não muda: a conclusão caiu fora da janela.
    expect(
      goalPeriodProgress(
        [selecionar, identidade, siteDone, publicar].map((t) => taskItem(t)),
        DEC,
      ).value,
    ).toBe(0.5);
  });
});

describe('E2 — quantitativo', () => {
  const aulas: TaskFacts = {
    id: 'aulas',
    kind: 'quantity',
    status: 'todo',
    createdDay: '2025-12-01',
    target: 20,
  };
  const dezEntries = series('2025-12-01', 12);
  const janEntries = series('2026-01-05', 3);
  const entries = [...dezEntries, ...janEntries];

  it('compromisso padrão de janeiro = 20 − 12 = 8', () => {
    expect(defaultQuantityCommitment(aulas, dezEntries, JAN.start)).toBe(8);
  });

  it('3 aulas em janeiro → 37,5% no mês e 75% acumulado', () => {
    const item = taskItem(aulas, { entries, commitment: 8 });
    expect(goalPeriodProgress([item], JAN).value).toBe(0.375);
    expect(chainCumulativeProgress([{ task: aulas, entries }], '2026-01-31')).toBe(0.75);
  });
});

describe('E3 — compromisso editado', () => {
  const aulas: TaskFacts = {
    id: 'aulas',
    kind: 'quantity',
    status: 'todo',
    createdDay: '2025-12-01',
    target: 20,
  };
  const dezEntries = series('2025-12-01', 12);

  it('3 aulas com compromisso 5 → 60%', () => {
    const item = taskItem(aulas, {
      entries: [...dezEntries, ...series('2026-01-05', 3)],
      commitment: 5,
    });
    expect(goalPeriodProgress([item], JAN).value).toBeCloseTo(0.6);
  });

  it('6 aulas → bruto 120%, agregado 100%, tarefa ainda aberta (18/20)', () => {
    const entries = [...dezEntries, ...series('2026-01-05', 6)];
    const p = itemProgress(taskItem(aulas, { entries, commitment: 5 }), JAN);
    expect(p).toMatchObject({ status: 'applicable', raw: 1.2, value: 1 });
    expect(chainCumulativeProgress([{ task: aulas, entries }], '2026-01-31')).toBe(0.9);
  });
});

describe('E4 — subtarefas no meio do mês', () => {
  const parent = binaryTask('portfolio');
  const A = subtask('A', { completedDay: '2025-12-03' });
  const B = subtask('B', { completedDay: '2025-12-08' });
  const C = subtask('C');
  const D = subtask('D');

  it('denominador inicial 2 → cria E (3) → cancela D (2) → conclui C: 50%', () => {
    expect(itemProgress(taskItem(parent, { subtasks: [A, B, C, D] }), JAN)).toMatchObject({
      numerator: 0,
      denominator: 2,
    });
    const E = subtask('E', { createdDay: '2026-01-10' });
    expect(itemProgress(taskItem(parent, { subtasks: [A, B, C, D, E] }), JAN)).toMatchObject({
      denominator: 3,
    });
    const Dc = subtask('D', { cancelledDay: '2026-01-15' });
    const Cd = subtask('C', { completedDay: '2026-01-20' });
    const final = itemProgress(taskItem(parent, { subtasks: [A, B, Cd, Dc, E] }), JAN);
    expect(final).toMatchObject({ numerator: 1, denominator: 2, value: 0.5 });
  });
});

describe('E5 — retroativo em mês revisado (alternativa a E1)', () => {
  const selecionar = binaryTask('selecionar', { completedDay: '2025-12-05' });
  const identidade = binaryTask('identidade', { completedDay: '2025-12-12' });
  const site = binaryTask('site');
  const publicar = binaryTask('publicar');

  const snapshotDez = buildSnapshot(
    goalPeriodProgress(
      [selecionar, identidade, site, publicar].map((t) => taskItem(t)),
      DEC,
    ),
    0.5,
  );
  const siteRetro = { ...site, status: 'done' as const, completedDay: '2025-12-28' };

  it('o snapshot de dezembro continua 50% e a divergência é detectada (ao vivo 75%)', () => {
    expect(snapshotDez.periodProgress).toBe(0.5);
    const live = goalPeriodProgress(
      [selecionar, identidade, siteRetro, publicar].map((t) => taskItem(t)),
      DEC,
    );
    expect(live.value).toBe(0.75);
    expect(snapshotDiverges(snapshotDez, buildSnapshot(live, 0.75))).toBe(true);
  });

  it('em janeiro o item vira "concluído antes do período": 0/1 = 0%; acumulado 75%', () => {
    const jan = goalPeriodProgress([taskItem(siteRetro), taskItem(publicar)], JAN);
    expect(jan.items[0]!.progress).toEqual({
      status: 'not_applicable',
      reason: 'resolved_before_period',
    });
    expect(jan.value).toBe(0);
    const chain = [selecionar, identidade, siteRetro, publicar].map((task) => ({ task }));
    expect(chainCumulativeProgress(chain, '2026-01-05')).toBe(0.75);
  });
});

describe('E6 — meta de tracker alterada', () => {
  const targets: TrackerTargetFacts[] = [
    { effectiveFrom: '2026-01-01', frequency: { type: 'daily' }, dailyGoal: 3 },
    { effectiveFrom: '2026-01-16', frequency: { type: 'daily' }, dailyGoal: 2 },
  ];
  const records = dailyRecords({ aggregation: 'sum' }, [
    value('2026-01-10', 2),
    value('2026-01-20', 2),
  ]);

  it('10/jan com 2 frutas não cumpre (meta 3); 20/jan cumpre (meta 2)', () => {
    expect(isFulfilled(records.get('2026-01-10'), targetOn(targets, '2026-01-10'))).toBe(false);
    expect(isFulfilled(records.get('2026-01-20'), targetOn(targets, '2026-01-20'))).toBe(true);
  });
});

describe('E7 — pulado × zero × sem registro', () => {
  const week = { start: '2026-01-05', end: '2026-01-11' };
  const daily: TrackerTargetFacts[] = [
    { effectiveFrom: '2026-01-01', frequency: { type: 'daily' } },
  ];

  it('aderência 4/6 e taxa de registro 6/7', () => {
    const entries: EntryFacts[] = [
      value('2026-01-05'),
      value('2026-01-06'),
      value('2026-01-07'),
      value('2026-01-08'),
      { day: '2026-01-09', state: 'zero', value: 0 },
      { day: '2026-01-10', state: 'skipped' },
      // 2026-01-11 sem registro
    ];
    const records = dailyRecords({ aggregation: 'sum' }, entries);
    const a = adherence(records, daily, week);
    expect(a).toMatchObject({ fulfilled: 4, eligible: 6 });
    expect(a.rate).toBeCloseTo(4 / 6);
    expect(recordingRate(records, week)).toBeCloseTo(6 / 7);
  });

  it('média de frutas 3, 2, 0, (vazio), 3 = 2,0', () => {
    const records = dailyRecords({ aggregation: 'sum' }, [
      value('2026-01-05', 3),
      value('2026-01-06', 2),
      { day: '2026-01-07', state: 'zero', value: 0 },
      value('2026-01-09', 3),
    ]);
    expect(dailyMean(records, { start: '2026-01-05', end: '2026-01-09' })).toBe(2);
  });
});

describe('E8 — virada do dia', () => {
  const tz = 'America/Sao_Paulo'; // UTC−3, sem horário de verão
  it('01:30 de 03/mar pertence a 02/mar; 04:00 pertence a 03/mar', () => {
    expect(logicalDay(Date.parse('2026-03-03T01:30:00-03:00'), tz, '04:00')).toBe('2026-03-02');
    expect(logicalDay(Date.parse('2026-03-03T04:00:00-03:00'), tz, '04:00')).toBe('2026-03-03');
  });
});

describe('E9 — ritmo', () => {
  it('30 aulas em 30 dias; no dia 15, 9 feitas', () => {
    const p = pace({
      target: 30,
      realized: 9,
      start: '2026-04-01',
      end: '2026-04-30',
      today: '2026-04-15',
    });
    expect(p.expected).toBe(15);
    expect(p.expectedRatio).toBe(0.5);
    expect(p.realizedRatio).toBeCloseTo(0.3);
    expect(p.currentRate).toBeCloseTo(0.6);
    expect(p.requiredRate).toBeCloseTo(1.4);
    expect(p.forecast).toBeCloseTo(18);
    expect(p.estimatedCompletion).toBe('2026-05-20'); // hoje + 35 dias
  });
});

describe('E10 — objetivo misto', () => {
  it('(1 + 0,6 + 0,8) / 3 = 80%', () => {
    const parceiro = binaryTask('parceiro', { completedDay: '2026-01-08' });
    const aulas: TaskFacts = {
      id: 'aulas',
      kind: 'quantity',
      status: 'todo',
      createdDay: '2026-01-01',
      target: 10,
    };
    const pratica: GoalItemInput = {
      id: 'pratica',
      kind: 'tracker',
      tracker: { id: 'ingles', aggregation: 'sum' },
      entries: series('2026-01-01', 20),
      targets: [{ effectiveFrom: '2026-01-01', frequency: { type: 'daily' } }],
      commitment: 25,
    };
    const items = [
      taskItem(parceiro),
      taskItem(aulas, { entries: series('2026-01-02', 6), commitment: 10 }),
      pratica,
    ];
    expect(goalPeriodProgress(items, JAN).value).toBeCloseTo(0.8);
  });
});

describe('E11 — status da tarefa-mãe derivado das subtarefas', () => {
  const st = (status: TaskFacts['status'], day?: string) => ({
    status,
    completedDay: status === 'done' ? (day ?? null) : null,
    cancelledDay: status === 'cancelled' ? (day ?? null) : null,
  });
  it('(done, done, todo) → doing', () => {
    expect(deriveParentStatus([st('done'), st('done'), st('todo')])?.status).toBe('doing');
  });
  it('(done, cancelled) → done, no dia da última conclusão', () => {
    expect(
      deriveParentStatus([
        st('done', '2026-01-04'),
        st('done', '2026-01-09'),
        st('cancelled', '2026-01-12'),
      ]),
    ).toEqual({ status: 'done', completedDay: '2026-01-09', cancelledDay: null });
  });
  it('(paused, todo) → paused; (doing, paused) → doing', () => {
    expect(deriveParentStatus([st('paused'), st('todo')])?.status).toBe('paused');
    expect(deriveParentStatus([st('doing'), st('paused')])?.status).toBe('doing');
  });
  it('(todo, todo) → todo; todas canceladas → cancelled', () => {
    expect(deriveParentStatus([st('todo'), st('todo')])?.status).toBe('todo');
    expect(
      deriveParentStatus([st('cancelled', '2026-01-02'), st('cancelled', '2026-01-05')]),
    ).toEqual({
      status: 'cancelled',
      completedDay: null,
      cancelledDay: '2026-01-05',
    });
  });
  it('reabrir uma subtarefa volta a mãe a pendente', () => {
    expect(deriveParentStatus([st('done', '2026-01-04'), st('todo')])?.status).toBe('doing');
  });
  it('sem subtarefas → null (vale o status da própria tarefa)', () => {
    expect(deriveParentStatus([])).toBeNull();
  });
});

describe('E12 — rápida', () => {
  const est = (v: number, u: 'minute' | 'hour' | 'day') => ({
    isQuick: false,
    estimateValue: v,
    estimateUnit: u,
  });
  it('10 min e 15 min → rápida; 1 h → não; 0,25 h → rápida; 1 dia → não', () => {
    expect(isQuick(est(10, 'minute'))).toBe(true);
    expect(isQuick(est(15, 'minute'))).toBe(true);
    expect(isQuick(est(1, 'hour'))).toBe(false);
    expect(isQuick(est(0.25, 'hour'))).toBe(true);
    expect(isQuick(est(1, 'day'))).toBe(false);
  });
  it('marcada à mão é rápida, com ou sem estimativa; limite configurável', () => {
    expect(isQuick({ isQuick: true, estimateValue: 2, estimateUnit: 'day' })).toBe(true);
    expect(isQuick(est(1, 'hour'), 60)).toBe(true);
  });
});

describe('E13 — ordem de prioridade', () => {
  it('[–, 4, 0, 2] ordena como [0, 2, 4, –]', () => {
    const ps: (Priority | null)[] = [null, 4, 0, 2];
    expect([...ps].sort(comparePriority)).toEqual([0, 2, 4, null]);
  });
});

describe('E14 — um objetivo mensal por tarefa em cada período', () => {
  const link = (goalId: string, periodType: 'month' | 'year', periodKey: string) => ({
    taskId: 't',
    goalId,
    periodType,
    periodKey,
  });
  const ativos = [link('jan-a', 'month', '2026-01'), link('ano', 'year', '2026')];
  it('outro objetivo de janeiro → conflito com o atual', () => {
    expect(monthlyGoalConflict(ativos, link('jan-b', 'month', '2026-01'))?.goalId).toBe('jan-a');
  });
  it('objetivo de fevereiro ou anual → sem conflito', () => {
    expect(monthlyGoalConflict(ativos, link('fev', 'month', '2026-02'))).toBeNull();
    expect(monthlyGoalConflict(ativos, link('ano-2', 'year', '2026'))).toBeNull();
  });
});

describe('E15 — mover para dentro de outra tarefa', () => {
  const estudos = { id: 'm2', categoryId: 'estudos' };
  it('subtarefa de Saúde movida para mãe em Estudos → Estudos', () => {
    expect(moveUnder('s', estudos, [])).toEqual({ ok: true, categoryId: 'estudos' });
  });
  it('a nova mãe pode ser subtarefa, em qualquer nível', () => {
    expect(moveUnder('x', estudos, ['m1', 'raiz'])).toEqual({ ok: true, categoryId: 'estudos' });
  });
  it('não fecha ciclo: ela mesma ou uma descendente → recusado', () => {
    expect(moveUnder('m2', estudos, [])).toEqual({ ok: false, reason: 'self' });
    expect(moveUnder('raiz', estudos, ['m1', 'raiz'])).toEqual({
      ok: false,
      reason: 'parent_is_descendant',
    });
  });
});

describe('E16 — semana planejada', () => {
  it('quarta 16/dez/2026 → semana de domingo 13/dez; o domingo é ele mesmo', () => {
    expect(weekOf('2026-12-16')).toBe('2026-12-13');
    expect(weekOf('2026-12-13')).toBe('2026-12-13');
    expect(weekOf('2026-12-19')).toBe('2026-12-13');
  });
  it('semana começando na segunda (week_start = 1)', () => {
    expect(weekOf('2026-12-13', 1)).toBe('2026-12-07');
    expect(weekOf('2026-12-16', 1)).toBe('2026-12-14');
  });
  it('definir o dia limpa a semana; "só na semana" limpa o dia', () => {
    expect(plan({ type: 'day', day: '2026-12-17' })).toEqual({
      plannedDate: '2026-12-17',
      plannedWeek: null,
    });
    expect(plan({ type: 'week', day: '2026-12-17' })).toEqual({
      plannedDate: null,
      plannedWeek: '2026-12-13',
    });
    expect(effectiveWeek({ plannedDate: '2026-12-17', plannedWeek: null })).toBe('2026-12-13');
  });
});

describe('E17 — progresso com os 5 status', () => {
  it('objetivo com (done, doing, paused, cancelled) → 1 de 3', () => {
    const items = [
      binaryTask('a', { completedDay: '2026-01-10' }),
      binaryTask('b', { status: 'doing' }),
      binaryTask('c', { status: 'paused' }),
      binaryTask('d', { status: 'cancelled', cancelledDay: '2026-01-12' }),
    ].map((t) => taskItem(t));
    expect(goalPeriodProgress(items, JAN).value).toBeCloseTo(1 / 3);
  });
  it('a mesma regra na barra de uma tarefa com subtarefas', () => {
    const subs = [
      subtask('a', { completedDay: '2026-01-10' }),
      subtask('b', { status: 'doing' }),
      subtask('c', { status: 'paused' }),
      subtask('d', { cancelledDay: '2026-01-12' }),
    ];
    expect(subtaskCounts(subs, JAN)).toEqual({ numerator: 1, denominator: 3 });
  });
});

// ---------------------------------------------------------------- recorrência (E18–E25)
const mensal = (extra: Partial<Recurrence> = {}): Recurrence => ({
  mode: 'calendar',
  freq: 'month',
  interval: 1,
  dateRole: 'deadline',
  start: '2026-01-05',
  ...extra,
});
const feita = (day: string, completedDay = day): OccurrenceRecord => ({
  day,
  status: 'done',
  completedDay,
});

describe('E18 — mensal no dia 31 cai no último dia dos meses curtos', () => {
  it('31/jan, 28/fev, 31/mar, 30/abr', () => {
    const r = mensal({ start: '2026-01-31', monthDay: 31 });
    expect(occurrencesBetween(r, '2026-01-01', '2026-04-30')).toEqual([
      '2026-01-31',
      '2026-02-28',
      '2026-03-31',
      '2026-04-30',
    ]);
  });
  it('anual em 29/fev vira 28/fev nos anos comuns', () => {
    const r = mensal({ freq: 'year', start: '2028-02-29' });
    expect(occurrencesBetween(r, '2028-01-01', '2030-12-31')).toEqual([
      '2028-02-29',
      '2029-02-28',
      '2030-02-28',
    ]);
  });
});

describe('E19 — semanal seg e qui, a cada 2 semanas', () => {
  it('conta as semanas a partir da semana de início', () => {
    const r = mensal({ freq: 'week', interval: 2, weekdays: [1, 4], start: '2026-01-05' });
    expect(occurrencesBetween(r, '2026-01-01', '2026-02-06')).toEqual([
      '2026-01-05',
      '2026-01-08',
      '2026-01-19',
      '2026-01-22',
      '2026-02-02',
      '2026-02-05',
    ]);
  });
});

describe('E20 — calendário: vezes não feitas ficam atrasadas até concluir ou pular', () => {
  const r = mensal({ monthDay: 5 });
  it('janeiro feita; em 10/mar ficam fev e mar atrasadas, e abril é a vez atual', () => {
    expect(pendingOccurrences(r, [feita('2026-01-05')], '2026-03-10')).toEqual([
      { day: '2026-02-05', overdue: true },
      { day: '2026-03-05', overdue: true },
      { day: '2026-04-05', overdue: false },
    ]);
  });
  it('pular fevereiro tira ela da lista', () => {
    const pulada: OccurrenceRecord = { day: '2026-02-05', status: 'skipped', completedDay: null };
    expect(
      pendingOccurrences(r, [feita('2026-01-05'), pulada], '2026-03-10').map((x) => x.day),
    ).toEqual(['2026-03-05', '2026-04-05']);
  });
  it('a vez de hoje feita: a atual passa a ser a próxima', () => {
    expect(pendingOccurrences(r, [feita('2026-01-05')], '2026-01-05')).toEqual([
      { day: '2026-02-05', overdue: false },
    ]);
  });
  it('com a data como dia planejado, nada fica atrasado', () => {
    const p = mensal({ monthDay: 5, dateRole: 'planned' });
    expect(pendingOccurrences(p, [], '2026-02-10').every((x) => !x.overdue)).toBe(true);
  });
});

describe('E21 — depois de feita: a próxima conta do dia em que foi feita', () => {
  const r = mensal({ mode: 'after_done', interval: 3, start: '2026-01-10' });
  it('sem registro, a vez é o início', () => {
    expect(pendingOccurrences(r, [], '2026-02-01')).toEqual([{ day: '2026-01-10', overdue: true }]);
  });
  it('feita com 10 dias de atraso (20/jan) → próxima em 20/abr', () => {
    expect(pendingOccurrences(r, [feita('2026-01-10', '2026-01-20')], '2026-02-01')).toEqual([
      { day: '2026-04-20', overdue: false },
    ]);
  });
  it('pulada conta do dia da vez: pular 20/abr → 20/jul', () => {
    const recs: OccurrenceRecord[] = [
      feita('2026-01-10', '2026-01-20'),
      { day: '2026-04-20', status: 'skipped', completedDay: null },
    ];
    expect(pendingOccurrences(r, recs, '2026-05-01').map((x) => x.day)).toEqual(['2026-07-20']);
  });
});

describe('E22 — término (`until`)', () => {
  it('diária de 1 a 3/jan, nada feito: as 3 atrasadas e nenhuma vez futura', () => {
    const r = mensal({ freq: 'day', start: '2026-01-01', until: '2026-01-03' });
    expect(pendingOccurrences(r, [], '2026-01-10').map((x) => x.day)).toEqual([
      '2026-01-01',
      '2026-01-02',
      '2026-01-03',
    ]);
    expect(nextOccurrence(r, '2026-01-04')).toBeNull();
  });
});

describe('E23 — mudar a regra recomeça hoje', () => {
  it('as atrasadas da regra antiga somem; os registros continuam no histórico', () => {
    const antes = mensal({ monthDay: 5 });
    expect(pendingOccurrences(antes, [], '2026-03-10')).toHaveLength(4);
    const depois = mensal({ monthDay: 5, start: '2026-03-10' });
    expect(pendingOccurrences(depois, [feita('2026-01-05')], '2026-03-10')).toEqual([
      { day: '2026-04-05', overdue: false },
    ]);
  });
});

describe('E24 — término por número de vezes (`count`)', () => {
  it('mensal dia 5 com 3 vezes desde 05/10: só 05/10, 05/11 e 05/12', () => {
    const r = mensal({ monthDay: 5, start: '2026-10-05', count: 3 });
    expect(occurrencesBetween(r, '2026-10-01', '2027-12-31')).toEqual([
      '2026-10-05',
      '2026-11-05',
      '2026-12-05',
    ]);
    expect(nextOccurrence(r, '2026-12-06')).toBeNull();
    const recs = ['2026-10-05', '2026-11-05', '2026-12-05'].map((d) => feita(d));
    expect(pendingOccurrences(r, recs, '2027-01-10')).toEqual([]);
  });
  it('com `until` antes da 3ª vez, vale o que acabar primeiro', () => {
    const r = mensal({ monthDay: 5, start: '2026-10-05', count: 3, until: '2026-11-30' });
    expect(occurrencesBetween(r, '2026-10-01', '2027-12-31')).toEqual(['2026-10-05', '2026-11-05']);
  });
  it('depois de feita: para quando houver N registros desde o início', () => {
    const r = mensal({ mode: 'after_done', interval: 3, start: '2026-01-10', count: 2 });
    expect(pendingOccurrences(r, [feita('2026-01-10')], '2026-02-01')).toHaveLength(1);
    const recs = [
      feita('2026-01-10'),
      { day: '2026-04-10', status: 'skipped' as const, completedDay: null },
    ];
    expect(pendingOccurrences(r, recs, '2026-05-01')).toEqual([]);
  });
});

describe('E25 — título de cada vez', () => {
  it('as variáveis vêm da data da vez', () => {
    expect(occurrenceTitle('Pagar aluguel {Mês}', '2027-01-05')).toBe('Pagar aluguel janeiro');
    expect(occurrenceTitle('Revisão {Semana}', '2026-12-18')).toBe('Revisão semana 51');
    expect(occurrenceTitle('Fatura {Data}/{Ano}', '2026-03-07')).toBe('Fatura 07/03/2026');
    expect(occurrenceTitle('Sem variável {Outra}', '2026-03-07')).toBe('Sem variável {Outra}');
  });
  it('semana ISO: 01/01/2027 (sexta) ainda é a semana 53 de 2026', () => {
    expect(isoWeek('2027-01-01')).toBe(53);
    expect(isoWeek('2027-01-04')).toBe(1);
  });
});

describe('E26 — subtarefas em vários níveis', () => {
  interface No {
    id: string;
    status: 'todo' | 'done' | 'cancelled';
    completedDay?: string;
    kids?: No[];
  }
  const viagem = (hotel: No['status']): No => ({
    id: 'viagem',
    status: 'todo',
    kids: [
      { id: 'destino', status: 'done', completedDay: '2026-01-04' },
      {
        id: 'reservas',
        status: 'todo',
        kids: [
          { id: 'voo', status: 'done', completedDay: '2026-01-09' },
          { id: 'hotel', status: hotel, completedDay: '2026-01-12' },
          { id: 'carro', status: 'cancelled' },
        ],
      },
    ],
  });
  const folhas = (n: No) => leavesOf(n, (x) => x.kids);
  const status = (n: No): SubtaskStatusFacts => {
    const d = deriveParentStatus((n.kids ?? []).map(status));
    return d ?? { status: n.status, completedDay: n.completedDay };
  };
  it('contam as folhas: destino, voo, hotel (carro cancelado) → 2 de 3', () => {
    expect(folhas(viagem('todo')).map((x) => x.id)).toEqual(['destino', 'voo', 'hotel', 'carro']);
    const validas = folhas(viagem('todo')).filter((x) => x.status !== 'cancelled');
    expect([validas.filter((x) => x.status === 'done').length, validas.length]).toEqual([2, 3]);
  });
  it('o status sobe nível a nível: reservas e viagem ficam fazendo; com o hotel, concluídas em 12/jan', () => {
    expect(status(viagem('todo').kids![1]!).status).toBe('doing');
    expect(status(viagem('todo')).status).toBe('doing');
    expect(status(viagem('done'))).toMatchObject({ status: 'done', completedDay: '2026-01-12' });
  });
});

describe('E27 — Onde a tarefa aparece no Início (hoje 16/dez, semana de 13/dez)', () => {
  const lugar = (x: Partial<DayFacts<string>>) =>
    placeInDay(
      { plannedDate: null, plannedWeek: null, deadline: null, ...x },
      '2026-12-16',
      '2026-12-13',
    );
  it('o dia planejado manda, mesmo com prazo vencido ou de hoje', () => {
    expect(lugar({ plannedDate: '2026-12-16', deadline: '2026-12-14' })).toEqual({ kind: 'plan' });
    expect(lugar({ plannedDate: '2026-12-18', deadline: '2026-12-14' })).toEqual({
      kind: 'scheduled',
      day: '2026-12-18',
    });
  });
  it('vence hoje sem estar no plano: aviso à parte, também se o dia planejado passou', () => {
    expect(lugar({ deadline: '2026-12-16' })).toEqual({ kind: 'due' });
    expect(lugar({ plannedDate: '2026-12-14', deadline: '2026-12-16' })).toEqual({ kind: 'due' });
  });
  it('para replanejar: dia que passou, semana que passou ou prazo vencido sem plano', () => {
    expect(lugar({ plannedDate: '2026-12-15' })).toEqual({ kind: 'replan' });
    expect(lugar({ plannedWeek: '2026-12-06' })).toEqual({ kind: 'replan' });
    expect(lugar({ deadline: '2026-12-14' })).toEqual({ kind: 'replan' });
  });
  it('vencida levada para esta semana sai de replanejar; com prazo à frente, aparece no dia do prazo', () => {
    expect(lugar({ plannedWeek: '2026-12-13', deadline: '2026-12-14' })).toEqual({ kind: 'week' });
    expect(lugar({ deadline: '2026-12-20' })).toEqual({ kind: 'scheduled', day: '2026-12-20' });
    expect(lugar({})).toEqual({ kind: 'none' });
  });
});

describe('E28 — Sugestão de dia ao replanejar (4 h por dia)', () => {
  it('hoje com 200 min: 30 cabe hoje; 60 vai para amanhã; 90 não cabe na metade de amanhã → dia 2', () => {
    expect(suggestDays([30, 60, 90], [200, 0, 0, 0])).toEqual([0, 1, 2]);
  });
  it('não coube em nenhum dia → último', () => {
    expect(suggestDays([300], [200, 0, 0])).toEqual([2]);
  });
});

describe('E31 — Adiada e planejada no dia', () => {
  const em = (date: string) => ({ date, week: null });
  const naSemana = (week: string) => ({ date: null, week });
  const muda = (day: string, from: PlanSpot, to: PlanSpot) => ({ day, from, to });
  const nada = { date: null, week: null };
  it('14 → 16 no dia 14 e 16 → 20 no dia 18: adiada 2 vezes, esteve no plano de 14, 16 e 20', () => {
    const cs = [
      muda('2026-12-14', em('2026-12-14'), em('2026-12-16')),
      muda('2026-12-18', em('2026-12-16'), em('2026-12-20')),
    ];
    expect(postponements(cs)).toHaveLength(2);
    expect(plannedDays('2026-12-20', cs)).toEqual(['2026-12-14', '2026-12-16', '2026-12-20']);
  });
  it('mudar antes de o dia chegar adia, mas não conta no plano daquele dia', () => {
    const cs = [muda('2026-12-12', em('2026-12-14'), em('2026-12-16'))];
    expect(postponements(cs)).toHaveLength(1);
    expect(plannedDays('2026-12-16', cs)).toEqual(['2026-12-16']);
  });
  it('várias mudanças no mesmo dia valem uma; ida e volta, nenhuma', () => {
    const ida = muda('2026-12-14', em('2026-12-14'), em('2026-12-15'));
    expect(
      postponements([ida, muda('2026-12-14', em('2026-12-15'), em('2026-12-18'))]),
    ).toHaveLength(1);
    expect(dailyPlanChanges([ida, muda('2026-12-14', em('2026-12-15'), em('2026-12-14'))])).toEqual(
      [],
    );
  });
  it('não é adiar: antecipar, tirar a data, planejar pela primeira vez, trocar pela mesma semana', () => {
    for (const [from, to] of [
      [em('2026-12-16'), em('2026-12-15')],
      [em('2026-12-16'), nada],
      [nada, em('2026-12-16')],
      [em('2026-12-16'), naSemana('2026-12-13')],
      [naSemana('2026-12-13'), em('2026-12-19')],
    ] as const)
      expect(postponements([muda('2026-12-14', from, to)])).toEqual([]);
    expect(
      postponements([muda('2026-12-14', naSemana('2026-12-13'), naSemana('2026-12-20'))]),
    ).toHaveLength(1);
  });
});

describe('E32 — Widgets do Android', () => {
  const tarefa = (id: string, p: Partial<WidgetFacts['tasks'][number]>) => ({
    id,
    parentTaskId: null,
    categoryId: null,
    title: id,
    priority: null,
    status: 'todo' as const,
    createdDay: '2026-12-01',
    completedDay: null,
    cancelledDay: null,
    plannedDate: null,
    plannedWeek: null,
    deadline: null,
    recurrence: null,
    ...p,
  });
  const tracker = (id: string, p: Partial<WidgetFacts['trackers'][number]>) => ({
    id,
    categoryId: null,
    name: id,
    unit: null,
    valueType: 'number' as const,
    kind: 'habit' as const,
    icon: null,
    step: null,
    createdDay: '2026-12-01',
    archivedAt: null,
    ...p,
  });
  const reg = (trackerId: string, day: string, value: number) =>
    ({ trackerId, day, state: 'value', value }) as const;
  const s = widgetSummary({
    today: '2026-12-26',
    weekStart: 0,
    tasks: [
      tarefa('Proposta', { plannedDate: '2026-12-26', priority: 1 }),
      tarefa('Fatura', { deadline: '2026-12-26', priority: 3 }),
      tarefa('Dentista', { plannedDate: '2026-12-26', status: 'done', completedDay: '2026-12-26' }),
      tarefa('Atrasada', { deadline: '2026-12-20' }),
    ],
    occurrences: [],
    trackers: [tracker('Água', { step: 2 }), tracker('Correr', { kind: 'progress', step: 5 })],
    targets: [
      {
        trackerId: 'Água',
        effectiveFrom: '2026-12-01',
        frequency: { type: 'period_days', count: 20 },
        dailyGoal: 8,
      },
    ],
    entries: [
      reg('Água', '2026-12-25', 8),
      reg('Água', '2026-12-26', 2),
      reg('Água', '2026-12-26', 2),
      reg('Correr', '2026-12-10', 40),
      reg('Correr', '2026-12-20', 5),
    ],
    goals: [
      { id: 'o1', title: 'Correr 60 km', periodKey: '2026-12', categoryId: null, priority: 1 },
    ],
    items: [{ id: 'i1', goalId: 'o1', taskId: null, trackerId: 'Correr', commitment: 60 }],
  });
  it('o que vence hoje vem primeiro, depois o plano, e as feitas por último', () => {
    expect(s.tasks.map((t) => [t.id, t.due, t.done])).toEqual([
      ['Fatura', 'today', false],
      ['Proposta', null, false],
      ['Dentista', null, true],
    ]);
  });
  it('hábito: metade do dia hoje, um dia cumprido no mês', () => {
    expect(s.habits).toMatchObject([
      { id: 'Água', value: 4, goal: 8, week: [0, 0, 0, 0, 0, 1, 0.5], done: 1, commitment: 20 },
    ]);
    expect(s.habits[0]!.month).toHaveLength(26);
  });
  it('objetivo: 45 de 60 km', () => {
    expect(s.goals).toMatchObject([{ title: 'Correr 60 km', progress: 0.75 }]);
    expect(s.quantities).toMatchObject([{ id: 'Correr', value: 45, commitment: 60, step: 5 }]);
  });
});

describe('E33 — Lembretes', () => {
  // Hoje é segunda, 11/jan/2027, 10:00 em São Paulo (UTC-3).
  const em = (s: string) => Date.parse(`${s}:00-03:00`);
  const task = {
    id: 't',
    title: 'Declarar imposto',
    status: 'todo' as const,
    plannedDate: null,
    targetDate: null,
    deadline: '2027-01-14',
    recurrence: null,
    reminder: { on: 'deadline' as const, before: 1, at: '09:00' },
  };
  const habit = { id: 'h', name: 'Ler', goal: 30, reminder: { at: '21:00', weekdays: [1, 3] } };
  const facts = (p: Partial<ReminderFacts>): ReminderFacts => ({
    now: em('2027-01-11T10:00'),
    timezone: 'America/Sao_Paulo',
    dayStart: '04:00',
    weekStart: 0,
    tasks: [],
    occurrences: [],
    habits: [],
    entries: [],
    ...p,
  });
  const ats = (p: Partial<ReminderFacts>) => upcomingReminders(facts(p)).map((r) => r.at);

  it('um dia antes do prazo; mudar o prazo muda o aviso, concluir tira', () => {
    expect(ats({ tasks: [task] })).toEqual([em('2027-01-13T09:00')]);
    expect(ats({ tasks: [{ ...task, deadline: '2027-01-20' }] })).toEqual([em('2027-01-19T09:00')]);
    expect(ats({ tasks: [{ ...task, deadline: null }] })).toEqual([]);
    expect(ats({ tasks: [{ ...task, status: 'done' }] })).toEqual([]);
  });

  it('num dia fixo, às 01:00: é a madrugada seguinte, porque o dia vira às 04:00', () => {
    const reminder = { on: 'date' as const, day: '2027-01-12', at: '01:00' };
    expect(ats({ tasks: [{ ...task, reminder }] })).toEqual([em('2027-01-13T01:00')]);
  });

  it('tarefa que repete: cada vez avisa, menos as já feitas', () => {
    const t = {
      ...task,
      title: 'Pagar {Data}',
      deadline: null,
      recurrence: {
        mode: 'calendar' as const,
        freq: 'week' as const,
        interval: 1,
        weekdays: [5],
        dateRole: 'deadline' as const,
        start: '2027-01-01',
      },
    };
    const rs = upcomingReminders(facts({ tasks: [t] }));
    expect(rs.map((r) => [r.title, r.day, r.at])).toEqual([
      ['Pagar 15/01', '2027-01-15', em('2027-01-14T09:00')],
      ['Pagar 22/01', '2027-01-22', em('2027-01-21T09:00')],
    ]);
    const occurrences = [
      { taskId: 't', day: '2027-01-15', status: 'done' as const, completedDay: '2027-01-11' },
    ];
    expect(ats({ tasks: [t], occurrences })).toEqual([em('2027-01-21T09:00')]);
  });

  it('hábito às segundas e quartas: some no dia cumprido ou pulado, não no incompleto', () => {
    const dias = (entries: ReminderFacts['entries']) =>
      upcomingReminders(facts({ habits: [habit], entries })).map((r) => r.day);
    const todos = ['2027-01-11', '2027-01-13', '2027-01-18', '2027-01-20', '2027-01-25'];
    const e = { trackerId: 'h', day: '2027-01-11', state: 'value' as const };
    expect(dias([])).toEqual(todos);
    expect(dias([{ ...e, value: 10 }])).toEqual(todos);
    expect(dias([{ ...e, value: 30 }])).toEqual(todos.slice(1));
    expect(dias([{ ...e, state: 'skipped', value: null }])).toEqual(todos.slice(1));
  });

  it('o instante acerta nos dias de horário de verão (Nova York, 14/mar/2027)', () => {
    const ny = (day: string) => instantOf(day, '09:00', 'America/New_York');
    expect(ny('2027-03-13')).toBe(Date.parse('2027-03-13T09:00:00-05:00'));
    expect(ny('2027-03-14')).toBe(Date.parse('2027-03-14T09:00:00-04:00'));
  });
});

describe('E35 — Tempo da mãe', () => {
  const min = (value: number) => ({ value, unit: 'minute' as const });
  it('minutos e horas se juntam; dias ficam à parte', () => {
    const xs = [min(45), { value: 1, unit: 'hour' as const }, min(45)];
    const junto = [{ value: 2, unit: 'hour' }, min(30)];
    expect(sumEstimates(xs)).toEqual(junto);
    expect(sumEstimates([...xs, { value: 1, unit: 'day' }])).toEqual([
      { value: 1, unit: 'day' },
      ...junto,
    ]);
    expect(sumEstimates([{ value: 0.5, unit: 'hour' }, min(30)])).toEqual([
      { value: 1, unit: 'hour' },
    ]);
    expect(sumEstimates([])).toEqual([]);
  });
});

describe('E36 — Mudar de lugar', () => {
  const xs = (a: number | null, b: number | null, c: number | null) => [
    { id: 'A', position: a },
    { id: 'B', position: b },
    { id: 'C', position: c },
  ];
  it('só a que se moveu muda, para entre as vizinhas', () => {
    expect(reposition(xs(1000, 2000, 3000), 'C', 1)).toEqual([{ id: 'C', position: 1500 }]);
    expect(reposition(xs(1000, 2000, 3000), 'A', 2)).toEqual([{ id: 'A', position: 4000 }]);
    expect(reposition(xs(1000, 2000, 3000), 'C', 0)).toEqual([{ id: 'C', position: 0 }]);
  });
  it('sem espaço, ou com uma sem posição ao lado, numera todas', () => {
    const todas = [
      { id: 'A', position: 1000 },
      { id: 'C', position: 2000 },
      { id: 'B', position: 3000 },
    ];
    expect(reposition(xs(1000, 1000, 3000), 'C', 1)).toEqual(todas);
    expect(reposition(xs(1000, null, null), 'C', 1)).toEqual(todas);
  });
  it('mesmo lugar ou fora da lista: nada', () => {
    expect(reposition(xs(1, 2, 3), 'A', 0)).toEqual([]);
    expect(reposition(xs(1, 2, 3), 'A', 3)).toEqual([]);
    expect(reposition(xs(1, 2, 3), 'X', 0)).toEqual([]);
  });
});

describe('E37 — Plano do ano: correr 400 km', () => {
  const plan = [20, 30, 35, 30, 35, 35, 40, 40, 35, 40, 35, 25];
  const done = [22, 31, 32, 18, 14];
  const months = plan.map((planned, m) => ({ planned, done: done[m] ?? 0 }));
  it('mês fechado conta o feito; os outros, o planejado', () => {
    expect(plannedYear(months, -1)).toBe(400);
    expect(plannedYear(months, 4)).toBe(388);
    // Maio já passou do planejado: vale o feito.
    expect(
      plannedYear(
        months.map((x, m) => (m === 4 ? { ...x, done: 41 } : x)),
        4,
      ),
    ).toBe(394);
  });
  it('o que faltou em abril, dividido até dezembro', () => {
    expect(spreadLeftover(plan, 12, 4)).toEqual([20, 30, 35, 30, 37, 37, 42, 42, 36, 41, 36, 26]);
  });
  it('o que não tem mês vai para os meses vazios', () => {
    const so = [20, 30, 35, ...Array<null>(9).fill(null)];
    expect(spreadMissing(so, 315, -1)).toEqual([20, 30, 35, ...Array<number>(9).fill(35)]);
    // Sem mês vazio, entra em todos os que ainda vêm; em dezembro, só nele.
    expect(spreadMissing(plan, 7, 4).slice(4)).toEqual([35, 36, 41, 41, 36, 41, 36, 26]);
    expect(spreadMissing(plan, 7, 11)[11]).toBe(32);
  });
  it('partes iguais, e a sobra nas primeiras', () => {
    expect(splitAmount(3, 9)).toEqual([1, 1, 1, 0, 0, 0, 0, 0, 0]);
    expect(splitAmount(2.5, 2)).toEqual([1.25, 1.25]);
    expect(splitAmount(5, 0)).toEqual([]);
  });
});
