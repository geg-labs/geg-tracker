// Passeio pela Revisão (rodada 3), celular e computador em paralelo. Antes: LOCAL=1 ../build.sh mes e um servidor em :4610.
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
    const n = await f.locator('.moldura').evaluate((m) => { const l = m.getBoundingClientRect(); return [...m.querySelectorAll('.mn *, .tela-nome *, .janela *')].filter((x) => !x.closest('.mn-dica, .mn-balao, .ex-mets, .nm-faixa') && x.getBoundingClientRect().right > l.right + 1).map((x) => String(x.className.baseVal ?? x.className) || x.tagName); });
    assert.deepEqual(n, [], `${s}: nada passa da largura em ${onde}`);
  };
  const opcao = (name) => p.getByRole('radio', { name }).click();
  const ir = (name) => f.locator('.geg-nav, .geg-lateral').getByRole('button', { name }).locator('visible=true').click();
  const sec = (name) => f.getByRole('region', { name });
  const aba = (name) => f.getByRole('tab', { name }), topo = () => f.locator('.tela-lista').evaluate((e) => { for (let x = e; x; x = x.parentElement) x.scrollTop = 0; });
  const ex = sec('Explorar'), linhaEx = (name) => ex.getByRole('list', { name: 'Filtrar' }).getByRole('button', { name });
  const aqui = (nome) => f.getByRole('heading', { name: nome, exact: true, level: 2 }).waitFor(), tabs = ['Geral', 'Objetivos', 'Tarefas', 'Hábitos', 'Áreas'];
  // cada página leva à sua parte, no mês em que se está
  await foto('hab'); await B('Mês anterior').click(); await B('Revisão dos hábitos').click(); await aqui('Revisão'); assert.equal(await aba('Hábitos').getAttribute('aria-selected'), 'true'); await B('Mês: Novembro').waitFor(); await cabe('hábitos'); await foto('habitos');
  await linhaEx(/^Ler/).click(); await linhaEx(/^Treinos/).click(); assert.equal(await linhaEx(/^Ler/).getAttribute('aria-pressed'), 'true'); await ex.getByRole('button', { name: /^Novembro: .*Treinos/ }).waitFor(); await cabe('dois hábitos'); await foto('hab_dois');
  await ex.getByRole('button', { name: 'Semanas' }).click(); await cabe('semanas'); await foto('hab_sem'); await ex.getByRole('button', { name: 'Meses' }).click(); await B('Próximo mês').click();
  await ir('Tarefas'); await aqui('Tarefas'); await foto('tela_tarefas'); await B('Revisão das tarefas').click(); assert.equal(await aba('Tarefas').getAttribute('aria-selected'), 'true'); await ex.getByText('tarefas · até hoje').waitFor(); await cabe('tarefas'); await foto('tarefas');
  for (const m of ['Dias até concluir', 'Horas', 'Prazo cumprido', 'Data alvo cumprida']) { await ex.getByRole('button', { name: m, exact: true }).click(); await cabe(m); }
  await ex.getByRole('button', { name: 'Dias até concluir' }).click(); await linhaEx(/^Casa/).click(); await linhaEx(/^Estudos/).click(); if (k) await ex.locator('.ln-alvos button').nth(3).hover(); await foto('espera'); await linhaEx(/^Todas/).click(); assert.equal(await linhaEx(/^Casa/).getAttribute('aria-pressed'), 'false');
  await ir('Mês'); await cabe('mês'); await foto('mes'); await B('Revisão dos objetivos').click(); assert.equal(await aba('Objetivos').getAttribute('aria-selected'), 'true'); await cabe('trajetórias'); await foto('objetivos');
  await aba('Áreas').click(); await cabe('áreas'); await foto('areas'); await ex.getByRole('button', { name: 'Objetivos' }).click(); assert.equal(await ex.getByRole('button', { name: 'Semanas' }).count(), 0); await cabe('áreas objetivos');
  // geral: títulos e insights levam à parte certa, com a medida e o filtro
  await aba('Geral').click(); await cabe('geral'); await foto('geral'); if (!k) { await sec('Hábitos').scrollIntoViewIfNeeded(); await foto('geral2'); } await sec('Insights').getByRole('button', { name: /demora mais/ }).click(); assert.equal(await ex.getByRole('button', { name: 'Dias até concluir' }).getAttribute('aria-pressed'), 'true'); assert.equal(await ex.locator('.ex-lin [aria-pressed=true]').count(), 1);
  await aba('Geral').click(); await sec('Tempo por área').getByRole('button', { name: 'Tempo por área' }).click(); assert.equal(await aba('Áreas').getAttribute('aria-selected'), 'true'); await aba('Geral').click();
  for (const [o, n] of [[/^Placar dos/, 'placar'], [/^Anel/, 'anel']]) { await opcao(o); await topo(); await cabe(`geral ${n}`); await foto(`geral_${n}`); await aba('Objetivos').click(); await cabe(n); await foto(`obj_${n}`); await aba('Geral').click(); }
  await opcao(/^Trajetórias/); await sec('Tarefas').getByRole('button', { name: 'Novembro: 47' }).click(); await B('Mês: Novembro').waitFor(); await sec('Tarefas').getByText('+3 contra outubro').waitFor(); await topo(); await foto('novembro');
  for (let n = 0; n < 4; n++) await B('Mês anterior').click(); assert.ok(await B('Mês anterior').isDisabled()); for (const a of tabs) { await aba(a).click(); await cabe(`julho ${a}`); }
  for (let n = 0; n < 5; n++) await B('Próximo mês').click();
  // relatório dentro da página
  await opcao(/^Aba Relatório/); await ir('Hábitos'); await aba('Relatório').click(); await ex.waitFor(); await cabe('relatório de hábitos'); await foto('rel_hab'); await ir('Tarefas'); await aba('Relatório').click(); await aqui('Tarefas'); await ex.waitFor(); await cabe('relatório de tarefas'); await foto('rel_tar'); await aba('Lista').click(); await f.getByText('Enviar o relatório do trimestre').first().waitFor(); await foto('rel_lista');
  await ir('Mês'); await aba('Relatório').click(); await sec('Objetivos do mês').waitFor(); await cabe('relatório do mês'); await foto('rel_mes'); await ir('Revisão'); assert.equal(await f.getByRole('tab').count(), 2); await aba('Geral').click(); await sec('Hábitos').getByRole('button', { name: 'Hábitos', exact: true }).click(); await aqui('Hábitos'); await ex.waitFor();
  await opcao(/^Ícone ao/); await cabe('ícone hábitos'); await foto('ico_hab'); await ir('Tarefas'); await cabe('ícone tarefas'); await foto('ico_tar'); await ir('Mês'); await cabe('ícone mês'); await foto('ico_mes');
  await opcao(/^No fim/); await opcao(/^Escuro/); await ir('Revisão'); await aba('Geral').click(); await topo(); await foto('esc_geral'); await aba('Objetivos').click(); await foto('esc_obj'); await aba('Áreas').click(); await foto('esc_areas');
  if (!k) { await p.addStyleTag({ content: '.moldura--celular{width:320px!important}' }); await p.waitForTimeout(150); for (const a of tabs) { await aba(a).click(); await cabe(`320 ${a}`); } await foto('w320'); for (const c of [/^No fim/, /^Aba Rel/, /^Ícone ao/]) { await opcao(c); for (const d of ['Mês', 'Hábitos', 'Tarefas']) { await ir(d); await cabe(`320 ${d} ${c}`); await foto(`w320_${d}_${String(c).slice(2, 5).trim()}`); } } }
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
