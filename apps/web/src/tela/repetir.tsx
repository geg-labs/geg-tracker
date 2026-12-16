/* Editor da regra de repetição (propriedade "Repetir" no detalhe e na criação rápida). DOMAIN.md §3 "Recorrência". */
import { Icone, Segmentado } from '@geg-labs/react';
import { weekday } from '@geg/domain';
import { useEffect, useState } from 'react';
import { Grupo, Op } from './controles';
import { hojeIso, type Regra } from './repeticao';

const DIAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const NOMES_DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const UNIDADES: { v: Regra['freq']; r: string }[] = [
  { v: 'day', r: 'dia' },
  { v: 'week', r: 'sem' },
  { v: 'month', r: 'mês' },
  { v: 'year', r: 'ano' },
];

/** Regra nova a partir de um atalho, começando em `inicio`. */
function nova(freq: Regra['freq'], inicio: string, dateRole: Regra['dateRole']): Regra {
  const r: Regra = { mode: 'calendar', freq, interval: 1, dateRole, start: inicio };
  if (freq === 'week') r.weekdays = [weekday(inicio)];
  if (freq === 'month') r.monthDay = Number(inicio.slice(8));
  return r;
}

function Numero({
  valor,
  min,
  max,
  rotulo,
  aoMudar,
}: {
  valor: number;
  min: number;
  max: number;
  rotulo: string;
  aoMudar: (n: number) => void;
}) {
  const [txt, setTxt] = useState(String(valor));
  useEffect(() => setTxt(String(valor)), [valor]);
  const salvar = () => {
    const n = Math.round(Number(txt));
    if (n >= min && n <= max && n !== valor) aoMudar(n);
    else setTxt(String(valor));
  };
  return (
    <input
      className="dp-dur-n"
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      value={txt}
      aria-label={rotulo}
      onChange={(e) => setTxt(e.target.value)}
      onBlur={salvar}
      onKeyDown={(e) => {
        if (e.key === 'Enter') salvar();
      }}
    />
  );
}

/**
 * `inicio`: dia em que uma regra nova começa (a data da tarefa, ou hoje). `atrasadas`: vezes atrasadas que somem se
 * a frequência mudar (a regra recomeça hoje).
 */
export function OpsRepetir({
  regra,
  inicio,
  papelPadrao,
  atrasadas,
  aoMudar,
}: {
  regra?: Regra;
  inicio: string;
  papelPadrao: Regra['dateRole'];
  atrasadas: number;
  aoMudar: (r: Regra | undefined) => void;
}) {
  const hoje = hojeIso();
  /** Mudar quando repete recomeça hoje; papel da data e término não. */
  const mudar = (m: Partial<Regra>) => aoMudar({ ...regra!, ...m, start: hoje });
  /** Atalhos: a partir da data da tarefa (regra nova) ou de hoje (trocar uma regra recomeça hoje). */
  const base = regra ? hoje : inicio;
  const atalhos: { freq: Regra['freq']; r: string }[] = [
    { freq: 'day', r: 'Todo dia' },
    { freq: 'week', r: `Toda ${NOMES_DIAS[weekday(base)]}` },
    { freq: 'month', r: `Todo dia ${Number(base.slice(8))}` },
    { freq: 'year', r: `Todo ano em ${base.slice(8)}/${base.slice(5, 7)}` },
  ];
  /** Marcado quando a regra já é o que o atalho faria. */
  const igualAtalho = (f: Regra['freq']) => {
    if (!regra || regra.mode !== 'calendar' || regra.interval !== 1 || regra.freq !== f)
      return false;
    const n = nova(f, base, regra.dateRole);
    if (f === 'week') return regra.weekdays?.join() === n.weekdays?.join();
    if (f === 'month') return (regra.monthDay ?? Number(regra.start.slice(8))) === n.monthDay;
    if (f === 'year') return regra.start.slice(5) === base.slice(5);
    return true;
  };
  return (
    <>
      <Grupo>
        <div className="dp-dur-atalhos rp-atalhos">
          {atalhos.map((a) => (
            <button
              key={a.freq}
              type="button"
              className="dp-dur-at"
              aria-pressed={igualAtalho(a.freq)}
              onClick={() => aoMudar(nova(a.freq, base, regra?.dateRole ?? papelPadrao))}
            >
              {a.r}
            </button>
          ))}
        </div>
      </Grupo>
      {regra && (
        <>
          <Grupo titulo="Repete">
            <div className="rp-linha">
              <Segmentado
                rotulo="Como repete"
                valor={regra.mode}
                aoMudar={(x) => mudar({ mode: x as Regra['mode'] })}
                opcoes={[
                  { valor: 'calendar', rotulo: 'No calendário' },
                  { valor: 'after_done', rotulo: 'Depois de feita' },
                ]}
              />
            </div>
            <div className="dp-dur">
              <span className="rp-rot">{regra.mode === 'after_done' ? 'Depois de' : 'A cada'}</span>
              <Numero
                valor={regra.interval}
                min={1}
                max={99}
                rotulo="Intervalo"
                aoMudar={(n) => mudar({ interval: n })}
              />
              <Segmentado
                rotulo="Unidade"
                valor={regra.freq}
                aoMudar={(x) => {
                  const f = x as Regra['freq'];
                  const base = nova(f, hoje, regra.dateRole);
                  mudar({ freq: f, weekdays: base.weekdays, monthDay: base.monthDay });
                }}
                opcoes={UNIDADES.map((u) => ({ valor: u.v, rotulo: u.r }))}
              />
            </div>
            {regra.mode === 'calendar' && regra.freq === 'week' && (
              <div className="rp-dias" role="group" aria-label="Dias da semana">
                {DIAS.map((d, i) => {
                  const ds = regra.weekdays ?? [];
                  const on = ds.includes(i);
                  return (
                    <button
                      key={i}
                      type="button"
                      className="rp-dia"
                      aria-pressed={on}
                      aria-label={NOMES_DIAS[i]}
                      title={NOMES_DIAS[i]}
                      onClick={() => {
                        const n = on ? ds.filter((x) => x !== i) : [...ds, i].sort();
                        if (n.length) mudar({ weekdays: n });
                      }}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            )}
            {regra.mode === 'calendar' && regra.freq === 'month' && (
              <div className="dp-dur">
                <span className="rp-rot">No dia</span>
                <Numero
                  valor={regra.monthDay ?? Number(regra.start.slice(8))}
                  min={1}
                  max={31}
                  rotulo="Dia do mês"
                  aoMudar={(n) => mudar({ monthDay: n })}
                />
                <span className="rp-nota-in">31 = último dia do mês</span>
              </div>
            )}
            <span className="grp-nota">
              {regra.mode === 'after_done'
                ? 'A próxima vez conta do dia em que a anterior foi feita.'
                : 'Vezes não feitas ficam atrasadas até você concluir ou pular.'}
              {atrasadas > 0 &&
                ` Mudar como repete recomeça hoje e tira ${atrasadas === 1 ? 'a vez atrasada' : `as ${atrasadas} vezes atrasadas`}.`}
            </span>
          </Grupo>
          <Grupo titulo="A data de cada vez é">
            <div className="rp-linha">
              <Segmentado
                rotulo="A data de cada vez é"
                valor={regra.dateRole}
                aoMudar={(x) => aoMudar({ ...regra, dateRole: x as Regra['dateRole'] })}
                opcoes={[
                  { valor: 'deadline', rotulo: 'Prazo' },
                  { valor: 'planned', rotulo: 'Planejada' },
                ]}
              />
            </div>
            <span className="grp-nota">
              {regra.dateRole === 'deadline'
                ? 'Passou do dia, fica atrasada e aparece em Prazos.'
                : 'O dia em que você pretende fazer; passar dele não atrasa.'}
            </span>
          </Grupo>
          <Grupo titulo="Termina">
            <div className="dp-dur">
              <Segmentado
                rotulo="Termina"
                valor={regra.until ? 'em' : 'nunca'}
                aoMudar={(x) =>
                  aoMudar(
                    x === 'nunca'
                      ? { ...regra, until: null }
                      : { ...regra, until: regra.until ?? hoje },
                  )
                }
                opcoes={[
                  { valor: 'nunca', rotulo: 'Nunca' },
                  { valor: 'em', rotulo: 'Em' },
                ]}
              />
              {regra.until && (
                <input
                  className="dp-data rp-ate"
                  type="date"
                  value={regra.until}
                  aria-label="Último dia"
                  onChange={(e) => e.target.value && aoMudar({ ...regra, until: e.target.value })}
                />
              )}
            </div>
          </Grupo>
          <Grupo>
            <Op
              inicio={<Icone nome="x" tamanho={16} />}
              rotulo="Não repetir"
              aoPressionar={() => aoMudar(undefined)}
            />
          </Grupo>
        </>
      )}
    </>
  );
}
