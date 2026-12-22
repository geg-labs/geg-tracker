/* Encaixe de painéis, menus e dicas: nada fica cortado pela borda da tela ou de um contêiner que rola.
Mede o elemento já aberto e, se passar do limite visível, vira para o outro lado (acima/abaixo do gatilho),
reduz a altura máxima (o conteúdo rola) e desliza na horizontal. Proposta ao DS: posicionamento com colisão. */

type Caixa = { top: number; left: number; right: number; bottom: number };

/** Área visível: interseção dos ancestrais que cortam o conteúdo (overflow), até a moldura ou a janela. */
function limites(el: HTMLElement): Caixa {
  const c: Caixa = { top: 0, left: 0, right: window.innerWidth, bottom: window.innerHeight };
  for (let p = el.parentElement; p; p = p.parentElement) {
    const s = getComputedStyle(p);
    if (/(auto|scroll|hidden|clip)/.test(`${s.overflowX} ${s.overflowY}`)) {
      const r = p.getBoundingClientRect();
      c.top = Math.max(c.top, r.top);
      c.left = Math.max(c.left, r.left);
      c.right = Math.min(c.right, r.right);
      c.bottom = Math.min(c.bottom, r.bottom);
    }
    if (p.classList.contains('moldura')) break;
  }
  return c;
}

export function encaixar(el: HTMLElement | null | undefined, margem = 8, primeira = true) {
  if (!el) return;
  const rolagem = el.scrollTop;
  el.style.translate = '';
  el.style.maxHeight = '';
  el.classList.remove('vira');
  // mede sem a escala da animação de entrada; só na primeira vez (desligar e religar recomeçaria a animação)
  const anim = el.style.animation;
  if (primeira) el.style.animation = 'none';
  else
    el.getAnimations().forEach((a) => {
      if (a.playState === 'running') a.finish();
    }); // mede no tamanho final
  const ancora = el.parentElement?.getBoundingClientRect();
  if (!ancora) {
    if (primeira) el.style.animation = anim;
    return;
  }
  const lim = limites(el);
  let r = el.getBoundingClientRect();
  const acima = r.bottom <= ancora.top + 1;
  const espacoBaixo = lim.bottom - ancora.bottom - margem - 6;
  const espacoCima = ancora.top - lim.top - margem - 6;
  // vertical: vira para o lado com mais espaço; se ainda não couber, limita a altura (o conteúdo rola)
  if (!acima && r.bottom > lim.bottom - margem) {
    if (espacoCima > espacoBaixo) {
      el.classList.add('vira');
      if (r.height > espacoCima) el.style.maxHeight = `${espacoCima}px`;
    } else el.style.maxHeight = `${Math.max(140, espacoBaixo)}px`;
  } else if (acima && r.top < lim.top + margem) {
    if (espacoBaixo > espacoCima) {
      el.classList.add('vira');
      if (r.height > espacoBaixo) el.style.maxHeight = `${espacoBaixo}px`;
    } else el.style.maxHeight = `${Math.max(140, espacoCima)}px`;
  }
  // horizontal: desliza para dentro
  r = el.getBoundingClientRect();
  let dx = 0;
  if (r.right > lim.right - margem) dx = lim.right - margem - r.right;
  if (r.left + dx < lim.left + margem) dx = lim.left + margem - r.left;
  if (dx) el.style.translate = `${Math.round(dx)}px 0`;
  // medir solta a altura máxima por um instante, o que zera a rolagem
  if (rolagem) el.scrollTop = rolagem;
  if (primeira) el.style.animation = anim;
}

/** Encaixa enquanto estiver aberto: quando o tamanho muda (ex.: filtro em etapas) e quando a página ou a lista rola. */
export function observarEncaixe(el: HTMLElement | null | undefined) {
  if (!el) return () => {};
  // a chave é o tamanho do conteúdo (não muda com a altura máxima que o próprio encaixe aplica)
  const chave = () => `${el.scrollWidth}x${el.scrollHeight}`;
  encaixar(el);
  let ultimo = chave();
  const ro = new ResizeObserver(() => {
    const k = chave();
    if (k !== ultimo) {
      ultimo = k;
      encaixar(el, 8, false);
    }
  });
  ro.observe(el);
  for (const c of el.children) ro.observe(c); // o conteúdo pode crescer sem mudar o tamanho já limitado do painel
  // rolar a página ou a lista muda o espaço disponível: reencaixa (uma vez por quadro)
  let pedido = 0;
  const rolou = (e: Event) => {
    // Rolar o próprio painel não muda o espaço; reencaixar aqui soltaria a altura e voltaria a rolagem ao topo.
    if (e.type === 'scroll' && e.target instanceof Node && el.contains(e.target)) return;
    cancelAnimationFrame(pedido);
    pedido = requestAnimationFrame(() => encaixar(el, 8, false));
  };
  window.addEventListener('scroll', rolou, true);
  window.addEventListener('resize', rolou);
  return () => {
    ro.disconnect();
    cancelAnimationFrame(pedido);
    window.removeEventListener('scroll', rolou, true);
    window.removeEventListener('resize', rolou);
  };
}

/** Encaixa cada dica (.geg-dica) que aparecer dentro de `raiz`: a Dica do DS só monta o balão no hover/foco. */
export function observarDicas(raiz: HTMLElement | null | undefined, margem = 6) {
  if (!raiz) return () => {};
  const mo = new MutationObserver((ms) => {
    for (const m of ms)
      m.addedNodes.forEach((n) => {
        if (n instanceof HTMLElement && n.classList.contains('geg-dica')) encaixar(n, margem);
      });
  });
  mo.observe(raiz, { childList: true, subtree: true });
  return () => mo.disconnect();
}
