/* Agendar: transforma metas em dias. Sugere a divisão, a pessoa ajusta e confirma; no app, cada dia vira uma tarefa planejada. */
import { createContext, useState } from 'react';
import { Botao, Icone } from '@geg-labs/react';
import { DIAS, HOJE, INICIO_SEMANA } from '../../src/tela/visoes';
import { janelaMes } from '../../src/tela/mes/ritmo';
import { fmt, unidade } from './contas';
import type { Item, Obj } from './dados';
import { Marca, useTom } from './pecas';

/** Item → dias do mês (dezembro) ou dias da semana, 0 = domingo (mês seguinte). */
export type Plano = Record<string, number[]>;
export const Agenda = createContext<Plano>({});
export const nomeDia = (d: number) => `${DIAS[new Date(HOJE.getFullYear(), HOJE.getMonth(), d).getDay()]}, ${d}`;

/** Dias agendados que já passaram e não foram repostos. Registrar em outro dia repõe.
Ex.: agendado 11, 13 e 15; registros em 13 → atraso de 2. Com mais um registro no dia 14 → atraso de 1. */
export function atraso(i: Item, dias: number[] | undefined): number {
  const passados = (dias ?? []).filter((d) => d < janelaMes().dia && !i.pulos?.includes(d));
  if (!passados.length || i.feito >= i.compromisso) return 0;
  const feitos = new Set(i.log.map((x) => x[0]).filter((d) => d >= Math.min(...passados))).size;
  return Math.max(0, passados.length - feitos);
}
export const textoAtraso = (n: number) => `${n} ${n === 1 ? 'dia de atraso' : 'dias de atraso'}`;

export interface LinhaAgenda { o: Obj; i: Item; total: number }
interface Coluna { k: number; letra: string; n: string; nome: string; semana?: boolean }
export function colunasDoMes(): Coluna[] {
  const { dia, dias } = janelaMes();
  return Array.from({ length: dias - dia }, (_, x) => dia + 1 + x).map((d) => { const w = new Date(HOJE.getFullYear(), HOJE.getMonth(), d).getDay(); return { k: d, letra: DIAS[w]!.slice(0, 1), n: String(d), nome: nomeDia(d), semana: w === INICIO_SEMANA }; });
}
export const colunasDaSemana = (): Coluna[] => Array.from({ length: 7 }, (_, x) => (x + INICIO_SEMANA) % 7).map((w) => ({ k: w, letra: '', n: DIAS[w]!, nome: DIAS[w]! }));

/** Quantas vezes no período. Contado (aulas, dias): uma por unidade. Dinheiro: uma por semana. O resto: três por semana.
Ex.: 28 km em 15 dias → 6 vezes de 4,7 km. */
export function vezes(i: Item, total: number, dias: number): number {
  const n = i.tipo === 'tarefa' ? (i.subs ? total : 1) : i.tipo === 'habito' || i.passo === 1 ? Math.ceil(total) : i.unidade === 'reais' ? dias / 7 : (dias / 7) * 3;
  return Math.max(1, Math.min(dias, Math.round(n)));
}
/** Espalha cada item pelo período e, em cada trecho, cai no dia mais vazio. */
export function sugerir(linhas: LinhaAgenda[], colunas: Coluna[], quantas: (l: LinhaAgenda) => number): Plano {
  const carga = colunas.map(() => 0), plano: Plano = {};
  for (const l of [...linhas].sort((a, b) => quantas(b) - quantas(a))) {
    const n = quantas(l);
    plano[l.i.id] = Array.from({ length: n }, (_, k) => {
      const a = Math.floor((k * colunas.length) / n), b = Math.max(a + 1, Math.floor(((k + 1) * colunas.length) / n));
      const meio = (a + b - 1) / 2, nota = (c: number) => carga[c]! + Math.abs(c - meio) / 100;
      let melhor = a;
      for (let c = a; c < b; c++) if (nota(c) < nota(melhor)) melhor = c;
      carga[melhor]!++;
      return colunas[melhor]!.k;
    });
  }
  return plano;
}

export function Agendar({ linhas, colunas, quantas, inicial, porMes = 1, titulo, acao, salva, agendar }: {
  linhas: LinhaAgenda[]; colunas: Coluna[]; quantas: (l: LinhaAgenda) => number; inicial?: Plano;
  /** Quantas vezes cada coluna acontece: 1 num dia do mês, 31/7 num dia da semana. */ porMes?: number;
  titulo: string; acao: string; /** O que já foi agendado. */ salva: Plano | null; agendar: (p: Plano) => void;
}) {
  const tom = useTom();
  const daqui = new Set(colunas.map((c) => c.k));
  const soDaqui = (p: Plano): Plano => Object.fromEntries(Object.entries(p).map(([k, ds]) => [k, ds.filter((d) => daqui.has(d))]));
  const [plano, setPlano] = useState<Plano>(() => (inicial ? soDaqui(inicial) : sugerir(linhas, colunas, quantas)));
  const muda = (p: Plano) => setPlano(p);
  const de = (i: Item) => plano[i.id] ?? [];
  const tocar = (i: Item, k: number) => muda({ ...plano, [i.id]: de(i).includes(k) ? de(i).filter((x) => x !== k) : [...de(i), k].sort((a, b) => a - b) });
  const semanal = porMes > 1;
  const texto = ({ i, total }: LinhaAgenda) => {
    const n = de(i).length;
    if (!n) return 'fora da agenda';
    if (i.tipo === 'quantidade') { const q = total / (n * porMes); const x = i.passo === 1 ? Math.ceil(q) : q >= 20 ? Math.ceil(q / 5) * 5 : Math.round(q * 10) / 10; return `${fmt(x)} ${unidade(x, i.unidade)} por vez`; }
    if (i.tipo === 'habito') { const pede = semanal ? Math.min(7, Math.ceil(total / porMes - 0.15)) : Math.ceil(total); return `${n} de ${pede}${semanal ? ' por semana' : ' dias'}`; }
    return i.subs ? `${n} de ${total} subtarefas` : colunas.find((c) => c.k === de(i)[0])!.nome;
  };
  const conta = (k: number) => linhas.filter((l) => de(l.i).includes(k)).length;
  const alto = Math.max(1, ...colunas.map((c) => conta(c.k)));
  const guardado = salva ? soDaqui(salva) : {};
  const igual = (l: LinhaAgenda) => String(de(l.i)) === String(guardado[l.i.id] ?? []);
  const salvo = !!salva && linhas.every(igual);
  // Item que não mudou guarda os dias que passaram; mudar os dias zera o atraso.
  const confirmar = () => agendar(Object.fromEntries(linhas.map((l) => [l.i.id, salva && igual(l) ? (salva[l.i.id] ?? []) : de(l.i)])));
  const devendo = (l: LinhaAgenda) => (semanal || !salva || !igual(l) ? 0 : atraso(l.i, salva[l.i.id]));
  const perdidos = linhas.reduce((n, l) => n + devendo(l), 0);
  /** Encaixa os dias perdidos nos dias mais vazios que restam. */
  const redistribuir = () => {
    const p = { ...plano };
    for (const l of linhas) for (let n = devendo(l); n > 0; n--) {
      const livre = colunas.filter((c) => !p[l.i.id]!.includes(c.k)).sort((a, b) => linhas.filter((x) => p[x.i.id]?.includes(a.k)).length - linhas.filter((x) => p[x.i.id]?.includes(b.k)).length)[0];
      if (livre) p[l.i.id] = [...p[l.i.id]!, livre.k].sort((a, b) => a - b);
    }
    muda(p);
  };
  const vazios = linhas.filter((l) => !de(l.i).length);
  const completar = () => muda({ ...plano, ...sugerir(vazios, colunas, quantas) });
  const dentro = linhas.filter((l) => de(l.i).length).length;
  return (
    <section className="ag" aria-label={titulo} data-semanal={semanal ? '' : undefined}>
      <header>
        <h3>{titulo}</h3>
        {salvo && vazios.length > 0 && <button type="button" className="in-txt" onClick={completar}>Sugerir para todos</button>}
        {salvo ? <span className="ag-ok"><Icone nome="check" tamanho={14} />Agendado</span> : <Botao tamanho="pequeno" desativado={!dentro} aoPressionar={confirmar}>{acao}</Botao>}
      </header>
      {perdidos > 0 && <p className="ag-aviso" role="status"><i />{perdidos === 1 ? '1 dia agendado passou' : `${perdidos} dias agendados passaram`} sem registro<button type="button" className="in-txt" onClick={redistribuir}>Redistribuir</button></p>}
        <div className="ag-grade">
          <div className="ag-lin ag-cab" aria-hidden="true"><span /><span /><span className="ag-dias">{colunas.map((c) => <span key={c.k} data-semana={c.semana ? '' : undefined}>{c.letra && <small>{c.letra}</small>}{c.n}</span>)}</span><span /></div>
          {linhas.map((l) => (
            <div key={l.i.id} className="ag-lin" style={tom(l.o)} data-fora={de(l.i).length ? undefined : ''}>
              <Marca i={l.i} />
              <span className="mn-tit">{l.i.titulo}</span>
              <span className="ag-dias" role="group" aria-label={`Dias de ${l.i.titulo}`}>{colunas.map((c) => <button key={c.k} type="button" data-semana={c.semana ? '' : undefined} aria-pressed={de(l.i).includes(c.k)} aria-label={`${l.i.titulo}, ${c.nome}`} title={c.nome} onClick={() => tocar(l.i, c.k)}><i /></button>)}</span>
              <span className="ag-qt" data-atras={devendo(l) ? '' : undefined}>{devendo(l) ? textoAtraso(devendo(l)) : texto(l)}</span>
              <button type="button" className="mn-x ag-x" aria-label={de(l.i).length ? `Tirar ${l.i.titulo} da agenda` : `Sugerir dias para ${l.i.titulo}`} title={de(l.i).length ? 'Tirar da agenda' : 'Sugerir dias'} onClick={() => muda({ ...plano, [l.i.id]: de(l.i).length ? [] : sugerir([l], colunas, quantas)[l.i.id]! })}><Icone nome={de(l.i).length ? 'x' : 'plus'} tamanho={14} /></button>
            </div>
          ))}
          <div className="ag-lin ag-carga"><span /><span>Itens por dia</span><span className="ag-dias">{colunas.map((c) => <span key={c.k} data-semana={c.semana ? '' : undefined} style={{ '--h': conta(c.k) / alto } as React.CSSProperties}>{conta(c.k) || ''}</span>)}</span><span /></div>
        </div>
    </section>
  );
}
