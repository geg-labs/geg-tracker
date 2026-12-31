/* global document */
/**
 * Plano do ano contra um Worker local, com o plano guardado na memória do teste: montar em dezembro, guardar,
 * decidir janeiro e acompanhar em abril. Mesmas variáveis de `fluxo.mjs`.
 */
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const URL = process.env.E2E_URL ?? 'http://localhost:8787';
const { E2E_USUARIO: username, E2E_SENHA: password } = process.env;
if (!username || !password) {
  console.error('Defina E2E_USUARIO e E2E_SENHA (usuário criado com create-user -- --local).');
  process.exit(1);
}
const CAPTURAS = process.env.E2E_CAPTURAS ?? join(tmpdir(), 'geg-e2e');
mkdirSync(CAPTURAS, { recursive: true });
const TELAS = { cel: { width: 390, height: 844 }, pc: { width: 1280, height: 800 } };
const b = await chromium.launch();
const erros = [];
const passo = (s) => console.log(`· ${s}`);
/** O app grava pouco depois da mudança: espera o plano chegar ao que se quer. */
const ate = async (o, que) => {
  for (let k = 0; k < 60; k++) {
    if (await o()) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  assert.fail(que);
};
const vazio = () => ({
  trackers: [],
  targets: [],
  entries: [],
  goals: [],
  items: [],
  steps: [],
  leisure: [],
  reviews: [],
});

const entrada = await b.newContext();
const status = await (async () => {
  const p = await entrada.newPage();
  await p.goto(URL);
  return p.evaluate(
    async (corpo) =>
      (
        await fetch('/api/v1/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(corpo),
        })
      ).status,
    { username, password, mode: 'cookie' },
  );
})();
assert.equal(status, 200, 'login');
const sessao = await entrada.storageState();

/** O plano mora em `dto` e atravessa os dias; as tarefas ficam só nesta página. */
async function abrir(tela, dia, dto) {
  const ctx = await b.newContext({ viewport: TELAS[tela], storageState: sessao });
  const p = await ctx.newPage();
  p.setDefaultTimeout(6000);
  p.on('pageerror', (e) => erros.push(`${tela} ${dia}: ${e.message}`));
  p.on(
    'console',
    (m) => m.type() === 'error' && erros.push(`${tela} ${dia}: ${m.text().slice(0, 300)}`),
  );
  await p.clock.setFixedTime(new Date(`${dia}T15:00:00Z`));
  await p.route('**/api/v1/plan', (r) => r.fulfill({ json: dto }));
  await p.route('**/api/v1/plan/batch', (r) => {
    for (const [t, linhas] of Object.entries(r.request().postDataJSON()))
      for (const x of linhas) {
        dto[t] = dto[t].filter((y) => y.id !== x.id);
        if (!x.deleted && !x.removed) dto[t].push(x);
      }
    return r.fulfill({ status: 204 });
  });
  await p.route('**/api/v1/tasks', (r) =>
    r.fulfill(
      r.request().method() === 'GET'
        ? { json: { tasks: [], notes: [], occurrences: [] } }
        : { status: 201, json: r.request().postDataJSON() },
    ),
  );
  await p.goto(URL);
  await p.locator('.geg-nav, .geg-lateral').locator('visible=true').first().waitFor();
  const B = (name, o = {}) => p.getByRole('button', { name, ...o });
  return {
    p,
    B,
    ir: (nome) =>
      p
        .locator('.geg-nav, .geg-lateral')
        .getByRole('button', { name: nome })
        .locator('visible=true')
        .click(),
    aba: (nome) => p.locator('.in-topo').getByRole('tab', { name: nome }).click(),
    async plano(proximo) {
      await this.ir('Objetivos');
      const t = p.locator('.nm-titulo');
      if ((await t.getAttribute('aria-label')).endsWith('do mês')) await t.click();
      if (proximo) await B('Próximo ano').locator('visible=true').click();
      await this.aba('Plano');
    },
    async foto(nome) {
      await p.waitForTimeout(350);
      const sobra = await p
        .locator('.moldura')
        .evaluate((m) =>
          [...m.querySelectorAll('.pa *, .dm *')]
            .filter(
              (x) =>
                !x.closest('.mn-dica') &&
                x.getBoundingClientRect().right > m.getBoundingClientRect().right + 1,
            )
            .map((x) => String(x.className.baseVal ?? x.className) || x.tagName),
        );
      assert.deepEqual(sobra, [], `${nome}: passa da largura`);
      assert.doesNotMatch(
        await p.locator('.moldura').innerText(),
        /NaN|undefined|Infinity|\bnull\b/,
      );
      await p.screenshot({ path: join(CAPTURAS, `ano-${nome}-${tela}.png`) });
    },
    fechar: () => ctx.close(),
  };
}

/** Prioridade na linha, nome editado ali mesmo, e arrastar passa para a ordem manual. */
async function ordenar(tela, { p, B, foto }) {
  const nomes = () =>
    p
      .locator('.ao .mn-lista > li > .mn-ln')
      .evaluateAll((ls) =>
        ls.map(
          (l) =>
            l.querySelector('.mn-tit .mn-campo')?.value ?? l.querySelector('.mn-tit').innerText,
        ),
      );
  const [KM, SITE] = ['Correr 400 km', 'Montar o portfólio'];
  const escolher = async (nome) => {
    if (tela === 'pc') {
      await B('Ordenar').click();
      await p.getByRole('dialog', { name: 'Ordenar' }).getByText(nome).click();
    } else {
      await B('Mais ações da página').click();
      await p
        .getByText(nome === 'Manual' ? 'Usar a minha ordem' : 'Ordenar por prioridade')
        .click();
    }
  };
  await p
    .locator('.ao .mn-lista > li')
    .nth(1)
    .getByRole('button', { name: /^Prioridade/ })
    .click();
  await p.getByText('Muito alta').click();
  await ate(async () => (await nomes())[0] === SITE, 'por prioridade, o mais alto sobe');
  await p.getByLabel(`Nome de ${SITE}`).fill('');
  await p.getByLabel('Nome de ' + SITE).blur();
  assert.deepEqual(await nomes(), [SITE, KM], 'o nome não fica em branco');
  await foto('progresso-aberto');
  await B(`Fechar ${SITE}`).click();
  await foto('progresso');
  if (tela === 'pc') {
    const [de, para] = await Promise.all(
      [1, 0].map((n) => p.locator('.ao .mn-lista > li > .mn-ln').nth(n).boundingBox()),
    );
    const cx = de.x + de.width * 0.45;
    await p.mouse.move(cx, de.y + 20);
    await p.mouse.down();
    await p.mouse.move(cx, de.y - 5, { steps: 4 });
    await foto('arrastando');
    await p.mouse.move(cx, para.y + 5, { steps: 4 });
    await p.mouse.up();
  } else {
    await B(`Abrir ${KM}`).click();
    await B(`Mais ações de ${KM}`).click();
    await p.getByText('Mover para cima').click();
    await B(`Fechar ${KM}`).click();
  }
  await ate(async () => (await nomes())[0] === KM, 'arrastado, fica na ordem manual');
  await p.getByText('Agora na sua ordem').waitFor();
  await escolher('Por prioridade');
  await ate(async () => (await nomes())[0] === SITE, 'volta a ser por prioridade');
  await escolher('Manual');
  await ate(async () => (await nomes())[0] === KM, 'a ordem manual ficou guardada');
  await escolher('Por prioridade');
  // A janela não rola: só a lista.
  assert.equal(
    await p.evaluate(() => {
      document.documentElement.scrollTop = 50;
      return document.documentElement.scrollTop;
    }),
    0,
  );
}

async function montar(tela) {
  const dto = vazio();
  let x = await abrir(tela, '2026-12-30', dto);
  let { p, B } = x;
  await x.plano(true);
  const objetivo = async (nome, como, ...resto) => {
    await B('Novo objetivo do ano').click();
    await p.getByLabel('Nome do objetivo').fill(nome);
    await p.getByRole('radio', { name: como }).click();
    if (resto.length) {
      await p.getByLabel('Meta do ano').fill(resto[0]);
      await p.getByLabel('Unidade').fill(resto[1]);
    }
    await B('Criar objetivo').click();
  };
  /** Só neste mês, venha ou não marcado o de onde se abriu. */
  const noMes = async (mes) => {
    const ms = p.locator('.pa-forma .pd-grade button');
    for (const x of await ms.all())
      if (
        ((await x.getAttribute('aria-label')) === mes) !==
        ((await x.getAttribute('aria-pressed')) === 'true')
      )
        await x.click();
  };
  await objetivo('Correr 400 km', /número/i, '400', 'km');
  // O que acabou de nascer já vem aberto, para distribuir.
  await B('Fechar Correr 400 km').waitFor();
  await B('Dividir nos meses livres').click();
  assert.equal(await p.getByLabel('Correr 400 km em janeiro').inputValue(), '34');
  // Com objetivos no ano, criar é em Progresso; o Plano só distribui.
  assert.equal(await B('Novo objetivo do ano').count(), 0);
  await x.aba('Progresso');
  await objetivo('Montar o portfólio', /passos/i);
  await ordenar(tela, x);
  await x.aba('Plano');
  await x.foto('plano-fechado');
  if (tela !== 'pc') await B('Abrir Montar o portfólio').click();
  await B(/^Adicionar em Montar o portfólio/)
    .first()
    .click();
  await p.getByLabel('O que você pretende').fill('Escolher os projetos');
  await noMes('janeiro');
  await B('Salvar').click();
  await B(/^Adicionar em Montar o portfólio/)
    .first()
    .click();
  await p.getByLabel('O que você pretende').fill('Publicar o site');
  await noMes('março');
  await B('Salvar').click();
  await B('Adicionar ao plano').click();
  await B('Nenhum, é só deste mês').click();
  await p.getByLabel('O que você pretende').fill('Renovar o passaporte');
  await p.locator('.pa-forma').getByRole('button', { name: 'junho' }).click();
  await p.locator('.pa-forma').getByRole('button', { name: 'setembro' }).click();
  await x.foto('forma');
  await B('Salvar').click();
  await x.foto('montar');
  // Compacto: só as bolas, com a conta de passos do mês; tocar num objetivo volta para ele aberto.
  const compacto = async () => {
    if (tela === 'pc') return B('Ver compacto').click();
    await B('Mais ações da página').click();
    await p.getByText('Ver compacto').click();
  };
  await compacto();
  await p.locator('.pa-cp').waitFor();
  assert.equal(await p.locator('.pa .mn-tit').count(), 0);
  assert.equal(await p.getByTitle('Março: 1 passo').count(), 1);
  if (tela === 'pc') await p.locator('.pa-cp .pa-trilha').first().hover();
  await x.foto('compacto');
  await p.locator('.pa-cp').getByRole('button', { name: 'Abrir Montar o portfólio' }).click();
  await B('Fechar Montar o portfólio').click();
  if (tela === 'pc') {
    // O painel de um mês que já tem algo cobre os círculos de baixo.
    await p.locator('.pa-pega button').first().click();
    const tapado = await p.locator('.pa .painel').evaluate((q) => {
      const r = q.getBoundingClientRect(),
        sobra = [];
      for (let y = r.top + 12; y < r.bottom - 12; y += 6)
        for (let x = r.left + 12; x < r.right - 12; x += 6)
          if (!q.contains(document.elementFromPoint(x, y))) sobra.push([x, y]);
      return sobra;
    });
    assert.deepEqual(tapado, [], 'nada passa por cima do painel');
    await x.foto('mudar');
    // Mais um no mesmo mês, sem passar por outro.
    await p.getByText('Outro em janeiro').click();
    await p.getByLabel('O que você pretende').fill('Pedir opiniões');
    await p.locator('.pa-forma').getByRole('button', { name: 'Salvar' }).click();
    await ate(() => dto.steps.some((y) => y.title === 'Pedir opiniões' && y.month === '2027-01'));
    await p.locator('.pa-pega button').nth(1).click();
    await B('Tirar').click();
    await ate(
      () => !dto.steps.some((y) => y.title === 'Pedir opiniões' && !y.dropped && !y.deleted),
    );
  }
  await B('Guardar o plano').click();
  await B('Ver o plano inicial').waitFor();
  await ate(
    () =>
      dto.steps.length === 16 &&
      dto.steps.every((s) => s.initial?.month === s.month) &&
      dto.reviews.some((r) => r.data.yearPlan),
    'o plano inicial foi guardado inteiro',
  );

  // Perto do fim do mês o Início leva a decidir o seguinte.
  await x.ir('Início');
  await B('Decidir janeiro').waitFor();
  await x.foto('inicio');
  await B('Decidir janeiro').click();
  await B(/Trazer$/).click();
  await p.getByRole('region', { name: 'No plano do ano' }).waitFor();
  await x.foto('decidir');
  await B('Aceitar Correr 34 km').click();
  await B('Ajustar Escolher os projetos').click();
  await x.foto('ajustar');
  await B('Cancelar').click();
  await B('Descartar Escolher os projetos').click();
  await B(/^Descartados/).click();
  await B('Voltar', { exact: true }).last().click();
  await B('Aceitar Escolher os projetos').click();
  await ate(
    () =>
      dto.goals.filter((g) => g.periodKey === '2027-01').length === 2 &&
      dto.steps.filter((s) => s.monthGoalId).length === 2,
    'os dois aceitos viraram objetivos de janeiro',
  );
  await x.fechar();

  // Em janeiro os dois já estão no mês, e nada mais a decidir.
  x = await abrir(tela, '2027-01-04', dto);
  ({ p, B } = x);
  await x.ir('Objetivos');
  await p
    .getByText('Correr 34 km')
    .or(p.getByLabel('Nome de Correr 34 km'))
    .locator('visible=true')
    .first()
    .waitFor();
  assert.equal(await p.getByRole('region', { name: 'No plano do ano' }).count(), 0);
  await x.foto('janeiro');
  await x.fechar();
  return dto;
}

/** Abril: janeiro a março correram abaixo do planejado, e a publicação ficou para trás. */
async function acompanhar(tela, base) {
  const dto = structuredClone(base);
  const t = dto.trackers.find((y) => y.kind === 'progress');
  for (const [day, value] of [
    ['2027-01-20', 34],
    ['2027-02-10', 28],
    ['2027-03-10', 20],
    ['2027-04-05', 9],
  ])
    dto.entries.push({
      id: crypto.randomUUID(),
      trackerId: t.id,
      day,
      state: 'value',
      value,
      createdAt: new Date(`${day}T12:00:00Z`).getTime(),
      deleted: false,
    });
  const x = await abrir(tela, '2027-04-10', dto),
    { p, B } = x;
  await x.plano();
  const falta = p.getByRole('region', { name: 'O que faltou em março' });
  await falta.waitFor();
  // Tudo começa recolhido, também os de quantidade.
  assert.equal(await p.locator('.pa [aria-expanded="true"]').count(), 0);
  await x.foto('abril');
  if (tela === 'pc') {
    await B('Abrir todos').click();
    assert.equal(await p.locator('.pa .mn-seta[aria-expanded="true"]').count(), 3);
    await x.foto('abril-aberto');
    await B('Abrir todos').click();
    await p.locator('.pa-trilha').first().hover();
    await x.foto('abril-cartao');
    await p.locator('.pa-res').first().hover();
    await x.foto('abril-exato');
  } else {
    await B('Abrir Correr 400 km').click();
    await x.foto('abril-km');
    await B('Abrir Montar o portfólio').click();
    await x.foto('abril-passos');
  }
  const decidir = async (linha, opcao) => {
    await falta.getByRole('listitem').filter({ hasText: linha }).getByRole('button').click();
    if (opcao === 'Dividir até dezembro') await x.foto('faltou');
    await p.getByRole('menuitem', { name: opcao }).click();
  };
  await decidir('Correr', 'Dividir até dezembro');
  await decidir('Publicar o site', 'Passar para abril');
  await falta.waitFor({ state: 'detached' });
  const aMais = () =>
    dto.steps
      .filter((s) => s.amount && s.month > '2027-03')
      .reduce((n, s) => n + s.amount - s.initial.amount, 0);
  await ate(() => Math.round(aMais()) === 14, 'os 14 km de março foram para a frente');
  await x.foto('abril-decidido');
  await B('Ver o plano inicial').click();
  await p.getByText('Plano inicial, como você guardou.').waitFor();
  await x.foto('inicial');
  await x.fechar();
}

passo('montar 2027 em dezembro, guardar, decidir janeiro, e acompanhar em abril');
await Promise.all(['pc', 'cel'].map(async (t) => acompanhar(t, await montar(t))));
await b.close();
assert.deepEqual(erros, [], 'sem erros no console');
console.log(`ok · capturas em ${CAPTURAS}`);
