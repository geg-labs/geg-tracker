/* O plano do ano: o que se pretende em cada mês, por objetivo. No celular, uma lista; no computador, as doze colunas. */
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { spreadLeftover, spreadMissing } from '@geg/domain';
import { Botao, Icone, Menu } from '@geg-labs/react';
import { IcArea, Op, Painel } from '../controles';
import { NOMES_MES, mesPorExtenso, progressoAno, type ObjAno } from './anual';
import { fmt, pct, unidade } from './contas';
import type { Obj } from './dados';
import {
  comNumero,
  comPlanejado,
  dizer,
  feitoEm,
  guardarInicial,
  inicial,
  intsDe,
  planejado,
  planoVisto,
  porNosMeses,
  semMes,
  sobras,
  temNumero,
  tirarInt,
  type Esqueleto,
  type Int,
  type PlanoVisto,
} from './esqueleto';
import { arrastarObjetivo, Pega } from '../arrastar';
import type { Prioridade } from '../dados';
import { areaDe, Campo, Chev, Gat, Prio, useTom } from './pecas';
import './plano-ano.css';

const DOZE = Array.from({ length: 12 }, (_, m) => m);
const nomeDe = (m: number) => {
  const n = mesPorExtenso(m);
  return n[0]!.toUpperCase() + n.slice(1);
};
const curto = (m: number) => {
  const n = NOMES_MES[m]!;
  return n[0]!.toUpperCase() + n.slice(1);
};

/** O que as partes da tela dividem. */
export interface Q {
  p: PlanoVisto;
  por: (f: (xs: Int[]) => Int[]) => void;
  celular: boolean;
  /** Vendo o plano inicial: nada muda. */ le: boolean;
  /** Objetivos com algo a decidir do mês que fechou. */ pend: (string | null)[];
  mensais: Obj[];
  mover: (id: string, de: string) => void;
  priorizar: (id: string, p: Prioridade) => void;
}
const objDe = (p: PlanoVisto, i: Int) => p.objs.find((o) => o.id === i.o);

/* ------------------------------------------------------------------ mudar ou criar */
/** O valor e o mês do que se pretende. `m` nulo: ainda sem mês. */
export function Forma({
  objs,
  hoje,
  por,
  i,
  o,
  m,
  fechar,
  larga,
  outro,
}: {
  objs: ObjAno[];
  hoje: number;
  por: (f: (xs: Int[]) => Int[]) => void;
  i?: Int;
  o?: ObjAno | null;
  m: number | null;
  fechar: () => void;
  /** Aberta na própria linha, e não num painel. */ larga?: boolean;
  /** Pôr mais um no mesmo mês. */ outro?: () => void;
}) {
  const [dono, setDono] = useState<ObjAno | null>(
    i ? (objs.find((x) => x.id === i.o) ?? null) : (o ?? null),
  );
  /** Ao criar, quantos meses quiser; ao mudar, um só. */
  const [meses, setMeses] = useState(m == null ? [] : [m]);
  const [v, setV] = useState(i ? String(i.n ?? i.txt) : '');
  const [escolhido, setEscolhido] = useState(!!i || o !== undefined);
  if (!escolhido)
    return (
      <>
        {objs.map((x) => (
          <Op
            key={x.id}
            inicio={<IcArea a={areaDe(x)} />}
            rotulo={x.titulo}
            aoPressionar={() => {
              setDono(x);
              setEscolhido(true);
            }}
          />
        ))}
        <Op
          inicio={<Icone nome="plus" tamanho={15} />}
          rotulo="Nenhum, é só deste mês"
          aoPressionar={() => setEscolhido(true)}
        />
      </>
    );
  const num = temNumero(dono),
    n = Number(v.replace(',', '.'));
  const vale = (num ? n > 0 : !!v.trim()) && (!!i || meses.length > 0);
  const salvar = () => {
    if (!vale) return;
    const val = num ? { n, txt: '' } : { txt: v.trim() };
    if (!i) por((xs) => porNosMeses(xs, dono, meses, val));
    else {
      const mes = meses[0] ?? null;
      por((xs) =>
        xs.map((x) => {
          if (x.id !== i.id) return x;
          const y: Int = { ...x, ...val, m: mes };
          // Noutro mês, o objetivo mensal que nasceu dele já não é este.
          if (mes !== x.m) delete y.obj;
          return y;
        }),
      );
    }
    fechar();
  };
  return (
    <form
      className="pa-forma"
      data-larga={larga ? '' : undefined}
      onSubmit={(e) => {
        e.preventDefault();
        salvar();
      }}
    >
      <label className="pa-campo">
        <span className="pa-dono" title={dono?.titulo}>
          {dono && <IcArea a={areaDe(dono)} tam={15} />}
          <span>{dono?.titulo ?? 'Sem objetivo'}</span>
        </span>
        <span className="pa-linha">
          <input
            autoFocus
            value={v}
            inputMode={num ? 'decimal' : undefined}
            data-num={num ? '' : undefined}
            maxLength={200}
            placeholder={num ? '0' : 'O que você pretende?'}
            aria-label={num ? `Quantos ${dono.un}` : 'O que você pretende'}
            onChange={(e) => setV(num ? e.target.value.replace(/[^\d.,]/g, '') : e.target.value)}
          />
          {num && (meses.length > 1 ? `${dono.un} em cada mês` : dono.un)}
        </span>
      </label>
      <div className="pd">
        <div className="pd-grade" role="group" aria-label={i ? 'Mês' : 'Meses'}>
          {DOZE.map((k) => (
            <button
              key={k}
              type="button"
              aria-label={mesPorExtenso(k)}
              aria-pressed={meses.includes(k)}
              disabled={k < hoje && k !== m}
              onClick={() =>
                setMeses(i ? [k] : meses.includes(k) ? meses.filter((x) => x !== k) : [...meses, k])
              }
            >
              {curto(k)}
            </button>
          ))}
        </div>
      </div>
      {i && !num && !larga && hoje >= 0 && !i.viaMes && (
        <Op
          rotulo="Feito"
          marcado={i.feito}
          aoPressionar={() => {
            por((xs) => xs.map((x) => (x.id === i.id ? { ...x, feito: !x.feito } : x)));
            fechar();
          }}
        />
      )}
      {outro && (
        <Op
          inicio={<Icone nome="plus" tamanho={15} />}
          rotulo={`Outro em ${mesPorExtenso(m!)}`}
          aoPressionar={() => {
            // O texto já mudado não se perde; o mês marcado aqui só vale ao salvar.
            if (i && vale && !num) {
              const txt = v.trim();
              por((xs) => xs.map((x) => (x.id === i.id ? { ...x, txt } : x)));
            }
            outro();
          }}
        />
      )}
      <div className="pa-fim">
        {larga ? (
          <Botao tamanho="pequeno" variante="fantasma" aoPressionar={fechar}>
            Cancelar
          </Botao>
        ) : (
          i && (
            <Botao
              tamanho="pequeno"
              variante="fantasma"
              neutro
              aoPressionar={() => {
                por((xs) => tirarInt(xs, i));
                fechar();
              }}
            >
              Tirar
            </Botao>
          )
        )}
        <Botao tamanho="pequeno" desativado={!vale} aoPressionar={salvar}>
          Salvar
        </Botao>
      </div>
    </form>
  );
}
const Volta = () => (
  <svg
    viewBox="0 0 16 12"
    width="15"
    height="11"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.600"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M1.500 10.500C2.500 3.500 9.500 1.500 13 8" />
    <path d="M9.800 8.200 13.200 8.600 14 5.200" />
  </svg>
);
/** O que mudou desde o plano inicial, sem frase: o mês ou o valor antigo riscado. */
export function Mudou({ guardado, i, sohMes }: { guardado: boolean; i: Int; sohMes?: boolean }) {
  if (!guardado || i.m == null) return null;
  if (!i.ini)
    return (
      <span className="pa-novo" title="Entrou depois do plano inicial">
        novo
      </span>
    );
  return (
    <>
      {i.ini.m !== i.m && (
        <span className="pa-veio" title={`No plano inicial era ${mesPorExtenso(i.ini.m)}`}>
          <Volta />
          <s>{curto(i.ini.m)}</s>
          <span className="geg-oculto">, no plano inicial era {mesPorExtenso(i.ini.m)}</span>
        </span>
      )}
      {!sohMes && i.ini.n !== i.n && (
        <s className="pa-era" title="No plano inicial">
          {fmt(i.ini.n ?? 0)}
        </s>
      )}
      {!sohMes && i.ini.txt !== i.txt && (
        <s className="pa-era" title="No plano inicial">
          {i.ini.txt}
        </s>
      )}
    </>
  );
}
function Mais({
  q,
  o,
  m,
  classe,
  children,
}: {
  q: Q;
  o?: ObjAno | null;
  m: number;
  classe: string;
  children: ReactNode;
}) {
  if (q.le) return null;
  return (
    <Painel
      rotulo="Adicionar ao plano"
      titulo={q.celular ? 'Adicionar ao plano' : undefined}
      largura={264}
      alinhar={m > 7 ? 'direita' : 'esquerda'}
      folha={q.celular}
      gatilho={
        <Gat
          className={`nb ${classe}`}
          aria-label={
            o === undefined
              ? 'Adicionar ao plano'
              : `Adicionar em ${o?.titulo ?? 'Sem objetivo'}, ${mesPorExtenso(m)}`
          }
        >
          {children}
        </Gat>
      }
    >
      {(fechar) => (
        <Forma
          objs={q.p.objs}
          hoje={q.p.hoje}
          por={q.por}
          o={o}
          m={classe === 'pa-vaga' ? m : null}
          fechar={fechar}
        />
      )}
    </Painel>
  );
}

/** O que já está no mês e, num toque, mais um nele. */
function MudarOuMais({ q, i, fechar }: { q: Q; i: Int; fechar: () => void }) {
  const { p } = q,
    [outro, setOutro] = useState(false);
  const comum = { objs: p.objs, hoje: p.hoje, por: q.por, m: i.m, fechar };
  return outro ? (
    <Forma key="outro" {...comum} o={objDe(p, i) ?? null} />
  ) : (
    <Forma
      key="este"
      {...comum}
      i={i}
      outro={i.m != null && i.m >= p.hoje ? () => setOutro(true) : undefined}
    />
  );
}

/* ------------------------------------------------------------------ um passo */
type Sit = 'ok' | 'faltou' | 'agora' | 'vem';
const sitDe = ({ p, le }: Q, i: Int): Sit =>
  le || p.hoje < 0 || i.m == null
    ? 'vem'
    : i.feito
      ? 'ok'
      : i.m < p.hoje
        ? 'faltou'
        : i.m === p.hoje
          ? 'agora'
          : 'vem';
const DITO: Record<Sit, string> = {
  ok: ', feito',
  faltou: ', não feito',
  agora: ', este mês',
  vem: '',
};
const No = ({ s }: { s: Sit | 'era' }) => (
  <i className="pa-no" data-s={s}>
    {s === 'ok' && <Icone nome="check" tamanho={11} />}
  </i>
);
function Passo({
  q,
  i,
  bola,
}: {
  q: Q;
  i: Int;
  /** Só o círculo; o nome fica no cartão. */ bola?: boolean;
}) {
  const { p, celular, le } = q,
    s = sitDe(q, i);
  const corpo = bola ? (
    <>
      <No s={s} />
      <span className="geg-oculto">
        {i.txt}
        {DITO[s]}
      </span>
    </>
  ) : (
    <>
      <No s={s} />
      <span className="pa-txt">
        {i.txt}
        <span className="geg-oculto">{DITO[s]}</span>
        {!le && <Mudou guardado={p.guardado} i={i} />}
      </span>
    </>
  );
  if (le)
    return (
      <span className="pa-passo" data-s={s}>
        {corpo}
      </span>
    );
  const painel = (
    <Painel
      rotulo={`Mudar ${i.txt}`}
      titulo={celular ? 'Mudar o plano' : undefined}
      largura={264}
      alinhar={(i.m ?? 0) > 7 ? 'direita' : 'esquerda'}
      folha={celular}
      gatilho={
        <Gat className="nb pa-passo" data-s={s}>
          {corpo}
        </Gat>
      }
    >
      {(fechar) => <MudarOuMais q={q} i={i} fechar={fechar} />}
    </Painel>
  );
  return bola ? (
    <span
      className="pa-pega"
      draggable
      onDragStart={(e) => e.dataTransfer.setData('text/plain', i.id)}
    >
      {painel}
    </span>
  ) : (
    painel
  );
}
/** Soltar na linha muda o mês, que vem da posição do mouse. */
const soltar = (q: Q, o: ObjAno | null) =>
  q.le
    ? {}
    : {
        onDragOver: (e: DragEvent) => e.preventDefault(),
        onDrop: (e: DragEvent) => {
          e.preventDefault();
          const x = e.dataTransfer.getData('text/plain'),
            m = mesEm(e);
          if (m < q.p.hoje) return;
          q.por((xs) =>
            xs.map((i) => {
              if (i.id !== x || i.o !== (o?.id ?? null) || i.m === m) return i;
              const y = { ...i, m };
              delete y.obj;
              return y;
            }),
          );
        },
      };
const mesEm = (e: MouseEvent) => {
  const r = e.currentTarget.getBoundingClientRect();
  return Math.min(11, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * 12)));
};

/* ------------------------------------------------------------------ o objetivo em relance */
function exato({ p, le }: Q, o: ObjAno): string {
  if (o.como !== 'numero') {
    const is = intsDe(p, o);
    return p.hoje < 0 || le || o.como === 'direcao'
      ? is.length
        ? `${is.length} ${is.length === 1 ? 'passo' : 'passos'}`
        : ''
      : `${is.filter((i) => i.feito).length} de ${is.length} passos`;
  }
  if (p.hoje < 0 || le) {
    const f = semMes(p, o);
    return f > 0
      ? `${f === 1 ? 'falta' : 'faltam'} ${fmt(f)}`
      : f < 0
        ? `${f === -1 ? 'passa' : 'passam'} ${fmt(-f)}`
        : `${fmt(o.meta)} ${unidade(o.meta, o.un)}`;
  }
  const feito = (p.feitos.get(o.id) ?? []).reduce((s, x) => s + x, 0);
  return `${fmt(feito)} de ${fmt(o.meta)} ${unidade(o.meta, o.un)}`;
}
/** A parte cumprida; o valor exato só na dica. Ex.: 117 de 400 km → 29%. Montando o ano, o que falta distribuir. */
function Quanto({ q, o }: { q: Q; o: ObjAno | null }) {
  if (!o) return <span className="pa-res" />;
  const txt = exato(q, o),
    v = q.p.hoje < 0 || q.le ? null : progressoAno(o, q.mensais);
  if (v == null) return <span className="pa-res">{txt}</span>;
  return (
    <span className="pa-res">
      <span className="mn-dica" role="tooltip">
        {txt}
      </span>
      <b>{pct(v)}</b>
    </span>
  );
}
const DoObjetivo = ({ q, o }: { q: Q; o: ObjAno | null }) =>
  o && !q.le ? (
    <span className="pa-prio">
      <Prio p={o.prio ?? null} titulo={o.titulo} mudar={(x) => q.priorizar(o.id, x)} />
    </span>
  ) : null;
function Falta({ q, o }: { q: Q; o: ObjAno }) {
  const f = semMes(q.p, o);
  if (f <= 0 || q.le || q.pend.includes(o.id)) return null;
  const { hoje } = q.p;
  return (
    <p className="pa-falta">
      {q.celular && `${f === 1 ? 'Falta' : 'Faltam'} ${fmt(f)} ${unidade(f, o.un)} sem mês.`}
      <button
        type="button"
        className="in-txt"
        onClick={() =>
          q.por((xs) => comPlanejado(xs, o.id, spreadMissing(planejado(q.p, o), f, hoje)))
        }
      >
        {hoje >= 0
          ? `Dividir ${fmt(f)} ${unidade(f, o.un)} até dezembro`
          : 'Dividir nos meses livres'}
      </button>
    </p>
  );
}

/* ------------------------------------------------------------------ quantidade: uma barra por mês */
/** O tracejado é a altura que a barra tinha no plano inicial. */
function Barras({ q, o }: { q: Q; o: ObjAno }) {
  const { p, le, celular } = q,
    plan = planejado(p, o),
    feitos = p.feitos.get(o.id) ?? [];
  const eram = Array<number>(12).fill(0);
  if (p.guardado && !le)
    for (const i of p.ints) if (i.o === o.id && i.ini) eram[i.ini.m]! += i.ini.n ?? 0;
  const feito = (m: number) => (!le && p.hoje >= 0 && m <= p.hoje ? (feitos[m] ?? 0) : 0);
  const max = Math.max(1, ...DOZE.map((m) => Math.max(plan[m] ?? 0, feito(m), eram[m]!)));
  const mudar = (m: number, v: string) => {
    const n = Number(v);
    q.por((xs) =>
      n || xs.some((i) => i.o === o.id && i.m === m && i.ini && !i.fora)
        ? comPlanejado(
            xs,
            o.id,
            plan.map((x, k) => (k === m ? n : x)),
          )
        : xs.filter((i) => !(i.o === o.id && i.m === m && !i.fora)),
    );
  };
  return (
    <ul className="pa-cols" data-longo={o.meta >= 1000 ? '' : undefined}>
      {DOZE.map((m) => {
        const ja = !le && p.hoje >= 0 && m <= p.hoje,
          n = plan[m],
          era = p.guardado && !le && eram[m] !== (n ?? 0) ? eram[m]! : null;
        return (
          <li
            key={m}
            data-hoje={m === p.hoje ? '' : undefined}
            data-s={ja && m < p.hoje && feito(m) < (n ?? 0) ? 'faltou' : undefined}
          >
            <span
              className="pa-col"
              style={
                {
                  '--p': (n ?? 0) / max,
                  '--f': feito(m) / max,
                  '--e': (era ?? 0) / max,
                } as CSSProperties
              }
            >
              <i />
              <s />
              {!!era && <em />}
            </span>
            <span className="pa-val">
              {ja && <b>{fmt(feito(m))}</b>}
              {le || m < p.hoje ? (
                (n != null || !ja) && (
                  <span>
                    {ja ? 'de ' : ''}
                    {n ? fmt(n) : '–'}
                  </span>
                )
              ) : (
                <span>
                  {ja ? 'de ' : ''}
                  <Campo
                    numero
                    valor={n ? fmt(n) : ''}
                    dica="–"
                    rotulo={`${o.titulo} em ${mesPorExtenso(m)}`}
                    mudar={(v) => mudar(m, v)}
                  />
                </span>
              )}
              {!!era && celular && (
                <s className="pa-era" title="No plano inicial">
                  {fmt(era)}
                </s>
              )}
            </span>
            {celular && <span className="pa-mes">{nomeDe(m)}</span>}
          </li>
        );
      })}
    </ul>
  );
}
/** Os doze meses numa tira, com o objetivo fechado: barras para quantidade, nós para passos. */
function Tira({ q, o, is }: { q: Q; o: ObjAno | null; is: Int[] }) {
  const { p, le } = q;
  if (!temNumero(o))
    return (
      <span className="pa-tira" data-nos="" aria-hidden="true">
        {DOZE.map((m) => {
          const xs = is.filter((x) => x.m === m),
            // Com mais de um no mês, só fica cheio quando todos foram feitos.
            i = xs.find((x) => !x.feito) ?? xs[0];
          return (
            <i
              key={m}
              data-s={i ? sitDe(q, i) : undefined}
              data-n={xs.length > 1 ? xs.length : undefined}
            />
          );
        })}
      </span>
    );
  const plan = planejado(p, o),
    feito = (m: number) => (le || m > p.hoje ? 0 : (p.feitos.get(o.id)?.[m] ?? 0)),
    alto = (m: number) => Math.max(plan[m] ?? 0, feito(m)),
    max = Math.max(1, ...DOZE.map(alto));
  return (
    <span className="pa-tira" aria-hidden="true">
      {DOZE.map((m) => (
        <i
          key={m}
          style={{ '--p': alto(m) / max, '--f': feito(m) / (alto(m) || 1) } as CSSProperties}
        />
      ))}
    </span>
  );
}
const faixasDe = (p: PlanoVisto): (ObjAno | null)[] => [
  ...p.objs,
  ...(p.ints.some((i) => !i.o && !i.fora) ? [null] : []),
];
const tomDe = (p: PlanoVisto, o: ObjAno | null) => ({
  area: o?.area ?? p.ints.find((i) => !i.o && !i.fora)?.area ?? '',
});
/** Passos que saíram do mês em que estavam no plano inicial. */
const adiados = ({ p, le }: Q, is: Int[]) =>
  le || !p.guardado ? [] : is.filter((i) => i.ini && i.m != null && i.ini.m !== i.m);

/* ------------------------------------------------------------------ celular */
function PassosEmLista({ q, o, is }: { q: Q; o: ObjAno | null; is: Int[] }) {
  const { p } = q,
    foram = adiados(q, is),
    soltos = is.filter((i) => i.m == null);
  const ms = DOZE.filter((m) => is.some((i) => i.m === m) || foram.some((i) => i.ini!.m === m));
  return (
    <>
      <ol className="pa-vert">
        {ms.map((m) => (
          <li key={m} data-hoje={m === p.hoje ? '' : undefined}>
            <b>{curto(m)}</b>
            <div>
              {foram
                .filter((i) => i.ini!.m === m)
                .map((i) => (
                  <span key={`e${i.id}`} className="pa-passo" data-s="era">
                    <No s="era" />
                    <span className="pa-txt">
                      {i.ini!.txt}
                      <span className="pa-foi">
                        <Volta />
                        {curto(i.m!)}
                      </span>
                    </span>
                  </span>
                ))}
              {is
                .filter((i) => i.m === m)
                .map((i) => (
                  <Passo key={i.id} q={q} i={i} />
                ))}
            </div>
          </li>
        ))}
        {soltos.length > 0 && (
          <li>
            <b>Sem mês</b>
            <div>
              {soltos.map((i) => (
                <Passo key={i.id} q={q} i={i} />
              ))}
            </div>
          </li>
        )}
      </ol>
      <Mais q={q} o={o} m={Math.max(0, p.hoje)} classe="ao-mais">
        <Icone nome="plus" tamanho={14} />
        Adicionar
      </Mais>
    </>
  );
}
function PorObjetivo({ q, ab, setAb }: { q: Q; ab: string[]; setAb: (ids: string[]) => void }) {
  const { p } = q,
    tom = useTom();
  return (
    <ul className="mn-lista pa-lista">
      {faixasDe(p).map((o) => {
        const chave = o?.id ?? 'soltas',
          nome = o?.titulo ?? 'Sem objetivo',
          is = intsDe(p, o),
          aberto = ab.includes(chave),
          trocar = () => setAb(aberto ? [] : [chave]);
        return (
          <li
            key={chave}
            style={tom(tomDe(p, o))}
            {...(o && !q.le && arrastarObjetivo(o.id, true, q.mover))}
          >
            <div
              className="mn-ln"
              onClick={(e) =>
                !(e.target as HTMLElement).closest('button, .geg-menu, .folha, .folha-veu') &&
                trocar()
              }
            >
              <button
                type="button"
                className="mn-seta"
                aria-expanded={aberto}
                aria-label={`${aberto ? 'Fechar' : 'Abrir'} ${nome}`}
                onClick={trocar}
              >
                <Chev />
              </button>
              <IcArea a={areaDe(tomDe(p, o))} tam={17} />
              <span className="mn-tit">{nome}</span>
              {!aberto && <Tira q={q} o={o} is={is} />}
              <Quanto q={q} o={o} />
              <DoObjetivo q={q} o={o} />
            </div>
            {aberto && (
              <div className="pa-dentro">
                {temNumero(o) ? (
                  <>
                    <Barras q={q} o={o} />
                    <Falta q={q} o={o} />
                  </>
                ) : (
                  <PassosEmLista q={q} o={o} is={is} />
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/* ------------------------------------------------------------------ computador */
/** Um círculo por passo; apontar para a linha mostra os passos do objetivo, e para um adiado, o trecho entre os dois meses. */
function Bolas({
  q,
  o,
  is,
  abrir,
  nome,
}: {
  q: Q;
  o: ObjAno | null;
  is: Int[];
  abrir: () => void;
  /** Na vista compacta, o nome do objetivo encabeça o cartão. */ nome?: string;
}) {
  const { p, le } = q;
  const [cartao, setCartao] = useState<{ m: number; cima: boolean } | null>(null),
    [sobre, setSobre] = useState(-1),
    [liga, setLiga] = useState<string | null>(null);
  /** Abre onde o mouse entrou e fica parado ali; para cima quando não cabe embaixo. */
  const entrar = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect(),
      f = e.currentTarget.closest('.tela-lista')?.getBoundingClientRect();
    setCartao({
      m: mesEm(e),
      cima: !!f && r.bottom + is.length * 25 + 30 > f.bottom && r.top - f.top > f.bottom - r.bottom,
    });
  };
  const foram = adiados(q, is),
    ate = le || p.hoje < 0 ? 0 : (p.hoje + p.parte) / 12,
    par = foram.find((i) => i.id === liga);
  const aponta = (i: Int) => ({
    className: 'pa-bola',
    'data-par': liga === i.id ? '' : undefined,
    onMouseEnter: () => setLiga(i.id),
    onMouseLeave: () => setLiga(null),
  });
  return (
    <div
      className="pa-trilha"
      style={{ '--ate': ate } as CSSProperties}
      {...soltar(q, o)}
      onMouseEnter={entrar}
      onMouseLeave={() => setCartao(null)}
    >
      {cartao && (is.length > 0 || nome) && (
        <span
          className="mn-dica pa-cartao"
          data-cima={cartao.cima ? '' : undefined}
          aria-hidden="true"
          style={
            cartao.m > 5
              ? { right: `${((11 - cartao.m) / 12) * 100}%` }
              : { left: `${(cartao.m / 12) * 100}%` }
          }
        >
          {nome && <b>{nome}</b>}
          {[...is]
            .sort((x, y) => (x.m ?? 12) - (y.m ?? 12))
            .map((i) => (
              <span key={i.id} data-sobre={sobre === i.m ? '' : undefined}>
                <i>{i.m == null ? '–' : curto(i.m)}</i>
                <No s={sitDe(q, i)} />
                <span className="pa-txt">
                  {i.txt}
                  {!le && <Mudou guardado={p.guardado} i={i} sohMes />}
                </span>
              </span>
            ))}
        </span>
      )}
      {par && (
        <span
          className="pa-liga"
          aria-hidden="true"
          style={
            {
              '--de': Math.min(par.ini!.m, par.m!) / 12,
              '--a': Math.max(par.ini!.m, par.m!) / 12,
            } as CSSProperties
          }
        />
      )}
      {DOZE.map((m) => {
        const xs = is.filter((i) => i.m === m),
          eram = foram.filter((i) => i.ini!.m === m),
          cabem = (nome ? 3 : 2) - (eram.length ? 1 : 0);
        return (
          <div
            key={m}
            className="pa-cel"
            data-passou={(m + 0.5) / 12 <= ate ? '' : undefined}
            onMouseEnter={() => setSobre(m)}
          >
            {eram.slice(0, 1).map((i) => (
              <span key={`e${i.id}`} {...aponta(i)}>
                <span className="pa-passo" data-s="era">
                  <No s="era" />
                </span>
              </span>
            ))}
            {xs.slice(0, cabem).map((i) => (
              <span key={i.id} {...aponta(i)}>
                <Passo q={q} i={i} bola />
              </span>
            ))}
            {xs.length > cabem && (
              <button
                type="button"
                className="pa-mais1"
                onClick={abrir}
                aria-label={`Ver mais ${xs.length - cabem} em ${mesPorExtenso(m)}`}
              >
                +{xs.length - cabem}
              </button>
            )}
            {m >= p.hoje && !xs.length && !eram.length && (
              <Mais q={q} o={o} m={m} classe="pa-vaga">
                <i>
                  <Icone nome="plus" tamanho={12} />
                </i>
              </Mais>
            )}
          </div>
        );
      })}
    </div>
  );
}
/** Aberto em quatro colunas, com os nomes inteiros. */
function Trimestres({ q, o, is }: { q: Q; o: ObjAno | null; is: Int[] }) {
  const { hoje } = q.p,
    soltos = is.filter((i) => i.m == null);
  return (
    <div className="pa-tri">
      {[0, 3, 6, 9].map((t) => (
        <ol key={t}>
          {is
            .filter((i) => i.m != null && i.m >= t && i.m < t + 3)
            .sort((x, y) => x.m! - y.m!)
            .map((i) => (
              <li key={i.id} data-hoje={i.m === hoje ? '' : undefined}>
                <b>{curto(i.m!)}</b>
                <Passo q={q} i={i} />
              </li>
            ))}
          {t + 2 >= hoje && (
            <li>
              <Mais q={q} o={o} m={Math.max(t, hoje, 0)} classe="pa-tri-mais">
                <Icone nome="plus" tamanho={13} />
                Adicionar
              </Mais>
            </li>
          )}
        </ol>
      ))}
      {soltos.length > 0 && (
        <ol className="pa-sem" aria-label="Sem mês">
          {soltos.map((i) => (
            <li key={i.id}>
              <Passo q={q} i={i} />
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
function LinhaDoAno({ q, ab, setAb }: { q: Q; ab: string[]; setAb: (ids: string[]) => void }) {
  const { p, le } = q,
    tom = useTom(),
    caixa = useRef<HTMLDivElement>(null);
  const faixas = faixasDe(p),
    chaves = faixas.map((o) => o?.id ?? 'soltas'),
    todos = chaves.every((c) => ab.includes(c));
  // Os meses ficam presos no alto, por cima da folga de cima da lista.
  useLayoutEffect(() => {
    const e = caixa.current!,
      rolo = e.closest('.tela-lista');
    if (rolo) e.style.setProperty('--topo', getComputedStyle(rolo).paddingTop);
  }, []);
  return (
    <div ref={caixa} className="pa-tl" style={{ '--h': p.hoje } as CSSProperties}>
      {p.hoje >= 0 && !le && <span className="pa-hoje" aria-hidden="true" />}
      <div className="pa-tl-meses">
        {DOZE.map((m) => (
          <span key={m} data-hoje={m === p.hoje ? '' : undefined}>
            {curto(m)}
          </span>
        ))}
        <button
          type="button"
          className="in-mais pa-todos"
          aria-pressed={todos}
          aria-label="Abrir todos"
          title={todos ? 'Fechar todos' : 'Abrir todos'}
          onClick={() => setAb(todos ? [] : chaves)}
        >
          <svg
            viewBox="0 0 16 16"
            width="15"
            height="15"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.700"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path
              d={
                todos
                  ? 'M4.500 2.500 8 6l3.500-3.500M4.500 13.500 8 10l3.500 3.500'
                  : 'M4.500 6 8 2.500 11.500 6M4.500 10 8 13.500 11.500 10'
              }
            />
          </svg>
        </button>
      </div>
      {faixas.map((o, k) => {
        const is = intsDe(p, o),
          chave = chaves[k]!,
          nome = o?.titulo ?? 'Sem objetivo',
          aberto = ab.includes(chave),
          trocar = () => setAb(aberto ? ab.filter((x) => x !== chave) : [...ab, chave]);
        return (
          <section
            key={chave}
            aria-label={nome}
            style={tom(tomDe(p, o))}
            {...(o && !le && arrastarObjetivo(o.id, false, q.mover))}
          >
            <div
              className="mn-ln pa-cab"
              onClick={(e) =>
                !(e.target as HTMLElement).closest('button, .painel, .geg-menu') && trocar()
              }
            >
              <button
                type="button"
                className="mn-seta"
                aria-expanded={aberto}
                aria-label={`${aberto ? 'Fechar' : 'Abrir'} ${nome}`}
                onClick={trocar}
              >
                <Chev />
              </button>
              {o && !le && <Pega />}
              <IcArea a={areaDe(tomDe(p, o))} tam={17} />
              <span className="mn-tit" title={nome}>
                {nome}
              </span>
              {temNumero(o) && <Falta q={q} o={o} />}
              <Quanto q={q} o={o} />
              <DoObjetivo q={q} o={o} />
            </div>
            {/* Aberto, o desenho fechado sai: a lista toma o lugar da linha. */}
            {temNumero(o) ? (
              aberto ? (
                <Barras q={q} o={o} />
              ) : (
                <Tira q={q} o={o} is={is} />
              )
            ) : aberto ? (
              <Trimestres q={q} o={o} is={is} />
            ) : (
              <Bolas q={q} o={o} is={is} abrir={trocar} />
            )}
          </section>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ compacto */
/** Só as bolas, uma linha fina por objetivo, para ver onde o ano está cheio. O número no mês conta os passos dele. */
function Compacto({ q, abrir }: { q: Q; abrir: (chave: string) => void }) {
  const { p, le, celular } = q,
    tom = useTom(),
    faixas = faixasDe(p);
  const passos = faixas.filter((o) => !temNumero(o)).flatMap((o) => intsDe(p, o));
  return (
    <div className="pa-cp" style={{ '--h': p.hoje } as CSSProperties}>
      {p.hoje >= 0 && !le && <span className="pa-hoje" aria-hidden="true" />}
      <div className="pa-cp-meses">
        {DOZE.map((m) => {
          const n = passos.filter((i) => i.m === m).length;
          return (
            <span
              key={m}
              data-hoje={m === p.hoje ? '' : undefined}
              title={`${nomeDe(m)}: ${n} ${n === 1 ? 'passo' : 'passos'}`}
            >
              {celular ? curto(m)[0] : curto(m)}
              <small>{n || ''}</small>
            </span>
          );
        })}
      </div>
      {faixas.map((o) => {
        const chave = o?.id ?? 'soltas',
          nome = o?.titulo ?? 'Sem objetivo',
          is = intsDe(p, o),
          ir = () => abrir(chave);
        return (
          <section
            key={chave}
            aria-label={nome}
            style={tom(tomDe(p, o))}
            onClick={celular ? ir : undefined}
          >
            <button
              type="button"
              className="nb"
              aria-label={`Abrir ${nome}`}
              title={nome}
              onClick={ir}
            >
              <IcArea a={areaDe(tomDe(p, o))} tam={16} />
            </button>
            {celular || temNumero(o) ? (
              <span className="pa-cp-tira">
                <Tira q={q} o={o} is={is} />
                {!celular && (
                  <span className="mn-dica" aria-hidden="true">
                    <b>{nome}</b>
                    <span>{exato(q, o!)}</span>
                  </span>
                )}
              </span>
            ) : (
              <Bolas q={q} o={o} is={is} abrir={ir} nome={nome} />
            )}
          </section>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ o mês que fechou com algo faltando */
type Acao = 'feito' | 'passar' | 'dividir' | 'meta' | 'deixar';
function Sobras({ q, xs, agir }: { q: Q; xs: Int[]; agir: (i: Int, como: Acao) => void }) {
  const { p } = q,
    tom = useTom();
  if (!xs.length) return null;
  const mes = mesPorExtenso(p.hoje - 1);
  return (
    <section className="in-sec pa-sec" aria-label={`O que faltou em ${mes}`}>
      <header>
        <h3>
          O que faltou em {mes} <small>{xs.length}</small>
        </h3>
      </header>
      <ul className="mn-lista">
        {xs.map((i) => {
          const o = objDe(p, i),
            f = i.n == null ? 0 : Math.round((i.n - feitoEm(p, i)) * 100) / 100,
            area = { area: o?.area ?? i.area ?? '' };
          return (
            <li key={i.id} style={tom(area)}>
              <div className="dm-ln">
                <IcArea a={areaDe(area)} tam={17} />
                <span className="dm-txt">
                  <b>{i.n != null ? dizer(p.objs, { ...i, n: f }) : i.txt}</b>
                  <small>
                    {i.n != null
                      ? `${fmt(feitoEm(p, i))} de ${fmt(i.n)} no mês`
                      : (o?.titulo ?? 'Sem objetivo')}
                  </small>
                </span>
                <Menu
                  gatilho={
                    <Gat className="nb pa-acao">
                      Decidir
                      <Icone nome="chevd" tamanho={13} />
                    </Gat>
                  }
                  itens={[
                    ...(i.n == null
                      ? [{ rotulo: 'Já foi feito', aoPressionar: () => agir(i, 'feito') }]
                      : []),
                    {
                      rotulo: `Passar para ${mesPorExtenso(p.hoje)}`,
                      aoPressionar: () => agir(i, 'passar'),
                    },
                    ...(i.n != null && p.hoje < 11
                      ? [
                          {
                            rotulo: 'Dividir até dezembro',
                            aoPressionar: () => agir(i, 'dividir'),
                          },
                        ]
                      : []),
                    ...(i.n != null && o && o.meta > f
                      ? [
                          {
                            rotulo: `Diminuir a meta para ${fmt(o.meta - f)}`,
                            aoPressionar: () => agir(i, 'meta'),
                          },
                        ]
                      : []),
                    { rotulo: 'Deixar assim', aoPressionar: () => agir(i, 'deixar') },
                  ]}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ a aba */
export function PlanoDoAno({
  k,
  objs,
  porObjs,
  esq,
  setEsq,
  mensais,
  celular,
  topo,
  avisar,
  recem,
  novo,
  mover,
  priorizar,
  compacto,
  verCompacto,
}: {
  /** 0 é este ano; 1, o próximo. */ k: 0 | 1;
  objs: ObjAno[];
  porObjs: (f: (xs: ObjAno[]) => ObjAno[]) => void;
  esq: Esqueleto;
  setEsq: (f: (e: Esqueleto) => Esqueleto) => void;
  /** Os objetivos do mês, que somam nos do ano. */ mensais: Obj[];
  celular: boolean;
  /** Lugar do botão no cabeçalho, no computador. */ topo: HTMLElement | null;
  avisar: (txt: string, desfazer: () => void) => void;
  /** O objetivo que acabou de ser criado aparece aberto. */ recem: string | null;
  /** Criar um objetivo do ano: aqui, só enquanto não há nenhum. */ novo: ReactNode;
  mover: Q['mover'];
  priorizar: Q['priorizar'];
  /** Só as bolas, sem os nomes. */ compacto: boolean;
  verCompacto: (x: boolean) => void;
}) {
  const [le, setLe] = useState(false),
    [abertos, setAbertos] = useState<string[]>([]);
  useEffect(() => {
    if (recem) setAbertos((x) => (celular ? [recem] : [...x, recem]));
  }, [recem, celular]);
  const atual = planoVisto(k, objs, esq, mensais),
    faltou = sobras(atual),
    ve = le && !!esq.guardado;
  const q: Q = {
    p: ve ? inicial(atual, esq) : atual,
    por: (f) => setEsq((e) => ({ ...e, ints: f(e.ints) })),
    celular,
    le: ve,
    pend: faltou.map((i) => i.o),
    mensais,
    mover,
    priorizar,
  };
  const agir = (i: Int, como: Acao) => {
    const o = objs.find((x) => x.id === i.o),
      f = i.n == null ? 0 : Math.round((i.n - feitoEm(atual, i)) * 100) / 100,
      h = atual.hoje;
    const voltaObjs = como === 'meta';
    setEsq((e) => {
      const vistos = e.ints.map((x) => (x.id === i.id ? { ...x, visto: true } : x));
      if (como === 'deixar' || como === 'meta') return { ...e, ints: vistos };
      if (como === 'feito')
        return { ...e, ints: e.ints.map((x) => (x.id === i.id ? { ...x, feito: true } : x)) };
      // A frase muda de mês e volta a valer inteira.
      if (i.n == null || !o)
        return {
          ...e,
          ints: e.ints.map((x) => (x.id === i.id ? { ...x, m: h, obj: undefined } : x)),
        };
      const plan = planejado(atual, o);
      const novo =
        como === 'passar'
          ? plan.map((n, m) => (m === h ? Math.round(((n ?? 0) + f) * 100) / 100 : n))
          : spreadLeftover(plan, f, h);
      return { ...e, ints: comPlanejado(vistos, o.id, novo) };
    });
    if (voltaObjs && o) {
      const meta = Math.round((o.meta - f) * 100) / 100;
      porObjs((xs) =>
        xs.map((x) =>
          x.id === o.id
            ? { ...x, meta, titulo: comNumero(x.titulo, x.meta, meta, x.un) ?? x.titulo }
            : x,
        ),
      );
    }
    const dito = {
      feito: 'Marcado como feito',
      passar: `Foi para ${mesPorExtenso(h)}`,
      dividir: 'Dividido até dezembro',
      meta: 'A meta do ano diminuiu',
      deixar: 'Ficou como está',
    }[como];
    avisar(dito, () => {
      setEsq(() => esq);
      if (voltaObjs) porObjs(() => objs);
    });
  };
  const acao = esq.guardado ? (
    <button type="button" className="in-txt pa-ini" onClick={() => setLe(!le)}>
      {ve ? 'Voltar ao atual' : 'Ver o plano inicial'}
    </button>
  ) : esq.ints.some((i) => i.m != null) ? (
    <Botao
      tamanho="pequeno"
      aoPressionar={() => {
        setEsq((e) => guardarInicial(e, objs));
        avisar('Plano inicial guardado', () => setEsq(() => esq));
      }}
    >
      Guardar o plano
    </Botao>
  ) : null;
  if (!objs.length && !esq.ints.length) return novo;
  const partes = { q, ab: abertos, setAb: setAbertos };
  return (
    <div className="pa" data-le={ve ? '' : undefined}>
      {acao && (celular ? <div className="pa-topo">{acao}</div> : topo && createPortal(acao, topo))}
      {ve && <p className="pa-aviso">Plano inicial, como você guardou.</p>}
      {!ve && <Sobras q={q} xs={faltou} agir={agir} />}
      {compacto ? (
        <Compacto
          q={q}
          abrir={(chave) => {
            setAbertos([chave]);
            verCompacto(false);
          }}
        />
      ) : celular ? (
        <PorObjetivo {...partes} />
      ) : (
        <LinhaDoAno {...partes} />
      )}
      {!ve && (
        <Mais q={q} m={Math.max(0, q.p.hoje)} classe="ao-mais pa-solto">
          <Icone nome="plus" tamanho={14} />
          Adicionar ao plano
        </Mais>
      )}
      {!ve && !objs.length && novo}
    </div>
  );
}
