/* Amostra da Revisão: objetivos dos meses fechados e as tarefas concluídas de julho a hoje, uma a uma. Todos os números, gráficos
e insights saem desta lista; no app, viriam das tarefas. A chave dos meses é a distância do atual (-1 é novembro). */
import { HOJE } from '../../src/tela/visoes';
import { diasDoMes } from './historico';

export const OBJETIVOS: Record<number, { titulo: string; area: string; v: number }[]> = {
  [-11]: [{ titulo: 'Definir as metas do ano', area: 'carreira', v: 1 }, { titulo: 'Exames de rotina', area: 'saude', v: 1 }],
  [-10]: [{ titulo: 'Voltar a caminhar', area: 'saude', v: 0.6 }, { titulo: 'Rever as assinaturas', area: 'financas', v: 1 }],
  [-9]: [{ titulo: 'Trocar a mesa da cozinha', area: 'casa', v: 1 }, { titulo: 'Declarar o imposto', area: 'financas', v: 0.5 }, { titulo: 'Correr 3 km', area: 'saude', v: 0.75 }],
  [-8]: [{ titulo: 'Declarar o imposto', area: 'financas', v: 1 }, { titulo: 'Correr 3 km', area: 'saude', v: 1 }, { titulo: 'Rever inglês básico', area: 'estudos', v: 0.4 }],
  [-7]: [{ titulo: 'Trocar os armários', area: 'casa', v: 1 }, { titulo: 'Aniversário da mãe', area: 'pessoas', v: 1 }, { titulo: 'Rever inglês básico', area: 'estudos', v: 0.8 }],
  [-6]: [{ titulo: 'Viagem de feriado', area: 'pessoas', v: 1 }, { titulo: 'Correr 5 km', area: 'saude', v: 0.6 }, { titulo: 'Conversar sobre a mudança de área', area: 'carreira', v: 0.5 }],
  [-5]: [{ titulo: 'Organizar o arquivo de fotos', area: 'casa', v: 0.4 }, { titulo: 'Correr 5 km', area: 'saude', v: 1 }, { titulo: 'Curso de planilhas', area: 'carreira', v: 0.35 }],
  [-4]: [{ titulo: 'Curso de planilhas', area: 'carreira', v: 1 }, { titulo: 'Guardar para a viagem', area: 'financas', v: 0.7 }, { titulo: 'Visitar os avós', area: 'pessoas', v: 1 }, { titulo: 'Ler um romance', area: 'estudos', v: 0.5 }],
  [-3]: [{ titulo: 'Guardar para a viagem', area: 'financas', v: 1 }, { titulo: 'Pintar o quarto', area: 'casa', v: 0.25 }, { titulo: 'Correr 8 km', area: 'saude', v: 0.8 }, { titulo: 'Atualizar o portfólio', area: 'carreira', v: 0.6 }],
  [-2]: [{ titulo: 'Atualizar o portfólio', area: 'carreira', v: 1 }, { titulo: 'Pintar o quarto', area: 'casa', v: 1 }, { titulo: 'Inglês: começar as aulas', area: 'estudos', v: 0.75 }, { titulo: 'Check-up', area: 'saude', v: 1 }, { titulo: 'Quitar o cartão', area: 'financas', v: 0.6 }],
  [-1]: [{ titulo: 'Quitar o cartão', area: 'financas', v: 1 }, { titulo: 'Inglês: conversar 5 vezes', area: 'estudos', v: 1 }, { titulo: 'Correr 45 km', area: 'saude', v: 0.7 }, { titulo: 'Jantar em família toda semana', area: 'pessoas', v: 1 }, { titulo: 'Arrumar a despensa', area: 'casa', v: 0.3 }],
};

export interface Feita { area: string; mes: number; dia: number; dow: number; /** Dias entre criar e concluir. */ espera: number; horas: number; /** Prazo obrigatório cumprido; `null` se não tinha. */ prazo: boolean | null; /** Data alvo cumprida; é estimativa, por isso não se soma ao prazo. */ alvo: boolean | null }
const QUANTAS: Record<number, number> = { [-11]: 18, [-10]: 22, [-9]: 27, [-8]: 21, [-7]: 33, [-6]: 29, [-5]: 31, [-4]: 38, [-3]: 29, [-2]: 44, [-1]: 47, 0: 26 };
const PESO: Record<string, (m: number) => number> = { carreira: () => 0.3, estudos: (m) => Math.max(0.08, 0.24 + m * 0.03), saude: () => 0.14, casa: () => 0.18, pessoas: () => 0.13, financas: () => 0.09 };
const ESPERA: Record<string, number> = { casa: 12, carreira: 4, estudos: 3, saude: 6, pessoas: 5, financas: 7 };
const HORAS: Record<string, number> = { casa: 1.1, carreira: 1.6, estudos: 1.7, saude: 0.9, pessoas: 1, financas: 0.6 };
const SEMANA = [0.45, 1.1, 1.35, 1, 1, 0.7, 0.5];
function sorteio(s: number) { return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; }; }
function escolher<T>(r: number, xs: [T, number][]): T { let x = r * xs.reduce((s, [, p]) => s + p, 0); for (const [v, p] of xs) if ((x -= p) <= 0) return v; return xs.at(-1)![0]; }
const diaDaSemana = (mes: number, dia: number) => new Date(HOJE.getFullYear(), HOJE.getMonth() + mes, dia).getDay();
function sortear(meses: number[], semente: number): Feita[] {
  const r = sorteio(semente);
  return meses.flatMap((mes) => {
    const dias = Array.from({ length: diasDoMes(mes).dia }, (_, k): [number, number] => [k + 1, SEMANA[diaDaSemana(mes, k + 1)]!]);
    return Array.from({ length: QUANTAS[mes]! }, (): Feita => {
      const area = escolher(r(), Object.entries(PESO).map(([a, p]): [string, number] => [a, p(mes)])), dia = escolher(r(), dias);
      const prazo = r() < 0.27 ? r() < 0.88 : null, alvo = r() < 0.5 ? r() < 0.62 + mes * 0.03 : null;
      return { area, mes, dia, dow: diaDaSemana(mes, dia), prazo, alvo, espera: Math.round(ESPERA[area]! * (0.4 + 1.2 * r()) * (prazo == null ? 1.15 : 0.55) * (1 - mes * 0.06)), horas: Math.max(0.25, Math.round(HORAS[area]! * (0.4 + 1.2 * r()) * 4) / 4) };
    });
  });
}
let guardada: Feita[] | null = null, doAno: Feita[] | null = null;
export const feitas = () => (guardada ??= sortear([-5, -4, -3, -2, -1, 0], 16));
/** O ano inteiro, de janeiro a hoje. */
export const feitasAno = () => (doAno ??= [...sortear([-11, -10, -9, -8, -7, -6], 5), ...feitas()]);
