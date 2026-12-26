/* A lista de objetivos. É a mesma em Progresso (ver), em Editar e em Mês seguinte: só muda o que se pode tocar. */
import { useContext, useState, type ReactNode } from 'react';
import { Icone } from '@geg-labs/react';
import { IcArea } from '../controles';
import {
  contam,
  janelaMes,
  progressoItem,
  progressoObjetivo,
  ritmoItem,
  type Situacao,
} from './ritmo';
import { Agenda, faltas, diasDe, nomeDia, textoFaltas } from './agenda';
import { Adicionar } from './criador';
import { janelaDe, type Item, type Obj } from './dados';
import { detalhe, esperado, fmt, media, pct, ritmoQueFalta } from './contas';
import { mesMin } from './historico';
import type { FormaMedida } from './medida';
import { LinhaRegistro, type MudarItem } from './registrar';
import { DoAnoEscolha, DoAnoIcone } from './do-ano';
import {
  areaDe,
  Campo,
  Chev,
  conta,
  Extras,
  MaisAcoes,
  Marca,
  NOME,
  Par,
  Prio,
  SeletorArea,
  Trilho,
  useTom,
} from './pecas';

export type Por = (f: (x: Obj[]) => Obj[]) => void;
export const idealDe = (o: Obj) => media(contam(o.itens).map(esperado));
/** Situação do objetivo, com os mesmos números da barra: feito contra o ideal de hoje.
Ex.: 33% feito e ideal 52% → abaixo; 55% e ideal 52% → em dia; 100% → cumprido. */
export function situacao(o: Obj): Situacao {
  const v = progressoObjetivo(o);
  return contam(o.itens).length && v >= 1
    ? 'cumprido'
    : Math.round(v * 100) >= Math.round(idealDe(o) * 100)
      ? 'no-ritmo'
      : 'abaixo';
}
/** Os números da barra: a média do feito de cada item. */
const Conta = ({ o }: { o: Obj }) => (
  <>
    <Par a="Feito" b={pct(progressoObjetivo(o))} tom="feito" />
    <Par a="Ideal hoje" b={pct(idealDe(o))} tom="risco" />
    <hr />
    {contam(o.itens).map((i) => (
      <Par key={i.id} a={i.titulo} b={pct(progressoItem(i))} />
    ))}
  </>
);

function LinhaItem({
  i,
  edita,
  plano,
  mudar,
  tirar,
}: {
  i: Item;
  edita: boolean;
  plano: boolean;
  mudar: (f: (i: Item) => Item) => void;
  tirar: () => void;
}) {
  const r = ritmoItem(i, janelaDe(i)),
    d = detalhe(i);
  const v = progressoItem(i),
    contavel = i.tipo !== 'tarefa';
  const meta = (x: string) =>
    mudar((y) => {
      const n = Number(x);
      const orig = y.antes ?? y.compromisso;
      return { ...y, compromisso: n, antes: plano || n === orig ? undefined : orig };
    });
  const agenda = useContext(Agenda);
  const partes: ReactNode[] = [];
  if (edita && contavel)
    partes.push(
      <span key="m">
        {!plano && `${fmt(i.feito)} de `}
        <Campo
          numero
          valor={i.compromisso ? String(i.compromisso) : ''}
          rotulo={`Meta de ${i.titulo}`}
          mudar={meta}
        />{' '}
        {i.livre ? (
          i.unidade
        ) : i.tipo === 'habito' ? (
          'dias'
        ) : (
          <Campo
            valor={i.unidade ?? ''}
            rotulo={`Unidade de ${i.titulo}`}
            mudar={(unidade) => mudar((x) => ({ ...x, unidade }))}
          />
        )}
      </span>,
    );
  else if (conta(i)) partes.push(plano ? `${i.compromisso} subtarefas` : conta(i));
  if (i.antes != null)
    partes.push(
      edita ? (
        <span key="a">
          era {fmt(i.antes)}{' '}
          <button type="button" className="nb mn-volta" onClick={() => meta(String(i.antes))}>
            Voltar
          </button>
        </span>
      ) : (
        `ajustado de ${fmt(i.antes)}`
      ),
    );
  else if (!edita && i.compromisso > 0 && r.situacao === 'abaixo')
    partes.push(d.cabe ? `pede ${ritmoQueFalta(i)}` : 'não cabe mais no mês');
  if (plano && i.base && contavel) {
    const b = i.base,
      sug = Math.max(1, Math.round(detalhe(b).previsto));
    partes.push(
      <span key="b">
        {fmt(b.feito)} de {fmt(b.compromisso)} em {mesMin(0)}
        {i.tipo === 'habito' && b.feito > 0 && sug < i.compromisso * 0.85 && (
          <>
            {' '}
            <button type="button" className="nb mn-volta" onClick={() => meta(String(sug))}>
              Usar {fmt(sug)}
            </button>
          </>
        )}
      </span>,
    );
  }
  const devendo = plano || edita ? [] : faltas(i, agenda);
  if (devendo.length)
    partes.push(
      <span key="d" className="mn-atras">
        {textoFaltas(devendo)}
      </span>,
    );
  const prox = diasDe(agenda, i.id).find((x) => x > janelaMes().dia);
  if (!edita && prox && !devendo.length) partes.push(`próximo ${nomeDia(prox)}`);
  return (
    <li className="mn-item">
      <Marca i={i} />
      <span className="mn-it-nome">
        <span>
          {edita ? (
            <Campo
              valor={i.titulo}
              rotulo={`Nome de ${i.titulo}`}
              mudar={(titulo) => mudar((x) => ({ ...x, titulo }))}
            />
          ) : (
            i.titulo
          )}
          <Extras i={i} />
        </span>
        {partes.length > 0 && (
          <small>
            {partes.map((x, k) => (
              <span key={k}>{x}</span>
            ))}
          </small>
        )}
      </span>
      {!plano && (contavel || i.subs) ? (
        <Trilho
          v={v}
          esp={contavel ? esperado(i) : undefined}
          rotulo={conta(i)}
          dica={
            contavel && (
              <>
                <Par a="Feito" b={`${fmt(i.feito)} ${i.unidade}`} tom="feito" />
                <Par
                  a="Ideal hoje"
                  b={`${fmt(Math.round(esperado(i) * i.compromisso * 10) / 10)} ${i.unidade}`}
                  tom="risco"
                />
              </>
            )
          }
        />
      ) : (
        <span />
      )}
      <span className="mn-ip" data-txt={contavel || i.subs ? undefined : ''}>
        {plano ? '' : contavel || i.subs ? pct(v) : v ? 'feita' : 'a fazer'}
      </span>
      {edita && (
        <MaisAcoes
          nome={i.titulo}
          acoes={[{ rotulo: 'Remover do objetivo', icone: 'x', aoPressionar: tirar }]}
        />
      )}
    </li>
  );
}

export function Lista({
  objs,
  por,
  modo,
  forma,
  celular,
  novos,
  rotulo,
  item,
  tudo,
}: {
  objs: Obj[];
  por: Por;
  modo: 'ver' | 'editar' | 'plano';
  forma: FormaMedida;
  celular: boolean;
  novos: Set<string>;
  rotulo: string;
  /** Registrar no objetivo aberto. */ item?: MudarItem;
  /** Todos abertos. */ tudo?: boolean;
}) {
  const tom = useTom();
  const [abertos, setAbertos] = useState<Set<string>>(
    () => new Set(modo === 'editar' && objs[0] ? [objs[0].id] : []),
  );
  const [fechados, setFechados] = useState<Set<string>>(() => new Set());
  const plano = modo === 'plano';
  const mudarO = (oid: string, f: (o: Obj) => Obj) =>
    por((xs) => xs.map((o) => (o.id === oid ? f(o) : o)));
  return (
    <ul className="mn-lista" aria-label={rotulo} data-modo={modo}>
      {objs.map((o) => {
        const novo = novos.has(o.id);
        const ab = novo ? !fechados.has(o.id) : abertos.has(o.id) !== !!tudo;
        const edita = modo !== 'ver';
        const sit = situacao(o);
        const v = progressoObjetivo(o);
        const abrir = () =>
          (novo ? setFechados : setAbertos)((s) => {
            const n = new Set(s);
            if (!n.delete(o.id)) n.add(o.id);
            return n;
          });
        const mudarI = (iid: string, f: (i: Item) => Item) =>
          mudarO(o.id, (x) => ({ ...x, itens: x.itens.map((y) => (y.id === iid ? f(y) : y)) }));
        return (
          <li key={o.id} style={tom(o)} data-aberto={ab ? '' : undefined}>
            <div
              className="mn-ln"
              onClick={(e) =>
                !(e.target as HTMLElement).closest(
                  'button, input, .painel, .geg-menu, .mn-dica, [role=listbox], [role=menu]',
                ) && abrir()
              }
            >
              <button
                type="button"
                className="mn-seta"
                aria-expanded={ab}
                aria-label={`${ab ? 'Fechar' : 'Abrir'} ${o.titulo}`}
                onClick={abrir}
              >
                <Chev />
              </button>
              {edita ? (
                <SeletorArea
                  area={o.area}
                  celular={celular}
                  titulo={o.titulo}
                  mudar={(area) => mudarO(o.id, (x) => ({ ...x, area }))}
                />
              ) : (
                <IcArea a={areaDe(o)} tam={17} />
              )}
              <span className="mn-tit da-tit">
                <span>
                  {edita ? (
                    <Campo
                      valor={o.titulo}
                      rotulo={`Nome de ${o.titulo}`}
                      mudar={(titulo) => mudarO(o.id, (x) => ({ ...x, titulo }))}
                    />
                  ) : (
                    o.titulo
                  )}
                  {plano && !celular && o.continua && <small>continua</small>}
                </span>
                {!edita && <DoAnoIcone o={o} celular={celular} />}
              </span>
              {plano ? (
                <span className="mn-qtd">
                  {o.itens.length === 1
                    ? '1 item'
                    : o.itens.length
                      ? `${o.itens.length} itens`
                      : 'sem itens'}
                </span>
              ) : (
                <Trilho
                  v={v}
                  esp={o.itens.length ? idealDe(o) : undefined}
                  rotulo={`${pct(v)}, ${NOME[sit].toLowerCase()}`}
                  dica={o.itens.length > 0 && <Conta o={o} />}
                />
              )}
              <span className="mn-pct">
                {!plano && (sit === 'cumprido' ? <Icone nome="check" tamanho={16} /> : pct(v))}
                {edita && (
                  <Prio
                    p={o.prio}
                    titulo={o.titulo}
                    mudar={(prio) => mudarO(o.id, (x) => ({ ...x, prio }))}
                  />
                )}
                {edita && (
                  <MaisAcoes
                    nome={o.titulo}
                    acoes={[
                      {
                        rotulo: 'Excluir',
                        icone: 'trash',
                        perigo: true,
                        aoPressionar: () => por((xs) => xs.filter((x) => x.id !== o.id)),
                      },
                    ]}
                  />
                )}
              </span>
            </div>
            {ab && (
              <div className="mn-dentro">
                {edita ? (
                  <p>
                    <Campo
                      valor={o.motivacao ?? ''}
                      dica="Por que isso importa?"
                      rotulo={`Motivo de ${o.titulo}`}
                      mudar={(motivacao) => mudarO(o.id, (x) => ({ ...x, motivacao }))}
                    />
                  </p>
                ) : (
                  o.motivacao && <p>{o.motivacao}</p>
                )}
                {edita && (
                  <DoAnoEscolha
                    o={o}
                    celular={celular}
                    mudar={(anual) => mudarO(o.id, (x) => ({ ...x, anual }))}
                  />
                )}
                <ul data-reg={item && !edita ? '' : undefined}>
                  {o.itens.map((i) =>
                    item && !edita ? (
                      <LinhaRegistro key={i.id} i={i} o={o} celular={celular} item={item} />
                    ) : (
                      <LinhaItem
                        key={i.id}
                        i={i}
                        edita={edita}
                        plano={plano}
                        mudar={(f) => mudarI(i.id, f)}
                        tirar={() =>
                          mudarO(o.id, (x) => ({
                            ...x,
                            itens: x.itens.filter((y) => y.id !== i.id),
                          }))
                        }
                      />
                    ),
                  )}
                </ul>
                {edita && (
                  <div className="mn-pe">
                    <Adicionar
                      area={o.area}
                      celular={celular}
                      forma={forma}
                      criar={(i) =>
                        mudarO(o.id, (x) => ({
                          ...x,
                          itens: [...x.itens, plano ? { ...i, desde: undefined } : i],
                        }))
                      }
                    />
                  </div>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
