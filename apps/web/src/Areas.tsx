/**
 * Áreas nas Configurações: um grupo com uma linha recolhível por área (mesmo padrão das preferências).
 * Aberta, a linha edita nome, cor (paleta) e ícone, e arquiva ou exclui. Aprovado por enquanto;
 * talvez vá para as configurações gerais do app (TAREFAS.md §8, item 9).
 */
import type { NomeIcone } from '@geg-labs/core';
import { Botao, Campo, useGeg } from '@geg-labs/react';
import { uuidv7, type CategoryDto } from '@geg/schemas';
import { useState } from 'react';
import { api, ErroApi } from './dados/api';
import { NOTION, tonsDaArea } from './tela/areas';
import { Linha } from './tela/configuracoes';
import type { CorNotion } from './tela/dados';
import { IconeDeArea } from './tela/icones';

/** Ícones oferecidos para áreas (do conjunto do DS). */
const ICONES: NomeIcone[] = [
  'heart',
  'folder',
  'leaf',
  'book',
  'globe',
  'img',
  'flask',
  'home',
  'user',
  'users',
  'star',
  'note',
  'chart',
  'music',
  'calc',
  'flame',
  'bell',
  'tag',
  'box',
  'sun',
];

const CORES = Object.keys(NOTION) as CorNotion[];

function Cor({
  cor,
  marcada,
  aoEscolher,
}: {
  cor: CorNotion;
  marcada: boolean;
  aoEscolher: () => void;
}) {
  const { modo, tema } = useGeg();
  const t = tonsDaArea(cor, modo, tema.cores.superficie);
  return (
    <button
      type="button"
      role="radio"
      aria-checked={marcada}
      aria-label={NOTION[cor].rotulo}
      title={NOTION[cor].rotulo}
      className="ar-cor"
      style={{ background: t.forte }}
      onClick={aoEscolher}
    />
  );
}

function EditarArea({
  a,
  salvar,
  erro,
}: {
  a: CategoryDto;
  salvar: (mudanca: Parameters<typeof api.mudarArea>[1] | 'excluir') => void;
  erro?: string;
}) {
  const [nome, setNome] = useState(a.name);
  const { modo, tema } = useGeg();
  const forte = tonsDaArea(a.color ?? 'default', modo, tema.cores.superficie).forte;
  return (
    <div className="ar-editar">
      <Campo
        rotulo="Nome"
        valor={nome}
        aoMudar={setNome}
        onBlur={() => nome.trim() && nome.trim() !== a.name && salvar({ name: nome.trim() })}
      />
      <div className="ar-grupo">
        <span className="ar-rotulo">Cor</span>
        <div className="ar-cores" role="radiogroup" aria-label="Cor">
          {CORES.map((c) => (
            <Cor
              key={c}
              cor={c}
              marcada={(a.color ?? 'default') === c}
              aoEscolher={() => salvar({ color: c })}
            />
          ))}
        </div>
      </div>
      <div className="ar-grupo">
        <span className="ar-rotulo">Ícone</span>
        <div className="ar-icones" role="radiogroup" aria-label="Ícone" style={{ color: forte }}>
          {ICONES.map((i) => (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={(a.icon ?? 'folder') === i}
              aria-label={i}
              className="ar-icone"
              onClick={() => salvar({ icon: i })}
            >
              <IconeDeArea nome={i} tamanho={18} estilo="contorno" />
            </button>
          ))}
        </div>
      </div>
      {erro && (
        <p className="ar-erro" role="alert">
          {erro}
        </p>
      )}
      <div className="ar-acoes">
        <Botao
          variante="fantasma"
          neutro
          tamanho="pequeno"
          aoPressionar={() => salvar({ archived: a.archivedAt == null })}
        >
          {a.archivedAt == null ? 'Arquivar' : 'Desarquivar'}
        </Botao>
        <Botao
          variante="fantasma"
          tamanho="pequeno"
          className="ar-excluir"
          aoPressionar={() => salvar('excluir')}
        >
          Excluir
        </Botao>
      </div>
    </div>
  );
}

/** Grupo "Áreas" das Configurações. `mudou` recarrega as áreas no app. */
export function GrupoAreas({ areas, mudou }: { areas: CategoryDto[]; mudou: () => Promise<void> }) {
  const [erros, setErros] = useState<Record<string, string>>({});
  const { modo, tema } = useGeg();

  const salvar = (id: string) => async (m: Parameters<typeof api.mudarArea>[1] | 'excluir') => {
    try {
      if (m === 'excluir') await api.excluirArea(id);
      else await api.mudarArea(id, m);
      setErros(({ [id]: _, ...resto }) => resto);
    } catch (e) {
      const emUso = e instanceof ErroApi && e.codigo === 'category_in_use';
      setErros((x) => ({
        ...x,
        [id]: emUso
          ? 'A área tem tarefas pendentes · conclua ou mude a área delas antes de excluir'
          : 'Não deu para salvar · tente de novo',
      }));
    }
    await mudou();
  };

  const nova = async () => {
    await api.criarArea({
      id: uuidv7(),
      name: 'Nova área',
      color: 'gray',
      icon: 'folder',
      sortOrder: areas.length,
    });
    await mudou();
  };

  const ordem = [...areas].sort(
    (a, b) =>
      Number(a.archivedAt != null) - Number(b.archivedAt != null) || a.sortOrder - b.sortOrder,
  );
  return (
    <section className="cfg-grupo" aria-labelledby="cfg-areas">
      <h3 id="cfg-areas">Áreas</h3>
      {ordem.map((a) => {
        const t = tonsDaArea(a.color ?? 'default', modo, tema.cores.superficie);
        return (
          <div
            key={a.id}
            className="ar-linha"
            data-arquivada={a.archivedAt != null ? '' : undefined}
          >
            <span className="ar-marca" style={{ color: t.forte }} aria-hidden="true">
              <IconeDeArea
                nome={(a.icon ?? 'folder') as NomeIcone}
                tamanho={17}
                estilo="contorno"
              />
            </span>
            <Linha
              titulo={a.name}
              resumo={
                a.archivedAt != null
                  ? 'Arquivada'
                  : (NOTION[(a.color ?? 'default') as CorNotion]?.rotulo ?? '')
              }
            >
              <EditarArea a={a} salvar={salvar(a.id)} erro={erros[a.id]} />
            </Linha>
          </div>
        );
      })}
      <div className="ar-nova">
        <Botao variante="fantasma" tamanho="pequeno" icone="plus" aoPressionar={nova}>
          Nova área
        </Botao>
      </div>
    </section>
  );
}
