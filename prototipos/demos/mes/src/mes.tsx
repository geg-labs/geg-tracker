/* Objetivos, rodada 11. Mensais: Progresso, Análise e Mês seguinte. Anuais: Progresso, Linha do tempo e Estatísticas. */
import { useContext, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { createPortal } from 'react-dom';
import { Abas, Botao } from '@geg-labs/react';
import { Ic, type NomeIconeApp } from '../../src/tela/icones';
import { janelaMes, progressoObjetivo, type Situacao } from '../../src/tela/mes/ritmo';
import { DEZEMBRO, JANEIRO, porPrio, type Obj } from './dados';
import { media, pct } from './contas';
import { FimRevisao, LinhaAbas, NOME, Par, Seta, Trilho } from './pecas';
import { ANO_ATUAL, comAnual, DoAno, type Anos } from './anual';
import { Versao } from './versoes';
import { PaginaAno, type Vista } from './pagina-ano';
import type { Ligar } from './revisao';
import { Restam } from './criador';
import { Lista, situacao } from './lista';
import type { FormaMedida } from './medida';
import { NovoObjetivo } from './objetivo';
import { Agenda, type Plano } from './agenda';
import type { MudarItem } from './registrar';
import { Analise } from './analise';
import { Seguinte } from './seguinte';
import './mes.css';

/** Topo de Progresso: uma linha, com o risco de hoje. */
function Resumo({ objs }: { objs: Obj[] }) {
  const { dia, dias } = janelaMes();
  const m = dia / dias, v = media(objs.map(progressoObjetivo));
  return <div className="mn-res"><div><span><b>{pct(v)}</b> dos objetivos</span><span><b>{pct(m)}</b> do mês</span></div><Trilho v={v} esp={m} rotulo={`${pct(v)} dos objetivos, ${pct(m)} do mês`} dica={<><Par a="Média dos objetivos" b={pct(v)} tom="feito" /><Par a={`Hoje, dia ${dia} de ${dias}`} b={pct(m)} tom="risco" /></>} /></div>;
}

/* ------------------------------------------------------------------ a tela */
/** Agenda de exemplo, feita no dia 10: dois treinos e uma corrida ficaram para trás. */
const PLANO: Plano = Object.fromEntries(DEZEMBRO.flatMap((o) => o.itens).flatMap((i) => (i.titulo === 'Treinos' ? [[i.id, Object.fromEntries([11, 13, 15, 18, 20, 22, 25, 27, 29].map((d) => [d, 1]))]] : i.titulo === 'Correr 60 km' ? [[i.id, Object.fromEntries([13, 15, 20, 23, 27, 30].map((d) => [d, 7]))]] : [])));
type Parte = 'progresso' | 'analise' | 'seguinte';
const DO_ANO: [Vista, string, NomeIconeApp][] = [['objetivos', 'Progresso', 'alvo'], ['tempo', 'Linha do tempo', 'cal'], ['numeros', 'Estatísticas', 'chart']];
const PARTES: [Parte, string, NomeIconeApp][] = [['progresso', 'Progresso', 'alvo'], ['analise', 'Análise', 'chart'], ['seguinte', 'Mês seguinte', 'seta']];
export function MesNovo({ larg, medida, objs, setObjs, ligar, anos, setAnos }: { larg: 'celular' | 'desktop'; medida: FormaMedida; objs: Obj[]; setObjs: Dispatch<SetStateAction<Obj[]>>; ligar: Ligar; anos: Anos; setAnos: Dispatch<SetStateAction<Anos>> }) {
  const celular = larg === 'celular', revisar = () => { ligar.mudar({ mes: 0 }); ligar.abrir('objetivos'); };
  const [parte, setParte] = useState<Parte>('progresso');
  const [anual, setAnual] = useState(false), [ano, setAno] = useState(0), [guardada, setVista] = useState<Vista>('objetivos'), [doAno, setDoAno] = useState<string | null>(null);
  const { rascunho } = useContext(Versao), vista: Vista = ano && guardada === 'numeros' ? 'objetivos' : guardada, seguinte = !anual && parte === 'seguinte';
  /** Lugar dos botões da Análise, no cabeçalho. */
  const [barra, setBarra] = useState<HTMLElement | null>(null);
  const [tudo, setTudo] = useState(false);
  const [editando, setEditando] = useState(false);
  const [jan, setJan] = useState(() => comAnual(JANEIRO));
  const [so, setSo] = useState<Situacao | null>(null);
  const [plano, setPlano] = useState<Plano | null>(PLANO);
  const [decidindo, setDecidindo] = useState(false);
  const [decidido, setDecidido] = useState(false);
  const [planoJan, setPlanoJan] = useState<Plano | null>(null);
  const [novos, setNovos] = useState<Set<string>>(() => new Set());
  const [aviso, setAviso] = useState<{ txt: string; desfazer: () => void; n: number } | null>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  useEffect(() => setAncora(raiz.current?.closest<HTMLElement>('.moldura') ?? null), []);
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(null), 5000); return () => clearTimeout(t); }, [aviso]);
  const item: MudarItem = (oid, iid, f, txt) => {
    if (txt) setAviso((a) => ({ txt, desfazer: () => setObjs(objs), n: (a?.n ?? 0) + 1 }));
    setObjs((xs) => xs.map((o) => (o.id === oid ? { ...o, itens: o.itens.map((i) => (i.id === iid ? f(i) : i)) } : o)));
  };
  /** Trocar de parte arruma a lista: ordem por prioridade e sem nada em branco. */
  const arrumar = () => { const f = (xs: Obj[]) => porPrio(xs.filter((o) => o.titulo.trim())); setObjs(f); setJan(f); setNovos(new Set()); setSo(null); setAviso(null); };
  const criar = (por: typeof setObjs) => (o: Obj) => { setSo(null); por((x) => [...x, o]); setNovos((s) => new Set(s).add(o.id)); };
  const com = objs.map((o) => ({ o, sit: situacao(o) }));
  const sits = (['abaixo', 'no-ritmo', 'cumprido'] as const).map((s) => ({ s, n: com.filter((x) => x.sit === s).length })).filter((x) => x.n);
  const filtro = so && sits.some((x) => x.s === so) ? so : null;
  /** No app: cria uma tarefa planejada por dia, que aparece no Início e em Tarefas. */
  const agendar = (p: Plano) => { const n = Object.values(p).filter((x) => Object.keys(x).length).length; setPlano(p); setAviso((a) => ({ txt: `${n} ${n === 1 ? 'item agendado' : 'itens agendados'} até o dia 31`, desfazer: () => setPlano(plano), n: (a?.n ?? 0) + 1 })); };
  const rotulo = ([v, nome, ic]: [string, string, NomeIconeApp], ativa: string) => {
    const n = v === 'seguinte' && jan.length, emRascunho = rascunho === 'aba' && !decidido ? '' : undefined;
    return (celular
      ? <span className="in-aba"><Ic nome={ic} tamanho={18} />{n ? <small data-aberto={emRascunho}>{n}</small> : null}<span className={v === ativa ? 'mn-aba-nome' : 'geg-oculto'}>{nome}</span></span>
      : <span className="in-aba">{nome}{n ? <span className="seletor-n" data-aberto={emRascunho}>{n}</span> : null}</span>) as unknown as string;
  };
  const diasNovos = seguinte ? 31 : janelaMes().dias - janelaMes().dia + 1;
  return (
    <Restam value={diasNovos}><Agenda value={plano ?? {}}><div ref={raiz} className="tela in mn" data-larg={larg}>
      <div className="tela-princ">
        <header className="in-topo">
          <div className="mn-titulo">
            <h2>{editando ? `Editar ${anual ? ANO_ATUAL + ano : 'dezembro'}` : decidindo ? 'Decidir janeiro' : 'Objetivos'}</h2>
            {editando ? <Botao tamanho="pequeno" aoPressionar={() => { arrumar(); setEditando(false); }}>Pronto</Botao>
              : decidindo ? <button type="button" className="in-txt" onClick={() => { arrumar(); setDecidindo(false); }}>Voltar ao rascunho</button> : (
                <>
                  <span className="ob-acao">
                    {!anual && parte === 'analise' && <span ref={setBarra} className="mn-barra" />}
                    {seguinte && <>{rascunho === 'acao' && !decidido && <small>Rascunho</small>}<button type="button" className="mn-decidir" onClick={() => { arrumar(); setDecidindo(true); }}>{decidido ? 'Rever janeiro' : 'Decidir janeiro'}<Ic nome="seta" tamanho={16} /></button></>}
                  </span>
                  <span className="mn-acoes rv-topo">
                    <span className="ex-per" role="group" aria-label="Ver objetivos">{[false, true].map((x) => <button key={String(x)} type="button" aria-pressed={anual === x} onClick={() => { arrumar(); setAnual(x); }}>{x ? 'Anuais' : 'Mensais'}</button>)}</span>
                    {anual ? <span className="nm"><Seta d={-1} rotulo="Ano anterior" para={!ano} aoPressionar={() => setAno(0)} /><b aria-live="polite">{ANO_ATUAL + ano}</b><Seta d={1} rotulo="Próximo ano" para={!!ano} aoPressionar={() => setAno(1)} /></span>
                      : <span className="nm nm-fixo" data-v={seguinte && !decidido ? rascunho : undefined}><b>{seguinte ? 'Janeiro' : 'Dezembro'}{seguinte && !decidido && rascunho === 'mes' && <small>rascunho</small>}</b></span>}
                  </span>
                </>
              )}
          </div>
          {editando ? !anual && <p className="mn-aviso">O mês já começou: se você mudar uma meta, vale a nova, e a antiga fica guardada.</p>
            : decidindo ? null : <LinhaAbas de="dos objetivos" ir={revisar} editar={(anual ? vista === 'objetivos' : parte === 'progresso') ? () => { arrumar(); setEditando(true); } : undefined}>
              {anual ? <Abas key="ano" rotulo="Partes do ano" valor={vista} aoMudar={(v) => setVista(v as Vista)} abas={DO_ANO.filter(([v]) => !ano || v !== 'numeros').map((x) => ({ valor: x[0], rotulo: rotulo(x, vista) }))} />
                : <Abas key="mes" rotulo="Partes do mês" valor={parte} aoMudar={(v) => { arrumar(); setParte(v as Parte); }} abas={PARTES.map((x) => ({ valor: x[0], rotulo: rotulo(x, parte) }))} />}
            </LinhaAbas>}
        </header>
        <div className="tela-lista in-corpo" key={editando ? 'ed' : decidindo ? 'dec' : anual ? `ano${vista}` : parte}>
         <DoAno value={{ ano: seguinte ? 1 : 0, lista: anos[seguinte ? 1 : 0], abrir: (x) => { arrumar(); setAno(seguinte ? 1 : 0); setVista('objetivos'); setDoAno(x); setAnual(true); } }}>
          {!anual && parte === 'progresso' && (
            <>
              {!editando && (
                <div className="mn-topo">
                  <Resumo objs={objs} />
                  <div className="mn-filtros" role="group" aria-label="Filtrar por situação">
                    <button type="button" className="mn-tudo" aria-pressed={tudo} onClick={() => setTudo(!tudo)}>{tudo ? 'Fechar todos' : 'Abrir todos'}</button>
                    {sits.map(({ s, n }) => <button key={s} type="button" aria-pressed={filtro === s} onClick={() => setSo(filtro === s ? null : s)}><i className="mn-ponto" data-sit={s} />{celular && s === 'abaixo' ? 'Abaixo' : NOME[s]} <small>{n}</small></button>)}
                  </div>
                </div>
              )}
              <Lista key={editando ? 'e' : `v${tudo}`} tudo={tudo && !editando} item={item} rotulo="Objetivos de dezembro" modo={editando ? 'editar' : 'ver'} objs={com.filter((x) => !filtro || x.sit === filtro).map((x) => x.o)} por={setObjs} forma={medida} celular={celular} novos={novos} />
              {editando && <NovoObjetivo forma={medida} criar={criar(setObjs)} celular={celular} />}
            </>
          )}
          {anual && <PaginaAno key={ano} vista={vista} aberto={doAno} setAberto={setDoAno} ano={ano} objs={objs} jan={jan} soltos={ligar.dados.soltos} anos={anos} setAnos={setAnos} editando={editando} celular={celular} larg={larg} verMes={() => { setAnual(false); setParte('progresso'); }} avisar={(txt, desfazer) => setAviso((a) => ({ txt, desfazer, n: (a?.n ?? 0) + 1 }))} emJaneiro={(o) => { const antes = jan; setJan((x) => [...x, o]); setAviso((a) => ({ txt: `${o.titulo} entrou no rascunho de janeiro`, desfazer: () => setJan(antes), n: (a?.n ?? 0) + 1 })); }} />}
          {!anual && parte === 'analise' && <Analise objs={objs} celular={celular} barra={barra} plano={plano} agendar={agendar} />}
          {seguinte && <Seguinte objs={objs} jan={jan} setJan={setJan} medida={medida} decidindo={decidindo} celular={celular} novos={novos} criar={criar(setJan)} plano={planoJan} agendar={setPlanoJan} pronto={() => { setDecidindo(false); setDecidido(true); setAviso((a) => ({ txt: 'Janeiro decidido. Começa no dia 1º', desfazer: () => setDecidido(false), n: (a?.n ?? 0) + 1 })); }} />}
          {!editando && !decidindo && <FimRevisao de="dos objetivos" ir={revisar} />}
         </DoAno>
        </div>
      </div>
      {aviso && ancora && createPortal(
        <div key={aviso.n} className="aviso-acao" role="status"><span>{aviso.txt}</span><Botao variante="fantasma" tamanho="pequeno" aoPressionar={() => { aviso.desfazer(); setAviso(null); }}>Desfazer</Botao></div>, ancora)}
    </div></Agenda></Restam>
  );
}
