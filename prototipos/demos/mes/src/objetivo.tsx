/* Seis jeitos de criar um objetivo. Todos usam as mesmas peças: título, motivo, área, prioridade e o criador de itens. */
import { useContext, useState, type ReactNode } from 'react';
import { Botao, Icone } from '@geg-labs/react';
import { IcArea, Janela, Op, Painel } from '../../src/tela/controles';
import { AREAS } from '../../src/tela/dados';
import { IconeDeArea, type NomeIconeArea } from '../../src/tela/icones';
import { janelaMes } from '../../src/tela/mes/ritmo';
import { IndicadorPrio, NIVEIS } from '../../src/tela/prioridade';
import { Adicionar, porSemana, Props, Restam, tarefaVazia } from './criador';
import { fmt } from './contas';
import { id, type Item, type Obj } from './dados';
import { lerMedida, type FormaMedida } from './medida';
import { areaDe, Gat, Marca } from './pecas';

export type FormaObj = 'linha' | 'janela' | 'passos' | 'pagina' | 'modelos' | 'texto';
type R = Obj;
export const vazio = (): R => ({ id: id(), titulo: '', area: '', prio: null, itens: [] });
interface P { r: R; por: (c: Partial<R>) => void; celular: boolean; forma: FormaMedida }

export const resumo = (i: Item) => (i.tipo === 'tarefa' ? '' : i.tipo === 'habito' ? `${i.porDia ? `${fmt(i.porDia.meta)} ${i.porDia.un} por dia, ` : ''}${i.compromisso} dias no mês` : `${fmt(i.compromisso)} ${i.unidade}`);
const Titulo = ({ r, por, dica = 'O que você quer alcançar?', enter }: Pick<P, 'r' | 'por'> & { dica?: string; enter?: () => void }) => <input className="ob-tit" autoFocus aria-label="Nome do objetivo" placeholder={dica} value={r.titulo} onChange={(e) => por({ titulo: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); enter?.(); } }} />;
const Motivo = ({ r, por, foco }: Pick<P, 'r' | 'por'> & { foco?: boolean }) => <textarea className="ob-mot" rows={1} autoFocus={foco} aria-label="Motivo" placeholder="Por que isso importa? (opcional)" value={r.motivacao ?? ''} onChange={(e) => por({ motivacao: e.target.value })} />;
const Chips = ({ r, por, celular }: P) => <Props t={{ ...tarefaVazia(r.area), prio: r.prio }} celular={false} ids={['area', 'prio']} mudar={(c) => por({ ...(c.area != null && { area: c.area }), ...('prio' in c && { prio: c.prio! }) })} key={String(celular)} />;
export function Itens({ r, por, celular, forma }: P) {
  return (
    <div className="ob-itens">
      <ul>
        {r.itens.map((i) => (
          <li key={i.id} style={{ '--cor': 'var(--geg-texto-2)' } as React.CSSProperties}><Marca i={i} /><span>{i.titulo}</span><small>{resumo(i)}</small><button type="button" className="nb" aria-label={`Tirar ${i.titulo}`} onClick={() => por({ itens: r.itens.filter((x) => x.id !== i.id) })}><Icone nome="x" tamanho={14} /></button></li>
        ))}
      </ul>
      <Adicionar area={r.area} celular={celular} forma={forma} criar={(i) => por({ itens: [...r.itens, i] })} />
    </div>
  );
}
const Formulario = (p: P) => <div className="ob-form"><Titulo {...p} /><Motivo {...p} /><Chips {...p} /><h4>O que faz parte</h4><Itens {...p} /></div>;

/* 3 · uma pergunta por vez */
const PERGUNTAS = ['O que você quer alcançar?', 'Por que isso importa?', 'De que área é, e quão urgente?', 'O que faz parte?'];
function Passo({ n, ...p }: P & { n: number; enter: () => void }) {
  if (n === 0) return <Titulo {...p} dica="Correr 10 km" />;
  if (n === 1) return <Motivo {...p} foco />;
  if (n === 3) return <Itens {...p} />;
  return (
    <div className="ob-ap">
      <div>{AREAS.map((a) => <Op key={a.id} inicio={<IcArea a={a} />} rotulo={a.nome} radio marcado={p.r.area === a.id} aoPressionar={() => p.por({ area: a.id })} />)}</div>
      <div>{NIVEIS.map((x) => <Op key={x.p} inicio={<IndicadorPrio p={x.p} />} rotulo={x.rotulo} radio marcado={p.r.prio === x.p} aoPressionar={() => p.por({ prio: x.p })} />)}</div>
    </div>
  );
}

/* 5 · modelos */
const T = (titulo: string): Item => ({ id: id(), titulo, tipo: 'tarefa', feito: 0, log: [], compromisso: 1 });
const Q = (titulo: string, compromisso: number, unidade: string, passo: number | undefined, icone: NomeIconeArea): Item => ({ id: id(), titulo, tipo: 'quantidade', feito: 0, log: [], compromisso, unidade, passo, icone });
const H = (titulo: string, compromisso: number, icone: NomeIconeArea): Item => ({ id: id(), titulo, tipo: 'habito', feito: 0, log: [], compromisso, unidade: 'dias', icone });
const MODELOS: [NomeIconeArea, string, string, string, () => Item[]][] = [
  ['estudo', 'Aprender algo', 'aulas, prática e um teste no fim', 'estudos', () => [Q('Aulas', 8, 'aulas', 1, 'estudo'), H('Praticar 15 minutos', 20, 'conversa'), T('Fazer um teste no fim do mês')]],
  ['dinheiro', 'Juntar dinheiro', 'valor a guardar e gastos a cortar', 'financas', () => [Q('Guardar', 1000, 'reais', undefined, 'dinheiro'), T('Cortar um gasto fixo'), H('Anotar os gastos', 31, 'note')]],
  ['esporte', 'Cuidar do corpo', 'treinos, sono e exames', 'saude', () => [H('Treinar', 12, 'esporte'), H('Dormir 8 horas', 20, 'moon'), T('Marcar os exames')]],
  ['flame', 'Criar uma rotina', 'um hábito e o que facilita', 'pessoas', () => [H('O novo hábito', 20, 'flame'), T('Preparar o que precisa na véspera')]],
  ['trabalho', 'Terminar um projeto', 'etapas até a entrega', 'carreira', () => [T('Definir o que é pronto'), T('Primeira versão'), T('Revisar'), T('Entregar')]],
  ['book', 'Ler mais', 'páginas ou livros no mês', 'estudos', () => [Q('Ler', 300, 'páginas', 10, 'book'), T('Escolher o próximo livro')]],
];

/* 6 · escrever tudo */
const semMarca = (l: string) => l.replace(/^\s*[-*•]\s*/, '').trim();
/** Cada linha vira um item: frequência é hábito, número com unidade é progresso, o resto é tarefa. */
export function lerItem(l: string, n: number, restam: number): Item | null {
  const t = semMarca(l);
  if (!t) return null;
  const base = { id: `txt${n}`, titulo: t, feito: 0, log: [], compromisso: 1 };
  const sem = /(\d+)\s*(x|vezes|dias)?\s*(por|na)\s+semana/i.exec(t), d = /(\d+)\s*dias/i.exec(t);
  const limpo = (re: RegExp) => t.replace(re, '').replace(/[\s,]+$/, '').trim() || t;
  if (/tod(o|os os) dias?/i.test(t)) return { ...base, titulo: limpo(/tod(o|os os) dias?/i), tipo: 'habito', compromisso: restam, unidade: 'dias' };
  if (sem) return { ...base, titulo: limpo(/(\d+)\s*(x|vezes|dias)?\s*(por|na)\s+semana/i), tipo: 'habito', compromisso: porSemana(Number(sem[1]), restam), unidade: 'dias' };
  if (d) return { ...base, titulo: limpo(/(\d+)\s*dias/i), tipo: 'habito', compromisso: Math.min(restam, Number(d[1])), unidade: 'dias' };
  const m = lerMedida(t);
  return m ? { ...base, tipo: 'quantidade', compromisso: m.meta, unidade: m.un, passo: m.passo } : { ...base, tipo: 'tarefa' };
}
const EXEMPLO = 'Correr 10 km sem parar\nTreinar 3 vezes por semana\nCorrer 60 km\nComprar um tênis';
function Texto({ r, por, t, setT, celular, forma }: P & { t: string; setT: (t: string) => void }) {
  const restam = useContext(Restam);
  const mudar = (x: string) => {
    setT(x);
    const [tit = '', ...ls] = x.split('\n');
    por({ titulo: tit.trim(), itens: ls.map((l, k) => lerItem(l, k, restam)).filter((i) => i != null) });
  };
  return (
    <div className="ob-texto">
      <textarea autoFocus aria-label="Escreva o objetivo" rows={5} placeholder={EXEMPLO} value={t} onChange={(e) => mudar(e.target.value)} />
      <div aria-live="polite">
        <b data-vazio={r.titulo ? undefined : ''}>{r.titulo || 'A primeira linha é o objetivo'}</b>
        {r.itens.length ? <ul>{r.itens.map((i) => <li key={i.id} style={{ '--cor': 'var(--geg-texto-2)' } as React.CSSProperties}><Marca i={i} /><span>{i.titulo}</span><small>{resumo(i) || 'tarefa'}</small></li>)}</ul> : <p>As outras viram tarefas, tarefas com progresso ou hábitos.</p>}
        <Chips r={r} por={por} celular={celular} forma={forma} />
      </div>
    </div>
  );
}

/** 4 · a página do objetivo, no lugar da lista. Sai salvando. */
export function Pagina({ celular, forma, r, por }: P): ReactNode {
  return (
    <article className="ob-pag">
      <span className="ob-ic"><IcArea a={areaDe(r)} tam={26} /></span>
      <Formulario r={r} por={por} celular={celular} forma={forma} />
    </article>
  );
}

export function NovoObjetivo({ como, celular, forma, criar, abrirPagina }: { como: FormaObj; celular: boolean; forma: FormaMedida; criar: (o: Obj) => void; abrirPagina: () => void }) {
  const [r, setR] = useState<R | null>(null);
  const restam = useContext(Restam);
  const [n, setN] = useState(0);
  const [modelo, setModelo] = useState(false);
  const [t, setT] = useState('');
  const por = (c: Partial<R>) => setR((x) => ({ ...(x ?? vazio()), ...c }));
  const abrir = () => { if (como === 'pagina') return abrirPagina(); setN(0); setT(''); setModelo(false); setR(vazio()); };
  const sair = () => setR(null);
  const enviar = () => { if (!r?.titulo.trim()) return; const dia = janelaMes().dia; criar({ ...r, titulo: r.titulo.trim(), itens: r.itens.map((i) => ({ ...i, desde: dia })) }); sair(); };
  const botao = <button type="button" className="cr-linha mn-nova" onClick={abrir}><span className="cr-mais"><Icone nome="plus" tamanho={16} /></span>Novo objetivo</button>;
  if (!r) return botao;
  const p: P = { r, por, celular, forma };
  const pronto = <Botao tamanho="pequeno" desativado={!r.titulo.trim()} aoPressionar={enviar}>Criar objetivo</Botao>;
  if (como === 'linha')
    return (
      <div className="cr cr--linha mn-nova" onKeyDown={(e) => e.key === 'Escape' && sair()}>
        <div className="cr-campo"><span className="cr-mais"><Icone nome="plus" tamanho={16} /></span><input autoFocus aria-label="Nome do objetivo" placeholder="Novo objetivo" value={r.titulo} onChange={(e) => por({ titulo: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') enviar(); }} /><Botao tamanho="pequeno" className="cr-criar" desativado={!r.titulo.trim()} aoPressionar={enviar}>Criar</Botao><button type="button" className="nb md-fecha" aria-label="Fechar" onClick={sair}><Icone nome="x" tamanho={15} /></button></div>
        <div className="cr-chips mn-dupla"><Chips {...p} /><Painel rotulo="Motivo" titulo="Por que isso importa?" largura={300} alinhar="esquerda" folha={celular} gatilho={<Gat className="cr-chip" data-vazio={r.motivacao ? undefined : ''}><Icone nome="heart" tamanho={13} /><span className="cr-chip-txt">{r.motivacao || 'Motivo'}</span></Gat>}><div className="ob-motp"><Motivo {...p} foco /></div></Painel></div>
      </div>
    );
  if (como === 'passos') {
    const fim = n === PERGUNTAS.length - 1, ir = () => { if (n > 0 || r.titulo.trim()) (fim ? enviar : () => setN(n + 1))(); };
    return (
      <>
        {botao}
        <Janela titulo={PERGUNTAS[n]} celular={celular} aoFechar={sair} classe="mnj mnj--passos" rodape={<>
          <span className="ob-pontos" role="img" aria-label={`Passo ${n + 1} de ${PERGUNTAS.length}`}>{PERGUNTAS.map((q, k) => <i key={q} data-ok={k <= n ? '' : undefined} />)}</span>
          {n > 0 && <Botao variante="fantasma" neutro tamanho="pequeno" aoPressionar={() => setN(n - 1)}>Voltar</Botao>}
          <Botao tamanho="pequeno" desativado={!r.titulo.trim()} aoPressionar={ir}>{fim ? 'Criar objetivo' : 'Continuar'}</Botao>
        </>}><Passo key={n} n={n} {...p} enter={ir} /></Janela>
      </>
    );
  }
  const escolher = como === 'modelos' && !modelo;
  return (
    <>
      {botao}
      <Janela titulo={escolher ? 'Começar por um modelo' : 'Novo objetivo'} celular={celular} aoFechar={sair} classe={`mnj${como === 'texto' ? ' mnj--larga' : ''}`} rodape={escolher ? <Botao variante="fantasma" neutro tamanho="pequeno" aoPressionar={() => setModelo(true)}>Começar em branco</Botao> : <><span className="rp-esp" />{pronto}</>}>
        {escolher ? (
          <div className="ob-mods">{MODELOS.map(([ic, nome, sub, area, itens]) => <button key={nome} type="button" className="nb" onClick={() => { por({ titulo: nome, area, itens: itens().map((i) => (i.tipo === 'habito' ? { ...i, compromisso: Math.max(1, Math.round((i.compromisso * restam) / 31)) } : i)) }); setModelo(true); }}><IconeDeArea nome={ic} tamanho={20} estilo="contorno" /><span><b>{nome}</b><small>{sub}</small></span><Icone nome="chev" tamanho={14} /></button>)}</div>
        ) : como === 'texto' ? <Texto {...p} t={t} setT={setT} /> : <Formulario {...p} />}
      </Janela>
    </>
  );
}
