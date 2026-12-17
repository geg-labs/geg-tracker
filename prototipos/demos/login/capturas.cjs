// Capturas da demonstração do login (rodada 3). Antes: LOCAL=1 ../build.sh login e um servidor em :4610 servindo local/.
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
  for (const tema of ['Claro', 'Escuro']) {
    await marcar(tema);
    await cel().screenshot({ path: `${out}/cel_${tema}.png` });
    await desk().screenshot({ path: `${out}/desk_${tema}.png` });
  }
  await marcar('Claro');
  // hover do botão
  await desk().getByRole('button', { name: 'Entrar' }).hover();
  await p.waitForTimeout(600);
  await desk().locator('.login-acao').screenshot({ path: `${out}/hover.png` });
  // erros sem campo
  await marcar('Muitas tentativas');
  for (const n of ['N1 · Faixa acima do botão', 'N2 · Linha sob o botão', 'N3 · No topo do formulário']) {
    await marcar(n); await enviar(cel()); await cel().locator('.login-erro').first().waitFor(); await p.waitForTimeout(200);
    await cel().screenshot({ path: `${out}/geral_${n.slice(0, 2)}.png` });
  }
  await marcar('N1 · Faixa acima do botão');
  await marcar('Senha errada'); await enviar(cel()); await cel().locator('.login-erro').first().waitFor(); await p.waitForTimeout(200);
  await cel().screenshot({ path: `${out}/campo_senha.png` });
  // entrada: quadros da animação
  await marcar('Entra');
  for (const a of ['A1 · Cobrinhas riscadas', 'A2 · Cobrinhas cobrem a tela']) {
    await marcar(a); await enviar(desk());
    await p.waitForTimeout(900 + 260);
    for (const [k, ms] of [[1, 0], [2, 280], [3, 280], [4, 300]]) {
      if (ms) await p.waitForTimeout(ms);
      await desk().screenshot({ path: `${out}/entrada_${a.slice(0, 2)}_${k}.png` });
    }
    await p.waitForTimeout(800);
  }
  console.log(erros.join('\n') || 'sem erros');
  await b.close();
})();
