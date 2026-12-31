/* Percorre os fluxos na demonstração local. Uso: servir `local/` e passar a URL e a pasta das capturas. */
const { chromium } = require('playwright');
const [, , url, pasta] = process.argv;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1640, height: 1000 } });
  p.setDefaultTimeout(4000);
  let falhas = 0;
  const ok = (n, c) => { if (!c) falhas++; console.log(c ? 'ok   ' : 'FALHA', n); };
  p.on('pageerror', (e) => ok(`erro na página: ${e.message}`, false));
  const seg = async (n) => { await p.locator('.controles').getByText(n, { exact: false }).first().click(); await p.waitForTimeout(250); };
  const foto = (n) => p.screenshot({ path: `${pasta}/tl-${n}.png` });
  try {
    await p.goto(url); await p.waitForTimeout(500);
    const c = p.locator('.tl').nth(0), d = p.locator('.tl').nth(1), nomes = (x) => x.locator('.tl-lista .tl-tit').allInnerTexts();
    const um = await nomes(d); ok('A: três sugestões, com uma tarefa', um.length === 3 && um.includes('Escolher fotos da viagem')); await foto('A');
    await d.getByRole('button', { name: 'Ver outras' }).click(); const dois = await nomes(d); ok('A: outras três', dois.length === 3 && !dois.some((x) => um.includes(x)));
    await d.getByRole('button', { name: '15 min' }).click(); ok('A: só o que cabe em 15 min', (await d.locator('.tl-lista small').allInnerTexts()).every((x) => x === '15 min'));
    await d.getByRole('button', { name: 'Fiz: Desenhar' }).click(); ok('A: avisa, com desfazer', await p.getByText('Anotado').isVisible());
    await c.getByRole('button', { name: /Minha lista/ }).click(); await c.getByRole('button', { name: 'Adicionar', exact: true }).click(); await p.waitForTimeout(350); await foto('folha');
    await p.getByLabel('Nome', { exact: true }).fill('Andar de bicicleta'); await p.getByRole('button', { name: 'Salvar' }).click(); await p.waitForTimeout(300);
    ok('adicionou', (await nomes(c)).includes('Andar de bicicleta'));
    await d.getByRole('button', { name: /Outras tarefas/ }).click(); await foto('A-aberta');
    await d.getByRole('button', { name: 'Pôr Trocar a lâmpada da varanda no tempo livre' }).click(); ok('tarefa comum entra na lista', await d.getByRole('button', { name: /Minha lista 12/ }).isVisible());
    await seg('B ·'); await foto('B'); const x = await d.locator('.tl-uma h3').innerText(); await d.getByRole('button', { name: 'Outra', exact: true }).click(); ok('B: outra', (await d.locator('.tl-uma h3').innerText()) !== x);
    await d.getByRole('button', { name: 'Vou fazer' }).click(); await foto('B-indo'); await d.getByRole('button', { name: 'Fiz', exact: true }).click(); ok('B: fez', await p.getByText('Anotado').isVisible());
    await seg('C ·'); await d.getByRole('button', { name: 'Escolher por mim' }).click(); ok('C: destaca uma', (await d.locator('[data-ela]').count()) === 1); await p.mouse.move(5, 5); await foto('C');
    await seg('Primeira vez'); await seg('A ·'); await d.getByRole('button', { name: 'Gosto de ler' }).click(); await foto('novo'); await d.getByRole('button', { name: 'Pronto' }).click(); ok('começou com uma', (await nomes(d)).join() === 'Ler');
    await seg('Em uso'); await seg('Escuro'); await foto('escuro');
    await p.setViewportSize({ width: 390, height: 800 }); ok('página cabe no celular', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  } catch (e) { ok(e.message.split('\n').slice(0, 3).join(' '), false); await foto('erro'); }
  await b.close(); process.exit(falhas ? 1 : 0);
})();
