/* Início: Hoje e Semana (PROPOSTA_PLANEJAMENTO §2–4). PROTÓTIPO, rodada 1: as regras estão em grupos.ts e a
aparência tem alternativas (`definirVarianteInicio`) para o usuário escolher. Trabalha sobre as mesmas linhas
da tela Tarefas (cada vez de uma série é uma linha) e muda as tarefas pelas mesmas ações. */
import { useMemo, useState, type ReactNode } from 'react';
import { Botao, BotaoIcone, Icone, Segmentado } from '@geg-labs/react';
import type { NomeIcone } from '@geg-labs/core';
import { Janela, IcArea } from '../controles';
import { areaPorId, SEM_AREA, type Status, type Tarefa } from '../dados';
import { IndicadorPrio } from '../prioridade';
import { SeletorMenu, SeletorStatus, pendente } from '../status';
import { Ic } from '../icones';
import { DIAS, HOJE, INICIO_SEMANA, MESES, rotuloPrazo } from '../visoes';
import { montarHoje, montarSemana, type IdGrupo, type Item } from './grupos';
import './inicio.css';

/* ------------------------------------------------------------------ alternativas da rodada */
export interface VarianteInicio {
  /** Hierarquia do Hoje: A · ícone e peso; B · fundo discreto (§3.5). */
  hier: 'icone' | 'fundo';
  /** Próximos prazos: depois dos grupos do dia, ou em pílulas no topo (§3.1). */
  prazos: 'depois' | 'pilulas';
  /** Questão 4: atrasada não planejada para hoje conta no placar? */
  atrasadasContam?: boolean;
  /** Questão 5: peso do foco da semana nas sugestões. */
  pesoFoco?: number;
}
let VARIANTE: VarianteInicio = { hier: 'icone', prazos: 'depois' };
export const definirVarianteInicio = (v: VarianteInicio) => {
  VARIANTE = v;
};

export interface PropsInicio {
  larg: 'celular' | 'desktop';
  /** Linhas da tela Tarefas (séries já expandidas). */
  linhas: Tarefa[];
  mudar: (id: string, campo: Partial<Tarefa>) => void;
  /** Leva para a tela Tarefas. */
  irTarefas: () => void;
}

/* ------------------------------------------------------------------ datas */
const diaDe = (rel: number) => {
  const x = new Date(HOJE);
  x.setDate(x.getDate() + rel);
  return x;
};
const NOMES_DIA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const LETRA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const dataLonga = (rel: number) => {
  const d = diaDe(rel);
  return `${NOMES_DIA[d.getDay()]}, ${d.getDate()} de ${MESES_LONGOS[d.getMonth()]}`;
};
const MESES_LONGOS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
]; // prettier-ignore
const curto = (rel: number) => {
  const d = diaDe(rel);
  return `${DIAS[d.getDay()]}, ${d.getDate()}`;
};
const rotuloProximo = (d: number) =>
  d === 1 ? 'amanhã' : d <= 3 ? `em ${d} dias` : curto(d).replace(',', '');

/* ------------------------------------------------------------------ linha */
const fechar = (s: Status): Partial<Tarefa> =>
  pendente(s) ? { status: s, fechada: undefined } : { status: s, fechada: 0 };

function LinhaInicio({
  it,
  mudar,
  meta,
  depois,
}: {
  it: Item;
  mudar: PropsInicio['mudar'];
  /** Texto pequeno sob o título (motivo da sugestão, onde está planejada…). */
  meta?: ReactNode;
  /** Algo à direita, antes da prioridade (menu de dia, data). */
  depois?: ReactNode;
}) {
  const { t, mae } = it;
  const a = areaPorId(t.area || mae?.area) ?? SEM_AREA;
  const feita = !pendente(t.status);
  return (
    <li className="in-ln" data-fechada={feita ? '' : undefined}>
      <SeletorStatus
        valor={t.status}
        aoMudar={(s) => mudar(t.id, fechar(s))}
        titulo={t.titulo}
        estilo="compacto"
        vez={!!t.vez}
      />
      <IcArea a={a} />
      <span className="in-ln-txt">
        <span className="in-ln-tit">
          {t.titulo}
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

const ICONE_GRUPO: Record<IdGrupo | 'sugestoes', NomeIcone> = {
  atrasadas: 'alert',
  prazoHoje: 'timer',
  planoHoje: 'sun',
  proximos: 'cal',
  sugestoes: 'leaf',
};

function Secao({
  id,
  titulo,
  n,
  children,
  acao,
}: {
  id: IdGrupo | 'sugestoes';
  titulo: string;
  n?: number;
  children: ReactNode;
  acao?: ReactNode;
}) {
  return (
    <section className="in-sec" data-g={id} aria-label={titulo}>
      <h3 className="in-sec-tit">
        <span className="in-sec-ic" aria-hidden="true">
          <Icone nome={ICONE_GRUPO[id]} tamanho={14} />
        </span>
        {titulo}
        {n != null && <span className="in-sec-n">{n}</span>}
        {acao && <span className="in-sec-acao">{acao}</span>}
      </h3>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ Hoje */
function Hoje({ larg, linhas, mudar, irTarefas }: PropsInicio) {
  const { atrasadasContam, pesoFoco } = VARIANTE;
  const h = useMemo(
    () => montarHoje(linhas, { atrasadasContam, pesoFoco }),
    [linhas, atrasadasContam, pesoFoco],
  );
  const [pag, setPag] = useState(0);
  const [maisProx, setMaisProx] = useState(false);
  const [replanejar, setReplanejar] = useState(false);
  const v = VARIANTE;
  const proximos = h.grupos.find((g) => g.id === 'proximos')!;
  const doDia = h.grupos.filter((g) => g.id !== 'proximos' && g.itens.length);
  const { feitas, total, extras } = h.placar;
  const nPag = Math.max(1, Math.ceil(h.sugestoes.length / 3));
  const sugs = h.sugestoes.slice((pag % nPag) * 3, (pag % nPag) * 3 + 3);
  const abertas = linhas.filter((t) => pendente(t.status)).length;

  const listaProximos = (
    <Secao
      id="proximos"
      titulo={proximos.titulo}
      n={proximos.itens.length}
      acao={
        proximos.itens.length > 3 && (
          <button type="button" className="in-link" onClick={() => setMaisProx((x) => !x)}>
            {maisProx ? 'Menos' : `Mais ${proximos.itens.length - 3}`}
          </button>
        )
      }
    >
      <ul className="in-lista in-lista--compacta">
        {(maisProx ? proximos.itens : proximos.itens.slice(0, 3)).map((it) => (
          <LinhaInicio
            key={it.t.id}
            it={it}
            mudar={mudar}
            depois={<span className="in-quando">{rotuloProximo(it.t.prazo!)}</span>}
          />
        ))}
      </ul>
    </Secao>
  );

  return (
    <div className="in-hoje" data-hier={v.hier} data-larg={larg}>
      <header className="in-cab">
        <div>
          <p className="in-sobre">Hoje</p>
          <h2 className="in-data">{dataLonga(0)}</h2>
        </div>
        <div className="in-placar" aria-label={`${feitas} de ${total} do dia feitas`}>
          <b>
            {feitas}
            <span> de {total}</span>
          </b>
          <span className="in-barra" aria-hidden="true">
            <i style={{ width: total ? `${(feitas / total) * 100}%` : 0 }} />
          </span>
          {extras > 0 && <span className="in-extra">+{extras} extra</span>}
        </div>
      </header>

      {v.prazos === 'pilulas' && proximos.itens.length > 0 && (
        <div className="in-pilulas" role="list" aria-label="Próximos prazos">
          {proximos.itens.map((it) => (
            <span key={it.t.id} className="in-pilula" role="listitem">
              <b>{rotuloProximo(it.t.prazo!)}</b>
              {it.t.titulo}
            </span>
          ))}
        </div>
      )}

      {h.anteriores.length > 0 && (
        <button type="button" className="in-aviso" onClick={() => setReplanejar(true)}>
          <Icone nome="info" tamanho={16} />
          <span>
            {h.anteriores.length === 1
              ? '1 tarefa ficou de dias anteriores'
              : `${h.anteriores.length} tarefas ficaram de dias anteriores`}
          </span>
          <b>Replanejar</b>
        </button>
      )}

      {doDia.length === 0 && (
        <p className="in-vazio">Nada com prazo ou planejado para hoje. Veja as sugestões abaixo.</p>
      )}
      {doDia.map((g) => (
        <Secao key={g.id} id={g.id} titulo={g.titulo} n={g.itens.length}>
          <ul className="in-lista">
            {g.itens.map((it) => (
              <LinhaInicio
                key={it.t.id}
                it={it}
                mudar={mudar}
                meta={
                  g.id === 'atrasadas' ? (
                    <span className="in-atraso">
                      prazo {rotuloPrazo(it.t.prazo!).toLowerCase()}
                    </span>
                  ) : undefined
                }
              />
            ))}
          </ul>
        </Secao>
      ))}

      {v.prazos === 'depois' && proximos.itens.length > 0 && listaProximos}

      <Secao
        id="sugestoes"
        titulo="Se sobrar tempo"
        acao={
          nPag > 1 && (
            <button type="button" className="in-link" onClick={() => setPag((p) => p + 1)}>
              Outras sugestões
            </button>
          )
        }
      >
        {sugs.length ? (
          <ul className="in-lista in-lista--sug">
            {sugs.map((s) => (
              <LinhaInicio key={s.t.id} it={s} mudar={mudar} meta={<span>{s.motivo}</span>} />
            ))}
          </ul>
        ) : (
          <p className="in-vazio">Sem sugestões: tudo o que está aberto já tem dia.</p>
        )}
        <button type="button" className="in-todas" onClick={irTarefas}>
          Todas as tarefas · {abertas}
          <Icone nome="chev" tamanho={14} />
        </button>
      </Secao>

      {replanejar && (
        <Janela
          titulo="Replanejar"
          celular={larg === 'celular'}
          aoFechar={() => setReplanejar(false)}
          rodape={
            <>
              <span className="rp-esp" />
              <Botao variante="primario" aoPressionar={() => setReplanejar(false)}>
                Pronto
              </Botao>
            </>
          }
        >
          <p className="in-janela-txt">
            Estas tarefas estavam planejadas para dias que já passaram. Elas não voltam para o Hoje
            sozinhas: escolha onde cada uma fica.
          </p>
          <ul className="in-repl">
            {h.anteriores.map((it) => (
              <li key={it.t.id}>
                <span className="in-repl-tit">
                  {it.t.titulo}
                  <small>planejada para {curto((it.t.plano as { dia: number }).dia)}</small>
                </span>
                <div className="in-repl-ops" role="group" aria-label={`Replanejar ${it.t.titulo}`}>
                  <Botao
                    variante="contorno"
                    aoPressionar={() => mudar(it.t.id, { plano: { dia: 0 } })}
                  >
                    Hoje
                  </Botao>
                  <Botao
                    variante="contorno"
                    aoPressionar={() => mudar(it.t.id, { plano: { semana: 0 } })}
                  >
                    Esta semana
                  </Botao>
                  <Botao
                    variante="fantasma"
                    aoPressionar={() => mudar(it.t.id, { plano: undefined })}
                  >
                    Sem plano
                  </Botao>
                </div>
              </li>
            ))}
            {h.anteriores.length === 0 && <li className="in-vazio">Tudo replanejado.</li>}
          </ul>
        </Janela>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Semana */
function MenuDia({ it, dias, mudar }: { it: Item; dias: number[]; mudar: PropsInicio['mudar'] }) {
  const atual = it.t.plano && 'dia' in it.t.plano ? it.t.plano.dia : null;
  return (
    <SeletorMenu<number | null>
      valor={atual}
      rotulo={`Dia de ${it.t.titulo}`}
      classe="in-dia-gat"
      alinhar="direita"
      aoMudar={(d) => mudar(it.t.id, d == null ? { plano: { semana: 0 } } : { plano: { dia: d } })}
      gatilho={<span>{atual == null ? 'Escolher dia' : curto(atual)}</span>}
      opcoes={[
        ...dias.map((d) => ({
          v: d,
          rotulo: `${NOMES_DIA[diaDe(d).getDay()]}, ${diaDe(d).getDate()}${d === 0 ? ' · hoje' : ''}`,
          inicio: <Icone nome={d === 0 ? 'sun' : 'cal'} tamanho={16} />,
        })),
        {
          v: null,
          rotulo: 'Sem dia (foco da semana)',
          inicio: <Icone nome="star" tamanho={16} />,
          separarAntes: true,
        },
      ]}
    />
  );
}

function Semana({ larg, linhas, mudar }: PropsInicio) {
  const [desloc, setDesloc] = useState(0);
  const [diaSel, setDiaSel] = useState<number | null>(null);
  const s = useMemo(
    () => montarSemana(linhas, HOJE.getDay(), INICIO_SEMANA, desloc),
    [linhas, desloc],
  );
  const rels = s.dias.map((d) => d.rel);
  const a = diaDe(rels[0]!);
  const b = diaDe(rels[6]!);
  const rotulo =
    a.getMonth() === b.getMonth()
      ? `${a.getDate()}–${b.getDate()} ${MESES[b.getMonth()]}`
      : `${a.getDate()} ${MESES[a.getMonth()]} – ${b.getDate()} ${MESES[b.getMonth()]}`;
  const futuros = rels.filter((r) => r >= 0);
  const desk = larg === 'desktop';
  const ondePlanejada = (t: Tarefa) =>
    t.plano && 'dia' in t.plano
      ? `planejada ${curto(t.plano.dia)}`
      : t.plano && 'semana' in t.plano
        ? 'no foco da semana'
        : 'sem plano';

  const foco = (
    <Secao id="planoHoje" titulo="Foco da semana" n={s.foco.length}>
      {s.foco.length ? (
        <ul className="in-lista">
          {s.foco.map((it) => (
            <LinhaInicio
              key={it.t.id}
              it={it}
              mudar={mudar}
              depois={<MenuDia it={it} dias={futuros} mudar={mudar} />}
            />
          ))}
        </ul>
      ) : (
        <p className="in-vazio">Nada escolhido para esta semana ainda.</p>
      )}
      <button type="button" className="in-todas">
        <Icone nome="plus" tamanho={14} />
        Escolher do repositório
      </button>
    </Secao>
  );
  const prazos = (
    <Secao id="prazoHoje" titulo="Prazos da semana" n={s.prazos.length}>
      {s.prazos.length ? (
        <ul className="in-lista in-lista--compacta">
          {s.prazos.map((it) => (
            <LinhaInicio
              key={it.t.id}
              it={it}
              mudar={mudar}
              meta={<span>{ondePlanejada(it.t)}</span>}
              depois={
                <span className="in-quando" data-atraso={it.t.prazo! < 0 ? '' : undefined}>
                  {it.t.prazo! < 0 ? rotuloPrazo(it.t.prazo!) : curto(it.t.prazo!)}
                </span>
              }
            />
          ))}
        </ul>
      ) : (
        <p className="in-vazio">Nenhum prazo nesta semana.</p>
      )}
    </Secao>
  );
  const objetivos = (
    <Secao id="sugestoes" titulo="Objetivos que pedem atenção">
      <p className="in-vazio">
        Os objetivos do mês entram na etapa 5; aqui aparecem os que estão abaixo do ritmo.
      </p>
    </Secao>
  );

  return (
    <div className="in-semana" data-larg={larg}>
      <header className="in-cab">
        <div className="in-sem-nav">
          <BotaoIcone
            icone="chev"
            rotulo="Semana anterior"
            className="in-ant"
            aoPressionar={() => setDesloc((d) => d - 1)}
          />
          <div>
            <p className="in-sobre">
              {desloc === 0
                ? 'Esta semana'
                : desloc === 1
                  ? 'Próxima semana'
                  : desloc === -1
                    ? 'Semana passada'
                    : 'Semana'}
            </p>
            <h2 className="in-data">{rotulo}</h2>
          </div>
          <BotaoIcone
            icone="chev"
            rotulo="Próxima semana"
            aoPressionar={() => setDesloc((d) => d + 1)}
          />
        </div>
        <div
          className="in-placar"
          aria-label={`${s.placar.feitas} de ${s.placar.total} planejadas feitas`}
        >
          <b>
            {s.placar.feitas}
            <span> de {s.placar.total} planejadas</span>
          </b>
          <span className="in-barra" aria-hidden="true">
            <i
              style={{ width: s.placar.total ? `${(s.placar.feitas / s.placar.total) * 100}%` : 0 }}
            />
          </span>
          {s.prazos.length > 0 && <span className="in-extra">{s.prazos.length} prazos</span>}
        </div>
      </header>

      {!desk && (
        <div className="in-faixa" role="group" aria-label="Dias da semana">
          {s.dias.map((d) => {
            const dt = diaDe(d.rel);
            return (
              <button
                key={d.rel}
                type="button"
                aria-pressed={diaSel === d.rel}
                data-hoje={d.rel === 0 ? '' : undefined}
                data-passado={d.rel < 0 ? '' : undefined}
                onClick={() => setDiaSel(diaSel === d.rel ? null : d.rel)}
              >
                <small>{LETRA[dt.getDay()]}</small>
                <b>{dt.getDate()}</b>
                <span className="in-marcas" aria-hidden="true">
                  {d.planejadas.slice(0, 3).map((p) => (
                    <i
                      key={p.t.id}
                      className="in-ponto"
                      data-ok={pendente(p.t.status) ? undefined : ''}
                    />
                  ))}
                  {d.prazos.length > 0 && <i className="in-losango" />}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {desk ? (
        <div className="in-sem-desk">
          <div className="in-colunas" role="list" aria-label="Dias">
            {s.dias.map((d) => {
              const dt = diaDe(d.rel);
              return (
                <div
                  key={d.rel}
                  className="in-col"
                  role="listitem"
                  data-hoje={d.rel === 0 ? '' : undefined}
                  data-passado={d.rel < 0 ? '' : undefined}
                >
                  <div className="in-col-cab">
                    <small>{DIAS[dt.getDay()]}</small>
                    <b>{dt.getDate()}</b>
                  </div>
                  {d.prazos.map((p) => (
                    <div key={p.t.id} className="in-col-prazo" title="Prazo">
                      <i className="in-losango" aria-hidden="true" />
                      {p.t.titulo}
                    </div>
                  ))}
                  {d.planejadas.map((p) => (
                    <CartaoDia key={p.t.id} it={p} mudar={mudar} />
                  ))}
                  {!d.prazos.length && !d.planejadas.length && (
                    <span className="in-col-vazio">—</span>
                  )}
                </div>
              );
            })}
          </div>
          <div className="in-sem-lado">
            {foco}
            {prazos}
            {objetivos}
          </div>
        </div>
      ) : (
        <>
          {diaSel == null && foco}
          {diaSel == null && prazos}
          <Secao
            id="planoHoje"
            titulo={diaSel == null ? 'Por dia' : NOMES_DIA[diaDe(diaSel).getDay()]!}
          >
            {s.dias
              .filter((d) => diaSel == null || d.rel === diaSel)
              .map((d) => (
                <div key={d.rel} className="in-pordia" data-hoje={d.rel === 0 ? '' : undefined}>
                  <h4>
                    {curto(d.rel)}
                    {d.rel === 0 && <span>hoje</span>}
                  </h4>
                  {d.planejadas.length || d.prazos.length ? (
                    <ul className="in-lista in-lista--compacta">
                      {d.prazos.map((it) => (
                        <LinhaInicio
                          key={`p${it.t.id}`}
                          it={it}
                          mudar={mudar}
                          depois={<span className="in-quando">prazo</span>}
                        />
                      ))}
                      {d.planejadas.map((it) => (
                        <LinhaInicio key={it.t.id} it={it} mudar={mudar} />
                      ))}
                    </ul>
                  ) : (
                    <p className="in-vazio">Livre.</p>
                  )}
                </div>
              ))}
          </Secao>
          {diaSel == null && objetivos}
        </>
      )}
    </div>
  );
}

function CartaoDia({ it, mudar }: { it: Item; mudar: PropsInicio['mudar'] }) {
  const feita = !pendente(it.t.status);
  return (
    <div className="in-cartao" data-fechada={feita ? '' : undefined}>
      <SeletorStatus
        valor={it.t.status}
        aoMudar={(s) => mudar(it.t.id, fechar(s))}
        titulo={it.t.titulo}
        estilo="compacto"
        vez={!!it.t.vez}
      />
      <span className="in-cartao-tit">{it.t.titulo}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ Início */
export function Inicio(p: PropsInicio) {
  const [aba, setAba] = useState<'hoje' | 'semana'>(p.larg === 'desktop' ? 'semana' : 'hoje');
  return (
    <div className="inicio" data-larg={p.larg}>
      <div className="in-topo">
        <Segmentado
          rotulo="Início"
          valor={aba}
          aoMudar={(x) => setAba(x as 'hoje' | 'semana')}
          opcoes={[
            { valor: 'hoje', rotulo: 'Hoje' },
            { valor: 'semana', rotulo: 'Semana' },
          ]}
        />
      </div>
      {aba === 'hoje' ? <Hoje {...p} /> : <Semana {...p} />}
    </div>
  );
}
