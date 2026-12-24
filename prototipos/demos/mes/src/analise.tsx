/* Análise: só o mês em andamento (como veio, aonde chega se continuar assim). Comparar meses fechados é da Revisão. */
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Botao, Icone } from '@geg-labs/react';
import { IcArea } from '../../src/tela/controles';
import { Ic } from '../../src/tela/icones';
import { SeletorMenu, type Opcao } from '../../src/tela/status';
import { janelaMes, progressoItem, progressoObjetivo } from '../../src/tela/mes/ritmo';
import { DIAS, HOJE } from '../../src/tela/visoes';
import type { Item, Obj } from './dados';
import { curva, curvaCom, detalhe, media, pct, seguindo, um, type Escolha } from './contas';
import { AgendaMes, atraso, colunasDoMes, daqui, diasDe, dividir, sugerirMes, type FormaAgenda, type Plano } from './agenda';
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
  const h = celular ? 150 : 190, e = 42, d = celular ? 46 : 158, t = 12, b = 22;
  const x = (n: number) => e + ((n - 1) / (dias - 1)) * (w - e - d);
  const y = (v: number) => t + (1 - v) * (h - t - b);
  const linha = (de: number, ate: number) => ys.slice(de - 1, ate).map((v, k) => `${k ? 'L' : 'M'}${x(de + k).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const outra = cen?.slice(dia - 1).map((v, k) => `${k ? 'L' : 'M'}${x(dia + k).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const alto = cen?.[dias - 1] ?? 0;
  const fim = ys[dias - 1]!, difere = !!cen && Math.abs(alto - fim) > 0.005, hoje = ys[dia - 1]!;
  // Os nomes ficam na margem, cada um na altura da sua linha, e se afastam quando as linhas terminam juntas.
  const pontas = [
    ...(celular ? [] : [{ nome: 'ideal', n: '', v: 1, forte: false }]),
    ...(difere ? [{ nome: 'com a agenda', n: pct(alto), v: alto, forte: true }, { nome: 'sem mudar', n: pct(fim), v: fim, forte: false }] : [{ nome: 'no fim do mês', n: pct(fim), v: fim, forte: true }]),
  ].sort((a, b) => b.v - a.v).map((p) => ({ ...p, em: y(p.v) }));
  for (let k = 1; k < pontas.length; k++) pontas[k]!.em = Math.max(pontas[k]!.em, pontas[k - 1]!.em + 17);
  const sobra = (pontas.at(-1)?.em ?? 0) - (h - b);
  if (sobra > 0) pontas.forEach((p) => { p.em -= sobra; });
  const mover = (n: number) => setEm(Math.min(dias, Math.max(1, n)));
  const semana = (n: number) => DIAS[new Date(HOJE.getFullYear(), HOJE.getMonth(), n).getDay()];
  return (
    <div className="mn-graf" ref={caixa}>
      <svg width={w} height={h} tabIndex={0} role="img" aria-label={`${nome}: ${pct(hoje)} hoje, previsão de ${pct(fim)} no dia ${dias}`}
        onPointerMove={(ev) => { const r = ev.currentTarget.getBoundingClientRect(); mover(1 + Math.round(((ev.clientX - r.left - e) / (w - e - d)) * (dias - 1))); }}
        onPointerLeave={() => setEm(null)} onBlur={() => setEm(null)}
        onKeyDown={(ev) => { const k = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0; if (k) { ev.preventDefault(); mover((em ?? dia) + k); } }}>
        {[0, 0.5, 1].map((v) => <g key={v}><line x1={e} x2={w - d} y1={y(v)} y2={y(v)} className="mn-grade" /><text x={e - 8} y={y(v) + 4} textAnchor="end">{pct(v)}</text></g>)}
        {[1, 8, dia, 24, dias].map((n) => <text key={n} x={x(n)} y={h - 5} textAnchor={n === 1 ? 'start' : n === dias ? 'end' : 'middle'} data-forte={n === dia ? '' : undefined}>{n === dia ? 'hoje' : n}</text>)}
        <line x1={x(1)} y1={y(1 / dias)} x2={x(dias)} y2={y(1)} className="mn-ideal" />
        <path d={`${linha(1, dia)}L${x(dia)} ${y(0)}L${x(1)} ${y(0)}Z`} className="mn-sob" />
        <path d={linha(dia, dias)} className="mn-prev" />
        {difere && <path d={outra} className="mn-cen" />}
        <path d={linha(1, dia)} className="mn-real" />
        {em == null && <><circle cx={x(dia)} cy={y(hoje)} r="4.500" className="mn-pto" /><text x={x(dia) + 9} y={y(hoje) + 17} data-forte="">{pct(hoje)}</text></>}
        {pontas.map((p) => <g key={p.nome}><text x={w - d + 10} y={p.em + 4} data-forte={p.forte ? '' : undefined}>{p.n}{!celular && ` ${p.nome}`}</text></g>)}
        {em != null && <><line x1={x(em)} x2={x(em)} y1={t} y2={h - b} className="mn-mira" /><circle cx={x(em)} cy={y(ys[em - 1]!)} r="4.500" className="mn-pto" /></>}
      </svg>
      {celular && <p className="mn-legc" aria-hidden="true">{difere && <span data-l="cen">com a agenda</span>}<span data-l="prev">{difere ? 'sem mudar' : 'se nada mudar'}</span><span data-l="ideal">ideal</span></p>}
      {em != null && (
        <div className="mn-balao" style={{ left: x(em), translate: em > dias / 2 ? 'calc(-100% - 12px)' : '12px' }}>
          <b>{semana(em)}, {em}</b>
          <span>{em > dia ? 'sem mudar' : 'feito'} <b>{pct(ys[em - 1]!)}</b></span>
          {cen && em > dia && <span>com a agenda <b>{pct(cen[em - 1]!)}</b></span>}
          <span>ideal <b>{pct(em / dias)}</b></span>
        </div>
      )}
    </div>
  );
}
const dicaFim = (v: number, c: number) => <><Par a="Hoje" b={pct(v)} tom="feito" /><Par a="No fim do mês" b={pct(c)} tom="ate" /></>;
function ItemAnalise({ i, fim }: { i: Item; fim: number }) {
  const v = progressoItem(i), a = detalhe(i), conclui = i.tipo === 'tarefa';
  const f = Math.min(1, fim / i.compromisso);
  const linha = conclui ? conta(i) : v >= 1 ? 'cumprido' : [`${um(i.feito)} de ${um(i.compromisso)} ${i.unidade}`, a.cabe ? `${um(a.semana)} por semana para cumprir` : 'não cabe mais no mês'].join(' · ');
  return (
    <li className="mn-item">
      <Marca i={i} />
      <span className="mn-it-nome"><span>{i.titulo}</span>{linha && <small><span>{linha}</span></small>}</span>
      {!conclui || i.subs ? <Trilho v={v} ate={f} rotulo={conta(i)} dica={dicaFim(v, f)} /> : <span />}
      <span className="mn-ip" data-txt={conclui && !i.subs ? '' : undefined}>{conclui && !i.subs ? (v ? 'feita' : 'a fazer') : pct(f)}</span>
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
const PRONTOS: [string, (o: Obj, n: number) => Escolha][] = [
  ['Só os abaixo do ideal', (o) => (situacao(o) === 'abaixo' ? 'cumprir' : 'manter')],
  ['Cumprir tudo', () => 'cumprir'],
  ['Focar nos 3 primeiros', (_, n) => (n < 3 ? 'cumprir' : 'pausar')],
];
export function Analise({ objs, celular, forma, barra, plano, agendar }: { objs: Obj[]; celular: boolean; forma: FormaAgenda; /** Onde ficam os botões, no cabeçalho. */ barra: HTMLElement | null; plano: Plano | null; agendar: (p: Plano) => void }) {
  const tom = useTom(), { dia, dias } = janelaMes(), colunas = colunasDoMes();
  const salvo = daqui(plano ?? {});
  /** O rascunho da agenda: cada toque muda o gráfico; só vale depois de "Agendar". */
  const [rasc, setRasc] = useState<Plano>(salvo);
  const comDias = (p: Plano, x: Obj) => x.itens.some((i) => diasDe(p, i.id).length > 0);
  const inicial = () => Object.fromEntries(objs.map((x) => [x.id, comDias(salvo, x) ? 'cumprir' : 'manter'])) as Record<string, Escolha>;
  const [mapa, setMapa] = useState(inicial);
  const [qual, setQual] = useState<string | null>(null);
  const o = objs.find((x) => x.id === qual);
  const linhasDe = (x: Obj) => x.itens.map((i) => ({ o: x, i, total: Math.round((i.compromisso - i.feito) * 100) / 100 })).filter((l) => l.total > 0);
  const linhas = objs.filter((x) => mapa[x.id] !== 'pausar').flatMap(linhasDe);
  /** Cumprir preenche a agenda do objetivo; seguir e parar a esvaziam. Quem já cumpria fica como está. */
  const escolher = (m: Record<string, Escolha>, refaz: boolean) => {
    const faz = objs.filter((x) => m[x.id] === 'cumprir' && (refaz || mapa[x.id] !== 'cumprir'));
    setRasc((p) => ({ ...Object.fromEntries(objs.filter((x) => m[x.id] === 'cumprir').flatMap((x) => x.itens.map((i) => [i.id, p[i.id] ?? {}]))), ...sugerirMes(faz.flatMap(linhasDe), colunas) }));
    setMapa(m);
  };
  const quanto = (x: Obj, i: Item, d: number) => {
    const ds = diasDe(rasc, i.id);
    if (ds.length) return i.feito + ds.filter((k) => k <= d).reduce((s, k) => s + rasc[i.id]![k]!, 0);
    return mapa[x.id] === 'pausar' ? i.feito : seguindo(i, d);
  };
  const fimDe = (x: Obj) => media(x.itens.map((i) => Math.min(1, quanto(x, i, dias) / i.compromisso)));
  const limpo = (p: Plano) => JSON.stringify(Object.entries(p).filter(([, ds]) => Object.keys(ds).length).sort(([a], [b]) => a.localeCompare(b)));
  const mudou = limpo(rasc) !== limpo(salvo);
  const devendo = plano ? linhas.map((l) => ({ l, n: JSON.stringify(rasc[l.i.id] ?? {}) === JSON.stringify(salvo[l.i.id] ?? {}) ? atraso(l.i, plano) : 0 })).filter((x) => x.n) : [];
  const perdidos = devendo.reduce((s, x) => s + x.n, 0);
  /** Encaixa os dias perdidos nos mais vazios que restam e redivide a quantidade. */
  const redistribuir = () => {
    const p = { ...rasc };
    for (const { l, n } of devendo) {
      const carga = (k: number) => linhas.filter((x) => p[x.i.id]?.[k] != null).length, ds = diasDe(p, l.i.id);
      for (let k = 0; k < n; k++) { const livre = colunas.filter((c) => !ds.includes(c.k)).sort((a, b) => carga(a.k) - carga(b.k))[0]; if (livre) ds.push(livre.k); }
      p[l.i.id] = dividir(l.i, l.total, ds.sort((a, b) => a - b));
    }
    setRasc(p);
  };
  // Item que não mudou guarda os dias que passaram; mudar os dias zera o atraso.
  const confirmar = () => agendar(Object.fromEntries(objs.flatMap((x) => x.itens).map((i) => [i.id, plano?.[i.id] && JSON.stringify(rasc[i.id] ?? {}) === JSON.stringify(salvo[i.id] ?? {}) ? plano[i.id]! : (rasc[i.id] ?? {})])));
  return (
    <>
      {barra && mudou && createPortal(<><button type="button" className="in-txt" onClick={() => { setRasc(salvo); setMapa(inicial()); }}>Descartar</button><Botao tamanho="pequeno" aoPressionar={confirmar}>Agendar</Botao></>, barra)}
      <div className="mn-fixo" style={o && tom(o)}>
        <div className="mn-gcab">
          <h3>{o ? <><IcArea a={areaDe(o)} tam={16} />{o.titulo}</> : 'Todos os objetivos'}</h3>
          {o && <button type="button" className="in-txt" onClick={() => setQual(null)}>Ver todos</button>}
        </div>
        <Grafico objs={o ? [o] : objs} celular={celular} nome={o?.titulo ?? 'Todos os objetivos'} cen={curvaCom(o ? [o] : objs, quanto)} />
      </div>
      <div className="mn-prontos" role="group" aria-label="Agendas prontas">{PRONTOS.map(([nome, f]) => { const m = Object.fromEntries(objs.map((x, n) => [x.id, f(x, n)])); return <button key={nome} type="button" className="cr-chip" aria-pressed={objs.every((x) => m[x.id] === mapa[x.id])} onClick={() => escolher(m, true)}>{nome}</button>; })}<span className="mn-chave"><i />hoje<i data-ate="" />fim do mês, com a agenda</span></div>
      <ul className="mn-lista" aria-label="Previsão por objetivo">
        {objs.map((x) => {
          const v = progressoObjetivo(x), ab = x.id === qual, c = fimDe(x), e = mapa[x.id] === 'manter' && comDias(rasc, x) ? 'cumprir' : (mapa[x.id] ?? 'manter');
          const abrir = () => setQual(ab ? null : x.id);
          return (
            <li key={x.id} style={tom(x)} data-aberto={ab ? '' : undefined}>
              <div className="mn-ln" onClick={(ev) => !(ev.target as HTMLElement).closest('button, .geg-menu') && abrir()}>
                <button type="button" className="mn-seta" aria-expanded={ab} aria-label={`Previsão de ${x.titulo}`} onClick={abrir}><Chev /></button>
                <IcArea a={areaDe(x)} tam={17} />
                <span className="mn-tit">{x.titulo}</span>
                <Trilho v={v} ate={c} rotulo={`${pct(v)} hoje, ${pct(c)} no fim do mês`} dica={dicaFim(v, c)} />
                <span className="mn-pct mn-de">{v < 1 && <SeletorMenu valor={e} opcoes={ESCOLHAS} rotulo={`Plano de ${x.titulo}`} classe="mn-esc" alinhar="direita" gatilho={<><span data-e={e}>{CURTO[e]}</span><Icone nome="chevd" tamanho={12} /></>} aoMudar={(n) => escolher({ ...mapa, [x.id]: n }, false)} />}<span>{pct(c)}</span></span>
              </div>
              {ab && <div className="mn-dentro"><ul>{x.itens.map((i) => <ItemAnalise key={i.id} i={i} fim={quanto(x, i, dias)} />)}</ul></div>}
            </li>
          );
        })}
      </ul>
      {linhas.length > 0 && (
        <section className="ag" aria-label="Agendar o que falta">
          <header><h3>Agendar o que falta <small>do dia {dia + 1} ao {dias}</small></h3></header>
          {perdidos > 0 && <p className="ag-aviso" role="status"><i />{perdidos === 1 ? '1 dia agendado passou' : `${perdidos} dias agendados passaram`} sem registro<button type="button" className="in-txt" onClick={redistribuir}>Redistribuir</button></p>}
          <AgendaMes key={forma} forma={forma} linhas={linhas} colunas={colunas} plano={rasc} mudar={setRasc} celular={celular} />
        </section>
      )}
    </>
  );
}
