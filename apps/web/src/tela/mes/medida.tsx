/* O número de uma tarefa com progresso, ou de um dia de hábito: quanto e em quê. Quanto cada toque no "+" soma vem da
unidade; quando não há um valor natural (km, reais), o "+" pergunta na hora. Peça única para Mês, Tarefas e Início. */
import { useState } from 'react';
import { Icone } from '@geg-labs/react';
import { Op, Painel } from '../controles';
import { GlifoStatus } from '../status';
import { fmt } from './contas';
import { Gat } from './pecas';

export interface Medida {
  meta: number;
  un: string;
  passo?: number;
  /** Sem meta do dia: `meta` é o total do mês, 0 se não houver. */ livre?: boolean;
}
/** Aparência da escolha entre concluir e ter progresso. */
export type FormaMedida = 'icone' | 'fundo' | 'menu';

const UNS: [un: string, passo?: number][] = [
  ['km'],
  ['páginas', 10],
  ['aulas', 1],
  ['livros', 1],
  ['minutos', 15],
  ['horas', 1],
  ['reais'],
  ['kg', 0.5],
  ['litros', 0.25],
  ['%', 5],
  ['vezes', 1],
];
export const medida = (meta: number, un: string): Medida => ({
  meta,
  un,
  passo: UNS.find((x) => x[0] === un)?.[1] ?? (UNS.some((x) => x[0] === un) ? undefined : 1),
});

const SINONIMOS: [RegExp, string][] = [
  [/^(r\$|reais|real)$/i, 'reais'],
  [/^p[áa]g(ina)?s?$/i, 'páginas'],
  [/^aulas?$/i, 'aulas'],
  [/^livros?$/i, 'livros'],
  [/^(km|quil[ôo]metros?)$/i, 'km'],
  [/^(min|minutos?)$/i, 'minutos'],
  [/^(h|horas?)$/i, 'horas'],
  [/^(kg|quilos?)$/i, 'kg'],
  [/^(l|litros?)$/i, 'litros'],
  [/^(x|vez|vezes)$/i, 'vezes'],
  [/^%$/, '%'],
];
/** "Correr 12 km" → 12 km; "Guardar R$ 500" → 500 reais. Número sem unidade conhecida não conta. */
export function lerMedida(t: string): Medida | null {
  const m = /r\$\s*(\d[\d.]*(?:,\d+)?)/i.exec(t) ?? /(\d[\d.]*(?:,\d+)?)\s*(%|[a-zà-ú]+)/i.exec(t);
  if (!m) return null;
  const meta = Number(m[1]!.replace(/\.(?=\d{3})/g, '').replace(',', '.'));
  const un = m[2] ? SINONIMOS.find(([r]) => r.test(m[2]!))?.[1] : 'reais';
  return un && meta > 0 ? medida(meta, un) : null;
}

export function Num({
  v,
  por,
  rotulo,
  dica,
  foco,
}: {
  v: number;
  por: (n: number) => void;
  rotulo: string;
  dica?: string;
  foco?: boolean;
}) {
  const escrito = (n: number) => (n ? fmt(n).replace(/\./g, '') : '');
  const [t, setT] = useState(escrito(v));
  const lido = Number(t.replace(',', '.')) || 0;
  return (
    <input
      className="md-num"
      autoFocus={foco}
      inputMode="decimal"
      placeholder={dica}
      aria-label={rotulo}
      value={lido === v ? t : escrito(v)}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        if (/^\d*[.,]?\d*$/.test(e.target.value)) {
          setT(e.target.value);
          por(Number(e.target.value.replace(',', '.')) || 0);
        }
      }}
    />
  );
}
/** "12 km": o número se escreve, a unidade abre a lista. */
export function Numero({
  m,
  por: porM,
  celular,
  dia,
  foco,
}: {
  m: Medida;
  por: (m: Medida) => void;
  celular: boolean;
  dia?: boolean;
  foco?: boolean;
}) {
  const por = (x: Medida) => porM({ ...x, livre: m.livre });
  return (
    <span className="md-numero">
      <Num
        v={m.meta}
        foco={foco}
        dica={m.livre ? 'sem total' : dia ? '30' : '12'}
        rotulo={m.livre ? 'Total no mês' : dia ? 'Meta do dia' : 'Meta'}
        por={(meta) => por({ ...m, meta })}
      />
      <Painel
        rotulo="Unidade"
        titulo="Unidade"
        largura={200}
        alinhar="esquerda"
        folha={celular}
        gatilho={
          <Gat className="nb md-un" aria-label={`Unidade: ${m.un}`}>
            {m.un || 'unidade'}
            <Icone nome="chevd" tamanho={12} />
          </Gat>
        }
      >
        {(fechar) => (
          <>
            <input
              className="md-outra"
              aria-label="Outra unidade"
              placeholder="Escreva outra"
              value={UNS.some(([u]) => u === m.un) ? '' : m.un}
              onChange={(e) => por(medida(m.meta, e.target.value))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  fechar();
                }
              }}
            />
            {UNS.map(([un]) => (
              <Op
                key={un}
                rotulo={un}
                radio
                marcado={m.un === un}
                aoPressionar={() => {
                  por(medida(m.meta, un));
                  fechar();
                }}
              />
            ))}
          </>
        )}
      </Painel>
      {dia && <span>{m.livre ? 'no mês' : 'por dia'}</span>}
    </span>
  );
}
const OPCOES = {
  tarefa: [
    ['Concluir', 'Termina quando você marca como feita. Ex.: comprar um tênis.'],
    ['Com progresso', 'Avança aos poucos até um número. Ex.: correr 12 km.'],
  ],
  habito: [
    ['Sim ou não', 'Um toque marca o dia. Ex.: meditar.'],
    ['Meta por dia', 'O dia conta quando chega à meta. Ex.: 2 litros de água.'],
    [
      'Só anotar',
      'Cada dia soma o que você fez, sem meta do dia. Ex.: 30 páginas hoje, 10 amanhã.',
    ],
  ],
} as const;
/** Dois jeitos de cumprir, logo abaixo do nome: é o que a tarefa é, não uma propriedade dela. A dica vem se o ponteiro parar. */
export function Como({
  m,
  por,
  celular,
  dia,
  forma,
}: {
  m: Medida | null;
  por: (m: Medida | null) => void;
  celular: boolean;
  dia?: boolean;
  forma: FormaMedida;
}) {
  const ops = OPCOES[dia ? 'habito' : 'tarefa'],
    qual = m?.livre ? 2 : m ? 1 : 0;
  const escolher = (k: number) => {
    if (k !== qual)
      por(
        k
          ? {
              ...medida(0, m?.un ?? (k === 2 ? 'páginas' : dia ? 'minutos' : 'km')),
              livre: k === 2,
            }
          : null,
      );
  };
  const icone = (k: number) =>
    k === 2 ? (
      <Tons />
    ) : k ? (
      <Anelzinho />
    ) : dia ? (
      <Icone nome="check" tamanho={15} />
    ) : (
      <GlifoStatus s="todo" />
    );
  const rotulo = dia ? 'Como marcar o dia' : 'Como a tarefa termina';
  return (
    <div className="md-como">
      {forma === 'menu' ? (
        <Painel
          rotulo={rotulo}
          titulo={rotulo}
          largura={290}
          alinhar="esquerda"
          folha={celular}
          gatilho={
            <Gat className="nb md-tipo" aria-label={`${rotulo}: ${ops[qual]![0]}`}>
              {ops[qual]![0]}
              <Icone nome="chevd" tamanho={12} />
            </Gat>
          }
        >
          {(fechar) =>
            ops.map(([nome, dica], k) => (
              <button
                key={nome}
                type="button"
                className="nb md-op"
                role="menuitemradio"
                aria-checked={k === qual}
                onClick={() => {
                  escolher(k);
                  fechar();
                }}
              >
                {icone(k)}
                <span>
                  <b>{nome}</b>
                  <small>{dica}</small>
                </span>
              </button>
            ))
          }
        </Painel>
      ) : (
        <span role="radiogroup" aria-label={rotulo} data-forma={forma}>
          {ops.map(([nome, dica], k) => (
            <button
              key={nome}
              type="button"
              className="nb"
              role="radio"
              aria-checked={k === qual}
              aria-description={dica}
              onClick={() => escolher(k)}
            >
              {forma === 'icone' && icone(k)}
              {nome}
              <span className="md-dica" aria-hidden="true">
                {dica}
              </span>
            </button>
          ))}
        </span>
      )}
      {m && <Numero m={m} por={por} celular={celular} dia={dia} foco={!m.meta} />}
    </div>
  );
}
/** Quatro dias, cada um num tom. */
export const Tons = () => (
  <svg width="17" height="17" viewBox="0 0 17 17" fill="currentColor" aria-hidden="true">
    {[
      [1.5, 1.5, 0.3],
      [9.5, 1.5, 0.95],
      [1.5, 9.5, 0.65],
      [9.5, 9.5, 0.45],
    ].map(([x, y, o]) => (
      <rect key={`${x}${y}`} x={x} y={y} width="6" height="6" rx="1.800" opacity={o} />
    ))}
  </svg>
);
export const Anelzinho = () => (
  <svg className="md-anel" width="17" height="17" viewBox="0 0 17 17" aria-hidden="true">
    <circle cx="8.5" cy="8.5" r="6.8" />
    <path d="M8.5 1.7a6.8 6.8 0 0 1 6.5 8.8" />
  </svg>
);
