// Passeio pelo Mês (rodada 2). Antes: LOCAL=1 ../build.sh mes e um servidor em :4610 servindo local/.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const out = process.argv[2] || '.';
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1700, height: 1200 } });
  p.setDefaultTimeout(4000);
  const erros = [];
  p.on('pageerror', (e) => erros.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && !/fonts|ERR_/.test(m.text()) && erros.push(m.text()));
  await p.goto('http://localhost:4610/');
  await p.waitForTimeout(500);
  const figs = p.locator('.molduras figure');
  const foto = async (nome) => { await p.waitForTimeout(450); await figs.nth(0).screenshot({ path: `${out}/${nome}_c.png` }); await figs.nth(1).screenshot({ path: `${out}/${nome}_d.png` }); };
  for (const f of [figs.nth(0), figs.nth(1)]) await f.getByRole('button', { name: /Desenvolver conversação/ }).click();
  await foto('progresso');
  for (const f of [figs.nth(0), figs.nth(1)]) {
    const feitos = () => f.locator('.mn-numeros b').nth(1).textContent();
    const antes = await feitos();
    await f.getByRole('tab', { name: 'Registrar' }).click();
    await f.getByRole('button', { name: 'Mais 1 em Aulas com professor' }).click();
    await f.getByText('7 de 10 aulas').waitFor();
    await f.getByRole('button', { name: 'Praticar 15 minutos hoje' }).click();
    await f.getByText('10 de 20 dias').waitFor();
    await f.getByRole('button', { name: 'Registrar Guardar' }).click();
    await f.getByLabel('Quanto registrar em reais').fill('150,5');
    await f.getByRole('button', { name: 'Registrar', exact: true }).last().click();
    await f.getByText('1.950,5 de 3.000 reais').waitFor();
    await f.getByRole('button', { name: 'Subtarefas de Cortar assinaturas' }).click();
    await f.getByRole('button', { name: 'Concluir Academia antiga' }).click();
    await f.getByText('3 de 4').waitFor();
    await f.getByRole('tab', { name: 'Progresso' }).click();
    assert.notEqual(await feitos(), antes, 'registrar muda o progresso');
    await f.getByRole('tab', { name: 'Registrar' }).click();
  }
  await figs.nth(1).getByRole('button', { name: 'Treinos, sáb 12' }).click();
  await figs.nth(1).getByText('5 de 12 dias').waitFor();
  await foto('registrar');
  await figs.nth(0).locator('.mn-abre', { hasText: 'Treinos' }).click();
  await p.waitForTimeout(300);
  await figs.nth(0).screenshot({ path: `${out}/calendario_c.png` });
  await figs.nth(0).locator('.mn-cal').getByRole('button', { name: '12', exact: true }).click();
  await figs.nth(0).getByText('5 de 12 dias').waitFor();
  await p.keyboard.press('Escape');
  for (const f of [figs.nth(0), figs.nth(1)]) {
    await f.getByRole('tab', { name: /Janeiro/ }).click();
    await f.getByRole('button', { name: 'Continuar Correr 10 km em janeiro' }).click();
    assert.match(await f.getByRole('tab', { name: /Janeiro/ }).textContent(), /4/);
  }
  await foto('janeiro');
  for (const f of [figs.nth(0), figs.nth(1)]) {
    await f.getByRole('tab', { name: 'Progresso' }).click();
    await f.getByRole('button', { name: 'Editar', exact: true }).click();
    await f.getByLabel('Meta de Aulas com professor').fill('6');
    await f.getByText('era 10').waitFor();
    await f.getByRole('button', { name: /^Área: / }).last().click();
    await f.getByRole('button', { name: 'Estudos', exact: true }).or(f.getByRole('radio', { name: 'Estudos' })).last().click();
  }
  await foto('editar');
  for (const f of [figs.nth(0), figs.nth(1)]) {
    await f.getByRole('button', { name: 'Pronto' }).click();
    const sobra = await f.locator('.moldura').evaluate((m) => { const l = m.getBoundingClientRect(); return [...m.querySelectorAll('.mn *')].filter((x) => x.getBoundingClientRect().right > l.right + 1).length; });
    assert.equal(sobra, 0, 'nada passa da largura');
    await f.getByRole('button', { name: /Desenvolver conversação/ }).click();
    await f.getByText('ajustado de 10 para 6').waitFor();
  }
  await p.getByRole('radio', { name: 'Cobrinha' }).click(); await foto('cobrinha');
  await p.getByRole('radio', { name: 'Cor da situação' }).click(); await foto('situacao');
  await p.getByRole('radio', { name: /Listrado/ }).click();
  await p.getByRole('radio', { name: 'Escuro', exact: true }).click();
  await foto('escuro_progresso');
  for (const f of [figs.nth(0), figs.nth(1)]) await f.getByRole('tab', { name: 'Registrar' }).click();
  await foto('escuro_registrar');
  await p.getByRole('radio', { name: 'Só hoje' }).click(); await foto('so_hoje');
  for (const f of [figs.nth(0), figs.nth(1)]) {
    await f.getByRole('tab', { name: 'Progresso' }).click();
    await f.getByRole('button', { name: 'Novo objetivo' }).click();
    await f.getByLabel('Novo objetivo').fill('Aprender a nadar');
    await p.keyboard.press('Enter');
    await f.getByRole('button', { name: 'Adicionar item' }).last().click();
    await f.getByLabel('Nome do item').fill('Aulas de natação');
    await f.getByRole('radio', { name: 'Hábito' }).click();
    await f.getByRole('button', { name: 'Adicionar', exact: true }).click();
    await f.getByRole('button', { name: 'Pronto' }).click();
    await f.getByRole('tab', { name: 'Registrar' }).click();
    await f.getByRole('button', { name: 'Aulas de natação hoje' }).click();
    await f.getByText('1 de 10 dias').waitFor();
  }
  await p.addStyleTag({ content: '.moldura--celular{width:320px!important}' });
  for (const t of ['Progresso', 'Registrar', /Janeiro/]) {
    await figs.nth(0).getByRole('tab', { name: t }).click();
    await figs.nth(0).screenshot({ path: `${out}/320_${String(t).slice(0, 3).replace('/', '')}.png` });
    const m = await figs.nth(0).locator('.moldura').evaluate((e) => [e.offsetWidth, [...e.querySelectorAll('.mn *')].filter((x) => x.getBoundingClientRect().right > e.getBoundingClientRect().right + 1).length]);
    assert.deepEqual(m, [320, 0], `320 px: ${t}`);
  }
  assert.deepEqual(erros, []);
  console.log('ok');
  await b.close();
})().catch((e) => { console.error(String(e).slice(0, 700)); process.exit(1); });
