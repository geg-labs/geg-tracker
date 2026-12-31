/* O que o plano do ano tem para um mês: nada entra sozinho; cada coisa se aceita, se ajusta ou se descarta. */
import { useState } from 'react';
import { Icone } from '@geg-labs/react';
import { IcArea } from '../controles';
import { Ic } from '../icones';
import type { Dados } from './habitos';
import { fmt, unidade } from './contas';
import type { Obj } from './dados';
import { aceitar, aDecidir, dizer, mesmoNoMes, tirarInt, type Int } from './esqueleto';
import { ANO, diasDoMes, mesMin } from './historico';
import { Forma, Mudou } from './plano-ano';
import { areaDe, useTom } from './pecas';

const Certo = () => (
  <svg
    viewBox="0 0 20 20"
    width="17"
    height="17"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.200"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4.500 10.500 8.500 14.500 15.500 6" />
  </svg>
);
/** O ano e o mês, no plano, do mês aberto (0) ou do seguinte (1). */
export const ondeNoPlano = (d: 0 | 1): { k: 0 | 1; m: number } =>
  ANO + d > 11 ? { k: 1, m: 0 } : { k: 0, m: ANO + d };
export const doPlano = (dados: Dados, d: 0 | 1): Int[] => {
  const { k, m } = ondeNoPlano(d);
  return aDecidir(dados.esqueletos[k], m);
};

export function NoPlanoDoAno({
  d,
  dados,
  celular,
  avisar,
}: {
  /** 0 é o mês aberto; 1, o seguinte. */ d: 0 | 1;
  dados: Dados;
  celular: boolean;
  avisar: (txt: string, desfazer: () => void) => void;
}) {
  const tom = useTom(),
    { k, m } = ondeNoPlano(d),
    esq = dados.esqueletos[k],
    objs = dados.anos[k];
  const [ajuste, setAjuste] = useState<string | null>(null),
    [verFora, setVerFora] = useState(false);
  const lista: Obj[] = d ? dados.jan : dados.objs,
    porLista = d ? dados.setJan : dados.setObjs;
  const porInts = (f: (xs: Int[]) => Int[]) =>
    dados.setEsqueletos((x) => {
      const e = { ...x[k], ints: f(x[k].ints) };
      return k ? [x[0], e] : [e, x[1]];
    });
  const faltam = aDecidir(esq, m),
    fora = esq.ints.filter((i) => i.m === m && i.fora);
  // No mês que já começou, só enquanto há o que decidir.
  if (!faltam.length && !(d && fora.length)) return null;
  const volta = () => {
    dados.setEsqueletos(dados.esqueletos);
    porLista(lista);
  };
  const entrar = (is: Int[]) => {
    let nova = lista;
    const feitos = new Map<string, string>();
    for (const i of is) {
      const [l, o] = aceitar(nova, objs, i, !d);
      nova = l;
      feitos.set(i.id, o);
    }
    porLista(nova);
    porInts((xs) => {
      const vindo = new Map(is.map((i) => [i.id, i]));
      return xs.map((x) => {
        const o = feitos.get(x.id);
        return o ? { ...x, ...vindo.get(x.id), obj: o } : x;
      });
    });
    setAjuste(null);
    avisar(
      is.length === 1
        ? `${dizer(objs, is[0]!)} entrou em ${mesMin(d)}`
        : `${is.length} entraram em ${mesMin(d)}`,
      volta,
    );
  };
  const linha = (i: Int, saiu: boolean) => {
    const o = objs.find((x) => x.id === i.o),
      area = { area: o?.area ?? i.area ?? '' },
      nome = dizer(objs, i),
      ja = saiu ? null : mesmoNoMes(lista, objs, i);
    return (
      <li key={i.id} data-sit={saiu ? 'fora' : undefined} style={tom(area)}>
        <div className="dm-ln">
          <IcArea a={areaDe(area)} tam={17} />
          <span className="dm-txt">
            <b>
              {nome}
              <Mudou guardado={!!esq.guardado} i={i} />
            </b>
            <small>
              {ja
                ? `Em ${mesMin(d)} já há ${fmt(ja[1].compromisso)} ${unidade(ja[1].compromisso, ja[1].unidade)}; aceitar troca por ${fmt(i.n!)}`
                : (o?.titulo ?? 'Sem objetivo')}
            </small>
          </span>
          {saiu ? (
            <button
              type="button"
              className="in-txt"
              onClick={() =>
                porInts((xs) => xs.map((x) => (x.id === i.id ? { ...x, fora: false } : x)))
              }
            >
              Voltar
            </button>
          ) : (
            <span className="dm-acoes">
              <button
                type="button"
                className="in-mais"
                aria-label={`Descartar ${nome}`}
                title="Descartar"
                onClick={() => {
                  setAjuste(null);
                  porInts((xs) => tirarInt(xs, i));
                  avisar(`${nome} saiu do plano`, volta);
                }}
              >
                <Icone nome="x" tamanho={17} />
              </button>
              <button
                type="button"
                className="in-mais"
                aria-label={`Ajustar ${nome}`}
                title="Ajustar"
                aria-expanded={ajuste === i.id}
                onClick={() => setAjuste(ajuste === i.id ? null : i.id)}
              >
                <Icone nome="edit" tamanho={16} />
              </button>
              <button
                type="button"
                className="in-mais in-marca"
                aria-label={`Aceitar ${nome}`}
                title="Aceitar"
                onClick={() => entrar([i])}
              >
                <Certo />
              </button>
            </span>
          )}
        </div>
        {ajuste === i.id && (
          <Forma
            larga
            objs={objs}
            hoje={k ? -1 : ANO}
            i={i}
            m={m}
            fechar={() => setAjuste(null)}
            por={(f) => {
              // No mesmo mês, ajustar já é aceitar; noutro, só muda de mês.
              const novo = f(esq.ints).find((x) => x.id === i.id)!;
              if (novo.m === m) return entrar([novo]);
              porInts(f);
              avisar(`${nome} mudou de mês`, volta);
            }}
          />
        )}
      </li>
    );
  };
  return (
    <section
      className="in-sec pa-sec dm"
      data-larg={celular ? 'celular' : undefined}
      aria-label="No plano do ano"
    >
      <header>
        <h3>
          No plano do ano para {mesMin(d)} {faltam.length > 0 && <small>{faltam.length}</small>}
        </h3>
        {faltam.length > 1 && (
          <button type="button" className="in-txt" onClick={() => entrar(faltam)}>
            Aceitar todos
          </button>
        )}
      </header>
      <ul className="mn-lista">{faltam.map((i) => linha(i, false))}</ul>
      {fora.length > 0 && (
        <div className="dm-fora">
          <button
            type="button"
            className="in-outras"
            aria-expanded={verFora}
            onClick={() => setVerFora(!verFora)}
          >
            <Icone nome="chev" tamanho={14} />
            Descartados <small>{fora.length}</small>
          </button>
          {verFora && <ul className="mn-lista">{fora.map((i) => linha(i, true))}</ul>}
        </div>
      )}
    </section>
  );
}

/** Do dia 25 até o mês seguinte ser decidido, se houver do que decidir. */
export const horaDeDecidir = (dados: Dados) =>
  diasDoMes(0).dia >= 25 &&
  !dados.decidido &&
  (dados.objs.length > 0 || dados.jan.length > 0 || doPlano(dados, 1).length > 0);
export const HoraDeDecidir = ({ aoPressionar }: { aoPressionar: () => void }) => (
  <button type="button" className="dm-hora" onClick={aoPressionar}>
    <Ic nome="alvo" tamanho={17} />
    <span>Decidir {mesMin(1)}</span>
    <Icone nome="chev" tamanho={15} />
  </button>
);
