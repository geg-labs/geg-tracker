import { type CSSProperties, StrictMode, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@geg-labs/react/styles.css';
import '../../src/app.css';
import './extra.css';
import { GegProvider, Segmentado } from '@geg-labs/react';
import { CORES, type CorPrincipal, perfilCom } from '../../src/marca/cores';
import { type Acao, Ctx, type Estado, type Fundo, HABITOS, type Tipo, WIDGETS } from './widgets';

function Pagina() {
  const [tema, setTema] = useState<'claro' | 'escuro'>('escuro');
  const [cor, setCor] = useState<CorPrincipal>('laranja');
  const [fundo, setFundo] = useState<Fundo>('cobra');
  const [usa, setUsa] = useState<Record<Tipo, string | null>>({ hoje: 'C', habitos: 'B', objetivos: 'C', atalho: 'C' });
  const [e, setE] = useState<Estado>({ feitas: [], hoje: { h2: 2, h4: 1 }, somas: {} });
  const agir: Acao = (tipo, id) =>
    setE((x) => {
      if (tipo === 'tarefa') return { ...x, feitas: x.feitas.includes(id) ? x.feitas.filter((f) => f !== id) : [...x.feitas, id] };
      if (tipo === 'soma') return { ...x, somas: { ...x.somas, [id]: (x.somas[id] ?? 0) + 1 } };
      const p = HABITOS.find((h) => h.id === id)!.partes ?? 1,
        v = x.hoje[id] ?? 0;
      return { ...x, hoje: { ...x.hoje, [id]: v >= p ? 0 : v + 1 } };
    });
  const ctx = useMemo(() => ({ e, agir, fundo }), [e, fundo]);
  return (
    <GegProvider perfil={perfilCom(cor)} tema={tema} className="pagina" style={{ '--marca-base': CORES[cor].base, '--marca-funda': CORES[cor].claro } as CSSProperties}>
      <Ctx.Provider value={ctx}>
        <header className="topo">
          <h1>Widgets</h1>
          <div className="controles">
            <Segmentado
              rotulo="Fundo"
              valor={fundo}
              aoMudar={(x) => setFundo(x as Fundo)}
              opcoes={[
                { valor: 'neutro', rotulo: 'Neutro' },
                { valor: 'cobra', rotulo: 'Cobrinha leve' },
                { valor: 'cor', rotulo: 'Cor cheia' },
              ]}
            />
            <Segmentado
              rotulo="Tema"
              valor={tema}
              aoMudar={(x) => setTema(x as 'claro' | 'escuro')}
              opcoes={[
                { valor: 'claro', rotulo: 'Claro' },
                { valor: 'escuro', rotulo: 'Escuro' },
              ]}
            />
            <div className="cores" role="radiogroup" aria-label="Cor principal">
              {(Object.keys(CORES) as CorPrincipal[]).map((c) => (
                <button key={c} type="button" role="radio" aria-checked={c === cor} aria-label={CORES[c].nome} title={CORES[c].nome} style={{ background: CORES[c].base }} onClick={() => setCor(c)} />
              ))}
            </div>
          </div>
        </header>
        <main>
          <aside aria-label="Na tela do celular">
            <div className="cel">
              <p className="cel-hora">
                9:41 <span>sáb, 26 de dez</span>
              </p>
              <div className="cel-grade">
                {WIDGETS.map((w) => {
                  const V = w.versoes.find((v) => v[0] === usa[w.tipo])?.[3];
                  return V && <V key={w.tipo} />;
                })}
              </div>
            </div>
          </aside>
          <div className="opcoes">
            {WIDGETS.map((w) => (
              <section key={w.tipo} aria-label={w.nome}>
                <h2>{w.nome}</h2>
                <div className="versoes">
                  {w.versoes.map(([l, nome, texto, V]) => (
                    <article key={l}>
                      <label>
                        <input type="checkbox" checked={usa[w.tipo] === l} onChange={() => setUsa({ ...usa, [w.tipo]: usa[w.tipo] === l ? null : l })} />
                        <b>
                          {l} · {nome}
                        </b>
                        {w.sugestao === l && <span className="sug">sugestão</span>}
                      </label>
                      <p>{texto}</p>
                      <V />
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </main>
      </Ctx.Provider>
    </GegProvider>
  );
}
createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Pagina />
  </StrictMode>,
);
