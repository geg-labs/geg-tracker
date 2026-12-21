// Capturas da demonstração da navegação. Antes: LOCAL=1 ../build.sh navegacao e um servidor em :4610 servindo local/.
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
  const cel = () => figs.nth(0), desk = () => figs.nth(1);
  const out = process.argv[2] || '.';
  const marcar = async (r) => { await p.locator('.controles').getByRole('radio', { name: r, exact: true }).click(); await p.waitForTimeout(250); };
  for (const tema of ['Escuro', 'Claro']) {
    await marcar(tema);
    for (const d of ['Só a cor (padrão)', 'Cor e fundo (acessibilidade)']) {
      await marcar(d);
      await desk().locator('.nav-lateral').screenshot({ path: `${out}/${tema}_${d.slice(0, 4)}_d.png` });
      await cel().locator('.geg-nav').screenshot({ path: `${out}/${tema}_${d.slice(0, 4)}_c.png` });
    }
  }
  await marcar('Escuro');
  await marcar('Só a cor (padrão)');
  for (const c of ['Laranja', 'Verde', 'Rosa']) {
    await marcar(c);
    await desk().locator('.geg-lateral-marca').screenshot({ path: `${out}/logo_${c}.png` });
  }
  await marcar('Laranja');
  await marcar('Cobrinha');
  await desk().locator('.geg-lateral').getByRole('button', { name: 'Hábitos' }).click();
  await p.waitForTimeout(120);
  await desk().locator('.nav-lateral').screenshot({ path: `${out}/cobrinha_meio.png` });
  await p.waitForTimeout(700);
  await desk().locator('.nav-config').click();
  await p.waitForTimeout(250);
  await desk().getByRole('button', { name: /Ao trocar de tela/ }).click({ timeout: 3000 });
  await p.waitForTimeout(200);
  await desk().screenshot({ path: `${out}/config_geral_d.png` });
  console.log(erros.join('\n') || 'sem erros');
  await b.close();
})();
