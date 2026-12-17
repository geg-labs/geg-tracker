// Capturas da demonstração do login. Antes: LOCAL=1 ../build.sh login e um servidor em :4610 servindo local/.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1700, height: 1400 } });
  const erros = [];
  p.on('pageerror', (e) => erros.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  await p.goto('http://localhost:4610/');
  await p.waitForTimeout(700);
  const q = p.locator('.quadro');
  const out = process.argv[2] || '.';
  for (const tema of ['Claro', 'Escuro']) {
    await p.getByRole('radio', { name: tema, exact: true }).click();
    for (const [v, rot] of [['atual', 'Atual'], ['a', 'A · Caixa refinada'], ['b', 'B · Dividida'], ['c', 'C · Mínima']]) {
      await p.getByRole('radio', { name: rot }).click();
      await p.waitForTimeout(250);
      for (const [i, l] of [[0, 'c'], [1, 'd']]) await q.nth(i).screenshot({ path: `${out}/login_${v}_${tema}_${l}.png` });
      if (tema === 'Claro' && v !== 'atual') {
        // erro: senha errada
        const c = q.nth(0);
        await c.getByLabel('Usuário').fill('maria');
        await c.getByLabel('Senha', { exact: true }).fill('123456');
        await c.getByRole('button', { name: 'Mostrar' }).click();
        await c.getByRole('button', { name: 'Entrar' }).click();
        await p.waitForTimeout(200);
        await c.screenshot({ path: `${out}/login_${v}_entrando_c.png` });
        await c.locator('.login-erro').waitFor();
        await c.screenshot({ path: `${out}/login_${v}_erro_c.png` });
      }
    }
  }
  console.log(erros.join('\n') || 'sem erros');
  await b.close();
})();
