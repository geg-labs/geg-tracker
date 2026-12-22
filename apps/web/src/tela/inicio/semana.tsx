/* Semana: distribuir o esforço pelos dias. Faixa de dias (celular ou seletor), colunas (computador) e blocos. */
import { useState } from 'react';
import { Botao, Dica, Icone } from '@geg-labs/react';
import { Janela, IcArea } from '../controles';
import { areaPorId, rotuloTempo, SEM_AREA, type Tarefa } from '../dados';
import type { Acoes } from '../detalhe';
import { IndicadorPrio } from '../prioridade';
import { SeletorMenu, pendente } from '../status';
import { DIAS, rotuloPrazo } from '../visoes';
import { semPlano, type Dia, type Item, type Semana } from './grupos';
import {
  Agenda,
  curto,
  curtoMes,
  diaDe,
  LETRA,
  Legenda,
  LinhaInicio,
  LinhaObjetivo,
  Marca,
  NOMES_DIA,
  PorData,
  ROTULO_MARCA,
  Secao,
  StatusDe,
  type Evento,
  type PropsAba,
  type TipoMarca,
} from './pecas';

export const eventosDe = (agenda: Evento[], rel: number) => agenda.filter((e) => e.dia === rel);
const plural = (n: number, um: string, varios: string) =>
  n ? `${n} ${n === 1 ? um : varios}` : '';
const resumoDia = (d: Dia, agenda: Evento[]) =>
  [
    plural(d.planejadas.length, 'planejada', 'planejadas'),
    plural(d.prazos.length, 'prazo', 'prazos'),
    d.ideais.length ? `${d.ideais.length} ideal até` : '',
    ...eventosDe(agenda, d.rel).map((e) => e.titulo),
  ]
    .filter(Boolean)
    .join(' · ') || 'nada marcado';

export function LegendaSemana({
  s,
  agenda,
  colunas,
}: {
  s: Semana;
  agenda: Evento[];
  colunas?: boolean;
}) {
  const tem: Record<TipoMarca, boolean> = {
    plano: !colunas && s.dias.some((d) => d.planejadas.length),
    prazo: s.dias.some((d) => d.prazos.length),
    ideal: s.dias.some((d) => d.ideais.length),
    agenda: !colunas && s.dias.some((d) => eventosDe(agenda, d.rel).length),
  };
  return <Legenda tipos={(Object.keys(tem) as TipoMarca[]).filter((t) => tem[t])} />;
}

/** Os sete dias em linha, com as marcas do que há em cada um. */
export function Faixa({
  s,
  agenda,
  dia,
  aoEscolher,
}: {
  s: Semana;
  agenda: Evento[];
  dia: number | null;
  aoEscolher: (rel: number) => void;
}) {
  return (
    <div className="in-faixa" role="group" aria-label="Dias da semana">
      {s.dias.map((d) => {
        const dt = diaDe(d.rel);
        return (
          <button
            key={d.rel}
            type="button"
            aria-pressed={dia === d.rel}
            aria-label={`${NOMES_DIA[dt.getDay()]}, ${dt.getDate()}: ${resumoDia(d, agenda)}`}
            data-hoje={d.rel === 0 ? '' : undefined}
            data-passado={d.rel < 0 ? '' : undefined}
            onClick={() => aoEscolher(d.rel)}
          >
            <small>{LETRA[dt.getDay()]}</small>
            <b>{dt.getDate()}</b>
            <span className="in-marcas">
              {d.prazos.length > 0 && <Marca tipo="prazo" />}
              {d.planejadas.length > 0 && (
                <Marca tipo="plano" ok={d.planejadas.every((x) => !pendente(x.t.status))} />
              )}
              {d.ideais.length > 0 && <Marca tipo="ideal" />}
              {eventosDe(agenda, d.rel).length > 0 && <Marca tipo="agenda" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Sete colunas com as tarefas de cada dia. `semCab` quando a faixa acima já diz os dias. */
export function Colunas({ s, p, semCab }: { s: Semana; p: PropsAba; semCab?: boolean }) {
  return (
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
            {!semCab && (
              <div className="in-col-cab">
                <small>{DIAS[dt.getDay()]}</small>
                <b>{dt.getDate()}</b>
              </div>
            )}
            {eventosDe(p.agenda, d.rel).map((e) => (
              <div key={e.id} className="in-col-evento">
                {e.titulo}
              </div>
            ))}
            {[
              // A planejada para o mesmo dia já leva a marca no cartão.
              ...d.prazos.map((x) => ({ x, tipo: 'prazo' as const })),
              ...d.ideais.map((x) => ({ x, tipo: 'ideal' as const })),
            ]
              .filter(({ x }) => !d.planejadas.some((y) => y.t.id === x.t.id))
              .map(({ x, tipo }) => (
                <Dica key={tipo + x.t.id} texto={`${ROTULO_MARCA[tipo]}: ${x.t.titulo}`}>
                  <button
                    type="button"
                    className="in-col-marca"
                    data-m={tipo}
                    data-fechada={pendente(x.t.status) ? undefined : ''}
                    onClick={() => p.abrir(x.t.id)}
                  >
                    <Marca tipo={tipo} />
                    <span>{x.t.titulo}</span>
                  </button>
                </Dica>
              ))}
            {d.planejadas.map((x) => (
              <div
                key={x.t.id}
                className="in-cartao"
                data-fechada={pendente(x.t.status) ? undefined : ''}
              >
                <StatusDe t={x.t} mudar={p.mudar} />
                <button
                  type="button"
                  className="ln-abrir in-cartao-tit"
                  onClick={() => p.abrir(x.t.id)}
                >
                  {x.t.titulo}
                </button>
                {(x.t.prazo === d.rel || x.t.alvo === d.rel) && (
                  <Marca tipo={x.t.prazo === d.rel ? 'prazo' : 'ideal'} />
                )}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

/** Um dia aberto (que não é hoje): agenda, prazos e planejadas. */
export function DiaAberto({ dia, p }: { dia: Dia; p: PropsAba }) {
  const eventos = eventosDe(p.agenda, dia.rel);
  return (
    <div className="in-aberto">
      {eventos.length > 0 && <Agenda eventos={eventos} />}
      {dia.prazos.length + dia.ideais.length + dia.planejadas.length > 0 ? (
        <ul className="in-lista">
          {(
            [
              ['prazo', dia.prazos],
              ['ideal', dia.ideais],
              [
                'plano',
                dia.planejadas.filter(
                  (x) => ![...dia.prazos, ...dia.ideais].some((y) => y.t.id === x.t.id),
                ),
              ],
            ] as [TipoMarca, Item[]][]
          ).flatMap(([tipo, its]) =>
            its.map((it) => (
              <LinhaInicio
                key={tipo + it.t.id}
                it={it}
                p={p}
                depois={
                  <span className="in-quando">
                    <Marca tipo={tipo} />
                    {ROTULO_MARCA[tipo]}
                  </span>
                }
              />
            )),
          )}
        </ul>
      ) : (
        !eventos.length && <p className="in-vazio">Nada marcado para este dia.</p>
      )}
    </div>
  );
}

function MenuDia({ it, dias, mudar }: { it: Item; dias: number[]; mudar: Acoes['mudar'] }) {
  const atual = it.t.plano && 'dia' in it.t.plano ? it.t.plano.dia : null;
  return (
    <SeletorMenu<number | null>
      valor={atual}
      rotulo={`Dia de ${it.t.titulo}`}
      classe="in-dia-gat"
      alinhar="direita"
      aoMudar={(d) => d != null && mudar(it.t.id, { plano: { dia: d } })}
      gatilho={<span>Escolher dia</span>}
      opcoes={dias.map((d) => ({
        v: d,
        rotulo: `${NOMES_DIA[diaDe(d).getDay()]}, ${diaDe(d).getDate()}${d === 0 ? ' · hoje' : ''}`,
        inicio: <Icone nome={d === 0 ? 'sun' : 'cal'} tamanho={16} />,
      }))}
    />
  );
}

/** O que falta decidir na semana: o que está sem dia, os prazos e os objetivos que ficaram para trás. */
export function Blocos({ s, desloc, p }: { s: Semana; desloc: number; p: PropsAba }) {
  const [escolher, setEscolher] = useState(false);
  const futuros = s.dias.map((d) => d.rel).filter((r) => r >= 0);
  const foco = s.foco.filter(({ t }) => pendente(t.status));
  const longas = desloc >= 0 ? s.demoradas.slice(0, 4) : [];
  const onde = (t: Tarefa) =>
    t.plano && 'dia' in t.plano ? (
      <span>planejada {curto(t.plano.dia)}</span>
    ) : t.plano?.semana === desloc ? (
      <span>sem dia ainda</span>
    ) : null;
  const linha = (it: Item) => (
    <LinhaInicio
      key={it.t.id}
      it={it}
      p={p}
      meta={it.t.tempo ? <span>leva {rotuloTempo(it.t.tempo)}</span> : undefined}
      depois={futuros.length > 0 ? <MenuDia it={it} dias={futuros} mudar={p.mudar} /> : undefined}
    />
  );
  return (
    <div className="in-blocos">
      {desloc >= 0 && (
        <Secao
          icone="sun"
          tom="plano"
          titulo="Falta escolher o dia"
          nota="O que você separou para a semana e o que leva 2 h ou mais."
          n={foco.length + longas.length}
        >
          <ul className="in-lista">{[...foco, ...longas].map(linha)}</ul>
          <button type="button" className="in-todas" onClick={() => setEscolher(true)}>
            <Icone nome="plus" tamanho={14} />
            Separar tarefas
          </button>
        </Secao>
      )}
      {(s.prazos.length > 0 || s.depois.length > 0) && (
        <Secao icone="bandeira" tom="prazo" titulo="Prazos" n={s.prazos.length}>
          {s.prazos.length > 0 && (
            <PorData
              itens={s.prazos}
              rotulo={(d) => (d <= 0 ? rotuloPrazo(d) : curto(d))}
              p={p}
              meta={onde}
            />
          )}
          {s.depois.length > 0 && (
            <>
              <h4 className="in-subtit">Depois desta semana</h4>
              <PorData itens={s.depois.slice(0, 5)} rotulo={curtoMes} p={p} meta={onde} />
            </>
          )}
        </Secao>
      )}
      {desloc === 0 && p.objetivos.length > 0 && (
        <Secao icone="alvo" titulo="Objetivos abaixo do ritmo" n={p.objetivos.length}>
          <ul className="in-lista">
            {p.objetivos.map((x) => (
              <LinhaObjetivo key={x.i.id} x={x} registrar={p.registrar} />
            ))}
          </ul>
        </Secao>
      )}
      {escolher && (
        <Separar linhas={p.linhas} semana={desloc} p={p} aoFechar={() => setEscolher(false)} />
      )}
    </div>
  );
}

/** Separar tarefas sem plano para a semana. As marcadas continuam na lista até fechar, para dar para desfazer. */
function Separar({
  linhas,
  semana,
  p,
  aoFechar,
}: {
  linhas: Tarefa[];
  semana: number;
  p: PropsAba;
  aoFechar: () => void;
}) {
  const [opcoes] = useState(() => semPlano(linhas));
  const [busca, setBusca] = useState('');
  const [marcadas, setMarcadas] = useState<Set<string>>(() => new Set());
  const norm = (x: string) => x.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const achadas = opcoes.filter((o) => norm(o.t.titulo).includes(norm(busca.trim())));
  const alternar = (id: string) => {
    const tem = marcadas.has(id);
    p.mudar(id, { plano: tem ? undefined : { semana } });
    setMarcadas((m) => {
      const n = new Set(m);
      if (tem) n.delete(id);
      else n.add(id);
      return n;
    });
  };
  return (
    <Janela
      titulo="Separar para a semana"
      celular={p.larg === 'celular'}
      aoFechar={aoFechar}
      rodape={
        <>
          <span className="rp-esp" />
          <Botao variante="primario" aoPressionar={aoFechar}>
            {marcadas.size ? `Pronto · ${marcadas.size}` : 'Pronto'}
          </Botao>
        </>
      }
    >
      <input
        className="in-busca"
        type="search"
        placeholder="Buscar tarefa"
        aria-label="Buscar tarefa"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
      />
      <ul className="in-lista in-separar">
        {achadas.map(({ t, mae }) => (
          <li key={t.id}>
            <button
              type="button"
              className="in-ln"
              aria-pressed={marcadas.has(t.id)}
              onClick={() => alternar(t.id)}
            >
              <span className="in-reg" aria-hidden="true">
                <Icone nome={marcadas.has(t.id) ? 'check' : 'plus'} tamanho={14} />
              </span>
              <IcArea a={areaPorId(t.area) ?? SEM_AREA} />
              <span className="in-ln-txt">
                <span className="in-ln-tit">{t.titulo}</span>
                {mae && <span className="in-ln-meta">em {mae.titulo}</span>}
              </span>
              {t.prio != null && <IndicadorPrio p={t.prio} />}
            </button>
          </li>
        ))}
        {!achadas.length && (
          <li className="in-vazio">
            {opcoes.length
              ? 'Nenhuma tarefa com esse nome.'
              : 'Tudo o que está aberto já tem plano.'}
          </li>
        )}
      </ul>
    </Janela>
  );
}
