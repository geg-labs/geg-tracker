/* Escolher o dia, dentro da aba Hoje. Três versões:
   A marca numa lista · B uma tarefa de cada vez · C plano pronto para ajustar.
   Escolher é o plano para hoje que já existe (`plano: { dia: 0 }`): nada novo é guardado. */
import { createContext, useContext, useState, type ReactNode } from 'react';
import { Botao, Icone } from '@geg-labs/react';
import { IcArea, Painel } from '../../src/tela/controles';
import { areaPorId, type Tarefa } from '../../src/tela/dados';
import { acharTarefa } from '../../src/tela/detalhe';
import { OpcoesPlano } from '../../src/tela/menu-linha';
import { pendente } from '../../src/tela/status';
import { carga, duracao, lugar, minutos, origem, type Item } from '../../src/tela/inicio/grupos';

export type Versao = 'A' | 'B' | 'C';
export const Escolha = createContext<{ versao: Versao; visto: { current: boolean } }>({
  versao: 'A',
  visto: { current: false },
});

const MAX_IDEIAS = 6;
/** O mesmo limite do dia usado em "Sugerir um dia". */
const LIMITE = 240;
/** O plano pronto propõe pouco, para dar para cumprir. */
const MAX_PRONTO = 5;
const doDia = (t: Tarefa) => lugar(t).kind === 'plan';
const cerca = (min: number) => (min ? `cerca de ${duracao(min)}` : '');
const conta = (n: number) => `${n} ${n === 1 ? 'tarefa' : 'tarefas'}`;

/** As listas são as de quando a escolha abriu: quem entra no dia não pula de lugar. */
function montar(d: any) {
  const solta = ({ t }: Item) => !t.vez;
  const ja: Item[] = d.plano;
  const vence: Item[] = d.vencem.filter(solta);
  const atras: Item[] = d.replanejar.filter(solta);
  const usados = new Set([...ja, ...vence, ...atras].map((x) => x.t.id));
  const ideias: Item[] = [...d.semDia, ...d.sugestoes]
    .filter((x: Item) => solta(x) && !usados.has(x.t.id) && usados.add(x.t.id))
    .slice(0, MAX_IDEIAS);
  return { ja, vence, atras, ideias };
}
type Listas = ReturnType<typeof montar>;

export function HojeComEscolha({ p, Hoje, pecas }: any) {
  const { versao, visto } = useContext(Escolha);
  const { d } = p;
  const nova = () => montar(d);
  const [l, setL] = useState<Listas | null>(() => {
    const x = nova();
    const comecou = [...d.plano, ...d.feitas].some(({ t }: Item) => !t.vez && doDia(t));
    return !visto.current && !comecou && x.vence.length + x.atras.length + x.ideias.length ? x : null;
  });
  const fechar = () => {
    visto.current = true;
    setL(null);
  };
  if (!l) {
    const x = nova();
    const ha = x.vence.length + x.atras.length + x.ideias.length > 0;
    return (
      <Hoje
        p={{
          ...p,
          rever: ha && (
            <button type="button" className="in-txt es-rever" onClick={() => setL(x)}>
              {p.celular ? 'Escolher' : 'Escolher tarefas'}
            </button>
          ),
        }}
      />
    );
  }
  const V = { A: Marcar, B: UmaPorVez, C: Pronto }[versao];
  return <V p={p} l={l} fechar={fechar} pecas={pecas} />;
}

/** Como a tarefa está agora; some quem foi concluída ou excluída. */
const agora = (p: any, xs: Item[]): Item[] =>
  xs.flatMap((x) => {
    const a = acharTarefa(p.linhas, x.t.id);
    return a && pendente(x.t.filhos?.length ? x.t.status : a.t.status)
      ? [{ ...x, t: { ...a.t, status: x.t.filhos?.length ? x.t.status : a.t.status } }]
      : [];
  });

const Marca = ({ t, on, aoMudar }: { t: Tarefa; on: boolean; aoMudar: () => void }) => (
  <button
    type="button"
    className="in-mais es-marca"
    aria-pressed={on}
    aria-label={`Fazer ${t.titulo} hoje`}
    title={on ? 'Tirar de hoje' : 'Fazer hoje'}
    onClick={aoMudar}
  >
    <Icone nome={on ? 'check' : 'plus'} tamanho={15} />
  </button>
);

const Pe = ({ xs, children }: { xs: Item[]; children: ReactNode }) => (
  <footer className="es-pe">
    <p aria-live="polite">
      {xs.length ? (
        <>
          <b>{conta(xs.length)}</b> {cerca(carga(xs))}
        </>
      ) : (
        'Nenhuma escolhida'
      )}
    </p>
    {children}
  </footer>
);
const AgoraNao = ({ fechar }: { fechar: () => void }) => (
  <button type="button" className="in-txt" onClick={fechar}>
    Agora não
  </button>
);

/* ------------------------------------------------------------------ A */
function Marcar({ p, l, fechar, pecas: { Linhas, Secao } }: any) {
  const de = (id: string) =>
    [...l.ja, ...l.vence, ...l.atras, ...l.ideias].find((x: Item) => x.t.id === id)!.t.plano;
  const alternar = (t: Tarefa) => {
    const antes = de(t.id);
    p.planejar(t.id, doDia(t) ? (antes && 'dia' in antes && antes.dia === 0 ? undefined : antes) : { dia: 0 });
  };
  const todas = agora(p, [...l.ja, ...l.vence, ...l.atras, ...l.ideias]);
  const grupo = (titulo: string, xs: Item[]) => {
    const ys = agora(p, xs);
    return (
      ys.length > 0 && (
        <Secao titulo={titulo}>
          <Linhas
            xs={ys}
            p={p}
            rotulo={titulo}
            fim={(t: Tarefa) =>
              t.vez ? null : <Marca t={t} on={doDia(t)} aoMudar={() => alternar(t)} />
            }
          />
        </Secao>
      )
    );
  };
  return (
    <div className="es">
      <h3 className="es-tit">O que você quer fazer hoje?</h3>
      {grupo('Já está em hoje', l.ja)}
      {grupo('Vence hoje', l.vence)}
      {grupo('Ficou para trás', l.atras)}
      {grupo('Se couber', l.ideias)}
      <Pe xs={todas.filter((x) => doDia(x.t))}>
        <AgoraNao fechar={fechar} />
        <Botao variante="primario" aoPressionar={fechar}>
          Pronto
        </Botao>
      </Pe>
    </div>
  );
}

/* ------------------------------------------------------------------ B */
function UmaPorVez({ p, l, fechar, pecas: { Linhas, Secao, BotaoDia } }: any) {
  const [fila] = useState<Item[]>(() => [...l.vence, ...l.atras, ...l.ideias.slice(0, 3)]);
  const [i, setI] = useState(0);
  const x = fila[i];
  const proxima = () => (i + 1 < fila.length ? setI(i + 1) : fechar());
  const dar = (plano: any) => {
    p.planejar(x!.t.id, plano);
    proxima();
  };
  const hoje = agora(p, [...l.ja, ...fila]).filter((y) => doDia(y.t));
  if (!x) return null;
  const { t, mae } = x;
  const porque =
    t.prazo === 0 ? 'Vence hoje' : l.ideias.includes(x)
      ? t.plano ? 'Nesta semana, sem dia' : 'Sem dia planejado'
      : origem(t);
  return (
    <div className="es">
      <div className="es-uma">
        <p className="es-conta">
          {i + 1} de {fila.length}
          {i > 0 && (
            <button type="button" className="in-txt" onClick={() => setI(i - 1)}>
              Voltar
            </button>
          )}
          <span />
          <AgoraNao fechar={fechar} />
        </p>
        <div key={t.id} className="es-carta">
          <h3>{t.titulo}</h3>
          <p>
            <span className="es-area">
              <IcArea a={areaPorId(t.area)} tam={16} /> {areaPorId(t.area)?.nome}
            </span>
            {mae && <span>{mae.titulo}</span>}
            <span data-venceu={t.prazo === 0 ? 'hoje' : (t.prazo ?? 1) < 0 ? '' : undefined}>{porque}</span>
            <span>{duracao(minutos(t))}</span>
          </p>
        </div>
        <div className="es-acoes">
          <Botao variante="primario" aoPressionar={() => dar({ dia: 0 })}>
            Fazer hoje
          </Botao>
          <Painel
            rotulo={`Outro dia para ${t.titulo}`}
            titulo="Quando"
            largura={264}
            folha={p.celular}
            gatilho={
              <BotaoDia aria-label={`Outro dia para ${t.titulo}`}>
                Outro dia
                <Icone nome="chevd" tamanho={14} />
              </BotaoDia>
            }
          >
            {(fecharPainel: () => void) => (
              <OpcoesPlano
                valor={undefined}
                fechar={fecharPainel}
                escolher={dar}
              />
            )}
          </Painel>
          <button type="button" className="in-txt" onClick={proxima}>
            Pular
          </button>
        </div>
      </div>
      <Secao
        titulo="Hoje até aqui"
        lado={hoje.length > 0 && <span className="in-prog">{`${conta(hoje.length)}, ${cerca(carga(hoje))}`}</span>}
      >
        {hoje.length ? (
          <Linhas xs={hoje} p={p} rotulo="Hoje até aqui" />
        ) : (
          <p className="in-nada">Nada ainda.</p>
        )}
      </Secao>
    </div>
  );
}

/* ------------------------------------------------------------------ C */
function Pronto({ p, l, fechar, pecas: { Linhas, Secao } }: any) {
  const [dentro, setDentro] = useState<Set<string>>(() => {
    const s = new Set<string>();
    let soma = carga(l.ja);
    for (const x of [...l.vence, ...l.atras, ...l.ideias] as Item[])
      if (s.size < MAX_PRONTO && soma + minutos(x.t) <= LIMITE) {
        soma += minutos(x.t);
        s.add(x.t.id);
      }
    return s;
  });
  const alternar = (id: string) =>
    setDentro((s) => {
      const n = new Set(s);
      if (!n.delete(id)) n.add(id);
      return n;
    });
  const soltas = agora(p, [...l.vence, ...l.atras, ...l.ideias]);
  const hoje = [...agora(p, l.ja), ...soltas.filter((x) => dentro.has(x.t.id))];
  const fora = soltas.filter((x) => !dentro.has(x.t.id));
  const meu = new Set(soltas.map((x) => x.t.id));
  return (
    <div className="es">
      <Secao titulo="Sugestão para hoje">
        {hoje.length ? (
          <Linhas
            xs={hoje}
            p={p}
            rotulo="Sugestão para hoje"
            fim={(t: Tarefa) =>
              meu.has(t.id) && (
                <button
                  type="button"
                  className="in-mais"
                  aria-label={`Tirar ${t.titulo} de hoje`}
                  title="Tirar de hoje"
                  onClick={() => alternar(t.id)}
                >
                  <Icone nome="x" tamanho={15} />
                </button>
              )
            }
          />
        ) : (
          <p className="in-nada">Nada por enquanto.</p>
        )}
      </Secao>
      {fora.length > 0 && (
        <Secao titulo="Ficou de fora">
          <Linhas
            xs={fora}
            p={p}
            rotulo="Ficou de fora"
            fim={(t: Tarefa) => <Marca t={t} on={false} aoMudar={() => alternar(t.id)} />}
          />
        </Secao>
      )}
      <Pe xs={hoje}>
        <AgoraNao fechar={fechar} />
        <Botao
          variante="primario"
          aoPressionar={() => {
            soltas.forEach((x) => dentro.has(x.t.id) && p.planejar(x.t.id, { dia: 0 }));
            fechar();
          }}
        >
          Usar este plano
        </Botao>
      </Pe>
    </div>
  );
}
