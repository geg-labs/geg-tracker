// Capturas e passeio pelas propostas. Antes: LOCAL=1 ../build.sh inicio-calmo e um servidor em :4610 servindo local/.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), out = process.argv[2] || '.';
  const p = await b.newPage({ viewport: { width: 1300, height: 1150 } });
  p.setDefaultTimeout(5000);
  const erros = [];
  p.on('pageerror', (e) => erros.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  await p.goto('http://localhost:4610/');
  await p.waitForTimeout(500);
  const ver = async (r) => { await p.locator('.pz-ctl').getByRole('radio', { name: r, exact: true }).click(); await p.waitForTimeout(200); };
  const foto = (n) => p.locator('.pz-palco').screenshot({ path: `${out}/${n}.png` });
  const nomes = ['A · Enxuta', 'B · Palco', 'C · Em palavras', 'D · Linha dos dias', 'E · Combinado do dia'];
  for (const n of nomes) { await p.getByRole('button', { name: n, exact: true }).click(); await p.waitForTimeout(450); await foto(`${n[0]}_d`); }
  await p.getByRole('button', { name: 'Começar o dia' }).click(); await p.waitForTimeout(200);
  await p.locator('.e-lista .k-caixa').nth(1).click(); await p.waitForTimeout(700); await foto('E2_d');
  await p.setViewportSize({ width: 2500, height: 1150 });
  await ver('Todas juntas'); await foto('cheio_c');
  await p.locator('.k[data-p="e"]').getByRole('button', { name: 'Começar o dia' }).click();
  await p.evaluate(() => document.querySelectorAll('.pz-todas .rolagem').forEach((r) => (r.scrollTop = 560))); await foto('rolado_c');
  await ver('Leve'); await ver('Escuro'); await foto('leve_c'); await ver('Sem nada'); await foto('nada_c');
  console.log(erros.join('\n') || 'sem erros');
  await b.close();
})();
