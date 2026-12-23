// Passeio pelo Mês (rodada 6), celular e computador em paralelo. Antes: LOCAL=1 ../build.sh mes e um servidor em :4610.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const out = process.argv[2] || '.';
async function passear(b, k) {
  const s = k ? 'd' : 'c';
  const p = await b.newPage({ viewport: { width: 1700, height: 1200 } });
  p.setDefaultTimeout(4000);
  const erros = [];
  p.on('pageerror', (e) => erros.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && !/fonts|ERR_/.test(m.text()) && erros.push(m.text()));
  await p.goto('http://localhost:4610/');
  const f = p.locator('.molduras figure').nth(k);
  await f.scrollIntoViewIfNeeded();
  const B = (name, o = {}) => f.getByRole('button', { name, ...o });
  const foto = async (nome) => { await p.waitForTimeout(400); await f.screenshot({ path: `${out}/${nome}_${s}.png` }); };
  const cabe = async (onde) => {
    const n = await f.locator('.moldura').evaluate((m) => { const l = m.getBoundingClientRect(); return [...m.querySelectorAll('.mn *, .janela *')].filter((x) => !x.closest('.mn-dica') && x.getBoundingClientRect().right > l.right + 1).map((x) => String(x.className.baseVal ?? x.className) || x.tagName); });
    assert.deepEqual(n, [], `${s}: nada passa da largura em ${onde}`);
  };
  const opcao = (name) => p.getByRole('radio', { name }).click();
  await f.locator('.geg-nav, .geg-lateral').getByRole('button', { name: 'Mês' }).locator('visible=true').click();
  await B('Abrir Correr 10 km').click();
  await cabe('progresso');
  if (k) await f.locator('.mn-ln .mn-tr').nth(1).hover();
  await foto('progresso');

  assert.equal(await f.getByRole('button', { name: /^(Tarefa|Hábito|Novo objetivo)$/ }).count(), 0, 'Progresso é só leitura');
  await B('Editar', { exact: true }).click();
  await B('Abrir Correr 10 km').click();
  // tarefa com progresso, três aparências
  await B('Tarefa', { exact: true }).last().click();
  await f.getByLabel('Título da tarefa').fill('Correr na praia'); await f.getByRole('radio', { name: 'Com progresso' }).click();
  assert.ok(await B('Criar', { exact: true }).isDisabled(), 'sem número não cria');
  await f.getByLabel('Meta', { exact: true }).fill('12'); await cabe('medida a'); await foto('med_a');
  await B('Unidade: km').click(); await foto('unidade'); await p.keyboard.press('Escape');
  await B('Criar', { exact: true }).click(); await f.getByLabel('Nome de Correr na praia').waitFor();
  await f.getByLabel('Título da tarefa').fill('Ler 300 páginas'); await B('Unidade: páginas').waitFor(); await B('Fechar', { exact: true }).click();
  await opcao(/^Fundo/); await B('Tarefa', { exact: true }).last().click(); await f.getByRole('radio', { name: 'Com progresso' }).hover(); await p.waitForTimeout(800); await cabe('fundo'); await foto('med_b'); await B('Fechar', { exact: true }).click();
  await opcao(/^Menu/); await B('Tarefa', { exact: true }).last().click(); await B('Como a tarefa termina: Concluir').click(); await foto('med_c'); await f.getByRole('menuitemradio', { name: /Com progresso/ }).click(); await cabe('menu'); await B('Fechar', { exact: true }).click();
  await opcao(/^Com íc/);
  await B('Hábito', { exact: true }).last().click(); await f.getByLabel('Nome do hábito').fill('Alongar'); await f.getByRole('radio', { name: 'Com quantidade' }).click(); await f.getByLabel('Meta do dia').fill('15');
  await cabe('hábito'); await foto('habito'); await B('Criar', { exact: true }).click(); await B('Fechar', { exact: true }).click();
  // objetivo, na janela
  await B('Novo objetivo').click(); await f.getByLabel('Nome do objetivo').fill('Aprender a nadar'); await B('Tarefa', { exact: true }).last().click();
  await f.getByLabel('Título da tarefa').last().fill('Fazer 8 aulas'); await p.keyboard.press('Enter'); await cabe('objetivo'); await foto('objetivo');
  await B('Criar objetivo').click(); await f.getByLabel('Nome de Aprender a nadar').waitFor(); await f.getByLabel('Nome de Fazer 8 aulas').waitFor(); await foto('editar');
  await B('Pronto').click();

  // registrar
  await f.getByRole('tab', { name: 'Registrar' }).click();
  await B('Subtarefas de Cortar assinaturas').click();
  await B('Status de Academia antiga: Não iniciada').click(); await f.getByRole('menuitemradio', { name: 'Fazendo' }).click();
  await B('Status de Academia antiga: Fazendo').click(); await f.getByRole('menuitemradio', { name: 'Concluída' }).click();
  await f.getByText('3 de 4 subtarefas').waitFor();
  await B('Mais 0,25 em Beber água').click(); await f.getByText('0,75 de 2 litros', { exact: true }).waitFor();
  await B('Praticar 15 minutos hoje').click(); await f.getByText('10 de 20 dias').waitFor();
  await B('Registrar Guardar').click(); await f.getByLabel('Quanto registrar em reais').fill('150,5'); await p.keyboard.press('Enter');
  await f.getByText('1.950,5 de 3.000 reais', { exact: true }).waitFor(); await B('Desfazer').click(); await f.getByText('1.800 de 3.000 reais').waitFor();
  await cabe('registrar'); await foto('registrar');

  // análise: cenário que vira agenda
  await f.getByRole('tab', { name: 'Análise' }).click(); await cabe('análise'); await foto('cenarios');
  await f.getByText('3 dias agendados passaram sem registro').waitFor(); await f.getByText('2 dias de atraso').first().waitFor();
  await f.locator('.ag').evaluate((e) => e.scrollIntoView({ block: 'start' })); await foto('atraso');
  const doTreino = f.getByRole('group', { name: 'Dias de Treinos' }).locator('[aria-pressed=true]'); assert.equal(await doTreino.count(), 6); await B('Redistribuir').click(); assert.equal(await doTreino.count(), 8);
  await B('Agendar', { exact: true }).click(); await f.getByText('Agendado', { exact: true }).waitFor(); assert.equal(await f.getByText(/passaram sem registro/).count(), 0, 'redistribuir zera o atraso');
  await B('Desfazer').click(); await f.locator('.mn-prontos').scrollIntoViewIfNeeded();
  await B('Cenário de Correr 10 km: Cumprir até o fim').click(); await f.getByRole('menuitemradio', { name: 'Deixar parado' }).click();
  assert.equal(await f.getByRole('group', { name: 'Dias de Treinos' }).count(), 0, 'parado sai da agenda');
  await B('Só os atrasados').click(); const ag = f.getByRole('region', { name: 'Agendar o que falta' });
  const treinos = f.getByRole('group', { name: 'Dias de Treinos' }); assert.equal(await treinos.locator('[aria-pressed=true]').count(), 8);
  await B('Tirar Beber água da agenda').click(); await treinos.locator('[aria-pressed=true]').first().click();
  await ag.evaluate((e) => e.scrollIntoView({ block: 'start' })); await cabe('agenda'); await foto('agenda');
  await B('Agendar', { exact: true }).click(); await f.getByText('Agendado', { exact: true }).waitFor(); await f.getByText(/itens agendados até o dia 31/).waitFor();
  await f.getByRole('tab', { name: 'Registrar' }).click(); await cabe('registrar com agenda'); await foto('registrar_ag');
  await f.getByRole('tab', { name: 'Progresso' }).click(); await B('Abrir Correr 10 km').click(); await f.getByText(/próximo/).first().waitFor(); await foto('progresso_ag');

  // mês seguinte: rascunho e decisão
  await f.getByRole('tab', { name: /Mês seguinte/ }).click(); await f.getByRole('heading', { name: 'Janeiro de 2027' }).waitFor();
  await f.getByLabel('Anotar objetivo para janeiro').fill('Montar um álbum de fotos'); await p.keyboard.press('Enter'); await f.getByLabel('Nome de Montar um álbum de fotos').waitFor(); await cabe('rascunho'); await foto('rascunho');
  await B('Decidir janeiro').click(); await cabe('fechar'); await foto('seg_1');
  await B(/^Levar Correr 10 km/).click(); await f.getByRole('menuitemradio', { name: 'Continuar o que falta' }).click();
  await B('Acertar as metas').click(); await B('Abrir Correr 10 km').click(); await f.getByLabel('Nome de Correr 28 km').waitFor(); await cabe('metas'); await foto('seg_2');
  await B(/^Usar/).first().click(); await B('Agendar a semana').click(); await cabe('semana'); await foto('seg_3');
  await B('Agendar e concluir').click(); await B('Rever').waitFor(); await foto('decidido');
  await opcao(/^Escuro/);
  await f.getByRole('tab', { name: 'Análise' }).click(); await foto('esc_cenarios');
  await f.getByRole('tab', { name: 'Progresso' }).click(); await B('Abrir Correr 10 km').click(); await foto('esc_progresso');
  if (!k) {
    await p.addStyleTag({ content: '.moldura--celular{width:320px!important}' });
    for (const t of ['Progresso', 'Registrar', 'Análise', /Mês seguinte/]) { await f.getByRole('tab', { name: t }).click(); await p.waitForTimeout(120); await cabe(`320 ${t}`); }
  }
  assert.deepEqual(erros, []);
}
(async () => {
  const b = await chromium.launch();
  const rs = await Promise.allSettled([passear(b, 0), passear(b, 1)]);
  await b.close();
  const ruins = rs.filter((r) => r.status === 'rejected');
  ruins.forEach((r) => console.error((r.reason.stack || String(r.reason)).slice(0, 900)));
  console.log(ruins.length ? 'falhou' : 'ok');
  process.exit(ruins.length ? 1 : 0);
})();
