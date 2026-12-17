import { beforeAll, describe, expect, it } from 'vitest';
import {
  janelaMes,
  progressoObjetivo,
  ritmoItem,
  ritmoObjetivo,
  type ItemObjetivo,
  type Objetivo,
} from '../src/tela/mes/ritmo';
import { definirHoje } from '../src/tela/visoes';

beforeAll(() => definirHoje('2026-12-16', 0));

const I = (
  tipo: ItemObjetivo['tipo'],
  feito: number,
  compromisso: number,
  unidade?: string,
): ItemObjetivo => ({
  id: `${tipo}${feito}${compromisso}`,
  titulo: 'x',
  tipo,
  feito,
  compromisso,
  unidade,
});

describe('Mês: ritmo dos itens (PRODUCT §7)', () => {
  it('janela de dezembro: dia 16 de 31', () => {
    expect(janelaMes()).toMatchObject({
      inicio: '2026-12-01',
      fim: '2026-12-31',
      dia: 16,
      dias: 31,
    });
    expect(janelaMes(1)).toMatchObject({ inicio: '2027-01-01', fim: '2027-01-31', dia: 0 });
  });
  it('6 de 20 aulas no dia 16 → abaixo, 6,5 aulas por semana', () => {
    const r = ritmoItem(I('quantidade', 6, 20, 'aulas'), janelaMes());
    expect(r.situacao).toBe('abaixo');
    expect(r.frase).toBe('Precisa de 6,5 aulas por semana');
  });
  it('12 de 20 no dia 16 → no ritmo, termina por volta de 27/12', () => {
    // 0,75 por dia; faltam 8 → 11 dias depois de 16/12.
    expect(ritmoItem(I('quantidade', 12, 20, 'aulas'), janelaMes()).frase).toBe(
      'No ritmo: termina por volta de 27/12',
    );
  });
  it('hábito abaixo nunca pede mais de 7 dias por semana', () => {
    expect(ritmoItem(I('habito', 2, 31, 'dias'), janelaMes()).frase).toBe(
      'Precisa de 7 dias por semana',
    );
  });
  it('tarefa não tem previsão; feita é cumprida', () => {
    expect(ritmoItem(I('tarefa', 0, 1), janelaMes()).situacao).toBe('sem-previsao');
    expect(ritmoItem(I('tarefa', 1, 1), janelaMes()).situacao).toBe('cumprido');
  });
});

describe('Mês: objetivo', () => {
  const o: Objetivo = {
    id: 'o',
    titulo: 'Conversação',
    area: '',
    prio: 1,
    itens: [I('tarefa', 1, 1), I('quantidade', 6, 20, 'aulas'), I('habito', 12, 20, 'dias')],
  };
  it('progresso = média dos itens: (1 + 0,3 + 0,6) / 3 ≈ 0,633', () => {
    expect(progressoObjetivo(o)).toBeCloseTo(0.633, 3);
  });
  it('situação = a pior entre os itens com previsão', () => {
    expect(ritmoObjetivo(o, janelaMes())).toEqual({ situacao: 'abaixo', abaixo: 1 });
  });
});
