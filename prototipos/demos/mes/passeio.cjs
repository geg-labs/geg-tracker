// Passeio pelo Mês (rodada 4), celular e computador em paralelo. Antes: LOCAL=1 ../build.sh mes e um servidor em :4610.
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
    const n = await f.locator('.moldura').evaluate((m) => { const l = m.getBoundingClientRect(); return [...m.querySelectorAll('.mn *, .janela *')].filter((x) => !x.closest('.mn-dica') && x.getBoundingClientRect().right > l.right + 1).map((x) => x.className || x.tagName); });
    assert.deepEqual(n, [], `${s}: nada passa da largura em ${onde}`);
  };
  const opcao = (name) => p.getByRole('radio', { name }).click();
  await B('Abrir Correr 10 km').click();
  await cabe('progresso');
  if (k) await f.locator('.mn-ln .mn-tr').nth(1).hover();
  await foto('progresso');

  // tarefa com progresso, quatro formas
  await B('Tarefa', { exact: true }).click();
  await opcao(/^A Bot/); await f.getByLabel('Título da tarefa').fill('Estudar para a prova');
  await B('Progresso: vazio').click(); await B('páginas', { exact: true }).click(); await foto('med_a');
  await p.keyboard.press('Escape');
  await B('Fechar', { exact: true }).click();
  for (const [n, r] of [['b', /^B Frase/], ['c', /^C Pr/]]) {
    await opcao(r); await B('Tarefa', { exact: true }).click(); await f.getByLabel('Título da tarefa').fill('Correr na praia');
    await B('Progresso: vazio').click(); await cabe(`medida ${n}`); await foto(`med_${n}`); await B('Fechar', { exact: true }).click();
  }
  await opcao(/^D Dig/); await B('Tarefa', { exact: true }).click();
  await f.getByLabel('Título da tarefa').fill('Ler 300 páginas');
  await B('Progresso: 300 páginas').waitFor(); await cabe('medida d'); await foto('med_d');
  await B('Criar', { exact: true }).click(); await B('Fechar', { exact: true }).click();
  await f.getByText('0 de 300 páginas').first().waitFor();
  // hábito com quantidade
  await B('Hábito', { exact: true }).click(); await f.getByLabel('Nome do hábito').fill('Alongar');
  await B('Com quantidade: vazio').click(); await B('minutos', { exact: true }).click(); await p.keyboard.press('Escape');
  await cabe('hábito'); await foto('habito'); await B('Criar', { exact: true }).click(); await B('Fechar', { exact: true }).click();

  // seis formas de criar objetivo
  const fecha = async () => p.keyboard.press('Escape');
  await opcao(/^1 Na/); await B('Novo objetivo').click(); await f.getByLabel('Nome do objetivo').fill('Aprender a nadar'); await cabe('obj 1'); await foto('obj_1'); await fecha();
  await opcao(/^2 Jan/); await B('Novo objetivo').click(); await f.getByLabel('Nome do objetivo').fill('Aprender a nadar'); await B('Tarefa', { exact: true }).last().click();
  await f.getByLabel('Título da tarefa').last().fill('Fazer 8 aulas'); await p.keyboard.press('Enter'); await cabe('obj 2'); await foto('obj_2');
  await B('Criar objetivo').click(); await f.getByLabel('Nome de Aprender a nadar').waitFor(); await f.getByLabel('Nome de Fazer 8 aulas').waitFor();
  await opcao(/^3 Pas/); await B('Novo objetivo').click(); await f.getByLabel('Nome do objetivo').fill('Viajar em julho'); await foto('obj_3'); await p.keyboard.press('Enter');
  await f.getByRole('heading', { name: 'Por que isso importa?' }).waitFor(); await B('Continuar', { exact: true }).last().click(); await B('Pessoas', { exact: true }).click(); await cabe('obj 3'); await foto('obj_3b'); await fecha();
  await opcao(/^4 P/); await B('Novo objetivo').click(); await f.getByLabel('Nome do objetivo').fill('Viajar em julho'); await cabe('obj 4'); await foto('obj_4'); await B('Dezembro', { exact: true }).click(); await f.getByLabel('Nome de Viajar em julho').waitFor();
  await opcao(/^5 M/); await B('Novo objetivo').click(); await foto('obj_5'); await B(/Juntar dinheiro/).click(); await f.getByText('Guardar', { exact: true }).last().waitFor(); await fecha();
  await opcao(/^6 E/); await B('Novo objetivo').click(); await f.getByLabel('Escreva o objetivo').fill('Correr 10 km sem parar\nTreinar 3 vezes por semana\nCorrer 60 km\nComprar um tênis'); await f.getByText('7 dias no mês').waitFor(); await f.getByText('60 km', { exact: true }).waitFor(); await cabe('obj 6'); await foto('obj_6'); await fecha();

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

  // análise
  await f.getByRole('tab', { name: 'Análise' }).click(); await cabe('análise'); await foto('cenarios');
  await f.locator('.mn-cron > div').evaluate((e) => e.scrollIntoView({ block: 'end' })); await foto('cronograma');
  await f.locator('.mn-prontos').scrollIntoViewIfNeeded();
  await B('Cenário de Correr 10 km: Cumprir até o fim').click(); await f.getByRole('menuitemradio', { name: 'Deixar parado' }).click(); await B('Cenário de Correr 10 km: Deixar parado').waitFor();
  await B('Cumprir tudo').click(); await B('Previsão de Correr 10 km').click(); await foto('cenario_um');
  await opcao(/^Só prev/); await foto('previsao');

  // editar e mês seguinte
  await f.getByRole('tab', { name: 'Progresso' }).click(); await B('Editar', { exact: true }).click();
  await B('Abrir Desenvolver conversação em inglês').click(); await f.getByLabel('Meta de Aulas com professor').fill('8'); await f.getByText('era 10').waitFor(); await cabe('editar'); await foto('editar'); await B('Pronto').click();
  await f.getByRole('tab', { name: /Mês seguinte/ }).click(); await f.getByRole('heading', { name: 'Janeiro de 2027' }).waitFor(); await B('Continuar Correr 10 km em janeiro').click(); await B('Abrir Conversação em inglês: nível 2').click(); await cabe('seguinte'); await foto('seguinte');
  await opcao(/^Escuro/); await opcao(/^Com cen/);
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
