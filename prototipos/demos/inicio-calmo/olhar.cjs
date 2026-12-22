// Matriz de capturas da rodada 2: node olhar.cjs <saída> <largura desktop|celular> <tema> <momento,...> <letras>
const { chromium } = require('playwright');
(async () => {
  const [out, vista, tema, momentos, letras] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1300, height: 1200 } });
  p.setDefaultTimeout(4000);
  const erros = [];
  p.on('pageerror', (e) => erros.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  await p.goto('http://localhost:4610/');
  await p.waitForTimeout(400);
  for (const r of [vista === 'celular' ? 'Celular' : 'Computador', tema]) await p.locator('.pz-ctl').getByRole('radio', { name: r, exact: true }).click();
  for (const l of letras) {
    await p.locator('.pz-props').getByRole('button', { name: new RegExp(`^${l} ·`) }).click();
    for (const m of momentos.split(',')) {
      await p.locator('.pz-momentos').getByRole('button', { name: m, exact: true }).click();
      await p.waitForTimeout(250);
      await p.locator(vista === 'celular' ? '.moldura--celular' : '.aparelho--desktop').first().screenshot({ path: `${out}/r2_${vista[0]}_${l}_${momentos.split(',').indexOf(m)}.png` });
    }
  }
  console.log(erros.slice(0, 5).join('\n') || 'sem erros');
  await b.close();
})();
