/* Mês, rodada 7: Progresso, Registrar, Análise e Mês seguinte. */
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { createPortal } from 'react-dom';
import { Abas, Botao } from '@geg-labs/react';
import { Ic, type NomeIconeApp } from '../../src/tela/icones';
import { janelaMes, progressoObjetivo, type Situacao } from '../../src/tela/mes/ritmo';
import { DEZEMBRO, JANEIRO, porPrio, type Obj } from './dados';
import { media, pct } from './contas';
import { NOME, Par, Trilho } from './pecas';
import { Restam } from './criador';
import { Lista, situacao } from './lista';
import type { FormaMedida } from './medida';
import { NovoObjetivo } from './objetivo';
import { Agenda, type FormaAgenda, type Plano } from './agenda';
import { Registrar, type MudarItem } from './registrar';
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
type Parte = 'progresso' | 'registrar' | 'analise' | 'seguinte';
const PARTES: [Parte, string, NomeIconeApp][] = [['progresso', 'Progresso', 'alvo'], ['registrar', 'Registrar', 'check'], ['analise', 'Análise', 'chart'], ['seguinte', 'Mês seguinte', 'seta']];
export function MesNovo({ larg, medida, agenda, registro, objs, setObjs }: { larg: 'celular' | 'desktop'; medida: FormaMedida; agenda: FormaAgenda; registro: 'progresso' | 'aba'; objs: Obj[]; setObjs: Dispatch<SetStateAction<Obj[]>> }) {
  const celular = larg === 'celular';
  const [parte0, setParte] = useState<Parte>('progresso');
  const naAba = registro === 'aba', parte = parte0 === 'registrar' && !naAba ? 'progresso' : parte0;
  /** Lugar dos botões da Análise, no cabeçalho. */
  const [barra, setBarra] = useState<HTMLElement | null>(null);
  const [tudo, setTudo] = useState(false);
  const [editando, setEditando] = useState(false);
  const [jan, setJan] = useState(JANEIRO);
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
  const rotulo = ([v, nome, ic]: (typeof PARTES)[number]) => {
    const n = v === 'seguinte' && jan.length;
    return (celular
      ? <span className="in-aba"><Ic nome={ic} tamanho={18} />{n ? <small>{n}</small> : null}<span className="geg-oculto">{nome}</span></span>
      : <span className="in-aba">{nome}{n ? <span className="seletor-n">{n}</span> : null}</span>) as unknown as string;
  };
  const diasNovos = parte === 'seguinte' ? 31 : janelaMes().dias - janelaMes().dia + 1;
  return (
    <Restam value={diasNovos}><Agenda value={plano ?? {}}><div ref={raiz} className="tela in mn" data-larg={larg}>
      <div className="tela-princ">
        <header className="in-topo">
          <div className="mn-titulo">
            <h2>{editando ? 'Editar dezembro' : decidindo ? 'Decidir janeiro' : parte === 'seguinte' ? (decidido ? 'Janeiro de 2027' : 'Rascunho de janeiro') : 'Dezembro de 2026'}</h2>
            {editando ? <Botao tamanho="pequeno" aoPressionar={() => { arrumar(); setEditando(false); }}>Pronto</Botao>
              : parte === 'progresso' && <button type="button" className="in-txt" onClick={() => { arrumar(); setEditando(true); }}>Editar</button>}
            {parte === 'analise' && <span ref={setBarra} className="mn-barra" />}
            {parte === 'seguinte' && (decidindo ? <button type="button" className="in-txt" onClick={() => { arrumar(); setDecidindo(false); }}>Voltar ao rascunho</button> : <Botao tamanho="pequeno" variante={decidido ? 'fantasma' : undefined} aoPressionar={() => { arrumar(); setDecidindo(true); }}>{decidido ? 'Rever' : 'Decidir janeiro'}</Botao>)}
          </div>
          {editando ? <p className="mn-aviso">O mês já começou: se você mudar uma meta, vale a nova, e a antiga fica guardada.</p>
            : decidindo ? null : <Abas rotulo="Partes do mês" valor={parte} aoMudar={(v) => { arrumar(); setParte(v as Parte); }} abas={PARTES.filter((x) => naAba || x[0] !== 'registrar').map((x) => ({ valor: x[0], rotulo: rotulo(x) }))} />}
        </header>
        <div className="tela-lista in-corpo" key={editando ? 'ed' : decidindo ? 'dec' : parte}>
          {celular && !editando && (parte === 'registrar' || parte === 'analise') && <h3 className="in-nome">{PARTES.find((x) => x[0] === parte)![1]}</h3>}
          {parte === 'progresso' && (
            <>
              {!editando && (
                <div className="mn-topo">
                  <Resumo objs={objs} />
                  <div className="mn-filtros" role="group" aria-label="Filtrar por situação">
                    {!naAba && <button type="button" className="mn-tudo" aria-pressed={tudo} onClick={() => setTudo(!tudo)}>{tudo ? 'Fechar todos' : 'Abrir todos'}</button>}
                    {sits.map(({ s, n }) => <button key={s} type="button" aria-pressed={filtro === s} onClick={() => setSo(filtro === s ? null : s)}><i className="mn-ponto" data-sit={s} />{NOME[s]} <small>{n}</small></button>)}
                  </div>
                </div>
              )}
              <Lista key={editando ? 'e' : `v${tudo}`} tudo={tudo && !editando} item={naAba ? undefined : item} rotulo="Objetivos de dezembro" modo={editando ? 'editar' : 'ver'} objs={com.filter((x) => !filtro || x.sit === filtro).map((x) => x.o)} por={setObjs} forma={medida} celular={celular} novos={novos} />
              {editando && <NovoObjetivo forma={medida} criar={criar(setObjs)} celular={celular} />}
            </>
          )}
          {parte === 'registrar' && <Registrar objs={objs} celular={celular} item={item} />}
          {parte === 'analise' && <Analise objs={objs} celular={celular} forma={agenda} barra={barra} plano={plano} agendar={agendar} />}
          {parte === 'seguinte' && <Seguinte objs={objs} jan={jan} setJan={setJan} medida={medida} decidindo={decidindo} celular={celular} novos={novos} criar={criar(setJan)} plano={planoJan} agendar={setPlanoJan} pronto={() => { setDecidindo(false); setDecidido(true); setAviso((a) => ({ txt: 'Janeiro decidido. Começa no dia 1º', desfazer: () => setDecidido(false), n: (a?.n ?? 0) + 1 })); }} />}
        </div>
      </div>
      {aviso && ancora && createPortal(
        <div key={aviso.n} className="aviso-acao" role="status"><span>{aviso.txt}</span><Botao variante="fantasma" tamanho="pequeno" aoPressionar={() => { aviso.desfazer(); setAviso(null); }}>Desfazer</Botao></div>, ancora)}
    </div></Agenda></Restam>
  );
}
