/* O plano do ano dentro da aba Anual: por objetivo no celular, linha do tempo no computador. As peças (linha, barra, painel, campo) são as do app. */
import { useLayoutEffect, useRef, useState, type CSSProperties, type DragEvent, type MouseEvent, type ReactNode } from 'react';
import { Abas, Botao, Icone, Menu } from '@geg-labs/react';
import { IcArea, Op, Painel } from '../../src/tela/controles';
import { fmt, pct, unidade } from '../../src/tela/mes/contas';
import { areaDe, Campo, Chev, Gat, Trilho, useTom } from '../../src/tela/mes/pecas';
import { TopoPeriodo } from '../../src/tela/mes/periodo';
import {
  cumprido, distribuido, doObj, feitoDe, inicial, novoId, total, type Int, type ObjAno, type Plano,
} from './dados';

export const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const curto = (m: number) => MESES[m]!.slice(0, 3);
interface P { /** Objetivos com algo a decidir do mês que fechou. */ pend?: (string | null)[]; p: Plano; mudar: (f: (p: Plano) => Plano) => void; celular: boolean; le: boolean }

const objDe = (p: Plano, i: Int) => p.objs.find((o) => o.id === i.o);
const areaInt = (p: Plano, i: Int) => areaDe({ area: objDe(p, i)?.area ?? i.area ?? '' });
const dizer = (p: Plano, i: Int) => (i.n != null ? `${fmt(i.n)} ${unidade(i.n, objDe(p, i)?.un)}` : i.txt!);
const verbo = (o?: ObjAno) => o?.titulo.split(' ')[0] ?? '';
/** Fora do objetivo, o número precisa do verbo. Ex.: "Correr 30 km". */
const dizerSolto = (p: Plano, i: Int) => (i.n != null ? `${verbo(objDe(p, i))} ${dizer(p, i)}` : i.txt!);

/* ---------- editar ou criar o que se pretende num mês */
function Forma({ p, mudar, i, o, m, fechar, larga }: P & { i?: Int; o?: ObjAno | null; m: number; fechar: () => void; larga?: boolean }) {
  const [dono, setDono] = useState<ObjAno | null | undefined>(i ? objDe(p, i) ?? null : o);
  const [mes, setMes] = useState(m);
  const [v, setV] = useState(i ? String(i.n ?? i.txt) : '');
  const num = dono?.meta != null;
  if (dono === undefined)
    return (
      <>
        <p className="pa-rot">De qual objetivo?</p>
        {p.objs.map((x) => <Op key={x.id} inicio={<IcArea a={areaDe(x)} />} rotulo={x.titulo} aoPressionar={() => setDono(x)} />)}
        <Op inicio={<Icone nome="plus" tamanho={15} />} rotulo="Nenhum, é só deste mês" aoPressionar={() => setDono(null)} />
      </>
    );
  const salvar = () => {
    if (!v.trim()) return fechar();
    const val = num ? { n: Number(v) } : { txt: v.trim() };
    mudar((x) => ({
      ...x,
      ints: i
        ? x.ints.map((y) => (y.id === i.id ? { ...y, ...val, m: mes } : y))
        : [...x.ints, { id: novoId(), o: dono?.id ?? null, m: mes, ini: null, ...val }],
    }));
    fechar();
  };
  return (
    <form className="pa-forma" data-larga={larga ? '' : undefined} onSubmit={(e) => { e.preventDefault(); salvar(); }}>
      <label className="pa-campo">
        <span>{dono?.titulo ?? MESES[mes]}</span>
        <span className="pa-linha">
          <input autoFocus value={v} inputMode={num ? 'numeric' : undefined} data-num={num ? '' : undefined}
            placeholder={num ? '0' : 'O que você pretende?'} aria-label={num ? `Quantos ${dono!.un}` : 'O que você pretende'}
            onChange={(e) => setV(num ? e.target.value.replace(/\D/g, '') : e.target.value)} />
          {num && dono!.un}
        </span>
      </label>
      <div className="pd">
        <div className="pd-grade" role="group" aria-label="Mês">
        {MESES.map((n, k) => (
          <button key={n} type="button" aria-label={n} aria-pressed={k === mes} disabled={k < p.hoje} onClick={() => setMes(k)}>{n.slice(0, 3)}</button>
        ))}
      </div>
      </div>
      <div className="pa-fim">
        {larga ? <Botao tamanho="pequeno" variante="fantasma" aoPressionar={fechar}>Cancelar</Botao> : i && <Botao tamanho="pequeno" variante="fantasma" aoPressionar={() => { tirar(mudar, i); fechar(); }}>Tirar</Botao>}
        <Botao tamanho="pequeno" aoPressionar={salvar}>Salvar</Botao>
      </div>
    </form>
  );
}
/** O que estava no plano inicial só sai do atual; o que entrou depois some. */
const tirar = (mudar: P['mudar'], i: Int) =>
  mudar((x) => ({ ...x, ints: x.guardado && i.ini ? x.ints.map((y) => (y.id === i.id ? { ...y, fora: true } : y)) : x.ints.filter((y) => y.id !== i.id) }));

/** O que mudou desde o plano inicial, sem frase: o mês ou o valor antigo riscado. */
function Mudou({ p, i, sohMes }: { p: Plano; i: Int; sohMes?: boolean }) {
  if (!p.guardado) return null;
  if (!i.ini) return <span className="pa-novo" title="Entrou depois do plano inicial">novo</span>;
  return (
    <>
      {i.ini.m !== i.m && (
        <span className="pa-veio" title={`No plano inicial era ${MESES[i.ini.m]!.toLowerCase()}`}>
          <Volta /><s>{curto(i.ini.m)}</s><span className="geg-oculto">, adiado de {MESES[i.ini.m]!.toLowerCase()}</span>
        </span>
      )}
      {!sohMes && i.ini.n !== i.n && <s className="pa-era" title="No plano inicial">{fmt(i.ini.n ?? 0)}</s>}
      {!sohMes && i.ini.txt !== i.txt && <s className="pa-era" title="No plano inicial">{i.ini.txt}</s>}
    </>
  );
}
const Volta = () => (
  <svg viewBox="0 0 16 12" width="15" height="11" fill="none" stroke="currentColor" strokeWidth="1.600" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M1.500 10.500C2.500 3.500 9.500 1.500 13 8" /><path d="M9.800 8.200 13.200 8.600 14 5.200" />
  </svg>
);
function Mais({ q, o, m, classe, alinhar, children }: { q: P; o?: ObjAno | null; m: number; classe: string; alinhar?: 'esquerda' | 'direita'; children: ReactNode }) {
  if (q.le) return null;
  return (
    <Painel rotulo="Adicionar ao plano" titulo={q.celular ? 'Adicionar ao plano' : undefined} largura={264} alinhar={alinhar ?? (m > 7 ? 'direita' : 'esquerda')} folha={q.celular}
      gatilho={<Gat className={`nb ${classe}`} aria-label={`Adicionar em ${o?.titulo ?? 'sem objetivo'}, ${MESES[m]!.toLowerCase()}`}>{children}</Gat>}>
      {(fechar) => <Forma {...q} o={o} m={m} fechar={fechar} />}
    </Painel>
  );
}
const levar = (i: Int) => ({ draggable: true, onDragStart: (e: DragEvent) => e.dataTransfer.setData('text/plain', i.id) });
/** O mês vem da posição do mouse: o texto de um passo pode estar por cima do mês vizinho. */
const soltar = (q: P, o?: ObjAno) => q.le ? {} : {
  onDragOver: (e: DragEvent) => e.preventDefault(),
  onDrop: (e: DragEvent) => {
    e.preventDefault();
    const x = e.dataTransfer.getData('text/plain'), r = e.currentTarget.getBoundingClientRect();
    const m = Math.min(11, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * 12)));
    if (m < q.p.hoje) return;
    q.mudar((p) => ({ ...p, ints: p.ints.map((i) => (i.id === x && i.o === (o?.id ?? null) ? { ...i, m } : i)) }));
  },
};

type Sit = 'ok' | 'faltou' | 'agora' | 'vem';
const sitDe = ({ p, le }: P, i: Int): Sit => (le || p.hoje < 0 ? 'vem' : cumprido(i) ? 'ok' : i.m < p.hoje ? 'faltou' : i.m === p.hoje ? 'agora' : 'vem');
const DITO: Record<Sit, string> = { ok: 'feito', faltou: 'não feito', agora: 'este mês', vem: '' };
const No = ({ s }: { s: Sit | 'era' }) => <i className="pa-no" data-s={s}>{s === 'ok' && <Icone nome="check" tamanho={11} />}</i>;

/** Um passo: o nó e o texto. Mês fechado não muda mais. */
function Passo({ q, i, bola }: { q: P; i: Int; /** Só o círculo; o nome fica na dica. */ bola?: boolean }) {
  const { p, celular, le } = q, s = sitDe(q, i);
  const corpo = bola ? <><No s={s} /><span className="geg-oculto">{i.txt}{DITO[s] && `, ${DITO[s]}`}</span></> : <><No s={s} /><span className="pa-txt">{i.txt}{DITO[s] && <span className="geg-oculto">, {DITO[s]}</span>}{!le && <Mudou p={p} i={i} />}</span></>;
  if (le || i.m < p.hoje) return <span className="pa-passo" data-s={s}>{corpo}</span>;
  const painel = (
    <Painel rotulo={`Mudar ${i.txt}`} titulo={celular ? 'Mudar o plano' : undefined} largura={264} alinhar={i.m > 7 ? 'direita' : 'esquerda'} folha={celular}
      gatilho={<Gat className="nb pa-passo" data-s={s}>{corpo}</Gat>}>
      {(fechar) => <Forma {...q} i={i} m={i.m} fechar={fechar} />}
    </Painel>
  );
  return bola ? <span className="pa-pega" {...levar(i)}>{painel}</span> : painel;
}

/* ---------- objetivo do ano */
function NovoObj({ mudar, celular }: P) {
  const [t, setT] = useState(''), [area, setArea] = useState('saude'), [n, setN] = useState(''), [un, setUn] = useState('');
  const criar = (fechar: () => void) => {
    if (t.trim()) mudar((p) => ({ ...p, objs: [...p.objs, { id: novoId(), titulo: t.trim(), area, ...(Number(n) ? { meta: Number(n), un: un || 'vezes' } : {}) }] }));
    setT(''); setN(''); setUn(''); fechar();
  };
  return (
    <Painel rotulo="Novo objetivo do ano" titulo={celular ? 'Novo objetivo do ano' : undefined} largura={290} alinhar="esquerda" folha={celular}
      gatilho={<Gat className="nb ao-mais"><Icone nome="plus" tamanho={15} />Objetivo do ano</Gat>}>
      {(fechar) => (
        <form className="pa-forma" onSubmit={(e) => { e.preventDefault(); criar(fechar); }}>
          <label className="pa-campo"><span>O que você quer no ano?</span>
            <span className="pa-linha"><input autoFocus value={t} onChange={(e) => setT(e.target.value)} placeholder="Ex.: Correr 400 km" /></span></label>
          <label className="pa-campo"><span>Tem um número? Se não, deixe vazio.</span>
            <span className="pa-linha">
              <input data-num="" inputMode="numeric" value={n} aria-label="Número" placeholder="400" onChange={(e) => setN(e.target.value.replace(/\D/g, ''))} />
              <input value={un} aria-label="Unidade" placeholder="km" onChange={(e) => setUn(e.target.value)} />
            </span></label>
          <div className="pa-areas" role="group" aria-label="Área">
            {['pessoas', 'carreira', 'casa', 'financas', 'saude', 'estudos'].map((a) => (
              <button key={a} type="button" aria-pressed={a === area} aria-label={areaDe({ area: a }).nome} title={areaDe({ area: a }).nome} onClick={() => setArea(a)}><IcArea a={areaDe({ area: a })} tam={18} /></button>
            ))}
          </div>
          <div className="pa-fim"><Botao tamanho="pequeno" aoPressionar={() => criar(fechar)}>Criar</Botao></div>
        </form>
      )}
    </Painel>
  );
}
function resumo({ p, le }: P, o: ObjAno, seco?: boolean) {
  if (p.hoje < 0 || le) {
    if (!o.meta) { const n = doObj(p, o).length; return `${n} ${n === 1 ? 'passo' : 'passos'}`; }
    const f = o.meta - distribuido(p, o);
    return f > 0 ? `faltam ${fmt(f)}` : f < 0 ? `passam ${fmt(-f)}` : `${fmt(o.meta)} ${o.un}`;
  }
  return `${fmt(feitoDe(p, o))} de ${fmt(total(p, o))}${o.un && !seco ? ` ${o.un}` : ''}`;
}
/** Em relance, a parte cumprida; o valor exato na dica e com o objetivo aberto. Ex.: 117 de 400 km → 29%. Montando o ano, o que falta distribuir. */
function Quanto({ q, o, aberto }: { q: P; o: ObjAno | null; aberto: boolean }) {
  if (!o) return <span className="pa-res" />;
  const exato = resumo(q, o);
  if (q.p.hoje < 0 || q.le) return <span className="pa-res">{exato}</span>;
  return <span className="pa-res" title={exato}>{aberto && <small>{exato}</small>}<b>{Math.round((feitoDe(q.p, o) / Math.max(1, total(q.p, o))) * 100)}%</b></span>;
}
/** Reparte o que falta por igual nos meses que ainda vêm. Ex.: faltam 315 km em 9 meses → 35 em cada. */
function repartir(q: P, o: ObjAno) {
  const { p } = q, falta = o.meta! - distribuido(p, o), com = new Set(doObj(p, o).map((i) => i.m));
  const ms = MESES.map((_, m) => m).filter((m) => m > p.hoje), vagos = ms.filter((m) => !com.has(m)), em = vagos.length ? vagos : ms;
  const cada = Math.floor(falta / em.length), resto = falta - cada * em.length;
  const mais = new Map(em.map((m, k) => [m, cada + (k < resto ? 1 : 0)]));
  q.mudar((x) => ({
    ...x,
    ints: [
      ...x.ints.map((i) => (i.o === o.id && !i.fora && mais.has(i.m) ? { ...i, n: (i.n ?? 0) + mais.get(i.m)! } : i)),
      ...em.filter((m) => !com.has(m) && mais.get(m)).map((m) => ({ id: novoId(), o: o.id, m, n: mais.get(m)!, ini: null })),
    ],
  }));
}
function Falta({ q, o }: { q: P; o: ObjAno }) {
  const f = o.meta ? o.meta - distribuido(q.p, o) : 0;
  if (f <= 0 || q.le || q.pend?.includes(o.id)) return null;
  return (
    <p className="pa-falta">
      {q.celular && `${f === 1 ? 'Falta' : 'Faltam'} ${fmt(f)} ${unidade(f, o.un)} sem mês.`}
      <button type="button" className="in-txt" onClick={() => repartir(q, o)}>{q.p.hoje >= 0 ? `Dividir ${fmt(f)} ${unidade(f, o.un)} até dezembro` : 'Dividir nos meses livres'}</button>
    </p>
  );
}

/* ---------- os de quantidade: uma barra por mês. O tracejado é a altura que ela tinha no plano inicial. */
function Barras({ q, o }: { q: P; o: ObjAno }) {
  const { p, le, celular } = q, is = doObj(p, o);
  const max = Math.max(1, ...is.map((i) => Math.max(i.n ?? 0, i.feito ?? 0, (!le && i.ini?.n) || 0)));
  const por = (m: number, v: string) =>
    q.mudar((x) => {
      const ja = x.ints.find((i) => i.o === o.id && i.m === m && !i.fora);
      return { ...x, ints: ja ? x.ints.map((i) => (i === ja ? { ...i, n: Number(v) } : i)) : [...x.ints, { id: novoId(), o: o.id, m, n: Number(v), ini: null }] };
    });
  return (
    <ul className="pa-cols" data-longo={(o.meta ?? 0) >= 1000 ? '' : undefined}>
      {MESES.map((n, m) => {
        const i = is.find((x) => x.m === m), ja = !le && p.hoje >= 0 && m <= p.hoje, era = !le && p.guardado && i?.ini && i.ini.n !== i.n ? i.ini.n! : null;
        return (
          <li key={n} data-hoje={m === p.hoje ? '' : undefined} data-s={i ? sitDe(q, i) : undefined}>
            <span className="pa-col" style={{ '--p': (i?.n ?? 0) / max, '--f': ja ? (i?.feito ?? 0) / max : 0, '--e': (era ?? 0) / max } as CSSProperties}><i /><s />{era != null && <em />}</span>
            <span className="pa-val">
              {ja && <b>{fmt(i?.feito ?? 0)}</b>}
              {le || m < p.hoje ? <span>{ja ? 'de ' : ''}{fmt(i?.n ?? 0)}</span> : (
                <span>{ja ? 'de ' : ''}<Campo numero valor={i?.n ? fmt(i.n) : ''} dica="–" rotulo={`${o.titulo} em ${n.toLowerCase()}`} mudar={(v) => por(m, v)} /></span>
              )}
              {era != null && celular && <s className="pa-era" title="No plano inicial">{fmt(era)}</s>}
            </span>
            {celular && <span className="pa-mes">{n}</span>}
          </li>
        );
      })}
    </ul>
  );
}
/** Os doze meses numa tira, no celular fechado: barras para quantidade, nós para passos. */
function Tira({ q, o, is }: { q: P; o: ObjAno | null; is: Int[] }) {
  const max = Math.max(1, ...is.map((i) => i.n ?? 1));
  return (
    <span className="pa-tira" data-nos={o?.meta ? undefined : ''} aria-hidden="true">
      {MESES.map((n, m) => {
        const i = is.find((x) => x.m === m);
        if (!o?.meta) return <i key={n} data-s={i ? sitDe(q, i) : undefined} />;
        return <i key={n} style={{ '--p': (i?.n ?? 0) / max, '--f': i && !q.le ? Math.min(1, (i.feito ?? 0) / (i.n || 1)) : 0 } as CSSProperties} />;
      })}
    </span>
  );
}
const faixasDe = (p: Plano): (ObjAno | null)[] => [...p.objs, ...(p.ints.some((i) => !i.o && !i.fora) ? [null] : [])];
const daFaixa = (p: Plano, o: ObjAno | null) => (o ? doObj(p, o) : p.ints.filter((i) => !i.o && !i.fora));
const tomDe = (p: Plano, o: ObjAno | null) => ({ area: o?.area ?? p.ints.find((i) => !i.o)?.area ?? '' });
/** Passos que saíram do mês em que estavam no plano inicial. */
const adiados = ({ p, le }: P, is: Int[]) => (le || !p.guardado ? [] : is.filter((i) => i.ini && i.ini.m !== i.m));

/* ---------- celular · por objetivo */
function PassosEmLista({ q, o, is }: { q: P; o: ObjAno | null; is: Int[] }) {
  const { p } = q, foram = adiados(q, is);
  const ms = MESES.map((_, m) => m).filter((m) => is.some((i) => i.m === m) || foram.some((i) => i.ini!.m === m));
  return (
    <>
      <ol className="pa-vert">
        {ms.map((m) => (
          <li key={m} data-hoje={m === p.hoje ? '' : undefined}>
            <b>{curto(m)}</b>
            <div>
              {foram.filter((i) => i.ini!.m === m).map((i) => <span key={`e${i.id}`} className="pa-passo" data-s="era"><No s="era" /><span className="pa-txt">{i.ini!.txt}<span className="pa-foi"><Volta />{curto(i.m)}</span></span></span>)}
              {is.filter((i) => i.m === m).map((i) => <Passo key={i.id} q={q} i={i} />)}
            </div>
          </li>
        ))}
      </ol>
      <Mais q={q} o={o} m={Math.max(0, p.hoje)} classe="ao-mais"><Icone nome="plus" tamanho={14} />Adicionar</Mais>
    </>
  );
}
function PorObjetivo(q: P) {
  const { p } = q, tom = useTom(), [ab, setAb] = useState<string | null>('correr');
  return (
    <>
      <ul className="mn-lista pa-lista">
        {faixasDe(p).map((o) => {
          const id = o?.id ?? 'soltas', nome = o?.titulo ?? 'Sem objetivo', is = daFaixa(p, o);
          return (
            <li key={id} style={tom(tomDe(p, o))}>
              <div className="mn-ln" onClick={(e) => !(e.target as HTMLElement).closest('button') && setAb(ab === id ? null : id)}>
                <button type="button" className="mn-seta" aria-expanded={ab === id} aria-label={`${ab === id ? 'Fechar' : 'Abrir'} ${nome}`} onClick={() => setAb(ab === id ? null : id)}><Chev /></button>
                <IcArea a={areaDe(tomDe(p, o))} tam={17} />
                <span className="mn-tit">{nome}</span>
                {ab !== id && <Tira q={q} o={o} is={is} />}
                <Quanto q={q} o={o} aberto={ab === id} />
              </div>
              {ab === id && <div className="pa-dentro">{o?.meta ? <><Barras q={q} o={o} /><Falta q={q} o={o} /></> : <PassosEmLista q={q} o={o} is={is} />}</div>}
            </li>
          );
        })}
      </ul>
      {!q.le && <NovoObj {...q} />}
    </>
  );
}

/* ---------- computador · as mesmas doze colunas para barras e passos, só as bolas, com o nome ao apontar */
/** Como ver os nomes: um por vez, os do objetivo, os do mês, ou todos com um botão. */
export type Nomes = 'um' | 'objetivo' | 'mes' | 'botao';
const doMes = (p: Plano, i: Int) => `${MESES[i.m]}${p.guardado && i.ini && i.ini.m !== i.m ? `, era ${MESES[i.ini.m]!.toLowerCase()}` : ''}`;
const Dica = ({ t, sub }: { t: string; sub: string }) => <span className="mn-dica pa-dica" aria-hidden="true"><b>{t}</b><span>{sub}</span></span>;
/** Um círculo por passo. O adiado deixa um círculo tracejado; apontar para qualquer um dos dois acende o trecho entre eles. */
function Bolas({ q, o, is, abrir, inteiro }: { q: P; o: ObjAno | null; is: Int[]; abrir: () => void; /** A dica traz todos os passos do objetivo. */ inteiro: boolean }) {
  const [cartao, setCartao] = useState<{ m: number; cima: boolean } | null>(null), [sobre, setSobre] = useState(-1);
  /** Abre onde o mouse entrou e fica parado ali; para cima quando não cabe embaixo. */
  const entrar = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), f = e.currentTarget.closest('.pa')?.getBoundingClientRect();
    setCartao({ m: Math.min(11, Math.floor(((e.clientX - r.left) / r.width) * 12)), cima: !!f && r.bottom + is.length * 25 + 30 > f.bottom && r.top - f.top > f.bottom - r.bottom });
  };
  const { p, le } = q, foram = adiados(q, is), ate = le || p.hoje < 0 ? 0 : (p.hoje + p.parte) / 12;
  const [liga, setLiga] = useState<string | null>(null), par = foram.find((i) => i.id === liga);
  const [a, b] = par ? [Math.min(par.ini!.m, par.m), Math.max(par.ini!.m, par.m)] : [0, 0];
  const aponta = (i: Int) => ({ onMouseEnter: () => setLiga(i.id), onMouseLeave: () => setLiga(null) });
  return (
    <div className="pa-trilha" style={{ '--ate': ate } as CSSProperties} {...soltar(q, o ?? undefined)} {...(inteiro ? { onMouseEnter: entrar, onMouseLeave: () => setCartao(null) } : {})}>
      {cartao && is.length > 0 && (
        <span className="mn-dica pa-cartao" data-cima={cartao.cima ? '' : undefined} aria-hidden="true" style={cartao.m > 5 ? { right: `${((11 - cartao.m) / 12) * 100}%` } : { left: `${(cartao.m / 12) * 100}%` }}>
          {[...is].sort((x, y) => x.m - y.m).map((i) => <span key={i.id} data-sobre={sobre === i.m ? '' : undefined}><i>{curto(i.m)}</i><No s={sitDe(q, i)} /><span>{i.txt}</span></span>)}
        </span>
      )}
      {par && <span className="pa-liga" aria-hidden="true" style={{ '--de': a / 12, '--a': b / 12 } as CSSProperties} />}
      {MESES.map((n, m) => {
        const xs = is.filter((i) => i.m === m), eram = foram.filter((i) => i.ini!.m === m), cabem = Math.max(0, 2 - eram.length);
        return (
          <div key={n} className="pa-cel" data-fim={m > 8 ? '' : undefined} data-passou={(m + 0.5) / 12 <= ate ? '' : undefined} onMouseEnter={() => setSobre(m)}>
            {eram.slice(0, 1).map((i) => <span key={`e${i.id}`} className="pa-bola" data-par={liga === i.id ? '' : undefined} {...aponta(i)}><span className="pa-passo" data-s="era"><No s="era" /></span>{!inteiro && <Dica t={i.ini!.txt!} sub={`Foi para ${MESES[i.m]!.toLowerCase()}`} />}</span>)}
            {xs.slice(0, cabem).map((i) => <span key={i.id} className="pa-bola" data-par={liga === i.id ? '' : undefined} {...aponta(i)}><Passo q={q} i={i} bola />{!inteiro && <Dica t={i.txt!} sub={doMes(p, i)} />}</span>)}
            {xs.length > cabem && <button type="button" className="pa-mais1" onClick={abrir} aria-label={`Ver mais ${xs.length - cabem} em ${n.toLowerCase()}`}>+{xs.length - cabem}</button>}
            {m >= p.hoje && !xs.length && !eram.length && <Mais q={q} o={o} m={m} classe="pa-vaga"><i><Icone nome="plus" tamanho={12} /></i></Mais>}
          </div>
        );
      })}
    </div>
  );
}
/** Aberto em quatro colunas, com os nomes inteiros. */
function Trimestres({ q, o, is }: { q: P; o: ObjAno | null; is: Int[] }) {
  return (
    <div className="pa-tri">
      {[0, 3, 6, 9].map((t) => (
        <ol key={t}>
          {is.filter((i) => i.m >= t && i.m < t + 3).sort((x, y) => x.m - y.m).map((i) => (
            <li key={i.id} data-hoje={i.m === q.p.hoje ? '' : undefined}><b>{curto(i.m)}</b><Passo q={q} i={i} /></li>
          ))}
          {t + 2 >= q.p.hoje && <li><Mais q={q} o={o} m={Math.max(t, q.p.hoje, 0)} classe="pa-tri-mais"><Icone nome="plus" tamanho={13} />Adicionar</Mais></li>}
        </ol>
      ))}
    </div>
  );
}
/** Tudo o que há num mês, de todos os objetivos. */
function CartaoDoMes({ q, m }: { q: P; m: number }) {
  const { p } = q, tom = useTom(), xs = faixasDe(p).flatMap((o) => daFaixa(p, o).filter((i) => i.m === m));
  return (
    <span className="mn-dica pa-cartao" data-mes="" aria-hidden="true" style={m > 5 ? { right: `${((11 - m) / 12) * 100}%` } : { left: `${(m / 12) * 100}%` }}>
      {xs.length ? xs.map((i) => <span key={i.id} style={tom({ area: areaInt(p, i).id })}><IcArea a={areaInt(p, i)} tam={15} /><span>{dizerSolto(p, i)}</span></span>) : <span>Nada planejado</span>}
    </span>
  );
}
function LinhaDoAno({ nomes, todos, ...q }: P & { nomes: Nomes; /** O botão abriu os nomes de todos. */ todos: boolean }) {
  const [mesAberto, setMesAberto] = useState<number | null>(null);
  const { p, le } = q, tom = useTom(), [trocados, setTrocados] = useState<string[]>([]), caixa = useRef<HTMLDivElement>(null);
  /** As barras começam abertas; os passos, só com a linha. */
  const alternar = (id: string) => setTrocados((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]));
  useLayoutEffect(() => { const e = caixa.current!; e.style.setProperty('--topo', getComputedStyle(e.closest('.pa')!).paddingTop); }, []);
  return (
    <>
      <div ref={caixa} className="pa-tl" style={{ '--h': p.hoje } as CSSProperties}>
        {p.hoje >= 0 && !le && <span className="pa-hoje" aria-hidden="true" />}
        <div className="pa-tl-meses">{MESES.map((n, m) => nomes === 'mes'
          ? <button key={n} type="button" className="nb" data-hoje={m === p.hoje ? '' : undefined} aria-label={`Ver ${n.toLowerCase()}`} onMouseEnter={() => setMesAberto(m)} onMouseLeave={() => setMesAberto(null)} onFocus={() => setMesAberto(m)} onBlur={() => setMesAberto(null)}>{curto(m)}</button>
          : <span key={n} data-hoje={m === p.hoje ? '' : undefined}>{curto(m)}</span>)}
          {mesAberto != null && <CartaoDoMes q={q} m={mesAberto} />}
        </div>
        {mesAberto != null && <span className="pa-hoje" data-ver="" style={{ '--h': mesAberto } as CSSProperties} aria-hidden="true" />}
        {faixasDe(p).map((o) => {
          const is = daFaixa(p, o), id = o?.id ?? 'soltas', nome = o?.titulo ?? 'Sem objetivo';
          const ab = trocados.includes(id) !== (!!o?.meta || todos), trocar = () => alternar(id);
          return (
            <section key={id} aria-label={nome} style={tom(tomDe(p, o))}>
              <div className="mn-ln pa-cab" onClick={(e) => !(e.target as HTMLElement).closest('button, .painel') && trocar()}>
                <button type="button" className="mn-seta" aria-expanded={ab} aria-label={`${ab ? 'Fechar' : 'Abrir'} ${nome}`} onClick={trocar}><Chev /></button>
                <IcArea a={areaDe(tomDe(p, o))} tam={17} />
                <span className="mn-tit" title={nome}>{nome}</span>
                <Quanto q={q} o={o} aberto={ab} />
                {o?.meta ? <Falta q={q} o={o} /> : <span />}
              </div>
              {/* aberto, o desenho fechado sai: a lista toma o lugar da linha */}
              {o?.meta ? (ab ? <Barras q={q} o={o} /> : <Tira q={q} o={o} is={is} />)
                : !ab ? <Bolas q={q} o={o} is={is} abrir={trocar} inteiro={nomes === 'objetivo'} />
                : <Trimestres q={q} o={o} is={is} />}
            </section>
          );
        })}
      </div>
      {!le && <NovoObj {...q} />}
    </>
  );
}

/* ---------- o mês que fechou com algo faltando */
function Sobras({ xs, ver, ...q }: P & { xs: Int[]; ver: (id: string) => void }) {
  const { p, mudar } = q, tom = useTom(), m = p.hoje - 1;
  if (m < 0 || !xs.length) return null;
  const agir = (i: Int, como: 'passar' | 'dividir' | 'meta' | 'deixar') => {
    const o = objDe(p, i), falta = (i.n ?? 1) - (i.feito ?? 0);
    ver(i.id);
    if (como === 'deixar') return;
    mudar((x) => {
      if (como === 'meta') return { ...x, objs: x.objs.map((y) => (y.id === o!.id ? { ...y, titulo: y.titulo.replace(fmt(y.meta!), fmt(y.meta! - falta)), meta: y.meta! - falta } : y)) };
      if (i.n == null) return { ...x, ints: x.ints.map((y) => (y.id === i.id ? { ...y, m: p.hoje } : y)) };
      const alvo = x.ints.filter((y) => y.o === i.o && !y.fora && (como === 'passar' ? y.m === p.hoje : y.m >= p.hoje));
      const cada = Math.floor(falta / alvo.length), resto = falta - cada * alvo.length;
      return { ...x, ints: x.ints.map((y) => { const k = alvo.indexOf(y); return k < 0 ? y : { ...y, n: y.n! + cada + (k < resto ? 1 : 0) }; }) };
    });
  };
  return (
    <section className="in-sec pa-sec" aria-label={`O que faltou em ${MESES[m]!.toLowerCase()}`}>
      <header><h3>O que faltou em {MESES[m]!.toLowerCase()} <small>{xs.length}</small></h3></header>
      <ul className="mn-lista">
        {xs.map((i) => {
          const f = (i.n ?? 1) - (i.feito ?? 0), prox = MESES[p.hoje]!.toLowerCase();
          return (
            <li key={i.id} style={tom({ area: areaInt(p, i).id })}>
              <div className="dm-ln">
              <IcArea a={areaInt(p, i)} tam={17} />
              <span className="dm-txt"><b>{i.n != null ? `${verbo(objDe(p, i))} ${fmt(f)} ${unidade(f, objDe(p, i)!.un)}` : i.txt}</b><small>{i.n != null ? `${fmt(i.feito ?? 0)} de ${fmt(i.n)} no mês` : objDe(p, i)?.titulo}</small></span>
              <Menu gatilho={<Gat className="nb pa-acao">Decidir<Icone nome="chevd" tamanho={13} /></Gat>}
                itens={[
                  { rotulo: `Passar para ${prox}`, aoPressionar: () => agir(i, 'passar') },
                  ...(i.n != null ? [
                    { rotulo: 'Dividir até dezembro', aoPressionar: () => agir(i, 'dividir') },
                    { rotulo: `Diminuir a meta para ${fmt(objDe(p, i)!.meta! - f)}`, aoPressionar: () => agir(i, 'meta') },
                  ] : []),
                  { rotulo: 'Deixar assim', aoPressionar: () => agir(i, 'deixar') },
                ]} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ---------- a página */
/** Só na demonstração: trocar de momento volta ao começo da tela. */
function useTopo() {
  const raiz = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { for (let e: HTMLElement | null = raiz.current?.querySelector('.pa') ?? null; e && !e.classList.contains('moldura'); e = e.parentElement) e.scrollTop = 0; }, []);
  return raiz;
}
const nada = () => {};
export function PlanoAno({ p, mudar, celular, nomes }: { p: Plano; mudar: P['mudar']; celular: boolean; nomes: Nomes }) {
  const [aba, setAba] = useState('plano'), [le, setLe] = useState(false), [todos, setTodos] = useState(false);
  const [vistas, setVistas] = useState<string[]>([]), sobras = p.ints.filter((i) => p.hoje > 0 && i.m === p.hoje - 1 && !i.fora && !cumprido(i) && !vistas.includes(i.id));
  const raiz = useTopo();
  const montar = p.hoje < 0, q: P = { p: le ? inicial(p) : p, mudar, celular, le, pend: sobras.map((i) => i.o) };
  const guardar = () => mudar((x) => ({ ...x, guardado: true, ints: x.ints.filter((i) => !i.fora).map((i) => ({ ...i, ini: { m: i.m, n: i.n, txt: i.txt } })) }));
  const acao = montar && !p.guardado
    ? <Botao tamanho="pequeno" aoPressionar={guardar}>Guardar o plano</Botao>
    : <button type="button" className="in-txt pa-ini" aria-pressed={le} onClick={() => setLe(!le)}>{le ? 'Voltar ao atual' : 'Ver o plano inicial'}</button>;
  return (
    <div ref={raiz} className="tela in mn" data-larg={celular ? 'celular' : 'desktop'}>
      <div className="tela-princ">
        <header className="in-topo">
          <div className="mn-titulo"><h2>Objetivos</h2><TopoPeriodo celular={celular} a={{ anual: true, mes: 0, ano: 1, meses: [0, 1], anos: [1, 1], irMes: nada, irAno: nada }} /></div>
          <div className="ab-lin">
            <Abas rotulo="Partes do ano" valor={aba} aoMudar={setAba} abas={[{ valor: 'objetivos', rotulo: 'Objetivos' }, { valor: 'plano', rotulo: 'Plano' }, ...(montar ? [] : [{ valor: 'numeros', rotulo: celular ? 'Números' : 'Estatísticas' }])]} />
            {!celular && aba === 'plano' && <span className="ab-fim">{nomes === 'botao' && <button type="button" className="in-txt pa-ini" aria-pressed={todos} onClick={() => setTodos(!todos)}>{todos ? 'Esconder nomes' : 'Mostrar nomes'}</button>}{acao}</span>}
          </div>
        </header>
        <div className="tela-lista in-corpo pa">
          {aba !== 'plano' ? <p className="ao-vazio">Esta aba fica como já é no app.</p> : (
            <>
              {celular && <div className="pa-topo">{acao}</div>}
              {le && <p className="pa-aviso">Plano inicial, como você guardou.</p>}
              {!le && <Sobras {...q} xs={sobras} ver={(x) => setVistas((v) => [...v, x])} />}
              {celular ? <PorObjetivo {...q} /> : <LinhaDoAno {...q} nomes={nomes} todos={nomes === 'botao' && todos} key={`${todos}`} />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
export function DecidirMes({ p, mudar, celular }: { p: Plano; mudar: P['mudar']; celular: boolean }) {
  const m = p.hoje + 1, nome = MESES[m]!.toLowerCase(), tom = useTom(), topo = useTopo();
  const [dentro, setDentro] = useState<string[]>([]), [meus, setMeus] = useState(['Organizar as fotos do ano passado']), [t, setT] = useState('');
  const [ajuste, setAjuste] = useState<string | null>(null), [verFora, setVerFora] = useState(false), [pronto, setPronto] = useState(false);
  const xs = p.ints.filter((i) => i.m === m), q: P = { p, mudar, celular, le: false };
  const faltam = xs.filter((i) => !dentro.includes(i.id) && !i.fora), fora = xs.filter((i) => i.fora), no = dentro.map((d) => xs.find((i) => i.id === d && !i.fora)).filter((i) => !!i);
  const feitos = xs.length - faltam.length;
  const aceitar = (ids: string[]) => { setAjuste(null); setDentro((d) => [...d, ...ids.filter((x) => !d.includes(x))]); };
  const texto = (i: Int) => <span className="dm-txt"><b>{dizerSolto(p, i)}<Mudou p={p} i={i} /></b><small>{objDe(p, i)?.titulo ?? 'Sem objetivo'}</small></span>;
  const linha = (i: Int, fim: ReactNode, sit: string, baixo?: ReactNode) => (
    <li key={i.id} data-sit={sit} style={tom({ area: areaInt(p, i).id })}>
      <div className="dm-ln"><IcArea a={areaInt(p, i)} tam={17} />{texto(i)}{fim}</div>
      {baixo}
    </li>
  );
  const voltar = (i: Int) => { setPronto(false); setDentro((d) => d.filter((x) => x !== i.id)); if (i.fora) mudar((x) => ({ ...x, ints: x.ints.map((y) => (y.id === i.id ? { ...y, fora: false } : y)) })); };
  return (
    <div ref={topo} className="tela in mn" data-larg={celular ? 'celular' : 'desktop'}>
      <div className="tela-princ">
        <header className="in-topo">
          <div className="mn-titulo"><h2>Decidir {nome}</h2></div>
        </header>
        <div className="tela-lista in-corpo pa">
          <div className="mn-res dm-res"><div><span><b>{feitos}</b> de {xs.length} decididos</span></div><Trilho v={xs.length ? feitos / xs.length : 1} rotulo={`${feitos} de ${xs.length} decididos`} /></div>
          <div className="dm">
            <section className="in-sec">
              <header><h3>No plano do ano {faltam.length > 0 && <small>{faltam.length}</small>}</h3>{faltam.length > 1 && <button type="button" className="in-txt" onClick={() => aceitar(faltam.map((i) => i.id))}>Aceitar todos</button>}</header>
              <ul className="mn-lista">
                {faltam.map((i) => linha(i, (
                  <span className="dm-acoes">
                    <button type="button" className="in-mais" aria-label={`Descartar ${dizerSolto(p, i)}`} title="Descartar" onClick={() => { setAjuste(null); tirar(mudar, i); }}><Icone nome="x" tamanho={17} /></button>
                    <button type="button" className="in-mais" aria-label={`Ajustar ${dizerSolto(p, i)}`} title="Ajustar" aria-expanded={ajuste === i.id} onClick={() => setAjuste(ajuste === i.id ? null : i.id)}><Icone nome="edit" tamanho={16} /></button>
                    <button type="button" className="in-mais in-marca" aria-pressed="false" aria-label={`Aceitar ${dizerSolto(p, i)}`} title="Aceitar" onClick={() => aceitar([i.id])}><Certo /></button>
                  </span>
                ), 'aberto', ajuste === i.id && (
                  <div className="dm-ajuste"><div>
                    <Forma {...q} larga i={i} m={m} fechar={() => setAjuste(null)}
                      mudar={(f) => { mudar(f); if (f(p).ints.find((x) => x.id === i.id)?.m === m) aceitar([i.id]); }} />
                  </div></div>
                )))}
              </ul>
              {!faltam.length && <p className="dm-fim">Tudo decidido.</p>}
              {fora.length > 0 && (
                <div className="dm-fora">
                  <button type="button" className="in-outras" aria-expanded={verFora} onClick={() => setVerFora(!verFora)}><Icone nome="chev" tamanho={14} />Descartados <small>{fora.length}</small></button>
                  {verFora && <ul className="mn-lista">{fora.map((i) => linha(i, <button type="button" className="in-txt" onClick={() => voltar(i)}>Voltar</button>, 'fora'))}</ul>}
                </div>
              )}
            </section>
            <section className="in-sec dm-mes">
              <header><h3>{MESES[m]} <small>{no.length + meus.length}</small></h3></header>
              <ul className="mn-lista">
                {meus.map((x) => <li key={x} style={tom({ area: 'casa' })}><div className="dm-ln"><IcArea a={areaDe({ area: 'casa' })} tam={17} /><span className="dm-txt"><b>{x}</b></span></div></li>)}
                {no.map((i) => linha(i, <button type="button" className="in-mais in-marca" aria-pressed="true" aria-label={`Tirar ${dizerSolto(p, i)} de ${nome}`} title="Voltar para decidir" onClick={() => voltar(i)}><Certo /></button>, 'dentro'))}
              </ul>
              <label className="mn-anotar"><Icone nome="plus" tamanho={16} />
                <input aria-label={`Anotar objetivo para ${nome}`} placeholder={`Anotar um objetivo para ${nome}`} value={t} onChange={(e) => setT(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && t.trim()) { setMeus([...meus, t.trim()]); setT(''); } }} /></label>
            </section>
          </div>
          <footer className="in-pe">
            <p aria-live="polite">{pronto ? <b>{MESES[m]} está pronto. Começa no dia 1º.</b> : <><b>{no.length + meus.length} em {nome}</b> {faltam.length > 0 && `${faltam.length} para decidir`}</>}</p>
            <Botao aoPressionar={() => setPronto(true)}>Fechar {nome}</Botao>
          </footer>
        </div>
      </div>
    </div>
  );
}
const Certo = () => <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4.500 10.500 8.500 14.500 15.500 6" pathLength={1} /></svg>;
