/* Editor da regra de repetição: janela grande que abre direto do campo "Repetir" (detalhe e criação rápida).
DOMAIN.md §3 "Recorrência". Edita um rascunho: "Salvar" aplica tudo de uma vez, "Cancelar" descarta. */
import { Alerta, Botao } from '@geg-labs/react';
import { TITLE_VARIABLES, occurrenceTitle, pendingOccurrences, weekday } from '@geg/domain';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Janela } from './controles';
import { diaRel, fimRegra, hojeIso, resumoRegra, type Regra, type Registro } from './repeticao';
import { INICIO_SEMANA, rotuloPrazo } from './visoes';

const DIAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const NOMES_DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const UNIDADES: { v: Regra['freq']; um: string; varios: string }[] = [
  { v: 'day', um: 'dia', varios: 'dias' },
  { v: 'week', um: 'semana', varios: 'semanas' },
  { v: 'month', um: 'mês', varios: 'meses' },
  { v: 'year', um: 'ano', varios: 'anos' },
];
const EXEMPLO_VAR: Record<(typeof TITLE_VARIABLES)[number], string> = {
  Mês: 'dezembro',
  Data: '05/12',
  Ano: '2026',
  Semana: 'semana 51',
};

/** Regra nova: toda semana no dia da semana de `inicio`. */
function nova(inicio: string, dateRole: Regra['dateRole']): Regra {
  return {
    mode: 'calendar',
    freq: 'week',
    interval: 1,
    weekdays: [weekday(inicio)],
    dateRole,
    start: inicio,
  };
}

/** O que muda as datas das vezes (mudar recomeça hoje); papel da data, término e título não. */
const frequencia = (r: Regra) =>
  JSON.stringify([r.mode, r.freq, r.interval, r.weekdays ?? null, r.monthDay ?? null]);

/** Número com − e + (sem a setinha do navegador). */
function Estepe({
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
  const por = (n: number) => aoMudar(Math.min(max, Math.max(min, n)));
  const salvar = () => {
    const n = Math.round(Number(txt));
    if (txt && n >= min && n <= max) aoMudar(n);
    else setTxt(String(valor));
  };
  return (
    <span className="rp-estepe" role="group" aria-label={rotulo}>
      <button
        type="button"
        aria-label="Menos"
        disabled={valor <= min}
        onClick={() => por(valor - 1)}
      >
        −
      </button>
      <input
        type="text"
        inputMode="numeric"
        value={txt}
        aria-label={rotulo}
        onChange={(e) => setTxt(e.target.value.replace(/\D/g, ''))}
        onBlur={salvar}
        onKeyDown={(e) => e.key === 'Enter' && salvar()}
      />
      <button
        type="button"
        aria-label="Mais"
        disabled={valor >= max}
        onClick={() => por(valor + 1)}
      >
        +
      </button>
    </span>
  );
}

/** Escolha entre opções com nome e explicação (radio em cartão). */
function Cartoes<T extends string>({
  rotulo,
  valor,
  opcoes,
  aoMudar,
}: {
  rotulo: string;
  valor: T;
  opcoes: { v: T; titulo: string; nota: string }[];
  aoMudar: (v: T) => void;
}) {
  return (
    <div className="rp-cartoes" role="radiogroup" aria-label={rotulo}>
      {opcoes.map((o) => (
        <button
          key={o.v}
          type="button"
          role="radio"
          aria-checked={valor === o.v}
          className="rp-cartao"
          onClick={() => aoMudar(o.v)}
        >
          <span className="rp-marca" aria-hidden="true" />
          <span className="rp-cartao-txt">
            <b>{o.titulo}</b>
            <span>{o.nota}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

/** Opções curtas lado a lado (unidade, dias da semana). */
function Pilulas<T extends string | number>({
  rotulo,
  opcoes,
  marcado,
  aoPressionar,
  multiplo,
}: {
  rotulo: string;
  opcoes: { v: T; r: string; nome?: string }[];
  marcado: (v: T) => boolean;
  aoPressionar: (v: T) => void;
  multiplo?: boolean;
}) {
  return (
    <div className="rp-pilulas" role={multiplo ? 'group' : 'radiogroup'} aria-label={rotulo}>
      {opcoes.map((o) => (
        <button
          key={String(o.v)}
          type="button"
          className="rp-pilula"
          {...(multiplo
            ? { 'aria-pressed': marcado(o.v) }
            : { role: 'radio', 'aria-checked': marcado(o.v) })}
          aria-label={o.nome}
          title={o.nome}
          onClick={() => aoPressionar(o.v)}
        >
          {o.r}
        </button>
      ))}
    </div>
  );
}

/** Uma linha do editor: rótulo à esquerda, controle à direita (no celular, um embaixo do outro). */
const Linha = ({ rotulo, children }: { rotulo: string; children: ReactNode }) => (
  <div className="rp-linha">
    <span className="rp-rot">{rotulo}</span>
    <div className="rp-ctl">{children}</div>
  </div>
);

export function EditorRepetir({
  regra,
  registros,
  titulo,
  inicio,
  papelPadrao,
  atrasadas,
  celular,
  aoSalvar,
  aoRemover,
  aoFechar,
}: {
  regra?: Regra;
  registros: Registro[];
  /** Título da série (o modelo, com as variáveis). */
  titulo: string;
  /** Primeiro dia de uma regra nova (a data da tarefa, ou hoje). */
  inicio: string;
  papelPadrao: Regra['dateRole'];
  /** Vezes atrasadas que somem se as datas mudarem (a regra recomeça hoje). */
  atrasadas: number;
  celular: boolean;
  aoSalvar: (r: Regra, titulo: string) => void;
  aoRemover: () => void;
  aoFechar: () => void;
}) {
  const hoje = hojeIso();
  const [r, setR] = useState<Regra>(() => regra ?? nova(inicio, papelPadrao));
  const [tit, setTit] = useState(titulo);
  const campoTit = useRef<HTMLInputElement>(null);
  const mudar = (m: Partial<Regra>) => setR((x) => ({ ...x, ...m }));
  /** Base do dia da semana/do mês ao trocar a unidade. */
  const base = regra ? hoje : inicio;
  const mudouDatas = !!regra && frequencia(regra) !== frequencia(r);
  const final: Regra = { ...r, start: regra ? (mudouDatas ? hoje : regra.start) : inicio };
  const proxima = pendingOccurrences(final, mudouDatas ? [] : registros, hoje, INICIO_SEMANA).find(
    (p) => p.day >= hoje,
  )?.day;
  const termina: 'nunca' | 'data' | 'vezes' = r.count ? 'vezes' : r.until ? 'data' : 'nunca';
  const n = r.interval;

  const inserir = (v: string) => {
    const el = campoTit.current;
    const i = el?.selectionStart ?? tit.length;
    const j = el?.selectionEnd ?? i;
    const antes = tit.slice(0, i);
    const meio = `${antes && !antes.endsWith(' ') ? ' ' : ''}{${v}}`;
    setTit(antes + meio + tit.slice(j));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(i + meio.length, i + meio.length);
    });
  };

  const rodape = (
    <>
      {regra && (
        <Botao variante="fantasma" neutro aoPressionar={aoRemover}>
          Não repetir mais
        </Botao>
      )}
      <span className="rp-esp" />
      <Botao variante="fantasma" aoPressionar={aoFechar}>
        Cancelar
      </Botao>
      <Botao
        variante="primario"
        desativado={!!titulo.trim() && !tit.trim()}
        aoPressionar={() => aoSalvar(final, tit.trim())}
      >
        Salvar
      </Botao>
    </>
  );

  return (
    <Janela titulo="Repetir" celular={celular} aoFechar={aoFechar} rodape={rodape}>
      <div className="rp-resumo" aria-live="polite">
        <b>{resumoRegra(final)}</b>
        <span>
          {r.dateRole === 'deadline' ? 'Prazo' : 'Dia planejado'} · {fimRegra(final)}
          {proxima && ` · próxima: ${rotuloPrazo(diaRel(proxima)).toLowerCase()}`}
        </span>
      </div>

      <section className="rp-sec">
        <h3>Quando repete</h3>
        <Cartoes
          rotulo="Como as datas são contadas"
          valor={r.mode}
          aoMudar={(v) => mudar({ mode: v })}
          opcoes={[
            {
              v: 'calendar',
              titulo: 'Em datas fixas',
              nota: 'Ex.: todo dia 5, toda segunda. A data não muda se você atrasar.',
            },
            {
              v: 'after_done',
              titulo: 'Depois de feita',
              nota: 'Ex.: trocar a escova 3 meses depois da última troca.',
            },
          ]}
        />
        <Linha rotulo={r.mode === 'calendar' ? 'A cada' : 'Espera'}>
          <Estepe
            valor={n}
            min={1}
            max={99}
            rotulo="Quantos"
            aoMudar={(x) => mudar({ interval: x })}
          />
          <Pilulas
            rotulo="Unidade"
            opcoes={UNIDADES.map((u) => ({ v: u.v, r: n === 1 ? u.um : u.varios }))}
            marcado={(v) => v === r.freq}
            aoPressionar={(v) =>
              mudar({
                freq: v,
                weekdays: v === 'week' ? [weekday(base)] : undefined,
                monthDay: v === 'month' ? Number(base.slice(8)) : undefined,
              })
            }
          />
        </Linha>
        {r.mode === 'calendar' && r.freq === 'week' && (
          <Linha rotulo="Nos dias">
            <Pilulas
              multiplo
              rotulo="Dias da semana"
              opcoes={DIAS.map((d, i) => ({ v: i, r: d, nome: NOMES_DIAS[i] }))}
              marcado={(i) => (r.weekdays ?? []).includes(i)}
              aoPressionar={(i) => {
                const ds = r.weekdays ?? [];
                const x = ds.includes(i) ? ds.filter((d) => d !== i) : [...ds, i].sort();
                if (x.length) mudar({ weekdays: x });
              }}
            />
          </Linha>
        )}
        {r.mode === 'calendar' && r.freq === 'month' && (
          <Linha rotulo="No dia">
            <Pilulas
              rotulo="Dia do mês"
              opcoes={[
                { v: 'dia', r: 'Dia do mês' },
                { v: 'ultimo', r: 'Último dia' },
              ]}
              marcado={(v) => (v === 'ultimo') === (r.monthDay === 31)}
              aoPressionar={(v) =>
                mudar({ monthDay: v === 'ultimo' ? 31 : Math.min(30, Number(base.slice(8))) })
              }
            />
            {r.monthDay !== 31 && (
              <Estepe
                valor={r.monthDay ?? Number(r.start.slice(8))}
                min={1}
                max={30}
                rotulo="Dia do mês"
                aoMudar={(x) => mudar({ monthDay: x })}
              />
            )}
          </Linha>
        )}
      </section>

      <section className="rp-sec">
        <h3>Cada vez tem</h3>
        <Cartoes
          rotulo="Cada vez tem"
          valor={r.dateRole}
          aoMudar={(v) => mudar({ dateRole: v })}
          opcoes={[
            {
              v: 'deadline',
              titulo: 'Prazo',
              nota: 'Passou do dia, fica atrasada e aparece em Prazos.',
            },
            {
              v: 'planned',
              titulo: 'Dia planejado',
              nota: 'Só sugere quando fazer; passar do dia não atrasa.',
            },
          ]}
        />
      </section>

      <section className="rp-sec">
        <h3>Até quando</h3>
        <div className="rp-fim" role="radiogroup" aria-label="Até quando">
          {(
            [
              ['nunca', 'Sempre'],
              ['data', 'Até o dia'],
              ['vezes', 'Um número de vezes'],
            ] as const
          ).map(([v, rot]) => (
            <div key={v} className="rp-fim-op">
              <button
                type="button"
                role="radio"
                aria-checked={termina === v}
                className="rp-fim-btn"
                onClick={() =>
                  mudar(
                    v === 'nunca'
                      ? { until: null, count: null }
                      : v === 'data'
                        ? { until: r.until ?? hoje, count: null }
                        : { until: null, count: r.count ?? 10 },
                  )
                }
              >
                <span className="rp-marca" aria-hidden="true" />
                {rot}
              </button>
              {v === 'data' && termina === 'data' && (
                <input
                  className="dp-data"
                  type="date"
                  value={r.until ?? ''}
                  min={hoje}
                  aria-label="Último dia"
                  onChange={(e) => e.target.value && mudar({ until: e.target.value })}
                />
              )}
              {v === 'vezes' && termina === 'vezes' && (
                <span className="rp-junto">
                  <Estepe
                    valor={r.count ?? 10}
                    min={1}
                    max={999}
                    rotulo="Quantas vezes"
                    aoMudar={(x) => mudar({ count: x })}
                  />
                  <span className="rp-un">{r.count === 1 ? 'vez' : 'vezes'}</span>
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="rp-sec">
        <h3>Título de cada vez</h3>
        <input
          ref={campoTit}
          className="rp-titulo"
          value={tit}
          aria-label="Título de cada vez"
          onChange={(e) => setTit(e.target.value)}
        />
        <div className="rp-vars" role="group" aria-label="Inserir no título">
          <span className="rp-vars-rot">Inserir:</span>
          {TITLE_VARIABLES.map((v) => (
            <button
              key={v}
              type="button"
              className="rp-var"
              title={`Vira o valor de cada vez, ex.: ${EXEMPLO_VAR[v]}`}
              onClick={() => inserir(v)}
            >
              + {v}
            </button>
          ))}
        </div>
        <p className="rp-previa">
          {proxima ? (
            <>
              Próxima vez: <b>{occurrenceTitle(tit, proxima) || '—'}</b>
            </>
          ) : (
            'Não há próxima vez.'
          )}
        </p>
      </section>

      {mudouDatas && atrasadas > 0 && (
        <Alerta tom="aviso" titulo="As datas recomeçam hoje" className="rp-alerta">
          {atrasadas === 1
            ? 'A vez atrasada da regra antiga deixa de aparecer.'
            : `As ${atrasadas} vezes atrasadas da regra antiga deixam de aparecer.`}{' '}
          O que já foi feito continua no histórico.
        </Alerta>
      )}
    </Janela>
  );
}
