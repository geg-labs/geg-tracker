/* Registrar um item: o controle à esquerda, os dias ou a barra, e a conta. Serve à aba Registrar e ao objetivo aberto. */
import { useContext, useState, type CSSProperties } from 'react';
import { Icone } from '@geg-labs/react';
import { IcArea, Painel } from '../../src/tela/controles';
import type { Status } from '../../src/tela/dados';
import { janelaMes, progressoItem } from '../../src/tela/mes/ritmo';
import { AtalhosStatus, SeletorStatus, StatusDerivado } from '../../src/tela/status';
import { Agenda, atraso, Balao, diasDe, nomeDia, textoAtraso } from './agenda';
import { detalhe, esperado, fmt, pct, um, unidade } from './contas';
import { comLog, girarDia, marcarDia, noDiaD, pularDia, statusDoItem, type Item, type Obj, type Registro } from './dados';
import { diasDoMes } from './historico';
import { Num } from './medida';
import { AnelItem, areaDe, Calendario, Chev, conta, Extras, Gat, Par, Quanto, Regua, Trilho, useTom } from './pecas';

export type MudarItem = (oid: string, iid: string, f: (i: Item) => Item, aviso?: string) => void;

/** Quanto foi feito num dia de um hábito com quantidade: número, pular ou limpar. */
export function Dia({ i, d, mudar, fechar }: { i: Item; d: number; mudar: (f: (x: Item) => Item) => void; fechar: () => void }) {
  const pulado = i.pulos?.includes(d);
  return (
    <div className="hb-dia" role="group" aria-label={`Dia ${d} de ${i.titulo}`}>
      <b>Dia {d}</b>
      <span><Num foco v={noDiaD(i, d)} dica="0" rotulo={`Quanto no dia ${d}`} por={(n) => mudar((x) => comLog({ ...x, pulos: x.pulos?.filter((y) => y !== d) }, [...x.log.filter(([y]) => y !== d), ...(n > 0 ? [[d, n] as Registro] : [])]))} /> de {fmt(i.porDia!.meta)} {i.porDia!.un}</span>
      <button type="button" className="in-txt" aria-pressed={pulado} onClick={() => mudar((x) => pularDia(x, d))}>{pulado ? 'Não pular' : 'Pular'}</button>
      <button type="button" className="nb md-fecha" aria-label="Fechar o dia" onClick={fechar}><Icone nome="x" tamanho={14} /></button>
    </div>
  );
}
/** A régua que registra: sim ou não gira no toque; com quantidade, o dia pede o valor ali mesmo. */
export function ReguaDias({ i, mes = 0, mudar }: { i: Item; mes?: number; mudar?: (f: (x: Item) => Item) => void }) {
  const [sel, setSel] = useState<number | null>(null);
  const { dias } = diasDoMes(mes), d = mudar && i.porDia ? sel : null;
  return <span className="rg-caixa"><Regua i={i} mes={mes} sel={d} marcar={mudar && ((x) => (i.porDia ? setSel(sel === x ? null : x) : mudar((y) => girarDia(y, x))))} />{d != null && <Balao em={(d - 0.5) / dias} rotulo={`${i.titulo}, dia ${d}`} fechar={() => setSel(null)}><Dia i={i} d={d} mudar={mudar!} fechar={() => setSel(null)} /></Balao>}</span>;
}
function CalendarioDias({ i, tom, mudar }: { i: Item; tom: CSSProperties; mudar: (f: (x: Item) => Item) => void }) {
  const [sel, setSel] = useState<number | null>(null);
  return <div className="mn hb-folha" style={tom}><Calendario i={i} sel={sel} marcar={(d) => (i.porDia ? setSel(sel === d ? null : d) : mudar((x) => girarDia(x, d)))} />{sel != null && <Dia i={i} d={sel} mudar={mudar} fechar={() => setSel(null)} />}</div>;
}

export function LinhaRegistro({ i, o, celular, item, dentro }: { i: Item; o: Obj; celular: boolean; item: MudarItem; /** Dentro do objetivo aberto: não repete o nome dele. */ dentro?: boolean }) {
  const tom = useTom()(o), a = areaDe(o);
  const [aberta, setAberta] = useState(false);
  const { dia } = janelaMes();
  const mudar = (f: (x: Item) => Item, aviso?: string) => item(o.id, i.id, f, aviso);
  const v = progressoItem(i), alvo = i.porDia?.meta ?? 1, hoje = noDiaD(i, dia) >= alvo;
  const somar = (n: number) => mudar((x) => comLog(x, [...x.log, [dia, n]]), i.porDia ? `${i.titulo}: ${fmt(noDiaD(i, dia) + n)} de ${fmt(alvo)} ${i.porDia.un} hoje` : `${i.titulo}: ${fmt(i.feito + n)} de ${fmt(i.compromisso)} ${i.unidade}`);
  const plano = useContext(Agenda), devendo = atraso(i, plano);
  const prox = i.feito < i.compromisso ? diasDe(plano, i.id).find((x) => x > dia) : undefined;
  const st = statusDoItem(i), simples = i.tipo === 'tarefa' && !i.subs;
  const por = (s: Status) => mudar((x) => ({ ...comLog(x, s === 'done' ? [[dia, 1]] : []), status: s }));
  const agenda = devendo ? <span key="d" className="mn-atras">{textoAtraso(devendo)}</span> : prox ? <span key="p">{nomeDia(prox)}{i.tipo === 'quantidade' ? `: ${fmt(plano[i.id]![prox]!)} ${unidade(plano[i.id]![prox]!, i.unidade)}` : ''}</span> : null;
  const d = detalhe(i), pede = !simples && !i.subs && v < 1 && v < esperado(i) && <span key="r">{d.cabe ? `pede ${um(d.semana)} por semana` : 'não cabe mais no mês'}</span>;
  const nome = <><span className="mn-tit">{i.titulo}<Extras i={i} /></span>{dentro ? (pede || agenda) && <small className="rg-partes">{pede}{agenda}</small> : <small><IcArea a={a} tam={12} /><span data-o="">{o.titulo}</span>{agenda && <>· {agenda}</>}</small>}</>;
  const anel = <AnelItem i={i} acao />;
  return (
    <li style={tom}>
      <div className="mn-reg" data-tipo={i.tipo} data-dentro={dentro ? '' : undefined} data-ok={v >= 1 ? '' : undefined}>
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
          ? <Painel rotulo={`Dias de ${i.titulo}`} titulo={i.titulo} folha gatilho={<Gat className="mn-nome mn-abre">{nome}</Gat>}>{() => <CalendarioDias i={i} tom={tom} mudar={mudar} />}</Painel>
          : <span className="mn-nome">{nome}</span>}
        {i.tipo === 'habito' ? <ReguaDias i={i} mudar={celular ? undefined : mudar} /> : simples ? (dentro ? <span className="mn-sem" /> : <span className="rg-area"><IcArea a={a} tam={15} />{a.nome}</span>) : <Trilho v={v} esp={dentro ? esperado(i) : undefined} rotulo={conta(i)} dica={dentro && <><Par a="Feito" b={conta(i)} tom="feito" /><Par a="Ideal hoje" b={pct(esperado(i))} tom="risco" /></>} />}
        <span className="mn-conta" key={i.feito}>{simples && !celular && <AtalhosStatus s={st} titulo={i.titulo} aoMudar={por} />}{i.porDia ? <><b>{fmt(noDiaD(i, dia))} de {fmt(alvo)} {i.porDia.un}</b><small>{conta(i)}</small></> : conta(i)}</span>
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
export function Registrar({ objs, celular, item }: { objs: Obj[]; celular: boolean; item: MudarItem }) {
  // Quem cumpriu desce para o fim só na próxima vez que a aba abrir: marcar não faz a linha pular.
  const [prontos] = useState(() => new Set(objs.flatMap((o) => o.itens.filter((i) => progressoItem(i) >= 1).map((i) => i.id))));
  const [ver, setVer] = useState(false);
  const todos = objs.flatMap((o) => o.itens.map((i) => ({ o, i })));
  const feitos = todos.filter(({ i }) => prontos.has(i.id));
  const lista = (xs: typeof todos, rotulo: string) => <ul className="mn-lista" aria-label={rotulo}>{xs.map(({ o, i }) => <LinhaRegistro key={i.id} o={o} i={i} celular={celular} item={item} />)}</ul>;
  return (
    <>
      {lista(todos.filter(({ i }) => !prontos.has(i.id)), 'Itens para registrar')}
      {feitos.length > 0 && <button type="button" className="mn-cumpridos" aria-expanded={ver} onClick={() => setVer(!ver)}><Chev />Cumpridos <small>{feitos.length}</small></button>}
      {ver && lista(feitos, 'Itens cumpridos')}
    </>
  );
}
