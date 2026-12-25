/* O que mudou com os objetivos de uma área: a diferença entre os meses com e sem objetivo, e como estava antes e depois de cada um.
É uma pista: outras coisas da vida também mudam uma área. */
import type { CSSProperties } from 'react';
import { IcArea } from '../controles';
import { AREAS } from '../dados';
import { faixasDe } from './anual';
import { fmt, media, pct } from './contas';
import type { Obj } from './dados';
import { medidoresArea, mesesDoAno } from './explorar';
import type { Hab } from './habitos';
import { ANO, mesMin } from './historico';
import { useTom } from './pecas';

/** Como foi cada área, de janeiro até o mês atual: 1 mal, 2 normal, 3 bem; `null` sem resposta. Vem da pergunta ao fechar o mês. */
export type Notas = Record<string, (number | null)[]>;
const SEM: null[] = Array<null>(12).fill(null);
const notasDe = (n: Notas, area: string) => n[area] ?? SEM;
const FOI: [number, string][] = [
  [1, 'Mal'],
  [2, 'Normal'],
  [3, 'Bem'],
];
/** Meses que foram bem, dos respondidos, com e sem objetivo. Ex.: normal, normal, normal, bem, bem, bem com objetivo → 3 de 6. */
export function bons(
  ns: (number | null)[],
  com: boolean[],
  lado: boolean,
): { n: number; de: number } {
  const xs = ns.filter((x, m) => x != null && com[m] === lado);
  return { n: xs.filter((x) => x === 3).length, de: xs.length };
}
/** Ao fechar o mês: como foi cada área. Dá para pular; tocar de novo apaga. */
export function ComoFoi({ notas, anotar }: { notas: Notas; anotar: (n: Notas) => void }) {
  const tom = useTom(),
    nome = mesMin(0);
  return (
    <section className="in-sec" aria-label={`Como foi ${nome}`}>
      <header>
        <h3>Como foi {nome} em cada área?</h3>
      </header>
      {!AREAS.length && (
        <p className="ao-vazio">Crie suas áreas em Configurações para responder.</p>
      )}
      <ul className="cf">
        {AREAS.map((a) => (
          <li key={a.id} style={tom({ area: a.id })}>
            <IcArea a={a} tam={17} />
            <span className="nome">{a.nome}</span>
            <span role="group" aria-label={`Como foi ${a.nome}`}>
              {FOI.map(([n, t]) => {
                const x = notasDe(notas, a.id)[ANO];
                return (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={x === n}
                    onClick={() =>
                      anotar({
                        ...notas,
                        [a.id]: notasDe(notas, a.id).map((y, m) =>
                          m === ANO ? (x === n ? null : n) : y,
                        ),
                      })
                    }
                  >
                    {t}
                  </button>
                );
              })}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Média nos meses com objetivo e nos sem; `null` se algum lado tem menos de dois meses. Ex.: 3, 3, 4, 4, 4, 3 com e 3, 2, 2, 2, 2 sem → 3,5 e 2,2. */
export function comESem(
  vs: (number | null)[],
  com: boolean[],
): { com: number; sem: number } | null {
  const lado = (x: boolean) => vs.filter((v, m): v is number => v != null && com[m] === x),
    a = lado(true),
    b = lado(false);
  return a.length < 2 || b.length < 2 ? null : { com: media(a), sem: media(b) };
}

export function Impacto({
  area,
  objs,
  habs,
  mes,
  notas,
}: {
  area: string;
  objs: Obj[];
  habs: Hab[];
  mes: number;
  notas: Notas;
}) {
  const tom = useTom();
  const fs = faixasDe(objs, []),
    js = mesesDoAno(),
    ms = medidoresArea(habs, objs),
    agora = ANO + mes;
  const horas = ms.find((m) => m.id === 'horas')!,
    habitos = ms.find((m) => m.id === 'habitos')!;
  const sinal = (n: number, un: string) =>
    n === 0 ? 'igual' : `${n > 0 ? '+' : '−'}${Math.abs(n)} ${un}`;
  const xs = fs.filter((f) => f.area === area && f.de <= agora),
    com = js.map((_, m) => xs.some((f) => f.de <= m && f.ate >= m));
  // Só com hábitos na maior parte do ano eles servem de medida; sem isso, as horas. O mês em andamento fica fora da média.
  const hs = js.map((j, m) => (m < ANO ? habitos.valor([area], j) : null)),
    porHabito = hs.filter((x) => x != null).length >= 6;
  const vs = (
    porHabito ? hs : js.map((j, m) => (m < ANO ? (horas.valor([area], j) ?? 0) : null))
  ).map((x, m) => (m > agora ? null : x));
  const topo = porHabito ? 1 : Math.max(1, ...vs.map((x) => x ?? 0)),
    texto = (n: number) => (porHabito ? pct(n) : `${fmt(Math.round(n))} h`),
    d = comESem(vs, com);
  const dif = d && Math.round((d.com - d.sem) * (porHabito ? 100 : 1)),
    valor =
      dif == null ? '–' : sinal(dif, !porHabito ? 'h' : Math.abs(dif) === 1 ? 'ponto' : 'pontos');
  const ns = notasDe(notas, area).map((x, m) => (m > agora ? null : x)),
    bc = bons(ns, com, true),
    bs = bons(ns, com, false);
  // Sem objetivo nenhum no ano não há o que comparar.
  if (!xs.length) return null;
  return (
    <section className="im" aria-label="O que mudou com os objetivos" style={tom({ area })}>
      <h3>
        O que mudou com os objetivos<small>{porHabito ? 'hábitos' : 'horas'} de cada mês</small>
      </h3>
      <div className="im-lin">
        <span className="im-cols">
          {js.map((j, m) => (
            <i
              key={j.rot}
              data-com={com[m] ? '' : undefined}
              data-vazio={vs[m] == null ? '' : undefined}
              style={{ '--h': `${((vs[m] ?? 0) / topo) * 100}%` } as CSSProperties}
            />
          ))}
        </span>
        <p>
          <b>{valor}</b>
          <small>com objetivo</small>
        </p>
      </div>
      <p className="im-leg">
        <span>
          <i data-r="2" />
          mês com objetivo
        </span>
        <span>
          <i data-r="0" />
          sem objetivo
        </span>
      </p>
      <div className="im-dentro">
        <h4>{porHabito ? 'Hábitos cumpridos' : 'Horas por mês'}</h4>
        <dl>
          {d ? (
            <>
              <div>
                <dt>Com objetivo</dt>
                <dd>{texto(d.com)}</dd>
              </div>
              <div>
                <dt>Sem objetivo</dt>
                <dd>{texto(d.sem)}</dd>
              </div>
            </>
          ) : (
            <div>
              <dt>
                Faltam meses {com.filter((x, m) => !x && vs[m] != null).length < 2 ? 'sem' : 'com'}{' '}
                objetivo para comparar
              </dt>
            </div>
          )}
        </dl>
        {bc.de + bs.de > 0 && (
          <>
            <h4>Meses que foram bem</h4>
            <dl>
              {(
                [
                  ['Com objetivo', bc],
                  ['Sem objetivo', bs],
                ] as const
              )
                .filter(([, b]) => b.de)
                .map(([t, b]) => (
                  <div key={t}>
                    <dt>{t}</dt>
                    <dd>
                      {b.n} de {b.de}
                    </dd>
                  </div>
                ))}
            </dl>
          </>
        )}
        {xs.some((f) => vs[f.ate] != null && f.de > 0) && <h4>Antes e depois de cada um</h4>}
        <ul className="im-objs">
          {xs
            .filter((f) => vs[f.ate] != null && f.de > 0)
            .map((f) => {
              const antes = vs[f.de - 1];
              return (
                <li key={`${f.titulo}${f.de}`}>
                  <span className="nome">{f.titulo}</span>
                  <span className="im-ad">
                    {antes == null ? '–' : texto(antes)}
                    <i aria-label="para">→</i>
                    <b>{texto(vs[f.ate]!)}</b>
                  </span>
                </li>
              );
            })}
        </ul>
      </div>
    </section>
  );
}
