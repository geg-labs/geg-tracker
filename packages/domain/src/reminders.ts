/**
 * Quando cada lembrete toca (DOMAIN.md §5.12). Nada é gravado: a lista sai das datas, das vezes pendentes e dos
 * registros, então concluir, mudar o prazo ou pular já muda o aviso.
 */
import { occurrencesBetween, pendingOccurrences, occurrenceTitle } from './recurrence';
import type { OccurrenceRecord, Recurrence } from './recurrence';
import { isPending } from './task';
import { addDays, eachDay, instantOf, logicalDay, weekday } from './time';
import type { Day, EntryState, TaskStatus } from './types';

export type TaskReminderRule =
  | { on: 'planned' | 'target' | 'deadline'; before: number; at: string }
  | { on: 'date'; day: Day; at: string };
export interface HabitReminderRule {
  at: string;
  weekdays?: number[];
}

export interface ReminderFacts {
  now: number;
  timezone: string;
  dayStart: string;
  weekStart: number;
  /** Sem arquivadas nem excluídas. */
  tasks: {
    id: string;
    title: string;
    status: TaskStatus;
    plannedDate: Day | null;
    targetDate: Day | null;
    deadline: Day | null;
    recurrence: Recurrence | null;
    reminder: TaskReminderRule | null;
  }[];
  occurrences: (OccurrenceRecord & { taskId: string })[];
  habits: {
    id: string;
    name: string;
    /** Quanto fecha o dia; nulo = só anotar (qualquer registro serve). */
    goal: number | null;
    reminder: HabitReminderRule | null;
  }[];
  /** Pelo menos as da janela. */
  entries: { trackerId: string; day: Day; state: EntryState; value: number | null }[];
}

export interface Reminder {
  /** O mesmo aviso tem sempre a mesma chave; mudar a hora faz outro. */
  key: string;
  type: 'task' | 'habit';
  id: string;
  title: string;
  /** Instante em que toca (ms UTC). */
  at: number;
  /** O dia de que ele fala: o da vez, o do hábito ou o da data da tarefa. */
  day: Day;
  /** De que data da tarefa ele fala e quantos dias faltam para ela. */
  about: 'planned' | 'target' | 'deadline' | null;
  before: number;
}

/** De um dia e meio atrás (o aparelho confere se o aviso ainda vale) até duas semanas à frente. */
const BACK_MS = 36 * 3_600_000;
const AHEAD_DAYS = 14;
/** O Android limita os alarmes; os primeiros bastam até a próxima busca. */
const MAX = 100;

export function upcomingReminders(f: ReminderFacts): Reminder[] {
  const today = logicalDay(f.now, f.timezone, f.dayStart);
  const from = addDays(today, -2);
  const to = addDays(today, AHEAD_DAYS);
  const out: Reminder[] = [];
  const put = (r: Omit<Reminder, 'at' | 'key'>, ringDay: Day, at: string) => {
    if (ringDay < from || ringDay > to) return;
    const when = instantOf(ringDay, at, f.timezone, f.dayStart);
    if (when < f.now - BACK_MS) return;
    out.push({ ...r, key: `${r.id}/${r.day}/${ringDay}T${at}`, at: when });
  };

  for (const t of f.tasks) {
    const rule = t.reminder;
    if (!rule || !isPending(t.status)) continue;
    const base = { type: 'task' as const, id: t.id };
    if (t.recurrence) {
      const records = f.occurrences.filter((o) => o.taskId === t.id);
      const before = rule.on === 'date' ? 0 : rule.before;
      const known = new Set(records.map((r) => r.day));
      // No calendário, cada vez avisa por si; "depois de feita" só tem a próxima.
      const days =
        t.recurrence.mode === 'calendar'
          ? occurrencesBetween(t.recurrence, from, addDays(to, before), f.weekStart).filter(
              (d) => !known.has(d),
            )
          : pendingOccurrences(t.recurrence, records, today, f.weekStart).map((p) => p.day);
      for (const day of days)
        put(
          {
            ...base,
            title: occurrenceTitle(t.title, day),
            day,
            about: t.recurrence.dateRole,
            before,
          },
          addDays(day, -before),
          rule.at,
        );
      continue;
    }
    if (rule.on === 'date') {
      put({ ...base, title: t.title, day: rule.day, about: null, before: 0 }, rule.day, rule.at);
      continue;
    }
    const day = { planned: t.plannedDate, target: t.targetDate, deadline: t.deadline }[rule.on];
    if (day)
      put(
        { ...base, title: t.title, day, about: rule.on, before: rule.before },
        addDays(day, -rule.before),
        rule.at,
      );
  }

  for (const h of f.habits) {
    const rule = h.reminder;
    if (!rule) continue;
    for (const day of eachDay(from, to)) {
      if (rule.weekdays && !rule.weekdays.includes(weekday(day))) continue;
      const es = f.entries.filter((e) => e.trackerId === h.id && e.day === day);
      const sum = es.reduce((s, e) => s + (e.state === 'value' ? (e.value ?? 0) : 0), 0);
      const met = h.goal == null ? sum > 0 : sum >= h.goal;
      if (met || es.some((e) => e.state === 'skipped')) continue;
      put({ type: 'habit', id: h.id, title: h.name, day, about: null, before: 0 }, day, rule.at);
    }
  }
  return out.sort((a, b) => a.at - b.at || (a.key < b.key ? -1 : 1)).slice(0, MAX);
}
