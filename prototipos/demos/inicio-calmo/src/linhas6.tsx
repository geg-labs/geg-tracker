/* A lista da tela Tarefas, sem estilo por cima: linha, hover, atalhos, seta das subtarefas e menu (botão direito ou segurar) são os do app. */
import { useEffect, useRef, useState, type CSSProperties, type DragEvent, type ReactNode } from 'react';
// @ts-expect-error `No` só é exportado no build da demonstração (ver vite.config.ts)
import { No } from '../../src/tela/App';
import { COLUNAS_PADRAO } from '../../src/tela/controles';
import { acharTarefa } from '../../src/tela/detalhe';
import { clonar, MenuLinha, type AcoesMenu, type AlvoMenu } from '../../src/tela/menu-linha';
import { pendente } from '../../src/tela/status';
import { hojeIso } from '../../src/tela/repeticao';
import type { Coisa } from './dia';
import type { R3 } from './nucleo3';

export function Linhas({ xs, r, rotulo, ordena, fim, semData }: { xs: Coisa[]; r: R3; rotulo: string; ordena?: boolean; fim?: (x: Coisa) => ReactNode; semData?: boolean }) {
  const raiz = useRef<HTMLDivElement>(null);
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  useEffect(() => setAncora(raiz.current?.closest<HTMLElement>('.moldura') ?? null), []);
  const [alvo, setAlvo] = useState<string | null>(null);
  const [menu, setMenu] = useState<AlvoMenu | null>(null);
  const [subEm, setSubEm] = useState<string | null>(null);
  const { d, celular } = r;
  const { acoes, linhas } = d.p;
  const prefs = { ...r.c.prefs, status: 'compacto', posCompacto: 'inicio' };
  const modo = celular ? 'junto' : 'cursor';
  const abrir = (id: string) => { const x = xs.find((y) => y.id === id); if (!x || x.t) d.abrir(x ?? ({ id, t: {} } as Coisa)); };
  const abrirMenu = (id: string, linha: HTMLElement, cx?: number, cy?: number, teclado?: boolean) => {
    if (!ancora || !acharTarefa(linhas, id)) return;
    const m = ancora.getBoundingClientRect(), l = linha.getBoundingClientRect();
    const ox = m.left + ancora.clientLeft, oy = m.top + ancora.clientTop;
    const lado = m.bottom - l.bottom < 300 && l.top - m.top > m.bottom - l.bottom ? 'cima' : 'baixo';
    setMenu({
      id, linha, teclado, lado: celular ? lado : undefined,
      x: celular ? l.left + 6 - ox : (cx ?? l.left + 48) - ox,
      y: celular ? (lado === 'cima' ? l.top : l.bottom) - oy : (cy ?? l.bottom) - oy,
    });
  };
  const doMenu: AcoesMenu = {
    addSub: (id) => { if (!r.abertos.has(id)) r.alternar(id); setSubEm(id); },
    duplicar: (id) => { const t = acharTarefa(linhas, id)?.t; if (t) { const n = clonar(t); acoes.criar(n); d.avisar('Tarefa duplicada', () => acoes.excluir(n.id)); } },
    abrir,
    excluir: (id) => { const a = acharTarefa(linhas, id); acoes.excluir(id); if (a && !a.mae) d.avisar('Tarefa excluída', () => acoes.criar(a.t)); },
    pular: (id) => r.mudar(id, { status: 'cancelled' }),
    encerrar: (id) => { const x = acharTarefa(linhas, id)?.t.repete; if (x) acoes.mudar(id, { repete: { ...x, until: hojeIso() } }); },
  };
  const c = {
    larg: celular ? 'celular' : 'desktop', prefs, mudar: r.mudar, abertos: r.abertos, alternar: r.alternar, data: 'prazo', abrir,
    aberta: (d as { aberta?: string | null }).aberta ?? null, cols: new Set(COLUNAS_PADRAO), sel: new Set(), selecionando: false, selHover: false, alternarSel: () => {},
    abrirMenu, menuEm: menu?.id, subEm, subFim: false, addSub: acoes.addSub, fecharSub: () => setSubEm(null),
  };
  const t = menu && acharTarefa(linhas, menu.id)?.t;
  return (
    <div ref={raiz} className="lista z-lista" role="list" aria-label={rotulo} data-larg={c.larg} data-cor={prefs.fazendo} data-num={prefs.numero} data-destaque={prefs.destaque} data-fok={prefs.fundoOk} data-status="compacto" style={{ '--recuo-titulo': '52px' } as CSSProperties}>
      {xs.map((x) => {
        const y = r.tarefa(x);
        const vazia = semData || !!y.vez || y.prazo == null || !pendente(y.status);
        return (
          <div key={x.id} role="listitem" className="z-li" data-fim={fim ? '' : undefined} data-semdata={vazia ? '' : undefined} data-saindo={d.saindo.has(x.id) ? '' : undefined} data-alvo={alvo === x.id ? '' : undefined}
            {...(pendente(y.status) && !celular ? r.m.pegar(x) : {})}
            {...(ordena ? {
              onDragOver: (e: DragEvent) => { if (r.m.levando && r.m.levando.id !== x.id) { e.preventDefault(); e.stopPropagation(); setAlvo(x.id); } },
              onDragLeave: () => setAlvo(null),
              onDrop: (e: DragEvent) => { e.preventDefault(); e.stopPropagation(); if (r.m.levando) r.ordenar(r.m.levando, x); setAlvo(null); },
            } : {})}>
            <ul role="presentation"><No l={{ t: y, mae: x.mae }} nivel={0} c={celular && vazia ? { ...c, data: undefined } : c} /></ul>
            {fim && <span className="z-fim">{fim(x)}</span>}
          </div>
        );
      })}
      {menu && t && ancora && <MenuLinha alvo={menu} t={t} modo={modo} ancora={ancora} acoes={doMenu} fechar={() => setMenu(null)} />}
    </div>
  );
}
