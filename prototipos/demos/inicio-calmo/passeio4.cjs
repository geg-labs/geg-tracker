/* Percorre a rodada 4 (R e S) como quem usa. Uso: node passeio4.cjs PASTA_DAS_CAPTURAS (com `local` servido em :4610). */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const pasta = process.argv[2] ?? '/tmp';
(async () => {
  const b = await chromium.launch();
  const erros = [];
  const abrir = async (letra, vista, tema = 'Claro') => {
    const p = await b.newPage({ viewport: { width: 1300, height: 1250 } });
    p.setDefaultTimeout(5000);
    p.on('pageerror', (e) => erros.push(String(e)));
    p.on('console', (m) => m.type() === 'error' && erros.push(m.text().slice(0, 300)));
    await p.goto('http://localhost:4610/');
    for (const r of [vista, tema]) await p.locator('.pz-ctl').getByRole('radio', { name: r, exact: true }).click();
    await p.locator('.pz-props').getByRole('button', { name: new RegExp(`^${letra} ·`) }).click();
    const aba = (t) => p.locator('.u-trilho button', { hasText: t });
    const foto = (n) => p.locator('.pz-palco').screenshot({ path: `${pasta}/q_${n}.png` });
    return { p, aba, foto, plano: p.getByRole('region', { name: 'Plano de hoje' }), calma: () => p.waitForTimeout(450) };
  };
  const grupos = {
    async 'computador: botões fixos, um assunto por vez, fecha no mesmo botão'() {
      const { p, aba, calma } = await abrir('R', 'Computador');
      const onde = () => p.locator('.u-trilho button').evaluateAll((xs) => xs.map((x) => { const r = x.getBoundingClientRect(); return [r.x, r.y].map(Math.round).join(); }).join(' '));
      const antes = await onde();
      for (const t of ['Replanejar', 'Próximos dias', 'Tempo livre', 'Feitas hoje']) {
        await aba(t).click(); await calma();
        assert.equal(await onde(), antes, `os botões não andam ao abrir ${t}`);
        assert.equal(await p.locator('.u-painel').count(), 1);
      }
      await aba('Feitas hoje').click();
      assert.equal(await p.locator('.u-painel').count(), 0);
    },
    async 'computador: atalhos da linha, sem fundo em andamento'() {
      const { p, plano, calma, foto } = await abrir('R', 'Computador');
      const l = plano.locator('.r-li', { hasText: 'Revisar PR' });
      await l.hover();
      await l.getByRole('button', { name: /^Começar Revisar PR/ }).click();
      await l.getByRole('button', { name: /^Parar Revisar PR/ }).waitFor();
      assert.equal(await l.evaluate((e) => getComputedStyle(e).backgroundColor), 'rgba(0, 0, 0, 0)');
      await foto('linha');
      const n = await plano.locator('.u-prog').textContent();
      await l.getByRole('button', { name: /^Concluir Revisar PR/ }).click(); await calma(); await calma();
      assert.equal(n, '1 de 7 feitas');
      assert.equal(await plano.locator('.u-prog').textContent(), '2 de 7 feitas');
    },
    async 'computador: replanejar mostra a origem, escolhe o dia e passa para a próxima'() {
      const { p, aba, calma } = await abrir('R', 'Computador');
      await aba('Replanejar').click(); await calma();
      const abertos = p.locator('.u-origem > [aria-expanded=true]');
      const um = await abertos.getAttribute('aria-label');
      assert.match(um, /Venceu|Planejada|Objetivo/);
      await p.locator('.u-dias .r-fd').nth(2).click(); await calma();
      assert.equal(await aba('Replanejar').locator('small').textContent(), '6');
      assert.equal(await abertos.count(), 1);
      assert.notEqual(await abertos.getAttribute('aria-label'), um);
      await p.getByText('Usar a sugestão em todas').click(); await calma();
      await p.getByText('Nenhuma tarefa ficou para trás.').waitFor();
    },
    async 'computador: tempo livre desmarca, aceita outro tempo e põe no plano'() {
      const { p, aba, plano, calma } = await abrir('R', 'Computador');
      await aba('Tempo livre').click(); await calma();
      const n = () => p.locator('.u-painel .r-li').count();
      const t = (x) => p.locator('.u-tempos').getByRole('button', { name: x, exact: true });
      const todas = await n();
      await t('15 min').click();
      assert.ok((await n()) < todas);
      await t('15 min').click();
      assert.equal(await n(), todas, 'tocar de novo desmarca');
      await t('Outro tempo').click();
      await p.getByLabel('Minutos').fill('10');
      assert.ok((await n()) < todas);
      await t('Qualquer').click();
      assert.equal(await n(), todas);
      const antes = await plano.locator('.r-li').count();
      await p.locator('.u-painel .u-mais').first().click(); await calma();
      assert.equal(await plano.locator('.r-li').count(), antes + 1);
    },
    async 'computador: hábito mostra + ou ✓ ao apontar e registra'() {
      const { p, foto } = await abrir('R', 'Computador', 'Escuro');
      const h = (n) => p.locator('.u-habs .hb-an', { hasText: n });
      await h('Diário').locator('.u-anel').hover(); await p.waitForTimeout(200);
      assert.equal(await h('Diário').locator('.u-acao').evaluate((e) => getComputedStyle(e).opacity), '1');
      await h('Água').locator('.u-anel').hover(); await p.waitForTimeout(200);
      await foto('habito');
      await h('Água').locator('.u-anel').click();
      await h('Água').getByText('0,5 de 2 L').waitFor();
    },
    async 'computador: vence hoje entra no plano; acrescentar; recolher pela esquerda'() {
      const { p, plano, aba, calma } = await abrir('R', 'Computador');
      await p.getByRole('region', { name: 'Vence hoje, fora do plano' }).locator('.u-mais').click(); await calma();
      await plano.locator('.r-li', { hasText: 'Mandar proposta' }).waitFor();
      assert.equal(await p.getByRole('region', { name: 'Vence hoje, fora do plano' }).count(), 0);
      await plano.getByLabel('Acrescentar tarefa ao plano').fill('Tarefa nova'); await p.keyboard.press('Enter');
      await plano.locator('.r-li', { hasText: 'Tarefa nova' }).waitFor();
      await aba('Próximos dias').click(); await calma();
      const amanha = p.locator('.u-rec').first();
      await amanha.getByRole('button', { name: /^Amanhã/ }).click();
      assert.equal(await amanha.locator('.r-li').count(), 0);
    },
    async 'celular: folha abre, registra e fecha'() {
      const { p, aba, calma, foto } = await abrir('S', 'Celular');
      await foto('cel');
      await aba('Hábitos').click(); await calma();
      await p.locator('.u-hablista .hb-an', { hasText: 'Diário' }).locator('.u-anel').click();
      await p.locator('.u-painel [aria-label=Fechar]').click();
      assert.equal(await aba('Hábitos').locator('small').textContent(), '2/6');
      await aba('Replanejar').click(); await calma();
      await p.locator('.u-dias .r-fd').first().click(); await calma();
      await p.locator('.folha-veu').click({ position: { x: 20, y: 20 } });
      assert.equal(await aba('Replanejar').locator('small').textContent(), '6');
      const larg = await p.locator('.k').first().evaluate((e) => e.scrollWidth - e.clientWidth);
      assert.ok(larg <= 0, `sem rolagem lateral (${larg})`);
    },
  };
  let falhas = 0;
  await Promise.all(Object.entries(grupos).map(async ([n, f]) => {
    try { await f(); console.log('ok ·', n); } catch (e) { falhas++; console.log('FALHOU ·', n, '\n', String(e.message).slice(0, 700)); }
  }));
  assert.deepEqual(erros, []);
  await b.close();
  process.exit(falhas ? 1 : 0);
})();
