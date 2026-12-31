/* Revisão, rodada 3: compara meses, áreas e hábitos entre si. O que é de um hábito ou de um dia só fica na página dele. */
import { LinhaTopo, Topo } from '../topo';
import type { ObjetivoDaTarefa } from '../ao-lado';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Abas, Icone } from '@geg-labs/react';
import { IcArea } from '../controles';
import { AREAS } from '../dados';
import { IconeDeArea, type NomeIconeArea } from '../icones';
import { DIAS, HOJE } from '../visoes';
import { media, pct } from './contas';
import { metaDia, noDiaD } from './dados';
import {
  Explorar,
  janelas,
  L_AREAS,
  linhasHab,
  M_TAREFAS,
  medidoresArea,
  medidoresHab,
  PRINCIPAL,
  serieDe,
  type Medidor,
  type Per,
  type Ver,
  mesesDoAno,
} from './explorar';
import { habitosDe, type Dados, type Hab } from './habitos';
import { ANTES, diasDoMes, FONTE, MESES, mesMin, noMes, nomeMes } from './historico';
import { Impacto } from './impacto';
import { insights, type AbaRevisao, type Dica } from './insights';
import { Fio, Linhas } from './linhas';
import { Legenda, Numero } from './numero';
import { objetivosDe, Trajetorias } from './objetivos-resumo';
import type { Destino } from '../app-shell';
import { anual, janelasDeAno } from './anos';
import { DentroDaArea, ListaAreas, TopoArea } from './areas';
import { rotuloAba, Trilho, useTom, type IconeAba } from './pecas';
import type { Ordenar } from './pecas';
import { TituloPeriodo, TopoPeriodo, type Alcance } from './periodo';
import { Adiadas, Fluxo, PassamDeMes, PlanoDoDia } from './planejar';
import { Semana } from './semana';
import './revisao.css';

export type { AbaRevisao };
export interface Rev {
  aba: AbaRevisao;
  mes: number;
  per: Per;
  /** A tela toda por ano, e o ano visto: 0 é o atual. */ anual: boolean;
  ano: number;
  /** Medida e filtro de cada aba. */ ver: Partial<Record<AbaRevisao, Ver>>;
}
export const REV: Rev = { aba: 'geral', mes: 0, per: 'mes', anual: false, ano: 0, ver: {} };
const ABAS: [AbaRevisao, string, IconeAba][] = [
  ['geral', 'Geral', 'partes'],
  ['objetivos', 'Objetivos', 'alvo'],
  ['tarefas', 'Tarefas', 'check'],
  ['habitos', 'Hábitos', 'refresh'],
  ['areas', 'Áreas', 'folder'],
];
export interface Ligar {
  dados: Dados;
  rev: Rev;
  mudar: (r: Partial<Rev>) => void;
  /** Abre uma parte, já com a medida e o filtro. */ abrir: (aba: AbaRevisao, ver?: Ver) => void;
  /** Vai a outra tela. */ ir: (d: Destino) => void;
  /** Objetivos abre já decidindo o mês seguinte: veio do Início. */ decidir?: {
    ja: boolean;
    abriu: () => void;
  };
  /** Objetivos abre neste, que veio de uma tarefa. */ ver?: {
    objetivo?: ObjetivoDaTarefa;
    viu: () => void;
  };
  /** Como os objetivos do ano e do mês são ordenados. */ ordem?: Record<'ano' | 'mes', Ordenar>;
  /** A Revisão abriu: traz o que mudou no servidor. */ chegou?: () => void;
}

/** Em cada dia da semana, a parte dos hábitos cumprida. Pulado e hábito que não existia ficam fora.
Ex.: 5 hábitos em 3 segundas, 9 feitos e 1 pulado → 9 de 14 → 64%. */
function porDiaDaSemana(habs: Hab[], mes: number) {
  const { dia } = diasDoMes(mes),
    feito = Array<number>(7).fill(0),
    total = Array<number>(7).fill(0);
  for (const { i } of habs) {
    const x = noMes(i, mes);
    if (!x) continue;
    for (let d = x.desde ?? 1; d <= dia; d++) {
      const w = new Date(HOJE.getFullYear(), HOJE.getMonth() + mes, d).getDay();
      if (x.pulos?.includes(d)) continue;
      total[w]!++;
      if (noDiaD(x, d) >= metaDia(x)) feito[w]!++;
    }
  }
  return feito.map((f, w) => (total[w] ? f / total[w]! : 0));
}

const PRIMEIROS = 4;
function Insights({
  ds: todos,
  abrir,
  ir,
  aqui,
}: {
  ds: Dica[];
  abrir: Ligar['abrir'];
  ir: Ligar['ir'];
  /** Aba onde a lista está. */ aqui: AbaRevisao;
}) {
  const tom = useTom(),
    [tudo, setTudo] = useState(false),
    ds = tudo ? todos : todos.slice(0, PRIMEIROS);
  if (!ds.length) return null;
  return (
    <section className="is" aria-label="Insights">
      <h3>Insights</h3>
      <ul>
        {ds.map((d) => {
          const a = d.area && AREAS.find((x) => x.id === d.area),
            dentro = (
              <>
                <span className="is-ic">
                  {d.icone ? (
                    <IconeDeArea nome={d.icone as NomeIconeArea} tamanho={17} estilo="contorno" />
                  ) : a ? (
                    <IcArea a={a} tam={17} />
                  ) : null}
                </span>
                <span>
                  <b>{d.titulo}</b>
                  <small>{d.detalhe}</small>
                </span>
              </>
            );
          return (
            <li key={d.id} style={d.area ? tom({ area: d.area }) : undefined}>
              {d.tela || d.met || d.de !== aqui ? (
                <button
                  type="button"
                  onClick={() =>
                    d.tela
                      ? ir(d.tela)
                      : abrir(d.de, d.met ? { met: d.met, sel: d.sel } : undefined)
                  }
                >
                  {dentro}
                  <Icone nome="chev" tamanho={14} />
                </button>
              ) : (
                <p>{dentro}</p>
              )}
            </li>
          );
        })}
      </ul>
      {todos.length > PRIMEIROS && (
        <button type="button" className="is-mais" onClick={() => setTudo(!tudo)}>
          {tudo ? 'Mostrar menos' : `Mais ${todos.length - PRIMEIROS}`}
        </button>
      )}
    </section>
  );
}

/** O conteúdo de uma aba. */
function Parte({
  aba,
  larg,
  dados,
  rev,
  mudar,
  abrir,
  ir,
}: Ligar & { aba: AbaRevisao; larg: 'celular' | 'desktop' }) {
  const tom = useTom(),
    { mes, per } = rev,
    { objs, soltos } = dados;
  const setMes = (m: number) => mudar({ mes: m });
  const habs = useMemo(() => habitosDe({ objs, soltos }), [objs, soltos]),
    ds = useMemo(() => insights(habs, objs, mes), [habs, objs, mes]);
  const mHab = useMemo(() => medidoresHab(habs), [habs]),
    mArea = useMemo(() => medidoresArea(habs, objs), [habs, objs]),
    lHab = useMemo(() => linhasHab(habs), [habs]),
    lArea = useMemo(L_AREAS, []);
  const os = [...objetivosDe(objs, mes)].sort((a, b) => b.v - a.v),
    js = useMemo(() => janelas('mes', 0), []),
    foco = mes + MESES;
  const ver = rev.ver[aba] ?? {},
    mudarVer = ({ per: p, ...v }: Ver & { per?: Per }) =>
      mudar({ ...(p && { per: p }), ver: { ...rev.ver, [aba]: { ...ver, ...v } } });
  const xs = js.map((j) => ({ rot: j.rot, nome: j.nome, ir: () => setMes(j.mes) }));
  const titulo = (nome: string, para: AbaRevisao, v?: Ver) => (
    <h3>
      <button type="button" className="rv-ir" onClick={() => abrir(para, v)}>
        {nome}
        <Icone nome="chev" tamanho={14} />
      </button>
    </h3>
  );
  const numero = (m: Medidor, grafico: ReactNode) => {
    const v = m.valor([], js[foco]!),
      a = mes > -MESES && mes ? m.valor([], js[foco - 1]!) : null,
      d =
        v == null || a == null
          ? null
          : m.max
            ? Math.round(v * 100) - Math.round(a * 100)
            : Math.round(v) - Math.round(a),
      quando = !mes
        ? 'até hoje'
        : d == null
          ? ''
          : `${d === 0 ? 'igual a' : `${d > 0 ? '+' : '−'}${Math.abs(d)} contra`} ${mesMin(mes - 1)}`;
    return (
      <>
        <Numero valor={v == null ? '–' : m.texto(v)}>{m.curto}</Numero>
        <Legenda>{[m.frase, quando].filter(Boolean).join(' · ')}</Legenda>
        {grafico}
      </>
    );
  };
  const linha = (m: Medidor, nome: string) => (
    <Linhas
      series={[serieDe(m, js, [], nome, PRINCIPAL)]}
      xs={xs}
      foco={foco}
      texto={m.texto}
      max={m.max}
      rotulo={`${nome} por mês`}
    />
  );
  const resumo = (r: boolean) => os.length > 0 && <Trajetorias os={os} mes={mes} resumo={r} />;
  const cumpridos = !os.length ? (
    <p className="ao-vazio">Nenhum objetivo em {mesMin(mes)}.</p>
  ) : (
    <>
      <Numero valor={`${os.filter((o) => o.v >= 1).length} de ${os.length}`}>cumpridos</Numero>
      <Legenda>Progresso médio: {pct(media(os.map((o) => o.v)))}</Legenda>
    </>
  );
  const mCumpridos: Medidor = {
    ...mArea.find((m) => m.id === 'objetivos')!,
    id: 'cumpridos',
    nome: 'Cumpridos',
    frase: 'Objetivos em 100%',
    curto: 'dos objetivos cumpridos',
    soma: false,
    valor: (ids, j) => {
      const xs = [...new Set(j.dias.map(([m]) => m))]
        .flatMap((m) => objetivosDe(objs, m))
        .filter((o) => !ids.length || ids.includes(o.area));
      return xs.length ? xs.filter((o) => o.v >= 1).length / xs.length : null;
    },
  };
  const mObj = mArea.find((m) => m.id === 'objetivos')!,
    horas = mArea[0]!;
  const so = ds.filter((d) => d.de === aba);
  const explorar = (medidores: Medidor[], linhas: typeof lHab, todos: string) => (
    <Explorar
      medidores={medidores}
      linhas={linhas}
      todos={todos}
      mes={mes}
      per={per}
      ver={ver}
      mudar={mudarVer}
      ir={setMes}
    />
  );
  const emAnos = rev.anual;
  // Em Áreas, uma área escolhida abre os detalhes dela; sem escolha, a lista.
  /** Com um ano só, o gráfico por ano seria um ponto solto: mostra os meses dele. */
  const umAno = ANTES === 0 ? { ano: mesesDoAno() } : { anual: true };
  const area = aba === 'areas' ? lArea.find((l) => l.id === ver.sel?.[0]) : undefined;
  const listaAreas = () => {
    const as = janelasDeAno(),
      ids = lArea.map((l) => l.id);
    return (
      <ListaAreas
        medidores={emAnos ? mArea.map((m) => anual(m, ids)) : mArea}
        j={emAnos ? as[as.length - 1 + rev.ano]! : js[foco]!}
        abrir={(id) => mudarVer({ sel: [id] })}
      />
    );
  };
  const umaArea = (l: (typeof lArea)[number]) => (
    <>
      <TopoArea id={l.id} voltar={() => mudarVer({ sel: [] })} />
      <Explorar
        {...(emAnos ? umAno : {})}
        anoVisto={rev.ano}
        medidores={mArea}
        linhas={[l]}
        todos={l.nome}
        mes={emAnos ? 0 : mes}
        per={per}
        ver={ver}
        mudar={mudarVer}
        ir={emAnos ? () => {} : setMes}
        lado={
          emAnos ? null : (
            <DentroDaArea
              id={l.id}
              objs={objs}
              habs={habs}
              mes={mes}
              j={js[foco]!}
              cumprido={mHab[0]!}
              dias={mHab[1]!}
            />
          )
        }
      />
    </>
  );
  const explorarAnos = (medidores: Medidor[], linhas: typeof lHab, todos: string) => (
    <Explorar
      {...umAno}
      anoVisto={rev.ano}
      medidores={medidores}
      linhas={linhas}
      todos={todos}
      mes={0}
      per={per}
      ver={ver}
      mudar={mudarVer}
      ir={() => {}}
    />
  );
  const porAno = (nome: string, para: AbaRevisao, m: Medidor, ids: string[], v?: Ver) => {
    const am = anual(m, ids),
      as = janelasDeAno(),
      k = as.length - 1 + rev.ano,
      x = am.valor([], as[k]!),
      y = k ? am.valor([], as[k - 1]!) : null,
      d =
        x == null || y == null || !y
          ? null
          : m.max
            ? Math.round((x - y) * 100)
            : Math.round((x / y - 1) * 100),
      quando = [
        d == null
          ? ''
          : `${d === 0 ? 'igual a' : `${d > 0 ? '+' : '−'}${Math.abs(d)}${m.max ? ' pontos' : '%'} contra`} ${as[k - 1]!.rot}`,
        rev.ano ? '' : 'até hoje',
      ]
        .filter(Boolean)
        .join(' · ');
    return (
      <section aria-label={nome}>
        {titulo(nome, para, v)}
        <Numero valor={x == null ? '–' : m.texto(x)}>{m.curto}</Numero>
        <Legenda>{[m.frase, quando].filter(Boolean).join(' · ')}</Legenda>
        <Linhas
          {...(umAno.ano
            ? {
                series: [serieDe(m, umAno.ano, [], nome, PRINCIPAL)],
                xs: umAno.ano.map((j) => ({ rot: j.rot, nome: j.nome })),
                foco: umAno.ano.length - 1,
              }
            : {
                series: [serieDe(am, as, [], nome, PRINCIPAL)],
                xs: as.map((j) => ({
                  rot: j.rot,
                  nome: j.nome,
                  ir: () => mudar({ ano: j.ano! }),
                })),
                foco: k,
              })}
          texto={m.texto}
          max={m.max}
          rotulo={`${nome} por ${umAno.ano ? 'mês' : 'ano'}`}
        />
      </section>
    );
  };
  const corpoAnos = (): ReactNode => {
    const as = lArea.map((l) => l.id),
      hs = lHab.map((l) => l.id);
    if (aba === 'geral')
      return (
        <>
          {porAno('Objetivos', 'objetivos', mCumpridos, as)}
          {porAno('Tarefas concluídas', 'tarefas', M_TAREFAS[0]!, as)}
          {porAno('Hábitos', 'habitos', mHab[0]!, hs)}
          {porAno('Horas em tarefas', 'areas', horas, as, { met: 'horas' })}
        </>
      );
    return aba === 'tarefas'
      ? explorarAnos(M_TAREFAS, lArea, 'Todas as áreas')
      : aba === 'habitos'
        ? explorarAnos(mHab, lHab, 'Todos os hábitos')
        : aba === 'areas'
          ? area
            ? umaArea(area)
            : listaAreas()
          : explorarAnos([mCumpridos, mObj], lArea, 'Todas as áreas');
  };
  const corpo = (): ReactNode => {
    if (emAnos) return corpoAnos();
    if (aba === 'geral')
      return (
        <>
          <Insights
            ds={[
              'alcanca',
              'perto',
              'prazo',
              'adiada',
              'cheio',
              'sobe',
              'longe',
              'lenta',
              'dia',
              'juntos',
              'metade',
              'ganhou',
            ].flatMap((id) => ds.find((d) => d.id === id) ?? [])}
            abrir={abrir}
            ir={ir}
            aqui={aba}
          />
          <section aria-label="Objetivos">
            {titulo('Objetivos', 'objetivos')}
            {cumpridos}
            {resumo(true)}
          </section>
          <section aria-label="Tarefas">
            {titulo('Tarefas concluídas', 'tarefas')}
            {numero(M_TAREFAS[0]!, linha(M_TAREFAS[0]!, 'Tarefas concluídas'))}
          </section>
          <section aria-label="Hábitos">
            {titulo('Hábitos', 'habitos')}
            {numero(mHab[0]!, linha(mHab[0]!, 'Hábitos'))}
          </section>
          <section aria-label="Tempo por área">
            {titulo('Tempo por área', 'areas', { met: 'horas' })}
            {numero(
              horas,

              <ul className="ex-lin rv-areas">
                {AREAS.map((a) => ({ a, vs: js.map((j) => horas.valor([a.id], j)) }))
                  .sort((p, q) => (q.vs[foco] ?? 0) - (p.vs[foco] ?? 0))
                  .map(({ a, vs }) => (
                    <li key={a.id} style={tom({ area: a.id })}>
                      <button
                        type="button"
                        onClick={() => abrir('areas', { met: 'horas', sel: [a.id] })}
                      >
                        <IcArea a={a} tam={16} />
                        <span className="nome">{a.nome}</span>
                        <Fio vs={vs} />
                        <b>{horas.texto(vs[foco] ?? 0)}</b>
                      </button>
                    </li>
                  ))}
              </ul>,
            )}
          </section>
        </>
      );
    if (aba === 'tarefas') {
      const fs = FONTE.feitas().filter((f) => f.mes === mes);
      return (
        <>
          {explorar(M_TAREFAS, lArea, 'Todas as áreas')}
          <Insights ds={so} abrir={abrir} ir={ir} aqui={aba} />
          <section aria-label="Tarefas por dia da semana">
            <h3>
              Por dia da semana<small>tarefas concluídas</small>
            </h3>
            <Semana
              vs={DIAS.map((_, w) => fs.filter((f) => f.dow === w).length)}
              texto={String}
              rotulo="Tarefas concluídas em cada dia da semana"
            />
          </section>
          <Fluxo mes={mes} js={js} foco={foco} ir={setMes} />
          <PlanoDoDia mes={mes} />
          <Adiadas mes={mes} ir={() => ir('tarefas')} />
        </>
      );
    }
    if (aba === 'habitos')
      return (
        <>
          {explorar(mHab, lHab, 'Todos os hábitos')}
          <Insights ds={so} abrir={abrir} ir={ir} aqui={aba} />
          <section aria-label="Hábitos por dia da semana">
            <h3>
              Por dia da semana<small>quanto dos hábitos você fez</small>
            </h3>
            <Semana
              vs={porDiaDaSemana(habs, mes)}
              texto={pct}
              rotulo="Parte dos hábitos cumprida em cada dia da semana"
            />
          </section>
        </>
      );
    if (aba === 'areas')
      return (
        <>
          {area ? umaArea(area) : listaAreas()}
          {area && <Impacto area={area.id} objs={objs} habs={habs} mes={mes} notas={dados.notas} />}
          <Insights
            ds={ds.filter((d) =>
              area ? d.area === area.id : d.area && d.de !== 'habitos' && d.id !== 'longe',
            )}
            abrir={abrir}
            ir={ir}
            aqui={aba}
          />
        </>
      );
    const porArea = AREAS.flatMap((a) => {
      const ys = js
        .slice(0, foco + 1)
        .flatMap((j) => objetivosDe(objs, j.mes).filter((o) => o.area === a.id));
      return ys.length ? [{ a, n: ys.filter((o) => o.v >= 1).length, de: ys.length }] : [];
    }).sort((x, y) => y.n / y.de - x.n / x.de);
    return (
      <>
        <section className="ex" aria-label="Objetivos do mês">
          <h3>{nomeMes(mes)}</h3>
          {cumpridos}
          {resumo(false)}
        </section>
        <Insights ds={so} abrir={abrir} ir={ir} aqui={aba} />
        <section aria-label="Progresso médio">
          <h3>Progresso médio</h3>
          {linha(mObj, 'Progresso médio')}
        </section>
        <PassamDeMes mes={mes} />
        <section aria-label="Cumpridos por área">
          <h3>Cumpridos por área{mes > -MESES && <small>desde {mesMin(-MESES)}</small>}</h3>
          <ul className="rv-lin rv-tempo">
            {porArea.map(({ a, n, de }) => (
              <li key={a.id} style={tom({ area: a.id })}>
                <span>
                  <IcArea a={a} tam={15} />
                  {a.nome}
                </span>
                <Trilho v={n / de} rotulo={`${n} de ${de}`} />
                <span className="rv-v">
                  <b>
                    {n} de {de}
                  </b>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </>
    );
  };
  return (
    <div className="rv" data-larg={larg}>
      <div className="rv-corpo" data-aba={aba} key={aba}>
        {corpo()}
      </div>
    </div>
  );
}

export function Revisao({ larg, ...l }: Ligar & { larg: 'celular' | 'desktop' }) {
  const { rev, mudar } = l,
    { aba } = rev,
    anual = rev.anual,
    celular = larg === 'celular';
  useEffect(() => l.chegou?.(), []);
  const alcance: Alcance = {
    anual,
    mes: rev.mes,
    ano: rev.ano,
    meses: [-MESES, 0],
    anos: [-ANTES, 0],
    irMes: (mes) => mudar({ mes, anual: false }),
    irAno: (ano) => mudar({ ano, anual: true }),
  };
  return (
    <div className="tela in mn hb" data-larg={larg}>
      <div className="tela-princ">
        <Topo
          titulo={
            <>
              <TituloPeriodo nome="Revisão" a={alcance} celular={celular} />
            </>
          }
          lado={
            <>
              <TopoPeriodo a={alcance} celular={celular} />
            </>
          }
        >
          <LinhaTopo>
            <Abas
              rotulo="Partes da revisão"
              valor={aba}
              aoMudar={(v) =>
                mudar({
                  aba: v as AbaRevisao,
                  // A aba Áreas sempre começa pela lista.
                  ver: { ...rev.ver, areas: { ...rev.ver.areas, sel: [] } },
                })
              }
              abas={ABAS.map(([valor, nome, icone]) => ({
                valor,
                rotulo: rotuloAba({ celular, ativa: valor === aba, nome, icone }),
              }))}
            />
          </LinhaTopo>
        </Topo>
        <div
          className="tela-lista in-corpo"
          key={aba === 'areas' ? `areas/${rev.ver.areas?.sel?.[0] ?? ''}` : aba}
        >
          <Parte {...l} aba={aba} larg={larg} />
        </div>
      </div>
    </div>
  );
}
