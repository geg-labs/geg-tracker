/** Entrar: usuário e senha (cookie de sessão na mesma origem). Erros no formato do DS: o que houve · o que fazer.
 *
 * Refinamento em validação (rodada 1, demo em prototipos/demos/login): `definirVarianteLogin` troca entre a tela
 * atual (padrão, até a escolha) e três versões novas. Os rótulos dos campos, o botão "Entrar" e a classe
 * `login-erro` são os mesmos em todas, para o e2e valer em qualquer uma. */
import { Alerta, Botao, Campo, IconeApp } from '@geg-labs/react';
import { useState, type FormEvent } from 'react';
import { api, ErroApi } from './dados/api';
import './login.css';

/** atual · A caixa refinada · B dividida (marca ao lado no computador) · C mínima (botão preso embaixo no celular). */
export type VarianteLogin = 'atual' | 'caixa' | 'dividida' | 'minima';
let VARIANTE: VarianteLogin = 'atual';
export const definirVarianteLogin = (v: VarianteLogin) => {
  VARIANTE = v;
};

/** O que houve · o que fazer. */
type Erro = [string, string];
const ERROS: Record<string, Erro> = {
  vazio: ['Faltou o usuário ou a senha', 'preencha os dois'],
  invalid_credentials: ['Usuário ou senha não conferem', 'confira e tente de novo'],
  too_many_attempts: ['Muitas tentativas', 'espere 15 minutos e tente de novo'],
  rede: ['Não deu para entrar', 'verifique a conexão e tente de novo'],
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
  const [erro, setErro] = useState<Erro | null>(null);
  const [enviando, setEnviando] = useState(false);
  const v = VARIANTE;

  const enviar = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!usuario.trim() || !senha) {
      setErro(ERROS.vazio!);
      return;
    }
    setEnviando(true);
    setErro(null);
    try {
      await entrar(usuario.trim(), senha);
      entrou();
    } catch (e) {
      const codigo = e instanceof ErroApi ? e.codigo : '';
      setErro(ERROS[codigo] ?? ERROS.rede!);
    } finally {
      setEnviando(false);
    }
  };

  const campos = (
    <>
      <Campo
        rotulo="Usuário"
        valor={usuario}
        aoMudar={setUsuario}
        autoComplete="username"
        autoCapitalize="none"
        autoFocus
      />
      <Campo
        rotulo="Senha"
        type={ver ? 'text' : 'password'}
        valor={senha}
        aoMudar={setSenha}
        autoComplete="current-password"
        fim={
          v === 'atual' ? undefined : (
            <button
              type="button"
              className="login-ver"
              aria-pressed={ver}
              onClick={() => setVer((x) => !x)}
            >
              {ver ? 'Ocultar' : 'Mostrar'}
            </button>
          )
        }
      />
    </>
  );
  const botao = (
    <Botao type="submit" largo tamanho={v === 'atual' ? undefined : 'grande'} carregando={enviando}>
      {enviando && v !== 'atual' ? 'Entrando…' : 'Entrar'}
    </Botao>
  );

  if (v === 'atual')
    return (
      <main className="login">
        <form className="login-caixa" onSubmit={enviar} noValidate>
          <IconeApp tamanho={56} />
          <h1>GEG Tracker</h1>
          {campos}
          {erro && (
            <p className="login-erro" role="alert">
              {erro[0]} · {erro[1]}
            </p>
          )}
          {botao}
        </form>
      </main>
    );

  const aviso = erro && (
    <div role="alert">
      <Alerta tom="erro" titulo={erro[0]} className="login-erro">
        {erro[1][0]!.toUpperCase() + erro[1].slice(1)}.
      </Alerta>
    </div>
  );

  return (
    <main className="login login-host">
      <div className="login-v" data-v={v}>
        {v === 'dividida' && (
          <aside className="login-marca">
            <IconeApp tamanho={48} />
            <p className="login-marca-nome">GEG Tracker</p>
            <p className="login-marca-frase">Tarefas, hábitos e objetivos do mês num lugar só.</p>
          </aside>
        )}
        <form className="login-form" onSubmit={enviar} noValidate>
          {v !== 'dividida' && (
            <header className="login-cab">
              <IconeApp tamanho={v === 'minima' ? 44 : 56} />
              {v === 'caixa' && (
                <>
                  <h1>GEG Tracker</h1>
                  <p>Entre para ver o seu dia.</p>
                </>
              )}
              {v === 'minima' && <h1 className="login-oculto">GEG Tracker</h1>}
            </header>
          )}
          {v === 'dividida' && (
            <header className="login-cab login-cab--form">
              <h1>Entrar</h1>
              <p>Use o usuário e a senha que você criou.</p>
            </header>
          )}
          <div className="login-campos">{campos}</div>
          {aviso}
          <div className="login-acao">{botao}</div>
        </form>
      </div>
    </main>
  );
}
