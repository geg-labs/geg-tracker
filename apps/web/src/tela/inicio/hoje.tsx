/* Hoje: o dia numa lista só, na ordem do que não pode esperar, com o motivo em cada linha. O dia tem três formas
(`VarianteInicio.dia`) para o usuário escolher na demonstração. Regras em grupos.ts. */
import { useMemo, useState, type ReactNode } from 'react';
import { Botao, Chip, Icone } from '@geg-labs/react';
import { Janela, IcArea } from '../controles';
import { areaPorId, ehRapida, rotuloTempo, SEM_AREA, type Tarefa } from '../dados';
import type { Acoes } from '../detalhe';
import { IndicadorPrio } from '../prioridade';
import { pendente } from '../status';
import { Ic } from '../icones';
import { montarHoje, type Item, type Sugestao } from './grupos';
import {
  curto,
  LinhaInicio,
  LinhaObjetivo,
  PorData,
  progresso,
  rotuloProximo,
  Secao,
  type ItemDoDia,
  type PropsAba,
} from './pecas';

export type FormaDia = 'lista' | 'agora' | 'niveis';

/** O que há para hoje: uma tarefa ou o item de um objetivo. */
type Coisa = { id: string; prio: number } & ({ it: Item } | { obj: ItemDoDia });
const tarefa = (it: Item): Coisa => ({ id: it.t.id, prio: it.t.prio ?? 9, it });

/** Por que está no dia: prazo vencido, prazo de hoje ou, sem prazo, quanto leva. */
function Motivo({ t }: { t: Tarefa }) {
  if (t.prazo != null && t.prazo < 0)
    return (
      <span className="in-motivo" data-m="atraso">
        {t.prazo === -1 ? 'Venceu ontem' : `Venceu há ${-t.prazo} dias`}
      </span>
    );
  if (t.prazo === 0)
    return (
      <span className="in-motivo" data-m="hoje">
        Vence hoje
      </span>
    );
  return t.tempo ? <span className="in-motivo">{rotuloTempo(t.tempo)}</span> : null;
}

export function Hoje(p: PropsAba & { forma: FormaDia; irTarefas: () => void }) {
  const { larg, linhas, mudar, objetivos, registrar, forma } = p;
  const h = useMemo(() => montarHoje(linhas), [linhas]);
  const [maisProx, setMaisProx] = useState(false);
  const [replanejar, setReplanejar] = useState(false);
  const abertas = (id: string) =>
    h.grupos.find((g) => g.id === id)!.itens.filter(({ t }) => pendente(t.status));
  const precisa = [...abertas('atrasadas'), ...abertas('prazoHoje')].map(tarefa);
  // Planejadas e itens de objetivo juntos, pela prioridade; no empate, a tarefa vem antes.
  const quero: Coisa[] = [
    ...abertas('planoHoje').map(tarefa),
    ...objetivos
      .filter((x) => !x.feitoHoje)
      .map((obj): Coisa => ({ id: obj.i.id, prio: obj.o.prio ?? 9, obj })),
  ].sort((a, b) => a.prio - b.prio);
  const proximos = abertas('proximos');
  const registrados = objetivos.filter((x) => x.feitoHoje);
  const nFeitas = h.feitas.length + registrados.length;
  const nada = !precisa.length && !quero.length;
  const cel = larg === 'celular';

  const linha = (c: Coisa) =>
    'it' in c ? (
      <LinhaInicio
        key={c.id}
        it={c.it}
        p={p}
        meta={cel ? <Motivo t={c.it.t} /> : undefined}
        depois={cel ? undefined : <Motivo t={c.it.t} />}
      />
    ) : (
      <LinhaObjetivo key={c.id} x={c.obj} registrar={registrar} />
    );
  const lista = (cs: Coisa[]) => <ul className="in-lista in-dia">{cs.map(linha)}</ul>;

  let dia: ReactNode;
  if (nada)
    dia = (
      <p className="in-frase">
        {nFeitas > 0 ? 'Tudo feito por hoje.' : 'Nada planejado para hoje.'}
      </p>
    );
  else if (forma === 'agora') dia = <Agora fila={[...precisa, ...quero]} linha={linha} p={p} />;
  else if (forma === 'niveis')
    dia = (
      <div className="in-niveis">
        {precisa.length > 0 && (
          <Secao
            icone="bandeira"
            tom="atrasadas"
            titulo="Não pode passar de hoje"
            n={precisa.length}
          >
            {lista(precisa)}
          </Secao>
        )}
        {quero.length > 0 && (
          <Secao icone="sun" tom="plano" titulo="Quero avançar hoje" n={quero.length}>
            {lista(quero)}
          </Secao>
        )}
      </div>
    );
  else dia = lista([...precisa, ...quero]);

  return (
    <div className="in-corpo" data-forma={forma}>
      <div className="in-col-princ">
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
        {dia}
        {nFeitas > 0 && (
          <Secao icone="check" tom="feito" titulo="Feito hoje" n={nFeitas}>
            <ul className="in-lista in-lista--compacta in-feitas">
              {h.feitas.map((it) => (
                <LinhaInicio key={it.t.id} it={it} p={p} />
              ))}
              {registrados.map((x) => (
                <LinhaObjetivo key={x.i.id} x={x} registrar={registrar} />
              ))}
            </ul>
          </Secao>
        )}
      </div>
      <div className="in-col-lado">
        <TempoLivre sugestoes={h.sugestoes} p={p} />
        {proximos.length > 0 && (
          <Secao
            icone="cal"
            titulo="Nos próximos dias"
            acao={
              proximos.length > 4 && (
                <button type="button" className="in-link" onClick={() => setMaisProx((x) => !x)}>
                  {maisProx ? 'Menos' : `Mais ${proximos.length - 4}`}
                </button>
              )
            }
          >
            <PorData
              itens={maisProx ? proximos : proximos.slice(0, 4)}
              rotulo={rotuloProximo}
              p={p}
            />
          </Secao>
        )}
        <button type="button" className="in-ir" onClick={p.irTarefas}>
          Abrir a tela Tarefas
          <Ic nome="seta" tamanho={16} />
        </button>
      </div>
      {replanejar && (
        <Replanejar
          itens={h.anteriores}
          larg={larg}
          mudar={mudar}
          aoFechar={() => setReplanejar(false)}
        />
      )}
    </div>
  );
}

/** Uma coisa em destaque por vez; "Depois" manda para o fim da fila. */
function Agora({ fila, linha, p }: { fila: Coisa[]; linha: (c: Coisa) => ReactNode; p: PropsAba }) {
  const [puladas, setPuladas] = useState<string[]>([]);
  const vez = (c: Coisa) => puladas.lastIndexOf(c.id);
  const ordem = [...fila].sort((a, b) => vez(a) - vez(b));
  const c = ordem[0]!;
  const resto = ordem.slice(1);
  const t = 'it' in c ? c.it.t : undefined;
  const obj = 'obj' in c ? c.obj : undefined;
  const area = t ? t.area || ('it' in c ? c.it.mae?.area : '') : obj!.o.area;
  const prio = t ? t.prio : obj!.o.prio;
  return (
    <>
      <section className="in-agora" aria-label="Agora" data-id={c.id}>
        <span className="in-agora-meta">
          <IcArea a={areaPorId(area ?? '') ?? SEM_AREA} circulo={!!obj} />
          <span>{(areaPorId(area ?? '') ?? SEM_AREA).nome}</span>
          {t && <Motivo t={t} />}
          {obj && <span className="in-motivo">{progresso(obj)}</span>}
          {prio != null && <IndicadorPrio p={prio} />}
        </span>
        {t ? (
          <button type="button" className="ln-abrir in-agora-tit" onClick={() => p.abrir(t.id)}>
            {t.titulo}
          </button>
        ) : (
          <span className="in-agora-tit">
            {obj!.i.titulo}
            <small>{obj!.o.titulo}</small>
          </span>
        )}
        <span className="in-agora-acoes">
          {t && !t.filhos?.length && (
            <Botao
              variante="primario"
              icone="check"
              aoPressionar={() => p.mudar(t.id, { status: 'done', fechada: 0 })}
            >
              Concluir
            </Botao>
          )}
          {t && !!t.filhos?.length && (
            <Botao variante="primario" aoPressionar={() => p.abrir(t.id)}>
              Ver subtarefas
            </Botao>
          )}
          {obj && (
            <Botao variante="primario" icone="plus" aoPressionar={() => p.registrar(obj.i.id)}>
              Registrar
            </Botao>
          )}
          {resto.length > 0 && (
            <Botao variante="fantasma" aoPressionar={() => setPuladas((x) => [...x, c.id])}>
              Depois
            </Botao>
          )}
        </span>
      </section>
      {resto.length > 0 && <ul className="in-lista in-dia">{resto.map(linha)}</ul>}
    </>
  );
}

const TEMPOS = [
  { min: 15, rotulo: '15 min' },
  { min: 30, rotulo: '30 min' },
  { min: 60, rotulo: '1 h' },
  { min: null, rotulo: 'Qualquer' },
];
/** Escolher algo quando sobra um tempo: filtra pela estimativa; "Fazer hoje" põe no dia. */
function TempoLivre({ sugestoes, p }: { sugestoes: Sugestao[]; p: PropsAba }) {
  const [min, setMin] = useState<number | null>(null);
  const [pag, setPag] = useState(0);
  if (!sugestoes.length) return null;
  const cabem = min == null ? sugestoes : sugestoes.filter(({ t }) => ehRapida(t, min));
  const nPag = Math.max(1, Math.ceil(cabem.length / 3));
  const inicio = (pag % nPag) * 3;
  return (
    <Secao
      icone="timer"
      titulo="Tenho um tempo livre"
      acao={
        nPag > 1 && (
          <button type="button" className="in-link" onClick={() => setPag((x) => x + 1)}>
            Outras
          </button>
        )
      }
    >
      <div className="in-tempos" role="group" aria-label="Quanto tempo">
        {TEMPOS.map((x) => (
          <Chip
            key={x.rotulo}
            rotulo={x.rotulo}
            ativo={min === x.min}
            aoPressionar={() => {
              setMin(x.min);
              setPag(0);
            }}
          />
        ))}
      </div>
      {cabem.length > 0 ? (
        <ul className="in-lista">
          {cabem.slice(inicio, inicio + 3).map((s) => (
            <LinhaInicio
              key={s.t.id}
              it={s}
              p={p}
              // Um fato só: quanto leva ou, sem estimativa, por que está aqui.
              meta={
                s.t.tempo ? (
                  <span>{rotuloTempo(s.t.tempo)}</span>
                ) : s.motivo ? (
                  <span>{s.motivo.split(' · ')[0]}</span>
                ) : undefined
              }
              depois={
                <button
                  type="button"
                  className="in-dia-gat"
                  aria-label={`Fazer hoje: ${s.t.titulo}`}
                  onClick={() => p.mudar(s.t.id, { plano: { dia: 0 } })}
                >
                  Fazer hoje
                </button>
              }
            />
          ))}
        </ul>
      ) : (
        <p className="in-vazio">
          Nenhuma tarefa estimada em até {min === 60 ? '1 h' : `${min} min`}.
        </p>
      )}
    </Secao>
  );
}

function Replanejar({
  itens,
  larg,
  mudar,
  aoFechar,
}: {
  itens: Item[];
  larg: 'celular' | 'desktop';
  mudar: Acoes['mudar'];
  aoFechar: () => void;
}) {
  return (
    <Janela
      titulo="Replanejar"
      celular={larg === 'celular'}
      aoFechar={aoFechar}
      rodape={
        <>
          <span className="rp-esp" />
          <Botao variante="primario" aoPressionar={aoFechar}>
            Pronto
          </Botao>
        </>
      }
    >
      <p className="in-janela-txt">
        Estavam planejadas para dias que já passaram. Escolha onde cada uma fica.
      </p>
      <ul className="in-repl">
        {itens.map((it) => (
          <li key={it.t.id}>
            <span className="in-repl-tit">
              {it.t.titulo}
              <small>planejada para {curto((it.t.plano as { dia: number }).dia)}</small>
            </span>
            <div className="in-repl-ops" role="group" aria-label={`Replanejar ${it.t.titulo}`}>
              <Botao variante="contorno" aoPressionar={() => mudar(it.t.id, { plano: { dia: 0 } })}>
                Hoje
              </Botao>
              <Botao
                variante="contorno"
                aoPressionar={() => mudar(it.t.id, { plano: { semana: 0 } })}
              >
                Esta semana
              </Botao>
              <Botao variante="fantasma" aoPressionar={() => mudar(it.t.id, { plano: undefined })}>
                Sem plano
              </Botao>
            </div>
          </li>
        ))}
        {itens.length === 0 && <li className="in-vazio">Tudo replanejado.</li>}
      </ul>
    </Janela>
  );
}
