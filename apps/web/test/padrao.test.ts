import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Cantos e hover vêm das variáveis de tela/base.css (DESIGN.md), para toda tela reagir igual. */
describe('padrão visual', () => {
  const raiz = join(__dirname, '../src');
  const css = (readdirSync(raiz, { recursive: true }) as string[])
    .filter((f) => f.endsWith('.css') && !f.endsWith('base.css'))
    .map((f) => [f, readFileSync(join(raiz, f), 'utf8')] as const);
  it('nenhum canto de 5px ou mais fora das variáveis', () => {
    const soltos = css.flatMap(([f, s]) =>
      [...s.matchAll(/border-radius: [^;]*?\b(\d+)px[^;]*/g)]
        .filter((m) => Number(m[1]) >= 5)
        .map((m) => `${f}: ${m[0]}`),
    );
    expect(soltos).toEqual([]);
  });
  it('hover neutro sempre pela variável', () => {
    const soltos = css.flatMap(([f, s]) =>
      [...s.matchAll(/([^{}]*:hover[^{}]*)\{([^}]*)\}/g)]
        .filter((m) =>
          /background[^;]*: (var\(--geg-neutro-tonal|color-mix\(in srgb, var\(--geg-texto\) \d%)/.test(
            m[2]!,
          ),
        )
        .map((m) => `${f}: ${m[1]!.trim()}`),
    );
    expect(soltos).toEqual([]);
  });
});
