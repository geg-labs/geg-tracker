/* Revisão: como se planeja. O que entrou e o que saiu da lista, o que estava no plano do dia e saiu, o que foi para depois e os
objetivos que passam de mês. */
import { Icone } from '@geg-labs/react';
import { IcArea } from '../controles';
import { DIAS, HOJE } from '../visoes';
import { pct } from './contas';
import { PRINCIPAL, serieDe, type Janela, type Medidor } from './explorar';
import { FONTE, mesMin, type Adiada, type NoPlano } from './historico';
import { Linhas } from './linhas';
import { areaDe, useTom } from './pecas';
import { Semana } from './semana';

const da = (areas: string[]) => (x: { area: string }) => !areas.length || areas.includes(x.area);
const NEUTRA = 'color-mix(in srgb, var(--geg-texto) 45%, var(--geg-superficie))';

/** Ex.: 40 criadas, 32 concluídas e 2 canceladas → +6 na lista. */
export function fluxo(mes: number, areas: string[]) {
  const cs = FONTE.criadas().filter(da(areas)),
    criadas = cs.filter((c) => c.mes === mes).length,
    canceladas = cs.filter((c) => c.cancelada?.mes === mes).length,
    concluidas = FONTE.feitas().filter((f) => !f.serie && f.mes === mes && da(areas)(f)).length;
  return { criadas, concluidas, canceladas, saldo: criadas - concluidas - canceladas };
}
export function Fluxo({
  mes,
  areas,
  js,
  foco,
  ir,
}: {
  mes: number;
  areas: string[];
  js: Janela[];
  foco: number;
  ir: (m: number) => void;
}) {
  const f = fluxo(mes, areas),
    medidor = (id: 'criadas' | 'concluidas', nome: string): Medidor => ({
      id,
      nome,
      nota: '',
      texto: String,
      soma: true,
      valor: (_, j) => fluxo(j.mes, areas)[id],
    }),
    inteiro = (n: number) => String(Math.round(n));
  const series = [
    serieDe(medidor('criadas', 'Criadas'), js, [], 'Criadas', NEUTRA),
    serieDe(medidor('concluidas', 'Concluídas'), js, [], 'Concluídas', PRINCIPAL),
  ];
  return (
    <section aria-label="Criadas e concluídas">
      <h3>Criadas e concluídas</h3>
      <p className="rv-num">
        <b>{f.saldo > 0 ? `+${f.saldo}` : f.saldo < 0 ? `−${-f.saldo}` : '0'}</b>
        <span>
          na lista · {f.criadas} {f.criadas === 1 ? 'criada' : 'criadas'}, {f.concluidas}{' '}
          {f.concluidas === 1 ? 'concluída' : 'concluídas'}
          {f.canceladas > 0 &&
            `, ${f.canceladas} ${f.canceladas === 1 ? 'cancelada' : 'canceladas'}`}
        </span>
      </p>
      <Linhas
        series={series}
        xs={js.map((j) => ({ rot: j.rot, nome: j.nome, ir: () => ir(j.mes) }))}
        foco={foco}
        texto={inteiro}
        rotulo="Tarefas criadas e concluídas por mês"
      />
      <p className="ex-leg">
        {series.map((s) => (
          <span key={s.id}>
            <i style={{ background: s.cor }} />
            {s.nome}
          </span>
        ))}
      </p>
    </section>
  );
}

/** Por dia com plano, quantas tarefas havia e quantas saíram. Ex.: 21 em 3 dias, 12 feitas → 7 e 4. */
export function planoPorDia(xs: NoPlano[]) {
  const dias = new Set(xs.map((x) => x.mes * 100 + x.dia)).size,
    feitas = xs.filter((x) => x.feita).length;
  return dias
    ? { dias, tinha: xs.length / dias, fez: feitas / dias, parte: feitas / xs.length }
    : null;
}
export function PlanoDoDia({ mes, areas }: { mes: number; areas: string[] }) {
  const xs = FONTE.planejadas().filter((x) => x.mes === mes && da(areas)(x)),
    p = planoPorDia(xs);
  if (!p) return null;
  const porDia = DIAS.map((_, w) => {
    const ds = xs.filter((x) => diaDaSemana(x) === w);
    return ds.length ? ds.filter((x) => x.feita).length / ds.length : 0;
  });
  const n = (v: number) => (v > 0 && v < 1 ? 1 : Math.round(v));
  return (
    <section aria-label="Planejado e feito no dia">
      <h3>Planejado e feito no dia</h3>
      <p className="rv-num">
        <b>{pct(p.parte)}</b>
        <span>
          do plano saiu no dia · {n(p.fez)} de {n(p.tinha)} por dia, em média
        </span>
      </p>
      {p.dias >= 7 && (
        <Semana vs={porDia} texto={pct} rotulo="Parte do plano feita em cada dia da semana" />
      )}
    </section>
  );
}
const diaDaSemana = ({ mes, dia }: { mes: number; dia: number }) => {
  return new Date(HOJE.getFullYear(), HOJE.getMonth() + mes, dia).getDay();
};

/** As mais adiadas primeiro. */
export function maisAdiadas(xs: Adiada[]) {
  const m = new Map<string, Adiada & { n: number }>();
  for (const x of xs) m.set(x.id, { ...x, n: (m.get(x.id)?.n ?? 0) + 1 });
  return [...m.values()].sort((a, b) => b.n - a.n);
}
const vezes = (n: number) => (n === 1 ? '1 vez' : `${n} vezes`);
export function Adiadas({ mes, areas, ir }: { mes: number; areas: string[]; ir: () => void }) {
  const tom = useTom(),
    xs = FONTE.adiadas().filter((x) => x.mes === mes && da(areas)(x)),
    ts = maisAdiadas(xs);
  if (!ts.length) return null;
  return (
    <section aria-label="Tarefas adiadas">
      <h3>
        <button type="button" className="rv-ir" onClick={ir}>
          Tarefas adiadas
          <Icone nome="chev" tamanho={14} />
        </button>
      </h3>
      <p className="rv-num">
        <b>{ts.length}</b>
        <span>
          {ts.length === 1 ? 'tarefa' : 'tarefas'} · {vezes(xs.length)} para depois
        </span>
      </p>
      <ul className="pl-lin">
        {ts.slice(0, 5).map((t) => (
          <li key={t.id} style={tom(t)}>
            <IcArea a={areaDe(t)} tam={16} />
            <span>{t.titulo}</span>
            <b>{vezes(t.n)}</b>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PassamDeMes({ mes }: { mes: number }) {
  const tom = useTom(),
    os = FONTE.seguem(mes).sort((a, b) => b.meses - a.meses);
  if (!os.length) return null;
  return (
    <section aria-label="Passam de mês">
      <h3>Passam de mês</h3>
      <ul className="pl-lin">
        {os.map((o) => (
          <li key={o.id} style={tom(o)}>
            <IcArea a={areaDe(o)} tam={16} />
            <span>{o.titulo}</span>
            <small>desde {mesMin(o.desde)}</small>
            <b>{o.meses} meses</b>
          </li>
        ))}
      </ul>
    </section>
  );
}
