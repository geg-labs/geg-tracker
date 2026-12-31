/* Os dados de exemplo desta demonstração: dezembro de 2026, o rascunho de janeiro, os meses fechados e os anos anteriores.
No app, tudo isto sai dos registros da conta (apps/web/src/dados/plano.ts). */
import { diasDoMes, type Adiada, type Criada, type Fonte, type NoPlano, type Segue } from '../../src/tela/mes/historico';
import { comLog, metaDia, porPrio, type Item, type Obj, type Registro } from '../../src/tela/mes/dados';
import type { Plano } from '../../src/tela/mes/agenda';
import type { Anos, ObjAno } from '../../src/tela/mes/anual';
import type { Notas } from '../../src/tela/mes/impacto';
import type { ItemObjetivo, Objetivo } from '../../src/tela/mes/ritmo';
import { OBJETIVOS_EXEMPLO, PROXIMO_EXEMPLO } from './exemplo';
import { feitasAno, OBJETIVOS } from './revisao-dados';

let n = 0;
const novo = () => `amostra${++n}`;
const base = (o: Partial<ObjAno> & { titulo: string; area: string }): ObjAno => ({ id: novo(), como: 'numero', meta: 0, un: '', meses: [], passos: [], ...o });
const passo = (titulo: string, mes: number | null = null) => ({ id: novo(), titulo, mes });
export const ANOS: Anos = [[
  base({ titulo: 'Ler 12 livros', area: 'estudos', meta: 12, un: 'livros', meses: [1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1], motivo: 'Voltar a ter um livro sempre por perto.' }),
  base({ titulo: 'Guardar 12 mil reais', area: 'financas', meta: 12000, un: 'reais', meses: [0, 500, 0, 800, 900, 700, 1000, 1100, 1500, 900, 1200], motivo: 'Ter seis meses de contas pagos.' }),
  base({ titulo: 'Correr 400 km', area: 'saude', meta: 400, un: 'km', meses: [0, 0, 20, 28, 35, 30, 38, 45, 40, 44, 31], motivo: 'Chegar aos 10 km sem parar.' }),
  base({ titulo: 'Arrumar a casa toda', area: 'casa', como: 'passos', passos: [passo('Trocar a mesa da cozinha', 2), passo('Trocar os armários', 4), passo('Pintar o quarto', 9), passo('Iluminação da sala')] }),
  base({ titulo: 'Mudar de área na empresa', area: 'carreira', como: 'passos', passos: [passo('Terminar o curso de planilhas', 7), passo('Portfólio atualizado', 9), passo('Conversar com a liderança'), passo('Candidatura enviada')] }),
  base({ titulo: 'Conversar em inglês sem travar', area: 'estudos', como: 'direcao', motivo: 'Viajar e trabalhar sem depender de tradução.' }),
  base({ titulo: 'Estar mais com a família', area: 'pessoas', como: 'direcao', motivo: 'Ver quem eu gosto mais do que nas festas.' }),
], [
  base({ titulo: 'Ler 12 livros', area: 'estudos', meta: 12, un: 'livros' }),
  base({ titulo: 'Ter um ambiente organizado', area: 'casa', como: 'passos', passos: [passo('Rodízio de organização do quarto')] }),
]];

/** Os mensais de cada objetivo do ano. */
const MENSAIS: Record<string, string[]> = {
  'Ler 12 livros': ['Ler um romance', 'Ler dois livros'],
  'Guardar 12 mil reais': ['Guardar para a viagem', 'Quitar o cartão', 'Montar a reserva de emergência'],
  'Correr 400 km': ['Correr 3 km', 'Correr 5 km', 'Correr 8 km', 'Correr 45 km', 'Correr 10 km'],
  'Arrumar a casa toda': ['Trocar a mesa da cozinha', 'Trocar os armários', 'Pintar o quarto'],
  'Mudar de área na empresa': ['Conversar sobre a mudança de área', 'Curso de planilhas', 'Atualizar o portfólio'],
  'Conversar em inglês sem travar': ['Rever inglês básico', 'Inglês: começar as aulas', 'Inglês: conversar 5 vezes', 'Desenvolver conversação em inglês'],
  'Estar mais com a família': ['Aniversário da mãe', 'Viagem de feriado', 'Visitar os avós', 'Jantar em família toda semana', 'Mais presença com a família'],
};
const anualDe = (...titulos: (string | undefined)[]) => ANOS[0].find((a) => MENSAIS[a.titulo]?.some((t) => titulos.includes(t)))?.id;
const comAnual = (xs: Obj[]): Obj[] => xs.map((o) => ({ ...o, anual: anualDe(o.titulo, o.continua) }));

const um = (...ds: number[]): Registro[] => ds.map((d) => [d, 1]);
const MAIS: Record<string, Partial<Item>> = {
  'Praticar 15 minutos': { log: um(1, 2, 3, 5, 7, 8, 10, 12, 14), icone: 'conversa', pulos: [11], hist: [null, null, 8, 12, 15] },
  Treinos: { log: um(2, 5, 9, 13), icone: 'esporte', hist: [5, 7, 9, 8, 11, 10, 9, 11, 12, 10, 8] },
  'Jantar sem celular': { log: um(1, 2, 4, 5, 6, 8, 9, 11, 13, 15), icone: 'comida', hist: [null, 10, 12, 15, 18] },
  'Aulas com professor': { log: um(2, 4, 7, 9, 11, 14), icone: 'estudo', passo: 1 },
  Guardar: { log: [[1, 600], [5, 400], [10, 500], [15, 300]], icone: 'dinheiro' },
  Quilômetros: { log: [[2, 6], [5, 8], [9, 8], [13, 10]], icone: 'montanha', titulo: 'Correr 60 km' },
  'Livros terminados': { log: um(6, 15), icone: 'book', passo: 1 },
  'Encontrar parceiro de conversação': { log: um(3) },
  'Doar roupas que não uso': { log: um(12) },
  'Cortar assinaturas': { log: um(4, 9), subs: [{ titulo: 'Revista digital', status: 'done', dia: 4 }, { titulo: 'Streaming que ninguém usa', status: 'done', dia: 9 }, { titulo: 'Academia antiga', status: 'todo', dia: null }, { titulo: 'Seguro do celular velho', status: 'todo', dia: null }] },
};
const item = (i: ItemObjetivo): Item => ({ ...i, ...MAIS[i.titulo], log: i.feito ? (MAIS[i.titulo]?.log ?? []) : [] });
const obj = (o: Objetivo): Obj => ({ ...o, itens: o.itens.map(item) });
const AGUA: Item = { id: 'agua', titulo: 'Beber água', tipo: 'habito', icone: 'cafe', compromisso: 25, unidade: 'dias', feito: 0, log: [], porDia: { meta: 2, un: 'litros', passo: 0.25 }, hist: [null, null, null, 9, 8, 11, 12, 15, 14, 20, 23] };
const agua = () => comLog(AGUA, ([[1, 2], [2, 2], [3, 1.5], [4, 2], [5, 2], [6, 1], [7, 2], [8, 2.25], [9, 2], [10, 2], [11, 0.75], [12, 2], [13, 2], [14, 2], [15, 1.25], [16, 0.5]] as Registro[]));
export const DEZEMBRO = comAnual(porPrio(OBJETIVOS_EXEMPLO.map(obj)).map((o) => (o.id === 'o3' ? { ...o, itens: [...o.itens, agua()] } : o)));
/** Hábitos que não são de nenhum objetivo. */
const solto = (i: Partial<Item> & { titulo: string; compromisso: number; log: Registro[] }): Item => comLog({ id: `s-${i.titulo}`, tipo: 'habito', unidade: 'dias', feito: 0, ...i }, i.log);
export const SOLTOS: Item[] = [
  solto({ titulo: 'Escrever no diário', area: 'pessoas', icone: 'note', compromisso: 31, log: um(1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 13, 14, 15), pulos: [12], hist: [null, 6, 11, 9, 13, 12, 14, 18, 22, 25, 27] }),
  solto({ titulo: 'Ler', area: 'estudos', icone: 'book', compromisso: 200, unidade: 'páginas', livre: true, tipico: 18, porDia: { meta: 0, un: 'páginas', passo: 5 }, log: [[1, 10], [2, 30], [4, 12], [6, 25], [8, 5], [9, 20], [11, 15], [13, 25]], hist: [12, 9, 14, 10, 8, 6, 16, 14, 11, 9, 13] }),
  solto({ titulo: 'Cozinhar em casa', area: 'casa', icone: 'comida', compromisso: 13, log: um(1, 3, 6, 7, 10, 12, 13, 15), hist: [null, null, null, 9, 12] }),
  solto({ titulo: 'Tocar violão', area: 'casa', icone: 'music', compromisso: 0, unidade: 'minutos', livre: true, tipico: 30, porDia: { meta: 0, un: 'minutos', passo: 5 }, log: [[3, 20], [6, 45], [7, 15], [10, 30], [13, 60]], hist: [null, null, null, null, 7, 9, 6, 3, 8, 11, 9] }),
];
const baseDe = (t: string) => DEZEMBRO.flatMap((o) => o.itens).find((i) => i.titulo === t);
export const JANEIRO: Obj[] = comAnual(PROXIMO_EXEMPLO.map(obj)).map((o) => ({ ...o, continua: DEZEMBRO.find((x) => x.titulo === o.continua)?.id, leva: o.continua ? ('resto' as const) : undefined, itens: o.itens.map((i) => ({ ...i, base: baseDe(i.titulo) })) }));
/** O caso que abriu esta rodada: tarefas para priorizar depois e um item que ainda não tem número. */
const tarefa = (titulo: string, prio: Item['prio'] = null): Item => ({ id: novo(), titulo, tipo: 'tarefa', feito: 0, compromisso: 1, log: [], prio, status: 'todo' });
const livro = (titulo: string, compromisso = 0): Item => ({ id: novo(), titulo, tipo: 'quantidade', feito: 0, compromisso, unidade: 'páginas', log: [] });
JANEIRO.unshift(
  { id: novo(), titulo: 'Ler 12 livros: 2 livros', area: 'estudos', prio: 2, anual: ANOS[1]![0]!.id, itens: [tarefa('Escolher os livros', 3), livro('Livro 1'), livro('Livro 2', 280)] },
  { id: novo(), titulo: 'Estruturar rodízio de organização do quarto', area: 'casa', prio: null, anual: ANOS[1]![1]!.id, itens: [tarefa('Levantar o que pode entrar no rodízio'), tarefa('Definir o que entra no rodízio')] },
);
DEZEMBRO.push({ id: novo(), titulo: 'Organizar a leitura', area: 'estudos', prio: 3, itens: [tarefa('Separar os livros parados', 2), tarefa('Escolher o próximo'), livro('Terminar o romance')] });


/** Agenda de exemplo, feita no dia 10: dois treinos e uma corrida ficaram para trás. */
export const PLANO: Plano = Object.fromEntries(DEZEMBRO.flatMap((o) => o.itens).flatMap((i) => (i.titulo === 'Treinos' ? [[i.id, Object.fromEntries([11, 13, 15, 18, 20, 22, 25, 27, 29].map((d) => [d, 1]))]] : i.titulo === 'Correr 60 km' ? [[i.id, Object.fromEntries([13, 15, 20, 23, 27, 30].map((d) => [d, 7]))]] : [])));
export const NOTAS: Notas = {
  saude: [1, 1, 2, 2, 2, 2, 3, 2, 3, 3, 3, null], carreira: [2, 1, 1, 1, 1, 2, 2, 3, 3, 3, 2, null], estudos: [1, 1, 1, 2, 2, 1, 1, 3, 1, 2, 3, null],
  casa: [2, 1, 2, 1, 2, 3, 2, 1, 2, 3, 2, null], pessoas: [2, 2, 1, 2, 3, 3, 2, 3, 2, 2, 3, null], financas: [1, 2, 1, 2, 2, 2, 1, 2, 2, 3, 3, null],
};

const sorte = (s: string) => { let h = 7; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 2654435761) ^ (h >>> 13); return (h >>> 0) / 2 ** 32; };

function habito(i: Item, mes: number): Item | null {
  const n = i.hist?.at(mes);
  if (n == null) return null;
  const { dias } = diasDoMes(mes), m = metaDia(i);
  const ordem = Array.from({ length: dias }, (_, k) => k + 1).sort((a, b) => sorte(`${i.id}${mes}/${a}`) - sorte(`${i.id}${mes}/${b}`));
  if (i.livre) {
    const p = i.porDia!.passo ?? 1, log = ordem.slice(0, n).map((d): Registro => [d, Math.max(p, Math.round(((i.tipico ?? p) * (0.3 + 1.5 * sorte(`${i.id}${d}.${mes}`))) / p) * p)]);
    return { ...i, log, feito: log.reduce((s, [, q]) => s + q, 0) };
  }
  const log: Registro[] = ordem.slice(0, n).map((d) => [d, m]);
  if (i.porDia) log.push(...ordem.slice(n, n + 4).map((d): Registro => [d, m / 2]));
  return { ...i, log, feito: n, compromisso: Math.min(i.compromisso, dias), pulos: ordem.slice(-1) };
}
const objetivos = (mes: number) => { const { dias } = diasDoMes(mes); return OBJETIVOS[mes]!.map((o, n) => { const p = 0.7 + ((o.titulo.length + n) % 5) * 0.25, passos = 6 + (o.titulo.length % 6); return { ...o, anual: anualDe(o.titulo), ys: Array.from({ length: dias }, (_, k) => o.v * Math.floor(((k + 1) / dias) ** p * passos + 1e-9) / passos) }; }); };
/** Quanto o ano `a` foi do atual. Cada um cresce no seu passo; "dias até concluir" vai no sentido contrário. */
const parte = (m: string, id: string, a: number) => { const g = 0.06 + 0.2 * sorte(`${id}/${m}`), t = 0.9 + 0.2 * sorte(`${a}${id}${m}`); return m === 'espera' ? (1 - a * g) * t : Math.max(0.15, 1 + a * g) * t; };
/** Hábito criado em 2026 não tem anos anteriores. */
const havia = (id: string, a: number) => sorte(`desde${id}`) > (-a - 1) * 0.35;
/** Quem termina foi criado `espera` dias antes; mais as que ainda estão abertas e umas poucas canceladas. */
const doDia = (mes: number, dia: number, menos: number) => { const d = new Date(2026, 11 + mes, dia - menos); return { mes: (d.getFullYear() - 2026) * 12 + d.getMonth() - 11, dia: d.getDate() }; };
const criadas = (): Criada[] => [
  ...feitasAno().map((f) => ({ area: f.area, ...doDia(f.mes, f.dia, f.espera) })),
  ...Array.from({ length: 26 }, (_, k): Criada => ({ area: ['casa', 'carreira', 'estudos', 'pessoas'][k % 4]!, mes: -(k % 4), dia: 1 + ((k * 5) % 15), ...(k % 9 ? {} : { cancelada: { mes: -(k % 4), dia: 16 } }) })),
];
const FOI: [string, string, number[]][] = [['Trocar a resistência do chuveiro', 'casa', [3, 6, 10, 14]], ['Marcar o dentista', 'saude', [5, 9, 12]], ['Rever o contrato do seguro', 'financas', [4, 11]], ['Atualizar o currículo', 'carreira', [8, 15]], ['Devolver os livros', 'estudos', [7]], ['Escolher o presente da avó', 'pessoas', [13]]];
const adiadas = (): Adiada[] => [0, -1, -2].flatMap((mes) => FOI.slice(-mes).flatMap(([titulo, area, ds]) => ds.map((dia) => ({ id: titulo, titulo, area, aberta: true, mes, dia }))));
/** Umas sete por dia, e quatro saem; no fim de semana, menos. */
const planejadas = (): NoPlano[] => [0, -1, -2].flatMap((mes) => { const { dia, dias } = diasDoMes(mes); return Array.from({ length: mes ? dias : dia - 1 }, (_, k) => k + 1).flatMap((d) => { const w = new Date(2026, 11 + mes, d).getDay(), fds = !w || w === 6; return Array.from({ length: fds ? 3 : 6 + (d % 3) }, (_, k): NoPlano => ({ area: ['casa', 'carreira', 'estudos', 'pessoas', 'saude', 'financas'][(k + d) % 6]!, mes, dia: d, feita: sorte(`p${mes}/${d}/${k}`) < (fds ? 0.45 : 0.62 - 0.05 * Math.abs(w - 2)) })); }); });
/** Mesmo nome em meses seguidos. */
const seguem = (mes: number): Segue[] => (mes ? OBJETIVOS[mes]! : DEZEMBRO).flatMap((o) => { if (!mes) { const x = ({ 'Desenvolver conversação em inglês': 3, 'Montar a reserva de emergência': 2 } as Record<string, number>)[o.titulo]; return x ? [{ id: o.titulo, titulo: o.titulo, area: o.area, meses: x, desde: 1 - x }] : []; } let m = mes; while (OBJETIVOS[m - 1]?.some((y) => y.titulo === o.titulo)) m--; return m < mes ? [{ id: o.titulo, titulo: o.titulo, area: o.area, meses: mes - m + 1, desde: m }] : []; });
export const AMOSTRA: Fonte = { habito, objetivos, feitas: feitasAno, criadas, adiadas, planejadas, seguem,
  comPlano: (mes) => (mes > -3 ? [...FOI.slice(-mes).map(([id, area]) => ({ id, area })), ...Array.from({ length: 38 }, (_, k) => ({ id: `p${k}`, area: ['casa', 'carreira', 'estudos', 'pessoas', 'saude', 'financas'][k % 6]! }))] : []),
  anos: 3, parteDoAnoAnterior: (m, id, a, comTeto) => (comTeto && m !== 'objetivos' && !havia(id, a) ? null : parte(m, id, a)) };
