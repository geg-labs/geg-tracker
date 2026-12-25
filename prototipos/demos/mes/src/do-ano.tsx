/* O objetivo do ano de que um mensal faz parte: leva até ele e, ao editar, escolhe qual é. Opcional. */
import { useContext } from 'react';
import { Icone } from '@geg-labs/react';
import { IcArea, Op, Painel } from '../../src/tela/controles';
import { ANO_ATUAL, donoDe, DoAno } from './anual';
import type { Obj } from './dados';
import { areaDe, Gat } from './pecas';

export function DoAnoLinha({ o, edita, celular, mudar }: { o: Obj; edita: boolean; celular: boolean; mudar: (anual?: string) => void }) {
  const { ano, lista, abrir } = useContext(DoAno), dono = donoDe(lista, o.anual), nome = `Objetivo de ${ANO_ATUAL + ano}`;
  if (!edita) return dono ? <p className="da"><span>{nome}</span><button type="button" onClick={() => abrir(dono.id)}><span>{dono.titulo}</span><Icone nome="chev" tamanho={13} /></button></p> : null;
  const ops = [...lista].sort((a, b) => Number(b.area === o.area) - Number(a.area === o.area));
  return (
    <div className="da"><span>{nome}</span>
      <Painel rotulo={`${nome} para ${o.titulo || 'o novo objetivo'}`} titulo={nome} largura={270} alinhar="esquerda" folha={celular} gatilho={<Gat className="nb da-gat" aria-label={`${nome}: ${dono?.titulo ?? 'nenhum'}`}><span>{dono?.titulo ?? 'Nenhum'}</span><Icone nome="chevd" tamanho={13} /></Gat>}>
        {(fechar) => <>{!ops.length && <p className="da-nada">Ainda não há objetivos em {ANO_ATUAL + ano}.</p>}{ops.map((x) => <Op key={x.id} inicio={<IcArea a={areaDe(x)} />} rotulo={x.titulo} radio marcado={x === dono} aoPressionar={() => { mudar(x.id); fechar(); }} />)}{ops.length > 0 && <Op rotulo="Nenhum" radio marcado={!dono} aoPressionar={() => { mudar(undefined); fechar(); }} />}</>}
      </Painel>
    </div>
  );
}
