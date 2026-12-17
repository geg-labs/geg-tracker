/* Dados de exemplo do Mês, enquanto os objetivos não estão na API (etapa 5). Usados pela demonstração e pela
tela provisória do app (marcada como exemplo). As áreas são as da demonstração; no app, sem elas, aparecem como
"Sem área". */
import type { ItemObjetivo, Objetivo } from './ritmo';

let n = 0;
const I = (
  titulo: string,
  tipo: ItemObjetivo['tipo'],
  feito: number,
  compromisso = 1,
  unidade?: string,
): ItemObjetivo => ({
  id: `i${++n}`,
  titulo,
  tipo,
  feito,
  compromisso,
  unidade,
});

// Hoje: quarta, 16/12/2026 (dia 16 de 31).
export const OBJETIVOS_EXEMPLO: Objetivo[] = [
  {
    id: 'o1',
    titulo: 'Desenvolver conversação em inglês',
    motivacao: 'Quero conduzir uma reunião em inglês sem travar.',
    area: 'estudos',
    prio: 1,
    anual: 'Inglês fluente',
    itens: [
      I('Encontrar parceiro de conversação', 'tarefa', 1),
      I('Aulas com professor', 'quantidade', 6, 10, 'aulas'),
      I('Praticar 15 minutos', 'habito', 9, 20, 'dias'),
    ],
  },
  {
    id: 'o2',
    titulo: 'Montar a reserva de emergência',
    motivacao: 'Dormir tranquilo se algo der errado.',
    area: 'financas',
    prio: 0,
    anual: 'Finanças em ordem',
    itens: [
      I('Guardar', 'quantidade', 1800, 3000, 'reais'),
      I('Cortar assinaturas', 'tarefa', 2, 4),
    ],
  },
  {
    id: 'o3',
    titulo: 'Correr 10 km',
    motivacao: 'Fechar o ano com a prova da virada.',
    area: 'saude',
    prio: 2,
    continua: 'Correr 5 km sem parar',
    itens: [I('Treinos', 'habito', 4, 12, 'dias'), I('Quilômetros', 'quantidade', 32, 60, 'km')],
  },
  {
    id: 'o4',
    titulo: 'Casa pronta para as festas',
    area: 'casa',
    prio: 3,
    itens: [
      I('Montar estante do escritório', 'tarefa', 0),
      I('Doar roupas que não uso', 'tarefa', 1),
      I('Comprar enfeites', 'tarefa', 0),
    ],
  },
  {
    id: 'o5',
    titulo: 'Mais presença com a família',
    motivacao: 'Estar inteiro nos jantares, não no celular.',
    area: 'pessoas',
    prio: 2,
    itens: [
      I('Jantar sem celular', 'habito', 10, 14, 'dias'),
      I('Escolher fornecedor das flores', 'tarefa', 0),
    ],
  },
  {
    id: 'o6',
    titulo: 'Ler dois livros',
    area: 'estudos',
    prio: 3,
    anual: 'Ler 20 livros',
    itens: [I('Livros terminados', 'quantidade', 2, 2, 'livros')],
  },
];

export const PROXIMO_EXEMPLO: Objetivo[] = [
  {
    id: 'p1',
    titulo: 'Conversação em inglês: nível 2',
    area: 'estudos',
    prio: 1,
    continua: 'Desenvolver conversação em inglês',
    itens: [
      I('Aulas com professor', 'quantidade', 0, 8, 'aulas'),
      I('Praticar 15 minutos', 'habito', 0, 20, 'dias'),
    ],
  },
  {
    id: 'p2',
    titulo: 'Declarar o imposto de renda',
    area: 'financas',
    prio: 1,
    anual: 'Finanças em ordem',
    itens: [I('Juntar informes', 'tarefa', 0), I('Enviar declaração', 'tarefa', 0)],
  },
  {
    id: 'p3',
    titulo: 'Planejar a viagem de julho',
    area: 'pessoas',
    prio: null,
    itens: [I('Escolher destino', 'tarefa', 0)],
  },
];
