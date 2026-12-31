/* O período da página, à direita do título: as setas andam um passo e o nome abre a escolha do mês (ou do
ano). Mês ou ano, quem troca é o título. */
import { useState } from 'react';
import { Icone } from '@geg-labs/react';
import { Painel } from '../controles';
import { Ic } from '../icones';
import { NOMES_MES } from './anual';
import { ANO, ANO_ATUAL, nomeMes } from './historico';
import { Gat, Seta } from './pecas';

/** Mês e ano contam a partir do atual: 0 é dezembro de 2026, 1 é janeiro de 2027. */
export interface Alcance {
  anual: boolean;
  mes: number;
  ano: number;
  /** O primeiro e o último que existem. */ meses: [number, number];
  anos: [number, number];
  irMes: (m: number) => void;
  /** Sem ele, a página só tem meses. */ irAno?: (a: number) => void;
}
/** O ano em que um mês cai, a partir do atual. Ex.: em dezembro, 1 → janeiro → 1; −12 → −1. */
const anoDoMes = (m: number) => Math.floor((ANO + m) / 12);
const entre = (n: number, [de, ate]: [number, number]) => n >= de && n <= ate;

function Escolha({ a, fechar }: { a: Alcance; fechar: () => void }) {
  const [ano, setAno] = useState(() => anoDoMes(a.mes));
  const { anual } = a,
    limites: [number, number] = [anoDoMes(a.meses[0]), anoDoMes(a.meses[1])];
  const anos = Array.from({ length: a.anos[1] - a.anos[0] + 1 }, (_, k) => a.anos[0] + k);
  return (
    <div className="pd">
      {anual ? (
        <div className="pd-grade">
          {anos.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={n === a.ano}
              data-hoje={n ? undefined : ''}
              onClick={() => {
                a.irAno!(n);
                fechar();
              }}
            >
              {ANO_ATUAL + n}
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="pd-ano">
            <Seta
              d={-1}
              rotulo="Ano anterior"
              para={ano <= limites[0]}
              aoPressionar={() => setAno(ano - 1)}
            />
            <b aria-live="polite">{ANO_ATUAL + ano}</b>
            <Seta
              d={1}
              rotulo="Próximo ano"
              para={ano >= limites[1]}
              aoPressionar={() => setAno(ano + 1)}
            />
          </div>
          <div className="pd-grade">
            {NOMES_MES.map((n, k) => {
              const m = k - ANO + 12 * ano;
              return (
                <button
                  key={n}
                  type="button"
                  aria-label={`${nomeMes(m)} de ${ANO_ATUAL + ano}`}
                  aria-pressed={m === a.mes}
                  data-hoje={m ? undefined : ''}
                  disabled={!entre(m, a.meses)}
                  onClick={() => {
                    a.irMes(m);
                    fechar();
                  }}
                >
                  {n}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

/** O título da página troca entre o mês e o ano num clique, sem menu. */
export function TituloPeriodo({
  nome,
  a,
  celular,
}: {
  nome: string;
  a: Alcance;
  celular: boolean;
}) {
  const { anual } = a,
    [este, outro] = anual ? ['do ano', 'mês'] : ['do mês', 'ano'];
  return (
    <h2>
      <button
        type="button"
        className="nb nm-titulo"
        aria-label={`${nome} ${este}`}
        title={`Ver o ${outro}`}
        onClick={() => (anual ? a.irMes(a.mes) : a.irAno!(a.ano))}
      >
        {nome}
        {!celular && ` ${este}`}
        <Ic nome="trocar" tamanho={17} />
      </button>
    </h2>
  );
}

/** `nota` fica sob o nome do período. */
export function TopoPeriodo({ a, celular, nota }: { a: Alcance; celular: boolean; nota?: string }) {
  const { anual } = a,
    x = anual ? a.ano : a.mes,
    [de, ate] = anual ? a.anos : a.meses,
    ir = anual ? a.irAno! : a.irMes;
  const ano = ANO_ATUAL + (anual ? a.ano : anoDoMes(a.mes)),
    nome = anual ? String(ano) : `${nomeMes(a.mes)} ${ano}`;
  return (
    <span className="mn-acoes rv-topo">
      <span className="nm" data-nota={nota ? '' : undefined}>
        <Seta
          d={-1}
          rotulo={anual ? 'Ano anterior' : 'Mês anterior'}
          para={x <= de}
          aoPressionar={() => ir(x - 1)}
        />
        <Painel
          rotulo="Escolher o período"
          titulo={celular ? 'Período' : undefined}
          largura={252}
          folha={celular}
          gatilho={
            <Gat
              className="nm-nome"
              aria-label={`${nome}${nota ? `, ${nota}` : ''}. Escolher o período`}
            >
              <span aria-live="polite" className="nm-cheio">
                {nome}
              </span>
              <Icone nome="chevd" tamanho={13} />
              {nota && <small>{nota}</small>}
            </Gat>
          }
        >
          {(fechar) => <Escolha a={a} fechar={fechar} />}
        </Painel>
        <Seta
          d={1}
          rotulo={anual ? 'Próximo ano' : 'Próximo mês'}
          para={x >= ate}
          aoPressionar={() => ir(x + 1)}
        />
      </span>
    </span>
  );
}
