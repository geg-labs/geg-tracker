/* A lista de objetivos. É a mesma em Progresso (ver), em Editar e em Mês seguinte: só muda o que se pode tocar. */
import { useState } from 'react';
import { Icone, Segmentado } from '@geg-labs/react';
import { IcArea } from '../../src/tela/controles';
import type { Prioridade } from '../../src/tela/dados';
import { janelaMes, progressoItem, progressoObjetivo, ritmoItem, ritmoObjetivo } from '../../src/tela/mes/ritmo';
import { id, type Item, type Obj } from './dados';
import { fmt, media, pct } from './contas';
import { areaDe, Campo, Chev, conta, Marca, NOME, Prio, SeletorArea, Trilho, useTom, type Barra } from './pecas';

export type Por = (f: (x: Obj[]) => Obj[]) => void;
const esperado = (i: Item) => (i.tipo === 'tarefa' ? progressoItem(i) : janelaMes().dia / janelaMes().dias);

type Tipo = Item['tipo'];
export function NovoItem({ o, criar, foco }: { o: Obj; criar: (i: Item) => void; foco?: boolean }) {
  const [ab, setAb] = useState(!!foco);
  const [t, setT] = useState('');
  const [tipo, setTipo] = useState<Tipo>('tarefa');
  const [q, setQ] = useState('');
  const [un, setUn] = useState('');
  if (!ab) return <button type="button" className="mn-additem" onClick={() => setAb(true)}><Icone nome="plus" tamanho={14} />Adicionar item</button>;
  const pronto = t.trim() && (tipo === 'tarefa' || Number(q) > 0);
  const enviar = () => {
    if (!t.trim()) return setAb(false);
    if (!pronto) return;
    criar({ id: id(), titulo: t.trim(), tipo, feito: 0, log: [], compromisso: tipo === 'tarefa' ? 1 : tipo === 'habito' ? Math.min(Number(q), 31) : Number(q), unidade: tipo === 'habito' ? 'dias' : tipo === 'quantidade' ? un.trim() || 'vezes' : undefined, passo: tipo === 'quantidade' && Number(q) <= 40 ? 1 : undefined });
    setT(''); setQ(''); setUn('');
  };
  return (
    <form className="mn-form" aria-label={`Novo item em ${o.titulo}`} onKeyDown={(e) => e.key === 'Escape' && setAb(false)} onSubmit={(e) => { e.preventDefault(); enviar(); }}>
      <Segmentado rotulo="Tipo do item" valor={tipo} aoMudar={(x) => setTipo(x as Tipo)} opcoes={[{ valor: 'tarefa', rotulo: 'Tarefa' }, { valor: 'quantidade', rotulo: 'Com progresso' }, { valor: 'habito', rotulo: 'Hábito' }]} />
      <div>
        <input key={tipo} autoFocus aria-label="Nome do item" placeholder={tipo === 'tarefa' ? 'O que precisa ser feito' : tipo === 'habito' ? 'O que você quer repetir' : 'O que você vai contar'} value={t} onChange={(e) => setT(e.target.value)} />
        {tipo !== 'tarefa' && <label><input inputMode="numeric" aria-label="Meta do mês" placeholder={tipo === 'habito' ? '20' : '10'} value={q} onChange={(e) => setQ(e.target.value.replace(/\D/g, ''))} />{tipo === 'habito' && 'dias no mês'}</label>}
        {tipo === 'quantidade' && <input className="mn-un" aria-label="Unidade" placeholder="aulas, km" value={un} onChange={(e) => setUn(e.target.value)} />}
      </div>
      <span><button type="submit" className="in-txt" disabled={!pronto}>Adicionar</button><button type="button" className="in-txt" onClick={() => setAb(false)}>Fechar</button></span>
    </form>
  );
}

/** Criar: nome, área e prioridade. O resto (motivo e itens) vem com ele já aberto na lista. */
export function NovoObjetivo({ criar, celular }: { criar: (o: Obj) => void; celular: boolean }) {
  const [t, setT] = useState<string | null>(null);
  const [area, setArea] = useState('');
  const [prio, setPrio] = useState<Prioridade>(null);
  if (t == null) return <button type="button" className="mn-novo" onClick={() => setT('')}><Icone nome="plus" tamanho={16} />Novo objetivo</button>;
  const sair = () => { setT(null); setArea(''); setPrio(null); };
  return (
    <form className="mn-novo mn-novo--ab" onKeyDown={(e) => e.key === 'Escape' && sair()} onSubmit={(e) => { e.preventDefault(); if (t.trim()) criar({ id: id(), titulo: t.trim(), area, prio, itens: [] }); sair(); }}>
      <Icone nome="plus" tamanho={16} />
      <input autoFocus aria-label="Nome do objetivo" placeholder="O que você quer alcançar no mês?" value={t} onChange={(e) => setT(e.target.value)} />
      <div>
        <SeletorArea area={area} mudar={setArea} celular={celular} titulo="novo objetivo">{area ? areaDe({ area }).nome : 'Área'}</SeletorArea>
        <span className="mn-prio-r">Prioridade <Prio p={prio} titulo="novo objetivo" mudar={setPrio} /></span>
        <button type="submit" className="in-txt" disabled={!t.trim()}>Criar</button>
      </div>
    </form>
  );
}

function LinhaItem({ i, o, barra, edita, plano, mudar, tirar }: { i: Item; o: Obj; barra: Barra; edita: boolean; plano: boolean; mudar: (f: (i: Item) => Item) => void; tirar: () => void }) {
  const r = ritmoItem(i, janelaMes());
  const v = progressoItem(i);
  const meta = (x: string) => mudar((y) => { const n = Number(x); const orig = y.antes ?? y.compromisso; return { ...y, compromisso: n, antes: plano || n === orig ? undefined : orig }; });
  const contavel = i.tipo !== 'tarefa';
  return (
    <li className="mn-item" data-edita={edita ? '' : undefined} data-meta={contavel ? '' : undefined}>
      <Marca i={i} />
      <span className="mn-it-nome">
        {edita ? <Campo valor={i.titulo} rotulo={`Nome de ${i.titulo}`} mudar={(titulo) => mudar((x) => ({ ...x, titulo }))} /> : i.titulo}
        {i.antes != null ? <small>{edita ? <>era {fmt(i.antes)} <button type="button" className="in-txt" onClick={() => meta(String(i.antes))}>Voltar</button></> : `ajustado de ${fmt(i.antes)} para ${fmt(i.compromisso)}`}</small>
          : !edita && r.situacao === 'abaixo' && <small>{r.frase.charAt(0).toLowerCase() + r.frase.slice(1)}</small>}
        {edita && <button type="button" className="mn-x" aria-label={`Tirar ${i.titulo}`} title="Tirar do objetivo" onClick={tirar}><Icone nome="x" tamanho={14} /></button>}
      </span>
      {!plano && conta(i) ? <Trilho v={v} esp={esperado(i)} barra={barra} rotulo={conta(i)} /> : <span />}
      <span className="mn-conta">
        {edita && contavel ? <>{!plano && `${fmt(i.feito)} de `}<Campo numero valor={i.compromisso ? String(i.compromisso) : ''} rotulo={`Meta de ${i.titulo}`} mudar={meta} /> {i.tipo === 'habito' ? 'dias' : <Campo valor={i.unidade ?? ''} rotulo={`Unidade de ${i.titulo}`} mudar={(unidade) => mudar((x) => ({ ...x, unidade }))} />}</>
          : plano ? (i.compromisso > 1 ? `${i.compromisso} partes` : 'concluir') : conta(i) || (v === 1 ? 'feita' : 'a fazer')}
      </span>
    </li>
  );
}

export function Lista({ objs, por, modo, barra = 'linha', celular, novos, aberto, rotulo }: { objs: Obj[]; por: Por; modo: 'ver' | 'editar' | 'plano'; barra?: Barra; celular: boolean; novos: Set<string>; aberto?: string; rotulo: string }) {
  const tom = useTom();
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set(modo === 'editar' && objs[0] ? [aberto ?? objs[0].id] : []));
  const [fechados, setFechados] = useState<Set<string>>(() => new Set());
  const j = janelaMes();
  const plano = modo === 'plano';
  const mudarO = (oid: string, f: (o: Obj) => Obj) => por((xs) => xs.map((o) => (o.id === oid ? f(o) : o)));
  return (
    <ul className="mn-lista" aria-label={rotulo} data-modo={modo}>
      {objs.map((o) => {
        const novo = novos.has(o.id);
        const ab = novo ? !fechados.has(o.id) : abertos.has(o.id);
        const edita = modo !== 'ver' || novo;
        const sit = ritmoObjetivo(o, j).situacao;
        const v = progressoObjetivo(o);
        const abrir = () => (novo ? setFechados : setAbertos)((s) => { const n = new Set(s); if (!n.delete(o.id)) n.add(o.id); return n; });
        const mudarI = (iid: string, f: (i: Item) => Item) => mudarO(o.id, (x) => ({ ...x, itens: x.itens.map((y) => (y.id === iid ? f(y) : y)) }));
        return (
          <li key={o.id} style={tom(o)} data-aberto={ab ? '' : undefined}>
            <div className="mn-ln" onClick={(e) => !(e.target as HTMLElement).closest('button, input, .painel, .geg-menu, [role=listbox], [role=menu]') && abrir()}>
              <button type="button" className="mn-seta" aria-expanded={ab} aria-label={`${ab ? 'Fechar' : 'Abrir'} ${o.titulo}`} onClick={abrir}><Chev /></button>
              {edita ? <SeletorArea area={o.area} celular={celular} titulo={o.titulo} mudar={(area) => mudarO(o.id, (x) => ({ ...x, area }))} /> : <IcArea a={areaDe(o)} tam={17} />}
              <span className="mn-tit">{edita ? <Campo valor={o.titulo} rotulo={`Nome de ${o.titulo}`} mudar={(titulo) => mudarO(o.id, (x) => ({ ...x, titulo }))} /> : o.titulo}{plano && o.continua && <small>continua</small>}</span>
              {plano ? <span className="mn-qtd">{o.itens.length === 1 ? '1 item' : o.itens.length ? `${o.itens.length} itens` : 'sem itens'}</span> : <Trilho v={v} esp={sit === 'sem-previsao' ? undefined : media(o.itens.map(esperado))} barra={barra} rotulo={`${pct(v)}, ${NOME[sit].toLowerCase()}`} />}
              <span className="mn-pct">{!plano && (sit === 'cumprido' ? <Icone nome="check" tamanho={16} /> : pct(v))}{edita && <Prio p={o.prio} titulo={o.titulo} mudar={(prio) => mudarO(o.id, (x) => ({ ...x, prio }))} />}</span>
            </div>
            {ab && (
              <div className="mn-dentro">
                {edita ? <p><Campo valor={o.motivacao ?? ''} dica="Por que isso importa?" rotulo={`Motivo de ${o.titulo}`} mudar={(motivacao) => mudarO(o.id, (x) => ({ ...x, motivacao }))} /></p> : o.motivacao && <p>{o.motivacao}</p>}
                <ul>{o.itens.map((i) => <LinhaItem key={i.id} i={i} o={o} barra={barra} edita={edita} plano={plano} mudar={(f) => mudarI(i.id, f)} tirar={() => mudarO(o.id, (x) => ({ ...x, itens: x.itens.filter((y) => y.id !== i.id) }))} />)}</ul>
                <div className="mn-pe">
                  <NovoItem o={o} foco={novo && !o.itens.length} criar={(i) => mudarO(o.id, (x) => ({ ...x, itens: [...x.itens, i] }))} />
                  {edita && <button type="button" className="in-txt" onClick={() => por((xs) => xs.filter((x) => x.id !== o.id))}>Excluir objetivo</button>}
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
