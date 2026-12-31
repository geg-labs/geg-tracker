/* global document */
/** Pra mim em Tempo livre (DOMAIN §5.14) e a criação do objetivo do ano. Mesmas variáveis do `fluxo.mjs`. */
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

const foto = async (n) => {
  await p.waitForTimeout(350);
  await p.screenshot({ path: join(CAPTURAS, `pm-${n}.png`) });
};
const ir = (n) =>
  p
    .locator('.geg-nav, .geg-lateral')
    .getByRole('button', { name: n })
    .locator('visible=true')
    .click();
const mim = () => p.getByRole('region', { name: 'Pra mim' });
const abrirTempo = async () => {
  await ir('Início');
  await p.getByRole('tab', { name: 'Tempo livre' }).click();
};
const salvo = (rota) =>
  Promise.all([
    p.waitForResponse((r) => r.url().includes(rota) && r.request().method() !== 'GET' && r.ok()),
    p.waitForTimeout(50),
  ]);

/** Sobras de uma vez que parou no meio. */
await p.evaluate(async () => {
  const { tasks } = await (await fetch('/api/v1/tasks')).json();
  for (const t of tasks.filter((x) => x.leisure))
    await fetch(`/api/v1/tasks/${t.id}`, { method: 'DELETE' });
  const { leisure } = await (await fetch('/api/v1/plan')).json();
  const headers = { 'content-type': 'application/json' };
  const enviar = (url, method, dado) =>
    fetch(`/api/v1${url}`, { method, headers, body: JSON.stringify(dado) });
  await enviar('/plan/batch', 'POST', { leisure: leisure.map((x) => ({ ...x, deleted: true })) });
  await enviar('/me/preferences', 'PATCH', { leisure: 'off' });
});
await p.reload();
await conf.waitFor();
await p.waitForTimeout(800);

passo('objetivo do ano: já abre no título, com prioridade e passo corrigido');
await ir('Objetivos');
const titulo = p.locator('.nm-titulo');
if ((await titulo.getAttribute('aria-label')).endsWith('do mês')) await titulo.click();
await foto('titulo');
await p.getByRole('tab', { name: 'Progresso' }).click();
await p.getByRole('button', { name: 'Novo objetivo do ano' }).click();
const O = `Ambiente ${sufixo}`;
await p.waitForTimeout(200);
await p.keyboard.type(O);
const janela = p.getByRole('dialog', { name: /Objetivo de/ });
assert.equal(await janela.getByLabel('Nome do objetivo').inputValue(), O);
await janela.getByRole('radio', { name: /^Passos/ }).click();
await janela.getByLabel('Novo passo').fill('Estruturar rodizio');
await janela.getByLabel('Novo passo').press('Enter');
await janela.getByRole('textbox', { name: 'Passo Estruturar rodizio' }).fill('Estruturar rodízio');
await janela.getByRole('button', { name: /Prioridade/ }).click();
await p
  .getByRole('menuitemradio', { name: /Muito alta/ })
  .or(p.locator('.op', { hasText: 'Muito alta' }))
  .first()
  .click();
await foto('objetivo');
let espera = salvo('/plan/batch');
await janela.getByRole('button', { name: 'Criar objetivo' }).click();
await espera;
const doAno = await p.evaluate(async (t) => {
  const d = await (await fetch('/api/v1/plan')).json();
  const g = d.goals.find((x) => x.title === t);
  return { prio: g.priority, passos: d.steps.filter((s) => s.goalId === g.id).map((s) => s.title) };
}, O);
assert.deepEqual(doAno, { prio: 1, passos: ['Estruturar rodízio'] });

passo('desligado, Tempo livre fica como sempre; ligado, as duas partes');
await abrirTempo();
assert.equal(await mim().count(), 0);
await conf.click();
await p.getByRole('button', { name: /^Pra mim/ }).click();
espera = salvo('/preferences');
await p.getByRole('radio', { name: 'Ligado', exact: true }).click();
await espera;
await foto('config');
await abrirTempo();

passo('começar por ideias, adicionar, fazer e desfazer');
await foto('comecar');
for (const n of ['ler', 'caminhar', 'cozinhar'])
  await mim()
    .getByRole('button', { name: `Gosto de ${n}` })
    .click();
await mim().getByRole('button', { name: 'Adicionar' }).click();
await p.getByRole('textbox', { name: 'Nome' }).fill('Conhecer o café novo');
await p.getByText('É uma vez só').click();
await foto('forma');
await p.getByRole('button', { name: 'Salvar' }).click();
await mim().getByRole('button', { name: 'Pronto' }).click();
const sugestoes = () => mim().getByRole('list', { name: 'Sugestões' }).locator('.pm-tit');
assert.deepEqual(await sugestoes().allInnerTexts(), ['Ler', 'Caminhar', 'Conhecer o café novo']);
await mim().getByRole('button', { name: 'Fiz: Ler' }).click();
assert.ok(!(await sugestoes().allInnerTexts()).includes('Ler'));
await p.getByRole('button', { name: 'Desfazer' }).click();
assert.equal((await sugestoes().allInnerTexts())[0], 'Ler');

passo('tarefa marcada aparece nas duas, e concluir tira das duas');
const T = `Plantar os temperos ${sufixo}`;
await ir('Tarefas');
await p.waitForTimeout(300);
await p.keyboard.press('n');
await p.waitForTimeout(200);
await p.keyboard.type(T);
espera = salvo('/tasks');
await p.keyboard.press('Enter');
await espera;
await p.keyboard.press('Escape');
await p.locator('.ln[data-id]', { hasText: T }).first().click({ button: 'right' });
await foto('menu');
espera = salvo('/tasks/');
await p.getByRole('menu').getByText('Pra mim').click();
await espera;
await p.locator('.ln[data-id]', { hasText: T }).first().locator('.ln-abrir').click();
const marca = p.getByRole('button', { name: 'Pra mim', exact: true });
assert.equal(await marca.getAttribute('aria-pressed'), 'true');
await foto('detalhe');
await p.reload();
await conf.waitFor();
await p.waitForTimeout(800);
await abrirTempo();
await mim()
  .getByRole('button', { name: /Ver todas/ })
  .click();
await mim().getByText(T).waitFor();
await foto('duas');
await mim()
  .getByRole('button', { name: /Ver só três/ })
  .click();
await foto('tres');
await mim()
  .getByRole('button', { name: /Ver todas/ })
  .click();
const marcada = mim().locator('.ln[data-id]', { hasText: T });
await marcada.hover();
await marcada.getByRole('button', { name: `Concluir ${T}` }).click();
await mim().getByText(T).waitFor({ state: 'detached' });

passo('no celular, uma embaixo da outra, sem sobrar');
await p.setViewportSize({ width: 375, height: 812 });
await p.waitForTimeout(500);
await abrirTempo();
await foto('celular');
await ir('Objetivos');
await foto('celular-objetivos');
await ir('Revisão');
await foto('celular-revisao');
assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 376));

passo('arrumar o que criou');
await p.evaluate(async (t) => {
  const m = { method: 'POST', headers: { 'content-type': 'application/json' } };
  const d = await (await fetch('/api/v1/plan')).json();
  await fetch('/api/v1/plan/batch', {
    ...m,
    body: JSON.stringify({
      leisure: d.leisure.map((x) => ({ ...x, deleted: true })),
      goals: d.goals.filter((g) => g.title === t).map((g) => ({ ...g, deleted: true })),
    }),
  });
  await fetch('/api/v1/me/preferences', {
    ...m,
    method: 'PATCH',
    body: JSON.stringify({ leisure: 'off' }),
  });
}, O);
assert.deepEqual(erros, []);
await b.close();
console.log('ok');
