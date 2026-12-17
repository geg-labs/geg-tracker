/** Entrar: usuário e senha (cookie de sessão na mesma origem).
 *
 * Decidido com o usuário (rodadas 1–2): caixa no celular e dividida no computador; painel com a cobrinha
 * (agora deslizando devagar) e só o glifo; botão pílula do DS; erro de campo no próprio campo; texto direto.
 * Rodada 3, em aberto (`definirVarianteLogin`, demo em prototipos/demos/login): onde ficam os erros que não
 * são de um campo, e a animação de entrar. Celular centralizado e cobrinhas
 * dentro do botão no hover também decididos (rodada 3). Os rótulos dos campos, o
 * botão "Entrar" e a classe `login-erro` valem em todas, para o e2e. */
import { Botao, Campo, Icone, IconeApp } from '@geg-labs/react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, ErroApi } from './dados/api';
import { Cobras } from './marca/cobras';
import './login.css';

export interface VarianteLogin {
  /** Erros sem campo (muitas tentativas, sem conexão): faixa acima do botão, linha sob o botão, ou no topo. */
  geral: 'faixa' | 'abaixo' | 'topo';
  /** Ao entrar: cobrinhas traçadas na tela, cobrinhas que engrossam até cobrir, ou sem animação. */
  entrada: 'desenha' | 'cobre' | 'nenhuma';
}
let VARIANTE: VarianteLogin = {
  geral: 'faixa',
  entrada: 'desenha',
};
export const definirVarianteLogin = (v: VarianteLogin) => {
  VARIANTE = v;
};

type CodigoErro = 'vazio' | 'invalid_credentials' | 'too_many_attempts' | 'rede';
const TEXTOS: Record<CodigoErro, string> = {
  vazio: 'Preencha o usuário e a senha.',
  invalid_credentials: 'Usuário ou senha incorretos.',
  too_many_attempts: 'Muitas tentativas. Tente de novo em 15 minutos.',
  rede: 'Sem conexão. Tente de novo.',
};
/** Onde o erro aparece: num campo (vazio, credenciais) ou no formulário (os que não dependem do que foi digitado). */
type Lugar = 'usuario' | 'senha' | 'geral';

const ENTRADA_MS = { desenha: 950, cobre: 1000, nenhuma: 0 } as const;
const reduzido = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  const [erro, setErro] = useState<{ codigo: CodigoErro; lugar: Lugar } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [entrando, setEntrando] = useState(false);
  /** Conta os cliques em Entrar: cada um remonta as cobrinhas do botão, que dão uma mexidinha. */
  const [pulso, setPulso] = useState(0);
  const fim = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(fim.current), []);
  const v = VARIANTE;

  const enviar = async (ev: FormEvent) => {
    ev.preventDefault();
    setPulso((n) => n + 1);
    if (!usuario.trim() || !senha) {
      setErro({ codigo: 'vazio', lugar: usuario.trim() ? 'senha' : 'usuario' });
      return;
    }
    setEnviando(true);
    setErro(null);
    try {
      await entrar(usuario.trim(), senha);
      const ms = reduzido() ? 0 : ENTRADA_MS[v.entrada];
      if (!ms) return entrou();
      setEntrando(true);
      fim.current = setTimeout(entrou, ms);
    } catch (e) {
      const c = e instanceof ErroApi ? e.codigo : '';
      setErro(
        c === 'invalid_credentials'
          ? { codigo: c, lugar: 'senha' }
          : { codigo: c === 'too_many_attempts' ? c : 'rede', lugar: 'geral' },
      );
    } finally {
      setEnviando(false);
    }
  };

  const noCampo = (l: 'usuario' | 'senha') => (erro?.lugar === l ? TEXTOS[erro.codigo] : undefined);
  const geral = erro?.lugar === 'geral' && (
    <p role="alert" className="login-erro login-erro--geral" data-onde={v.geral}>
      <Icone nome="alert" tamanho={16} />
      {TEXTOS[erro.codigo]}
    </p>
  );

  return (
    <main className="login login-host">
      <div className="login-v">
        <aside className="login-marca">
          <Cobras movimento="deriva" />
          <div className="login-marca-txt">
            <span className="login-glifo">
              <Icone nome="chart" tamanho={56} />
            </span>
            <p className="login-marca-nome">GEG Tracker</p>
            <p className="login-marca-frase">Tarefas, hábitos e objetivos do mês num lugar só.</p>
          </div>
        </aside>

        <div className="login-lado">
          <form className="login-form" onSubmit={enviar} noValidate>
            <header className="login-cab">
              <span className="login-cab-logo">
                <IconeApp tamanho={48} />
              </span>
              <h1>
                <span className="login-cab-nome">GEG Tracker</span>
                <span className="login-cab-entrar">Entrar</span>
              </h1>
              <p className="login-cab-frase">Entre para ver o seu dia.</p>
            </header>
            {v.geral === 'topo' && geral}
            <div className="login-campos">
              <Campo
                rotulo="Usuário"
                valor={usuario}
                aoMudar={setUsuario}
                autoComplete="username"
                autoCapitalize="none"
                autoFocus
                erro={noCampo('usuario')}
                className={noCampo('usuario') ? 'login-erro' : undefined}
              />
              <Campo
                rotulo="Senha"
                type={ver ? 'text' : 'password'}
                valor={senha}
                aoMudar={setSenha}
                autoComplete="current-password"
                erro={noCampo('senha')}
                className={noCampo('senha') ? 'login-erro' : undefined}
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
              {erro && erro.lugar !== 'geral' && (
                <p className="login-oculto" role="alert">
                  {TEXTOS[erro.codigo]}
                </p>
              )}
            </div>
            {v.geral === 'faixa' && geral}
            <div className="login-acao">
              <Botao
                type="submit"
                largo
                tamanho="grande"
                carregando={enviando}
                className="login-botao"
              >
                <Cobras
                  key={pulso}
                  className={`login-botao-cobras${pulso ? ' login-botao-cobras--pulso' : ''}`}
                  movimento="deriva"
                />
                <span className="login-botao-txt">{enviando ? 'Entrando…' : 'Entrar'}</span>
              </Botao>
            </div>
            {v.geral === 'abaixo' && geral}
          </form>
        </div>
      </div>
      {entrando && (
        <div className="login-entrada" data-tipo={v.entrada} aria-hidden="true">
          <Cobras movimento="desenho" largura={v.entrada === 'cobre' ? 1.4 : 0.8} />
        </div>
      )}
    </main>
  );
}
