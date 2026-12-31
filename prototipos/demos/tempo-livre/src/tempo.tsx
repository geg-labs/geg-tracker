/* Na aba Tempo livre: o que se quer fazer por gosto e as tarefas que cabem, em três arranjos. As peças são as do Início. */
import { useState, type CSSProperties, type ReactNode } from 'react';
import { Abas, Botao, Icone } from '@geg-labs/react';
import { Op, Painel } from '../../src/tela/controles';
import { GlifoStatus } from '../../src/tela/status';
import { IconeDeArea, type NomeIconeArea } from '../../src/tela/icones';
import { SeletorIcone } from '../../src/tela/seletor-icone';
import { duracao } from '../../src/tela/inicio/grupos';
import { Gat } from '../../src/tela/mes/pecas';
import '../../src/tela/inicio/inicio.css';

/** A: uma seção embaixo da outra. B: lado a lado no computador. C: o título troca entre as duas. */
export type Versao = 'A' | 'B' | 'C';
export interface Coisa {
  id: string;
  nome: string;
  icone: NomeIconeArea;
  /** Quanto leva; vazio é qualquer tempo. */ min?: number;
  /** Feito uma vez, sai. Sem isso, fica para a próxima. */ uma?: boolean;
  /** Uma tarefa comum. */ tarefa?: boolean;
  /** Tarefa que também aparece em Pra mim. */ gosto?: boolean;
  /** Dias desde a última vez; vazio é nunca. */ ha?: number;
}
let n = 0;
const c = (nome: string, icone: NomeIconeArea, min?: number, ha?: number, uma?: boolean): Coisa => ({ id: `c${++n}`, nome, icone, min, ha, uma });
const t = (nome: string, icone: NomeIconeArea, min: number, gosto?: boolean): Coisa => ({ ...c(nome, icone, min, undefined, true), tarefa: true, gosto });
export const EXEMPLO = (): Coisa[] => [
  c('Ler um livro', 'book', 30, 2), c('Tocar violão', 'music', 30, 12), c('Caminhar no parque', 'arvore', 60, 6), c('Desenhar', 'lapis', 15, 20),
  c('Ligar para um amigo', 'conversa', 15, 9), c('Cozinhar algo novo', 'comida', 60), c('Ver um filme', 'filme', 120, 4), c('Montar o quebra-cabeça', 'ideia', undefined, 30),
  c('Conhecer o café novo do centro', 'cafe', 60, undefined, true),
  t('Trocar a lâmpada da varanda', 'home', 15), t('Escolher as fotos da viagem', 'img', 30, true), t('Pesquisar curso de inglês', 'idioma', 30), t('Plantar os temperos', 'planta', 60, true), t('Limpar o armazenamento do computador', 'computador', 45),
];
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
interface P { nome: string; xs: Coisa[]; por: (f: (xs: Coisa[]) => Coisa[]) => void; fiz: (x: Coisa) => void; avisar: (t: string) => void; celular: boolean }

function Forma({ x, p, fechar }: { x?: Coisa; p: P; fechar: () => void }) {
  return x?.tarefa ? <Op inicio={<Icone nome="heart" tamanho={15} />} rotulo={p.nome} marcado={!!x.gosto} aoPressionar={() => { p.por((xs) => xs.map((y) => (y.id === x.id ? { ...y, gosto: !y.gosto } : y))); fechar(); }} /> : <FormaGosto x={x} p={p} fechar={fechar} />;
}
function FormaGosto({ x, p, fechar }: { x?: Coisa; p: P; fechar: () => void }) {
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
  <Painel rotulo={x ? `Mudar ${x.nome}` : 'Adicionar à lista'} titulo={p.celular ? (x ? 'Mudar' : 'Adicionar') : undefined} largura={x?.tarefa ? 200 : 300} alinhar="esquerda" folha={p.celular} gatilho={children as never}>
    {(f) => <Forma x={x} p={p} fechar={f} />}
  </Painel>
);
/** A linha: o círculo marca que fez, o nome abre para mudar. */
const Linha = ({ x, p, fim, marca }: { x: Coisa; p: P; fim?: ReactNode; /** Mostra que também é de gosto. */ marca?: boolean }) => (
  <li>
    <button type="button" className="tl-ok" aria-label={`Fiz: ${x.nome}`} title="Fiz" onClick={() => p.fiz(x)}><GlifoStatus s="todo" tam={18} /></button>
    <IconeDeArea nome={x.icone} tamanho={17} estilo="contorno" />
    <Editar x={x} p={p}><Gat className="nb tl-tit">{x.nome}</Gat></Editar>
    {marca && x.gosto && <span className="tl-marca" title={p.nome}><Icone nome="heart" tamanho={13} /></span>}
    {x.min != null && <small>{duracao(x.min)}</small>}
    {fim}
  </li>
);
const Mais = ({ p }: { p: P }) => <Editar p={p}><Gat className="nb tl-mais"><Icone nome="plus" tamanho={15} />Adicionar</Gat></Editar>;
const Nada = ({ children }: { children: ReactNode }) => <p className="in-nada">{children}</p>;

/* ------------------------------------------------------------------ as duas partes */
/** O cabeçalho leva tudo o que é da seção: trocar as três e ver a lista inteira. */
function Cab({ titulo, girar, girarNome, lado }: { titulo: ReactNode; girar?: () => void; girarNome?: string; lado?: ReactNode }) {
  return <header className="tl-cab">{titulo}{girar && <button type="button" className="in-mais" aria-label={girarNome} title={girarNome} onClick={girar}><Icone nome="refresh" tamanho={15} /></button>}{lado}</header>;
}
const Txt = ({ on, children }: { on: () => void; children: ReactNode }) => <button type="button" className="in-txt tl-lado" onClick={on}>{children}</button>;

function PraMim({ p, min, titulo, vazio }: { p: P; min: number | null; titulo: ReactNode; vazio: boolean }) {
  const [de, setDe] = useState(0), [todas, setTodas] = useState(false), [comecando, setComecando] = useState(vazio);
  const minhas = p.xs.filter((x) => !x.tarefa || x.gosto);
  if (comecando) {
    const k = (de * 4) % IDEIAS.length;
    return (
      <section className="in-sec" aria-label={p.nome}>
        <Cab titulo={titulo} girar={() => setDe(de + 1)} girarNome="Outras ideias" lado={minhas.some((x) => !x.tarefa) && <Txt on={() => setComecando(false)}>Pronto</Txt>} />
        <p className="in-nada tl-per">O que você gosta de fazer?</p>
        <ul className="tl-ideias" key={k}>
          {IDEIAS.slice(k, k + 4).map(([nome, icone, m]) => {
            const tem = p.xs.some((x) => x.nome === nome);
            return <li key={nome}><IconeDeArea nome={icone} tamanho={17} estilo="contorno" /><span>{nome}</span><button type="button" className="in-mais in-marca" aria-pressed={tem} aria-label={`Gosto de ${nome.toLowerCase()}`} onClick={() => p.por((xs) => (tem ? xs.filter((x) => x.nome !== nome) : [...xs, c(nome, icone, m)]))}><Icone nome={tem ? 'check' : 'plus'} tamanho={15} /></button></li>;
          })}
        </ul>
        <Mais p={p} />
      </section>
    );
  }
  const f = fila(minhas, min), k = f.length ? de % f.length : 0, tres = [...f, ...f].slice(k, k + Math.min(3, f.length)), sobra = f.length > 3;
  return (
    <section className="in-sec" aria-label={p.nome}>
      <Cab titulo={titulo} girar={sobra && !todas ? () => setDe(k + 3) : undefined} girarNome="Ver outras três" lado={sobra && <Txt on={() => setTodas(!todas)}>{todas ? 'Ver só três' : <>Ver todas <small>{f.length}</small></>}</Txt>} />
      {f.length ? <ul className="tl-lista" key={todas ? 'todas' : k}>{(todas ? f : tres).map((x) => <Linha key={x.id} x={x} p={p} />)}</ul> : <Nada>Nada da sua lista cabe nesse tempo.</Nada>}
      {(todas || !sobra) && <Mais p={p} />}
    </section>
  );
}
function Tarefas({ p, min, titulo }: { p: P; min: number | null; titulo: ReactNode }) {
  const ts = p.xs.filter((x) => x.tarefa && (min == null || x.min! <= min));
  return (
    <section className="in-sec" aria-label="Tarefas">
      <Cab titulo={titulo} />
      {ts.length ? <ul className="tl-lista">{ts.map((x) => <Linha key={x.id} x={x} p={p} marca fim={<button type="button" className="in-mais" aria-label={`Pôr ${x.nome} no plano de hoje`} title="Pôr no plano de hoje" onClick={() => p.avisar('Entrou no plano de hoje')}><Icone nome="plus" tamanho={16} /></button>} />)}</ul> : <Nada>Nenhuma tarefa cabe nesse tempo.</Nada>}
    </section>
  );
}

const PARTES = [['hoje', 'Hoje', 'sun'], ['semana', 'Semana', 'cal'], ['replanejar', 'Replanejar', 'refresh'], ['tempo', 'Tempo livre', 'timer'], ['feitas', 'Feitas', 'check']] as const;
export function TempoLivre({ nome, versao, celular, vazio }: { nome: string; versao: Versao; celular: boolean; vazio: boolean }) {
  const [xs, setXs] = useState<Coisa[]>(() => (vazio ? EXEMPLO().filter((x) => x.tarefa).map((x) => ({ ...x, gosto: false })) : EXEMPLO())), [min, setMin] = useState<number | null>(null), [ve, setVe] = useState<'mim' | 'tarefas'>('mim');
  const [parte, setParte] = useState<string>('tempo'), [aviso, setAviso] = useState<{ txt: string; volta?: () => void; n: number } | null>(null);
  const avisar = (txt: string, volta?: () => void) => setAviso({ txt, volta, n: (aviso?.n ?? 0) + 1 });
  const p: P = { nome, xs, por: setXs, celular, avisar, fiz: (x) => { setXs((ys) => (x.uma ? ys.filter((y) => y.id !== x.id) : ys.map((y) => (y.id === x.id ? { ...y, ha: 0 } : y)))); avisar(x.tarefa ? 'Concluída' : 'Feito', () => setXs(xs)); } };
  const troca = <div className="tl-oque" role="group" aria-label="O que mostrar">{([['mim', nome], ['tarefas', 'Tarefas']] as const).map(([v, r]) => <button key={v} type="button" aria-pressed={ve === v} onClick={() => setVe(v)}>{r}</button>)}</div>;
  const mim = (tit: ReactNode) => <PraMim p={p} min={min} vazio={vazio} titulo={tit} />, tar = (tit: ReactNode) => <Tarefas p={p} min={min} titulo={tit} />;
  return (
    <div className="tela in" data-larg={celular ? 'celular' : 'desktop'} style={{ '--recuo-titulo': '22px' } as CSSProperties}>
      <div className="tela-princ">
        <header className="in-topo">
          <h2>Quarta, 30 de dezembro</h2>
          <Abas rotulo="Partes do Início" valor={parte} aoMudar={(v) => setParte(v)} abas={PARTES.map(([v, r, ic]) => ({ valor: v, rotulo: (celular ? <span className="in-aba"><Icone nome={ic} tamanho={18} /><span className={v === parte ? 'in-aba-nome' : 'geg-oculto'}>{r}</span></span> : <span className="in-aba">{r}</span>) as unknown as string }))} />
        </header>
        <div className="tela-lista in-corpo tl">
          {parte !== 'tempo' ? <Nada>Esta parte continua como está no app.</Nada> : (
            <>
              <Tempos min={min} setMin={setMin} />
              {versao === 'C' ? (ve === 'mim' ? mim(troca) : tar(troca)) : <div className="tl-duas" data-lado={versao === 'B' && !celular ? '' : undefined}>{mim(<h3>{nome}</h3>)}{tar(<h3>Tarefas</h3>)}</div>}
            </>
          )}
        </div>
      </div>
      {aviso && <div key={aviso.n} className="aviso-acao" role="status"><span>{aviso.txt}</span>{aviso.volta && <Botao variante="fantasma" tamanho="pequeno" aoPressionar={() => { aviso.volta!(); setAviso(null); }}>Desfazer</Botao>}</div>}
    </div>
  );
}
