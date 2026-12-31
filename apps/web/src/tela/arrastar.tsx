/* Arrastar uma subtarefa entre as irmãs de mesma prioridade. No computador, puxar a linha com o mouse; no celular,
segurar e mover (soltar sem mover abre o menu da linha). O movimento é direto no DOM: o React só entra ao soltar. */
import type { MouseEvent, PointerEvent as PE } from 'react';
import './arrastar.css';

const LIMIAR = 5;
const SEGURAR = 450;
/** Onde o mouse já faz outra coisa. */
const FORA =
  'input, textarea, label, [role=menu], [role=dialog], .st-ancora, .ln-prio, button.ln-exp, .rg-caixa, .painel, .folha';

const listas = new WeakSet<Element>();
let solta: HTMLElement | null = null;

/** Com o dedo segurando, a página não rola. Precisa estar na lista antes do toque começar. */
function segurarRolagem(li: HTMLElement) {
  const ul = li.parentElement;
  if (!ul || listas.has(ul)) return;
  listas.add(ul);
  const parar = (e: Event) => {
    if (solta && e.cancelable) e.preventDefault();
  };
  ul.addEventListener('touchmove', parar, { passive: false });
  ul.addEventListener('touchend', parar, { passive: false });
}

function comecar(
  ev: PE<HTMLElement>,
  li: HTMLElement,
  toque: boolean,
  mover: (vizinha: string) => void,
  menu?: (li: HTMLElement) => void,
) {
  const { clientX: x0, clientY: y0, pointerId } = ev;
  const ul = li.parentElement!;
  let itens: HTMLElement[] = [];
  let caixas: DOMRect[] = [];
  let topo = 0;
  let de = 0;
  let para = 0;
  let mexeu = false;
  const espera = toque ? window.setTimeout(() => erguer(), SEGURAR) : 0;

  const erguer = () => {
    itens = [...ul.children].filter(
      (x): x is HTMLElement => x instanceof HTMLElement && x.dataset.grupo === li.dataset.grupo,
    );
    caixas = itens.map((x) => x.getBoundingClientRect());
    topo = ul.getBoundingClientRect().top;
    de = para = itens.indexOf(li);
    if (de < 0) return acabar();
    solta = li;
    li.dataset.solta = '';
    ul.dataset.arrastando = '';
    if (toque) navigator.vibrate?.(8);
  };
  const andar = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return;
    const longe = Math.hypot(e.clientX - x0, e.clientY - y0) > (toque ? 8 : LIMIAR);
    if (!solta) {
      if (!longe) return;
      // O dedo andou antes de segurar: é rolagem.
      if (toque) return acabar();
      erguer();
      if (!solta) return;
    }
    if (!mexeu && !longe) return;
    mexeu = true;
    const c = caixas[de]!;
    const rolou = ul.getBoundingClientRect().top - topo;
    const d = Math.max(
      caixas[0]!.top - c.top,
      Math.min(e.clientY - y0 - rolou, caixas.at(-1)!.bottom - c.bottom),
    );
    // Troca quando a borda da frente passa do meio da vizinha.
    para = de;
    caixas.forEach((r, i) => {
      const m = r.top + r.height / 2;
      if (i < de && c.top + d < m) para = Math.min(para, i);
      if (i > de && c.bottom + d > m) para = i;
    });
    itens.forEach((x, i) => {
      const abre = i > de && i <= para ? -c.height : i < de && i >= para ? c.height : 0;
      x.style.transform = i === de ? `translateY(${d}px)` : abre ? `translateY(${abre}px)` : '';
    });
  };
  const acabar = (ok = false) => {
    clearTimeout(espera);
    window.removeEventListener('pointermove', andar);
    window.removeEventListener('pointerup', soltar);
    window.removeEventListener('pointercancel', cancelar);
    window.removeEventListener('keydown', esc, true);
    if (solta !== li) return;
    const vizinha = itens[para]?.dataset.irma;
    itens.forEach((x) => (x.style.transform = ''));
    delete li.dataset.solta;
    delete ul.dataset.arrastando;
    // O clique que vem ao soltar não abre a tarefa.
    const engolir = (e: Event) => {
      e.stopPropagation();
      e.preventDefault();
    };
    window.addEventListener('click', engolir, true);
    setTimeout(() => {
      window.removeEventListener('click', engolir, true);
      solta = null;
    }, 0);
    if (!ok) return;
    if (para !== de && vizinha) mover(vizinha);
    else if (toque && !mexeu) menu?.(li);
  };
  const soltar = (e: PointerEvent) => e.pointerId === pointerId && acabar(true);
  const cancelar = (e: PointerEvent) => e.pointerId === pointerId && acabar();
  const esc = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || solta !== li) return;
    e.stopPropagation();
    acabar();
  };
  window.addEventListener('pointermove', andar);
  window.addEventListener('pointerup', soltar);
  window.addEventListener('pointercancel', cancelar);
  window.addEventListener('keydown', esc, true);
}

/** O que a linha (`li`) da subtarefa recebe para poder ser arrastada. `mover`: id da irmã em cujo lugar ela foi solta. */
export function arrastavel(
  id: string,
  grupo: number | null,
  celular: boolean,
  mover: (vizinha: string) => void,
  menu?: (li: HTMLElement) => void,
) {
  return {
    'data-irma': id,
    'data-grupo': String(grupo),
    ref: (li: HTMLElement | null) => {
      if (li && celular) segurarRolagem(li);
    },
    // Segurar com o dedo abriria o menu do navegador, que cancela o toque.
    ...(celular && { onContextMenu: (e: MouseEvent) => e.preventDefault() }),
    onPointerDown: (e: PE<HTMLElement>) => {
      const li = e.currentTarget;
      const em = e.target as HTMLElement;
      // Uma subtarefa dentro desta cuida de si mesma.
      if (e.button !== 0 || solta || em.closest(li.tagName) !== li) return;
      const fora = em.closest(FORA);
      if (fora && li.contains(fora)) return;
      comecar(e, li, e.pointerType !== 'mouse', mover, menu);
    },
  };
}

/** Objetivo, item, passo ou hábito: anda inteiro, puxado só pela primeira linha; o que abre embaixo cuida de si. */
export function arrastarLinha(
  id: string,
  celular: boolean,
  mover: (id: string, vizinha: string) => void,
) {
  const a = arrastavel(id, 0, celular, (v) => mover(id, v));
  return {
    ...a,
    onPointerDown: (e: PE<HTMLElement>) => {
      if (e.currentTarget.firstElementChild!.contains(e.target as Node)) a.onPointerDown(e);
    },
  };
}

/** Seis pontos que aparecem ao apontar a linha que se pode arrastar. `fora`: na margem, sem ocupar coluna. */
export const Pega = ({ fora }: { fora?: boolean }) => (
  <svg
    className={fora ? 'ln-pega ln-pega--fora' : 'ln-pega'}
    viewBox="0 0 10 16"
    width="8"
    height="13"
    aria-hidden="true"
  >
    {[3, 8, 13].flatMap((y) =>
      [2.5, 7.5].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.2" />),
    )}
  </svg>
);
