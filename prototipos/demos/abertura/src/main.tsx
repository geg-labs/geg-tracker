import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@geg-labs/react/styles.css';
import '../../src/app.css';
import './extra.css';
import { GegProvider, Segmentado } from '@geg-labs/react';
import { perfilCom } from '../../src/marca/cores';
import { Abertura, type Versao } from './abertura';
import claro from './inicio-claro.png';
import escuro from './inicio-escuro.png';

type Tema = 'claro' | 'escuro';
const VERSOES: [Versao, string, string][] = [
  ['A', 'O laranja se abre', 'As cobrinhas abrem o laranja e o app aparece por trás. É o contrário da animação de entrar do login.'],
  ['B', 'Cobrinhas atravessam', 'As cobrinhas passam por trás da marca, o nome aparece e a tela dá lugar ao app.'],
  ['C', 'As barras crescem', 'Fundo da cor do app. As três barras da marca sobem uma a uma, e o nome vem depois.'],
];

function Celular({ v, nome, tema }: { v: Versao; nome: string; tema: Tema }) {
  const [n, setN] = useState(0);
  const caixa = useRef<HTMLButtonElement>(null);
  /* Toca quando aparece na tela (no celular, um fica embaixo do outro). */
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => e!.isIntersecting && setN((x) => x + 1), { threshold: 0.6 });
    o.observe(caixa.current!);
    return () => o.disconnect();
  }, []);
  return (
    <button ref={caixa} type="button" className="cel" aria-label={`Repetir: ${nome}`} onClick={() => setN(n + 1)}>
      <img src={tema === 'claro' ? claro : escuro} alt="Tela Início do app" />
      <Abertura key={`${n}${tema}`} v={v} />
    </button>
  );
}

function Pagina() {
  const [tema, setTema] = useState<Tema>('claro');
  return (
    <GegProvider perfil={perfilCom('laranja')} tema={tema} className="pagina">
      <header>
        <div>
          <h1>Abertura do app</h1>
          <p>Toque em um celular para ver de novo.</p>
        </div>
        <Segmentado
          rotulo="Tema"
          valor={tema}
          aoMudar={(x) => setTema(x as Tema)}
          opcoes={[
            { valor: 'claro', rotulo: 'Claro' },
            { valor: 'escuro', rotulo: 'Escuro' },
          ]}
        />
      </header>
      <div className="versoes">
        {VERSOES.map(([v, nome, texto]) => (
          <section key={v}>
            <Celular v={v} nome={nome} tema={tema} />
            <h2>
              {v} · {nome}
            </h2>
            <p>{texto}</p>
          </section>
        ))}
      </div>
    </GegProvider>
  );
}
createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Pagina />
  </StrictMode>,
);
