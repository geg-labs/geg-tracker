/* Os widgets do Android fazem as contas no servidor (`widgetSummary`): aqui elas têm de dar o mesmo que as telas. */
import { addDays, widgetSummary, type WidgetFacts } from '@geg/domain';
import { uuidv7, type OccurrenceDto, type PlanDto, type TaskDto } from '@geg/schemas';
import { describe, expect, it } from 'vitest';
import { tarefasDe } from '../src/dados/adaptar';
import { semLinhas, ver } from '../src/dados/plano';
import { montarInicio } from '../src/tela/inicio/grupos';
import { porPrio } from '../src/tela/mes/dados';
import { habitosDe } from '../src/tela/mes/habitos';
import { progressoObjetivo } from '../src/tela/mes/ritmo';
import { expandir } from '../src/tela/repeticao';
import { definirHoje } from '../src/tela/visoes';

function sorteador(semente: number) {
  let s = semente;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return {
    um: <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)]!,
    chance: (p: number) => r() < p,
  };
}

function conta(semente: number, hoje: string) {
  const { um, chance } = sorteador(semente);
  const agora = new Date(`${hoje}T12:00:00`).getTime();
  const perto = () => addDays(hoje, um([-40, -9, -2, -1, 0, 0, 0, 1, 3, 9]));
  const talvez = () => (chance(0.5) ? perto() : null);
  const tasks: TaskDto[] = [];
  const occurrences: OccurrenceDto[] = [];
  const nova = (mae: string | null, p: Partial<TaskDto> = {}) => {
    const status = um(['todo', 'todo', 'doing', 'done', 'cancelled'] as const);
    const t: TaskDto = {
      id: uuidv7(),
      parentTaskId: mae,
      categoryId: um(['a1', 'a2', null]),
      title: `Tarefa ${tasks.length}`,
      priority: um([0, 1, 2, 3, 4, null]),
      estimate: null,
      sortOrder: null,
      isQuick: false,
      kind: 'binary',
      status,
      createdDay: addDays(hoje, -60),
      completedAt: null,
      completedDay: status === 'done' ? addDays(hoje, um([-28, -8, -1, 0, 0])) : null,
      cancelledAt: null,
      cancelledDay: status === 'cancelled' ? hoje : null,
      plannedDate: talvez(),
      plannedWeek: null,
      targetDate: null,
      deadline: talvez(),
      recurrence: null,
      reminder: null,
      leisure: false,
      archivedAt: null,
      createdAt: agora,
      updatedAt: agora,
      ...p,
    };
    tasks.push(t);
    return t;
  };
  for (let k = 0; k < 30; k++) nova(null);
  for (let k = 0; k < 4; k++) {
    const mae = nova(null, { status: 'doing', completedDay: null, cancelledDay: null });
    nova(mae.id, { status: 'todo', completedDay: null, cancelledDay: null });
    nova(mae.id);
    const meio = nova(mae.id, { status: 'doing', completedDay: null, cancelledDay: null });
    nova(meio.id, { status: 'todo', completedDay: null, cancelledDay: null });
    nova(meio.id);
  }
  for (const dateRole of ['deadline', 'planned', 'deadline', 'planned'] as const) {
    const t = nova(null, {
      title: 'Série {Mês}',
      status: 'todo',
      completedDay: null,
      cancelledDay: null,
      plannedDate: null,
      deadline: null,
      recurrence: {
        mode: 'calendar',
        freq: 'day',
        interval: um([1, 2]),
        dateRole,
        start: addDays(hoje, -6),
      },
    });
    for (const d of [-6, -4, -2, 0])
      if (chance(0.6)) {
        const status = um(['done', 'done', 'skipped'] as const);
        const day = addDays(hoje, d);
        occurrences.push({
          taskId: t.id,
          day,
          status,
          completedDay: status === 'done' ? day : null,
        });
      }
  }
  const dto: PlanDto = semLinhas();
  const mes = hoje.slice(0, 7);
  for (let g = 0; g < 5; g++)
    dto.goals.push({
      id: `g${g}`,
      title: `Objetivo ${g}`,
      motivation: null,
      periodType: 'month',
      periodKey: g === 4 ? '2026-11' : mes,
      categoryId: um(['a1', 'a2']),
      priority: um([0, 1, 2, null]),
      parentGoalId: null,
      continuedFromId: null,
      trackMode: null,
      createdAt: agora,
      deleted: false,
    });
  const ligar = (
    p: { taskId?: string; trackerId?: string },
    commitment: number | null,
    g = um([0, 1, 2, 3, 4]),
  ) =>
    dto.items.push({
      id: uuidv7(),
      goalId: `g${g}`,
      taskId: null,
      trackerId: null,
      commitment,
      originalCommitment: null,
      plan: null,
      linkedAt: agora,
      removed: false,
      ...p,
    });
  for (const t of tasks) if (!t.parentTaskId && chance(0.4)) ligar({ taskId: t.id }, null);
  for (let k = 0; k < 14; k++) {
    const id = `h${k}`;
    const habito = k < 10;
    const numero = !habito || chance(0.5);
    const livre = habito && numero && chance(0.4);
    dto.trackers.push({
      id,
      categoryId: 'a1',
      name: id,
      unit: numero ? 'min' : null,
      valueType: numero ? 'number' : 'boolean',
      kind: habito ? 'habit' : 'progress',
      icon: null,
      step: numero ? 5 : null,
      createdAt: new Date(`${addDays(hoje, um([-90, -3, 0]))}T12:00:00`).getTime(),
      archivedAt: habito && chance(0.1) ? agora : null,
      deleted: false,
    });
    if (habito)
      dto.targets.push({
        id: uuidv7(),
        trackerId: id,
        effectiveFrom: um(['2026-10-01', '2026-11-01', `${mes}-01`]),
        frequency: livre
          ? { type: 'period_total', total: um([0, 100]) }
          : { type: 'period_days', count: um([10, 20, 30, 31]) },
        dailyGoal: numero && !livre ? 10 : null,
      });
    if (!habito || chance(0.5)) ligar({ trackerId: id }, livre ? um([null, 50]) : 20, k % 4);
    for (let d = 0; d < 40; d++)
      if (chance(0.5)) {
        const pulou = habito && chance(0.1);
        dto.entries.push({
          id: uuidv7(),
          trackerId: id,
          day: addDays(hoje, -d),
          state: pulou ? 'skipped' : 'value',
          value: pulou ? null : numero ? um([2.5, 5, 10, 12]) : 1,
          createdAt: agora,
          deleted: false,
        });
      }
  }
  return { tasks, occurrences, dto, agora };
}

describe('widgetSummary × telas', () => {
  for (const [semente, hoje] of [
    [1, '2026-12-26'],
    [2, '2026-12-03'],
    [3, '2027-01-01'],
    [4, '2027-02-28'],
    [5, '2026-12-31'],
  ] as const)
    it(`mesma conta no dia ${hoje}`, () => {
      const { tasks, occurrences, dto, agora } = conta(semente, hoje);
      definirHoje(hoje, 0);
      const dia = (ms: number) => new Date(ms).toISOString().slice(0, 10);
      const fatos: WidgetFacts = {
        ...dto,
        today: hoje,
        weekStart: 0,
        tasks,
        occurrences,
        trackers: dto.trackers.map((t) => ({ ...t, createdDay: dia(t.createdAt) })),
      };
      const w = widgetSummary(fatos);
      const ts = tarefasDe({ dia: hoje, weekStart: 0 }, { tasks, notes: [], occurrences });
      const ini = montarInicio(expandir(ts));
      const ids = (xs: { id: string; day: string | null }[]) =>
        xs.map((t) => (t.day ? `${t.id}@${t.day}` : t.id)).sort();
      const abertas = [...ini.plano, ...ini.vencem].map((x) => x.t.id).sort();
      expect(abertas.length).toBeGreaterThan(0);
      expect(ids(w.tasks.filter((t) => !t.done))).toEqual(abertas);
      const feitas = w.tasks.filter((t) => t.done);
      expect(ini.feitas.map((x) => x.t.id)).toEqual(expect.arrayContaining(ids(feitas)));
      expect(feitas.length).toBeGreaterThanOrEqual(ini.progresso.feitas);

      const v = ver(dto, ts, { dia: hoje, agora, diaDe: dia });
      const objs = porPrio(v.objs);
      expect(w.goals.map((g) => g.title)).toEqual(objs.map((o) => o.titulo));
      w.goals.forEach((g, k) => expect(g.progress).toBeCloseTo(progressoObjetivo(objs[k]!), 6));
      const hs = new Map(habitosDe({ objs, soltos: v.soltos }).map((h) => [h.i.ref ?? h.i.id, h]));
      expect(w.habits.map((h) => h.id).sort()).toEqual([...hs.keys()].sort());
      for (const h of w.habits) {
        const { i, area } = hs.get(h.id)!;
        expect([h.name, h.done, h.commitment, h.categoryId]).toEqual([
          i.titulo,
          i.feito,
          i.compromisso,
          area,
        ]);
      }
      const qs = objs.flatMap((o) => o.itens.filter((i) => i.tipo === 'quantidade'));
      expect(w.quantities.map((q) => [q.id, q.value]).sort()).toEqual(
        qs.map((i) => [i.ref!, i.feito]).sort(),
      );
    });
});
