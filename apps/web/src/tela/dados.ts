/* Conjunto único de dados: o mesmo em todas as variantes, para a diferença ser só de design. */
import { leavesOf, reposition, sumEstimates } from '@geg/domain';
import type { EstimateUnit, TaskReminder } from '@geg/schemas';
import type { NomeIconeArea } from './icones';
import type { Regra, Registro } from './repeticao';

/** Chaves da paleta das áreas (os valores vieram do Notion; as cores em si são próprias, em areas.ts). */
export type CorArea =
  'default' | 'gray' | 'brown' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'pink' | 'red';
export interface Area {
  id: string;
  nome: string;
  cor: CorArea | string;
  icone: NomeIconeArea;
}
export type Status = 'todo' | 'doing' | 'paused' | 'done' | 'cancelled';
export type Prioridade = 0 | 1 | 2 | 3 | 4 | null;
/** Tarefa. `objetivo`: título do objetivo mensal a que pertence (os objetivos não entram na tabela).
`filhos`: subtarefas, em qualquer número de níveis; o status da tarefa-mãe vem delas. */
export type Plano = { dia: number } | { semana: number };
export interface Tarefa {
  id: string;
  titulo: string;
  area: string;
  prio: Prioridade;
  status: Status;
  objetivo?: string;
  filhos?: Tarefa[];
  /** Dias a partir de hoje (negativo = atrasada). */ prazo?: number;
  rapida?: boolean;
  /** Estimativa, guardada como foi escrita (número + unidade), sem converter. */ tempo?: Duracao;
  /** Dias desde a criação (tempo de pendência, sempre derivado). */ criada?: number;
  /** Há quantos dias foi concluída ou cancelada. */ fechada?: number;
  /** Notas livres (description). */ descricao?: string;
  /** Planejamento: um dia (relativo a hoje) ou uma semana (0 = esta, 1 = próxima). Definir um limpa o outro. */ plano?: Plano;
  /** Data alvo (target_date), na tela "Ideal até": discreta, só no detalhe. Dias a partir de hoje. */ alvo?: number;
  /** Notas com modelo (proposta): cada bloco tem um tipo que muda o ícone e o tom. */ notas?: Nota[];
  /** Regra de repetição (série). Ver repeticao.ts. */ repete?: Regra;
  /** Hora de avisar, contada de uma das datas ou de um dia fixo. Na série, vale para cada vez. */ lembrete?: TaskReminder;
  /** Aparece também em Pra mim, na aba Tempo livre. */ lazer?: boolean;
  /** Lugar da subtarefa entre as irmãs de mesma prioridade. */ ordem?: number;
  /** Vezes feitas ou puladas da série (datas absolutas). */ registros?: Registro[];
  /** Linha de uma vez da série (`id` = `serie@dia`); só existe na lista, nunca no estado. */
  vez?: { serie: string; dia: string; /** Título da série, com as variáveis. */ modelo: string };
}
/** Algo que se quer fazer por gosto (Pra mim, na aba Tempo livre). Não é tarefa. */
export interface Gosto {
  id: string;
  nome: string;
  icone: NomeIconeArea;
  /** Quanto leva, em minutos; sem ele, cabe em qualquer tempo. */ min?: number;
  /** Feito uma vez, sai da lista. */ uma?: boolean;
  /** Dia da última vez (`YYYY-MM-DD`). */ ultimo?: string;
}
export type Unidade = 'min' | 'h' | 'd' | 'sem' | 'mes';
export interface Duracao {
  n: number;
  un: Unidade;
}
export const UNIDADES: { un: Unidade; curto: string; um: string; varios: string }[] = [
  { un: 'min', curto: 'min', um: 'min', varios: 'min' },
  { un: 'h', curto: 'h', um: 'h', varios: 'h' },
  { un: 'd', curto: 'dias', um: 'dia', varios: 'dias' },
  { un: 'sem', curto: 'sem', um: 'semana', varios: 'semanas' },
  { un: 'mes', curto: 'meses', um: 'mês', varios: 'meses' },
];
/** "45 min", "2 h", "1 dia", "3 semanas", "2 meses". */
export function rotuloTempo(d: Duracao): string {
  const u = UNIDADES.find((x) => x.un === d.un)!;
  return `${d.n} ${d.n === 1 ? u.um : u.varios}`;
}
const UNIDADE_DO: Record<Unidade, EstimateUnit> = {
  min: 'minute',
  h: 'hour',
  d: 'day',
  sem: 'week',
  mes: 'month',
};
/** Quanto tempo leva: o que se escreveu ou, sem isso, a soma das subtarefas (sem as canceladas). `completo`: nenhuma
delas está sem estimativa. */
export function tempoDe(t: Pick<Tarefa, 'tempo' | 'filhos'>): {
  partes: Duracao[];
  completo: boolean;
} {
  if (t.tempo) return { partes: [t.tempo], completo: true };
  const fs = (t.filhos ?? []).filter((f) => statusDe(f) !== 'cancelled').map(tempoDe);
  const partes = sumEstimates(
    fs.flatMap((f) => f.partes.map((p) => ({ value: p.n, unit: UNIDADE_DO[p.un] }))),
  ).map((p) => ({ n: p.value, un: UNIDADES.find((u) => UNIDADE_DO[u.un] === p.unit)!.un }));
  return { partes, completo: fs.length > 0 && fs.every((f) => f.completo) };
}
/** "2 h 30 min", "1 dia 2 h"; vazio sem estimativa. */
export const rotuloTempoDe = (t: Pick<Tarefa, 'tempo' | 'filhos'>) =>
  tempoDe(t).partes.map(rotuloTempo).join(' ');
/** Rápida: marcada à mão, ou tempo em minutos ou horas que some até o limite (15 min). Dias, semanas e meses
nunca são rápidos: não se convertem (1 dia pode ser de trabalho ou corrido). Ex.: 10 min → sim; 1 h → não; 1 dia → não.
A soma das subtarefas só vale com todas estimadas. */
export function ehRapida(t: Pick<Tarefa, 'tempo' | 'filhos' | 'rapida'>, limite = 15): boolean {
  if (t.rapida) return true;
  const { partes, completo } = tempoDe(t);
  return (
    completo &&
    partes.length > 0 &&
    partes.reduce((s, d) => s + (d.un === 'min' ? d.n : d.un === 'h' ? d.n * 60 : Infinity), 0) <=
      limite
  );
}
export type TipoNota = 'nota' | 'lembrete' | 'ideia' | 'duvida' | 'link';
export interface Nota {
  id: string;
  tipo: TipoNota;
  texto: string;
}

/** Todas as tarefas da árvore, cada uma depois das suas mães (`maes`: do primeiro nível até a mãe direta). */
export function percorrer(ts: Tarefa[], maes: Tarefa[] = []): { t: Tarefa; maes: Tarefa[] }[] {
  return ts.flatMap((t) => [{ t, maes }, ...percorrer(t.filhos ?? [], [...maes, t])]);
}
/** A mãe como a subtarefa a vê: o que ela não tem (prioridade, prazo, objetivo) vem da mãe dela. */
export const maeDe = (t: Tarefa, acima?: Tarefa): Tarefa =>
  acima
    ? {
        ...t,
        area: t.area || acima.area,
        prio: t.prio ?? acima.prio,
        prazo: t.prazo ?? acima.prazo,
        objetivo: t.objetivo ?? acima.objetivo,
      }
    : t;
/** A mãe direta de uma lista de mães, com o que herda das de cima. */
export const maeHerdada = (maes: Tarefa[]): Tarefa | undefined =>
  maes.reduce<Tarefa | undefined>((acima, t) => maeDe(t, acima), undefined);

/** As subtarefas na ordem em que aparecem: pela prioridade que vale e, nela, pelo lugar que se deu arrastando. `mae` já
com o que herda. */
export const filhosDe = (mae: Tarefa): Tarefa[] =>
  [...(mae.filhos ?? [])].sort(
    (a, b) =>
      (a.prio ?? mae.prio ?? 9) - (b.prio ?? mae.prio ?? 9) ||
      (a.ordem ?? Infinity) - (b.ordem ?? Infinity) ||
      0,
  );
/** Leva a subtarefa para junto de uma irmã de mesma prioridade (`vizinha`) ou, com um número, tantos lugares para baixo. */
export function moverIrma(
  ts: Tarefa[],
  id: string,
  para: { vizinha: string } | { passo: number },
): Tarefa[] {
  const x = percorrer(ts).find((y) => y.t.id === id);
  const mae = x && maeHerdada(x.maes);
  if (!x || !mae) return ts;
  const prio = (t: Tarefa) => t.prio ?? mae.prio;
  const grupo = filhosDe(mae).filter((t) => prio(t) === prio(x.t));
  const alvo =
    'passo' in para
      ? grupo.indexOf(x.t) + para.passo
      : grupo.findIndex((t) => t.id === para.vizinha);
  const novas = new Map(
    reposition(
      grupo.map((t) => ({ id: t.id, position: t.ordem ?? null })),
      id,
      alvo,
    ).map((p) => [p.id, p.position]),
  );
  if (!novas.size) return ts;
  const trocar = (t: Tarefa): Tarefa => ({
    ...t,
    ...(novas.has(t.id) && { ordem: novas.get(t.id) }),
    ...(t.filhos && { filhos: t.filhos.map(trocar) }),
  });
  return ts.map((t) => (t.id === x.maes[0]!.id ? trocar(t) : t));
}

/** Progresso derivado (regra do DOMAIN §5.2): folhas concluídas / folhas sem as canceladas. */
export function progDe(t: Tarefa): { feitas: number; total: number } | undefined {
  if (!t.filhos?.length) return undefined;
  const validos = leavesOf(t, (x) => x.filhos).filter((f) => f.status !== 'cancelled');
  return { feitas: validos.filter((f) => f.status === 'done').length, total: validos.length };
}

/** Status de uma tarefa com subtarefas, derivado delas (proposta; exemplos no DOMAIN §8):
todas canceladas → cancelled · todas as válidas concluídas → done · alguma fazendo → doing ·
alguma parada → paused · alguma concluída e o resto a fazer → doing · senão → todo. */
export function statusDe(t: Tarefa): Status {
  if (!t.filhos?.length) return t.status;
  const v = t.filhos.map(statusDe).filter((s) => s !== 'cancelled');
  if (!v.length) return 'cancelled';
  if (v.every((s) => s === 'done')) return 'done';
  if (v.includes('doing')) return 'doing';
  if (v.includes('paused')) return 'paused';
  if (v.includes('done')) return 'doing';
  return 'todo';
}

/** Áreas do usuário (ativas), vindas da API. Atribuídas por `definirAreas` antes de cada render que as usa
(binding vivo do módulo: quem importa `AREAS` vê a lista atual). */
/** Objetivos do mês entram na etapa 5 (ROADMAP): até lá filtro, coluna, chip e campo ficam ocultos. */
export const COM_OBJETIVOS = false;

export let AREAS: Area[] = [];
let TODAS: Area[] = [];

/** Áreas de exemplo, só para as prévias das Configurações (ids fora do formato UUID). */
export const AREAS_AMOSTRA: Area[] = [
  { id: 'amostra-pessoas', nome: 'Pessoas', cor: 'red', icone: 'heart' },
  { id: 'amostra-organizacao', nome: 'Organização', cor: 'orange', icone: 'gear' },
  { id: 'amostra-financas', nome: 'Finanças', cor: 'green', icone: 'globe' },
  { id: 'amostra-saude', nome: 'Saúde', cor: 'blue', icone: 'leaf' },
  { id: 'amostra-estudos', nome: 'Estudos', cor: 'purple', icone: 'book' },
  { id: 'amostra-projetos', nome: 'Projetos', cor: 'pink', icone: 'img' },
];

/** `ativas`: as que aparecem nas escolhas; `todas`: inclui arquivadas, para mostrar tarefas antigas. */
export function definirAreas(ativas: Area[], todas: Area[] = ativas) {
  AREAS = ativas;
  TODAS = todas;
}

/** Área pelo id (inclui arquivadas e as de amostra). */
export const areaPorId = (id: string | undefined): Area | undefined =>
  id ? (TODAS.find((a) => a.id === id) ?? AREAS_AMOSTRA.find((a) => a.id === id)) : undefined;

/** Tarefa sem área: tom cinza e ícone de etiqueta (a área é opcional). */
export const SEM_AREA: Area = { id: '', nome: 'Sem área', cor: 'gray', icone: 'tag' };
