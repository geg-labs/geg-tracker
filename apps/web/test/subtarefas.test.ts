import { describe, expect, it } from 'vitest';
import { ehRapida, filhosDe, moverIrma, rotuloTempoDe, type Tarefa } from '../src/tela/dados';
import { minutos, montarInicio } from '../src/tela/inicio/grupos';

const T = (id: string, x: Partial<Tarefa> = {}): Tarefa => ({
  id,
  titulo: id,
  area: '',
  prio: null,
  status: 'todo',
  ...x,
});
const min = (n: number) => ({ tempo: { n, un: 'min' as const } });
const ids = (ts: Tarefa[]) => ts.map((t) => t.id).join('');

describe('subtarefas: prioridade, lugar e tempo', () => {
  it('ordem: a prioridade que vale (E34) e, nela, o lugar', () => {
    const m = T('m', {
      prio: 2,
      filhos: [
        T('a', { ordem: 3 }),
        T('b', { prio: 3, ordem: 1 }),
        T('c', { prio: 2, ordem: 2 }),
        T('d', { prio: 0, ordem: 9 }),
        T('e'),
      ],
    });
    expect(ids(filhosDe(m))).toBe('dcaeb');
  });
  it('mover só entre as de mesma prioridade, em qualquer nível', () => {
    const fs = [T('a', { ordem: 1000 }), T('b', { ordem: 2000 }), T('c', { ordem: 3000, prio: 4 })];
    const ts = [T('x', { filhos: [T('m', { filhos: fs })] })];
    const ver = (r: Tarefa[]) => ids(filhosDe(r[0]!.filhos![0]!));
    expect(ver(moverIrma(ts, 'b', { vizinha: 'a' }))).toBe('cba');
    expect(ver(moverIrma(ts, 'a', { passo: 1 }))).toBe('cba');
    expect(moverIrma(ts, 'b', { passo: 1 })).toBe(ts);
    expect(moverIrma(ts, 'a', { vizinha: 'c' })).toBe(ts);
    expect(moverIrma(ts, 'x', { passo: 1 })).toBe(ts);
  });
  it('tempo da mãe: soma sem as canceladas; o escrito vale no lugar (E35)', () => {
    const filhos = [
      T('a', min(45)),
      T('b', { filhos: [T('b1', { tempo: { n: 1, un: 'h' } }), T('b2', min(45))] }),
      T('c', { status: 'cancelled', tempo: { n: 2, un: 'h' } }),
    ];
    expect(rotuloTempoDe(T('m', { filhos }))).toBe('2 h 30 min');
    expect(rotuloTempoDe(T('m', { filhos, tempo: { n: 3, un: 'h' } }))).toBe('3 h');
    expect(rotuloTempoDe(T('m'))).toBe('');
    expect(minutos(T('m', { filhos, tempo: { n: 3, un: 'h' } }))).toBe(180);
  });
  it('rápida pela soma só com todas estimadas', () => {
    expect(ehRapida(T('m', { filhos: [T('a', min(5)), T('b', min(5))] }))).toBe(true);
    expect(ehRapida(T('m', { filhos: [T('a', min(5)), T('b')] }))).toBe(false);
  });
  it('no Início, a subtarefa entra com a prioridade da mãe', () => {
    const hoje = { plano: { dia: 0 } };
    const r = montarInicio([
      T('a', { prio: 2, ...hoje }),
      T('m', { prio: 1, filhos: [T('s', hoje)] }),
    ]);
    expect(r.plano.map((x) => x.t.id)).toEqual(['s', 'a']);
  });
});
