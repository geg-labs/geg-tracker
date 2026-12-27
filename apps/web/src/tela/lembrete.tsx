/* Lembrete: a que horas o celular avisa. Na tarefa, conta de uma das datas dela (se a data muda, o aviso vai junto); no
hábito, toca nos dias escolhidos enquanto ele não foi feito. Quem avisa é o app Android; o site só marca. */
import { useEffect, useState } from 'react';
import { Icone } from '@geg-labs/react';
import { addDays } from '@geg/domain';
import type { HabitReminder, TaskReminder } from '@geg/schemas';
import { NATIVO, pedirAvisos, useAvisos } from '../nativo/nativo';
import { CampoData, dataLonga } from './calendario';
import { Grupo, Op } from './controles';
import type { Tarefa } from './dados';
import { diaAbs, diaRel, hojeIso } from './repeticao';
import { DIAS, INICIO_SEMANA, rotuloPrazo } from './visoes';

/** "9" → 09:00, "930" → 09:30, "21h" → 21:00, "9:5" → 09:05; o que não é hora → null. */
export function lerHora(s: string): string | null {
  const m =
    /^\s*(\d{1,2})\s*[:h.,]\s*(\d{0,2})\s*$/i.exec(s) ?? /^\s*(\d{1,2}?)(\d{2})?\s*$/.exec(s);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2] || 0);
  return h < 24 && min < 60
    ? `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`
    : null;
}

const HORAS = ['08:00', '12:00', '18:00', '21:00'];
const PADRAO = '09:00';

function CampoHora({ valor, aoMudar }: { valor?: string; aoMudar: (h: string) => void }) {
  const [v, setV] = useState(valor ?? '');
  useEffect(() => setV(valor ?? ''), [valor]);
  const salvar = () => {
    const h = lerHora(v);
    if (h && h !== valor) aoMudar(h);
    setV(h ?? valor ?? '');
  };
  return (
    <div className="dp-dur-atalhos lb-horas">
      <input
        className="dp-dur-n"
        inputMode="numeric"
        maxLength={5}
        value={v}
        placeholder={PADRAO}
        aria-label="Hora do lembrete"
        onChange={(e) => setV(e.target.value)}
        onBlur={salvar}
        onKeyDown={(e) => {
          if (e.key === 'Enter') salvar();
        }}
      />
      {HORAS.map((h) => (
        <button
          key={h}
          type="button"
          className="dp-dur-at"
          aria-pressed={h === valor}
          onClick={() => aoMudar(h)}
        >
          {h}
        </button>
      ))}
    </div>
  );
}

/** Sem isto a pessoa marca e nada toca: no site, diz onde toca; no celular, liga o aviso que está bloqueado. */
function OndeToca() {
  const pode = useAvisos();
  if (!NATIVO) return <p className="grp-nota lb-nota">O aviso toca no app do Android.</p>;
  if (pode !== false) return null;
  return (
    <p className="grp-nota lb-nota">
      Os avisos do app estão desligados neste celular.{' '}
      <button type="button" className="lb-ligar" onClick={() => pedirAvisos('ligar')}>
        Ligar
      </button>
    </p>
  );
}

const Tirar = ({ aoPressionar }: { aoPressionar: () => void }) => (
  <Grupo>
    <Op
      radio
      inicio={<Icone nome="x" tamanho={16} />}
      rotulo="Sem lembrete"
      aoPressionar={aoPressionar}
    />
  </Grupo>
);

/* ------------------------------------------------------------------ tarefa */
type Quando = TaskReminder extends infer R
  ? R extends { at: string }
    ? Omit<R, 'at'>
    : never
  : never;

/** A data de que o lembrete conta, em `YYYY-MM-DD`; nula se ela saiu da tarefa. */
function base(t: Tarefa, r: Quando): string | null {
  if (r.on === 'date') return r.day;
  if (t.vez) return t.vez.dia;
  const d =
    r.on === 'planned'
      ? t.plano && 'dia' in t.plano
        ? t.plano.dia
        : undefined
      : r.on === 'target'
        ? t.alvo
        : t.prazo;
  return d == null ? null : diaAbs(d);
}
const toca = (t: Tarefa, r: Quando) => {
  const b = base(t, r);
  return b && addDays(b, r.on === 'date' ? 0 : -r.before);
};

/** "amanhã, 09:00"; "09:00, sem data" quando a data de que ele conta saiu da tarefa. */
export function resumoLembrete(t: Tarefa): string {
  const r = t.lembrete!;
  const d = toca(t, r);
  return d ? `${rotuloPrazo(diaRel(d))}, ${r.at}` : `${r.at}, sem data`;
}

function opcoes(t: Tarefa): { r: string; q: Quando }[] {
  if (t.repete) {
    const on = t.repete.dateRole;
    return [
      { r: 'No dia de cada vez', q: { on, before: 0 } },
      { r: 'Um dia antes de cada vez', q: { on, before: 1 } },
    ];
  }
  const out: { r: string; q: Quando }[] = [];
  if (t.plano && 'dia' in t.plano)
    out.push({ r: 'No dia planejado', q: { on: 'planned', before: 0 } });
  if (t.prazo != null)
    out.push(
      { r: 'No dia do prazo', q: { on: 'deadline', before: 0 } },
      { r: 'Um dia antes do prazo', q: { on: 'deadline', before: 1 } },
    );
  if (t.alvo != null) out.push({ r: 'No dia ideal', q: { on: 'target', before: 0 } });
  if (!out.length)
    out.push(
      { r: 'Hoje', q: { on: 'date', day: hojeIso() } },
      { r: 'Amanhã', q: { on: 'date', day: diaAbs(1) } },
    );
  return out;
}
const igual = (a: Quando, b: Quando) =>
  a.on === 'date' ? b.on === 'date' && a.day === b.day : b.on === a.on && b.before === a.before;

export function OpsLembrete({
  t,
  aoMudar,
}: {
  t: Tarefa;
  aoMudar: (r: TaskReminder | undefined) => void;
}) {
  const r = t.lembrete;
  const ops = opcoes(t);
  const por = (q: Quando, at: string) => {
    aoMudar({ ...q, at } as TaskReminder);
    pedirAvisos('marcar');
  };
  const quando: Quando = r ?? ops[0]!.q;
  const solto = r?.on === 'date' && !ops.some((o) => igual(o.q, r));
  const d = r && toca(t, r);
  const agora = new Date();
  const passou =
    !!d &&
    !t.repete &&
    (d < hojeIso() ||
      (d === hojeIso() &&
        r.at <=
          `${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`));
  return (
    <>
      <Grupo titulo="Hora">
        <CampoHora valor={r?.at} aoMudar={(h) => por(quando, h)} />
      </Grupo>
      <Grupo titulo="Quando">
        {ops.map((o) => {
          const dia = toca(t, o.q);
          return (
            <Op
              key={o.r}
              radio
              inicio={<Icone nome="cal" tamanho={16} />}
              rotulo={o.r}
              extra={dia && !t.repete ? <span className="op-n">{dataLonga(dia)}</span> : undefined}
              marcado={!!r && igual(o.q, r)}
              aoPressionar={() => por(o.q, r?.at ?? PADRAO)}
            />
          );
        })}
        {!t.repete && (
          <CampoData
            valor={solto && r.on === 'date' ? r.day : null}
            min={hojeIso()}
            rotulo="Outro dia"
            aoEscolher={(day) => por({ on: 'date', day }, r?.at ?? PADRAO)}
          />
        )}
      </Grupo>
      {passou && <p className="grp-nota lb-nota">Essa hora já passou.</p>}
      <OndeToca />
      {r && <Tirar aoPressionar={() => aoMudar(undefined)} />}
    </>
  );
}

/* ------------------------------------------------------------------ hábito */
const LETRAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const NOMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const TODOS = [0, 1, 2, 3, 4, 5, 6];
/** O começo da semana é da conta: só se sabe depois de carregar. */
const naOrdem = () => TODOS.map((i) => (i + INICIO_SEMANA) % 7);

const juntar = (ds: number[]) => {
  const n = naOrdem()
    .filter((d) => ds.includes(d))
    .map((d) => DIAS[d]!);
  return n.length > 1 ? `${n.slice(0, -1).join(', ')} e ${n.at(-1)}` : n[0];
};
/** "21:00"; com dias escolhidos, "21:00, seg e qua", "21:00, seg a sex" ou "21:00, menos dom". */
export function resumoHabito(r: HabitReminder): string {
  const ds = r.weekdays;
  if (!ds) return r.at;
  if (ds.join() === '1,2,3,4,5') return `${r.at}, seg a sex`;
  if (ds.length > 4) return `${r.at}, menos ${juntar(TODOS.filter((d) => !ds.includes(d)))}`;
  return `${r.at}, ${juntar(ds)}`;
}

export function OpsLembreteHabito({
  r,
  aoMudar,
}: {
  r: HabitReminder | undefined;
  aoMudar: (r: HabitReminder | undefined) => void;
}) {
  const dias = r?.weekdays ?? TODOS;
  const por = (x: HabitReminder) => {
    aoMudar(x);
    pedirAvisos('marcar');
  };
  const alternar = (d: number) => {
    const n = dias.includes(d) ? dias.filter((x) => x !== d) : [...dias, d].sort();
    if (!n.length) return;
    por({ at: r?.at ?? PADRAO, ...(n.length < 7 ? { weekdays: n } : {}) });
  };
  return (
    <>
      <Grupo titulo="Hora">
        <CampoHora valor={r?.at} aoMudar={(at) => por({ ...r, at })} />
      </Grupo>
      <Grupo titulo="Dias">
        <div className="rp-sem lb-dias" role="group" aria-label="Dias da semana">
          {naOrdem().map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={!!r && dias.includes(d)}
              aria-label={NOMES[d]}
              title={NOMES[d]}
              onClick={() => alternar(d)}
            >
              {LETRAS[d]}
            </button>
          ))}
        </div>
      </Grupo>
      <OndeToca />
      {r && <Tirar aoPressionar={() => aoMudar(undefined)} />}
    </>
  );
}
