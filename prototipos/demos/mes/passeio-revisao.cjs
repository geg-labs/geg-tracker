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
  /** Mensal ou Anual, pelo nome do período. */
  const ver = async (t) => { await f.locator('.nm-nome').click(); await p.getByRole('group', { name: 'Ver por' }).getByRole('button', { name: t, exact: true }).click(); await p.keyboard.press('Escape'); };
  // o texto dos números está em escolha: o passeio confere o que está no site
  await opcao(/^Como está/);
  await ir('Hábitos');
  // cada página leva à sua parte, no mês em que se está
  await foto('hab'); await B('Mês anterior').click(); await revisar('dos hábitos'); await aqui('Revisão'); assert.equal(await aba('Hábitos').getAttribute('aria-selected'), 'true'); await mesE('Novembro'); await cabe('hábitos'); await foto('habitos');
  await linhaEx(/^Ler/).click(); await linhaEx(/^Treinos/).click(); assert.equal(await linhaEx(/^Ler/).getAttribute('aria-pressed'), 'true'); await ex.getByRole('button', { name: /^Novembro: .*Treinos/ }).waitFor(); await cabe('dois hábitos'); await foto('hab_dois');
  await ex.getByRole('button', { name: 'Semanas' }).click(); await cabe('semanas'); await foto('hab_sem'); await ex.getByRole('button', { name: 'Meses' }).click(); await B('Próximo mês').click();
  await ir('Tarefas'); await aqui('Tarefas'); await foto('tela_tarefas'); await B('Revisão das tarefas').click(); assert.equal(await aba('Tarefas').getAttribute('aria-selected'), 'true'); await ex.getByText('tarefas concluídas · até hoje').waitFor(); await cabe('tarefas'); await foto('tarefas');
  for (const m of ['Dias até concluir', 'Horas', 'Prazo cumprido', 'Data alvo cumprida']) { await ex.getByRole('button', { name: m, exact: true }).click(); await cabe(m); }
  await ex.getByRole('button', { name: 'Dias até concluir' }).click(); await linhaEx(/^Casa/).click(); await linhaEx(/^Estudos/).click(); if (k) await ex.locator('.ln-alvos button').nth(3).hover(); await foto('espera'); await linhaEx(/^Todas/).click(); assert.equal(await linhaEx(/^Casa/).getAttribute('aria-pressed'), 'false');
  // como se planeja: entra e sai da lista, o plano do dia, o que foi para depois e o que passa de mês
  await aba('Tarefas').click(); for (const n of ['Criadas e concluídas', 'Planejado e feito no dia', 'Tarefas adiadas']) await sec(n).waitFor(); await sec('Tarefas adiadas').getByText('4 vezes').waitFor(); await sec('Criadas e concluídas').scrollIntoViewIfNeeded(); await cabe('planejar'); await foto('planejar');
  await sec('Tarefas adiadas').scrollIntoViewIfNeeded(); await foto('planejar2'); await topo();
  await aba('Objetivos').click(); await sec('Passam de mês').getByText('3 meses').waitFor(); await sec('Passam de mês').scrollIntoViewIfNeeded(); await foto('passam'); await topo();
  await ir('Objetivos'); await cabe('mês'); await foto('mes'); await revisar('dos objetivos'); assert.equal(await aba('Objetivos').getAttribute('aria-selected'), 'true'); await cabe('trajetórias'); await foto('objetivos');
  await aba('Áreas').click(); await cabe('áreas'); await foto('areas'); const naArea = (n) => sec('Áreas').getByRole('button', { name: new RegExp(`^${n}:`) }).click();
  await naArea('Casa'); await sec('Objetivos da área').waitFor(); await cabe('uma área'); await foto('area'); await B('Todas as áreas').click(); await naArea('Carreira'); await foto('area2');
  { const im = sec('O que mudou com os objetivos'); await im.scrollIntoViewIfNeeded(); await cabe('impacto'); await foto('im');
    await im.getByText('3 de 6').waitFor(); await im.getByText('0 de 5').waitFor(); await cabe('impacto aberto'); await foto('im_ab');
    // a resposta dada ao fechar dezembro entra na conta de Carreira
    await ir('Objetivos'); await f.getByRole('tab', { name: /Mês seguinte/ }).click(); await B('Decidir janeiro').click(); await f.getByRole('group', { name: 'Como foi Carreira' }).getByRole('button', { name: 'Bem' }).click(); await B('Voltar ao rascunho').click(); await f.getByRole('tab', { name: 'Progresso' }).click();
    await ir('Revisão'); await im.getByText('Meses que foram bem').waitFor(); assert.equal(await im.getByText(/^(4 de 7|1 de 6)$/).count(), 1); await topo(); } await ex.getByRole('button', { name: 'Objetivos' }).click(); assert.equal(await ex.getByRole('button', { name: 'Semanas' }).count(), 0); await cabe('áreas objetivos'); await B('Todas as áreas').click(); await sec('Áreas').waitFor();
  // geral: títulos e insights levam à parte certa, com a medida e o filtro
  await aba('Geral').click(); await cabe('geral'); await foto('geral'); if (!k) { await sec('Hábitos').scrollIntoViewIfNeeded(); await foto('geral2'); } await (await sec('Insights').getByRole('button', { name: /^Mais \d/ }).click(), await foto('insights'), sec('Insights').getByRole('button', { name: /ficar paradas/ }).click()); assert.equal(await ex.getByRole('button', { name: 'Dias até concluir' }).getAttribute('aria-pressed'), 'true'); assert.equal(await ex.locator('.ex-lin [aria-pressed=true]').count(), 1);
  await aba('Geral').click(); await sec('Tempo por área').getByRole('button', { name: 'Tempo por área' }).click(); assert.equal(await aba('Áreas').getAttribute('aria-selected'), 'true'); await sec('Áreas').waitFor(); await aba('Geral').click(); await sec('Tempo por área').getByRole('button', { name: /^Casa/ }).click(); await f.getByRole('heading', { name: 'Casa', level: 3 }).waitFor(); await aba('Geral').click();
  await sec('Insights').getByRole('button', { name: /Ainda dá para/ }).click(); await aqui('Hábitos'); await ir('Revisão');
  await sec('Tarefas').getByRole('button', { name: 'Novembro: 47' }).click(); await mesE('Novembro'); await sec('Tarefas').getByText('+3 contra outubro').waitFor(); await topo(); await foto('novembro');
  for (let n = 0; n < 4; n++) await B('Mês anterior').click(); assert.ok(await B('Mês anterior').isDisabled()); for (const a of tabs) { await aba(a).click(); await cabe(`julho ${a}`); }
  for (let n = 0; n < 5; n++) await B('Próximo mês').click();
  // Mensal e Anual: ida e volta nas duas telas, e o topo com a mesma altura em todas
  { const hs = []; for (const d of ['Hábitos', 'Objetivos', 'Revisão']) { await ir(d); await topo(); hs.push(await f.locator('.in-topo').evaluate((x) => Math.round(x.getBoundingClientRect().height))); if (d === 'Hábitos') continue;
    await cabe(`topo ${d}`); await foto(`t_${d}`); await f.locator('.nm-nome').click(); await p.waitForTimeout(250); await foto(`t_${d}_painel`); await p.keyboard.press('Escape'); await ver('Anual'); await f.locator('.nm-cheio').getByText('2026', { exact: true }).waitFor(); await cabe(`topo ${d} ano`); await foto(`t_${d}_ano`); await ver('Mensal'); await mesE('Dezembro');
  } assert.ok(Math.max(...hs) - Math.min(...hs) <= 1, `alturas ${hs}`); }
  // comparar anos: a tela toda, mês a mês
  await ver('Anual'); await aba('Geral').click(); await topo(); await cabe('anual geral'); await foto('anual_geral'); await sec('Tarefas concluídas').getByRole('button', { name: /^2025: / }).click(); await f.locator('.nm-cheio').getByText('2025', { exact: true }).waitFor(); await sec('Tarefas concluídas').getByText(/contra 2024/).waitFor();
  await B('Próximo ano').click(); for (const a of tabs.slice(1)) { await aba(a).click(); if (a === 'Áreas') { await cabe('anual lista de áreas'); await foto('anual_areas'); await naArea('Casa'); } await ex.getByRole('group', { name: /mês a mês, em cada ano/ }).waitFor(); await cabe(`anual ${a}`); await topo(); await foto(`anual_${a}`); }
  await cabe('anual Casa'); await foto('anual_casa'); await B('Todas as áreas').click(); await ver('Mensal');
  await opcao(/^Escuro/); await ir('Revisão'); await aba('Geral').click(); await topo(); await foto('esc_geral'); await aba('Objetivos').click(); await foto('esc_obj'); await aba('Áreas').click(); await foto('esc_areas');
  if (!k) { await p.addStyleTag({ content: '.moldura--celular{width:320px!important}' }); await p.waitForTimeout(150); for (const a of tabs) { await aba(a).click(); await cabe(`320 ${a}`); } await foto('w320'); for (const d of ['Objetivos', 'Hábitos', 'Tarefas']) { await ir(d); await cabe(`320 ${d}`); } await ir('Revisão'); await ver('Anual'); for (const a of tabs) { await aba(a).click(); await cabe(`320 anual ${a}`); } await foto('w320_anual'); }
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
