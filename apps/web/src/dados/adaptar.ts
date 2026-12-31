/**
 * Fronteira entre a API (datas absolutas, códigos em inglês) e o modelo da tela vindo do protótipo
 * (datas relativas a hoje, rótulos em português). Puro: sem React e sem rede.
 */
import { addDays, diffDays, weekOf } from '@geg/domain';
import type {
  CategoryDto,
  CreateTask,
  EstimateUnit,
  NoteDto,
  NoteType,
  OccurrenceDto,
  PlanAction,
  TaskDto,
  TaskList,
  UpdateTask,
} from '@geg/schemas';
import type { Area, Duracao, Nota, Plano, Tarefa, TipoNota, Unidade } from '../tela/dados';
import type { Registro } from '../tela/repeticao';

/** Referência de "hoje" para converter datas relativas. */
export interface Hoje {
  dia: string;
  weekStart: number;
}

const UNIDADE: Record<Unidade, EstimateUnit> = {
  min: 'minute',
  h: 'hour',
  d: 'day',
  sem: 'week',
  mes: 'month',
};
const UNIDADE_DE = Object.fromEntries(Object.entries(UNIDADE).map(([k, v]) => [v, k])) as Record<
  EstimateUnit,
  Unidade
>;

const NOTA: Record<TipoNota, NoteType> = {
  nota: 'note',
  lembrete: 'reminder',
  ideia: 'idea',
  duvida: 'question',
  link: 'link',
};
const NOTA_DE = Object.fromEntries(Object.entries(NOTA).map(([k, v]) => [v, k])) as Record<
  NoteType,
  TipoNota
>;

const rel = (h: Hoje, dia: string | null) => (dia == null ? undefined : diffDays(h.dia, dia));
const abs = (h: Hoje, n: number | undefined) => (n == null ? null : addDays(h.dia, n));

export function areaDe(c: CategoryDto): Area {
  return {
    id: c.id,
    nome: c.name,
    cor: c.color ?? 'default',
    icone: (c.icon ?? 'folder') as Area['icone'],
  };
}

function planoDe(h: Hoje, t: TaskDto): Plano | undefined {
  if (t.plannedDate) return { dia: diffDays(h.dia, t.plannedDate) };
  if (t.plannedWeek)
    return { semana: Math.round(diffDays(weekOf(h.dia, h.weekStart), t.plannedWeek) / 7) };
  return undefined;
}

export function planoPara(h: Hoje, p: Plano | undefined): PlanAction {
  if (!p) return { type: 'clear' };
  if ('dia' in p) return { type: 'day', day: addDays(h.dia, p.dia) };
  return { type: 'week', day: addDays(weekOf(h.dia, h.weekStart), 7 * p.semana) };
}

const tempoDe = (t: TaskDto): Duracao | undefined =>
  t.estimate ? { n: t.estimate.value, un: UNIDADE_DE[t.estimate.unit] } : undefined;
export const tempoPara = (d: Duracao | undefined) =>
  d ? { value: d.n, unit: UNIDADE[d.un] } : null;

const notaDe = (n: NoteDto): Nota => ({ id: n.id, tipo: NOTA_DE[n.type], texto: n.body });
export const notasPara = (ns: Nota[] | undefined) =>
  (ns ?? []).map((n) => ({ id: n.id, type: NOTA[n.tipo], body: n.texto }));

const registroDe = (o: OccurrenceDto): Registro => ({
  day: o.day,
  status: o.status,
  completedDay: o.completedDay,
});

/** Uma tarefa da API no formato da tela (sem `filhos`). Série: a regra e os registros das vezes. */
function tarefaDe(h: Hoje, t: TaskDto, notas: Nota[], registros: Registro[]): Tarefa {
  const fechadaEm =
    t.status === 'done' ? t.completedDay : t.status === 'cancelled' ? t.cancelledDay : null;
  const x: Tarefa = {
    id: t.id,
    titulo: t.title,
    area: t.categoryId ?? '',
    prio: t.priority,
    status: t.status,
    criada: diffDays(t.createdDay, h.dia),
  };
  const prazo = rel(h, t.deadline);
  if (prazo != null) x.prazo = prazo;
  const alvo = rel(h, t.targetDate);
  if (alvo != null) x.alvo = alvo;
  if (fechadaEm) x.fechada = diffDays(fechadaEm, h.dia);
  if (t.isQuick) x.rapida = true;
  const tempo = tempoDe(t);
  if (tempo) x.tempo = tempo;
  if (t.parentTaskId) x.ordem = t.sortOrder ?? t.createdAt;
  const plano = planoDe(h, t);
  if (plano) x.plano = plano;
  if (t.reminder) x.lembrete = t.reminder;
  if (t.leisure) x.lazer = true;
  if (notas.length) x.notas = notas;
  if (t.recurrence) {
    x.repete = t.recurrence;
    x.registros = registros;
  }
  return x;
}

/** Lista da API → árvore da tela (subtarefas em `filhos`, na ordem de criação). */
export function tarefasDe(h: Hoje, l: TaskList): Tarefa[] {
  const notas = new Map<string, Nota[]>();
  for (const n of [...l.notes].sort((a, b) => a.sortOrder - b.sortOrder)) {
    const lista = notas.get(n.taskId) ?? [];
    lista.push(notaDe(n));
    notas.set(n.taskId, lista);
  }
  const regs = new Map<string, Registro[]>();
  for (const o of [...(l.occurrences ?? [])].sort((a, b) => (a.day < b.day ? -1 : 1))) {
    const lista = regs.get(o.taskId) ?? [];
    lista.push(registroDe(o));
    regs.set(o.taskId, lista);
  }
  const ordem = [...l.tasks].sort((a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1));
  const porId = new Map(
    ordem.map((t) => [t.id, tarefaDe(h, t, notas.get(t.id) ?? [], regs.get(t.id) ?? [])]),
  );
  const raiz: Tarefa[] = [];
  for (const t of ordem) {
    const x = porId.get(t.id)!;
    const mae = t.parentTaskId ? porId.get(t.parentTaskId) : undefined;
    if (mae) (mae.filhos ??= []).push(x);
    else if (!t.parentTaskId) raiz.push(x);
  }
  // Mais novas primeiro, como a criação do protótipo insere.
  return raiz.reverse();
}

/** Corpo de criação a partir de uma tarefa nova da tela. */
export function criacaoDe(h: Hoje, t: Tarefa, maeId: string | null): CreateTask {
  return {
    id: t.id,
    parentTaskId: maeId,
    categoryId: maeId ? null : t.area || null,
    title: t.titulo,
    priority: t.prio,
    estimate: tempoPara(t.tempo),
    ...(t.ordem != null && { sortOrder: t.ordem }),
    isQuick: !!t.rapida,
    status: t.filhos?.length ? 'todo' : t.status,
    plan: planoPara(h, t.plano),
    targetDate: abs(h, t.alvo),
    deadline: abs(h, t.prazo),
    recurrence: t.repete ?? null,
    reminder: t.lembrete ?? null,
    leisure: !!t.lazer,
    notes: notasPara(t.notas),
  };
}

const igual = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * Campos que mudaram entre duas versões da mesma tarefa. O status da mãe com subtarefas e a área da
 * subtarefa não vão: o servidor deriva (DOMAIN.md §4).
 */
export function patchDe(
  h: Hoje,
  a: Tarefa,
  b: Tarefa,
  maeA: string | null,
  maeB: string | null,
): UpdateTask {
  const p: UpdateTask = {};
  if (maeA !== maeB) p.parentTaskId = maeB;
  if (a.titulo !== b.titulo) p.title = b.titulo;
  if (a.prio !== b.prio) p.priority = b.prio;
  if (!b.filhos?.length && a.status !== b.status) p.status = b.status;
  if (maeB == null && (a.area || null) !== (b.area || null)) p.categoryId = b.area || null;
  if (!igual(a.tempo, b.tempo)) p.estimate = tempoPara(b.tempo);
  if (a.ordem !== b.ordem) p.sortOrder = b.ordem ?? null;
  if (!!a.rapida !== !!b.rapida) p.isQuick = !!b.rapida;
  if (!igual(a.plano, b.plano)) p.plan = planoPara(h, b.plano);
  if (a.prazo !== b.prazo) p.deadline = abs(h, b.prazo);
  if (a.alvo !== b.alvo) p.targetDate = abs(h, b.alvo);
  if (!igual(a.repete, b.repete)) p.recurrence = b.repete ?? null;
  if (!igual(a.lembrete, b.lembrete)) p.reminder = b.lembrete ?? null;
  if (!!a.lazer !== !!b.lazer) p.leisure = !!b.lazer;
  return p;
}

/** Item do lote de vezes (`POST /tasks/occurrences/batch`); `status: null` desfaz o registro. */
export interface MarcaVez {
  taskId: string;
  day: string;
  status: Registro['status'] | null;
  completedDay?: string;
}

/** Registros das vezes que mudaram numa série (só enquanto ela repete; sem regra, os registros ficam). */
export function vezesMudaram(a: Tarefa, b: Tarefa): MarcaVez[] {
  if (!b.repete) return [];
  const antes = new Map((a.registros ?? []).map((r) => [r.day, r]));
  const depois = new Map((b.registros ?? []).map((r) => [r.day, r]));
  const out: MarcaVez[] = [];
  for (const [day, r] of depois) {
    const v = antes.get(day);
    if (v && v.status === r.status && v.completedDay === r.completedDay) continue;
    out.push({
      taskId: b.id,
      day,
      status: r.status,
      ...(r.status === 'done' && r.completedDay ? { completedDay: r.completedDay } : {}),
    });
  }
  for (const day of antes.keys())
    if (!depois.has(day)) out.push({ taskId: b.id, day, status: null });
  return out;
}

export const notasMudaram = (a: Tarefa, b: Tarefa) =>
  !igual(notasPara(a.notas), notasPara(b.notas));
