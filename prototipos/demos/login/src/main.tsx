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
    eixo: 'geral',
    rotulo: 'Erro que não é de campo',
    opcoes: [
      { valor: 'faixa', rotulo: 'N1 · Faixa acima do botão' },
      { valor: 'abaixo', rotulo: 'N2 · Linha sob o botão' },
      { valor: 'topo', rotulo: 'N3 · No topo do formulário' },
    ],
  },
  {
    eixo: 'entrada',
    rotulo: 'Ao entrar',
    opcoes: [
      { valor: 'desenha', rotulo: 'A1 · Cobrinhas riscadas' },
      { valor: 'cobre', rotulo: 'A2 · Cobrinhas cobrem a tela' },
      { valor: 'nenhuma', rotulo: 'A3 · Sem animação' },
    ],
  },
];

function Pagina() {
  const [tema, setTema] = useState<'claro' | 'escuro'>('claro');
  const [v, setV] = useState<VarianteLogin>({
    geral: 'faixa',
    entrada: 'desenha',
  });
  const [erro, setErro] = useState('');
  definirVarianteLogin(v);
  const chave = Object.values(v).join('-');
  return (
    <GegProvider perfil={PERFIL} tema={tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · tela de login · rodada 3</p>
        <h1>Login: cobrinha, entrada e erros</h1>
        <p>
          Já decidido: caixa no celular, dividida no computador, painel com a cobrinha (agora deslizando devagar) e
          só o glifo, botão pílula, erro de campo no próprio campo, texto direto. Preencha e toque em Entrar: com
          “Entra” você vê a animação de entrar; com os outros resultados, onde fica cada erro.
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
            <li><b>Erros</b> · usuário ou senha incorretos e campo vazio continuam no campo. “Muitas tentativas” e “Sem conexão” não dependem do que foi digitado: ficam no formulário, sempre no mesmo lugar. N1 numa faixa acima do botão, N2 numa linha sob o botão, N3 no topo, antes dos campos.</li>
            <li><b>Ao entrar</b> · A1: três cobrinhas são riscadas na tela e o fundo assenta antes do app surgir. A2: as cobrinhas engrossam até cobrir a tela de laranja e então assentam. A3: sem animação. Em todas, o app surge com um esmaecer curto; quem pediu menos movimento no sistema não vê animação.</li>
            <li><b>Decidido na rodada 3</b> · celular centralizado (por enquanto); no hover (ou com o foco do teclado) as cobrinhas grossas do painel aparecem por dentro do botão, discretas, e deslizam.</li>
            <li><b>Painel do computador</b> · a cobrinha agora desliza devagar (cada traço num ritmo, de 19 a 31 s).</li>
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
