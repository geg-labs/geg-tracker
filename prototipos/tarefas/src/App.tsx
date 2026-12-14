import { cloneElement, useEffect, useId, useState, type CSSProperties, type ReactElement } from 'react';
import { Dica, GegProvider, Icone, Segmentado, useGeg } from '@geg-labs/react';
import perfil from './perfil.json';
import { AREAS, TAREFAS, progDe, statusDe, type Area, type Prioridade, type Status, type Tarefa } from './dados';
import { tonsDaArea } from './areas';
import { GlifoStatus, Pilula, SeletorStatus, pendente, rotuloStatus, type EstiloStatus } from './status';
import { SeletorPrio, type EstiloPrio } from './prioridade';
import { IndicadorProg, type CorProg, type EstiloBarra, type NumProg } from './progresso';
import { IconeDeArea, type EstiloIcone } from './icones';

const PERFIL = { ...perfil, cabecalho: { estilo: 'neutro' }, cobrinha: { ...perfil.cobrinha, posicao: 'nenhuma' } };
type Largura = 'celular' | 'desktop';

type CorFazendo = 'marca' | 'ambar' | 'neutro';
type Destaque = 'nenhum' | 'fundo';
type NomeAreaPref = 'oculto' | 'coluna';
type FundoConcluida = 'nenhum' | 'neutro' | 'verde';
type PosCompacto = 'inicio' | 'fim';

type Prefs = {
  prio: EstiloPrio; status: EstiloStatus; destaque: Destaque; fazendo: CorFazendo; nomeArea: NomeAreaPref;
  icone: EstiloIcone; posCompacto: PosCompacto; barra: EstiloBarra; numero: NumProg; corProg: CorProg; fundoOk: FundoConcluida;
};

/** Dica rica da área (a Dica do DS só aceita texto): nome na cor da área e, se houver, o objetivo do mês.
Abre ao passar o mouse ou focar; Esc fecha. Proposta ao DS: Dica com conteúdo (DESIGN_FEEDBACK). */
function DicaArea({ a, cor, objetivo, estilo, children }: { a: Area; cor: { texto: string; forte: string; suave: string }; objetivo?: string; estilo: EstiloIcone; children: ReactElement<Record<string, unknown>> }) {
  const [v, setV] = useState(false);
  const id = useId();
  useEffect(() => {
    if (!v) return;
    const t = (e: KeyboardEvent) => e.key === 'Escape' && setV(false);
    document.addEventListener('keydown', t);
    return () => document.removeEventListener('keydown', t);
  }, [v]);
  return (
    <span className="dica-area-ancora" onMouseEnter={() => setV(true)} onMouseLeave={() => setV(false)} onFocus={() => setV(true)} onBlur={() => setV(false)}>
      {cloneElement(children, { 'aria-describedby': v ? id : undefined })}
      {v && (
        <span role="tooltip" id={id} className="dica-area" data-objetivo={objetivo ? '' : undefined}>
          <span className="dica-area-nome" style={{ color: cor.texto }}>
            <span className="dica-area-icone" style={{ color: cor.forte }}><IconeDeArea nome={a.icone} tamanho={14} estilo={estilo} /></span>
            {a.nome}
          </span>
          {objetivo && (
            <span className="dica-area-obj">
              <span className="dica-area-rotulo">
                <i className="dica-area-marca" style={{ background: cor.suave, boxShadow: `inset 0 0 0 1.5px ${cor.forte}` }} aria-hidden="true" />
                Objetivo do mês
              </span>
              <b>{objetivo}</b>
            </span>
          )}
        </span>
      )}
    </span>
  );
}

/** Ícone da área. Tarefa de um objetivo mensal: ícone menor num círculo no tom suave da área; a dica diz qual. */
function IconeArea({ a, objetivo, estilo }: { a?: Area; objetivo?: string; estilo: EstiloIcone }) {
  const { modo, tema } = useGeg();
  if (!a) return <span className="ln-area" />;
  const t = tonsDaArea(a.cor, modo, tema.cores.superficie);
  const texto = objetivo ? `${a.nome} · objetivo do mês: ${objetivo}` : a.nome;
  const estiloSpan = { color: t.forte, background: objetivo ? t.suave : undefined, '--recorte': objetivo ? t.suave : undefined } as CSSProperties;
  return (
    <DicaArea a={a} cor={t} objetivo={objetivo} estilo={estilo}>
      <span className="ln-area" data-circulo={objetivo ? '' : undefined} style={estiloSpan}>
        <IconeDeArea nome={a.icone} tamanho={objetivo ? 13 : 17} estilo={estilo} /><span className="geg-oculto">{texto}</span>
      </span>
    </DicaArea>
  );
}

function NomeArea({ a }: { a?: Area }) {
  const { modo, tema } = useGeg();
  if (!a) return <span className="ln-area-nome" />;
  return <span className="ln-area-nome" aria-hidden="true" style={{ color: tonsDaArea(a.cor, modo, tema.cores.superficie).texto }}>{a.nome}</span>;
}

/** Status que vem das subtarefas: mostrado igual, mas não abre menu. */
function StatusDerivado({ s, titulo, curta, estilo }: { s: Status; titulo: string; curta?: boolean; estilo: EstiloStatus }) {
  const r = `Status de ${titulo}: ${rotuloStatus(s)}, vem das subtarefas`;
  return (
    <Dica texto="Vem das subtarefas">
      <span className="st-derivado" data-e={estilo} role="img" aria-label={r} tabIndex={0}>
        {estilo === 'compacto' ? <GlifoStatus s={s} /> : <Pilula s={s} curta={curta} />}
      </span>
    </Dica>
  );
}

type Mudar = (id: string, campo: Partial<Pick<Tarefa, 'status' | 'prio'>>) => void;
type Ctx = { larg: Largura; prefs: Prefs; mudar: Mudar; abertos: Set<string>; alternar: (id: string) => void };

function No({ t, nivel, c }: { t: Tarefa; nivel: number; c: Ctx }) {
  const { larg, prefs, mudar, abertos, alternar } = c;
  const area = AREAS.find((a) => a.id === t.area);
  const { modo, tema } = useGeg();
  const tons = area ? tonsDaArea(area.cor, modo, tema.cores.superficie) : undefined;
  const prog = progDe(t);
  const temFilhos = !!t.filhos?.length;
  const aberto = temFilhos && abertos.has(t.id);
  const s = statusDe(t);
  const status = temFilhos
    ? <StatusDerivado s={s} titulo={t.titulo} curta={larg === 'celular'} estilo={prefs.status} />
    : <SeletorStatus estilo={prefs.status} valor={s} titulo={t.titulo} curta={larg === 'celular'} aoMudar={(x: Status) => mudar(t.id, { status: x })} />;
  const indicador = <IndicadorProg p={prog} v={prefs.barra} num={prefs.numero} cor={prefs.corProg} titulo={t.titulo} tons={tons} />;
  return (
    <li className="no">
      <div className="ln" data-s={s} data-nivel={nivel} style={{ '--nivel': nivel, '--ln-hover': tons?.suave } as CSSProperties} data-fechada={!pendente(s) || undefined}>
        {temFilhos ? (
          <button type="button" className="ln-exp" aria-expanded={aberto} aria-label={`${aberto ? 'Recolher' : 'Expandir'} subtarefas de ${t.titulo}`} onClick={() => alternar(t.id)}>
            <Icone nome="chev" tamanho={14} />
          </button>
        ) : <span className="ln-exp" />}
        {prefs.status === 'compacto' && prefs.posCompacto === 'inicio' && <span className="ln-status-c">{status}</span>}
        <IconeArea a={area} objetivo={t.objetivo} estilo={prefs.icone} />
        {larg === 'celular' ? (
          <span className="ln-corpo">
            <span className="ln-titulo">{t.titulo}</span>
            {prog && <span className="ln-meta">{indicador}</span>}
          </span>
        ) : <span className="ln-titulo">{t.titulo}</span>}
        {prefs.nomeArea === 'coluna' && larg === 'desktop' && <NomeArea a={area} />}
        {larg === 'desktop' && <span className="ln-prog">{indicador}</span>}
        <span className="ln-prio" data-e={prefs.prio}><SeletorPrio estilo={prefs.prio} valor={t.prio} titulo={t.titulo} aoMudar={(p: Prioridade) => mudar(t.id, { prio: p })} /></span>
        {prefs.status === 'pilula' && <span className="ln-status">{status}</span>}
        {prefs.status === 'compacto' && prefs.posCompacto === 'fim' && <span className="ln-status-c ln-status-c--fim">{status}</span>}
      </div>
      {aberto && (
        <ul aria-label={`Subtarefas de ${t.titulo}`}>
          {t.filhos!.map((f) => <No key={f.id} t={f} nivel={nivel + 1} c={c} />)}
        </ul>
      )}
    </li>
  );
}

function Lista({ tarefas, c }: { tarefas: Tarefa[]; c: Ctx }) {
  const { larg, prefs } = c;
  return (
    <div className="lista" data-larg={larg} data-cor={prefs.fazendo} data-num={prefs.numero} data-destaque={prefs.destaque} data-fok={prefs.fundoOk} data-status={prefs.status}>
      {larg === 'desktop' && (
        <div className="lista-cab" aria-hidden="true">
          <span className="c-exp" />
          {prefs.status === 'compacto' && prefs.posCompacto === 'inicio' && <span className="c-status-c" />}
          <span className="c-area" /><span className="c-titulo">Tarefa</span>{prefs.nomeArea === 'coluna' && <span className="c-area-nome">Área</span>}<span className="c-prog">Progresso</span><span className="c-prio" data-e={prefs.prio}>Prior.</span>
          {prefs.status === 'pilula' && <span className="c-status">Status</span>}
          {prefs.status === 'compacto' && prefs.posCompacto === 'fim' && <span className="c-status-c ln-status-c--fim" />}
        </div>
      )}
      <ul aria-label="Tarefas">
        {tarefas.map((t) => <No key={t.id} t={t} nivel={0} c={c} />)}
      </ul>
    </div>
  );
}

const mapear = (ts: Tarefa[], id: string, campo: Partial<Tarefa>): Tarefa[] =>
  ts.map((t) => (t.id === id ? { ...t, ...campo } : t.filhos ? { ...t, filhos: mapear(t.filhos, id, campo) } : t));

type OpcaoSeg = { valor: string; rotulo: string };
function Pref<K extends keyof Prefs>({ k, rotulo, opcoes, prefs, setPrefs, classe }: { k: K; rotulo: string; opcoes: OpcaoSeg[]; prefs: Prefs; setPrefs: (f: (p: Prefs) => Prefs) => void; classe?: string }) {
  return (
    <span className={['pref', classe].filter(Boolean).join(' ')}>
      {rotulo} <Segmentado rotulo={rotulo} valor={prefs[k] as string} aoMudar={(x) => setPrefs((p) => ({ ...p, [k]: x }))} opcoes={opcoes} />
    </span>
  );
}

export function App() {
  const [tema, setTema] = useState<'claro' | 'escuro'>('escuro');
  const [prefs, setPrefs] = useState<Prefs>({
    prio: 'numero', status: 'pilula', destaque: 'nenhum', fazendo: 'marca', nomeArea: 'oculto',
    icone: 'contorno', posCompacto: 'inicio', barra: 'fina', numero: 'nenhum', corProg: 'area', fundoOk: 'neutro',
  });
  const [tarefas, setTarefas] = useState(TAREFAS);
  const mudar: Mudar = (id, campo) => setTarefas((ts) => mapear(ts, id, campo));
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set());
  const alternar = (id: string) => setAbertos((a) => { const n = new Set(a); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const p = { prefs, setPrefs };

  return (
    <GegProvider perfil={PERFIL} tema={tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · tela Tarefas · componente 6 de 8 · consolidado</p>
        <h1>Linha de tarefa</h1>
        <p>
          A tabela lista só tarefas; os objetivos mensais ficam na tela Mês. A tarefa que faz parte de um objetivo
          tem o ícone da área num círculo, e a dica diz qual é o objetivo. A tarefa com subtarefas abre e fecha
          (começa fechada), e o status dela vem das subtarefas.
        </p>
      </header>

      <div className="controles">
        <Segmentado rotulo="Tema" valor={tema} aoMudar={(x) => setTema(x as 'claro' | 'escuro')} opcoes={[{ valor: 'claro', rotulo: 'Claro' }, { valor: 'escuro', rotulo: 'Escuro' }]} />
      </div>

      <section className="prefs" aria-label="Preferências de exibição">
        <b>Preferências de exibição</b>
        <Pref k="prio" rotulo="Prioridade" opcoes={[{ valor: 'numero', rotulo: 'Número' }, { valor: 'pilula', rotulo: 'Pílula' }]} {...p} />
        <Pref k="status" rotulo="Status" opcoes={[{ valor: 'pilula', rotulo: 'Pílula' }, { valor: 'compacto', rotulo: 'Compacto' }]} {...p} />
        <Pref k="posCompacto" rotulo="Posição do compacto" opcoes={[{ valor: 'inicio', rotulo: 'No início' }, { valor: 'fim', rotulo: 'Após a prioridade' }]} {...p} />
        <Pref k="destaque" rotulo='Destaque de "Fazendo"' opcoes={[{ valor: 'nenhum', rotulo: 'Nenhum' }, { valor: 'fundo', rotulo: 'Fundo na linha' }]} {...p} />
        <Pref k="fazendo" rotulo='Cor de "Fazendo"' opcoes={[{ valor: 'marca', rotulo: 'Marca' }, { valor: 'ambar', rotulo: 'Âmbar' }, { valor: 'neutro', rotulo: 'Neutro' }]} {...p} />
        <Pref k="fundoOk" rotulo='Fundo de "Concluída"' opcoes={[{ valor: 'nenhum', rotulo: 'Nenhum' }, { valor: 'neutro', rotulo: 'Neutro' }, { valor: 'verde', rotulo: 'Verde' }]} {...p} />
        <Pref k="icone" rotulo="Ícone da área" opcoes={[{ valor: 'contorno', rotulo: 'Contorno' }, { valor: 'cheio', rotulo: 'Preenchido' }]} {...p} />
        <Pref k="nomeArea" rotulo="Nome da área" classe="pref--nome" opcoes={[{ valor: 'oculto', rotulo: 'Ao passar o mouse' }, { valor: 'coluna', rotulo: 'Coluna' }]} {...p} />
        <Pref k="barra" rotulo="Barra de progresso" classe="pref--barra" opcoes={[{ valor: 'fina', rotulo: 'Fina' }, { valor: 'tingida', rotulo: 'Tingida' }, { valor: 'segmentada', rotulo: 'Segmentada' }, { valor: 'onda', rotulo: 'Onda suave' }]} {...p} />
        <Pref k="numero" rotulo="Número do progresso" classe="pref--num" opcoes={[{ valor: 'nenhum', rotulo: 'Sem número' }, { valor: 'pct', rotulo: '40%' }, { valor: 'cont', rotulo: '2/5' }]} {...p} />
        <Pref k="corProg" rotulo="Cor do progresso" opcoes={[{ valor: 'area', rotulo: 'Da área' }, { valor: 'neutra', rotulo: 'Neutra clara' }]} {...p} />
      </section>

      <section className="variante">
        <div className="variante-texto">
          <h2>Linha consolidada</h2>
          <p>
            Status da tarefa-mãe: todas as subtarefas concluídas → Concluída; alguma fazendo, ou parte concluída →
            Fazendo; alguma parada → Parada; nenhuma iniciada → Não iniciada; canceladas não contam. Ele não se
            edita direto: muda pelas subtarefas.
          </p>
          <p>
            Preferências: ícone da área em contorno ou preenchido; fundo das concluídas (neutro por padrão); status
            compacto no início da linha ou depois da prioridade. Passe o mouse no ícone da área: a dica mostra a área
            na cor dela e, se a tarefa for de um objetivo, o objetivo do mês.
          </p>
        </div>
        <div className="molduras">
          <figure>
            <figcaption>Celular · 375 px</figcaption>
            <div className="moldura moldura--celular"><Lista tarefas={tarefas} c={{ larg: 'celular', prefs, mudar, abertos, alternar }} /></div>
          </figure>
          <figure>
            <figcaption>Desktop · coluna da tabela</figcaption>
            <div className="moldura moldura--desktop"><Lista tarefas={tarefas} c={{ larg: 'desktop', prefs, mudar, abertos, alternar }} /></div>
          </figure>
        </div>
      </section>
    </GegProvider>
  );
}
