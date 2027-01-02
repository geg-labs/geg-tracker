import { describe, expect, it } from 'vitest';
import { buscarIcones, DE_AREA, ICONES_DE_AREA } from '../src/tela/icones';

const nomes = (x: string) => buscarIcones(x).map(([, n]) => n);
describe('busca de ícones', () => {
  it('sem acento, por parte do nome ou por assunto; o nome vem antes', () => {
    expect(nomes('fe')[0]).toBe('Fé');
    expect(nomes('ORAÇÃO')).toContain('Fé');
    expect(nomes('religiao')).toEqual(expect.arrayContaining(['Fé', 'Igreja', 'Cruz', 'Bíblia']));
    expect(nomes('igreja')[0]).toBe('Igreja');
    expect(nomes('configura')).toEqual(['Engrenagem']);
    expect(nomes('chuva')).toEqual(['Chuva', 'Guarda-chuva']);
    for (const x of ['Ovo', 'Livro', 'Espada']) expect(nomes(x)[0]).toBe(x);
    expect(nomes('  ')).toHaveLength(ICONES_DE_AREA.length);
    expect(nomes('zzz')).toEqual([]);
  });
  it('cada ícone e cada nome uma vez só', () => {
    for (const i of [0, 1] as const)
      expect(new Set(ICONES_DE_AREA.map((x) => x[i])).size).toBe(ICONES_DE_AREA.length);
  });
  it('todo desenho está na lista e serve aos widgets (caminho começa num ponto absoluto)', () => {
    const lista = new Set<string>(ICONES_DE_AREA.map(([n]) => n));
    for (const [n, d] of Object.entries(DE_AREA)) {
      expect(lista.has(n), n).toBe(true);
      expect(d, n).toMatch(/^M[-\d.]+[ ,]?[-\d.]+/);
    }
  });
});
