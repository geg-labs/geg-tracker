import { describe, expect, it } from 'vitest';
import { leisureQueue } from '../src';

const x = (name: string, minutes: number | null, lastDay: string | null, once = false) => ({
  name,
  minutes,
  lastDay,
  once,
});
const names = (xs: { name: string }[]) => xs.map((i) => i.name);

describe('Pra mim (E39)', () => {
  const list = [
    x('ler', 30, '2026-12-28'),
    x('violão', 30, '2026-12-18'),
    x('cozinhar', 60, null),
    x('café novo', 60, null, true),
    x('quebra-cabeça', null, '2026-12-01'),
    x('playlist', 15, null, true),
  ];
  it('a mais esquecida primeiro, com uma de uma vez só a cada três', () => {
    expect(names(leisureQueue(list, null))).toEqual([
      'cozinhar',
      'quebra-cabeça',
      'café novo',
      'violão',
      'ler',
      'playlist',
    ]);
  });
  it('só o que cabe; sem duração, cabe sempre', () => {
    expect(names(leisureQueue(list, 30))).toEqual(['quebra-cabeça', 'violão', 'playlist', 'ler']);
  });
  it('feita hoje, vai para o fim', () => {
    const done = list.map((i) => (i.name === 'cozinhar' ? { ...i, lastDay: '2026-12-31' } : i));
    expect(names(leisureQueue(done, null)).slice(0, 3)).toEqual([
      'quebra-cabeça',
      'violão',
      'café novo',
    ]);
  });
});
