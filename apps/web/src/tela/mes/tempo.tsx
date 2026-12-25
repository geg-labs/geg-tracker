/* A linha do tempo do ano: os objetivos dos meses e o objetivo do ano de cada um. */
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { Icone } from '@geg-labs/react';
import { IcArea, Painel } from '../controles';
import {
  ANO_ATUAL,
  filas,
  hojeEmMeses,
  mesPorExtenso,
  NOMES_MES,
  porMes,
  progressoAno,
  quando,
  type Faixa,
  type ObjAno,
} from './anual';
import { fmt, pct, unidade } from './contas';
import { ANO, mesMin } from './historico';
import type { Props } from './pagina-ano';
import { areaDe, Gat, Par, useTom } from './pecas';

const doze = Array.from({ length: 12 }, (_, m) => m);
const resultado = (f: Faixa) => (f.v >= 1 ? 'cumprido' : pct(f.v));

/** Um objetivo do mês; tocar mostra quando foi, como terminou e de qual objetivo do ano é. */
function Ficha({
  f,
  p,
  classe,
  children,
}: {
  f: Faixa;
  p: Props;
  classe: string;
  children: ReactNode;
}) {
  const tom = useTom(),
    { ano, celular } = p,
    dono = p.anos[ano]!.find((o) => o.id === f.dono);
  return (
    <Painel
      rotulo={f.titulo}
      titulo={celular ? f.titulo : undefined}
      largura={280}
      alinhar={f.de > 7 ? 'direita' : 'esquerda'}
      folha={celular}
      gatilho={
        <Gat className={classe} aria-label={`${f.titulo}, ${quando(f)}, ${resultado(f)}`}>
          {children}
        </Gat>
      }
    >
      <div className="tl-ficha" style={tom({ area: f.area })}>
        {!celular && <b>{f.titulo}</b>}
        <Par a="Quando" b={quando(f)} />
        {!ano && <Par a="Resultado" b={resultado(f)} />}
        {dono && <Par a="Do ano" b={dono.titulo} />}
        {!ano && f.ate === ANO && (
          <button type="button" onClick={p.verMes}>
            Abrir em {mesMin(0)}
            <Icone nome="chev" tamanho={14} />
          </button>
        )}
      </div>
    </Painel>
  );
}
function Filas({ fs, p }: { fs: Faixa[]; p: Props }) {
  const tom = useTom();
  return (
    <div className="tl-cols tl-filas">
      {filas(fs).map((f) => (
        <span
          key={`${f.titulo}${f.de}`}
          className="tl-vaga"
          style={{
            ...tom({ area: f.area }),
            gridColumn: `${f.de + 1} / ${f.ate + 2}`,
            gridRow: f.fila + 1,
          }}
        >
          <Ficha f={f} p={p} classe="tl-faixa">
            <i style={{ width: pct(f.v) }} />
            <span>{f.titulo}</span>
          </Ficha>
        </span>
      ))}
    </div>
  );
}
/** O que cada mês somou (colunas) ou os passos feitos (✓ no mês). */
function Somas({ o, p }: { o: ObjAno; p: Props }) {
  if (p.ano || o.como === 'direcao') return null;
  if (o.como === 'passos')
    return (
      <div className="tl-cols tl-passos">
        {doze.map((m) => {
          const xs = o.passos.filter((x) => x.mes === m);
          return (
            <span key={m} title={xs.map((x) => x.titulo).join(', ') || undefined}>
              {xs.map((x) => (
                <Icone
                  key={x.id}
                  nome="check"
                  tamanho={16}
                  rotulo={`${x.titulo}, em ${mesPorExtenso(m)}`}
                />
              ))}
            </span>
          );
        })}
      </div>
    );
  const ms = porMes(o, p.objs),
    topo = Math.max(...ms, 1);
  return (
    <div
      className="tl-cols tl-somas"
      role="img"
      aria-label={`Mês a mês: ${ms.map((v, m) => `${NOMES_MES[m]} ${fmt(v)}`).join(', ')}`}
    >
      {ms.map((v, m) => (
        <span key={m} title={`${mesPorExtenso(m)}: ${fmt(v)} ${unidade(v, o.un)}`}>
          {v > 0 && <i style={{ height: `${(v / topo) * 100}%` }} />}
        </span>
      ))}
    </div>
  );
}

export function LinhaDoTempo({ fs, p }: { fs: Faixa[]; p: Props }) {
  const tom = useTom(),
    { ano, anos, objs } = p,
    lista = anos[ano]!,
    rolo = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const r = rolo.current;
    if (r) r.scrollLeft = ano ? 0 : r.scrollWidth;
  }, [ano]);
  if (!fs.length && !lista.length)
    return <p className="ao-vazio">Nada marcado em {ANO_ATUAL + ano} ainda.</p>;
  const soltos = fs.filter((f) => !f.dono);
  return (
    <div
      className="tl"
      ref={rolo}
      role="region"
      aria-label="Linha do tempo"
      tabIndex={0}
      data-rola=""
      style={{ '--cols': 'repeat(12, minmax(0, 1fr))' } as CSSProperties}
    >
      <div className="tl-dentro">
        <div className="tl-cols tl-meses">
          {NOMES_MES.map((n, m) => (
            <span key={n} data-hoje={!ano && m === ANO ? '' : undefined}>
              {n}
            </span>
          ))}
        </div>
        {!ano && <i className="tl-hoje" style={{ left: `${(hojeEmMeses() / 12) * 100}%` }} />}
        <>
          {lista.map((o) => (
            <section key={o.id} style={tom(o)} aria-label={o.titulo}>
              <h4>
                <IcArea a={areaDe(o)} tam={15} />
                {o.titulo}
                {!ano && progressoAno(o, objs) != null && (
                  <small>{pct(progressoAno(o, objs)!)}</small>
                )}
              </h4>
              <Somas o={o} p={p} />
              <Filas fs={fs.filter((f) => f.dono === o.id)} p={p} />
            </section>
          ))}
          {soltos.length > 0 && (
            <section aria-label="Sem objetivo do ano">
              <h4>Sem objetivo do ano</h4>
              <Filas fs={soltos} p={p} />
            </section>
          )}
        </>
      </div>
    </div>
  );
}
