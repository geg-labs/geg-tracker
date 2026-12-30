/* O plano do ano dentro da aba Anual, em três formas. As peças (linha, barra, painel, campo) são as do app. */
import { useEffect, useRef, useState, type CSSProperties, type DragEvent, type ReactNode } from 'react';
import { Abas, Botao, Icone, Menu } from '@geg-labs/react';
import { IcArea, Op, Painel } from '../../src/tela/controles';
import { fmt, pct, unidade } from '../../src/tela/mes/contas';
import { areaDe, Campo, Chev, Gat, Par, Trilho, useTom } from '../../src/tela/mes/pecas';
import { TopoPeriodo } from '../../src/tela/mes/periodo';
import {
  ateHoje, cumprido, distribuido, doObj, feitoDe, inicial, mudanca, novoId, total, type Int, type ObjAno, type Plano,
} from './dados';

export const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const curto = (m: number) => MESES[m]!.slice(0, 3);
export type Versao = 'A' | 'B' | 'C';
interface P { /** Objetivos com algo a decidir do mês que fechou. */ pend?: (string | null)[]; p: Plano; mudar: (f: (p: Plano) => Plano) => void; celular: boolean; le: boolean }

const objDe = (p: Plano, i: Int) => p.objs.find((o) => o.id === i.o);
const areaInt = (p: Plano, i: Int) => areaDe({ area: objDe(p, i)?.area ?? i.area ?? '' });
const dizer = (p: Plano, i: Int) => (i.n != null ? `${fmt(i.n)} ${unidade(i.n, objDe(p, i)?.un)}` : i.txt!);
const verbo = (o?: ObjAno) => o?.titulo.split(' ')[0] ?? '';
/** Fora do objetivo, o número precisa do verbo. Ex.: "Correr 30 km". */
const dizerSolto = (p: Plano, i: Int) => (i.n != null ? `${verbo(objDe(p, i))} ${dizer(p, i)}` : i.txt!);

/* ---------- editar ou criar o que se pretende num mês */
function Forma({ p, mudar, i, o, m, fechar }: P & { i?: Int; o?: ObjAno | null; m: number; fechar: () => void }) {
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
    <form className="pa-forma" onSubmit={(e) => { e.preventDefault(); salvar(); }}>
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
        {i && <Botao tamanho="pequeno" variante="fantasma" aoPressionar={() => { tirar(mudar, i); fechar(); }}>Tirar</Botao>}
        <Botao tamanho="pequeno" aoPressionar={salvar}>Salvar</Botao>
      </div>
    </form>
  );
}
/** O que estava no plano inicial só sai do atual; o que entrou depois some. */
const tirar = (mudar: P['mudar'], i: Int) =>
  mudar((x) => ({ ...x, ints: x.guardado && i.ini ? x.ints.map((y) => (y.id === i.id ? { ...y, fora: true } : y)) : x.ints.filter((y) => y.id !== i.id) }));

function Mais({ q, o, m, nome }: { q: P; o?: ObjAno | null; m: number; nome?: string }) {
  if (q.le) return null;
  return (
    <Painel rotulo={`Adicionar em ${MESES[m]!.toLowerCase()}`} titulo={q.celular ? MESES[m] : undefined} largura={264} alinhar={m % 12 > 7 ? 'direita' : 'esquerda'} folha={q.celular}
      gatilho={<Gat className="nb pa-mais" aria-label={`Adicionar em ${MESES[m]!.toLowerCase()}${o ? `, ${o.titulo}` : ''}`}><Icone nome="plus" tamanho={14} />{nome}</Gat>}>
      {(fechar) => <Forma {...q} o={o} m={m} fechar={fechar} />}
    </Painel>
  );
}
const levar = (i: Int) => ({ draggable: true, onDragStart: (e: DragEvent) => e.dataTransfer.setData('text/plain', i.id) });
const soltar = (q: P, m: number, o?: ObjAno) => q.le || m < q.p.hoje ? {} : {
  onDragOver: (e: DragEvent) => e.preventDefault(),
  onDrop: (e: DragEvent) => {
    e.preventDefault();
    const x = e.dataTransfer.getData('text/plain');
    q.mudar((p) => ({ ...p, ints: p.ints.map((i) => (i.id === x && (!o || i.o === o.id) ? { ...i, m } : i)) }));
  },
};

/** Uma intenção: o texto, o feito quando o mês já veio, e o que mudou desde o começo. */
function Intencao({ q, i, solto, arrasta, seco }: { q: P; i: Int; solto?: boolean; arrasta?: boolean; /** Sem a unidade. */ seco?: boolean }) {
  const { p, celular, le } = q, un = seco ? '' : objDe(p, i)?.un, diz = seco && i.n != null ? fmt(i.n) : dizer(p, i);
  const ja = !le && p.hoje >= 0 && i.m <= p.hoje, ok = ja && cumprido(i);
  const mud = le ? null : mudanca(i, p.guardado, MESES, un);
  const corpo = (
    <>
      <span className="pa-txt">
        {ja && i.n != null ? `${solto ? `${verbo(objDe(p, i))} ` : ''}${fmt(i.feito ?? 0)} de ${diz}` : solto ? dizerSolto(p, i) : diz}
        {ok && <Icone nome="check" tamanho={13} />}
      </span>
      {mud && <small>{mud}</small>}
    </>
  );
  const sit = ok ? 'ok' : ja && i.m < p.hoje ? 'faltou' : undefined;
  if (le || i.m < p.hoje) return <span className="pa-int" data-sit={sit}>{corpo}</span>;
  const painel = (
    <Painel rotulo={`Mudar ${dizerSolto(p, i)}`} titulo={celular ? 'Mudar o plano' : undefined} largura={264} alinhar={i.m % 12 > 7 ? 'direita' : 'esquerda'} folha={celular}
      gatilho={<Gat className="nb pa-int" data-sit={sit} >{corpo}</Gat>}>
      {(fechar) => <Forma {...q} i={i} m={i.m} fechar={fechar} />}
    </Painel>
  );
  return arrasta && !celular ? <div className="pa-pega" {...levar(i)}>{painel}</div> : painel;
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
/** À direita do nome: ao montar, quanto falta distribuir; durante o ano, o feito contra o planejado até hoje. */
function Barra({ q: { p, le }, o }: { q: P; o: ObjAno }) {
  const t = total(p, o), montar = p.hoje < 0 || le, v = montar ? distribuido(p, o) : feitoDe(p, o);
  if (montar && !o.meta) return <span className="pa-quieto" />;
  return (
    <Trilho v={Math.min(1, v / t)} esp={montar ? undefined : ateHoje(p, o) / t} rotulo={`${pct(v / t)} de ${o.titulo}`}
      dica={montar
        ? <Par a="Nos meses" b={`${fmt(v)} de ${fmt(t)} ${o.un}`} tom="feito" />
        : <><Par a="Feito" b={fmt(v)} tom="feito" /><Par a="Planejado até hoje" b={fmt(Math.round(ateHoje(p, o)))} tom="risco" /></>} />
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
      {f === 1 ? 'Falta' : 'Faltam'} {fmt(f)} {unidade(f, o.un)} sem mês.
      <button type="button" className="in-txt" onClick={() => repartir(q, o)}>Dividir nos meses livres</button>
    </p>
  );
}

/* ---------- A · por objetivo */
function Doze({ q, o }: { q: P; o: ObjAno }) {
  const { p, le } = q, is = doObj(p, o), max = Math.max(1, ...is.map((i) => Math.max(i.n ?? 0, i.feito ?? 0)));
  if (!o.meta)
    return (
      <ul className="pa-mm">
        {MESES.map((n, m) => {
          const xs = is.filter((i) => i.m === m);
          return (
            <li key={n} data-hoje={m === p.hoje ? '' : undefined} data-foi={m < p.hoje ? '' : undefined}>
              <b>{q.celular ? n : curto(m)}</b>
              <span>{xs.map((i) => <Intencao key={i.id} q={q} i={i} />)}{m >= p.hoje && !xs.length && <Mais q={q} o={o} m={m} />}</span>
            </li>
          );
        })}
      </ul>
    );
  const por = (m: number, v: string) =>
    q.mudar((x) => {
      const ja = x.ints.find((i) => i.o === o.id && i.m === m && !i.fora);
      return { ...x, ints: ja ? x.ints.map((i) => (i === ja ? { ...i, n: Number(v) } : i)) : [...x.ints, { id: novoId(), o: o.id, m, n: Number(v), ini: null }] };
    });
  return (
    <ul className="pa-cols">
      {MESES.map((n, m) => {
        const i = is.find((x) => x.m === m), ja = !le && p.hoje >= 0 && m <= p.hoje, mud = i && !le ? mudanca(i, p.guardado, MESES) : null;
        return (
          <li key={n} data-hoje={m === p.hoje ? '' : undefined}>
            <span className="pa-col" style={{ '--p': (i?.n ?? 0) / max, '--f': ja ? (i?.feito ?? 0) / max : 0 } as CSSProperties} data-ja={ja ? '' : undefined}><i /><s /></span>
            <span className="pa-val">
              {ja && <b>{fmt(i?.feito ?? 0)}</b>}
              {le || m < p.hoje ? <span>{ja ? 'de ' : ''}{fmt(i?.n ?? 0)}</span> : (
                <span>{ja ? 'de ' : ''}<Campo numero valor={i?.n ? String(i.n) : ''} dica="–" rotulo={`${o.titulo} em ${n.toLowerCase()}`} mudar={(v) => por(m, v)} /></span>
              )}
              {mud && <small>{mud}</small>}
            </span>
            <span className="pa-mes">{q.celular ? n : curto(m)}</span>
          </li>
        );
      })}
    </ul>
  );
}
/** Os doze meses numa tira: altura é o planejado, cheio é o feito. */
function Tira({ q, o }: { q: P; o: ObjAno }) {
  const is = doObj(q.p, o), max = Math.max(1, ...is.map((i) => i.n ?? 1));
  return (
    <span className="pa-tira" aria-hidden="true">
      {MESES.map((n, m) => {
        const xs = is.filter((i) => i.m === m), pl = xs.reduce((s, i) => s + (i.n ?? 1), 0), ft = q.le ? 0 : xs.reduce((s, i) => s + Math.min(i.feito ?? 0, i.n ?? 1), 0);
        return <i key={n} data-hoje={m === q.p.hoje ? '' : undefined} style={{ '--p': Math.min(1, pl / max), '--f': pl ? ft / pl : 0 } as CSSProperties} />;
      })}
    </span>
  );
}
function PorObjetivo(q: P) {
  const tom = useTom(), [ab, setAb] = useState<string | null>('correr');
  return (
    <>
      <ul className="mn-lista pa-lista">
        {q.p.objs.map((o) => (
          <li key={o.id} style={tom(o)}>
            <div className="mn-ln" onClick={(e) => !(e.target as HTMLElement).closest('button') && setAb(ab === o.id ? null : o.id)}>
              <button type="button" className="mn-seta" aria-expanded={ab === o.id} aria-label={`${ab === o.id ? 'Fechar' : 'Abrir'} ${o.titulo}`} onClick={() => setAb(ab === o.id ? null : o.id)}><Chev /></button>
              <IcArea a={areaDe(o)} tam={17} />
              <span className="mn-tit">{o.titulo}</span>
              <Tira q={q} o={o} />
              <span className="mn-pct pa-res">{resumo(q, o)}</span>
            </div>
            {ab === o.id && <div className="pa-dentro"><Doze q={q} o={o} /><Falta q={q} o={o} /></div>}
          </li>
        ))}
      </ul>
      {!q.le && <NovoObj {...q} />}
    </>
  );
}

/* ---------- B · por mês */
function PorMes(q: P) {
  const { p } = q, tom = useTom(), [antes, setAntes] = useState(false);
  const esconde = q.celular && p.hoje > 0 && !antes;
  return (
    <>
      <ul className="pa-objs">
        {p.objs.map((o) => (
          <li key={o.id} style={tom(o)}><IcArea a={areaDe(o)} tam={16} /><span>{o.titulo}</span><Barra q={q} o={o} /><small>{resumo(q, o, true)}</small></li>
        ))}
      </ul>
      {!q.le && <NovoObj {...q} />}
      {esconde && <button type="button" className="in-txt pa-antes" onClick={() => setAntes(true)}>Ver janeiro a {MESES[p.hoje - 1]!.toLowerCase()}</button>}
      <ol className="pa-ano">
        {MESES.map((n, m) => {
          if (esconde && m < p.hoje) return null;
          const xs = p.ints.filter((i) => i.m === m && !i.fora), ok = xs.filter(cumprido).length, foi = !q.le && m < p.hoje;
          return (
            <li key={n} data-hoje={m === p.hoje ? '' : undefined} data-foi={foi ? '' : undefined} {...soltar(q, m)}>
              <h3>{n}<small>{foi ? `${ok} de ${xs.length}` : xs.length > 5 ? `${xs.length}, mês cheio` : ''}</small></h3>
              <ul>{xs.map((i) => <li key={i.id} style={tom({ area: areaInt(p, i).id })}><IcArea a={areaInt(p, i)} tam={15} /><Intencao q={q} i={i} solto arrasta /></li>)}</ul>
              {m >= p.hoje && <Mais q={q} m={m} nome="Adicionar" />}
            </li>
          );
        })}
      </ol>
    </>
  );
}

/* ---------- C · linha do tempo */
function PorLinha(q: P) {
  const { p } = q, tom = useTom();
  const faixas: (ObjAno | null)[] = [...p.objs, null], rolo = useRef<HTMLDivElement>(null);
  // No celular, abre com o mês passado à esquerda e o atual ao lado.
  useEffect(() => { if (rolo.current) rolo.current.scrollLeft = Math.max(0, p.hoje - 1) * (rolo.current.scrollWidth / 12); }, [p.hoje]);
  return (
    <>
      <div className="pa-tl" ref={rolo} role="region" aria-label="Plano do ano, mês a mês" tabIndex={0}>
        <div className="pa-tl-dentro">
          <div className="pa-tl-meses">{MESES.map((n, m) => <span key={n} data-hoje={m === p.hoje ? '' : undefined}>{curto(m)}</span>)}</div>
          {faixas.map((o) => {
            const is = o ? doObj(p, o) : p.ints.filter((i) => !i.o && !i.fora);
            return (
              <section key={o?.id ?? 'soltas'} style={o ? tom(o) : undefined}>
                <h4>{o ? <><IcArea a={areaDe(o)} tam={16} />{o.titulo}<small>{resumo(q, o)}</small></> : 'Sem objetivo'}</h4>
                <div className="pa-tl-fila">
                  {MESES.map((n, m) => {
                    const xs = is.filter((i) => i.m === m);
                    return (
                      <div key={n} data-hoje={m === p.hoje ? '' : undefined} {...soltar(q, m, o ?? undefined)}>
                        {xs.map((i) => <Intencao key={i.id} q={q} i={i} arrasta seco />)}
                        {m >= p.hoje && !(o?.meta && xs.length) && <Mais q={q} o={o} m={m} />}
                      </div>
                    );
                  })}
                </div>
                {o && <Falta q={q} o={o} />}
              </section>
            );
          })}
        </div>
      </div>
      {!q.le && <NovoObj {...q} />}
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
    <section className="pa-sobras" aria-label={`O que faltou em ${MESES[m]!.toLowerCase()}`}>
      <h3>O que faltou em {MESES[m]!.toLowerCase()}</h3>
      <ul>
        {xs.map((i) => {
          const f = (i.n ?? 1) - (i.feito ?? 0), prox = MESES[p.hoje]!.toLowerCase();
          return (
            <li key={i.id} style={tom({ area: areaInt(p, i).id })}>
              <IcArea a={areaInt(p, i)} tam={16} />
              <span>{i.n != null ? `${verbo(objDe(p, i))} ${fmt(f)} ${unidade(f, objDe(p, i)!.un)}` : i.txt}<small>{i.n != null ? `${fmt(i.feito ?? 0)} de ${fmt(i.n)} no mês` : objDe(p, i)?.titulo}</small></span>
              <Menu gatilho={<Gat className="nb pa-acao">Decidir<Icone nome="chevd" tamanho={13} /></Gat>}
                itens={[
                  { rotulo: `Passar para ${prox}`, aoPressionar: () => agir(i, 'passar') },
                  ...(i.n != null ? [
                    { rotulo: 'Dividir até dezembro', aoPressionar: () => agir(i, 'dividir') },
                    { rotulo: `Diminuir a meta para ${fmt(objDe(p, i)!.meta! - f)}`, aoPressionar: () => agir(i, 'meta') },
                  ] : []),
                  { rotulo: 'Deixar assim', aoPressionar: () => agir(i, 'deixar') },
                ]} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ---------- a página */
const FORMA = { A: PorObjetivo, B: PorMes, C: PorLinha };
const nada = () => {};
export function PlanoAno({ versao, p, mudar, celular }: { versao: Versao; p: Plano; mudar: P['mudar']; celular: boolean }) {
  const [aba, setAba] = useState('plano'), [le, setLe] = useState(false);
  const [vistas, setVistas] = useState<string[]>([]), sobras = p.ints.filter((i) => p.hoje > 0 && i.m === p.hoje - 1 && !i.fora && !cumprido(i) && !vistas.includes(i.id));
  // Só na demonstração: trocar de versão volta ao começo da tela.
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => { for (let e: HTMLElement | null = raiz.current?.querySelector('.pa') ?? null; e && !e.classList.contains('moldura'); e = e.parentElement) e.scrollTop = 0; }, []);
  const montar = p.hoje < 0, Forma3 = FORMA[versao], q: P = { p: le ? inicial(p) : p, mudar, celular, le, pend: sobras.map((i) => i.o) };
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
            {!celular && aba === 'plano' && <span className="ab-fim">{acao}</span>}
          </div>
        </header>
        <div className="tela-lista in-corpo pa" data-v={versao}>
          {aba !== 'plano' ? <p className="ao-vazio">Esta aba fica como já é no app.</p> : (
            <>
              {celular && <div className="pa-topo">{acao}</div>}
              {le && <p className="pa-aviso">Plano inicial, como você guardou.</p>}
              {!le && <Sobras {...q} xs={sobras} ver={(x) => setVistas((v) => [...v, x])} />}
              <Forma3 {...q} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- decidir o mês, com o que o plano do ano dizia ao lado */
export function DecidirMes({ p, mudar, celular }: { p: Plano; mudar: P['mudar']; celular: boolean }) {
  const m = p.hoje + 1, nome = MESES[m]!.toLowerCase(), tom = useTom();
  const [dentro, setDentro] = useState<string[]>([]), [meus, setMeus] = useState(['Organizar as fotos do ano passado']), [t, setT] = useState('');
  const xs = p.ints.filter((i) => i.m === m), faltam = xs.filter((i) => !dentro.includes(i.id) && !i.fora), q: P = { p, mudar, celular, le: false };
  const linha = (i: Int, fim: ReactNode) => {
    const mud = mudanca(i, p.guardado, MESES, objDe(p, i)?.un);
    return (
      <li key={i.id} style={tom({ area: areaInt(p, i).id })} data-fora={i.fora ? '' : undefined}>
        <IcArea a={areaInt(p, i)} tam={16} />
        <span>{dizerSolto(p, i)}<small>{[objDe(p, i)?.titulo, mud].filter(Boolean).join(' · ')}</small></span>
        {fim}
      </li>
    );
  };
  const aceitar = (i: Int) => setDentro((d) => [...d, i.id]);
  return (
    <div className="tela in mn" data-larg={celular ? 'celular' : 'desktop'}>
      <div className="tela-princ">
        <header className="in-topo"><div className="mn-titulo"><h2>Decidir {nome}</h2></div></header>
        <div className="tela-lista in-corpo pa pa-dec">
          <section className="pa-sobras">
            <h3>O que você planejou para {nome} {faltam.length > 0 && <small>{faltam.length} para decidir</small>}</h3>
            <ul>
              {faltam.map((i) => linha(i, (
                <span className="pa-tres">
                  <button type="button" onClick={() => aceitar(i)}><Icone nome="check" tamanho={15} />Aceitar</button>
                  <Painel rotulo={`Ajustar ${dizerSolto(p, i)}`} titulo={celular ? 'Ajustar' : undefined} largura={264} folha={celular} gatilho={<Gat className="nb">Ajustar</Gat>}>
                    {(fechar) => <Forma {...q} i={i} m={m} mudar={(f) => { mudar(f); if (f(p).ints.find((x) => x.id === i.id)?.m === m && !f(p).ints.find((x) => x.id === i.id)?.fora) aceitar(i); }} fechar={fechar} />}
                  </Painel>
                  <button type="button" onClick={() => tirar(mudar, i)}>Descartar</button>
                </span>
              )))}
              {!faltam.length && <li className="pa-quieto">Tudo decidido.</li>}
            </ul>
          </section>
          <section className="pa-sobras">
            <h3>{MESES[m]}</h3>
            <ul>
              {xs.filter((i) => dentro.includes(i.id) && !i.fora).map((i) => linha(i, <button type="button" className="in-txt" onClick={() => setDentro((d) => d.filter((x) => x !== i.id))}>Voltar</button>))}
              {meus.map((x) => <li key={x}><IcArea a={areaDe({ area: 'casa' })} tam={16} /><span>{x}</span></li>)}
            </ul>
            <label className="mn-anotar"><Icone nome="plus" tamanho={16} />
              <input aria-label={`Anotar objetivo para ${nome}`} placeholder={`Anotar um objetivo para ${nome}`} value={t} onChange={(e) => setT(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && t.trim()) { setMeus([...meus, t.trim()]); setT(''); } }} /></label>
          </section>
          {xs.some((i) => i.fora) && (
            <section className="pa-sobras"><h3>Descartado</h3>
              <ul>{xs.filter((i) => i.fora).map((i) => linha(i, <button type="button" className="in-txt" onClick={() => mudar((x) => ({ ...x, ints: x.ints.map((y) => (y.id === i.id ? { ...y, fora: false } : y)) }))}>Voltar</button>))}</ul></section>
          )}
        </div>
      </div>
    </div>
  );
}
