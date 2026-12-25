/* O objetivo do ano de que um mensal faz parte: mostra quanto o mês somou, leva até ele e, ao editar, escolhe qual é. Opcional. */
import { useContext } from 'react';
import { Icone } from '@geg-labs/react';
import { IcArea, Op, Painel } from '../../src/tela/controles';
import { Ic } from '../../src/tela/icones';
import { ANO_ATUAL, donoDe, DoAno, feitoNoAno, parteDoAno, progressoAno, vivos } from './anual';
import { fmt, pct, unidade } from './contas';
import type { Obj } from './dados';
import { areaDe, Gat, Par, Trilho } from './pecas';
import { Versao } from './versoes';

/** O anual de um mensal, com os números já prontos. */
function useDoAno(o: Obj) {
  const { ano, lista, objs, abrir } = useContext(DoAno), dono = donoDe(lista, o.anual);
  if (!dono) return null;
  const v = ano ? null : progressoAno(dono, objs), mes = ano ? 0 : vivos(dono, [o]).reduce((s, i) => s + i.feito, 0);
  const conta = v == null ? null : dono.como === 'numero' ? `${fmt(feitoNoAno(dono, objs))} de ${fmt(dono.meta)} ${unidade(dono.meta, dono.un)}` : `${dono.passos.filter((x) => x.mes != null).length} de ${dono.passos.length} passos`;
  return { dono, v, mes, conta, ano: ANO_ATUAL + ano, abrir: () => abrir(dono.id) };
}
/** Um alvo ao lado do nome; tocar mostra o objetivo do ano. */
export function DoAnoIcone({ o, celular }: { o: Obj; celular: boolean }) {
  const { vinculo } = useContext(Versao), d = useDoAno(o);
  if (!d || vinculo !== 'icone') return null;
  return (
    <Painel rotulo={`Objetivo de ${d.ano}`} titulo={celular ? `Objetivo de ${d.ano}` : undefined} largura={270} alinhar="esquerda" folha={celular} gatilho={<Gat className="da-alvo" aria-label={`Objetivo de ${d.ano}: ${d.dono.titulo}`} title={d.dono.titulo}><Ic nome="alvo" tamanho={15} /></Gat>}>
      <div className="da-ficha"><b>{d.dono.titulo}</b>{d.v != null && <Trilho v={d.v} esp={parteDoAno()} rotulo={`${pct(d.v)} do ano`} />}{d.conta && <Par a="Feito no ano" b={d.conta} />}{d.mes > 0 && <Par a="Neste mês" b={`+${fmt(d.mes)}`} />}<button type="button" onClick={d.abrir}>Ver o objetivo<Icone nome="chev" tamanho={13} /></button></div>
    </Painel>
  );
}
/** Quanto do ano já foi, para o fio embaixo da barra do mês. */
export function useFioDoAno(o: Obj) {
  const { vinculo } = useContext(Versao), d = useDoAno(o);
  return vinculo === 'trilho' && d?.v != null ? { v: d.v, titulo: d.dono.titulo } : null;
}
/** Ao abrir: o motivo e, no fim da mesma linha, o objetivo do ano. */
export function Motivo({ o }: { o: Obj }) {
  const { vinculo } = useContext(Versao), d = useDoAno(o), leva = d && vinculo !== 'icone';
  return o.motivacao || leva ? <div className="da-mot">{o.motivacao && <p>{o.motivacao}</p>}{leva && <button type="button" aria-label={`Ver ${d.dono.titulo}, objetivo de ${d.ano}`} onClick={d.abrir}><Ic nome="alvo" tamanho={14} /><span>{d.dono.titulo}</span></button>}</div> : null;
}
/** Ao editar ou criar. */
export function DoAnoEscolha({ o, celular, mudar }: { o: Obj; celular: boolean; mudar: (anual?: string) => void }) {
  const { ano, lista } = useContext(DoAno), dono = donoDe(lista, o.anual), nome = `Objetivo de ${ANO_ATUAL + ano}`;
  const ops = [...lista].sort((a, b) => Number(b.area === o.area) - Number(a.area === o.area));
  return (
    <div className="da"><Ic nome="alvo" tamanho={16} />
      <Painel rotulo={`${nome} para ${o.titulo || 'o novo objetivo'}`} titulo={nome} largura={270} alinhar="esquerda" folha={celular} gatilho={<Gat className="nb da-gat" data-vazio={dono ? undefined : ''} aria-label={`${nome}: ${dono?.titulo ?? 'nenhum'}`}><span>{dono?.titulo ?? `Ligar a um objetivo de ${ANO_ATUAL + ano}`}</span><Icone nome="chevd" tamanho={13} /></Gat>}>
        {(fechar) => <>{!ops.length && <p className="da-nada">Ainda não há objetivos em {ANO_ATUAL + ano}.</p>}{ops.map((x) => <Op key={x.id} inicio={<IcArea a={areaDe(x)} />} rotulo={x.titulo} radio marcado={x === dono} aoPressionar={() => { mudar(x.id); fechar(); }} />)}{ops.length > 0 && <Op rotulo="Nenhum" radio marcado={!dono} aoPressionar={() => { mudar(undefined); fechar(); }} />}</>}
      </Painel>
    </div>
  );
}
