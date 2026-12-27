import { describe, expect, it } from 'vitest';
import { criacaoDe, patchDe, tarefasDe, type Hoje } from '../src/dados/adaptar';
import type { Tarefa } from '../src/tela/dados';
import { lerHora, resumoHabito, resumoLembrete } from '../src/tela/lembrete';
import { expandir, recolher } from '../src/tela/repeticao';
import { definirHoje } from '../src/tela/visoes';

const h: Hoje = { dia: '2026-12-27', weekStart: 0 };
definirHoje(h.dia, h.weekStart);
const t: Tarefa = {
  id: 'a',
  titulo: 'A',
  area: '',
  prio: null,
  status: 'todo',
  prazo: 3,
  lembrete: { on: 'deadline', before: 1, at: '09:00' },
};

describe('lembrete', () => {
  it('lê a hora como se escreve', () => {
    const ler = ['9', '930', '21h', '21h30', '9:5', '0915', '24:00', '12:60', 'x', ''].map(lerHora);
    expect(ler).toEqual([
      '09:00',
      '09:30',
      '21:00',
      '21:30',
      '09:05',
      '09:15',
      null,
      null,
      null,
      null,
    ]);
  });

  it('o resumo acompanha a data; sem ela, avisa que está solto', () => {
    expect(resumoLembrete({ ...t, prazo: 1 })).toMatch(/^hoje, 09:00$/i);
    expect(resumoLembrete({ ...t, prazo: 2 })).toMatch(/^amanhã, 09:00$/i);
    expect(resumoLembrete({ ...t, prazo: undefined })).toBe('09:00, sem data');
    expect(resumoHabito({ at: '21:00', weekdays: [1, 3] })).toBe('21:00, seg e qua');
    expect(resumoHabito({ at: '21:00', weekdays: [1, 2, 3, 4, 5] })).toBe('21:00, seg a sex');
    expect(resumoHabito({ at: '21:00', weekdays: [1, 2, 3, 4, 5, 6] })).toBe('21:00, menos dom');
  });

  it('vai e volta da API, e tirar manda nulo', () => {
    expect(criacaoDe(h, t, null).reminder).toEqual(t.lembrete);
    expect(patchDe(h, t, { ...t, lembrete: undefined }, null, null)).toEqual({ reminder: null });
    expect(patchDe(h, t, { ...t, prazo: 5 }, null, null)).toEqual({ deadline: '2027-01-01' });
    expect(tarefasDe(h, { tasks: [], notes: [] })).toEqual([]);
  });

  it('marcado numa vez de tarefa que repete, vale para a série', () => {
    const serie: Tarefa = {
      ...t,
      prazo: undefined,
      lembrete: undefined,
      registros: [],
      repete: {
        mode: 'calendar',
        freq: 'day',
        interval: 1,
        dateRole: 'deadline',
        start: '2026-12-27',
      },
    };
    const linhas = expandir([serie]).map((x) => ({ ...x, lembrete: t.lembrete }));
    const [s] = recolher([serie], linhas);
    expect(s!.id).toBe('a');
    expect(s!.lembrete).toEqual(t.lembrete);
    expect(resumoLembrete(expandir([s!])[0]!)).toMatch(/ontem/i);
  });
});
