/**
 * Desfazer e refazer nas tarefas (Ctrl+Z). Guarda só o que cada ação mudou, campo a campo, e não a lista inteira: desfazer
 * depois de uma recarga não leva junto o que veio do servidor. Puro.
 */
import { percorrer, type Tarefa } from '../tela/dados';
import { localizar, reinserir, type Local } from '../tela/locais';

type Campos = Partial<Record<keyof Tarefa, unknown>>;
type Item =
  | { tipo: 'nova' | 'sumiu'; id: string; l: Local }
  | { tipo: 'mudou'; id: string; de: Campos; para: Campos; maeDe?: string; maePara?: string };
interface Passo {
  itens: Item[];
  em: number;
}

const igual = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
/** Mudam sozinhos com o dia ou com a mãe; não contam como ação. */
const FORA = new Set<string>(['id', 'filhos', 'vez']);

export function comparar(antes: Tarefa[], depois: Tarefa[]): Item[] {
  const mapa = (ts: Tarefa[]) => new Map(percorrer(ts).map((x) => [x.t.id, x]));
  const a = mapa(antes);
  const d = mapa(depois);
  const itens: Item[] = [];
  for (const [id, x] of a) {
    // A subtarefa sai e volta com a mãe.
    if (!d.has(id) && !x.maes.some((m) => !d.has(m.id)))
      itens.push({ tipo: 'sumiu', id, l: localizar(antes, id)! });
  }
  for (const [id, x] of d) {
    const v = a.get(id);
    if (!v) {
      if (!x.maes.some((m) => !a.has(m.id)))
        itens.push({ tipo: 'nova', id, l: localizar(depois, id)! });
      continue;
    }
    const de: Campos = {};
    const para: Campos = {};
    for (const k of new Set([...Object.keys(v.t), ...Object.keys(x.t)]) as Set<keyof Tarefa>)
      if (!FORA.has(k) && !igual(v.t[k], x.t[k])) [de[k], para[k]] = [v.t[k], x.t[k]];
    const maeDe = v.maes.at(-1)?.id;
    const maePara = x.maes.at(-1)?.id;
    if (maeDe !== maePara || Object.keys(de).length)
      itens.push({ tipo: 'mudou', id, de, para, maeDe, maePara });
  }
  return itens;
}

const inverso = (itens: Item[]): Item[] =>
  itens
    .map((i): Item =>
      i.tipo === 'mudou'
        ? { ...i, de: i.para, para: i.de, maeDe: i.maePara, maePara: i.maeDe }
        : { ...i, tipo: i.tipo === 'nova' ? 'sumiu' : 'nova' },
    )
    .reverse();

const tirar = (ts: Tarefa[], id: string): Tarefa[] =>
  ts.filter((t) => t.id !== id).map((t) => (t.filhos ? { ...t, filhos: tirar(t.filhos, id) } : t));
const trocar = (ts: Tarefa[], id: string, c: Campos): Tarefa[] =>
  ts.map((t) =>
    t.id === id
      ? ({ ...t, ...c } as Tarefa)
      : t.filhos
        ? { ...t, filhos: trocar(t.filhos, id, c) }
        : t,
  );

function aplicar(ts: Tarefa[], itens: Item[]): Tarefa[] {
  return itens.reduce((r, i) => {
    const l = localizar(r, i.id);
    if (i.tipo === 'nova') {
      const semMae = i.l.maeId != null && !localizar(r, i.l.maeId);
      return l || semMae ? r : reinserir(r, i.l);
    }
    if (!l) return r;
    if (i.tipo !== 'mudou') return tirar(r, i.id);
    const n = Object.keys(i.para).length ? trocar(r, i.id, i.para) : r;
    if (i.maeDe === i.maePara || (i.maePara && !localizar(r, i.maePara))) return n;
    return reinserir(tirar(n, i.id), { t: localizar(n, i.id)!.t, maeId: i.maePara, i: 0 });
  }, ts);
}

const chave = (itens: Item[]) =>
  itens
    .map((i) =>
      i.tipo === 'mudou'
        ? `${i.id} ${JSON.stringify([i.de, i.para], (_, v) => v ?? null)}${i.maeDe}>${i.maePara}`
        : `${i.tipo} ${i.id}`,
    )
    .sort()
    .join('|');
/** Escrever num campo de texto vira uma ação só, e não uma por letra. */
const escrita = (itens: Item[]) => {
  const [i] = itens;
  if (itens.length !== 1 || i!.tipo !== 'mudou') return null;
  const ks = Object.keys(i!.para);
  return ks.length === 1 && /^(titulo|descricao|notas)$/.test(ks[0]!) ? `${i!.id} ${ks[0]}` : null;
};

const MAXIMO = 50;
/** Mudanças quase no mesmo instante são de uma ação só ("Sugerir um dia para todas"). */
const JUNTO = 50;
const ESCREVENDO = 1500;

export class Historico {
  private feitos: Passo[] = [];
  private desfeitos: Passo[] = [];

  limpar() {
    this.feitos = [];
    this.desfeitos = [];
  }

  anotar(antes: Tarefa[], depois: Tarefa[], agora = Date.now()) {
    const itens = comparar(antes, depois);
    if (!itens.length) return;
    const u = this.feitos.at(-1);
    // O "Desfazer" de um aviso, ou voltar à mão ao que era: a ação sai da história em vez de entrar outra.
    if (u && chave(inverso(u.itens)) === chave(itens)) {
      this.desfeitos.push(this.feitos.pop()!);
      return;
    }
    this.desfeitos = [];
    const e = escrita(itens);
    if (
      u &&
      (agora - u.em < JUNTO || (e && agora - u.em < ESCREVENDO && e === escrita([u.itens.at(-1)!])))
    ) {
      u.itens.push(...itens);
      u.em = agora;
      return;
    }
    this.feitos.push({ itens, em: agora });
    if (this.feitos.length > MAXIMO) this.feitos.shift();
  }

  /** A lista sem a última ação, e em quais tarefas ela mexeu; `null` se não há o que desfazer. */
  desfazer(ts: Tarefa[]) {
    return this.mover(ts, this.feitos, this.desfeitos, inverso);
  }
  refazer(ts: Tarefa[]) {
    return this.mover(ts, this.desfeitos, this.feitos, (i) => i);
  }
  private mover(ts: Tarefa[], de: Passo[], para: Passo[], f: (i: Item[]) => Item[]) {
    for (let p = de.pop(); p; p = de.pop()) {
      const n = aplicar(ts, f(p.itens));
      // A tarefa já não existe (excluída em outro aparelho): tenta a ação anterior.
      if (!comparar(ts, n).length) continue;
      para.push({ ...p, em: 0 });
      const ids = [...new Set(p.itens.map((i) => i.id))];
      const achar = (x: Tarefa[]) => localizar(x, ids[0]!)?.t.titulo;
      return {
        ts: n,
        nome: ids.length === 1 ? (achar(n) ?? achar(ts) ?? '') : `${ids.length} tarefas`,
      };
    }
    return null;
  }
}
