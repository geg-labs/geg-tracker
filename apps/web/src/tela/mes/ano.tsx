/* O ano de cada hábito: um quadradinho por dia. Tocar leva ao mês. */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { IconeDeArea } from '../icones';
import { DIAS, INICIO_SEMANA } from '../visoes';
import { fmt, unidade } from './contas';
import { corDia, forte, tomDia, type Item } from './dados';
import type { Hab } from './habitos';
import { ANO, anoDe, noMes, nomeMes, type DiaDoAno, noHab } from './historico';
import { iconeDe, useTom } from './pecas';

const mesesAno = () => Array.from({ length: 12 }, (_, k) => k - ANO);
const TAM = 12;

function diz(i: Item, d: DiaDoAno) {
  if (d.est === 'antes') return 'ainda não existia';
  if (d.est === 'vem') return '';
  if (d.est === 'pulado') return 'pulado';
  if (!i.porDia) return d.q ? 'feito' : 'não feito';
  return !d.q
    ? 'sem registro'
    : i.livre
      ? `${fmt(d.q)} ${unidade(d.q, i.porDia.un)}`
      : `${fmt(d.q)} de ${fmt(i.porDia.meta)} ${i.porDia.un}`;
}
function Mapa({ i, irMes }: { i: Item; irMes: (m: number) => void }) {
  const dias = useMemo(() => anoDe(i), [i]),
    max = forte(i);
  const cor = (q: number) => corDia(i, q, i.livre ? max : undefined);
  const [em, setEm] = useState<number | null>(null);
  const vazio = (dias[0]!.dow - INICIO_SEMANA + 7) % 7,
    colunas = Math.ceil((dias.length + vazio) / 7);
  const onde = (k: number) => [Math.floor((k + vazio) / 7), (k + vazio) % 7] as const;
  const achar = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect(),
      k =
        Math.floor(((e.clientX - r.left) / r.width) * colunas) * 7 +
        Math.min(6, Math.floor(((e.clientY - r.top) / r.height) * 7)) -
        vazio;
    setEm(dias[k] && dias[k].est !== 'vem' ? k : null);
  };
  const d = em == null ? null : dias[em]!,
    x = em == null ? 0 : (onde(em)[0] + 0.5) / colunas;
  return (
    <div className="an-mapa">
      <div className="an-meses">
        {mesesAno().map((m) => {
          const k = dias.findIndex((y) => y.mes === m && y.dia === 1);
          return (
            <button
              key={m}
              type="button"
              disabled={noMes(i, m) == null || m > 0}
              aria-label={`Abrir ${nomeMes(m).toLowerCase()}`}
              style={{ left: `${(onde(k + 6)[0] / colunas) * 100}%` }}
              onClick={() => irMes(m)}
            >
              {nomeMes(m, true)}
            </button>
          );
        })}
      </div>
      <svg
        viewBox={`0 0 ${colunas * TAM - 2} ${7 * TAM - 2}`}
        role="img"
        aria-label={`${i.titulo} em cada dia do ano`}
        onPointerMove={achar}
        onPointerDown={achar}
        onPointerLeave={() => setEm(null)}
        onClick={() => d && d.est !== 'antes' && irMes(d.mes)}
      >
        {dias.map((y, k) => {
          const [c, l] = onde(k);
          return (
            <rect
              key={k}
              x={c * TAM}
              y={l * TAM}
              width={TAM - 2}
              height={TAM - 2}
              rx={2.5}
              data-e={y.est}
              data-em={k === em ? '' : undefined}
              data-cor={cor(y.q) ? '' : undefined}
              style={
                y.q
                  ? ({
                      '--n': i.livre ? tomDia(i, y.q, max) : undefined,
                      '--dia': cor(y.q),
                    } as CSSProperties)
                  : undefined
              }
            />
          );
        })}
      </svg>
      {d && (
        <div
          className="mn-balao an-dica"
          style={{ left: `${x * 100}%`, translate: `${-x * 100}%` }}
        >
          <b>
            {DIAS[d.dow]}, {d.dia} de {nomeMes(d.mes).toLowerCase()}
          </b>
          <span>{diz(i, d)}</span>
        </div>
      )}
    </div>
  );
}
function LinhaAno({
  h: { i, area },
  foco,
  irMes,
}: {
  h: Hab;
  foco: boolean;
  irMes: (m: number) => void;
}) {
  const tom = useTom(),
    eu = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (foco) eu.current?.scrollIntoView({ block: 'nearest' });
  }, [foco]);
  const ms = mesesAno().flatMap((m) => {
    const x = m > 0 ? null : noMes(i, m);
    return x ? [{ m, x }] : [];
  });
  const total = ms.reduce((s, { x }) => s + x.feito, 0),
    nota = ({ m, x }: (typeof ms)[number]) =>
      i.compromisso && !i.livre ? noHab(i, m).v! : x.feito;
  const melhor = ms.length > 1 ? ms.reduce((a, b) => (nota(b) > nota(a) ? b : a)) : null;
  return (
    <li ref={eu} style={tom({ area })} data-foco={foco ? '' : undefined}>
      <span className="mn-ic">
        <IconeDeArea nome={iconeDe(i)} tamanho={18} estilo="contorno" />
      </span>
      <span className="an-nome">
        <span className="mn-tit">{i.titulo}</span>
        <span className="an-total">
          <b>{fmt(total)}</b> {unidade(total, i.unidade)}
        </span>
        {melhor && (
          <small>
            melhor mês: {nomeMes(melhor.m).toLowerCase()}, {fmt(melhor.x.feito)}
          </small>
        )}
      </span>
      <Mapa i={i} irMes={irMes} />
    </li>
  );
}
export const Ano = ({
  habitos,
  foco,
  irMes,
}: {
  habitos: Hab[];
  foco: string | null;
  irMes: (m: number) => void;
}) => (
  <ul className="mn-lista an" aria-label="Hábitos no ano">
    {habitos.map((h) => (
      <LinhaAno key={h.i.id} h={h} foco={foco === h.i.id} irMes={irMes} />
    ))}
  </ul>
);
