// Passeio pelo Mês (rodada 3). Antes: LOCAL=1 ../build.sh mes e um servidor em :4610 servindo local/.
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
  const F = [p.locator('.molduras figure').nth(0), p.locator('.molduras figure').nth(1)];
  const foto = async (nome) => { await p.waitForTimeout(450); await F[0].screenshot({ path: `${out}/${nome}_c.png` }); await F[1].screenshot({ path: `${out}/${nome}_d.png` }); };
  const cabe = async (f, onde) => {
    const n = await f.locator('.moldura').evaluate((m) => { const l = m.getBoundingClientRect(); return [...m.querySelectorAll('.mn *')].filter((x) => x.getBoundingClientRect().right > l.right + 1).map((x) => x.className || x.tagName); });
    assert.deepEqual(n, [], `nada passa da largura: ${onde}`);
  };
  for (const f of F) await f.getByRole('button', { name: 'Abrir Desenvolver conversação em inglês' }).click();
  await foto('progresso');
  for (const t of ['Anel', 'Curva', 'Só texto']) { await p.getByRole('radio', { name: t }).click(); await foto(`topo_${t.slice(0, 2)}`); }
  await p.getByRole('radio', { name: /Uma linha/ }).click();
  for (const f of F) {
    await f.getByRole('tab', { name: 'Registrar' }).click();
    await f.getByRole('button', { name: 'Mais 1 em Aulas com professor' }).click();
    await f.getByText('7 de 10 aulas', { exact: true }).waitFor();
    await f.getByRole('button', { name: 'Praticar 15 minutos hoje' }).click();
    await f.getByText('10 de 20 dias').waitFor();
    await f.getByRole('button', { name: 'Registrar Guardar' }).click();
    const sobra = await f.locator('.painel, .folha, .folha-corpo').evaluateAll((xs) => xs.filter((x) => x.scrollWidth > x.clientWidth || x.scrollHeight > x.clientHeight).length);
    assert.equal(sobra, 0, 'o popup não rola');
    await foto('guardar');
    await f.getByLabel('Quanto registrar em reais').fill('150,5');
    await p.keyboard.press('Enter');
    await f.getByText('1.950,5 de 3.000 reais', { exact: true }).waitFor();
    await f.getByRole('button', { name: 'Desfazer' }).click();
    await f.getByText('1.800 de 3.000 reais').waitFor();
    await f.getByRole('button', { name: 'Subtarefas de Cortar assinaturas' }).click();
    await f.getByRole('button', { name: 'Concluir Academia antiga' }).click();
    await f.getByText('3 de 4').waitFor();
    await cabe(f, 'registrar');
  }
  await F[1].getByRole('button', { name: 'Treinos, sáb 12' }).click();
  await F[1].getByText('5 de 12 dias').waitFor();
  await foto('registrar');
  await F[0].locator('.mn-abre', { hasText: 'Treinos' }).click();
  await F[0].locator('.mn-cal').getByRole('button', { name: '12', exact: true }).click();
  await p.keyboard.press('Escape');
  await F[0].getByText('5 de 12 dias').waitFor();
  for (const f of F) { await f.getByRole('tab', { name: 'Análise' }).click(); await cabe(f, 'análise'); }
  await foto('analise');
  for (const f of F) { await f.getByRole('button', { name: 'Previsão de Correr 10 km' }).click(); await f.getByText('Ver todos').waitFor(); }
  await foto('analise_um');
  const g = await F[1].locator('.mn-graf svg').boundingBox();
  await p.mouse.move(g.x + g.width * 0.8, g.y + 60);
  await F[1].locator('.mn-balao').getByText('previsto').waitFor();
  await foto('analise_mira');
  for (const f of F) {
    await f.getByRole('tab', { name: /Mês seguinte/ }).click();
    await f.getByRole('heading', { name: 'Janeiro de 2027' }).waitFor();
    await f.getByRole('button', { name: 'Continuar Correr 10 km em janeiro' }).click();
    await f.getByRole('button', { name: 'Abrir Conversação em inglês: nível 2' }).click();
    await cabe(f, 'mês seguinte');
  }
  await foto('seguinte');
  for (const f of F) {
    await f.getByRole('tab', { name: 'Progresso' }).click();
    await f.getByRole('button', { name: 'Editar', exact: true }).click();
    await f.getByRole('button', { name: 'Abrir Desenvolver conversação em inglês' }).click();
    await f.getByLabel('Meta de Aulas com professor').fill('8');
    await f.getByText('era 10').waitFor();
    await f.getByLabel('Nome de Praticar 15 minutos').fill('Praticar 20 minutos');
    await cabe(f, 'editar');
  }
  await foto('editar');
  for (const f of F) {
    await f.getByRole('button', { name: 'Pronto' }).click();
    await f.getByRole('button', { name: 'Novo objetivo' }).click();
    await f.getByLabel('Nome do objetivo').fill('Aprender a nadar');
    await f.getByRole('button', { name: 'Área: Sem área' }).click();
    await f.getByText('Saúde', { exact: true }).last().click();
    if (f === F[1]) await foto('criar');
    await f.getByRole('button', { name: 'Criar', exact: true }).click();
    await f.getByRole('radio', { name: 'Hábito' }).last().click();
    await f.getByLabel('Nome do item').fill('Nadar');
    await f.getByLabel('Meta do mês').fill('8');
    await p.keyboard.press('Enter');
    await f.getByRole('radio', { name: 'Com progresso' }).last().click();
    await f.getByLabel('Nome do item').fill('Aulas na piscina');
    await f.getByLabel('Meta do mês').fill('4');
    await f.getByLabel('Unidade', { exact: true }).fill('aulas');
    await cabe(f, 'criar');
  }
  await foto('criado');
  for (const f of F) {
    await p.waitForTimeout(50);
    await f.getByLabel('Unidade', { exact: true }).press('Enter');
    await f.getByRole('tab', { name: 'Registrar' }).click();
    await f.getByRole('button', { name: 'Mais 1 em Aulas na piscina' }).click();
    await f.getByText('1 de 4 aulas', { exact: true }).waitFor();
    await f.getByRole('button', { name: 'Praticar 20 minutos hoje' }).waitFor();
  }
  await p.getByRole('radio', { name: 'Escuro', exact: true }).click();
  await foto('escuro_registrar');
  for (const [n, t] of [['progresso', 'Progresso'], ['analise', 'Análise']]) { for (const f of F) await f.getByRole('tab', { name: t }).click(); await foto(`escuro_${n}`); }
  await p.addStyleTag({ content: '.moldura--celular{width:320px!important}' });
  for (const t of ['Progresso', 'Registrar', 'Análise', /Mês seguinte/]) { await F[0].getByRole('tab', { name: t }).click(); await p.waitForTimeout(150); await cabe(F[0], `320 ${t}`); }
  assert.deepEqual(erros, []);
  console.log('ok');
  await b.close();
})().catch((e) => { console.error(String(e).slice(0, 700)); process.exit(1); });
