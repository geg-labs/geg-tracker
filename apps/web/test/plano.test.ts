import { objetivoDaTarefa } from '../src/tela/mes/ligacao';
import type { PlanDto } from '@geg/schemas';
import { PlanBatch } from '@geg/schemas';
import { beforeEach, describe, expect, it } from 'vitest';
import { Conta, lerAntigas, lotes } from '../src/dados/conta';
import { semLinhas, somaMes, type Linhas } from '../src/dados/plano';
import { ErroApi } from '../src/dados/api';
import type { Tarefa } from '../src/tela/dados';
import {
  comLog,
  id,
  levar,
  marcarDia,
  naOrdem,
  pularDia,
  porNoLugar,
  type Item,
  type Obj,
  type Ordem,
} from '../src/tela/mes/dados';
import { habitosDe } from '../src/tela/mes/habitos';
import { FONTE, noMes, sequencia } from '../src/tela/mes/historico';
import { feitoNoAno, porMes, type ObjAno, ordenarAnos } from '../src/tela/mes/anual';
import {
  aceitar,
  aDecidir,
  comNumero,
  comPlanejado,
  dizer,
  guardarInicial,
  inicial,
  intsDe,
  parteDe,
  planejado,
  planoVisto,
  semMes,
  sobras,
  tirarInt,
  type Esqueleto,
  type Int,
  type PlanoVisto,
  porNosMeses,
} from '../src/tela/mes/esqueleto';
import { fluxo } from '../src/tela/mes/planejar';
import { progressoObjetivo } from '../src/tela/mes/ritmo';
import { definirHoje } from '../src/tela/visoes';

const AREA = '0190a000-0000-7000-8000-000000000001';
/** Uma conta de mentira: o servidor é um objeto que recebe as linhas. */
function mundo(dia: string, dto: PlanDto = semLinhas(), tarefas: Tarefa[] = []) {
  definirHoje(dia, 0);
  const m = {
    dia,
    tarefas,
    servidor: structuredClone(dto),
    enviadas: [] as Linhas[],
    avisos: [] as string[],
    falhar: null as Error | null,
  };
  const conta = new Conta(
    structuredClone(dto),
    () => ({
      dia,
      agora: new Date(`${dia}T12:00:00`).getTime(),
      diaDe: (ms) => {
        const d = new Date(ms);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      },
    }),
    {
      tarefas: () => m.tarefas,
      setTarefas: (f) => void (m.tarefas = f(m.tarefas)),
      ocupado: () => false,
      mudou: () => {},
      avisar: (t) => void m.avisos.push(t),
    },
    {
      ler: () => Promise.resolve(vivas(m.servidor)),
      gravar: (l) => {
        if (m.falhar) return Promise.reject(m.falhar);
        PlanBatch.parse(l);
        m.enviadas.push(l);
        for (const t of Object.keys(l) as (keyof Linhas)[])
          for (const x of l[t]) {
            const ls = m.servidor[t] as { id: string }[];
            const n = ls.findIndex((y) => y.id === x.id);
            if (n < 0) ls.push(x);
            else ls[n] = x;
          }
        return Promise.resolve();
      },
    },
  );
  return Object.assign(m, { conta, d: () => conta.dados() });
}
/** O que o GET devolve: sem as linhas excluídas. */
const vivas = (d: PlanDto): PlanDto => ({
  ...structuredClone(d),
  trackers: d.trackers.filter((x) => !x.deleted),
  entries: d.entries.filter((x) => !x.deleted),
  goals: d.goals.filter((x) => !x.deleted),
  items: d.items.filter((x) => !x.removed),
  steps: d.steps.filter((x) => !x.deleted),
});
const habito = (x: Partial<Item> = {}): Item => ({
  id: id(),
  titulo: 'Treinar',
  tipo: 'habito',
  compromisso: 12,
  unidade: 'dias',
  feito: 0,
  log: [],
  ...x,
});
const quantidade = (x: Partial<Item> = {}): Item => ({
  id: id(),
  titulo: 'Correr 60 km',
  tipo: 'quantidade',
  compromisso: 60,
  unidade: 'km',
  feito: 0,
  log: [],
  ...x,
});
const objetivo = (itens: Item[], x: Partial<Obj> = {}): Obj => ({
  id: id(),
  titulo: 'Saúde',
  area: AREA,
  prio: null,
  itens,
  ...x,
});
const doAno = (x: Partial<ObjAno> = {}): ObjAno => ({
  id: id(),
  titulo: 'Correr 400 km',
  area: AREA,
  como: 'numero',
  meta: 400,
  un: 'km',
  meses: [],
  passos: [],
  ...x,
});
/** Reabre o app: outro dia, com o que foi salvo. */
async function reabrir(m: ReturnType<typeof mundo>, dia = m.dia) {
  await m.conta.enviar();
  return mundo(dia, vivas(m.servidor), m.tarefas);
}

beforeEach(() => definirHoje('2026-12-10', 0));

describe('conta vazia', () => {
  it('mostra listas vazias e não grava nada', async () => {
    const m = mundo('2026-12-10');
    const d = m.d();
    expect([d.objs, d.jan, d.soltos, d.anos, d.plano, d.notas]).toEqual([
      [],
      [],
      [],
      [[], []],
      null,
      {},
    ]);
    d.setObjs((x) => x);
    d.setJan((x) => x);
    d.setSoltos((x) => x);
    d.setAnos((x) => x);
    await m.conta.enviar();
    expect(m.enviadas).toEqual([]);
    expect(FONTE.anos).toBe(0);
  });
});

describe('hábitos', () => {
  it('marcar, pular e desmarcar viram registros, e sobrevivem a reabrir', async () => {
    let m = mundo('2026-12-10');
    m.d().setSoltos([habito({ area: AREA })]);
    const mudar = (f: (i: Item) => Item) => m.d().setSoltos((xs) => xs.map(f));
    mudar((i) => marcarDia(i, 10));
    mudar((i) => marcarDia(i, 9));
    mudar((i) => pularDia(i, 8));
    mudar((i) => marcarDia(i, 9));
    m = await reabrir(m);
    const i = m.d().soltos[0]!;
    expect(i.log).toEqual([[10, 1]]);
    expect(i.pulos).toEqual([8]);
    expect(i.feito).toBe(1);
    expect(i.area).toBe(AREA);
    expect(m.servidor.trackers[0]!.valueType).toBe('boolean');
  });
  it('com quantidade: o dia só conta quando chega à meta', async () => {
    let m = mundo('2026-12-10');
    m.d().setSoltos([
      habito({ titulo: 'Água', porDia: { meta: 2, un: 'litros', passo: 0.25 } }),
      habito({
        titulo: 'Ler',
        livre: true,
        compromisso: 0,
        unidade: 'páginas',
        porDia: { meta: 0, un: 'páginas', passo: 5 },
      }),
    ]);
    m.d().setSoltos((xs) =>
      xs.map((i) =>
        comLog(
          i,
          i.livre
            ? [[10, 12]]
            : [
                [9, 1],
                [9, 1],
                [10, 0.25],
              ],
        ),
      ),
    );
    m = await reabrir(m);
    const [agua, ler] = m.d().soltos;
    expect(agua!.feito).toBe(1);
    expect(agua!.porDia).toEqual({ meta: 2, un: 'litros', passo: 0.25 });
    expect([ler!.livre, ler!.feito, ler!.compromisso, ler!.unidade]).toEqual([
      true,
      12,
      0,
      'páginas',
    ]);
  });
  it('criado no dia 25 para todo dia, em janeiro pede o mês inteiro', async () => {
    let m = mundo('2026-12-25');
    m.d().setSoltos([habito({ compromisso: 7, desde: 25 })]);
    expect(m.d().soltos[0]!.compromisso).toBe(7);
    expect(m.d().soltos[0]!.desde).toBe(25);
    m.d().setSoltos((xs) => xs.map((i) => marcarDia(marcarDia(i, 25), 25)));
    m.d().setSoltos((xs) => xs.map((i) => marcarDia(i, 25)));
    m = await reabrir(m, '2027-01-02');
    const i = m.d().soltos[0]!;
    expect(i.compromisso).toBe(31);
    expect(i.desde).toBeUndefined();
    expect(i.log).toEqual([]);
    expect(noMes(i, -1)!.log).toEqual([[25, 1]]);
    expect(noMes(i, -1)!.compromisso).toBe(7);
    expect(noMes(i, -2)).toBeNull();
  });
  it('a sequência atravessa a virada do ano', async () => {
    let m = mundo('2026-12-31');
    m.d().setSoltos([habito({ compromisso: 31 })]);
    m.d().setSoltos((xs) =>
      xs.map((i) =>
        comLog(i, [
          [29, 1],
          [30, 1],
          [31, 1],
        ]),
      ),
    );
    m = await reabrir(m, '2027-01-01');
    m.d().setSoltos((xs) => xs.map((i) => marcarDia(i, 1)));
    m.d();
    expect(sequencia(m.d().soltos[0]!).atual).toBe(4);
  });
  it('arquivar, excluir e voltar', async () => {
    let m = mundo('2026-12-10');
    m.d().setSoltos([habito(), habito({ titulo: 'Ler' })]);
    m.d().tirar(m.d().soltos[0]!, 'arquivar');
    expect(m.d().soltos.map((i) => i.titulo)).toEqual(['Ler']);
    expect(m.d().arquivados.map((i) => i.titulo)).toEqual(['Treinar']);
    const ler = m.d().soltos[0]!;
    m.d().tirar(ler, 'excluir');
    expect(m.d().soltos).toEqual([]);
    m.d().voltar(ler);
    m = await reabrir(m);
    expect(m.d().soltos.map((i) => i.titulo)).toEqual(['Ler']);
  });
});

describe('objetivos do mês', () => {
  it('guarda itens, meta trocada e registros; hábito sem total não muda o progresso', async () => {
    let m = mundo('2026-12-10');
    m.d().setObjs([
      objetivo([
        quantidade({ passo: 1 }),
        habito({ livre: true, compromisso: 0, porDia: { meta: 0, un: 'min' }, unidade: 'min' }),
      ]),
    ]);
    m.d().setObjs((xs) =>
      xs.map((o) => ({
        ...o,
        itens: o.itens.map((i) =>
          i.tipo === 'quantidade' ? comLog({ ...i, compromisso: 40, antes: 60 }, [[10, 20]]) : i,
        ),
      })),
    );
    m = await reabrir(m);
    const o = m.d().objs[0]!;
    expect(o.itens[0]).toMatchObject({ compromisso: 40, antes: 60, feito: 20, passo: 1 });
    expect(progressoObjetivo(o)).toBe(0.5);
  });
  it('a tarefa do objetivo é uma tarefa de verdade, dos dois lados', () => {
    const m = mundo('2026-12-10');
    m.d().setObjs([
      objetivo([
        { id: id(), titulo: 'Comprar tênis', tipo: 'tarefa', compromisso: 1, feito: 0, log: [] },
      ]),
    ]);
    expect(m.tarefas[0]).toMatchObject({ titulo: 'Comprar tênis', status: 'todo', area: AREA });
    m.d().setObjs((xs) =>
      xs.map((o) => ({
        ...o,
        itens: o.itens.map((i) => ({ ...comLog(i, [[10, 1]]), status: 'done' as const })),
      })),
    );
    expect(m.tarefas[0]).toMatchObject({ status: 'done', fechada: 0 });
    m.tarefas = [{ ...m.tarefas[0]!, status: 'todo', fechada: undefined }];
    expect(m.d().objs[0]!.itens[0]!.feito).toBe(0);
    // A linha do objetivo muda a prioridade; prazo, dia e tempo mudam no detalhe da tarefa.
    m.d().setObjs((xs) =>
      xs.map((o) => ({
        ...o,
        itens: o.itens.map((i) => ({ ...i, prio: 1 as const })),
      })),
    );
    expect(m.tarefas[0]).toMatchObject({ prio: 1, status: 'todo' });
    m.tarefas = [{ ...m.tarefas[0]!, prazo: 3 }];
    expect(m.d().objs[0]!.itens[0]).toMatchObject({ prio: 1, prazo: 3 });
    m.d().setObjs((xs) =>
      xs.map((o) => ({
        ...o,
        itens: o.itens.map((i) => ({ ...i, prio: null })),
      })),
    );
    expect(m.tarefas[0]!.prio).toBeNull();
    expect(m.tarefas[0]!.prazo).toBe(3);
    // O detalhe da tarefa sabe o objetivo dela; ao sair, deixa de ter.
    const daTarefa = m.tarefas[0]!.id;
    expect(objetivoDaTarefa(m.d(), daTarefa)).toMatchObject({ id: m.d().objs[0]!.id, mes: 0 });
    expect(objetivoDaTarefa({ objs: [], jan: m.d().objs }, daTarefa)?.mes).toBe(1);
    expect(objetivoDaTarefa({ objs: [], jan: [] }, daTarefa)).toBeUndefined();
    // Tirar do objetivo não apaga a tarefa.
    m.d().setObjs([]);
    expect(m.tarefas).toHaveLength(1);
  });
  it('subtarefas contam uma a uma; cancelada sai da conta', () => {
    const sub = (titulo: string, x: Partial<Tarefa>): Tarefa => ({
      id: id(),
      titulo,
      area: AREA,
      prio: null,
      status: 'todo',
      ...x,
    });
    const t: Tarefa = {
      ...sub('Mala', {}),
      filhos: [
        sub('Roupas', { status: 'done', fechada: 2 }),
        sub('Remédios', {}),
        sub('Livro', { status: 'cancelled' }),
      ],
    };
    const m = mundo('2026-12-10', semLinhas(), [t]);
    m.d().setObjs([
      objetivo([
        { id: id(), ref: t.id, titulo: 'Mala', tipo: 'tarefa', compromisso: 2, feito: 0, log: [] },
      ]),
    ]);
    const i = m.d().objs[0]!.itens[0]!;
    expect([i.feito, i.compromisso, i.log]).toEqual([1, 2, [[8, 1]]]);
  });
  it('hábito entra num objetivo, sai e desfaz sem perder registros', async () => {
    let m = mundo('2026-12-10');
    m.d().setSoltos([habito({ area: AREA })]);
    m.d().setSoltos((xs) => xs.map((i) => marcarDia(i, 10)));
    m.d().setObjs([objetivo([])]);
    const h = m.d().soltos[0]!;
    m.d().setSoltos((xs) => xs.filter((i) => i.id !== h.id));
    m.d().setObjs((xs) =>
      xs.map((o) => ({ ...o, itens: [...o.itens, { ...h, area: undefined }] })),
    );
    expect(m.d().soltos).toEqual([]);
    expect(m.d().objs[0]!.itens[0]!.log).toEqual([[10, 1]]);
    const antes = m.d().objs;
    m.d().setObjs([]);
    expect(m.d().soltos).toHaveLength(1);
    m.d().setObjs(antes);
    m = await reabrir(m);
    expect(m.d().soltos).toEqual([]);
    expect(m.d().objs[0]!.itens[0]!.feito).toBe(1);
  });
  it('a agenda guarda o dia; a do mês seguinte vale para cada dia da semana', async () => {
    let m = mundo('2026-12-10');
    m.d().setObjs([objetivo([quantidade()])]);
    const i = m.d().objs[0]!.itens[0]!;
    m.d().setPlano({ [i.id]: { 15: 7 } });
    m.d().setJan([objetivo([quantidade()])]);
    m.d().setPlanoJan({ [m.d().jan[0]!.itens[0]!.id]: { 5: 10 } });
    m = await reabrir(m);
    expect(m.d().plano).toEqual({ [i.id]: { 15: 7 } });
    expect(Object.values(m.d().planoJan!)).toEqual([{ 5: 10 }]);
    m = await reabrir(m, '2027-01-01');
    // Sextas de janeiro de 2027.
    expect(Object.values(m.d().plano!)).toEqual([{ 1: 10, 8: 10, 15: 10, 22: 10, 29: 10 }]);
  });
});

describe('virada do mês', () => {
  it('leva o que falta: a quantidade recomeça, o hábito e a tarefa são os mesmos', async () => {
    let m = mundo('2026-12-30');
    m.d().setObjs([
      objetivo([
        quantidade(),
        // Os 2 dias que restam: em janeiro, o mês inteiro.
        habito({ compromisso: 2 }),
        { id: id(), titulo: 'Tênis', tipo: 'tarefa', compromisso: 1, feito: 0, log: [] },
      ]),
      objetivo([], { titulo: 'Outro' }),
    ]);
    m.d().setObjs((xs) =>
      xs.map((o) => ({
        ...o,
        itens: o.itens.map((i) =>
          i.tipo === 'quantidade'
            ? comLog(i, [[30, 32]])
            : i.tipo === 'habito'
              ? marcarDia(i, 30)
              : i,
        ),
      })),
    );
    const [o, outro] = m.d().objs;
    m.d().setFora([outro!.id]);
    m.d().setJan((xs) => [...xs, levar(o!, 'resto')]);
    m.d().setDecidido(true);
    m.d().setNotas({ [AREA]: [...Array<null>(11).fill(null), 3] });
    expect(m.tarefas).toHaveLength(1);
    const j = m.d().jan[0]!;
    expect([j.leva, j.continua]).toEqual(['resto', o!.id]);
    expect(j.itens.map((i) => i.base?.titulo)).toEqual(['Correr 60 km', 'Treinar', 'Tênis']);
    m = await reabrir(m);
    expect([m.d().decidido, m.d().fora, m.d().notas[AREA]![11]]).toEqual([true, [outro!.id], 3]);
    m = await reabrir(m, '2027-01-03');
    const [n] = m.d().objs;
    expect(m.d().objs).toHaveLength(1);
    expect(n!.itens.map((i) => [i.titulo, i.feito, i.compromisso])).toEqual([
      ['Correr 28 km', 0, 28],
      ['Treinar', 0, 31],
      ['Tênis', 0, 1],
    ]);
    expect(m.d().soltos).toEqual([]);
    expect(m.d().decidido).toBe(false);
    const [antes] = FONTE.objetivos(-1);
    // 32 de 60, 1 de 2 e 0 de 1.
    expect(antes!.v).toBeCloseTo((32 / 60 + 1 / 2) / 3);
    expect(antes!.ys).toHaveLength(31);
    expect(antes!.ys[28]).toBe(0);
    expect(FONTE.anos).toBe(1);
  });
  it('desistir de levar tira do rascunho só o que nasceu nele', () => {
    const m = mundo('2026-12-30');
    m.d().setObjs([objetivo([habito()])]);
    m.d().setJan([levar(m.d().objs[0]!, 'igual')]);
    m.d().setJan((xs) => [
      ...xs,
      objetivo([
        { id: id(), titulo: 'Nova', tipo: 'tarefa', compromisso: 1, feito: 0, log: [] },
        habito({ titulo: 'Novo' }),
      ]),
    ]);
    expect(m.d().soltos).toEqual([]);
    expect(m.tarefas).toHaveLength(1);
    const antes = m.d().jan;
    m.d().setJan([]);
    expect(m.tarefas).toEqual([]);
    expect(m.d().objs[0]!.itens).toHaveLength(1);
    m.d().setJan(antes);
    expect(m.d().jan.flatMap((o) => o.itens.map((i) => i.titulo))).toEqual([
      'Treinar',
      'Nova',
      'Novo',
    ]);
  });
});

describe('objetivos do ano', () => {
  it('soma o mensal ligado e os registros dele, sem contar duas vezes', async () => {
    let m = mundo('2026-11-20');
    m.d().setAnos([[doAno()], []]);
    const ano = m.d().anos[0][0]!;
    m.d().setObjs([objetivo([quantidade()], { anual: ano.id })]);
    m.d().setObjs((xs) =>
      xs.map((o) => ({ ...o, itens: o.itens.map((i) => comLog(i, [[20, 30]])) })),
    );
    expect(feitoNoAno(m.d().anos[0][0]!, m.d().objs)).toBe(30);
    m = await reabrir(m, '2026-12-05');
    const somar = (n: number) =>
      m
        .d()
        .setAnos(([a, b]) => [
          a.map((o) => ({ ...o, meses: o.meses.map((x, k) => (k === 11 ? x + n : x)) })),
          b,
        ]);
    somar(8);
    somar(5);
    somar(-5);
    m = await reabrir(m);
    const o = m.d().anos[0][0]!;
    expect(porMes(o, m.d().objs).slice(9)).toEqual([0, 30, 8]);
  });
  it('por prioridade ou na ordem que a pessoa arrastou', async () => {
    let m = mundo('2026-12-05');
    m.d().setAnos([['A', 'B', 'C'].map((titulo) => doAno({ titulo })), []]);
    m.d().setAnos(([a, b]) => [a.map((o) => (o.titulo === 'C' ? { ...o, prio: 1 } : o)), b]);
    const nomes = (modo: Ordem) => ordenarAnos(m.d().anos, modo)[0].map((o) => o.titulo);
    expect([nomes('prioridade'), nomes('manual')]).toEqual([
      ['C', 'A', 'B'],
      ['A', 'B', 'C'],
    ]);
    // Arrastar B para o lugar de C, na lista por prioridade: C, A, B → B, C, A.
    const [xs] = ordenarAnos(m.d().anos, 'prioridade');
    m.d().setAnos(([, b]) => [porNoLugar(xs, xs[2]!.id, xs[0]!.id), b]);
    m = await reabrir(m);
    m.d().setAnos(([a, b]) => [[...a, doAno({ titulo: 'Novo' })], b]);
    expect([nomes('manual'), nomes('prioridade')]).toEqual([
      ['B', 'C', 'A', 'Novo'],
      ['C', 'B', 'A', 'Novo'],
    ]);
  });
  it('objetivos do mês, itens e hábitos ficam onde foram arrastados', async () => {
    let m = mundo('2026-12-05');
    const [a, b, c] = ['A', 'B', 'C'].map((titulo) =>
      objetivo([habito({ titulo: `h${titulo}` }), quantidade({ titulo: `q${titulo}` })], {
        titulo,
      }),
    );
    m.d().setObjs([a!, b!, c!]);
    m.d().setObjs((xs) => porNoLugar(xs, c!.id, a!.id));
    m.d().setObjs((xs) =>
      xs.map((o) =>
        o.id === c!.id ? { ...o, itens: porNoLugar(o.itens, o.itens[1]!.id, o.itens[0]!.id) } : o,
      ),
    );
    m.d().setObjs((xs) =>
      xs.map((o, k) => ({
        ...o,
        itens: o.itens.map((i) => (i.tipo === 'habito' ? { ...i, ordemHab: 2 - k } : i)),
      })),
    );
    m = await reabrir(m);
    const objs = naOrdem(m.d().objs);
    expect(objs.map((o) => o.titulo)).toEqual(['C', 'A', 'B']);
    expect(objs[0]!.itens.map((i) => i.titulo)).toEqual(['qC', 'hC']);
    expect(habitosDe(m.d()).map((h) => h.i.titulo)).toEqual(['hB', 'hA', 'hC']);
  });
  it('item criado sem o número espera a meta, fora da conta do objetivo', async () => {
    let m = mundo('2026-12-05');
    const livro = quantidade({ titulo: 'Livro 1', unidade: 'páginas', compromisso: 0 });
    m.d().setObjs([
      objetivo([
        habito({
          compromisso: 10,
          log: [
            [1, 1],
            [2, 1],
          ],
          feito: 2,
        }),
        livro,
      ]),
    ]);
    m = await reabrir(m);
    expect(progressoObjetivo(m.d().objs[0]!)).toBeCloseTo(0.2);
    // Terminar o mês sem definir leva o item junto.
    expect(levar(m.d().objs[0]!, 'resto').itens.map((i) => i.titulo)).toContain('Livro 1');
    m.d().setObjs((xs) =>
      xs.map((o) => ({
        ...o,
        itens: o.itens.map((i) =>
          i.titulo === 'Livro 1' ? comLog({ ...i, compromisso: 300 }, [[5, 120]]) : i,
        ),
      })),
    );
    m = await reabrir(m);
    // 20% e 40% → 30%.
    expect(progressoObjetivo(m.d().objs[0]!)).toBeCloseTo(0.3);
    expect(m.d().objs[0]!.itens[1]!.antes).toBeUndefined();
  });
  it('Pra mim guarda, muda e tira', async () => {
    let m = mundo('2026-12-05');
    const g = { id: id(), nome: 'Ler', icone: 'book' as const, min: 30 };
    const cafe = { id: id(), nome: 'Café novo', icone: 'cafe' as const, uma: true };
    m.d().setGostos([g, cafe]);
    m.d().setGostos((xs) => xs.map((x) => (x.id === g.id ? { ...x, ultimo: '2026-12-05' } : x)));
    m.d().setGostos((xs) => xs.filter((x) => x.id !== cafe.id));
    m = await reabrir(m);
    expect(m.d().gostos).toEqual([{ ...g, ultimo: '2026-12-05' }]);
  });
  it('passos guardam o mês, e o do ano seguinte continua o deste', async () => {
    let m = mundo('2026-12-05');
    const p = (titulo: string) => ({ id: id(), titulo, mes: null });
    m.d().setAnos([[doAno({ como: 'passos', passos: [p('Um'), p('Dois')] })], []]);
    m.d().setAnos(([a, b]) => [
      a.map((o) => ({ ...o, passos: o.passos.map((x, k) => (k ? x : { ...x, mes: 11 })) })),
      b,
    ]);
    const o = m.d().anos[0][0]!;
    m.d().setAnos(([a, b]) => [
      a,
      [
        ...b,
        { ...o, id: id(), de: o.id, passos: o.passos.slice(1).map((x) => ({ ...x, id: id() })) },
      ],
    ]);
    m = await reabrir(m, '2027-01-02');
    expect(m.d().anos[0][0]!.passos).toMatchObject([{ titulo: 'Dois', mes: null }]);
    expect(m.servidor.steps.map((s) => s.doneDay)).toEqual(['2026-12-05', null, null]);
  });
});

describe('fila', () => {
  it('manda quem é citado antes, em lotes', () => {
    const l = semLinhas();
    l.entries = Array.from({ length: 50 }, () => ({}) as never);
    l.trackers = [{} as never];
    const r = lotes(l);
    expect(r.map((x) => [x.trackers.length, x.entries.length])).toEqual([
      [1, 39],
      [0, 11],
    ]);
  });
  it('sem rede guarda e tenta de novo; recusada, volta ao que está salvo', async () => {
    const m = mundo('2026-12-10');
    m.falhar = new TypeError('fetch');
    m.d().setSoltos([habito()]);
    await m.conta.enviar();
    expect(m.conta.ocupado).toBe(true);
    m.falhar = null;
    await m.conta.enviar();
    expect(m.servidor.trackers).toHaveLength(1);
    m.falhar = new ErroApi(409, 'invalid_reference');
    m.d().setSoltos((xs) => xs.map((i) => ({ ...i, titulo: 'Outro' })));
    await m.conta.enviar();
    expect(m.d().soltos[0]!.titulo).toBe('Treinar');
    expect(m.avisos).toHaveLength(2);
    m.conta.parar();
  });
  it('soma meses', () => {
    expect([somaMes('2026-12', 1), somaMes('2027-01', -1), somaMes('2026-03', -14)]).toEqual([
      '2027-01',
      '2026-12',
      '2025-01',
    ]);
  });
});

describe('como se planeja', () => {
  const tarefa = (x: Partial<Tarefa>): Tarefa => ({
    id: id(),
    titulo: 'Declarar imposto',
    area: AREA,
    prio: null,
    status: 'todo',
    criada: 0,
    ...x,
  });
  const em = (date: string | null) => ({ date, week: null });
  const mudou = (taskId: string, dia: string, de: string, para: string) => ({
    taskId,
    at: new Date(`${dia}T12:00:00`).getTime(),
    from: em(de),
    to: em(para),
  });
  it('adiada conta por mudança; no plano do dia, só o que já fechou, e feita só no próprio dia', () => {
    const a = tarefa({ criada: 20, plano: { dia: 0 } });
    const b = tarefa({ criada: 20, plano: { dia: -3 }, status: 'done', fechada: 3 });
    const c = tarefa({ criada: 20, plano: { dia: -3 }, status: 'done', fechada: 1 });
    const dto = {
      ...semLinhas(),
      planChanges: [
        mudou(a.id, '2027-01-05', '2027-01-05', '2027-01-07'),
        mudou(a.id, '2027-01-08', '2027-01-07', '2027-01-10'),
      ],
    };
    const m = mundo('2027-01-10', dto, [a, b, c]);
    m.d();
    expect(FONTE.adiadas().map((x) => [x.dia, x.aberta])).toEqual([
      [5, true],
      [8, true],
    ]);
    expect(FONTE.comPlano(0).map((x) => x.id)).toEqual([a.id, b.id, c.id]);
    expect(FONTE.comPlano(1)).toEqual([]);
    expect(FONTE.planejadas().map((x) => [x.dia, x.feita])).toEqual([
      [5, false],
      [7, false],
      [7, true],
      [7, false],
    ]);
  });
  it('antes de 26/12/2026 não há como saber o plano do dia', () => {
    const m = mundo('2026-12-27', semLinhas(), [
      tarefa({ criada: 9, plano: { dia: -2 } }),
      tarefa({ criada: 9, plano: { dia: -1 } }),
    ]);
    m.d();
    expect(FONTE.planejadas().map((x) => x.dia)).toEqual([26]);
  });
  it('criadas menos concluídas e canceladas; a série fica fora', () => {
    const m = mundo('2026-12-20', semLinhas(), [
      tarefa({ criada: 1 }),
      tarefa({ criada: 1 }),
      tarefa({ criada: 40, status: 'done', fechada: 2 }),
      tarefa({ criada: 1, status: 'cancelled', fechada: 0 }),
      tarefa({
        criada: 5,
        repete: {
          mode: 'calendar',
          freq: 'day',
          interval: 1,
          start: '2026-12-15',
          dateRole: 'planned',
        } as unknown as Tarefa['repete'],
        registros: [{ day: '2026-12-18', status: 'done', completedDay: '2026-12-18' }],
      }),
    ]);
    m.d();
    expect(fluxo(0)).toEqual({
      criadas: 3,
      concluidas: 1,
      canceladas: 1,
      saldo: 1,
      parte: 1 / 3,
    });
  });
  it('objetivo que passa de mês: outubro, novembro e dezembro são 3 meses', () => {
    const g = (periodKey: string, continuedFromId: string | null) => ({
      id: id(),
      title: 'Inglês',
      motivation: null,
      periodType: 'month' as const,
      periodKey,
      categoryId: AREA,
      priority: null,
      parentGoalId: null,
      continuedFromId,
      trackMode: null,
      createdAt: 1,
      deleted: false,
    });
    const o = g('2026-10', null);
    const n = g('2026-11', o.id);
    const m = mundo('2026-12-20', { ...semLinhas(), goals: [o, n, g('2026-12', n.id)] });
    m.d();
    expect(FONTE.seguem(0)).toMatchObject([{ meses: 3, desde: -2 }]);
    expect(FONTE.seguem(-1)).toMatchObject([{ meses: 2, desde: -2 }]);
    expect(FONTE.seguem(-2)).toEqual([]);
  });
  it('o que fechou há mais de 30 dias conta na Revisão, e mudar o plano não cria de novo', () => {
    const velha = tarefa({ criada: 60, status: 'done', fechada: 40 });
    const m = mundo('2026-12-20');
    m.conta.comAntigas([velha]);
    m.d();
    expect(FONTE.feitas().map((f) => f.mes)).toEqual([-1]);
    m.d().setObjs([
      objetivo([
        {
          id: id(),
          ref: velha.id,
          titulo: velha.titulo,
          tipo: 'tarefa',
          compromisso: 1,
          feito: 0,
          log: [],
        },
      ]),
    ]);
    expect(m.tarefas).toEqual([]);
  });
  it('lê o histórico de ano em ano e para no primeiro vazio', async () => {
    const pedidos: string[][] = [];
    const vazio = { tasks: [], notes: [], occurrences: [] };
    const ts = await lerAntigas({ dia: '2026-12-31', weekStart: 0 }, (de, ate) => {
      pedidos.push([de, ate]);
      return Promise.resolve(vazio);
    });
    expect([ts, pedidos]).toEqual([[], [['2025-11-30', '2026-11-30']]]);
  });
});

describe('plano do ano', () => {
  const frase = (o: string | null, m: number | null, txt: string, x: Partial<Int> = {}): Int => ({
    id: id(),
    o,
    m,
    txt,
    feito: false,
    ini: null,
    ...x,
  });
  type M = ReturnType<typeof mundo>;
  const mudar = (m: M, k: 0 | 1, f: (e: Esqueleto) => Esqueleto) =>
    m.d().setEsqueletos((x) => (k ? [x[0], f(x[1])] : [f(x[0]), x[1]]));
  const ints = (m: M, k: 0 | 1, f: (xs: Int[]) => Int[]) =>
    mudar(m, k, (e) => ({ ...e, ints: f(e.ints) }));
  const visto = (m: M, k: 0 | 1 = 0) =>
    planoVisto(k, m.d().anos[k], m.d().esqueletos[k], m.d().objs);

  /** Montado em dezembro para o ano seguinte, com o plano inicial guardado. */
  async function montado() {
    const m = mundo('2026-12-30');
    const correr = doAno(),
      port = doAno({ titulo: 'Montar o portfólio', como: 'passos', meta: 0, un: '' });
    m.d().setAnos(([a, b]) => [a, [...b, correr, port]]);
    const doze = [20, 30, 35, 30, 35, 35, 40, 40, 35, 40, 35, 25];
    ints(m, 1, (xs) => [
      ...comPlanejado(xs, correr.id, doze),
      frase(port.id, 0, 'Escolher projetos'),
      frase(port.id, 2, 'Publicar'),
      frase(null, 5, 'Renovar o passaporte', { area: AREA }),
    ]);
    mudar(m, 1, (e) => guardarInicial(e, m.d().anos[1]));
    return { m, correr, port };
  }

  it('sobrevive a reabrir; o inicial fica quando o plano muda', async () => {
    const { m: a, correr, port } = await montado();
    let m = await reabrir(a);
    expect(m.d().esqueletos[1].ints).toHaveLength(15);
    expect(m.d().esqueletos[1].guardado).toEqual({
      dia: '2026-12-30',
      metas: { [correr.id]: 400 },
    });
    // Os passos do plano são os passos do objetivo.
    expect(m.d().anos[1][1]!.passos.map((p) => p.titulo)).toEqual([
      'Escolher projetos',
      'Publicar',
    ]);
    ints(m, 1, (xs) =>
      xs.flatMap((i) =>
        i.txt === 'Publicar'
          ? [{ ...i, m: 4 }]
          : i.txt === 'Escolher projetos'
            ? tirarInt([i], i)
            : [i],
      ),
    );
    // Mudar o nome pelo Progresso não mexe no mês nem no inicial.
    m.d().setAnos(([a, b]) => [
      a,
      b.map((o) => ({ ...o, passos: o.passos.map((p) => ({ ...p, titulo: 'Publicar o site' })) })),
    ]);
    m = await reabrir(m, '2027-01-02');
    const p = visto(m);
    expect(intsDe(p, m.d().anos[0][1]!)).toMatchObject([
      { txt: 'Publicar o site', m: 4, ini: { m: 2, txt: 'Publicar' } },
    ]);
    expect(m.d().anos[0][1]!.passos).toHaveLength(1);
    const antes = inicial(p, m.d().esqueletos[0]);
    expect(antes.ints.filter((i) => i.o === port.id).map((i) => [i.txt, i.m])).toEqual([
      ['Escolher projetos', 0],
      ['Publicar', 2],
    ]);
  });

  it('nada muda, nada é gravado; excluir e desfazer volta igual', async () => {
    const { m: a } = await montado();
    const m = await reabrir(a);
    m.d().setEsqueletos((x) => x);
    await m.conta.enviar();
    expect(m.enviadas).toEqual([]);
    const antes = m.d().esqueletos;
    ints(m, 1, () => []);
    expect(m.d().esqueletos[1].ints).toEqual([]);
    m.d().setEsqueletos(antes);
    expect(new Set(m.d().esqueletos[1].ints)).toEqual(new Set(antes[1].ints));
  });

  it('mês fechado conta o feito, e o que faltou se divide', async () => {
    const { m: a, correr } = await montado();
    const m = await reabrir(a, '2027-02-10');
    const anual = (feitos: number[]) =>
      ({ ...visto(m), feitos: new Map([[correr.id, feitos]]) }) as PlanoVisto;
    const p = anual([12, ...Array<number>(11).fill(0)]);
    expect(semMes(p, correr)).toBe(8);
    // "Escolher projetos" também ficou para trás.
    expect(sobras(p).map((i) => i.n ?? i.txt)).toEqual([20, 'Escolher projetos']);
    expect(sobras(anual([20, ...Array<number>(11).fill(0)])).map((i) => i.txt)).toEqual([
      'Escolher projetos',
    ]);
    expect(planejado(p, correr)[1]).toBe(30);
  });

  it('nada entra sozinho; aceitar cria o objetivo do mês, ligado ao do ano', async () => {
    const { m: a, correr } = await montado();
    let m = await reabrir(a);
    expect(m.d().jan).toEqual([]);
    const [km, passo] = aDecidir(m.d().esqueletos[1], 0) as [Int, Int];
    expect([dizer(m.d().anos[1], km), passo.txt]).toEqual(['Correr 20 km', 'Escolher projetos']);
    for (const i of [km, passo]) {
      const [lista, obj] = aceitar(m.d().jan, m.d().anos[1], i, false);
      m.d().setJan(lista);
      ints(m, 1, (xs) => xs.map((x) => (x.id === i.id ? { ...x, obj } : x)));
    }
    expect(aDecidir(m.d().esqueletos[1], 0)).toEqual([]);
    m = await reabrir(m, '2027-01-05');
    expect(m.d().objs.map((o) => [o.titulo, o.anual === correr.id])).toEqual([
      ['Correr 20 km', true],
      ['Escolher projetos', false],
    ]);
    // Correr no mês soma no ano, e cumprir o objetivo do mês cumpre o passo, sem gravar nada nele.
    m.d().setObjs((xs) =>
      xs.map((o) => ({
        ...o,
        itens: o.itens.map((i) =>
          i.tipo === 'tarefa'
            ? { ...comLog(i, [[5, 1]]), status: 'done' as const }
            : comLog(i, [[5, 7]]),
        ),
      })),
    );
    expect(porMes(m.d().anos[0][0]!, m.d().objs)[0]).toBe(7);
    expect(m.d().anos[0][1]!.passos[0]).toMatchObject({ mes: 0, viaMes: true });
    expect(m.d().esqueletos[0].ints.find((i) => i.id === passo.id)).toMatchObject({
      feito: true,
      viaMes: true,
    });
    m.d().setAnos(([x, y]) => [x.map((o) => ({ ...o })), y]);
    await m.conta.enviar();
    expect(m.servidor.steps.find((s) => s.id === passo.id)!.doneDay).toBeNull();
    // Excluir o objetivo do mês devolve o item para decidir.
    m.d().setObjs((xs) => xs.filter((o) => o.anual !== correr.id));
    expect(aDecidir(m.d().esqueletos[0], 0).map((i) => i.n)).toEqual([20]);
  });

  it('aceitar com o objetivo já no mês troca a meta, sem criar outro', () => {
    const correr = doAno();
    const i = frase(correr.id, 0, '', { n: 35 });
    const ja = objetivo([quantidade({ titulo: 'Correr 28 km', compromisso: 28 })], {
      titulo: 'Correr 28 km',
      anual: correr.id,
    });
    const [lista, obj] = aceitar([ja], [correr], i, true);
    expect(obj).toBe(ja.id);
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({
      titulo: 'Correr 35 km',
      itens: [{ titulo: 'Correr 35 km', compromisso: 35, antes: 28 }],
    });
  });

  it('a parte de um mês leva o nome do objetivo', () => {
    const parte = (x: Partial<ObjAno>, n: number) => parteDe(doAno(x), n);
    expect(parte({}, 30)).toBe('Correr 30 km');
    expect(parte({ titulo: 'Ler 12 livros', meta: 12, un: 'livros' }, 1)).toBe('Ler 1 livro');
    expect(parte({ titulo: 'Guardar 12.000 reais', meta: 12000, un: 'reais' }, 1100)).toBe(
      'Guardar 1.100 reais',
    );
    expect(parte({ titulo: 'Leitura', meta: 12, un: 'livros' }, 3)).toBe('Leitura: 3 livros');
    expect(comNumero('Correr 4000 km', 400, 388, 'km')).toBeNull();
  });

  it('passo marcado sem mês aparece no mês em que foi feito, sem virar plano', async () => {
    let m = mundo('2026-12-10');
    m.d().setAnos([
      [doAno({ como: 'passos', passos: [{ id: id(), titulo: 'Publicar', mes: 11 }] })],
      [],
    ]);
    expect(m.d().esqueletos[0].ints).toMatchObject([{ m: 11, feito: true }]);
    ints(m, 0, (xs) => xs.map((i) => ({ ...i, txt: 'Publicar o site' })));
    m = await reabrir(m);
    expect(m.servidor.steps[0]).toMatchObject({ month: null, doneDay: '2026-12-10' });
  });
});

describe('adicionar em vários meses (DOMAIN §5.13)', () => {
  it('um item por mês; o número soma ao que o mês já tem', () => {
    const km = { id: 'km' } as ObjAno;
    const dez = porNosMeses([], km, [2], { txt: '', n: 10 });
    const xs = porNosMeses(dez, km, [2, 0], { txt: '', n: 20 });
    expect(xs.map((i) => [i.m, i.n])).toEqual([
      [2, 30],
      [0, 20],
    ]);
    const ys = porNosMeses([], null, [8, 5], { txt: 'Revisar as contas' });
    expect(ys.map((i) => [i.o, i.m, i.txt])).toEqual([
      [null, 5, 'Revisar as contas'],
      [null, 8, 'Revisar as contas'],
    ]);
  });
});
