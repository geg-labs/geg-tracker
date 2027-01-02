import { beforeAll, describe, expect, it } from 'vitest';
import { corDia, ESCALAS, type Item } from '../src/tela/mes/dados';
import { definirHoje } from '../src/tela/visoes';

beforeAll(() => definirHoje('2026-12-16', 0));
const [verde, , , , vermelho] = ESCALAS[0]![2];
const item = (x: Partial<Item> = {}): Item => ({
  id: 'a',
  titulo: 'Doce',
  tipo: 'habito',
  feito: 0,
  compromisso: 20,
  log: [],
  porDia: { meta: 10, un: 'g' },
  escala: 'green-red',
  ...x,
});
describe('cores dos dias', () => {
  it('cada quinto da meta do dia é uma cor (DOMAIN, Tracker)', () => {
    const cores = ESCALAS[0]![2];
    expect([2, 3, 6, 10, 15].map((q) => cores.indexOf(corDia(item(), q)!))).toEqual([
      0, 1, 2, 4, 4,
    ]);
  });
  it('sem meta, o dia mais forte é a última cor', () => {
    const i = item({ livre: true, porDia: { meta: 0, un: 'g' }, log: [[1, 50]] });
    expect([corDia(i, 50), corDia(i, 5)]).toEqual([vermelho, verde]);
  });
  it('sem escala, sem quantidade ou sem registro, nada muda', () => {
    expect(corDia(item({ escala: undefined }), 5)).toBeUndefined();
    expect(corDia(item({ porDia: undefined }), 1)).toBeUndefined();
    expect(corDia(item(), 0)).toBeUndefined();
  });
});
