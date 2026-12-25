/* Revisão › Áreas: a lista, com os quatro números de cada área lado a lado, e o que há dentro de uma. */
import { Icone } from '@geg-labs/react';
import { IcArea } from '../controles';
import { AREAS } from '../dados';
import { pct } from './contas';
import type { Obj } from './dados';
import type { Janela, Medidor } from './explorar';
import type { Hab } from './habitos';
import { noMes } from './historico';
import { objetivosDe } from './objetivos-resumo';
import { Andamento, areaDe, useTom } from './pecas';

/** O que a lista mostra, na ordem das abas. */
const COLUNAS: [string, string][] = [
  ['feitas', 'Tarefas'],
  ['horas', 'Horas'],
  ['habitos', 'Hábitos'],
  ['objetivos', 'Objetivos'],
];
export function ListaAreas({
  medidores,
  j,
  abrir,
}: {
  medidores: Medidor[];
  /** O mês ou o ano visto. */ j: Janela;
  abrir: (id: string) => void;
}) {
  const tom = useTom(),
    cols = COLUNAS.map(([id, nome]) => ({ nome, m: medidores.find((m) => m.id === id)! }));
  const linhas = AREAS.map((a) => ({ a, vs: cols.map(({ m }) => m.valor([a.id], j)) })).sort(
    (x, y) => (y.vs[1] ?? 0) - (x.vs[1] ?? 0) || (y.vs[0] ?? 0) - (x.vs[0] ?? 0),
  );
  if (!linhas.length)
    return <p className="ao-vazio">Crie suas áreas em Configurações para vê-las aqui.</p>;
  return (
    <section className="ar" aria-label="Áreas">
      <p className="ar-cab" aria-hidden="true">
        {cols.map((c) => (
          <span key={c.nome}>{c.nome}</span>
        ))}
      </p>
      <ul>
        {linhas.map(({ a, vs }) => (
          <li key={a.id} style={tom({ area: a.id })}>
            <button
              type="button"
              aria-label={`${a.nome}: ${cols.map(({ nome, m }, k) => `${nome} ${vs[k] == null ? 'nada' : m.texto(vs[k])}`).join(', ')}`}
              onClick={() => abrir(a.id)}
            >
              <IcArea a={a} tam={18} />
              <span className="nome">{a.nome}</span>
              {cols.map(({ nome, m }, k) => (
                <b key={nome} data-nada={vs[k] ? undefined : ''}>
                  {vs[k] == null ? '–' : m.texto(vs[k])}
                </b>
              ))}
              <Icone nome="chev" tamanho={14} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function TopoArea({ id, voltar }: { id: string; voltar: () => void }) {
  const a = areaDe({ area: id }),
    tom = useTom();
  return (
    <header className="ar-topo" style={tom({ area: id })}>
      <button type="button" onClick={voltar}>
        <Icone nome="chev" tamanho={14} />
        Todas as áreas
      </button>
      <h3>
        <IcArea a={a} tam={20} />
        {a.nome}
      </h3>
    </header>
  );
}

/** Os objetivos e os hábitos da área no mês, ao lado do gráfico. */
export function DentroDaArea({
  id,
  objs,
  habs,
  mes,
  j,
  cumprido,
  dias,
}: {
  id: string;
  objs: Obj[];
  habs: Hab[];
  mes: number;
  j: Janela;
  cumprido: Medidor;
  dias: Medidor;
}) {
  const os = objetivosDe(objs, mes)
      .filter((o) => o.area === id)
      .map((o) => ({ id: o.titulo, nome: o.titulo, v: o.v as number | null, texto: pct(o.v) })),
    hs = habs
      .filter((h) => h.area === id && noMes(h.i, mes))
      .map(({ i }) => {
        const v = cumprido.valor([i.id], j),
          d = Math.round(dias.valor([i.id], j) ?? 0);
        return {
          id: i.id,
          nome: i.titulo,
          v,
          texto: v == null ? `${d} ${d === 1 ? 'dia' : 'dias'}` : pct(v),
        };
      });
  const lista = (nome: string, xs: typeof os) =>
    xs.length > 0 && (
      <section aria-label={`${nome} da área`}>
        <h4>{nome}</h4>
        <ul className="pl-lin">
          {xs.map((x) => (
            <li key={x.id}>
              <span className="ar-and" data-sem={x.v == null ? '' : undefined}>
                <Andamento v={x.v ?? 0} dica={x.texto} />
              </span>
              <span>{x.nome}</span>
              <b>{x.texto}</b>
            </li>
          ))}
        </ul>
      </section>
    );
  return (
    <div className="ar-lado">
      {lista('Objetivos', os)}
      {lista('Hábitos', hs)}
      {!os.length && !hs.length && (
        <p className="ao-vazio">Nenhum objetivo ou hábito desta área no mês.</p>
      )}
    </div>
  );
}
