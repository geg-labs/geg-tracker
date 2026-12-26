/* O resumo dos objetivos: a trajetória de cada um no mês, contra o ideal. */
import type { CSSProperties } from 'react';
import { Icone } from '@geg-labs/react';
import { IcArea } from '../controles';
import { progressoObjetivo } from './ritmo';
import { media, objNoDia, pct } from './contas';
import type { Obj } from './dados';
import { diasDoMes, FONTE } from './historico';
import { idealDe } from './lista';
import { areaDe, useTom } from './pecas';

export interface Resumo {
  titulo: string;
  area: string;
  v: number;
  /** Progresso no fim de cada dia, do 1º até hoje. */ ys: number[];
  /** Onde termina, no mês em andamento. */ fim?: number;
  ideal: number;
  anual?: string;
}
/** Os objetivos de um mês: os de agora, ou os que a fonte guarda. */
export function objetivosDe(objs: Obj[], mes: number): Resumo[] {
  const { dia, dias } = diasDoMes(0);
  if (!mes)
    return objs.map((o) => ({
      titulo: o.titulo,
      area: o.area,
      v: progressoObjetivo(o),
      ys: Array.from({ length: dia }, (_, k) => objNoDia(o, k + 1)),
      fim: objNoDia(o, dias),
      ideal: idealDe(o),
      anual: o.anual,
    }));
  return FONTE.objetivos(mes).map((o) => ({ ...o, ideal: 1 }));
}
type Tom = CSSProperties & { '--cor'?: string };

function Caminho({ os, mes, w, h }: { os: Resumo[]; mes: number; w: number; h: number }) {
  const { dia, dias } = diasDoMes(mes),
    tom = useTom(),
    um = os.length === 1;
  const x = (d: number) => 2 + ((d - 1) / (dias - 1)) * (w - 12),
    y = (v: number) => 6 + (1 - v) * (h - 12);
  const linha = (ys: number[]) =>
    ys.map((v, k) => `${k ? 'L' : 'M'}${x(k + 1).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const soma = um
      ? os[0]!.ys
      : Array.from({ length: dia }, (_, k) => media(os.map((o) => o.ys[k]!))),
    v = soma.at(-1)!,
    fim = um ? os[0]!.fim : mes ? undefined : media(os.map((o) => o.fim!));
  return (
    <svg
      className="tj"
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-label={`${pct(v)}${fim != null ? `, ${pct(fim)} no fim do mês` : ''}`}
    >
      <line x1={x(1)} x2={x(dias)} y1={y(0)} y2={y(0)} className="ln-grade" />
      <line x1={x(1)} y1={y(1 / dias)} x2={x(dias)} y2={y(1)} className="tj-ideal" />
      {!um &&
        os.map((o) => (
          <path
            key={o.titulo}
            d={linha(o.ys)}
            className="tj-um"
            style={{ color: (tom(o) as Tom)['--cor'] }}
          />
        ))}
      <path d={`${linha(soma)}L${x(dia)} ${y(0)}L${x(1)} ${y(0)}Z`} className="tj-sob" />
      <path d={linha(soma)} className="tj-linha" />
      {fim != null && (
        <>
          <line x1={x(dia)} y1={y(v)} x2={x(dias)} y2={y(fim)} className="tj-linha" data-prev="" />
          <circle cx={x(dias)} cy={y(fim)} r="3.500" className="tj-oco" />
        </>
      )}
      <circle cx={x(dia)} cy={y(v)} r="4" className="tj-pto" />
    </svg>
  );
}
const Fim = ({ o }: { o: Resumo }) =>
  o.v >= 1 ? <Icone nome="check" tamanho={16} /> : <b>{pct(o.v)}</b>;

/** Cada objetivo com o seu caminho no mês, contra o ideal. */
export function Trajetorias({ os, mes, resumo }: { os: Resumo[]; mes: number; resumo?: boolean }) {
  const tom = useTom();
  if (resumo) {
    const { dia, dias } = diasDoMes(mes);
    /** O dia que encosta em "hoje" cede o lugar. */
    const perto = (d: number) => !mes && Math.abs(d - dia) < 4;
    return (
      <div className="tj-leque">
        <Caminho os={os} mes={mes} w={460} h={176} />
        <p className="tj-eixo">
          <span>{perto(1) ? '' : '1º'}</span>
          {!mes && (
            <span style={{ left: `clamp(14px, ${(dia / dias) * 100}%, 100% - 14px)` }}>hoje</span>
          )}
          <span>{perto(dias) ? '' : dias}</span>
        </p>
      </div>
    );
  }
  return (
    <ul className="tj-lista">
      {os.map((o) => (
        <li key={o.titulo} style={tom(o)}>
          <p>
            <IcArea a={areaDe(o)} tam={15} />
            <span className="nome" title={o.titulo}>
              {o.titulo}
            </span>
            <Fim o={o} />
          </p>
          <Caminho os={[o]} mes={mes} w={230} h={74} />
          {o.fim != null && (
            <small>
              {o.v >= 1
                ? 'cumprido'
                : o.fim >= 0.995
                  ? 'fecha no ritmo de hoje'
                  : `${pct(o.fim)} no fim do mês`}
            </small>
          )}
        </li>
      ))}
    </ul>
  );
}
