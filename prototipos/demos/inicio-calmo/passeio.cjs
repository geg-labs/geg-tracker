// Usa cada proposta como uma pessoa usaria (tema claro) e confere o resultado. Mesma preparação de capturas.cjs.
const { chromium } = require('playwright');
const assert = require('node:assert');
(async () => {
  const b = await chromium.launch(), out = process.argv[2] || '.';
  const p = await b.newPage({ viewport: { width: 1300, height: 1150 } });
  p.setDefaultTimeout(4000);
  const erros = [];
  p.on('pageerror', (e) => erros.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  await p.goto('http://localhost:4610/');
  await p.waitForTimeout(500);
  const k = p.locator('.k'), foto = (n) => p.locator('.pz-palco').screenshot({ path: `${out}/${n}.png` });
  const ver = (r) => p.locator('.pz-ctl').getByRole('radio', { name: r, exact: true }).click();
  const ir = async (n) => { await p.getByRole('button', { name: n, exact: true }).click(); await p.waitForTimeout(400); };
  const bt = (n) => k.getByRole('button', { name: n, exact: true });
  await ver('Claro');
  // A: concluir e desfazer, decidir, tempo livre, dia da semana, detalhe
  await ir('A · Enxuta');
  await bt('Concluir Ligar para a vó').click(); await p.waitForTimeout(700); assert.equal(await bt('Concluir Ligar para a vó').count(), 0);
  await p.getByRole('button', { name: 'Desfazer' }).click(); await bt('Concluir Ligar para a vó').waitFor();
  await bt('Duas de dias anteriores para decidir').click(); await bt('30 min').click(); await foto('p_A');
  await k.locator('.k-decidir').getByRole('button', { name: 'Hoje' }).first().click(); await bt('Uma de dias anteriores para decidir').waitFor();
  await k.locator('.a-dias button').nth(5).click();
  await bt('Sessão de fisioterapia').click(); await p.waitForTimeout(400); await foto('p_A2');
  // B: depois, outro dia, gaveta, passos
  await ir('B · Palco'); const h = () => k.locator('.b-vez h2').innerText(); const t1 = await h();
  await bt('Depois').click(); assert.notEqual(await h(), t1);
  await bt('Outro dia').click(); const t2 = await h(); await bt('amanhã').click(); await p.waitForTimeout(100); assert.notEqual(await h(), t2);
  await k.locator('.b-lado ol button', { hasText: 'Mandar proposta' }).click(); assert.match(await h(), /Mandar proposta/);
  await k.getByRole('button', { name: /^Hábitos/ }).click(); await p.waitForTimeout(400); await foto('p_B');
  // C: abrir trechos e marcar hábito no texto
  await ir('C · Em palavras'); await bt('Marcar Alongar').click(); assert.equal(await bt('Marcar Alongar').count(), 0);
  await bt('seis estão planejadas').click(); await foto('p_C'); await bt('veja o que cabe').click(); await p.waitForTimeout(300); await foto('p_C2');
  await bt('a semana inteira').click(); await p.waitForTimeout(300); await foto('p_sem'); await bt('Voltar para hoje').click();
  // D: tocar, mover, arrastar, abrir antes
  await ir('D · Linha dos dias'); await bt('Revisar PR do módulo de pagamentos').click(); await k.locator('.d-acoes').waitFor(); await foto('p_D');
  await bt('Ligar para a vó').dragTo(k.locator('.d-dia').nth(2)); await p.waitForTimeout(200);
  assert.match(await k.locator('.d-dia').nth(2).innerText(), /Ligar para a vó/);
  await k.locator('.d-resumo').first().click(); await p.waitForTimeout(200); await foto('p_D2');
  // E: trocar escolha, começar, gaveta
  await ir('E · Combinado do dia'); await k.locator('.e-opcoes button').nth(3).click(); await k.locator('.e-opcoes button').nth(5).click();
  await bt('Começar o dia').click(); await k.getByRole('button', { name: /^Fora do combinado/ }).click(); await p.waitForTimeout(200); await foto('p_E');
  // celular, claro
  await p.setViewportSize({ width: 390, height: 1100 }); await ver('Celular');
  for (const n of ['A · Enxuta', 'C · Em palavras', 'D · Linha dos dias', 'E · Combinado do dia']) { await ir(n); await foto(`m_${n[0]}`); }
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await p.screenshot({ path: `${out}/m_pag.png`, fullPage: true });
  console.log(erros.join('\n') || 'passeio sem erros');
  await b.close();
})();
