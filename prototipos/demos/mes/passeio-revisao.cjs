// Passeio pela Revisão (rodada 2), celular e computador em paralelo. Antes: LOCAL=1 ../build.sh mes e um servidor em :4610.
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
  const aba = (name) => f.getByRole('tab', { name }), topo = () => f.locator('.tela-lista').evaluate((e) => { for (let x = e; x; x = x.parentElement) x.scrollTop = 0; });
  // o que se marca em Hábitos aparece aqui; o atalho chega na aba e no mês
  await B('Escrever no diário hoje').click(); await foto('hab'); await B('Mês anterior').click(); await B('Revisão dos hábitos').click(); await f.getByRole('heading', { name: 'Revisão' }).waitFor(); assert.equal(await aba('Hábitos').getAttribute('aria-selected'), 'true'); await f.getByText('Novembro', { exact: true }).waitFor();
  const cada = sec('Cada hábito'); await cabe('hábitos'); await foto('habitos'); await cada.getByRole('button', { name: /^Escrever no diário/ }).click(); await cada.getByRole('button', { name: 'Novembro: 90%' }).waitFor(); await cabe('evolução'); await foto('evolucao'); await cada.getByRole('button', { name: /^Escrever no diário/ }).click();
  await B('Mês atual').click(); await f.getByText('Dezembro', { exact: true }).waitFor(); await topo(); await foto('hab_dez');
  // Tarefas e Mês levam à parte deles
  await ir('Tarefas'); await f.getByRole('heading', { name: 'Tarefas', exact: true }).waitFor(); await foto('tela_tarefas'); await B('Revisão das tarefas').click(); assert.equal(await aba('Tarefas').getAttribute('aria-selected'), 'true'); await sec('Tarefas por dia da semana').waitFor(); await cabe('tarefas'); await foto('tarefas'); if (!k) { await sec('Tempo por área').scrollIntoViewIfNeeded(); await foto('tarefas2'); }
  await ir('Mês'); await cabe('mês'); await foto('mes'); await B('Revisão dos objetivos').click(); assert.equal(await aba('Objetivos').getAttribute('aria-selected'), 'true'); await cabe('objetivos'); await foto('objetivos');
  // geral: cada título leva à aba; tocar na coluna leva ao mês, que se compara com o anterior
  await aba('Geral').click(); await cabe('geral'); await foto('geral'); await sec('Hábitos').getByRole('button', { name: 'Hábitos', exact: true }).click(); await sec('Cada hábito').waitFor(); await aba('Geral').click();
  await sec('Objetivos').getByRole('button', { name: 'Novembro: 80%' }).click(); await sec('Objetivos').getByText('3 de 5').waitFor(); await sec('Tarefas').getByText('+3 em relação a outubro').waitFor(); await cabe('novembro'); await foto('novembro'); await aba('Objetivos').click(); await cabe('objetivos de novembro'); await foto('obj_nov');
  for (let n = 0; n < 4; n++) await B('Mês anterior').click(); assert.ok(await B('Mês anterior').isDisabled()); for (const a of ['Geral', 'Hábitos', 'Tarefas', 'Objetivos']) { await aba(a).click(); await cabe(`julho ${a}`); }
  await B('Mês atual').click(); await opcao(/^Escuro/); await aba('Tarefas').click(); await foto('esc_tarefas');
  if (!k) { await p.addStyleTag({ content: '.moldura--celular{width:320px!important}' }); await p.waitForTimeout(150); for (const a of ['Geral', 'Hábitos', 'Tarefas', 'Objetivos']) { await aba(a).click(); await cabe(`320 ${a}`); } await B('Mês anterior').click(); await cabe('320 mês atual'); await foto('w320'); await ir('Mês'); await cabe('320 mês'); await ir('Hábitos'); await cabe('320 hábitos'); await B('Mês anterior').click(); await cabe('320 hábitos de novembro'); await foto('w320_hab'); await B('Mês atual').click(); }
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
