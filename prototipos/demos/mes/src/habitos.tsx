/* Hábitos, rodada 1: um toque marca hoje, a régua mostra o mês e abrir o hábito traz o calendário e a sequência.
Hábitos dos objetivos e hábitos soltos na mesma lista; o que se marca aqui aparece no Mês. */
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { createPortal } from 'react-dom';
import { Botao, BotaoIcone, Icone, Menu } from '@geg-labs/react';
import { IcArea, Op, Painel } from '../../src/tela/controles';
import { IconeDeArea, ICONES_DE_AREA } from '../../src/tela/icones';
import { janelaMes } from '../../src/tela/mes/ritmo';
import { HOJE } from '../../src/tela/visoes';
import { Criador, Restam } from './criador';
import { comLog, girarDia, marcarDia, noDiaD, pularDia, type Item, type Obj, type Registro } from './dados';
import { detalhe, fmt, pct, um } from './contas';
import { diasDoMes, MESES, nomeMes, noMes, sequencia, textoSeq } from './historico';
import { Num, type FormaMedida } from './medida';
import { AnelItem, areaDe, Calendario, Campo, Chev, Gat, iconeDe, Regua, SeletorArea, useTom } from './pecas';
import './habitos.css';

export type FormaHabitos = 'linha' | 'calendario';
export interface Dados { objs: Obj[]; setObjs: Dispatch<SetStateAction<Obj[]>>; soltos: Item[]; setSoltos: Dispatch<SetStateAction<Item[]>> }
export interface Hab { i: Item; o: Obj | null; area: string }
export const habitosDe = (d: Pick<Dados, 'objs' | 'soltos'>): Hab[] => [
  ...d.objs.flatMap((o) => o.itens.filter((i) => i.tipo === 'habito').map((i) => ({ i, o, area: o.area }))),
  ...d.soltos.map((i) => ({ i, o: null, area: i.area ?? '' })),
];
const alvoDe = (i: Item) => i.porDia?.meta ?? 1;

/** Quanto foi feito num dia de um hábito com quantidade: número, pular ou limpar. */
function Dia({ i, d, mudar, fechar }: { i: Item; d: number; mudar: (f: (x: Item) => Item) => void; fechar: () => void }) {
  const pulado = i.pulos?.includes(d);
  return (
    <div className="hb-dia" role="group" aria-label={`Dia ${d} de ${i.titulo}`}>
      <b>Dia {d}</b>
      <span><Num v={noDiaD(i, d)} rotulo={`Quanto no dia ${d}`} por={(n) => mudar((x) => comLog({ ...x, pulos: x.pulos?.filter((y) => y !== d) }, [...x.log.filter(([y]) => y !== d), ...(n > 0 ? [[d, n] as Registro] : [])]))} /> de {fmt(alvoDe(i))} {i.porDia!.un}</span>
      <button type="button" className="in-txt" aria-pressed={pulado} onClick={() => mudar((x) => pularDia(x, d))}>{pulado ? 'Não pular' : 'Pular o dia'}</button>
      <button type="button" className="nb md-fecha" aria-label="Fechar o dia" onClick={fechar}><Icone nome="x" tamanho={14} /></button>
    </div>
  );
}
function Fatos({ i, mes, evoluir }: { i: Item; mes: number; evoluir: () => void }) {
  const s = sequencia(i), d = detalhe(i), pulos = i.pulos?.length ?? 0;
  return (
    <div className="hb-fatos">
      <dl>
        {!mes && <div><dt>Sequência</dt><dd>{textoSeq(s.atual, s.un)}</dd></div>}
        {!mes && <div><dt>Melhor</dt><dd>{textoSeq(s.melhor, s.un)}</dd></div>}
        <div><dt>Meta</dt><dd>{i.feito} de {i.compromisso} dias</dd></div>
        {!mes && d.falta > 0 && <div><dt>Para cumprir</dt><dd>{d.cabe ? `${um(d.semana)} por semana` : 'não cabe mais'}</dd></div>}
        {pulos > 0 && <div><dt>Pulados</dt><dd>{pulos}</dd></div>}
      </dl>
      <button type="button" className="nb hb-evo" onClick={evoluir}>Ver evolução<Icone nome="chev" tamanho={13} /></button>
    </div>
  );
}

interface Linha { h: Hab; mes: number; celular: boolean; mudar: (f: (i: Item) => Item, aviso?: string) => void; evoluir: () => void }
/** Hoje num toque: marca o dia ou soma um passo. */
function Hoje({ h: { i }, mudar }: Pick<Linha, 'h' | 'mudar'>) {
  const { dia } = janelaMes(), q = noDiaD(i, dia), feito = q >= alvoDe(i), passo = i.porDia && (i.porDia.passo ?? i.porDia.meta);
  return passo
    ? <button type="button" className="mn-ctl" aria-label={`Mais ${fmt(passo)} em ${i.titulo}`} title={`Mais ${fmt(passo)} ${i.porDia!.un}`} onClick={() => mudar((x) => comLog({ ...x, pulos: x.pulos?.filter((y) => y !== dia) }, [...x.log, [dia, passo]]), `${i.titulo}: ${fmt(q + passo)} de ${fmt(alvoDe(i))} ${i.porDia!.un} hoje`)}><AnelItem i={i} acao /></button>
    : <button type="button" className="mn-ctl" aria-pressed={feito} aria-label={`${i.titulo} hoje`} title={feito ? 'Desmarcar hoje' : 'Marcar hoje'} onClick={() => mudar((x) => marcarDia(x, dia))}><AnelItem i={i} acao /></button>;
}
function Resto({ h: { i, o, area }, mes }: { h: Hab; mes: number }) {
  const { dia } = janelaMes(), s = sequencia(i);
  const partes = mes ? [] : [i.pulos?.includes(dia) ? 'pulado hoje' : i.porDia ? `${fmt(noDiaD(i, dia))} de ${fmt(i.porDia.meta)} ${i.porDia.un}` : '', s.atual > 1 ? `${textoSeq(s.atual, s.un)} ${s.un === 'dia' ? 'seguidos' : 'seguidas'}` : ''].filter(Boolean);
  return <small><IcArea a={areaDe({ area })} tam={12} /><span data-o="">{o?.titulo ?? areaDe({ area }).nome}</span>{partes.map((x) => <span key={x}>· {x}</span>)}</small>;
}
const Conta = ({ i }: { i: Item }) => <span className="hb-pct" key={i.feito}><b>{pct(Math.min(1, i.feito / i.compromisso))}</b><small>{i.feito} de {i.compromisso}</small></span>;

function EmLinha({ h, mes, celular, mudar, evoluir, aberto, abrir }: Linha & { aberto: boolean; abrir: () => void }) {
  const tom = useTom(), { i } = h, { dia } = janelaMes();
  const [sel, setSel] = useState<number | null>(null);
  const tocar = mes ? undefined : (d: number) => { if (i.porDia) setSel(sel === d ? null : d); else mudar((x) => girarDia(x, d)); };
  const editor = sel != null && !mes && i.porDia && <Dia i={i} d={sel} mudar={mudar} fechar={() => setSel(null)} />;
  return (
    <li style={tom({ area: h.area })}>
      <div className="mn-reg hb-lin" data-fechado={mes ? '' : undefined} onClick={(e) => !(e.target as HTMLElement).closest('button:not(.hb-nome), .mn-regua, .geg-menu') && abrir()}>
        {mes ? <span className="mn-ctl"><span className="mn-ic"><IconeDeArea nome={iconeDe(i)} tamanho={18} estilo="contorno" /></span></span> : <Hoje h={h} mudar={mudar} />}
        <button type="button" className="mn-nome hb-nome" aria-expanded={aberto} aria-label={`${aberto ? 'Fechar' : 'Abrir'} ${i.titulo}`}><span className="mn-tit">{i.titulo}<Chev /></span><Resto h={h} mes={mes} /></button>
        <Regua i={i} mes={mes} marcar={celular ? undefined : tocar} sel={mes ? null : sel} />
        <Conta i={i} />
        {!mes && <Menu gatilho={<BotaoIcone className="mn-mais" icone="more" rotulo={`Mais ações de ${i.titulo}`} tamanhoIcone={17} />} itens={[{ rotulo: i.pulos?.includes(dia) ? 'Não pular hoje' : 'Pular hoje', icone: 'chev', aoPressionar: () => mudar((x) => pularDia(x, dia)) }, { rotulo: 'Ver evolução', icone: 'chart', aoPressionar: evoluir }]} />}
      </div>
      {!aberto && editor}
      {aberto && (
        <div className="hb-dentro">
          <div><Calendario i={i} mes={mes} marcar={tocar} sel={mes ? null : sel} />{editor}</div>
          <Fatos i={i} mes={mes} evoluir={evoluir} />
        </div>
      )}
    </li>
  );
}
function EmCalendario({ h, mes, celular, mudar, evoluir }: Linha) {
  const tom = useTom(), { i } = h;
  const [sel, setSel] = useState<number | null>(null);
  const tocar = mes ? undefined : (d: number) => { if (i.porDia) setSel(sel === d ? null : d); else mudar((x) => girarDia(x, d)); };
  const editor = sel != null && !mes && i.porDia && <Dia i={i} d={sel} mudar={mudar} fechar={() => setSel(null)} />;
  const cor = tom({ area: h.area });
  return (
    <li className="hb-bloco" style={cor}>
      <header>
        {mes ? <span className="mn-ctl"><span className="mn-ic"><IconeDeArea nome={iconeDe(i)} tamanho={18} estilo="contorno" /></span></span> : <Hoje h={h} mudar={mudar} />}
        <span className="mn-nome"><span className="mn-tit">{i.titulo}</span>{celular ? <small>{i.feito} de {i.compromisso} dias</small> : <Resto h={h} mes={mes} />}</span>
        {!celular && <Conta i={i} />}
      </header>
      {celular
        ? <Painel rotulo={`Dias de ${i.titulo}`} titulo={i.titulo} folha gatilho={<Gat className="hb-toca" aria-label={`Abrir ${i.titulo}`}><Calendario i={i} mes={mes} mini /></Gat>}>{() => <div className="mn hb-folha" style={cor}><Calendario i={i} mes={mes} marcar={tocar} sel={mes ? null : sel} />{editor}<Fatos i={i} mes={mes} evoluir={evoluir} /></div>}</Painel>
        : <><Calendario i={i} mes={mes} marcar={tocar} sel={mes ? null : sel} mini />{editor}</>}
    </li>
  );
}

/** Editar: nome, ícone, meta e objetivo no lugar, como em Editar do Mês. */
function LinhaEdita({ h, objs, celular, mudar, mover, areaPor, excluir }: { h: Hab; objs: Obj[]; celular: boolean; mudar: Linha['mudar']; mover: (oid: string | null) => void; areaPor: (a: string) => void; excluir: () => void }) {
  const tom = useTom(), { i, o } = h;
  const por = (c: Partial<Item>) => mudar((x) => ({ ...x, ...c }));
  return (
    <li className="hb-ed" style={tom({ area: h.area })}>
      <Painel rotulo={`Ícone de ${i.titulo}`} titulo="Ícone" largura={276} alinhar="esquerda" folha={celular} gatilho={<Gat className="hb-ic" aria-label={`Trocar o ícone de ${i.titulo}`} title="Trocar o ícone"><IconeDeArea nome={iconeDe(i)} tamanho={18} estilo="contorno" /></Gat>}>
        {(f) => <div className="md-icones">{ICONES_DE_AREA.map(([n, r]) => <button key={n} type="button" className="nb" aria-label={r} title={r} aria-pressed={n === iconeDe(i)} onClick={() => { por({ icone: n }); f(); }}><IconeDeArea nome={n} tamanho={18} estilo="contorno" /></button>)}</div>}
      </Painel>
      <span className="mn-tit"><Campo valor={i.titulo} rotulo={`Nome de ${i.titulo}`} mudar={(titulo) => por({ titulo })} /></span>
      <span className="mn-it-nome hb-metas"><small>
        <span><Campo numero valor={i.compromisso ? String(i.compromisso) : ''} rotulo={`Meta de ${i.titulo}`} mudar={(x) => por({ compromisso: Math.min(diasDoMes(0).dias, Number(x)), antes: i.antes ?? i.compromisso })} /> dias no mês</span>
        {i.porDia && <span><Campo numero valor={i.porDia.meta ? String(i.porDia.meta) : ''} rotulo={`Meta do dia de ${i.titulo}`} mudar={(x) => mudar((y) => comLog({ ...y, porDia: { ...y.porDia!, meta: Number(x) } }, y.log))} /> {i.porDia.un} por dia</span>}
      </small></span>
      <span className="hb-onde">
        <Painel rotulo={`Objetivo de ${i.titulo}`} titulo="Objetivo" largura={280} alinhar="esquerda" folha={celular} gatilho={<Gat className="hb-obj" aria-label={`Objetivo de ${i.titulo}: ${o?.titulo ?? 'nenhum'}`}><span>{o?.titulo ?? 'Sem objetivo'}</span><Icone nome="chevd" tamanho={12} /></Gat>}>
          {(f) => <><Op rotulo="Sem objetivo" radio marcado={!o} aoPressionar={() => { mover(null); f(); }} />{objs.map((x) => <Op key={x.id} inicio={<IcArea a={areaDe(x)} />} rotulo={x.titulo} radio marcado={x.id === o?.id} aoPressionar={() => { mover(x.id); f(); }} />)}</>}
        </Painel>
        {!o && <SeletorArea area={h.area} titulo={i.titulo} celular={celular} mudar={areaPor} />}
      </span>
      <Menu gatilho={<BotaoIcone className="mn-mais" icone="more" rotulo={`Mais ações de ${i.titulo}`} tamanhoIcone={17} />} itens={[{ rotulo: 'Arquivar', icone: 'box', aoPressionar: excluir }, { rotulo: 'Excluir', icone: 'trash', perigo: true, aoPressionar: excluir }]} />
    </li>
  );
}

export function Habitos({ larg, forma, medida, dados, evoluir }: { larg: 'celular' | 'desktop'; forma: FormaHabitos; medida: FormaMedida; dados: Dados; evoluir: (id: string) => void }) {
  const celular = larg === 'celular';
  const { objs, setObjs, soltos, setSoltos } = dados;
  const [mes, setMes] = useState(0);
  const [editando, setEditando] = useState(false);
  const [criando, setCriando] = useState(false);
  const [aberto, setAberto] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ txt: string; desfazer: () => void; n: number } | null>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  useEffect(() => setAncora(raiz.current?.closest<HTMLElement>('.moldura') ?? null), []);
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(null), 5000); return () => clearTimeout(t); }, [aviso]);
  const avisar = (txt: string) => setAviso((a) => ({ txt, desfazer: () => { setObjs(objs); setSoltos(soltos); }, n: (a?.n ?? 0) + 1 }));
  /** Aplica `f` onde o hábito estiver; `null` o tira de lá. */
  const trocar = (id: string, f: (i: Item) => Item | null) => {
    const em = (xs: Item[]) => xs.flatMap((x) => (x.id === id ? (f(x) ?? []) : x));
    setObjs((xs) => xs.map((o) => (o.itens.some((x) => x.id === id) ? { ...o, itens: em(o.itens) } : o)));
    setSoltos(em);
  };
  const mudar = (id: string): Linha['mudar'] => (f, txt) => { if (txt) avisar(txt); trocar(id, f); };
  const mover = (h: Hab, oid: string | null) => {
    trocar(h.i.id, () => null);
    if (oid) setObjs((xs) => xs.map((o) => (o.id === oid ? { ...o, itens: [...o.itens, { ...h.i, area: undefined }] } : o)));
    else setSoltos((xs) => [...xs, { ...h.i, area: h.area }]);
  };
  const todos = habitosDe(dados);
  const lista = todos.flatMap((h) => { const i = noMes(h.i, mes); return i ? [{ ...h, i }] : []; });
  const { dia, dias } = diasDoMes(mes);
  const primeiro = new Date(HOJE.getFullYear(), HOJE.getMonth() + mes, 1).getDay();
  return (
    <Restam value={janelaMes().dias - janelaMes().dia + 1}><div ref={raiz} className="tela in mn hb" data-larg={larg}>
      <div className="tela-princ">
        <header className="in-topo">
          <div className="mn-titulo">
            <h2>{editando ? 'Editar hábitos' : 'Hábitos'}</h2>
            {editando ? <Botao tamanho="pequeno" aoPressionar={() => { setEditando(false); setCriando(false); setAviso(null); }}>Pronto</Botao> : (
              <span className="hb-nav">
                <button type="button" aria-label="Mês anterior" disabled={mes <= -MESES} onClick={() => { setMes(mes - 1); setAviso(null); }}><Icone nome="chev" tamanho={16} /></button>
                <b aria-live="polite">{nomeMes(mes)}</b>
                <button type="button" aria-label="Próximo mês" disabled={!mes} onClick={() => setMes(mes + 1)}><Icone nome="chev" tamanho={16} /></button>
                <button type="button" className="in-txt" disabled={!!mes} onClick={() => setEditando(true)}>Editar</button>
              </span>
            )}
          </div>
        </header>
        <div className="tela-lista in-corpo" key={editando ? 'e' : forma}>
          {editando ? (
            <>
              <ul className="mn-lista" aria-label="Hábitos">{todos.map((h) => <LinhaEdita key={h.i.id} h={h} objs={objs} celular={celular} mudar={mudar(h.i.id)} mover={(oid) => mover(h, oid)} areaPor={(area) => trocar(h.i.id, (x) => ({ ...x, area }))} excluir={() => { avisar(`${h.i.titulo} saiu da lista`); trocar(h.i.id, () => null); }} />)}</ul>
              {criando ? <Criador tipo="habito" area="" celular={celular} forma={medida} criar={(i, area) => setSoltos((xs) => [...xs, { ...i, area }])} fechar={() => setCriando(false)} /> : <div className="mn-add"><button type="button" className="nb" onClick={() => setCriando(true)}><Icone nome="plus" tamanho={14} />Hábito</button></div>}
            </>
          ) : forma === 'linha' ? (
            <>
              {!celular && <div className="mn-reg hb-cab" aria-hidden="true"><span /><span /><span className="mn-regua">{Array.from({ length: dias }, (_, k) => k + 1).map((d) => <small key={d} data-semana={d > 1 && (primeiro + d - 1) % 7 === 0 ? '' : undefined}>{d === 1 || (primeiro + d - 1) % 7 === 0 || (!mes && d === dia) ? (!mes && d === dia ? <b>{d}</b> : d) : ''}</small>)}</span></div>}
              <ul className="mn-lista" aria-label="Hábitos">{lista.map((h) => <EmLinha key={h.i.id} h={h} mes={mes} celular={celular} mudar={mudar(h.i.id)} evoluir={() => evoluir(h.i.id)} aberto={aberto === h.i.id} abrir={() => setAberto(aberto === h.i.id ? null : h.i.id)} />)}</ul>
            </>
          ) : <ul className="hb-blocos" aria-label="Hábitos">{lista.map((h) => <EmCalendario key={h.i.id} h={h} mes={mes} celular={celular} mudar={mudar(h.i.id)} evoluir={() => evoluir(h.i.id)} />)}</ul>}
        </div>
      </div>
      {aviso && ancora && createPortal(<div key={aviso.n} className="aviso-acao" role="status"><span>{aviso.txt}</span><Botao variante="fantasma" tamanho="pequeno" aoPressionar={() => { aviso.desfazer(); setAviso(null); }}>Desfazer</Botao></div>, ancora)}
    </div></Restam>
  );
}
