/* Dados de exemplo, os mesmos em todas as propostas. */
import { definirAreas, type Area, type Tarefa } from '../../src/tela/dados';
import { definirHoje } from '../../src/tela/visoes';
import { achatar } from '../../src/tela/inicio/grupos';
import { itensDoDia, type Evento } from '../../src/tela/inicio/pecas';
import { OBJETIVOS_EXEMPLO } from '../../src/tela/mes/exemplo';
import { expandir } from '../../src/tela/repeticao';

const HOJE = '2026-12-16';
definirHoje(HOJE, 0);

const AREAS: Area[] = [
  { id: 'pessoas', nome: 'Pessoas', cor: 'red', icone: 'heart' },
  { id: 'carreira', nome: 'Carreira', cor: 'yellow', icone: 'folder' },
  { id: 'casa', nome: 'Casa', cor: 'orange', icone: 'flask' },
  { id: 'financas', nome: 'Finanças', cor: 'green', icone: 'globe' },
  { id: 'saude', nome: 'Saúde', cor: 'blue', icone: 'leaf' },
  { id: 'estudos', nome: 'Estudos', cor: 'purple', icone: 'book' },
];
definirAreas(AREAS);

let n = 0;
const T = (titulo: string, area: string, prio: Tarefa['prio'], extra: Partial<Tarefa> = {}): Tarefa => ({
  id: `t${++n}`,
  titulo,
  area,
  prio,
  status: 'todo',
  criada: 5,
  ...extra,
});
const feita = (day: string, completedDay = day) => ({ day, status: 'done' as const, completedDay });

export const CHEIO: Tarefa[] = [
  // Séries (o estado guarda a série; a tela mostra uma linha por vez pendente).
  T('Pagar aluguel {Mês}', 'financas', 0, {
    repete: { mode: 'calendar', freq: 'month', interval: 1, monthDay: 5, dateRole: 'deadline', start: '2026-10-05', until: null },
    registros: [feita('2026-10-05', '2026-10-04')],
    tempo: { n: 10, un: 'min' },
  }),
  T('Tomar vitamina D', 'saude', 2, {
    repete: { mode: 'calendar', freq: 'day', interval: 1, dateRole: 'planned', start: '2026-12-10', until: null },
    registros: ['10', '11', '12', '13', '14', '15'].map((d) => feita(`2026-12-${d}`)),
    rapida: true,
  }),
  T('Regar plantas', 'casa', 3, {
    repete: { mode: 'calendar', freq: 'week', interval: 1, weekdays: [1, 4], dateRole: 'planned', start: '2026-11-30', until: null },
    registros: [
      feita('2026-11-30'),
      feita('2026-12-03'),
      feita('2026-12-07', '2026-12-08'),
      feita('2026-12-10'),
      { day: '2026-12-14', status: 'skipped', completedDay: null },
    ],
  }),
  T('Trocar escova de dentes', 'saude', 4, {
    repete: { mode: 'after_done', freq: 'month', interval: 3, dateRole: 'deadline', start: '2026-09-10', until: null },
    registros: [feita('2026-09-10', '2026-09-20')],
  }),
  T('Revisão semanal', 'carreira', 1, {
    repete: { mode: 'calendar', freq: 'week', interval: 1, weekdays: [5], dateRole: 'deadline', start: '2026-12-04', until: null },
    registros: [feita('2026-12-04'), feita('2026-12-11', '2026-12-12')],
  }),
  T('Sessão de fisioterapia', 'saude', 1, {
    repete: { mode: 'calendar', freq: 'week', interval: 1, weekdays: [3], dateRole: 'planned', start: '2026-12-09', until: null, count: 3 },
    registros: [feita('2026-12-09')],
    tempo: { n: 1, un: 'h' },
  }),
  // Tarefas comuns: hoje é quarta, 16/12 (semana de 13 a 19).
  T('Escolher fornecedor das flores', 'pessoas', 0, { prazo: 0, plano: { dia: 0 }, tempo: { n: 30, un: 'min' } }),
  T('Mandar proposta para o cliente', 'carreira', 1, {
    prazo: 0,
    filhos: [
      T('Revisar os valores', 'carreira', null, { status: 'done', fechada: 1 }),
      T('Escrever o escopo', 'carreira', null, { tempo: { n: 30, un: 'min' } }),
      T('Enviar por e-mail', 'carreira', null, { tempo: { n: 5, un: 'min' } }),
    ],
  }),
  T('Revisar gastos fixos e cortar assinaturas', 'financas', 1, { prazo: -2, plano: { dia: 0 }, tempo: { n: 30, un: 'min' } }),
  T('Enviar nota fiscal de novembro', 'financas', 2, { prazo: -1 }),
  T('Revisar PR do módulo de pagamentos', 'carreira', 2, { plano: { dia: 0 }, tempo: { n: 40, un: 'min' } }),
  T('Reservar restaurante do aniversário', 'pessoas', 3, { plano: { dia: 0 }, status: 'done', fechada: 0 }),
  T('Ligar para a vó', 'pessoas', null, { plano: { dia: 0 } }),
  T('Conversar com gestor sobre plano de carreira', 'carreira', 2, { prazo: 2 }),
  T('Renovar seguro do carro', 'financas', 1, { prazo: 3, plano: { dia: 1 } }),
  T('Entregar relatório trimestral', 'carreira', 0, { prazo: 6 }),
  T('Comprar presente do amigo secreto', 'pessoas', 2, { prazo: 5, plano: { semana: 0 } }),
  T('Organizar fotos da viagem', 'casa', 4, { plano: { dia: -1 } }),
  T('Responder e-mail do condomínio', 'casa', 3, { plano: { dia: -2 } }),
  T('Agendar check-up anual', 'saude', 3, { plano: { semana: 0 }, criada: 20, tempo: { n: 10, un: 'min' } }),
  T('Atualizar portfólio', 'carreira', 1, { plano: { semana: 0 }, criada: 45 }),
  T('Ler capítulo 4 de Clean Architecture', 'estudos', 3, { plano: { dia: 2 }, tempo: { n: 40, un: 'min' } }),
  T('Montar estante do escritório', 'casa', 2, { plano: { dia: 3 } }),
  T('Treino de corrida longa', 'saude', 2, { plano: { dia: -3 }, status: 'done', fechada: 3 }),
  T('Pesquisar curso de inglês', 'estudos', 2, { criada: 30, alvo: 2, tempo: { n: 30, un: 'min' } }),
  T('Gravar o curso em vídeo', 'carreira', 2, { criada: 12, tempo: { n: 6, un: 'h' } }),
  T('Digitalizar os documentos', 'financas', 3, { criada: 25, tempo: { n: 2, un: 'h' } }),
  T('Renovar o passaporte', 'pessoas', 1, { prazo: 9 }),
  T('Pagar a segunda parcela do curso', 'estudos', 2, { prazo: 14 }),
  T('Limpar armazenamento do computador', 'casa', 4, { criada: 60, tempo: { n: 45, un: 'min' } }),
  T('Trocar lâmpada da varanda', 'casa', 3, { criada: 10, rapida: true }),
  T('Atualizar currículo', 'carreira', 1, { status: 'done', fechada: 1 }),
];


/** Dia leve: três coisas para hoje, nenhum atraso. */
export const LEVE: Tarefa[] = CHEIO.filter(
  (t) =>
    !t.repete &&
    !(t.prazo != null && t.prazo < 2 && t.titulo !== 'Escolher fornecedor das flores') &&
    !(t.plano && 'dia' in t.plano && t.plano.dia < 0),
);
export const AGENDA: Evento[] = [
  { id: 'e1', titulo: 'Aniversário da Ana', dia: 0 },
  { id: 'e4', titulo: 'Plantão da equipe', dia: 0 },
  { id: 'e2', titulo: 'Feira de Natal', dia: 2 },
  { id: 'e3', titulo: 'Feira de Natal', dia: 3 },
  { id: 'e5', titulo: 'Natal', dia: 9 },
  { id: 'e6', titulo: 'Aniversário do Beto', dia: 12 },
  { id: 'e7', titulo: 'Ano-novo', dia: 16 },
  { id: 'e8', titulo: 'Férias da equipe', dia: 19 },
  { id: 'e9', titulo: 'Férias da equipe', dia: 20 },
];
export interface Habito {
  id: string;
  nome: string;
  /** Últimos seis dias, do mais antigo a ontem. */
  dias: boolean[];
}
const H = (id: string, nome: string, dias: string): Habito => ({ id, nome, dias: [...dias].map((x) => x === '1') });
export const HABITOS: Habito[] = [
  H('h1', 'Beber 2 L de água', '110111'),
  H('h2', 'Alongar', '101101'),
  H('h3', 'Ler 20 páginas', '011110'),
  H('h4', 'Dormir antes das 23h', '000110'),
];

/* ------------------------------------------------------------------ momentos do dia */
export type Cena = 'cheio' | 'combinado' | 'meio' | 'atrasos' | 'feito' | 'leve' | 'nada';
export interface Montada {
  tarefas: Tarefa[];
  /** Hábitos e itens de objetivo já marcados hoje. */
  feitos: string[];
  /** Dia dado a uma vez de série ou a um item de objetivo (o app ainda não guarda isso). */
  planos: Record<string, Tarefa['plano']>;
}
const comDia = (ts: Tarefa[], dias: Record<string, number>) =>
  ts.map((t) => (t.titulo in dias ? { ...t, plano: { dia: dias[t.titulo]! } } : t));
/** Conclui hoje as linhas escolhidas (nas séries, registra a vez). */
function concluidas(ts: Tarefa[], escolhe: (t: Tarefa) => boolean): Tarefa[] {
  const ids = new Set(expandir(ts).filter((t) => t.status !== 'done' && escolhe(t)).map((t) => t.id));
  return ts.map((t) => {
    const vezes = [...ids].filter((id) => id.startsWith(`${t.id}@`)).map((id) => id.split('@')[1]!);
    if (vezes.length) return { ...t, registros: [...(t.registros ?? []), ...vezes.map((d) => feita(d, HOJE))] };
    if (!ids.has(t.id)) return t;
    const fim = { status: 'done' as const, fechada: 0 };
    return { ...t, ...fim, filhos: t.filhos?.map((f) => (f.status === 'done' ? f : { ...f, ...fim })) };
  });
}
const ATRASADAS: Tarefa[] = [
  T('Declarar o imposto do MEI', 'financas', 0, { prazo: -6, tempo: { n: 45, un: 'min' } }),
  T('Devolver o livro da biblioteca', 'estudos', 3, { prazo: -5, rapida: true }),
  T('Confirmar presença no casamento', 'pessoas', 1, { prazo: -4, rapida: true }),
  T('Enviar o relatório de horas', 'carreira', 1, { prazo: -3, tempo: { n: 30, un: 'min' } }),
  T('Marcar o dentista', 'saude', 2, { prazo: -3, rapida: true }),
  T('Trocar o filtro de água', 'casa', 3, { plano: { dia: -4 } }),
  T('Escrever o resumo do curso', 'estudos', 2, { plano: { dia: -4 }, tempo: { n: 1, un: 'h' } }),
  T('Comprar ração', 'casa', 1, { plano: { dia: -3 } }),
  T('Separar roupas para doar', 'casa', 4, { plano: { dia: -3 }, tempo: { n: 40, un: 'min' } }),
];
export function montarCena(c: Cena): Montada {
  if (c === 'nada') return { tarefas: [], feitos: [], planos: {} };
  if (c === 'leve') return { tarefas: LEVE, feitos: [], planos: {} };
  if (c === 'cheio') return { tarefas: CHEIO, feitos: ['h1'], planos: {} };
  if (c === 'atrasos') return { tarefas: [...CHEIO, ...ATRASADAS], feitos: [], planos: {} };
  const tarefas = comDia(CHEIO, {
    'Mandar proposta para o cliente': 0, 'Enviar nota fiscal de novembro': 0, 'Organizar fotos da viagem': 4, 'Responder e-mail do condomínio': 1 });
  const planos: Montada['planos'] = {};
  for (const t of expandir(tarefas)) if (t.vez && t.prazo != null && t.prazo < 0) planos[t.id] = { dia: 0 };
  const objs = itensDoDia(OBJETIVOS_EXEMPLO).map(({ i }) => i.id);
  objs.forEach((id, k) => (planos[id] = { dia: k === 0 ? 0 : 1 }));
  if (c === 'combinado') return { tarefas, feitos: ['h1'], planos };
  if (c === 'meio') return { tarefas: concluidas(tarefas.map((t) => (/^Revisar PR/.test(t.titulo) ? { ...t, status: 'doing' as const } : t)), (t) => t.id in planos || /vitamina|nota fiscal/.test(t.titulo)), feitos: ['h1', 'h2'], planos };
  const deHoje = new Set(achatar(expandir(tarefas)).filter(({ t }) => t.id in planos || t.prazo === 0 || (t.plano && 'dia' in t.plano && t.plano.dia === 0)).map(({ t }) => t.id));
  return { tarefas: concluidas(tarefas, (t) => deHoje.has(t.id)), feitos: ['h1', 'h2', 'h3', objs[0]!], planos };
}
