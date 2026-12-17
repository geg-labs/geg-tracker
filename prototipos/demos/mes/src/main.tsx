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
import { OBJETIVOS_EXEMPLO as OBJETIVOS, PROXIMO_EXEMPLO as PROXIMO } from '../../src/tela/mes/exemplo';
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
