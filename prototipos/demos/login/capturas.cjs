// Capturas da demonstração do login (rodada 5). Antes: LOCAL=1 ../build.sh login e um servidor em :4610 servindo local/.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1700, height: 1500 } });
  const erros = [];
  p.on('pageerror', (e) => erros.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  await p.goto('http://localhost:4610/');
  await p.waitForTimeout(700);
  const q = p.locator('.quadro');
  const cel = () => q.nth(0), desk = () => q.nth(1);
  const out = process.argv[2] || '.';
  const marcar = async (rot) => { await p.getByRole('radio', { name: rot, exact: true }).click(); await p.waitForTimeout(250); };
  const enviar = async (f) => {
    await f.getByLabel('Usuário').fill('maria');
    await f.getByLabel('Senha', { exact: true }).fill('123456');
    await f.getByRole('button', { name: 'Entrar' }).click();
  };
  for (const l of ['L1 · Largura dos campos', 'L2 · Mais estreito']) {
    await marcar(l);
    await cel().screenshot({ path: `${out}/cel_${l.slice(0, 2)}.png` });
    await desk().screenshot({ path: `${out}/desk_${l.slice(0, 2)}.png` });
  }
  await marcar('L1 · Largura dos campos');
  // botão: hover e pressionado
  const bt = desk().getByRole('button', { name: 'Entrar' });
  await bt.hover(); await p.waitForTimeout(500);
  await desk().locator('.login-acao').screenshot({ path: `${out}/hover.png` });
  await p.mouse.down(); await p.waitForTimeout(300);
  await desk().locator('.login-acao').screenshot({ path: `${out}/pressionado.png` });
  await p.mouse.move(5, 5); await p.mouse.up(); await p.waitForTimeout(300);
  // entrada (V2)
  await marcar('Entra');
  await enviar(desk());
  await p.waitForTimeout(900 + 150);
  for (const k of [1, 2, 3]) { await desk().screenshot({ path: `${out}/entrada_${k}.png` }); await p.waitForTimeout(180); }
  console.log(erros.join('\n') || 'sem erros');
  await b.close();
})();
