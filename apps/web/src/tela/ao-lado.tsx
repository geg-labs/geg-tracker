/* A tarefa aberta: ao lado da lista no computador, em página no celular. É o mesmo detalhe em Tarefas, no Início e em Objetivos, porque
a tarefa é a mesma nas três telas. */
import { createContext, useContext, useEffect, useState, type RefObject } from 'react';
import {
  acharTarefa,
  Detalhe,
  RecipienteDetalhe,
  type Acoes,
  type FormaDetalhe,
  type FormaDetalheCel,
} from './detalhe';
import type { Tarefa } from './dados';
import type { Prefs } from './linhas';

/** O objetivo do mês (0) ou do seguinte (1) de que a tarefa faz parte. */
export interface ObjetivoDaTarefa {
  id: string;
  titulo: string;
  area: string;
  mes: 0 | 1;
}
interface Tarefas {
  tarefas: Tarefa[];
  acoes: Acoes;
  forma: FormaDetalhe | FormaDetalheCel;
  prefs: Prefs;
}
interface Conta extends Tarefas {
  objetivoDe?: (id: string) => ObjetivoDaTarefa | undefined;
  /** Vai a Objetivos com ele aberto. */ verObjetivo?: (o: ObjetivoDaTarefa) => void;
}

export function DetalheAoLado({
  achada,
  tarefas,
  acoes,
  forma,
  prefs,
  abrir,
  fechar,
  ancora,
  voltar,
  noObjetivo,
}: Tarefas & {
  achada: ReturnType<typeof acharTarefa>;
  abrir: (id: string) => void;
  fechar: () => void;
  ancora: HTMLElement | null;
  /** De onde foi aberta (rótulo do voltar, no celular). */ voltar?: string;
  /** Já está em Objetivos: o objetivo aparece, sem levar a lugar nenhum. */ noObjetivo?: boolean;
}) {
  const conta = useContext(TarefasDaConta);
  // A subtarefa é do objetivo da mãe. A vez de uma série tem o id dela com o dia.
  const objetivo =
    achada &&
    [achada.t, ...[...achada.maes].reverse()]
      .map((x) => conta?.objetivoDe?.(x.vez?.serie ?? x.id))
      .find((o) => o);
  return (
    <RecipienteDetalhe
      forma={forma}
      aberto={!!achada}
      fechar={fechar}
      rotulo={achada?.t.titulo ?? ''}
      ancora={ancora}
      voltar={voltar}
    >
      {achada && (
        <Detalhe
          t={achada.t}
          mae={achada.mae}
          tarefas={tarefas}
          acoes={acoes}
          abrir={abrir}
          fechar={fechar}
          celular={forma === 'pagina'}
          forma={forma}
          cor={prefs.fazendo}
          objetivo={objetivo}
          verObjetivo={noObjetivo ? undefined : conta?.verObjetivo}
        />
      )}
    </RecipienteDetalhe>
  );
}

/** As tarefas da conta, para as telas que as mostram dentro de outra coisa. */
export const TarefasDaConta = createContext<Conta | null>(null);
/** Abrir uma tarefa a partir da linha dela; `aberta` é a que está ao lado. */
export const AbrirTarefa = createContext<{ aberta?: string; abrir: (id: string) => void }>({
  abrir: () => {},
});

export function useTarefaAoLado(raiz: RefObject<HTMLElement | null>, voltar: string) {
  const conta = useContext(TarefasDaConta);
  const [aberta, setAberta] = useState<string>();
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  useEffect(() => setAncora(raiz.current?.closest<HTMLElement>('.moldura') ?? null), [raiz]);
  const fechar = () => {
    setAberta(undefined);
    requestAnimationFrame(() =>
      raiz.current
        ?.querySelector<HTMLElement>(`[data-id="${aberta}"] .ln-abrir`)
        ?.focus({ preventScroll: true }),
    );
  };
  return {
    valor: { aberta, abrir: setAberta },
    detalhe: conta && (
      <DetalheAoLado
        tarefas={conta.tarefas}
        acoes={conta.acoes}
        forma={conta.forma}
        prefs={conta.prefs}
        noObjetivo
        achada={aberta ? acharTarefa(conta.tarefas, aberta) : undefined}
        abrir={setAberta}
        fechar={fechar}
        ancora={ancora}
        voltar={voltar}
      />
    ),
  };
}
