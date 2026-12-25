/* Os três jeitos de prender os controles ao gráfico da Revisão. Uso: node jeitos.cjs <pasta> */
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1320, height: 2000 } });
  p.setDefaultTimeout(5000);
  p.on('pageerror', (e) => console.log('erro', e.message));
  await p.goto('http://localhost:4610/');
  const fs = [0, 1].map((k) => p.locator('.molduras figure').nth(k));
  for (const f of fs) await f.locator('.geg-nav, .geg-lateral').getByRole('button', { name: 'Revisão' }).locator('visible=true').click();
  for (const f of fs) await f.getByRole('tab', { name: 'Tarefas' }).click();
  for (const [n, r] of [['A', /^A ·/], ['B', /^B ·/], ['C', /^C ·/]]) {
    await p.getByRole('radio', { name: r }).click();
    await p.waitForTimeout(400);
    for (const k of [0, 1]) await fs[k].screenshot({ path: `${process.argv[2]}/${n}_${k}.png` });
  }
  await b.close();
})();
