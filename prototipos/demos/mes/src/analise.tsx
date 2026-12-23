/* Análise: só o mês em andamento (como veio, aonde chega se continuar assim). Comparar meses fechados é da Revisão. */
import { useEffect, useRef, useState } from 'react';
import { IcArea } from '../../src/tela/controles';
import { janelaMes, progressoItem, progressoObjetivo } from '../../src/tela/mes/ritmo';
import { DIAS, HOJE } from '../../src/tela/visoes';
import type { Item, Obj } from './dados';
import { curva, detalhe, fmt, objNoDia, pct } from './contas';
import { areaDe, Chev, conta, Marca, Trilho, useTom } from './pecas';

export function Grafico({ objs, celular, nome }: { objs: Obj[]; celular: boolean; nome: string }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(celular ? 350 : 900);
  const [em, setEm] = useState<number | null>(null);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.round(e!.contentRect.width)));
    ro.observe(caixa.current!);
    return () => ro.disconnect();
  }, []);
  const { dia, dias } = janelaMes();
  const ys = curva(objs);
  const h = celular ? 190 : 230, e = 42, d = 12, t = 14, b = 24;
  const x = (n: number) => e + ((n - 1) / (dias - 1)) * (w - e - d);
  const y = (v: number) => t + (1 - v) * (h - t - b);
  const linha = (de: number, ate: number) => ys.slice(de - 1, ate).map((v, k) => `${k ? 'L' : 'M'}${x(de + k).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const fim = ys[dias - 1]!, hoje = ys[dia - 1]!;
  const mover = (n: number) => setEm(Math.min(dias, Math.max(1, n)));
  const semana = (n: number) => DIAS[new Date(HOJE.getFullYear(), HOJE.getMonth(), n).getDay()];
  return (
    <div className="mn-graf" ref={caixa} style={{ height: h }}>
      <svg width={w} height={h} tabIndex={0} role="img" aria-label={`${nome}: ${pct(hoje)} hoje, previsão de ${pct(fim)} no dia ${dias}`}
        onPointerMove={(ev) => { const r = ev.currentTarget.getBoundingClientRect(); mover(1 + Math.round(((ev.clientX - r.left - e) / (w - e - d)) * (dias - 1))); }}
        onPointerLeave={() => setEm(null)} onBlur={() => setEm(null)}
        onKeyDown={(ev) => { const k = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0; if (k) { ev.preventDefault(); mover((em ?? dia) + k); } }}>
        {[0, 0.5, 1].map((v) => <g key={v}><line x1={e} x2={w - d} y1={y(v)} y2={y(v)} className="mn-grade" /><text x={e - 8} y={y(v) + 4} textAnchor="end">{pct(v)}</text></g>)}
        {[1, 8, dia, 24, dias].map((n) => <text key={n} x={x(n)} y={h - 5} textAnchor={n === 1 ? 'start' : n === dias ? 'end' : 'middle'} data-forte={n === dia ? '' : undefined}>{n === dia ? 'hoje' : n}</text>)}
        <line x1={x(1)} y1={y(1 / dias)} x2={x(dias)} y2={y(1)} className="mn-ideal" />
        <path d={`${linha(1, dia)}L${x(dia)} ${y(0)}L${x(1)} ${y(0)}Z`} className="mn-sob" />
        <path d={linha(dia, dias)} className="mn-prev" />
        <path d={linha(1, dia)} className="mn-real" />
        {em == null && <><circle cx={x(dia)} cy={y(hoje)} r="4.500" className="mn-pto" /><text x={x(dia) + 9} y={y(hoje) + 17} data-forte="">{pct(hoje)}</text><text x={x(dias)} y={y(fim) + (fim > 0.86 ? (celular ? 38 : 26) : -9)} textAnchor="end" data-forte="">{pct(fim)} no fim</text></>}
        {em != null && <><line x1={x(em)} x2={x(em)} y1={t} y2={h - b} className="mn-mira" /><circle cx={x(em)} cy={y(ys[em - 1]!)} r="4.500" className="mn-pto" /></>}
      </svg>
      {em != null && (
        <div className="mn-balao" style={{ left: x(em), translate: em > dias / 2 ? 'calc(-100% - 12px)' : '12px' }}>
          <b>{semana(em)}, {em}</b>
          <span>{em > dia ? 'previsto' : 'feito'} <b>{pct(ys[em - 1]!)}</b></span>
          <span>ideal <b>{pct(em / dias)}</b></span>
        </div>
      )}
    </div>
  );
}
function ItemAnalise({ i }: { i: Item }) {
  const v = progressoItem(i), a = detalhe(i);
  const conclui = i.tipo === 'tarefa';
  return (
    <li className="mn-item">
      <Marca i={i} />
      <span className="mn-it-nome">{i.titulo}{!conclui && v < 1 && <small>faltam {fmt(a.falta)}{a.cabe ? `, ${fmt(a.semana)} por semana` : ', não cabe mais no mês'}</small>}</span>
      {conta(i) ? <Trilho v={v} ate={conclui ? undefined : Math.min(a.previsto / i.compromisso, 1)} rotulo={conta(i)} /> : <span />}
      <span className="mn-conta">{conclui ? conta(i) || (v ? 'feita' : 'a fazer') : v >= 1 ? 'cumprido' : a.cumpre ? `cumpre no dia ${a.cumpre}` : `chega a ${fmt(a.previsto)} de ${fmt(i.compromisso)}`}</span>
    </li>
  );
}
export function Analise({ objs, celular }: { objs: Obj[]; celular: boolean }) {
  const tom = useTom();
  const [qual, setQual] = useState<string | null>(null);
  const o = objs.find((x) => x.id === qual);
  const { dias } = janelaMes();
  return (
    <>
      <div className="mn-gcab">
        <h3>{o ? <><IcArea a={areaDe(o)} tam={16} />{o.titulo}</> : 'Todos os objetivos'}</h3>
        {o && <button type="button" className="in-txt" onClick={() => setQual(null)}>Ver todos</button>}
        <span className="mn-leg" style={o && tom(o)}><i data-l="real" />feito<i data-l="prev" />se continuar assim<i data-l="ideal" />ideal</span>
      </div>
      <div style={o && tom(o)}><Grafico objs={o ? [o] : objs} celular={celular} nome={o?.titulo ?? 'Todos os objetivos'} /></div>
      <ul className="mn-lista" aria-label="Previsão por objetivo">
        {objs.map((x) => {
          const v = progressoObjetivo(x), f = objNoDia(x, dias), ab = x.id === qual;
          const abrir = () => setQual(ab ? null : x.id);
          return (
            <li key={x.id} style={tom(x)} data-aberto={ab ? '' : undefined}>
              <div className="mn-ln" onClick={(e) => !(e.target as HTMLElement).closest('button') && abrir()}>
                <button type="button" className="mn-seta" aria-expanded={ab} aria-label={`Previsão de ${x.titulo}`} onClick={abrir}><Chev /></button>
                <IcArea a={areaDe(x)} tam={17} />
                <span className="mn-tit">{x.titulo}</span>
                <Trilho v={v} ate={f} rotulo={`${pct(v)} hoje, ${pct(f)} no fim do mês`} />
                <span className="mn-pct mn-de">{pct(v) !== pct(f) && <small>{pct(v)}</small>}{pct(f)}</span>
              </div>
              {ab && <div className="mn-dentro"><ul>{x.itens.map((i) => <ItemAnalise key={i.id} i={i} />)}</ul></div>}
            </li>
          );
        })}
      </ul>
    </>
  );
}
