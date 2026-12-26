/* Análise: só o mês em andamento (como veio, aonde chega se continuar assim). Comparar meses fechados é da Revisão. */
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Botao, Icone } from '@geg-labs/react';
import { IcArea, Op, Painel } from '../controles';
import { contam, janelaMes, progressoObjetivo } from './ritmo';
import { DIAS, HOJE } from '../visoes';
import type { Item, Obj } from './dados';
import { curva, curvaCom, media, pct, seguindo } from './contas';
import {
  colunasDoMes,
  daqui,
  diasDe,
  dividir,
  faltas,
  Grade,
  sugerirMes,
  textoFaltas,
  type Plano,
} from './agenda';
import { situacao } from './lista';
import { areaDe, Gat, Par, Trilho, useTom } from './pecas';

export function Grafico({
  objs,
  celular,
  nome,
  cen,
}: {
  objs: Obj[];
  celular: boolean;
  nome: string;
  /** Curva do cenário, para comparar. */ cen?: number[];
}) {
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
  const h = celular ? 150 : 190,
    e = 42,
    d = celular ? 46 : 158,
    t = 12,
    b = 22;
  const x = (n: number) => e + ((n - 1) / (dias - 1)) * (w - e - d);
  const y = (v: number) => t + (1 - v) * (h - t - b);
  const linha = (de: number, ate: number) =>
    ys
      .slice(de - 1, ate)
      .map((v, k) => `${k ? 'L' : 'M'}${x(de + k).toFixed(1)} ${y(v).toFixed(1)}`)
      .join('');
  const outra = cen
    ?.slice(dia - 1)
    .map((v, k) => `${k ? 'L' : 'M'}${x(dia + k).toFixed(1)} ${y(v).toFixed(1)}`)
    .join('');
  const alto = cen?.[dias - 1] ?? 0;
  const fim = ys[dias - 1]!,
    difere = !!cen && Math.abs(alto - fim) > 0.005,
    hoje = ys[dia - 1]!;
  // Os nomes ficam na margem, cada um na altura da sua linha, e se afastam quando as linhas terminam juntas.
  const pontas = [
    ...(celular ? [] : [{ nome: 'ideal', n: '', v: 1, forte: false }]),
    ...(difere
      ? [
          { nome: 'com a agenda', n: pct(alto), v: alto, forte: true },
          { nome: 'sem mudar', n: pct(fim), v: fim, forte: false },
        ]
      : [{ nome: 'no fim do mês', n: pct(fim), v: fim, forte: true }]),
  ]
    .sort((a, b) => b.v - a.v)
    .map((p) => ({ ...p, em: y(p.v) }));
  for (let k = 1; k < pontas.length; k++)
    pontas[k]!.em = Math.max(pontas[k]!.em, pontas[k - 1]!.em + 17);
  const sobra = (pontas.at(-1)?.em ?? 0) - (h - b);
  if (sobra > 0)
    pontas.forEach((p) => {
      p.em -= sobra;
    });
  const mover = (n: number) => setEm(Math.min(dias, Math.max(1, n)));
  const semana = (n: number) => DIAS[new Date(HOJE.getFullYear(), HOJE.getMonth(), n).getDay()];
  return (
    <div className="mn-graf" ref={caixa}>
      <svg
        width={w}
        height={h}
        tabIndex={0}
        role="img"
        aria-label={`${nome}: ${pct(hoje)} hoje, previsão de ${pct(fim)} no dia ${dias}`}
        onPointerMove={(ev) => {
          const r = ev.currentTarget.getBoundingClientRect();
          mover(1 + Math.round(((ev.clientX - r.left - e) / (w - e - d)) * (dias - 1)));
        }}
        onPointerLeave={() => setEm(null)}
        onBlur={() => setEm(null)}
        onKeyDown={(ev) => {
          const k = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
          if (k) {
            ev.preventDefault();
            mover((em ?? dia) + k);
          }
        }}
      >
        {[0, 0.5, 1].map((v) => (
          <g key={v}>
            <line x1={e} x2={w - d} y1={y(v)} y2={y(v)} className="mn-grade" />
            <text x={e - 8} y={y(v) + 4} textAnchor="end">
              {pct(v)}
            </text>
          </g>
        ))}
        {[1, 8, 24, dias]
          .filter((n) => Math.abs(x(n) - x(dia)) > 32)
          .concat(dia)
          .map((n) => (
            <text
              key={n}
              x={x(n)}
              y={h - 5}
              textAnchor={n === 1 ? 'start' : n === dias ? 'end' : 'middle'}
              data-forte={n === dia ? '' : undefined}
            >
              {n === dia ? 'hoje' : n}
            </text>
          ))}
        <line x1={x(1)} y1={y(1 / dias)} x2={x(dias)} y2={y(1)} className="mn-ideal" />
        <path d={`${linha(1, dia)}L${x(dia)} ${y(0)}L${x(1)} ${y(0)}Z`} className="mn-sob" />
        <path d={linha(dia, dias)} className="mn-prev" />
        {difere && <path d={outra} className="mn-cen" />}
        <path d={linha(1, dia)} className="mn-real" />
        {em == null && (
          <>
            <circle cx={x(dia)} cy={y(hoje)} r="4.500" className="mn-pto" />
            {/* embaixo do ponto; perto do eixo, sobe; perto da margem dos nomes, vai para a esquerda */}
            <text
              x={x(dia) + (x(dias) - x(dia) < 34 ? -9 : 9)}
              y={y(hoje) + (y(hoje) + 17 > h - b - 2 ? -10 : 17)}
              textAnchor={x(dias) - x(dia) < 34 ? 'end' : 'start'}
              data-forte=""
            >
              {pct(hoje)}
            </text>
          </>
        )}
        {pontas.map((p) => (
          <g key={p.nome}>
            <text x={w - d + 10} y={p.em + 4} data-forte={p.forte ? '' : undefined}>
              {p.n}
              {!celular && ` ${p.nome}`}
            </text>
          </g>
        ))}
        {em != null && (
          <>
            <line x1={x(em)} x2={x(em)} y1={t} y2={h - b} className="mn-mira" />
            <circle cx={x(em)} cy={y(ys[em - 1]!)} r="4.500" className="mn-pto" />
          </>
        )}
      </svg>
      {celular && (
        <p className="mn-legc" aria-hidden="true">
          {difere && <span data-l="cen">com a agenda</span>}
          <span data-l="prev">{difere ? 'sem mudar' : 'se nada mudar'}</span>
          <span data-l="ideal">ideal</span>
        </p>
      )}
      {em != null && (
        <div
          className="mn-balao"
          style={{ left: x(em), translate: em > dias / 2 ? 'calc(-100% - 12px)' : '12px' }}
        >
          <b>
            {semana(em)}, {em}
          </b>
          <span>
            {em > dia ? 'sem mudar' : 'feito'} <b>{pct(ys[em - 1]!)}</b>
          </span>
          {cen && em > dia && (
            <span>
              com a agenda <b>{pct(cen[em - 1]!)}</b>
            </span>
          )}
          <span>
            ideal <b>{pct(em / dias)}</b>
          </span>
        </div>
      )}
    </div>
  );
}
const dicaFim = (v: number, c: number) => (
  <>
    <Par a="Hoje" b={pct(v)} tom="feito" />
    <Par a="No fim do mês" b={pct(c)} tom="ate" />
  </>
);
/* ------------------------------------------------------------------ agenda e previsão */
const PRONTOS: [string, (o: Obj, n: number) => boolean][] = [
  ['Para os abaixo do ideal', (o) => situacao(o) === 'abaixo'],
  ['Para todos', () => true],
  ['Para os 3 primeiros', (_, n) => n < 3],
  ['Limpar a agenda', () => false],
];
const limpo = (p: Plano) =>
  JSON.stringify(
    Object.entries(p)
      .filter(([, ds]) => Object.keys(ds).length)
      .sort(([a], [b]) => a.localeCompare(b)),
  );
export function Analise({
  objs,
  celular,
  barra,
  plano,
  agendar,
}: {
  objs: Obj[];
  celular: boolean;
  /** Onde ficam os botões, no cabeçalho. */ barra: HTMLElement | null;
  plano: Plano | null;
  agendar: (p: Plano) => void;
}) {
  const tom = useTom(),
    { dias } = janelaMes(),
    colunas = colunasDoMes();
  const salvo = daqui(plano ?? {});
  /** O rascunho da agenda: cada toque muda o gráfico; só vale depois de salvar. */
  const [rasc, setRasc] = useState<Plano>(salvo);
  const [foco, setFoco] = useState<string | null>(null);
  const o = objs.find((x) => x.id === foco);
  const linhasDe = (x: Obj) =>
    x.itens
      .map((i) => ({ o: x, i, total: Math.round((i.compromisso - i.feito) * 100) / 100 }))
      .filter((l) => l.total > 0);
  const linhas = objs.flatMap(linhasDe);
  /** Com dias marcados, vale a agenda; sem, o item segue no passo de hoje. */
  const quanto = (_: Obj, i: Item, d: number) => {
    const ds = diasDe(rasc, i.id);
    return ds.length
      ? i.feito + ds.filter((k) => k <= d).reduce((s, k) => s + rasc[i.id]![k]!, 0)
      : seguindo(i, d);
  };
  const igual = (i: Item) => JSON.stringify(rasc[i.id] ?? {}) === JSON.stringify(salvo[i.id] ?? {});
  const devendo = plano
    ? linhas
        .map((l) => ({ l, ds: igual(l.i) ? faltas(l.i, plano) : [] }))
        .filter((x) => x.ds.length)
    : [];
  /** Ex.: Treinos nos dias 11 e 15, Correr no dia 15 → faltaram 3 dias. */
  const atras = devendo.reduce((t, x) => t + x.ds.length, 0);
  /** Leva os dias que faltaram aos mais vazios que restam e redivide a quantidade. */
  const remarcar = () => {
    const p = { ...rasc };
    for (const { l, ds: fs } of devendo) {
      const carga = (k: number) => linhas.filter((x) => p[x.i.id]?.[k] != null).length,
        ds = diasDe(p, l.i.id);
      for (let k = 0; k < fs.length; k++) {
        const livre = colunas
          .filter((c) => !ds.includes(c.k))
          .sort((a, b) => carga(a.k) - carga(b.k))[0];
        if (livre) ds.push(livre.k);
      }
      p[l.i.id] = dividir(
        l.i,
        l.total,
        ds.sort((a, b) => a - b),
      );
    }
    setRasc(p);
  };
  // Item que não mudou guarda os dias que passaram; mudar os dias zera as faltas.
  const confirmar = () =>
    agendar(
      Object.fromEntries(
        objs
          .flatMap((x) => x.itens)
          .map((i) => [i.id, plano?.[i.id] && igual(i) ? plano[i.id]! : (rasc[i.id] ?? {})]),
      ),
    );
  const previsao = (x: Obj) => {
    const v = progressoObjetivo(x),
      c = media(contam(x.itens).map((i) => Math.min(1, quanto(x, i, dias) / i.compromisso)));
    return (
      <>
        <Trilho
          v={v}
          ate={c}
          rotulo={`${x.titulo}: ${pct(v)} hoje, ${pct(c)} no fim do mês`}
          dica={dicaFim(v, c)}
        />
        <span className="ag-qt">
          <b>{pct(c)}</b>
        </span>
      </>
    );
  };
  return (
    <>
      {barra &&
        limpo(rasc) !== limpo(salvo) &&
        createPortal(
          <>
            <button type="button" className="in-txt" onClick={() => setRasc(salvo)}>
              Descartar
            </button>
            <Botao tamanho="pequeno" aoPressionar={confirmar}>
              Salvar agenda
            </Botao>
          </>,
          barra,
        )}
      <div className="ag-topo">
        {colunas.length > 0 && (
          <Painel
            rotulo="Sugerir dias"
            titulo="Sugerir dias"
            largura={230}
            alinhar="esquerda"
            folha={celular}
            gatilho={
              <Gat className="ag-sug">
                Sugerir dias
                <Icone nome="chevd" tamanho={13} />
              </Gat>
            }
          >
            {(fechar) =>
              PRONTOS.map(([nome, f]) => {
                const p = sugerirMes(objs.filter(f).flatMap(linhasDe), colunas),
                  limpar = nome === 'Limpar a agenda';
                return (
                  <Op
                    key={nome}
                    rotulo={nome}
                    radio
                    marcado={!limpar && limpo(p) === limpo(rasc)}
                    aoPressionar={() => {
                      setRasc(p);
                      fechar();
                    }}
                  />
                );
              })
            }
          </Painel>
        )}
        {colunas.length > 0 && atras > 0 && (
          <p
            className="ag-aviso"
            role="status"
            title={devendo.map(({ l, ds }) => `${l.i.titulo} ${textoFaltas(ds)}`).join(' · ')}
          >
            <i />
            <span>{atras === 1 ? 'Faltou 1 dia' : `Faltaram ${atras} dias`}</span>
            <button type="button" className="in-txt" onClick={remarcar}>
              Remarcar
            </button>
          </p>
        )}
      </div>
      <div className="mn-fixo" style={o && tom(o)}>
        <div className="mn-gcab">
          <h3>
            {o ? (
              <>
                <IcArea a={areaDe(o)} tam={16} />
                {o.titulo}
              </>
            ) : (
              'Todos os objetivos'
            )}
          </h3>
          {o && (
            <button type="button" className="in-txt" onClick={() => setFoco(null)}>
              Ver todos
            </button>
          )}
        </div>
        <Grafico
          objs={o ? [o] : objs}
          celular={celular}
          nome={o?.titulo ?? 'Todos os objetivos'}
          cen={curvaCom(o ? [o] : objs, quanto)}
        />
      </div>
      {colunas.length > 0 && (
        <Grade
          objs={objs}
          linhas={linhas}
          colunas={colunas}
          plano={rasc}
          mudar={setRasc}
          celular={celular}
          foco={foco}
          focar={setFoco}
          previsao={previsao}
        />
      )}
    </>
  );
}
