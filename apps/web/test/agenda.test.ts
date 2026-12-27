import type { CalendarState } from '@geg/schemas';
import { afterEach, describe, expect, it, vi } from 'vitest';

const ligada: CalendarState = {
  available: true,
  connected: true,
  expired: false,
  source: 'google',
  events: [{ id: '1', title: 'Viagem', start: '2026-12-26', end: '2026-12-29' }],
};
const desligada: CalendarState = { ...ligada, connected: false, events: [] };
let soltar: (e: CalendarState) => void = () => {};
const api = {
  agenda: vi.fn(() => new Promise<CalendarState>((ok) => (soltar = ok))),
  terminarAgenda: vi.fn(async () => ligada),
};
vi.mock('../src/dados/api', () => ({ api, ErroApi: class extends Error {} }));

afterEach(() => vi.resetModules());

describe('Google Agenda', () => {
  it('uma leitura que começou antes da conexão não a desfaz', async () => {
    const m = await import('../src/dados/agenda');
    const antes = m.lerAgenda();
    const avisos: string[] = [];
    m.voltouDoGoogle('agenda?code=c&state=s');
    m.terminarVolta((s) => avisos.push(s));
    await vi.waitFor(() => expect(avisos).toEqual(['Google Agenda conectado']));
    expect(api.terminarAgenda).toHaveBeenCalledWith('c', 's');
    soltar(desligada);
    await antes;
    expect(m.estadoAgenda().events).toHaveLength(1);
  });

  it('um evento de vários dias aparece em cada um deles', async () => {
    const m = await import('../src/dados/agenda');
    const em = (d: string) => m.eventosDe(ligada, d).length;
    expect(['2026-12-25', '2026-12-26', '2026-12-29', '2026-12-30'].map(em)).toEqual([0, 1, 1, 0]);
  });
});
