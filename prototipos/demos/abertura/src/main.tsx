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
  ['A1', 'Como estava', 'Duas cobrinhas atravessam e engordam até o app tomar a tela.'],
  ['A2', 'Uma cobra só', 'Uma cobra comprida desce a tela em S e engorda até abrir tudo.'],
  ['A3', 'Rastro claro', 'As cobrinhas claras passam primeiro, com o nome do app. Depois a tela se abre por dentro delas.'],
  ['A4', 'Em duas partes', 'Uma cobrinha corta a tela no meio, e o laranja sai para cima e para baixo.'],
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
          <p>Variações da A. Toque em um celular para ver de novo.</p>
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
