/**
 * Abertura do app (Android e site instalado), escolhida em 2026-12-26 na demo `prototipos/demos/abertura`: na cor principal da
 * pessoa, as cobrinhas claras atravessam com a marca e o nome e vão embora, enquanto a cor esmaece e dá lugar ao app.
 * Começa igual ao que o Android mostra ao tocar no ícone (a cor com a marca no centro). Não atrasa: toca durante a
 * carga e, se ela demorar, as cobrinhas passam de novo.
 */
import { tracosCobrinha } from '@geg-labs/core';
import { useEffect, useState, type CSSProperties } from 'react';
import { CORES, type CorPrincipal } from '../marca/cores';
import { Glifo } from '../marca/logo';
import { corAbertura, NATIVO, telaPronta } from '../nativo/nativo';
import './abertura.css';

const CHAVE = 'geg-cor';
const { caixa, tracos } = tracosCobrinha('atravessa', 0.3, 20);
/** Tempo das cobrinhas na tela antes de a cor começar a sair, e quanto dura a saída (igual ao CSS). */
const MINIMO = 900;
const SAIDA = 340;

/** Última cor usada neste aparelho: a preferência da conta só chega depois da abertura. */
export function corGuardada(): CorPrincipal {
  try {
    const c = localStorage.getItem(CHAVE);
    if (c && Object.hasOwn(CORES, c)) return c as CorPrincipal;
  } catch {
    // sem armazenamento: a cor padrão
  }
  return 'laranja';
}
export function guardarCor(c: CorPrincipal): void {
  try {
    localStorage.setItem(CHAVE, c);
  } catch {
    // idem
  }
  corAbertura(c);
}

export const comAbertura = () => NATIVO || window.matchMedia('(display-mode: standalone)').matches;

export function Abertura({
  carregou,
  saindo,
  fim,
}: {
  carregou: boolean;
  saindo: () => void;
  fim: () => void;
}) {
  const [cor] = useState(corGuardada);
  const [minimo, setMinimo] = useState(false);
  const sai = carregou && minimo;
  useEffect(() => {
    // Dois quadros: a tela já foi pintada quando a abertura do sistema sai.
    const q = requestAnimationFrame(() => requestAnimationFrame(telaPronta));
    const x = setTimeout(() => setMinimo(true), MINIMO);
    return () => {
      cancelAnimationFrame(q);
      clearTimeout(x);
    };
  }, []);
  useEffect(() => {
    if (!sai) return;
    saindo();
    const x = setTimeout(fim, SAIDA);
    return () => clearTimeout(x);
  }, [sai]);
  return (
    <div
      className={`ab${sai ? ' ab--sai' : ''}`}
      style={{ background: CORES[cor].base }}
      role="status"
      aria-label="Abrindo o GEG Tracker"
    >
      <svg
        viewBox={`0 0 ${caixa[0]} ${caixa[1]}`}
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        {tracos.map((t, i) => (
          <path key={i} d={t.d} pathLength={1} style={{ '--i': i } as CSSProperties} />
        ))}
      </svg>
      <div className="ab-marca" aria-hidden="true">
        <Glifo tamanho={84} />
        <p>GEG Tracker</p>
      </div>
    </div>
  );
}
