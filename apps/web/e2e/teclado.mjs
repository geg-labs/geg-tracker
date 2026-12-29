/* global document, getComputedStyle, DOMMatrix */
/** Atalhos do teclado (TAREFAS §7) e as áreas sem esperar o servidor. Mesmas variáveis do `fluxo.mjs`. */
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const { E2E_USUARIO: USUARIO, E2E_SENHA: SENHA } = process.env;
if (!USUARIO || !SENHA) {
  console.error('Defina E2E_USUARIO e E2E_SENHA.');
  process.exit(1);
}
const CAPTURAS = process.env.E2E_CAPTURAS ?? join(tmpdir(), 'geg-e2e');
mkdirSync(CAPTURAS, { recursive: true });
const passo = (s) => console.log(`· ${s}`);
const sufixo = Date.now().toString(36);
const [A, B, C] = ['um', 'dois', 'tres'].map((n) => `Tecla ${n} ${sufixo}`);

const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
p.setDefaultTimeout(8000);
const erros = [];
p.on('pageerror', (e) => erros.push(e.message));
await p.goto(process.env.E2E_URL ?? 'http://localhost:8787');
await p.getByLabel('Usuário').fill(USUARIO);
await p.getByLabel('Senha', { exact: true }).fill(SENHA);
await p.keyboard.press('Enter');
const conf = p.getByRole('button', { name: 'Configurações', exact: true });
await conf.waitFor();
await p.waitForTimeout(1200);

const tecla = async (...ks) => {
  for (const k of ks) await p.keyboard.press(k);
  await p.waitForTimeout(250);
};
const linha = (t) => p.locator('.ln[data-id]', { hasText: t }).first();
const foco = () => p.evaluate(() => document.activeElement.closest('.ln')?.innerText ?? '');
const status = (t) => linha(t).getAttribute('data-s');
const daApi = (t) =>
  p.evaluate(
    async (t) =>
      (await (await fetch('/api/v1/tasks')).json()).tasks.find((x) => x.title === t)?.status,
    t,
  );

passo('trocar de tela, Configurações, voltar e o painel do ?');
for (const [k, nome] of [
  ['3', 'Hábitos'],
  ['5', 'Revisão'],
  ['4', 'Objetivos'],
  ['1', 'Início'],
]) {
  await tecla(k);
  assert.equal(await p.locator('.geg-lateral [aria-current=page]').innerText(), nome);
}
await tecla('Control+,');
await p.getByRole('heading', { name: 'Configurações gerais' }).waitFor();
await tecla('?');
const painel = p.getByRole('dialog', { name: 'Atalhos do teclado' });
await painel.waitFor();
await p.screenshot({ path: join(CAPTURAS, 'atalhos.png') });
await tecla('2');
await tecla('Escape');
assert.equal(await painel.count(), 0);
await p.getByRole('heading', { name: 'Configurações gerais' }).waitFor();
await tecla('Escape');
await p.locator('.in-topo').waitFor();

passo('N de outra tela abre a criação; o que se escreve não vira atalho');
await tecla('3', 'n');
const titulo = p.getByLabel('Título da nova tarefa');
await titulo.waitFor();
for (const t of [C, B, A]) {
  await p.keyboard.type(t);
  await tecla('Enter');
}
await tecla('Escape');
await linha(A).waitFor();

passo('buscar, andar, concluir, desfazer e refazer');
await tecla('/');
await p.keyboard.type(sufixo);
await p.waitForTimeout(300);
assert.equal(await p.locator('.ln[data-id]').count(), 3);
await p.keyboard.press('Tab');
await linha(A).locator('.ln-abrir').focus();
await tecla('ArrowDown');
assert.match(await foco(), new RegExp(B));
await p.screenshot({ path: join(CAPTURAS, 'teclado-foco.png') });
await tecla('Space');
assert.equal(await status(B), 'done');
await tecla('Control+z');
assert.equal(await status(B), 'todo');
await tecla('Control+Shift+z');
assert.equal(await status(B), 'done');
await p.waitForTimeout(1500);
assert.equal(await daApi(B), 'done');
// Depois de recarregada pelo servidor, ainda desfaz.
await tecla('Control+z');
await p.waitForTimeout(1500);
assert.equal(await daApi(B), 'todo');

passo('selecionar com Shift, excluir e trazer de volta');
await linha(A).locator('.ln-abrir').focus();
await tecla('Shift+ArrowDown', 'Shift+ArrowDown');
assert.equal(await p.locator('.ln[data-sel]').count(), 3);
await tecla('Shift+ArrowUp');
assert.equal(await p.locator('.ln[data-sel]').count(), 2);
await tecla('Delete');
assert.equal(await p.locator('.ln[data-id]').count(), 1);
await tecla('Control+z');
assert.equal(await p.locator('.ln[data-id]').count(), 3);
await p.waitForTimeout(1500);
assert.equal(await daApi(A), 'todo');
await linha(A).locator('.ln-abrir').focus();
await tecla('Enter');
await p.locator('.dtc').waitFor();
await tecla('Escape');
assert.equal(await p.locator('.dtc').count(), 0);
await tecla('Control+a');
assert.equal(await p.locator('.ln[data-sel]').count(), 3);
await tecla('Escape');
assert.equal(await p.locator('.ln[data-sel]').count(), 0);

passo('no Início: concluir e desfazer; a seta da subtarefa aponta para baixo');
await linha(C).locator('.ln-abrir').focus();
await tecla('Shift+F10');
await p
  .getByRole('button', { name: /Adicionar subtarefa/ })
  .first()
  .click();
await p.keyboard.type(`Parte ${sufixo}`);
await tecla('Enter', 'Escape');
const seta = linha(C).locator('button.ln-exp');
await p.waitForTimeout(300);
const giro = () =>
  seta.locator('svg').evaluate((x) => {
    const c = getComputedStyle(x);
    const m = new DOMMatrix(c.transform === 'none' ? undefined : c.transform);
    return Math.round((Math.atan2(m.b, m.a) * 180) / Math.PI) + (parseFloat(c.rotate) || 0);
  });
assert.equal(await seta.getAttribute('aria-expanded'), 'true');
assert.equal(await giro(), 90);
await linha(C).locator('.ln-abrir').focus();
await tecla('ArrowLeft');
assert.equal(await seta.getAttribute('aria-expanded'), 'false');
await tecla('ArrowRight', 'ArrowRight');
assert.match(await foco(), /Parte/);
await tecla('ArrowLeft');
assert.match(await foco(), new RegExp(C));
await tecla('Control+a', 'Delete');
await p.waitForTimeout(1500);
assert.equal(await daApi(A), undefined);

passo('subtarefas: prioridade da mãe, soma do tempo e arrastar');
await tecla('2');
await p.getByRole('button', { name: 'Nova tarefa' }).first().click();
await p.keyboard.type(`Mãe ${sufixo}`);
await tecla('Enter', 'Escape');
const M = `Mãe ${sufixo}`;
await linha(M).locator('.ln-prio button').click();
await p.getByRole('menuitemradio', { name: /Alta/ }).last().click();
await linha(M).locator('.ln-abrir').focus();
await tecla('Shift+F10');
await p
  .getByRole('button', { name: /Adicionar subtarefa/ })
  .first()
  .click();
const partes = ['Um', 'Dois', 'Três'].map((x) => `${x} ${sufixo}`);
for (const x of partes) {
  await p.keyboard.type(x);
  await tecla('Enter');
}
await tecla('Escape');
const numero = (t) => linha(t).locator('.pr').innerText();
const n0 = await numero(M);
assert.match(n0, /\d/);
for (const x of partes) assert.equal(await numero(x), n0);
const ordem = () =>
  p
    .locator('.ln[data-nivel="1"] .ln-abrir')
    .allInnerTexts()
    .then((xs) => xs.map((x) => x.split(' ')[0]).join());
assert.equal(await ordem(), 'Um,Dois,Três');
const c3 = await linha('Três').boundingBox();
const c1 = await linha('Um').boundingBox();
await p.mouse.move(c3.x + 200, c3.y + c3.height / 2);
await p.mouse.down();
await p.mouse.move(c3.x + 200, c3.y - 10, { steps: 4 });
await p.screenshot({ path: join(CAPTURAS, 'arrastar.png') });
await p.mouse.move(c3.x + 200, c1.y + 4, { steps: 6 });
await p.mouse.up();
assert.equal(await ordem(), 'Três,Um,Dois');
assert.equal(await p.locator('.dtc').count(), 0);
await linha('Três').locator('.ln-abrir').focus();
await p.waitForTimeout(100); // duas ações coladas contam como uma no desfazer
await tecla('Alt+ArrowDown');
assert.equal(await ordem(), 'Um,Três,Dois');
assert.match(await foco(), /Três/);
await tecla('Control+z');
assert.equal(await ordem(), 'Três,Um,Dois');
await p.waitForTimeout(1500);
await p.reload();
await p
  .getByRole('tab', { name: 'Todas' })
  .or(p.getByRole('button', { name: 'Todas' }))
  .first()
  .click();
await linha(M).locator('button.ln-exp').click();
assert.equal(await ordem(), 'Três,Um,Dois');
// Com outra prioridade, sai do grupo; o tempo da mãe é a soma até ela ter o seu.
for (const [t, v] of [
  ['Um', '45'],
  ['Dois', '50'],
]) {
  await linha(t).locator('.ln-abrir').click();
  await p
    .locator('.dtc')
    .getByRole('button', { name: /^Tempo/ })
    .click();
  await p.getByRole('spinbutton', { name: 'Quanto tempo leva' }).fill(v);
  await tecla('Enter', 'Escape');
}
await linha(M).locator('.ln-abrir').click();
const tempo = p.locator('.dtc').getByRole('button', { name: /^Tempo/ });
assert.match(await tempo.getAttribute('aria-label'), /1 h 35 min, soma das subtarefas/);
await p.screenshot({ path: join(CAPTURAS, 'soma.png') });
await tempo.click();
await p.getByRole('button', { name: '2 h', exact: true }).click();
assert.match(await tempo.getAttribute('aria-label'), /: 2 h$/);
await p.getByText('Usar a soma das subtarefas').click();
assert.match(await tempo.getAttribute('aria-label'), /1 h 35 min/);
await tecla('Escape');
assert.equal(await p.locator('.dtc').count(), 0);
await linha(M).locator('.ln-abrir').focus();
await tecla('Delete');
await p.waitForTimeout(1500);

passo('áreas: criar e excluir aparecem na hora, mesmo com a rede lenta');
await p.route('**/api/v1/categories**', async (r) => {
  await new Promise((x) => setTimeout(x, 1200));
  await r.continue();
});
await tecla('Control+,');
const n = await p.locator('.ar-linha').count();
await p.getByRole('button', { name: 'Nova área', exact: true }).click();
await p.waitForTimeout(150);
assert.equal(await p.locator('.ar-linha').count(), n + 1);
await p.keyboard.type(`Área ${sufixo}`);
await p.keyboard.press('Enter');
const marca = p.getByRole('button', { name: `Ícone e cor de Área ${sufixo}` });
await marca.click();
await p.waitForTimeout(250);
assert.equal(await marca.locator('svg').evaluate((x) => getComputedStyle(x).rotate), 'none');
await p.screenshot({ path: join(CAPTURAS, 'area-icone.png') });
await tecla('Escape');
// Criar, gravar o nome e recarregar, um depois do outro.
await p.waitForTimeout(5500);
assert.equal(await p.locator('.ar-linha').count(), n + 1);
await p.getByRole('button', { name: `Mais ações de Área ${sufixo}` }).click();
await p.getByRole('menuitem', { name: 'Excluir' }).click();
await p.waitForTimeout(150);
assert.equal(await p.locator('.ar-linha').count(), n);
await p.waitForTimeout(3500);
assert.equal(await p.locator('.ar-linha').count(), n);

await b.close();
assert.deepEqual(erros, []);
console.log(`ok · capturas em ${CAPTURAS}`);
