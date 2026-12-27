/**
 * Prende cada `:hover` do CSS (o nosso e o do DS) a `html[data-mouse]`, sem mudar o peso do seletor. `(hover: hover)` das
 * media queries fica como está: em alguns celulares ela diz que há mouse, por isso não basta.
 */
export const soComMouse = (css: string) =>
  css.replace(/(?<!hover\s*):hover(?![\w-])/g, ':where([data-mouse] *):hover');
