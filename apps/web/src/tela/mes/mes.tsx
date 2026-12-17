/* Mês: objetivos do mês, ritmo e rascunho do próximo mês (PRODUCT §5–7). PROTÓTIPO, rodada 1: os objetivos
ainda não estão na API; a tela recebe dados de exemplo (modelo em ritmo.ts) e guarda os registros só em memória.
A aparência tem alternativas (`definirVarianteMes`) para o usuário escolher. */
import { useState, type ReactNode } from 'react';
import { Anel, Botao, BotaoIcone, Etiqueta, Icone } from '@geg-labs/react';
import type { NomeIcone } from '@geg-labs/core';
import { Janela, IcArea } from '../controles';
import { areaPorId, SEM_AREA } from '../dados';
import { IndicadorPrio } from '../prioridade';
import {
  janelaMes,
  progressoItem,
  progressoObjetivo,
  ritmoItem,
  ritmoObjetivo,
  type ItemObjetivo,
  type JanelaMes,
  type Objetivo,
  type Situacao,
} from './ritmo';
import '../inicio/inicio.css';
import './mes.css';

/* ------------------------------------------------------------------ alternativas da rodada */
/** A · lista (uma linha por objetivo, abre no lugar); B · cartões agrupados por área. */
export type VarianteMes = 'lista' | 'cartoes';
let VARIANTE: VarianteMes = 'lista';
export const definirVarianteMes = (v: VarianteMes) => {
  VARIANTE = v;
};

export interface PropsMes {
  larg: 'celular' | 'desktop';
  objetivos: Objetivo[];
  /** Rascunho do próximo mês (objetivos planejados). */
  proximo: Objetivo[];
  /** Fechamento do mês anterior ainda não feito. */
  fechamento?: { mes: string; objetivos: number; diasRestantes: number };
  /** Aviso no topo (no app: "dados de exemplo", até os objetivos chegarem à API). */
  aviso?: ReactNode;
}

const MESES_LONGOS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
]; // prettier-ignore
const nomeMes = (j: JanelaMes) => MESES_LONGOS[Number(j.inicio.slice(5, 7)) - 1]!;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const num = (x: number) => x.toLocaleString('pt-BR');

const TOM: Record<Situacao, 'sucesso' | 'aviso' | 'primaria' | 'neutro'> = {
  cumprido: 'primaria',
  'no-ritmo': 'sucesso',
  abaixo: 'aviso',
  'sem-previsao': 'neutro',
};
const ROTULO: Record<Situacao, string> = {
  cumprido: 'Cumprido',
  'no-ritmo': 'No ritmo',
  abaixo: 'Abaixo do ritmo',
  'sem-previsao': 'Em andamento',
};
const ICONE_TIPO: Record<ItemObjetivo['tipo'], NomeIcone> = {
  tarefa: 'check',
  quantidade: 'chart',
  habito: 'flame',
};

/* ------------------------------------------------------------------ tela */
export function Mes({ larg, objetivos, proximo, fechamento, aviso }: PropsMes) {
  const j = janelaMes();
  const jProx = janelaMes(1);
  const [objs, setObjs] = useState(objetivos);
  const [revisao, setRevisao] = useState(false);
  /** Registro rápido: +1 na quantidade ou no hábito; na tarefa, alterna feita. */
  const registrar = (oid: string, iid: string) =>
    setObjs((os) =>
      os.map((o) =>
        o.id !== oid
          ? o
          : {
              ...o,
              itens: o.itens.map((i) =>
                i.id !== iid
                  ? i
                  : i.tipo === 'tarefa' && i.compromisso === 1
                    ? { ...i, feito: i.feito ? 0 : 1 }
                    : {
                        ...i,
                        feito: Math.min(i.feito + 1, i.tipo === 'habito' ? j.dia : Infinity),
                      },
              ),
            },
      ),
    );
  const sits = objs.map((o) => ritmoObjetivo(o, j).situacao);
  const n = (s: Situacao) => sits.filter((x) => x === s).length;
  const v = VARIANTE;
  const celular = larg === 'celular';

  return (
    <div className="mes" data-larg={larg} data-v={v}>
      <header className="ms-cab">
        <div>
          <p className="ms-sobre">Mês</p>
          <h2 className="ms-titulo">
            {nomeMes(j)[0]!.toUpperCase() + nomeMes(j).slice(1)} de {j.inicio.slice(0, 4)}
          </h2>
        </div>
        <div className="ms-tempo" aria-label={`Dia ${j.dia} de ${j.dias}`}>
          <span className="ms-tempo-txt">
            Dia <b>{j.dia}</b> de {j.dias} · faltam {j.dias - j.dia} dias
          </span>
          <span className="ms-trilho" aria-hidden="true">
            <span style={{ width: pct(j.dia / j.dias) }} />
          </span>
        </div>
      </header>
      {aviso}

      <p className="ms-resumo">
        <b>{objs.length} objetivos</b>
        {n('cumprido') > 0 && <span>{n('cumprido')} cumprido</span>}
        {n('no-ritmo') > 0 && <span>{n('no-ritmo')} no ritmo</span>}
        {n('abaixo') > 0 && <span data-s="abaixo">{n('abaixo')} abaixo do ritmo</span>}
      </p>

      {fechamento && (
        <button type="button" className="in-aviso" onClick={() => setRevisao(true)}>
          <Icone nome="info" tamanho={16} />
          <span>
            Falta fechar <b>{fechamento.mes}</b>: {fechamento.objetivos} objetivos esperam o
            resultado.
          </span>
          <b>Revisar</b>
        </button>
      )}

      <div className="ms-corpo">
        <section className="ms-sec" aria-label="Objetivos do mês">
          <h3 className="ms-sec-tit">Objetivos de {nomeMes(j)}</h3>
          {v === 'lista' ? (
            <ul className="ms-lista">
              {objs.map((o) => (
                <LinhaObjetivo key={o.id} o={o} j={j} registrar={registrar} />
              ))}
            </ul>
          ) : (
            <Cartoes objs={objs} j={j} registrar={registrar} />
          )}
        </section>

        <section className="ms-sec ms-prox" aria-label="Rascunho do próximo mês">
          <h3 className="ms-sec-tit">
            Rascunho de {nomeMes(jProx)}
            <span className="ms-sec-n">{proximo.length}</span>
          </h3>
          <p className="ms-nota">
            Planejado aos poucos; vira o ponto de partida do fechamento de {nomeMes(j)}.
          </p>
          <ul className="ms-rascunho">
            {proximo.map((o) => {
              const a = areaPorId(o.area) ?? SEM_AREA;
              return (
                <li key={o.id}>
                  <IcArea a={a} circulo />
                  <span className="ms-r-txt">
                    <span className="ms-r-tit">{o.titulo}</span>
                    <span className="ms-meta">
                      {o.continua ? (
                        <span>continua “{o.continua}”</span>
                      ) : o.anual ? (
                        <span>do anual “{o.anual}”</span>
                      ) : (
                        <span>novo</span>
                      )}
                      <span>
                        {o.itens.length} {o.itens.length === 1 ? 'item' : 'itens'}
                      </span>
                    </span>
                  </span>
                  {o.prio != null && <IndicadorPrio p={o.prio} />}
                </li>
              );
            })}
          </ul>
          <Botao variante="tonal" icone="plus" tamanho="pequeno">
            Objetivo para {nomeMes(jProx)}
          </Botao>
        </section>
      </div>

      {revisao && fechamento && (
        <Janela
          titulo={`Fechar ${fechamento.mes}`}
          celular={celular}
          aoFechar={() => setRevisao(false)}
          rodape={
            <>
              <Botao variante="fantasma" neutro aoPressionar={() => setRevisao(false)}>
                Depois
              </Botao>
              <span className="rp-esp" />
              <Botao variante="primario" aoPressionar={() => setRevisao(false)}>
                Começar
              </Botao>
            </>
          }
        >
          <p className="in-janela-txt">
            Os números de {fechamento.mes} já estão certos; a revisão registra o resultado de cada
            objetivo e o destino do que ficou pendente. Se não for feita em{' '}
            {fechamento.diasRestantes} dias, o mês é congelado como está.
          </p>
          <ol className="ms-passos">
            <li>Revisar o mês</li>
            <li>Resolver pendências</li>
            <li>Revisitar objetivos anuais</li>
            <li>Planejar {nomeMes(j)}</li>
          </ol>
        </Janela>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ A · lista */
function LinhaObjetivo({
  o,
  j,
  registrar,
}: {
  o: Objetivo;
  j: JanelaMes;
  registrar: (oid: string, iid: string) => void;
}) {
  const [aberto, setAberto] = useState(false);
  const a = areaPorId(o.area) ?? SEM_AREA;
  const p = progressoObjetivo(o);
  const { situacao, abaixo } = ritmoObjetivo(o, j);
  return (
    <li className="ms-obj" data-aberto={aberto ? '' : undefined}>
      <button
        type="button"
        className="ms-obj-cab"
        aria-expanded={aberto}
        onClick={() => setAberto((x) => !x)}
      >
        <IcArea a={a} circulo tam={16} />
        <span className="ms-obj-txt">
          <span className="ms-obj-tit">{o.titulo}</span>
          <span className="ms-meta">
            <span>{a.nome}</span>
            {o.anual && <span>do anual “{o.anual}”</span>}
            {abaixo > 0 && (
              <span data-s="abaixo">
                {abaixo} {abaixo === 1 ? 'item abaixo' : 'itens abaixo'} do ritmo
              </span>
            )}
          </span>
        </span>
        {o.prio != null && <IndicadorPrio p={o.prio} />}
        <span className="ms-obj-pct">{pct(p)}</span>
        <Barra valor={p} marca={j.dia / j.dias} situacao={situacao} />
        <span className="ms-obj-chev" aria-hidden="true">
          <Icone nome="chevd" tamanho={16} />
        </span>
      </button>
      {aberto && (
        <div className="ms-obj-corpo">
          {o.motivacao && <p className="ms-motivo">“{o.motivacao}”</p>}
          <ul className="ms-itens">
            {o.itens.map((i) => (
              <LinhaItem key={i.id} i={i} j={j} aoRegistrar={() => registrar(o.id, i.id)} />
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}

/** Barra do objetivo; a marca é quanto do mês já passou (não uma expectativa para tarefas). */
function Barra({ valor, marca, situacao }: { valor: number; marca: number; situacao: Situacao }) {
  return (
    <span className="ms-barra" data-s={situacao} aria-hidden="true">
      <span className="ms-barra-v" style={{ width: pct(valor) }} />
      <span className="ms-barra-m" style={{ left: pct(marca) }} />
    </span>
  );
}

function LinhaItem({
  i,
  j,
  aoRegistrar,
  compacta,
}: {
  i: ItemObjetivo;
  j: JanelaMes;
  aoRegistrar: () => void;
  compacta?: boolean;
}) {
  const r = ritmoItem(i, j);
  const simples = i.tipo === 'tarefa' && i.compromisso === 1;
  const quanto = simples
    ? i.feito
      ? 'feita'
      : 'pendente'
    : `${num(i.feito)} de ${num(i.compromisso)}${i.unidade ? ` ${i.unidade}` : i.tipo === 'tarefa' ? ' subtarefas' : ''}`;
  return (
    <li className="ms-item" data-feito={simples && i.feito ? '' : undefined} data-s={r.situacao}>
      {simples ? (
        <button
          type="button"
          className="ms-check"
          role="checkbox"
          aria-checked={!!i.feito}
          aria-label={`Concluir ${i.titulo}`}
          onClick={aoRegistrar}
        >
          {i.feito ? <Icone nome="check" tamanho={13} /> : null}
        </button>
      ) : (
        <span className="ms-item-ic" aria-hidden="true">
          <Icone nome={ICONE_TIPO[i.tipo]} tamanho={14} />
        </span>
      )}
      <span className="ms-item-txt">
        <span className="ms-item-tit">{i.titulo}</span>
        <span className="ms-meta">
          <span>{quanto}</span>
          {!compacta && r.frase && r.situacao !== 'cumprido' && (
            <span data-s={r.situacao}>{r.frase}</span>
          )}
          {r.situacao === 'cumprido' && !simples && <span data-s="cumprido">cumprido</span>}
        </span>
      </span>
      {!simples && (
        <span className="ms-item-mini" aria-hidden="true">
          <span style={{ width: pct(progressoItem(i)) }} />
        </span>
      )}
      {!simples && i.tipo !== 'tarefa' && (
        <BotaoIcone
          icone="plus"
          rotulo={i.tipo === 'habito' ? `Marcar hoje em ${i.titulo}` : `Registrar 1 em ${i.titulo}`}
          variante="tonal"
          tamanhoIcone={14}
          aoPressionar={aoRegistrar}
        />
      )}
    </li>
  );
}

/* ------------------------------------------------------------------ B · cartões por área */
function Cartoes({
  objs,
  j,
  registrar,
}: {
  objs: Objetivo[];
  j: JanelaMes;
  registrar: (oid: string, iid: string) => void;
}) {
  const areas = [...new Set(objs.map((o) => o.area))];
  return (
    <div className="ms-areas">
      {areas.map((id) => {
        const a = areaPorId(id) ?? SEM_AREA;
        return (
          <div key={id} className="ms-area">
            <h4 className="ms-area-tit">
              <IcArea a={a} tam={14} />
              {a.nome}
            </h4>
            <div className="ms-cartoes">
              {objs
                .filter((o) => o.area === id)
                .map((o) => (
                  <Cartao key={o.id} o={o} j={j} registrar={registrar} />
                ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Cartao({
  o,
  j,
  registrar,
}: {
  o: Objetivo;
  j: JanelaMes;
  registrar: (oid: string, iid: string) => void;
}) {
  const p = progressoObjetivo(o);
  const { situacao } = ritmoObjetivo(o, j);
  // A frase do cartão é a do item mais atrasado (ou a do primeiro com previsão).
  const frases = o.itens.map((i) => ritmoItem(i, j)).filter((r) => r.frase);
  const destaque = frases.find((r) => r.situacao === 'abaixo') ?? frases[0];
  return (
    <article className="ms-cartao" data-s={situacao}>
      <div className="ms-cartao-cab">
        <Anel valor={p} tamanho={58} mostrarValor rotulo={`Progresso de ${o.titulo}`} />
        <div className="ms-cartao-tit">
          <h5>{o.titulo}</h5>
          <span className="ms-meta">
            <Etiqueta tom={TOM[situacao]} ponto>
              {ROTULO[situacao]}
            </Etiqueta>
            {o.prio != null && <IndicadorPrio p={o.prio} />}
          </span>
        </div>
      </div>
      {o.motivacao && <p className="ms-motivo ms-motivo--curto">{o.motivacao}</p>}
      <ul className="ms-itens ms-itens--cartao">
        {o.itens.map((i) => (
          <LinhaItem key={i.id} i={i} j={j} compacta aoRegistrar={() => registrar(o.id, i.id)} />
        ))}
      </ul>
      {destaque && <Frase s={destaque.situacao}>{destaque.frase}</Frase>}
    </article>
  );
}

function Frase({ s, children }: { s: Situacao; children: ReactNode }) {
  return (
    <p className="ms-frase" data-s={s}>
      <Icone nome={s === 'abaixo' ? 'alert' : s === 'cumprido' ? 'check' : 'chart'} tamanho={14} />
      <span>
        {children}
        {s !== 'cumprido' && <span className="ms-estimativa"> · estimativa</span>}
      </span>
    </p>
  );
}
