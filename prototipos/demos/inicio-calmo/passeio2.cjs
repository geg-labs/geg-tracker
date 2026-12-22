// Um dia comum na rodada 2, no celular, sem arrastar: planeja, conclui três, adia uma, marca dois hábitos. Conta os toques.
// Depois confere os fluxos próprios de H, J, K e L no computador. Uso: node passeio2.cjs <saída>
const { chromium } = require('playwright');
const assert = require('node:assert');
const out = process.argv[2] || '.';
async function abrir(b, vista) {
  const p = await b.newPage({ viewport: { width: 1300, height: 1250 } });
  p.setDefaultTimeout(4000);
  p.erros = [];
  p.on('pageerror', (e) => p.erros.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && p.erros.push(m.text()));
  await p.goto('http://localhost:4610/');
  await p.locator('.pz-ctl').getByRole('radio', { name: vista, exact: true }).click();
  p.k = p.locator('.k');
  p.ir = async (l, m = 'Abrindo o dia') => {
    await p.locator('.pz-props').getByRole('button', { name: new RegExp(`^${l} ·`) }).click();
    await p.locator('.pz-momentos').getByRole('button', { name: m, exact: true }).click();
    await p.locator('.pz-ctl').getByRole('button', { name: 'Recomeçar' }).click();
    await p.waitForTimeout(150);
  };
  p.bt = (n) => p.k.getByRole('button', { name: n, exact: true });
  return p;
}
const ok = 'Está bom assim';
(async () => {
  const b = await chromium.launch();
  const toques = async () => {
    const p = await abrir(b, 'Celular');
    const planejar = { F: ['sete pedem um dia', ok], G: [/pedem um dia/, ok], H: [], I: [ok], J: null, K: [ok], L: ['Começar'] };
    for (const l of 'FGHIJKL') {
      await p.ir(l);
      let n = 0;
      const t = async (loc) => { await loc.first().click(); n++; await p.waitForTimeout(60); };
      const achar = (x) => (typeof x === 'string' ? p.bt(x) : p.k.getByRole('button', { name: x }));
      if (planejar[l]) for (const x of planejar[l]) await t(achar(x));
      else { await t(p.k.locator('[data-q="antes"] > button')); await t(p.bt('Espalhar pelos dias')); }
      const plan = n;
      for (const x of ['Pagar aluguel novembro', 'Escolher fornecedor das flores', 'Ligar para a vó']) {
        if (!(await p.bt(`Concluir ${x}`).count())) await t(p.k.locator('.j-hoje'));
        await t(p.bt(`Concluir ${x}`)); await p.waitForTimeout(480);
      }
      await t(p.bt('Revisar PR do módulo de pagamentos')); await t(p.k.locator('.d-acoes').getByRole('button', { name: 'amanhã', exact: true }));
      if (!(await p.bt('Alongar').count())) await t(p.k.getByRole('button', { name: /hábitos faltam/ }));
      for (const x of ['Alongar', 'Ler 20 páginas']) await t(p.bt(x));
      assert.equal(await p.bt('Concluir Ligar para a vó').count(), 0);
      console.log(l, 'planejar', plan, '· dia inteiro', n);
    }
    return p.erros;
  };
  const fluxos = async () => {
    const p = await abrir(b, 'Computador');
    const { k } = p;
    // H: arrastar a linha, limite do que vence hoje, teclado, acrescentar
    await p.ir('H');
    const cima = () => k.locator('.h-cima .q-it').count(), al = k.getByRole('slider');
    const a0 = await cima(), r = await al.boundingBox();
    const cx = r.x + r.width / 2, cy = r.y + 14;
    await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx, cy - 170, { steps: 8 });
    await p.locator('.pz-palco').screenshot({ path: `${out}/q_H.png` });
    await p.mouse.up(); const a1 = await cima(); assert.ok(a1 < a0 && a1 >= 2, `${a0} ${a1}`);
    for (let i = 0; i < 6; i++) await p.bt('Cabe menos').click(); assert.equal(await cima(), 2);
    await al.focus(); await p.keyboard.press('ArrowDown'); assert.equal(await cima(), 3);
    await k.getByLabel('Acrescentar ao dia').fill('Comprar pão'); await p.keyboard.press('Enter'); await p.bt('Concluir Comprar pão').waitFor(); assert.equal(await cima(), 4);
    // J: arrastar para um dia que não tem nada
    await p.ir('J');
    await k.locator('.j').evaluate((e) => (e.parentElement.scrollTop = 9999)); await p.bt('Ligar para a vó').dragTo(k.locator('.j > section').filter({ hasText: 'livre' }).first()); await p.waitForTimeout(150);
    await p.locator('.pz-palco').screenshot({ path: `${out}/q_J.png` }); assert.equal(await p.bt('Concluir Ligar para a vó').count(), 0);
    // K: trocar um dia sugerido, aceitar, desfazer, aceitar, concluir tudo → amanhã abre
    await p.ir('K');
    await p.bt('Trocar o dia de Treinos').click(); await k.locator('.q-decisao .k-opcoes').getByRole('button', { name: 'sex 18' }).click();
    await p.bt('Trocar o dia de Pagar aluguel dezembro').click(); await p.locator('.pz-palco').screenshot({ path: `${out}/q_K.png` });
    await p.bt(ok).click(); assert.equal(await k.locator('[data-q="antes"]').count(), 0);
    await p.getByRole('button', { name: 'Desfazer' }).click(); await k.locator('[data-q="antes"]').waitFor();
    await k.locator('[data-q="antes"] > button').click(); await p.bt(ok).click();
    await p.waitForTimeout(100); await p.locator('.pz-palco').screenshot({ path: `${out}/q_K2.png` });
    await p.ir('K', 'Dia leve');
    while (await k.locator('[data-q="hoje"] .q-it:not([data-feita]) .k-caixa').count()) { await k.locator('[data-q="hoje"] .q-it:not([data-feita]) .k-caixa').first().click(); await p.waitForTimeout(500); }
    await p.locator('.pz-palco').screenshot({ path: `${out}/q_K3.png` }); assert.match(await k.innerText(), /Tudo feito por hoje/); assert.equal(await k.locator('[data-q="hoje"][data-aberto]').count(), 0);
    // L: começar, ver um dia, voltar à escolha; detalhe aberto
    await p.ir('L'); await p.bt('Começar').click(); await k.getByRole('button', { name: /^sex 18/ }).click(); await p.locator('.pz-palco').screenshot({ path: `${out}/q_L.png` });
    await k.getByRole('button', { name: /de fora$/ }).click(); await p.bt('Começar').waitFor();
    await p.bt('Sessão de fisioterapia').click(); await p.bt('Detalhes').click(); await p.waitForTimeout(350); await p.locator('.pz-palco').screenshot({ path: `${out}/q_det.png` });
    for (const l of 'FGHIJKL') for (const m of ['Dia combinado', 'Dia leve', 'Sem nada']) await p.ir(l, m);
    await p.ir('F'); await p.bt('sete pedem um dia').click(); await p.locator('.pz-palco').screenshot({ path: `${out}/q_F.png` });
    await p.screenshot({ path: `${out}/q_pag.png`, fullPage: true });
    return p.erros;
  };
  const r = await Promise.allSettled([toques(), fluxos()]);
  for (const x of r) console.log(x.status === 'fulfilled' ? x.value.join('\n') || 'ok, sem erros' : String(x.reason.stack).slice(0, 900));
  await b.close();
})();
