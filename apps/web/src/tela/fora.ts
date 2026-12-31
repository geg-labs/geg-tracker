/* Clicar fora fecha. É a mesma regra em tudo que abre no lugar: criar tarefa, hábito ou item e editar um item. */
import { useEffect, useRef, type RefObject } from 'react';

const POR_CIMA = '.painel, .folha, .folha-veu, .janela-veu, .geg-menu, .cr-barra';
const ABERTO = '.painel, .folha, .janela-veu';

/**
 * Chama `sair` no clique que começa e termina fora da caixa. Com um painel dela aberto, o primeiro clique fecha só o painel.
 * Espera o clique, e não o toque, para o que foi clicado não sair do lugar antes de receber.
 */
export function useFora(caixa: RefObject<HTMLElement | null>, ativo: boolean, sair: () => void) {
  const faz = useRef(sair);
  useEffect(() => {
    faz.current = sair;
  });
  useEffect(() => {
    if (!ativo) return;
    let dentro = true;
    const nele = (e: Event) =>
      e
        .composedPath()
        .some((x) => x === caixa.current || (x instanceof Element && x.matches(POR_CIMA)));
    const desce = (e: Event) => {
      dentro = nele(e) || !!caixa.current?.querySelector(ABERTO);
    };
    const clica = (e: Event) => {
      if (!dentro && !nele(e)) faz.current();
      dentro = true;
    };
    document.addEventListener('mousedown', desce, true);
    document.addEventListener('click', clica);
    return () => {
      document.removeEventListener('mousedown', desce, true);
      document.removeEventListener('click', clica);
    };
  }, [caixa, ativo]);
}
