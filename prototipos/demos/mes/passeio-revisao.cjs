// Passeio pela Revisão (rodada 5), celular e computador em paralelo. Antes: LOCAL=1 ../build.sh mes e um servidor em :4610.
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
  const naPagina = async (item) => { await B('Mais ações da página').click(); await f.getByRole('menuitem', { name: item }).click(); };
  const editar = () => (k ? B('Editar', { exact: true }).click() : naPagina('Editar')), revisar = (de) => (k ? B(`Revisão ${de}`).click() : naPagina('Ver na Revisão'));
  const opcao = (name) => p.getByRole('radio', { name }).click();
  const ir = (name) => f.locator('.geg-nav, .geg-lateral').getByRole('button', { name }).locator('visible=true').click();
  const sec = (name) => f.getByRole('region', { name });
  const aba = (name) => f.getByRole('tab', { name }), topo = () => f.locator('.tela-lista').evaluate((e) => { for (let x = e; x; x = x.parentElement) x.scrollTop = 0; });
  const ex = sec('Explorar'), linhaEx = (name) => ex.getByRole('list', { name: 'Filtrar' }).getByRole('button', { name });
  const aqui = (nome) => f.getByRole('heading', { name: nome, exact: true, level: 2 }).waitFor(), tabs = ['Geral', 'Objetivos', 'Tarefas', 'Hábitos', 'Áreas'];
  const mesE = (n) => f.locator('.nm-cheio').getByText(n).waitFor();
  await ir('Hábitos');
  // cada página leva à sua parte, no mês em que se está
  await foto('hab'); await B('Mês anterior').click(); await revisar('dos hábitos'); await aqui('Revisão'); assert.equal(await aba('Hábitos').getAttribute('aria-selected'), 'true'); await mesE('Novembro'); await cabe('hábitos'); await foto('habitos');
  await linhaEx(/^Ler/).click(); await linhaEx(/^Treinos/).click(); assert.equal(await linhaEx(/^Ler/).getAttribute('aria-pressed'), 'true'); await ex.getByRole('button', { name: /^Novembro: .*Treinos/ }).waitFor(); await cabe('dois hábitos'); await foto('hab_dois');
  await ex.getByRole('button', { name: 'Semanas' }).click(); await cabe('semanas'); await foto('hab_sem'); await ex.getByRole('button', { name: 'Meses' }).click(); await B('Próximo mês').click();
  await ir('Tarefas'); await aqui('Tarefas'); await foto('tela_tarefas'); await B('Revisão das tarefas').click(); assert.equal(await aba('Tarefas').getAttribute('aria-selected'), 'true'); await ex.getByText('tarefas · até hoje').waitFor(); await cabe('tarefas'); await foto('tarefas');
  for (const m of ['Dias até concluir', 'Horas', 'Prazo cumprido', 'Data alvo cumprida']) { await ex.getByRole('button', { name: m, exact: true }).click(); await cabe(m); }
  await ex.getByRole('button', { name: 'Dias até concluir' }).click(); await linhaEx(/^Casa/).click(); await linhaEx(/^Estudos/).click(); if (k) await ex.locator('.ln-alvos button').nth(3).hover(); await foto('espera'); await linhaEx(/^Todas/).click(); assert.equal(await linhaEx(/^Casa/).getAttribute('aria-pressed'), 'false');
  await ir('Objetivos'); await cabe('mês'); await foto('mes'); await revisar('dos objetivos'); assert.equal(await aba('Objetivos').getAttribute('aria-selected'), 'true'); await cabe('trajetórias'); await foto('objetivos');
  await aba('Áreas').click(); await cabe('áreas'); await foto('areas');
  { const im = sec('O que mudou com os objetivos'), abre = im.getByRole('button', { name: /^Carreira:/ }); await im.scrollIntoViewIfNeeded(); await cabe('impacto'); await foto('im');
    assert.match(await abre.getAttribute('aria-label'), /com objetivo .+, sem /); await abre.click(); await im.getByText('3 de 6').waitFor(); await im.getByText('0 de 5').waitFor(); await cabe('impacto aberto'); await foto('im_ab');
    // a resposta dada ao fechar dezembro entra na conta de Carreira
    await ir('Objetivos'); await f.getByRole('tab', { name: /Mês seguinte/ }).click(); await B('Decidir janeiro').click(); await f.getByRole('group', { name: 'Como foi Carreira' }).getByRole('button', { name: 'Bem' }).click(); await B('Voltar ao rascunho').click(); await f.getByRole('tab', { name: 'Progresso' }).click();
    await ir('Revisão'); await abre.click(); assert.equal(await im.getByText(/^(4 de 7|1 de 6)$/).count(), 1); await abre.click(); await topo(); } await ex.getByRole('button', { name: 'Objetivos' }).click(); assert.equal(await ex.getByRole('button', { name: 'Semanas' }).count(), 0); await cabe('áreas objetivos');
  // geral: títulos e insights levam à parte certa, com a medida e o filtro
  await aba('Geral').click(); await cabe('geral'); await foto('geral'); if (!k) { await sec('Hábitos').scrollIntoViewIfNeeded(); await foto('geral2'); } await (await sec('Insights').getByRole('button', { name: /^Mais \d/ }).click(), await foto('insights'), sec('Insights').getByRole('button', { name: /ficar paradas/ }).click()); assert.equal(await ex.getByRole('button', { name: 'Dias até concluir' }).getAttribute('aria-pressed'), 'true'); assert.equal(await ex.locator('.ex-lin [aria-pressed=true]').count(), 1);
  await aba('Geral').click(); await sec('Tempo por área').getByRole('button', { name: 'Tempo por área' }).click(); assert.equal(await aba('Áreas').getAttribute('aria-selected'), 'true'); await aba('Geral').click();
  await sec('Insights').getByRole('button', { name: /Ainda dá para/ }).click(); await aqui('Hábitos'); await ir('Revisão');
  await sec('Tarefas').getByRole('button', { name: 'Novembro: 47' }).click(); await mesE('Novembro'); await sec('Tarefas').getByText('+3 contra outubro').waitFor(); await topo(); await foto('novembro');
  for (let n = 0; n < 4; n++) await B('Mês anterior').click(); assert.ok(await B('Mês anterior').isDisabled()); for (const a of tabs) { await aba(a).click(); await cabe(`julho ${a}`); }
  for (let n = 0; n < 5; n++) await B('Próximo mês').click();
  // as seis formas de trocar entre mês e ano: ida e volta nas duas telas
  for (const L of 'ABCDEFA') {
    await opcao(new RegExp(`^${L} · `));
    for (const d of ['Objetivos', 'Revisão']) {
      const ts = d === 'Objetivos' ? ['Mensais', 'Anuais'] : ['Mensal', 'Anual']; await ir(d); await topo(); await cabe(`${L} ${d}`); await foto(`t${L}_${d}`);
      if (L === 'D') { await B(/Escolher o período$/).click(); await foto(`tD_${d}_abre`); await f.locator('.tp-quando').getByText(ts[1]).click(); await foto(`tD_${d}_anos`); await f.locator('.tp-grade').getByText('2026').click(); }
      else if (L === 'F') await B('Ver 2026 inteiro').click(); else if (L === 'C') await B(/\. Ver anua/).click(); else if (L === 'E') await B(/Trocar para Anua/).click(); else await B(ts[1], { exact: true }).click();
      await cabe(`${L} ${d} ano`); await foto(`t${L}_${d}_ano`);
      if (L === 'D') { await B(/Escolher o período$/).click(); await f.locator('.tp-quando').getByText(ts[0]).click(); await f.locator('.tp-grade').getByText('dez').click(); }
      else if (L === 'F') await B('Dezembro', { exact: true }).click(); else if (L === 'C') await B(/\. Ver mensa/).click(); else if (L === 'E') await B(/Trocar para Mensa/).click(); else await B(ts[0], { exact: true }).click();
      if (L !== 'F') await f.locator('.nm-cheio').getByText('Dezembro').waitFor({ state: 'attached' }); else assert.equal(await B('Dezembro', { exact: true }).getAttribute('aria-pressed'), 'true');
    }
  }
  // comparar anos: a tela toda, mês a mês
  await B('Anual', { exact: true }).click(); await aba('Geral').click(); await topo(); await cabe('anual geral'); await foto('anual_geral'); await sec('Tarefas concluídas').getByRole('button', { name: /^2025: / }).click(); await f.locator('.nm-cheio').getByText('2025', { exact: true }).waitFor(); await sec('Tarefas concluídas').getByText(/contra 2024/).waitFor();
  await B('Próximo ano').click(); for (const a of tabs.slice(1)) { await aba(a).click(); await ex.getByRole('group', { name: /mês a mês, em cada ano/ }).waitFor(); await cabe(`anual ${a}`); await topo(); await foto(`anual_${a}`); }
  await linhaEx(/^Casa/).click(); await cabe('anual Casa'); await foto('anual_casa'); await linhaEx(/^Todas/).click(); await B('Mensal', { exact: true }).click();
  await opcao(/^Escuro/); await ir('Revisão'); await aba('Geral').click(); await topo(); await foto('esc_geral'); await aba('Objetivos').click(); await foto('esc_obj'); await aba('Áreas').click(); await foto('esc_areas');
  if (!k) { await p.addStyleTag({ content: '.moldura--celular{width:320px!important}' }); await p.waitForTimeout(150); for (const a of tabs) { await aba(a).click(); await cabe(`320 ${a}`); } await foto('w320'); for (const L of 'BCDEFA') { await opcao(new RegExp(`^${L} · `)); for (const d of ['Objetivos', 'Revisão']) { await ir(d); await cabe(`320 ${L} ${d}`); } } for (const d of ['Objetivos', 'Hábitos', 'Tarefas']) { await ir(d); await cabe(`320 ${d}`); } await ir('Revisão'); await B('Anual', { exact: true }).click(); for (const a of tabs) { await aba(a).click(); await cabe(`320 anual ${a}`); } await foto('w320_anual'); }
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
