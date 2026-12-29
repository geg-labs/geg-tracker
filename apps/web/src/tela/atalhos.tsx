/* A lista dos atalhos do teclado: no painel que o "?" abre e na Ajuda. Ao mudar um atalho em `teclas.ts` ou
`app-shell.tsx`, mude aqui também. */
import { BotaoIcone } from '@geg-labs/react';
import { useEffect, useRef } from 'react';
import './atalhos.css';
import { CTRL } from './teclas';

/** Cada item: o que faz e as teclas; uma lista dentro são teclas apertadas juntas, e o resto, alternativas. */
const GRUPOS: { nome: string; itens: [string, ...(string | string[])[]][] }[] = [
  {
    nome: 'Em qualquer tela',
    itens: [
      ['Nova tarefa', 'N'],
      ['Buscar tarefas', '/', [CTRL, 'K']],
      ['Início', '1'],
      ['Tarefas', '2'],
      ['Hábitos', '3'],
      ['Objetivos', '4'],
      ['Revisão', '5'],
      ['Configurações', [CTRL, ',']],
      ['Fechar ou voltar', 'Esc'],
      ['Ver os atalhos', '?'],
    ],
  },
  {
    nome: 'Em Início e Tarefas',
    itens: [
      ['Andar pelas tarefas', '↑', '↓'],
      ['Abrir a tarefa', 'Enter'],
      ['Concluir ou reabrir', 'Espaço'],
      ['Mostrar ou esconder subtarefas', '→', '←'],
      ['Mudar a subtarefa de lugar', ['Alt', '↑'], ['Alt', '↓']],
      ['Duplicar', [CTRL, 'D']],
      ['Excluir', 'Delete'],
      ['Desfazer', [CTRL, 'Z']],
      ['Refazer', [CTRL, 'Shift', 'Z']],
    ],
  },
  {
    nome: 'Selecionar, em Tarefas',
    itens: [
      ['Selecionar a tarefa', 'X'],
      ['Selecionar várias', ['Shift', '↑'], ['Shift', '↓']],
      ['Selecionar todas', [CTRL, 'A']],
    ],
  },
];

export const ListaAtalhos = () => (
  <div className="atl">
    {GRUPOS.map((g) => (
      <section key={g.nome} aria-label={g.nome}>
        <h4>{g.nome}</h4>
        <dl>
          {g.itens.map(([nome, ...teclas]) => (
            <div key={nome}>
              <dt>{nome}</dt>
              <dd>
                {teclas.map((t) => (
                  <span key={String(t)}>
                    {[t].flat().map((k) => (
                      <kbd key={k}>{k}</kbd>
                    ))}
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    ))}
  </div>
);

export function PainelAtalhos({ fechar }: { fechar: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    return () => antes?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="janela-veu" onMouseDown={(e) => e.target === e.currentTarget && fechar()}>
      <div
        ref={ref}
        className="atl-painel"
        role="dialog"
        aria-modal="true"
        aria-label="Atalhos do teclado"
        tabIndex={-1}
        onKeyDown={(e) => {
          if (e.key === 'Escape' || e.key === '?') {
            e.stopPropagation();
            fechar();
          } else if (e.key === 'Tab') {
            // O único botão daqui é o de fechar.
            e.preventDefault();
            ref.current?.querySelector('button')?.focus();
          }
        }}
      >
        <header>
          <h3>Atalhos do teclado</h3>
          <BotaoIcone icone="x" rotulo="Fechar" tamanhoIcone={18} aoPressionar={fechar} />
        </header>
        <ListaAtalhos />
      </div>
    </div>
  );
}
