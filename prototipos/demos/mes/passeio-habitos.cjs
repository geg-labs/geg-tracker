// Passeio por Hábitos (rodada 1), celular e computador em paralelo. Antes: LOCAL=1 ../build.sh mes e um servidor em :4610.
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
  const lin = (nome) => f.locator('.hb-lin, .hb-bloco').filter({ hasText: nome }).first();
  await f.getByRole('heading', { name: 'Hábitos' }).waitFor();
  await lin('Escrever no diário').getByText('9 dias seguidos').waitFor();
  await foto('linha'); await cabe('linha');
  // hoje num toque, com quantidade e desfazer
  await B('Escrever no diário hoje').click(); await lin('Escrever no diário').getByText('10 dias seguidos').waitFor(); await lin('Escrever no diário').getByText('14 de 31').waitFor();
  await B('Mais 0,25 em Beber água').click(); await lin('Beber água').getByText('0,75 de 2 litros').waitFor(); await B('Desfazer').click(); await lin('Beber água').getByText('0,5 de 2 litros').waitFor();
  await B('Mais ações de Cozinhar em casa').click(); await f.getByRole('menuitem', { name: 'Pular hoje' }).click(); await lin('Cozinhar em casa').getByText('pulado hoje').waitFor();
  // abrir: calendário, sim ou não gira; quantidade abre o dia
  await B('Abrir Escrever no diário').click(); const cal = f.locator('.hb-dentro .mn-cal');
  await cal.getByRole('button', { name: '5', exact: true }).click(); await lin('Escrever no diário').getByText('15 de 31').waitFor();
  await cal.getByRole('button', { name: '5', exact: true }).click(); await cal.getByRole('button', { name: '5, pulado' }).waitFor(); await lin('Escrever no diário').getByText('14 de 31').waitFor();
  await cabe('aberto'); await foto('aberto');
  await B('Abrir Ler').click(); await cal.getByRole('button', { name: '12', exact: true }).click(); await f.getByLabel('Quanto no dia 12').fill('22'); await f.locator('.hb-lin', { hasText: 'Ler' }).getByText('10 de 20').first().waitFor(); await cabe('dia'); await foto('dia');
  // outro mês é só leitura
  await B('Mês anterior').click(); await f.getByText('Novembro', { exact: true }).waitFor(); assert.equal(await B('Escrever no diário hoje').count(), 0); await cabe('novembro'); await foto('novembro'); await B('Próximo mês').click();
  // calendário por hábito
  await opcao(/^Hábitos em cal/); await cabe('calendário'); await foto('calendario');
  if (!k) { await B('Abrir Treinos').click(); await foto('folha'); await p.keyboard.press('Escape'); }
  await opcao(/^Hábitos em lin/);
  // editar e criar
  await B('Editar', { exact: true }).click(); await f.getByLabel('Meta de Escrever no diário').fill('25'); await B('Objetivo de Ler: nenhum').click(); await foto('objetivo'); await f.locator('.painel, .folha').getByText('Desenvolver conversação em inglês').click(); await B(/^Objetivo de Ler: Desenvolver/).waitFor();
  await B('Hábito', { exact: true }).click(); await f.getByLabel('Nome do hábito').fill('Alongar'); await cabe('criar'); await foto('criar'); await B('Criar', { exact: true }).click(); await f.getByLabel('Nome de Alongar').waitFor(); await B('Fechar', { exact: true }).click(); await cabe('editar'); await foto('editar');
  await B('Pronto').click(); await lin('Escrever no diário').getByText('14 de 25').waitFor();
  // um dia com quantidade pede o valor
  if (k) { await lin('Beber água').locator('.mn-regua button').nth(9).click(); await f.getByLabel('Quanto no dia 10').waitFor(); await cabe('dia'); await foto('dia'); await p.keyboard.press('Escape'); }
  // o Mês vê a mesma coisa
  await opcao(/aba própria/);
  await f.locator('.geg-nav, .geg-lateral').getByRole('button', { name: 'Mês' }).locator('visible=true').click(); await f.getByRole('tab', { name: 'Registrar' }).click(); await f.locator('.mn-reg', { hasText: 'Ler' }).getByText('10 de 20 dias').waitFor();
  await f.locator('.geg-nav, .geg-lateral').getByRole('button', { name: 'Hábitos' }).locator('visible=true').click();
  await opcao(/^Escuro/); await B('Abrir Escrever no diário').click(); await foto('esc_aberto');
  if (!k) { await p.addStyleTag({ content: '.moldura--celular{width:320px!important}' }); await p.waitForTimeout(150); await cabe('320 linha'); await foto('w320'); await B('Editar', { exact: true }).click(); await cabe('320 editar'); }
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
