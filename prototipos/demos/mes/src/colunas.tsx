/* Uma coluna por mês: usada na Revisão e no ano dos hábitos. */
import { detalhe, fmt, pct } from './contas';
import type { Item } from './dados';
import { MESES, noMes, nomeMes } from './historico';
import './revisao.css';

const TODOS = Array.from({ length: MESES + 1 }, (_, k) => k - MESES);
export interface Ponto { v: number | null; /** Mês atual: onde termina se continuar assim. */ ate?: number }

/** Uma coluna por mês. O mês em foco tem cor; os outros são contexto. Tocar numa coluna vai para o mês dela. */
export function Colunas({ meses = TODOS, de, max, texto, mes, ir, rotulo, mini }: { meses?: number[]; de: (m: number) => Ponto; max?: number; texto: (n: number) => string; mes: number; ir?: (m: number) => void; rotulo: string; mini?: boolean }) {
  const ps = meses.map((m) => ({ m, ...de(m) }));
  const topo = max ?? Math.max(...ps.map((p) => Math.max(p.v ?? 0, p.ate ?? 0)), 1);
  return (
    <div className="rv-cols" role="group" aria-label={rotulo} data-mini={mini ? '' : undefined}>
      {ps.map(({ m, v, ate }) => {
        const dentro = (
          <>
            <span className="rv-col">
              {v != null && <b style={{ bottom: `${(Math.max(v, ate ?? 0) / topo) * 100}%` }} data-fim={ate != null ? '' : undefined}>{texto(ate ?? v)}</b>}
              {ate != null && <s style={{ height: `${(ate / topo) * 100}%` }} />}
              {v != null && <i style={{ height: `${(v / topo) * 100}%` }} />}
            </span>
            {!mini && <small>{nomeMes(m, true)}</small>}
          </>
        );
        const p = { 'data-foco': m === mes ? '' : undefined, 'data-sem': v == null ? '' : undefined, title: mini && v != null ? `${nomeMes(m)}: ${texto(v)}` : ate != null ? `Hoje ${texto(v ?? 0)}, no fim do mês ${texto(ate)}` : undefined };
        return ir && v != null ? <button key={m} type="button" {...p} aria-label={`${nomeMes(m)}: ${texto(v)}`} aria-pressed={m === mes} onClick={() => ir(m)}>{dentro}</button> : <span key={m} {...p}>{dentro}</span>;
      })}
    </div>
  );
}
/** O mês de um hábito, de 0 a 1 da meta. Sem total do mês não há de que ser parte. */
export const noHab = (i: Item, m: number): Ponto => { const x = noMes(i, m); return x?.compromisso ? { v: Math.min(1, x.feito / x.compromisso), ate: m ? undefined : Math.min(1, detalhe(x).previsto / x.compromisso) } : { v: null }; };
/** As colunas de um hábito: % da meta ou, sem total do mês, a soma. */
export const serie = (i: Item) => (i.livre && !i.compromisso ? { de: (m: number): Ponto => ({ v: noMes(i, m)?.feito ?? null }), texto: fmt } : { de: (m: number) => noHab(i, m), max: 1, texto: pct });
