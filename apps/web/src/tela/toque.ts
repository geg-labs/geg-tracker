/**
 * Resposta ao toque, igual no app inteiro: o que foi tocado clareia e volta, na forma dele, sem a caixa que o Android põe
 * por padrão (`toque.css`). Também diz ao CSS se a pessoa está com o mouse (`html[data-mouse]`): é quando o `:hover` vale.
 */
const TOCAVEL =
  'button, a[href], summary, label, [role=button], [role=option], [role=radio], [role=tab], [role=menuitem], [role=menuitemradio], [role=menuitemcheckbox], [role=checkbox], [role=switch]';

/** O menor elemento tocável em volta; sem um, o maior bloco com cursor de clique (a linha que abre a tarefa). */
export function alvoDoToque(e: Element): HTMLElement | null {
  if (e.closest('input:not([type=checkbox], [type=radio]), textarea, select, [contenteditable]'))
    return null;
  // O título abre a tarefa, como o resto da linha: responde a linha toda.
  const t = e.closest('.ln-abrir')?.closest<HTMLElement>('.ln') ?? e.closest<HTMLElement>(TOCAVEL);
  if (t) return t.matches(':disabled, [aria-disabled=true]') ? null : t;
  let achou: HTMLElement | null = null;
  for (let x: Element | null = e; x instanceof HTMLElement; x = x.parentElement) {
    if (getComputedStyle(x).cursor !== 'pointer') break;
    achou = x;
  }
  return achou;
}

export function prepararToque(): void {
  const raiz = document.documentElement;
  raiz.toggleAttribute('data-mouse', matchMedia('(hover: hover) and (pointer: fine)').matches);
  const quem = (e: PointerEvent) => raiz.toggleAttribute('data-mouse', e.pointerType === 'mouse');
  addEventListener('pointerdown', quem, { capture: true, passive: true });
  // Só um mouse que andou: o navegador inventa "movimentos" parados quando a tela muda sob o ponteiro.
  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) quem(e);
    },
    { capture: true, passive: true },
  );

  const parado = () =>
    matchMedia('(prefers-reduced-motion: reduce)').matches ||
    !!document.querySelector('.app-raiz[data-anim=nenhuma]');
  addEventListener(
    'click',
    (e) => {
      // Teclado e leitor de tela também geram "click", sem ponteiro.
      if ((e as PointerEvent).pointerType !== 'touch' || !(e.target instanceof Element)) return;
      const alvo = parado() ? null : alvoDoToque(e.target);
      if (!alvo) return;
      const cheia = Number(getComputedStyle(alvo).opacity);
      alvo.animate([{ opacity: Math.min(0.5, cheia) }, { opacity: cheia }], {
        duration: 280,
        easing: 'ease-out',
      });
    },
    { capture: true, passive: true },
  );
}
