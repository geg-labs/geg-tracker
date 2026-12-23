/* A lista de objetivos. É a mesma em Progresso (ver), em Editar e em Mês seguinte: só muda o que se pode tocar. */
import { useContext, useState, type ReactNode } from 'react';
import { Icone } from '@geg-labs/react';
import { IcArea } from '../../src/tela/controles';
import { janelaMes, progressoItem, progressoObjetivo, ritmoItem, type Situacao } from '../../src/tela/mes/ritmo';
import { Agenda, atraso, nomeDia, textoAtraso } from './agenda';
import { Adicionar } from './criador';
import { janelaDe, type Item, type Obj } from './dados';
import { detalhe, esperado, fmt, media, pct, um } from './contas';
import type { FormaMedida } from './medida';
import { areaDe, Campo, Chev, conta, Extras, MaisAcoes, Marca, NOME, Par, Prio, SeletorArea, Trilho, useTom } from './pecas';

export type Por = (f: (x: Obj[]) => Obj[]) => void;
/** Situação do objetivo: a do pior item, com o ritmo contado desde que cada um entrou. */
export function situacao(o: Obj): Situacao {
  const rs = o.itens.map((i) => ritmoItem(i, janelaDe(i)).situacao);
  return rs.length && rs.every((s) => s === 'cumprido') ? 'cumprido' : rs.includes('abaixo') ? 'abaixo' : rs.includes('no-ritmo') ? 'no-ritmo' : 'sem-previsao';
}
/** Por que o risco está ali: a média do esperado de cada item. */
const Conta = ({ o }: { o: Obj }) => (
  <>
    <Par a="Feito" b={pct(progressoObjetivo(o))} tom="feito" />
    <Par a="Devia estar em" b={pct(media(o.itens.map(esperado)))} tom="risco" />
    <hr />
    {o.itens.map((i) => <Par key={i.id} a={i.titulo} b={i.tipo === 'tarefa' ? `${pct(progressoItem(i))}, sem ritmo` : pct(esperado(i))} />)}
  </>
);

function LinhaItem({ i, edita, plano, mudar, tirar }: { i: Item; edita: boolean; plano: boolean; mudar: (f: (i: Item) => Item) => void; tirar: () => void }) {
  const r = ritmoItem(i, janelaDe(i)), d = detalhe(i);
  const v = progressoItem(i), contavel = i.tipo !== 'tarefa';
  const meta = (x: string) => mudar((y) => { const n = Number(x); const orig = y.antes ?? y.compromisso; return { ...y, compromisso: n, antes: plano || n === orig ? undefined : orig }; });
  const agenda = useContext(Agenda);
  const partes: ReactNode[] = [];
  if (edita && contavel) partes.push(<span key="m">{!plano && `${fmt(i.feito)} de `}<Campo numero valor={i.compromisso ? String(i.compromisso) : ''} rotulo={`Meta de ${i.titulo}`} mudar={meta} /> {i.tipo === 'habito' ? 'dias' : <Campo valor={i.unidade ?? ''} rotulo={`Unidade de ${i.titulo}`} mudar={(unidade) => mudar((x) => ({ ...x, unidade }))} />}</span>);
  else if (conta(i)) partes.push(plano ? `${i.compromisso} subtarefas` : conta(i));
  if (i.antes != null) partes.push(edita ? <span key="a">era {fmt(i.antes)} <button type="button" className="nb mn-volta" onClick={() => meta(String(i.antes))}>Voltar</button></span> : `ajustado de ${fmt(i.antes)}`);
  else if (!edita && r.situacao === 'abaixo') partes.push(d.cabe ? `pede ${um(d.semana)} por semana` : 'não cabe mais no mês');
  if (plano && i.base && contavel) {
    const b = i.base, sug = Math.max(1, Math.round(detalhe(b).previsto));
    partes.push(<span key="b">em dezembro, {fmt(b.feito)} de {fmt(b.compromisso)}{i.tipo === 'habito' && b.feito > 0 && sug < i.compromisso * 0.85 && <> <button type="button" className="nb mn-volta" onClick={() => meta(String(sug))}>Usar {fmt(sug)}</button></>}</span>);
  }
  const devendo = plano || edita ? 0 : atraso(i, agenda[i.id]);
  if (devendo) partes.push(<span key="d" className="mn-atras">{textoAtraso(devendo)}</span>);
  const prox = agenda[i.id]?.find((x) => x > janelaMes().dia);
  if (!edita && prox && !devendo) partes.push(`próximo ${nomeDia(prox)}`);
  return (
    <li className="mn-item">
      <Marca i={i} />
      <span className="mn-it-nome">
        <span>{edita ? <Campo valor={i.titulo} rotulo={`Nome de ${i.titulo}`} mudar={(titulo) => mudar((x) => ({ ...x, titulo }))} /> : i.titulo}<Extras i={i} /></span>
        {partes.length > 0 && <small>{partes.map((x, k) => <span key={k}>{x}</span>)}</small>}
      </span>
      {!plano && (contavel || i.subs) ? <Trilho v={v} esp={contavel ? esperado(i) : undefined} rotulo={conta(i)} dica={contavel && <><Par a="Feito" b={`${fmt(i.feito)} ${i.unidade}`} tom="feito" /><Par a="Devia estar em" b={`${fmt(Math.round(esperado(i) * i.compromisso * 10) / 10)} ${i.unidade}`} tom="risco" /></>} /> : <span />}
      <span className="mn-ip" data-txt={contavel || i.subs ? undefined : ''}>{plano ? '' : contavel || i.subs ? pct(v) : v ? 'feita' : 'a fazer'}</span>
      {edita && <MaisAcoes nome={i.titulo} acoes={[{ rotulo: 'Remover do objetivo', icone: 'x', aoPressionar: tirar }]} />}
    </li>
  );
}

export function Lista({ objs, por, modo, forma, celular, novos, rotulo }: { objs: Obj[]; por: Por; modo: 'ver' | 'editar' | 'plano'; forma: FormaMedida; celular: boolean; novos: Set<string>; rotulo: string }) {
  const tom = useTom();
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set(modo === 'editar' && objs[0] ? [objs[0].id] : []));
  const [fechados, setFechados] = useState<Set<string>>(() => new Set());
  const plano = modo === 'plano';
  const agenda = useContext(Agenda);
  const devem = (o: Obj) => o.itens.reduce((n, i) => n + atraso(i, agenda[i.id]), 0);
  const mudarO = (oid: string, f: (o: Obj) => Obj) => por((xs) => xs.map((o) => (o.id === oid ? f(o) : o)));
  return (
    <ul className="mn-lista" aria-label={rotulo} data-modo={modo}>
      {objs.map((o) => {
        const novo = novos.has(o.id);
        const ab = novo ? !fechados.has(o.id) : abertos.has(o.id);
        const edita = modo !== 'ver';
        const sit = situacao(o);
        const v = progressoObjetivo(o);
        const abrir = () => (novo ? setFechados : setAbertos)((s) => { const n = new Set(s); if (!n.delete(o.id)) n.add(o.id); return n; });
        const mudarI = (iid: string, f: (i: Item) => Item) => mudarO(o.id, (x) => ({ ...x, itens: x.itens.map((y) => (y.id === iid ? f(y) : y)) }));
        return (
          <li key={o.id} style={tom(o)} data-aberto={ab ? '' : undefined}>
            <div className="mn-ln" onClick={(e) => !(e.target as HTMLElement).closest('button, input, .painel, .geg-menu, .mn-dica, [role=listbox], [role=menu]') && abrir()}>
              <button type="button" className="mn-seta" aria-expanded={ab} aria-label={`${ab ? 'Fechar' : 'Abrir'} ${o.titulo}`} onClick={abrir}><Chev /></button>
              {edita ? <SeletorArea area={o.area} celular={celular} titulo={o.titulo} mudar={(area) => mudarO(o.id, (x) => ({ ...x, area }))} /> : <IcArea a={areaDe(o)} tam={17} />}
              <span className="mn-tit">{edita ? <Campo valor={o.titulo} rotulo={`Nome de ${o.titulo}`} mudar={(titulo) => mudarO(o.id, (x) => ({ ...x, titulo }))} /> : o.titulo}{plano && !celular && o.continua && <small>continua</small>}{!edita && devem(o) > 0 && <small className="mn-atras">{celular ? <i role="img" aria-label={textoAtraso(devem(o))} /> : textoAtraso(devem(o))}</small>}</span>
              {plano ? <span className="mn-qtd">{o.itens.length === 1 ? '1 item' : o.itens.length ? `${o.itens.length} itens` : 'sem itens'}</span> : <Trilho v={v} esp={sit === 'sem-previsao' ? undefined : media(o.itens.map(esperado))} rotulo={`${pct(v)}, ${NOME[sit].toLowerCase()}`} dica={o.itens.length > 0 && <Conta o={o} />} />}
              <span className="mn-pct">{!plano && (sit === 'cumprido' ? <Icone nome="check" tamanho={16} /> : pct(v))}{edita && <Prio p={o.prio} titulo={o.titulo} mudar={(prio) => mudarO(o.id, (x) => ({ ...x, prio }))} />}{edita && <MaisAcoes nome={o.titulo} acoes={[{ rotulo: 'Excluir', icone: 'trash', perigo: true, aoPressionar: () => por((xs) => xs.filter((x) => x.id !== o.id)) }]} />}</span>
            </div>
            {ab && (
              <div className="mn-dentro">
                {edita ? <p><Campo valor={o.motivacao ?? ''} dica="Por que isso importa?" rotulo={`Motivo de ${o.titulo}`} mudar={(motivacao) => mudarO(o.id, (x) => ({ ...x, motivacao }))} /></p> : o.motivacao && <p>{o.motivacao}</p>}
                <ul>{o.itens.map((i) => <LinhaItem key={i.id} i={i} edita={edita} plano={plano} mudar={(f) => mudarI(i.id, f)} tirar={() => mudarO(o.id, (x) => ({ ...x, itens: x.itens.filter((y) => y.id !== i.id) }))} />)}</ul>
                {edita && <div className="mn-pe">
                  <Adicionar area={o.area} celular={celular} forma={forma} criar={(i) => mudarO(o.id, (x) => ({ ...x, itens: [...x.itens, plano ? { ...i, desde: undefined } : i] }))} />
                </div>}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
