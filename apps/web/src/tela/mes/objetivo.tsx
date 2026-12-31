/* Criar um objetivo: uma janela com nome, motivo, área, prioridade e o que faz parte. */
import { useContext, useState, type CSSProperties } from 'react';
import { Botao, Icone } from '@geg-labs/react';
import { Janela } from '../controles';
import { janelaMes } from './ritmo';
import { Adicionar, Props, tarefaVazia } from './criador';
import { fmt } from './contas';
import { id, type Item, type Obj } from './dados';
import { DoAno } from './anual';
import { DoAnoEscolha } from './do-ano';
import type { FormaMedida } from './medida';
import { Campo, Marca, semMeta } from './pecas';

const resumo = (i: Item) =>
  i.tipo === 'tarefa'
    ? ''
    : i.livre
      ? `${fmt(i.compromisso)} ${i.unidade} no mês`
      : i.tipo === 'habito'
        ? `${i.porDia ? `${fmt(i.porDia.meta)} ${i.porDia.un} por dia, ` : ''}${i.compromisso} dias no mês`
        : semMeta(i)
          ? `${i.unidade}, meta a definir`
          : `${fmt(i.compromisso)} ${i.unidade}`;
export function NovoObjetivo({
  celular,
  forma,
  criar,
}: {
  celular: boolean;
  forma: FormaMedida;
  criar: (o: Obj) => void;
}) {
  const [r, setR] = useState<Obj | null>(null),
    { lista } = useContext(DoAno);
  const por = (c: Partial<Obj>) => setR((x) => x && { ...x, ...c });
  const enviar = () => {
    if (!r?.titulo.trim()) return;
    const dia = janelaMes().dia;
    criar({
      ...r,
      titulo: r.titulo.trim(),
      itens: r.itens.filter((i) => i.titulo.trim()).map((i) => ({ ...i, desde: dia })),
    });
    setR(null);
  };
  return (
    <>
      <button
        type="button"
        className="cr-linha mn-nova"
        onClick={() => setR({ id: id(), titulo: '', area: '', prio: null, itens: [] })}
      >
        <span className="cr-mais">
          <Icone nome="plus" tamanho={16} />
        </span>
        Novo objetivo
      </button>
      {r && (
        <Janela
          titulo="Novo objetivo"
          celular={celular}
          aoFechar={() => setR(null)}
          classe="mnj"
          rodape={
            <>
              <span className="rp-esp" />
              <Botao tamanho="pequeno" desativado={!r.titulo.trim()} aoPressionar={enviar}>
                Criar objetivo
              </Botao>
            </>
          }
        >
          <div className="ob-form">
            <input
              className="ob-tit"
              autoFocus
              aria-label="Nome do objetivo"
              placeholder="O que você quer alcançar?"
              value={r.titulo}
              onChange={(e) => por({ titulo: e.target.value })}
            />
            <textarea
              className="ob-mot"
              rows={1}
              aria-label="Motivo"
              placeholder="Por que isso importa? (opcional)"
              value={r.motivacao ?? ''}
              onChange={(e) => por({ motivacao: e.target.value })}
            />
            <Props
              t={{ ...tarefaVazia(r.area), prio: r.prio }}
              celular={false}
              ids={['area', 'prio']}
              mudar={(c) =>
                por({
                  ...(c.area != null && { area: c.area }),
                  ...('prio' in c && { prio: c.prio! }),
                })
              }
            />
            <DoAnoEscolha
              o={r}
              celular={false}
              mudar={(anual) =>
                por({
                  anual,
                  ...(!r.area && anual && { area: lista.find((x) => x.id === anual)!.area }),
                })
              }
            />
            <h4>O que faz parte</h4>
            <div className="ob-itens">
              <ul>
                {r.itens.map((i) => (
                  <li key={i.id} style={{ '--cor': 'var(--geg-texto-2)' } as CSSProperties}>
                    <Marca i={i} />
                    {i.ref ? (
                      <span>{i.titulo}</span>
                    ) : (
                      <Campo
                        valor={i.titulo}
                        rotulo={`Nome de ${i.titulo}`}
                        mudar={(titulo) =>
                          por({
                            itens: r.itens.map((x) => (x.id === i.id ? { ...x, titulo } : x)),
                          })
                        }
                      />
                    )}
                    <small>{resumo(i)}</small>
                    <button
                      type="button"
                      className="nb"
                      aria-label={`Tirar ${i.titulo}`}
                      onClick={() => por({ itens: r.itens.filter((x) => x.id !== i.id) })}
                    >
                      <Icone nome="x" tamanho={14} />
                    </button>
                  </li>
                ))}
              </ul>
              <Adicionar
                area={r.area}
                celular={celular}
                forma={forma}
                criar={(i) => por({ itens: [...r.itens, i] })}
              />
            </div>
          </div>
        </Janela>
      )}
    </>
  );
}
