/* O objetivo do ano de que um mensal faz parte: mostra o que ele é e como anda, leva até ele e, ao editar, escolhe qual é. Opcional. */
import { useContext, type ReactNode } from 'react';
import { Icone } from '@geg-labs/react';
import { IcArea, Op, Painel } from '../controles';
import { Ic } from '../icones';
import {
  ANO_ATUAL,
  donoDe,
  DoAno,
  faixasDe,
  feitoNoAno,
  parteDoAno,
  progressoAno,
  quando,
  vivos,
  type ObjAno,
} from './anual';
import { fmt, pct, unidade } from './contas';
import type { Obj } from './dados';
import { areaDe, Gat, Trilho, useTom } from './pecas';

/** Quantos mensais a folha lista. */
const ULTIMOS = 4;
const Linha = ({ a, children }: { a: string; children: ReactNode }) => (
  <div>
    <dt>{a}</dt>
    <dd>{children}</dd>
  </div>
);
/** O que é o objetivo do ano, quanto dele já andou, o que falta e os últimos mensais que fizeram parte. */
function Ficha({ o, dono }: { o: Obj; dono: ObjAno }) {
  const { ano, lista, objs, abrir } = useContext(DoAno),
    tom = useTom();
  const v = ano ? null : progressoAno(dono, objs),
    un = (n: number) => `${fmt(n)} ${unidade(n, dono.un)}`;
  const feito = feitoNoAno(dono, objs),
    falta = dono.meta - feito,
    mes = ano ? 0 : vivos(dono, [o]).reduce((s, i) => s + i.feito, 0);
  const passos = dono.passos.filter((x) => x.mes != null).length,
    proximo = dono.passos.find((x) => x.mes == null);
  const ms = ano ? [] : faixasDe(objs, lista).filter((f) => f.dono === dono.id),
    ok = ms.filter((f) => f.v >= 1).length;
  return (
    <div className="da-ficha" style={tom(dono)}>
      <b>
        <IcArea a={areaDe(dono)} tam={17} />
        {dono.titulo}
      </b>
      {dono.motivo && <p>{dono.motivo}</p>}
      {v != null && (
        <span className="da-anda">
          <Trilho v={v} esp={parteDoAno()} rotulo={`${pct(v)} do ano`} />
          <b>{pct(v)}</b>
        </span>
      )}
      <dl>
        {dono.como === 'numero' &&
          (ano ? (
            <Linha a="Meta do ano">{un(dono.meta)}</Linha>
          ) : (
            <>
              <Linha a="Feito no ano">
                {fmt(feito)} de {un(dono.meta)}
              </Linha>
              {mes > 0 && <Linha a="Neste mês">+{un(mes)}</Linha>}
              {falta > 0 && <Linha a="Ainda falta">{un(falta)}</Linha>}
            </>
          ))}
        {dono.como === 'passos' && (
          <>
            <Linha a="Passos">
              {passos} de {dono.passos.length}
            </Linha>
            {proximo && <Linha a="Próximo">{proximo.titulo}</Linha>}
          </>
        )}
        {ms.length > 0 && (
          <Linha a="Mensais cumpridos">
            {ok} de {ms.length}
          </Linha>
        )}
      </dl>
      {ms.length > 0 && (
        <ul aria-label="Últimos mensais">
          {ms
            .slice(-ULTIMOS)
            .reverse()
            .map((f) => (
              <li key={`${f.titulo}${f.de}`} data-este={f.titulo === o.titulo ? '' : undefined}>
                <small>{quando(f, true)}</small>
                <span>{f.titulo}</span>
                <small>
                  {f.v >= 1 ? <Icone nome="check" tamanho={14} rotulo="cumprido" /> : pct(f.v)}
                </small>
              </li>
            ))}
        </ul>
      )}
      <button type="button" onClick={() => abrir(dono.id)}>
        Ver o objetivo
        <Icone nome="chev" tamanho={13} />
      </button>
    </div>
  );
}
/** Um alvo ao lado do nome; tocar mostra o objetivo do ano. */
export function DoAnoIcone({ o, celular }: { o: Obj; celular: boolean }) {
  const { ano, lista } = useContext(DoAno),
    dono = donoDe(lista, o.anual),
    nome = `Objetivo de ${ANO_ATUAL + ano}`;
  if (!dono) return null;
  return (
    <Painel
      rotulo={nome}
      titulo={celular ? nome : undefined}
      largura={310}
      alinhar="esquerda"
      folha={celular}
      gatilho={
        <Gat className="da-alvo" aria-label={`${nome}: ${dono.titulo}`} title={dono.titulo}>
          <Ic nome="alvo" tamanho={15} />
        </Gat>
      }
    >
      <Ficha o={o} dono={dono} />
    </Painel>
  );
}
/** Ao editar ou criar. */
export function DoAnoEscolha({
  o,
  celular,
  mudar,
}: {
  o: Obj;
  celular: boolean;
  mudar: (anual?: string) => void;
}) {
  const { ano, lista } = useContext(DoAno),
    dono = donoDe(lista, o.anual),
    nome = `Objetivo de ${ANO_ATUAL + ano}`;
  const ops = [...lista].sort((a, b) => Number(b.area === o.area) - Number(a.area === o.area));
  return (
    <div className="da">
      <Ic nome="alvo" tamanho={16} />
      <Painel
        rotulo={`${nome} para ${o.titulo || 'o novo objetivo'}`}
        titulo={nome}
        largura={270}
        alinhar="esquerda"
        folha={celular}
        gatilho={
          <Gat
            className="nb da-gat"
            data-vazio={dono ? undefined : ''}
            aria-label={`${nome}: ${dono?.titulo ?? 'nenhum'}`}
          >
            {dono && <small>Objetivo do ano</small>}
            <span>{dono?.titulo ?? `Ligar a um objetivo de ${ANO_ATUAL + ano}`}</span>
            <Icone nome="chevd" tamanho={13} />
          </Gat>
        }
      >
        {(fechar) => (
          <>
            {!ops.length && <p className="da-nada">Ainda não há objetivos em {ANO_ATUAL + ano}.</p>}
            {ops.map((x) => (
              <Op
                key={x.id}
                inicio={<IcArea a={areaDe(x)} />}
                rotulo={x.titulo}
                radio
                marcado={x === dono}
                aoPressionar={() => {
                  mudar(x.id);
                  fechar();
                }}
              />
            ))}
            {ops.length > 0 && (
              <Op
                rotulo="Nenhum"
                radio
                marcado={!dono}
                aoPressionar={() => {
                  mudar(undefined);
                  fechar();
                }}
              />
            )}
          </>
        )}
      </Painel>
    </div>
  );
}
