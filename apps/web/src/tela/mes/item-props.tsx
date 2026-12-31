/* A tarefa de um objetivo aberta para editar, na própria linha: os mesmos botões de quando foi criada. */
import { useRef, useState, type MouseEvent } from 'react';
import { useFora } from '../fora';
import { PROPS_TAREFA, Props, tarefaVazia } from './criador';
import type { Item } from './dados';

type Mudar = (f: (x: Item) => Item) => void;

/** Os botões, sozinhos: na folha do celular. */
export const PropsItem = ({ i, celular, mudar }: { i: Item; celular: boolean; mudar: Mudar }) => (
  <Props
    t={{
      ...tarefaVazia(),
      titulo: i.titulo,
      prio: i.prio ?? null,
      prazo: i.prazo,
      plano: i.plano,
      tempo: i.tempo,
    }}
    ids={PROPS_TAREFA}
    celular={celular}
    mudar={(c) =>
      mudar((x) => ({
        ...x,
        ...('prio' in c && { prio: c.prio }),
        ...('prazo' in c && { prazo: c.prazo }),
        ...('plano' in c && { plano: c.plano }),
        ...('tempo' in c && { tempo: c.tempo }),
      }))
    }
  />
);

/** Clicar na linha ou no nome abre os botões embaixo dela; clicar fora fecha. */
export function useEditarItem(i: Item, celular: boolean, mudar: Mudar) {
  const linha = useRef<HTMLLIElement>(null);
  const [aberto, setAberto] = useState(false);
  const pode = i.tipo === 'tarefa';
  useFora(linha, aberto, () => setAberto(false));
  return {
    linha,
    aberto,
    clicar: (e: MouseEvent) => {
      const x = e.target as HTMLElement;
      if (!pode || x.closest('button, .painel, .geg-menu, .folha, .folha-veu, .it-props')) return;
      if (x.closest('input, textarea')) setAberto(true);
      else setAberto((a) => !a);
    },
    props: aberto && (
      <div className="it-props">
        <PropsItem i={i} celular={celular} mudar={mudar} />
      </div>
    ),
  };
}
