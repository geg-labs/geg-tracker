/* Objetivos. Mensais: Progresso, Análise e Mês seguinte. Anuais: Progresso, Plano e Estatísticas. */
import { Topo } from '../topo';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Abas, Botao } from '@geg-labs/react';
import { AbrirTarefa, useTarefaAoLado } from '../ao-lado';
import { Ic, type NomeIconeApp } from '../icones';
import { janelaMes, progressoObjetivo, type Situacao } from './ritmo';
import { porNoLugar, porPrio, type Obj, type Ordem } from './dados';
import { media, pct } from './contas';
import { LinhaAbas, NOME, Par, rotuloAba, Trilho } from './pecas';
import { TituloPeriodo, TopoPeriodo, type Alcance } from './periodo';
import { DoAno, type Anos } from './anual';
import { ANO, diasDoMes, mesMin, nomeMes } from './historico';
import { PaginaAno, type Vista } from './pagina-ano';
import type { Ligar } from './revisao';
import { Restam } from './criador';
import { Lista, situacao } from './lista';
import type { FormaMedida } from './medida';
import { NovoObjetivo } from './objetivo';
import { Agenda, type Plano } from './agenda';
import type { MudarItem } from './registrar';
import { Analise } from './analise';
import { horaDeDecidir, HoraDeDecidir, NoPlanoDoAno } from './do-plano';
import { Seguinte } from './seguinte';
import './mes.css';

/** Topo de Progresso: uma linha, com o risco de hoje. */
function Resumo({ objs }: { objs: Obj[] }) {
  const { dia, dias } = janelaMes();
  const m = dia / dias,
    v = media(objs.map(progressoObjetivo));
  return (
    <div className="mn-res">
      <div>
        <span>
          <b>{pct(v)}</b> dos objetivos
        </span>
        <span>
          <b>{pct(m)}</b> do mês
        </span>
      </div>
      <Trilho
        v={v}
        esp={m}
        rotulo={`${pct(v)} dos objetivos, ${pct(m)} do mês`}
        dica={
          <>
            <Par a="Média dos objetivos" b={pct(v)} tom="feito" />
            <Par a={`Hoje, dia ${dia} de ${dias}`} b={pct(m)} tom="risco" />
          </>
        }
      />
    </div>
  );
}

/* ------------------------------------------------------------------ a tela */
type Parte = 'progresso' | 'analise' | 'seguinte';
const DO_ANO: [Vista, string, NomeIconeApp][] = [
  ['objetivos', 'Progresso', 'alvo'],
  ['plano', 'Plano', 'cal'],
  ['numeros', 'Estatísticas', 'chart'],
];
const PARTES: [Parte, string, NomeIconeApp][] = [
  ['progresso', 'Progresso', 'alvo'],
  ['analise', 'Análise', 'chart'],
  ['seguinte', 'Mês seguinte', 'seta'],
];
const CHAVE_COMPACTO = 'geg-plano-compacto';
export function MesNovo({
  larg,
  medida,
  ligar,
}: {
  larg: 'celular' | 'desktop';
  medida: FormaMedida;
  ligar: Ligar;
}) {
  const {
    objs,
    setObjs,
    jan,
    setJan,
    anos,
    setAnos,
    plano,
    setPlano,
    planoJan,
    setPlanoJan,
    decidido,
    setDecidido,
  } = ligar.dados;
  const celular = larg === 'celular',
    revisar = () => {
      ligar.mudar({ mes: 0 });
      ligar.abrir('objetivos');
    };
  const [parte, setParte] = useState<Parte>(
    ligar.decidir?.ja || ligar.ver?.objetivo?.mes === 1 ? 'seguinte' : 'progresso',
  );
  const [anual, setAnual] = useState(false),
    [ano, setAno] = useState(0),
    [guardada, setVista] = useState<Vista>('objetivos'),
    [doAno, setDoAno] = useState<string | null>(null);
  const vista: Vista = ano && guardada === 'numeros' ? 'objetivos' : guardada,
    seguinte = !anual && parte === 'seguinte';
  /** Lugar dos botões da Análise, no cabeçalho. */
  const [barra, setBarra] = useState<HTMLElement | null>(null);
  /** Lugar do botão do Plano, na linha das abas. */
  const [doPlano, setDoPlano] = useState<HTMLElement | null>(null);
  /** O Plano só com as bolas; fica lembrado no aparelho. */
  const [compacto, setCompacto] = useState(() => {
    try {
      return localStorage.getItem(CHAVE_COMPACTO) === '1';
    } catch {
      return false;
    }
  });
  const verCompacto = (x: boolean) => {
    setCompacto(x);
    try {
      localStorage.setItem(CHAVE_COMPACTO, x ? '1' : '0');
    } catch {
      /* sem armazenamento: vale só agora */
    }
  };
  const [tudo, setTudo] = useState(false);
  const [so, setSo] = useState<Situacao | null>(null);
  const [decidindo, setDecidindo] = useState(!!ligar.decidir?.ja);
  const abriu = ligar.decidir?.abriu;
  // Só na chegada: voltar a Objetivos depois abre no Progresso.
  useEffect(() => abriu?.(), []);
  /** O objetivo de uma tarefa, pedido no detalhe dela: chega aberto e à vista. */
  const [visto] = useState(ligar.ver?.objetivo?.id);
  const viu = ligar.ver?.viu;
  useEffect(() => {
    viu?.();
    if (visto)
      raiz.current?.querySelector(`[data-obj="${visto}"]`)?.scrollIntoView({ block: 'center' });
  }, []);
  const [novos, setNovos] = useState<Set<string>>(
    () => new Set(ligar.ver?.objetivo ? [ligar.ver.objetivo.id] : []),
  );
  const [aviso, setAviso] = useState<{ txt: string; desfazer: () => void; n: number } | null>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const lado = useTarefaAoLado(raiz, 'Objetivos');
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  useEffect(() => setAncora(raiz.current?.closest<HTMLElement>('.moldura') ?? null), []);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 5000);
    return () => clearTimeout(t);
  }, [aviso]);
  const avisar = (txt: string, desfazer: () => void) =>
    setAviso((a) => ({ txt, desfazer, n: (a?.n ?? 0) + 1 }));
  const item: MudarItem = (oid, iid, f, txt) => {
    if (txt) setAviso((a) => ({ txt, desfazer: () => setObjs(objs), n: (a?.n ?? 0) + 1 }));
    setObjs((xs) =>
      xs.map((o) =>
        o.id === oid ? { ...o, itens: o.itens.map((i) => (i.id === iid ? f(i) : i)) } : o,
      ),
    );
  };
  /** Trocar de parte arruma a lista: ordem por prioridade e sem nada em branco. */
  const arrumar = () => {
    const f = (xs: Obj[]) => porPrio(xs.filter((o) => o.titulo.trim()));
    setObjs(f);
    setJan(f);
    setNovos(new Set());
    setSo(null);
    setAviso(null);
  };
  /** Arrastar numa lista por prioridade passa a lista para a ordem da pessoa. */
  const reordenar = (qual: 'ano' | 'mes', mover: () => void, voltar: () => void) => {
    const o = ligar.ordem?.[qual];
    mover();
    if (o?.modo !== 'prioridade') return;
    o.mudar('manual');
    avisar('Agora na sua ordem', () => {
      voltar();
      o.mudar('prioridade');
    });
  };
  const daVez = ligar.ordem?.[anual ? 'ano' : 'mes'];
  const ordem = daVez && {
    modo: daVez.modo,
    mudar: (m: Ordem) => {
      if (m === 'prioridade') arrumar();
      daVez.mudar(m);
    },
  };
  const ordenavel = anual
    ? vista !== 'numeros' && anos[ano]!.length > 1
    : parte !== 'analise' && (seguinte ? jan : objs).length > 1;
  const criar = (por: typeof setObjs) => (o: Obj) => {
    setSo(null);
    por((x) => [...x, o]);
    setNovos((s) => new Set(s).add(o.id));
  };
  const com = objs.map((o) => ({ o, sit: situacao(o) }));
  const sits = (['abaixo', 'no-ritmo', 'cumprido'] as const)
    .map((s) => ({ s, n: com.filter((x) => x.sit === s).length }))
    .filter((x) => x.n);
  const filtro = so && sits.some((x) => x.s === so) ? so : null;
  /** No app: cria uma tarefa planejada por dia, que aparece no Início e em Tarefas. */
  const agendar = (p: Plano) => {
    const n = Object.values(p).filter((x) => Object.keys(x).length).length;
    setPlano(p);
    setAviso((a) => ({
      txt: `${n} ${n === 1 ? 'item agendado' : 'itens agendados'} até o dia ${janelaMes().dias}`,
      desfazer: () => setPlano(plano),
      n: (a?.n ?? 0) + 1,
    }));
  };
  const rascunhoVivo = seguinte && !decidido;
  /** O mês seguinte só é do outro ano em dezembro. */
  const anoSeguinte = ANO === 11 ? 1 : 0;
  const irMes = (m: number) => {
      arrumar();
      setParte(m ? 'seguinte' : parte === 'seguinte' ? 'progresso' : parte);
      setAnual(false);
    },
    irAno = (a: number) => {
      arrumar();
      setAno(a);
      setAnual(true);
    };
  const alcance: Alcance = {
    anual,
    mes: anual ? ano && anoSeguinte : seguinte ? 1 : 0,
    ano: anual ? ano : seguinte ? anoSeguinte : 0,
    meses: [0, 1],
    anos: [0, 1],
    irMes,
    irAno,
  };
  const rotulo = ([v, nome, icone]: [string, string, NomeIconeApp], ativa: string) =>
    rotuloAba({ celular, ativa: v === ativa, nome, icone, n: v === 'seguinte' ? jan.length : 0 });
  const decidir = seguinte && !decidindo && (
    <span className="ob-acao">
      <button
        type="button"
        className="mn-decidir"
        onClick={() => {
          arrumar();
          setDecidindo(true);
        }}
      >
        {decidido ? 'Rever' : 'Decidir'} {mesMin(1)}
        <Ic nome="seta" tamanho={16} />
      </button>
    </span>
  );
  const diasNovos = seguinte ? diasDoMes(1).dias : janelaMes().dias - janelaMes().dia + 1;
  return (
    <Restam value={diasNovos}>
      <Agenda value={plano ?? {}}>
        <AbrirTarefa value={lado.valor}>
          <div ref={raiz} className="tela in" data-larg={larg}>
            <div className="tela-princ mn" data-larg={larg}>
              <Topo
                titulo={
                  <>
                    {decidindo ? (
                      <h2>Decidir {mesMin(1)}</h2>
                    ) : (
                      <TituloPeriodo nome="Objetivos" a={alcance} celular={celular} />
                    )}
                  </>
                }
                lado={
                  <>
                    {decidindo ? (
                      <button
                        type="button"
                        className="in-txt"
                        onClick={() => {
                          arrumar();
                          setDecidindo(false);
                        }}
                      >
                        Voltar ao rascunho
                      </button>
                    ) : (
                      <>
                        {!celular &&
                          (decidir ||
                            (!anual && parte === 'analise' && (
                              <span ref={setBarra} className="ob-acao mn-barra" />
                            )))}
                        <TopoPeriodo
                          a={alcance}
                          celular={celular}
                          nota={rascunhoVivo ? 'rascunho' : undefined}
                        />
                      </>
                    )}
                  </>
                }
              >
                {decidindo ? null : (
                  <LinhaAbas
                    de="dos objetivos"
                    ir={revisar}
                    celular={celular}
                    compacto={
                      anual && vista === 'plano' && anos[ano]!.length
                        ? { ligado: compacto, mudar: verCompacto }
                        : undefined
                    }
                    ordem={ordenavel ? ordem : undefined}
                    fim={anual && vista === 'plano' ? <span ref={setDoPlano} /> : undefined}
                  >
                    {anual ? (
                      <Abas
                        key="ano"
                        rotulo="Partes do ano"
                        valor={vista}
                        aoMudar={(v) => setVista(v as Vista)}
                        abas={DO_ANO.filter(([v]) => !ano || v !== 'numeros').map((x) => ({
                          valor: x[0],
                          rotulo: rotulo(x, vista),
                        }))}
                      />
                    ) : (
                      <Abas
                        key="mes"
                        rotulo="Partes do mês"
                        valor={parte}
                        aoMudar={(v) => {
                          arrumar();
                          setParte(v as Parte);
                        }}
                        abas={PARTES.map((x) => ({ valor: x[0], rotulo: rotulo(x, parte) }))}
                      />
                    )}
                  </LinhaAbas>
                )}
              </Topo>
              <div
                className="tela-lista in-corpo"
                key={decidindo ? 'dec' : anual ? `ano${vista}` : parte}
              >
                <DoAno
                  value={{
                    ano: seguinte ? anoSeguinte : 0,
                    lista: anos[seguinte ? anoSeguinte : 0],
                    objs,
                    abrir: (x) => {
                      arrumar();
                      setAno(seguinte ? anoSeguinte : 0);
                      setVista('objetivos');
                      setDoAno(x);
                      setAnual(true);
                    },
                  }}
                >
                  {celular && decidir && <div className="ob-decidir">{decidir}</div>}
                  {!anual && parte === 'progresso' && (
                    <>
                      {horaDeDecidir(ligar.dados) && (
                        <HoraDeDecidir
                          aoPressionar={() => {
                            arrumar();
                            setParte('seguinte');
                            setDecidindo(true);
                          }}
                        />
                      )}
                      <NoPlanoDoAno d={0} dados={ligar.dados} celular={celular} avisar={avisar} />
                      {objs.length > 0 && (
                        <div className="mn-topo">
                          <Resumo objs={objs} />
                          <div
                            className="mn-filtros"
                            role="group"
                            aria-label="Filtrar por situação"
                          >
                            <button
                              type="button"
                              className="mn-tudo"
                              aria-pressed={tudo}
                              onClick={() => setTudo(!tudo)}
                            >
                              {tudo ? 'Fechar todos' : 'Abrir todos'}
                            </button>
                            {sits.map(({ s, n }) => (
                              <button
                                key={s}
                                type="button"
                                aria-pressed={filtro === s}
                                onClick={() => setSo(filtro === s ? null : s)}
                              >
                                <i className="mn-ponto" data-sit={s} />
                                {celular && s === 'abaixo' ? 'Abaixo' : NOME[s]} <small>{n}</small>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      <Lista
                        key={`v${tudo}`}
                        tudo={tudo}
                        mover={(x, y) =>
                          reordenar(
                            'mes',
                            () => setObjs(() => porNoLugar(objs, x, y)),
                            () => setObjs(objs),
                          )
                        }
                        item={item}
                        rotulo={`Objetivos de ${mesMin(0)}`}
                        modo="ver"
                        avisar={(txt) => avisar(txt, () => setObjs(objs))}
                        objs={com.filter((x) => !filtro || x.sit === filtro).map((x) => x.o)}
                        por={setObjs}
                        forma={medida}
                        celular={celular}
                        novos={novos}
                      />
                      {!objs.length && (
                        <p className="ao-vazio">Nenhum objetivo em {mesMin(0)} ainda.</p>
                      )}
                      <NovoObjetivo forma={medida} criar={criar(setObjs)} celular={celular} />
                    </>
                  )}
                  {anual && (
                    <PaginaAno
                      key={ano}
                      vista={vista}
                      aberto={doAno}
                      setAberto={setDoAno}
                      ano={ano}
                      objs={objs}
                      soltos={ligar.dados.soltos}
                      anos={anos}
                      setAnos={setAnos}
                      mover={(x, y) =>
                        reordenar(
                          'ano',
                          () =>
                            setAnos(
                              (v) =>
                                v.map((xs, k) =>
                                  k === ano ? porNoLugar(anos[k]!, x, y) : xs,
                                ) as Anos,
                            ),
                          () => setAnos(anos),
                        )
                      }
                      celular={celular}
                      larg={larg}
                      verMes={() => {
                        setAnual(false);
                        setParte('progresso');
                      }}
                      avisar={avisar}
                      esqueletos={ligar.dados.esqueletos}
                      setEsqueletos={ligar.dados.setEsqueletos}
                      topo={doPlano}
                      compacto={compacto}
                      verCompacto={verCompacto}
                      emJaneiro={(o) => {
                        const antes = jan;
                        setJan((x) => [...x, o]);
                        setAviso((a) => ({
                          txt: `${o.titulo} entrou no rascunho de ${mesMin(1)}`,
                          desfazer: () => setJan(antes),
                          n: (a?.n ?? 0) + 1,
                        }));
                      }}
                    />
                  )}
                  {!anual && parte === 'analise' && !objs.length && (
                    <p className="ao-vazio">
                      A análise aparece quando {mesMin(0)} tiver objetivos.
                    </p>
                  )}
                  {!anual && parte === 'analise' && objs.length > 0 && (
                    <Analise
                      objs={objs}
                      celular={celular}
                      barra={barra}
                      plano={plano}
                      agendar={agendar}
                    />
                  )}
                  {seguinte && (
                    <Seguinte
                      doPlano={
                        <NoPlanoDoAno d={1} dados={ligar.dados} celular={celular} avisar={avisar} />
                      }
                      objs={objs}
                      jan={jan}
                      setJan={setJan}
                      mover={(x, y) =>
                        reordenar(
                          'mes',
                          () => setJan(() => porNoLugar(jan, x, y)),
                          () => setJan(jan),
                        )
                      }
                      medida={medida}
                      decidindo={decidindo}
                      notas={ligar.dados.notas}
                      anotar={ligar.dados.setNotas}
                      fora={ligar.dados.fora}
                      setFora={ligar.dados.setFora}
                      celular={celular}
                      novos={novos}
                      criar={criar(setJan)}
                      plano={planoJan}
                      agendar={setPlanoJan}
                      pronto={() => {
                        setDecidindo(false);
                        setDecidido(true);
                        setAviso((a) => ({
                          txt: `${nomeMes(1)} decidido. Começa no dia 1º`,
                          desfazer: () => setDecidido(false),
                          n: (a?.n ?? 0) + 1,
                        }));
                      }}
                    />
                  )}
                  {celular && !anual && parte === 'analise' && (
                    <div ref={setBarra} className="mn-barra mn-barra--pe" />
                  )}
                </DoAno>
              </div>
            </div>
            {lado.detalhe}
            {aviso &&
              ancora &&
              createPortal(
                <div key={aviso.n} className="aviso-acao" role="status">
                  <span>{aviso.txt}</span>
                  <Botao
                    variante="fantasma"
                    tamanho="pequeno"
                    aoPressionar={() => {
                      aviso.desfazer();
                      setAviso(null);
                    }}
                  >
                    Desfazer
                  </Botao>
                </div>,
                ancora,
              )}
          </div>
        </AbrirTarefa>
      </Agenda>
    </Restam>
  );
}
