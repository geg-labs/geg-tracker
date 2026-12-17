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
        <div className="entrou">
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

function Pagina() {
  const [tema, setTema] = useState<'claro' | 'escuro'>('claro');
  const [v, setV] = useState<VarianteLogin>('caixa');
  const [erro, setErro] = useState('invalid_credentials');
  definirVarianteLogin(v);
  return (
    <GegProvider perfil={PERFIL} tema={tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · tela de login · rodada 1</p>
        <h1>Login refinado</h1>
        <p>
          A tela atual e três versões. Preencha e toque em Entrar: o envio é simulado (quase um segundo
          “Entrando…”) e termina com o resultado escolhido em “Ao entrar”. Deixe um campo vazio para ver o aviso
          de preenchimento.
        </p>
      </header>
      <div className="controles">
        <Segmentado
          rotulo="Versão"
          valor={v}
          aoMudar={(x) => setV(x as VarianteLogin)}
          opcoes={[
            { valor: 'atual', rotulo: 'Atual' },
            { valor: 'caixa', rotulo: 'A · Caixa refinada' },
            { valor: 'dividida', rotulo: 'B · Dividida' },
            { valor: 'minima', rotulo: 'C · Mínima' },
          ]}
        />
        <Segmentado
          rotulo="Ao entrar"
          valor={erro}
          aoMudar={setErro}
          opcoes={[
            { valor: 'invalid_credentials', rotulo: 'Senha errada' },
            { valor: 'too_many_attempts', rotulo: 'Muitas tentativas' },
            { valor: 'rede', rotulo: 'Sem conexão' },
            { valor: '', rotulo: 'Entra' },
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
            <li><b>Comum às três versões</b> · “Mostrar” a senha dentro do campo, botão maior com “Entrando…”, erro num aviso do design system em duas partes (o que houve, o que fazer). Enter envia; o foco é visível.</li>
            <li><b>A · Caixa refinada</b> · a tela atual num cartão, com nome e uma frase curta. No celular o cartão some e fica só o conteúdo.</li>
            <li><b>B · Dividida</b> · no computador, a marca e uma frase do produto num painel laranja suave à esquerda; no celular, o painel vira uma faixa no topo e o formulário diz “Entrar”.</li>
            <li><b>C · Mínima</b> · só o ícone e os campos; no celular o botão fica preso embaixo, perto do polegar e acima do teclado.</li>
          </ul>
        </div>
        <div className="molduras">
          <figure>
            <figcaption>Celular · 375 × 720</figcaption>
            <Quadro key={`c${v}`} larg="celular" erro={erro} />
          </figure>
          <figure>
            <figcaption>Computador</figcaption>
            <Quadro key={`d${v}`} larg="desktop" erro={erro} />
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
