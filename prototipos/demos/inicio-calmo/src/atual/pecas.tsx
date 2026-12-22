/* Peças comuns de Hoje e Semana: datas, linhas, seções, agenda, objetivos e marcas do calendário. */
import type { ReactNode } from 'react';
import { Icone } from '@geg-labs/react';
import { IcArea } from '../controles';
import { areaPorId, SEM_AREA, type Status, type Tarefa } from '../dados';
import type { Acoes } from '../detalhe';
import { ritmoItem, janelaMes, type ItemObjetivo, type Objetivo } from '../mes/ritmo';
import { IndicadorPrio } from '../prioridade';
import { SeletorStatus, StatusDerivado, pendente } from '../status';
import { Ic, type NomeIconeApp } from '../icones';
import { DIAS, HOJE, MESES } from '../visoes';
import type { Item } from './grupos';

/** Evento de dia inteiro do calendário. */
export interface Evento {
  id: string;
  titulo: string;
  /** Dias a partir de hoje. */
  dia: number;
}
export interface PropsAba {
  larg: 'celular' | 'desktop';
  /** Linhas da tela Tarefas (séries já expandidas). */
  linhas: Tarefa[];
  agenda: Evento[];
  mudar: Acoes['mudar'];
  abrir: (id: string) => void;
  objetivos: ItemDoDia[];
  registrar: (id: string) => void;
}

/* ------------------------------------------------------------------ datas */
export const diaDe = (rel: number) => {
  const x = new Date(HOJE);
  x.setDate(x.getDate() + rel);
  return x;
};
export const NOMES_DIA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const LETRA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
export const MESES_LONGOS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
]; // prettier-ignore
export const dataLonga = (rel: number) => {
  const d = diaDe(rel);
  return `${NOMES_DIA[d.getDay()]}, ${d.getDate()} de ${MESES_LONGOS[d.getMonth()]}`;
};
export const curto = (rel: number) => {
  const d = diaDe(rel);
  return `${DIAS[d.getDay()]}, ${d.getDate()}`;
};
export const curtoMes = (rel: number) => {
  const d = diaDe(rel);
  return `${d.getDate()} ${MESES[d.getMonth()]}`;
};
export const rotuloProximo = (d: number) =>
  d === 1 ? 'amanhã' : d <= 3 ? `em ${d} dias` : curto(d).replace(',', '');

/* ------------------------------------------------------------------ linhas e seções */
export const fechar = (s: Status): Partial<Tarefa> =>
  pendente(s) ? { status: s, fechada: undefined } : { status: s, fechada: 0 };

export function StatusDe({ t, mudar }: { t: Tarefa; mudar: Acoes['mudar'] }) {
  // Quem tem subtarefas segue o status delas.
  if (t.filhos?.length) return <StatusDerivado s={t.status} titulo={t.titulo} estilo="compacto" />;
  return (
    <SeletorStatus
      valor={t.status}
      aoMudar={(s) => mudar(t.id, fechar(s))}
      titulo={t.titulo}
      estilo="compacto"
      vez={!!t.vez}
    />
  );
}

export function LinhaInicio({
  it,
  p,
  meta,
  depois,
}: {
  it: Item;
  p: Pick<PropsAba, 'mudar' | 'abrir'>;
  /** Texto pequeno sob o título (motivo da sugestão, onde está planejada…). */
  meta?: ReactNode;
  /** Algo à direita, antes da prioridade (menu de dia, data). */
  depois?: ReactNode;
}) {
  const { t, mae } = it;
  const a = areaPorId(t.area || mae?.area) ?? SEM_AREA;
  return (
    <li className="in-ln" data-id={t.id} data-fechada={pendente(t.status) ? undefined : ''}>
      <StatusDe t={t} mudar={p.mudar} />
      <IcArea a={a} />
      <span className="in-ln-txt">
        <span className="in-ln-tit">
          <button type="button" className="ln-abrir in-abrir" onClick={() => p.abrir(t.id)}>
            {t.titulo}
          </button>
          {t.vez && <Ic nome="repetir" tamanho={12} />}
        </span>
        {(meta || mae) && (
          <span className="in-ln-meta">
            {mae && <span>em {mae.titulo}</span>}
            {meta}
          </span>
        )}
      </span>
      {depois}
      {t.prio != null && <IndicadorPrio p={t.prio} />}
    </li>
  );
}

export type Tom = 'atrasadas' | 'prazo' | 'plano' | 'feito' | 'calmo';
export function Secao({
  icone,
  tom = 'calmo',
  titulo,
  nota,
  n,
  children,
  acao,
}: {
  icone: NomeIconeApp;
  tom?: Tom;
  titulo: string;
  /** Uma frase curta que explica a seção. */
  nota?: string;
  n?: number;
  children: ReactNode;
  acao?: ReactNode;
}) {
  return (
    <section className="in-sec" data-tom={tom} aria-label={titulo}>
      <h3 className="in-sec-tit">
        <span className="in-sec-ic" aria-hidden="true">
          <Ic nome={icone} tamanho={14} />
        </span>
        {titulo}
        {n != null && n > 0 && <span className="in-sec-n">{n}</span>}
        {acao && <span className="in-sec-acao">{acao}</span>}
      </h3>
      {nota && <p className="in-nota">{nota}</p>}
      {children}
    </section>
  );
}
/** Placar: só com algo planejado. */
export function Placar({ feitas, total }: { feitas: number; total: number }) {
  if (!total) return null;
  return (
    <div className="in-placar">
      <span className="in-barra" aria-hidden="true">
        <i style={{ width: `${(feitas / total) * 100}%` }} />
      </span>
      <span>
        <b>{feitas}</b> de {total} {total === 1 ? 'feita' : 'feitas'}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ objetivos e agenda (exemplo) */
export interface ItemDoDia {
  i: ItemObjetivo;
  o: Objetivo;
  feitoHoje: boolean;
}
export const LIMITE_OBJETIVOS = 3;
/** Itens que pedem algo hoje: abaixo do ritmo, os de maior prioridade primeiro, no máximo 3 (PROPOSTA). */
export function itensDoDia(objs: Objetivo[]): { i: ItemObjetivo; o: Objetivo }[] {
  const j = janelaMes();
  return [...objs]
    .sort((a, b) => (a.prio ?? 9) - (b.prio ?? 9))
    .flatMap((o) => o.itens.map((i) => ({ i, o })))
    .filter(({ i }) => ritmoItem(i, j).situacao === 'abaixo')
    .slice(0, LIMITE_OBJETIVOS);
}
export function LinhaObjetivo({ x, registrar }: { x: ItemDoDia; registrar: (id: string) => void }) {
  const { i, o, feitoHoje } = x;
  const feito = i.feito + (feitoHoje ? 1 : 0);
  return (
    <li className="in-ln" data-fechada={feitoHoje ? '' : undefined}>
      <BotaoRegistrar x={x} registrar={registrar} />
      <IcArea a={areaPorId(o.area) ?? SEM_AREA} circulo />
      <span className="in-ln-txt">
        <span className="in-ln-tit">{i.titulo}</span>
        <span className="in-ln-meta">
          <span>{o.titulo}</span>
        </span>
      </span>
      <span className="in-quando in-prog">
        <span className="in-barra" aria-hidden="true">
          <i style={{ width: `${Math.min(feito / i.compromisso, 1) * 100}%` }} />
        </span>
        {progresso(x)}
      </span>
      {o.prio != null && <IndicadorPrio p={o.prio} />}
    </li>
  );
}
export const progresso = ({ i, feitoHoje }: ItemDoDia) =>
  `${(i.feito + (feitoHoje ? 1 : 0)).toLocaleString('pt-BR')} de ${i.compromisso.toLocaleString('pt-BR')} ${i.unidade ?? ''}`.trim();
export function BotaoRegistrar({
  x,
  registrar,
}: {
  x: ItemDoDia;
  registrar: (id: string) => void;
}) {
  return (
    <button
      type="button"
      className="in-reg"
      aria-pressed={x.feitoHoje}
      aria-label={x.feitoHoje ? `Desfazer ${x.i.titulo} hoje` : `Registrar ${x.i.titulo} hoje`}
      onClick={() => registrar(x.i.id)}
    >
      <Icone nome={x.feitoHoje ? 'check' : 'plus'} tamanho={14} />
    </button>
  );
}
/** Prazos agrupados por dia, com o dia numa coluna à esquerda. */
export function PorData({
  itens,
  rotulo,
  p,
  meta,
}: {
  itens: Item[];
  rotulo: (rel: number) => string;
  p: Pick<PropsAba, 'mudar' | 'abrir'>;
  meta?: (t: Tarefa) => ReactNode;
}) {
  const dias = [...new Set(itens.map(({ t }) => t.prazo!))];
  return (
    <ul className="in-lista in-datas">
      {dias.map((d) => (
        <li key={d} className="in-data-ln">
          <span className="in-data-dia" data-atraso={d < 0 ? '' : undefined}>
            {rotulo(d)}
          </span>
          <ul className="in-lista">
            {itens
              .filter(({ t }) => t.prazo === d)
              .map((it) => (
                <LinhaInicio key={it.t.id} it={it} p={p} meta={meta?.(it.t)} />
              ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
export function Agenda({ eventos }: { eventos: Evento[] }) {
  return (
    <ul className="in-agenda">
      {eventos.map((e) => (
        <li key={e.id}>{e.titulo}</li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ marcas do calendário */
/** Marcas do calendário: cada forma diz uma coisa, e a legenda usa as mesmas. */
export type TipoMarca = 'plano' | 'prazo' | 'ideal' | 'agenda';
export const ROTULO_MARCA: Record<TipoMarca, string> = {
  plano: 'Planejada',
  prazo: 'Prazo',
  ideal: 'Ideal até',
  agenda: 'Agenda',
};
export function Marca({ tipo, ok }: { tipo: TipoMarca; ok?: boolean }) {
  return (
    <i className="in-marca" data-m={tipo} data-ok={ok ? '' : undefined} aria-hidden="true">
      {tipo === 'prazo' && <Ic nome="bandeira" tamanho={11} />}
    </i>
  );
}
export function Legenda({ tipos }: { tipos: TipoMarca[] }) {
  if (!tipos.length) return null;
  return (
    <ul className="in-legenda" aria-label="Legenda">
      {tipos.map((t) => (
        <li key={t}>
          <Marca tipo={t} />
          {ROTULO_MARCA[t]}
        </li>
      ))}
    </ul>
  );
}
