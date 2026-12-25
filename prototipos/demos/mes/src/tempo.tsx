/* A linha do tempo do ano: os objetivos dos meses e, na versão recomendada, o objetivo do ano de cada um. */
import { useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Icone } from '@geg-labs/react';
import { IcArea, Painel } from '../../src/tela/controles';
import { AREAS } from '../../src/tela/dados';
import { ANO_ATUAL, filas, hojeEmMeses, mesPorExtenso, NOMES_MES, porMes, progressoAno, type Faixa, type ObjAno } from './anual';
import { fmt, pct, unidade } from './contas';
import { ANO } from './historico';
import { quando, type Props } from './pagina-ano';
import { areaDe, Gat, Par, useTom } from './pecas';
import { Versao } from './versoes';

const doze = Array.from({ length: 12 }, (_, m) => m);
const resultado = (f: Faixa) => (f.v >= 1 ? 'cumprido' : pct(f.v));

/** Um objetivo do mês; tocar mostra quando foi, como terminou e de qual objetivo do ano é. */
function Ficha({ f, p, classe, mudo, children }: { f: Faixa; p: Props; classe: string; mudo?: boolean; children: ReactNode }) {
  const tom = useTom(), { ano, celular } = p, dono = p.anos[ano]!.find((o) => o.id === f.dono);
  return (
    <Painel rotulo={f.titulo} titulo={celular ? f.titulo : undefined} largura={280} alinhar={f.de > 7 ? 'direita' : 'esquerda'} folha={celular} gatilho={<Gat className={classe} data-mudo={mudo ? '' : undefined} title={mudo ? f.titulo : undefined} aria-label={`${f.titulo}, ${quando(f)}, ${resultado(f)}`}>{children}</Gat>}>
      <div className="tl-ficha" style={tom({ area: f.area })}>{!celular && <b>{f.titulo}</b>}<Par a="Quando" b={quando(f)} />{!ano && <Par a="Resultado" b={resultado(f)} />}{dono && <Par a="Do ano" b={dono.titulo} />}{!ano && f.ate === ANO && <button type="button" onClick={p.verMes}>Abrir em dezembro<Icone nome="chev" tamanho={14} /></button>}</div>
    </Painel>
  );
}
function Filas({ fs, p, foco }: { fs: Faixa[]; p: Props; foco?: number }) {
  const tom = useTom();
  return (
    <div className="tl-cols tl-filas">{filas(fs).map((f) => { const mudo = foco != null && (foco < f.de || foco > f.ate); return (
      <span key={`${f.titulo}${f.de}`} className="tl-vaga" style={{ ...tom({ area: f.area }), gridColumn: `${f.de + 1} / ${f.ate + 2}`, gridRow: f.fila + 1 }}>
        <Ficha f={f} p={p} classe="tl-faixa" mudo={mudo}><i style={{ width: pct(f.v) }} />{!mudo && <span>{f.titulo}</span>}</Ficha>
      </span>
    ); })}</div>
  );
}
/** O que cada mês somou (colunas) ou os passos feitos (✓ no mês). */
function Somas({ o, p }: { o: ObjAno; p: Props }) {
  if (p.ano || o.como === 'direcao') return null;
  if (o.como === 'passos') return <div className="tl-cols tl-passos">{doze.map((m) => { const xs = o.passos.filter((x) => x.mes === m); return <span key={m} title={xs.map((x) => x.titulo).join(', ') || undefined}>{xs.map((x) => <Icone key={x.id} nome="check" tamanho={16} rotulo={`${x.titulo}, em ${mesPorExtenso(m)}`} />)}</span>; })}</div>;
  const ms = porMes(o, p.objs), topo = Math.max(...ms, 1);
  return <div className="tl-cols tl-somas" role="img" aria-label={`Mês a mês: ${ms.map((v, m) => `${NOMES_MES[m]} ${fmt(v)}`).join(', ')}`}>{ms.map((v, m) => <span key={m} title={`${mesPorExtenso(m)}: ${fmt(v)} ${unidade(v, o.un)}`}>{v > 0 && <i style={{ height: `${(v / topo) * 100}%` }} />}</span>)}</div>;
}

export function LinhaDoTempo({ fs, p }: { fs: Faixa[]; p: Props }) {
  const { tempo } = useContext(Versao), tom = useTom(), { ano, celular, anos, objs } = p, lista = anos[ano]!, atual = ano ? 0 : ANO, rolo = useRef<HTMLDivElement>(null);
  const [foco, setFoco] = useState(atual), emFoco = tempo === 'foco';
  useEffect(() => { const r = rolo.current; if (r) r.scrollLeft = ano || emFoco ? 0 : r.scrollWidth; }, [ano, tempo, emFoco]);
  const nome = (o: ObjAno) => { const v = ano ? null : progressoAno(o, objs); return `${o.titulo}${v == null ? '' : `, ${pct(v)}`}`; };
  if (!fs.length && !lista.length) return <p className="ao-vazio">Nada marcado em {ANO_ATUAL + ano} ainda.</p>;
  if (tempo === 'lista') return (
    <ol className="tv" aria-label="Linha do tempo">{[...doze].reverse().map((m) => ({ m, xs: fs.filter((f) => f.ate === m) })).filter((g) => g.xs.length).map(({ m, xs }) => (
      <li key={m} data-hoje={!ano && m === ANO ? '' : undefined}><b>{celular ? NOMES_MES[m] : mesPorExtenso(m)}</b><div className="tv-itens">{xs.map((f) => <Ficha key={f.titulo} f={f} p={p} classe="tv-item"><IcArea a={areaDe(f)} tam={16} /><span>{f.titulo}{f.de < f.ate && <small>desde {mesPorExtenso(f.de)}</small>}</span><small>{ano ? '' : f.v >= 1 ? <Icone nome="check" tamanho={15} /> : pct(f.v)}</small></Ficha>)}</div></li>
    ))}</ol>
  );
  // Um mês em foco: a coluna dele abre e mostra os nomes inteiros; as outras viram só cor.
  const larg = doze.map((m) => (emFoco && m === foco ? (celular ? 6.5 : 4) : 1)), soma = larg.reduce((s, x) => s + x, 0), h = hojeEmMeses(), dia = Math.floor(h);
  const hoje = (larg.slice(0, dia).reduce((s, x) => s + x, 0) + (h - dia) * larg[dia]!) / soma;
  const soltos = fs.filter((f) => !f.dono);
  return (
    <div className="tl" ref={rolo} role="region" aria-label="Linha do tempo" tabIndex={0} data-rola={emFoco ? undefined : ''} style={{ '--cols': larg.map((x) => `minmax(0, ${x}fr)`).join(' ') } as CSSProperties}>
      <div className="tl-dentro">
        <div className="tl-cols tl-meses">{NOMES_MES.map((n, m) => (emFoco ? <button key={n} type="button" aria-label={`Focar ${mesPorExtenso(m)}`} aria-pressed={m === foco} onClick={() => setFoco(m)}>{m === foco ? mesPorExtenso(m) : celular ? n[0] : n}</button> : <span key={n} data-hoje={!ano && m === ANO ? '' : undefined}>{n}</span>))}</div>
        {!ano && <i className="tl-hoje" style={{ left: `${hoje * 100}%` }} />}
        {emFoco ? AREAS.map((a) => ({ a, os: lista.filter((o) => o.area === a.id), xs: fs.filter((f) => f.area === a.id) })).filter((g) => g.os.length || g.xs.length).map(({ a, os, xs }) => (
          <section key={a.id} style={tom({ area: a.id })} aria-label={a.nome}><h4><IcArea a={a} tam={15} />{a.nome}{os.length > 0 && <small>{os.map(nome).join(' · ')}</small>}</h4><Filas fs={xs} p={p} foco={foco} /></section>
        )) : <>
          {lista.map((o) => <section key={o.id} style={tom(o)} aria-label={o.titulo}><h4><IcArea a={areaDe(o)} tam={15} />{o.titulo}{!ano && progressoAno(o, objs) != null && <small>{pct(progressoAno(o, objs)!)}</small>}</h4><Somas o={o} p={p} /><Filas fs={fs.filter((f) => f.dono === o.id)} p={p} /></section>)}
          {soltos.length > 0 && <section aria-label="Sem objetivo do ano"><h4>Sem objetivo do ano</h4><Filas fs={soltos} p={p} /></section>}
        </>}
      </div>
    </div>
  );
}
