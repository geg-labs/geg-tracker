// Capturas da demonstração de Tarefas. Antes: LOCAL=1 ../build.sh tarefas e um servidor em :4610 servindo local/.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1700, height: 1300 } });
  p.setDefaultTimeout(6000);
  const erros = [];
  p.on('pageerror', (e) => erros.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  await p.goto('http://localhost:4610/');
  await p.waitForTimeout(500);
  const figs = p.locator('.molduras figure');
  const cel = figs.nth(0), desk = figs.nth(1);
  const out = process.argv[2] || '.';
  const marcar = async (r) => { await p.locator('.controles').getByRole('radio', { name: r, exact: true }).click(); await p.waitForTimeout(250); };
  for (const f of [cel, desk]) await f.locator('.ln-abrir', { hasText: 'Planejar a viagem' }).click();
  await p.waitForTimeout(400);
  for (const tema of ['Claro', 'Escuro']) {
    await marcar(tema);
    for (const k of ['K1 · Cinza neutro', 'K2 · Só contorno', 'K3 · Cor bem leve']) {
      await marcar(k);
      await desk.screenshot({ path: `${out}/${tema}_${k.slice(0, 2)}_d.png` });
    }
    await cel.screenshot({ path: `${out}/${tema}_c.png` });
  }
  await marcar('Claro'); await marcar('K1 · Cinza neutro');
  await desk.locator('.db-mais').click();
  await p.waitForTimeout(250);
  await desk.screenshot({ path: `${out}/ideal.png` });
  await p.keyboard.press('Escape');
  await desk.getByRole('button', { name: 'Configurações', exact: true }).click();
  await desk.getByRole('button', { name: 'Ícone e cor de Carreira' }).click();
  await p.waitForTimeout(250);
  await desk.screenshot({ path: `${out}/areas.png` });
  // seletor de cor livre: arrastar dispara muitas mudanças seguidas
  await desk.locator('.ar-cor--livre input').evaluate((el) => {
    const def = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    for (const c of ['#112233', '#3355aa', '#aa33cc']) { def.call(el, c); el.dispatchEvent(new Event('input', { bubbles: true })); }
  });
  await p.waitForTimeout(900);
  await desk.screenshot({ path: `${out}/areas_livre.png` });
  console.log(erros.join('\n') || 'sem erros');
  await b.close();
})();
