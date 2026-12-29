/* Atalhos do teclado, só no computador (TAREFAS §7). As teclas de lista ficam em `useTeclasLista` e as que valem em
qualquer tela, em `app-shell.tsx`; o painel que as mostra é `atalhos.tsx`. Tecla solta nunca vale enquanto se escreve
ou com um menu ou janela aberta. */
import { useEffect, useRef, type RefObject } from 'react';

const MAC = /Mac|iPhone|iPad/.test(globalThis.navigator?.platform ?? '');
/** Ctrl, ou ⌘ no Mac. */
export const comando = (ev: KeyboardEvent) => (MAC ? ev.metaKey : ev.ctrlKey) && !ev.altKey;
export const CTRL = MAC ? '⌘' : 'Ctrl';

export const escrevendo = (ev: KeyboardEvent) =>
  ev.isComposing ||
  !!(ev.target as Element).closest?.('input, textarea, select, [contenteditable]');
export const comCamada = () => !!document.querySelector('[role=dialog], [role=menu]');
/** Tecla sem Ctrl, Alt ou ⌘, fora de campos, menus e janelas. */
export const solta = (ev: KeyboardEvent) =>
  !ev.metaKey && !ev.ctrlKey && !ev.altKey && !escrevendo(ev) && !comCamada();

/** Escuta antes dos componentes, para saber o que estava aberto quando a tecla desceu. `f` devolve se usou a tecla. */
export function useTeclas(ligado: boolean, f: (ev: KeyboardEvent) => boolean) {
  const atual = useRef(f);
  atual.current = f;
  useEffect(() => {
    if (!ligado) return;
    const k = (ev: KeyboardEvent) => {
      if (ev.defaultPrevented || !atual.current(ev)) return;
      ev.preventDefault();
      ev.stopPropagation();
    };
    document.addEventListener('keydown', k, true);
    return () => document.removeEventListener('keydown', k, true);
  }, [ligado]);
}

/* Pedido que a tela aberta atende na hora; sem quem atenda, espera a próxima tela que souber. */
type Pedido = 'nova' | 'busca';
let esperando: Pedido | null = null;
const quem = new Map<Pedido, () => void>();
/** Falso se nenhuma tela aberta atende: quem chamou leva a Tarefas. */
export function pedir(p: Pedido): boolean {
  const f = quem.get(p);
  esperando = f ? null : p;
  f?.();
  return !!f;
}
export function useAtender(p: Pedido, f: () => void, ligado = true) {
  const atual = useRef(f);
  atual.current = f;
  useEffect(() => {
    if (!ligado) return;
    const g = () => atual.current();
    quem.set(p, g);
    if (esperando === p) {
      esperando = null;
      g();
    }
    return () => void (quem.get(p) === g && quem.delete(p));
  }, [p, ligado]);
}

export interface TeclasLista {
  /** Subtarefas à mostra? `null`: não tem. */ aberta: (id: string) => boolean | null;
  alternar: (id: string) => void;
  concluir: (id: string) => void;
  excluir: (id: string) => void;
  duplicar: (id: string) => void;
  /** Troca a subtarefa de lugar com a irmã de cima (-1) ou de baixo (1). */
  mover: (id: string, passo: number) => void;
  desfazer: () => void;
  refazer: () => void;
  /** Só onde há seleção. */
  selecao?: {
    ativa: boolean;
    alternar: (id: string) => void;
    intervalo: (de: string, ate: string) => void;
    todas: () => void;
    excluir: () => void;
  };
}
const LINHA = '.ln[data-id]';

export function useTeclasLista(
  ligado: boolean,
  raiz: RefObject<HTMLElement | null>,
  l: TeclasLista,
) {
  /** Onde o foco estava: a linha pode sair da lista (concluída, excluída) e a de baixo sobe para o lugar dela. */
  const lugar = useRef(0);
  const inicio = useRef<string | null>(null);
  useTeclas(ligado, (ev) => {
    const s = l.selecao;
    const tecla = ev.key.toLowerCase();
    if (comando(ev) && !escrevendo(ev)) {
      if (tecla === 'z') (ev.shiftKey ? l.refazer : l.desfazer)();
      else if (tecla === 'y') l.refazer();
      else if (tecla === 'a' && s && !comCamada()) s.todas();
      else if (tecla !== 'd') return false;
      if (tecla !== 'd') return true;
    }
    const camada = comCamada();
    if (escrevendo(ev) || camada) return false;
    const linhas = [...(raiz.current?.querySelectorAll<HTMLElement>(LINHA) ?? [])];
    const foco = document.activeElement;
    const linha = foco?.closest<HTMLElement>(LINHA) ?? null;
    const i = linha ? linhas.indexOf(linha) : -1;
    const id = i >= 0 ? linha!.dataset.id! : null;
    if (i >= 0) lugar.current = i;
    const ir = (n: number) => {
      const alvo = linhas[Math.max(0, Math.min(n, linhas.length - 1))];
      if (!alvo) return undefined;
      lugar.current = linhas.indexOf(alvo);
      alvo.querySelector<HTMLElement>('.ln-abrir')?.focus({ preventScroll: true });
      alvo.scrollIntoView({ block: 'nearest' });
      return alvo.dataset.id;
    };
    /** Depois que a lista mudar, se a linha saiu, o foco vai para a que ficou no lugar. */
    const depois = () => {
      const n = lugar.current;
      requestAnimationFrame(() => {
        if (document.activeElement !== document.body) return;
        const ls = raiz.current?.querySelectorAll<HTMLElement>(LINHA) ?? [];
        ls[Math.min(n, ls.length - 1)]
          ?.querySelector<HTMLElement>('.ln-abrir')
          ?.focus({ preventScroll: true });
      });
    };
    if (comando(ev)) {
      if (!id) return false;
      l.duplicar(id);
      return true;
    }
    if (id && ev.altKey && !ev.metaKey && !ev.ctrlKey && /^Arrow(Up|Down)$/.test(ev.key)) {
      l.mover(id, ev.key === 'ArrowDown' ? 1 : -1);
      return true;
    }
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return false;
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      if ((!id && foco !== document.body) || !linhas.length) return false;
      const passo = ev.key === 'ArrowDown' ? 1 : -1;
      const novo = ir(id ? i + passo : passo > 0 ? lugar.current : lugar.current - 1);
      if (!ev.shiftKey) inicio.current = null;
      else if (s && novo) {
        inicio.current ??= id ?? novo;
        s.intervalo(inicio.current, novo);
      }
      return true;
    }
    if (ev.key === 'Delete' || ev.key === 'Backspace') {
      if (ev.repeat) return false;
      if (s?.ativa) s.excluir();
      else if (id) l.excluir(id);
      else return false;
      depois();
      return true;
    }
    if (!id) return false;
    if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
      const aberta = l.aberta(id);
      if (aberta != null && aberta === (ev.key === 'ArrowLeft')) l.alternar(id);
      else if (ev.key === 'ArrowRight') {
        if (aberta) ir(i + 1);
      } else {
        const nivel = Number(linha!.dataset.nivel);
        let mae = i - 1;
        while (mae >= 0 && Number(linhas[mae]!.dataset.nivel) >= nivel) mae--;
        if (nivel > 0 && mae >= 0) ir(mae);
      }
      return true;
    }
    if (ev.key === ' ' && foco!.matches('.ln-abrir')) {
      if (!ev.repeat) {
        l.concluir(id);
        depois();
      }
      return true;
    }
    if (tecla === 'x' && s) {
      s.alternar(id);
      return true;
    }
    return false;
  });
}
