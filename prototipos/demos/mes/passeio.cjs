// Passeio pelo Mês (rodada 7), celular e computador em paralelo. Antes: LOCAL=1 ../build.sh mes e um servidor em :4610.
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
  // registrar no objetivo aberto: o dia de um hábito e a situação igual à barra
  await B('Abrir todos').click(); const hoje = B('Treinos hoje'); await hoje.click(); await f.getByText('5 de 12 dias').waitFor(); assert.equal(await hoje.getAttribute('title'), 'Desmarcar hoje'); await foto('marcado'); await hoje.click(); await f.getByText('4 de 12 dias').waitFor();
  await foto('abertos'); await B('Fechar todos').click();
  assert.equal(await f.getByText(/[Ss]em ritmo/).count(), 0);
  await B(/^Abaixo do ideal/).click(); for (const r of await f.locator('.mn-ln [aria-label*="%"]').evaluateAll((xs) => xs.map((x) => x.getAttribute('aria-label')))) assert.match(r, /abaixo do ideal/); await B(/^Abaixo do ideal/).click();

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
  await B('Hábito', { exact: true }).last().click(); await f.getByLabel('Nome do hábito').fill('Alongar'); await f.getByRole('radio', { name: 'Com quantidade' }).click(); await f.getByLabel('Meta do dia').fill('15');
  await cabe('hábito'); await foto('habito'); await B('Criar', { exact: true }).click(); await B('Fechar', { exact: true }).click();
  // objetivo, na janela
  await B('Novo objetivo').click(); await f.getByLabel('Nome do objetivo').fill('Aprender a nadar'); await B('Tarefa', { exact: true }).last().click();
  await f.getByLabel('Título da tarefa').last().fill('Fazer 8 aulas'); await p.keyboard.press('Enter'); await cabe('objetivo'); await foto('objetivo');
  await B('Criar objetivo').click(); await f.getByLabel('Nome de Aprender a nadar').waitFor(); await f.getByLabel('Nome de Fazer 8 aulas').waitFor(); await foto('editar');
  await B('Pronto').click();

  // registrar, na aba própria
  await opcao(/aba própria/);
  await f.getByRole('tab', { name: 'Registrar' }).click();
  await B('Subtarefas de Cortar assinaturas').click();
  await B('Status de Academia antiga: Não iniciada').click(); await f.getByRole('menuitemradio', { name: 'Fazendo' }).click();
  await B('Status de Academia antiga: Fazendo').click(); await f.getByRole('menuitemradio', { name: 'Concluída' }).click();
  await f.getByText('3 de 4 subtarefas').waitFor();
  await B('Mais 0,25 em Beber água').click(); await f.getByText('0,75 de 2 litros', { exact: true }).waitFor();
  await B('Praticar 15 minutos hoje').click(); await f.getByText('10 de 20 dias').waitFor();
  await B('Registrar Guardar').click(); await f.getByLabel('Quanto registrar em reais').fill('150,5'); await p.keyboard.press('Enter');
  await f.getByText('1.950,5 de 3.000 reais', { exact: true }).waitFor(); await B('Desfazer').click(); await f.getByText('1.800 de 3.000 reais').waitFor();
  if (k) { await f.getByRole('group', { name: 'Dias de Beber água' }).or(f.locator('.mn-reg', { hasText: 'Beber água' }).locator('.mn-regua')).first().locator('button').nth(9).click(); await f.getByLabel('Quanto no dia 10').fill('2'); await cabe('dia'); await foto('dia'); await p.keyboard.press('Enter'); assert.equal(await f.getByLabel('Quanto no dia 10').count(), 0); }
  await cabe('registrar'); await foto('registrar');

  // análise: cada toque na agenda muda o gráfico
  await f.getByRole('tab', { name: 'Análise' }).click(); await cabe('análise'); await foto('analise');
  await f.getByText('3 dias agendados passaram sem registro').waitFor();
  const cen = () => f.locator('.mn-cen').getAttribute('d'), semana = (i, d) => B(`${i}: ${d}`, { exact: true });
  await B('Redistribuir').click(); assert.equal(await f.getByText(/passaram sem registro/).count(), 0, 'redistribuir zera o atraso');
  await B('Só os abaixo do ideal').click(); await f.locator('.ag').evaluate((e) => e.scrollIntoView({ block: 'start' })); await cabe('agenda por semana'); await foto('ag_semana');
  await B('Cumprir tudo').click(); const antes = await cen(); await B('Mais ações de agendar Guardar').click(); await f.getByText('Tirar da agenda', { exact: true }).last().click(); assert.notEqual(await cen(), antes, 'o gráfico acompanha');
  await semana('Guardar', 'sex').click(); await f.getByLabel('Quanto por vez em Guardar').waitFor(); assert.equal(await f.getByLabel('Quanto por vez em Guardar').inputValue(), '600'); await foto('ag_600');
  assert.ok(await f.locator('.mn-graf').evaluate((g) => { const a = g.getBoundingClientRect(), m = g.closest('.moldura').getBoundingClientRect(); return a.top >= m.top && a.bottom <= m.bottom; }), 'gráfico à vista enquanto agenda');
  await B('Dias de Guardar, um a um').click(); await cabe('dia a dia'); await foto('ag_dias');
  for (const [nome, re] of [['grade', /em grade/], ['calendario', /no calendário/]]) { await opcao(re); await f.locator('.ag').evaluate((e) => e.scrollIntoView({ block: 'start' })); await cabe(nome); await foto(`ag_${nome}`); }
  await opcao(/por semana/); await B('Agendar', { exact: true }).click(); await f.getByText(/itens agendados até o dia 31/).waitFor(); assert.equal(await B('Descartar').count(), 0);
  await f.getByRole('tab', { name: 'Registrar' }).click(); await cabe('registrar com agenda'); await f.locator('.mn-reg', { hasText: 'Comprar enfeites' }).scrollIntoViewIfNeeded(); await foto('registrar_ag');
  await opcao(/no Progresso/); await f.getByRole('tab', { name: 'Progresso' }).click(); assert.equal(await f.getByRole('tab', { name: 'Registrar' }).count(), 0);

  // mês seguinte: rascunho e decisão
  await f.getByRole('tab', { name: /Mês seguinte/ }).click(); await f.getByRole('heading', { name: 'Rascunho de janeiro' }).waitFor();
  await f.getByLabel('Anotar objetivo para janeiro').fill('Montar um álbum de fotos'); await p.keyboard.press('Enter'); await f.getByLabel('Nome de Montar um álbum de fotos').waitFor(); await cabe('rascunho'); await foto('rascunho');
  await B('Decidir janeiro').click(); await cabe('fechar'); await foto('seg_1');
  await B(/^Levar Correr 10 km/).click(); await f.getByRole('menuitemradio', { name: 'Continuar o que falta' }).click();
  await B('Acertar as metas').click(); await B('Abrir Correr 10 km').click(); await f.getByLabel('Nome de Correr 28 km').waitFor(); await cabe('metas'); await foto('seg_2');
  await B(/^Usar/).first().click(); await B('Agendar a semana').click(); await cabe('semana'); await foto('seg_3');
  await B('Agendar e concluir').click(); await B('Rever').waitFor(); await f.getByRole('heading', { name: 'Janeiro de 2027' }).waitFor(); await foto('decidido');
  await opcao(/^Escuro/);
  await f.getByRole('tab', { name: 'Análise' }).click(); await foto('esc_cenarios');
  await f.getByRole('tab', { name: 'Progresso' }).click(); await B('Abrir Correr 10 km').click(); await foto('esc_progresso');
  if (!k) {
    await p.addStyleTag({ content: '.moldura--celular{width:320px!important}' });
    await opcao(/aba própria/); for (const t of ['Progresso', 'Registrar', 'Análise', /Mês seguinte/]) { await f.getByRole('tab', { name: t }).click(); await p.waitForTimeout(120); await cabe(`320 ${t}`); }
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
