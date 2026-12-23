// Passeio pela Revisão (rodada 1), celular e computador em paralelo. Antes: LOCAL=1 ../build.sh mes e um servidor em :4610.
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
  const ir = (name) => f.locator('.geg-nav, .geg-lateral').getByRole('button', { name }).locator('visible=true').click();
  const sec = (name) => f.getByRole('region', { name });
  // chega de Hábitos com o hábito aberto
  await B('Escrever no diário hoje').click(); await B('Mais ações de Escrever no diário').click(); await f.getByRole('menuitem', { name: 'Ver evolução' }).click();
  await f.getByRole('heading', { name: 'Revisão' }).waitFor(); await sec('Hábitos').getByRole('button', { name: 'Novembro: 90%' }).waitFor(); await cabe('evolução'); await foto('evolucao');
  await sec('Hábitos').getByRole('button', { name: /^Escrever no diário/ }).click(); await f.locator('.tela-lista').evaluate((e) => e.scrollTo(0, 0)); await cabe('painel'); await foto('painel');
  // tocar na coluna leva ao mês, que se compara com o anterior
  await sec('Objetivos').getByRole('button', { name: 'Novembro: 80%' }).click(); await sec('Objetivos').getByText('3 de 5').waitFor(); await sec('Tarefas').getByText('+3 em relação a outubro').waitFor(); await cabe('novembro'); await foto('novembro');
  if (!k) { await sec('Tempo por área').scrollIntoViewIfNeeded(); await foto('fundo'); }
  for (let n = 0; n < 4; n++) await B('Mês anterior').click(); assert.ok(await B('Mês anterior').isDisabled()); await cabe('julho'); await foto('julho');
  for (let n = 0; n < 5; n++) await B('Próximo mês').click();
  await opcao(/^Revisão em rel/); await cabe('relatório'); await foto('relatorio');
  await opcao(/^Escuro/); await foto('esc_relatorio'); await opcao(/^Revisão em pai/); await foto('esc_painel');
  if (!k) { await p.addStyleTag({ content: '.moldura--celular{width:320px!important}' }); await p.waitForTimeout(150); await cabe('320'); await foto('w320'); }
  await ir('Hábitos'); await f.getByText('10 dias seguidos').waitFor();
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
