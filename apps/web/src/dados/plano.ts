/**
 * Hábitos, objetivos e revisão: das linhas da conta (`PlanDto`) para o que a tela mostra, e de volta. A tela muda a
 * visão inteira; daqui saem só as linhas que mudaram. Nada de progresso é guardado: tudo sai dos registros e das datas
 * de conclusão. Puro: sem React e sem rede.
 */
import {
  addDays,
  diffDays,
  pendingOccurrences,
  plannedDays,
  postponements,
  type PlanChange,
} from '@geg/domain';
import {
  uuidv7,
  type EntryRow,
  type GoalItemRow,
  type GoalRow,
  type GoalStepRow,
  type PlanDto,
  type ReviewData,
  type TargetRow,
  type TrackerRow,
} from '@geg/schemas';
import type { Gosto, Status, Tarefa } from '../tela/dados';
import type { NomeIconeArea } from '../tela/icones';
import type { Plano } from '../tela/mes/agenda';
import type { Anos, ObjAno, Passo } from '../tela/mes/anual';
import {
  ate,
  comLog,
  emMesInteiro,
  naOrdem,
  type Item,
  type Obj,
  type Registro,
} from '../tela/mes/dados';
import type { Adiada, Criada, Feita, Fonte, NoPlano, Passado, Segue } from '../tela/mes/historico';
import type { Esqueleto, Esqueletos, Int } from '../tela/mes/esqueleto';
import type { Notas } from '../tela/mes/impacto';
import { contam, progressoObjetivo } from '../tela/mes/ritmo';

export interface Ctx {
  /** Dia lógico de hoje. */ dia: string;
  agora: number;
  /** Instante → dia lógico, no fuso da conta. */ diaDe: (ms: number) => string;
}
/** Tudo o que Hábitos, Objetivos e Revisão leem. */
export interface Visao {
  objs: Obj[];
  jan: Obj[];
  soltos: Item[];
  arquivados: Item[];
  anos: Anos;
  esqueletos: Esqueletos;
  plano: Plano | null;
  planoJan: Plano | null;
  notas: Notas;
  fora: string[];
  decidido: boolean;
  /** Pra mim, na aba Tempo livre. */ gostos: Gosto[];
}
export type Linhas = Omit<PlanDto, 'planChanges'>;
export const semLinhas = (): Linhas => ({
  trackers: [],
  targets: [],
  entries: [],
  goals: [],
  items: [],
  steps: [],
  reviews: [],
  leisure: [],
});

/* ------------------------------------------------------------------ datas */
const dd = (n: number) => String(n).padStart(2, '0');
const mesDe = (dia: string) => dia.slice(0, 7);
const noMes = (dia: string) => Number(dia.slice(8));
export function somaMes(mes: string, n: number): string {
  const x = Number(mes.slice(0, 4)) * 12 + Number(mes.slice(5)) - 1 + n;
  return `${Math.floor(x / 12)}-${dd((x % 12) + 1)}`;
}
const distancia = (de: string, ate: string) =>
  (Number(ate.slice(0, 4)) - Number(de.slice(0, 4))) * 12 +
  Number(ate.slice(5)) -
  Number(de.slice(5));
const diasDe = (mes: string) =>
  new Date(Number(mes.slice(0, 4)), Number(mes.slice(5)), 0).getDate();
const semanaDe = (dia: string) =>
  new Date(Number(dia.slice(0, 4)), Number(dia.slice(5, 7)) - 1, noMes(dia)).getDay();
const num = (n: number | undefined | null) =>
  n != null && Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;

/* ------------------------------------------------------------------ índice */
const folhasDe = (t: Tarefa): Tarefa[] => (t.filhos?.length ? t.filhos.flatMap(folhasDe) : [t]);
function achar(ts: Tarefa[], id: string): Tarefa | undefined {
  for (const t of ts) {
    const x = t.id === id ? t : t.filhos && achar(t.filhos, id);
    if (x) return x;
  }
  return undefined;
}
const agrupar = <T>(xs: T[], chave: (x: T) => string) => {
  const m = new Map<string, T[]>();
  for (const x of xs) {
    const k = chave(x);
    const l = m.get(k);
    if (l) l.push(x);
    else m.set(k, [x]);
  }
  return m;
};

/** Consultas sobre as linhas vivas. */
class Indice {
  readonly trackers: Map<string, TrackerRow>;
  readonly goals: Map<string, GoalRow>;
  private readonly itens: Map<string, GoalItemRow[]>;
  private readonly registros: Map<string, EntryRow[]>;
  private readonly metas: Map<string, TargetRow[]>;
  readonly mes: string;

  constructor(
    readonly dto: PlanDto,
    readonly tarefas: Tarefa[],
    readonly ctx: Ctx,
  ) {
    this.mes = mesDe(ctx.dia);
    this.trackers = new Map(dto.trackers.map((t) => [t.id, t]));
    this.goals = new Map(dto.goals.filter((g) => !g.deleted).map((g) => [g.id, g]));
    this.itens = agrupar(
      dto.items.filter((i) => !i.removed),
      (i) => i.goalId,
    );
    this.registros = agrupar(
      dto.entries.filter((e) => !e.deleted),
      (e) => `${e.trackerId}/${mesDe(e.day)}`,
    );
    this.metas = agrupar(dto.targets, (t) => t.trackerId);
    for (const l of this.metas.values())
      l.sort((a, b) => (a.effectiveFrom < b.effectiveFrom ? -1 : 1));
  }

  itensDe = (goalId: string) => this.itens.get(goalId) ?? [];
  doMes = (trackerId: string, mes: string) => this.registros.get(`${trackerId}/${mes}`) ?? [];
  objetivos = (chave: string) => [...this.goals.values()].filter((g) => g.periodKey === chave);
  /** A meta que vale no mês: a última que começou até ele. */
  meta(trackerId: string, mes: string): TargetRow | undefined {
    const l = this.metas.get(trackerId) ?? [];
    return l.filter((t) => mesDe(t.effectiveFrom) <= mes).at(-1) ?? l[0];
  }
  revisao = (mes: string) =>
    this.dto.reviews.find((r) => r.periodType === 'month' && r.periodKey === mes);

  /** O hábito ou a quantidade num mês; dentro de um objetivo, a meta é a do objetivo. */
  item(t: TrackerRow, gi: GoalItemRow | null, mes: string): Item {
    const es = this.doMes(t.id, mes);
    const log = es
      .filter((e) => e.state === 'value')
      .map((e): Registro => [noMes(e.day), e.value!]);
    const nasceu = this.ctx.diaDe(t.createdAt);
    const primeiro = es.reduce((m, e) => Math.min(m, noMes(e.day)), 99);
    const desde = mesDe(nasceu) === mes ? Math.min(noMes(nasceu), primeiro) : 1;
    const habito = t.kind === 'habit';
    const alvo = habito ? this.meta(t.id, mes) : undefined;
    const livre = habito && t.valueType === 'number' && alvo?.dailyGoal == null;
    let compromisso = 0;
    if (gi) compromisso = gi.commitment ?? 0;
    else if (alvo?.frequency.type === 'period_total') compromisso = alvo.frequency.total;
    else if (alvo?.frequency.type === 'period_days') {
      // Todos os dias continua sendo todos os dias num mês mais longo ou mais curto.
      const { count } = alvo.frequency;
      compromisso =
        count >= diasDe(mesDe(alvo.effectiveFrom)) ? diasDe(mes) : Math.min(count, diasDe(mes));
    }
    const pulos = es.filter((e) => e.state === 'skipped').map((e) => noMes(e.day));
    const un = t.unit ?? undefined;
    const i: Item = {
      id: gi?.id ?? t.id,
      ref: t.id,
      titulo: t.name,
      tipo: habito ? 'habito' : 'quantidade',
      feito: 0,
      compromisso,
      log,
      unidade: habito && !livre ? 'dias' : un,
    };
    if (t.icon) i.icone = t.icon as NomeIconeArea;
    const daArea = (gi && this.goals.get(gi.goalId)?.categoryId) || t.categoryId;
    if (habito && daArea) i.daArea = daArea;
    if (t.reminder) i.lembrete = t.reminder;
    if (habito && t.sortOrder != null) i.ordemHab = t.sortOrder;
    if (pulos.length) i.pulos = pulos;
    if (desde > 1) i.desde = desde;
    if (gi?.originalCommitment != null) i.antes = gi.originalCommitment;
    if (livre) i.livre = true;
    if (habito && t.valueType === 'number')
      i.porDia = {
        meta: alvo?.dailyGoal ?? 0,
        un: un ?? '',
        ...(t.step ? { passo: t.step } : {}),
      };
    if (!habito && t.step) i.passo = t.step;
    if (!gi) i.area = t.categoryId ?? '';
    return comLog(i, log);
  }

  /** A tarefa num mês; `null` se ela já tinha terminado antes dele. Canceladas não contam. */
  itemTarefa(t: Tarefa, gi: GoalItemRow, mes: string): Item | null {
    const inicio = `${mes}-01`;
    const fim = `${mes}-${diasDe(mes)}`;
    const quando = (x: Tarefa) =>
      x.status === 'done' ? addDays(this.ctx.dia, -(x.fechada ?? 0)) : null;
    const vivas = folhasDe(t).filter((x) => {
      const d = quando(x);
      return d == null || d >= inicio;
    });
    if (!vivas.length) return null;
    const contadas = vivas.filter((x) => x.status !== 'cancelled');
    const diaNoMes = (x: Tarefa) => {
      const d = quando(x);
      return d != null && d <= fim ? noMes(d) : null;
    };
    const log = t.repete
      ? (t.registros ?? [])
          .filter((r) => r.status === 'done')
          .map((r) => r.completedDay ?? r.day)
          .filter((d) => mesDe(d) === mes)
          .slice(0, 1)
          .map((d): Registro => [noMes(d), 1])
      : contadas.flatMap((x): Registro[] => {
          const d = diaNoMes(x);
          return d == null ? [] : [[d, 1]];
        });
    const status = (x: Tarefa): Status =>
      x.status === 'done' && diaNoMes(x) == null ? 'todo' : x.status;
    const i: Item = {
      id: gi.id,
      ref: t.id,
      titulo: t.titulo,
      tipo: 'tarefa',
      feito: 0,
      compromisso: contadas.length,
      log,
      prio: t.prio,
    };
    if (t.filhos?.length)
      i.subs = contadas.map((x) => ({
        id: x.id,
        titulo: x.titulo,
        status: status(x),
        dia: diaNoMes(x),
      }));
    else i.status = status(t);
    if (t.prazo != null) i.prazo = t.prazo;
    if (t.plano) i.plano = t.plano;
    if (t.tempo) i.tempo = t.tempo;
    return comLog(i, log);
  }

  doItem(gi: GoalItemRow, mes: string): Item | null {
    if (gi.taskId) {
      const t = achar(this.tarefas, gi.taskId);
      return t ? this.itemTarefa(t, gi, mes) : null;
    }
    const t = this.trackers.get(gi.trackerId!);
    return t && !t.deleted ? this.item(t, gi, mes) : null;
  }

  objetivo(g: GoalRow): Obj {
    const o: Obj = {
      id: g.id,
      titulo: g.title,
      area: g.categoryId ?? '',
      prio: g.priority,
      itens: naOrdem(
        this.itensDe(g.id).flatMap((gi) => {
          const i = this.doItem(gi, g.periodKey);
          return i ? [gi.sortOrder == null ? i : { ...i, ordem: gi.sortOrder }] : [];
        }),
      ),
    };
    if (g.motivation) o.motivacao = g.motivation;
    if (g.parentGoalId) o.anual = g.parentGoalId;
    if (g.continuedFromId) o.continua = g.continuedFromId;
    if (g.sortOrder != null) o.ordem = g.sortOrder;
    return o;
  }

  /** O mês em que o objetivo mensal que nasceu do passo foi cumprido; vale também o que o continuou. */
  private mesCumprido(s: GoalStepRow): number | null {
    let g = s.monthGoalId ? this.goals.get(s.monthGoalId) : undefined;
    for (let k = 0; g && k < 24; k++) {
      const o = this.objetivo(g);
      if (contam(o.itens).length && progressoObjetivo(o) >= 1)
        return Number(g.periodKey.slice(5)) - 1;
      const { id } = g;
      g = [...this.goals.values()].find((x) => x.continuedFromId === id);
    }
    return null;
  }
  /** Quando o passo foi feito: marcado, ou cumprido pelo objetivo do mês. */
  private feitoEm(s: GoalStepRow): Pick<Passo, 'mes' | 'viaMes'> {
    if (s.doneDay) return { mes: Number(s.doneDay.slice(5, 7)) - 1 };
    const mes = this.mesCumprido(s);
    return mes == null ? { mes } : { mes, viaMes: true };
  }

  /** O plano do ano: os passos e as partes do número, com o mês de cada um. */
  esqueleto(ano: string): Esqueleto {
    const mesNoAno = (k: string | null | undefined) =>
      k?.startsWith(ano) ? Number(k.slice(5)) - 1 : null;
    const ints = this.dto.steps.flatMap((s): Int[] => {
      if (s.deleted) return [];
      const g = s.goalId ? this.goals.get(s.goalId) : undefined;
      if (s.goalId ? g?.periodKey !== ano : !(s.month ?? s.initial?.month)?.startsWith(ano))
        return [];
      if (g && (g.trackMode === 'number') !== (s.amount != null)) return [];
      const f = this.feitoEm(s);
      const i: Int = {
        id: s.id,
        o: s.goalId,
        m: mesNoAno(s.month) ?? f.mes,
        txt: s.title,
        feito: f.mes != null,
      };
      const ini = s.initial,
        mi = mesNoAno(ini?.month);
      if (s.amount != null) i.n = s.amount;
      if (s.categoryId) i.area = s.categoryId;
      if (f.viaMes) i.viaMes = true;
      if (ini && mi != null)
        i.ini = { m: mi, txt: ini.title, ...(ini.amount != null ? { n: ini.amount } : {}) };
      if (s.dropped) i.fora = true;
      if (s.settled) i.visto = true;
      if (s.monthGoalId && this.goals.has(s.monthGoalId)) i.obj = s.monthGoalId;
      return [i];
    });
    const y = this.dto.reviews.find((r) => r.periodType === 'year' && r.periodKey === ano)?.data
      .yearPlan;
    return { guardado: y ? { dia: y.day, metas: y.targets } : null, ints };
  }

  /** O objetivo do ano. Cada mês soma os registros dele e, nos meses fechados, os mensais na mesma unidade. */
  doAno(g: GoalRow): ObjAno {
    const gi = this.itensDe(g.id)[0];
    const t = gi?.trackerId ? this.trackers.get(gi.trackerId) : undefined;
    const un = t?.unit ?? '';
    const meses = Array.from({ length: 12 }, (_, m) => {
      const mes = `${g.periodKey}-${dd(m + 1)}`;
      const somar = (id: string) =>
        this.doMes(id, mes).reduce((s, e) => s + (e.state === 'value' ? e.value! : 0), 0);
      let total = t ? somar(t.id) : 0;
      if (t && mes < this.mes)
        for (const o of this.objetivos(mes)) {
          if (!o.parentGoalId || (o.parentGoalId !== g.id && o.parentGoalId !== g.continuedFromId))
            continue;
          for (const i of this.objetivo(o).itens)
            if (i.tipo !== 'tarefa' && i.unidade === un) total += i.feito;
        }
      return Math.round(total * 100) / 100;
    });
    const o: ObjAno = {
      id: g.id,
      titulo: g.title,
      area: g.categoryId ?? '',
      como: g.trackMode === 'steps' ? 'passos' : g.trackMode === 'direction' ? 'direcao' : 'numero',
      meta: gi?.commitment ?? 0,
      un,
      meses,
      passos: this.dto.steps
        .filter((s) => s.goalId === g.id && !s.deleted && !s.dropped && s.amount == null)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((s) => ({ id: s.id, titulo: s.title, ...this.feitoEm(s) })),
    };
    if (g.priority != null) o.prio = g.priority;
    if (g.sortOrder != null) o.ordem = g.sortOrder;
    if (g.motivation) o.motivo = g.motivation;
    if (g.continuedFromId) o.de = g.continuedFromId;
    return o;
  }
}

/* ------------------------------------------------------------------ linhas → tela */
const cheio = (p: Plano) => (Object.keys(p).length ? p : null);

export function ver(dto: PlanDto, tarefas: Tarefa[], ctx: Ctx): Visao {
  const x = new Indice(dto, tarefas, ctx);
  const seguinte = somaMes(x.mes, 1);
  const ano = ctx.dia.slice(0, 4);
  const rev = x.revisao(x.mes)?.data;
  const objs = x.objetivos(x.mes).map((g) => x.objetivo(g));
  const porId = new Map(objs.map((o) => [o.id, o]));
  const jan = x.objetivos(seguinte).map((g): Obj => {
    const o = x.objetivo(g);
    const origem = o.continua ? porId.get(o.continua) : undefined;
    if (!origem) return o;
    const livres = [...origem.itens];
    /** O mesmo item no mês atual: o mesmo hábito, ou o próximo que se conta igual. */
    const base = (i: Item) => {
      const n = livres.findIndex((b) =>
        i.tipo === 'quantidade' ? b.tipo === i.tipo && b.unidade === i.unidade : b.ref === i.ref,
      );
      return n < 0 ? undefined : livres.splice(n, 1)[0];
    };
    return {
      ...o,
      leva: rev?.carried[o.id] === 'same' ? 'igual' : 'resto',
      itens: o.itens.map((i) => {
        const b = base(i);
        return b ? { ...i, base: b } : i;
      }),
    };
  });
  const ligados = new Set(
    x.objetivos(x.mes).flatMap((g) => x.itensDe(g.id).map((i) => i.trackerId)),
  );
  const habitos = dto.trackers.filter((t) => t.kind === 'habit' && !t.deleted);
  const plano: Plano = {};
  const planoJan: Plano = {};
  for (const g of x.goals.values()) {
    const destino = g.periodKey === x.mes ? plano : g.periodKey === seguinte ? planoJan : null;
    if (!destino) continue;
    for (const i of x.itensDe(g.id))
      if (i.plan)
        destino[i.id] = Object.fromEntries(
          Object.entries(i.plan).map(([d, q]) => [destino === plano ? noMes(d) : semanaDe(d), q]),
        );
  }
  const notas: Notas = {};
  for (const r of dto.reviews)
    if (r.periodType === 'month' && r.periodKey.startsWith(ano))
      for (const [area, n] of Object.entries(r.data.areas))
        (notas[area] ??= Array<number | null>(12).fill(null))[Number(r.periodKey.slice(5)) - 1] = n;
  return {
    objs,
    jan,
    soltos: habitos
      .filter(
        (t) => t.archivedAt == null && !ligados.has(t.id) && ctx.diaDe(t.createdAt) <= ctx.dia,
      )
      .map((t) => x.item(t, null, x.mes)),
    arquivados: habitos.filter((t) => t.archivedAt != null).map((t) => x.item(t, null, x.mes)),
    anos: [
      x.objetivos(ano).map((g) => x.doAno(g)),
      x.objetivos(String(Number(ano) + 1)).map((g) => x.doAno(g)),
    ],
    esqueletos: [x.esqueleto(ano), x.esqueleto(String(Number(ano) + 1))],
    plano: cheio(plano),
    planoJan: cheio(planoJan),
    notas,
    fora: rev?.ended ?? [],
    decidido: rev?.decided ?? false,
    gostos: dto.leisure
      .filter((l) => !l.deleted)
      .map((l) => ({
        id: l.id,
        nome: l.name,
        icone: (l.icon ?? 'star') as NomeIconeArea,
        ...(l.minutes != null && { min: l.minutes }),
        ...(l.once && { uma: true }),
        ...(l.lastDay && { ultimo: l.lastDay }),
      })),
  };
}

/* ------------------------------------------------------------------ o que já passou */
/** Primeiro dia inteiro com as mudanças de plano registradas. Antes dele não dá para saber o que estava no plano. */
export const PLANO_DESDE = '2026-12-26';
const guardar = <T>(f: () => T) => {
  let r: { v: T } | null = null;
  return () => (r ??= { v: f() }).v;
};
const HORAS: Partial<Record<string, number>> = { min: 1 / 60, h: 1 };

/** O que a Revisão e os meses anteriores leem: hábitos, objetivos fechados e tarefas concluídas. */
export function fonteDe(dto: PlanDto, tarefas: Tarefa[], ctx: Ctx): Fonte {
  const x = new Indice(dto, tarefas, ctx);
  const habitos = new Map<string, Item | null>();
  const passados = new Map<number, Passado[]>();
  let feitas: Feita[] | null = null;
  const doObjetivo = agrupar(
    dto.items.filter((i) => !i.removed && i.trackerId && x.goals.has(i.goalId)),
    (i) => `${i.trackerId}/${x.goals.get(i.goalId)!.periodKey}`,
  );
  const habito = (i: Item, desloc: number): Item | null => {
    const id = i.ref ?? i.id;
    const chave = `${id}/${desloc}`;
    if (habitos.has(chave)) return habitos.get(chave)!;
    const mes = somaMes(x.mes, desloc);
    const t = x.trackers.get(id);
    const existia =
      t && (mesDe(ctx.diaDe(t.createdAt)) <= mes || x.doMes(id, mes).length > 0) && desloc <= 0;
    const r = existia ? x.item(t, doObjetivo.get(`${id}/${mes}`)?.[0] ?? null, mes) : null;
    habitos.set(chave, r);
    return r;
  };
  const objetivos = (desloc: number): Passado[] => {
    const pronto = passados.get(desloc);
    if (pronto) return pronto;
    const mes = somaMes(x.mes, desloc);
    const r = x.objetivos(mes).map((g): Passado => {
      const o = x.objetivo(g);
      const itens = o.itens.filter((i) => i.compromisso > 0);
      const ys = Array.from({ length: diasDe(mes) }, (_, k) =>
        itens.length
          ? itens.reduce((s, i) => s + Math.min(1, ate(i, k + 1) / i.compromisso), 0) / itens.length
          : 0,
      );
      return { titulo: o.titulo, area: o.area, v: ys.at(-1)!, ys, anual: o.anual };
    });
    passados.set(desloc, r);
    return r;
  };
  const listar = (): Feita[] => {
    const uma = (t: Tarefa, area: string, dia: string, espera: number): Feita => {
      const rel = diffDays(ctx.dia, dia);
      const ok = (d: number | undefined) => (d == null || t.repete ? null : rel <= d);
      return {
        area,
        mes: distancia(x.mes, mesDe(dia)),
        dia: noMes(dia),
        dow: semanaDe(dia),
        espera: Math.max(0, espera),
        horas: t.tempo ? t.tempo.n * (HORAS[t.tempo.un] ?? 0) : 0,
        prazo: ok(t.prazo),
        alvo: ok(t.alvo),
        ...(t.repete ? { serie: true } : {}),
      };
    };
    return tarefas.flatMap((raiz) =>
      folhasDe(raiz).flatMap((t) => {
        const area = raiz.area;
        if (t.repete)
          return (t.registros ?? [])
            .filter((r) => r.status === 'done')
            .map((r) => {
              const dia = r.completedDay ?? r.day;
              return uma(t, area, dia, diffDays(r.day, dia));
            });
        if (t.status !== 'done') return [];
        const ha = t.fechada ?? 0;
        return [uma(t, area, addDays(ctx.dia, -ha), (t.criada ?? ha) - ha)];
      }),
    );
  };
  const quando = (dia: string) => ({ mes: distancia(x.mes, mesDe(dia)), dia: noMes(dia) });
  /** Todas as tarefas, de todos os níveis, com a área da primeira mãe. Canceladas e séries inclusive. */
  const todas = (ts: Tarefa[], area?: string): { t: Tarefa; area: string }[] =>
    ts.flatMap((t) => [{ t, area: area ?? t.area }, ...todas(t.filhos ?? [], area ?? t.area)]);
  const fechou = (t: Tarefa) => (t.fechada == null ? null : addDays(ctx.dia, -t.fechada));
  /** O que entrou na lista e, se saiu, quando. Série fica fora: nasce uma vez e é feita muitas. */
  const criadas = (): Criada[] =>
    tarefas.flatMap((raiz) =>
      folhasDe(raiz)
        .filter((t) => !t.repete)
        .map((t): Criada => {
          const fim = fechou(t);
          return {
            area: raiz.area,
            ...quando(addDays(ctx.dia, -(t.criada ?? 0))),
            ...(t.status === 'cancelled' && fim ? { cancelada: quando(fim) } : {}),
          };
        }),
    );
  const mudou = agrupar(
    (dto.planChanges ?? []).map((c): PlanChange & { taskId: string } => ({
      taskId: c.taskId,
      day: ctx.diaDe(c.at),
      from: c.from,
      to: c.to,
    })),
    (c) => c.taskId,
  );
  const adiadas = (): Adiada[] =>
    todas(tarefas).flatMap(({ t, area }) =>
      postponements(mudou.get(t.id) ?? []).map((c) => ({
        id: t.id,
        titulo: t.titulo,
        area,
        aberta: t.status !== 'done' && t.status !== 'cancelled',
        ...quando(c.day),
      })),
    );
  const adiadasUmaVez = guardar(adiadas);
  /** Cada tarefa em cada dia já fechado em que esteve no plano, e se saiu no próprio dia. */
  const planejadas = (): NoPlano[] =>
    todas(tarefas).flatMap(({ t, area }) => {
      const nasceu = addDays(ctx.dia, -(t.criada ?? 0));
      const vale = (d: string) => d >= PLANO_DESDE && d >= nasceu && d < ctx.dia;
      const um = (d: string, feita: boolean): NoPlano => ({ area, ...quando(d), feita });
      if (t.repete) {
        const regs = t.registros ?? [];
        return [
          ...regs
            .filter((r) => r.status === 'done' && vale(r.day))
            .map((r) => um(r.day, (r.completedDay ?? r.day) === r.day)),
          ...pendingOccurrences(t.repete, regs, ctx.dia)
            .filter((p) => vale(p.day))
            .map((p) => um(p.day, false)),
        ];
      }
      const agora = t.plano && 'dia' in t.plano ? addDays(ctx.dia, t.plano.dia) : null;
      const fim = fechou(t);
      return plannedDays(agora, mudou.get(t.id) ?? [])
        .filter((d) => vale(d) && (fim == null || (t.status === 'done' ? fim >= d : fim > d)))
        .map((d) => um(d, t.status === 'done' && fim === d));
    });
  /** Tarefas com dia ou semana no mês: o plano de agora e os que ela já teve, mais as adiadas nele. */
  const comPlano = (desloc: number) => {
    const mes = somaMes(x.mes, desloc);
    const adiadasNele = new Set(
      adiadasUmaVez()
        .filter((a) => a.mes === desloc)
        .map((a) => a.id),
    );
    return todas(tarefas)
      .filter(({ t }) => {
        if (t.repete) return false;
        const p = t.plano;
        const agora = !p
          ? null
          : 'dia' in p
            ? addDays(ctx.dia, p.dia)
            : addDays(ctx.dia, 7 * p.semana - semanaDe(ctx.dia));
        return (
          adiadasNele.has(t.id) ||
          [agora, ...(mudou.get(t.id) ?? []).map((c) => c.from.date ?? c.from.week)].some(
            (d) => d != null && mesDe(d) === mes,
          )
        );
      })
      .map(({ t, area }) => ({ id: t.id, area }));
  };
  /** Objetivos do mês que já vinham de antes. Ex.: outubro → novembro → dezembro → 3 meses. */
  const seguem = (desloc: number): Segue[] =>
    x.objetivos(somaMes(x.mes, desloc)).flatMap((g) => {
      let meses = 1;
      let de = g;
      for (let a = g; a.continuedFromId && meses < 60; meses++) {
        const antes = x.goals.get(a.continuedFromId);
        if (!antes) break;
        a = de = antes;
      }
      return meses > 1
        ? [
            {
              id: g.id,
              titulo: g.title,
              area: g.categoryId ?? '',
              meses,
              desde: distancia(x.mes, de.periodKey),
            },
          ]
        : [];
    });
  const primeiroAno = [
    ...dto.entries.filter((e) => !e.deleted).map((e) => e.day),
    ...[...x.goals.values()].map((g) => g.periodKey),
    ...(feitas = listar()).map((f) => somaMes(x.mes, f.mes)),
  ].reduce((m, d) => Math.min(m, Number(d.slice(0, 4))), Number(ctx.dia.slice(0, 4)));
  return {
    habito,
    objetivos,
    feitas: () => (feitas ??= listar()),
    criadas: guardar(criadas),
    adiadas: adiadasUmaVez,
    planejadas: guardar(planejadas),
    comPlano,
    seguem,
    anos: Number(ctx.dia.slice(0, 4)) - primeiroAno,
  };
}

/* ------------------------------------------------------------------ tela → linhas */
export interface Mudanca {
  dto: PlanDto;
  tarefas: Tarefa[];
  /** As linhas a gravar, inteiras. */ linhas: Linhas;
}
type Tabela = keyof Linhas;

const mudarTarefa = (ts: Tarefa[], id: string, campo: Partial<Tarefa>): Tarefa[] =>
  ts.map((t) =>
    t.id === id
      ? { ...t, ...campo }
      : t.filhos
        ? { ...t, filhos: mudarTarefa(t.filhos, id, campo) }
        : t,
  );
const igual = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

class Escrita {
  readonly linhas = semLinhas();
  readonly dto: PlanDto;
  /** Como estava antes desta mudança. */
  private readonly x: Indice;

  constructor(
    dto: PlanDto,
    public tarefas: Tarefa[],
    private readonly ctx: Ctx,
    private readonly antes: Visao,
    /** Fechadas há mais de 30 dias: a tela as lê, mas não as muda. */
    private readonly antigas: Tarefa[],
  ) {
    this.dto = { ...dto };
    this.x = new Indice(dto, [...tarefas, ...antigas], ctx);
  }

  private achar<T extends Tabela>(tabela: T, id: string): PlanDto[T][number] | undefined {
    return (this.dto[tabela] as { id: string }[]).find((l) => l.id === id) as
      PlanDto[T][number] | undefined;
  }
  /** Guarda a linha se ela mudou; a última versão vale. */
  private por<T extends Tabela>(tabela: T, linha: PlanDto[T][number]) {
    const velha = this.achar(tabela, linha.id);
    if (velha && igual(velha, linha)) return;
    const trocar = (ls: { id: string }[]) => {
      const n = ls.findIndex((l) => l.id === linha.id);
      return n < 0 ? [...ls, linha] : ls.map((l, k) => (k === n ? linha : l));
    };
    Object.assign(this.dto, { [tabela]: trocar(this.dto[tabela]) });
    Object.assign(this.linhas, { [tabela]: trocar(this.linhas[tabela]) });
  }

  /* ---------------- meses */
  objetivos(depois: Obj[], futuro: boolean) {
    const mes = futuro ? somaMes(this.x.mes, 1) : this.x.mes;
    const antes = futuro ? this.antes.jan : this.antes.objs;
    const ficam = new Set(depois.map((o) => o.id));
    const itens = new Set(depois.flatMap((o) => o.itens.map((i) => i.id)));
    for (const o of antes) {
      for (const i of o.itens) if (!itens.has(i.id)) this.desligar(i, futuro);
      const g = this.achar('goals', o.id);
      if (g && !ficam.has(o.id)) this.por('goals', { ...g, deleted: true });
    }
    for (const o of depois) {
      this.por('goals', {
        id: o.id,
        title: o.titulo,
        motivation: o.motivacao || null,
        periodType: 'month',
        periodKey: mes,
        categoryId: o.area || null,
        priority: o.prio ?? null,
        parentGoalId: o.anual ?? null,
        continuedFromId: o.continua ?? null,
        trackMode: null,
        sortOrder: o.ordem ?? null,
        createdAt: this.achar('goals', o.id)?.createdAt ?? this.ctx.agora,
        deleted: false,
      });
      for (const i of o.itens) this.item(o, i, mes, futuro);
    }
    if (!futuro) return;
    const carried = Object.fromEntries(
      depois.flatMap((o) =>
        o.continua ? [[o.id, o.leva === 'igual' ? ('same' as const) : ('rest' as const)]] : [],
      ),
    );
    this.revisao(this.x.mes, { carried });
  }

  /** Sai do objetivo. A tarefa e o hábito continuam existindo, a não ser o que só nasceu no rascunho. */
  private desligar(i: Item, futuro: boolean) {
    const gi = this.achar('items', i.id);
    if (!gi || gi.removed) return;
    this.por('items', { ...gi, removed: true });
    if (!futuro) return;
    const t = gi.trackerId === gi.id ? this.achar('trackers', gi.id) : undefined;
    if (t) this.por('trackers', { ...t, deleted: true });
    const tarefa = gi.taskId === gi.id ? achar(this.tarefas, gi.id) : undefined;
    if (tarefa && tarefa.status === 'todo')
      this.tarefas = this.tarefas.filter((x) => x.id !== gi.id);
  }

  private item(o: Obj, i: Item, mes: string, futuro: boolean) {
    let gi = this.achar('items', i.id);
    // Um hábito que volta a um objetivo noutro mês ganha outro vínculo: o do mês antigo é histórico.
    const novoId = gi && this.achar('goals', gi.goalId)?.periodKey !== mes;
    if (novoId) gi = undefined;
    const id = novoId ? uuidv7() : i.id;
    const base = {
      id,
      goalId: o.id,
      plan: gi?.plan ?? null,
      linkedAt: gi?.linkedAt ?? this.ctx.agora,
      sortOrder: i.ordem ?? null,
      removed: false,
    };
    if (i.tipo === 'tarefa') {
      const taskId = gi?.taskId ?? i.ref ?? i.id;
      const linha: GoalItemRow = {
        ...base,
        taskId,
        trackerId: null,
        commitment: null,
        originalCommitment: null,
      };
      this.tarefa(taskId, i, i.area || o.area, linha, mes);
      this.por('items', linha);
      return;
    }
    const trackerId = gi?.trackerId ?? i.ref ?? i.id;
    this.tracker(trackerId, i, o.area, mes, futuro, true);
    this.por('items', {
      ...base,
      taskId: null,
      trackerId,
      commitment: num(i.compromisso) || (i.livre ? null : 0),
      originalCommitment: i.antes ?? null,
    });
  }

  private tarefa(id: string, i: Item, area: string, gi: GoalItemRow, mes: string) {
    if (achar(this.antigas, id)) return;
    const t = achar(this.tarefas, id);
    const estado = (s: Status, dia: number | null | undefined): Partial<Tarefa> => ({
      status: s,
      fechada:
        s === 'done'
          ? Math.max(0, dia ? noMes(this.ctx.dia) - dia : 0)
          : s === 'cancelled'
            ? 0
            : undefined,
    });
    if (!t) {
      const nova: Tarefa = {
        id,
        titulo: i.titulo,
        area,
        prio: i.prio ?? null,
        criada: 0,
        ...estado(i.status ?? 'todo', i.log[0]?.[0]),
        status: i.status ?? 'todo',
      };
      if (i.prazo != null) nova.prazo = i.prazo;
      if (i.plano) nova.plano = i.plano;
      if (i.tempo) nova.tempo = i.tempo;
      if (i.subs)
        nova.filhos = i.subs.map((s) => ({
          id: s.id ?? uuidv7(),
          titulo: s.titulo,
          area,
          prio: null,
          criada: 0,
          ...estado(s.status, s.dia),
          status: s.status,
        }));
      this.tarefas = [nova, ...this.tarefas];
      return;
    }
    const era = this.x.itemTarefa(t, gi, mes);
    if (!era) return;
    if (i.titulo !== era.titulo) this.tarefas = mudarTarefa(this.tarefas, id, { titulo: i.titulo });
    const { prio, prazo, plano, tempo } = i;
    const igualA = (a: unknown, b: unknown) =>
      JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
    const mudou = { prio: prio ?? null, prazo, plano, tempo };
    if ((Object.keys(mudou) as (keyof typeof mudou)[]).some((k) => !igualA(mudou[k], era[k])))
      this.tarefas = mudarTarefa(this.tarefas, id, mudou);
    if (!era.subs && i.status && i.status !== era.status)
      this.tarefas = mudarTarefa(this.tarefas, id, estado(i.status, i.log[0]?.[0]));
    for (const s of i.subs ?? []) {
      const v = era.subs?.find((y) => y.id === s.id);
      if (v && v.status !== s.status)
        this.tarefas = mudarTarefa(this.tarefas, v.id!, estado(s.status, s.dia));
    }
  }

  /** O hábito ou a quantidade: nome, meta do mês e registros do mês. */
  private tracker(
    id: string,
    i: Item,
    area: string,
    mes: string,
    futuro: boolean,
    noObjetivo: boolean,
  ) {
    const ex = this.achar('trackers', id);
    const habito = i.tipo === 'habito';
    this.por('trackers', {
      id,
      categoryId: (noObjetivo && ex ? ex.categoryId : area) || area || null,
      name: i.titulo,
      unit: (habito ? i.porDia?.un : i.unidade) || null,
      valueType: habito && !i.porDia ? 'boolean' : 'number',
      kind: habito ? 'habit' : 'progress',
      icon: i.icone ?? null,
      step: num(habito ? i.porDia?.passo : i.passo) || null,
      reminder: 'lembrete' in i ? (i.lembrete ?? null) : (ex?.reminder ?? null),
      sortOrder: i.ordemHab ?? ex?.sortOrder ?? null,
      createdAt: ex?.createdAt ?? (futuro ? this.inicioDe(mes) : this.ctx.agora),
      archivedAt: ex?.archivedAt ?? null,
      deleted: futuro ? false : (ex?.deleted ?? false),
    });
    if (habito) this.meta(id, i, mes, futuro);
    if (!futuro) this.registros(id, i, mes);
  }
  private inicioDe(mes: string) {
    return new Date(Number(mes.slice(0, 4)), Number(mes.slice(5)) - 1, 1, 12).getTime();
  }

  private meta(id: string, i: Item, mes: string, futuro: boolean) {
    const x = new Indice(this.dto, [], this.ctx);
    const era = x.meta(id, mes) ? x.item(x.trackers.get(id)!, null, mes) : null;
    const dailyGoal = i.livre || !i.porDia ? null : num(i.porDia.meta);
    if (
      era &&
      era.compromisso === num(i.compromisso) &&
      (era.porDia?.meta ?? 0) === (dailyGoal ?? 0)
    )
      return;
    const em = (m: string) =>
      this.dto.targets.find((t) => t.trackerId === id && t.effectiveFrom === `${m}-01`);
    const linha = (m: string, n: number): TargetRow => ({
      id: em(m)?.id ?? uuidv7(),
      trackerId: id,
      effectiveFrom: `${m}-01`,
      frequency: i.livre
        ? { type: 'period_total', total: num(n) }
        : { type: 'period_days', count: num(n) },
      dailyGoal,
    });
    this.por('targets', linha(mes, i.compromisso));
    if (futuro) return;
    // Nasceu no meio do mês: o seguinte pede o mesmo ritmo num mês inteiro. Se já foi decidido, fica como está.
    const seguinte = somaMes(mes, 1);
    const decidido = this.dto.items.some(
      (g) => g.trackerId === id && !g.removed && x.goals.get(g.goalId)?.periodKey === seguinte,
    );
    const nasceu = this.ctx.diaDe(x.trackers.get(id)!.createdAt);
    const desde = mesDe(nasceu) === mes ? noMes(nasceu) : 1;
    if (!decidido && (desde > 1 || em(seguinte)))
      this.por(
        'targets',
        linha(
          seguinte,
          i.livre
            ? i.compromisso
            : emMesInteiro(num(i.compromisso), desde, diasDe(mes), diasDe(seguinte)),
        ),
      );
  }

  /** O mês do item contra os registros: o que é igual fica; o que sobra sai; o que falta entra. */
  private registros(id: string, i: Item, mes: string) {
    const sobram = this.dto.entries.filter(
      (e) => e.trackerId === id && !e.deleted && mesDe(e.day) === mes && e.state !== 'zero',
    );
    const quer: [number, number | null][] = [
      ...i.log.filter(([, q]) => num(q) > 0).map(([d, q]): [number, number] => [d, num(q)]),
      ...(i.pulos ?? []).map((d): [number, null] => [d, null]),
    ];
    const novos: EntryRow[] = [];
    for (const [d, value] of quer) {
      const day = `${mes}-${dd(d)}`;
      const n = sobram.findIndex((e) => e.day === day && e.value === value);
      if (n >= 0) sobram.splice(n, 1);
      else
        novos.push({
          id: uuidv7(),
          trackerId: id,
          day,
          state: value == null ? 'skipped' : 'value',
          value,
          createdAt: this.ctx.agora,
          deleted: false,
        });
    }
    for (const e of sobram) this.por('entries', { ...e, deleted: true });
    for (const e of novos) this.por('entries', e);
  }

  /** Hábitos fora de objetivo. Sair da lista não exclui: ele foi para um objetivo, ou `tirar` diz o que houve. */
  soltos(depois: Item[]) {
    for (const i of depois) this.tracker(i.ref ?? i.id, i, i.area ?? '', this.x.mes, false, false);
  }
  tirar(i: Item, como: 'arquivar' | 'excluir' | 'voltar') {
    const t = this.achar('trackers', i.ref ?? i.id);
    if (t)
      this.por('trackers', {
        ...t,
        archivedAt: como === 'arquivar' ? this.ctx.agora : null,
        deleted: como === 'excluir',
      });
  }

  /* ---------------- agenda */
  plano(p: Plano | null, futuro: boolean) {
    const mes = futuro ? somaMes(this.x.mes, 1) : this.x.mes;
    for (const g of this.x.objetivos(mes))
      for (const i of this.x.itensDe(g.id)) {
        const ds = Object.entries(p?.[i.id] ?? {}).filter(([, q]) => num(q) > 0);
        // No mês seguinte a chave é o dia da semana: vale para todos os dias dele.
        const dias = futuro
          ? Array.from({ length: diasDe(mes) }, (_, k) => `${mes}-${dd(k + 1)}`).flatMap((d) =>
              ds.filter(([w]) => Number(w) === semanaDe(d)).map(([, q]) => [d, num(q)] as const),
            )
          : ds.map(([d, q]) => [`${mes}-${dd(Number(d))}`, num(q)] as const);
        this.por('items', { ...i, plan: dias.length ? Object.fromEntries(dias) : null });
      }
  }

  /* ---------------- revisão */
  revisao(mes: string, m: Partial<ReviewData>) {
    const r = this.dto.reviews.find((y) => y.periodType === 'month' && y.periodKey === mes);
    const vazia: ReviewData = { areas: {}, ended: [], carried: {}, decided: false };
    const data = { ...vazia, ...r?.data, ...m };
    if (!r && igual(data, vazia)) return;
    this.por('reviews', { id: r?.id ?? uuidv7(), periodType: 'month', periodKey: mes, data });
  }
  notas(n: Notas) {
    const ano = this.ctx.dia.slice(0, 4);
    for (let m = 0; m < 12; m++) {
      const areas = Object.fromEntries(
        Object.entries(n).flatMap(([a, ns]) => (ns[m] ? [[a, ns[m] as 1 | 2 | 3]] : [])),
      );
      this.revisao(`${ano}-${dd(m + 1)}`, { areas });
    }
  }

  /* ---------------- anos */
  anos(depois: Anos) {
    const este = Number(this.ctx.dia.slice(0, 4));
    depois.forEach((lista, k) => {
      const ficam = new Set(lista.map((o) => o.id));
      for (const o of this.antes.anos[k as 0 | 1]) {
        const g = this.achar('goals', o.id);
        if (g && !ficam.has(o.id)) this.por('goals', { ...g, deleted: true });
      }
      for (const o of lista) this.doAno(o, String(este + k), !k);
    });
  }
  private doAno(o: ObjAno, ano: string, atual: boolean) {
    this.por('goals', {
      id: o.id,
      title: o.titulo,
      motivation: o.motivo || null,
      periodType: 'year',
      periodKey: ano,
      categoryId: o.area || null,
      priority: o.prio ?? null,
      parentGoalId: null,
      continuedFromId: o.de ?? null,
      trackMode: o.como === 'passos' ? 'steps' : o.como === 'direcao' ? 'direction' : 'number',
      sortOrder: o.ordem ?? null,
      createdAt: this.achar('goals', o.id)?.createdAt ?? this.ctx.agora,
      deleted: false,
    });
    if (o.como === 'numero') this.numero(o, atual);
    if (o.como !== 'passos') return;
    const ficam = new Set(o.passos.map((p) => p.id));
    for (const s of this.dto.steps)
      if (s.goalId === o.id && !s.deleted && !s.dropped && s.amount == null && !ficam.has(s.id))
        this.por('steps', { ...s, deleted: true });
    o.passos.forEach((p, sortOrder) => {
      const linha = this.achar('steps', p.id),
        era = linha?.doneDay;
      const mes = p.mes == null || p.viaMes ? null : `${ano}-${dd(p.mes + 1)}`;
      const doneDay =
        mes == null
          ? null
          : era && mesDe(era) === mes
            ? era
            : mes === this.x.mes
              ? this.ctx.dia
              : `${mes}-01`;
      this.por('steps', {
        ...linha,
        id: p.id,
        goalId: o.id,
        title: p.titulo,
        sortOrder,
        doneDay,
        deleted: false,
      });
    });
  }
  /** O plano do ano. Só muda o plano: a ordem dos passos e o dia em que foram feitos ficam, a não ser que mude aqui. */
  esqueletos(depois: Esqueletos) {
    const este = Number(this.ctx.dia.slice(0, 4));
    depois.forEach((e, k) => {
      const ano = String(este + k),
        eram = this.antes.esqueletos[k as 0 | 1];
      const chave = (m: number) => `${ano}-${dd(m + 1)}`;
      const antes = new Map(eram.ints.map((i) => [i.id, i])),
        ficam = new Set(e.ints.map((i) => i.id));
      for (const i of eram.ints) {
        const s = ficam.has(i.id) ? undefined : this.achar('steps', i.id);
        if (s) this.por('steps', { ...s, deleted: true });
      }
      for (const i of e.ints) {
        const s = this.achar('steps', i.id),
          a = antes.get(i.id);
        if (s && a && igual(a, i)) continue;
        this.por('steps', {
          id: i.id,
          goalId: i.o,
          title: i.txt,
          sortOrder:
            s?.sortOrder ??
            this.dto.steps.reduce(
              (m, x) => (x.goalId === i.o ? Math.max(m, x.sortOrder + 1) : m),
              0,
            ),
          doneDay:
            a && a.feito === i.feito
              ? (s?.doneDay ?? null)
              : i.feito
                ? (s?.doneDay ?? this.ctx.dia)
                : null,
          // Passo feito sem mês aparece no mês em que foi feito, e isso não vira plano.
          month: a && a.m === i.m ? (s?.month ?? null) : i.m == null ? null : chave(i.m),
          amount: i.n ?? null,
          initial: i.ini
            ? { month: chave(i.ini.m), amount: i.ini.n ?? null, title: i.ini.txt }
            : null,
          dropped: !!i.fora,
          settled: !!i.visto,
          categoryId: i.o ? null : i.area || null,
          monthGoalId: i.obj ?? null,
          deleted: false,
        });
      }
      if (igual(e.guardado, eram.guardado)) return;
      const r = this.dto.reviews.find((y) => y.periodType === 'year' && y.periodKey === ano);
      const data: ReviewData = { areas: {}, ended: [], carried: {}, decided: false, ...r?.data };
      if (e.guardado) data.yearPlan = { day: e.guardado.dia, targets: e.guardado.metas };
      else delete data.yearPlan;
      this.por('reviews', { id: r?.id ?? uuidv7(), periodType: 'year', periodKey: ano, data });
    });
  }
  gostos(depois: Gosto[]) {
    const ficam = new Set(depois.map((g) => g.id));
    for (const l of this.dto.leisure)
      if (!l.deleted && !ficam.has(l.id)) this.por('leisure', { ...l, deleted: true });
    for (const g of depois)
      this.por('leisure', {
        id: g.id,
        name: g.nome,
        icon: g.icone,
        minutes: g.min ?? null,
        once: !!g.uma,
        lastDay: g.ultimo ?? null,
        createdAt: this.achar('leisure', g.id)?.createdAt ?? this.ctx.agora,
        deleted: false,
      });
  }
  /** O número do ano tem os seus próprios registros, para o que não vem de um objetivo do mês. */
  private numero(o: ObjAno, atual: boolean) {
    const gi = this.dto.items.find((i) => i.goalId === o.id && !i.removed);
    const id = gi?.trackerId ?? o.id;
    const t = this.achar('trackers', id);
    this.por('trackers', {
      id,
      categoryId: o.area || null,
      name: o.titulo,
      unit: o.un || null,
      valueType: 'number',
      kind: 'progress',
      icon: null,
      step: null,
      createdAt: t?.createdAt ?? this.ctx.agora,
      archivedAt: null,
      deleted: false,
    });
    this.por('items', {
      id: gi?.id ?? o.id,
      goalId: o.id,
      taskId: null,
      trackerId: id,
      commitment: num(o.meta),
      originalCommitment: gi?.originalCommitment ?? null,
      plan: null,
      linkedAt: gi?.linkedAt ?? this.ctx.agora,
      removed: false,
    });
    if (!atual) return;
    const m = Number(this.x.mes.slice(5)) - 1;
    const era = this.antes.anos[0].find((y) => y.id === o.id)?.meses[m] ?? 0;
    let dif = Math.round(((o.meses[m] ?? 0) - era) * 100) / 100;
    if (dif > 0)
      this.por('entries', {
        id: uuidv7(),
        trackerId: id,
        day: this.ctx.dia,
        state: 'value',
        value: dif,
        createdAt: this.ctx.agora,
        deleted: false,
      });
    // Desfazer: tira os registros mais novos até a soma bater.
    const meus = this.dto.entries.filter(
      (e) => e.trackerId === id && !e.deleted && mesDe(e.day) === this.x.mes,
    );
    while (dif < 0 && meus.length) {
      const e = meus.pop()!;
      this.por('entries', { ...e, deleted: true });
      dif = Math.round((dif + (e.value ?? 0)) * 100) / 100;
    }
  }
}

/** Uma mudança na tela → as linhas novas, já aplicadas. */
export function mudancas(
  estado: { dto: PlanDto; tarefas: Tarefa[]; antigas?: Tarefa[] },
  ctx: Ctx,
  antes: Visao,
  m: Partial<Omit<Visao, 'arquivados'>> & { tirar?: [Item, 'arquivar' | 'excluir' | 'voltar'] },
): Mudanca {
  const e = new Escrita(estado.dto, estado.tarefas, ctx, antes, estado.antigas ?? []);
  if (m.objs) e.objetivos(m.objs, false);
  if (m.jan) e.objetivos(m.jan, true);
  if (m.soltos) e.soltos(m.soltos);
  if (m.anos) e.anos(m.anos);
  if (m.esqueletos) e.esqueletos(m.esqueletos);
  if (m.plano !== undefined) e.plano(m.plano, false);
  if (m.planoJan !== undefined) e.plano(m.planoJan, true);
  if (m.notas) e.notas(m.notas);
  if (m.fora) e.revisao(mesDe(ctx.dia), { ended: m.fora });
  if (m.decidido !== undefined) e.revisao(mesDe(ctx.dia), { decided: m.decidido });
  if (m.gostos) e.gostos(m.gostos);
  if (m.tirar) e.tirar(...m.tirar);
  return { dto: e.dto, tarefas: e.tarefas, linhas: e.linhas };
}
