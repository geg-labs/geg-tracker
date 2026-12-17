// Capturas da demonstração do Mês. Antes: LOCAL=1 ../build.sh mes e um servidor em :4610 servindo local/.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1700, height: 1300 } });
  const erros = [];
  p.on('pageerror', (e) => erros.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  await p.goto('http://localhost:4610/');
  await p.waitForTimeout(700);
  const figs = p.locator('.molduras figure');
  const cel = figs.nth(0), desk = figs.nth(1);
  const out = process.argv[2] || '.';
  for (const tema of ['Claro', 'Escuro']) {
    await p.getByRole('radio', { name: tema, exact: true }).click();
    for (const [v, rot] of [['a', 'A · Lista'], ['b', 'B · Cartões por área']]) {
      await p.getByRole('radio', { name: rot }).click();
      await p.waitForTimeout(250);
      if (v === 'a') {
        await cel.screenshot({ path: `${out}/mes_a_${tema}_c_topo.png` });
        for (const f of [cel, desk]) {
          await f.getByRole('button', { name: /Desenvolver conversação/ }).click();
          await f.getByRole('button', { name: /Correr 10 km/ }).click();
        }
        await p.waitForTimeout(250);
      }
      if (v === 'b') await cel.locator('.rolagem').evaluate((e) => (e.scrollTop = 0));
      await cel.screenshot({ path: `${out}/mes_${v}_${tema}_c.png` });
      await desk.screenshot({ path: `${out}/mes_${v}_${tema}_d.png` });
    }
  }
  await cel.getByRole('button', { name: /Falta fechar/ }).click();
  await p.waitForTimeout(300);
  await cel.screenshot({ path: `${out}/fechamento_c.png` });
  console.log(erros.join('\n') || 'sem erros');
  await b.close();
})();
