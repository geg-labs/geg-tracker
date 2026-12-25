import { DIAS, INICIO_SEMANA } from '../visoes';

/** Sete colunas, uma por dia da semana; a mais alta tem cor. */
export function Semana({
  vs,
  texto,
  rotulo,
}: {
  vs: number[];
  texto: (n: number) => string;
  rotulo: string;
}) {
  const topo = Math.max(...vs),
    ds = Array.from({ length: 7 }, (_, k) => (k + INICIO_SEMANA) % 7);
  return (
    <div className="rv-cols rv-sem" role="group" aria-label={rotulo}>
      {ds.map((d) => (
        <span
          key={d}
          data-foco={topo > 0 && vs[d] === topo ? '' : undefined}
          aria-label={`${DIAS[d]}: ${texto(vs[d]!)}`}
        >
          <span className="rv-col">
            <b style={{ bottom: `${topo ? (vs[d]! / topo) * 100 : 0}%` }}>{texto(vs[d]!)}</b>
            <i style={{ height: `${topo ? (vs[d]! / topo) * 100 : 0}%` }} />
          </span>
          <small>{DIAS[d]}</small>
        </span>
      ))}
    </div>
  );
}
