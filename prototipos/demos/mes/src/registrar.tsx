/* Registrar um item no objetivo aberto: o controle à esquerda, os dias ou a barra, e a conta. */
import { createContext, useContext, useState, type CSSProperties } from 'react';
import { Painel } from '../../src/tela/controles';
import type { Status } from '../../src/tela/dados';
import { janelaMes, progressoItem } from '../../src/tela/mes/ritmo';
import { AtalhosStatus, SeletorStatus, StatusDerivado } from '../../src/tela/status';
import { Agenda, faltas, Balao, diasDe, nomeDia, textoFaltas } from './agenda';
import { detalhe, esperado, fmt, pct, um, unidade } from './contas';
import { comLog, forte, girarDia, marcarDia, metaDia, noDiaD, pularDia, somaValor, statusDoItem, type Item, type Obj, type Registro } from './dados';
import { diasDoMes } from './historico';
import { Num } from './medida';
import { AnelItem, Calendario, Chev, conta, Extras, Gat, Par, Quanto, Regua, Trilho, useTom } from './pecas';

export type MudarItem = (oid: string, iid: string, f: (i: Item) => Item, aviso?: string) => void;

/** Aparência do registro do dia: a barra que se arrasta ou o anel do hábito, grande. */
export const FormaDoDia = createContext<'barra' | 'anel'>('barra');
/** O passo do − e do +. Ex.: 2 litros de 0,25 em 0,25 → 8 partes; 15 minutos de 15 em 15 seria uma só, então vai de 1 em 1. */
const passoDia = (i: Item) => { const { meta, passo } = i.porDia!; return i.livre ? (passo ?? 1) : passo && meta / passo >= 3 ? passo : meta <= 30 ? 1 : 5; };
/** Quanto foi feito num dia: escrever, arrastar ou de passo em passo. */
export function Dia({ i, d, mudar, fechar, foco }: { i: Item; d: number; mudar: (f: (x: Item) => Item) => void; fechar: () => void; foco?: boolean }) {
  const forma = useContext(FormaDoDia), { meta, un } = i.porDia!, q = noDiaD(i, d), passo = passoDia(i), pulado = i.pulos?.includes(d);
  const max = i.livre ? forte(i) : meta, v = max ? Math.min(1, q / max) : 0, partes = !i.livre && meta / passo <= 12 ? Math.round(meta / passo) : 0;
  const por = (n: number) => { const x = Math.max(0, Math.round(n * 100) / 100); mudar((y) => comLog({ ...y, pulos: y.pulos?.filter((k) => k !== d) }, [...y.log.filter(([k]) => k !== d), ...(x > 0 ? [[d, x] as Registro] : [])])); };
  const nota = pulado ? 'Pulado: não conta nem quebra a sequência' : i.livre ? (i.compromisso ? `${fmt(i.feito)} de ${fmt(i.compromisso)} ${i.unidade} no mês` : `${fmt(i.feito)} ${i.unidade} no mês`) : q >= meta ? 'Meta do dia cumprida' : `${meta - q === 1 ? 'Falta' : 'Faltam'} ${fmt(Math.round((meta - q) * 100) / 100)} ${unidade(meta - q, un)}`;
  const numero = <label className="dq-num"><Num foco={foco} v={q} dica="0" rotulo={`Quanto no dia ${d}`} por={por} /><span>{i.livre ? un : `de ${fmt(meta)} ${un}`}</span></label>;
  const c = 2 * Math.PI * 62;
  return (
    <div className="hb-dia" data-forma={forma} role="group" aria-label={`Dia ${d} de ${i.titulo}`} onKeyDown={(e) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') fechar(); }}>
      <p className="dq-cab">{i.titulo} · {d === janelaMes().dia ? 'hoje' : nomeDia(d)}</p>
      <div className="dq-meio">
        <button type="button" className="dq-passo" aria-label={`Menos ${fmt(passo)}`} disabled={!q} onClick={() => por(q - passo)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.500 8h9" /></svg></button>
        {forma === 'anel'
          ? <span className="dq-anel"><svg viewBox="0 0 136 136" aria-hidden="true"><circle cx="68" cy="68" r="62" />{v > 0 && <circle cx="68" cy="68" r="62" className="dq-arco" strokeDasharray={`${c * v} ${c}`} transform="rotate(-90 68 68)" />}</svg>{numero}</span>
          : numero}
        <button type="button" className="dq-passo" aria-label={`Mais ${fmt(passo)}`} onClick={() => por(q + passo)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3.500v9M3.500 8h9" /></svg></button>
      </div>
      {forma === 'barra' && <span className="dq-barra" style={{ '--v': pct(v) } as CSSProperties}><i />{Array.from({ length: Math.max(0, partes - 1) }, (_, k) => <s key={k} style={{ left: `${((k + 1) / partes) * 100}%` }} />)}<input type="range" aria-label={`${i.titulo} no dia ${d}`} min={0} max={max} step={i.livre ? Math.min(passo, 5) : passo} value={Math.min(q, max)} onChange={(e) => por(Number(e.target.value))} /></span>}
      <p className="dq-nota">{nota}</p>
      {(!i.livre || q > 0) && <div className="dq-pe">{!i.livre && <button type="button" aria-pressed={pulado} onClick={() => mudar((x) => pularDia(x, d))}>{pulado ? 'Não pular' : 'Pular o dia'}</button>}{q > 0 && <button type="button" onClick={() => por(0)}>Limpar</button>}</div>}
    </div>
  );
}
/** A régua que registra: sim ou não gira no toque; com quantidade, o dia pede o valor ali mesmo. */
export function ReguaDias({ i, mes = 0, mudar }: { i: Item; mes?: number; mudar?: (f: (x: Item) => Item) => void }) {
  const [sel, setSel] = useState<number | null>(null);
  const { dias } = diasDoMes(mes), d = mudar && i.porDia ? sel : null;
  return <span className="rg-caixa"><Regua i={i} mes={mes} sel={d} marcar={mudar && ((x) => (i.porDia ? setSel(sel === x ? null : x) : mudar((y) => girarDia(y, x))))} />{d != null && <Balao painel key={d} em={(d - 0.5) / dias} rotulo={`${i.titulo}, dia ${d}`} fechar={() => setSel(null)}><Dia i={i} d={d} mudar={mudar!} foco fechar={() => setSel(null)} /></Balao>}</span>;
}
function CalendarioDias({ i, tom, mudar }: { i: Item; tom: CSSProperties; mudar: (f: (x: Item) => Item) => void }) {
  const [sel, setSel] = useState<number | null>(null);
  return <div className="mn hb-folha" style={tom}><Calendario i={i} sel={sel} marcar={(d) => (i.porDia ? setSel(sel === d ? null : d) : mudar((x) => girarDia(x, d)))} />{sel != null && <Dia i={i} d={sel} mudar={mudar} fechar={() => setSel(null)} />}</div>;
}

export function LinhaRegistro({ i, o, celular, item }: { i: Item; o: Obj; celular: boolean; item: MudarItem }) {
  const tom = useTom()(o);
  const [aberta, setAberta] = useState(false);
  const { dia } = janelaMes();
  const mudar = (f: (x: Item) => Item, aviso?: string) => item(o.id, i.id, f, aviso);
  const v = progressoItem(i), alvo = metaDia(i), hoje = noDiaD(i, dia) >= alvo;
  const somar = (n: number) => mudar((x) => comLog(x, [...x.log, [dia, n]]), i.porDia && !i.livre ? `${i.titulo}: ${fmt(noDiaD(i, dia) + n)} de ${fmt(alvo)} ${i.porDia.un} hoje` : `${i.titulo}: ${fmt(i.feito + n)} de ${fmt(i.compromisso)} ${i.unidade}`);
  const plano = useContext(Agenda), devendo = faltas(i, plano);
  const prox = i.feito < i.compromisso ? diasDe(plano, i.id).find((x) => x > dia) : undefined;
  const st = statusDoItem(i), simples = i.tipo === 'tarefa' && !i.subs;
  const por = (s: Status) => mudar((x) => ({ ...comLog(x, s === 'done' ? [[dia, 1]] : []), status: s }));
  const agenda = devendo.length ? <span key="d" className="mn-atras">{textoFaltas(devendo)}</span> : prox ? <span key="p">{nomeDia(prox)}{somaValor(i) ? `: ${fmt(plano[i.id]![prox]!)} ${unidade(plano[i.id]![prox]!, i.unidade)}` : ''}</span> : null;
  const d = detalhe(i), pede = !simples && !i.subs && v < 1 && v < esperado(i) && <span key="r">{d.cabe ? `pede ${um(d.semana)} por semana` : 'não cabe mais no mês'}</span>;
  const nome = <><span className="mn-tit">{i.titulo}<Extras i={i} /></span>{(pede || agenda) && <small className="rg-partes">{pede}{agenda}</small>}</>;
  const anel = <AnelItem i={i} acao />;
  return (
    <li style={tom}>
      <div className="mn-reg" data-tipo={i.tipo} data-dentro="" data-ok={v >= 1 ? '' : undefined}>
        {i.subs ? <button type="button" className="mn-seta" aria-expanded={aberta} aria-label={`Subtarefas de ${i.titulo}`} onClick={() => setAberta(!aberta)}><Chev /></button> : <span />}
        {i.tipo === 'tarefa' ? (
          <span className="mn-ctl">{i.subs ? <StatusDerivado s={st} titulo={i.titulo} estilo="compacto" /> : <SeletorStatus estilo="compacto" valor={st} titulo={i.titulo} aoMudar={por} />}</span>
        ) : i.tipo === 'habito' && !i.porDia ? <button type="button" className="mn-ctl" aria-pressed={hoje} aria-label={`${i.titulo} hoje`} title={hoje ? 'Desmarcar hoje' : 'Marcar hoje'} onClick={() => mudar((x) => marcarDia(x, dia))}>{anel}</button>
          : i.porDia?.passo && !i.livre ? <button type="button" className="mn-ctl" aria-label={`Mais ${fmt(i.porDia.passo)} em ${i.titulo}`} title={`Mais ${fmt(i.porDia.passo)} ${i.porDia.un}`} onClick={() => somar(i.porDia!.passo!)}>{anel}</button>
          : i.passo ? <button type="button" className="mn-ctl" aria-label={`Mais ${i.passo} em ${i.titulo}`} title={`Mais ${i.passo}`} onClick={() => somar(i.passo!)}>{anel}</button>
          : (
            <Painel rotulo={`Registrar ${i.titulo}`} titulo={i.titulo} largura={240} alinhar="esquerda" folha={celular} gatilho={<Gat className="mn-ctl" aria-label={`Registrar ${i.titulo}`} title="Registrar">{anel}</Gat>}>
              {(fechar) => <Quanto i={i} registrar={somar} fechar={fechar} />}
            </Painel>
          )}
        {i.tipo === 'habito' && celular
          ? <Painel rotulo={`Dias de ${i.titulo}`} titulo={i.titulo} folha gatilho={<Gat className="mn-nome mn-abre">{nome}</Gat>}>{() => <CalendarioDias i={i} tom={tom} mudar={mudar} />}</Painel>
          : <span className="mn-nome">{nome}</span>}
        {i.tipo === 'habito' ? <ReguaDias i={i} mudar={celular ? undefined : mudar} /> : simples ? <span className="mn-sem" /> : <Trilho v={v} esp={esperado(i)} rotulo={conta(i)} dica={<><Par a="Feito" b={conta(i)} tom="feito" /><Par a="Ideal hoje" b={pct(esperado(i))} tom="risco" /></>} />}
        <span className="mn-conta" key={i.feito}>{simples && !celular && <AtalhosStatus s={st} titulo={i.titulo} aoMudar={por} />}{i.porDia && !i.livre ? <><b>{fmt(noDiaD(i, dia))} de {fmt(alvo)} {i.porDia.un}</b><small>{conta(i)}</small></> : conta(i)}</span>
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
