/* Percorre os fluxos na demonstração local. Uso: servir `local/` e passar a URL e a pasta das capturas. */
const { chromium } = require('playwright');
const [, , url, pasta] = process.argv;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1640, height: 1000 } });
  p.setDefaultTimeout(4000);
  let falhas = 0;
  const ok = (n, c) => { if (!c) falhas++; console.log(c ? 'ok   ' : 'FALHA', n); };
  p.on('pageerror', (e) => ok(`erro na página: ${e.message}`, false));
  const seg = async (n) => { await p.locator('.controles').getByText(n, { exact: true }).click(); await p.waitForTimeout(250); };
  const foto = (n) => p.screenshot({ path: `${pasta}/pa-${n}.png`, fullPage: true });
  try {
    await p.goto(url); await p.waitForTimeout(500);
    const d = p.locator('.pa').nth(1), c = p.locator('.pa').nth(0), pc = p.locator('.tela[data-larg=desktop]');
    const faixa = (nome) => d.locator(`.pa-tl section[aria-label="${nome}"]`);
    // montar, no computador
    await faixa('Correr 400 km').getByRole('button', { name: 'Dividir nos meses livres' }).click();
    ok('315 km em 9 meses: 35 em abril', (await d.getByLabel('Correr 400 km em abril').inputValue()) === '35');
    ok('sem "+" à vista nos meses vazios', await d.locator('.pa-vaga > i').first().evaluate((e) => getComputedStyle(e).opacity === '0'));
    await d.getByRole('button', { name: 'Adicionar em Mais presença com a família, abril' }).click();
    await d.getByLabel('O que você pretende').fill('Almoço de Páscoa'); await d.getByRole('button', { name: 'Salvar' }).click();
    const fam = faixa('Mais presença com a família'), cel = (m) => fam.locator('.pa-cel').nth(m);
    ok('entrou em abril', (await cel(3).textContent()).includes('Almoço de Páscoa'));
    await cel(3).scrollIntoViewIfNeeded();
    const de = await cel(3).locator('.pa-no').boundingBox(), para = await cel(4).boundingBox();
    await p.mouse.move(de.x + 8, de.y + 8); await p.mouse.down(); await p.mouse.move(de.x + 40, de.y + 10, { steps: 4 });
    await p.mouse.move(para.x + 50, para.y + 20, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(150);
    ok('arrastou para maio', (await cel(4).textContent()).includes('Almoço de Páscoa'));
    await pc.getByRole('button', { name: 'Guardar o plano' }).click();
    ok('guardou', await pc.getByRole('button', { name: 'Ver o plano inicial' }).isVisible());
    // montar, no celular
    await c.getByRole('button', { name: 'Abrir Montar o portfólio' }).click();
    await c.getByRole('button', { name: 'Adicionar em Montar o portfólio, janeiro' }).click(); await p.waitForTimeout(350); await foto('folha');
    await p.locator('.folha').getByLabel('O que você pretende').fill('Comprar o domínio'); await p.locator('.folha').getByRole('button', { name: 'Salvar' }).click();
    ok('celular: entrou no portfólio', (await c.locator('.pa-vert').innerText()).includes('Comprar o domínio'));
    // acompanhar
    await seg('Acompanhar');
    ok('adiado: círculo tracejado em março, sem arco', (await faixa('Montar o portfólio').locator('.pa-cel').nth(2).locator('.pa-no[data-s=era]').count()) === 1 && !(await d.locator('.pa-arco').count()));
    await faixa('Montar o portfólio').locator('.pa-cel').nth(4).locator('.pa-no').hover(); await p.waitForTimeout(300); await foto('dica');
    ok('apontar mostra os passos, o mês antigo e o trecho', await faixa('Montar o portfólio').locator('.pa-cartao').innerText().then((t) => t.includes('Publicar') && t.includes('Mar') && t.includes('Mostrar a cinco pessoas')) && (await d.locator('.pa-liga').count()) === 1);
    ok('% no lugar do valor: 117 de 400 é 29%', (await faixa('Correr 400 km').locator('.pa-res b').innerText()) === '29%' && (await c.locator('.pa-res b').first().innerText()) === '29%');
    await faixa('Correr 400 km').locator('.pa-res b').hover(); await p.waitForTimeout(250); await foto('pct');
    ok('valor exato só ao apontar a %', (await faixa('Correr 400 km').locator('.mn-dica').filter({ visible: true }).innerText()) === '117 de 400 km' && await faixa('Correr 400 km').evaluate((e) => Math.abs(e.getBoundingClientRect().right - e.querySelector('.pa-res').getBoundingClientRect().right) < 1.5));
    await c.getByRole('button', { name: 'Abrir Montar o portfólio' }).click(); await foto('adiado');
    ok('celular: publicar aparece em março e maio', (await c.locator('.pa-vert').getByText('Publicar').count()) === 2);
    await d.getByRole('button', { name: 'Decidir' }).first().click(); await p.getByRole('menuitem', { name: 'Dividir até dezembro' }).click();
    ok('12 km em 8 meses: junho vai a 37', (await d.getByLabel('Correr 400 km em junho').inputValue()) === '37');
    await d.getByRole('button', { name: 'Decidir' }).first().click(); await p.getByRole('menuitem', { name: 'Passar para maio' }).click();
    ok('pintar foi para maio', (await faixa('Reformar o quarto').locator('.pa-cel').nth(4).textContent()).includes('Pintar as paredes'));
    ok('nada mais a decidir', !(await d.getByText('O que faltou').count()));
    await foto('depois');
    await pc.getByRole('button', { name: 'Ver o plano inicial' }).click();
    ok('inicial: junho com 35 km, sem adiados', (await faixa('Correr 400 km').locator('.pa-cols li').nth(5).innerText()).includes('35') && !(await d.locator('[data-s=era]').count()));
    // abrir a lista inteira, e o ano cheio com a altura sob controle
    await pc.getByRole('button', { name: 'Voltar ao atual' }).click();
    await d.getByRole('button', { name: 'Abrir Montar o portfólio' }).click();
    ok('a seta abre em trimestres, no lugar da linha', await faixa('Montar o portfólio').locator('.pa-tri').isVisible() && !(await faixa('Montar o portfólio').locator('.pa-trilha').count())); await foto('aberta');
    ok('celular: aberto não repete a linha', (await c.locator('.pa-tira').count()) === (await c.locator('.pa-lista > li').count()) - 1);
    await seg('Ano cheio'); await seg('Acompanhar'); await p.waitForTimeout(150); await foto('cheio');
    const alt = await d.locator('.pa-trilha').evaluateAll((es) => es.map((e) => Math.round(e.getBoundingClientRect().height)));
    ok(`ano cheio: linhas de até 120 px (${alt})`, Math.max(...alt) <= 120);
    const passa = await d.locator('.pa-tl').evaluate((t) => { const xs = []; t.querySelectorAll('.pa-cols li').forEach((l) => { const r = l.getBoundingClientRect(); l.querySelectorAll('.pa-val > *').forEach((v) => v.getBoundingClientRect().right > r.right + 1 && xs.push(l.innerText)); }); return xs; });
    ok(`ano cheio: nenhum número invade o mês vizinho (${passa.length})`, !passa.length);
    ok('ano cheio: agosto tem os dois passos', (await faixa('Montar o portfólio').locator('.pa-cel').nth(7).locator('.pa-no').count()) === 2);
    const port = faixa('Montar o portfólio'), vista = (n) => pc.screenshot({ path: `${pasta}/n-${n}.png` });
    await port.scrollIntoViewIfNeeded(); await port.locator('.pa-cel').nth(3).locator('.pa-no').hover(); await p.waitForTimeout(150); await vista('objetivo');
    ok('objetivo inteiro: 13 passos, sem sair da tela', await port.locator('.pa-cartao').evaluate((e) => { const a = e.getBoundingClientRect(), t = e.closest('.pa').getBoundingClientRect(); return e.children.length === 13 && a.top >= t.top && a.bottom <= t.bottom && a.right <= t.right; }));
    await pc.getByRole('button', { name: 'Mostrar nomes' }).click(); await p.mouse.move(5, 5); await vista('botao');
    ok('botão: todos os de passos abertos', (await d.locator('.pa-tri').count()) === 5 && !(await d.locator('.pa-trilha').count()) && (await d.locator('.pa-cols').count()) === 5);
    await pc.getByRole('button', { name: 'Mostrar nomes' }).click();
    await d.getByRole('button', { name: 'Abrir Mais presença com a família' }).click();
    await faixa('Mais presença com a família').getByRole('button', { name: /Adicionar em .*outubro/ }).click(); await d.getByLabel('O que você pretende').fill('Trilha em família'); await d.getByRole('button', { name: 'Salvar' }).click();
    ok('trimestres: adiciona', await d.getByText('Trilha em família').isVisible());
    await seg('Ano normal'); await seg('Acompanhar');
    await d.getByRole('button', { name: 'Decidir' }).first().click(); await p.getByRole('menuitem', { name: 'Dividir até dezembro' }).click();
    // decidir o mês
    await seg('Decidir o mês');
    const mes = d.locator('.dm-mes'), plano = d.locator('.dm > section').first();
    await plano.getByRole('button', { name: 'Aceitar Correr 37 km' }).click(); 
    ok('aceitou: está em junho', (await mes.innerText()).includes('Correr 37 km'));
    await plano.getByRole('button', { name: 'Ajustar Guardar 700 reais' }).click(); await p.waitForTimeout(350); await foto('ajuste');
    await d.getByLabel('Quantos reais').fill('900'); await d.getByRole('button', { name: 'Salvar' }).click(); await p.waitForTimeout(400);
    ok('ajustou: 900 em junho', (await mes.innerText()).includes('Guardar 900 reais'));
    await plano.getByRole('button', { name: 'Ajustar Trocar a cama' }).click(); await d.getByRole('button', { name: 'Julho', exact: true }).click(); await d.getByRole('button', { name: 'Salvar' }).click(); await p.waitForTimeout(400);
    ok('passou para julho e saiu de junho', !(await d.innerText()).includes('Trocar a cama'));
    await plano.getByRole('button', { name: 'Descartar Ler 1 livro' }).click();
    ok('descartou, com volta', await plano.getByRole('button', { name: 'Descartados 1' }).isVisible());
    await plano.getByRole('button', { name: 'Aceitar todos' }).click(); await p.waitForTimeout(900);
    await d.getByRole('button', { name: 'Fechar junho' }).click();
    ok('sem animação própria no decidir', await d.evaluate((e) => !e.getAnimations({ subtree: true }).some((a) => a instanceof CSSAnimation)));
    ok('fechou junho', await d.getByText('Junho está pronto').isVisible());
    await seg('Escuro'); await foto('mes-escuro'); await seg('Acompanhar'); await foto('ano-escuro');
    ok('sem rolagem lateral', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await p.setViewportSize({ width: 375, height: 800 }); await p.waitForTimeout(200);
    await foto('375');
    ok('página cabe em 375', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  } finally { await b.close(); }
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(1); });
