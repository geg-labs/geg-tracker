/**
 * Fluxo ponta a ponta do app web contra um Worker local (API + assets), com Playwright.
 * Fica fora do CI (não instala navegador lá); rode antes de cada entrega. Passos e pré-requisitos em
 * AGENTS.md ("Comandos"). Variáveis: E2E_URL (padrão http://localhost:8787), E2E_USUARIO, E2E_SENHA,
 * E2E_CAPTURAS (pasta das capturas; padrão: pasta temporária do sistema).
 */
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error(
    'Playwright não encontrado: instale-o (npx playwright install chromium) e tente de novo.',
  );
  process.exit(1);
}

const URL = process.env.E2E_URL ?? 'http://localhost:8787';
const USUARIO = process.env.E2E_USUARIO;
const SENHA = process.env.E2E_SENHA;
if (!USUARIO || !SENHA) {
  console.error('Defina E2E_USUARIO e E2E_SENHA (usuário criado com create-user -- --local).');
  process.exit(1);
}
const CAPTURAS = process.env.E2E_CAPTURAS ?? join(tmpdir(), 'geg-e2e');
mkdirSync(CAPTURAS, { recursive: true });

const sufixo = Date.now().toString(36);
const MAE = `Mãe e2e ${sufixo}`;
const AREA = `Área e2e ${sufixo}`;
const SERIE = `Série e2e ${sufixo}`;
const passo = (s) => console.log(`· ${s}`);

const b = await chromium.launch();
const erros = [];
const observar = (p) => {
  p.on('pageerror', (e) => erros.push(e.message));
  p.on('console', (m) => {
    // 401 do /me antes do login é esperado.
    if (m.type() === 'error' && !/status of 401/.test(m.text())) erros.push(m.text());
  });
};

/** Espera a sincronização assentar: nenhuma escrita na API em 800 ms. */
async function assentar(p) {
  let ultima = Date.now();
  const f = (r) => {
    if (r.url().includes('/api/') && r.method() !== 'GET') ultima = Date.now();
  };
  p.on('request', f);
  await p.waitForTimeout(300);
  while (Date.now() - ultima < 800) await p.waitForTimeout(100);
  await p.waitForLoadState('networkidle');
  p.off('request', f);
}

const tarefasDaApi = (p) =>
  p.evaluate(async () => (await (await fetch('/api/v1/tasks')).json()).tasks);
const doServidor = async (p, titulo) => (await tarefasDaApi(p)).find((t) => t.title === titulo);

// ---------------------------------------------------------------- computador
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
const p = await ctx.newPage();
p.setDefaultTimeout(8000);
observar(p);
await p.goto(URL);

passo('login: senha errada mostra o erro; a certa entra');
await p.getByLabel('Usuário').fill(USUARIO);
await p.getByLabel('Senha', { exact: true }).fill('senha-errada-de-proposito');
await p.getByRole('button', { name: 'Entrar' }).click();
await p.locator('.login-erro').waitFor();
assert.match(
  await p.locator('.login-erro').first().textContent(),
  /incorretos|não batem|inválidas/,
);
await p.getByLabel('Senha', { exact: true }).fill(SENHA);
await p.getByRole('button', { name: 'Entrar' }).click();
await p.getByRole('button', { name: 'Configurações', exact: true }).waitFor();

passo('área: criar e renomear nas Configurações gerais');
await p.getByRole('button', { name: 'Configurações', exact: true }).click();
await p.getByRole('button', { name: 'Nova área', exact: true }).click();
await assentar(p);
const nome = p.getByLabel('Nome da área Nova área').last();
await nome.fill(AREA);
await nome.press('Enter');
await assentar(p);
await p.getByRole('button', { name: `Ícone e cor de ${AREA}` }).click();
{
  // Numa janela baixa a grade de ícones rola, e rolar não a devolve ao topo.
  const tam = p.viewportSize();
  await p.setViewportSize({ width: tam.width, height: 520 });
  const painel = p.locator('.si-grade');
  await painel.hover();
  await p.mouse.wheel(0, 120);
  await p.waitForTimeout(250);
  const [topo, resta] = await painel.evaluate((e) => [
    e.scrollTop,
    e.scrollHeight - e.clientHeight,
  ]);
  assert.ok(resta > 20, 'o painel não cabe na janela baixa');
  assert.ok(topo >= Math.min(resta, 100) - 1, `o painel de ícones rola (${topo} de ${resta})`);
  await p.setViewportSize(tam);
}
await p.getByRole('radio', { name: 'Anil', exact: true }).click();
{
  await p.getByLabel('Buscar ícone').fill('oracao');
  assert.equal(await p.locator('.si-grade [role=radio]').count(), 2);
  const fe = p.getByRole('radio', { name: 'Fé', exact: true });
  await fe.hover();
  assert.equal(await p.locator('.si-dica').innerText(), 'Fé');
  await p.screenshot({ path: join(CAPTURAS, 'icones-busca.png') });
  await p.getByLabel('Buscar ícone').fill('');
  await p.getByRole('radio', { name: 'Engrenagem', exact: true }).hover();
  await p.waitForTimeout(150);
  await p.screenshot({ path: join(CAPTURAS, 'icones.png') });
}
await p.getByRole('radio', { name: 'Viagem', exact: true }).click();
await p.keyboard.press('Escape');
await assentar(p);
await p.getByLabel(`Nome da área ${AREA}`).waitFor();
await p.waitForTimeout(400);
await p.screenshot({ path: join(CAPTURAS, 'computador-areas.png') });
await p.getByRole('button', { name: 'Voltar' }).click();

passo('tarefa com 2 subtarefas');
await p.getByRole('tab', { name: 'Todas' }).click();
await p.getByRole('button', { name: 'Nova tarefa' }).click();
await p.getByPlaceholder('Nova tarefa').fill(MAE);
await p.keyboard.press('Enter');
await p.keyboard.press('Escape');
await p.locator('.ln', { hasText: MAE }).first().click();
const sub = p.getByLabel('Adicionar subtarefa');
await sub.fill('Sub A');
await p.keyboard.press('Enter');
await sub.fill('Sub B');
await p.keyboard.press('Enter');
await assentar(p);
const mae0 = await doServidor(p, MAE);
assert.ok(mae0, 'a mãe foi gravada');
const subs0 = (await tarefasDaApi(p)).filter((t) => t.parentTaskId === mae0.id);
assert.equal(subs0.length, 2, 'as duas subtarefas foram gravadas');
await p.locator('.dt-sub-tit', { hasText: 'Sub A' }).click();
await p.getByLabel('Adicionar subtarefa').fill('Neta');
await p.keyboard.press('Enter');
await assentar(p);
assert.equal(
  (await doServidor(p, 'Neta')).parentTaskId,
  subs0.find((t) => t.title === 'Sub A').id,
  'a subtarefa da subtarefa foi gravada',
);
await p.waitForTimeout(400);
await p.screenshot({ path: join(CAPTURAS, 'computador-detalhe.png') });
await p.keyboard.press('Escape');
await p
  .getByRole('button', { name: 'Fechar' })
  .click({ timeout: 2000 })
  .catch(() => {});

passo('concluir as subtarefas em lote → a mãe fica Concluída');
const expandir = p.getByRole('button', { name: `Expandir subtarefas de ${MAE}` });
if (await expandir.count()) await expandir.click();
await p.getByRole('button', { name: 'Selecionar' }).click();
const lista = p.locator(`ul[aria-label="Subtarefas de ${MAE}"]`);
await lista.getByRole('button', { name: 'Expandir subtarefas de Sub A' }).click();
for (const s of ['Neta', 'Sub B'])
  await lista.locator('.ln', { hasText: s }).locator('.ln-caixa').click();
await p.locator('.lt-acao', { hasText: 'Status' }).click();
await p.locator('.lt-painel .op', { hasText: 'Concluída' }).click();
await assentar(p);
assert.equal((await doServidor(p, 'Sub A')).status, 'done', 'a do meio segue a neta');
assert.equal((await doServidor(p, MAE)).status, 'done', 'mãe concluída no servidor');
await p.keyboard.press('Escape');

passo('recarregar: continua igual');
await p.reload();
await p.getByRole('tab', { name: 'Concluídas' }).click();
await p.locator('.ln', { hasText: MAE }).first().waitFor();
assert.equal(
  await p.getByRole('tab', { name: 'Concluídas' }).getAttribute('aria-selected'),
  'true',
);
await p.waitForTimeout(400);
await p.screenshot({ path: join(CAPTURAS, 'computador-concluidas.png') });

passo('excluir e desfazer; excluir de novo e recarregar');
await p.locator('.ln', { hasText: MAE }).first().click({ button: 'right' });
await p.locator('.cm .op', { hasText: 'Excluir' }).click();
await p.locator('.aviso-acao').getByRole('button', { name: 'Desfazer' }).click();
await assentar(p);
assert.ok(await doServidor(p, MAE), 'desfazer restaurou a mãe');
assert.equal(
  (await tarefasDaApi(p)).filter((t) => t.parentTaskId === mae0.id).length,
  2,
  'desfazer restaurou as subtarefas',
);
assert.ok(await doServidor(p, 'Neta'), 'desfazer restaurou a neta');
await p.locator('.ln', { hasText: MAE }).first().click({ button: 'right' });
await p.locator('.cm .op', { hasText: 'Excluir' }).click();
await assentar(p);
await p.reload();
await p.getByRole('tab', { name: 'Concluídas' }).click();
await p.waitForTimeout(400);
assert.equal(await p.locator('.ln', { hasText: MAE }).count(), 0, 'excluída continua fora');

passo('repetir: virar série, concluir e desfazer a vez de hoje, tirar a regra');
await p.getByRole('tab', { name: 'Todas' }).click();
await p.getByRole('button', { name: 'Nova tarefa' }).click();
await p.getByPlaceholder('Nova tarefa').fill(SERIE);
await p.keyboard.press('Enter');
await p.keyboard.press('Escape');
await assentar(p);
const linhaSerie = p.locator('.ln', { hasText: SERIE }).first();
for (const [acao, glifo] of [
  ['Começar', 'doing'],
  ['Parar', 'paused'],
]) {
  await linhaSerie.hover();
  await linhaSerie.getByRole('button', { name: `${acao} ${SERIE}` }).click();
  await linhaSerie.locator(`.st-glifo[data-s=${glifo}]`).waitFor();
}
await assentar(p);
await linhaSerie.getByRole('button', { name: `Status de ${SERIE}` }).click();
await p.getByRole('menuitemradio', { name: 'Não iniciada' }).click();
await assentar(p);
await p.locator('.ln', { hasText: SERIE }).first().click();
await p
  .getByRole('button', { name: /^Repetir/ })
  .first()
  .click();
await p.locator('.janela').getByRole('button', { name: 'Salvar' }).click();
await assentar(p);
const serie0 = await doServidor(p, SERIE);
assert.ok(serie0?.recurrence, 'a regra foi gravada');
assert.equal(serie0.recurrence.freq, 'week');
await p.waitForTimeout(400);
await p.screenshot({ path: join(CAPTURAS, 'computador-serie.png') });
await p.keyboard.press('Escape');
await p
  .getByRole('button', { name: 'Fechar' })
  .click({ timeout: 2000 })
  .catch(() => {});
const vezes = async () =>
  p.evaluate(async () => (await (await fetch('/api/v1/tasks')).json()).occurrences ?? []);
const statusDaVez = p.getByRole('button', { name: `Status de ${SERIE}` }).first();
await statusDaVez.click();
await p.getByRole('menuitemradio', { name: 'Concluída' }).click();
await assentar(p);
let regs = (await vezes()).filter((o) => o.taskId === serie0.id);
assert.equal(regs.length, 1, 'a vez concluída virou registro');
assert.equal(regs[0].status, 'done');
await p.reload();
await p.getByRole('tab', { name: 'Concluídas' }).click();
await p
  .getByRole('button', { name: `Status de ${SERIE}` })
  .filter({ has: p.locator('[data-s=done]') })
  .first()
  .click();
await p.getByRole('menuitemradio', { name: 'Não iniciada' }).click();
await assentar(p);
regs = (await vezes()).filter((o) => o.taskId === serie0.id);
assert.equal(regs.length, 0, 'desfazer apagou o registro');
await p.getByRole('tab', { name: 'Todas' }).click();
await p.locator('.ln', { hasText: SERIE }).first().click();
await p
  .getByRole('button', { name: /^Repetir/ })
  .first()
  .click();
await p.locator('.janela').getByRole('button', { name: 'Não repetir mais' }).click();
await assentar(p);
assert.equal((await doServidor(p, SERIE)).recurrence, null, 'voltou a ser tarefa comum');
await p.keyboard.press('Escape');
await p
  .getByRole('button', { name: 'Fechar' })
  .click({ timeout: 2000 })
  .catch(() => {});

passo('preferência salva na conta: prioridade em pílula');
const abrirGrupos = async () => {
  await p.getByRole('button', { name: 'Configurações da tabela' }).click();
  while (await p.locator('.cfg-linha-cab[aria-expanded=false]').count())
    await p.locator('.cfg-linha-cab[aria-expanded=false]').first().click();
};
await abrirGrupos();
await p
  .getByRole('radiogroup', { name: 'Prioridade' })
  .getByRole('radio', { name: /^Pílula/ })
  .click();
await assentar(p);
await p.reload();
await abrirGrupos();
assert.equal(
  await p
    .getByRole('radiogroup', { name: 'Prioridade' })
    .getByRole('radio', { name: /^Pílula/ })
    .getAttribute('aria-checked'),
  'true',
  'preferência mantida depois de recarregar',
);
await p
  .getByRole('radiogroup', { name: 'Prioridade' })
  .getByRole('radio', { name: /^Número/ })
  .click();
await assentar(p);

passo('configurações: gerais abertas pela tabela voltam para a tabela');
await p.locator('.cfg-outra', { hasText: 'Configurações gerais' }).click();
assert.equal(
  await p.locator('.cfg-outra', { hasText: 'Configurações da tabela' }).count(),
  0,
  'sem atalho para a página de onde se veio',
);
await p.getByRole('button', { name: 'Voltar para Configurações da tabela' }).click();
await p.getByRole('heading', { name: 'Configurações da tabela' }).waitFor();

passo('cor principal salva na conta e tema claro (Configurações gerais)');
const gerais = async () => {
  await p.locator('.cfg-outra', { hasText: 'Configurações gerais' }).click();
  while (await p.locator('.cfg-linha-cab[aria-expanded=false]').count())
    await p.locator('.cfg-linha-cab[aria-expanded=false]').first().click();
};
await gerais();
await p
  .getByRole('radiogroup', { name: 'Cor principal' })
  .getByRole('radio', { name: /Verde/ })
  .click();
await assentar(p);
await p.reload();
await p.getByRole('button', { name: 'Configurações', exact: true }).click();
while (await p.locator('.cfg-linha-cab[aria-expanded=false]').count())
  await p.locator('.cfg-linha-cab[aria-expanded=false]').first().click();
assert.equal(
  await p
    .getByRole('radiogroup', { name: 'Cor principal' })
    .getByRole('radio', { name: /Verde/ })
    .getAttribute('aria-checked'),
  'true',
  'cor mantida depois de recarregar',
);
await p.locator('.cfg-outra', { hasText: 'Ajuda' }).click();
await p.getByRole('heading', { name: 'Ajuda' }).waitFor();
while (await p.locator('.cfg-linha-cab[aria-expanded=false]').count())
  await p.locator('.cfg-linha-cab[aria-expanded=false]').first().click();
assert.ok(
  !/\btoque\b/i.test(await p.locator('.cfg-ajuda').innerText()),
  'no computador, a Ajuda fala em clicar',
);
await p.getByRole('button', { name: 'Voltar para Configurações gerais' }).click();
while (await p.locator('.cfg-linha-cab[aria-expanded=false]').count())
  await p.locator('.cfg-linha-cab[aria-expanded=false]').first().click();
await p.waitForTimeout(300);
await p.screenshot({ path: join(CAPTURAS, 'computador-cor-verde.png') });
await p
  .getByRole('radiogroup', { name: 'Cor principal' })
  .getByRole('radio', { name: /Laranja/ })
  .click();
await p
  .getByRole('radiogroup', { name: 'Tema' })
  .getByRole('radio', { name: /^Claro/ })
  .click();
await assentar(p);
await p.getByRole('button', { name: 'Voltar' }).click();
await p.waitForTimeout(400);
await p.screenshot({ path: join(CAPTURAS, 'computador-claro.png') });

passo('Início: criar no plano, concluir e desfazer, replanejar, semana, detalhe, volta em Hoje');
const inicio = p.getByRole('button', { name: 'Início', exact: true });
const doInicio = `Início ${Date.now()}`;
const aba = (nome) => p.getByRole('tab', { name: nome });
/** Sem nada em hoje, o Início abre na escolha do dia. */
const pronto = p.getByRole('button', { name: 'Pronto', exact: true });
await inicio.click();
await p.keyboard.press('n');
await p.getByPlaceholder('Nova tarefa').fill(doInicio);
await p.keyboard.press('Enter');
await p.keyboard.press('Escape');
await assentar(p);
const hojeServidor = (await doServidor(p, doInicio)).plannedDate;
assert.ok(hojeServidor, 'criada no Início já nasce planejada para hoje');
const linhaDe = (lista) =>
  p.getByRole('list', { name: lista }).locator('.ln', { hasText: doInicio });
if (await pronto.isVisible()) await pronto.click();
await linhaDe('Plano de hoje').waitFor();
await p.screenshot({ path: join(CAPTURAS, 'computador-inicio.png') });
await aba('Semana').click();
const [cartao, amanha] = [
  p.locator('.in-dias li', { hasText: doInicio }),
  p.getByRole('region', { name: 'amanhã' }),
];
await cartao.dragTo(amanha);
await amanha.locator('li', { hasText: doInicio }).waitFor();
await assentar(p);
assert.ok(
  (await doServidor(p, doInicio)).plannedDate > hojeServidor,
  'arrastar na semana muda o dia no servidor',
);
await p.screenshot({ path: join(CAPTURAS, 'computador-inicio-semana.png') });
await p.locator('.aviso-acao').getByRole('button', { name: 'Desfazer' }).click();
await aba('Hoje').click();
await linhaDe('Plano de hoje').locator('.ln-abrir').click();
await p.getByLabel(`Detalhe: ${doInicio}`).waitFor();
await p.keyboard.press('Escape');
await assentar(p);
// Vencida e sem dia: aparece em Replanejar, muda de dia e continua ali, com desfazer, até sair da aba.
const vencida = await doServidor(p, doInicio);
await p.evaluate(
  ([id, dia]) =>
    fetch(`/api/v1/tasks/${id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ plan: { type: 'clear' }, deadline: dia }),
    }).then((r) => {
      if (!r.ok) throw new Error(`PATCH ${r.status}`);
    }),
  [vencida.id, '2026-01-05'],
);
await p.reload();
await inicio.click();
await aba('Replanejar').click();
await p.getByRole('button', { name: `Novo dia para ${doInicio}: escolher` }).click();
await p.waitForTimeout(300);
await p.screenshot({ path: join(CAPTURAS, 'computador-inicio-replanejar.png') });
await p.locator('.painel .op', { hasText: 'Amanhã' }).click();
await p.getByText('Foi para amanhã').waitFor();
await assentar(p);
assert.ok((await doServidor(p, doInicio)).plannedDate > hojeServidor, 'replanejada no servidor');
await aba('Hoje').click();
await aba('Replanejar').click();
assert.equal(
  await p.getByRole('list', { name: doInicio }).count(),
  0,
  'a replanejada sai da lista ao voltar',
);
await p.getByRole('button', { name: 'Tarefas', exact: true }).click();
await inicio.click();
assert.equal(await aba('Hoje').getAttribute('aria-selected'), 'true', 'o Início volta em Hoje');

passo('Escolher o dia: marca, devolve o dia que tinha, fecha e não reabre sozinha');
if (!(await pronto.isVisible())) await p.getByRole('button', { name: 'Escolher tarefas' }).click();
const marca = p.getByRole('button', { name: `Fazer ${doInicio} hoje` });
const amanhaServidor = (await doServidor(p, doInicio)).plannedDate;
const outras = p.getByRole('button', { name: /^Outras tarefas/ });
if ((await outras.getAttribute('aria-expanded')) === 'false') await outras.click();
assert.equal(
  await p.getByRole('region', { name: 'Amanhã' }).locator(marca).count(),
  1,
  'a de amanhã também pode entrar',
);
await p.evaluate(
  (id) =>
    fetch(`/api/v1/tasks/${id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ plan: { type: 'clear' } }),
    }),
  vencida.id,
);
await p.reload();
await inicio.click();
await p.getByRole('region', { name: 'Plano de hoje' }).or(pronto).first().waitFor();
if (!(await pronto.isVisible())) await p.getByRole('button', { name: 'Escolher tarefas' }).click();
await marca.click();
await assentar(p);
assert.equal((await doServidor(p, doInicio)).plannedDate, hojeServidor);
assert.equal(await marca.getAttribute('aria-pressed'), 'true');
await marca.click();
await assentar(p);
assert.equal((await doServidor(p, doInicio)).plannedDate, null, 'desmarcar devolve: sem dia');
assert.ok(amanhaServidor > hojeServidor);
await marca.click();
await assentar(p);
await p.screenshot({ path: join(CAPTURAS, 'computador-inicio-escolher.png') });
await pronto.click();
await linhaDe('Plano de hoje').waitFor();
await p.reload();
await inicio.click();
await linhaDe('Plano de hoje').waitFor();
await ctx.storageState({ path: join(CAPTURAS, 'sessao.json') });
await ctx.close();

// ---------------------------------------------------------------- celular
passo('celular: abre na mesma conta, tema claro, sem erros');
const cel = await b.newContext({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  storageState: join(CAPTURAS, 'sessao.json'),
});
const c = await cel.newPage();
c.setDefaultTimeout(8000);
observar(c);
await c.goto(URL);
await c.locator('.geg-nav').waitFor();
await c.waitForTimeout(400);
await c.screenshot({ path: join(CAPTURAS, 'celular-claro.png') });
passo('celular: controles de Tarefas cabem na largura e Ajustes abre as Configurações gerais');
for (const width of [320, 360, 390]) {
  await c.setViewportSize({ width, height: 844 });
  const visao = c.locator('.seletor-visao');
  for (const nome of ['Principais', 'Concluídas', 'Principais']) {
    await visao.click();
    await c.locator('.painel .op', { hasText: nome }).first().click();
    const fora = await c
      .locator('.ctl button')
      .evaluateAll((bs, w) => bs.filter((x) => x.getBoundingClientRect().right > w).length, width);
    assert.equal(fora, 0, `${nome} em ${width}px`);
  }
}
await c.getByRole('button', { name: 'Início', exact: true }).click();
for (const width of [320, 390]) {
  await c.setViewportSize({ width, height: 844 });
  for (const nome of ['Hoje', 'Semana', /^Replanejar|Replanejar$/, 'Tempo livre', 'Feitas']) {
    await c.getByRole('tab', { name: nome }).click();
    await c.waitForTimeout(150);
    const sobra = await c.locator('.rolagem').evaluate((x) => x.scrollWidth - x.clientWidth);
    assert.equal(sobra, 0, `Início, ${nome} em ${width}px`);
    if (width === 390)
      await c.screenshot({
        path: join(
          CAPTURAS,
          `celular-inicio-${String(nome)
            .replace(/[^a-zA-Z]/g, '')
            .toLowerCase()}.png`,
        ),
      });
  }
}
await c.getByRole('button', { name: 'Tarefas', exact: true }).click();
await c.getByRole('button', { name: 'Configurações da tabela' }).click();
await c.getByRole('heading', { name: 'Configurações da tabela' }).waitFor();
await c.getByRole('button', { name: 'Ajustes', exact: true }).click();
await c.getByRole('heading', { name: 'Configurações gerais' }).waitFor();
await c.locator('.cfg-linha-cab', { hasText: 'Tema' }).click();
await c
  .getByRole('radiogroup', { name: 'Tema' })
  .getByRole('radio', { name: /^Escuro/ })
  .click();
await assentar(c);
await c.waitForTimeout(400);
await c.screenshot({ path: join(CAPTURAS, 'celular-configuracoes.png') });
await cel.close();

await b.close();
assert.deepEqual(erros, [], 'sem erros no console');
console.log(`ok · capturas em ${CAPTURAS}`);
