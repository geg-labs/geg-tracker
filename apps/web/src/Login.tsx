/** Entrar: usuário e senha (cookie de sessão na mesma origem).
 *
 * Decidido com o usuário (rodadas 1–2): caixa no celular e dividida no computador; painel com a cobrinha
 * (agora deslizando devagar) e só o glifo; botão pílula do DS; erro de campo no próprio campo; texto direto.
 * Rodada 3, decidido: celular centralizado; cobrinhas dentro do botão (hover discreto e mexidinha no clique);
 * ao entrar, as cobrinhas engrossam até cobrir a tela (A2).
 * Rodada 4 (análise de 2026-12-21, ANALISE_USUARIO §3b), em aberto (`definirVarianteLogin`, demo em
 * prototipos/demos/login): a logo com o nome, o olho × texto para ver a senha, a frase, as cobrinhas do botão
 * e a duração da entrada; e onde ficam os erros que não são de um campo. Já valem em todas: o autopreenchimento
 * sem o fundo azul do navegador, a saída suave do hover, o movimento enquanto o botão está pressionado e a carga
 * dos dados em paralelo com a entrada. Os rótulos dos campos, o botão "Entrar" e a classe `login-erro` valem em
 * todas, para o e2e. */
import { Botao, Campo, Icone } from '@geg-labs/react';
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { api, ErroApi } from './dados/api';
import { Cobras } from './marca/cobras';
import { Glifo, Logo } from './marca/logo';
import './login.css';

export interface VarianteLogin {
  /** Erros sem campo (muitas tentativas, sem conexão): faixa acima do botão, linha sob o botão, ou no topo. */
  geral: 'faixa' | 'abaixo' | 'topo';
  /** Logo com o nome: G1 lado a lado, G2 ícone maior com o nome embaixo num bloco, G3 glifo pequeno antes do nome. */
  logo: 'lado' | 'bloco' | 'glifo';
  /** Ver a senha: O1 ícone de olho, O2 texto. */
  ver: 'olho' | 'texto';
  /** Frase sob o título: F1 nenhuma, F2 o que o app reúne, F3 boas-vindas. */
  frase: 'nenhuma' | 'reune' | 'volta';
  /** Cobrinhas do botão: B1 só no hover, B2 sempre, discretas, por baixo do texto. */
  cobras: 'hover' | 'sempre';
  /** Entrada: V1 ~650 ms, V2 ~800 ms. */
  entrada: 'rapida' | 'media';
}
let VARIANTE: VarianteLogin = {
  geral: 'faixa',
  logo: 'lado',
  ver: 'olho',
  frase: 'nenhuma',
  cobras: 'hover',
  entrada: 'rapida',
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

const FRASES: Record<VarianteLogin['frase'], string | null> = {
  nenhuma: null,
  reune: 'Tarefas, hábitos e objetivos num lugar só.',
  volta: 'Bom te ver de novo.',
};

/** Duração da entrada: as cobrinhas engrossam até cobrir a tela e o fundo assenta (os tempos do CSS escalam). */
const ENTRADA_MS: Record<VarianteLogin['entrada'], number> = { rapida: 650, media: 800 };

/** Olho (ver a senha) no traço dos ícones do DS; riscado quando a senha está à mostra. */
function Olho({ riscado }: { riscado: boolean }) {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {riscado && <path d="M4 4l16 16" />}
    </svg>
  );
}

/** Mexidinha das cobrinhas do botão a cada clique (sem remontar, para não pularem de lugar). */
const PULSO: Keyframe[] = [
  { transform: 'translateX(0) scaleY(1)' },
  { transform: 'translateX(-10px) scaleY(1.18)', offset: 0.3 },
  { transform: 'translateX(6px) scaleY(0.94)', offset: 0.65 },
  { transform: 'translateX(0) scaleY(1)' },
];
const reduzido = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Login({
  entrou,
  autenticou,
  entrar = (u, s) => api.entrar(u, s),
}: {
  entrou: () => void;
  /** Usuário e senha aceitos: a animação de entrar começa e a carga do app pode começar junto. */
  autenticou?: () => void;
  /** Para as demonstrações: substitui a chamada à API. */
  entrar?: (usuario: string, senha: string) => Promise<unknown>;
}) {
  const [usuario, setUsuario] = useState('');
  const [senha, setSenha] = useState('');
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState<{ codigo: CodigoErro; lugar: Lugar } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [entrando, setEntrando] = useState(false);
  const cobrasBotao = useRef<HTMLSpanElement>(null);
  const fim = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(fim.current), []);
  const v = VARIANTE;

  const enviar = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!reduzido())
      cobrasBotao.current?.animate(PULSO, {
        duration: 560,
        easing: 'cubic-bezier(0.3, 0, 0.2, 1)',
      });
    if (!usuario.trim() || !senha) {
      setErro({ codigo: 'vazio', lugar: usuario.trim() ? 'senha' : 'usuario' });
      return;
    }
    setEnviando(true);
    setErro(null);
    try {
      await entrar(usuario.trim(), senha);
      autenticou?.();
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
      <div className="login-v" data-logo={v.logo}>
        <aside className="login-marca">
          <Cobras movimento="deriva" />
          <div className="login-marca-txt">
            <p className="login-marca-nome">
              <span className="login-glifo">
                <Glifo tamanho={v.logo === 'glifo' ? 30 : v.logo === 'bloco' ? 60 : 40} />
              </span>
              GEG Tracker
            </p>
            <p className="login-marca-frase">Tarefas, hábitos e objetivos do mês num lugar só.</p>
          </div>
        </aside>

        <div className="login-lado">
          <form className="login-form" onSubmit={enviar} noValidate>
            <header className="login-cab">
              <h1>
                <span className="login-cab-nome">
                  {v.logo === 'glifo' ? (
                    <span className="login-cab-glifo">
                      <Glifo tamanho={22} />
                    </span>
                  ) : (
                    <Logo tamanho={v.logo === 'bloco' ? 64 : 40} />
                  )}
                  GEG Tracker
                </span>
                <span className="login-cab-entrar">Entrar</span>
              </h1>
              {FRASES[v.frase] && <p className="login-cab-frase">{FRASES[v.frase]}</p>}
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
                  v.ver === 'olho' ? (
                    <button
                      type="button"
                      className="login-ver login-ver--olho"
                      aria-label={ver ? 'Ocultar senha' : 'Mostrar senha'}
                      title={ver ? 'Ocultar senha' : 'Mostrar senha'}
                      onClick={() => setVer((x) => !x)}
                    >
                      <Olho riscado={ver} />
                    </button>
                  ) : (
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
                <span className="login-botao-fundo" data-cobras={v.cobras} ref={cobrasBotao}>
                  <Cobras className="login-botao-cobras" movimento="deriva" />
                </span>
                <span className="login-botao-txt">{enviando ? 'Entrando…' : 'Entrar'}</span>
              </Botao>
            </div>
            {v.geral === 'abaixo' && geral}
          </form>
        </div>
      </div>
      {entrando && (
        <div
          className="login-entrada"
          aria-hidden="true"
          style={{ '--k': ENTRADA_MS[v.entrada] / 1000 } as CSSProperties}
        >
          <Cobras movimento="desenho" largura={1.4} />
        </div>
      )}
    </main>
  );
}
