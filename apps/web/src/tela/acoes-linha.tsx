/* O que envolve uma lista de tarefas, igual em Tarefas e no Início: abrir o detalhe e voltar o foco, expandir
subtarefas, menu da linha (8c) e aviso com desfazer. */
import { NATIVO, pegarNova } from '../nativo/nativo';
import { localizar, type Local } from './locais';
import { pendente } from './status';
import { useAtender, useTeclasLista, type TeclasLista } from './teclas';
import { useEffect, useRef, useState } from 'react';
import { Botao } from '@geg-labs/react';
import { createPortal } from 'react-dom';
import { percorrer, type Tarefa } from './dados';
import { acharTarefa, type Acoes } from './detalhe';
import type { Largura } from './linhas';
import { MenuLinha, type AcoesMenu, type AlvoMenu, type ModoMenu } from './menu-linha';
import { hojeIso } from './repeticao';

/** Ações a mais da tela (8c): duplicar devolve o id da cópia; restaurar desfaz a exclusão. */
export type AcoesTela = {
  duplicar: (id: string) => string | undefined;
  restaurar: (l: Local) => void;
  /** lote: troca a lista inteira (aplicar e desfazer) */ substituir: (
    f: (ts: Tarefa[]) => Tarefa[],
  ) => void;
  /** Ctrl+Z e Ctrl+Shift+Z: voltam o nome do que mudou, ou `null` sem nada a fazer. */
  historia?: { desfazer: () => string | null; refazer: () => string | null };
};
type Aviso = { texto: string; desfazer?: () => void; n: number };

/** Abre a criação quando se pede uma tarefa nova: tecla N ou, no Android, o widget. */
export function useTeclaNova(larg: Largura, abrir: () => void) {
  useEffect(() => {
    if (NATIVO && pegarNova()) abrir();
  }, []);
  useAtender('nova', abrir, larg === 'desktop');
}

export function useAcoesLinha({
  larg,
  tarefas,
  acoes,
  extras,
  inicial,
  duplicada,
}: {
  larg: Largura;
  tarefas: Tarefa[];
  acoes: Acoes;
  extras: AcoesTela;
  inicial?: string;
  /** Depois de duplicar, com o id da cópia. */
  duplicada?: (id: string) => void;
}) {
  const [aberta, setAberta] = useState<string | null>(inicial ?? null);
  const raiz = useRef<HTMLDivElement>(null);
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  useEffect(() => setAncora(raiz.current?.closest<HTMLElement>('.moldura') ?? null), []);
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set());
  const [menu, setMenu] = useState<AlvoMenu | null>(null);
  const [subEm, setSubEm] = useState<string | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  useEffect(() => {
    if (!aviso) return;
    const x = setTimeout(() => setAviso(null), 5000);
    return () => clearTimeout(x);
  }, [aviso]);
  const avisar = (texto: string, desfazer?: () => void) =>
    setAviso((a) => ({ texto, desfazer, n: (a?.n ?? 0) + 1 }));

  const focar = (id: string) =>
    raiz.current
      ?.querySelector<HTMLElement>(`[data-id="${id}"] .ln-abrir`)
      ?.focus({ preventScroll: true });
  const fechar = () => {
    const id = aberta;
    setAberta(null);
    if (id) requestAnimationFrame(() => focar(id));
  };
  const achada = aberta ? acharTarefa(tarefas, aberta) : undefined;
  /** Abrir uma subtarefa mostra a linha dela na lista. */
  const abrir = (id: string) => {
    const a = acharTarefa(tarefas, id);
    if (a?.maes.length) setAbertos((x) => new Set([...x, ...a.maes.map((m) => m.id)]));
    setAberta(id);
  };
  const alternar = (id: string) =>
    setAbertos((a) => {
      const n = new Set(a);
      if (!n.delete(id)) n.add(id);
      return n;
    });

  const modo: ModoMenu = larg === 'desktop' ? 'cursor' : 'junto';
  const abrirMenu = (
    id: string,
    linha: HTMLElement,
    cx?: number,
    cy?: number,
    teclado?: boolean,
  ) => {
    if (!ancora) return;
    const m = ancora.getBoundingClientRect();
    const lr = linha.getBoundingClientRect();
    const ox = m.left + ancora.clientLeft,
      oy = m.top + ancora.clientTop;
    // celular: abaixo da tarefa; acima se embaixo não couber o menu (~300 px)
    const lado =
      m.bottom - lr.bottom < 300 && lr.top - m.top > m.bottom - lr.bottom ? 'cima' : 'baixo';
    const x = modo === 'cursor' ? (cx ?? lr.left + 48) - ox : lr.left + 6 - ox;
    const y =
      modo === 'cursor' ? (cy ?? lr.bottom) - oy : lado === 'cima' ? lr.top - oy : lr.bottom - oy;
    setMenu({ id, x, y, linha, teclado, lado: modo === 'junto' ? lado : undefined });
  };
  const fecharMenu = () => {
    const id = menu?.id;
    setMenu(null);
    if (id)
      requestAnimationFrame(() => {
        if (
          !raiz.current?.contains(document.activeElement) ||
          document.activeElement === document.body
        )
          focar(id);
      });
  };
  const acoesMenu: AcoesMenu = {
    addSub: (id) => {
      setAbertos((x) => new Set(x).add(id));
      setSubEm(id);
    },
    duplicar: (id) => {
      const nid = extras.duplicar(id);
      if (!nid) return;
      duplicada?.(nid);
      avisar('Tarefa duplicada', () => acoes.excluir(nid));
    },
    abrir,
    praMim: (id) => {
      const era = !!acharTarefa(tarefas, id)?.t.lazer;
      acoes.mudar(id, { lazer: !era });
      avisar(era ? 'Saiu de Pra mim' : 'Aparece em Pra mim, em Tempo livre', () =>
        acoes.mudar(id, { lazer: era }),
      );
    },
    pular: (id) => {
      acoes.mudar(id, { status: 'cancelled', fechada: 0 });
      avisar('Vez pulada', () => acoes.mudar(id, { status: 'todo', fechada: undefined }));
    },
    encerrar: (id) => {
      const r = acharTarefa(tarefas, id)?.t.repete;
      if (!r) return;
      acoes.mudar(id, { repete: { ...r, until: hojeIso() } });
      avisar('Repetição encerrada', () => acoes.mudar(id, { repete: r }));
    },
    excluir: (id) => {
      const l = localizar(tarefas, id);
      if (!l) return;
      if (aberta === id || achada?.maes.some((m) => m.id === id)) setAberta(null);
      acoes.excluir(id);
      const dentro = percorrer(l.t.filhos ?? []).length;
      avisar(
        dentro
          ? `Tarefa e ${dentro} subtarefa${dentro === 1 ? '' : 's'} excluídas`
          : 'Tarefa excluída',
        () => extras.restaurar(l),
      );
    },
  };
  const alvo = menu ? acharTarefa(tarefas, menu.id) : undefined;
  /** Menu da linha e aviso; `selecionar` entra no menu quando a tela tem seleção em lote. */
  const camadas = (
    op: { selecionar?: AcoesMenu['selecionar']; base?: boolean; lote?: boolean } = {},
  ) => (
    <>
      {menu && alvo && ancora && (
        <MenuLinha
          alvo={menu}
          t={alvo.t}
          modo={modo}
          ancora={ancora}
          acoes={{ ...acoesMenu, selecionar: op.selecionar }}
          fechar={fecharMenu}
        />
      )}
      {aviso &&
        ancora &&
        createPortal(
          <div
            key={aviso.n}
            className="aviso-acao"
            role="status"
            data-base={op.base ? '' : undefined}
            data-lote={op.lote ? '' : undefined}
          >
            <span>{aviso.texto}</span>
            {aviso.desfazer && (
              <Botao
                variante="fantasma"
                tamanho="pequeno"
                aoPressionar={() => {
                  aviso.desfazer!();
                  setAviso(null);
                }}
              >
                Desfazer
              </Botao>
            )}
          </div>,
          ancora,
        )}
    </>
  );
  /** Teclas da lista (TAREFAS §7). `mudar` é o da tela, que cuida do que a linha faz ao ser concluída. */
  const useTeclasDaLista = (
    mudar: (id: string, campo: Partial<Tarefa>) => void,
    selecao?: TeclasLista['selecao'],
  ) => {
    const contar = (o: string, nome: string | null | undefined) => {
      if (nome != null) avisar(nome ? `${o} · ${nome}` : o);
    };
    useTeclasLista(larg === 'desktop', raiz, {
      aberta: (id) => {
        const linha = raiz.current?.querySelector(`[data-id="${id}"] button.ln-exp`);
        return linha ? linha.getAttribute('aria-expanded') === 'true' : null;
      },
      alternar,
      concluir: (id) => {
        const t = acharTarefa(tarefas, id)?.t;
        // Com subtarefas, o estado vem delas.
        if (t && !t.filhos?.length) mudar(id, { status: pendente(t.status) ? 'done' : 'todo' });
      },
      excluir: acoesMenu.excluir,
      mover: (id, passo) => {
        acoes.mover(id, { passo });
        requestAnimationFrame(() => focar(id));
      },
      duplicar: (id) => {
        // A vez de uma tarefa que repete não se duplica, como no menu.
        if (!acharTarefa(tarefas, id)?.t.vez) acoesMenu.duplicar(id);
      },
      desfazer: () => contar('Desfeito', extras.historia?.desfazer()),
      refazer: () => contar('Refeito', extras.historia?.refazer()),
      selecao,
    });
  };
  return {
    useTeclasDaLista,
    raiz,
    ancora,
    aberta,
    setAberta,
    achada,
    abrir,
    fechar,
    abertos,
    setAbertos,
    alternar,
    menu,
    abrirMenu,
    subEm,
    setSubEm,
    avisar,
    camadas,
  };
}
