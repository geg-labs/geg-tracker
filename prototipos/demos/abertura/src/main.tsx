import { type CSSProperties, StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@geg-labs/react/styles.css';
import '../../src/app.css';
import './extra.css';
import { GegProvider, Segmentado } from '@geg-labs/react';
import { CORES, type CorPrincipal, perfilCom } from '../../src/marca/cores';
import { Abertura, type Versao } from './abertura';
import claro from './inicio-claro.png';
import escuro from './inicio-escuro.png';

type Tema = 'claro' | 'escuro';
const VERSOES: [Versao, string, string][] = [
  ['1', 'Como estava', 'As cobrinhas claras passam com o nome. Depois a tela se abre por dentro delas.'],
  ['2', 'Em ondas', 'O contorno tem três tons, que se espalham um atrás do outro enquanto o app aparece.'],
  ['3', 'Uma cobra só', 'O mesmo rastro claro, numa cobra comprida que contorna a marca e o nome.'],
  ['4', 'O app vem atrás', 'As cobrinhas claras vão na frente e o app entra pelo caminho delas, na mesma direção.'],
];

function Celular({ v, nome, tema, cor }: { v: Versao; nome: string; tema: Tema; cor: CorPrincipal }) {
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
      <Abertura key={`${n}${tema}${cor}`} v={v} />
    </button>
  );
}

function Pagina() {
  const [tema, setTema] = useState<Tema>('claro');
  const [cor, setCor] = useState<CorPrincipal>('laranja');
  return (
    <GegProvider perfil={perfilCom(cor)} tema={tema} className="pagina" style={{ '--marca-base': CORES[cor].base } as CSSProperties}>
      <header>
        <div>
          <h1>Abertura do app</h1>
          <p>Variações da A3. Toque em um celular para ver de novo.</p>
        </div>
        <div className="cores" role="radiogroup" aria-label="Cor principal">
          {(Object.keys(CORES) as CorPrincipal[]).map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={c === cor}
              aria-label={CORES[c].nome}
              title={CORES[c].nome}
              style={{ background: CORES[c].base }}
              onClick={() => setCor(c)}
            />
          ))}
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
            <Celular v={v} nome={nome} tema={tema} cor={cor} />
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
