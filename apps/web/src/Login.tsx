/** Entrar: usuário e senha (cookie de sessão na mesma origem).
 *
 * Rodada 2 (escolha do usuário na rodada 1): caixa refinada no celular, dividida no computador (painel da marca +
 * formulário), numa tela só que troca pela largura. O que ainda está em aberto tem versões
 * (`definirVarianteLogin`), comparadas em prototipos/demos/login. Os rótulos dos campos, o botão "Entrar" e a
 * classe `login-erro` valem em todas, para o e2e. */
import { Alerta, Botao, Campo, Cobrinha, Icone, IconeApp } from '@geg-labs/react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { api, ErroApi } from './dados/api';
import './login.css';

export interface VarianteLogin {
  /** Painel da marca no computador: pattern da logo sobre o degradê, cobrinha sobre o degradê, ou laranja claro. */
  painel: 'pattern' | 'cobrinha' | 'claro';
  /** Logo sobre o painel: ícone do app com contorno, só o glifo, ou só o nome. */
  logo: 'icone' | 'glifo' | 'nome';
  /** Botão: pílula (padrão do DS) ou com o raio dos campos. */
  botao: 'pilula' | 'campo';
  /** Identidade no celular: cobrinha no topo, faixa com o pattern, ou nada. */
  topo: 'cobrinha' | 'pattern' | 'nada';
  /** Como o erro aparece. */
  erro: 'campo' | 'faixa' | 'alerta' | 'treme';
  /** Tom do texto do erro. */
  texto: 'direto' | 'conversa' | 'tecnico';
}
// Escolhas do usuário na rodada 2: cobrinha no painel, só o glifo, nada no topo do celular, pílula, erro no
// campo, texto direto.
let VARIANTE: VarianteLogin = {
  painel: 'cobrinha',
  logo: 'glifo',
  botao: 'pilula',
  topo: 'nada',
  erro: 'campo',
  texto: 'direto',
};
export const definirVarianteLogin = (v: VarianteLogin) => {
  VARIANTE = v;
};

type CodigoErro = 'vazio' | 'invalid_credentials' | 'too_many_attempts' | 'rede';
const TEXTOS: Record<VarianteLogin['texto'], Record<CodigoErro, string>> = {
  direto: {
    vazio: 'Preencha o usuário e a senha.',
    invalid_credentials: 'Usuário ou senha incorretos.',
    too_many_attempts: 'Muitas tentativas. Tente de novo em 15 minutos.',
    rede: 'Sem conexão. Tente de novo.',
  },
  conversa: {
    vazio: 'Falta preencher o usuário ou a senha.',
    invalid_credentials: 'Esse usuário e senha não batem. Confere e tenta de novo?',
    too_many_attempts: 'Foram muitas tentativas seguidas. Dá uma pausa de 15 minutos.',
    rede: 'Parece que você está sem internet.',
  },
  tecnico: {
    vazio: 'Campos obrigatórios.',
    invalid_credentials: 'Credenciais inválidas.',
    too_many_attempts: 'Acesso bloqueado por 15 min.',
    rede: 'Falha de conexão.',
  },
};

export function Login({
  entrou,
  entrar = (u, s) => api.entrar(u, s),
}: {
  entrou: () => void;
  /** Para as demonstrações: substitui a chamada à API. */
  entrar?: (usuario: string, senha: string) => Promise<unknown>;
}) {
  const [usuario, setUsuario] = useState('');
  const [senha, setSenha] = useState('');
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState<{ codigo: CodigoErro; campo: 'usuario' | 'senha' } | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const v = VARIANTE;

  const enviar = async (ev: FormEvent) => {
    ev.preventDefault();
    setTentativa((n) => n + 1);
    if (!usuario.trim() || !senha) {
      setErro({ codigo: 'vazio', campo: usuario.trim() ? 'senha' : 'usuario' });
      return;
    }
    setEnviando(true);
    setErro(null);
    try {
      await entrar(usuario.trim(), senha);
      entrou();
    } catch (e) {
      const c = e instanceof ErroApi ? e.codigo : '';
      setErro({
        codigo: c === 'invalid_credentials' || c === 'too_many_attempts' ? c : 'rede',
        campo: 'senha',
      });
    } finally {
      setEnviando(false);
    }
  };

  const msg = erro && TEXTOS[v.texto][erro.codigo];
  const noCampo = v.erro === 'campo' || v.erro === 'treme';
  const erroEm = (c: 'usuario' | 'senha') =>
    noCampo && erro?.campo === c ? (msg ?? undefined) : undefined;

  const caixaErro: ReactNode =
    msg && !noCampo ? (
      v.erro === 'alerta' ? (
        <div role="alert" className="login-erro">
          <Alerta tom="erro" titulo={msg} />
        </div>
      ) : (
        <p role="alert" className="login-erro login-erro--faixa">
          <Icone nome="alert" tamanho={16} />
          {msg}
        </p>
      )
    ) : null;

  const marca = (claro: boolean) =>
    v.logo === 'icone' ? (
      <IconeApp tamanho={claro ? 56 : 64} className={claro ? undefined : 'login-logo-contorno'} />
    ) : v.logo === 'glifo' ? (
      <span className="login-glifo" data-claro={claro ? '' : undefined}>
        <Icone nome="chart" tamanho={claro ? 40 : 56} />
      </span>
    ) : null;

  return (
    <main className="login login-host">
      <div
        className="login-v"
        data-painel={v.painel}
        data-logo={v.logo}
        data-botao={v.botao}
        data-topo={v.topo}
        data-erro={v.erro}
      >
        <aside className="login-marca">
          {v.painel === 'pattern' && <span className="login-padrao" aria-hidden="true" />}
          {v.painel === 'cobrinha' && <Cobrinha posicao="atravessa" cor="#fff" />}
          <div className="login-marca-txt">
            {marca(v.painel === 'claro')}
            <p className="login-marca-nome">GEG Tracker</p>
            <p className="login-marca-frase">Tarefas, hábitos e objetivos do mês num lugar só.</p>
          </div>
        </aside>

        <div className="login-lado">
          {v.topo === 'pattern' && (
            <div className="login-faixa" aria-hidden="true">
              <span className="login-padrao" />
            </div>
          )}
          <form
            key={v.erro === 'treme' && erro ? tentativa : undefined}
            className="login-form"
            data-treme={v.erro === 'treme' && erro ? '' : undefined}
            onSubmit={enviar}
            noValidate
          >
            {v.topo === 'cobrinha' && (
              <span className="login-cobra">
                <Cobrinha posicao="linha" />
              </span>
            )}
            <header className="login-cab">
              <span className="login-cab-logo">
                <IconeApp tamanho={56} />
              </span>
              <h1>
                <span className="login-cab-nome">GEG Tracker</span>
                <span className="login-cab-entrar">Entrar</span>
              </h1>
              <p className="login-cab-frase">Entre para ver o seu dia.</p>
            </header>
            <div className="login-campos">
              <Campo
                rotulo="Usuário"
                valor={usuario}
                aoMudar={setUsuario}
                autoComplete="username"
                autoCapitalize="none"
                autoFocus
                erro={erroEm('usuario')}
                className={erroEm('usuario') ? 'login-erro' : undefined}
              />
              <Campo
                rotulo="Senha"
                type={ver ? 'text' : 'password'}
                valor={senha}
                aoMudar={setSenha}
                autoComplete="current-password"
                erro={erroEm('senha')}
                className={erroEm('senha') ? 'login-erro' : undefined}
                fim={
                  <button
                    type="button"
                    className="login-ver"
                    aria-pressed={ver}
                    onClick={() => setVer((x) => !x)}
                  >
                    {ver ? 'Ocultar' : 'Mostrar'}
                  </button>
                }
              />
              {noCampo && msg && (
                <p className="login-oculto" role="alert">
                  {msg}
                </p>
              )}
            </div>
            {caixaErro}
            <div className="login-acao">
              <Botao type="submit" largo tamanho="grande" carregando={enviando}>
                {enviando ? 'Entrando…' : 'Entrar'}
              </Botao>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
