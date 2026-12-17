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

type Eixo = keyof VarianteLogin;
const EIXOS: { eixo: Eixo; rotulo: string; opcoes: { valor: string; rotulo: string }[] }[] = [
  {
    eixo: 'painel',
    rotulo: 'Painel da marca (computador)',
    opcoes: [
      { valor: 'pattern', rotulo: 'P1 · Pattern da logo' },
      { valor: 'cobrinha', rotulo: 'P2 · Cobrinha' },
      { valor: 'claro', rotulo: 'P3 · Laranja claro' },
    ],
  },
  {
    eixo: 'logo',
    rotulo: 'Logo no painel',
    opcoes: [
      { valor: 'icone', rotulo: 'L1 · Ícone' },
      { valor: 'glifo', rotulo: 'L2 · Só o glifo' },
      { valor: 'nome', rotulo: 'L3 · Só o nome' },
    ],
  },
  {
    eixo: 'topo',
    rotulo: 'Identidade no celular',
    opcoes: [
      { valor: 'cobrinha', rotulo: 'C1 · Cobrinha' },
      { valor: 'pattern', rotulo: 'C2 · Faixa com pattern' },
      { valor: 'nada', rotulo: 'C3 · Nada' },
    ],
  },
  {
    eixo: 'botao',
    rotulo: 'Raio do botão',
    opcoes: [
      { valor: 'pilula', rotulo: 'R1 · Pílula (DS)' },
      { valor: 'campo', rotulo: 'R2 · Igual ao campo' },
    ],
  },
  {
    eixo: 'erro',
    rotulo: 'Erro: formato',
    opcoes: [
      { valor: 'campo', rotulo: 'E1 · No campo' },
      { valor: 'faixa', rotulo: 'E2 · Faixa' },
      { valor: 'alerta', rotulo: 'E3 · Alerta' },
      { valor: 'treme', rotulo: 'E4 · Treme + campo' },
    ],
  },
  {
    eixo: 'texto',
    rotulo: 'Erro: texto',
    opcoes: [
      { valor: 'direto', rotulo: 'T1 · Direto' },
      { valor: 'conversa', rotulo: 'T2 · Conversa' },
      { valor: 'tecnico', rotulo: 'T3 · Técnico' },
    ],
  },
];

function Pagina() {
  const [tema, setTema] = useState<'claro' | 'escuro'>('claro');
  const [v, setV] = useState<VarianteLogin>({
    painel: 'pattern',
    logo: 'icone',
    botao: 'pilula',
    topo: 'cobrinha',
    erro: 'campo',
    texto: 'direto',
  });
  const [erro, setErro] = useState('invalid_credentials');
  definirVarianteLogin(v);
  const chave = Object.values(v).join('-');
  return (
    <GegProvider perfil={PERFIL} tema={tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · tela de login · rodada 2</p>
        <h1>Login: caixa no celular, dividida no computador</h1>
        <p>
          Uma tela só, que troca pela largura. Os seletores mostram o que ainda está em aberto. Preencha e toque em
          Entrar: o envio é simulado e termina com o resultado de “Ao entrar”. Deixe um campo vazio para ver o
          aviso de preenchimento.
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
            <li><b>Painel</b> · P1: o degradê do ícone com o pattern da logo (tirado do ícone que você mandou) e texto branco. P2: o degradê com a cobrinha do design system. P3: o laranja claro da rodada 1.</li>
            <li><b>Logo sobre o pattern</b> · L1: o ícone do app com um contorno branco (como no cabeçalho expressivo do DS). L2: só o glifo das barras, em branco. L3: sem logo, o nome maior.</li>
            <li><b>Raio do botão</b> · no perfil do app (raio “suave”) todo botão é pílula e todo campo tem 14 px: é a regra do design system, a mesma dos outros botões do app. R2 mostra o botão com o raio do campo; se preferir, a mudança vale para o app todo (vira proposta no DS), não só para o login.</li>
            <li><b>Identidade no celular</b> · C1: a cobrinha numa linha sobre o ícone. C2: faixa com o degradê e o pattern no topo, com o ícone apoiado nela. C3: sem nada.</li>
            <li><b>Erro</b> · formato: no próprio campo (como os outros campos do DS), numa faixa acima do botão, no Alerta da rodada 1, ou os campos tremem e o texto fica no campo. Texto: direto, conversa ou técnico. Os textos estão no topo de Login.tsx.</li>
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
