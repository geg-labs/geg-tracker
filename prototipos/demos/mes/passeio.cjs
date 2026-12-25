// Passeio pelo Mês (rodada 11), celular e computador em paralelo. Antes: LOCAL=1 ../build.sh mes e um servidor em :4610.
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
    const n = await f.locator('.moldura').evaluate((m) => { const l = m.getBoundingClientRect(); return [...m.querySelectorAll('.mn *, .janela *')].filter((x) => !x.closest('.mn-dica, .login-botao-fundo') && x.getBoundingClientRect().right > l.right + 1).map((x) => String(x.className.baseVal ?? x.className) || x.tagName); });
    assert.deepEqual(n, [], `${s}: nada passa da largura em ${onde}`);
  };
  const naPagina = async (item) => { await B('Mais ações da página').click(); await f.getByRole('menuitem', { name: item }).click(); };
  const editar = () => (k ? B('Editar', { exact: true }).click() : naPagina('Editar')), revisar = (de) => (k ? B(`Revisão ${de}`).click() : naPagina('Ver na Revisão'));
  const opcao = (name) => p.getByRole('radio', { name }).click();
  await f.locator('.geg-nav, .geg-lateral').getByRole('button', { name: 'Objetivos' }).locator('visible=true').click();
  await B('Abrir Correr 10 km').click();
  await cabe('progresso');
  if (k) await f.locator('.mn-ln .mn-tr').nth(1).hover();
  await foto('progresso');
  // cada linha do objetivo aberto fica numa altura só: nome, régua ou barra e conta
  const linhas = await f.locator('.mn-reg:not(.da-ano)').evaluateAll((xs) => xs.map((x) => { const c = x.querySelector('.mn-conta').getBoundingClientRect(), t = x.querySelector('.mn-tit').getBoundingClientRect(), r = x.children[3].getBoundingClientRect(); return { junto: c.top < t.bottom + 12 && c.left > t.left, larga: r.width }; }));
  assert.ok(linhas.length === 3 && linhas.every((x) => x.junto && x.larga > 150), `${s}: linhas inteiras ${JSON.stringify(linhas)}`);
  // registrar no objetivo aberto: o dia de um hábito e a situação igual à barra
  await B('Abrir todos').click(); const hoje = B('Treinos hoje'); await hoje.click(); await f.getByText('5 de 12 dias').waitFor(); assert.equal(await hoje.getAttribute('title'), 'Desmarcar hoje'); await foto('marcado'); await hoje.click(); await f.getByText('4 de 12 dias').waitFor();
  await foto('abertos'); await B('Fechar todos').click();
  assert.equal(await f.getByText(/[Ss]em ritmo/).count(), 0);
  await B(/^Abaixo( do ideal)? \d/).click(); for (const r of await f.locator('.mn-ln [aria-label*="%"]').evaluateAll((xs) => xs.map((x) => x.getAttribute('aria-label')))) assert.match(r, /abaixo do ideal/); await B(/^Abaixo( do ideal)? \d/).click();

  assert.equal(await f.getByRole('button', { name: /^(Tarefa|Hábito|Novo objetivo)$/ }).count(), 0, 'Progresso é só leitura');
  await editar();
  await B('Abrir Correr 10 km').click();
  await B('Objetivo de 2026: Correr 400 km').click(); await cabe('escolher do ano'); await foto('do_ano'); await f.locator('.painel, .folha').getByText('Nenhum', { exact: true }).click(); await B('Objetivo de 2026: nenhum').click(); await f.locator('.painel, .folha').getByText('Correr 400 km').click(); await B('Objetivo de 2026: Correr 400 km').waitFor();
  // tarefa com progresso, três aparências
  await B('Tarefa', { exact: true }).last().click();
  await f.getByLabel('Título da tarefa').fill('Correr na praia'); await f.getByRole('radio', { name: 'Com progresso' }).click();
  assert.ok(await B('Criar', { exact: true }).isDisabled(), 'sem número não cria');
  await f.getByLabel('Meta', { exact: true }).fill('12'); await cabe('medida a'); await foto('med_a');
  await B('Unidade: km').click(); await foto('unidade'); await p.keyboard.press('Escape');
  await B('Criar', { exact: true }).click(); await f.getByLabel('Nome de Correr na praia').waitFor();
  await f.getByLabel('Título da tarefa').fill('Ler 300 páginas'); await B('Unidade: páginas').waitFor(); await B('Fechar', { exact: true }).click();
  await B('Hábito', { exact: true }).last().click(); await f.getByLabel('Nome do hábito').fill('Alongar'); await f.getByRole('radio', { name: 'Meta por dia' }).click(); await f.getByLabel('Meta do dia').fill('15');
  await cabe('hábito'); await foto('habito'); await B('Criar', { exact: true }).click(); await B('Fechar', { exact: true }).click();
  // objetivo, na janela
  await B('Novo objetivo').click(); await f.getByLabel('Nome do objetivo').fill('Aprender a nadar'); await B('Tarefa', { exact: true }).last().click();
  await f.getByLabel('Título da tarefa').last().fill('Fazer 8 aulas'); await p.keyboard.press('Enter'); await cabe('objetivo'); await foto('objetivo');
  await B('Criar objetivo').click(); await f.getByLabel('Nome de Aprender a nadar').waitFor(); await f.getByLabel('Nome de Fazer 8 aulas').waitFor(); await foto('editar');
  await B('Pronto').click();

  // registrar no objetivo
  await B('Abrir todos').click(); await B('Subtarefas de Cortar assinaturas').click();
  const duplo = async (n) => { await B(n).click(); await B(n).click(); };
  await duplo('Status de Academia antiga: Não iniciada'); await f.locator('.mn-conta', { hasText: '3 de 4 subtarefas' }).waitFor(); assert.equal(await f.getByRole('menu').count(), 0);
  await B('Status de Seguro do celular velho: Não iniciada').click(); await f.getByRole('menuitemradio', { name: 'Fazendo' }).click(); await B('Status de Seguro do celular velho: Fazendo').waitFor();
  await B('Mais 0,25 em Beber água').click(); await f.locator('.mn-conta', { hasText: '0,75 de 2 litros' }).waitFor();
  await B('Registrar Guardar').click(); await f.getByLabel('Quanto registrar em reais').fill('150,5'); await p.keyboard.press('Enter');
  await f.locator('.mn-conta', { hasText: '1.950,5 de 3.000 reais' }).waitFor(); await B('Desfazer').click(); await f.locator('.mn-conta', { hasText: '1.800 de 3.000 reais' }).waitFor();
  await f.getByText('faltou dia 11 e 15').waitFor(); await cabe('registrar'); await foto('registrar'); await B('Fechar todos').click();

  // análise: cada toque na grade muda o gráfico
  await f.getByRole('tab', { name: 'Análise' }).click(); await cabe('análise'); await foto('analise');
  const cen = () => f.locator('.mn-cen').getAttribute('d'), dias = (i) => f.getByRole('group', { name: `Dias de ${i}` }), sugerir = async (n) => { await B('Sugerir dias').click(); await foto('sugerir'); await f.locator('.painel, .folha').getByText(n, { exact: true }).click(); };
  await f.getByText('Faltaram 3 dias').waitFor(); await B('Remarcar').click(); assert.equal(await f.getByText(/^Falta(ram|u)/).count(), 0); assert.equal(await dias('Treinos').locator('[aria-pressed=true]').count(), 8);
  await sugerir('Para todos'); const antes = await cen(); await B('Preencher Guardar').click(); await f.getByRole('button', { name: 'Tirar da agenda' }).click(); assert.notEqual(await cen(), antes, 'o gráfico acompanha');
  const g = dias('Guardar').locator('button'); await g.nth(1).click(); await f.getByLabel(/^Quanto em/).waitFor(); assert.equal(await f.getByLabel(/^Quanto em/).inputValue(), '1200'); await cabe('valor do dia'); await foto('ag_valor'); await p.keyboard.press('Enter'); assert.equal(await f.getByLabel(/^Quanto em/).count(), 0);
  // o que se conta nunca passa do que falta
  await B('Preencher Aulas com professor').click(); assert.equal(await f.getByRole('button', { name: /^Todo dia/ }).count(), 0); await cabe('preencher'); await foto('ag_menu'); await f.getByRole('button', { name: /^Dias úteis/ }).click(); await f.getByText('4 de 4 aulas').waitFor();
  await g.nth(8).click(); assert.equal(await f.getByLabel(/^Quanto em/).inputValue(), '600'); await p.keyboard.press('Enter'); await f.getByText('1.200 de 1.200 reais').waitFor();
  await dias('Jantar sem celular').scrollIntoViewIfNeeded(); if (k) await dias('Jantar sem celular').locator('button').nth(6).hover(); await cabe('grade'); await foto('ag_grade');
  await f.getByRole('img', { name: /^ter, 22: / }).scrollIntoViewIfNeeded(); await f.getByRole('img', { name: /^ter, 22: / }).focus(); await cabe('itens por dia'); await foto('ag_carga');
  assert.ok(await f.locator('.mn-fixo').evaluate((x) => { const a = x.getBoundingClientRect(), m = x.closest('.moldura').getBoundingClientRect(); return document.elementFromPoint(a.left + 40, a.top - 6)?.closest('.ag-grade, .mn-prontos') == null && a.top >= m.top - 2 && a.bottom <= m.bottom; }), 'gráfico e datas à vista');
  await f.getByRole('button', { name: 'Correr 10 km', exact: true }).click(); await foto('ag_foco'); await B('Ver todos').click();
  await B('Salvar agenda').click(); await f.getByText(/itens agendados até o dia 31/).waitFor(); assert.equal(await B('Descartar').count(), 0);

  // mês seguinte: rascunho e decisão
  // rascunho: quatro jeitos, e nada muda de lugar ao trocar de aba ou de versão
  const lugar = () => f.locator('.mn-titulo h2, .ab-lin, .ab-lin .geg-abas, .ab-fim > :last-child, .ex-per').evaluateAll((xs) => xs.map((x) => { const r = x.getBoundingClientRect(), m = x.closest('.moldura').getBoundingClientRect(); return [r.left - m.left, r.top - m.top, r.height].map(Math.round); }));
  await f.getByRole('tab', { name: 'Progresso' }).click(); const antesR = await lugar();
  await f.getByRole('tab', { name: /Mês seguinte/ }).click(); await f.locator('.nm-cheio').getByText(/^Janeiro/).waitFor(); await f.getByText('rascunho', { exact: true }).waitFor();
  
  await f.getByLabel('Anotar objetivo para janeiro').fill('Montar um álbum de fotos'); await p.keyboard.press('Enter'); await f.getByLabel('Nome de Montar um álbum de fotos').waitFor(); await cabe('rascunho'); await foto('rascunho');
  await B(/^Decidir/).click(); await cabe('como foi'); const foi = f.getByRole('group', { name: 'Como foi Carreira' }).getByRole('button', { name: 'Bem' }); await foi.click(); assert.equal(await foi.getAttribute('aria-pressed'), 'true'); await foto('foi');
  await B('Trazer de dezembro').click(); await cabe('fechar'); await foto('seg_1');
  await B(/^Levar Correr 10 km/).click(); await f.getByRole('menuitemradio', { name: 'Continuar o que falta' }).click();
  await B('Acertar as metas').click(); await B('Abrir Correr 10 km').click(); await f.getByLabel('Nome de Correr 28 km').waitFor(); await cabe('metas'); await foto('seg_2'); await f.getByLabel('Nome de Correr 28 km').focus(); await foto('campo');
  await B(/^Usar/).first().click(); await B('Agendar a semana').click(); await cabe('semana'); await foto('seg_3');
  await B('Agendar e concluir').click(); await B('Rever janeiro').waitFor(); assert.equal(await f.getByText('rascunho', { exact: true }).count(), 0); await foto('decidido');
  await f.getByRole('tab', { name: 'Progresso' }).click(); await B('Abrir todos').click(); await cabe('ano ao lado do nome'); await foto('da_icone');
  await B('Objetivo de 2026: Guardar 12 mil reais').click(); await f.getByText('10.400 de 12.000 reais').waitFor(); await cabe('ficha do ano'); await foto('da_ficha'); await p.keyboard.press('Escape');
  await B('Fechar todos').click();
  await opcao(/^Escuro/);
  await f.getByRole('tab', { name: 'Análise' }).click(); await foto('esc_cenarios'); await B('Preencher Treinos').click(); await foto('esc_menu'); await p.keyboard.press('Escape');
  await f.getByRole('tab', { name: 'Progresso' }).click(); await B('Abrir Correr 10 km').click(); await foto('esc_progresso');
  if (!k) {
    await p.addStyleTag({ content: '.moldura--celular{width:320px!important}' });
    for (const t of ['Progresso', 'Análise', /Mês seguinte/]) { await f.getByRole('tab', { name: t }).click(); await p.waitForTimeout(120); await cabe(`320 ${t}`); }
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
