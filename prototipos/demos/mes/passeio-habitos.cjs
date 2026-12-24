// Passeio por Hábitos (rodada 3), celular e computador em paralelo. Antes: LOCAL=1 ../build.sh mes e um servidor em :4610.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const out = process.argv[2] || '.';
async function passear(b, k) {
  const s = k ? 'd' : 'c';
  const p = await b.newPage({ viewport: { width: 1700, height: 1200 } });
  p.setDefaultTimeout(4000);
  const erros = [];
  p.on('pageerror', (e) => erros.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && !/fonts|ERR_/.test(m.text()) && erros.push(m.text()));
  await p.goto('http://localhost:4610/');
  const f = p.locator('.molduras figure').nth(k);
  await f.scrollIntoViewIfNeeded();
  const B = (name, o = {}) => f.getByRole('button', { name, ...o });
  const foto = async (nome) => { await p.waitForTimeout(400); await f.screenshot({ path: `${out}/${nome}_${s}.png` }); };
  const cabe = async (onde) => {
    const n = await f.locator('.moldura').evaluate((m) => { const l = m.getBoundingClientRect(); return [...m.querySelectorAll('.mn *, .janela *')].filter((x) => !x.closest('.mn-dica, .nm-faixa') && x.getBoundingClientRect().right > l.right + 1).map((x) => String(x.className.baseVal ?? x.className) || x.tagName); });
    assert.deepEqual(n, [], `${s}: nada passa da largura em ${onde}`);
  };
  const opcao = (name) => p.getByRole('radio', { name }).click();
  const lin = (nome) => f.locator('.hb-lin').filter({ hasText: nome }).first();
  await f.getByRole('heading', { name: 'Hábitos' }).waitFor();
  await lin('Escrever no diário').getByText('9 dias seguidos').waitFor();
  await foto('linha'); await cabe('linha');
  // hoje num toque, com quantidade e desfazer
  await B('Escrever no diário hoje').click(); await lin('Escrever no diário').getByText('10 dias seguidos').waitFor(); await lin('Escrever no diário').getByText('14 de 31').waitFor();
  await B('Mais 0,25 em Beber água').click(); await lin('Beber água').getByText('0,75 de 2 litros').waitFor(); await B('Desfazer').click(); await lin('Beber água').getByText('0,5 de 2 litros').waitFor();
  await B('Mais ações de Cozinhar em casa').click(); await f.getByRole('menuitem', { name: 'Pular hoje' }).click(); await lin('Cozinhar em casa').getByText('pulado hoje').waitFor();
  // abrir: calendário, sim ou não gira; quantidade abre o dia
  await B('Abrir Escrever no diário').click(); const cal = f.locator('.hb-dentro .mn-cal');
  await cal.getByRole('button', { name: '5', exact: true }).click(); await lin('Escrever no diário').getByText('15 de 31').waitFor();
  await cal.getByRole('button', { name: '5', exact: true }).click(); await cal.getByRole('button', { name: '5, pulado' }).waitFor(); await lin('Escrever no diário').getByText('14 de 31').waitFor();
  await cabe('aberto'); await foto('aberto');
  // com meta do dia: escrever, passo e limpar
  await B('Abrir Beber água').click(); await cal.getByRole('button', { name: '11', exact: true }).click(); const dia = f.getByRole('group', { name: 'Dia 11 de Beber água' });
  await dia.getByText('Faltam 1,25 litros').waitFor(); await cabe('dia'); await foto('dia'); await dia.getByRole('button', { name: 'Mais 0,25' }).click(); assert.equal(await dia.getByLabel('Quanto no dia 11').inputValue(), '1');
  await dia.getByRole('slider').fill('2'); await dia.getByText('Meta do dia cumprida').waitFor(); await lin('Beber água').getByText('12 de 25').first().waitFor();
  const alto = (await dia.boundingBox()).height; await dia.getByRole('button', { name: 'Limpar' }).click(); await lin('Beber água').getByText('11 de 25').first().waitFor(); assert.equal((await dia.boundingBox()).height, alto); if (!k) await f.getByRole('button', { name: 'Pronto' }).click(); assert.equal(await dia.count(), k);
  // sem meta do dia: soma no mês e pinta pela quantidade
  await B('Abrir Ler').click(); await cal.getByRole('button', { name: '12', exact: true }).click(); await f.getByLabel('Quanto no dia 12').fill('10'); await lin('Ler').locator('.hb-conta', { hasText: '152 de 200' }).waitFor(); assert.equal(await cal.locator('[data-d="12"]').getAttribute('data-n'), '50%'); await cabe('livre'); await foto('livre'); if (!k) await f.getByRole('button', { name: 'Pronto' }).click(); await foto('livre_cal'); await B('Fechar Ler').click();
  await B('Anotar hoje em Ler').click(); const num = f.getByLabel('Quanto no dia 16'), folha = f.getByRole('group', { name: 'Dia 16 de Ler' }); assert.equal(await num.inputValue(), '0'); await p.waitForTimeout(350); const h0 = (await folha.boundingBox()).height; await num.click({ position: { x: 1, y: 20 } }); await foto('livre_vazio'); await num.press('3'); assert.equal(await num.inputValue(), '3'); await num.press('0'); assert.equal(await num.inputValue(), '30'); await num.press('Backspace'); await num.press('Backspace'); assert.equal(await num.inputValue(), '0'); await num.press(','); await num.press('5'); assert.equal(await num.inputValue(), '0,5'); await folha.getByRole('button', { name: 'Limpar' }).click(); assert.equal(await num.inputValue(), '0'); assert.equal((await folha.boundingBox()).height, h0); await num.press('3'); await num.press('0'); await lin('Ler').locator('.hb-conta', { hasText: '182 de 200' }).waitFor(); await cabe('hoje'); await foto('livre_hoje'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await lin('Ler').getByText('30 páginas hoje').waitFor();
  // outro mês é só leitura
  await B('Mês anterior').click(); await B('Mês: Novembro').waitFor(); assert.equal(await B('Escrever no diário hoje').count(), 0); await cabe('novembro'); await foto('novembro'); await B('Mês: Novembro').click(); await foto('menu_mes'); await f.locator('.painel, .folha').getByRole('button', { name: /^Dezembro/ }).click(); await B('Mês: Dezembro').waitFor(); await B('Editar', { exact: true }).waitFor();
  await opcao(/^Barrinha curta/); await cabe('barrinha'); await foto('and_curta'); await opcao(/^Só um ponto/); await cabe('ponto'); await foto('and_ponto'); await opcao(/^Fio sob/);
  await opcao(/^Faixa de meses/); await cabe('faixa'); await B('Setembro').click(); await cabe('faixa em setembro'); await foto('mes_faixa'); await B('Dezembro').click();
  await opcao(/^Botão com o dia/); assert.ok(await B('Voltar para o mês atual', { includeHidden: true }).isHidden()); await B('Mês anterior').click(); await cabe('hoje'); await foto('mes_hoje'); await B('Voltar para o mês atual').click(); await f.getByText('Dezembro', { exact: true }).waitFor(); await opcao(/^O nome abre/);
  // o ano: dias e meses, e tocar leva ao mês
  await f.getByRole('tab', { name: 'Ano' }).click(); const an = f.locator('.an > li').filter({ hasText: 'Ler' }); assert.ok(await an.locator('rect').count() === 365); await cabe('ano'); if (k) await an.locator('rect').nth(312).hover(); await foto('ano'); await an.scrollIntoViewIfNeeded(); if (k) await an.locator('rect').nth(312).hover(); await foto('ano2');
  await an.getByRole('button', { name: 'Abrir março' }).click(); await B('Mês: Março').waitFor(); await foto('marco'); await B('Mês: Março').click(); await f.locator('.painel, .folha').getByRole('button', { name: /^Dezembro/ }).click();
  await B('Mais ações de Cozinhar em casa').click(); await f.getByRole('menuitem', { name: 'Ver o ano' }).click(); await f.locator('.an > li[data-foco]').waitFor(); await f.getByRole('tab', { name: 'Mês' }).click();
  // editar e criar
  await B('Editar', { exact: true }).click(); await f.getByLabel('Meta de Escrever no diário').fill('25'); await B('Objetivo de Ler: nenhum').click(); await foto('objetivo'); await f.locator('.painel, .folha').getByText('Desenvolver conversação em inglês').click(); await B(/^Objetivo de Ler: Desenvolver/).waitFor();
  await B('Hábito', { exact: true }).click(); await f.getByLabel('Nome do hábito').fill('Alongar'); await cabe('criar'); await foto('criar'); await B('Criar', { exact: true }).click(); await f.getByLabel('Nome de Alongar').waitFor(); await f.getByLabel('Nome do hábito').fill('Caminhar'); await f.getByRole('radio', { name: 'Só anotar' }).click(); await f.getByLabel('Total no mês', { exact: true }).fill('300'); await cabe('criar livre'); await foto('criar_livre'); await B('Criar', { exact: true }).click(); await f.getByLabel('Total no mês de Caminhar').waitFor(); await B('Fechar', { exact: true }).click(); await cabe('editar'); await foto('editar');
  await B('Pronto').click(); await lin('Escrever no diário').getByText('14 de 25').waitFor();
  // um dia com quantidade pede o valor
  if (k) { await lin('Beber água').locator('.mn-regua button').nth(9).click(); await f.getByLabel('Quanto no dia 10').waitFor(); await cabe('dia'); await foto('dia_regua'); await p.keyboard.press('Escape'); }
  // o Mês vê a mesma coisa
  await f.locator('.geg-nav, .geg-lateral').getByRole('button', { name: 'Mês' }).locator('visible=true').click(); await B('Abrir todos').click(); await f.locator('.mn-reg', { hasText: 'Ler' }).getByText('182 de 200 páginas').waitFor(); await foto('no_mes');
  await f.locator('.geg-nav, .geg-lateral').getByRole('button', { name: 'Hábitos' }).locator('visible=true').click();
  await opcao(/^Escuro/); await B('Abrir Escrever no diário').click(); await foto('esc_aberto'); await f.getByRole('tab', { name: 'Ano' }).click(); await foto('esc_ano'); await f.getByRole('tab', { name: 'Mês' }).click();
  if (!k) { await p.addStyleTag({ content: '.moldura--celular{width:320px!important}' }); await p.waitForTimeout(150); await cabe('320 linha'); await f.getByRole('tab', { name: 'Ano' }).click(); await cabe('320 ano'); await f.getByRole('tab', { name: 'Mês' }).click(); await foto('w320'); await B('Editar', { exact: true }).click(); await cabe('320 editar'); await B('Pronto').click(); for (const x of [/^Faixa de meses/, /^Botão com o dia/]) { await opcao(x); await cabe(`320 ${x}`); } await foto('w320_hoje'); }
  assert.deepEqual(erros, []);
}
(async () => {
  const b = await chromium.launch();
  const rs = await Promise.allSettled([passear(b, 0), passear(b, 1)]);
  await b.close();
  const ruins = rs.filter((r) => r.status === 'rejected');
  ruins.forEach((r) => console.error((r.reason.stack || String(r.reason)).slice(0, 900)));
  console.log(ruins.length ? 'falhou' : 'ok');
  process.exit(ruins.length ? 1 : 0);
})();
