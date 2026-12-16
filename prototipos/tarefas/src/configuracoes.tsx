/* Componente 8e: Configurações (abre pela engrenagem no cabeçalho, fora da navegação).
Cada preferência é uma linha: nome e explicação à esquerda; à direita, cartões de opção com uma prévia do que
muda (a própria linha da tabela quando dá; um esquema quando é posição na tela) e a marca "Padrão". */
import type { ReactNode } from 'react';
import { Caixa, Icone } from '@geg-labs/react';
import { COLUNAS, type Coluna, type LadoFolhas, type PosControles } from './controles';
import type { FormaAdd } from './criar';
import type { FormaDetalhe } from './detalhe';

export type Tema = 'claro' | 'escuro';
/** Amostra: a linha real da tabela, com as preferências da opção (fornecida pela tela). */
export type TipoAmostra = 'prio' | 'fazendo' | 'feita' | 'prog' | 'area' | 'mae' | 'colunas';
export type PropsAmostra = { tipo: TipoAmostra; prefs?: Record<string, string>; subFim?: boolean; hover?: boolean; cols?: Set<Coluna> };

export interface Config {
  tema: Tema; prefs: Record<string, string>; formaD: FormaDetalhe; addD: FormaAdd; addC: FormaAdd; posC: PosControles; folhasC: LadoFolhas;
  subFim: boolean; caixaHover: boolean; cols: Set<Coluna>;
}

type Opcao<V> = { v: V; rotulo: string; padrao?: boolean; previa?: ReactNode };

/** Cartões de opção: um radiogroup em que cada opção mostra a prévia. */
function Escolhas<V extends string | boolean>({ rotulo, valor, opcoes, aoMudar }: { rotulo: string; valor: V; opcoes: Opcao<V>[]; aoMudar: (v: V) => void }) {
  return (
    <div className="cfg-opcoes" role="radiogroup" aria-label={rotulo}>
      {opcoes.map((o) => (
        <button key={String(o.v)} type="button" role="radio" aria-checked={o.v === valor} className="cfg-op" onClick={() => aoMudar(o.v)}>
          {o.previa && <span className="cfg-previa" aria-hidden="true">{o.previa}</span>}
          <span className="cfg-op-rot">
            <i className="cfg-radio" aria-hidden="true" />
            {o.rotulo}
            {o.padrao && <small>Padrão</small>}
          </span>
        </button>
      ))}
    </div>
  );
}

function Linha({ titulo, texto, children }: { titulo: string; texto?: string; children: ReactNode }) {
  return (
    <div className="cfg-linha">
      <div className="cfg-nome"><b>{titulo}</b>{texto && <p>{texto}</p>}</div>
      {children}
    </div>
  );
}

/* ---------------------------------------------------------------- esquemas de posição na tela */
const L = ({ n = 4, mais }: { n?: number; mais?: boolean }) => (
  <>{Array.from({ length: n }, (_, i) => <i key={i} className="esq-l" />)}{mais && <i className="esq-l esq-mais" />}</>
);
/** Computador: lista com barra em cima; `lado` = painel ao lado, `janela` = janela central. */
function EsqPc({ detalhe, nova, mais }: { detalhe?: 'lado' | 'janela'; nova?: boolean; mais?: boolean }) {
  return (
    <span className="esq esq--pc" data-d={detalhe}>
      <span className="esq-corpo">
        <i className="esq-barra">{nova && <i className="esq-nova" />}</i>
        <L n={4} mais={mais} />
      </span>
      {detalhe === 'lado' && <i className="esq-painel" />}
      {detalhe === 'janela' && <><i className="esq-veu" /><i className="esq-janela" /></>}
    </span>
  );
}
/** Celular: barra em cima ou embaixo; criação no canto, no fim da lista ou na barra; opções junto ou em folha. */
function EsqCel({ base, fab, mais, nova, pop, folha }: { base?: boolean; fab?: boolean; mais?: boolean; nova?: boolean; pop?: boolean; folha?: boolean }) {
  return (
    <span className="esq esq--cel" data-base={base ? '' : undefined}>
      <i className="esq-barra" data-destaque={base !== undefined && !nova ? '' : undefined}>{nova && <i className="esq-nova" />}</i>
      <span className="esq-corpo"><L n={5} mais={mais} /></span>
      {fab && <i className="esq-fab" />}
      {pop && <i className="esq-pop" />}
      {folha && <><i className="esq-veu" /><i className="esq-folha" /></>}
      <i className="esq-nav" />
    </span>
  );
}

export function Configuracoes({ cfg, mudar, voltar, Amostra, celular }: {
  cfg: Config; mudar: (m: Partial<Config>) => void; voltar: () => void; Amostra: (p: PropsAmostra) => ReactNode; celular: boolean;
}) {
  const pref = (k: string) => (v: string) => mudar({ prefs: { ...cfg.prefs, [k]: v } });
  const am = (tipo: TipoAmostra, k: string, v: string) => <Amostra tipo={tipo} prefs={{ ...cfg.prefs, [k]: v }} />;
  const alternarCol = (c: Coluna) => { const n = new Set(cfg.cols); if (n.has(c)) n.delete(c); else n.add(c); mudar({ cols: n }); };
  return (
    <div className="cfg" data-celular={celular ? '' : undefined}>
      <header className="cfg-cab">
        <button type="button" className="cfg-voltar" onClick={voltar} aria-label="Voltar para Tarefas"><Icone nome="chev" tamanho={18} /></button>
        <h2>Configurações</h2>
      </header>

      <section className="cfg-secao" aria-labelledby="cfg-ap">
        <h3 id="cfg-ap">Aparência</h3>
        <Linha titulo="Tema">
          <Escolhas rotulo="Tema" valor={cfg.tema} aoMudar={(v) => mudar({ tema: v })} opcoes={[
            { v: 'claro', rotulo: 'Claro', previa: <span className="esq-tema" data-t="claro"><i /><i /><i /></span> },
            { v: 'escuro', rotulo: 'Escuro', padrao: true, previa: <span className="esq-tema" data-t="escuro"><i /><i /><i /></span> },
          ]} />
        </Linha>
        <Linha titulo="Animações" texto="Painéis, folhas e o destaque da tarefa criada entram e saem com movimento.">
          <Escolhas rotulo="Animações" valor={cfg.prefs.anim} aoMudar={pref('anim')} opcoes={[{ v: 'origem', rotulo: 'Ligadas', padrao: true }, { v: 'nenhuma', rotulo: 'Desligadas' }]} />
        </Linha>
      </section>

      <section className="cfg-secao" aria-labelledby="cfg-tab">
        <h3 id="cfg-tab">Tarefas · tabela</h3>
        <Linha titulo="Prioridade" texto="Só o número, ou o número com o nome do nível.">
          <Escolhas rotulo="Prioridade" valor={cfg.prefs.prio} aoMudar={pref('prio')} opcoes={[
            { v: 'numero', rotulo: 'Número', padrao: true, previa: am('prio', 'prio', 'numero') },
            { v: 'pilula', rotulo: 'Pílula', previa: am('prio', 'prio', 'pilula') },
          ]} />
        </Linha>
        <Linha titulo='Cor de "Fazendo"'>
          <Escolhas rotulo='Cor de "Fazendo"' valor={cfg.prefs.fazendo} aoMudar={pref('fazendo')} opcoes={[
            { v: 'marca', rotulo: 'Marca', padrao: true, previa: am('fazendo', 'fazendo', 'marca') },
            { v: 'ambar', rotulo: 'Âmbar', previa: am('fazendo', 'fazendo', 'ambar') },
            { v: 'neutro', rotulo: 'Neutro', previa: am('fazendo', 'fazendo', 'neutro') },
          ]} />
        </Linha>
        <Linha titulo='Destaque de "Fazendo"' texto="Além da pílula, um fundo suave na linha inteira.">
          <Escolhas rotulo='Destaque de "Fazendo"' valor={cfg.prefs.destaque} aoMudar={pref('destaque')} opcoes={[
            { v: 'nenhum', rotulo: 'Só a pílula', padrao: true, previa: am('fazendo', 'destaque', 'nenhum') },
            { v: 'fundo', rotulo: 'Fundo na linha', previa: am('fazendo', 'destaque', 'fundo') },
          ]} />
        </Linha>
        <Linha titulo='Fundo de "Concluída"' texto="Em Concluídas e nas tarefas que você acabou de concluir.">
          <Escolhas rotulo='Fundo de "Concluída"' valor={cfg.prefs.fundoOk} aoMudar={pref('fundoOk')} opcoes={[
            { v: 'nenhum', rotulo: 'Nenhum', padrao: true, previa: am('feita', 'fundoOk', 'nenhum') },
            { v: 'neutro', rotulo: 'Neutro', previa: am('feita', 'fundoOk', 'neutro') },
            { v: 'verde', rotulo: 'Verde', previa: am('feita', 'fundoOk', 'verde') },
          ]} />
        </Linha>
        <Linha titulo="Ícone da área">
          <Escolhas rotulo="Ícone da área" valor={cfg.prefs.icone} aoMudar={pref('icone')} opcoes={[
            { v: 'contorno', rotulo: 'Contorno', padrao: true, previa: am('area', 'icone', 'contorno') },
            { v: 'cheio', rotulo: 'Preenchido', previa: am('area', 'icone', 'cheio') },
          ]} />
        </Linha>
        <Linha titulo="Barra de progresso" texto="Em tarefas com subtarefas.">
          <Escolhas rotulo="Barra de progresso" valor={cfg.prefs.barra} aoMudar={pref('barra')} opcoes={[
            { v: 'fina', rotulo: 'Fina', padrao: true, previa: am('prog', 'barra', 'fina') },
            { v: 'tingida', rotulo: 'Tingida', previa: am('prog', 'barra', 'tingida') },
            { v: 'segmentada', rotulo: 'Segmentada', previa: am('prog', 'barra', 'segmentada') },
            { v: 'onda', rotulo: 'Onda suave', previa: am('prog', 'barra', 'onda') },
          ]} />
        </Linha>
        <Linha titulo="Número do progresso">
          <Escolhas rotulo="Número do progresso" valor={cfg.prefs.numero} aoMudar={pref('numero')} opcoes={[
            { v: 'nenhum', rotulo: 'Sem número', padrao: true, previa: am('prog', 'numero', 'nenhum') },
            { v: 'pct', rotulo: 'Porcentagem', previa: am('prog', 'numero', 'pct') },
            { v: 'cont', rotulo: 'Feitas/total', previa: am('prog', 'numero', 'cont') },
          ]} />
        </Linha>
        <Linha titulo="Cor do progresso">
          <Escolhas rotulo="Cor do progresso" valor={cfg.prefs.corProg} aoMudar={pref('corProg')} opcoes={[
            { v: 'area', rotulo: 'Da área', padrao: true, previa: am('prog', 'corProg', 'area') },
            { v: 'neutra', rotulo: 'Neutra', previa: am('prog', 'corProg', 'neutra') },
          ]} />
        </Linha>
        {!celular && (
          <>
            <Linha titulo="Títulos das colunas" texto="Só no computador.">
              <Escolhas rotulo="Títulos das colunas" valor={cfg.prefs.cabecalhos} aoMudar={pref('cabecalhos')} opcoes={[
                { v: 'ocultos', rotulo: 'Ocultos', padrao: true, previa: am('colunas', 'cabecalhos', 'ocultos') },
                { v: 'visiveis', rotulo: 'Visíveis', previa: am('colunas', 'cabecalhos', 'visiveis') },
              ]} />
            </Linha>
            <Linha titulo="Colunas" texto="Só no computador. Também em Ordenar → Colunas.">
              <div className="cfg-cols">
                <div className="cfg-caixas">
                  {COLUNAS.map((x) => <Caixa key={x.c} rotulo={x.nota ? `${x.r} (${x.nota})` : x.r} marcado={cfg.cols.has(x.c)} aoMudar={() => alternarCol(x.c)} />)}
                </div>
                <span className="cfg-previa cfg-previa--larga" aria-hidden="true"><Amostra tipo="colunas" prefs={{ ...cfg.prefs, cabecalhos: 'visiveis' }} cols={cfg.cols} /></span>
              </div>
            </Linha>
          </>
        )}
      </section>

      <section className="cfg-secao" aria-labelledby="cfg-int">
        <h3 id="cfg-int">Tarefas · interação</h3>
        {!celular && (
          <>
            <Linha titulo="Detalhe da tarefa" texto="No computador. No celular, o detalhe abre em tela cheia.">
              <Escolhas rotulo="Detalhe da tarefa" valor={cfg.formaD} aoMudar={(v) => mudar({ formaD: v })} opcoes={[
                { v: 'lateral', rotulo: 'Painel ao lado', padrao: true, previa: <EsqPc detalhe="lado" /> },
                { v: 'dialogo', rotulo: 'Janela central', previa: <EsqPc detalhe="janela" /> },
              ]} />
            </Linha>
            <Linha titulo="Adicionar tarefa" texto="No computador. O atalho N funciona nos dois.">
              <Escolhas rotulo="Adicionar tarefa no computador" valor={cfg.addD} aoMudar={(v) => mudar({ addD: v })} opcoes={[
                { v: 'linha-fim', rotulo: 'Linha no fim da lista', padrao: true, previa: <EsqPc mais /> },
                { v: 'barra', rotulo: '“+ Nova” na barra', previa: <EsqPc nova /> },
              ]} />
            </Linha>
          </>
        )}
        <Linha titulo={celular ? 'Adicionar tarefa' : 'Adicionar tarefa no celular'}>
          <Escolhas rotulo="Adicionar tarefa no celular" valor={cfg.addC} aoMudar={(v) => mudar({ addC: v })} opcoes={[
            { v: 'fab-mini', rotulo: 'Botão no canto', padrao: true, previa: <EsqCel fab /> },
            { v: 'linha-fim', rotulo: 'Fim da lista', previa: <EsqCel mais /> },
            { v: 'barra', rotulo: '“+” na barra', previa: <EsqCel nova /> },
          ]} />
        </Linha>
        <Linha titulo={celular ? 'Barra de controles' : 'Barra de controles no celular'} texto="Embaixo fica mais perto do polegar.">
          <Escolhas rotulo="Barra de controles no celular" valor={cfg.posC} aoMudar={(v) => mudar({ posC: v })} opcoes={[
            { v: 'topo', rotulo: 'Em cima', padrao: true, previa: <EsqCel base={false} /> },
            { v: 'base', rotulo: 'Embaixo', previa: <EsqCel base /> },
          ]} />
        </Linha>
        <Linha titulo={celular ? 'Opções abrem' : 'Opções abrem no celular'} texto="Filtros, ordem e visualização.">
          <Escolhas rotulo="Opções abrem no celular" valor={cfg.folhasC} aoMudar={(v) => mudar({ folhasC: v })} opcoes={[
            { v: 'junto', rotulo: 'Junto do botão', padrao: true, previa: <EsqCel pop /> },
            { v: 'folha', rotulo: 'Folha embaixo', previa: <EsqCel folha /> },
          ]} />
        </Linha>
        <Linha titulo="Adicionar subtarefa no fim" texto="Uma linha “+ Adicionar subtarefa” no fim de cada lista de subtarefas aberta. Sem ela, use o menu da tarefa.">
          <Escolhas rotulo="Adicionar subtarefa no fim" valor={cfg.subFim} aoMudar={(v) => mudar({ subFim: v })} opcoes={[
            { v: false, rotulo: 'Desligado', padrao: true, previa: <Amostra tipo="mae" prefs={cfg.prefs} subFim={false} /> },
            { v: true, rotulo: 'Ligado', previa: <Amostra tipo="mae" prefs={cfg.prefs} subFim /> },
          ]} />
        </Linha>
        {!celular && (
          <Linha titulo="Caixa ao passar o mouse" texto="Para selecionar várias. Sem ela, use “Selecionar” na barra ou no menu da tarefa.">
            <Escolhas rotulo="Caixa ao passar o mouse" valor={cfg.caixaHover} aoMudar={(v) => mudar({ caixaHover: v })} opcoes={[
              { v: false, rotulo: 'Desligada', padrao: true, previa: <Amostra tipo="area" prefs={cfg.prefs} /> },
              { v: true, rotulo: 'Ligada', previa: <Amostra tipo="area" prefs={cfg.prefs} hover /> },
            ]} />
          </Linha>
        )}
      </section>
    </div>
  );
}
