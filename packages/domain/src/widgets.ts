/**
 * O que os widgets do Android mostram (DOMAIN.md §5.11): as tarefas de hoje, os hábitos e os objetivos do mês.
 * As contas são as das telas: `placeInDay` para o dia e `goalPeriodProgress` para os objetivos.
 */
import { placeInDay } from './dayplan';
import { periodWindow } from './period';
import { goalPeriodProgress } from './progress/goal';
import { leavesOf } from './progress/subtasks';
import {
  occurrenceTitle,
  pendingOccurrences,
  type OccurrenceRecord,
  type Recurrence,
} from './recurrence';
import { isPending } from './task';
import { addDays } from './time';
import type { Day, EntryState, GoalItemInput, TaskStatus, TrackerFrequency } from './types';
import { weekOf } from './week';

export interface WidgetFacts {
  today: Day;
  weekStart: number;
  /** Na ordem de criação, sem arquivadas nem excluídas. */
  tasks: {
    id: string;
    parentTaskId: string | null;
    categoryId: string | null;
    title: string;
    priority: number | null;
    status: TaskStatus;
    createdDay: Day;
    completedDay: Day | null;
    cancelledDay: Day | null;
    plannedDate: Day | null;
    plannedWeek: Day | null;
    deadline: Day | null;
    recurrence: Recurrence | null;
  }[];
  occurrences: (OccurrenceRecord & { taskId: string })[];
  trackers: {
    id: string;
    categoryId: string | null;
    name: string;
    unit: string | null;
    valueType: 'boolean' | 'number';
    kind: 'habit' | 'progress';
    icon: string | null;
    step: number | null;
    createdDay: Day;
    archivedAt: number | null;
  }[];
  targets: {
    trackerId: string;
    effectiveFrom: Day;
    frequency: TrackerFrequency;
    dailyGoal: number | null;
  }[];
  /** Pelo menos as do mês e as dos últimos sete dias. */
  entries: { trackerId: string; day: Day; state: EntryState; value: number | null }[];
  goals: {
    id: string;
    title: string;
    periodKey: string;
    categoryId: string | null;
    priority: number | null;
  }[];
  items: {
    id: string;
    goalId: string;
    taskId: string | null;
    trackerId: string | null;
    commitment: number | null;
  }[];
}

export interface WidgetTask {
  id: string;
  /** O dia da vez, na tarefa que repete. */
  day: Day | null;
  title: string;
  categoryId: string | null;
  due: 'today' | 'late' | null;
  done: boolean;
  /** Tem subtarefas: o status vem delas, então não se marca aqui. */
  parent: boolean;
}
export interface WidgetHabit {
  id: string;
  name: string;
  icon: string | null;
  categoryId: string | null;
  unit: string | null;
  /** Quanto já foi feito hoje e quanto fecha o dia; `goal` nulo = só anotar. */
  value: number;
  goal: number | null;
  /** Quanto um toque soma; nulo = o toque fecha o dia (ou abre o app, em "só anotar"). */
  step: number | null;
  /** Fração cumprida dos últimos sete dias (hoje é o último) e de cada dia do mês até hoje. */
  week: number[];
  month: number[];
  /** Dias cumpridos (ou soma, em "só anotar") e a meta do mês; 0 = sem meta. */
  done: number;
  commitment: number;
}
export interface WidgetGoal {
  id: string;
  title: string;
  categoryId: string | null;
  progress: number;
}
export interface WidgetQuantity {
  id: string;
  name: string;
  icon: string | null;
  categoryId: string | null;
  unit: string | null;
  value: number;
  commitment: number;
  step: number | null;
}
export interface WidgetSummary {
  day: Day;
  daysInMonth: number;
  /** Abertas primeiro, na ordem do dia; depois as já feitas. */
  tasks: WidgetTask[];
  habits: WidgetHabit[];
  goals: WidgetGoal[];
  /** Média dos objetivos do mês. */
  progress: number;
  /** O que se soma de um em um; o que já fechou a meta vai para o fim. */
  quantities: WidgetQuantity[];
}

const round = (n: number) => Math.round(n * 100) / 100;
const prio = (n: number | null) => n ?? 9;

/** Planejadas para hoje ou que vencem hoje; as feitas hoje entram se estavam nesse plano. */
function todayTasks(f: WidgetFacts): WidgetTask[] {
  const { today } = f;
  const week = weekOf(today, f.weekStart);
  const parents = new Set(f.tasks.map((t) => t.parentTaskId));
  const byId = new Map(f.tasks.map((t) => [t.id, t]));
  /** A própria prioridade ou a que vem da mãe (E34). */
  const inherited = (t: (typeof f.tasks)[number] | undefined): number | null =>
    t ? (t.priority ?? inherited(byId.get(t.parentTaskId ?? ''))) : null;
  const open: (WidgetTask & { rank: number; prio: number })[] = [];
  const done: WidgetTask[] = [];
  for (const t of f.tasks) {
    const base = { id: t.id, title: t.title, categoryId: t.categoryId, parent: parents.has(t.id) };
    if (t.recurrence) {
      const records = f.occurrences.filter((o) => o.taskId === t.id);
      const line = { ...base, day: today, title: occurrenceTitle(t.title, today) };
      const due = t.recurrence.dateRole === 'deadline' ? 'today' : null;
      if (records.some((r) => r.day === today && r.status === 'done' && r.completedDay === today))
        done.push({ ...line, due, done: true });
      else if (
        pendingOccurrences(t.recurrence, records, today, f.weekStart).some((p) => p.day === today)
      )
        open.push({ ...line, due, done: false, rank: due ? 0 : 2, prio: prio(t.priority) });
      continue;
    }
    const place = placeInDay(t, today, week).kind;
    if (place !== 'plan' && place !== 'due') continue;
    const due =
      t.deadline == null || t.deadline > today ? null : t.deadline === today ? 'today' : 'late';
    const line = { ...base, day: null, due } as const;
    if (isPending(t.status))
      open.push({
        ...line,
        done: false,
        rank: due === 'today' ? 0 : due ? 1 : 2,
        prio: prio(inherited(t)),
      });
    else if (t.status === 'done' && t.completedDay === today && !parents.has(t.id))
      done.push({ ...line, done: true });
  }
  open.sort((a, b) => a.rank - b.rank || a.prio - b.prio);
  return [...open.map(({ rank: _r, prio: _p, ...t }) => t), ...done];
}

export function widgetSummary(f: WidgetFacts): WidgetSummary {
  const { today } = f;
  const month = today.slice(0, 7);
  const w = periodWindow('month', month);
  const daysInMonth = Number(w.end.slice(8));
  const trackers = new Map(f.trackers.map((t) => [t.id, t]));
  const tasks = new Map(f.tasks.map((t) => [t.id, t]));
  const children = new Map<string, WidgetFacts['tasks']>();
  for (const t of f.tasks)
    if (t.parentTaskId) children.set(t.parentTaskId, [...(children.get(t.parentTaskId) ?? []), t]);
  const goals = f.goals
    .filter((g) => g.periodKey === month)
    .sort((a, b) => prio(a.priority) - prio(b.priority));
  const links = goals.flatMap((g) =>
    f.items.filter((i) => i.goalId === g.id).map((item) => ({ item, goal: g })),
  );

  const sums = new Map<string, number>();
  for (const e of f.entries)
    if (e.state === 'value') {
      const k = `${e.trackerId}/${e.day}`;
      sums.set(k, round((sums.get(k) ?? 0) + (e.value ?? 0)));
    }
  const on = (id: string, day: Day) => sums.get(`${id}/${day}`) ?? 0;
  const monthDays = (n: number) => Array.from({ length: n }, (_, k) => addDays(w.start, k));
  const total = (id: string) => round(monthDays(daysInMonth).reduce((s, d) => s + on(id, d), 0));

  /** A meta que vale no mês: a última que começou até ele. */
  const targetOf = (id: string) => {
    const all = f.targets
      .filter((t) => t.trackerId === id)
      .sort((a, b) => (a.effectiveFrom < b.effectiveFrom ? -1 : 1));
    return all.filter((t) => t.effectiveFrom <= w.end).at(-1) ?? all[0];
  };
  /** Quanto fecha o dia do hábito; nulo = só anotar. */
  const goalOf = (t: WidgetFacts['trackers'][number]) =>
    t.valueType === 'boolean' ? 1 : (targetOf(t.id)?.dailyGoal ?? null);

  const itemOf = (i: WidgetFacts['items'][number]): GoalItemInput | null => {
    const t = i.trackerId ? trackers.get(i.trackerId) : undefined;
    if (t) {
      const sum = t.kind === 'progress' || goalOf(t) == null;
      return {
        id: i.id,
        kind: 'tracker',
        tracker: { id: t.id, aggregation: 'sum' },
        entries: f.entries.filter((e) => e.trackerId === t.id),
        targets: [
          {
            effectiveFrom: w.start,
            frequency: sum ? { type: 'period_total', total: 0 } : { type: 'period_days', count: 0 },
            dailyGoal: sum ? null : goalOf(t),
          },
        ],
        commitment: i.commitment ?? 0,
      };
    }
    const task = i.taskId ? tasks.get(i.taskId) : undefined;
    if (!task) return null;
    const facts = { ...task, kind: 'binary' as const };
    if (task.recurrence) {
      const days = f.occurrences
        .filter((o) => o.taskId === task.id && o.status === 'done')
        .map((o) => o.completedDay ?? o.day)
        .filter((d) => d >= w.start && d <= w.end);
      facts.completedDay = days[0] ?? null;
    }
    return {
      id: i.id,
      kind: 'task',
      task: facts,
      subtasks: leavesOf(task, (x) => children.get(x.id)),
    };
  };

  const seen = new Set<string>();
  const once = (id: string) => !seen.has(id) && !!seen.add(id);
  const linked = links.flatMap(({ item, goal }) => {
    const t = item.trackerId ? trackers.get(item.trackerId) : undefined;
    return t && once(t.id)
      ? [{ t, categoryId: goal.categoryId, commitment: item.commitment ?? 0 }]
      : [];
  });
  const loose = f.trackers
    .filter((t) => t.archivedAt == null && t.createdDay <= today && !seen.has(t.id))
    .map((t) => {
      const target = targetOf(t.id);
      const fr = target?.frequency;
      let commitment = 0;
      if (fr?.type === 'period_total') commitment = fr.total;
      else if (fr?.type === 'period_days') {
        // Todos os dias continua sendo todos os dias num mês de outro tamanho.
        const from = Number(periodWindow('month', target!.effectiveFrom.slice(0, 7)).end.slice(8));
        commitment = fr.count >= from ? daysInMonth : Math.min(fr.count, daysInMonth);
      }
      return { t, categoryId: t.categoryId, commitment };
    });

  const habits = [...linked, ...loose]
    .filter((x) => x.t.kind === 'habit')
    .map(({ t, categoryId, commitment }): WidgetHabit => {
      const goal = goalOf(t);
      const part = (d: Day) => (goal ? Math.min(1, on(t.id, d) / goal) : on(t.id, d) > 0 ? 1 : 0);
      const days = monthDays(Number(today.slice(8))).map(part);
      return {
        id: t.id,
        name: t.name,
        icon: t.icon,
        categoryId,
        unit: t.unit,
        value: on(t.id, today),
        goal,
        step: t.valueType === 'number' ? t.step : null,
        week: Array.from({ length: 7 }, (_, k) => part(addDays(today, k - 6))),
        month: days,
        done: goal == null ? total(t.id) : days.filter((x) => x >= 1).length,
        commitment,
      };
    });
  const quantities = linked
    .filter((x) => x.t.kind === 'progress')
    .map(({ t, categoryId, commitment }): WidgetQuantity => ({
      id: t.id,
      name: t.name,
      icon: t.icon,
      categoryId,
      unit: t.unit,
      value: total(t.id),
      commitment,
      step: t.step,
    }));
  const closed = (q: WidgetQuantity) => q.commitment > 0 && q.value >= q.commitment;
  const list = goals.map((g): WidgetGoal => ({
    id: g.id,
    title: g.title,
    categoryId: g.categoryId,
    progress:
      goalPeriodProgress(
        links.flatMap((l) => (l.goal === g ? (itemOf(l.item) ?? []) : [])),
        w,
      ).value ?? 0,
  }));
  return {
    day: today,
    daysInMonth,
    tasks: todayTasks(f),
    habits,
    goals: list,
    progress: list.length ? list.reduce((s, g) => s + g.progress, 0) / list.length : 0,
    quantities: [...quantities.filter((q) => !closed(q)), ...quantities.filter(closed)],
  };
}
