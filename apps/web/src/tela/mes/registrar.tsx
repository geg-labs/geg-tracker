/* Registrar um item no objetivo aberto: o controle à esquerda, os dias ou a barra, e a conta. */
import { useContext, useState, type CSSProperties } from 'react';
import { Icone } from '@geg-labs/react';
import { Op, Painel } from '../controles';
import type { Status } from '../dados';
import { janelaMes, progressoItem } from './ritmo';
import { AtalhosStatus, SeletorStatus, StatusDerivado } from '../status';
import { Agenda, faltas, Balao, diasDe, nomeDia, textoFaltas } from './agenda';
import { detalhe, esperado, fmt, pct, ritmoQueFalta, unidade } from './contas';
import {
  comLog,
  forte,
  girarDia,
  marcarDia,
  metaDia,
  noDiaD,
  pularDia,
  somaValor,
  statusDoItem,
  type Item,
  type Obj,
  type Registro,
} from './dados';
import { diasDoMes } from './historico';
import { PropsItem, useEditarItem } from './item-props';
import { arrastarLinha, Pega } from '../arrastar';
import {
  acoesMover,
  AnelItem,
  Calendario,
  Campo,
  Chev,
  conta,
  Extras,
  Gat,
  MaisAcoes,
  Par,
  Prio,
  Quanto,
  Regua,
  semMeta,
  Trilho,
  useTom,
} from './pecas';

export type MudarItem = (oid: string, iid: string, f: (i: Item) => Item, aviso?: string) => void;

/** O passo do − e do +. Ex.: 2 litros de 0,25 em 0,25 → 8 partes; 15 minutos de 15 em 15 seria uma só, então vai de 1 em 1. */
const passoDia = (i: Item) => {
  const { meta, passo } = i.porDia!;
  return i.livre ? (passo ?? 1) : passo && meta / passo >= 3 ? passo : meta <= 30 ? 1 : 5;
};
/** O número que se escreve por cima. Vazio é 0, com o cursor depois dele: digitar 5 no 0 dá 5, nunca 05 nem 50. */
function NumDia({
  v,
  por,
  rotulo,
  foco,
}: {
  v: number;
  por: (n: number) => void;
  rotulo: string;
  foco?: boolean;
}) {
  const escrito = (n: number) => fmt(n).replace(/\./g, '');
  const [t, setT] = useState(escrito(v));
  const txt = (Number(t.replace(',', '.')) || 0) === v ? t : escrito(v);
  const fim = (e: { currentTarget: HTMLInputElement }) =>
    txt === '0' ? e.currentTarget.setSelectionRange(1, 1) : undefined;
  return (
    <input
      className="dq-campo"
      autoFocus={foco}
      inputMode="decimal"
      autoComplete="off"
      aria-label={rotulo}
      value={txt}
      data-zero={v ? undefined : ''}
      style={{ width: `${[...txt].reduce((s, c) => s + (c === ',' ? 0.45 : 1), 0.1)}ch` }}
      onFocus={(e) => (v ? e.target.select() : fim(e))}
      onClick={fim}
      onChange={(e) => {
        const x = e.target.value;
        if (!/^\d*[.,]?\d*$/.test(x)) return;
        const n =
          (txt === '0' && /^\d\d$/.test(x) ? x.replace('0', '') : x.replace(/^0+(?=\d)/, '')) ||
          '0';
        setT(n);
        por(Number(n.replace(',', '.')) || 0);
      }}
    />
  );
}
/** Quanto foi feito num dia: escrever, arrastar ou de passo em passo. A altura é a mesma vazio ou preenchido. */
export function Dia({
  i,
  d,
  mudar,
  fechar,
  foco,
}: {
  i: Item;
  d: number;
  mudar: (f: (x: Item) => Item) => void;
  fechar: () => void;
  foco?: boolean;
}) {
  const { meta, un } = i.porDia!,
    q = noDiaD(i, d),
    passo = passoDia(i),
    pulado = i.pulos?.includes(d);
  const max = i.livre ? forte(i) : meta,
    v = max ? Math.min(1, q / max) : 0,
    partes = !i.livre && meta / passo <= 12 ? Math.round(meta / passo) : 0;
  const por = (n: number) => {
    const x = Math.max(0, Math.round(n * 100) / 100);
    mudar((y) =>
      comLog({ ...y, pulos: y.pulos?.filter((k) => k !== d) }, [
        ...y.log.filter(([k]) => k !== d),
        ...(x > 0 ? [[d, x] as Registro] : []),
      ]),
    );
  };
  const nota = pulado
    ? 'Pulado, não conta'
    : i.livre
      ? i.compromisso
        ? `${fmt(i.feito)} de ${fmt(i.compromisso)} ${i.unidade} no mês`
        : `${fmt(i.feito)} ${i.unidade} no mês`
      : q >= meta
        ? 'Meta do dia cumprida'
        : `${meta - q === 1 ? 'Falta' : 'Faltam'} ${fmt(Math.round((meta - q) * 100) / 100)} ${unidade(meta - q, un)}`;
  return (
    <div
      className="hb-dia"
      role="group"
      aria-label={`Dia ${d} de ${i.titulo}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') fechar();
      }}
    >
      <p className="dq-cab">
        {i.titulo} · {d === janelaMes().dia ? 'hoje' : nomeDia(d)}
      </p>
      <div className="dq-meio">
        <button
          type="button"
          className="dq-passo"
          aria-label={`Menos ${fmt(passo)}`}
          disabled={!q}
          onClick={() => por(q - passo)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.500 8h9" />
          </svg>
        </button>
        <div className="dq-num">
          <span>
            <NumDia foco={foco} v={q} rotulo={`Quanto no dia ${d}`} por={por} />
            <button
              type="button"
              className="dq-limpar"
              data-some={q ? undefined : ''}
              aria-label="Limpar"
              title="Limpar"
              onClick={(e) => {
                por(0);
                e.currentTarget.parentElement!.querySelector('input')!.focus();
              }}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M5 5l6 6M11 5l-6 6" />
              </svg>
            </button>
          </span>
          <small>{i.livre ? un : `de ${fmt(meta)} ${un}`}</small>
        </div>
        <button
          type="button"
          className="dq-passo"
          aria-label={`Mais ${fmt(passo)}`}
          onClick={() => por(q + passo)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 3.500v9M3.500 8h9" />
          </svg>
        </button>
      </div>
      <span className="dq-barra" style={{ '--v': pct(v) } as CSSProperties}>
        <i />
        {Array.from({ length: Math.max(0, partes - 1) }, (_, k) => (
          <s key={k} style={{ left: `${((k + 1) / partes) * 100}%` }} />
        ))}
        <input
          type="range"
          aria-label={`${i.titulo} no dia ${d}`}
          min={0}
          max={max}
          step={i.livre ? Math.min(passo, 5) : passo}
          value={Math.min(q, max)}
          onChange={(e) => por(Number(e.target.value))}
        />
      </span>
      <p className="dq-nota">{nota}</p>
      {!i.livre && (
        <button
          type="button"
          className="dq-pular"
          aria-pressed={pulado}
          onClick={() => mudar((x) => pularDia(x, d))}
        >
          {pulado ? 'Não pular' : 'Pular o dia'}
        </button>
      )}
    </div>
  );
}
/** A régua que registra: sim ou não gira no toque; com quantidade, o dia pede o valor ali mesmo. */
export function ReguaDias({
  i,
  mes = 0,
  mudar,
}: {
  i: Item;
  mes?: number;
  mudar?: (f: (x: Item) => Item) => void;
}) {
  const [sel, setSel] = useState<number | null>(null);
  const { dias } = diasDoMes(mes),
    d = mudar && i.porDia ? sel : null;
  return (
    <span className="rg-caixa">
      <Regua
        i={i}
        mes={mes}
        sel={d}
        marcar={
          mudar && ((x) => (i.porDia ? setSel(sel === x ? null : x) : mudar((y) => girarDia(y, x))))
        }
      />
      {d != null && (
        <Balao
          painel
          key={d}
          em={(d - 0.5) / dias}
          rotulo={`${i.titulo}, dia ${d}`}
          fechar={() => setSel(null)}
        >
          <Dia i={i} d={d} mudar={mudar!} foco fechar={() => setSel(null)} />
        </Balao>
      )}
    </span>
  );
}
function CalendarioDias({
  i,
  tom,
  mudar,
}: {
  i: Item;
  tom: CSSProperties;
  mudar: (f: (x: Item) => Item) => void;
}) {
  const [sel, setSel] = useState<number | null>(null);
  return (
    <div className="mn hb-folha" style={tom}>
      <Calendario
        i={i}
        sel={sel}
        marcar={(d) => (i.porDia ? setSel(sel === d ? null : d) : mudar((x) => girarDia(x, d)))}
      />
      {sel != null && <Dia i={i} d={sel} mudar={mudar} fechar={() => setSel(null)} />}
    </div>
  );
}

/** Nome e meta do item, abertos pela conta (no celular, também pelo nome da tarefa). Mudar a meta vale para o mês todo, e a antiga fica guardada. */
function Ajustar({
  i,
  celular,
  mudar,
  tirar,
  fechar,
}: {
  i: Item;
  celular: boolean;
  mudar: (f: (x: Item) => Item) => void;
  tirar: () => void;
  fechar: () => void;
}) {
  /** A de quando o painel abriu. Definir pela primeira vez não é mudança: não há antiga para guardar. */
  const [orig] = useState(i.antes ?? i.compromisso);
  const meta = (n: number) =>
    mudar((y) => ({ ...y, compromisso: n, antes: !orig || n === orig ? undefined : orig }));
  return (
    <form
      className="pa-forma"
      onSubmit={(e) => {
        e.preventDefault();
        fechar();
      }}
    >
      {celular && (
        <label className="pa-campo">
          <span>Nome</span>
          <span className="pa-linha">
            <Campo
              exige
              valor={i.titulo}
              rotulo={`Nome de ${i.titulo}`}
              mudar={(titulo) => mudar((x) => ({ ...x, titulo }))}
            />
          </span>
        </label>
      )}
      {i.tipo === 'tarefa' && <PropsItem i={i} celular={celular} mudar={mudar} />}
      {i.tipo !== 'tarefa' && (
        <div className="pa-campo">
          <span>Meta do mês</span>
          <span className="pa-linha">
            <Campo
              numero
              exige={i.tipo === 'habito' && !i.livre}
              dica={i.tipo === 'habito' ? undefined : 'Quanto'}
              foco={!celular}
              classe="mn-meta"
              valor={i.compromisso ? String(i.compromisso) : ''}
              rotulo={`Meta de ${i.titulo}`}
              mudar={(x) => meta(Number(x))}
            />
            {i.livre ? (
              i.unidade
            ) : i.tipo === 'habito' ? (
              'dias'
            ) : (
              <Campo
                exige
                valor={i.unidade ?? ''}
                rotulo={`Unidade de ${i.titulo}`}
                mudar={(unidade) => mudar((x) => ({ ...x, unidade }))}
              />
            )}
          </span>
          {i.antes != null && (
            <span>
              Era {fmt(i.antes)}.{' '}
              <button type="button" className="nb mn-volta" onClick={() => meta(i.antes!)}>
                Voltar
              </button>
            </span>
          )}
        </div>
      )}
      {celular && (
        <Op
          inicio={<Icone nome="x" tamanho={15} />}
          rotulo="Remover do objetivo"
          aoPressionar={() => {
            fechar();
            tirar();
          }}
        />
      )}
    </form>
  );
}

export function LinhaRegistro({
  i,
  o,
  celular,
  item,
  tirar,
  mover,
}: {
  i: Item;
  o: Obj;
  celular: boolean;
  item: MudarItem;
  tirar: () => void;
  mover: (id: string, vizinha: string) => void;
}) {
  const tom = useTom()(o);
  const [aberta, setAberta] = useState(false);
  const { dia } = janelaMes();
  const mudar = (f: (x: Item) => Item, aviso?: string) => item(o.id, i.id, f, aviso);
  const v = progressoItem(i),
    alvo = metaDia(i),
    hoje = noDiaD(i, dia) >= alvo;
  const somar = (n: number) =>
    mudar(
      (x) => comLog(x, [...x.log, [dia, n]]),
      i.porDia && !i.livre
        ? `${i.titulo}: ${fmt(noDiaD(i, dia) + n)} de ${fmt(alvo)} ${i.porDia.un} hoje`
        : `${i.titulo}: ${fmt(i.feito + n)}${i.compromisso ? ` de ${fmt(i.compromisso)}` : ''} ${i.unidade}`,
    );
  const plano = useContext(Agenda),
    devendo = faltas(i, plano);
  const prox = i.feito < i.compromisso ? diasDe(plano, i.id).find((x) => x > dia) : undefined;
  const st = statusDoItem(i),
    simples = i.tipo === 'tarefa' && !i.subs;
  const por = (s: Status) =>
    mudar((x) => ({ ...comLog(x, s === 'done' ? [[dia, 1]] : []), status: s }));
  const agenda = devendo.length ? (
    <span key="d" className="mn-atras">
      {textoFaltas(devendo)}
    </span>
  ) : prox ? (
    <span key="p">
      {nomeDia(prox)}
      {somaValor(i)
        ? `: ${fmt(plano[i.id]![prox]!)} ${unidade(plano[i.id]![prox]!, i.unidade)}`
        : ''}
    </span>
  ) : null;
  /** O tamanho da conta, para o nome não passar por cima dela no celular. */
  const letras =
    i.porDia && !i.livre
      ? `${fmt(noDiaD(i, dia))} de ${fmt(alvo)} ${i.porDia.un}`.length
      : conta(i).length;
  const d = detalhe(i),
    pede = !simples && !i.subs && i.compromisso > 0 && v < 1 && v < esperado(i) && (
      <span key="r">{d.cabe ? `pede ${ritmoQueFalta(i)}` : 'não cabe mais no mês'}</span>
    );
  const nome = (
    <>
      <span className="mn-tit">
        {celular ? (
          i.titulo
        ) : (
          <Campo
            exige
            valor={i.titulo}
            rotulo={`Nome de ${i.titulo}`}
            mudar={(titulo) => mudar((x) => ({ ...x, titulo }))}
          />
        )}
        <Extras i={i} />
      </span>
      {(pede || agenda) && (
        <small className="rg-partes">
          {pede}
          {agenda}
        </small>
      )}
    </>
  );
  const anel = <AnelItem i={i} acao />;
  const ajustar = (fechar: () => void) => (
    <Ajustar i={i} celular={celular} mudar={mudar} tirar={tirar} fechar={fechar} />
  );
  const quanto =
    i.porDia && !i.livre ? (
      <>
        <b>
          {fmt(noDiaD(i, dia))} de {fmt(alvo)} {i.porDia.un}
        </b>
        <small>{conta(i)}</small>
      </>
    ) : (
      conta(i)
    );
  const ed = useEditarItem(i, celular, mudar),
    arrasto = arrastarLinha(i.id, celular, mover);
  return (
    <li
      style={tom}
      {...arrasto}
      ref={(li) => {
        arrasto.ref(li);
        ed.linha.current = li;
      }}
    >
      <div
        className="mn-reg"
        onClick={celular ? undefined : ed.clicar}
        data-tipo={i.tipo}
        data-dentro=""
        data-ok={v >= 1 ? '' : undefined}
        data-conta-longa={letras > 24 ? '' : undefined}
        style={{ '--conta': letras } as CSSProperties}
      >
        {!celular && <Pega fora />}
        {i.subs ? (
          <button
            type="button"
            className="mn-seta"
            aria-expanded={aberta}
            aria-label={`Subtarefas de ${i.titulo}`}
            onClick={() => setAberta(!aberta)}
          >
            <Chev />
          </button>
        ) : (
          <span />
        )}
        {i.tipo === 'tarefa' ? (
          <span className="mn-ctl">
            {i.subs ? (
              <StatusDerivado s={st} titulo={i.titulo} estilo="compacto" />
            ) : (
              <SeletorStatus estilo="compacto" valor={st} titulo={i.titulo} aoMudar={por} />
            )}
          </span>
        ) : i.tipo === 'habito' && !i.porDia ? (
          <button
            type="button"
            className="mn-ctl"
            aria-pressed={hoje}
            aria-label={`${i.titulo} hoje`}
            title={hoje ? 'Desmarcar hoje' : 'Marcar hoje'}
            onClick={() => mudar((x) => marcarDia(x, dia))}
          >
            {anel}
          </button>
        ) : i.porDia?.passo && !i.livre ? (
          <button
            type="button"
            className="mn-ctl"
            aria-label={`Mais ${fmt(i.porDia.passo)} em ${i.titulo}`}
            title={`Mais ${fmt(i.porDia.passo)} ${i.porDia.un}`}
            onClick={() => somar(i.porDia!.passo!)}
          >
            {anel}
          </button>
        ) : i.passo ? (
          <button
            type="button"
            className="mn-ctl"
            aria-label={`Mais ${i.passo} em ${i.titulo}`}
            title={`Mais ${i.passo}`}
            onClick={() => somar(i.passo!)}
          >
            {anel}
          </button>
        ) : (
          <Painel
            rotulo={`Registrar ${i.titulo}`}
            titulo={i.titulo}
            largura={240}
            alinhar="esquerda"
            folha={celular}
            gatilho={
              <Gat className="mn-ctl" aria-label={`Registrar ${i.titulo}`} title="Registrar">
                {anel}
              </Gat>
            }
          >
            {(fechar) => <Quanto i={i} registrar={somar} fechar={fechar} />}
          </Painel>
        )}
        {i.tipo === 'habito' && celular ? (
          <Painel
            rotulo={`Dias de ${i.titulo}`}
            titulo={i.titulo}
            folha
            gatilho={<Gat className="mn-nome mn-abre">{nome}</Gat>}
          >
            {() => <CalendarioDias i={i} tom={tom} mudar={mudar} />}
          </Painel>
        ) : i.tipo === 'tarefa' && celular ? (
          <Painel
            rotulo={`Mudar ${i.titulo}`}
            titulo="Mudar"
            folha
            gatilho={<Gat className="mn-nome mn-abre">{nome}</Gat>}
          >
            {ajustar}
          </Painel>
        ) : (
          <span className="mn-nome">{nome}</span>
        )}
        {i.tipo === 'habito' ? (
          <ReguaDias i={i} mudar={celular ? undefined : mudar} />
        ) : simples || semMeta(i) ? (
          <span className="mn-sem" />
        ) : (
          <Trilho
            v={v}
            esp={esperado(i)}
            rotulo={conta(i)}
            dica={
              <>
                <Par a="Feito" b={conta(i)} tom="feito" />
                <Par a="Ideal hoje" b={pct(esperado(i))} tom="risco" />
              </>
            }
          />
        )}
        <span className="mn-conta">
          {simples && !celular && <AtalhosStatus s={st} titulo={i.titulo} aoMudar={por} />}
          {i.tipo === 'tarefa' ? (
            <>
              {quanto}
              <Prio
                p={i.prio ?? null}
                titulo={i.titulo}
                mudar={(prio) => mudar((x) => ({ ...x, prio }))}
              />
            </>
          ) : (
            <Painel
              rotulo={`Meta de ${i.titulo}`}
              titulo={celular ? 'Mudar' : undefined}
              largura={230}
              folha={celular}
              gatilho={
                <Gat className="nb mn-quanto" aria-label={`Mudar a meta de ${i.titulo}`}>
                  {quanto}
                </Gat>
              }
            >
              {ajustar}
            </Painel>
          )}
        </span>
        {!celular && (
          <MaisAcoes
            nome={i.titulo}
            acoes={[
              ...acoesMover(o.itens, i.id, mover),
              { rotulo: 'Remover do objetivo', icone: 'x', aoPressionar: tirar },
            ]}
          />
        )}
      </div>
      {ed.props}
      {aberta && (
        <ul className="mn-subs">
          {i.subs!.map((s, n) => {
            const porS = (status: Status) =>
              mudar((x) => {
                const subs = x.subs!.map((y, k) =>
                  k === n ? { ...y, status, dia: status === 'done' ? dia : null } : y,
                );
                return {
                  ...comLog(
                    x,
                    subs.flatMap((y) => (y.dia == null ? [] : [[y.dia, 1] as Registro])),
                  ),
                  subs,
                };
              });
            return (
              <li
                key={s.titulo}
                className="mn-reg"
                data-tipo="tarefa"
                data-ok={s.status === 'done' ? '' : undefined}
              >
                <span className="mn-ctl">
                  <SeletorStatus
                    estilo="compacto"
                    valor={s.status}
                    titulo={s.titulo}
                    aoMudar={porS}
                  />
                </span>
                <span className="mn-tit">{s.titulo}</span>
                <span className="mn-conta">
                  {!celular && <AtalhosStatus s={s.status} titulo={s.titulo} aoMudar={porS} />}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}
