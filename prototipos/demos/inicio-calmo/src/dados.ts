/* Dados de exemplo, os mesmos em todas as propostas. */
import { definirAreas, type Area, type Tarefa } from '../../src/tela/dados';
import { definirHoje } from '../../src/tela/visoes';
import type { Evento } from '../../src/tela/inicio/pecas';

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
  }),
  // Tarefas comuns: hoje é quarta, 16/12 (semana de 13 a 19).
  T('Escolher fornecedor das flores', 'pessoas', 0, { prazo: 0, plano: { dia: 0 } }),
  T('Mandar proposta para o cliente', 'carreira', 1, {
    prazo: 0,
    filhos: [
      T('Revisar os valores', 'carreira', null, { status: 'done', fechada: 1 }),
      T('Escrever o escopo', 'carreira', null, { tempo: { n: 30, un: 'min' } }),
      T('Enviar por e-mail', 'carreira', null, { tempo: { n: 5, un: 'min' } }),
    ],
  }),
  T('Revisar gastos fixos e cortar assinaturas', 'financas', 1, { prazo: -2, plano: { dia: 0 } }),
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
