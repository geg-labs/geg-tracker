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
    eixo: 'logo',
    rotulo: 'Logo com o nome',
    opcoes: [
      { valor: 'lado', rotulo: 'G1 · Lado a lado' },
      { valor: 'bloco', rotulo: 'G2 · Bloco, nome embaixo' },
      { valor: 'glifo', rotulo: 'G3 · Glifo antes do nome' },
    ],
  },
  {
    eixo: 'ver',
    rotulo: 'Ver a senha',
    opcoes: [
      { valor: 'olho', rotulo: 'O1 · Olho' },
      { valor: 'texto', rotulo: 'O2 · Texto' },
    ],
  },
  {
    eixo: 'frase',
    rotulo: 'Frase',
    opcoes: [
      { valor: 'nenhuma', rotulo: 'F1 · Nenhuma' },
      { valor: 'reune', rotulo: 'F2 · Tarefas, hábitos e objetivos…' },
      { valor: 'volta', rotulo: 'F3 · Bom te ver de novo.' },
    ],
  },
  {
    eixo: 'cobras',
    rotulo: 'Cobrinhas do botão',
    opcoes: [
      { valor: 'hover', rotulo: 'B1 · Só no hover' },
      { valor: 'sempre', rotulo: 'B2 · Sempre, discretas' },
    ],
  },
  {
    eixo: 'entrada',
    rotulo: 'Entrada',
    opcoes: [
      { valor: 'rapida', rotulo: 'V1 · 0,65 s' },
      { valor: 'media', rotulo: 'V2 · 0,8 s' },
    ],
  },
  {
    eixo: 'geral',
    rotulo: 'Erro que não é de campo',
    opcoes: [
      { valor: 'faixa', rotulo: 'N1 · Faixa acima do botão' },
      { valor: 'abaixo', rotulo: 'N2 · Linha sob o botão' },
      { valor: 'topo', rotulo: 'N3 · No topo do formulário' },
    ],
  },
];

function Pagina() {
  const [tema, setTema] = useState<'claro' | 'escuro'>('claro');
  const [v, setV] = useState<VarianteLogin>({
    geral: 'faixa',
    logo: 'lado',
    ver: 'olho',
    frase: 'nenhuma',
    cobras: 'hover',
    entrada: 'rapida',
  });
  const [erro, setErro] = useState('');
  definirVarianteLogin(v);
  const chave = Object.values(v).join('-');
  return (
    <GegProvider perfil={PERFIL} tema={tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · tela de login · rodada 4</p>
        <h1>Login: logo, senha, frase, botão e entrada</h1>
        <p>
          Os pontos da sua análise. Troque as versões nos controles; passe o mouse no Entrar, segure o clique e solte;
          preencha e toque em Entrar com “Entra” para ver a entrada mais curta.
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
            <li><b>Logo</b> · G1 ícone e nome numa linha; G2 ícone maior com o nome logo abaixo, como um bloco; G3 só o glifo pequeno, na cor principal, antes do nome. No computador vale o mesmo para o glifo do painel.</li>
            <li><b>Ver a senha</b> · O1 olho (riscado quando a senha está à mostra), com o nome “Mostrar senha” para leitores de tela; O2 o texto, como antes.</li>
            <li><b>Frase</b> · sai “Entre para ver o seu dia”. F1 sem frase; F2 “Tarefas, hábitos e objetivos num lugar só.”; F3 “Bom te ver de novo.”.</li>
            <li><b>Botão</b> · B1 as cobrinhas aparecem só no hover; B2 ficam sempre, bem discretas, por baixo do texto, e acendem no hover. Em todas: ao sair do hover elas esmaecem devagar, sem sumir de repente; segurando o clique o desenho aperta e balança; a cada clique, a mexidinha.</li>
            <li><b>Entrada</b> · a mesma A2, mais rápida: V1 0,65 s, V2 0,8 s (era 1 s). No app, os dados começam a carregar junto com a animação.</li>
            <li><b>Corrigido</b> · o autopreenchimento do navegador não pinta mais os campos de azul.</li>
            <li><b>Erros</b> · usuário ou senha incorretos e campo vazio continuam no campo. “Muitas tentativas” e “Sem conexão” não dependem do que foi digitado: ficam no formulário, sempre no mesmo lugar. N1 numa faixa acima do botão, N2 numa linha sob o botão, N3 no topo, antes dos campos.</li>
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
