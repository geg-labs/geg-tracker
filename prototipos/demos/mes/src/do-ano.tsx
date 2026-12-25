/* O objetivo do ano de que um mensal faz parte: mostra quanto o mês somou, leva até ele e, ao editar, escolhe qual é. Opcional. */
import { useContext } from 'react';
import { Icone } from '@geg-labs/react';
import { IcArea, Op, Painel } from '../../src/tela/controles';
import { Ic } from '../../src/tela/icones';
import { ANO_ATUAL, donoDe, DoAno, feitoNoAno, parteDoAno, progressoAno, vivos } from './anual';
import { fmt, pct } from './contas';
import type { Obj } from './dados';
import { areaDe, Gat, Par, Trilho } from './pecas';
import { Versao } from './versoes';

/** Fecha o objetivo aberto, na mesma grade dos itens: para onde vai o que se fez no mês. */
export function DoAnoBarra({ o }: { o: Obj }) {
  const { ano, lista, objs, abrir } = useContext(DoAno), { vinculo } = useContext(Versao), dono = donoDe(lista, o.anual);
  if (!dono || vinculo !== 'barra') return null;
  const v = ano ? null : progressoAno(dono, objs), total = feitoNoAno(dono, objs), mes = vivos(dono, [o]).reduce((s, i) => s + i.feito, 0), conta = dono.como === 'numero' ? `${fmt(total)} de ${fmt(dono.meta)}` : `${dono.passos.filter((x) => x.mes != null).length} de ${dono.passos.length} passos`;
  return (
    <div className="mn-reg da-ano" data-dentro="">
      <span /><span className="da-ic"><Ic nome="alvo" tamanho={18} /></span>
      <button type="button" className="mn-nome" aria-label={`Ver ${dono.titulo}, objetivo de ${ANO_ATUAL + ano}`} onClick={() => abrir(dono.id)}><span className="mn-tit">{dono.titulo}<Icone nome="chev" tamanho={13} /></span><small>{`objetivo de ${ANO_ATUAL + ano}`}</small></button>
      {v == null ? <span className="mn-sem" /> : <Trilho v={v} esp={parteDoAno()} rotulo={`${pct(v)} do ano`} dica={<><Par a="Feito no ano" b={pct(v)} tom="feito" /><Par a="Ideal hoje" b={pct(parteDoAno())} tom="risco" /></>} />}
      <span className="mn-conta">{v == null ? null : mes > 0 ? <><b>{conta}</b><small>{fmt(mes)} neste mês</small></> : conta}</span>
    </div>
  );
}
/** Sob o nome do mensal, como o objetivo aparece sob o nome do hábito. */
export function DoAnoNome({ o }: { o: Obj }) {
  const { ano, lista, abrir } = useContext(DoAno), { vinculo } = useContext(Versao), dono = donoDe(lista, o.anual);
  return dono && vinculo === 'nome' ? <button type="button" className="da-nome" aria-label={`Ver ${dono.titulo}, objetivo de ${ANO_ATUAL + ano}`} onClick={() => abrir(dono.id)}><Ic nome="alvo" tamanho={12} /><span>{dono.titulo}</span></button> : null;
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
