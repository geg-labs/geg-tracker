/* Lazer: o que se quer fazer para curtir, separado das tarefas, em três versões e dois lugares. As peças são as do Início. */
import { useState, type CSSProperties, type ReactNode } from 'react';
import { Abas, Botao, Icone } from '@geg-labs/react';
import { Op, Painel } from '../../src/tela/controles';
import { GlifoStatus } from '../../src/tela/status';
import { IconeDeArea, type NomeIconeArea } from '../../src/tela/icones';
import { SeletorIcone } from '../../src/tela/seletor-icone';
import { duracao } from '../../src/tela/inicio/grupos';
import { Gat } from '../../src/tela/mes/pecas';
import '../../src/tela/inicio/inicio.css';

export type Versao = 'A' | 'B' | 'C';
/** Aba própria no Início, ou junto das tarefas em Tempo livre. */
export type Lugar = 'aba' | 'junto';
export interface Coisa {
  id: string;
  nome: string;
  icone: NomeIconeArea;
  /** Quanto leva; vazio é qualquer tempo. */ min?: number;
  /** Feito uma vez, sai. Sem isso, fica para a próxima. */ uma?: boolean;
  /** Dias desde a última vez; vazio é nunca. */ ha?: number;
}
let n = 0;
const c = (nome: string, icone: NomeIconeArea, min?: number, ha?: number, uma?: boolean): Coisa => ({ id: `c${++n}`, nome, icone, min, ha, uma });
export const EXEMPLO = (): Coisa[] => [
  c('Ler um livro', 'book', 30, 2), c('Tocar violão', 'music', 30, 12), c('Caminhar no parque', 'arvore', 60, 6), c('Desenhar', 'lapis', 15, 20),
  c('Ligar para um amigo', 'conversa', 15, 9), c('Cozinhar algo novo', 'comida', 60), c('Ver um filme', 'filme', 120, 4), c('Montar o quebra-cabeça', 'ideia', undefined, 30),
  c('Conhecer o café novo do centro', 'cafe', 60, undefined, true), c('Assistir ao documentário sobre o mar', 'tv', 60, undefined, true), c('Montar uma playlist de viagem', 'fone', 15, undefined, true),
];
const TAREFAS = (): Coisa[] => [c('Trocar a lâmpada da varanda', 'home', 15, undefined, true), c('Pesquisar curso de inglês', 'idioma', 30, undefined, true), c('Limpar o armazenamento do computador', 'computador', 45, undefined, true)];
const IDEIAS: [string, NomeIconeArea, number?][] = [['Ler', 'book', 30], ['Ouvir música', 'fone', 15], ['Caminhar', 'corrida', 30], ['Cozinhar', 'comida', 60], ['Desenhar', 'lapis', 15], ['Ligar para alguém', 'conversa', 15], ['Jogar', 'jogo'], ['Ver um filme', 'filme', 120]];

/** Primeiro o que faz mais tempo que não aparece; a cada três, uma das que se faz uma vez só. */
function fila(xs: Coisa[], min: number | null) {
  const cabe = xs.filter((x) => min == null || (x.min != null && x.min <= min));
  const gosto = cabe.filter((x) => !x.uma).sort((a, b) => (b.ha ?? 999) - (a.ha ?? 999)), tar = cabe.filter((x) => x.uma), r: Coisa[] = [];
  while (gosto.length || tar.length) r.push(...gosto.splice(0, 2), ...tar.splice(0, 1));
  return r;
}

/* ------------------------------------------------------------------ peças */
function Tempos({ min, setMin, rotulo = 'Quanto tempo você tem', todos = 'Qualquer', ops = [15, 30, 60] }: { min: number | null; setMin: (m: number | null) => void; rotulo?: string; todos?: string; ops?: number[] }) {
  return (
    <div className="in-tempos" role="group" aria-label={rotulo}>
      {[null, ...ops].map((v) => <button key={v ?? 0} type="button" aria-pressed={min === v} onClick={() => setMin(v)}>{v == null ? todos : duracao(v)}</button>)}
    </div>
  );
}
interface P { xs: Coisa[]; por: (f: (xs: Coisa[]) => Coisa[]) => void; fiz: (x: Coisa) => void; celular: boolean }

function Forma({ x, p, fechar }: { x?: Coisa; p: P; fechar: () => void }) {
  const [v, setV] = useState<Coisa>(x ?? { id: '', nome: '', icone: 'star' }), [ic, setIc] = useState(false);
  const mudar = (m: Partial<Coisa>) => setV({ ...v, ...m });
  if (ic) return <SeletorIcone valor={v.icone} aoEscolher={(icone) => { mudar({ icone }); setIc(false); }} />;
  const salvar = () => {
    if (!v.nome.trim()) return;
    p.por((xs) => (x ? xs.map((y) => (y.id === x.id ? v : y)) : [...xs, { ...v, nome: v.nome.trim(), id: `n${Date.now()}` }])); fechar();
  };
  return (
    <form className="tl-forma" onSubmit={(e) => { e.preventDefault(); salvar(); }}>
      <div className="tl-nome">
        <button type="button" className="in-mais" aria-label="Trocar o ícone" title="Trocar o ícone" onClick={() => setIc(true)}><IconeDeArea nome={v.icone} tamanho={18} estilo="contorno" /></button>
        <input autoFocus aria-label="Nome" placeholder="O que você quer fazer?" value={v.nome} onChange={(e) => mudar({ nome: e.target.value })} />
      </div>
      <div><span className="tl-rot">Quanto leva</span><Tempos min={v.min ?? null} setMin={(m) => mudar({ min: m ?? undefined })} rotulo="Quanto leva" todos="Livre" ops={[15, 30, 60, 120]} /></div>
      <Op rotulo="É uma vez só" marcado={!!v.uma} aoPressionar={() => mudar({ uma: !v.uma })} />
      <div className="tl-fim">
        {x && <Botao tamanho="pequeno" variante="fantasma" aoPressionar={() => { p.por((xs) => xs.filter((y) => y.id !== x.id)); fechar(); }}>Tirar</Botao>}
        <Botao tamanho="pequeno" desativado={!v.nome.trim()} aoPressionar={salvar}>Salvar</Botao>
      </div>
    </form>
  );
}
const Editar = ({ x, p, children }: { x?: Coisa; p: P; children: ReactNode }) => (
  <Painel rotulo={x ? `Mudar ${x.nome}` : 'Adicionar à lista'} titulo={p.celular ? (x ? 'Mudar' : 'Adicionar') : undefined} largura={300} folha={p.celular} gatilho={children as never}>
    {(f) => <Forma x={x} p={p} fechar={f} />}
  </Painel>
);
/** A linha: o círculo marca que fez, o nome abre para mudar. */
const Linha = ({ x, p, fim }: { x: Coisa; p: P; fim?: ReactNode }) => (
  <li>
    <button type="button" className="tl-ok" aria-label={`Fiz: ${x.nome}`} title="Fiz" onClick={() => p.fiz(x)}><GlifoStatus s="todo" tam={18} /></button>
    <IconeDeArea nome={x.icone} tamanho={17} estilo="contorno" />
    <Editar x={x} p={p}><Gat className="nb tl-tit">{x.nome}</Gat></Editar>
    {x.min != null && <small>{duracao(x.min)}</small>}
    {fim}
  </li>
);
const Mais = ({ p }: { p: P }) => <Editar p={p}><Gat className="nb tl-mais"><Icone nome="plus" tamanho={15} />Adicionar</Gat></Editar>;
function Secao({ titulo, q, lado, children }: { titulo: string; q?: number; lado?: ReactNode; children: ReactNode }) {
  return <section className="in-sec" aria-label={titulo}><header><h3>{titulo}{!!q && <small>{q}</small>}</h3>{lado}</header>{children}</section>;
}
function Recolhida({ titulo, q, children }: { titulo: string; q: number; children: ReactNode }) {
  const [ab, setAb] = useState(false);
  return (
    <>
      <button type="button" className="in-outras" aria-expanded={ab} onClick={() => setAb(!ab)}><Icone nome="chev" tamanho={14} />{titulo} <small>{q}</small></button>
      {ab && children}
    </>
  );
}
/** Começar do zero: escolher entre ideias comuns é mais fácil que lembrar. */
function Comecar({ p }: { p: P }) {
  return (
    <>
      <h3 className="in-pergunta">O que você gosta de fazer para relaxar?</h3>
      <ul className="tl-ideias">
        {IDEIAS.map(([nome, icone, min]) => {
          const tem = p.xs.some((x) => x.nome === nome);
          return <li key={nome}><IconeDeArea nome={icone} tamanho={17} estilo="contorno" /><span>{nome}</span>
            <button type="button" className="in-mais in-marca" aria-pressed={tem} aria-label={`Gosto de ${nome.toLowerCase()}`} onClick={() => p.por((xs) => (tem ? xs.filter((x) => x.nome !== nome) : [...xs, c(nome, icone, min)]))}><Icone nome={tem ? 'check' : 'plus'} tamanho={15} /></button></li>;
        })}
      </ul>
      <Mais p={p} />
    </>
  );
}

/* ------------------------------------------------------------------ as versões */
const Trocar = ({ on, children }: { on: () => void; children: ReactNode }) => <button type="button" className="in-txt tl-trocar" onClick={on}><Icone nome="refresh" tamanho={15} />{children}</button>;
const Nada = ({ children }: { children: ReactNode }) => <p className="in-nada">{children}</p>;

function Tres({ p, min }: { p: P; min: number | null }) {
  const [de, setDe] = useState(0), f = fila(p.xs, min), k = f.length ? de % f.length : 0;
  const tres = [...f, ...f].slice(k, k + Math.min(3, f.length));
  if (!f.length) return <Nada>Nada da sua lista cabe nesse tempo.</Nada>;
  return <><ul className="tl-lista" key={`${k}${min}`}>{tres.map((x) => <Linha key={x.id} x={x} p={p} />)}</ul>{f.length > 3 && <Trocar on={() => setDe(k + 3)}>Ver outras</Trocar>}</>;
}
function Uma({ p, min }: { p: P; min: number | null }) {
  const [de, setDe] = useState(0), [indo, setIndo] = useState<string | null>(null), f = fila(p.xs, min);
  const x = p.xs.find((y) => y.id === indo) ?? f[de % (f.length || 1)];
  if (!x) return <Nada>Nada da sua lista cabe nesse tempo.</Nada>;
  const vai = x.id === indo;
  return (
    <div className="tl-uma" key={x.id}>
      <IconeDeArea nome={x.icone} tamanho={34} estilo="contorno" />
      <h3>{x.nome}</h3>
      <small>{vai ? 'Bom proveito.' : x.min != null ? duracao(x.min) : 'O tempo que quiser'}</small>
      <div>
        <Botao variante="fantasma" aoPressionar={() => (vai ? setIndo(null) : setDe(de + 1))}>{vai ? 'Voltar' : 'Outra'}</Botao>
        <Botao aoPressionar={() => { if (vai) { p.fiz(x); setIndo(null); } else setIndo(x.id); }}>{vai ? 'Fiz' : 'Vou fazer'}</Botao>
      </div>
    </div>
  );
}
function Tudo({ p, min }: { p: P; min: number | null }) {
  const [sorte, setSorte] = useState<string | null>(null), f = fila(p.xs, min);
  const bloco = (titulo: string, xs: Coisa[], lado?: ReactNode) => xs.length > 0 && <Secao titulo={titulo} lado={lado}><ul className="tl-lista" data-sorte={sorte ? '' : undefined}>{xs.map((x) => <div key={x.id} data-ela={x.id === sorte ? '' : undefined}><Linha x={x} p={p} /></div>)}</ul></Secao>;
  const sortear = () => { const o = f.filter((x) => x.id !== sorte); setSorte(o[Math.floor(Math.random() * o.length)]?.id ?? null); };
  return (
    <>
      {bloco('Sempre que der', f.filter((x) => !x.uma), f.length > 1 && <Trocar on={sortear}>Escolher por mim</Trocar>)}
      {bloco('Quero fazer uma vez', f.filter((x) => x.uma))}
      {!f.length && <Nada>Nada da sua lista cabe nesse tempo.</Nada>}
      <Mais p={p} />
    </>
  );
}

const PARTES = [['hoje', 'Hoje', 'sun'], ['semana', 'Semana', 'cal'], ['replanejar', 'Replanejar', 'refresh'], ['tempo', 'Tempo livre', 'timer'], ['lazer', 'Lazer', 'heart'], ['feitas', 'Feitas', 'check']] as const;
/** Como já é no app: as tarefas que cabem no tempo que se tem. */
function Tarefas({ min }: { min: number | null }) {
  const [ts] = useState(TAREFAS), xs = ts.filter((x) => min == null || x.min! <= min);
  return <ul className="tl-lista">{xs.map((x) => <li key={x.id}><GlifoStatus s="todo" tam={18} /><IconeDeArea nome={x.icone} tamanho={17} estilo="contorno" /><span className="tl-tit">{x.nome}</span><small>{duracao(x.min!)}</small><button type="button" className="in-mais" aria-label={`Pôr ${x.nome} no plano de hoje`} title="Pôr no plano de hoje"><Icone nome="plus" tamanho={16} /></button></li>)}</ul>;
}
export function Lazer({ nome: nomeDela, versao, lugar, celular, vazio }: { nome: string; versao: Versao; lugar: Lugar; celular: boolean; vazio: boolean }) {
  const [xs, setXs] = useState<Coisa[]>(() => (vazio ? [] : EXEMPLO())), [min, setMin] = useState<number | null>(null), [oque, setOque] = useState<'tarefas' | 'lazer'>('lazer');
  const [comecando, setComecando] = useState(vazio), [parte, setParte] = useState<string>(lugar === 'aba' ? 'lazer' : 'tempo'), [aviso, setAviso] = useState<{ txt: string; volta: () => void; n: number } | null>(null);
  const avisar = (txt: string, volta: () => void) => setAviso({ txt, volta, n: (aviso?.n ?? 0) + 1 });
  const p: P = { xs, por: setXs, celular, fiz: (x) => { setXs((ys) => (x.uma ? ys.filter((y) => y.id !== x.id) : ys.map((y) => (y.id === x.id ? { ...y, ha: 0 } : y)))); avisar(x.uma ? 'Feito, saiu da lista' : 'Feito', () => setXs(xs)); } };
  const minha = <ul className="tl-lista">{xs.map((x) => <Linha key={x.id} x={x} p={p} />)}</ul>;
  const lazer = comecando ? (
    <><Comecar p={p} />{xs.length > 0 && <div className="tl-fim"><Botao tamanho="pequeno" aoPressionar={() => setComecando(false)}>Pronto</Botao></div>}</>
  ) : (
    <>
      <Tempos min={min} setMin={setMin} />
      {versao === 'A' ? <Tres p={p} min={min} /> : versao === 'B' ? <Uma p={p} min={min} /> : <Tudo p={p} min={min} />}
      {versao !== 'C' && <Recolhida titulo="Minha lista" q={xs.length}>{minha}<Mais p={p} /></Recolhida>}
    </>
  );
  const tempo = <><Tempos min={min} setMin={setMin} /><Tarefas min={min} /></>;
  const partes = PARTES.filter(([v]) => v !== 'lazer' || lugar === 'aba').map(([v, nome, ic]) => [v, v === 'lazer' ? nomeDela : nome, ic] as const);
  return (
    <div className="tela in" data-larg={celular ? 'celular' : 'desktop'} style={{ '--recuo-titulo': '22px' } as CSSProperties}>
      <div className="tela-princ">
        <header className="in-topo">
          <h2>Quarta, 30 de dezembro</h2>
          <Abas rotulo="Partes do Início" valor={parte} aoMudar={(v) => setParte(v)} abas={partes.map(([v, nome, ic]) => ({ valor: v, rotulo: (celular ? <span className="in-aba"><Icone nome={ic} tamanho={18} /><span className={v === parte ? 'in-aba-nome' : 'geg-oculto'}>{nome}</span></span> : <span className="in-aba">{nome}</span>) as unknown as string }))} />
        </header>
        <div className="tela-lista in-corpo tl">
          {parte === 'lazer' ? lazer : parte !== 'tempo' ? <Nada>Esta parte continua como está no app.</Nada> : lugar === 'aba' ? tempo : (
            <>
              <div className="tl-oque" role="group" aria-label="O que mostrar">{(['tarefas', 'lazer'] as const).map((v) => <button key={v} type="button" aria-pressed={oque === v} onClick={() => setOque(v)}>{v === 'lazer' ? nomeDela : 'Tarefas'}</button>)}</div>
              {oque === 'lazer' ? lazer : tempo}
            </>
          )}
        </div>
      </div>
      {aviso && <div key={aviso.n} className="aviso-acao" role="status"><span>{aviso.txt}</span><Botao variante="fantasma" tamanho="pequeno" aoPressionar={() => { aviso.volta(); setAviso(null); }}>Desfazer</Botao></div>}
    </div>
  );
}
