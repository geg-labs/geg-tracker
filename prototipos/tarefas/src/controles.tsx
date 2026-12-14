/* Componente 7: controles da tela Tarefas (visualização, busca, filtros, ordem, modo, Principais). */
import { cloneElement, forwardRef, useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Abas, Botao, BotaoIcone, Chip, Icone, Menu, Segmentado, useGeg } from '@geg-labs/react';
import { AREAS, type Status, type Tarefa } from './dados';
import { tonsDaArea } from './areas';
import { rotuloStatus } from './status';
import { NIVEIS } from './prioridade';
import { IconeDeArea } from './icones';
import { ORDENS, VISOES, SEM_FILTRO, nFiltros, type ConfigPrincipais, type Filtros, type Modo, type Ordem, type PrioFiltro, type Visao } from './visoes';

export type Variante = 'a' | 'b';
export interface EstadoControles {
  visao: Visao; filtros: Filtros; ordem: Ordem; modo: Modo; cfg: ConfigPrincipais;
}
export type MudarControles = (m: Partial<EstadoControles>) => void;

const alternar = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);
const rotuloVisao = (v: Visao) => VISOES.find((x) => x.valor === v)!.rotulo;
const rotuloOrdem = (o: Ordem) => ORDENS.find((x) => x.valor === o)!.rotulo;
const faixaNiveis = (n: number[]) => {
  const s = [...n].sort();
  return s.length && s[s.length - 1] - s[0] === s.length - 1 && s.length > 1 ? `${s[0]}–${s[s.length - 1]}` : s.join(', ');
};

/** Painel ancorado (popover) com o visual do menu do DS. Esc ou clique fora fecha e devolve o foco. */
function Painel({ rotulo, gatilho, children, alinhar = 'direita', largura = 300 }: { rotulo: string; gatilho: ReactElement<Record<string, unknown>>; children: ReactNode; alinhar?: 'direita' | 'esquerda'; largura?: number }) {
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null); const gat = useRef<HTMLElement>(null);
  const id = useId();
  useEffect(() => {
    if (!aberto) return;
    caixa.current?.querySelector<HTMLElement>('button, input, [tabindex]')?.focus();
    const fora = (e: MouseEvent) => { if (!caixa.current?.parentElement?.contains(e.target as Node)) setAberto(false); };
    document.addEventListener('mousedown', fora);
    return () => document.removeEventListener('mousedown', fora);
  }, [aberto]);
  return (
    <span className="geg-menu-ancora">
      {cloneElement(gatilho, { ref: gat, 'aria-haspopup': 'dialog', 'aria-expanded': aberto, 'aria-controls': aberto ? id : undefined, aoPressionar: () => setAberto((a) => !a) })}
      {aberto && (
        <div ref={caixa} id={id} role="dialog" aria-label={rotulo} className={`geg-menu painel${alinhar === 'esquerda' ? ' geg-menu--esquerda' : ''}`} style={{ width: largura, maxWidth: 'min(92vw, 360px)' }}
          onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setAberto(false); gat.current?.focus(); } }}>
          {children}
        </div>
      )}
    </span>
  );
}

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="painel-secao" role="group" aria-label={titulo}>
      <span className="painel-titulo">{titulo}</span>
      <div className="painel-chips">{children}</div>
    </div>
  );
}

/** Chip de área: ícone na cor da área. */
function ChipArea({ id, ativo, aoPressionar }: { id: string; ativo: boolean; aoPressionar: () => void }) {
  const { modo, tema } = useGeg();
  const a = AREAS.find((x) => x.id === id)!;
  const t = tonsDaArea(a.cor, modo, tema.cores.superficie);
  return (
    <button type="button" className="geg-chip chip-area" aria-pressed={ativo} onClick={aoPressionar}
      style={ativo ? { background: t.suave, color: t.texto, borderColor: 'transparent' } : undefined}>
      <span style={{ color: t.forte, display: 'inline-grid' }}><IconeDeArea nome={a.icone} tamanho={15} estilo="contorno" /></span>{a.nome}
    </button>
  );
}

export const STATUS_PEND: Status[] = ['todo', 'doing', 'paused'];

/** Seções de filtro; `so` limita a uma seção (chips da variante B). */
export function SecoesFiltro({ f, mudar, objetivos, cfg, visao, so }: { f: Filtros; mudar: (f: Filtros) => void; objetivos: string[]; cfg: ConfigPrincipais; visao: Visao; so?: 'area' | 'objetivo' | 'prio' | 'status' }) {
  const ver = (s: string) => !so || so === s;
  return (
    <>
      {!so && (
        <Secao titulo="Rápido">
          <Chip rotulo={`Prioritárias (${faixaNiveis(cfg.niveis)})`} ativo={f.prioritarias} aoPressionar={() => mudar({ ...f, prioritarias: !f.prioritarias })} />
          {visao === 'concluidas' && <Chip rotulo="Mostrar canceladas" ativo={f.canceladas} aoPressionar={() => mudar({ ...f, canceladas: !f.canceladas })} />}
        </Secao>
      )}
      {ver('area') && (
        <Secao titulo="Área">
          {AREAS.map((a) => <ChipArea key={a.id} id={a.id} ativo={f.areas.includes(a.id)} aoPressionar={() => mudar({ ...f, areas: alternar(f.areas, a.id) })} />)}
        </Secao>
      )}
      {ver('objetivo') && (
        <Secao titulo="Objetivo do mês">
          {[...objetivos, ''].map((o) => <Chip key={o || 'sem'} rotulo={o || 'Sem objetivo'} ativo={f.objetivos.includes(o)} aoPressionar={() => mudar({ ...f, objetivos: alternar(f.objetivos, o) })} />)}
        </Secao>
      )}
      {ver('prio') && (
        <Secao titulo="Prioridade">
          {(['0', '1', '2', '3', '4', 'vazia'] as PrioFiltro[]).map((p) => (
            <Chip key={p} rotulo={p === 'vazia' ? 'Sem' : `${p} ${NIVEIS[Number(p)].rotulo}`} ativo={f.prios.includes(p)} aoPressionar={() => mudar({ ...f, prios: alternar(f.prios, p) })} />
          ))}
        </Secao>
      )}
      {ver('status') && visao !== 'concluidas' && (
        <Secao titulo="Status">
          {STATUS_PEND.map((s) => <Chip key={s} rotulo={rotuloStatus(s)} ativo={f.status.includes(s)} aoPressionar={() => mudar({ ...f, status: alternar(f.status, s) })} />)}
        </Secao>
      )}
    </>
  );
}

/** Chips removíveis dos filtros ativos (variante A, e celular). */
export function FiltrosAtivos({ f, mudar, cfg }: { f: Filtros; mudar: (f: Filtros) => void; cfg: ConfigPrincipais }) {
  const chips: { r: string; tirar: () => void }[] = [];
  if (f.prioritarias) chips.push({ r: `Prioritárias (${faixaNiveis(cfg.niveis)})`, tirar: () => mudar({ ...f, prioritarias: false }) });
  if (f.canceladas) chips.push({ r: 'Com canceladas', tirar: () => mudar({ ...f, canceladas: false }) });
  for (const a of f.areas) chips.push({ r: AREAS.find((x) => x.id === a)!.nome, tirar: () => mudar({ ...f, areas: f.areas.filter((x) => x !== a) }) });
  for (const o of f.objetivos) chips.push({ r: o || 'Sem objetivo', tirar: () => mudar({ ...f, objetivos: f.objetivos.filter((x) => x !== o) }) });
  for (const p of f.prios) chips.push({ r: p === 'vazia' ? 'Sem prioridade' : `Prioridade ${p}`, tirar: () => mudar({ ...f, prios: f.prios.filter((x) => x !== p) }) });
  for (const s of f.status) chips.push({ r: rotuloStatus(s), tirar: () => mudar({ ...f, status: f.status.filter((x) => x !== s) }) });
  if (!chips.length) return null;
  return (
    <>
      {chips.map((c) => <Chip key={c.r} rotulo={c.r} aoRemover={c.tirar} />)}
      <Botao variante="fantasma" neutro tamanho="pequeno" aoPressionar={() => mudar({ ...SEM_FILTRO, busca: f.busca })}>Limpar</Botao>
    </>
  );
}

/** Busca: ícone que vira campo (A, celular) ou campo fixo (B, desktop). */
function Busca({ valor, aoMudar, fixa }: { valor: string; aoMudar: (v: string) => void; fixa?: boolean }) {
  const [aberta, setAberta] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (aberta) ref.current?.focus(); }, [aberta]);
  if (!fixa && !aberta && !valor) return <BotaoIcone icone="search" rotulo="Buscar tarefas" tamanhoIcone={18} aoPressionar={() => setAberta(true)} />;
  return (
    <span className="busca" data-fixa={fixa ? '' : undefined}>
      <Icone nome="search" tamanho={16} />
      <input ref={ref} type="search" aria-label="Buscar tarefas" placeholder="Buscar tarefas" value={valor} onChange={(e) => aoMudar(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Escape') { aoMudar(''); setAberta(false); } }} onBlur={() => { if (!valor) setAberta(false); }} />
      {valor && <button type="button" className="busca-x" aria-label="Limpar busca" onClick={() => { aoMudar(''); ref.current?.focus(); }}><Icone nome="x" tamanho={14} /></button>}
    </span>
  );
}

function MenuOrdem({ e, mudar, compacto }: { e: EstadoControles; mudar: MudarControles; compacto?: boolean }) {
  const fixa = e.visao === 'prazos' ? 'Por prazo' : e.visao === 'concluidas' ? 'Por conclusão' : null;
  if (fixa) return compacto ? null : <span className="ordem-fixa"><Icone nome="sort" tamanho={16} />{fixa}</span>;
  return (
    <Menu rotulo="Ordenar por" itens={ORDENS.map((o) => ({ rotulo: o.rotulo, icone: o.valor === e.ordem ? 'check' : undefined, aoPressionar: () => mudar({ ordem: o.valor }) }))}
      gatilho={compacto
        ? <BotaoIcone icone="sort" rotulo={`Ordenar: ${rotuloOrdem(e.ordem)}`} tamanhoIcone={18} />
        : <Botao variante="fantasma" neutro tamanho="pequeno" icone="sort" aria-label={`Ordenar: ${rotuloOrdem(e.ordem)}`}>{rotuloOrdem(e.ordem)}</Botao>} />
  );
}

/** Exibição: modo árvore/plana e configuração de Principais. */
function PainelExibicao({ e, mudar, celular }: { e: EstadoControles; mudar: MudarControles; celular?: boolean }) {
  return (
    <Painel rotulo="Exibição" largura={300} gatilho={<BotaoIcone icone="menu" rotulo="Exibição" tamanhoIcone={18} />}>
      {celular && e.visao !== 'prazos' && e.visao !== 'concluidas' && (
        <div className="painel-secao" role="group" aria-label="Ordenar por">
          <span className="painel-titulo">Ordenar por</span>
          <Segmentado rotulo="Ordenar por" valor={e.ordem} aoMudar={(v) => mudar({ ordem: v as Ordem })} opcoes={ORDENS} />
        </div>
      )}
      <div className="painel-secao" role="group" aria-label="Modo">
        <span className="painel-titulo">Modo</span>
        <Segmentado rotulo="Modo" valor={e.modo} aoMudar={(v) => mudar({ modo: v as Modo })} opcoes={[{ valor: 'arvore', rotulo: 'Em árvore' }, { valor: 'plana', rotulo: 'Lista plana' }]} />
      </div>
      <hr />
      <div className="painel-secao" role="group" aria-label="Configurar Principais">
        <span className="painel-titulo">Principais mostra</span>
        <span className="painel-ajuda">Pendentes com estas prioridades…</span>
        <div className="painel-chips">
          {[0, 1, 2, 3, 4].map((n) => (
            <Chip key={n} rotulo={`${n} ${NIVEIS[n].rotulo}`} ativo={e.cfg.niveis.includes(n)} aoPressionar={() => mudar({ cfg: { ...e.cfg, niveis: alternar(e.cfg.niveis, n).sort() } })} />
          ))}
        </div>
        <span className="painel-ajuda">…ou atrasadas, ou com prazo em até</span>
        <Segmentado rotulo="Prazo em até" valor={String(e.cfg.dias)} aoMudar={(v) => mudar({ cfg: { ...e.cfg, dias: Number(v) } })}
          opcoes={[{ valor: '3', rotulo: '3 dias' }, { valor: '7', rotulo: '7 dias' }, { valor: '14', rotulo: '14 dias' }]} />
      </div>
    </Painel>
  );
}

/** Gatilho do painel de filtros: repassa ref e aoPressionar (o Painel injeta os dois). */
const BotaoFiltrar = forwardRef<HTMLButtonElement, { n: number; compacto?: boolean; aoPressionar?: () => void }>(function BotaoFiltrar({ n, compacto, ...r }, ref) {
  return compacto
    ? <BotaoIcone ref={ref} {...r} icone="filter" rotulo={n ? `Filtrar, ${n} ativos` : 'Filtrar'} tamanhoIcone={18} className={n ? 'com-ponto' : undefined} />
    : <Botao ref={ref} {...r} variante={n ? 'tonal' : 'fantasma'} neutro={!n} tamanho="pequeno" icone="filter">{n ? `Filtros · ${n}` : 'Filtrar'}</Botao>;
});

function SeletorVisao({ e, mudar, total }: { e: EstadoControles; mudar: MudarControles; total: number }) {
  return (
    <Menu rotulo="Visualização" alinhar="esquerda" itens={VISOES.map((v) => ({ rotulo: v.rotulo, icone: v.valor === e.visao ? 'check' : undefined, aoPressionar: () => mudar({ visao: v.valor }) }))}
      gatilho={<Botao variante="fantasma" className="seletor-visao" iconeFim="chevd" aria-label={`Visualização: ${rotuloVisao(e.visao)}`}>{rotuloVisao(e.visao)}<span className="seletor-n">{total}</span></Botao>} />
  );
}

export function Controles({ variante, larg, e, mudar, total, tarefas }: { variante: Variante; larg: 'celular' | 'desktop'; e: EstadoControles; mudar: MudarControles; total: number; tarefas: Tarefa[] }) {
  const f = e.filtros;
  const mf = (filtros: Filtros) => mudar({ filtros });
  const objetivos = [...new Set(tarefas.map((t) => t.objetivo).filter(Boolean) as string[])];
  const n = nFiltros(f);
  const painelFiltros = (gat: ReactElement<Record<string, unknown>>, so?: 'area' | 'objetivo' | 'prio' | 'status', titulo = 'Filtros') => (
    <Painel rotulo={titulo} largura={so ? 280 : 340} alinhar={so ? 'esquerda' : 'direita'} gatilho={gat}>
      <SecoesFiltro f={f} mudar={mf} objetivos={objetivos} cfg={e.cfg} visao={e.visao} so={so} />
      {!so && n > 0 && <div className="painel-rodape"><Botao variante="fantasma" neutro tamanho="pequeno" aoPressionar={() => mf({ ...SEM_FILTRO, busca: f.busca })}>Limpar filtros</Botao></div>}
    </Painel>
  );

  if (larg === 'celular') {
    return (
      <div className="ctl ctl--celular" data-v={variante}>
        <div className="ctl-linha">
          <SeletorVisao e={e} mudar={mudar} total={total} />
          <span className="ctl-acoes">
            <Busca valor={f.busca} aoMudar={(busca) => mf({ ...f, busca })} />
            {painelFiltros(<BotaoFiltrar n={n} compacto />)}
            <PainelExibicao e={e} mudar={mudar} celular />
          </span>
        </div>
        {variante === 'b' ? (
          <div className="ctl-chips" role="group" aria-label="Filtros rápidos">
            <Chip rotulo={`Prioritárias (${faixaNiveis(e.cfg.niveis)})`} ativo={f.prioritarias} aoPressionar={() => mf({ ...f, prioritarias: !f.prioritarias })} />
            <ChipsSecao f={f} so="area" rotulo="Área" painel={painelFiltros} />
            <ChipsSecao f={f} so="objetivo" rotulo="Objetivo" painel={painelFiltros} />
            <ChipsSecao f={f} so="prio" rotulo="Prioridade" painel={painelFiltros} />
          </div>
        ) : n > 0 && <div className="ctl-chips"><FiltrosAtivos f={f} mudar={mf} cfg={e.cfg} /></div>}
      </div>
    );
  }

  if (variante === 'a') {
    return (
      <div className="ctl ctl--desktop" data-v="a">
        <div className="ctl-linha ctl-linha--abas">
          <Abas rotulo="Visualização" abas={VISOES} valor={e.visao} aoMudar={(v) => mudar({ visao: v as Visao })} />
          <span className="ctl-acoes">
            <Busca valor={f.busca} aoMudar={(busca) => mf({ ...f, busca })} />
            {painelFiltros(<BotaoFiltrar n={n} />)}
            <MenuOrdem e={e} mudar={mudar} />
            <PainelExibicao e={e} mudar={mudar} />
          </span>
        </div>
        {n > 0 && <div className="ctl-chips"><FiltrosAtivos f={f} mudar={mf} cfg={e.cfg} /></div>}
      </div>
    );
  }

  return (
    <div className="ctl ctl--desktop" data-v="b">
      <div className="ctl-linha">
        <SeletorVisao e={e} mudar={mudar} total={total} />
        <span className="ctl-acoes">
          <Busca valor={f.busca} aoMudar={(busca) => mf({ ...f, busca })} fixa />
          <MenuOrdem e={e} mudar={mudar} />
          <PainelExibicao e={e} mudar={mudar} />
        </span>
      </div>
      <div className="ctl-chips" role="group" aria-label="Filtros">
        <Chip rotulo={`Prioritárias (${faixaNiveis(e.cfg.niveis)})`} ativo={f.prioritarias} aoPressionar={() => mf({ ...f, prioritarias: !f.prioritarias })} />
        <ChipsSecao f={f} so="area" rotulo="Área" painel={painelFiltros} />
        <ChipsSecao f={f} so="objetivo" rotulo="Objetivo" painel={painelFiltros} />
        <ChipsSecao f={f} so="prio" rotulo="Prioridade" painel={painelFiltros} />
        {e.visao !== 'concluidas'
          ? <ChipsSecao f={f} so="status" rotulo="Status" painel={painelFiltros} />
          : <Chip rotulo="Mostrar canceladas" ativo={f.canceladas} aoPressionar={() => mf({ ...f, canceladas: !f.canceladas })} />}
        {n > 0 && <Botao variante="fantasma" neutro tamanho="pequeno" aoPressionar={() => mf({ ...SEM_FILTRO, busca: f.busca })}>Limpar</Botao>}
      </div>
    </div>
  );
}

/** Chip que abre o painel de uma seção (variante B). Mostra quantos estão escolhidos. */
function ChipsSecao({ f, so, rotulo, painel }: { f: Filtros; so: 'area' | 'objetivo' | 'prio' | 'status'; rotulo: string; painel: (g: ReactElement<Record<string, unknown>>, so: 'area' | 'objetivo' | 'prio' | 'status', titulo: string) => ReactNode }) {
  const k = { area: f.areas, objetivo: f.objetivos, prio: f.prios, status: f.status }[so].length;
  return <>{painel(<ChipGatilho rotulo={rotulo} n={k} />, so, rotulo)}</>;
}

/** Chip com seta que abre painel; aceita ref e aoPressionar (gatilho do Painel). */
const ChipGatilho = forwardRef<HTMLButtonElement, { rotulo: string; n: number; aoPressionar?: () => void }>(function ChipGatilho({ rotulo, n, aoPressionar, ...r }, ref) {
  return (
    <button ref={ref} type="button" className="geg-chip chip-gatilho" data-ativo={n ? '' : undefined} onClick={aoPressionar} {...r}>
      {rotulo}{n > 0 && <span className="chip-n">{n}</span>}<Icone nome="chevd" tamanho={14} />
    </button>
  );
});
