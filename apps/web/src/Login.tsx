/** Entrar: usuário e senha (cookie de sessão na mesma origem). Erros no formato do DS: o que houve · o que fazer. */
import { Botao, Campo, IconeApp } from '@geg-labs/react';
import { useState, type FormEvent } from 'react';
import { api, ErroApi } from './dados/api';

export function Login({ entrou }: { entrou: () => void }) {
  const [usuario, setUsuario] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!usuario.trim() || !senha) {
      setErro('Faltou o usuário ou a senha · preencha os dois');
      return;
    }
    setEnviando(true);
    setErro(null);
    try {
      await api.entrar(usuario.trim(), senha);
      entrou();
    } catch (e) {
      const codigo = e instanceof ErroApi ? e.codigo : '';
      setErro(
        codigo === 'invalid_credentials'
          ? 'Usuário ou senha não conferem · confira e tente de novo'
          : codigo === 'too_many_attempts'
            ? 'Muitas tentativas · espere 15 minutos e tente de novo'
            : 'Não deu para entrar · verifique a conexão e tente de novo',
      );
    } finally {
      setEnviando(false);
    }
  };

  return (
    <main className="login">
      <form className="login-caixa" onSubmit={enviar} noValidate>
        <IconeApp tamanho={56} />
        <h1>GEG Tracker</h1>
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
          type="password"
          valor={senha}
          aoMudar={setSenha}
          autoComplete="current-password"
        />
        {erro && (
          <p className="login-erro" role="alert">
            {erro}
          </p>
        )}
        <Botao type="submit" largo carregando={enviando}>
          Entrar
        </Botao>
      </form>
    </main>
  );
}
