/* Pra mim, na aba Tempo livre: o que se quer fazer por gosto e as tarefas marcadas, três por vez. Opcional (Configurações
gerais). Não há meta nem cobrança: o dia da última vez só serve para variar as sugestões (DOMAIN §5.14). */
import { useState, type ReactNode } from 'react';
import { Botao, Icone } from '@geg-labs/react';
import { leisureQueue } from '@geg/domain';
import { uuidv7 } from '@geg/schemas';
import { Op, Painel } from '../controles';
import { ehRapida, type Gosto, type Tarefa } from '../dados';
import { IconeDeArea, type NomeIconeArea } from '../icones';
import { Gat } from '../mes/pecas';
import { diaAbs } from '../repeticao';
import { SeletorIcone } from '../seletor-icone';
import { GlifoStatus } from '../status';
import { duracao, minhas } from './grupos';
import './pra-mim.css';

export interface LigarGostos {
  xs: Gosto[];
  por: (f: (xs: Gosto[]) => Gosto[]) => void;
}
interface P extends LigarGostos {
  celular: boolean;
  min: number | null;
  linhas: Tarefa[];
  /** A linha de uma tarefa, como no resto do Início. */ tarefa: (t: Tarefa) => ReactNode;
  avisar: (txt: string, desfazer?: () => void) => void;
}

const IDEIAS: [string, NomeIconeArea, number?][] = [
  ['Ler', 'book', 30],
  ['Ouvir música', 'fone', 15],
  ['Caminhar', 'corrida', 30],
  ['Cozinhar', 'comida', 60],
  ['Desenhar', 'lapis', 15],
  ['Ligar para alguém', 'conversa', 15],
  ['Jogar', 'jogo'],
  ['Ver um filme', 'filme', 120],
];
const TEMPOS = [15, 30, 60, 120];

/** Criar ou mudar: nome, ícone, quanto leva e se é uma vez só. */
function Forma({ x, p, fechar }: { x?: Gosto; p: P; fechar: () => void }) {
  const [v, setV] = useState<Gosto>(x ?? { id: uuidv7(), nome: '', icone: 'star' });
  const [noIcone, setNoIcone] = useState(false);
  const mudar = (m: Partial<Gosto>) => setV({ ...v, ...m });
  if (noIcone)
    return (
      <SeletorIcone
        valor={v.icone}
        aoEscolher={(icone) => {
          mudar({ icone });
          setNoIcone(false);
        }}
      />
    );
  const nome = v.nome.trim();
  const salvar = () => {
    if (!nome) return;
    const novo = { ...v, nome };
    p.por((xs) => (x ? xs.map((y) => (y.id === x.id ? novo : y)) : [...xs, novo]));
    fechar();
  };
  return (
    <form
      className="pm-forma"
      onSubmit={(e) => {
        e.preventDefault();
        salvar();
      }}
    >
      <div className="pm-nome">
        <button
          type="button"
          aria-label="Trocar o ícone"
          title="Trocar o ícone"
          onClick={() => setNoIcone(true)}
        >
          <IconeDeArea nome={v.icone} tamanho={18} estilo="contorno" />
        </button>
        <input
          autoFocus
          aria-label="Nome"
          placeholder="O que você quer fazer?"
          maxLength={200}
          value={v.nome}
          onChange={(e) => mudar({ nome: e.target.value })}
        />
      </div>
      <div>
        <span className="pm-rot">Quanto leva</span>
        <div className="pm-tempos" role="group" aria-label="Quanto leva">
          {[undefined, ...TEMPOS].map((m) => (
            <button
              key={m ?? 0}
              type="button"
              aria-pressed={v.min === m}
              onClick={() => mudar({ min: m })}
            >
              {m == null ? 'Livre' : duracao(m)}
            </button>
          ))}
        </div>
      </div>
      <Op rotulo="É uma vez só" marcado={!!v.uma} aoPressionar={() => mudar({ uma: !v.uma })} />
      <div className="pm-fim">
        {x && (
          <Botao
            tamanho="pequeno"
            variante="fantasma"
            neutro
            aoPressionar={() => {
              const antes = p.xs;
              p.por((xs) => xs.filter((y) => y.id !== x.id));
              p.avisar(`${x.nome} saiu da lista`, () => p.por(() => antes));
              fechar();
            }}
          >
            Excluir
          </Botao>
        )}
        <Botao tamanho="pequeno" desativado={!nome} aoPressionar={salvar}>
          Salvar
        </Botao>
      </div>
    </form>
  );
}
const Editar = ({ x, p, children }: { x?: Gosto; p: P; children: ReactNode }) => (
  <Painel
    rotulo={x ? `Mudar ${x.nome}` : 'Adicionar em Pra mim'}
    titulo={p.celular ? (x ? 'Mudar' : 'Adicionar') : undefined}
    largura={300}
    alinhar="esquerda"
    folha={p.celular}
    gatilho={children as never}
  >
    {(fechar) => <Forma x={x} p={p} fechar={fechar} />}
  </Painel>
);
const Mais = ({ p }: { p: P }) => (
  <Editar p={p}>
    <Gat className="pm-mais">
      <Icone nome="plus" tamanho={16} />
      Adicionar
    </Gat>
  </Editar>
);

/** O círculo marca que fez; o nome abre para mudar. */
function Linha({ x, p }: { x: Gosto; p: P }) {
  const fiz = () => {
    const antes = p.xs;
    p.por((xs) =>
      x.uma
        ? xs.filter((y) => y.id !== x.id)
        : xs.map((y) => (y.id === x.id ? { ...y, ultimo: diaAbs(0) } : y)),
    );
    p.avisar('Feito', () => p.por(() => antes));
  };
  return (
    <div className="pm-ln">
      <button
        type="button"
        className="pm-ok"
        aria-label={`Fiz: ${x.nome}`}
        title="Fiz"
        onClick={fiz}
      >
        <GlifoStatus s="todo" tam={18} />
      </button>
      <IconeDeArea nome={x.icone} tamanho={17} estilo="contorno" />
      <Editar x={x} p={p}>
        <Gat className="pm-tit">{x.nome}</Gat>
      </Editar>
      {x.min != null && <small>{duracao(x.min)}</small>}
    </div>
  );
}

function Cab({
  girar,
  girarNome,
  children,
}: {
  girar?: () => void;
  girarNome?: string;
  children?: ReactNode;
}) {
  return (
    <header className="pm-cab">
      <h3>Pra mim</h3>
      {girar && (
        <button
          type="button"
          className="in-mais"
          aria-label={girarNome}
          title={girarNome}
          onClick={girar}
        >
          <Icone nome="refresh" tamanho={15} />
        </button>
      )}
      {children}
    </header>
  );
}

/** Lista ainda vazia: ideias comuns para tocar, ou escrever as suas. */
function Comecar({ p, pronto }: { p: P; pronto: () => void }) {
  const [de, setDe] = useState(0);
  return (
    <section className="in-sec" aria-label="Pra mim">
      <Cab girar={() => setDe((de + 4) % IDEIAS.length)} girarNome="Outras ideias">
        {p.xs.length > 0 && (
          <button type="button" className="in-txt pm-lado" onClick={pronto}>
            Pronto
          </button>
        )}
      </Cab>
      <p className="in-nada pm-per">O que você gosta de fazer?</p>
      <div role="list" className="pm-lista pm-ideias" aria-label="Ideias">
        {IDEIAS.slice(de, de + 4).map(([nome, icone, min]) => {
          const tem = p.xs.some((x) => x.nome === nome);
          return (
            <div key={nome} role="listitem" className="pm-ln">
              <IconeDeArea nome={icone} tamanho={17} estilo="contorno" />
              <span className="pm-tit">{nome}</span>
              <button
                type="button"
                className="in-mais in-marca"
                aria-pressed={tem}
                aria-label={`Gosto de ${nome.toLowerCase()}`}
                onClick={() =>
                  p.por((xs) =>
                    tem
                      ? xs.filter((x) => x.nome !== nome)
                      : [...xs, { id: uuidv7(), nome, icone, ...(min && { min }) }],
                  )
                }
              >
                <Icone nome={tem ? 'check' : 'plus'} tamanho={15} />
              </button>
            </div>
          );
        })}
      </div>
      <Mais p={p} />
    </section>
  );
}

export function PraMim(p: P) {
  const [de, setDe] = useState(0);
  const [todas, setTodas] = useState(false);
  const ts = minhas(p.linhas).filter((t) => p.min == null || ehRapida(t, p.min));
  const [comecando, setComecando] = useState(() => !p.xs.length && !minhas(p.linhas).length);
  if (comecando) return <Comecar p={p} pronto={() => setComecando(false)} />;
  const fila = leisureQueue<{
    minutes: number | null;
    once: boolean;
    lastDay: string | null;
    x?: Gosto;
    t?: Tarefa;
  }>(
    [
      ...ts.map((t) => ({ minutes: null, once: true, lastDay: null, t })),
      ...p.xs.map((x) => ({
        minutes: x.min ?? null,
        once: !!x.uma,
        lastDay: x.ultimo ?? null,
        x,
      })),
    ],
    p.min,
  );
  const sobra = fila.length > 3;
  const k = sobra ? de % fila.length : 0;
  const vejo = todas || !sobra ? fila : [...fila, ...fila].slice(k, k + 3);
  return (
    <section className="in-sec" aria-label="Pra mim">
      <Cab girar={sobra && !todas ? () => setDe(k + 3) : undefined} girarNome="Ver outras três">
        {sobra && (
          <button type="button" className="in-txt pm-lado" onClick={() => setTodas(!todas)}>
            {todas ? (
              'Ver só três'
            ) : (
              <>
                Ver todas <small>{fila.length}</small>
              </>
            )}
          </button>
        )}
      </Cab>
      {fila.length ? (
        <div role="list" className="pm-lista" aria-label="Sugestões">
          {vejo.map(({ x, t }) =>
            x ? (
              <div key={x.id} role="listitem">
                <Linha x={x} p={p} />
              </div>
            ) : (
              <div key={t!.id} role="listitem">
                {p.tarefa(t!)}
              </div>
            ),
          )}
        </div>
      ) : (
        <p className="in-nada">
          {p.xs.length ? 'Nada da sua lista cabe nesse tempo.' : 'Sua lista está vazia.'}
        </p>
      )}
      {(todas || !sobra) && <Mais p={p} />}
    </section>
  );
}
