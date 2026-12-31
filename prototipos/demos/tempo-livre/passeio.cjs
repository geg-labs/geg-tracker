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
    const mim = (x) => x.getByRole('region', { name: 'Pra mim' }), tar = (x) => x.getByRole('region', { name: 'Tarefas' });
    const um = await nomes(mim(d)); ok('três sugestões', um.length === 3); await foto('A');
    await mim(d).getByRole('button', { name: 'Ver outras três' }).click(); const dois = await nomes(mim(d)); ok('outras três', dois.length === 3 && !dois.some((x) => um.includes(x)));
    ok('tarefa marcada aparece nas duas', (await nomes(tar(d))).includes('Plantar os temperos'));
    await tar(d).getByRole('button', { name: 'Pesquisar curso de inglês', exact: true }).click(); await p.waitForTimeout(300); await foto('marcar'); await p.getByRole('menuitemcheckbox', { name: 'Pra mim' }).or(p.locator('.painel').getByText('Pra mim', { exact: true })).first().click();
    await mim(d).getByRole('button', { name: /Ver todas/ }).click(); ok('marcar põe na seção', (await nomes(mim(d))).includes('Pesquisar curso de inglês')); await foto('todas');
    await mim(d).getByRole('button', { name: 'Fiz: Plantar os temperos' }).click(); ok('concluir sai das duas', !(await d.getByText('Plantar os temperos').count())); ok('avisa, com desfazer', await p.getByText('Concluída', { exact: true }).isVisible());
    await d.getByRole('button', { name: '15 min' }).click(); ok('o tempo vale para as duas', (await d.locator('.tl-lista small').allInnerTexts()).every((x) => x === '15 min'));
    await mim(c).getByRole('button', { name: /Ver todas/ }).click(); await mim(c).getByRole('button', { name: 'Adicionar', exact: true }).click(); await p.waitForTimeout(350); await foto('folha');
    await p.getByRole('textbox', { name: 'Nome' }).fill('Andar de bicicleta'); await p.getByRole('button', { name: 'Salvar' }).click(); await p.waitForTimeout(300); ok('adicionou', (await nomes(mim(c))).includes('Andar de bicicleta'));
    await seg('B ·'); await d.scrollIntoViewIfNeeded(); await foto('B');
    await seg('C ·'); await foto('C'); await d.getByRole('button', { name: 'Tarefas', exact: true }).click(); ok('C: troca', (await d.getByRole('region').count()) === 1 && await tar(d).isVisible());
    await seg('A ·'); await seg('Primeira vez'); await d.getByRole('button', { name: 'Gosto de ler' }).click(); await foto('novo'); await d.getByRole('button', { name: 'Pronto' }).click(); ok('começou com uma', (await nomes(mim(d))).join() === 'Ler');
    await seg('Respiro'); ok('troca o nome', await d.getByRole('region', { name: 'Respiro' }).isVisible());
    await seg('Em uso'); await seg('Escuro'); await foto('escuro');
    await p.setViewportSize({ width: 390, height: 800 }); ok('página cabe no celular', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  } catch (e) { ok(e.message.split('\n').slice(0, 3).join(' '), false); await foto('erro'); }
  await b.close(); process.exit(falhas ? 1 : 0);
})();
