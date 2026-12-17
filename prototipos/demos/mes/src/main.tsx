import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@geg-labs/react/styles.css';
import '../../src/tela/app.css';
import './extra.css';
import { GegProvider, Segmentado } from '@geg-labs/react';
import { DEFAULT_PREFERENCES } from '@geg/schemas';
import { configDe, principaisDe } from '../../src/dados/preferencias';
import { App } from '../../src/tela/App';
import { Mes, definirVarianteMes, type VarianteMes } from '../../src/tela/mes/mes';
import type { ItemObjetivo, Objetivo } from '../../src/tela/mes/ritmo';
import type { Config } from '../../src/tela/configuracoes';
import { definirAreas, type Area } from '../../src/tela/dados';
import perfil from '../../src/tela/perfil.json';
import { definirHoje, type ConfigPrincipais } from '../../src/tela/visoes';

definirHoje('2026-12-16', 0);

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
const I = (titulo: string, tipo: ItemObjetivo['tipo'], feito: number, compromisso = 1, unidade?: string): ItemObjetivo => ({
  id: `i${++n}`,
  titulo,
  tipo,
  feito,
  compromisso,
  unidade,
});

// Hoje: quarta, 16/12/2026 (dia 16 de 31).
const OBJETIVOS: Objetivo[] = [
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
    itens: [I('Guardar', 'quantidade', 1800, 3000, 'reais'), I('Cortar assinaturas', 'tarefa', 2, 4)],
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
    itens: [I('Jantar sem celular', 'habito', 10, 14, 'dias'), I('Escolher fornecedor das flores', 'tarefa', 0)],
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

const PROXIMO: Objetivo[] = [
  {
    id: 'p1',
    titulo: 'Conversação em inglês: nível 2',
    area: 'estudos',
    prio: 1,
    continua: 'Desenvolver conversação em inglês',
    itens: [I('Aulas com professor', 'quantidade', 0, 8, 'aulas'), I('Praticar 15 minutos', 'habito', 0, 20, 'dias')],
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

const PERFIL = { ...perfil, cabecalho: { estilo: 'neutro' }, cobrinha: { ...perfil.cobrinha, posicao: 'nenhuma' } };

function Aparelho({ larg, cfg, mudar, v }: { larg: 'celular' | 'desktop'; cfg: Config; mudar: (m: Partial<Config>) => void; v: VarianteMes }) {
  const [principais, setPrincipais] = useState<ConfigPrincipais>(principaisDe(DEFAULT_PREFERENCES));
  return (
    <App
      larg={larg}
      tarefas={[]}
      setTarefas={() => {}}
      cfg={cfg}
      mudar={mudar}
      principais={principais}
      mudarPrincipais={setPrincipais}
      sair={() => {}}
      areas={null}
      mes={
        <Mes
          key={v}
          larg={larg}
          objetivos={OBJETIVOS}
          proximo={PROXIMO}
          fechamento={{ mes: 'novembro', objetivos: 4, diasRestantes: 5 }}
        />
      }
      destinoInicial="mes"
    />
  );
}

function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => configDe(DEFAULT_PREFERENCES));
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  const [v, setV] = useState<VarianteMes>('lista');
  definirVarianteMes(v);
  return (
    <GegProvider perfil={PERFIL} tema={cfg.tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · tela Mês · rodada 1</p>
        <h1>Mês: objetivos, ritmo e o próximo mês</h1>
        <p>
          Primeira rodada da tela do mês. Hoje é qua, 16/12/2026 nesta amostra (dia 16 de 31). Abra os objetivos,
          marque tarefas e registre com o “+” (o progresso e o ritmo mudam na hora). Os objetivos ainda não
          existem no app: estes são dados de exemplo.
        </p>
      </header>
      <div className="controles">
        <Segmentado
          rotulo="Versão"
          valor={v}
          aoMudar={(x) => setV(x as VarianteMes)}
          opcoes={[
            { valor: 'lista', rotulo: 'A · Lista' },
            { valor: 'cartoes', rotulo: 'B · Cartões por área' },
          ]}
        />
        <Segmentado
          rotulo="Tema"
          valor={cfg.tema}
          aoMudar={(x) => mudar({ tema: x as Config['tema'] })}
          opcoes={[
            { valor: 'claro', rotulo: 'Claro' },
            { valor: 'escuro', rotulo: 'Escuro' },
          ]}
        />
      </div>
      <section className="variante">
        <div className="variante-texto">
          <h2>O que dá para comparar</h2>
          <ul>
            <li><b>A · Lista</b> · um objetivo por linha: área, título, porcentagem e uma barra com a marca de quanto do mês já passou. Toque para abrir a motivação e os itens. Densa, boa para muitos objetivos.</li>
            <li><b>B · Cartões por área</b> · os objetivos agrupados por área, cada um num cartão com anel de progresso, situação, motivação curta, itens e uma frase de ritmo (a do item mais atrasado).</li>
            <li><b>Ritmo</b> · só quantidades e hábitos têm previsão (linear, sempre “estimativa”): no ritmo quando a previsão termina até o fim do mês; senão “abaixo”, com quanto precisa por semana. Tarefas mostram só feito ou pendente (subtarefas contam).</li>
            <li><b>Situação do objetivo</b> · a pior entre os itens com previsão; “cumprido” quando todos os itens estão cumpridos. Progresso = média dos itens.</li>
            <li><b>Também na tela</b> · aviso do fechamento de novembro pendente (abre os 4 passos) e o rascunho de janeiro (continuações, derivados de anuais e novos), ao lado no computador.</li>
          </ul>
        </div>
        <div className="molduras">
          <figure>
            <figcaption>Celular · 375 × 720</figcaption>
            <Aparelho larg="celular" cfg={cfg} mudar={mudar} v={v} />
          </figure>
          <figure>
            <figcaption>Computador</figcaption>
            <Aparelho larg="desktop" cfg={cfg} mudar={mudar} v={v} />
          </figure>
        </div>
      </section>
    </GegProvider>
  );
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Pagina />
  </StrictMode>,
);
