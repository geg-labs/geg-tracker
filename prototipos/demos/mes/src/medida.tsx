/* Progresso de uma tarefa (ou quantidade de um hábito): meta, unidade e quanto cada toque no "+" soma. Uma peça só, com
quatro jeitos de preencher, para usar onde houver tarefa: Mês, Tarefas e Início. */
import { useState } from 'react';
import { Icone } from '@geg-labs/react';
import { Op, Painel } from '../../src/tela/controles';
import { Ic, type NomeIconeApp } from '../../src/tela/icones';
import { fmt } from './contas';
import { Gat, Trilho } from './pecas';

export interface Medida { meta: number; un: string; /** Sem passo, o "+" pergunta o valor. */ passo?: number }
export type FormaMedida = 'botao' | 'frase' | 'previa' | 'digitado';

/** Unidades prontas, cada uma com o passo que costuma fazer sentido. */
const UNS: [un: string, passo: number | undefined, meta: number][] = [
  ['vezes', 1, 10], ['aulas', 1, 10], ['livros', 1, 2], ['páginas', 10, 300], ['km', undefined, 40], ['minutos', 15, 300],
  ['horas', 1, 20], ['reais', undefined, 1000], ['kg', 0.5, 5], ['litros', 0.25, 2], ['%', 5, 100],
];
export const PADRAO: Medida = { meta: 10, un: 'vezes', passo: 1 };
export const PADRAO_DIA: Medida = { meta: 2, un: 'litros', passo: 0.25 };
export const textoMedida = (m: Medida) => `${fmt(m.meta)} ${m.un}`;
const passoTexto = (m: Medida) => (m.passo ? `de ${fmt(m.passo)} em ${fmt(m.passo)}` : 'valor livre');
/** Meta comum de um dia, para hábitos. */
const POR_DIA: Record<string, number> = { vezes: 1, minutos: 30, páginas: 10, litros: 2, km: 3, horas: 1 };
/** Trocar a unidade leva o passo dela; a meta só muda se ainda for a que veio pronta. */
const trocarUn = (m: Medida, un: string, dia?: boolean): Medida => { const pronta = (u: string) => (dia ? (POR_DIA[u] ?? 1) : UNS.find((x) => x[0] === u)?.[2]); return { ...m, un, meta: m.meta === pronta(m.un) ? (pronta(un) ?? m.meta) : m.meta, passo: UNS.find((x) => x[0] === un)?.[1] ?? (UNS.some((x) => x[0] === un) ? undefined : m.passo) }; };

const SINONIMOS: [RegExp, string][] = [
  [/^(r\$|reais|real)$/i, 'reais'], [/^p[áa]g(ina)?s?$/i, 'páginas'], [/^aulas?$/i, 'aulas'], [/^livros?$/i, 'livros'], [/^km|quil[ôo]metros?$/i, 'km'],
  [/^(min|minutos?)$/i, 'minutos'], [/^(h|horas?)$/i, 'horas'], [/^(kg|quilos?)$/i, 'kg'], [/^(l|litros?)$/i, 'litros'], [/^(x|vez|vezes)$/i, 'vezes'], [/^%$/, '%'],
];
/** "Ler 300 páginas" → 300 páginas; "Guardar R$ 500" → 500 reais. Número sem unidade conhecida não conta. */
export function lerMedida(t: string): Medida | null {
  const m = /r\$\s*(\d[\d.]*(?:,\d+)?)/i.exec(t) ?? /(\d[\d.]*(?:,\d+)?)\s*(%|[a-zà-ú]+)/i.exec(t);
  if (!m) return null;
  const meta = Number(m[1]!.replace(/\.(?=\d{3})/g, '').replace(',', '.'));
  const un = m[2] ? SINONIMOS.find(([r]) => r.test(m[2]!))?.[1] : 'reais';
  return un && meta > 0 ? { meta, un, passo: UNS.find((x) => x[0] === un)?.[1] } : null;
}

export function Num({ v, por, rotulo, classe = '' }: { v: number | undefined; por: (n: number) => void; rotulo: string; classe?: string }) {
  const [t, setT] = useState(v ? fmt(v).replace(/\./g, '') : '');
  const n = Number(t.replace(',', '.')) || 0;
  const mostra = n === (v ?? 0) ? t : v ? fmt(v).replace(/\./g, '') : '';
  return <input className={`md-num ${classe}`} inputMode="decimal" aria-label={rotulo} value={mostra} onFocus={(e) => e.target.select()} onChange={(e) => { if (/^\d*[.,]?\d*$/.test(e.target.value)) { setT(e.target.value); por(Number(e.target.value.replace(',', '.')) || 0); } }} />;
}
function Passo({ m, por }: { m: Medida; por: (m: Medida) => void }) {
  const g = m.passo && m.passo < 1 ? 0.25 : m.passo && m.passo >= 10 ? 5 : 1;
  const mais = (s: number) => por({ ...m, passo: Math.max(g, Math.round(((m.passo ?? 0) + s * g) * 100) / 100) });
  return (
    <span className="md-passo">
      <button type="button" className="nb" aria-label="Somar menos por toque" onClick={() => mais(-1)}>−</button>
      {m.passo ? <Num v={m.passo} por={(passo) => por({ ...m, passo: passo || undefined })} rotulo="Quanto cada toque soma" /> : <em>livre</em>}
      <button type="button" className="nb" aria-label="Somar mais por toque" onClick={() => mais(1)}>+</button>
    </span>
  );
}
const Unidades = ({ m, por, fechar, dia }: { dia?: boolean; m: Medida; por: (m: Medida) => void; fechar?: () => void }) => (
  <>
    {UNS.map(([un]) => <Op key={un} rotulo={un} radio marcado={m.un === un} aoPressionar={() => { por(trocarUn(m, un, dia)); fechar?.(); }} />)}
    <label className="md-outra">Outra <input aria-label="Outra unidade" value={UNS.some(([u]) => u === m.un) ? '' : m.un} placeholder="quadros, receitas" onChange={(e) => por({ ...m, un: e.target.value })} /></label>
  </>
);

/** A · tudo num painel. */
function Campos({ m, por, tirar, dia }: { m: Medida; por: (m: Medida) => void; tirar: () => void; dia?: boolean }) {
  return (
    <div className="md-campos">
      <label className="md-meta"><Num v={m.meta} por={(meta) => por({ ...m, meta })} rotulo={dia ? 'Meta do dia' : 'Meta'} /><span>{m.un}{dia && ' por dia'}</span></label>
      <div className="md-uns" role="group" aria-label="Unidade">
        {UNS.map(([un]) => <button key={un} type="button" className="cr-chip" aria-pressed={m.un === un} onClick={() => por(trocarUn(m, un, dia))}>{un}</button>)}
        <input aria-label="Outra unidade" placeholder="outra" value={UNS.some(([u]) => u === m.un) ? '' : m.un} onChange={(e) => por({ ...m, un: e.target.value })} />
      </div>
      <div className="md-linha"><span>Cada toque no + soma</span><Passo m={m} por={por} /></div>
      <div className="md-linha"><button type="button" className="nb md-txt" onClick={() => por({ ...m, passo: undefined })} aria-pressed={!m.passo}>Perguntar o valor</button><button type="button" className="nb md-txt" onClick={tirar}>Tirar progresso</button></div>
    </div>
  );
}
function Gatilho({ m, icone, vazio, destaque, ...r }: { m: Medida | null; icone: NomeIconeApp; vazio: string; destaque?: boolean; aoPressionar?: () => void; 'aria-expanded'?: boolean }) {
  return <Gat {...r} className="cr-chip" data-vazio={m ? undefined : ''} data-achou={destaque ? '' : undefined} aria-label={`${vazio}: ${m ? textoMedida(m) : 'vazio'}`}><Ic nome={icone} tamanho={13} /><span className="cr-chip-txt">{m ? `${textoMedida(m)}, ${passoTexto(m)}` : vazio}</span></Gat>;
}
interface P { m: Medida | null; por: (m: Medida | null) => void; forma: FormaMedida; celular: boolean; dia?: boolean; vazio?: string; achou?: boolean }
/** O botão, junto das outras propriedades. */
export function ChipMedida({ m, por, forma, celular, dia, vazio = 'Progresso', achou }: P) {
  const inicial = dia ? PADRAO_DIA : PADRAO;
  if (forma === 'frase' || forma === 'previa') return <Gatilho m={m} icone="chart" vazio={vazio} aria-expanded={!!m} aoPressionar={() => por(m ? null : inicial)} />;
  return (
    <Painel rotulo={vazio} titulo={dia ? 'Quanto por dia' : 'Progresso'} largura={300} alinhar="esquerda" folha={celular} gatilho={<Gatilho m={m} icone="chart" vazio={vazio} destaque={achou} />}>
      {(fechar) => <Campos m={m ?? inicial} por={por} dia={dia} tirar={() => { por(null); fechar(); }} />}
    </Painel>
  );
}
/** O que abre embaixo dos botões, em B e C. */
export function CorpoMedida({ m, por, forma, celular, dia, titulo }: P & { titulo: string }) {
  const [feito, setFeito] = useState(0);
  if (!m || (forma !== 'frase' && forma !== 'previa')) return null;
  const unidade = (
    <Painel rotulo="Unidade" titulo="Unidade" largura={210} alinhar="esquerda" folha={celular} gatilho={<Gat className="nb md-un">{m.un || 'unidade'}<Icone nome="chevd" tamanho={12} /></Gat>}>
      {(fechar) => <Unidades dia={dia} m={m} por={por} fechar={fechar} />}
    </Painel>
  );
  const meta = <Num v={m.meta} por={(x) => por({ ...m, meta: x })} rotulo={dia ? 'Meta do dia' : 'Meta'} />;
  if (forma === 'frase')
    return <p className="md-frase">{dia ? 'Fazer' : 'Chegar a'} {meta} {unidade} {dia && 'por dia'} somando <Passo m={m} por={por} /> por toque</p>;
  const v = m.meta ? Math.min(feito / m.meta, 1) : 0, C = 2 * Math.PI * 13.5;
  return (
    <div className="md-previa">
      <button type="button" className="nb" aria-label="Testar o mais" title="Teste o +" onClick={() => setFeito((x) => (x >= m.meta ? 0 : Math.round((x + (m.passo ?? 1)) * 100) / 100))}>
        <svg width="30" height="30" aria-hidden="true"><circle cx="15" cy="15" r="13.5" /><circle cx="15" cy="15" r="13.5" strokeDasharray={`${C * v} ${C}`} transform="rotate(-90 15 15)" data-v={v ? '' : undefined} /><path d="M15 10v10M10 15h10" /></svg>
      </button>
      <b>{titulo || 'Sua tarefa'}</b>
      <Trilho v={v} rotulo="Prévia" />
      <span>{fmt(feito)} de {meta} {unidade}</span>
      <small>+ soma <Passo m={m} por={por} /></small>
    </div>
  );
}
