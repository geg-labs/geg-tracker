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
  const foto = async (n) => { await cel.screenshot({ path: `${out}/${n}_c.png` }); await desk.screenshot({ path: `${out}/${n}_d.png` }); };
  const aba = async (n) => { for (const f of [cel, desk]) await f.getByRole('tab', { name: n, exact: true }).click(); await p.waitForTimeout(400); };
  for (const tema of ['Claro', 'Escuro']) {
    await marcar(tema);
    await aba('Hoje'); await foto(`hoje_${tema}`);
    await aba('Semana'); await foto(`semana_${tema}`);
  }
  await cel.locator('.in-blocos').evaluate((e) => (e.closest('.rolagem').scrollTop = 420));
  await cel.screenshot({ path: `${out}/semana_baixo_c.png` });
  await cel.locator('.rolagem').evaluate((e) => (e.scrollTop = 0));
  await cel.locator('.in-faixa button').nth(5).click(); await p.waitForTimeout(200);
  await cel.screenshot({ path: `${out}/semana_dia_c.png` });
  await desk.getByRole('button', { name: 'Separar tarefas' }).click(); await p.waitForTimeout(300);
  await desk.locator('.in-separar .in-ln').first().click();
  await desk.screenshot({ path: `${out}/separar_d.png` });
  await p.keyboard.press('Escape');
  await marcar('Claro');
  await marcar('S2 · Título com menu'); await cel.locator('.in-titulo-gat').click(); await p.waitForTimeout(250);
  await foto('s2'); await cel.getByRole('menuitemradio', { name: 'Hoje' }).click();
  await marcar('S3 · Palavras e cobrinha'); await marcar('E2 · Na lista do dia'); await aba('Hoje'); await foto('s3');
  await desk.getByRole('button', { name: 'Revisar gastos fixos e cortar assinaturas', exact: true }).click();
  await cel.getByRole('button', { name: 'Revisar gastos fixos e cortar assinaturas', exact: true }).click();
  await p.waitForTimeout(400); await foto('detalhe');
  await marcar('S1 · Abas'); await marcar('Dia sem nada'); await foto('vazio1');
  await marcar('V2 · Mostra "Vazio"'); await foto('vazio2');
  console.log(erros.join('\n') || 'sem erros');
  await b.close();
})();
