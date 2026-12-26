// Captura a demo (LOCAL=1, em :4614). Uso: node olhar.cjs <pasta>
const { chromium } = require('playwright'); const O = process.argv[2];
(async () => { const b = await chromium.launch(); await Promise.all([['neutro', 'Escuro', 1280], ['cobra', 'Escuro', 1280], ['cor', 'Escuro', 1280], ['cobra', 'Claro', 1280], ['cobra', 'Escuro', 390], ['cor', 'Claro', 360]].map(async ([f, t, w]) => {
  const p = await b.newPage({ viewport: { width: w, height: 900 } }); p.on('pageerror', (e) => console.log('ERRO', e.message)); await p.goto('http://localhost:4614'); await p.waitForTimeout(600);
  const esc = async (g, n) => p.getByRole('radiogroup', { name: g }).getByRole('radio', { name: n }).click();
  await esc('Fundo', { neutro: 'Neutro', cobra: 'Cobrinha leve', cor: 'Cor cheia' }[f]); await esc('Tema', t);
  const cortes = await p.evaluate(() => { const r = []; if (document.documentElement.scrollWidth > innerWidth) r.push('largura ' + document.documentElement.scrollWidth); for (const w of document.querySelectorAll('.w-dentro')) if (w.scrollHeight > w.clientHeight + 1 || w.scrollWidth > w.clientWidth + 1) r.push(w.parentElement.getAttribute('aria-label') + ` ${w.scrollHeight - w.clientHeight}/${w.scrollWidth - w.clientWidth}`); return r; });
  if (cortes.length) console.log(f, t, w, cortes.join(' | ')); await p.screenshot({ path: `${O}/w_${f}_${t}_${w}.png`, fullPage: true });
  if (f === 'cobra' && w === 1280 && t === 'Escuro') { const c = p.locator('.cel'); await c.getByRole('button', { name: /^Concluir/ }).first().click(); await c.getByRole('button', { name: /^Beber água, hoje/ }).first().click(); console.log(await c.locator('em').first().innerText()); }
 })); await b.close(); })();
