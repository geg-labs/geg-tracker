/* Mês seguinte: ao longo do mês, um rascunho. Na hora de decidir, três etapas: trazer do atual (que fecha sozinho quando termina), acertar as metas e agendar. */
import { useState, type CSSProperties, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { Botao, Icone } from '@geg-labs/react';
import { IcArea } from '../../src/tela/controles';
import { Ic } from '../../src/tela/icones';
import { janelaMes, progressoObjetivo } from '../../src/tela/mes/ritmo';
import { SeletorMenu, type Opcao } from '../../src/tela/status';
import { AgendaSemana, SEMANAS, vezes, type Plano } from './agenda';
import { pct, um } from './contas';
import { id, levar, type Leva, type Obj } from './dados';
import { Lista } from './lista';
import type { FormaMedida } from './medida';
import { NovoObjetivo } from './objetivo';
import '../../src/login.css';
import { areaDe, Par, Trilho, useTom } from './pecas';

const LEVA: Opcao<Leva | 'decidir'>[] = [
  { v: 'resto', rotulo: 'Continuar o que falta', inicio: <Ic nome="seta" tamanho={15} /> },
  { v: 'igual', rotulo: 'Repetir igual', inicio: <Ic nome="alvo" tamanho={15} /> },
  { v: 'decidir', rotulo: 'Decidir depois', inicio: <Icone nome="moon" tamanho={15} /> },
  { v: 'nao', rotulo: 'Encerrar', inicio: <Icone nome="check" tamanho={15} /> },
];
const CURTO = { resto: 'Continuar', igual: 'Repetir', nao: 'Encerrar', decidir: 'Decidir' };

/** Vezes por semana que janeiro pede, ao lado do que dezembro teve. Ex.: 12 treinos em 31 dias → 2,7 por semana. */
function Carga({ jan, dez }: { jan: Obj[]; dez: Obj[] }) {
  const linhas = jan.flatMap((o) => o.itens.map((i) => ({ i, n: vezes(i, i.compromisso, 31) / SEMANAS })));
  const pede = linhas.reduce((s, x) => s + x.n, 0);
  const fez = dez.flatMap((o) => o.itens).reduce((s, i) => s + new Set(i.log.map((x) => x[0])).size, 0) / (janelaMes().dia / 7);
  const max = Math.max(pede, fez, 1) * 1.1;
  return <div className="mn-res mn-carga"><div><span><b>{Math.round(pede)}</b> registros por semana</span><span><b>{Math.round(fez)}</b> em dezembro</span></div><Trilho v={pede / max} esp={fez / max} rotulo={`Janeiro pede ${um(pede)} vezes por semana; dezembro teve ${um(fez)}`} dica={<>{linhas.map(({ i, n }) => <Par key={i.id} a={i.titulo} b={um(n)} />)}</>} /></div>;
}

/** “Decidir janeiro”, em três lugares: na linha da seção, ao lado do título ou no fim da lista, com as cobrinhas do login. */
export type FormaDecidir = 'secao' | 'titulo' | 'fim';
export function Decidir({ forma, decidido, aoPressionar }: { forma: FormaDecidir; decidido: boolean; aoPressionar: () => void }) {
  const nome = decidido ? 'Rever janeiro' : 'Decidir janeiro';
  if (forma === 'titulo') return <button type="button" className="mn-decidir" onClick={aoPressionar}>{nome}<Ic nome="seta" tamanho={16} /></button>;
  if (forma === 'secao' || decidido) return <Botao tamanho="pequeno" variante={decidido ? 'fantasma' : 'tonal'} aoPressionar={aoPressionar}>{nome}</Botao>;
  return (
    <Botao largo tamanho="grande" className="login-botao" aoPressionar={aoPressionar}>
      <span className="login-botao-fundo"><svg className="login-botao-cobras" viewBox="0 0 400 48" preserveAspectRatio="none" aria-hidden="true">{['M-60 6 C 20 2, 70 44, 160 44 S 290 4, 360 8 S 440 30, 470 40', 'M-60 -4 C 40 10, 120 14, 210 2 S 360 -6, 470 6'].map((d, i) => <path key={d} d={d} style={{ '--i': i } as CSSProperties} />)}</svg></span>
      <span className="login-botao-txt">{nome}</span>
    </Botao>
  );
}

/** Rascunho: escrever e Enter. Detalhes ficam para depois. */
function Anotar({ criar }: { criar: (t: string) => void }) {
  const [t, setT] = useState('');
  return <label className="mn-anotar"><Icone nome="plus" tamanho={16} /><input aria-label="Anotar objetivo para janeiro" placeholder="Anotar um objetivo para janeiro" value={t} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && t.trim()) { criar(t.trim()); setT(''); } }} onBlur={() => { if (t.trim()) { criar(t.trim()); setT(''); } }} /></label>;
}

export function Seguinte({ objs, jan, setJan, medida, decidindo, celular, novos, criar, plano, agendar, pronto, pe }: {
  objs: Obj[]; jan: Obj[]; setJan: Dispatch<SetStateAction<Obj[]>>; medida: FormaMedida; decidindo: boolean; celular: boolean; novos: Set<string>;
  criar: (o: Obj) => void; plano: Plano | null; agendar: (p: Plano) => void; pronto: () => void; pe?: ReactNode;
}) {
  const tom = useTom();
  const [n, setN] = useState(0);
  const [fora, setFora] = useState<Set<string>>(() => new Set());
  const levaDe = (o: Obj): Leva | 'decidir' => jan.find((x) => x.continua === o.titulo)?.leva ?? (fora.has(o.id) ? 'nao' : 'decidir');
  const decidir = (o: Obj, v: Leva | 'decidir') => {
    setFora((s) => { const x = new Set(s); x.delete(o.id); if (v === 'nao') x.add(o.id); return x; });
    setJan((xs) => { const r = xs.filter((x) => x.continua !== o.titulo); return v === 'resto' || v === 'igual' ? [...r, levar(o, v)] : r; });
  };
  const faltam = objs.filter((o) => levaDe(o) === 'decidir').length;
  const itens = jan.flatMap((o) => o.itens.filter((i) => i.tipo !== 'tarefa').map((i) => ({ o, i, total: i.compromisso })));
  const fechar = (
    <section className="in-sec" aria-label="Trazer de dezembro">
      <header><h3>O que vai para janeiro {faltam > 0 && <small>{faltam} para decidir</small>}</h3></header>
      <ul className="mn-lista">
        {objs.map((o) => { const v = progressoObjetivo(o), l = levaDe(o); return (
          <li key={o.id} style={tom(o)}><div className="mn-ln mn-fixa"><span /><IcArea a={areaDe(o)} tam={17} /><span className="mn-tit">{o.titulo}</span><Trilho v={v} rotulo={pct(v)} /><span className="mn-pct mn-de"><SeletorMenu valor={l} opcoes={v >= 1 ? LEVA.slice(1) : LEVA} rotulo={`Levar ${o.titulo}`} classe="mn-esc" alinhar="direita" gatilho={<><span data-e={l === 'decidir' ? 'cumprir' : undefined}>{CURTO[l]}</span><Icone nome="chevd" tamanho={12} /></>} aoMudar={(x) => decidir(o, x)} /><span>{pct(v)}</span></span></div></li>
        ); })}
      </ul>
    </section>
  );
  const lista = <Lista rotulo="Objetivos de janeiro" modo="plano" forma={medida} objs={jan} por={setJan} celular={celular} novos={novos} />;
  if (!decidindo) return <>{lista}<Anotar criar={(titulo) => setJan((xs) => [...xs, { id: id(), titulo, area: '', prio: null, itens: [] }])} />{pe && <div className="mn-decidir-pe">{pe}</div>}</>;
  const metas = (
    <section className="in-sec" aria-label="Metas de janeiro">
      <Carga jan={jan} dez={objs} />
      {lista}
      <NovoObjetivo forma={medida} criar={(o) => criar({ ...o, itens: o.itens.map((i) => ({ ...i, desde: undefined })) })} celular={celular} />
    </section>
  );
  const chave = itens.map(({ i }) => `${i.id}:${i.compromisso}`).join();
  const semana = <AgendaSemana key={chave} linhas={itens} celular={celular} inicial={plano && itens.every(({ i }) => plano[i.id]) ? plano : undefined} agendar={(p) => { agendar(p); pronto(); }} />;
  const PASSOS = ['Trazer de dezembro', 'Metas', 'Agendar'];
  return (
    <>
      <nav className="sg-passos" aria-label="Etapas">{PASSOS.map((p, k) => <button key={p} type="button" aria-current={k === n ? 'step' : undefined} onClick={() => setN(k)}><b>{k + 1}</b>{p}</button>)}</nav>
      <div key={n} className="sg-corpo">{[fechar, metas, semana][n]}</div>
      {n < 2 && <div className="sg-pe"><Botao tamanho="pequeno" aoPressionar={() => setN(n + 1)}>{n ? 'Agendar a semana' : 'Acertar as metas'}</Botao></div>}
      {n === 2 && <div className="sg-pe"><button type="button" className="in-txt" onClick={pronto}>Concluir sem agendar</button></div>}
    </>
  );
}
