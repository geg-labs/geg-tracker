import { describe, expect, it } from 'vitest';
import { Historico } from '../src/dados/historico';
import type { Tarefa } from '../src/tela/dados';
import { aplicar, remover } from '../src/tela/detalhe';

const T = (id: string, extra: Partial<Tarefa> = {}): Tarefa => ({
  id,
  titulo: id,
  area: '',
  prio: null,
  status: 'todo',
  ...extra,
});
const limpo = (ts: unknown) => JSON.parse(JSON.stringify(ts));
/** Aplica a mudança anotando, como a tela. */
const fazer = (h: Historico, ts: Tarefa[], n: Tarefa[], em = 0) => (h.anotar(ts, n, em), n);

describe('desfazer e refazer', () => {
  const base = [T('a'), T('m', { filhos: [T('s1'), T('s2')] }), T('b')];

  it('volta uma ação de cada vez e refaz', () => {
    const h = new Historico();
    const x = fazer(h, base, aplicar(base, 'a', { status: 'done', fechada: 0 }), 0);
    const y = fazer(h, x, remover(x, 'm'), 1000);
    const u = h.desfazer(y)!;
    expect(u.nome).toBe('m');
    expect(limpo(u.ts)).toEqual(limpo(x));
    const v = h.desfazer(u.ts)!;
    expect(limpo(v.ts)).toEqual(limpo(base));
    expect(h.desfazer(v.ts)).toBeNull();
    expect(limpo(h.refazer(v.ts)!.ts)).toEqual(limpo(x));
  });

  it('não leva junto o que mudou depois em outro lugar', () => {
    const h = new Historico();
    const x = fazer(h, base, aplicar(base, 'a', { prio: 1 }));
    const doServidor = [...aplicar(aplicar(x, 'a', { prazo: 3 }), 'b', { titulo: 'novo' }), T('c')];
    const u = h.desfazer(doServidor)!.ts;
    expect(u.map((t) => [t.id, t.prio, t.prazo, t.titulo])).toEqual([
      ['a', null, 3, 'a'],
      ['m', null, undefined, 'm'],
      ['b', null, undefined, 'novo'],
      ['c', null, undefined, 'c'],
    ]);
  });

  it('criar, mover e voltar', () => {
    const h = new Historico();
    const x = fazer(h, base, [T('n'), ...base], 0);
    const y = fazer(h, x, [T('n'), T('m', { filhos: [T('s1'), T('s2'), T('a')] }), T('b')], 1000);
    const u = h.desfazer(y)!.ts;
    expect(u.map((t) => t.id).sort()).toEqual(['a', 'b', 'm', 'n']);
    expect(u.find((t) => t.id === 'm')!.filhos!.map((t) => t.id)).toEqual(['s1', 's2']);
    expect(h.desfazer(u)!.ts.map((t) => t.id)).not.toContain('n');
  });

  it('o "Desfazer" do aviso não vira outra ação', () => {
    const h = new Historico();
    const x = fazer(h, base, aplicar(base, 'a', { prio: 2 }), 0);
    const y = fazer(h, x, remover(x, 'b'), 1000);
    fazer(h, y, x, 2000);
    expect(limpo(h.desfazer(x)!.ts)).toEqual(limpo(base));
  });

  it('uma ação em várias tarefas, e escrever um título, voltam de uma vez', () => {
    const h = new Historico();
    let ts = base;
    for (const id of ['a', 'b']) ts = fazer(h, ts, aplicar(ts, id, { plano: { dia: 1 } }), 0);
    for (const [i, titulo] of ['x', 'xy', 'xyz'].entries())
      ts = fazer(h, ts, aplicar(ts, 's1', { titulo }), 1000 + i * 300);
    const u = h.desfazer(ts)!;
    expect(u.nome).toBe('s1');
    const v = h.desfazer(u.ts)!;
    expect(v.nome).toBe('2 tarefas');
    expect(limpo(v.ts)).toEqual(limpo(base));
  });

  it('a tarefa que sumiu em outro aparelho é pulada', () => {
    const h = new Historico();
    const x = fazer(h, base, aplicar(base, 'a', { prio: 2 }), 0);
    const y = fazer(h, x, aplicar(x, 'b', { prio: 1 }), 1000);
    expect(h.desfazer(remover(y, 'b'))!.nome).toBe('a');
  });
});
