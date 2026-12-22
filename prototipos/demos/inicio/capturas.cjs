// Capturas da demonstração do Início. Antes: LOCAL=1 ../build.sh inicio e um servidor em :4610 servindo local/.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1700, height: 1300 } });
  p.setDefaultTimeout(6000);
  const erros = [];
  p.on('pageerror', (e) => erros.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  await p.goto('http://localhost:4610/');
  await p.waitForTimeout(600);
  const out = process.argv[2] || '.';
  const cel = p.locator('.molduras .moldura--celular'), desk = p.locator('.molduras .aparelho--desktop');
  const marcar = async (r) => { await p.locator('.controles').getByRole('radio', { name: r, exact: true }).click(); await p.waitForTimeout(250); };
  const foto = async (n) => { await cel.locator('.rolagem').evaluate((e) => (e.scrollTop = 0)); await cel.screenshot({ path: `${out}/${n}_c.png` }); await desk.screenshot({ path: `${out}/${n}_d.png` }); };
  const aba = async (n) => { for (const f of [cel, desk]) await f.getByRole('tab', { name: n, exact: true }).click(); await p.waitForTimeout(400); };
  await foto('d1'); await aba('Semana'); await foto('sem'); await aba('Hoje');
  await cel.locator('.rolagem').evaluate((e) => (e.scrollTop = 9999)); await cel.screenshot({ path: `${out}/d1b_c.png` });
  for (const f of [cel, desk]) await f.getByRole('button', { name: '30 min', exact: true }).click();
  await marcar('D2 · Uma de cada vez'); await foto('d2');
  await desk.getByRole('button', { name: 'Depois', exact: true }).click(); await desk.getByRole('button', { name: 'Concluir', exact: true }).click();
  await marcar('D3 · Dois níveis'); await foto('d3');
  await marcar('Escuro'); await marcar('S2 · Dias da semana'); await marcar('D1 · Lista única'); await foto('s2');
  for (const f of [cel, desk]) await f.getByRole('button', { name: /^Sexta, 18/ }).click(); await foto('s2dia');
  for (const f of [cel, desk]) await f.getByRole('button', { name: /^(Ver a semana|Semana)$/ }).click(); await foto('s2sem');
  await marcar('Dia sem nada'); await foto('vazio');
  console.log(erros.join('\n') || 'sem erros');
  await b.close();
})();
