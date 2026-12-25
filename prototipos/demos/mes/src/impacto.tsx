/* O que mudou com os objetivos: por área, a diferença entre os meses com e sem objetivo, e como estava antes e depois de cada um.
É uma pista: outras coisas da vida também mudam uma área. */
import { useContext, useState, type CSSProperties } from 'react';
import { IcArea } from '../../src/tela/controles';
import { AREAS } from '../../src/tela/dados';
import { faixasDe } from './anual';
import { fmt, media, pct, um } from './contas';
import type { Obj } from './dados';
import { medidoresArea, mesesDoAno } from './explorar';
import type { Hab } from './habitos';
import { ANO, nomeMes } from './historico';
import { Chev, useTom } from './pecas';
import { Versao } from './versoes';

/** Notas de 1 a 5, de janeiro até o mês atual, e a resposta de cada objetivo que fechou: 2 mudou, 1 um pouco, 0 nada. */
export interface Sentido { notas: Record<string, (number | null)[]>; respostas: Record<string, number> }
export const SENTIDO: Sentido = {
  notas: {
    saude: [2, 2, 3, 3, 3, 3, 4, 3, 4, 4, 4, null], carreira: [3, 2, 2, 2, 2, 3, 3, 4, 4, 4, 3, null], estudos: [2, 2, 2, 3, 3, 2, 2, 3, 2, 3, 4, null],
    casa: [3, 2, 3, 2, 3, 3, 3, 2, 3, 4, 3, null], pessoas: [3, 3, 2, 3, 4, 4, 3, 4, 3, 3, 4, null], financas: [2, 3, 2, 3, 3, 3, 2, 3, 3, 4, 4, null],
  },
  respostas: { 'Exames de rotina': 1, 'Voltar a caminhar': 1, 'Correr 3 km': 2, 'Correr 5 km': 2, 'Correr 8 km': 2, 'Definir as metas do ano': 1, 'Curso de planilhas': 2, 'Atualizar o portfólio': 2, 'Rever as assinaturas': 2, 'Declarar o imposto': 0, 'Guardar para a viagem': 2, 'Quitar o cartão': 2, 'Trocar a mesa da cozinha': 1, 'Trocar os armários': 2, 'Organizar o arquivo de fotos': 0, 'Pintar o quarto': 2, 'Rever inglês básico': 0, 'Ler um romance': 1, 'Inglês: começar as aulas': 2, 'Aniversário da mãe': 2, 'Viagem de feriado': 2, 'Visitar os avós': 2 },
};
const RESPOSTAS: [number, string][] = [[2, 'Mudou'], [1, 'Um pouco'], [0, 'Nada']];

/** Média nos meses com objetivo e nos sem; `null` se algum lado tem menos de dois meses. Ex.: 3, 3, 4, 4, 4, 3 com e 3, 2, 2, 2, 2 sem → 3,5 e 2,2. */
export function comESem(vs: (number | null)[], com: boolean[]): { com: number; sem: number } | null {
  const lado = (x: boolean) => vs.filter((v, m): v is number => v != null && com[m] === x), a = lado(true), b = lado(false);
  return a.length < 2 || b.length < 2 ? null : { com: media(a), sem: media(b) };
}

export function Impacto({ objs, habs, mes, est, mudar }: { objs: Obj[]; habs: Hab[]; mes: number; est: Sentido; mudar: (s: Sentido) => void }) {
  const { impacto: v } = useContext(Versao), tom = useTom(), [aberta, setAberta] = useState<string | null>(null);
  const fs = faixasDe(objs, []), js = mesesDoAno(), ms = medidoresArea(habs, objs), agora = ANO + mes;
  const horas = ms.find((m) => m.id === 'horas')!, habitos = ms.find((m) => m.id === 'habitos')!;
  const sinal = (n: number, t: string) => (n === 0 ? 'igual' : `${n > 0 ? '+' : '−'}${t}`);
  return (
    <section className="im" aria-label="O que mudou com os objetivos" data-v={v}>
      <h3>O que mudou com os objetivos<small>{v === 'nota' ? 'sua nota do mês, de 1 a 5' : v === 'resposta' ? 'o que você respondeu ao fechar' : 'hábitos ou horas de cada mês'}</small></h3>
      <ul>{AREAS.map((a) => {
        const xs = fs.filter((f) => f.area === a.id && f.de <= agora), com = js.map((_, m) => xs.some((f) => f.de <= m && f.ate >= m)), fechados = xs.filter((f) => f.ate < ANO);
        // Só com hábitos na maior parte do ano eles servem de medida; sem isso, as horas. O mês em andamento fica fora da média.
        const hs = js.map((j, m) => (m < ANO ? habitos.valor([a.id], j) : null)), porHabito = hs.filter((x) => x != null).length >= 6;
        const vs = (v === 'nota' ? est.notas[a.id]! : porHabito ? hs : js.map((j, m) => (m < ANO ? horas.valor([a.id], j) ?? 0 : null))).map((x, m) => (m > agora ? null : x));
        const topo = v === 'nota' ? 5 : porHabito ? 1 : Math.max(1, ...vs.map((x) => x ?? 0)), texto = (n: number) => (v === 'nota' ? um(n) : porHabito ? pct(n) : `${fmt(Math.round(n))} h`), d = comESem(vs, com);
        const rs = fechados.map((f) => est.respostas[f.titulo]), respondidas = rs.filter((x) => x != null), dif = d && d.com - d.sem;
        const valor = v === 'resposta' ? `${rs.filter((x) => x === 2).length} de ${respondidas.length}` : dif == null ? '–' : v === 'nota' ? sinal(Math.round(dif * 10), um(Math.abs(dif))) : porHabito ? sinal(Math.round(dif * 100), `${Math.abs(Math.round(dif * 100))} ${Math.abs(Math.round(dif * 100)) === 1 ? 'ponto' : 'pontos'}`) : sinal(Math.round(dif), `${Math.abs(Math.round(dif))} h`);
        const ab = aberta === a.id, nome = v === 'resposta' ? `${valor} mudaram algo` : d ? `com objetivo ${texto(d.com)}, sem ${texto(d.sem)}` : 'ainda não dá para comparar';
        return (
          <li key={a.id} style={tom({ area: a.id })} data-aberto={ab ? '' : undefined}>
            <button type="button" className="im-lin" aria-expanded={ab} aria-label={`${a.nome}: ${nome}`} onClick={() => setAberta(ab ? null : a.id)}>
              <Chev /><IcArea a={a} tam={16} /><span className="nome">{a.nome}</span>
              {v === 'resposta' ? <span className="im-resps">{fechados.map((f, k) => <i key={f.titulo} data-r={rs[k] ?? 'falta'} />)}</span> : <span className="im-cols">{js.map((j, m) => <i key={j.rot} data-com={com[m] ? '' : undefined} data-vazio={vs[m] == null ? '' : undefined} style={{ '--h': `${((vs[m] ?? 0) / topo) * 100}%` } as CSSProperties} />)}</span>}
              <b>{valor}</b>
            </button>
            {ab && <div className="im-dentro">
              {v === 'nota' && <div className="im-nota"><span>Como esteve {a.nome} em {nomeMes(mes).toLowerCase()}?</span><span role="group" aria-label={`Nota de ${a.nome} em ${nomeMes(mes).toLowerCase()}`}>{[1, 2, 3, 4, 5].map((n) => { const x = est.notas[a.id]![agora]; return <button key={n} type="button" aria-pressed={x === n} onClick={() => mudar({ ...est, notas: { ...est.notas, [a.id]: est.notas[a.id]!.map((y, m) => (m === agora ? (x === n ? null : n) : y)) } })}>{n}</button>; })}</span></div>}
              {v !== 'resposta' && <dl>{d ? <><div><dt>Meses com objetivo</dt><dd>{texto(d.com)}</dd></div><div><dt>Meses sem</dt><dd>{texto(d.sem)}</dd></div></> : <div><dt>Faltam meses {com.filter((x, m) => !x && vs[m] != null).length < 2 ? 'sem' : 'com'} objetivo para comparar</dt></div>}</dl>}
              {xs.length > 0 && <h4>{v === 'resposta' ? 'Mudou alguma coisa?' : 'Antes e depois de cada um'}</h4>}
              <ul className="im-objs">{(v === 'resposta' ? fechados : xs.filter((f) => vs[f.ate] != null && f.de > 0)).map((f) => {
                const r = est.respostas[f.titulo], antes = vs[f.de - 1], depois = vs[f.ate];
                return <li key={`${f.titulo}${f.de}`}><span className="nome">{f.titulo}</span>{v === 'resposta' ? <span className="ex-per" role="group" aria-label={`Mudou alguma coisa? ${f.titulo}`}>{RESPOSTAS.map(([n, t]) => <button key={n} type="button" aria-pressed={r === n} onClick={() => mudar({ ...est, respostas: { ...est.respostas, [f.titulo]: n } })}>{t}</button>)}</span> : <span className="im-ad">{antes == null ? '–' : texto(antes)}<i aria-label="para">→</i><b>{texto(depois!)}</b></span>}</li>;
              })}</ul>
            </div>}
          </li>
        );
      })}</ul>
      <p className="im-leg">{v === 'resposta' ? <><span><i data-r="2" />mudou</span><span><i data-r="1" />um pouco</span><span><i data-r="0" />nada</span><span><i data-r="falta" />sem resposta</span></> : <><span><i data-r="2" />mês com objetivo</span><span><i data-r="0" />sem objetivo</span></>}</p>
    </section>
  );
}
