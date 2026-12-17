import { beforeAll, describe, expect, it } from 'vitest';
import type { Tarefa } from '../src/tela/dados';
import { expandir, fimRegra, recolher, resumoRegra, type Regra } from '../src/tela/repeticao';
import { definirHoje } from '../src/tela/visoes';

// Hoje: quarta, 16/12/2026.
beforeAll(() => definirHoje('2026-12-16', 0));

const aluguel: Regra = {
  mode: 'calendar',
  freq: 'month',
  interval: 1,
  monthDay: 5,
  dateRole: 'deadline',
  start: '2026-11-05',
};
const serie = (extra: Partial<Tarefa> = {}): Tarefa => ({
  id: 's1',
  titulo: 'Pagar aluguel {Mês}',
  area: '',
  prio: 0,
  status: 'todo',
  repete: aluguel,
  registros: [],
  ...extra,
});

describe('linhas das vezes', () => {
  it('cada vez tem o título com o mês da vez e a data como prazo', () => {
    const ls = expandir([serie()]);
    expect(ls.map((l) => [l.id, l.titulo, l.prazo])).toEqual([
      ['s1@2026-11-05', 'Pagar aluguel novembro', -41],
      ['s1@2026-12-05', 'Pagar aluguel dezembro', -11],
      ['s1@2027-01-05', 'Pagar aluguel janeiro', 20],
    ]);
    expect(ls[0]!.vez?.modelo).toBe('Pagar aluguel {Mês}');
  });

  it('concluir uma vez vira registro da série', () => {
    const ts = [serie()];
    const ls = expandir(ts).map((l) =>
      l.id === 's1@2026-11-05' ? { ...l, status: 'done' as const, fechada: 0 } : l,
    );
    const [s] = recolher(ts, ls);
    expect(s!.registros).toEqual([
      { day: '2026-11-05', status: 'done', completedDay: '2026-12-16' },
    ]);
    expect(s!.titulo).toBe('Pagar aluguel {Mês}');
  });

  it('mudar o título numa vez muda o modelo da série', () => {
    const ts = [serie()];
    const ls = expandir(ts).map((l) => ({ ...l, titulo: 'Aluguel {Mês}/{Ano}' }));
    expect(recolher(ts, ls)[0]!.titulo).toBe('Aluguel {Mês}/{Ano}');
  });

  it('tirar a repetição: vira tarefa comum com o título e a data daquela vez', () => {
    const ts = [serie()];
    const ls = expandir(ts).map((l) =>
      l.id === 's1@2026-12-05' ? { ...l, repete: undefined } : l,
    );
    const [t] = recolher(ts, ls);
    expect(t).toMatchObject({ id: 's1', titulo: 'Pagar aluguel dezembro', prazo: -11 });
    expect(t!.repete).toBeUndefined();
    expect(t!.registros).toBeUndefined();
  });

  it('com número de vezes, a série acaba', () => {
    const ts = [serie({ repete: { ...aluguel, count: 2 } })];
    expect(expandir(ts).map((l) => l.titulo)).toEqual([
      'Pagar aluguel novembro',
      'Pagar aluguel dezembro',
    ]);
  });
});

describe('textos da regra', () => {
  it('resumo e término', () => {
    expect(resumoRegra(aluguel)).toBe('Todo dia 5');
    expect(resumoRegra({ ...aluguel, monthDay: 31 })).toBe('Todo último dia do mês');
    expect(resumoRegra({ ...aluguel, freq: 'week', weekdays: [3] })).toBe('Toda quarta');
    expect(resumoRegra({ ...aluguel, freq: 'week', weekdays: [1, 4], interval: 2 })).toBe(
      'Toda seg e qui, a cada 2 semanas',
    );
    expect(resumoRegra({ ...aluguel, mode: 'after_done', interval: 3 })).toBe(
      '3 meses depois de feita',
    );
    expect(fimRegra(aluguel)).toBe('Sempre');
    expect(fimRegra({ ...aluguel, until: '2027-03-05' })).toBe('Até 05/03');
    expect(fimRegra({ ...aluguel, count: 1 })).toBe('1 vez');
  });
});
