/* Componente 1 — Status (aprovado: A · Pílula; o círculo compacto fica só como ícone no menu). E o seletor genérico em menu, usado também pela prioridade. */
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Dica } from '@geg-labs/react';
import { observarEncaixe } from './encaixe';
import type { Status } from './dados';

export const STATUS: { v: Status; rotulo: string }[] = [
  { v: 'todo', rotulo: 'Não iniciada' },
  { v: 'doing', rotulo: 'Fazendo' },
  { v: 'paused', rotulo: 'Parada' },
  { v: 'done', rotulo: 'Concluída' },
  { v: 'cancelled', rotulo: 'Cancelada' },
];
export const rotuloStatus = (s: Status) => STATUS.find((x) => x.v === s)!.rotulo;
/** Status de uma vez de tarefa que repete: só pendente, feita ou pulada (`cancelled`). */
export const STATUS_VEZ: { v: Status; rotulo: string }[] = [
  { v: 'todo', rotulo: 'Não iniciada' },
  { v: 'done', rotulo: 'Concluída' },
  { v: 'cancelled', rotulo: 'Pulada' },
];
export const rotuloVez = (s: Status) => (s === 'cancelled' ? 'Pulada' : rotuloStatus(s));
export const pendente = (s: Status) => s === 'todo' || s === 'doing' || s === 'paused';

/** Círculo compacto: a cobrinha dá a volta e, quando fecha, a tarefa está feita. Vazio, em volta, parado (com pausa),
cheio com check, cheio neutro com X. */
export function GlifoStatus({ s, tam = 16 }: { s: Status; tam?: number }) {
  return (
    <svg
      className="st-glifo"
      data-s={s}
      viewBox="0 0 16 16"
      width={tam}
      height={tam}
      aria-hidden="true"
    >
      {s === 'done' ? (
        <>
          <circle cx="8" cy="8" r="7" className="st-cheio" />
          <path d="M4.9 8.1l2 2 4.2-4.2" className="st-marca" />
        </>
      ) : s === 'cancelled' ? (
        <>
          <circle cx="8" cy="8" r="7" className="st-cheio-neutro" />
          <path d="M5.6 5.6l4.8 4.8M10.4 5.6l-4.8 4.8" className="st-marca" />
        </>
      ) : (
        <>
          <circle cx="8" cy="8" r="6.4" className="st-trilha" />
          {s === 'doing' && (
            <>
              <path d="M8 1.6A6.4 6.4 0 1 1 2.46 11.2" className="st-aro" />
              <circle cx="2.46" cy="11.2" r="2.1" className="st-preenche" />
            </>
          )}
          {s === 'paused' && (
            <>
              <path d="M8 1.6A6.4 6.4 0 0 1 8 14.4" className="st-aro" />
              <circle cx="8" cy="14.4" r="2.1" className="st-preenche" />
              <path d="M6.6 6.2v3.6M9.4 6.2v3.6" className="st-pausa" />
            </>
          )}
        </>
      )}
    </svg>
  );
}

/** Pílula: ponto + texto, como no Notion. `curta` troca "Não iniciada" por "A fazer" no celular. */
export function Pilula({ s, curta, vez }: { s: Status; curta?: boolean; vez?: boolean }) {
  return (
    <span className="st-pilula" data-s={s}>
      {s === 'done' ? (
        <i className="st-pilula-check" aria-hidden="true" />
      ) : (
        <i className="st-ponto" aria-hidden="true" />
      )}
      <span>{curta && s === 'todo' ? 'A fazer' : vez ? rotuloVez(s) : rotuloStatus(s)}</span>
    </span>
  );
}

/* ------------------------------------------------------------------ seletor em menu */
export type Opcao<T> = { v: T; rotulo: string; inicio: ReactNode; separarAntes?: boolean };

/** O Menu do DS só aceita ícones do conjunto; aqui cada opção mostra o próprio indicador.
    Reusa as classes .geg-menu / .geg-menu-item para ficar idêntico (proposta ao DS: ItemMenu.inicio). */
export function SeletorMenu<T extends string | number | null>({
  valor,
  opcoes,
  aoMudar,
  rotulo,
  gatilho,
  classe,
  alinhar = 'esquerda',
  aoDuplo,
  dicaDuplo,
}: {
  valor: T;
  opcoes: Opcao<T>[];
  aoMudar: (v: T) => void;
  rotulo: string;
  gatilho: ReactNode;
  classe?: string;
  alinhar?: 'esquerda' | 'direita';
  /** Dois cliques seguidos: faz o mais comum sem passar pelo menu. */
  aoDuplo?: () => void;
  dicaDuplo?: string;
}) {
  const ultimo = useRef(0);
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const id = useId();
  const atual = opcoes.find((o) => o.v === valor);

  useEffect(() => {
    if (!aberto) return;
    (
      caixa.current?.querySelector<HTMLElement>('[aria-checked=true]') ??
      caixa.current?.querySelector<HTMLElement>('[role=menuitemradio]')
    )?.focus({ preventScroll: true });
    const fora = (e: MouseEvent) => {
      if (!caixa.current?.parentElement?.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener('mousedown', fora);
    return () => document.removeEventListener('mousedown', fora);
  }, [aberto]);

  useLayoutEffect(() => (aberto ? observarEncaixe(caixa.current) : undefined), [aberto]);
  const fechar = () => {
    setAberto(false);
    botao.current?.focus({ preventScroll: true });
  };
  const tecla = (e: React.KeyboardEvent) => {
    const f = [...(caixa.current?.querySelectorAll<HTMLElement>('[role=menuitemradio]') ?? [])];
    const i = f.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape' || e.key === 'Tab') {
      e.preventDefault();
      fechar();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      f[(i + 1) % f.length]?.focus({ preventScroll: true });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      f[(i - 1 + f.length) % f.length]?.focus({ preventScroll: true });
    }
  };

  return (
    <span className="geg-menu-ancora st-ancora">
      <button
        ref={botao}
        type="button"
        className={['st-gatilho', classe].filter(Boolean).join(' ')}
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-controls={aberto ? id : undefined}
        aria-label={`${rotulo}: ${atual?.rotulo ?? ''}`}
        title={[atual?.rotulo, dicaDuplo].filter(Boolean).join(' · ')}
        onClick={() => {
          const agora = Date.now();
          if (aoDuplo && agora - ultimo.current < 350) {
            ultimo.current = 0;
            fechar();
            aoDuplo();
            return;
          }
          ultimo.current = agora;
          setAberto((a) => !a);
        }}
      >
        {gatilho}
      </button>
      {aberto && (
        <div
          ref={caixa}
          id={id}
          role="menu"
          aria-label={rotulo}
          className={['geg-menu st-menu', alinhar === 'esquerda' && 'geg-menu--esquerda']
            .filter(Boolean)
            .join(' ')}
          onKeyDown={tecla}
        >
          {opcoes.map((o) => (
            <span key={String(o.v)} style={{ display: 'contents' }}>
              {o.separarAntes && <hr />}
              <button
                type="button"
                role="menuitemradio"
                aria-checked={o.v === valor}
                tabIndex={-1}
                className="geg-menu-item st-item"
                onClick={() => {
                  aoMudar(o.v);
                  fechar();
                }}
              >
                <span className="st-item-inicio">{o.inicio}</span>
                <span>{o.rotulo}</span>
                {o.v === valor && (
                  <span className="st-atual" aria-hidden="true">
                    ✓
                  </span>
                )}
              </button>
            </span>
          ))}
        </div>
      )}
    </span>
  );
}

const OPCOES_STATUS: Opcao<Status>[] = STATUS.map((s) => ({
  v: s.v,
  rotulo: s.rotulo,
  inicio: <GlifoStatus s={s.v} tam={17} />,
  separarAntes: s.v === 'done',
}));

const OPCOES_VEZ: Opcao<Status>[] = STATUS_VEZ.map((s) => ({
  v: s.v,
  rotulo: s.rotulo,
  inicio: <GlifoStatus s={s.v} tam={17} />,
  separarAntes: s.v === 'done',
}));

export type EstiloStatus = 'pilula' | 'compacto';

export function SeletorStatus({
  valor,
  aoMudar,
  titulo,
  curta,
  estilo = 'pilula',
  vez,
}: {
  valor: Status;
  aoMudar: (s: Status) => void;
  titulo: string;
  curta?: boolean;
  estilo?: EstiloStatus;
  /** Vez de uma tarefa que repete: Não iniciada, Concluída ou Pulada. */
  vez?: boolean;
}) {
  const opcoes = vez ? OPCOES_VEZ : OPCOES_STATUS;
  const feita = valor === 'done';
  const duplo = {
    aoDuplo: () => aoMudar(feita ? 'todo' : 'done'),
    dicaDuplo: feita ? 'dois cliques reabrem' : 'dois cliques concluem',
  };
  return estilo === 'compacto' ? (
    <SeletorMenu
      valor={valor}
      opcoes={opcoes}
      aoMudar={aoMudar}
      rotulo={`Status de ${titulo}`}
      classe="st-gatilho--c"
      {...duplo}
      gatilho={<GlifoStatus s={valor} />}
    />
  ) : (
    <SeletorMenu
      valor={valor}
      opcoes={opcoes}
      aoMudar={aoMudar}
      rotulo={`Status de ${titulo}`}
      classe="st-gatilho--pilula"
      {...duplo}
      alinhar="direita"
      gatilho={<Pilula s={valor} curta={curta} vez={vez} />}
    />
  );
}

const TRACOS = {
  concluir: 'M3.6 8.4l2.9 2.9 5.900-6.300',
  comecar: 'M5.600 3.900v8.200l6.600-4.100z',
  parar: 'M6 4.200v7.600M10 4.200v7.600',
};
/** Atalhos da linha no computador, só ao apontar ou focar: concluir e começar (ou parar, se já está fazendo).
Só ícones, sobre o fundo do próprio hover. No celular, os mesmos estados ficam no seletor. */
export function AtalhosStatus({
  s,
  titulo,
  aoMudar,
  vez,
  children,
}: {
  s: Status;
  titulo: string;
  aoMudar: (s: Status) => void;
  /** Vez de tarefa que repete: não tem "Fazendo". */
  vez?: boolean;
  children?: ReactNode;
}) {
  const b = (t: keyof typeof TRACOS, rotulo: string, v: Status) => (
    <button
      type="button"
      className="ln-atalho"
      title={rotulo}
      aria-label={`${rotulo} ${titulo}`}
      onClick={(e) => {
        e.stopPropagation();
        aoMudar(v);
      }}
    >
      <svg viewBox="0 0 16 16" width="17" height="17" aria-hidden="true">
        <path d={TRACOS[t]} />
      </svg>
    </button>
  );
  return (
    <span className="ln-atalhos">
      <span>
        {!vez && (s === 'doing' ? b('parar', 'Parar', 'paused') : b('comecar', 'Começar', 'doing'))}
        {b('concluir', 'Concluir', 'done')}
        {children}
      </span>
    </span>
  );
}

/** Status que vem das subtarefas: mostrado igual, mas não abre menu. */
export function StatusDerivado({
  s,
  titulo,
  curta,
  estilo,
}: {
  s: Status;
  titulo: string;
  curta?: boolean;
  estilo: EstiloStatus;
}) {
  const r = `Status de ${titulo}: ${rotuloStatus(s)}, vem das subtarefas`;
  return (
    <Dica texto="Vem das subtarefas">
      <span className="st-derivado" data-e={estilo} role="img" aria-label={r} tabIndex={0}>
        {estilo === 'compacto' ? <GlifoStatus s={s} /> : <Pilula s={s} curta={curta} />}
      </span>
    </Dica>
  );
}
