// Capturas da demonstração da navegação. Antes: LOCAL=1 ../build.sh navegacao e um servidor em :4610 servindo local/.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1700, height: 1300 } });
  const erros = [];
  p.on('pageerror', (e) => erros.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  await p.goto('http://localhost:4610/');
  await p.waitForTimeout(700);
  const figs = p.locator('.molduras figure');
  const cel = () => figs.nth(0), desk = () => figs.nth(1);
  const out = process.argv[2] || '.';
  const marcar = async (r) => { await p.locator('.controles').getByRole('radio', { name: r, exact: true }).click(); await p.waitForTimeout(250); };
  const navD = () => desk().locator('.nav-lateral');
  const navC = () => cel().locator('.geg-nav');
  for (const tema of ['Escuro', 'Claro']) {
    await marcar(tema);
    for (const d of ['D1 · Barra', 'D2 · Fundo neutro', 'D3 · Cobrinha', 'D4 · Ponto']) {
      await marcar(d);
      await navD().screenshot({ path: `${out}/${tema}_${d.slice(0, 2)}_d.png` });
      await navC().screenshot({ path: `${out}/${tema}_${d.slice(0, 2)}_c.png` });
    }
  }
  // transições: quadros no meio do movimento (computador e celular)
  await marcar('Escuro');
  for (const d of ['D1 · Barra', 'D3 · Cobrinha']) {
    await marcar(d);
    for (const t of ['T1 · Desliza', 'T2 · Esmaece', 'T3 · Cobrinha rasteja', 'T4 · Riscado']) {
      await marcar(t);
      await desk().locator('.geg-lateral').getByRole('button', { name: 'Hábitos' }).click();
      for (const ms of [90, 180]) {
        await p.waitForTimeout(ms === 90 ? 90 : 90);
        await navD().screenshot({ path: `${out}/tr_${d.slice(0, 2)}_${t.slice(0, 2)}_${ms}.png` });
      }
      await p.waitForTimeout(700);
      await navD().screenshot({ path: `${out}/tr_${d.slice(0, 2)}_${t.slice(0, 2)}_fim.png` });
      await cel().locator('.geg-nav').getByRole('button', { name: 'Revisão' }).click();
      await p.waitForTimeout(150);
      await navC().screenshot({ path: `${out}/trc_${d.slice(0, 2)}_${t.slice(0, 2)}_150.png` });
      await p.waitForTimeout(700);
    }
  }
  // cores e logo
  for (const l of ['L1 · Sempre laranja', 'L2 · Segue a cor']) {
    await marcar(l);
    for (const c of ['Verde', 'Azul', 'Rosa']) {
      await marcar(c);
      await desk().screenshot({ path: `${out}/cor_${c}_${l.slice(0, 2)}.png` });
    }
  }
  await marcar('Laranja');
  // configurações gerais
  await desk().locator('.nav-config').click();
  await p.waitForTimeout(250);
  await desk().getByRole('button', { name: /Cor principal/ }).click();
  await p.waitForTimeout(200);
  await desk().screenshot({ path: `${out}/config_geral_d.png` });
  console.log(erros.join('\n') || 'sem erros');
  await b.close();
})();
