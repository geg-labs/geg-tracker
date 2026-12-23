/* Análise: só o mês em andamento (como veio, aonde chega se continuar assim). Comparar meses fechados é da Revisão. */
import { useEffect, useRef, useState } from 'react';
import { Icone } from '@geg-labs/react';
import { IcArea } from '../../src/tela/controles';
import { Ic } from '../../src/tela/icones';
import { SeletorMenu, type Opcao } from '../../src/tela/status';
import { janelaMes, progressoItem, progressoObjetivo } from '../../src/tela/mes/ritmo';
import { DIAS, HOJE, INICIO_SEMANA } from '../../src/tela/visoes';
import type { Item, Obj } from './dados';
import { cronograma, curva, curvaEm, detalhe, fimEm, objEm, objNoDia, pct, um, unidade, type Escolha } from './contas';
import { situacao } from './lista';
import { areaDe, Chev, conta, Marca, Par, Trilho, useTom } from './pecas';

export function Grafico({ objs, celular, nome, cen }: { objs: Obj[]; celular: boolean; nome: string; /** Curva do cenário, para comparar. */ cen?: number[] }) {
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
  const h = celular ? 190 : 230, e = 42, d = 12, t = 24, b = 24;
  const x = (n: number) => e + ((n - 1) / (dias - 1)) * (w - e - d);
  const y = (v: number) => t + (1 - v) * (h - t - b);
  const linha = (de: number, ate: number) => ys.slice(de - 1, ate).map((v, k) => `${k ? 'L' : 'M'}${x(de + k).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const outra = cen?.slice(dia - 1).map((v, k) => `${k ? 'L' : 'M'}${x(dia + k).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const alto = cen?.[dias - 1] ?? 0;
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
        {outra && <path d={outra} className="mn-cen" />}
        <path d={linha(1, dia)} className="mn-real" />
        {em == null && <><circle cx={x(dia)} cy={y(hoje)} r="4.500" className="mn-pto" /><text x={x(dia) + 9} y={y(hoje) + 17} data-forte="">{pct(hoje)}</text><text x={x(dias)} y={y(fim) + (cen ? 19 : fim > 0.86 ? (celular ? 38 : 26) : -9)} textAnchor="end" data-forte="">{pct(fim)} {cen ? 'assim' : 'no fim'}</text>{cen && alto - fim > 0.005 && <text x={x(dias)} y={y(alto) - 9} textAnchor="end" data-forte="">{pct(alto)} no cenário</text>}</>}
        {em != null && <><line x1={x(em)} x2={x(em)} y1={t} y2={h - b} className="mn-mira" /><circle cx={x(em)} cy={y(ys[em - 1]!)} r="4.500" className="mn-pto" /></>}
      </svg>
      {em != null && (
        <div className="mn-balao" style={{ left: x(em), translate: em > dias / 2 ? 'calc(-100% - 12px)' : '12px' }}>
          <b>{semana(em)}, {em}</b>
          <span>{em > dia ? 'previsto' : 'feito'} <b>{pct(ys[em - 1]!)}</b></span>
          {cen && em > dia && <span>no cenário <b>{pct(cen[em - 1]!)}</b></span>}
          <span>ideal <b>{pct(em / dias)}</b></span>
        </div>
      )}
    </div>
  );
}
const dicaFim = (v: number, f: number, c?: number) => <><Par a="Feito até hoje" b={pct(v)} tom="feito" /><Par a="Se continuar assim" b={pct(f)} tom="ate" />{c != null && <Par a="No cenário" b={pct(c)} tom="risco" />}</>;
function ItemAnalise({ i, e }: { i: Item; e?: Escolha }) {
  const v = progressoItem(i), a = detalhe(i), conclui = i.tipo === 'tarefa';
  const f = conclui ? v : Math.min(a.previsto / i.compromisso, 1);
  const linha = conclui ? conta(i) : v >= 1 ? 'cumprido' : [a.cumpre ? `cumpre no dia ${a.cumpre}` : `chega a ${um(a.previsto)} de ${um(i.compromisso)} ${i.unidade}`, a.cabe ? `${um(a.semana)} por semana para cumprir` : 'não cabe mais no mês'].join(' · ');
  return (
    <li className="mn-item">
      <Marca i={i} />
      <span className="mn-it-nome"><span>{i.titulo}</span>{linha && <small><span>{linha}</span></small>}</span>
      {!conclui || i.subs ? <Trilho v={v} ate={f} cen={e && e !== 'manter' ? fimEm(i, e) / i.compromisso : undefined} rotulo={conta(i)} dica={dicaFim(v, f, e ? fimEm(i, e) / i.compromisso : undefined)} /> : <span />}
      <span className="mn-ip" data-txt={conclui && !i.subs ? '' : undefined}>{conclui && !i.subs ? (v ? 'feita' : 'a fazer') : pct(e ? fimEm(i, e) / i.compromisso : f)}</span>
    </li>
  );
}
/* ------------------------------------------------------------------ cenários */
const ESCOLHAS: Opcao<Escolha>[] = [
  { v: 'cumprir', rotulo: 'Cumprir até o fim', inicio: <Ic nome="alvo" tamanho={15} /> },
  { v: 'manter', rotulo: 'Seguir como está', inicio: <Ic nome="seta" tamanho={15} /> },
  { v: 'pausar', rotulo: 'Deixar parado', inicio: <Icone nome="moon" tamanho={15} /> },
];
const CURTO: Record<Escolha, string> = { cumprir: 'Cumprir', manter: 'Seguir', pausar: 'Parar' };
const PRONTOS: [string, (o: Obj) => Escolha][] = [
  ['Só os atrasados', (o) => (situacao(o) === 'abaixo' ? 'cumprir' : 'manter')],
  ['Cumprir tudo', () => 'cumprir'],
  ['Focar nos 3 primeiros', () => 'manter'],
];
const dow = (d: number) => new Date(HOJE.getFullYear(), HOJE.getMonth(), d).getDay();
function Cronograma({ objs, qual }: { objs: Obj[]; qual: (o: Obj) => Escolha }) {
  const tom = useTom();
  return (
    <section className="mn-cron" aria-label="Cronograma do cenário">
      <h3>O que isso pede por semana</h3>
      <div>
        {cronograma(objs, qual, INICIO_SEMANA, dow).map((s) => (
          <section key={s.de}>
            <h4>{s.de === s.ate ? `Dia ${s.de}` : `${s.de} a ${s.ate}`}</h4>
            <ul>{s.linhas.map(({ o, i, quanto }) => <li key={i.id} style={tom(o)}><Marca i={i} /><span>{i.titulo}</span>{!(i.tipo === 'tarefa' && !i.subs) && <b>{i.subs ? `${quanto} sub.` : `${um(quanto)} ${unidade(quanto, i.unidade)}`}</b>}</li>)}</ul>
            {!s.linhas.length && <p>Nada previsto</p>}
          </section>
        ))}
      </div>
    </section>
  );
}

export type FormaAnalise = 'previsao' | 'cenarios';
export function Analise({ objs, celular, forma }: { objs: Obj[]; celular: boolean; forma: FormaAnalise }) {
  const cenarios = forma === 'cenarios';
  const [mapa, setMapa] = useState<Record<string, Escolha>>(() => Object.fromEntries(objs.map((x) => [x.id, PRONTOS[0]![1](x)])));
  const qualE = (x: Obj): Escolha => mapa[x.id] ?? 'manter';
  const prontos = PRONTOS.map(([nome, f], k) => ({ nome, m: Object.fromEntries(objs.map((x, n) => [x.id, k === 2 ? (n < 3 ? 'cumprir' : 'pausar') : f(x)])) as Record<string, Escolha> }));
  const tom = useTom();
  const [qual, setQual] = useState<string | null>(null);
  const o = objs.find((x) => x.id === qual);
  const { dias } = janelaMes();
  return (
    <>
      <div className="mn-gcab">
        <h3>{o ? <><IcArea a={areaDe(o)} tam={16} />{o.titulo}</> : 'Todos os objetivos'}</h3>
        {o && <button type="button" className="in-txt" onClick={() => setQual(null)}>Ver todos</button>}
        <span className="mn-leg" style={o && tom(o)}><i data-l="real" />feito<i data-l="prev" />se continuar assim{cenarios && <><i data-l="cen" />cenário</>}<i data-l="ideal" />ideal</span>
      </div>
      <div style={o && tom(o)}><Grafico objs={o ? [o] : objs} celular={celular} nome={o?.titulo ?? 'Todos os objetivos'} cen={cenarios ? curvaEm(o ? [o] : objs, qualE) : undefined} /></div>
      {cenarios && <div className="mn-prontos" role="group" aria-label="Cenários prontos">{prontos.map(({ nome, m }) => <button key={nome} type="button" className="cr-chip" aria-pressed={objs.every((x) => m[x.id] === qualE(x))} onClick={() => setMapa(m)}>{nome}</button>)}</div>}
      <ul className="mn-lista" aria-label="Previsão por objetivo">
        {objs.map((x) => {
          const v = progressoObjetivo(x), f = objNoDia(x, dias), ab = x.id === qual, c = objEm(x, qualE(x));
          const abrir = () => setQual(ab ? null : x.id);
          return (
            <li key={x.id} style={tom(x)} data-aberto={ab ? '' : undefined}>
              <div className="mn-ln" onClick={(e) => !(e.target as HTMLElement).closest('button, .geg-menu') && abrir()}>
                <button type="button" className="mn-seta" aria-expanded={ab} aria-label={`Previsão de ${x.titulo}`} onClick={abrir}><Chev /></button>
                <IcArea a={areaDe(x)} tam={17} />
                <span className="mn-tit">{x.titulo}</span>
                <Trilho v={v} ate={f} cen={cenarios && c !== f ? c : undefined} rotulo={`${pct(v)} hoje, ${pct(f)} no fim do mês`} dica={dicaFim(v, f, cenarios ? c : undefined)} />
                <span className="mn-pct mn-de">{cenarios ? v < 1 && <SeletorMenu valor={qualE(x)} opcoes={ESCOLHAS} rotulo={`Cenário de ${x.titulo}`} classe="mn-esc" alinhar="direita" gatilho={<><span data-e={qualE(x)}>{CURTO[qualE(x)]}</span><Icone nome="chevd" tamanho={12} /></>} aoMudar={(e) => setMapa((m) => ({ ...m, [x.id]: e }))} /> : pct(v) !== pct(f) && <small>{pct(v)}</small>}<span>{pct(cenarios ? c : f)}</span></span>
              </div>
              {ab && <div className="mn-dentro"><ul>{x.itens.map((i) => <ItemAnalise key={i.id} i={i} e={cenarios ? qualE(x) : undefined} />)}</ul></div>}
            </li>
          );
        })}
      </ul>
      {cenarios && <Cronograma objs={o ? [o] : objs} qual={qualE} />}
    </>
  );
}
