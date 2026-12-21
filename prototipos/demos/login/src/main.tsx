import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@geg-labs/react/styles.css';
import '../../src/app.css';
import '../../src/tela/app.css';
import './extra.css';
import { Botao, GegProvider, Segmentado } from '@geg-labs/react';
import { Login, definirVarianteLogin, type VarianteLogin } from '../../src/Login';
import { ErroApi } from '../../src/dados/api';
import perfil from '../../src/tela/perfil.json';

const PERFIL = { ...perfil, cabecalho: { estilo: 'neutro' }, cobrinha: { ...perfil.cobrinha, posicao: 'nenhuma' } };

/** Login falso: espera um pouco e falha com o erro escolhido (ou entra). */
const falso = (erro: string) => () =>
  new Promise((ok, falha) =>
    setTimeout(() => (erro ? falha(new ErroApi(erro === 'rede' ? 0 : 401, erro)) : ok(null)), 900),
  );

function Quadro({ larg, erro }: { larg: 'celular' | 'desktop'; erro: string }) {
  const [dentro, setDentro] = useState(false);
  return (
    <div className={`quadro quadro--${larg}`}>
      {dentro ? (
        <div className="entrou app-raiz">
          <span>Entrou</span>
          <Botao variante="fantasma" aoPressionar={() => setDentro(false)}>
            Voltar ao login
          </Botao>
        </div>
      ) : (
        <Login entrou={() => setDentro(true)} entrar={falso(erro)} />
      )}
    </div>
  );
}

type Eixo = keyof VarianteLogin;
const EIXOS: { eixo: Eixo; rotulo: string; opcoes: { valor: string; rotulo: string }[] }[] = [
  {
    eixo: 'botao',
    rotulo: 'Botão Entrar',
    opcoes: [
      { valor: 'largo', rotulo: 'L1 · Largura dos campos' },
      { valor: 'estreito', rotulo: 'L2 · Mais estreito' },
    ],
  },
];

function Pagina() {
  const [tema, setTema] = useState<'claro' | 'escuro'>('claro');
  const [v, setV] = useState<VarianteLogin>({ botao: 'largo' });
  const [erro, setErro] = useState('');
  definirVarianteLogin(v);
  const chave = Object.values(v).join('-');
  return (
    <GegProvider perfil={PERFIL} tema={tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · tela de login · rodada 5</p>
        <h1>Login: espaços e botão</h1>
        <p>
          Decidido na rodada 4: G2, O1, F2, B1, V2 e N2. Agora: o ritmo vertical refeito e a largura do botão.
        </p>
      </header>
      <div className="controles">
        {EIXOS.map((e) => (
          <Segmentado
            key={e.eixo}
            rotulo={e.rotulo}
            valor={v[e.eixo]}
            aoMudar={(x) => setV((a) => ({ ...a, [e.eixo]: x }))}
            opcoes={e.opcoes}
          />
        ))}
        <Segmentado
          rotulo="Resultado ao enviar"
          valor={erro}
          aoMudar={setErro}
          opcoes={[
            { valor: '', rotulo: 'Entra' },
            { valor: 'invalid_credentials', rotulo: 'Senha errada' },
            { valor: 'too_many_attempts', rotulo: 'Muitas tentativas' },
            { valor: 'rede', rotulo: 'Sem conexão' },
          ]}
        />
        <Segmentado
          rotulo="Tema"
          valor={tema}
          aoMudar={(x) => setTema(x as 'claro' | 'escuro')}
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
            <li><b>Espaços</b> · ritmo fixo: espaços curtos dentro de cada bloco e 32 px entre o cabeçalho, os campos e o botão. No celular o conjunto fica um pouco acima do centro.</li>
            <li><b>Botão</b> · L1 na largura dos campos, agora mais afastado; L2 mais estreito, centralizado no celular e alinhado à esquerda no computador.</li>
            <li><b>Frase (F2)</b> · no celular, sob o nome, quebrando em linhas equilibradas; no computador ela fica só no painel, sem repetir.</li>
            <li><b>Hover</b> · o botão não clareia mais; quem acende são as cobrinhas.</li>
          </ul>
        </div>
        <div className="molduras">
          <figure>
            <figcaption>Celular · 375 × 720</figcaption>
            <Quadro key={`c${chave}`} larg="celular" erro={erro} />
          </figure>
          <figure>
            <figcaption>Computador</figcaption>
            <Quadro key={`d${chave}`} larg="desktop" erro={erro} />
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
