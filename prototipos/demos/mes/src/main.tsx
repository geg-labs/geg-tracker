import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@geg-labs/react/styles.css';
import '../../src/tela/app.css';
import './extra.css';
import { GegProvider, Segmentado } from '@geg-labs/react';
import { DEFAULT_PREFERENCES } from '@geg/schemas';
import { configDe, principaisDe } from '../../src/dados/preferencias';
import { App } from '../../src/tela/App';
import { MesNovo } from '../../src/tela/mes/mes';
import { Habitos, type Dados } from '../../src/tela/mes/habitos';
import { definirFonte } from '../../src/tela/mes/historico';
import type { Item, Obj } from '../../src/tela/mes/dados';
import { IrRevisao } from '../../src/tela/mes/pecas';
import { REV, Revisao, type Ligar, type Rev } from '../../src/tela/mes/revisao';
import type { Anos } from '../../src/tela/mes/anual';
import type { Ordem } from '../../src/tela/mes/dados';
import { ordenarAnos } from '../../src/tela/mes/anual';
import { naOrdem } from '../../src/tela/mes/dados';
import { semPlano, type Esqueletos } from '../../src/tela/mes/esqueleto';
import type { Plano } from '../../src/tela/mes/agenda';
import { comObjetivos, daTarefa } from './juntar';
import { objetivoDaTarefa } from '../../src/tela/mes/ligacao';
import type { ObjetivoDaTarefa } from '../../src/tela/ao-lado';
import { AMOSTRA, ANOS, DEZEMBRO, JANEIRO, NOTAS, PLANO, SOLTOS } from './amostra';
import type { Config } from '../../src/tela/configuracoes';
import { definirAreas, type Area, type Tarefa } from '../../src/tela/dados';
import perfil from '../../src/tela/perfil.json';
import type { Destino } from '../../src/tela/app-shell';
import { definirHoje, type ConfigPrincipais } from '../../src/tela/visoes';

definirHoje('2026-12-16', 0);
definirFonte(AMOSTRA);

const AREAS: Area[] = [
  { id: 'pessoas', nome: 'Pessoas', cor: 'red', icone: 'heart' },
  { id: 'carreira', nome: 'Carreira', cor: 'yellow', icone: 'folder' },
  { id: 'casa', nome: 'Casa', cor: 'orange', icone: 'flask' },
  { id: 'financas', nome: 'Finanças', cor: 'green', icone: 'globe' },
  { id: 'saude', nome: 'Saúde', cor: 'blue', icone: 'leaf' },
  { id: 'estudos', nome: 'Estudos', cor: 'purple', icone: 'book' },
];
definirAreas(AREAS);
const TAREFAS: Tarefa[] = [
  { id: 't1', titulo: 'Enviar o relatório do trimestre', area: 'carreira', prio: 1, status: 'doing', prazo: 1 },
  { id: 't2', titulo: 'Marcar o dentista', area: 'saude', prio: 2, status: 'todo', plano: { dia: 0 } },
  { id: 't3', titulo: 'Comprar os presentes', area: 'pessoas', prio: 1, status: 'todo', prazo: 6, filhos: [{ id: 't3a', titulo: 'Avós', area: 'pessoas', prio: null, status: 'done', fechada: 1 }, { id: 't3b', titulo: 'Sobrinhos', area: 'pessoas', prio: null, status: 'todo' }] },
  { id: 't4', titulo: 'Trocar a lâmpada da cozinha', area: 'casa', prio: 3, status: 'todo' },
  { id: 't5', titulo: 'Rever os gastos do cartão', area: 'financas', prio: 2, status: 'todo', prazo: 3 },
];

const PERFIL = { ...perfil, cabecalho: { estilo: 'neutro' }, cobrinha: { ...perfil.cobrinha, posicao: 'nenhuma' } };

function Aparelho({ larg, cfg, mudar }: { larg: 'celular' | 'desktop'; cfg: Config; mudar: (m: Partial<Config>) => void }) {
  const [principais, setPrincipais] = useState<ConfigPrincipais>(principaisDe(DEFAULT_PREFERENCES));
  // Fica acima das telas: marcar um hábito aqui muda o Mês, e vice-versa.
  const [objs0, setObjs0] = useState<Obj[]>(DEZEMBRO);
  const [jan0, setJan0] = useState<Obj[]>(JANEIRO);
  const [plano, setPlano] = useState<Plano | null>(PLANO), [planoJan, setPlanoJan] = useState<Plano | null>(null);
  const [notas, setNotas] = useState(NOTAS), [fora, setFora] = useState<string[]>([]), [decidido, setDecidido] = useState(false);
  const [arquivados, setArquivados] = useState<Item[]>([]);
  const [soltos, setSoltos] = useState(SOLTOS);
  const [tarefas, setTarefas] = useState(() => comObjetivos(TAREFAS, [...DEZEMBRO, ...JANEIRO]));
  const objs = daTarefa(objs0, tarefas), jan = daTarefa(jan0, tarefas);
  const escrever = (agora: Obj[], por: (xs: Obj[]) => void) => (f: Obj[] | ((xs: Obj[]) => Obj[])) => {
    const n = typeof f === 'function' ? f(agora) : f;
    setTarefas((ts) => comObjetivos(ts, n));
    por(n);
  };
  const setObjs = escrever(objs, setObjs0), setJan = escrever(jan, setJan0);
  const [verObj, setVerObj] = useState<ObjetivoDaTarefa>();
  /** A Revisão guarda aba, mês, medida e filtro: os atalhos chegam na parte certa. */
  const [rev, setRev] = useState<Rev>(REV);
  const [anos, setAnos] = useState<Anos>(ANOS);
  const [esqueletos, setEsqueletos] = useState<Esqueletos>([semPlano(), semPlano()]);
  const [ordAno, setOrdAno] = useState<Ordem>('prioridade'), [ordMes, setOrdMes] = useState<Ordem>('prioridade');
  const doMes = (xs: Obj[]) => (ordMes === 'manual' ? naOrdem(xs) : xs);
  const dados: Dados = {
    objs: doMes(objs), setObjs, soltos, setSoltos, jan: doMes(jan), setJan, anos: ordenarAnos(anos, ordAno), setAnos, esqueletos, setEsqueletos, plano, setPlano, planoJan, setPlanoJan, notas, setNotas, fora, setFora, decidido, setDecidido, arquivados,
    tirar: (i, como) => { if (como === 'arquivar') setArquivados((xs) => [...xs, i]); },
    voltar: (i) => { setArquivados((xs) => xs.filter((x) => x.id !== i.id)); setSoltos((xs) => [...xs.filter((x) => x.id !== i.id), i]); },
  };
  const mudarRev = (m: Partial<Rev>) => setRev((r) => ({ ...r, ...m }));
  const ligar = (ir: (d: Destino) => void): Ligar => ({ dados, ver: { objetivo: verObj, viu: () => setVerObj(undefined) }, ordem: { ano: { modo: ordAno, mudar: setOrdAno }, mes: { modo: ordMes, mudar: setOrdMes } }, rev, mudar: mudarRev, ir, abrir: (aba, ver) => { setRev((r) => ({ ...r, aba, ver: ver ? { ...r.ver, [aba]: ver } : r.ver })); ir('revisao'); } });
  return (
    <App
      larg={larg}
      tarefas={tarefas}
      setTarefas={setTarefas}
      objetivos={{ de: (id) => objetivoDaTarefa({ objs, jan }, id), ver: setVerObj }}
      noTitulo={(ir) => <IrRevisao de="das tarefas" ir={() => { mudarRev({ mes: 0 }); ligar(ir).abrir('tarefas'); }} />}
      cfg={cfg}
      mudar={mudar}
      principais={principais}
      mudarPrincipais={setPrincipais}
      sair={() => {}}
      areas={null}
      comInicio
      telas={{
        mes: (ir) => <MesNovo larg={larg} medida="icone" ligar={ligar(ir)} />,
        habitos: (ir) => <Habitos larg={larg} medida="icone" ligar={ligar(ir)} />,
        revisao: (ir) => <Revisao larg={larg} {...ligar(ir)} />,
      }}
      destinoInicial="mes"
    />
  );
}

const TESTAR: [string, string][] = [
  ['Cores dos dias', 'Em Hábitos, abra Beber água, ou outro com quantidade, e troque "Cores dos dias".'],
  ['Ícones novos', 'No mesmo lugar, "Usar outro ícone" e busque ovo, livro ou espada.'],
  ['Abas na mesma altura', 'Troque de tela na navegação: título, abas e começo da lista não se mexem mais.'],
  ['Hover', 'Passe o mouse: texto solto muda de cor, ícone e botão ganham fundo, linha ganha o tom da área.'],
  ['Remover e Excluir', 'Remover tira dali, com “×” neutro. Excluir apaga, com lixeira vermelha.'],
  ['Clicar fora fecha', 'Em Objetivos, toque em “+ Tarefa” e clique em outro lugar. Vazio, fecha. Com nome escrito, cria e fecha. Vale também para hábitos e Tarefas.'],
  ['Prioridade da tarefa', 'Abra um objetivo e toque no traço ou no número no fim da linha da tarefa.'],
  ['Tarefa do objetivo', 'Clique na linha da tarefa: abre o mesmo detalhe de Tarefas, ao lado; no celular, em página.'],
  ['Objetivo no detalhe', 'Em Tarefas ou no Início, abra uma tarefa de objetivo: em Onde aparece o objetivo, e tocar nele leva até lá.'],
  ['Número para depois', 'Em Mês seguinte, “Livro 1” ainda não tem páginas. Toque em “Definir”, ou crie outro item com progresso sem escrever o número.'],
  ['Mover', 'Arraste objetivos, itens e hábitos; no celular, segure antes. Os três pontos também movem.'],
  ['Objetivo do ano', 'Dentro do objetivo do mês, a linha agora diz a qual objetivo do ano ele está ligado.'],
  ['Hábito com o ícone da área', 'Em Hábitos, crie um: o ícone vem da área. Para outro, abra o hábito e use “Usar outro ícone”.'],
  ['Mesmo hover em tudo', 'Passe o mouse pelas linhas de Início, Tarefas, Hábitos, Objetivos e Revisão.'],
];

function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => ({ ...configDe(DEFAULT_PREFERENCES), tema: 'escuro' }));
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  return (
    <GegProvider perfil={PERFIL} tema={cfg.tema} className="pagina">
      <header className="topo">
        <h1>Mudanças para avaliar</h1>
        <p>
          O app com tudo o que mudou desde o que está no site, em celular e computador. Hoje é quarta, 16 de dezembro
          nesta amostra; nada do que você fizer aqui é salvo.
        </p>
      </header>
      <div className="controles">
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
          <h2>O que testar</h2>
          <ol className="testar">
            {TESTAR.map(([t, x]) => (
              <li key={t}><b>{t}</b><span>{x}</span></li>
            ))}
          </ol>
        </div>
        <div className="molduras">
          <figure>
            <figcaption>Celular · 375 × 720</figcaption>
            <Aparelho larg="celular" cfg={cfg} mudar={mudar} />
          </figure>
          <figure>
            <figcaption>Computador</figcaption>
            <Aparelho larg="desktop" cfg={cfg} mudar={mudar} />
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
