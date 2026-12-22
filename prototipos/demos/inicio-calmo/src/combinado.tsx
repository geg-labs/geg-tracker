/* O combinado do dia sem entidade nova: "está no dia" é o plano para hoje que a tarefa já tem (ou o prazo de hoje).
Vencidas, deixadas para trás e itens de objetivo abaixo do ritmo fazem uma pergunta só: em que dia isso entra? */
import { useState, type DragEvent, type ReactNode } from 'react';
import { ehRapida, type Tarefa } from '../../src/tela/dados';
import { achatar } from '../../src/tela/inicio/grupos';
import { curto, diaDe, NOMES_DIA } from '../../src/tela/inicio/pecas';
import { pendente } from '../../src/tela/status';
import { DIAS } from '../../src/tela/visoes';
import { Caixa, coisa, Tempo, Txt, type Coisa, type Dia } from './dia';

const N = ['nenhuma', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze'];
export const num = (n: number) => N[n] ?? String(n);
export const Mai = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const pl = (n: number, um: string, varios: string) => `${num(n)} ${n === 1 ? um : varios}`;
export const nomeDia = (n: number) => (n === 0 ? 'hoje' : n === 1 ? 'amanhã' : `${DIAS[diaDe(n).getDay()]} ${diaDe(n).getDate()}`);

/** Sem estimativa conta 15 min; rápida, 5. Dias e semanas não se convertem (contam 2 h do dia). */
const SEM_ESTIMATIVA = 15;
function minutos(t?: Tarefa): number {
  if (!t) return SEM_ESTIMATIVA;
  const fs = t.filhos?.filter((f) => pendente(f.status));
  if (fs?.length) return fs.reduce((s, f) => s + minutos(f), 0);
  if (t.tempo) return t.tempo.un === 'min' ? t.tempo.n : t.tempo.un === 'h' ? t.tempo.n * 60 : 120;
  return ehRapida(t) ? 5 : SEM_ESTIMATIVA;
}
export const carga = (xs: Coisa[]) => xs.reduce((s, x) => s + minutos(x.t), 0);
export function duracao(m: number): string {
  if (m < 60) return `${Math.max(5, Math.round(m / 5) * 5)} min`;
  const q = Math.round(m / 30) / 2;
  return `${Math.floor(q)} h${q % 1 ? ' 30' : ''}`;
}
/** Quanto costuma caber num dia (no app viria das últimas semanas; aqui é exemplo). */
export const COSTUMA = 240;
export const FOLGA = 30;

export function useCombinado(d: Dia) {
  const [sel, setSel] = useState<string | null>(null);
  const [levando, setLevando] = useState<Coisa | null>(null);
  const [alvo, setAlvo] = useState<number | null>(null);
  const hoje: Coisa[] = [];
  const decidir: Coisa[] = [];
  const futuro: { x: Coisa; dia: number }[] = [];
  const passado: Coisa[] = [];
  for (const i of achatar(d.p.linhas)) {
    const { t } = i;
    const plano = t.plano && 'dia' in t.plano ? t.plano.dia : undefined;
    if (!pendente(t.status)) {
      if (t.status === 'done' && t.fechada != null && t.fechada >= 1 && t.fechada <= 3 && !t.filhos?.length) passado.push(coisa(i, ''));
      continue;
    }
    if (plano != null && plano > 0) futuro.push({ x: coisa(i, t.prazo === plano ? 'vence' : t.prazo != null && t.prazo > plano ? `vence ${curto(t.prazo)}` : undefined), dia: plano });
    else if (plano === 0 || t.prazo === 0) hoje.push(coisa(i));
    else if (t.prazo != null && t.prazo < 0) decidir.push(coisa(i));
    else if (plano != null) decidir.push(coisa(i, `era ${curto(plano)}`));
    else if (t.prazo != null) futuro.push({ x: coisa(i, 'vence'), dia: t.prazo });
  }
  for (const x of d.objetivos) {
    const q = d.planos[x.id];
    const dia = q && 'dia' in q ? q.dia : undefined;
    if (dia === 0) hoje.push(x);
    else if (dia != null) futuro.push({ x, dia });
    else if (!(x.id in d.planos)) decidir.push(x);
  }
  const p = (x: Coisa) => x.prio ?? 9;
  const peso = (x: Coisa) => (x.tom === 'hoje' ? 0 : x.tom === 'venceu' ? 1 : 2);
  hoje.sort((a, b) => peso(a) - peso(b) || p(a) - p(b));
  const urg = (x: Coisa) => (x.tom === 'venceu' ? 0 : x.obj ? 2 : 1);
  decidir.sort((a, b) => urg(a) - urg(b) || p(a) - p(b));
  const doDia = (rel: number) => futuro.filter((f) => f.dia === rel).map((f) => f.x);

  // Sugestão: hoje enquanto couber no que costuma caber; depois, o primeiro dia com espaço (meio dia de folga).
  const sugestao = new Map<string, number>();
  const usado = Array.from({ length: 8 }, (_, i) => (i === 0 ? carga(hoje) + carga(d.feitas) : carga(doDia(i))));
  for (const x of decidir) {
    const m = carga([x]);
    let dia = usado.findIndex((u, i) => u + m <= (i === 0 ? COSTUMA + FOLGA : COSTUMA / 2));
    if (dia < 0) dia = 7;
    usado[dia]! += m;
    sugestao.set(x.id, dia);
  }
  const dar = (pares: [Coisa, number][], txt?: string) => {
    const antes = pares.map(([x]) => [x, x.t?.plano] as const);
    pares.forEach(([x, dia]) => d.planejar(x, { dia }));
    setSel(null);
    if (txt) d.avisar(txt, () => antes.forEach(([x, q]) => (x.obj ? d.esquecer(x.id) : d.planejar(x, q))));
  };
  const mover = (x: Coisa, dia: number) => dar([[x, dia]], dia === 0 ? 'Entrou em hoje' : `Foi para ${nomeDia(dia)}`);
  const soltar = (rel: number) => ({
    'data-alvo': alvo === rel ? '' : undefined,
    onDragOver: (e: DragEvent) => { if (levando) { e.preventDefault(); setAlvo(rel); } },
    onDragLeave: () => setAlvo((a) => (a === rel ? null : a)),
    onDrop: (e: DragEvent) => { e.preventDefault(); if (levando) mover(levando, rel); setAlvo(null); setLevando(null); },
  });
  const pegar = (x: Coisa) => ({
    draggable: true,
    onDragStart: (e: DragEvent) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', x.titulo); setLevando(x); },
    onDragEnd: () => { setLevando(null); setAlvo(null); },
  });
  const acrescentar = (titulo: string) =>
    d.p.acoes.criar({ id: crypto.randomUUID(), titulo, area: '', prio: null, status: 'todo', criada: 0, plano: { dia: 0 } });
  return { d, hoje, decidir, futuro, passado, doDia, sugestao, dar, mover, sel, setSel, levando, soltar, pegar, acrescentar, vencem: hoje.filter((x) => x.tom === 'hoje').length };
}
export type Comb = ReturnType<typeof useCombinado>;

/* ------------------------------------------------------------------ peças da rodada 2 */
/** Uma linha, um gesto: tocar no nome abre o que dá para fazer com ela, no lugar (igual no celular e no computador). */
export function It({ x, m, apagada, feita }: { x: Coisa; m: Comb; apagada?: boolean; feita?: boolean }) {
  const { d } = m;
  const aberta = m.sel === x.id;
  const estaHoje = m.hoje.some((h) => h.id === x.id);
  return (
    <li className="k-ln q-it" data-id={x.id} data-tom={x.tom} data-apagada={apagada ? '' : undefined} data-feita={feita ? '' : undefined}
      data-saindo={d.saindo.has(x.id) ? '' : undefined} {...(feita ? {} : m.pegar(x))}>
      <Caixa x={x} d={d} feita={feita} />
      <button type="button" className="k-tit" aria-expanded={aberta} onClick={() => m.setSel(aberta ? null : x.id)}>{x.titulo}</button>
      {x.fato && !feita && <span className="k-fato">{x.fato}</span>}
      {aberta && (
        <span className="d-acoes">
          {x.t && <Txt aoClicar={() => d.abrir(x)}>Detalhes</Txt>}
          {!feita && [0, 1, 2, 3, 4, 5].filter((n) => n > 0 || !estaHoje).map((n) => <Txt key={n} aoClicar={() => m.mover(x, n)}>{nomeDia(n)}</Txt>)}
        </span>
      )}
    </li>
  );
}
export const Its = ({ xs, m, feita, apaga }: { xs: Coisa[]; m: Comb; feita?: boolean; apaga?: (x: Coisa) => boolean }) => (
  <ul className="k-lista">{xs.map((x) => <It key={x.id} x={x} m={m} feita={feita} apagada={apaga?.(x)} />)}</ul>
);
/** Trecho clicável dentro de uma frase: quebra de linha como texto. */
export const Trecho = ({ aoClicar, children, ativo, rotulo, classe = 'q-trecho' }: { aoClicar: () => void; children: ReactNode; ativo?: boolean; rotulo?: string; classe?: string }) => (
  <span role="button" tabIndex={0} className={classe} aria-pressed={ativo} aria-label={rotulo} onClick={aoClicar}
    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); aoClicar(); } }}>{children}</span>
);
export type Foco = 'vencem' | 'decidir';
/** A frase do dia. Sempre a mesma ordem: quanto falta, quanto tempo, o que não pode esperar. */
export function Frase({ m, foco, setFoco }: { m: Comb; foco?: Foco | null; setFoco?: (f: Foco | null) => void }) {
  const n = m.hoje.length;
  const { d } = m;
  const T = (k: Foco, txt: string) => (setFoco ? <Trecho ativo={foco === k} aoClicar={() => setFoco(foco === k ? null : k)}>{txt}</Trecho> : txt);
  const v = m.vencem, q = m.decidir.length;
  const resto = (
    <>
      {v > 0 && T('vencem', `${Mai(num(v))} ${v === 1 ? 'vence' : 'vencem'} hoje`)}
      {v > 0 && q > 0 && ' e '}
      {q > 0 && T('decidir', `${v ? num(q) : Mai(num(q))} ${q === 1 ? 'pede' : 'pedem'} um dia`)}
      {(v > 0 || q > 0) && '.'}
    </>
  );
  if (!n) return <>{d.feitas.length ? 'Tudo feito por hoje. ' : 'Nada planejado para hoje. '}{resto}</>;
  return <>{d.feitas.length ? `${n === 1 ? 'Falta' : 'Faltam'} ${num(n)}` : `${Mai(pl(n, 'coisa', 'coisas'))} para hoje`}, cerca de {duracao(carga(m.hoje))}. {resto}</>;
}
export function HabitosLinha({ d }: { d: Dia }) {
  if (!d.habitos.length) return null;
  return (
    <div className="q-habitos" role="group" aria-label="Hábitos de hoje">
      {d.habitos.map((h) => (
        <button key={h.id} type="button" aria-pressed={h.hoje} onClick={() => d.marcarHabito(h.id)}>
          <i className="k-caixa" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M4 8.300l2.700 2.700L12 5.500" /></svg></i>{h.nome}
        </button>
      ))}
    </div>
  );
}
export function Acrescentar({ m }: { m: Comb }) {
  const [v, setV] = useState('');
  return (
    <form className="q-add" onSubmit={(e) => { e.preventDefault(); if (v.trim()) m.acrescentar(v.trim()); setV(''); }}>
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder="Acrescentar ao dia" aria-label="Acrescentar ao dia" />
    </form>
  );
}
/** Dar um dia ao que pede um: a sugestão já vem pronta, agrupada por dia. Tocar num nome troca o dia dele. */
export function Decisao({ m, aoFim, depois }: { m: Comb; aoFim: () => void; depois: () => void }) {
  const [troca, setTroca] = useState<Record<string, number>>({});
  const [qual, setQual] = useState<string | null>(null);
  const de = (x: Coisa) => troca[x.id] ?? m.sugestao.get(x.id) ?? 0;
  const dias = [...new Set(m.decidir.map(de))].sort((a, b) => a - b);
  const entram = m.decidir.filter((x) => de(x) === 0);
  const total = [...m.hoje, ...entram];
  const passa = carga(total) > COSTUMA + FOLGA;
  return (
    <div className="q-decisao">
      <dl>
        {dias.map((dia) => {
          const xs = m.decidir.filter((x) => de(x) === dia);
          const aberto = xs.find((x) => x.id === qual);
          return (
            <div key={dia}>
              <dt>{nomeDia(dia)}</dt>
              <dd>
                {xs.map((x, i) => (
                  <span key={x.id}>{i > 0 && ', '}<Trecho ativo={qual === x.id} rotulo={`Trocar o dia de ${x.titulo}`} aoClicar={() => setQual(qual === x.id ? null : x.id)}>{x.titulo}</Trecho></span>
                ))}
                {aberto && (
                  <span className="k-opcoes">
                    {aberto.fato && <small data-tom={aberto.tom}>{aberto.fato}</small>}
                    {[0, 1, 2, 3, 4, 5].map((n) => <Txt key={n} ativo={n === dia} aoClicar={() => { setTroca((t) => ({ ...t, [aberto.id]: n })); setQual(null); }}>{nomeDia(n)}</Txt>)}
                  </span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
      <p className="q-saldo">Hoje fica com {num(total.length)}, cerca de {duracao(carga(total))}. {passa ? `Costumam caber ${duracao(COSTUMA)}.` : ''}</p>
      <div className="q-fim">
        <button type="button" className="q-ok" onClick={() => { m.dar(m.decidir.map((x) => [x, de(x)]), 'Tudo tem um dia'); aoFim(); }}>Está bom assim</button>
        <Txt aoClicar={depois}>Agora não</Txt>
      </div>
    </div>
  );
}
/** O que não é de agora, numa linha de palavras; abre um assunto por vez, embaixo. */
export function MaisDoDia({ m, verSemana, feitas = true, proximos = true }: { m: Comb; verSemana: () => void; feitas?: boolean; proximos?: boolean }) {
  const [g, setG] = useState<string | null>(null);
  const { d } = m;
  const W = (k: string, t: string, n = 0) => <Txt ativo={g === k} aoClicar={() => setG(g === k ? null : k)}>{t}{n > 0 && <small>{n}</small>}</Txt>;
  return (
    <div className="q-mais">
      <nav className="k-palavras" aria-label="Mais do dia">
        {proximos && d.proximos.length > 0 && W('p', 'Próximos prazos', d.proximos.length)}
        {W('t', 'Tempo livre')}
        {feitas && d.feitas.length > 0 && W('f', 'Feito hoje', d.feitas.length)}
        <Txt aoClicar={verSemana}>Semana</Txt>
      </nav>
      {g === 'p' && <Its xs={d.proximos} m={m} />}
      {g === 't' && <Tempo d={d} inicial={30} />}
      {g === 'f' && <Its xs={d.feitas} m={m} feita />}
    </div>
  );
}
export const diaPorExtenso = (rel: number) => NOMES_DIA[diaDe(rel).getDay()]!;
