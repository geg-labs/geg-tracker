/**
 * Hábitos, Objetivos e Revisão contra um Worker local: a conta vazia em dias difíceis (dia 1º, último dia, virada do
 * ano) e um caminho completo que sobrevive a recarregar. Mesmas variáveis de `fluxo.mjs`.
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
const VAZIO = {
  trackers: [],
  targets: [],
  entries: [],
  goals: [],
  items: [],
  steps: [],
  leisure: [],
  reviews: [],
};
const b = await chromium.launch();
const erros = [];
const passo = (s) => console.log(`· ${s}`);

const entrada = await b.newContext();
{
  const p = await entrada.newPage();
  await p.goto(URL);
  const status = await p.evaluate(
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
  assert.equal(status, 200, 'login');
}
const sessao = await entrada.storageState();

async function abrir(tela, { dia, vazio } = {}) {
  const ctx = await b.newContext({ viewport: TELAS[tela], storageState: sessao });
  const p = await ctx.newPage();
  p.setDefaultTimeout(6000);
  p.on('pageerror', (e) => erros.push(`${tela} ${dia}: ${e.message}`));
  p.on(
    'console',
    (m) => m.type() === 'error' && erros.push(`${tela} ${dia}: ${m.text().slice(0, 300)}`),
  );
  if (dia) await p.clock.setFixedTime(new Date(`${dia}T15:00:00Z`));
  if (vazio) {
    await p.route('**/api/v1/plan', (r) => r.fulfill({ json: VAZIO }));
    await p.route('**/api/v1/plan/batch', (r) => r.fulfill({ status: 204 }));
    await p.route('**/api/v1/tasks', (r) =>
      r.request().method() === 'GET'
        ? r.fulfill({ json: { tasks: [], notes: [], occurrences: [] } })
        : r.fallback(),
    );
  }
  await p.goto(URL);
  await p.locator('.geg-nav, .geg-lateral').locator('visible=true').first().waitFor();
  const ir = (nome) =>
    p
      .locator('.geg-nav, .geg-lateral')
      .getByRole('button', { name: nome })
      .locator('visible=true')
      .click();
  /** Sem número quebrado e sem nada além da largura. */
  const ver = async (onde) => {
    const txt = await p.locator('.moldura').innerText();
    assert.doesNotMatch(
      txt,
      /NaN|undefined|Infinity|Invalid|\bnull\b/,
      `${tela} ${dia} ${onde}: ${txt.slice(0, 200)}`,
    );
    const medir = () =>
      p
        .locator('.moldura')
        .evaluate((m) =>
          [...m.querySelectorAll('.mn *')]
            .filter(
              (x) =>
                !x.closest('.mn-dica, .mn-balao, .ex-mets, .nm-faixa') &&
                x.getBoundingClientRect().right > m.getBoundingClientRect().right + 1,
            )
            .map((x) => String(x.className.baseVal ?? x.className) || x.tagName),
        );
    let sobra = await medir();
    // O gráfico mede a caixa e se ajusta logo depois de aparecer.
    for (let k = 0; k < 10 && sobra.length; k++) {
      await p.waitForTimeout(100);
      sobra = await medir();
    }
    assert.deepEqual(sobra, [], `${tela} ${dia} ${onde}: passa da largura`);
  };
  const periodo = async (t) => {
    const b = p.locator('.nm-titulo');
    if (!(await b.getAttribute('aria-label')).endsWith(t)) await b.click();
  };
  const abas = async (onde) => {
    const n = await p.locator('.cabeca').getByRole('tab').count();
    for (let k = 0; k < n; k++) {
      await p.locator('.cabeca').getByRole('tab').nth(k).click();
      await ver(`${onde} ${k}`);
      // Revisão › Áreas: a lista abre uma área, mesmo sem nada nela.
      if (await p.getByRole('region', { name: 'Áreas', exact: true }).count()) {
        const areas = p.getByRole('region', { name: 'Áreas', exact: true }).getByRole('button');
        await areas.last().click();
        await p.getByRole('region', { name: 'Explorar' }).waitFor();
        await ver(`${onde} ${k} uma área`);
        await p.getByRole('button', { name: 'Todas as áreas' }).click();
        await areas.last().waitFor();
      }
    }
  };
  /** Todas as abas das três telas, por mês e por ano. */
  const tudo = async () => {
    await ir('Hábitos');
    await ver('Hábitos');
    await abas('Hábitos');
    for (const t of ['Objetivos', 'Revisão']) {
      await ir(t);
      await abas(t);
      await periodo('do ano');
      await abas(`${t} anual`);
      await periodo('do mês');
    }
  };
  const foto = async (nome) => {
    await p.waitForTimeout(350);
    await p.screenshot({ path: join(CAPTURAS, `plano-${nome}-${tela}.png`) });
  };
  return { p, ctx, ir, ver, tudo, foto, periodo };
}

passo('conta vazia: todas as abas, no meio do mês, no dia 1º, no último dia e em janeiro');
await Promise.all(
  ['2026-12-25', '2027-01-01', '2026-12-31', '2027-02-28'].map(async (dia, k) => {
    const x = await abrir(k % 2 ? 'cel' : 'pc', { dia, vazio: true });
    await x.tudo();
    if (!k)
      for (const t of ['Hábitos', 'Objetivos', 'Revisão']) {
        await x.ir(t);
        await x.foto(`vazio-${t}`);
      }
    await x.ctx.close();
  }),
);

passo('criar hábito e objetivo, registrar e recarregar: tudo continua lá');
const s = Date.now().toString(36);
const HAB = `Hábito ${s}`;
const OBJ = `Objetivo ${s}`;
const x = await abrir('pc');
const { p } = x;
const B = (name, o = {}) => p.getByRole('button', { name, ...o });
const salvo = () => p.waitForResponse((r) => r.url().endsWith('/plan/batch') && r.status() === 204);
await x.ir('Hábitos');
await B('Novo hábito').click();
await p.getByLabel('Nome do hábito').fill(HAB);
let ok = salvo();
await B('Criar', { exact: true }).click();
await ok;
ok = salvo();
await B(`${HAB} hoje`).click();
await ok;
await x.ir('Objetivos');
await B('Novo objetivo').click();
await p.getByLabel('Nome do objetivo').fill(OBJ);
await p.locator('.janela').getByRole('button', { name: 'Tarefa', exact: true }).click();
await p.getByLabel('Título da tarefa').fill(`Tarefa ${s}`);
await p.locator('.janela').getByRole('button', { name: 'Criar', exact: true }).click();
await p.getByLabel('Título da tarefa').fill(`Ler 10 páginas ${s}`);
await p.locator('.janela').getByRole('button', { name: 'Criar', exact: true }).click();
ok = salvo();
await B('Criar objetivo').click();
await ok;
await p.reload();
await x.ir('Objetivos');
await B(`Abrir ${OBJ}`).click();
// A tarefa do objetivo abre no mesmo detalhe de Tarefas, que diz o objetivo e muda o prazo.
await B(`Tarefa ${s}`, { exact: true }).click();
assert.match(await p.locator('.dtc .db-objetivo').innerText(), new RegExp(OBJ));
await B('Prazo: vazio').click();
ok = p.waitForResponse((r) => r.url().includes('/tasks') && r.request().method() !== 'GET');
await p.locator('.painel').getByText('Amanhã', { exact: true }).click();
await ok;
await x.foto('objetivo');
await B('Fechar detalhe').click();
assert.ok(
  await p.evaluate(
    async (t) =>
      (await (await fetch('/api/v1/tasks')).json()).tasks.some((y) => y.title === t && y.deadline),
    `Tarefa ${s}`,
  ),
  'o item do objetivo é uma tarefa da conta',
);
await x.ir('Hábitos');
assert.equal(await B(`${HAB} hoje`).getAttribute('aria-pressed'), 'true');
await x.foto('habito');
await x.tudo();

passo('no celular, com dados, em outro dia: o dia seguinte e o próximo mês');
const daqui = (d) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
await Promise.all(
  [undefined, daqui(1), daqui(32)].map(async (dia, k) => {
    const c = await abrir('cel', { dia });
    await c.tudo();
    if (!k) {
      await c.ir('Objetivos');
      await c.p.locator('.nm-nome').click();
      await c.foto('periodo');
    }
    if (k === 1) {
      await c.ir('Hábitos');
      await c.p.getByText(HAB).waitFor();
      await c.foto('janeiro');
      await c.ir('Revisão');
      await c.foto('janeiro-revisao');
    }
    await c.ctx.close();
  }),
);

passo('excluir o que foi criado');
await x.ir('Objetivos');
// Direto na lista: nome, e um item que sai e volta com Desfazer.
await B(`Abrir ${OBJ}`).click();
ok = salvo();
await p.getByLabel(`Nome de Ler 10 páginas ${s}`).fill(`Ler 12 páginas ${s}`);
await ok;
await B(`Mais ações de Tarefa ${s}`).click();
ok = salvo();
await p.getByRole('menuitem', { name: 'Remover do objetivo' }).click();
await ok;
ok = salvo();
await B('Desfazer').click();
await ok;
await p.reload();
await x.ir('Objetivos');
await B(`Abrir ${OBJ}`).click();
await p.getByLabel(`Nome de Ler 12 páginas ${s}`).waitFor();
await B(`Tarefa ${s}`, { exact: true }).waitFor();
await B(`Mais ações de ${OBJ}`).click();
ok = salvo();
await p.getByRole('menuitem', { name: 'Excluir' }).click();
await ok;
await x.ir('Hábitos');
// Aberto, a meta e o nome mudam ali mesmo, e recarregar mantém.
await B(`Abrir ${HAB}`).click();
ok = salvo();
await p.getByLabel(`Meta de ${HAB}`).fill('9');
await ok;
await x.foto('habito-aberto');
await p.reload();
await x.ir('Hábitos');
await B(`Abrir ${HAB}`).click();
assert.equal(await p.getByLabel(`Meta de ${HAB}`).inputValue(), '9');
await B(`Mais ações de ${HAB}`).click();
ok = salvo();
await p.getByRole('menuitem', { name: 'Excluir' }).click();
await ok;
await p.reload();
await x.ir('Hábitos');
assert.equal(await p.getByText(HAB).count(), 0);
// A tarefa fica: só o usuário a exclui.
const tarefa = await p.evaluate(async (t) => {
  const { tasks } = await (await fetch('/api/v1/tasks')).json();
  const x = tasks.find((y) => y.title === t);
  if (x) await fetch(`/api/v1/tasks/${x.id}`, { method: 'DELETE' });
  return !!x;
}, `Tarefa ${s}`);
assert.ok(tarefa, 'excluir o objetivo não exclui a tarefa');

await b.close();
assert.deepEqual(erros, [], 'sem erros no console');
console.log(`ok · capturas em ${CAPTURAS}`);
