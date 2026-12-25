/* Mês e ano no topo de Objetivos e da Revisão: as seis formas de trocar entre os dois (A a F). As setas e o nome do período valem em todas. */
import { useContext, useState } from 'react';
import { Icone } from '@geg-labs/react';
import { Painel } from '../../src/tela/controles';
import { ANO_ATUAL } from './anual';
import { ANO, nomeMes } from './historico';
import { Gat, Nome, Seta } from './pecas';
import { Versao } from './versoes';

/** Mês e ano contam a partir do atual: 0 é dezembro de 2026, 1 é janeiro de 2027. */
export interface Alcance {
  rotulo: string; /** Ex.: "Mensais" e "Anuais". */ termos: [mes: string, ano: string]; anual: boolean; mudar: (anual: boolean) => void;
  mes: number; ano: number; /** O primeiro e o último que existem. */ meses: [number, number]; anos: [number, number]; irMes: (m: number) => void; irAno: (a: number) => void;
}
/** O ano em que cai um mês. Ex.: 1 (janeiro de 2027) → 1; -11 (janeiro de 2026) → 0. */
export const anoDoMes = (m: number) => Math.floor((ANO + m) / 12);
const anoVisto = (a: Alcance) => (a.anual ? a.ano : anoDoMes(a.mes));
const ha = ([de, ate]: [number, number], x: number) => x >= de && x <= ate;
/** Ao mudar de ano nos meses: o mais perto que existe nele ou, se não há nenhum, o próprio ano. */
function irAoAno(a: Alcance, ano: number) {
  const ms = Array.from({ length: 12 }, (_, k) => ano * 12 + k - ANO).filter((m) => ha(a.meses, m)), perto = ms.sort((x, y) => Math.abs(x - a.mes) - Math.abs(y - a.mes))[0];
  if (a.anual || perto == null) a.irAno(ano); else a.irMes(perto);
}
const Par = ({ a, classe, aoMudar = a.mudar, anual = a.anual, curto }: { a: Alcance; classe: string; aoMudar?: (x: boolean) => void; anual?: boolean; curto?: boolean }) => <span className={classe} role="group" aria-label={a.rotulo}>{a.termos.map((t, k) => <button key={t} type="button" aria-label={t} aria-pressed={anual === !!k} onClick={() => aoMudar(!!k)}>{curto ? ['Mês', 'Ano'][k] : t}</button>)}</span>;

/** Os doze meses de um ano. */
const Meses = ({ a, ano, classe, depois }: { a: Alcance; ano: number; classe: string; depois?: () => void }) => <span className={classe} role="group" aria-label={`Meses de ${ANO_ATUAL + ano}`}>{Array.from({ length: 12 }, (_, k) => ano * 12 + k - ANO).map((m) => <button key={m} type="button" aria-label={nomeMes(m)} aria-pressed={!a.anual && a.mes === m} disabled={!ha(a.meses, m)} data-agora={m === 0 ? '' : undefined} onClick={() => { a.irMes(m); depois?.(); }}>{nomeMes(m, true)}</button>)}</span>;

/** D: escolhe se é por mês ou por ano, o ano e o mês. */
function Quando({ a, fechar }: { a: Alcance; fechar: () => void }) {
  const [ano, setAno] = useState(anoVisto(a)), primeiro = Math.min(a.anos[0], anoDoMes(a.meses[0])), ultimo = Math.max(a.anos[1], anoDoMes(a.meses[1]));
  return (
    <div className="tp-quando">
      <Par a={a} classe="tp-seg" />
      {a.anual
        ? <span className="tp-grade" role="group" aria-label="Anos">{Array.from({ length: a.anos[1] - a.anos[0] + 1 }, (_, k) => a.anos[0] + k).map((x) => <button key={x} type="button" aria-pressed={a.ano === x} data-agora={x === 0 ? '' : undefined} onClick={() => { a.irAno(x); fechar(); }}>{ANO_ATUAL + x}</button>)}</span>
        : <><span className="tp-ano"><Seta d={-1} rotulo="Meses do ano anterior" para={ano <= primeiro} aoPressionar={() => setAno(ano - 1)} /><b>{ANO_ATUAL + ano}</b><Seta d={1} rotulo="Meses do próximo ano" para={ano >= ultimo} aoPressionar={() => setAno(ano + 1)} /></span><Meses a={a} ano={ano} classe="tp-grade" depois={fechar} /></>}
    </div>
  );
}

/** O título da página; na C ele diz o que está à vista, e tocar troca. */
export function Titulo({ a, nome }: { a: Alcance; nome: string }) {
  const { troca } = useContext(Versao);
  if (troca !== 'C') return <h2>{nome}</h2>;
  return <h2 className="tp-titulo"><button type="button" aria-label={`${nome} ${a.termos[a.anual ? 1 : 0]!.toLowerCase()}. Ver ${a.termos[a.anual ? 0 : 1]!.toLowerCase()}`} data-anual={a.anual ? '' : undefined} onClick={() => a.mudar(!a.anual)}><span>{nome} <span key={String(a.anual)} className="tp-entra">{a.termos[a.anual ? 1 : 0]!.toLowerCase()}</span></span><Icone nome="chevd" tamanho={16} /></button></h2>;
}
/** À direita do título. `nota` fica sob o nome do período. */
export function TopoPeriodo({ a, celular, nota }: { a: Alcance; celular: boolean; nota?: string }) {
  const { troca } = useContext(Versao), { anual } = a, x = anual ? a.ano : a.mes, [de, ate] = anual ? a.anos : a.meses, ir = anual ? a.irAno : a.irMes, un = anual ? 'ano' : 'mês';
  if (troca === 'F') {
    const ano = anoVisto(a), [p, u] = [Math.min(a.anos[0], anoDoMes(a.meses[0])), Math.max(a.anos[1], anoDoMes(a.meses[1]))];
    return <span className="mn-acoes rv-topo tp-hier">{nota && <small className="tp-nota">{nota}</small>}<span className="nm"><Seta d={-1} rotulo="Ano anterior" para={ano <= p} aoPressionar={() => irAoAno(a, ano - 1)} /><button type="button" className="tp-oano" aria-pressed={anual} aria-label={`Ver ${ANO_ATUAL + ano} inteiro`} onClick={() => a.irAno(ano)}>{ANO_ATUAL + ano}</button><Seta d={1} rotulo="Próximo ano" para={ano >= u} aoPressionar={() => irAoAno(a, ano + 1)} /></span>{!celular && <Meses a={a} ano={ano} classe="tp-meses" />}</span>;
  }
  const nome = anual ? String(ANO_ATUAL + a.ano) : nomeMes(a.mes), voltar = x ? () => ir(0) : undefined;
  return (
    <span className="mn-acoes rv-topo" data-v={troca}>
      {troca === 'A' && <Par a={a} classe="tp-seg" curto={celular} />}
      {troca === 'E' && <button type="button" className="tp-modo" aria-label={`${a.rotulo}: ${a.termos[anual ? 1 : 0]}. Trocar para ${a.termos[anual ? 0 : 1]}`} onClick={() => a.mudar(!anual)}><span key={String(anual)} className="tp-entra">{anual ? 'anual' : 'mensal'}</span></button>}
      <span className="nm">
        <Seta d={-1} rotulo={anual ? 'Ano anterior' : 'Mês anterior'} para={x <= de} aoPressionar={() => ir(x - 1)} />
        {troca === 'D'
          ? <Painel rotulo="Escolher o período" titulo="Período" largura={272} alinhar="direita" folha={celular} gatilho={<Gat className="nm-nome nm-abre" aria-label={`${nome}${anual ? '' : ` de ${ANO_ATUAL + anoVisto(a)}`}. Escolher o período`}><span className="nm-cheio">{nome}</span><span aria-hidden="true" className="nm-curto">{anual ? nome : nome.slice(0, 3)}</span>{!anual && <em>{ANO_ATUAL + anoVisto(a)}</em>}<Icone nome="chevd" tamanho={13} />{nota && <small>{nota}</small>}</Gat>}>{(fechar) => <Quando a={a} fechar={fechar} />}</Painel>
          : <Nome nome={nome} voltar={voltar} nota={nota} un={un} />}
        <Seta d={1} rotulo={anual ? 'Próximo ano' : 'Próximo mês'} para={x >= ate} aoPressionar={() => ir(x + 1)} />
      </span>
    </span>
  );
}
/** Logo abaixo do título: as abas da B e, no celular, os meses da F. */
export function SobTitulo({ a, celular }: { a: Alcance; celular: boolean }) {
  const { troca } = useContext(Versao);
  return troca === 'B' ? <Par a={a} classe="tp-abas" /> : troca === 'F' && celular ? <Meses a={a} ano={anoVisto(a)} classe="tp-meses tp-meses--linha" /> : null;
}
