/* Recorrência na tela (DOMAIN.md §3 "Recorrência"). O estado guarda a série: uma Tarefa com `repete` (a regra) e
`registros` (vezes feitas ou puladas, em datas absolutas). A lista mostra as vezes: `expandir` troca cada série pelas
linhas das vezes pendentes (atrasadas + a atual) e das feitas/puladas recentes, e `recolher` leva de volta para a série
o que as ações da tela mudaram nessas linhas. Assim todas as ações (status, lote, desfazer) valem para as vezes sem
código próprio. Uma vez: status Não iniciada, Concluída ou Pulada (`cancelled`); os demais campos são da série. */
import {
  addDays,
  diffDays,
  occurrenceTitle,
  pendingOccurrences,
  type OccurrenceRecord,
  type Recurrence,
} from '@geg/domain';
import type { Tarefa } from './dados';
import { HOJE, INICIO_SEMANA } from './visoes';

export type Regra = Recurrence;
export type Registro = OccurrenceRecord;

/** Hoje como `YYYY-MM-DD` (dia lógico definido pela raiz). */
export const hojeIso = () => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${HOJE.getFullYear()}-${p(HOJE.getMonth() + 1)}-${p(HOJE.getDate())}`;
};
export const diaAbs = (rel: number) => addDays(hojeIso(), rel);
export const diaRel = (abs: string) => diffDays(hojeIso(), abs);

/** Feitas e puladas aparecem como linhas por este tempo (o mesmo da lista da API). */
const DIAS_RECENTES = 30;
const VAZIO: Registro[] = [];

function semDatas(t: Tarefa): Tarefa {
  const x = { ...t };
  delete x.prazo;
  delete x.plano;
  delete x.fechada;
  return x;
}

function linha(s: Tarefa, dia: string, status: Tarefa['status'], fechada?: number): Tarefa {
  const x: Tarefa = {
    ...semDatas(s),
    id: `${s.id}@${dia}`,
    titulo: occurrenceTitle(s.titulo, dia),
    vez: { serie: s.id, dia, modelo: s.titulo },
    status,
  };
  if (s.repete!.dateRole === 'deadline') x.prazo = diaRel(dia);
  else x.plano = { dia: diaRel(dia) };
  if (fechada != null) x.fechada = fechada;
  return x;
}

/** Linhas de uma série: pendentes (atrasadas e a atual) e as feitas ou puladas há até 30 dias. */
export function vezesDe(s: Tarefa): Tarefa[] {
  const hoje = hojeIso();
  const regs = s.registros ?? VAZIO;
  const out = pendingOccurrences(s.repete!, regs, hoje, INICIO_SEMANA).map((p) =>
    linha(s, p.day, 'todo'),
  );
  for (const r of regs) {
    const fim = r.status === 'done' ? (r.completedDay ?? r.day) : r.day;
    const ha = -diaRel(fim);
    if (ha > DIAS_RECENTES) continue;
    out.push(linha(s, r.day, r.status === 'done' ? 'done' : 'cancelled', Math.max(0, ha)));
  }
  return out;
}

/** Troca cada série pelas linhas das suas vezes. */
export function expandir(ts: Tarefa[]): Tarefa[] {
  if (!ts.some((t) => t.repete)) return ts;
  return ts.flatMap((t) => (t.repete ? vezesDe(t) : [t]));
}

/** Campos que, mudados numa vez, mudam a série. */
const DA_SERIE = [
  'titulo',
  'prio',
  'area',
  'objetivo',
  'tempo',
  'rapida',
  'notas',
  'alvo',
  'descricao',
  'lembrete',
  'lazer',
] as const;
const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** A série a partir de uma das suas linhas (volta de "Desfazer" depois de excluir). */
function serieDe(l: Tarefa): Tarefa {
  const { vez, ...s } = semDatas(l);
  return { ...s, id: vez!.serie, titulo: vez!.modelo, status: 'todo' };
}

/**
 * Leva para o estado (`antes`, com as séries) o resultado de uma ação feita sobre as linhas (`depois`).
 * - status de uma vez → registro (feita no dia de `fechada`, pulada, ou nenhum);
 * - outro campo da série mudado em qualquer vez → muda a série;
 * - tirar a regra (`repete` vazio) → vira tarefa comum, com a data daquela vez;
 * - uma vez que sumiu (excluir) → a série foi excluída.
 */
export function recolher(antes: Tarefa[], depois: Tarefa[]): Tarefa[] {
  if (!antes.some((t) => t.repete) && !depois.some((t) => t.vez)) return depois;
  const derivadas = new Map(
    expandir(antes)
      .filter((t) => t.vez)
      .map((t) => [t.id, t]),
  );
  const seriesAntes = new Map(antes.filter((t) => t.repete).map((t) => [t.id, t]));
  const porSerie = new Map<string, Tarefa[]>();
  for (const t of depois)
    if (t.vez) porSerie.set(t.vez.serie, [...(porSerie.get(t.vez.serie) ?? []), t]);

  const novas = new Map<string, Tarefa>();
  for (const [sid, linhas] of porSerie) {
    const velha = seriesAntes.get(sid);
    const tinha = [...derivadas.values()].filter((d) => d.vez!.serie === sid);
    if (velha && tinha.some((d) => !linhas.some((l) => l.id === d.id))) continue; // excluída
    let s = velha ?? serieDe(linhas[0]!);
    let regs = [...(s.registros ?? [])];
    for (const l of linhas) {
      const d = derivadas.get(l.id);
      if (d) {
        for (const k of DA_SERIE) if (!igual(l[k], d[k])) s = { ...s, [k]: l[k] };
        if (!igual(l.repete, d.repete)) {
          s = l.repete
            ? { ...s, repete: l.repete }
            : {
                ...s,
                // Vira tarefa comum: fica o título e a data daquela vez.
                titulo: l.titulo,
                repete: undefined,
                registros: undefined,
                prazo: l.prazo,
                plano: l.plano,
              };
        }
      }
      if (!s.repete) break;
      if (d && d.status === l.status) continue;
      const dia = l.vez!.dia;
      regs = regs.filter((r) => r.day !== dia);
      if (l.status === 'done')
        regs.push({ day: dia, status: 'done', completedDay: diaAbs(-(l.fechada ?? 0)) });
      else if (l.status === 'cancelled')
        regs.push({ day: dia, status: 'skipped', completedDay: null });
    }
    if (s.repete) s = { ...s, status: 'todo', registros: regs };
    else {
      s = { ...s };
      delete s.registros;
    }
    novas.set(sid, s);
  }

  const out: Tarefa[] = [];
  const postas = new Set<string>();
  for (const t of depois) {
    if (!t.vez) out.push(t);
    else if (!postas.has(t.vez.serie)) {
      postas.add(t.vez.serie);
      const s = novas.get(t.vez.serie);
      if (s) out.push(s);
    }
  }
  // Séries sem nenhuma vez visível (encerradas) continuam no estado.
  for (const s of seriesAntes.values())
    if (!postas.has(s.id) && ![...derivadas.values()].some((d) => d.vez!.serie === s.id))
      out.push(s);
  return out;
}

/* ------------------------------------------------------------------ texto */
const DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const DIAS_LONGOS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const UNIDADE: Record<Regra['freq'], [string, string]> = {
  day: ['dia', 'dias'],
  week: ['semana', 'semanas'],
  month: ['mês', 'meses'],
  year: ['ano', 'anos'],
};
const lista = (xs: string[]) =>
  xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} e ${xs.at(-1)}`;

/** "Todo dia 5", "Toda seg e qui, a cada 2 semanas", "3 meses depois de feita". */
export function resumoRegra(r: Regra): string {
  const [um, varios] = UNIDADE[r.freq];
  if (r.mode === 'after_done')
    return `${r.interval} ${r.interval === 1 ? um : varios} depois de feita`;
  const cada = r.interval > 1 ? `, a cada ${r.interval} ${varios}` : '';
  const inicio = r.start.split('-').map(Number) as [number, number, number];
  switch (r.freq) {
    case 'day':
      return r.interval > 1 ? `A cada ${r.interval} dias` : 'Todo dia';
    case 'week': {
      const ds = r.weekdays?.length ? [...r.weekdays].sort() : [new Date(r.start).getUTCDay()];
      const nomes = ds.length === 1 ? [DIAS_LONGOS[ds[0]!]!] : ds.map((d) => DIAS_CURTOS[d]!);
      return `${ds.length === 1 && (ds[0] === 0 || ds[0] === 6) ? 'Todo' : 'Toda'} ${lista(nomes)}${cada}`;
    }
    case 'month':
      return r.monthDay === 31
        ? `Todo último dia do mês${cada}`
        : `Todo dia ${r.monthDay ?? inicio[2]}${cada}`;
    case 'year':
      return `Todo ano em ${inicio[2]}/${String(inicio[1]).padStart(2, '0')}${r.interval > 1 ? `, a cada ${r.interval} anos` : ''}`;
  }
}

const ddmm = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;

/** Até quando: "Sempre", "Até 05/03", "10 vezes". */
export const fimRegra = (r: Regra) =>
  r.count
    ? `${r.count} ${r.count === 1 ? 'vez' : 'vezes'}`
    : r.until
      ? `Até ${ddmm(r.until)}`
      : 'Sempre';

/** Resumo com o papel da data: "Todo dia 5 · prazo". */
export const rotuloRegra = (r: Regra) =>
  `${resumoRegra(r)} · ${r.dateRole === 'deadline' ? 'prazo' : 'planejada'}`;
