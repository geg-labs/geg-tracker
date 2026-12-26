/* Revisão: como se planeja. O que entrou e o que saiu da lista, o que estava no plano do dia e saiu, o que foi para depois e os
objetivos que passam de mês. */
import { Icone } from '@geg-labs/react';
import { IcArea } from '../controles';
import { DIAS, HOJE } from '../visoes';
import { pct } from './contas';
import { PRINCIPAL, serieDe, type Janela, type Medidor } from './explorar';
import { FONTE, mesMin, type Adiada, type NoPlano } from './historico';
import { Linhas } from './linhas';
import { Numero } from './numero';
import { areaDe, useTom } from './pecas';
import { Semana } from './semana';

const NEUTRA = 'color-mix(in srgb, var(--geg-texto) 45%, var(--geg-superficie))';

/** Ex.: 40 criadas, 32 concluídas (80%) e 2 canceladas → +6 na lista. */
export function fluxo(mes: number) {
  const cs = FONTE.criadas(),
    criadas = cs.filter((c) => c.mes === mes).length,
    canceladas = cs.filter((c) => c.cancelada?.mes === mes).length,
    concluidas = FONTE.feitas().filter((f) => !f.serie && f.mes === mes).length;
  return {
    criadas,
    concluidas,
    canceladas,
    saldo: criadas - concluidas - canceladas,
    parte: criadas ? concluidas / criadas : null,
  };
}
export function Fluxo({
  mes,
  js,
  foco,
  ir,
}: {
  mes: number;
  js: Janela[];
  foco: number;
  ir: (m: number) => void;
}) {
  const f = fluxo(mes),
    medidor = (id: 'criadas' | 'concluidas', nome: string): Medidor => ({
      id,
      nome,
      nota: '',
      frase: '',
      curto: '',
      texto: String,
      soma: true,
      valor: (_, j) => fluxo(j.mes)[id],
    }),
    inteiro = (n: number) => String(Math.round(n));
  const series = [
    serieDe(medidor('criadas', 'Criadas'), js, [], 'Criadas', NEUTRA),
    serieDe(medidor('concluidas', 'Concluídas'), js, [], 'Concluídas', PRINCIPAL),
  ];
  return (
    <section aria-label="Criadas e concluídas">
      <h3>Criadas e concluídas</h3>
      <Numero
        frase="Quanto a sua lista cresceu ou diminuiu"
        valor={f.saldo > 0 ? `+${f.saldo}` : f.saldo < 0 ? `−${-f.saldo}` : '0'}
        curto="na lista"
        extra={`${f.criadas} ${f.criadas === 1 ? 'criada' : 'criadas'}, ${f.concluidas} ${f.concluidas === 1 ? 'concluída' : 'concluídas'}${f.parte != null ? ` (${pct(f.parte)})` : ''}${f.canceladas ? `, ${f.canceladas} ${f.canceladas === 1 ? 'cancelada' : 'canceladas'}` : ''}`}
        site={
          <>
            na lista · {f.criadas} {f.criadas === 1 ? 'criada' : 'criadas'}, {f.concluidas}{' '}
            {f.concluidas === 1 ? 'concluída' : 'concluídas'}
            {f.parte != null && ` (${pct(f.parte)})`}
            {f.canceladas > 0 &&
              `, ${f.canceladas} ${f.canceladas === 1 ? 'cancelada' : 'canceladas'}`}
          </>
        }
      />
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
export function PlanoDoDia({ mes }: { mes: number }) {
  const xs = FONTE.planejadas().filter((x) => x.mes === mes),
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
      <Numero
        frase="Quanto do que você planejou para o dia foi feito nele"
        valor={pct(p.parte)}
        curto="feito no dia"
        extra={`${n(p.fez)} de ${n(p.tinha)} tarefas por dia, em média`}
        site={
          <>
            do planejado foi feito no dia · {n(p.fez)} de {n(p.tinha)}, em média
          </>
        }
      />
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
export function Adiadas({ mes, ir }: { mes: number; ir: () => void }) {
  const tom = useTom(),
    xs = FONTE.adiadas().filter((x) => x.mes === mes),
    ts = maisAdiadas(xs),
    todas = FONTE.comPlano(mes).length;
  if (!ts.length) return null;
  return (
    <section aria-label="Tarefas adiadas">
      <h3>
        <button type="button" className="rv-ir" onClick={ir}>
          Tarefas adiadas
          <Icone nome="chev" tamanho={14} />
        </button>
      </h3>
      <Numero
        frase="Tarefas que você passou para depois"
        valor={ts.length}
        curto={ts.length === 1 ? 'tarefa' : 'tarefas'}
        extra={`${pct(ts.length / Math.max(todas, ts.length))} das que tinham data`}
        site={
          <>
            {ts.length === 1 ? 'tarefa' : 'tarefas'} · {pct(ts.length / Math.max(todas, ts.length))}{' '}
            das que tinham data
          </>
        }
      />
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
