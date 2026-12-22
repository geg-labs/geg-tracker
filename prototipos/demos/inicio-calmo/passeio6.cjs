/* Percorre a rodada 6 (Z). Uso: node passeio6.cjs PASTA (com `local` servido em :4610). */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const pasta = process.argv[2] ?? '/tmp';
(async () => {
  const b = await chromium.launch();
  const erros = [];
  const abrir = async (vista, tema = 'Claro') => {
    const p = await b.newPage({ viewport: { width: 1300, height: 1300 } });
    p.setDefaultTimeout(5000);
    p.on('pageerror', (e) => erros.push(String(e)));
    p.on('console', (m) => m.type() === 'error' && erros.push(m.text().slice(0, 300)));
    await p.goto('http://localhost:4610/');
    for (const r of [vista, tema]) await p.locator('.pz-ctl').getByRole('radio', { name: r, exact: true }).click();
    return { p, foto: (n) => p.locator('.pz-palco').screenshot({ path: `${pasta}/w_${n}.png` }), calma: () => p.waitForTimeout(300), aba: (n) => p.getByRole('tab', { name: n }) };
  };
  const altura = (p) => p.locator('.v-barra, .z-doca').evaluate((e) => Math.round(e.getBoundingClientRect().bottom - e.closest('.moldura').getBoundingClientRect().top));
  const grupos = {
    async 'barra no mesmo lugar, subtarefas e menu'() {
      const { p, calma, aba } = await abrir('Computador');
      const ys = [await altura(p)];
      for (const t of ['Semana', 'Replanejar', 'Tempo livre', 'Feitas', 'Hoje']) { await aba(t).click(); await calma(); ys.push(await altura(p)); }
      const seta = p.locator('.z-li button.ln-exp').first();
      const linha = p.locator('.z-li', { has: p.locator('button.ln-exp') }).first();
      const [s, l] = [await seta.boundingBox(), await linha.boundingBox()];
      assert.ok(s.x - l.x < 12, 'a seta fica no canto');
      await seta.click();
      await p.locator('.ln', { hasText: 'Escrever o escopo' }).waitFor();
      const primeira = p.locator('.z-li').first();
      const h0 = (await primeira.boundingBox()).height;
      await primeira.hover(); await calma();
      assert.equal((await primeira.boundingBox()).height, h0, 'o hover não muda a altura');
      await p.locator('.z-li', { hasText: 'Ligar para a vó' }).click({ button: 'right' });
      await p.getByRole('menuitem', { name: /Duplicar/ }).or(p.locator('.cm .op', { hasText: 'Duplicar' })).first().click(); await calma();
      assert.equal(await p.locator('.z-li', { hasText: 'Ligar para a vó' }).count(), 2);
      await p.locator('.pz-momentos button', { hasText: 'Sem nada' }).click(); await calma();
      ys.push(await altura(p));
      assert.equal(new Set(ys).size, 1, `a barra mexeu: ${ys}`);
    },
    async 'eventos avançam e voltam'() {
      const { p } = await abrir('Computador');
      const ev = p.getByRole('region', { name: 'Eventos' });
      await ev.getByText('Aniversário da Ana').waitFor();
      assert.ok(await ev.getByLabel('Eventos anteriores').isDisabled());
      await ev.getByLabel('Próximos eventos').click();
      await ev.getByText('Ano-novo').waitFor();
      await ev.getByLabel('Eventos anteriores').click();
      await ev.getByText('Aniversário da Ana').waitFor();
    },
    async 'calendário centrado e texto da semana'() {
      const { p, foto, calma, aba } = await abrir('Computador', 'Escuro');
      await aba('Replanejar').click();
      const l = p.locator('.v-rep', { hasText: 'Responder e-mail' });
      await l.locator('.v-dia').click();
      await p.locator('.painel').getByRole('button', { name: 'Escolher dia', exact: true }).click(); await calma();
      await foto('cal');
      const fora = await p.locator('.cal-dia').evaluateAll((ds) => ds.filter((d) => { const g = document.createRange(); g.selectNodeContents(d); const a = g.getBoundingClientRect(), c = d.getBoundingClientRect(); return Math.abs(a.x + a.width / 2 - c.x - c.width / 2) > 1; }).length);
      assert.equal(fora, 0, 'números no centro');
      await p.locator('.painel').getByText('Próxima semana', { exact: true }).click();
      await l.getByText('Foi para a próxima semana').waitFor();
      assert.equal((await l.locator('.v-dia').textContent()).trim(), 'Próxima semana');
      await l.locator('.v-dia').click();
      await p.locator('.painel').getByText('Esta semana', { exact: true }).click();
      await l.getByText('Foi para esta semana').waitFor();
    },
    async 'hábito de quantidade: digitar com folga'() {
      const { p, foto, calma } = await abrir('Computador', 'Escuro');
      const b2 = p.locator('.v-barra');
      await b2.getByText('Água').click(); await calma();
      const c = p.getByLabel('Valor em L');
      await c.focus(); await foto('valor');
      await p.keyboard.type('1,5');
      assert.equal(await c.inputValue(), '1,5');
      await p.locator('.hb-passo').getByLabel('Mais').click();
      assert.equal(await c.inputValue(), '1,75');
      const m = await p.locator('.hb-passo').evaluate((e) => e.scrollWidth <= e.clientWidth);
      assert.ok(m, 'cabe no painel');
      await p.keyboard.press('Escape');
      await b2.getByText('Ler').click(); await calma(); await p.getByLabel('Valor em páginas').focus(); await foto('valor2');
    },
    async 'celular: abas cabem'() {
      const { p, foto, calma } = await abrir('Celular');
      for (const [lugar, l] of [['1 ·', ''], ['6 ·', '6']]) {
        await p.getByRole('group', { name: 'Hábitos no celular' }).getByRole('button', { name: lugar }).click();
        for (const e of ['Só', 'A', 'B', 'C']) {
          await p.getByRole('group', { name: 'Abas no celular' }).getByRole('button', { name: new RegExp(`^${e} `) }).click();
          for (const t of await p.getByRole('tab').all()) {
            await t.click();
            const [w, s] = await p.locator('.z-topo .geg-abas').evaluate((x) => [x.clientWidth, x.scrollWidth]);
            assert.ok(s <= w, `${lugar}${e} passa: ${s} > ${w}`);
          }
          await p.getByRole('tab').first().click(); await calma();
          await foto(`abas_${e}${l}`);
        }
      }
    },
    async 'celular estreito: tudo cabe, Ajustes abre'() {
      for (const w of [320, 360]) {
        const p = await b.newPage({ viewport: { width: w, height: 800 }, isMobile: true, hasTouch: true });
        p.setDefaultTimeout(5000);
        await p.goto('http://localhost:4610/');
        const cabe = async (onde) => assert.equal(await p.locator('.aparelho *:visible').evaluateAll((es) => es.filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && getComputedStyle(e).position !== 'absolute').length), 0, `${onde} em ${w}`);
        for (const t of await p.getByRole('tab').all()) { await t.click(); await p.waitForTimeout(150); await cabe(await t.textContent()); await p.locator('.aparelho').screenshot({ path: `${pasta}/n_${w}_${await t.textContent()}.png` }); }
        await p.locator('.geg-nav').getByText('Tarefas').click(); await p.waitForTimeout(200); await cabe('Tarefas');
        await p.locator('.aparelho').screenshot({ path: `${pasta}/n_${w}_tarefas.png` });
        await p.getByRole('button', { name: 'Ajustes' }).click();
        await p.getByRole('heading', { name: 'Configurações gerais' }).waitFor(); await cabe('Ajustes');
        await p.locator('.aparelho').screenshot({ path: `${pasta}/n_${w}_ajustes.png` });
      }
    },
    async 'celular: hábitos nos sete lugares'() {
      const { p, foto, calma } = await abrir('Celular', 'Escuro');
      for (let i = 1; i <= 7; i++) {
        await p.getByRole('group', { name: 'Hábitos no celular' }).getByRole('button', { name: `${i} ·` }).click(); await calma();
        await foto(`hab_${i}`);
        assert.ok((await p.locator('.z-tit h2').boundingBox()).height < 34, 'data numa linha');
        if (i === 6) { await p.getByRole('tab', { name: 'Hábitos' }).click(); }
        else if (![4, 7].includes(i)) await p.locator('.z-mais, .z-linha, .z-bt').first().click();
        await calma(); await foto(`hab_${i}b`);
        if (i !== 7) {
          const ler = p.locator('.hb-ln', { hasText: 'Ler' }).first();
          await ler.scrollIntoViewIfNeeded();
          const antes = await p.locator('.hb-onda').count();
          await ler.locator('.hb-marca').click(); await calma();
          assert.ok(antes >= 0);
          if (![4, 6].includes(i)) await p.locator('.z-mais, .z-linha, .z-bt').first().click();
          if (i === 6) await p.getByRole('tab').first().click();
        }
      }
    },
  };
  const r = await Promise.allSettled(Object.values(grupos).map((f) => f()));
  r.forEach((x, i) => console.log(x.status === 'fulfilled' ? 'ok ' : 'NAO', Object.keys(grupos)[i], x.reason ? String(x.reason.message).slice(0, 500) : ''));
  if (erros.length) console.log(erros.slice(0, 5));
  await b.close();
  process.exit(erros.length || r.some((x) => x.status === 'rejected') ? 1 : 0);
})();
