/* A lista de objetivos. É a mesma em Progresso, onde se registra, e em Mês seguinte, onde só se acertam as metas. Nas duas, tudo se edita ali mesmo. */
import { useContext, useState, type ReactNode } from 'react';
import { Icone } from '@geg-labs/react';
import { IcArea } from '../controles';
import { contam, progressoItem, progressoObjetivo, type Situacao } from './ritmo';
import { Adicionar } from './criador';
import { porNoLugar, type Item, type Obj } from './dados';
import { arrastarLinha, Pega } from '../arrastar';
import { detalhe, esperado, fmt, media, pct } from './contas';
import { mesMin } from './historico';
import type { FormaMedida } from './medida';
import { LinhaRegistro, type MudarItem } from './registrar';
import { DoAno } from './anual';
import { DoAnoEscolha, DoAnoIcone } from './do-ano';
import {
  acoesMover,
  areaDe,
  Campo,
  Chev,
  conta,
  Extras,
  LinhaDaTarefa,
  MaisAcoes,
  Marca,
  NOME,
  NomeDaTarefa,
  Par,
  Prio,
  semMeta,
  SeletorArea,
  Trilho,
  useTom,
} from './pecas';

type Mover = (id: string, vizinha: string) => void;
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

/** Um item do mês seguinte: nome, meta e unidade se editam ali mesmo. */
function LinhaItem({
  i,
  o,
  celular,
  mudar,
  tirar,
  mover,
}: {
  i: Item;
  o: Obj;
  celular: boolean;
  mudar: (f: (i: Item) => Item) => void;
  tirar: () => void;
  mover: Mover;
}) {
  const contavel = i.tipo !== 'tarefa',
    meta = (n: number) => mudar((y) => ({ ...y, compromisso: n, antes: undefined }));
  const partes: ReactNode[] = [];
  const numero = contavel && (
    <span className="mn-it-meta">
      <Campo
        numero
        valor={i.compromisso ? String(i.compromisso) : ''}
        rotulo={`Meta de ${i.titulo}`}
        dica={semMeta(i) ? 'Definir' : undefined}
        mudar={(x) => meta(Number(x))}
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
    </span>
  );
  if (!contavel && conta(i)) partes.push(`${i.compromisso} subtarefas`);
  if (i.base && contavel) {
    const b = i.base,
      sug = Math.max(1, Math.round(detalhe(b).previsto));
    partes.push(
      <span key="b">
        {fmt(b.feito)} de {fmt(b.compromisso)} em {mesMin(0)}
        {i.tipo === 'habito' && b.feito > 0 && sug < i.compromisso * 0.85 && (
          <>
            {' '}
            <button type="button" className="nb mn-volta" onClick={() => meta(sug)}>
              Usar {fmt(sug)}
            </button>
          </>
        )}
      </span>,
    );
  }
  return (
    <li {...arrastarLinha(i.id, celular, mover)}>
      <LinhaDaTarefa i={i} className="mn-item">
        <Marca i={i} />
        <span className="mn-it-nome">
          <span>
            {contavel ? (
              <Campo
                valor={i.titulo}
                rotulo={`Nome de ${i.titulo}`}
                mudar={(titulo) => mudar((x) => ({ ...x, titulo }))}
              />
            ) : (
              <NomeDaTarefa i={i} />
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
        {numero || (
          <Prio
            p={i.prio ?? null}
            titulo={i.titulo}
            mudar={(prio) => mudar((x) => ({ ...x, prio }))}
          />
        )}
        <MaisAcoes
          nome={i.titulo}
          acoes={[
            ...acoesMover(o.itens, i.id, mover),
            { rotulo: 'Remover do objetivo', icone: 'x', aoPressionar: tirar },
          ]}
        />
        {!celular && <Pega fora />}
      </LinhaDaTarefa>
    </li>
  );
}
/** O porquê fica no objetivo do ano. No do mês, só aparece o que já tinha sido escrito. */
function Motivo({ o, mudar }: { o: Obj; mudar: (x: string) => void }) {
  const [tinha] = useState(!!o.motivacao);
  if (!tinha) return null;
  return (
    <p>
      <Campo
        valor={o.motivacao ?? ''}
        dica="Por que isso importa?"
        rotulo={`Motivo de ${o.titulo}`}
        mudar={mudar}
      />
    </p>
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
  avisar,
  tudo,
  mover,
}: {
  objs: Obj[];
  por: Por;
  modo: 'ver' | 'plano';
  forma: FormaMedida;
  celular: boolean;
  novos: Set<string>;
  rotulo: string;
  /** Registrar no objetivo aberto. */ item?: MudarItem;
  /** O que saiu, com Desfazer. */ avisar?: (txt: string) => void;
  /** Todos abertos. */ tudo?: boolean;
  /** Arrastado para o lugar de outro. */ mover: Mover;
}) {
  const tom = useTom();
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set());
  const [fechados, setFechados] = useState<Set<string>>(() => new Set());
  const plano = modo === 'plano';
  const mudarO = (oid: string, f: (o: Obj) => Obj) =>
    por((xs) => xs.map((o) => (o.id === oid ? f(o) : o)));
  const comAnuais = useContext(DoAno).lista.length > 0;
  return (
    <ul className="mn-lista" aria-label={rotulo} data-modo={modo}>
      {objs.map((o) => {
        const novo = novos.has(o.id);
        const ab = novo ? !fechados.has(o.id) : abertos.has(o.id) !== !!tudo;
        /** No celular, o primeiro toque abre; aberto, o nome e a área editam ali mesmo. */
        const edita = plano || !celular || ab;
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
        const moverI: Mover = (x, de) =>
          mudarO(o.id, (y) => ({ ...y, itens: porNoLugar(y.itens, x, de) }));
        return (
          <li
            key={o.id}
            style={tom(o)}
            data-aberto={ab ? '' : undefined}
            data-obj={o.id}
            {...arrastarLinha(o.id, celular, mover)}
          >
            <div
              className="mn-ln"
              onClick={(e) =>
                !(e.target as HTMLElement).closest(
                  'button, input, .painel, .geg-menu, .folha, .folha-veu, .mn-dica, [role=listbox], [role=menu]',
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
              {!celular && <Pega fora />}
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
                      exige={!plano}
                      quebra={celular && !plano}
                      valor={o.titulo}
                      rotulo={`Nome de ${o.titulo}`}
                      mudar={(titulo) => mudarO(o.id, (x) => ({ ...x, titulo }))}
                    />
                  ) : (
                    o.titulo
                  )}
                  {plano && !celular && o.continua && <small>continua</small>}
                </span>
                {!plano && !(celular && ab) && <DoAnoIcone o={o} celular={celular} />}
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
                <Prio
                  p={o.prio}
                  titulo={o.titulo}
                  mudar={(prio) => mudarO(o.id, (x) => ({ ...x, prio }))}
                />
                {edita && (
                  <MaisAcoes
                    nome={o.titulo}
                    acoes={[
                      ...acoesMover(objs, o.id, mover),
                      {
                        rotulo: 'Excluir',
                        icone: 'trash',
                        perigo: true,
                        aoPressionar: () => {
                          avisar?.(`${o.titulo} saiu do mês`);
                          por((xs) => xs.filter((x) => x.id !== o.id));
                        },
                      },
                    ]}
                  />
                )}
              </span>
            </div>
            {ab && (
              <div className="mn-dentro">
                <Motivo o={o} mudar={(motivacao) => mudarO(o.id, (x) => ({ ...x, motivacao }))} />
                {(plano || comAnuais) && (
                  <DoAnoEscolha
                    o={o}
                    celular={celular}
                    mudar={(anual) => mudarO(o.id, (x) => ({ ...x, anual }))}
                  />
                )}
                <ul data-reg={item ? '' : undefined}>
                  {o.itens.map((i) => {
                    const tirar = () => {
                      avisar?.(`${i.titulo} saiu do objetivo`);
                      mudarO(o.id, (x) => ({
                        ...x,
                        itens: x.itens.filter((y) => y.id !== i.id),
                      }));
                    };
                    return item ? (
                      <LinhaRegistro
                        key={i.id}
                        i={i}
                        o={o}
                        celular={celular}
                        item={item}
                        tirar={tirar}
                        mover={moverI}
                      />
                    ) : (
                      <LinhaItem
                        key={i.id}
                        i={i}
                        o={o}
                        celular={celular}
                        mudar={(f) => mudarI(i.id, f)}
                        tirar={tirar}
                        mover={moverI}
                      />
                    );
                  })}
                </ul>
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
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
