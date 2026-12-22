/* O dia montado uma vez, para todas as propostas: as mesmas regras do app (grupos.ts) e as mesmas ações. */
import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { areaPorId, ehRapida, rotuloTempo, SEM_AREA, type Area, type Tarefa } from '../../src/tela/dados';
import type { PropsInicio } from '../../src/tela/inicio/inicio';
import { montarHoje, montarSemana, type Item } from '../../src/tela/inicio/grupos';
import { curto, diaDe, itensDoDia, progresso, type Evento, type ItemDoDia } from '../../src/tela/inicio/pecas';
import { IcArea } from '../../src/tela/controles';
import { pendente } from '../../src/tela/status';
import { DIAS, HOJE, INICIO_SEMANA } from '../../src/tela/visoes';
import type { Prefs } from '../../src/tela/App';
import type { Cena, Habito } from './dados';

export type Densidade = 'compacta' | 'normal' | 'detalhada';

export type Proposta = 'atual' | 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h' | 'i' | 'j' | 'k' | 'l' | 'm' | 'n' | 'o' | 'p' | 'q' | 'r' | 's' | 't' | 'u' | 'v' | 'w' | 'x' | 'y' | 'z';
export type LugarHab = 'layout' | 'aneis' | 'pilulas' | 'lista' | 'faltam' | 'barra' | 'titulo' | 'grade';
/** Rodada 6, só no celular: onde ficam os hábitos e como são as abas. */
export type HabCel = 'encaixada' | 'topo' | 'linha' | 'junto' | 'data' | 'aba' | 'solta';
export type AbasCel = 'so' | 'curtas' | 'icone' | 'dois';
export const Ctx = createContext<{
  proposta: Proposta;
  habitos: Habito[];
  feitos: Set<string>;
  alternar: (id: string) => void;
  planos: Record<string, Tarefa['plano']>;
  cena: Cena;
  densidade: Densidade;
  lugarHab: LugarHab;
  habCel: HabCel;
  abasCel: AbasCel;
  prefs: Prefs;
}>(null!);

export interface Coisa {
  id: string;
  titulo: string;
  area: Area;
  prio: number | null;
  /** O único fato que a linha mostra: "venceu há 2 dias", "vence hoje", "9 de 20 dias". */
  fato?: string;
  tom?: 'venceu' | 'hoje' | 'obj';
  t?: Tarefa;
  mae?: Tarefa;
  obj?: ItemDoDia;
}
const venceu = (d: number) => (d === -1 ? 'venceu ontem' : `venceu há ${-d} dias`);
export function coisa({ t, mae }: Item, fato?: string): Coisa {
  const p = t.prazo;
  return {
    id: t.id,
    titulo: t.titulo,
    area: areaPorId(t.area || mae?.area) ?? SEM_AREA,
    prio: t.prio,
    fato: fato ?? (p != null && p < 0 ? venceu(p) : p === 0 ? 'vence hoje' : undefined),
    tom: p != null && p < 0 ? 'venceu' : p === 0 ? 'hoje' : undefined,
    t,
    mae,
  };
}

export function useDia(props: PropsInicio, abrir: (id: string) => void) {
  const c = useContext(Ctx);
  // Mudar o dia de uma vez só de uma tarefa que repete ainda não existe no app: aqui fica guardado à parte.
  const [vezes, setVezes] = useState(c.planos);
  const linhas = useMemo(
    () => props.linhas.map((t) => (t.id in vezes ? { ...t, plano: vezes[t.id] } : t)),
    [props.linhas, vezes],
  );
  const p = { ...props, linhas };
  const planejar = (x: Coisa, plano: Tarefa['plano']) =>
    x.obj || x.t?.vez ? setVezes((v) => ({ ...v, [x.id]: plano })) : p.acoes.mudar(x.id, { plano });
  const [saindo, setSaindo] = useState<Set<string>>(() => new Set());
  const [ultima, setUltima] = useState<{ txt: string; desfazer: () => void } | null>(null);
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const h = useMemo(() => montarHoje(p.linhas), [p.linhas]);
  const objs = useMemo(() => itensDoDia(p.objetivos ?? []), [p.objetivos]);

  const avisar = (txt: string, desfazer: () => void) => {
    clearTimeout(relogio.current);
    setUltima({ txt, desfazer });
    relogio.current = setTimeout(() => setUltima(null), 6000);
  };
  // Adiada para outro dia sai de hoje, mesmo vencida (regra proposta; hoje no app ela continuaria aqui).
  const adiada = (t: Tarefa) => !!t.plano && 'dia' in t.plano && t.plano.dia > 0;
  const grupo = (id: string) =>
    h.grupos.find((g) => g.id === id)!.itens.filter(({ t }) => pendente(t.status) && !(id !== 'proximos' && adiada(t)));
  const venceram = grupo('atrasadas').map((i) => coisa(i));
  const vencemHoje = grupo('prazoHoje').map((i) => coisa(i));
  const objetivos: Coisa[] = objs
    .filter(({ i }) => !c.feitos.has(i.id))
    .map((x) => ({
      id: x.i.id,
      titulo: x.i.titulo,
      area: areaPorId(x.o.area) ?? SEM_AREA,
      prio: x.o.prio,
      fato: progresso({ ...x, feitoHoje: false }),
      tom: 'obj',
      obj: { ...x, feitoHoje: false },
    }));
  const planejadas = grupo('planoHoje').map((i) => coisa(i));
  const quero = [...planejadas, ...objetivos].sort((a, b) => (a.prio ?? 9) - (b.prio ?? 9));
  const fila = [...venceram, ...vencemHoje, ...quero];
  const proximos = grupo('proximos').map((i) => coisa(i, curto(i.t.prazo!)));
  const feitas = [
    ...h.feitas.map((i) => coisa(i, '')),
    ...objs
      .filter(({ i }) => c.feitos.has(i.id))
      .map((x): Coisa => ({ id: x.i.id, titulo: x.i.titulo, area: areaPorId(x.o.area) ?? SEM_AREA, prio: x.o.prio, obj: { ...x, feitoHoje: true } })),
  ];

  const reabrir = (x: Coisa) =>
    x.obj ? c.alternar(x.id) : p.acoes.mudar(x.id, { status: 'todo', fechada: undefined });
  const concluir = (x: Coisa) => {
    if (saindo.has(x.id)) return;
    setSaindo((s) => new Set(s).add(x.id));
    setTimeout(() => {
      if (x.obj) c.alternar(x.id);
      else p.acoes.mudar(x.id, { status: 'done', fechada: 0 });
      setSaindo((s) => {
        const n = new Set(s);
        n.delete(x.id);
        return n;
      });
      avisar(x.obj ? 'Registrado' : 'Concluída', () => reabrir(x));
    }, 420);
  };
  const levar = (x: Coisa, dia: number) => {
    const antes = x.t?.plano;
    planejar(x, { dia });
    avisar(dia === 0 ? 'Entrou em hoje' : `Foi para ${dia === 1 ? 'amanhã' : curto(dia)}`, () =>
      planejar(x, antes),
    );
  };
  return {
    p,
    celular: p.larg === 'celular',
    venceram,
    vencemHoje,
    planejadas,
    objetivos,
    quero,
    fila,
    proximos,
    feitas,
    anteriores: h.anteriores.map((i) => coisa(i, `era ${curto((i.t.plano as { dia: number }).dia)}`)),
    sugestoes: h.sugestoes,
    placar: h.placar,
    eventos: (p.agenda ?? []).filter((e) => e.dia === 0),
    agenda: p.agenda ?? ([] as Evento[]),
    semana: montarSemana(p.linhas, HOJE.getDay(), INICIO_SEMANA, 0),
    habitos: c.habitos.map((x) => ({ ...x, hoje: c.feitos.has(x.id) })),
    marcarHabito: c.alternar,
    saindo,
    concluir,
    reabrir,
    levar,
    planejar,
    planos: vezes,
    esquecer: (id: string) =>
      setVezes((v) => {
        const n = { ...v };
        delete n[id];
        return n;
      }),
    avisar,
    abrir: (x: Coisa) => x.t && abrir(x.id),
    ultima,
    desfazer: () => {
      ultima?.desfazer();
      setUltima(null);
    },
  };
}
export type Dia = ReturnType<typeof useDia>;

/* ------------------------------------------------------------------ peças neutras (cada proposta as veste) */
export function Caixa({ x, d, feita, children }: { x: Coisa; d: Dia; feita?: boolean; children?: ReactNode }) {
  const mae = !!x.t?.filhos?.length;
  const marcada = feita || d.saindo.has(x.id);
  return (
    <button
      type="button"
      className="k-caixa"
      aria-pressed={marcada}
      aria-label={`${marcada ? 'Reabrir' : mae ? 'Ver subtarefas de' : x.obj ? 'Registrar' : 'Concluir'} ${x.titulo}`}
      onClick={() => (feita ? d.reabrir(x) : mae ? d.abrir(x) : d.concluir(x))}
    >
      {children}
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d={x.obj && !marcada ? 'M8 4.5v7M4.500 8h7' : 'M4 8.300l2.700 2.700L12 5.500'} />
      </svg>
    </button>
  );
}
/** Linha: marcar, título e um fato. O resto fica no detalhe. */
export function Linha({ x, d, feita, fato = x.fato, acoes, area }: {
  x: Coisa;
  d: Dia;
  feita?: boolean;
  fato?: ReactNode;
  acoes?: ReactNode;
  area?: boolean;
}) {
  return (
    <li className="k-ln" data-id={x.id} data-tom={x.tom} data-saindo={d.saindo.has(x.id) ? '' : undefined} data-feita={feita ? '' : undefined}>
      <Caixa x={x} d={d} feita={feita}>{area && <IcArea a={x.area} tam={14} />}</Caixa>
      {x.t ? (
        <button type="button" className="k-tit ln-abrir" onClick={() => d.abrir(x)}>{x.titulo}</button>
      ) : (
        <span className="k-tit">{x.titulo}</span>
      )}
      {fato && <span className="k-fato">{fato}</span>}
      {acoes && <span className="k-acoes">{acoes}</span>}
    </li>
  );
}
export const Lista = ({ xs, d, ...r }: { xs: Coisa[]; d: Dia; area?: boolean; feita?: boolean; acoes?: (x: Coisa) => ReactNode }) => (
  <ul className="k-lista">
    {xs.map((x) => (
      <Linha key={x.id} x={x} d={d} {...r} acoes={r.acoes?.(x)} />
    ))}
  </ul>
);
export const Txt = ({ aoClicar, children, ativo, rotulo }: { aoClicar: () => void; children: ReactNode; ativo?: boolean; rotulo?: string }) => (
  <button type="button" className="k-txt" aria-pressed={ativo} aria-label={rotulo} onClick={aoClicar}>{children}</button>
);
/** O que ficou de dias anteriores: decidir uma a uma, sem janela. */
export const Decidir = ({ d }: { d: Dia }) =>
  d.anteriores.length ? (
    <ul className="k-lista k-decidir">
      {d.anteriores.map((x) => (
        <Linha
          key={x.id}
          x={x}
          d={d}
          acoes={
            <>
              <Txt aoClicar={() => d.levar(x, 0)}>Hoje</Txt>
              <Txt aoClicar={() => d.planejar(x, { semana: 0 })}>Na semana</Txt>
              <Txt aoClicar={() => d.planejar(x, undefined)}>Sem dia</Txt>
            </>
          }
        />
      ))}
    </ul>
  ) : (
    <p className="k-nada">Nada para decidir.</p>
  );
/** "Quanto tempo você tem?": só depois da resposta aparecem até três tarefas. */
export function Tempo({ d, inicial = null }: { d: Dia; inicial?: number | null }) {
  const [min, setMin] = useState<number | null>(inicial);
  const [pag, setPag] = useState(0);
  const cabem = min == null ? [] : d.sugestoes.filter(({ t }) => min === Infinity || ehRapida(t, min));
  const de = cabem.length ? (pag * 3) % (Math.ceil(cabem.length / 3) * 3) : 0;
  return (
    <div className="k-tempo">
      <p className="k-opcoes">
        {([[15, '15 min'], [30, '30 min'], [60, '1 h'], [Infinity, 'mais']] as const).map(([v, r]) => (
          <Txt key={r} ativo={min === v} aoClicar={() => (setMin(min === v ? null : v), setPag(0))}>{r}</Txt>
        ))}
      </p>
      {min != null && !cabem.length && <p className="k-nada">Nenhuma tarefa estimada cabe nesse tempo.</p>}
      {cabem.length > 0 && (
        <>
          <ul className="k-lista">
            {cabem.slice(de, de + 3).map((s) => {
              const x = coisa(s, s.t.tempo ? rotuloTempo(s.t.tempo) : s.motivo.split(' · ')[0]);
              return <Linha key={x.id} x={x} d={d} acoes={<Txt aoClicar={() => d.levar(x, 0)}>Fazer hoje</Txt>} />;
            })}
          </ul>
          {cabem.length > 3 && <Txt aoClicar={() => setPag((n) => n + 1)}>Outras</Txt>}
        </>
      )}
    </div>
  );
}
export function Habitos({ d, dias }: { d: Dia; dias?: boolean }) {
  return (
    <ul className="k-habitos">
      {d.habitos.map((h) => (
        <li key={h.id}>
          <button type="button" aria-pressed={h.hoje} onClick={() => d.marcarHabito(h.id)}>
            <i className="k-caixa" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M4 8.300l2.700 2.700L12 5.500" /></svg></i>
            <span>{h.nome}</span>
            {dias && (
              <span className="k-dias" aria-label={`${h.dias.filter(Boolean).length} dos últimos 6 dias`}>
                {h.dias.map((f, i) => <i key={i} data-f={f ? '' : undefined} />)}
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}
export const Desfazer = ({ d }: { d: Dia }) =>
  d.ultima && (
    <div className="k-aviso" role="status">
      {d.ultima.txt}
      <Txt aoClicar={d.desfazer}>Desfazer</Txt>
    </div>
  );
/** Os próximos dias em que dá para fazer: amanhã e os quatro seguintes. */
export const OutroDia = ({ x, d, depois }: { x: Coisa; d: Dia; depois?: () => void }) => (
  <span className="k-opcoes">
    {[1, 2, 3, 4, 5].map((n) => (
      <Txt key={n} aoClicar={() => (d.levar(x, n), depois?.())}>{n === 1 ? 'amanhã' : `${DIAS[diaDe(n).getDay()]} ${diaDe(n).getDate()}`}</Txt>
    ))}
  </span>
);
