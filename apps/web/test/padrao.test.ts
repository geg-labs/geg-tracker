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
  it('um cabeçalho, um texto para remover', () => {
    const telas = (readdirSync(raiz, { recursive: true }) as string[])
      .filter((f) => f.endsWith('.tsx'))
      .map((f) => [f, readFileSync(join(raiz, f), 'utf8')] as const);
    const achar = (r: RegExp, menos: string) =>
      telas.filter(([f, s]) => !f.endsWith(menos) && r.test(s)).map(([f]) => f);
    // A altura do título e das abas é de tela/topo.tsx; "Tirar" vira Remover (sai daqui) ou Excluir (apaga).
    expect(achar(/<header className="(in-topo|tela-nome|cabeca)"/, 'topo.tsx')).toEqual([]);
    expect(achar(/["'`>]\s*Tirar\b/, 'ajuda.tsx')).toEqual([]);
  });
  it('texto solto reage igual em toda tela', () => {
    const soltos: string[] = [];
    for (const f of readdirSync(raiz, { recursive: true }) as string[]) {
      if (!f.endsWith('.css')) continue;
      for (const m of readFileSync(join(raiz, f), 'utf8').matchAll(
        /([^{};]*:hover[^{}]*)\{([^{}]*)\}/g,
      ))
        if (/text-decoration: underline|translate: 3px/.test(m[2]!) && !m[1]!.includes('.ag-obj'))
          soltos.push(`${f}: ${m[1]!.trim()}`);
    }
    expect(soltos).toEqual([]);
  });
});
