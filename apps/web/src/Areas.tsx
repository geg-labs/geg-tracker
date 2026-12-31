/**
 * Áreas nas Configurações gerais. Cada linha edita no lugar: tocar no nome renomeia; tocar no ícone abre um
 * painel pequeno com cores (paleta e cor livre) e ícones; "⋯" arquiva ou exclui. As mudanças aparecem na hora e
 * são gravadas em seguida, juntas: escolher várias cores seguidas (ou arrastar no seletor) não trava a tela.
 */
import { BotaoIcone, Botao, Menu, useGeg } from '@geg-labs/react';
import { uuidv7, type CategoryDto, type UpdateCategory } from '@geg/schemas';
import { forwardRef, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { api, ErroApi } from './dados/api';
import { EXTRAS_PALETA, PALETA, hexDaCor, nomeDaCor, tonsDaArea } from './tela/areas';
import { Painel } from './tela/controles';
import type { CorArea } from './tela/dados';
import { IconeDeArea, type NomeIconeArea } from './tela/icones';
import { arrastavel, Pega } from './tela/arrastar';
import { trocarLugar } from './tela/mes/dados';
import { acoesMover } from './tela/mes/pecas';
import { SeletorIcone } from './tela/seletor-icone';

/** Espera depois da última mudança antes de gravar. */
const ESPERA_MS = 300;

const PREDEFINIDAS: { valor: string; rotulo: string }[] = [
  ...(Object.keys(PALETA) as CorArea[]).map((c) => ({ valor: c, rotulo: PALETA[c].rotulo })),
  ...EXTRAS_PALETA.map((c) => ({ valor: c.hex, rotulo: c.rotulo })),
];

function useForte() {
  const { modo, tema } = useGeg();
  return (cor: string | null) => tonsDaArea(cor ?? 'default', modo, tema.cores.superficie).forte;
}

const Marca = forwardRef<
  HTMLButtonElement,
  { nome: string; cor: string; aoPressionar?: () => void; children: ReactNode }
>(function Marca({ nome, cor, aoPressionar, children, ...r }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      className="ar-marca"
      style={{ color: cor }}
      aria-label={`Ícone e cor de ${nome}`}
      title="Mudar ícone e cor"
      onClick={aoPressionar}
      {...r}
    >
      {children}
    </button>
  );
});

function Aparencia({ a, salvar }: { a: CategoryDto; salvar: (m: UpdateCategory) => void }) {
  const forte = useForte();
  const cor = a.color ?? 'default';
  const livre = !PREDEFINIDAS.some((c) => c.valor === cor);
  return (
    <div className="ar-aparencia">
      <div className="ar-cores" role="radiogroup" aria-label="Cor">
        {PREDEFINIDAS.map((c) => (
          <button
            key={c.valor}
            type="button"
            role="radio"
            aria-checked={cor === c.valor}
            aria-label={c.rotulo}
            title={c.rotulo}
            className="ar-cor"
            style={{ background: forte(c.valor) }}
            onClick={() => salvar({ color: c.valor })}
          />
        ))}
        <label
          className="ar-cor ar-cor--livre"
          data-marcada={livre ? '' : undefined}
          title="Outra cor"
          style={livre ? ({ '--ar-livre': forte(cor) } as CSSProperties) : undefined}
        >
          <input
            type="color"
            aria-label="Outra cor"
            value={hexDaCor(cor).toLowerCase()}
            onChange={(e) => salvar({ color: e.target.value.toUpperCase() })}
          />
        </label>
      </div>
      <p className="ar-nota">
        {nomeDaCor(cor)}
        {livre && ' · o tom se ajusta ao tema para continuar legível'}
      </p>
      <div className="ar-icones">
        <SeletorIcone
          valor={(a.icon ?? 'folder') as NomeIconeArea}
          tom={forte(cor)}
          aoEscolher={(icon) => salvar({ icon })}
        />
      </div>
    </div>
  );
}

function LinhaArea({
  a,
  nova,
  celular,
  salvar,
  excluir,
  irmas,
  mover,
  erro,
}: {
  a: CategoryDto;
  /** Acabou de ser criada: o nome já abre selecionado para digitar. */
  nova: boolean;
  celular: boolean;
  salvar: (m: UpdateCategory) => void;
  excluir: () => void;
  /** As do mesmo grupo, para mover. */ irmas: CategoryDto[];
  mover: (id: string, vizinha: string) => void;
  erro?: string;
}) {
  const forte = useForte();
  const [nome, setNome] = useState(a.name);
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => setNome(a.name), [a.name]);
  useEffect(() => {
    if (nova) campo.current?.select();
  }, [nova]);
  const cancelado = useRef(false);
  const confirmar = () => {
    const n = nome.trim();
    if (cancelado.current || !n) setNome(a.name);
    else if (n !== a.name) salvar({ name: n });
    cancelado.current = false;
  };
  const arquivada = a.archivedAt != null;
  return (
    <li
      className="ar-linha"
      data-arquivada={arquivada ? '' : undefined}
      {...arrastavel(a.id, arquivada ? 1 : 0, celular, (de) => mover(a.id, de))}
    >
      {!celular && <Pega fora />}
      <Painel
        rotulo={`Ícone e cor de ${a.name}`}
        titulo={celular ? 'Ícone e cor' : undefined}
        folha={celular}
        alinhar="esquerda"
        largura={332}
        gatilho={
          <Marca nome={a.name} cor={forte(a.color)}>
            <IconeDeArea
              nome={(a.icon ?? 'folder') as NomeIconeArea}
              tamanho={18}
              estilo="contorno"
            />
          </Marca>
        }
      >
        <Aparencia a={a} salvar={salvar} />
      </Painel>
      <input
        ref={campo}
        className="ar-nome"
        aria-label={`Nome da área ${a.name}`}
        value={nome}
        maxLength={80}
        onChange={(e) => setNome(e.target.value)}
        onBlur={confirmar}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape') {
            e.stopPropagation();
            cancelado.current = true;
            e.currentTarget.blur();
          }
        }}
      />
      {arquivada && <span className="ar-estado">Arquivada</span>}
      <Menu
        gatilho={<BotaoIcone icone="more" rotulo={`Mais ações de ${a.name}`} tamanhoIcone={18} />}
        itens={[
          ...acoesMover(irmas, a.id, mover),
          {
            rotulo: arquivada ? 'Desarquivar' : 'Arquivar',
            icone: 'box',
            aoPressionar: () => salvar({ archived: !arquivada }),
          },
          { rotulo: 'Excluir', icone: 'trash', perigo: true, aoPressionar: excluir },
        ]}
      />
      {erro && (
        <p className="ar-erro" role="alert">
          {erro}
        </p>
      )}
    </li>
  );
}

/** O que a lista mostra enquanto a gravação não volta. */
const aplicar = (a: CategoryDto, m: UpdateCategory | undefined): CategoryDto => {
  if (!m) return a;
  const { archived, ...resto } = m;
  return {
    ...a,
    ...resto,
    ...(archived === undefined ? {} : { archivedAt: archived ? (a.archivedAt ?? 1) : null }),
  };
};

export interface ServicoAreas {
  criarArea: typeof api.criarArea;
  mudarArea: typeof api.mudarArea;
  excluirArea: typeof api.excluirArea;
}

/** Grupo "Áreas" das Configurações. `mudou` recarrega as áreas no app; `servico` troca a API nas demonstrações. */
export function GrupoAreas({
  areas,
  mudou,
  celular = false,
  servico = api,
}: {
  areas: CategoryDto[];
  mudou: () => Promise<void>;
  celular?: boolean;
  servico?: ServicoAreas;
}) {
  const [erros, setErros] = useState<Record<string, string>>({});
  const [locais, setLocais] = useState<Record<string, UpdateCategory>>({});
  const [nova, setNova] = useState<string | null>(null);
  const pendentes = useRef<Record<string, UpdateCategory>>({});
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const fila = useRef<Promise<void>>(Promise.resolve());
  const naFila = useRef(0);
  /** Criadas e excluídas aqui que a lista do servidor ainda não mostra. */
  const [criadas, setCriadas] = useState<CategoryDto[]>([]);
  const [fora, setFora] = useState<ReadonlySet<string>>(() => new Set());

  const erroDe = (e: unknown) =>
    e instanceof ErroApi && e.codigo === 'category_in_use'
      ? 'A área tem tarefas pendentes · conclua ou mude a área delas antes de excluir'
      : 'Não deu para salvar · tente de novo';

  /** Uma gravação de cada vez, na ordem em que foram feitas; a lista só recarrega quando a fila esvazia, e só aí o que era
  local sai. */
  const enfileirar = (f: () => Promise<void>) => {
    naFila.current++;
    fila.current = fila.current.then(async () => {
      await f();
      if (--naFila.current) return;
      const leu = await mudou().then(
        () => true,
        () => false,
      );
      if (!leu || naFila.current) return;
      setLocais(pendentes.current);
      setCriadas([]);
      setFora(new Set());
    });
  };

  const gravar = () => {
    clearTimeout(relogio.current);
    const lote = pendentes.current;
    pendentes.current = {};
    if (!Object.keys(lote).length) return;
    enfileirar(async () => {
      for (const [id, m] of Object.entries(lote)) {
        try {
          await servico.mudarArea(id, m);
          setErros(({ [id]: _, ...resto }) => resto);
        } catch (e) {
          setErros((x) => ({ ...x, [id]: erroDe(e) }));
        }
      }
    });
  };

  // Saiu da tela antes de gravar: grava já.
  const aoSair = useRef(gravar);
  useEffect(() => {
    aoSair.current = gravar;
  });
  useEffect(() => () => aoSair.current(), []);

  const salvar = (id: string) => (m: UpdateCategory) => {
    pendentes.current = { ...pendentes.current, [id]: { ...pendentes.current[id], ...m } };
    setLocais((x) => ({ ...x, [id]: { ...x[id], ...m } }));
    clearTimeout(relogio.current);
    relogio.current = setTimeout(() => aoSair.current(), ESPERA_MS);
  };

  const excluir = (id: string) => {
    pendentes.current = Object.fromEntries(
      Object.entries(pendentes.current).filter(([x]) => x !== id),
    );
    setErros(({ [id]: _, ...outros }) => outros);
    setFora((x) => new Set(x).add(id));
    enfileirar(async () => {
      try {
        await servico.excluirArea(id);
      } catch (e) {
        setFora((x) => new Set([...x].filter((y) => y !== id)));
        setErros((x) => ({ ...x, [id]: erroDe(e) }));
      }
    });
  };

  const criar = () => {
    gravar();
    const nova = {
      id: uuidv7(),
      name: 'Nova área',
      color: 'gray',
      icon: 'folder',
      sortOrder: areas.length + criadas.length,
    };
    setErros(({ nova: _, ...resto }) => resto);
    setCriadas((x) => [...x, { ...nova, parentId: null, archivedAt: null }]);
    setNova(nova.id);
    enfileirar(async () => {
      try {
        await servico.criarArea(nova);
      } catch (e) {
        setCriadas((x) => x.filter((a) => a.id !== nova.id));
        setErros((x) => ({ ...x, nova: erroDe(e) }));
      }
    });
  };

  const ordem = [...areas, ...criadas.filter((c) => !areas.some((a) => a.id === c.id))]
    .filter((a) => !fora.has(a.id))
    .map((a) => aplicar(a, locais[a.id]))
    .sort(
      (a, b) =>
        Number(a.archivedAt != null) - Number(b.archivedAt != null) || a.sortOrder - b.sortOrder,
    );
  const mover = (id: string, vizinha: string) =>
    trocarLugar(ordem, id, vizinha).forEach((a, sortOrder) => {
      if (a.sortOrder !== sortOrder) salvar(a.id)({ sortOrder });
    });
  return (
    <section className="cfg-grupo" aria-labelledby="cfg-areas">
      <h3 id="cfg-areas">Áreas</h3>
      <ul className="ar-lista" aria-label="Áreas">
        {ordem.map((a) => (
          <LinhaArea
            key={a.id}
            a={a}
            nova={nova === a.id}
            celular={celular}
            salvar={salvar(a.id)}
            excluir={() => excluir(a.id)}
            irmas={ordem.filter((x) => (x.archivedAt != null) === (a.archivedAt != null))}
            mover={mover}
            erro={erros[a.id]}
          />
        ))}
      </ul>
      <div className="ar-nova">
        <Botao variante="fantasma" tamanho="pequeno" icone="plus" aoPressionar={criar}>
          Nova área
        </Botao>
      </div>
      {erros.nova && (
        <p className="ar-erro" role="alert">
          {erros.nova}
        </p>
      )}
    </section>
  );
}
