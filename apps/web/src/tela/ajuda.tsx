/* Ajuda: página própria, aberta por um botão nas Configurações gerais. Perguntas agrupadas pela tela de que tratam; tocar em uma mostra a
resposta. Os nomes entre aspas são os que aparecem no app: ao mudar um rótulo ou um gesto, mude aqui também. */
import { NATIVO } from '../nativo/nativo';
import { ListaAtalhos } from './atalhos';
import { Cabecalho, Linha } from './configuracoes';

interface Pergunta {
  p: string;
  /** Um passo só vira frase; vários, lista numerada. */ r: string[];
}
interface Grupo {
  nome: string;
  perguntas: Pergunta[];
}
const textos = (celular: boolean): Grupo[] => [
  {
    nome: 'Primeiros passos',
    perguntas: [
      {
        p: 'Por onde eu começo?',
        r: [
          'Em Configurações, crie suas áreas, como Saúde ou Trabalho.',
          'Em Tarefas, anote tudo o que você tem para fazer, sem se preocupar com datas.',
          'Em Hábitos, crie o que você quer repetir durante o mês.',
          'Em Objetivos, junte as tarefas e os hábitos que levam a um mesmo resultado.',
          'No dia a dia, basta abrir o Início.',
        ],
      },
      {
        p: 'Tarefa, hábito ou objetivo?',
        r: [
          'Tarefa é algo que termina, como marcar o dentista. Hábito é algo que se repete e que você quer manter, como treinar. Objetivo é aonde você quer chegar no mês ou no ano, e junta tarefas e hábitos.',
        ],
      },
      {
        p: 'Como mudo o ícone e a cor de uma área?',
        r: [
          'Em Configurações, toque no ícone da área para trocar o desenho e a cor; dá para buscar, como "academia" ou "igreja". Para mudar o nome, toque nele e escreva.',
        ],
      },
    ],
  },
  {
    nome: 'Tarefas',
    perguntas: [
      {
        p: 'Como crio uma tarefa?',
        r: [
          celular
            ? 'Em Tarefas, toque no botão de nova tarefa, escreva e confirme. O campo continua aberto para a próxima.'
            : 'Aperte N, escreva e aperte Enter. O campo continua aberto para a próxima.',
        ],
      },
      {
        p: 'Qual a diferença entre as datas?',
        r: [
          '"Planejada" é o dia em que você pretende fazer. "Prazo" é o dia em que ela vence. "Ideal até" é a data em que você gostaria de ter terminado.',
        ],
      },
      {
        p: 'Como divido uma tarefa em partes?',
        r: [
          'Abra a tarefa e toque em "Adicionar subtarefa". Quando todas as partes terminam, a tarefa fica concluída sozinha.',
          'A subtarefa usa a prioridade da tarefa-mãe até você escolher outra, e o tempo da mãe é a soma das subtarefas até você escrever um.',
          'Para mudar a ordem, arraste a subtarefa; no celular, segure e mova. Vale entre as de mesma prioridade.',
        ],
      },
      {
        p: 'Como mudo várias de uma vez?',
        r: celular
          ? [
              'Segure uma tarefa e toque em "Selecionar".',
              'Toque nas outras.',
              'Use a barra que aparece para planejar, trocar a área ou a prioridade, ou excluir.',
            ]
          : [
              'Segure Ctrl (ou ⌘) e clique em cada tarefa. Pelo teclado, use Shift com as setas.',
              'Use a barra que aparece para planejar, trocar a área ou a prioridade, ou excluir.',
            ],
      },
      {
        p: 'Como faço uma tarefa se repetir?',
        r: [
          'Abra a tarefa e toque em "Repetir".',
          'Escolha "Em datas fixas" para o que tem dia certo, como o aluguel, ou "Depois de feita" para o que conta a partir da última vez, como trocar a escova de dentes.',
          'Ajuste a frequência e toque em "Salvar".',
        ],
      },
    ],
  },
  {
    nome: 'Início',
    perguntas: [
      {
        p: 'Como planejo o meu dia?',
        r: [
          'Enquanto nada foi posto em hoje, o Início mostra o que vence hoje, o que ficou para trás. O resto fica em "Outras tarefas".',
          'Toque no + do que você quer fazer. O tempo soma embaixo; no fim, toque em "Pronto".',
          'Para mudar depois, toque em "Escolher", ao lado de "Plano de hoje". Também dá para abrir uma tarefa e escolher hoje em "Planejada".',
        ],
      },
      {
        p: 'O que faço com o que ficou para trás?',
        r: [
          'No Início, abra "Replanejar" e escolha um novo dia para cada tarefa. Nas que se repetem, "Pular esta vez" deixa essa vez de lado e mantém as próximas.',
        ],
      },
      {
        p: 'O que faço com um tempo livre?',
        r: [
          'No Início, abra "Tempo livre" e diga quanto tempo você tem. Aparecem as tarefas que cabem nele, e o + leva uma delas para hoje.',
        ],
      },
      {
        p: 'Dá para receber ideias do que fazer por gosto?',
        r: [
          'Sim. Em Configurações, no grupo Início, ligue "Pra mim". Em Tempo livre aparecem três coisas da sua lista, primeiro as que você não faz há mais tempo.',
          'Toque no círculo quando fizer. O que é "uma vez só" sai da lista; o resto volta para o fim da fila.',
          'Para uma tarefa aparecer lá também, abra a tarefa e toque em "Pra mim", ou use o menu dela.',
        ],
      },
    ],
  },
  {
    nome: 'Hábitos',
    perguntas: [
      {
        p: 'Como crio um hábito?',
        r: [
          'Em Hábitos, toque em "Novo hábito", no fim da lista.',
          'Escolha como ele conta: "Sim ou não", "Meta por dia" (2 litros de água) ou "Só anotar" (páginas lidas).',
          'Diga quantos dias no mês você quer cumprir e toque em "Criar".',
        ],
      },
      {
        p: 'Como mudo ou paro um hábito?',
        r: [
          'Abra o hábito: o nome, a meta, o objetivo e o lembrete mudam ali mesmo.',
          'O ícone é o da área. Para um só dele, abra o hábito e toque em "Usar outro ícone".',
          'Se ele tem quantidade, "Cores dos dias" troca a cor da área por uma escala, como verde a vermelho.',
          'Para mudar a ordem, arraste a linha; no celular, segure e mova.',
          'Para parar sem perder o histórico, use "Arquivar", nos três pontos. Ele fica em "Arquivados", no fim da lista.',
        ],
      },
      {
        p: 'Como marco ou corrijo um dia?',
        r: [
          'Toque no ícone do hábito para marcar hoje. Para outro dia, abra o hábito e toque no dia no calendário.',
        ],
      },
      {
        p: 'Se eu pular um dia, perco a sequência?',
        r: ['Não, se você usar "Pular hoje" no menu do hábito. A meta do mês continua a mesma.'],
      },
    ],
  },
  {
    nome: 'Objetivos',
    perguntas: [
      {
        p: 'Como crio um objetivo?',
        r: [
          'Em Objetivos, toque em "Novo objetivo", no fim da lista.',
          'Escreva o que quer alcançar.',
          'Adicione o que faz parte: tarefas, tarefas com progresso (correr 12 km) e hábitos.',
          'Toque em "Criar objetivo".',
        ],
      },
      {
        p: 'Como mudo um objetivo do mês?',
        r: [
          'Abra o objetivo: o nome, o motivo, a área e a prioridade mudam ali mesmo.',
          'Toque na conta de um item, como "7 de 20 dias", para mudar a meta. Vale a nova, e a antiga fica guardada.',
          'Para a prioridade de uma tarefa, toque no número (ou no traço) no fim da linha dela. Para o resto, clique na tarefa: abre o mesmo detalhe da tela Tarefas. Lá, em Onde, aparece o objetivo dela.',
          'Um item com progresso pode ser criado sem o número: toque em "Definir meta" quando souber. Até lá, ele não entra na porcentagem.',
          'Para mudar a ordem de objetivos e itens, arraste a linha; no celular, segure e mova.',
          'Para excluir, use os três pontos na linha do objetivo.',
        ],
      },
      {
        p: 'Como registro o que fiz?',
        r: ['Abra o objetivo e toque no ícone do item.'],
      },
      {
        p: 'O que a porcentagem e o traço mostram?',
        r: [
          'A porcentagem é a média dos itens do objetivo. O traço na barra é onde você estaria hoje indo no mesmo passo o mês inteiro.',
        ],
      },
      {
        p: 'Como sei se vai dar tempo?',
        r: [
          'Em Objetivos, abra "Análise". O gráfico mostra onde o mês termina se nada mudar.',
          'Toque nos dias em que pretende fazer cada item, ou use "Sugerir dias". A linha tracejada mostra aonde você chega assim.',
          'Toque em "Salvar agenda" para guardar os dias.',
        ],
      },
      {
        p: 'Como preparo o próximo mês?',
        r: [
          'Durante o mês, anote ideias em Objetivos, na aba "Mês seguinte".',
          'Perto da virada, nessa mesma aba, toque em "Decidir".',
          'Diga o que acontece com cada objetivo: continuar o que falta, repetir igual ou encerrar.',
          'Acerte as metas e, se quiser, já agende os dias.',
        ],
      },
      {
        p: 'Como crio objetivos para o ano?',
        r: [
          'Em Objetivos, toque no título da página para trocar o mês pelo ano.',
          'Crie o objetivo e escolha como acompanhar: um número, passos ou só a direção.',
          'Abra o objetivo para mudar o nome, a meta e os passos. Arraste para pôr na sua ordem, ou ordene por prioridade.',
          'Abra um objetivo do mês e ligue-o ao do ano para ele contar.',
        ],
      },
      {
        p: 'Como planejo o ano mês a mês?',
        r: [
          'Em Objetivos, no ano, abra a aba Plano. Escreva quanto fazer em cada mês ou adicione passos.',
          'Para pôr mais de um no mesmo mês, toque no que já está lá e em "Outro".',
          'Ao adicionar, marque quantos meses quiser: o mesmo entra em cada um.',
          'Para ver só as bolas e onde o ano está cheio, use "Ver compacto", no alto.',
          'Quando estiver bom, toque em "Guardar o plano". Ele fica guardado para você comparar depois.',
          'Mudar o plano durante o ano não muda o inicial.',
        ],
      },
      {
        p: 'O que eu planejei entra no mês sozinho?',
        r: [
          'Não. A partir do dia 25, "Decidir" aparece no Início e em Objetivos.',
          'Na etapa "Trazer", aceite, ajuste ou descarte cada coisa.',
        ],
      },
    ],
  },
  {
    nome: 'Revisão',
    perguntas: [
      {
        p: 'Como vejo a evolução de um número?',
        r: ['Em Tarefas, Hábitos ou Áreas, toque no número e o gráfico passa a mostrar ele.'],
      },
      {
        p: 'O que é o trecho pontilhado no gráfico?',
        r: ['É onde o mês termina se você continuar assim.'],
      },
      {
        p: 'Como vejo o ano inteiro?',
        r: ['Toque no título "Revisão" para trocar o mês pelo ano, e outra vez para voltar.'],
      },
    ],
  },
  {
    nome: 'Google Agenda',
    perguntas: [
      {
        p: 'Como vejo a minha agenda no app?',
        r: [
          NATIVO
            ? 'Em Configurações, abra "Google Agenda" e toque em "Usar a agenda do celular".'
            : 'No app do Android, em Configurações, abra "Google Agenda" e toque em "Usar a agenda do celular". Os eventos aparecem aqui também.',
          'Permita a leitura da agenda.',
          'Marque quais agendas aparecem.',
        ],
      },
      {
        p: 'Celular ou conta do Google?',
        r: [
          'Os dois mostram os mesmos eventos. Pelo celular é só permitir, e as mudanças chegam em até uma hora ou ao abrir o app. Pela conta do Google não é preciso o app do Android, mas o botão só aparece depois que essa ligação é configurada. Vale um de cada vez.',
        ],
      },
      {
        p: 'O que aparece no Início?',
        r: [
          'Só os eventos de dia inteiro, em "Hoje" e na "Semana". O que tem hora marcada fica só no Google, e o app nunca muda nada na sua agenda.',
        ],
      },
    ],
  },
  {
    nome: 'Lembretes',
    perguntas: [
      {
        p: 'Como peço para ser avisado?',
        r: [
          'Na tarefa, abra "Lembrete", diga a hora e escolha o dia. Se a data da tarefa mudar, o aviso muda junto.',
          'Abra o hábito, toque em "Lembrete" e diga a hora e os dias da semana. No dia em que ele já foi feito, o aviso não toca.',
        ],
      },
      {
        p: 'Onde o aviso aparece?',
        r: [
          'No celular com o app do Android, mesmo com ele fechado e sem internet. O que você marca no site chega ao celular em até uma hora, ou assim que você abrir o app.',
        ],
      },
      {
        p: 'O que dá para fazer no aviso?',
        r: [
          '"Concluir" ou "Feito" registra sem abrir o app. "Em 1 hora" avisa de novo mais tarde. Um toque no aviso abre a tarefa.',
        ],
      },
      {
        p: 'E se o aviso não tocar?',
        r: [
          'Abra "Lembrete" no app do celular. Se os avisos estiverem desligados, aparece ali o botão "Ligar".',
          'Alguns celulares fecham os apps para poupar bateria. Nos ajustes do Android, deixe a bateria do GEG Tracker sem restrição.',
        ],
      },
    ],
  },
  ...(NATIVO
    ? [
        {
          nome: 'Widgets',
          perguntas: [
            {
              p: 'Como ponho um widget na tela inicial?',
              r: [
                'Segure um espaço vazio da tela inicial do celular e escolha "Widgets".',
                'Procure "GEG Tracker" e arraste o que você quiser.',
                'Escolha o fundo e toque em "Pronto".',
              ],
            },
            {
              p: 'Como troco o fundo de um widget?',
              r: [
                'Segure o widget e toque em editar, que costuma ser um lápis ou uma engrenagem. Em alguns celulares é preciso tirar o widget e pôr de novo.',
              ],
            },
            {
              p: 'Dá para marcar sem abrir o app?',
              r: [
                'Sim. Nos widgets, toque na bolinha da tarefa, no hábito ou no botão de somar. Tocar de novo na tarefa ou no hábito desfaz.',
              ],
            },
          ],
        },
      ]
    : []),
];
/** No computador, "toque" vira "clique". */
const noPc = (x: string) => x.replace(/\bToque\b/g, 'Clique').replace(/\btoque\b/g, 'clique');

export function Ajuda({
  celular,
  voltar,
  origem,
}: {
  celular: boolean;
  voltar: () => void;
  origem: string;
}) {
  const grupos = textos(celular),
    t = celular ? (x: string) => x : noPc;
  return (
    <div className="cfg cfg-ajuda" data-celular={celular ? '' : undefined}>
      <Cabecalho titulo="Ajuda" voltar={voltar} origem={origem} />
      {!celular && (
        <section className="cfg-grupo" aria-label="Teclado">
          <h3>Teclado</h3>
          <Linha titulo="Quais são os atalhos do teclado?">
            <p className="cfg-resposta cfg-antes">
              Em qualquer tela, aperte ? para ver esta lista.
            </p>
            <ListaAtalhos />
          </Linha>
        </section>
      )}
      {grupos.map((g) => (
        <section key={g.nome} className="cfg-grupo" aria-label={g.nome}>
          <h3>{g.nome}</h3>
          {g.perguntas.map(({ p, r }) => (
            <Linha key={p} titulo={p}>
              {r.length > 1 ? (
                <ol className="cfg-passos">
                  {r.map((x) => (
                    <li key={x}>{t(x)}</li>
                  ))}
                </ol>
              ) : (
                <p className="cfg-resposta">{t(r[0]!)}</p>
              )}
            </Linha>
          ))}
        </section>
      ))}
    </div>
  );
}
