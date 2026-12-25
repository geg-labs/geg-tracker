// Passeio pelos objetivos anuais, celular e computador em paralelo. Antes: LOCAL=1 ../build.sh mes e um servidor em :4610.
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
    const n = await f.locator('.moldura').evaluate((m) => { const l = m.getBoundingClientRect(); return [...m.querySelectorAll('.mn *, .tela-nome *, .janela *')].filter((x) => !x.closest('.mn-dica, .mn-balao, .ex-mets, .tl') && x.getBoundingClientRect().right > l.right + 1).map((x) => String(x.className.baseVal ?? x.className) || x.tagName); });
    assert.deepEqual(n, [], `${s}: nada passa da largura em ${onde}`);
  };
  const naPagina = async (item) => { await B('Mais ações da página').click(); await f.getByRole('menuitem', { name: item }).click(); };
  const editar = () => (k ? B('Editar', { exact: true }).click() : naPagina('Editar')), revisar = (de) => (k ? B(`Revisão ${de}`).click() : naPagina('Ver na Revisão'));
  const opcao = (name) => p.getByRole('radio', { name }).click(), vista = (name) => f.getByRole('tab', { name }).click(), anoE = (n) => f.locator('.nm').getByText(n, { exact: true }).waitFor();
  await f.locator('.geg-nav, .geg-lateral').getByRole('button', { name: 'Objetivos' }).locator('visible=true').click();
  // o mensal leva ao objetivo do ano dele
  await B('Abrir Correr 10 km').click(); await foto('mensal'); await B('Correr 400 km').click(); await anoE('2026'); await B('Fechar Correr 400 km').click(); await cabe('ano'); await foto('objetivos');
  // número, passos e direção
  await B('Abrir Correr 400 km').click(); await f.getByText(/^Faltam 57 km/).waitFor(); await cabe('número'); await foto('numero');
  await B('Abrir Mudar de área na empresa').click(); await f.getByRole('list', { name: /^Passos de Mudar/ }).getByRole('button', { name: 'Conversar com a liderança' }).click(); await f.getByRole('img', { name: '75% do objetivo' }).first().waitFor(); await cabe('passos'); await foto('passos');
  await B('Abrir Estar mais com a família').click(); await cabe('direção'); await foto('direcao');
  // linha do tempo
  await vista('Linha do tempo'); await cabe('linha do tempo'); await foto('tempo'); await f.getByRole('button', { name: /^Atualizar o portfólio, setembro a outubro/ }).click(); await f.getByText('Do ano', { exact: true }).waitFor(); await foto('tempo_ficha'); await p.keyboard.press('Escape');
  await opcao(/^Um mês em foco/); await cabe('foco'); await foto('foco'); await B('Focar setembro').click(); await p.waitForTimeout(350); await cabe('foco set'); await foto('foco_set'); await opcao(/^De cima para/); await cabe('lista'); await foto('lista'); await opcao(/^Pelos objetivos/);
  await vista('Estatísticas'); await cabe('estatísticas'); await foto('numeros'); await vista('Progresso');
  // criar com número e registrar
  await B('Novo objetivo do ano').click(); assert.ok(await B('Criar objetivo').isDisabled()); await f.getByLabel('Nome do objetivo').fill('Fazer 20 trilhas'); await f.getByLabel('Meta do ano').fill('20'); await f.getByLabel('Unidade', { exact: true }).fill('trilhas'); await cabe('criar'); await foto('criar'); await B('Criar objetivo').click();
  await B('Registrar', { exact: true }).click(); await f.getByLabel('Quanto registrar em trilhas').fill('5'); await p.keyboard.press('Enter'); await f.getByText(/^Faltam 15 trilhas/).waitFor(); await cabe('registrado');
  await editar(); await f.getByLabel('Nome de Fazer 20 trilhas').waitFor(); await cabe('editar'); await foto('editar'); await B('Mais ações de Fazer 20 trilhas').click(); await f.getByRole('menuitem', { name: 'Excluir' }).click(); await B('Pronto').click(); assert.equal(await B('Fechar Fazer 20 trilhas').count(), 0);
  // o ano que vem: levar, detalhar e mandar para janeiro
  await B('Próximo ano').click(); await anoE('2027'); await cabe('2027'); await foto('prox'); await B('Levar Correr 400 km para 2027').click(); await B('Abrir Correr 400 km').click(); await B('Criar em janeiro').click(); await f.getByText(/entrou no rascunho de janeiro/).waitFor(); await cabe('2027 aberto'); await foto('prox2');
  await vista('Linha do tempo'); await f.getByRole('button', { name: /^Correr 34 km, janeiro/ }).waitFor(); await foto('prox_tempo'); await B('Ano anterior').click();
  await opcao(/^Escuro/); await foto('esc_objetivos'); await vista('Linha do tempo'); await foto('esc_tempo'); await vista('Estatísticas'); await foto('esc_numeros');
  if (!k) { await p.addStyleTag({ content: '.moldura--celular{width:320px!important}' }); await p.waitForTimeout(150); for (const v of ['Progresso', 'Linha do tempo', 'Estatísticas']) { await vista(v); await cabe(`320 ${v}`); } await vista('Linha do tempo'); for (const o of [/^Um mês em foco/, /^De cima para/]) { await opcao(o); await cabe(`320 ${o}`); } await foto('w320'); }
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
