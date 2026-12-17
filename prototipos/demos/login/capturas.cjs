// Capturas da demonstração do login (rodada 2). Antes: LOCAL=1 ../build.sh login e um servidor em :4610 servindo local/.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1700, height: 1500 } });
  const erros = [];
  p.on('pageerror', (e) => erros.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  await p.goto('http://localhost:4610/');
  await p.waitForTimeout(700);
  const q = p.locator('.quadro');
  const cel = () => q.nth(0), desk = () => q.nth(1);
  const out = process.argv[2] || '.';
  const marcar = async (rot) => { await p.getByRole('radio', { name: rot, exact: true }).click(); await p.waitForTimeout(250); };
  const errar = async (f) => {
    await f.getByLabel('Usuário').fill('maria');
    await f.getByLabel('Senha', { exact: true }).fill('123456');
    await f.getByRole('button', { name: 'Entrar' }).click();
    await f.locator('.login-erro').first().waitFor();
    await p.waitForTimeout(450);
  };
  for (const tema of ['Claro', 'Escuro']) {
    await marcar(tema);
    await cel().screenshot({ path: `${out}/padrao_${tema}_c.png` });
    await desk().screenshot({ path: `${out}/padrao_${tema}_d.png` });
  }
  await marcar('Claro');
  for (const [pa, lo] of [['P1 · Pattern da logo', 'L2 · Só o glifo'], ['P1 · Pattern da logo', 'L3 · Só o nome'], ['P2 · Cobrinha', 'L1 · Ícone'], ['P3 · Laranja claro', 'L1 · Ícone']]) {
    await marcar(pa); await marcar(lo);
    await desk().screenshot({ path: `${out}/painel_${pa.slice(0, 2)}_${lo.slice(0, 2)}_d.png` });
  }
  await marcar('P1 · Pattern da logo'); await marcar('L1 · Ícone');
  for (const t of ['C2 · Faixa com pattern', 'C3 · Nada']) { await marcar(t); await cel().screenshot({ path: `${out}/topo_${t.slice(0, 2)}_c.png` }); }
  await marcar('C1 · Cobrinha');
  await marcar('R2 · Igual ao campo'); await cel().screenshot({ path: `${out}/botao_R2_c.png` }); await marcar('R1 · Pílula (DS)');
  for (const e of ['E1 · No campo', 'E2 · Faixa', 'E3 · Alerta', 'E4 · Treme + campo']) {
    await marcar(e); await errar(cel()); await cel().screenshot({ path: `${out}/erro_${e.slice(0, 2)}_c.png` });
  }
  await marcar('E1 · No campo');
  for (const t of ['T2 · Conversa', 'T3 · Técnico']) { await marcar(t); await errar(cel()); await cel().screenshot({ path: `${out}/erro_E1_${t.slice(0, 2)}_c.png` }); }
  await marcar('T1 · Direto');
  await marcar('E2 · Faixa'); await errar(desk()); await desk().screenshot({ path: `${out}/erro_E2_d.png` });
  console.log(erros.join('\n') || 'sem erros');
  await b.close();
})();
