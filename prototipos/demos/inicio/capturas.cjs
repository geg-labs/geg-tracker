// Capturas da demonstração do Início. Antes: LOCAL=1 ../build.sh inicio e um servidor em :4610 servindo local/.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1700, height: 1300 } });
  const erros = [];
  p.on('pageerror', (e) => erros.push(String(e)));
  await p.goto('http://localhost:4610/');
  await p.waitForTimeout(700);
  const figs = p.locator('.molduras figure');
  const cel = figs.nth(0), desk = figs.nth(1);
  const out = process.argv[2] || '.';
  for (const tema of ['Escuro', 'Claro']) {
    await p.getByRole('radio', { name: tema, exact: true }).click();
    for (const [hier, rot] of [['a', 'A · Ícone e peso'], ['b', 'B · Fundo discreto']]) {
      await p.getByRole('radio', { name: rot }).click();
      await p.waitForTimeout(200);
      await cel.screenshot({ path: `${out}/hoje_${hier}_${tema}_c.png` });
      await desk.getByRole('radio', { name: 'Hoje', exact: true }).click();
      await p.waitForTimeout(200);
      await desk.screenshot({ path: `${out}/hoje_${hier}_${tema}_d.png` });
      await desk.getByRole('radio', { name: 'Semana', exact: true }).click();
    }
    await p.waitForTimeout(200);
    await desk.screenshot({ path: `${out}/semana_${tema}_d.png` });
    await cel.getByRole('radio', { name: 'Semana', exact: true }).click();
    await p.waitForTimeout(200);
    await cel.screenshot({ path: `${out}/semana_${tema}_c.png` });
    await cel.getByRole('radio', { name: 'Hoje', exact: true }).click();
  }
  // Questões 4 e 5: o placar e as sugestões com as duas leituras.
  await cel.locator('.in-lista--sug').scrollIntoViewIfNeeded();
  await cel.screenshot({ path: `${out}/hoje_sug_c.png` });
  for (const [q, rot] of [['q4', 'Conta'], ['q5', '+4']]) {
    await p.getByRole('radio', { name: rot, exact: true }).click();
    await p.waitForTimeout(200);
    if (q === 'q5') await cel.locator('.in-lista--sug').scrollIntoViewIfNeeded();
    await p.waitForTimeout(100);
    await cel.screenshot({ path: `${out}/hoje_${q}_c.png` });
  }
  await p.getByRole('radio', { name: 'Fica fora (proposta)' }).click();
  await p.getByRole('radio', { name: '+2 (proposta)' }).click();
  await p.getByRole('radio', { name: 'Prazos em pílulas no topo' }).click();
  await p.waitForTimeout(200);
  await cel.screenshot({ path: `${out}/hoje_pilulas_c.png` });
  await cel.getByRole('button', { name: /ficaram de dias anteriores/ }).click();
  await p.waitForTimeout(300);
  await cel.screenshot({ path: `${out}/replanejar_c.png` });
  console.log(erros.join('\n') || 'sem erros');
  await b.close();
})();
