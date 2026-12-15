/* Componente 8b: criação rápida (em avaliação, rodada 1). O botão de adicionar tem várias formas em comparação
(`FormaAdd`). Computador: o campo abre na lista com botões compactos de propriedades embaixo. Celular: abre uma folha
com o campo e os mesmos botões; as opções de um botão trocam o conteúdo da folha (nunca uma folha por cima da outra). A tarefa nova
herda os filtros e a visualização ativos (`herdar`, em visoes.ts). Enter cria e o campo continua aberto. */
import { forwardRef, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Botao, BotaoIcone, Icone } from '@geg-labs/react';
import { AREAS, type Tarefa } from './dados';
import { IcArea, Painel } from './controles';
import { useProps, type D, type IdProp } from './detalhe';
import type { Heranca } from './visoes';

let seq = 0;
const CHIPS: IdProp[] = ['area', 'prio', 'prazo', 'plano', 'tempo', 'objetivo'];

/** Botão compacto de uma propriedade. `herdado`: o valor veio do filtro ou da visualização. */
const Chip = forwardRef<HTMLButtonElement, { d: D; herdado: boolean; pede?: boolean; aoPressionar?: () => void }>(function Chip({ d, herdado, pede, aoPressionar, ...r }, ref) {
  const area = d.id === 'area' && !d.vazio ? AREAS.find((a) => a.nome === d.texto) : undefined;
  return (
    <button ref={ref} type="button" className="cr-chip" data-vazio={d.vazio ? '' : undefined} data-herdado={herdado ? '' : undefined} data-pede={pede ? '' : undefined}
      aria-label={`${d.rotulo}: ${d.vazio ? 'vazio' : d.texto}${herdado ? ', veio do filtro' : ''}`} title={herdado ? 'Veio do filtro ou da visualização' : undefined} onClick={aoPressionar} {...r}>
      {area ? <IcArea a={area} tam={13} /> : <Icone nome={d.icone} tamanho={13} />}
      <span className="cr-chip-txt">{d.vazio ? d.rotulo : d.texto}</span>
    </button>
  );
});

/** Rascunho + chips. `editar` (celular): abre as opções no lugar, em vez de um painel. */
function useRascunho(her: Heranca, tarefas: Tarefa[]) {
  const [mud, setMud] = useState<Partial<Tarefa>>({});
  const t: Tarefa = { id: 'rascunho', titulo: '', area: '', prio: null, status: 'todo', criada: 0, ...her.campos, ...mud };
  const { por } = useProps(t, undefined, tarefas, (c) => setMud((x) => ({ ...x, ...c })));
  const herdado = (id: IdProp) => {
    const k = id === 'plano' ? 'plano' : id === 'tempo' ? 'rapida' : id;
    return k in her.campos && !(k in mud);
  };
  return { t, por, herdado, limpar: () => setMud({}) };
}

/** Onde fica o botão de adicionar (em comparação). Computador: linha no topo, linha no fim, "+ Nova" discreto na
barra. Celular: botão redondo, botão pequeno, "+" na barra, linha no fim da lista. */
export type FormaAdd = 'linha-topo' | 'linha-fim' | 'barra' | 'fab' | 'fab-mini';

/** Botão discreto na barra de controles. */
export function BotaoNova({ celular, aoPressionar }: { celular: boolean; aoPressionar: () => void }) {
  return celular
    ? <BotaoIcone icone="plus" rotulo="Nova tarefa" tamanhoIcone={20} aoPressionar={aoPressionar} className="cr-barra" />
    : <Botao variante="fantasma" neutro tamanho="pequeno" icone="plus" aoPressionar={aoPressionar} className="cr-barra">Nova</Botao>;
}

export function Criar({ celular, her, tarefas, criar, ancora, base, forma, aberto, setAberto }: {
  celular: boolean; her: Heranca; tarefas: Tarefa[]; criar: (t: Tarefa) => void; ancora: HTMLElement | null; base?: boolean;
  forma: FormaAdd; aberto: boolean; setAberto: (v: boolean) => void;
}) {
  const [titulo, setTitulo] = useState('');
  const [aviso, setAviso] = useState(false);
  const [editando, setEditando] = useState<IdProp | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const { t, por, herdado, limpar } = useRascunho(her, tarefas);
  const falta = her.pedePrazo && t.prazo == null;

  useEffect(() => { if (aberto && !editando) campo.current?.focus({ preventScroll: true }); }, [aberto, editando]);
  // Computador: clicar fora com o campo vazio fecha.
  useEffect(() => {
    if (!aberto || celular) return;
    const fora = (e: MouseEvent) => { const x = e.target as HTMLElement; if (!caixa.current?.contains(x) && !x.closest('.painel') && !titulo.trim()) setAberto(false); };
    document.addEventListener('mousedown', fora);
    return () => document.removeEventListener('mousedown', fora);
  }, [aberto, celular, titulo]);

  const fechar = () => { setAberto(false); setTitulo(''); setAviso(false); setEditando(null); limpar(); };
  const enviar = () => {
    const x = titulo.trim();
    if (!x) return;
    if (falta) { setAviso(true); return; }
    criar({ ...t, id: `c${++seq}`, titulo: x });
    setTitulo(''); setAviso(false); limpar();
    campo.current?.focus({ preventScroll: true });
  };

  const entrada = (
    <div className="cr-campo">
      <Icone nome="plus" tamanho={16} />
      <input ref={campo} value={titulo} placeholder={her.pedePrazo ? 'Nova tarefa com prazo' : 'Nova tarefa'} aria-label="Título da nova tarefa"
        enterKeyHint="done" onChange={(e) => setTitulo(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); enviar(); } if (e.key === 'Escape') { e.stopPropagation(); fechar(); } }} />
      {celular && <Botao variante="primario" tamanho="pequeno" desativado={!titulo.trim()} aoPressionar={enviar}>Criar</Botao>}
    </div>
  );
  const nota: ReactNode = aviso && falta
    ? <p className="cr-aviso" role="alert">Em Prazos, a tarefa precisa de um prazo. Escolha um acima.</p>
    : her.origem.length > 0 && <p className="cr-origem">Do filtro: {her.origem.join(', ')}. Enter cria e continua.</p>;

  const chips = (
    <div className="cr-chips" role="group" aria-label="Propriedades da nova tarefa">
      {CHIPS.map((id) => {
        const d = por[id];
        const chip = <Chip d={d} herdado={herdado(id)} pede={id === 'prazo' && falta} />;
        if (celular) return <Chip key={id} d={d} herdado={herdado(id)} pede={id === 'prazo' && falta} aoPressionar={() => setEditando(id)} />;
        return <Painel key={id} rotulo={d.rotulo} alinhar="esquerda" largura={d.largura ?? 280} gatilho={chip}>{d.ops}</Painel>;
      })}
    </div>
  );

  const linha = forma === 'linha-topo' || forma === 'linha-fim';
  if (!celular) {
    if (!aberto) return linha ? <button type="button" className="cr-linha" data-fim={forma === 'linha-fim' ? '' : undefined} onClick={() => setAberto(true)}><Icone nome="plus" tamanho={16} />Nova tarefa</button> : null;
    return <div ref={caixa} className="cr cr--linha">{entrada}{chips}{nota}</div>;
  }

  // Celular: botão "+" e folha. Opções de uma propriedade trocam o conteúdo da folha, com "voltar".
  const d = editando ? por[editando] : undefined;
  const voltar = () => setEditando(null);
  const fio = !aberto && linha ? <button type="button" className="cr-linha" data-fim={forma === 'linha-fim' ? '' : undefined} onClick={() => setAberto(true)}><Icone nome="plus" tamanho={16} />Nova tarefa</button> : null;
  return ancora ? <>{fio}{createPortal(
    <>
      {!aberto && (forma === 'fab' || forma === 'fab-mini') && (
        <button type="button" className="cr-fab" data-mini={forma === 'fab-mini' ? '' : undefined} data-base={base ? '' : undefined} aria-label="Nova tarefa" onClick={() => setAberto(true)}>
          <Icone nome="plus" tamanho={forma === 'fab-mini' ? 20 : 24} />
        </button>
      )}
      {aberto && (
        <>
          <div className="folha-veu" aria-hidden="true" onClick={fechar} />
          <div className="folha cr-folha" role="dialog" aria-modal="true" aria-label={d ? d.rotulo : 'Nova tarefa'} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); if (d) voltar(); else fechar(); } }}>
            <div className="folha-alca" aria-hidden="true" />
            {d ? (
              <>
                <div className="folha-cab cr-cab-volta">
                  <button type="button" className="cr-voltar" onClick={voltar}><Icone nome="chev" tamanho={16} />{d.rotulo}</button>
                  <Botao variante="fantasma" tamanho="pequeno" aoPressionar={voltar}>Pronto</Botao>
                </div>
                <div className="folha-corpo">{typeof d.ops === 'function' ? d.ops(voltar) : d.ops}</div>
              </>
            ) : (
              <>
                <div className="folha-cab"><b>Nova tarefa</b><Botao variante="fantasma" tamanho="pequeno" aoPressionar={fechar}>Fechar</Botao></div>
                <div className="cr cr--folha">{entrada}{chips}{nota}</div>
              </>
            )}
          </div>
        </>
      )}
    </>, ancora)}</> : fio;
}
