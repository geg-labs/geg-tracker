/* Mês, rodada 6: Progresso, Registrar, Análise e Mês seguinte. */
import { useContext, useEffect, useRef, useState, type CSSProperties, type Dispatch, type SetStateAction } from 'react';
import { createPortal } from 'react-dom';
import { Abas, Botao } from '@geg-labs/react';
import { IcArea, Painel } from '../../src/tela/controles';
import { Ic, type NomeIconeApp } from '../../src/tela/icones';
import { janelaMes, progressoItem, progressoObjetivo, type Situacao } from '../../src/tela/mes/ritmo';
import type { Status } from '../../src/tela/dados';
import { AtalhosStatus, SeletorStatus, StatusDerivado } from '../../src/tela/status';
import { comLog, DEZEMBRO, girarDia, JANEIRO, marcarDia, noDiaD, porPrio, statusDoItem, type Item, type Obj, type Registro } from './dados';
import { fmt, media, pct } from './contas';
import { AnelItem, areaDe, Calendario, Chev, conta, Extras, Gat, NOME, Par, Quanto, Regua, Trilho, useTom } from './pecas';
import { Restam } from './criador';
import { Lista, situacao } from './lista';
import type { FormaMedida } from './medida';
import { NovoObjetivo } from './objetivo';
import { Agenda, atraso, nomeDia, textoAtraso, type Plano } from './agenda';
import { Analise } from './analise';
import { Seguinte } from './seguinte';
import './mes.css';

/** Topo de Progresso: uma linha, com o risco de hoje. */
function Resumo({ objs }: { objs: Obj[] }) {
  const { dia, dias } = janelaMes();
  const m = dia / dias, v = media(objs.map(progressoObjetivo));
  return <div className="mn-res"><div><span><b>{pct(v)}</b> dos objetivos</span><span><b>{pct(m)}</b> do mês</span></div><Trilho v={v} esp={m} rotulo={`${pct(v)} dos objetivos, ${pct(m)} do mês`} dica={<><Par a="Média dos objetivos" b={pct(v)} tom="feito" /><Par a={`Hoje, dia ${dia} de ${dias}`} b={pct(m)} tom="risco" /></>} /></div>;
}

/* ------------------------------------------------------------------ Registrar */
type MudarItem = (oid: string, iid: string, f: (i: Item) => Item, aviso?: string) => void;
function LinhaRegistro({ i, o, celular, tom, item }: { i: Item; o: Obj; celular: boolean; tom: CSSProperties; item: MudarItem }) {
  const [aberta, setAberta] = useState(false);
  const { dia } = janelaMes();
  const mudar = (f: (x: Item) => Item, aviso?: string) => item(o.id, i.id, f, aviso);
  const v = progressoItem(i);
  const alvo = i.porDia?.meta ?? 1, hoje = noDiaD(i, dia) >= alvo;
  const somar = (n: number) => mudar((x) => comLog(x, [...x.log, [dia, n]]), i.porDia ? `${i.titulo}: ${fmt(noDiaD(i, dia) + n)} de ${fmt(alvo)} ${i.porDia.un} hoje` : `${i.titulo}: ${fmt(i.feito + n)} de ${fmt(i.compromisso)} ${i.unidade}`);
  const marcar = (d: number) => mudar((x) => (i.porDia ? marcarDia(x, d) : girarDia(x, d)));
  const agendados = useContext(Agenda)[i.id], devendo = atraso(i, agendados);
  const prox = agendados?.find((x) => x > dia);
  const st = statusDoItem(i);
  const por = (s: Status) => mudar((x) => ({ ...comLog(x, s === 'done' ? [[dia, 1]] : []), status: s }));
  const atalhos = i.tipo === 'tarefa' && !i.subs && !celular && <AtalhosStatus s={st} titulo={i.titulo} aoMudar={por} />;
  const nome = <><span className="mn-tit">{i.titulo}<Extras i={i} /></span><small><IcArea a={areaDe(o)} tam={12} /><span data-o="">{o.titulo}</span>{devendo ? <span className="mn-atras">· {textoAtraso(devendo)}</span> : prox && i.tipo !== 'habito' && <span>· {nomeDia(prox)}</span>}</small></>;
  const anel = <AnelItem i={i} acao />;
  return (
    <li style={tom}>
      <div className="mn-reg" data-tipo={i.tipo} data-ok={v >= 1 ? '' : undefined}>
        {i.subs ? <button type="button" className="mn-seta" aria-expanded={aberta} aria-label={`Subtarefas de ${i.titulo}`} onClick={() => setAberta(!aberta)}><Chev /></button> : <span />}
        {i.tipo === 'tarefa' ? (
          <span className="mn-ctl">{i.subs ? <StatusDerivado s={st} titulo={i.titulo} estilo="compacto" /> : <SeletorStatus estilo="compacto" valor={st} titulo={i.titulo} aoMudar={por} />}</span>
        ) : i.tipo === 'habito' && !i.porDia ? <button type="button" className="mn-ctl" aria-pressed={hoje} aria-label={`${i.titulo} hoje`} title={hoje ? 'Desmarcar hoje' : 'Marcar hoje'} onClick={() => mudar((x) => marcarDia(x, dia))}>{anel}</button>
          : i.porDia?.passo ? <button type="button" className="mn-ctl" aria-label={`Mais ${fmt(i.porDia.passo)} em ${i.titulo}`} title={`Mais ${fmt(i.porDia.passo)} ${i.porDia.un}`} onClick={() => somar(i.porDia!.passo!)}>{anel}</button>
          : i.passo ? <button type="button" className="mn-ctl" aria-label={`Mais ${i.passo} em ${i.titulo}`} title={`Mais ${i.passo}`} onClick={() => somar(i.passo!)}>{anel}</button>
          : (
            <Painel rotulo={`Registrar ${i.titulo}`} titulo={i.titulo} largura={240} alinhar="esquerda" folha={celular} gatilho={<Gat className="mn-ctl" aria-label={`Registrar ${i.titulo}`} title="Registrar">{anel}</Gat>}>
              {(fechar) => <Quanto i={i} registrar={somar} fechar={fechar} />}
            </Painel>
          )}
        {i.tipo === 'habito' && celular
          ? <Painel rotulo={`Dias de ${i.titulo}`} titulo={i.titulo} folha gatilho={<Gat className="mn-nome mn-abre">{nome}</Gat>}>{() => <Calendario i={i} tom={tom} marcar={marcar} />}</Painel>
          : <span className="mn-nome">{nome}</span>}
        {i.tipo === 'habito' ? <Regua i={i} marcar={celular ? undefined : marcar} /> : conta(i) ? <Trilho v={v} rotulo={conta(i)} /> : <span className="mn-sem" />}
        <span className="mn-conta" key={i.feito}>{atalhos}{i.porDia ? <><b>{fmt(noDiaD(i, dia))} de {fmt(alvo)} {i.porDia.un}</b><small>{conta(i)}</small></> : conta(i)}</span>
      </div>
      {aberta && (
        <ul className="mn-subs">
          {i.subs!.map((s, n) => {
            const porS = (status: Status) => mudar((x) => { const subs = x.subs!.map((y, k) => (k === n ? { ...y, status, dia: status === 'done' ? dia : null } : y)); return { ...comLog(x, subs.flatMap((y) => (y.dia == null ? [] : [[y.dia, 1] as Registro]))), subs }; });
            return <li key={s.titulo} className="mn-reg" data-tipo="tarefa" data-ok={s.status === 'done' ? '' : undefined}><span className="mn-ctl"><SeletorStatus estilo="compacto" valor={s.status} titulo={s.titulo} aoMudar={porS} /></span><span className="mn-tit">{s.titulo}</span><span className="mn-conta">{!celular && <AtalhosStatus s={s.status} titulo={s.titulo} aoMudar={porS} />}</span></li>;
          })}
        </ul>
      )}
    </li>
  );
}
function Registrar({ objs, celular, item }: { objs: Obj[]; celular: boolean; item: MudarItem }) {
  const tom = useTom();
  // Quem cumpriu desce para o fim só na próxima vez que a aba abrir: marcar não faz a linha pular.
  const [prontos] = useState(() => new Set(objs.flatMap((o) => o.itens.filter((i) => progressoItem(i) >= 1).map((i) => i.id))));
  const [ver, setVer] = useState(false);
  const todos = objs.flatMap((o) => o.itens.map((i) => ({ o, i })));
  const feitos = todos.filter(({ i }) => prontos.has(i.id));
  const lista = (xs: typeof todos, rotulo: string) => <ul className="mn-lista" aria-label={rotulo}>{xs.map(({ o, i }) => <LinhaRegistro key={i.id} o={o} i={i} celular={celular} tom={tom(o)} item={item} />)}</ul>;
  return (
    <>
      {lista(todos.filter(({ i }) => !prontos.has(i.id)), 'Itens para registrar')}
      {feitos.length > 0 && <button type="button" className="mn-cumpridos" aria-expanded={ver} onClick={() => setVer(!ver)}><Chev />Cumpridos <small>{feitos.length}</small></button>}
      {ver && lista(feitos, 'Itens cumpridos')}
    </>
  );
}

/* ------------------------------------------------------------------ a tela */
/** Agenda de exemplo, feita no dia 10: dois treinos e uma corrida ficaram para trás. */
const PLANO: Plano = Object.fromEntries(DEZEMBRO.flatMap((o) => o.itens).flatMap((i) => (i.titulo === 'Treinos' ? [[i.id, [11, 13, 15, 18, 20, 22, 24, 27, 29]]] : i.titulo === 'Correr 60 km' ? [[i.id, [13, 15, 18, 21, 24, 27, 30]]] : [])));
type Parte = 'progresso' | 'registrar' | 'analise' | 'seguinte';
const PARTES: [Parte, string, NomeIconeApp][] = [['progresso', 'Progresso', 'alvo'], ['registrar', 'Registrar', 'check'], ['analise', 'Análise', 'chart'], ['seguinte', 'Mês seguinte', 'seta']];
export function MesNovo({ larg, medida, objs, setObjs }: { larg: 'celular' | 'desktop'; medida: FormaMedida; objs: Obj[]; setObjs: Dispatch<SetStateAction<Obj[]>> }) {
  const celular = larg === 'celular';
  const [parte, setParte] = useState<Parte>('progresso');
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
  const sits = (['abaixo', 'no-ritmo', 'cumprido', 'sem-previsao'] as const).map((s) => ({ s, n: com.filter((x) => x.sit === s).length })).filter((x) => x.n);
  const filtro = so && sits.some((x) => x.s === so) ? so : null;
  /** No app: cria uma tarefa planejada por dia, que aparece no Início e em Tarefas. */
  const agendar = (p: Plano) => { const n = Object.values(p).filter((x) => x.length).length; setPlano(p); setAviso((a) => ({ txt: `${n} ${n === 1 ? 'item agendado' : 'itens agendados'} até o dia 31`, desfazer: () => setPlano(plano), n: (a?.n ?? 0) + 1 })); };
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
            <h2>{editando ? 'Editar dezembro' : decidindo ? 'Decidir janeiro' : parte === 'seguinte' ? 'Janeiro de 2027' : 'Dezembro de 2026'}</h2>
            {editando ? <Botao tamanho="pequeno" aoPressionar={() => { arrumar(); setEditando(false); }}>Pronto</Botao>
              : parte === 'progresso' && <button type="button" className="in-txt" onClick={() => { arrumar(); setEditando(true); }}>Editar</button>}
            {parte === 'seguinte' && (decidindo ? <button type="button" className="in-txt" onClick={() => { arrumar(); setDecidindo(false); }}>Voltar ao rascunho</button> : <Botao tamanho="pequeno" variante={decidido ? 'fantasma' : undefined} aoPressionar={() => { arrumar(); setDecidindo(true); }}>{decidido ? 'Rever' : 'Decidir janeiro'}</Botao>)}
          </div>
          {editando ? <p className="mn-aviso">O mês já começou: se você mudar uma meta, vale a nova, e a antiga fica guardada.</p>
            : decidindo ? null : <Abas rotulo="Partes do mês" valor={parte} aoMudar={(v) => { arrumar(); setParte(v as Parte); }} abas={PARTES.map((x) => ({ valor: x[0], rotulo: rotulo(x) }))} />}
        </header>
        <div className="tela-lista in-corpo" key={editando ? 'ed' : decidindo ? 'dec' : parte}>
          {celular && !editando && (parte === 'registrar' || parte === 'analise') && <h3 className="in-nome">{PARTES.find((x) => x[0] === parte)![1]}</h3>}
          {parte === 'progresso' && (
            <>
              {!editando && (
                <div className="mn-topo">
                  <Resumo objs={objs} />
                  <div className="mn-filtros" role="group" aria-label="Filtrar por situação">
                    {sits.map(({ s, n }) => <button key={s} type="button" aria-pressed={filtro === s} onClick={() => setSo(filtro === s ? null : s)}><i className="mn-ponto" data-sit={s} />{NOME[s]} <small>{n}</small></button>)}
                  </div>
                </div>
              )}
              <Lista key={editando ? 'e' : 'v'} rotulo="Objetivos de dezembro" modo={editando ? 'editar' : 'ver'} objs={com.filter((x) => !filtro || x.sit === filtro).map((x) => x.o)} por={setObjs} forma={medida} celular={celular} novos={novos} />
              {editando && <NovoObjetivo forma={medida} criar={criar(setObjs)} celular={celular} />}
            </>
          )}
          {parte === 'registrar' && <Registrar objs={objs} celular={celular} item={item} />}
          {parte === 'analise' && <Analise objs={objs} celular={celular} plano={plano} agendar={agendar} />}
          {parte === 'seguinte' && <Seguinte objs={objs} jan={jan} setJan={setJan} medida={medida} decidindo={decidindo} celular={celular} novos={novos} criar={criar(setJan)} plano={planoJan} agendar={setPlanoJan} pronto={() => { setDecidindo(false); setDecidido(true); setAviso((a) => ({ txt: 'Janeiro decidido. Começa no dia 1º', desfazer: () => setDecidido(false), n: (a?.n ?? 0) + 1 })); }} />}
        </div>
      </div>
      {aviso && ancora && createPortal(
        <div key={aviso.n} className="aviso-acao" role="status"><span>{aviso.txt}</span><Botao variante="fantasma" tamanho="pequeno" aoPressionar={() => { aviso.desfazer(); setAviso(null); }}>Desfazer</Botao></div>, ancora)}
    </div></Agenda></Restam>
  );
}
