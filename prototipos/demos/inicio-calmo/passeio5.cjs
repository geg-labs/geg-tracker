/* Percorre a rodada 5 (T a Y e os sete lugares dos hábitos). Uso: node passeio5.cjs PASTA (com `local` servido em :4610). */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const pasta = process.argv[2] ?? '/tmp';
(async () => {
  const b = await chromium.launch();
  const erros = [];
  const abrir = async (letra, vista = 'Computador', tema = 'Claro') => {
    const p = await b.newPage({ viewport: { width: 1300, height: 1300 } });
    p.setDefaultTimeout(5000);
    p.on('pageerror', (e) => erros.push(String(e)));
    p.on('console', (m) => m.type() === 'error' && erros.push(m.text().slice(0, 300)));
    await p.goto('http://localhost:4610/');
    for (const r of [vista, tema]) await p.locator('.pz-ctl').getByRole('radio', { name: r, exact: true }).click();
    await p.locator('.pz-props').getByRole('button', { name: new RegExp(`^${letra} ·`) }).click();
    const lugar = (n) => p.getByRole('group', { name: 'Hábitos', exact: true }).getByRole('button', { name: new RegExp(`^${n} ·`) }).click();
    const foto = (n) => p.locator('.pz-palco').screenshot({ path: `${pasta}/x_${n}.png` });
    return { p, lugar, foto, calma: () => p.waitForTimeout(450), plano: p.getByRole('region', { name: 'Plano de hoje' }) };
  };
  const faixa = (p, t) => p.locator('.v-faixa > [role=group] > button', { hasText: t });
  const replan = (vista) => async () => {
    const { p, foto, calma } = await abrir('T', vista);
    await faixa(p, 'Replanejar').click(); await calma();
    const l = p.locator('.v-rep', { hasText: 'Responder e-mail' });
    await l.getByText('Planejada para seg, 14').waitFor();
    const escolher = async (t) => { await l.locator('.v-dia').click(); await p.locator('.painel, .folha').getByText(t, { exact: true }).click(); await calma(); };
    await escolher('Amanhã');
    await l.getByText('Foi para amanhã').waitFor();
    assert.equal(await p.locator('.v-rep').count(), 7, 'continua na lista');
    assert.equal(await faixa(p, 'Replanejar').locator('small').textContent(), '6');
    await escolher('Hoje');
    await l.getByText('Foi para hoje').waitFor();
    await foto(`replan_${vista}`);
    await l.getByText('Desfazer').click();
    await l.getByText('Planejada para seg, 14').waitFor();
    await escolher('Amanhã');
    await faixa(p, 'Replanejar').click(); await faixa(p, 'Replanejar').click(); await calma();
    assert.equal(await p.locator('.v-rep').count(), 6, 'sai ao fechar e abrir');
    await p.getByText('Sugerir um dia para todas').click(); await calma();
    await p.getByText('Todas têm um novo dia').waitFor();
    assert.equal(await p.locator('.v-rep').count(), 6);
  };
  const grupos = {
    'replanejar no computador': replan('Computador'),
    'replanejar no celular': replan('Celular'),
    async 'acrescentar igual a Tarefas'() {
      const { p, plano } = await abrir('U');
      await plano.getByRole('button', { name: 'Nova tarefa' }).click();
      await plano.getByRole('group', { name: 'Propriedades da nova tarefa' }).waitFor();
      await plano.getByLabel('Título da nova tarefa').fill('Tarefa nova'); await p.keyboard.press('Enter');
      await plano.locator('.r-li', { hasText: 'Tarefa nova' }).waitFor();
    },
    async 'semana: sozinha na tela, troca de semana'() {
      for (const [l, bt] of [['T', '.v-faixa button'], ['V', '.v-trecho'], ['W', '.v-blocos button']]) {
        const { p, calma, foto } = await abrir(l);
        await p.locator(bt, { hasText: /semana/i }).first().click(); await calma();
        assert.equal(await p.locator('.v-dias > section').count(), 7);
        assert.equal(await p.getByRole('region', { name: 'Plano de hoje' }).count(), 0);
        if (l === 'T') { await foto('semana'); await p.getByLabel('Sete dias depois').click(); await p.getByText(/qua, 23 a/).waitFor(); }
        await p.close();
      }
    },
    async 'tempo livre: apontar não muda a altura; + põe no plano'() {
      const { p, plano, calma } = await abrir('T');
      const antes = await plano.locator('.r-li').count();
      await faixa(p, 'Tempo livre').click(); await calma();
      const ls = p.locator('.v-aberta .r-li');
      for (let i = 0; i < await ls.count(); i++) {
        const h = (await ls.nth(i).boundingBox()).height;
        await ls.nth(i).hover(); await p.waitForTimeout(60);
        assert.equal((await ls.nth(i).boundingBox()).height, h);
      }
      await p.locator('.v-aberta .u-mais').first().click(); await calma();
      assert.equal(await plano.locator('.r-li').count(), antes + 1);
    },
    async 'hábitos: completo ainda mostra a ação ao apontar; toque tem resposta; sono alinhado'() {
      const { p, foto, calma } = await abrir('U', 'Computador', 'Escuro');
      const h = (n) => p.locator('.u-habs .hb-an', { hasText: n });
      const acao = (n) => h(n).locator('.u-acao');
      await h('Alongar').locator('.hb-marca').click();
      assert.equal(await h('Alongar').locator('.hb-onda').count(), 1);
      await p.mouse.move(0, 0); await h('Alongar').locator('.hb-marca').hover(); await calma();
      const [op, cor, fundo] = await acao('Alongar').evaluate((e) => [getComputedStyle(e).opacity, getComputedStyle(e).stroke, getComputedStyle(e.parentElement.querySelector('.hb-arco')).fill]);
      assert.equal(op, '1'); assert.notEqual(cor, fundo);
      await p.locator('.u-habs').screenshot({ path: `${pasta}/x_hover.png` });
      await h('Sono').locator('.hb-marca').click(); await calma();
      const cs = await p.locator('.hb-escala button').evaluateAll((xs) => xs.map((x) => { const r = document.createRange(); r.selectNodeContents(x); const a = r.getBoundingClientRect(), c = x.getBoundingClientRect(); return Math.abs(a.x + a.width / 2 - c.x - c.width / 2); }));
      assert.ok(cs.every((x) => x < 1), `números no centro (${cs})`);
      await foto('sono');
      await p.locator('.hb-escala button').nth(1).click();
      await h('Sono').getByText('2 de 5').waitFor();
    },
    async 'os lugares dos hábitos registram'() {
      const { p, lugar } = await abrir('T');
      const alvo = { 1: '.u-habs', 2: '.v-pilulas', 3: '.v-hablinhas', 4: '.v-faltam', 5: '.v-barra', 7: '.v-grade' };
      let quer = 0;
      for (const [n, sel] of Object.entries(alvo)) {
        await lugar(n);
        const m = p.locator(sel).locator('li', { hasText: 'Água' }).locator('.hb-marca, .v-pil-b').first();
        await m.scrollIntoViewIfNeeded(); await m.click(); quer += 1;
        assert.equal(await faixa(p, 'Hábitos').count(), 0, 'sai da faixa quando tem outro lugar');
      }
      await lugar(6); await p.locator('.v-habbt').click();
      await p.locator('.v-aberta').getByText('1,75 de 2 L').waitFor();
      assert.equal(quer, 6);
    },
    async 'dias no topo e linhas que abrem'() {
      const { p, calma } = await abrir('X');
      await p.locator('.v-tempo button', { hasText: '18' }).click();
      await p.locator('.r-li', { hasText: 'Revisão semanal' }).waitFor();
      await p.getByRole('button', { name: 'Nova tarefa' }).click();
      await p.getByLabel('Título da nova tarefa').fill('Para sexta'); await p.keyboard.press('Enter');
      await p.locator('.r-li', { hasText: 'Para sexta' }).waitFor();
      await p.locator('.pz-props').getByRole('button', { name: /^Y ·/ }).click();
      for (const t of ['Tempo livre', 'Feitas hoje']) await p.locator('.v-linhas button', { hasText: t }).first().click();
      await calma();
      assert.equal(await p.locator('.v-dentro').count(), 2);
    },
    async 'celular: sem rolagem lateral em nenhuma'() {
      const { p, lugar } = await abrir('T', 'Celular', 'Escuro');
      const ok = async (q) => { const n = await p.locator('.k').first().evaluate((e) => e.scrollWidth - e.clientWidth); assert.ok(n <= 0, `${q}: ${n}`); };
      for (const l of 'TUVWXY') { await p.locator('.pz-props').getByRole('button', { name: new RegExp(`^${l} ·`) }).click(); await ok(l); }
      for (const n of [1, 2, 3, 4, 5, 6, 7]) { await lugar(n); await ok(n); }
    },
  };
  let falhas = 0;
  await Promise.all(Object.entries(grupos).map(async ([n, f]) => {
    try { await f(); console.log('ok ·', n); } catch (e) { falhas++; console.log('FALHOU ·', n, '\n', String(e.message).slice(0, 600)); }
  }));
  assert.deepEqual(erros, []);
  await b.close();
  process.exit(falhas ? 1 : 0);
})();
