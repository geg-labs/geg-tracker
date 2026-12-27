/* Componente 8b: criação rápida (aprovado). Botão de adicionar (`FormaAdd`): no computador, linha no
fim da lista (padrão) ou "+ Nova" na barra; no celular, botão discreto (padrão), linha no fim ou "+" na barra. A
criação abre em três modos (`ModoCriar`): na própria linha, numa folha ou num painel preso ao botão da barra (que
segue a configuração das opções: junto do botão ou folha). Na folha e no painel, as opções de uma propriedade trocam
o conteúdo no lugar, com "voltar". A tarefa nova herda a visualização e os filtros (`herdar`, em visoes.ts), já
preenchidos nos botões. Enter ou "Criar" cria, e o campo continua aberto. */
import {
  forwardRef,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as KE,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Botao, BotaoIcone, Icone } from '@geg-labs/react';
import { uuidv7 } from '@geg/schemas';
import { AREAS, COM_OBJETIVOS, type Tarefa } from './dados';
import { ComJanela, IcArea, Painel } from './controles';
import { useProps, type D, type IdProp } from './detalhe';
import type { Heranca } from './visoes';
import { observarEncaixe } from './encaixe';
import { Ic } from './icones';

const CHIPS: IdProp[] = (
  ['area', 'prio', 'prazo', 'plano', 'repete', 'lembrete', 'tempo', 'objetivo'] as IdProp[]
).filter((c) => COM_OBJETIVOS || c !== 'objetivo');

/** Botão compacto de uma propriedade. `herdado`: o valor veio do filtro ou da visualização. */
/** `compacto` (painel e folha): propriedade vazia vira só o ícone, para caber numa linha. */
export const Chip = forwardRef<
  HTMLButtonElement,
  { d: D; herdado: boolean; pede?: boolean; compacto?: boolean; aoPressionar?: () => void }
>(function Chip({ d, herdado, pede, compacto, aoPressionar, ...r }, ref) {
  const soIcone = compacto && d.vazio && !pede;
  const area = d.id === 'area' && !d.vazio ? AREAS.find((a) => a.nome === d.texto) : undefined;
  return (
    <button
      ref={ref}
      type="button"
      className={soIcone ? 'cr-chip cr-chip--ic' : 'cr-chip'}
      title={soIcone ? d.rotulo : undefined}
      data-vazio={d.vazio ? '' : undefined}
      data-pede={pede ? '' : undefined}
      aria-label={`${d.rotulo}: ${d.vazio ? 'vazio' : d.texto}${herdado ? ', veio do filtro' : ''}`}
      onClick={aoPressionar}
      {...r}
    >
      {area ? <IcArea a={area} tam={13} /> : <Ic nome={d.icone} tamanho={13} />}
      {!soIcone && <span className="cr-chip-txt">{d.vazio ? d.rotulo : d.texto}</span>}
    </button>
  );
});

/** Rascunho da tarefa nova: herança + o que a pessoa mudou nos botões. O título é o do campo (`titulo`); o editor
de Repetir também pode mudá-lo (título de cada vez), e isso volta para o campo por `aoTitulo`. */
function useRascunho(
  her: Heranca,
  tarefas: Tarefa[],
  titulo: string,
  aoTitulo: (v: string) => void,
) {
  const [mud, setMud] = useState<Partial<Tarefa>>({});
  const t: Tarefa = {
    id: 'rascunho',
    titulo,
    area: '',
    prio: null,
    status: 'todo',
    criada: 0,
    ...her.campos,
    ...mud,
  };
  const { por } = useProps(t, undefined, tarefas, ({ titulo: tit, ...c }) => {
    if (tit != null) aoTitulo(tit);
    setMud((x) => ({ ...x, ...c }));
  });
  const herdado = (id: IdProp) => {
    const k = id === 'plano' ? 'plano' : id === 'tempo' ? 'rapida' : id;
    return k in her.campos && !(k in mud);
  };
  return { t, por, herdado, limpar: () => setMud({}) };
}

/** Onde fica o botão de adicionar. Computador: `linha-fim` (padrão) ou `barra`. Celular: `fab-mini` (padrão),
`linha-fim` ou `barra`. */
export type FormaAdd = 'linha-fim' | 'barra' | 'fab-mini';
/** Onde a criação abre: na linha (computador), numa folha (celular) ou num painel preso ao botão da barra. */
export type ModoCriar = 'linha' | 'folha' | 'pop';

/** Botão da barra de controles. */
export function BotaoNova({
  celular,
  aoPressionar,
  aberto,
}: {
  celular: boolean;
  aoPressionar: () => void;
  aberto?: boolean;
}) {
  return celular ? (
    <BotaoIcone
      icone="plus"
      rotulo="Nova tarefa"
      tamanhoIcone={20}
      aoPressionar={aoPressionar}
      className="cr-barra"
      aria-expanded={aberto}
    />
  ) : (
    <Botao
      variante="fantasma"
      neutro
      tamanho="pequeno"
      icone="plus"
      aoPressionar={aoPressionar}
      className="cr-barra"
      aria-expanded={aberto}
    >
      Nova
    </Botao>
  );
}

const Mais = () => (
  <span className="cr-mais" aria-hidden="true">
    <Icone nome="plus" tamanho={16} />
  </span>
);

/** "Criar várias": no painel e na folha, desligado fecha depois de criar; ligado continua aberto para a próxima. */
function Varias({ ligado, mudar }: { ligado: boolean; mudar: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      className="cr-varias"
      onClick={() => mudar(!ligado)}
    >
      <span className="cr-varias-trilho" aria-hidden="true" />
      Criar várias
    </button>
  );
}

export function Criar({
  celular,
  her,
  tarefas,
  criar,
  ancora,
  base,
  forma,
  modo,
  aberto,
  setAberto,
  varias,
  setVarias,
}: {
  celular: boolean;
  her: Heranca;
  tarefas: Tarefa[];
  criar: (t: Tarefa) => void;
  ancora: HTMLElement | null;
  base?: boolean;
  forma: FormaAdd;
  modo: ModoCriar;
  aberto: boolean;
  setAberto: (v: boolean) => void;
  varias: boolean;
  setVarias: (v: boolean) => void;
}) {
  const [titulo, setTitulo] = useState('');
  const [aviso, setAviso] = useState(false);
  const [editando, setEditando] = useState<IdProp | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const { t, por, herdado, limpar } = useRascunho(her, tarefas, titulo, setTitulo);
  const falta = her.pedePrazo && t.prazo == null;
  const noLugar = modo !== 'linha';

  useEffect(() => {
    if (aberto && !editando) campo.current?.focus({ preventScroll: true });
  }, [aberto, editando]);
  useLayoutEffect(
    () => (aberto && modo === 'pop' ? observarEncaixe(caixa.current) : undefined),
    [aberto, modo],
  );
  // Linha e painel: clicar fora com o campo vazio fecha.
  useEffect(() => {
    if (!aberto || modo === 'folha') return;
    const fora = (e: MouseEvent) => {
      const x = e.target as HTMLElement;
      if (
        caixa.current?.contains(x) ||
        x.closest('.painel, .cr-barra, .janela-veu') ||
        titulo.trim()
      )
        return;
      setAberto(false);
      setEditando(null);
    };
    document.addEventListener('mousedown', fora);
    return () => document.removeEventListener('mousedown', fora);
  }, [aberto, modo, titulo, setAberto]);

  const fechar = () => {
    setAberto(false);
    setTitulo('');
    setAviso(false);
    setEditando(null);
    limpar();
  };
  const enviar = () => {
    const x = titulo.trim();
    if (!x) return;
    if (falta) {
      setAviso(true);
      return;
    }
    criar({ ...t, id: uuidv7(), titulo: x });
    // Na linha, o campo continua aberto; no painel e na folha, só com "Criar várias".
    if (noLugar && !varias) {
      fechar();
      return;
    }
    setTitulo('');
    setAviso(false);
    limpar();
    campo.current?.focus({ preventScroll: true });
  };
  const tecla = (e: KE) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      if (editando) setEditando(null);
      else fechar();
    }
  };

  const botaoCriar = (
    <Botao
      variante="primario"
      tamanho="pequeno"
      desativado={!titulo.trim()}
      aoPressionar={enviar}
      className="cr-criar"
    >
      Criar
    </Botao>
  );
  const entrada = (
    <div className="cr-campo">
      <Mais />
      <input
        ref={campo}
        value={titulo}
        placeholder={her.pedePrazo ? 'Nova tarefa com prazo' : 'Nova tarefa'}
        aria-label="Título da nova tarefa"
        enterKeyHint="done"
        onChange={(e) => setTitulo(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            enviar();
          }
        }}
      />
      {!noLugar && botaoCriar}
    </div>
  );
  const nota: ReactNode = aviso && falta && (
    <p className="cr-aviso" role="alert">
      Em Prazos, a tarefa precisa de um prazo. Escolha um acima.
    </p>
  );
  const chips = (
    <div className="cr-chips" role="group" aria-label="Propriedades da nova tarefa">
      {CHIPS.map((id) => {
        const d = por[id];
        const props = { d, herdado: herdado(id), pede: id === 'prazo' && falta };
        if (d.janela)
          return (
            <ComJanela
              key={id}
              gatilho={<Chip {...props} compacto={noLugar} />}
              janela={(fechar) => d.janela!(fechar, !!celular)}
            />
          );
        if (noLugar)
          return <Chip key={id} {...props} compacto aoPressionar={() => setEditando(id)} />;
        return (
          <Painel
            key={id}
            rotulo={d.rotulo}
            alinhar="esquerda"
            largura={d.largura ?? 280}
            gatilho={<Chip {...props} />}
          >
            {d.ops}
          </Painel>
        );
      })}
    </div>
  );
  const d = editando ? por[editando] : undefined;
  const voltar = () => setEditando(null);
  /** Opções de uma propriedade no lugar do campo (folha e painel), com "voltar". */
  const opcoes = d && (
    <>
      <div className="folha-cab cr-cab-volta">
        <button type="button" className="cr-voltar" onClick={voltar}>
          <Icone nome="chev" tamanho={16} />
          {d.rotulo}
        </button>
        <Botao variante="fantasma" tamanho="pequeno" aoPressionar={voltar}>
          Pronto
        </Botao>
      </div>
      <div className="folha-corpo">{typeof d.ops === 'function' ? d.ops(voltar) : d.ops}</div>
    </>
  );
  /** Painel e folha: "Criar várias" e "Criar" juntos no rodapé. */
  const rodape = (
    <div className="cr-rodape">
      <Varias ligado={varias} mudar={setVarias} />
      {botaoCriar}
    </div>
  );
  const linha = (
    <button type="button" className="cr-linha" onClick={() => setAberto(true)}>
      <Mais />
      <span>Nova tarefa</span>
    </button>
  );

  if (modo === 'linha')
    return aberto ? (
      <div ref={caixa} className="cr cr--linha" onKeyDown={tecla}>
        {entrada}
        {chips}
        {nota}
      </div>
    ) : (
      linha
    );

  if (modo === 'pop') {
    if (!aberto) return null;
    return (
      <div
        ref={caixa}
        className="painel cr-pop"
        role="dialog"
        aria-label={d ? d.rotulo : 'Nova tarefa'}
        style={{ width: celular ? 340 : 420 }}
        onKeyDown={tecla}
      >
        {opcoes ?? (
          <div className="cr cr--pop">
            {entrada}
            {chips}
            {nota}
            {rodape}
          </div>
        )}
      </div>
    );
  }

  // Folha (celular): a linha fica no fim da lista; o botão discreto fica no canto.
  return (
    <>
      {forma === 'linha-fim' && !aberto && linha}
      {ancora &&
        createPortal(
          <>
            {forma === 'fab-mini' && !aberto && (
              <button
                type="button"
                className="cr-fab"
                data-base={base ? '' : undefined}
                aria-label="Nova tarefa"
                onClick={() => setAberto(true)}
              >
                <Icone nome="plus" tamanho={20} />
              </button>
            )}
            {aberto && (
              <>
                <div className="folha-veu" aria-hidden="true" onClick={fechar} />
                <div
                  className="folha cr-folha"
                  role="dialog"
                  aria-modal="true"
                  aria-label={d ? d.rotulo : 'Nova tarefa'}
                  onKeyDown={tecla}
                >
                  <div className="folha-alca" aria-hidden="true" />
                  {opcoes ?? (
                    <>
                      <div className="folha-cab">
                        <b>Nova tarefa</b>
                        <Botao variante="fantasma" tamanho="pequeno" aoPressionar={fechar}>
                          Fechar
                        </Botao>
                      </div>
                      <div className="cr cr--folha">
                        {entrada}
                        {chips}
                        {nota}
                        {rodape}
                      </div>
                    </>
                  )}
                </div>
              </>
            )}
          </>,
          ancora,
        )}
    </>
  );
}
