// Fluxos da rodada 3 (M a Q): estado, prioridade, iniciar, reordenar, adiar, filtrar, hábitos e gaveta. node passeio3.cjs <saída>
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
  p.li = (t) => p.k.locator('.r-li').filter({ hasText: t }).first();
  p.foto = (n) => p.locator('.pz-palco').screenshot({ path: `${out}/t_${n}.png` });
  p.plano = () => p.k.locator(':is(.r-plano, .r-agora) .r-li').evaluateAll((e) => e.map((x) => x.querySelector('.ln-abrir').textContent));
  return p;
}
const FOLHA = '[role=dialog]';
(async () => {
  const b = await chromium.launch();
  const mesa = async (letras) => {
    const p = await abrir(b, 'Computador'); try { return await roda(p, letras); } catch (e) { e.stack = `${p.onde}\n${e.stack}`; throw e; }
  };
  const roda = async (p, letras) => {
    const { k } = p;
    for (const l of letras) {
      const passo = (s) => (p.onde = `${l}: ${s}`);
      await p.ir(l); passo('estado pelo seletor');
      await p.li('Ligar para a vó').getByRole('button', { name: /^Status de/ }).click();
      await p.foto(`${l}_status`);
      await p.getByRole('menuitemradio', { name: 'Fazendo' }).click();
      await k.locator('.r-li[data-s=doing]').filter({ hasText: 'Ligar para a vó' }).waitFor();
      passo('cancelar e desfazer');
      await p.li('Revisar PR').getByRole('button', { name: /^Status de/ }).click();
      await p.getByRole('menuitemradio', { name: 'Cancelada' }).click();
      await p.getByRole('button', { name: 'Desfazer' }).click(); await p.li('Revisar PR').waitFor();
      passo('prioridade');
      await p.li('Revisar PR').getByRole('button', { name: /^Prioridade de/ }).click();
      await p.getByRole('menuitemradio', { name: 'Baixa' }).click();
      passo('reordenar');
      const a = await p.plano();
      await p.li('Escolher fornecedor').evaluate((e) => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(350);
      await p.li('Tomar vitamina D').dragTo(p.li('Escolher fornecedor'), { targetPosition: { x: 120, y: 8 } });
      const c = await p.plano(); assert.ok(c.indexOf('Tomar vitamina D') < c.indexOf('Escolher fornecedor das flores'), c.join());
      assert.equal(c.length, a.length);
      passo('concluir fora de ordem');
      await p.li('Sessão de fisio').hover(); await k.getByRole('button', { name: 'Concluir Sessão de fisioterapia' }).click(); await p.waitForTimeout(520);
      assert.ok(!(await p.plano()).includes('Sessão de fisioterapia'));
      passo('adiar pelo menu');
      await p.li('Revisar gastos').hover(); await p.foto(`${l}_hover`); await p.li('Revisar gastos').hover();
      await k.getByRole('button', { name: 'Mais ações de Revisar gastos fixos e cortar assinaturas' }).click(); await p.foto(`${l}_menu`);
      await k.locator(FOLHA).getByRole('button', { name: /Amanhã/ }).click(); assert.ok(!(await p.plano()).some((x) => /gastos/.test(x)));
      passo('incluir o que vence hoje');
      const n = (await p.plano()).length; await k.locator('.r-vencem').getByRole('button', { name: 'Incluir' }).click(); assert.equal((await p.plano()).length, n + 1);
      passo('aceitar uma sugestão, depois todas');
      await k.getByRole('button', { name: /^Levar Enviar nota fiscal/ }).click(); assert.ok((await p.plano()).includes('Enviar nota fiscal de novembro'));
      await k.getByRole('button', { name: 'Usar os dias sugeridos' }).click(); await p.waitForTimeout(400); assert.equal(await k.locator('.r-replanejar').count(), 0);
      await p.foto(`${l}_depois`);
      passo('detalhe'); await p.li('Mandar proposta').locator('.ln-abrir').click(); await p.waitForTimeout(400); await p.foto(`${l}_det`);
      passo('hábito'); await p.ir(l); await k.getByRole('button', { name: 'Marcar Diário' }).click(); await k.getByRole('button', { name: 'Diário: feito. Registrar' }).waitFor();
      await k.getByRole('button', { name: /^Somar 0,25 L/ }).click(); await k.getByRole('button', { name: /^Água: 0,5 de 2 L/ }).click(); await p.foto(`${l}_habito`);
      await k.locator(FOLHA).getByRole('button', { name: 'Pular hoje' }).click(); await k.getByRole('button', { name: /^Água: pulado/ }).waitFor();
      if (l !== 'P') { passo('filtro'); await k.getByRole('button', { name: /^Mostrar só: 1 vence/ }).click(); assert.equal((await p.plano()).length, 0); await p.foto(`${l}_filtro`); await k.getByRole('button', { name: 'Mostrar tudo', exact: true }).click(); }
      else { passo('começar'); await p.k.getByRole('button', { name: 'Começar', exact: true }).click(); await k.locator('.r-agora').waitFor(); }
      if (l === 'M') { passo('tempo e dia'); await k.getByRole('button', { name: 'Encaixar algo de 30 min' }).click(); await p.foto('M_tempo'); await k.getByRole('button', { name: /^sex 18/ }).click(); await p.foto('M_dia'); await k.getByRole('button', { name: 'Voltar para hoje' }).click(); }
      if (l === 'O') { passo('gaveta'); await k.getByRole('button', { name: 'Próximos dias' }).click(); await p.waitForTimeout(400); await p.li('Ligar para a vó').dragTo(k.locator('.r-dodia').first()); assert.ok(!(await p.plano()).includes('Ligar para a vó')); await k.getByRole('button', { name: 'Tempo livre' }).click(); await p.foto('O_tempo'); }
      for (const m of ['Dia combinado', 'Dia leve', 'Sem nada']) { await p.ir(l, m); await p.foto(`${l}_${m.replace(/ /g, '')}`); }
      await p.ir(l); for (const d of ['Compacta', 'Detalhada']) { await p.locator('.pz-ctl').getByRole('radio', { name: d }).click(); await p.foto(`${l}_${d}`); }
      await p.locator('.pz-ctl').getByRole('radio', { name: 'Normal' }).click();
    }
    return p.erros;
  };
  const mao = async () => {
    const p = await abrir(b, 'Celular');
    const { k } = p;
    for (const l of 'MNOPQ') {
      await p.ir(l); p.onde = `celular ${l}`;
      await k.getByRole('button', { name: 'Mais ações de Ligar para a vó' }).click(); await p.waitForTimeout(250); await p.foto(`${l}_folha`);
      await p.locator('.folha').getByRole('button', { name: 'Começar' }).click(); await k.locator('.r-li[data-s=doing]').filter({ hasText: 'Ligar para a vó' }).waitFor();
      const larg = await k.evaluate((e) => e.scrollWidth - e.clientWidth); assert.ok(larg <= 0, `${l} rola de lado: ${larg}`);
    }
    return p.erros;
  };
  const r = await Promise.allSettled([mesa('M'), mesa('N'), mesa('O'), mesa('P'), mesa('Q'), mao()]);
  for (const x of r) console.log(x.status === 'fulfilled' ? x.value.slice(0, 4).join('\n') || 'ok, sem erros' : String(x.reason.stack).slice(0, 900));
  await b.close();
})();
