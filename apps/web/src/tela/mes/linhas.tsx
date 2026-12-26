/* Gráfico de linhas da Revisão: um ponto por mês ou por semana. O período em andamento segue tracejado até onde termina se
continuar assim. Cada período é um botão: aponta, mostra os valores e, quando faz sentido, leva ao mês. */
import { useEffect, useRef, useState } from 'react';

export interface Serie {
  id: string;
  nome: string;
  cor: string;
  vs: (number | null)[];
  /** O último período ainda corre: onde ele termina. */ fim?: number | null;
}
export interface Periodo {
  rot: string;
  nome: string;
  ir?: () => void;
}

/** Marcas redondas do eixo. Ex.: até 47 → 0, 20, 40, 60; até 3 → 0, 1, 2, 3. */
export function marcas(max: number): number[] {
  const bruto = Math.max(max, 1) / 3,
    b = 10 ** Math.floor(Math.log10(bruto)),
    passo = Math.max(
      1,
      [1, 2, 5, 10].map((k) => k * b).find((k) => k >= bruto - 1e-9)!,
    );
  return Array.from({ length: Math.ceil(Math.max(max, 1) / passo) + 1 }, (_, k) => k * passo);
}
const caminho = (ps: ([number, number] | null)[]) => {
  let solto = true;
  return ps
    .map((p) => {
      if (!p) {
        solto = true;
        return '';
      }
      const c = `${solto ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
      solto = false;
      return c;
    })
    .join('');
};

export function Linhas({
  series,
  xs,
  foco,
  texto,
  max,
  altura = 170,
  rotulo,
  realce,
}: {
  series: Serie[];
  xs: Periodo[];
  /** Período em foco. */ foco: number;
  texto: (n: number) => string;
  max?: number;
  altura?: number;
  rotulo: string;
  /** Série em destaque; as outras recuam. */ realce?: string | null;
}) {
  const caixa = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(440);
  const [em, setEm] = useState<number | null>(null);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.round(e!.contentRect.width)));
    ro.observe(caixa.current!);
    return () => ro.disconnect();
  }, []);
  const ms = max
    ? [0, max / 2, max]
    : marcas(Math.max(...series.flatMap((s) => [...s.vs.map((v) => v ?? 0), s.fim ?? 0])));
  const topo = ms.at(-1)!,
    n = xs.length,
    e = 40,
    d = 16,
    t = 20,
    b = 24;
  const passo = (w - e - d) / Math.max(1, n - 1);
  const x = (k: number) => e + k * passo,
    y = (v: number) => t + (1 - Math.min(v, topo) / topo) * (altura - t - b);
  const so = series.length === 1 ? series[0]! : null,
    visto = em ?? foco;
  const pulo = Math.ceil(n / Math.max(1, Math.floor((w - e - d) / 46)));
  const valor = (s: Serie, k: number) => (s.vs[k] == null ? '–' : texto(s.vs[k]!));
  return (
    <div
      className="ln-graf"
      ref={caixa}
      role="group"
      aria-label={rotulo}
      onPointerLeave={() => setEm(null)}
    >
      <svg width={w} height={altura} aria-hidden="true">
        {ms.map((v) => (
          <g key={v}>
            <line x1={e} x2={w - d} y1={y(v)} y2={y(v)} className="ln-grade" />
            <text x={e - 10} y={y(v) + 4} textAnchor="end">
              {texto(v)}
            </text>
          </g>
        ))}
        {xs.map(
          (p, k) =>
            (n - 1 - k) % pulo === 0 && (
              <text
                key={k}
                x={x(k)}
                y={altura - 5}
                textAnchor="middle"
                data-forte={k === foco ? '' : undefined}
              >
                {p.rot}
              </text>
            ),
        )}
        <line
          x1={x(visto)}
          x2={x(visto)}
          y1={t}
          y2={altura - b}
          className="ln-mira"
          data-em={em != null ? '' : undefined}
        />
        {series.map((s) => {
          const parcial = s.fim != null,
            ps = s.vs.map((v, k): [number, number] | null =>
              v == null || (parcial && k === n - 1) ? null : [x(k), y(v)],
            ),
            ult = ps[n - 2],
            v = s.vs[visto];
          const cheios = ps.filter((p) => p != null) as [number, number][];
          return (
            <g
              key={s.id}
              style={{ color: s.cor }}
              data-longe={realce && realce !== s.id ? '' : undefined}
            >
              {so && cheios.length > 1 && (
                <path
                  className="ln-sob"
                  d={`${caminho(cheios)}L${cheios.at(-1)![0]} ${y(0)}L${cheios[0]![0]} ${y(0)}Z`}
                />
              )}
              <path className="ln-traco" d={caminho(ps)} />
              {parcial && ult && (
                <path className="ln-traco" data-prev="" d={caminho([ult, [x(n - 1), y(s.fim!)]])} />
              )}
              {parcial && <circle cx={x(n - 1)} cy={y(s.fim!)} r="4" className="ln-oco" />}
              {parcial && so && visto === n - 1 && Math.abs(y(s.fim!) - y(v ?? 0)) > 14 && (
                /* embaixo do ponto, fora da linha; perto do eixo, ao lado */
                <text
                  x={x(n - 1) - (altura - b - y(v ?? 0) > 22 ? 0 : 10)}
                  y={y(v ?? 0) + (altura - b - y(v ?? 0) > 22 ? 18 : 4)}
                  textAnchor={altura - b - y(v ?? 0) > 22 ? 'middle' : 'end'}
                  data-forte=""
                >
                  hoje
                </text>
              )}
              {!parcial && cheios.length === 1 && (
                <circle cx={cheios[0]![0]} cy={cheios[0]![1]} r="3" className="ln-pto" />
              )}
              {v != null && <circle cx={x(visto)} cy={y(v)} r="4.500" className="ln-pto" />}
            </g>
          );
        })}
      </svg>
      <div className="ln-alvos">
        {xs.map((p, k) => (
          <button
            key={k}
            type="button"
            style={{
              left: Math.max(0, x(k) - passo / 2),
              width: Math.min(w, x(k) + passo / 2) - Math.max(0, x(k) - passo / 2),
            }}
            aria-label={`${p.nome}: ${so ? valor(so, k) : series.map((s) => `${s.nome} ${valor(s, k)}`).join(', ')}`}
            aria-current={k === foco ? 'true' : undefined}
            onPointerEnter={() => setEm(k)}
            onFocus={() => setEm(k)}
            onBlur={() => setEm(null)}
            onClick={() => p.ir?.()}
          />
        ))}
      </div>
      {em != null && (
        <div
          className="mn-balao ln-balao"
          style={{ left: x(em), translate: em > (n - 1) / 2 ? 'calc(-100% - 12px)' : '12px' }}
        >
          <b>{xs[em]!.nome}</b>
          {[...series]
            .sort((p, q) => (q.vs[em] ?? -1) - (p.vs[em] ?? -1))
            .map((s) => (
              <span key={s.id}>
                {!so && <i style={{ background: s.cor }} />}
                <b>{valor(s, em)}</b>
                {!so && ` ${s.nome}`}
                {s.fim != null && em === n - 1 && ` hoje, ${texto(s.fim)} no fim`}
              </span>
            ))}
        </div>
      )}
    </div>
  );
}
/** A mesma linha, pequena, para as listas. */
export function Fio({ vs, max }: { vs: (number | null)[]; max?: number }) {
  const topo = max ?? Math.max(...vs.map((v) => v ?? 0), 0.001),
    n = vs.length;
  const ps = vs.map((v, k): [number, number] | null =>
      v == null ? null : [3 + (n > 1 ? k / (n - 1) : 1) * 82, 21 - (Math.min(v, topo) / topo) * 18],
    ),
    ult = ps.filter((p) => p).at(-1);
  return (
    <svg className="ln-fio" viewBox="0 0 88 24" width="88" height="24" aria-hidden="true">
      <path d={caminho(ps)} />
      {ult && <circle cx={ult[0]} cy={ult[1]} r="2.500" />}
    </svg>
  );
}
