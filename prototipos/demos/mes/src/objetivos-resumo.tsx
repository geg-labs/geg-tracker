/* O resumo dos objetivos, em três versões: a trajetória no mês, o placar de todos os meses e o anel do mês. */
import { useState, type CSSProperties } from 'react';
import { Icone } from '@geg-labs/react';
import { IcArea } from '../../src/tela/controles';
import { progressoObjetivo } from '../../src/tela/mes/ritmo';
import { media, objNoDia, pct } from './contas';
import type { Obj } from './dados';
import { diasDoMes, MESES, nomeMes } from './historico';
import { idealDe } from './lista';
import { areaDe, useTom } from './pecas';
import { OBJETIVOS } from './revisao-dados';

export interface Resumo { titulo: string; area: string; v: number; /** Progresso no fim de cada dia, do 1º até hoje. */ ys: number[]; /** Onde termina, no mês em andamento. */ fim?: number; ideal: number }
/** Os objetivos de um mês. Nos fechados, o caminho até o resultado é amostra. */
export function objetivosDe(objs: Obj[], mes: number): Resumo[] {
  const { dia, dias } = diasDoMes(mes);
  if (!mes) return objs.map((o) => ({ titulo: o.titulo, area: o.area, v: progressoObjetivo(o), ys: Array.from({ length: dia }, (_, k) => objNoDia(o, k + 1)), fim: objNoDia(o, dias), ideal: idealDe(o) }));
  return OBJETIVOS[mes]!.map((o, n) => { const p = 0.7 + ((o.titulo.length + n) % 5) * 0.25, passos = 6 + (o.titulo.length % 6); return { ...o, ideal: 1, ys: Array.from({ length: dias }, (_, k) => o.v * Math.floor(((k + 1) / dias) ** p * passos + 1e-9) / passos) }; });
}
type Tom = CSSProperties & { '--cor'?: string };

function Caminho({ os, mes, w, h }: { os: Resumo[]; mes: number; w: number; h: number }) {
  const { dia, dias } = diasDoMes(mes), tom = useTom(), um = os.length === 1;
  const x = (d: number) => 2 + ((d - 1) / (dias - 1)) * (w - 12), y = (v: number) => 6 + (1 - v) * (h - 12);
  const linha = (ys: number[]) => ys.map((v, k) => `${k ? 'L' : 'M'}${x(k + 1).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const soma = um ? os[0]!.ys : Array.from({ length: dia }, (_, k) => media(os.map((o) => o.ys[k]!))), v = soma.at(-1)!, fim = um ? os[0]!.fim : mes ? undefined : media(os.map((o) => o.fim!));
  return (
    <svg className="tj" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`${pct(v)}${fim != null ? `, ${pct(fim)} no fim do mês` : ''}`}>
      <line x1={x(1)} x2={x(dias)} y1={y(0)} y2={y(0)} className="ln-grade" />
      <line x1={x(1)} y1={y(1 / dias)} x2={x(dias)} y2={y(1)} className="tj-ideal" />
      {!um && os.map((o) => <path key={o.titulo} d={linha(o.ys)} className="tj-um" style={{ color: (tom(o) as Tom)['--cor'] }} />)}
      <path d={`${linha(soma)}L${x(dia)} ${y(0)}L${x(1)} ${y(0)}Z`} className="tj-sob" />
      <path d={linha(soma)} className="tj-linha" />
      {fim != null && <><line x1={x(dia)} y1={y(v)} x2={x(dias)} y2={y(fim)} className="tj-linha" data-prev="" /><circle cx={x(dias)} cy={y(fim)} r="3.500" className="tj-oco" /></>}
      <circle cx={x(dia)} cy={y(v)} r="4" className="tj-pto" />
    </svg>
  );
}
const Fim = ({ o }: { o: Resumo }) => (o.v >= 1 ? <Icone nome="check" tamanho={16} /> : <b>{pct(o.v)}</b>);

/** Cada objetivo com o seu caminho no mês, contra o ideal. */
export function Trajetorias({ os, mes, resumo }: { os: Resumo[]; mes: number; resumo?: boolean }) {
  const tom = useTom();
  if (resumo) return <div className="tj-leque"><Caminho os={os} mes={mes} w={460} h={176} /><p className="tj-eixo"><span>1º</span>{!mes && <span style={{ left: `${(diasDoMes(0).dia / diasDoMes(0).dias) * 100}%` }}>hoje</span>}<span>{diasDoMes(mes).dias}</span></p></div>;
  return <ul className="tj-lista">{os.map((o) => <li key={o.titulo} style={tom(o)}><p><IcArea a={areaDe(o)} tam={15} /><span className="nome" title={o.titulo}>{o.titulo}</span><Fim o={o} /></p><Caminho os={[o]} mes={mes} w={230} h={74} />{o.fim != null && <small>{o.v >= 1 ? 'cumprido' : o.fim >= 0.995 ? 'fecha no ritmo de hoje' : `${pct(o.fim)} no fim do mês`}</small>}</li>)}</ul>;
}

/** Um anel com o ícone da área: cheio quando cumprido. */
function Selo({ o, tam }: { o: Resumo; tam: number }) {
  const r = tam / 2 - 2, c = 2 * Math.PI * r, ok = o.v >= 1;
  return <span className="pl-selo" data-ok={ok ? '' : undefined} style={{ width: tam, height: tam }}><svg viewBox={`0 0 ${tam} ${tam}`} aria-hidden="true"><circle cx={tam / 2} cy={tam / 2} r={r} />{!ok && <circle cx={tam / 2} cy={tam / 2} r={r} data-v="" strokeDasharray={`${c * o.v} ${c}`} transform={`rotate(-90 ${tam / 2} ${tam / 2})`} />}</svg>{ok ? <Icone nome="check" tamanho={Math.round(tam * 0.5)} /> : <IcArea a={areaDe(o)} tam={Math.round(tam * 0.44)} />}</span>;
}
/** Todos os meses lado a lado: cada objetivo é um anel, e os cumpridos ficam embaixo, como uma pilha que cresce. */
export function Placar({ objs, mes, ir, resumo }: { objs: Obj[]; mes: number; ir: (m: number) => void; resumo?: boolean }) {
  const tom = useTom(), [em, setEm] = useState<string | null>(null);
  return (
    <div className="pl" data-resumo={resumo ? '' : undefined}>
      {Array.from({ length: MESES + 1 }, (_, k) => k - MESES).map((m) => {
        const os = objetivosDe(objs, m).sort((a, b) => a.v - b.v), n = os.filter((o) => o.v >= 1).length;
        return (
          <div key={m} data-foco={m === mes ? '' : undefined}>
            <ul>{os.map((o) => { const id = `${m}${o.titulo}`; return <li key={o.titulo} style={tom(o)} onPointerEnter={() => setEm(id)} onPointerLeave={() => setEm(null)} aria-label={`${o.titulo}: ${pct(o.v)}`}><Selo o={o} tam={resumo ? 26 : 36} />{em === id && <span className="mn-balao pl-dica" data-lado={m > -3 ? 'dir' : undefined}><b>{o.titulo}</b><span>{o.v >= 1 ? 'cumprido' : pct(o.v)}</span></span>}</li>; })}</ul>
            <button type="button" aria-label={`${nomeMes(m)}: ${n} de ${os.length} cumpridos`} onClick={() => ir(m)}><b>{n}/{os.length}</b><small>{nomeMes(m, true)}</small></button>
          </div>
        );
      })}
    </div>
  );
}

/** O mês num anel só: um pedaço por objetivo, cheio até onde chegou. */
export function Anel({ os }: { os: Resumo[] }) {
  const tom = useTom(), R = 64, c = 2 * Math.PI * R, vao = 9, pedaco = c / os.length - vao;
  return (
    <div className="an-obj">
      <span className="an-roda">
        <svg viewBox="0 0 150 150" role="img" aria-label={`${os.filter((o) => o.v >= 1).length} de ${os.length} cumpridos`}>
          {os.map((o, k) => <g key={o.titulo} style={tom(o)} transform={`rotate(${-90 + (k / os.length) * 360 + ((vao / 2) / c) * 360} 75 75)`}><circle cx="75" cy="75" r={R} strokeDasharray={`${pedaco} ${c}`} />{o.v > 0 && <circle cx="75" cy="75" r={R} data-v="" strokeDasharray={`${pedaco * o.v} ${c}`} />}</g>)}
        </svg>
        <span><b>{os.filter((o) => o.v >= 1).length} de {os.length}</b><small>cumpridos</small></span>
      </span>
      <ul>{os.map((o) => <li key={o.titulo} style={tom(o)}><IcArea a={areaDe(o)} tam={15} /><span className="nome" title={o.titulo}>{o.titulo}</span><Fim o={o} /></li>)}</ul>
    </div>
  );
}
