/* Ano: os objetivos do ano, a linha do tempo dos mensais e as estatísticas. Fala de um ano só; comparar anos é da Revisão. */
import { useEffect, useMemo, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { Botao, Icone } from '@geg-labs/react';
import { IcArea, Janela, Painel } from '../../src/tela/controles';
import { AREAS } from '../../src/tela/dados';
import { GlifoStatus } from '../../src/tela/status';
import { ANO_ATUAL, faixasDe, faixasDeJaneiro, feitoNoAno, filas, hojeEmMeses, mesPorExtenso, NOMES_MES, novoPasso, parteDoAno, porMes, previsto, progressoAno, vazio, type Anos, type Como, type Faixa, type ObjAno } from './anual';
import { fmt, pct, unidade } from './contas';
import { id, type Item, type Obj } from './dados';
import { Explorar, L_AREAS, medidoresArea, mesesDoAno, type Ver } from './explorar';
import { habitosDe } from './habitos';
import { ANO, nomeMes, noMes, sequencia, textoSeq } from './historico';
import { areaDe, Campo, Chev, Gat, MaisAcoes, Par, Quanto, SeletorArea, Trilho, useTom } from './pecas';
import { feitasAno } from './revisao-dados';
import './ano-pagina.css';

type Vista = 'objetivos' | 'tempo' | 'numeros';
const VISTAS: [Vista, string][] = [['objetivos', 'Objetivos'], ['tempo', 'Linha do tempo'], ['numeros', 'Estatísticas']];
interface Props { ano: number; objs: Obj[]; jan: Obj[]; soltos: Item[]; anos: Anos; setAnos: Dispatch<SetStateAction<Anos>>; editando: boolean; celular: boolean; larg: 'celular' | 'desktop'; verMes: () => void; avisar: (txt: string, desfazer: () => void) => void; emJaneiro: (o: Obj) => void }

/** O ano do objetivo contra o ideal: um ponto por mês, até hoje, e o pontilhado até dezembro. */
function Trajetoria({ o, objs }: { o: ObjAno; objs: Obj[] }) {
  const w = 460, h = 130, ms = porMes(o, objs), total = feitoNoAno(o, objs), topo = Math.max(o.meta, previsto(total));
  const x = (m: number) => 4 + (m / 12) * (w - 16), y = (v: number) => 8 + (1 - v / topo) * (h - 16);
  let s = 0;
  const ps: [number, number][] = [[0, 0], ...ms.slice(0, ANO).map((v, m): [number, number] => [m + 1, (s += v)]), [hojeEmMeses(), total]];
  const d = ps.map(([m, v], k) => `${k ? 'L' : 'M'}${x(m).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  return (
    <div className="ao-traj">
      <svg className="tj" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`${fmt(total)} de ${fmt(o.meta)} ${o.un}`}>
        <line x1={x(0)} x2={x(12)} y1={y(0)} y2={y(0)} className="ln-grade" /><line x1={x(0)} y1={y(0)} x2={x(12)} y2={y(o.meta)} className="tj-ideal" />
        <path d={`${d}L${x(hojeEmMeses())} ${y(0)}L${x(0)} ${y(0)}Z`} className="tj-sob" /><path d={d} className="tj-linha" />
        <circle cx={x(hojeEmMeses())} cy={y(total)} r="4" className="tj-pto" />
      </svg>
      <p className="ao-meses">{NOMES_MES.map((n, m) => <span key={n} title={`${mesPorExtenso(m)}: ${fmt(ms[m]!)} ${unidade(ms[m]!, o.un)}`} data-hoje={m === ANO ? '' : undefined}>{n[0]}</span>)}</p>
    </div>
  );
}
/** O que falta e onde termina. Ex.: 343 de 400 km no dia 350 → faltam 57; nesse passo, termina em 358. */
function situacao(o: ObjAno, objs: Obj[]) {
  const f = feitoNoAno(o, objs), falta = o.meta - f, fim = Math.floor(previsto(f));
  return falta <= 0 ? 'Cumprido.' : `${falta === 1 ? 'Falta' : 'Faltam'} ${fmt(falta)} ${unidade(falta, o.un)}.${fim < o.meta && fim > f ? ` Nesse passo, o ano termina em ${fmt(fim)}.` : ''}`;
}

function Linha({ o, fs, aberto, abrir, edita, mudar, tirar, p }: { o: ObjAno; fs: Faixa[]; aberto: boolean; abrir: () => void; edita: boolean; mudar: (f: (o: ObjAno) => ObjAno, aviso?: string) => void; tirar: () => void; p: Props }) {
  const tom = useTom(), { ano, objs, celular } = p, v = ano ? 0 : progressoAno(o, objs), ms = fs.filter((f) => o.mensais.includes(f.titulo)), ok = ms.filter((f) => f.v >= 1).length;
  const [texto, setTexto] = useState('');
  const feito = feitoNoAno(o, objs), conta = o.como === 'numero' ? `${ano ? '' : `${fmt(feito)} de `}${fmt(o.meta)} ${o.un}` : o.como === 'passos' ? `${ano ? '' : `${o.passos.filter((x) => x.mes != null).length} de `}${o.passos.length} passos` : ms.length ? `${ok} de ${ms.length} mensais cumpridos` : 'sem meta';
  const parteMes = Math.ceil(o.meta / 12), nomeMensal = o.como === 'numero' ? o.titulo.replace(/[\d.,]+( mil)?/, fmt(parteMes)) : o.titulo;
  /** Um doze avos da meta. Ex.: correr 400 km no ano → 34 km em janeiro. */
  const criarMensal = () => { mudar((x) => ({ ...x, mensais: [...x.mensais, nomeMensal] })); p.emJaneiro({ id: id(), titulo: nomeMensal, area: o.area, prio: null, itens: o.como === 'numero' ? [{ id: id(), titulo: nomeMensal, tipo: 'quantidade', compromisso: parteMes, unidade: o.un, feito: 0, log: [] }] : [] }); };
  const somar = o.como === 'numero' && !o.item && !ano;
  return (
    <li style={tom(o)}>
      <div className="mn-ln" onClick={(e) => !(e.target as HTMLElement).closest('button, input, .painel, .geg-menu, .folha, .folha-veu') && abrir()}>
        <button type="button" className="mn-seta" aria-expanded={aberto} aria-label={`${aberto ? 'Fechar' : 'Abrir'} ${o.titulo}`} onClick={abrir}><Chev /></button>
        {edita ? <SeletorArea area={o.area} celular={celular} titulo={o.titulo} mudar={(area) => mudar((x) => ({ ...x, area }))} /> : <IcArea a={areaDe(o)} tam={17} />}
        <span className="mn-tit">{edita ? <Campo valor={o.titulo} rotulo={`Nome de ${o.titulo}`} mudar={(titulo) => mudar((x) => ({ ...x, titulo }))} /> : o.titulo}</span>
        {v == null || ano ? <span className="mn-qtd ao-qtd">{conta}</span> : <Trilho v={v} esp={parteDoAno()} rotulo={`${pct(v)} do objetivo`} dica={<><Par a="Feito" b={conta} tom="feito" /><Par a="O ano, até hoje" b={pct(parteDoAno())} tom="risco" /></>} />}
        <span className="mn-pct">{ano || v == null ? null : v >= 1 ? <Icone nome="check" tamanho={16} /> : pct(v)}{edita && <MaisAcoes nome={o.titulo} acoes={[{ rotulo: 'Excluir', icone: 'trash', perigo: true, aoPressionar: tirar }]} />}</span>
      </div>
      {aberto && (
        <div className="mn-dentro ao-dentro">
          {edita ? <p><Campo valor={o.motivo ?? ''} dica="Por que isso importa?" rotulo={`Motivo de ${o.titulo}`} mudar={(motivo) => mudar((x) => ({ ...x, motivo }))} /></p> : o.motivo && <p>{o.motivo}</p>}
          {edita && o.como === 'numero' && <p>Meta: <Campo numero valor={o.meta ? String(o.meta) : ''} rotulo={`Meta de ${o.titulo}`} mudar={(x) => mudar((y) => ({ ...y, meta: Number(x) }))} /> <Campo valor={o.un} rotulo={`Unidade de ${o.titulo}`} mudar={(un) => mudar((y) => ({ ...y, un }))} /></p>}
          <div className="ao-partes">
            {o.como === 'numero' && !ano && !edita && <div><Trajetoria o={o} objs={objs} /><p className="ao-nota">{situacao(o, objs)}{o.item && ' Dezembro soma sozinho do que você registra no mês.'}</p>
              {somar && <Painel rotulo={`Registrar em ${o.titulo}`} titulo={celular ? o.titulo : undefined} largura={230} alinhar="esquerda" folha={celular} gatilho={<Gat className="nb ao-mais"><Icone nome="plus" tamanho={14} />Registrar</Gat>}>{(fechar) => <Quanto i={{ id: o.id, titulo: o.titulo, tipo: 'quantidade', compromisso: o.meta, unidade: o.un, feito, log: [] }} fechar={fechar} registrar={(n) => mudar((x) => ({ ...x, meses: Array.from({ length: 12 }, (_, m) => (x.meses[m] ?? 0) + (m === ANO ? n : 0)) }), `${fmt(n)} ${unidade(n, o.un)} em ${o.titulo}`)} />}</Painel>}</div>}
            {o.como === 'passos' && <ul className="ao-lista" aria-label={`Passos de ${o.titulo}`}>
              {o.passos.map((x) => <li key={x.id}>
                {edita || ano ? <GlifoStatus s={x.mes != null ? 'done' : 'todo'} tam={16} /> : <button type="button" className="ao-passo" aria-pressed={x.mes != null} aria-label={x.titulo} onClick={() => mudar((y) => ({ ...y, passos: y.passos.map((z) => (z.id === x.id ? { ...z, mes: z.mes == null ? ANO : null } : z)) }))}><GlifoStatus s={x.mes != null ? 'done' : 'todo'} tam={16} /></button>}
                <span>{edita ? <Campo valor={x.titulo} rotulo={`Passo ${x.titulo}`} mudar={(titulo) => mudar((y) => ({ ...y, passos: y.passos.map((z) => (z.id === x.id ? { ...z, titulo } : z)) }))} /> : x.titulo}</span>
                {edita ? <button type="button" className="nb md-fecha" aria-label={`Tirar ${x.titulo}`} onClick={() => mudar((y) => ({ ...y, passos: y.passos.filter((z) => z.id !== x.id) }))}><Icone nome="x" tamanho={14} /></button> : <small>{x.mes != null ? mesPorExtenso(x.mes) : ''}</small>}
              </li>)}
              {edita && <li><Icone nome="plus" tamanho={14} /><input aria-label={`Novo passo em ${o.titulo}`} placeholder="Novo passo" value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && texto.trim()) { mudar((y) => ({ ...y, passos: [...y.passos, novoPasso(texto.trim())] })); setTexto(''); } }} /></li>}
            </ul>}
            {!edita && ms.length > 0 && <div><h4>Nos meses</h4><ul className="ao-lista">{ms.map((f) => <li key={`${f.titulo}${f.de}`}><small>{quando(f, true)}</small><span>{f.de <= ANO && f.ate === ANO ? <button type="button" className="ao-ir" onClick={p.verMes}>{f.titulo}</button> : f.titulo}</span><small>{f.v >= 1 ? <Icone nome="check" tamanho={14} rotulo="cumprido" /> : pct(f.v)}</small></li>)}</ul></div>}
          </div>
          {!!ano && !edita && <button type="button" className="nb ao-mais" onClick={criarMensal}><Icone nome="plus" tamanho={14} />Criar em janeiro</button>}
        </div>
      )}
    </li>
  );
}
const quando = (f: Faixa, curto = false) => { const n = curto ? (m: number) => NOMES_MES[m]! : mesPorExtenso; return f.de === f.ate ? n(f.de) : `${n(f.de)} a ${n(f.ate)}`; };

const COMO: [Como, string, string][] = [['numero', 'Um número', 'Ex.: ler 12 livros. Os meses vão somando.'], ['passos', 'Passos', 'Uma lista curta do que precisa acontecer.'], ['direcao', 'Só a direção', 'Sem porcentagem: os objetivos dos meses contam a história.']];
function Novo({ ano, celular, criar }: { ano: number; celular: boolean; criar: (o: ObjAno) => void }) {
  const [r, setR] = useState<ObjAno | null>(null), [texto, setTexto] = useState('');
  const por = (c: Partial<ObjAno>) => setR((x) => x && { ...x, ...c });
  const somar = () => { if (texto.trim() && r) por({ passos: [...r.passos, novoPasso(texto.trim())] }); setTexto(''); };
  const pronto = !!r?.titulo.trim() && (r.como !== 'numero' || r.meta > 0);
  return (
    <>
      <button type="button" className="cr-linha mn-nova" onClick={() => setR(vazio())}><span className="cr-mais"><Icone nome="plus" tamanho={16} /></span>Novo objetivo do ano</button>
      {r && (
        <Janela titulo={`Objetivo de ${ANO_ATUAL + ano}`} celular={celular} aoFechar={() => setR(null)} classe="mnj" rodape={<><span className="rp-esp" /><Botao tamanho="pequeno" desativado={!pronto} aoPressionar={() => { criar({ ...r, titulo: r.titulo.trim(), un: r.un.trim() || 'vezes' }); setR(null); }}>Criar objetivo</Botao></>}>
          <div className="ob-form ao-form">
            <input className="ob-tit" autoFocus aria-label="Nome do objetivo" placeholder="O que você quer deste ano?" value={r.titulo} onChange={(e) => por({ titulo: e.target.value })} />
            <textarea className="ob-mot" rows={1} aria-label="Motivo" placeholder="Por que isso importa? (opcional)" value={r.motivo ?? ''} onChange={(e) => por({ motivo: e.target.value })} />
            <div><SeletorArea area={r.area} celular={false} titulo={r.titulo || 'novo objetivo'} mudar={(area) => por({ area })}><span>{areaDe(r).nome}</span></SeletorArea></div>
            <h4>Como você vai acompanhar</h4>
            <div role="radiogroup" aria-label="Como acompanhar">{COMO.map(([c, nome, ex]) => <button key={c} type="button" role="radio" aria-checked={r.como === c} className="nb ao-como" onClick={() => por({ como: c })}><i /><span><b>{nome}</b><small>{ex}</small></span></button>)}</div>
            {r.como === 'numero' && <p className="ao-meta"><input className="md-num" inputMode="decimal" aria-label="Meta do ano" placeholder="12" value={r.meta || ''} onChange={(e) => por({ meta: Number(e.target.value.replace(/\D/g, '')) })} /><input className="md-num" aria-label="Unidade" placeholder="livros" value={r.un} onChange={(e) => por({ un: e.target.value })} />no ano</p>}
            {r.como === 'passos' && <div className="ob-itens"><ul>{r.passos.map((x) => <li key={x.id}><GlifoStatus s="todo" tam={16} /><span>{x.titulo}</span><span /><button type="button" className="nb" aria-label={`Tirar ${x.titulo}`} onClick={() => por({ passos: r.passos.filter((y) => y.id !== x.id) })}><Icone nome="x" tamanho={14} /></button></li>)}</ul><input className="ao-novo" aria-label="Novo passo" placeholder="Novo passo" value={texto} onChange={(e) => setTexto(e.target.value)} onBlur={somar} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); somar(); } }} /></div>}
          </div>
        </Janela>
      )}
    </>
  );
}

/** Os objetivos dos meses, por área. No celular rola de lado e abre em hoje. */
function LinhaDoTempo({ fs, p }: { fs: Faixa[]; p: Props }) {
  const tom = useTom(), { ano, celular, anos, objs } = p, rolo = useRef<HTMLDivElement>(null);
  useEffect(() => { const r = rolo.current!; r.scrollLeft = ano ? 0 : r.scrollWidth; }, [ano]);
  const donos = (f: Faixa) => anos[ano]!.find((o) => o.mensais.includes(f.titulo));
  const grupos = AREAS.map((a) => ({ a, os: anos[ano]!.filter((o) => o.area === a.id), xs: filas(fs.filter((f) => f.area === a.id)) })).filter((g) => g.os.length || g.xs.length);
  if (!grupos.length) return <p className="ao-vazio">Nada marcado em {ANO_ATUAL + ano} ainda.</p>;
  return (
    <div className="tl" ref={rolo} role="region" aria-label="Linha do tempo" tabIndex={0}>
      <div className="tl-dentro">
        <div className="tl-meses">{NOMES_MES.map((n, m) => <span key={n} data-hoje={!ano && m === ANO ? '' : undefined}>{n}</span>)}</div>
        {!ano && <i className="tl-hoje" style={{ left: `${(hojeEmMeses() / 12) * 100}%` }} />}
        {grupos.map(({ a, os, xs }) => (
          <section key={a.id} style={tom({ area: a.id })} aria-label={a.nome}>
            <h4><IcArea a={a} tam={15} />{a.nome}{os.length > 0 && <small>{os.map((o) => { const v = ano ? null : progressoAno(o, objs); return `${o.titulo}${v == null ? '' : `, ${pct(v)}`}`; }).join(' · ')}</small>}</h4>
            <div className="tl-filas">{xs.map((f) => (
              <span key={`${f.titulo}${f.de}`} className="tl-vaga" style={{ gridColumn: `${f.de + 1} / ${f.ate + 2}`, gridRow: f.fila + 1 }}>
                <Painel rotulo={f.titulo} titulo={celular ? f.titulo : undefined} largura={280} alinhar={f.de > 7 ? 'direita' : 'esquerda'} folha={celular} gatilho={<Gat className="tl-faixa" data-ok={f.v >= 1 ? '' : undefined} aria-label={`${f.titulo}, ${quando(f)}, ${f.v >= 1 ? 'cumprido' : pct(f.v)}`}><i style={{ width: pct(f.v) }} /><span>{f.titulo}</span></Gat>}>
                  <div className="tl-ficha" style={tom({ area: a.id })}>{!celular && <b>{f.titulo}</b>}<Par a="Quando" b={quando(f)} />{!ano && <Par a="Resultado" b={f.v >= 1 ? 'cumprido' : pct(f.v)} />}{donos(f) && <Par a="Do ano" b={donos(f)!.titulo} />}{!ano && f.ate === ANO && <button type="button" onClick={p.verMes}>Abrir em dezembro<Icone nome="chev" tamanho={14} /></button>}</div>
                </Painel>
              </span>
            ))}</div>
          </section>
        ))}
      </div>
    </div>
  );
}

function Numeros({ p, fs }: { p: Props; fs: Faixa[] }) {
  const { objs, soltos } = p, tom = useTom(), [ver, setVer] = useState<Ver>({ met: 'feitas' });
  const habs = useMemo(() => habitosDe({ objs, soltos }), [objs, soltos]), ms = useMemo(() => medidoresArea(habs, objs), [habs, objs]), js = useMemo(mesesDoAno, []), areas = useMemo(L_AREAS, []);
  const fatos = useMemo(() => {
    const ts = feitasAno(), noM = js.map((j) => ts.filter((t) => t.mes === j.mes).length), topo = noM.indexOf(Math.max(...noM)), horas = ts.reduce((s, t) => s + t.horas, 0);
    const porArea = AREAS.map((a) => ({ a, h: ts.filter((t) => t.area === a.id).reduce((s, t) => s + t.horas, 0) })).sort((x, y) => y.h - x.h)[0]!;
    const seqs = habs.filter((h) => !h.i.livre).map((h) => ({ h, s: sequencia(h.i) })), seq = seqs.sort((x, y) => y.s.melhor * (y.s.un === 'dia' ? 1 : 7) - x.s.melhor * (x.s.un === 'dia' ? 1 : 7))[0];
    const dias = habs.map((h) => ({ h, n: js.reduce((s, j) => { const x = noMes(h.i, j.mes); return s + (x && !h.i.livre ? x.feito : 0); }, 0) })).sort((x, y) => y.n - x.n)[0];
    const xs: [ReactNode, string, string?][] = [
      [`${fs.filter((f) => f.v >= 1).length} de ${fs.length}`, 'objetivos dos meses cumpridos'],
      [nomeMes(js[topo]!.mes), `o mês mais cheio, com ${noM[topo]} tarefas`],
      [porArea.a.nome, `levou ${pct(porArea.h / horas)} das horas em tarefas`, porArea.a.id],
    ];
    if (seq) xs.push([textoSeq(seq.s.melhor, seq.s.un), `a maior sequência, em ${seq.h.i.titulo}`, seq.h.area]);
    if (dias?.n) xs.push([`${dias.n} dias`, `de ${dias.h.i.titulo}, o hábito que você mais fez`, dias.h.area]);
    return xs;
  }, [js, habs, fs]);
  return (
    <div className="rv" data-larg={p.larg}><div className="rv-corpo">
      <section className="ex ao-fatos" aria-label="Destaques do ano">{fatos.map(([b, t, area]) => <p key={t} style={area ? tom({ area }) : undefined}><b>{b}</b><span>{t}</span></p>)}</section>
      <Explorar ano={js} medidores={ms} linhas={areas} todos="Todas as áreas" mes={0} per="mes" ver={ver} mudar={(v) => setVer((x) => ({ ...x, ...v }))} ir={() => {}} />
    </div></div>
  );
}

export function PaginaAno(p: Props) {
  const { ano, objs, jan, anos, setAnos, editando, celular, avisar } = p, lista = anos[ano]!;
  const [guardada, setVista] = useState<Vista>('objetivos'), vista = editando ? 'objetivos' : guardada, [aberto, setAberto] = useState<string | null>(null);
  const fs = useMemo(() => (ano ? faixasDeJaneiro(jan) : faixasDe(objs)), [ano, jan, objs]);
  const por = (f: (xs: ObjAno[]) => ObjAno[]) => setAnos((x) => (ano ? [x[0], f(x[1])] : [f(x[0]), x[1]]));
  const volta = () => setAnos(anos);
  /** Do ano que termina, o que não fechou e ainda não foi levado. */
  const sobra = ano ? anos[0].filter((o) => (progressoAno(o, objs) ?? 0) < 1 && !lista.some((x) => x.titulo === o.titulo)) : [];
  return (
    <div className="ao">
      {!editando && <div className="ex-mets ao-vistas" role="group" aria-label="Ver no ano">{VISTAS.filter(([v]) => !ano || v !== 'numeros').map(([v, n]) => <button key={v} type="button" aria-pressed={v === vista} onClick={() => setVista(v)}>{n}</button>)}</div>}
      {vista === 'tempo' ? <LinhaDoTempo fs={fs} p={p} /> : vista === 'numeros' ? <Numeros p={p} fs={fs} /> : (
        <>
          <ul className="mn-lista" aria-label={`Objetivos de ${ANO_ATUAL + ano}`}>{lista.map((o) => <Linha key={o.id} o={o} fs={fs} p={p} edita={editando} aberto={aberto === o.id} abrir={() => setAberto(aberto === o.id ? null : o.id)} mudar={(f, aviso) => { if (aviso) avisar(aviso, volta); por((xs) => xs.map((x) => (x.id === o.id ? f(x) : x))); }} tirar={() => { avisar(`${o.titulo} saiu do ano`, volta); por((xs) => xs.filter((x) => x.id !== o.id)); }} />)}</ul>
          <Novo ano={ano} celular={celular} criar={(o) => { por((xs) => [...xs, o]); setAberto(o.id); }} />
          {sobra.length > 0 && !editando && <section className="ao-sobra" aria-label={`De ${ANO_ATUAL}`}><h4>Ainda em aberto em {ANO_ATUAL}</h4><ul className="ao-lista">{sobra.map((o) => <li key={o.id}><IcArea a={areaDe(o)} tam={16} /><span>{o.titulo}</span><button type="button" className="ao-levar" aria-label={`Levar ${o.titulo} para ${ANO_ATUAL + 1}`} onClick={() => por((xs) => [...xs, { ...o, id: id(), meses: [], item: undefined, mensais: [o.titulo], passos: o.passos.filter((x) => x.mes == null) }])}>Levar</button></li>)}</ul></section>}
        </>
      )}
    </div>
  );
}
