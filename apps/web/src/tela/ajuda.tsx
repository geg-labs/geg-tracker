/* Ajuda (Configurações gerais): um passo a passo curto por assunto, fechado até alguém precisar. Os nomes entre aspas são os que
aparecem no app: ao mudar um rótulo ou um gesto, mude aqui também. Os gestos seguem o aparelho. */
import { Linha } from './configuracoes';

interface Guia {
  titulo: string;
  resumo: string;
  passos: string[];
}
export function guias(celular: boolean): Guia[] {
  const editar = celular ? 'toque nos três pontos, em "Editar"' : 'toque em "Editar"';
  const gs = textos(celular, editar);
  // No computador, "toque" vira "clique".
  return celular
    ? gs
    : gs.map((g) => ({
        ...g,
        passos: g.passos.map((x) =>
          x.replace(/\bToque\b/g, 'Clique').replace(/\btoque\b/g, 'clique'),
        ),
      }));
}
const textos = (celular: boolean, editar: string): Guia[] => [
  {
    titulo: 'Começar a usar',
    resumo: 'Áreas, tarefas, hábitos e objetivos',
    passos: [
      'Logo acima, em Áreas, crie as partes da sua vida, como Saúde ou Trabalho. Toque no ícone para trocar o desenho e a cor.',
      'Em Tarefas, anote tudo o que você tem para fazer, sem se preocupar com datas.',
      'Em Hábitos, crie o que você quer repetir durante o mês.',
      'Em Objetivos, junte as tarefas e os hábitos que levam a um mesmo resultado.',
      'No dia a dia, basta abrir o Início.',
    ],
  },
  {
    titulo: 'Criar e organizar tarefas',
    resumo: 'Criar, datas, subtarefas, várias de uma vez',
    passos: [
      celular
        ? 'Em Tarefas, toque no botão de nova tarefa, escreva e confirme. O campo continua aberto para a próxima.'
        : 'Em Tarefas ou no Início, aperte N, escreva e aperte Enter. O campo continua aberto para a próxima.',
      'Toque na tarefa para abrir os detalhes: prioridade, datas, tempo, área, subtarefas e notas.',
      '"Planejada" é o dia em que você pretende fazer. "Prazo" é o dia em que ela vence. "Ideal até" é a data em que você gostaria de ter terminado.',
      celular
        ? 'Segure uma tarefa para adicionar subtarefa, duplicar, excluir ou selecionar várias.'
        : 'Clique com o botão direito em uma tarefa para adicionar subtarefa, duplicar ou excluir. Para mudar várias, use Ctrl (ou ⌘) e clique em cada uma.',
      'Uma tarefa com subtarefas fica concluída sozinha quando todas terminam.',
    ],
  },
  {
    titulo: 'Repetir uma tarefa',
    resumo: 'Contas, consultas, limpeza',
    passos: [
      'Abra a tarefa e toque em "Repetir".',
      'Escolha "Em datas fixas" para o que tem dia certo, como o aluguel todo dia 5.',
      'Escolha "Depois de feita" para o que conta a partir da última vez, como trocar a escova de dentes.',
      'Ajuste a frequência e toque em "Salvar". Ao concluir uma vez, a próxima aparece no dia dela.',
      'Se uma vez não aconteceu, use "Pular esta vez" em Início, na aba Replanejar.',
    ],
  },
  {
    titulo: 'Planejar o dia e a semana',
    resumo: 'Hoje, Semana, Replanejar, Tempo livre',
    passos: [
      '"Hoje" mostra o que você planejou para o dia e o que vence.',
      celular
        ? '"Semana" mostra as tarefas de cada dia.'
        : '"Semana" mostra as tarefas de cada dia. Arraste uma tarefa para mudar o dia dela.',
      '"Replanejar" junta o que ficou para trás. Escolha um novo dia para cada uma.',
      '"Tempo livre" sugere o que cabe no tempo que você tem agora. O + leva a tarefa para hoje.',
      '"Feitas" guarda o que você já concluiu hoje.',
    ],
  },
  {
    titulo: 'Acompanhar hábitos',
    resumo: 'Criar, marcar, pular',
    passos: [
      `Em Hábitos, ${editar} e depois em "Hábito".`,
      'Escolha como ele conta: "Sim ou não", "Meta por dia" (2 litros de água) ou "Só anotar" (páginas lidas).',
      'Diga quantos dias no mês você quer cumprir e, se quiser, a qual objetivo ele pertence.',
      'Toque no ícone do hábito para marcar hoje. Para corrigir outro dia, abra o hábito e toque no dia.',
      'Não deu por um bom motivo? No menu do hábito, "Pular hoje" mantém a sequência. A meta do mês continua a mesma.',
    ],
  },
  {
    titulo: 'Criar objetivos do mês',
    resumo: 'O que você quer alcançar',
    passos: [
      `Em Objetivos, ${editar} e depois em "Novo objetivo".`,
      'Escreva o que quer alcançar e adicione o que faz parte: tarefas, tarefas com progresso (correr 12 km) e hábitos.',
      'Abra o objetivo e toque no ícone de cada item para registrar o que fez.',
      'A porcentagem é a média dos itens. O traço na barra é onde você estaria hoje indo no mesmo passo o mês inteiro.',
    ],
  },
  {
    titulo: 'Agendar o que falta',
    resumo: 'A aba Análise de Objetivos',
    passos: [
      'Em Objetivos, abra "Análise".',
      'O gráfico mostra onde o mês termina se nada mudar.',
      'Toque nos dias em que pretende fazer cada item, ou use "Sugerir dias". A linha tracejada mostra onde você chega com essa agenda.',
      'Toque em "Salvar agenda" para os dias aparecerem em cada item.',
    ],
  },
  {
    titulo: 'Preparar o próximo mês',
    resumo: 'Rascunho e decisão',
    passos: [
      'Durante o mês, anote ideias em Objetivos, na aba "Mês seguinte".',
      'Perto da virada, nessa mesma aba, toque em "Decidir".',
      'Conte como foi o mês e diga o que acontece com cada objetivo: continuar o que falta, repetir igual ou encerrar.',
      'Acerte as metas e, se quiser, já agende os dias.',
    ],
  },
  {
    titulo: 'Planejar o ano',
    resumo: 'Objetivos anuais',
    passos: [
      'Em Objetivos, toque no nome do mês e escolha "Anual".',
      'Crie o objetivo e escolha como acompanhar: um número, passos ou só a direção.',
      'Ao editar um objetivo do mês, ligue-o ao do ano. O que você faz no mês passa a contar para ele.',
      '"Linha do tempo" mostra em que meses você trabalhou em cada um.',
    ],
  },
  {
    titulo: 'Entender a Revisão',
    resumo: 'Números, gráficos e comparações',
    passos: [
      'Escolha uma aba: Geral, Objetivos, Tarefas, Hábitos ou Áreas.',
      'Toque em um número para ver a evolução dele no gráfico.',
      'Na lista ao lado do gráfico ou embaixo dele, toque em um nome para ver só ele.',
      'O trecho pontilhado é onde o mês termina se você continuar assim.',
      'Para ver o ano, toque no nome do mês e escolha "Anual".',
    ],
  },
];

export function Ajuda({ celular }: { celular: boolean }) {
  return (
    <section className="cfg-grupo" aria-labelledby="cfg-ajuda">
      <h3 id="cfg-ajuda">Ajuda</h3>
      {guias(celular).map((g) => (
        <Linha key={g.titulo} titulo={g.titulo} resumo={g.resumo}>
          <ol className="cfg-passos">
            {g.passos.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
        </Linha>
      ))}
    </section>
  );
}
