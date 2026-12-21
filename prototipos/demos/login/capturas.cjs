// Capturas da demonstração do login (rodada 4). Antes: LOCAL=1 ../build.sh login e um servidor em :4610 servindo local/.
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
  // logo × frase
  for (const [g, fr] of [['G1 · Lado a lado', 'F1 · Nenhuma'], ['G2 · Bloco, nome embaixo', 'F2 · Tarefas, hábitos e objetivos…'], ['G3 · Glifo antes do nome', 'F3 · Bom te ver de novo.']]) {
    await marcar(g); await marcar(fr);
    await cel().screenshot({ path: `${out}/cel_${g.slice(0, 2)}.png` });
    await desk().screenshot({ path: `${out}/desk_${g.slice(0, 2)}.png` });
  }
  await marcar('G1 · Lado a lado'); await marcar('F1 · Nenhuma');
  await marcar('Escuro');
  await cel().screenshot({ path: `${out}/cel_escuro.png` });
  await marcar('Claro');
  // olho
  await cel().getByLabel('Senha', { exact: true }).fill('segredo');
  await cel().getByRole('button', { name: 'Mostrar senha' }).click();
  await cel().locator('.login-campos').screenshot({ path: `${out}/olho_aberto.png` });
  // botão: B2 parado, hover, pressionado
  await marcar('B2 · Sempre, discretas');
  await desk().locator('.login-acao').screenshot({ path: `${out}/b2.png` });
  const bt = desk().getByRole('button', { name: 'Entrar' });
  await bt.hover(); await p.waitForTimeout(500);
  await desk().locator('.login-acao').screenshot({ path: `${out}/hover.png` });
  await p.mouse.down(); await p.waitForTimeout(300);
  await desk().locator('.login-acao').screenshot({ path: `${out}/pressionado.png` });
  await p.mouse.move(5, 5); await p.mouse.up(); await p.waitForTimeout(300);
  await desk().locator('.login-acao').screenshot({ path: `${out}/saindo.png` });
  await marcar('B1 · Só no hover');
  // entrada V1
  await marcar('Entra');
  await enviar(desk());
  await p.waitForTimeout(900 + 150);
  for (const k of [1, 2, 3]) { await desk().screenshot({ path: `${out}/entrada_${k}.png` }); await p.waitForTimeout(180); }
  console.log(erros.join('\n') || 'sem erros');
  await b.close();
})();
