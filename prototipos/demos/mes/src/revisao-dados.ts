/* Amostra dos meses anteriores para a Revisão. A chave é a distância do mês atual (-1 é novembro). Dezembro usa os objetivos
e hábitos da demonstração. */
export const OBJETIVOS: Record<number, { titulo: string; area: string; v: number }[]> = {
  [-5]: [{ titulo: 'Organizar o arquivo de fotos', area: 'casa', v: 0.4 }, { titulo: 'Correr 5 km', area: 'saude', v: 1 }, { titulo: 'Curso de planilhas', area: 'carreira', v: 0.35 }],
  [-4]: [{ titulo: 'Curso de planilhas', area: 'carreira', v: 1 }, { titulo: 'Guardar para a viagem', area: 'financas', v: 0.7 }, { titulo: 'Visitar os avós', area: 'pessoas', v: 1 }, { titulo: 'Ler um romance', area: 'estudos', v: 0.5 }],
  [-3]: [{ titulo: 'Guardar para a viagem', area: 'financas', v: 1 }, { titulo: 'Pintar o quarto', area: 'casa', v: 0.25 }, { titulo: 'Correr 8 km', area: 'saude', v: 0.8 }, { titulo: 'Atualizar o portfólio', area: 'carreira', v: 0.6 }],
  [-2]: [{ titulo: 'Atualizar o portfólio', area: 'carreira', v: 1 }, { titulo: 'Pintar o quarto', area: 'casa', v: 1 }, { titulo: 'Inglês: começar as aulas', area: 'estudos', v: 0.75 }, { titulo: 'Check-up', area: 'saude', v: 1 }, { titulo: 'Quitar o cartão', area: 'financas', v: 0.6 }],
  [-1]: [{ titulo: 'Quitar o cartão', area: 'financas', v: 1 }, { titulo: 'Inglês: conversar 5 vezes', area: 'estudos', v: 1 }, { titulo: 'Correr 45 km', area: 'saude', v: 0.7 }, { titulo: 'Jantar em família toda semana', area: 'pessoas', v: 1 }, { titulo: 'Arrumar a despensa', area: 'casa', v: 0.3 }],
};
type Conta = [cumpridos: number, total: number];
/** Prazo é obrigatório; data alvo é uma estimativa. Por isso não se somam. */
export const TAREFAS: Record<number, { feitas: number; prazo: Conta; alvo: Conta; /** Concluídas em cada dia da semana, de domingo a sábado. */ semana: number[]; /** Dias, em média, entre criar e concluir. */ espera: number; canceladas: number }> = {
  [-5]: { feitas: 31, prazo: [6, 8], alvo: [7, 16], semana: [2, 6, 7, 5, 5, 4, 2], espera: 9, canceladas: 2 },
  [-4]: { feitas: 38, prazo: [9, 10], alvo: [10, 19], semana: [3, 8, 8, 6, 6, 5, 2], espera: 8, canceladas: 1 },
  [-3]: { feitas: 29, prazo: [5, 7], alvo: [8, 17], semana: [1, 6, 6, 5, 5, 4, 2], espera: 9, canceladas: 4 },
  [-2]: { feitas: 44, prazo: [11, 12], alvo: [15, 23], semana: [3, 9, 9, 8, 7, 5, 3], espera: 6, canceladas: 2 },
  [-1]: { feitas: 47, prazo: [10, 10], alvo: [18, 25], semana: [4, 9, 10, 8, 8, 5, 3], espera: 5, canceladas: 3 },
  0: { feitas: 26, prazo: [7, 8], alvo: [9, 13], semana: [2, 5, 6, 4, 4, 3, 2], espera: 5, canceladas: 1 },
};
/** Horas por área: a soma da duração das tarefas concluídas. */
export const TEMPO: Record<number, Record<string, number>> = {
  [-5]: { carreira: 22, estudos: 6, saude: 9, casa: 11, pessoas: 5, financas: 2 }, [-4]: { carreira: 28, estudos: 8, saude: 10, casa: 6, pessoas: 9, financas: 3 }, [-3]: { carreira: 25, estudos: 7, saude: 11, casa: 9, pessoas: 4, financas: 4 },
  [-2]: { carreira: 24, estudos: 12, saude: 9, casa: 16, pessoas: 6, financas: 3 }, [-1]: { carreira: 21, estudos: 17, saude: 11, casa: 7, pessoas: 10, financas: 4 }, 0: { carreira: 9, estudos: 11, saude: 7, casa: 8, pessoas: 5, financas: 2 },
};
