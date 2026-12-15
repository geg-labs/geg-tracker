/* Conjunto único de dados: o mesmo em todas as variantes, para a diferença ser só de design. */
import type { NomeIcone } from '@geg-labs/core';

export type CorNotion = 'default' | 'gray' | 'brown' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'pink' | 'red';
export interface Area { id: string; nome: string; cor: CorNotion | string; icone: NomeIcone }
export type Status = 'todo' | 'doing' | 'paused' | 'done' | 'cancelled';
export type Prioridade = 0 | 1 | 2 | 3 | 4 | null;
/** Tarefa. `objetivo`: título do objetivo mensal a que pertence (os objetivos não entram na tabela).
`filhos`: subtarefas (um nível); o status da tarefa-mãe vem delas. */
export type Plano = { dia: number } | { semana: number };
export interface Tarefa {
  id: string; titulo: string; area: string; prio: Prioridade; status: Status; objetivo?: string; filhos?: Tarefa[];
  /** Dias a partir de hoje (negativo = atrasada). */ prazo?: number;
  rapida?: boolean; /** Estimativa, guardada como foi escrita (número + unidade), sem converter. */ tempo?: Duracao;
  /** Dias desde a criação (tempo de pendência, sempre derivado). */ criada?: number;
  /** Há quantos dias foi concluída ou cancelada. */ fechada?: number;
  /** Notas livres (description). */ descricao?: string;
  /** Planejamento: um dia (relativo a hoje) ou uma semana (0 = esta, 1 = próxima). Definir um limpa o outro. */ plano?: Plano;
  /** Data alvo (target_date), na tela "Ideal até": discreta, só no detalhe. Dias a partir de hoje. */ alvo?: number;
  /** Notas com modelo (proposta): cada bloco tem um tipo que muda o ícone e o tom. */ notas?: Nota[];
}
export type Unidade = 'min' | 'h' | 'd' | 'sem' | 'mes';
export interface Duracao { n: number; un: Unidade }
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
/** Rápida: marcada à mão, ou estimativa em minutos ou horas que some até o limite (15 min). Dias, semanas e meses
nunca são rápidos: não se convertem (1 dia pode ser de trabalho ou corrido). Ex.: 10 min → sim; 1 h → não; 1 dia → não. */
export function ehRapida(t: { rapida?: boolean; tempo?: Duracao }, limite = 15): boolean {
  if (t.rapida) return true;
  if (!t.tempo) return false;
  const min = t.tempo.un === 'min' ? t.tempo.n : t.tempo.un === 'h' ? t.tempo.n * 60 : Infinity;
  return min <= limite;
}
export type TipoNota = 'nota' | 'lembrete' | 'ideia' | 'duvida' | 'link';
export interface Nota { id: string; tipo: TipoNota; texto: string }

/** Progresso derivado (regra do DOMAIN): concluídas / total sem canceladas. */
export function progDe(t: Tarefa): { feitas: number; total: number } | undefined {
  if (!t.filhos?.length) return undefined;
  const validos = t.filhos.filter((f) => f.status !== 'cancelled');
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

export const AREAS: Area[] = [
  { id: 'pessoas', nome: 'Pessoas', cor: 'red', icone: 'heart' },
  { id: 'carreira', nome: 'Carreira', cor: 'yellow', icone: 'folder' },
  { id: 'organizacao', nome: 'Organização', cor: 'orange', icone: 'gear' },
  { id: 'financas', nome: 'Finanças', cor: 'green', icone: 'globe' },
  { id: 'saude', nome: 'Saúde', cor: 'blue', icone: 'leaf' },
  { id: 'estudos', nome: 'Estudos', cor: 'purple', icone: 'book' },
  { id: 'projetos', nome: 'Projetos', cor: 'pink', icone: 'img' },
];

/** Tarefa sem área: tom cinza e ícone de etiqueta (a área é opcional). */
export const SEM_AREA: Area = { id: '', nome: 'Sem área', cor: 'gray', icone: 'tag' };

let n = 0;
const T = (titulo: string, area: string, prio: Prioridade, status: Status, extra: { objetivo?: string; filhos?: Tarefa[] } = {}): Tarefa => ({ id: `t${++n}`, titulo, area, prio, status, ...extra });
const S = (titulo: string, area: string, status: Status) => T(titulo, area, null, status);
const CASAMENTO = 'Pedido de casamento em dezembro', FINANCAS = 'Fechar o mês das finanças no azul', CURSO = 'Lançar módulo 1 do curso';

/** Visualização de exemplo: só tarefas, ordenadas por prioridade (vazia por último). */
export const TAREFAS: Tarefa[] = [
  T('Planejar pedido de casamento', 'pessoas', 0, 'doing', { objetivo: CASAMENTO }),
  T('Escolher fornecedor das flores', 'pessoas', 0, 'todo', { objetivo: CASAMENTO }),
  T('Comprar aliança', 'pessoas', 0, 'done', { objetivo: CASAMENTO }),
  T('Revisar planilha de gastos fixos e cortar assinaturas que não uso mais', 'financas', 1, 'todo', { filhos: [
    S('Listar todas as assinaturas', 'financas', 'done'),
    S('Cancelar streaming duplicado', 'financas', 'done'),
    S('Renegociar plano de celular', 'financas', 'todo'),
    S('Revisar seguro do carro', 'financas', 'todo'),
    S('Cancelar academia antiga', 'financas', 'todo'),
  ] }),
  T('Aportar no tesouro', 'financas', 1, 'todo', { objetivo: FINANCAS }),
  T('Definir organização do futuro', 'pessoas', 1, 'paused'),
  T('Fazer vídeo para futura filha', 'pessoas', 1, 'todo'),
  T('Pensar sobre tópicos pra falar com pai', 'pessoas', 1, 'todo'),
  T('Atualizar currículo', 'carreira', 1, 'done'),
  T('Pesquisar sobre morar fora', 'pessoas', 2, 'todo'),
  T('Gravar aula 3 do curso', 'projetos', 2, 'todo', { objetivo: CURSO, filhos: [
    S('Escrever roteiro', 'projetos', 'done'),
    S('Gravar', 'projetos', 'todo'),
    S('Editar', 'projetos', 'todo'),
  ] }),
  T('Montar página de vendas', 'projetos', 2, 'todo', { objetivo: CURSO }),
  T('Conversar com gestor sobre plano de carreira', 'carreira', 2, 'todo'),
  T('Ensaiar o que vou falar', 'pessoas', 2, 'todo', { objetivo: CASAMENTO }),
  T('Organizar notion da transmissão', 'organizacao', 3, 'paused'),
  T('Agendar check-up anual', 'saude', 3, 'todo'),
  T('Ler capítulo 4 de Clean Architecture', 'estudos', 3, 'todo'),
  T('Organizar drive', 'organizacao', 3, 'cancelled'),
  T('Configurar pagamento', 'projetos', 3, 'todo', { objetivo: CURSO }),
  T('Preparar a mudança de quarto', 'pessoas', 3, 'todo', { filhos: [
    S('Separar roupas para doação', 'pessoas', 'paused'),
    S('Comprar caixas', 'pessoas', 'todo'),
  ] }),
  T('Limpar armazenamento do computador', 'organizacao', 4, 'todo'),
  T('Trocar senhas antigas', 'organizacao', null, 'todo'),
  T('Pagar fatura do cartão', 'financas', 1, 'done'),
  T('Marcar dentista', 'saude', 2, 'done'),
];

/** Prazo, rapidez, criação e conclusão de cada tarefa (dias relativos a hoje). */
const EXTRA: Record<string, Partial<Tarefa>> = {
  'Planejar pedido de casamento': { prazo: 10, criada: 30, plano: { semana: 0 }, alvo: 8, notas: [{ id: 'n-a', tipo: 'nota', texto: 'Definir local, horário e quem vai ajudar a organizar.' }, { id: 'n-b', tipo: 'lembrete', texto: 'Falar com a Ana sobre a reserva do restaurante até quinta.' }, { id: 'n-c', tipo: 'ideia', texto: 'Fazer no mirante, no fim da tarde.' }] },
  'Escolher fornecedor das flores': { prazo: 5, criada: 20 },
  'Comprar aliança': { criada: 40, fechada: 2 },
  'Revisar planilha de gastos fixos e cortar assinaturas que não uso mais': { prazo: -2, criada: 15, plano: { dia: 0 } },
  'Aportar no tesouro': { prazo: 0, rapida: true, tempo: { n: 10, un: 'min' }, criada: 3, plano: { dia: 0 } },
  'Definir organização do futuro': { criada: 60 },
  'Fazer vídeo para futura filha': { criada: 90, tempo: { n: 2, un: 'h' } },
  'Pensar sobre tópicos pra falar com pai': { tempo: { n: 15, un: 'min' }, criada: 12 },
  'Atualizar currículo': { criada: 25, fechada: 0 },
  'Pesquisar sobre morar fora': { criada: 120, tempo: { n: 2, un: 'sem' } },
  'Gravar aula 3 do curso': { prazo: 3, criada: 10, plano: { dia: 2 }, descricao: 'Aula sobre organização do ambiente. Gravar com a câmera nova.' },
  'Montar página de vendas': { prazo: 12, criada: 8, tempo: { n: 3, un: 'd' } },
  'Conversar com gestor sobre plano de carreira': { prazo: 6, criada: 14, plano: { semana: 1 } },
  'Ensaiar o que vou falar': { prazo: 9, criada: 5 },
  'Organizar notion da transmissão': { criada: 45 },
  'Agendar check-up anual': { prazo: -5, rapida: true, tempo: { n: 10, un: 'min' }, criada: 70 },
  'Ler capítulo 4 de Clean Architecture': { tempo: { n: 40, un: 'min' }, criada: 6 },
  'Organizar drive': { criada: 100, fechada: 4 },
  'Configurar pagamento': { prazo: 1, tempo: { n: 30, un: 'min' }, criada: 7 },
  'Preparar a mudança de quarto': { prazo: 20, criada: 16 },
  'Limpar armazenamento do computador': { rapida: true, tempo: { n: 15, un: 'min' }, criada: 33 },
  'Trocar senhas antigas': { tempo: { n: 25, un: 'min' }, criada: 50 },
  'Pagar fatura do cartão': { criada: 9, fechada: 1 },
  'Marcar dentista': { rapida: true, criada: 18, fechada: 6 },
  'Listar todas as assinaturas': { fechada: 3 },
  'Cancelar streaming duplicado': { rapida: true, fechada: 1 },
  'Escrever roteiro': { fechada: 5 },
  'Comprar caixas': { rapida: true, tempo: { n: 10, un: 'min' } },
};
for (const t of TAREFAS) {
  Object.assign(t, EXTRA[t.titulo]);
  for (const f of t.filhos ?? []) Object.assign(f, { criada: t.criada }, EXTRA[f.titulo]);
}
