import { describe, expect, it } from 'vitest';
import { Priority, TaskStatus, readPreferences } from '../src';

describe('readPreferences', () => {
  it('nulo ou vazio → todos os padrões aprovados', () => {
    const p = readPreferences(null);
    expect(p).toMatchObject({
      priorityDisplay: 'number',
      statusDisplay: 'compact',
      doingColor: 'brand',
      visibleColumns: ['progress'],
      addDesktop: 'end_row',
      addMobile: 'fab',
      detailDesktop: 'side_panel',
      hoverCheckbox: false,
      mainLevels: [0, 1],
      mainDeadlineDays: 7,
      quickLimitMinutes: 15,
    });
    expect(readPreferences({})).toEqual(p);
  });
  it('guarda o que é válido e troca o desconhecido pelo padrão', () => {
    const p = readPreferences({ doingColor: 'amber', progressStyle: 'zigzag', chaveVelha: 1 });
    expect(p.doingColor).toBe('amber');
    expect(p.progressStyle).toBe('thin');
    expect(p).not.toHaveProperty('chaveVelha');
  });
  it('cor principal: laranja por padrão; valor desconhecido volta ao laranja', () => {
    expect(readPreferences(null).accentColor).toBe('orange');
    expect(readPreferences({ accentColor: 'teal' }).accentColor).toBe('teal');
    expect(readPreferences({ accentColor: 'neon' }).accentColor).toBe('orange');
  });
});

describe('primitivos de tarefa', () => {
  it('status sem `open`; prioridade só 0–4', () => {
    expect(TaskStatus.safeParse('open').success).toBe(false);
    expect(TaskStatus.safeParse('paused').success).toBe(true);
    expect(Priority.safeParse(4).success).toBe(true);
    expect(Priority.safeParse(5).success).toBe(false);
  });
});

describe('PreferencesPatch', () => {
  it('aceita parcial; recusa valor ou chave desconhecidos', async () => {
    const { PreferencesPatch } = await import('../src');
    expect(PreferencesPatch.safeParse({ theme: 'light' }).success).toBe(true);
    expect(PreferencesPatch.safeParse({ theme: 'roxo' }).success).toBe(false);
    expect(PreferencesPatch.safeParse({ outra: 1 }).success).toBe(false);
  });
});
