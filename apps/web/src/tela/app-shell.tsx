/* Componente 8e: a tela Tarefas dentro do app. Navegação de cinco destinos (PROPOSTA_PLANEJAMENTO §2):
Início · Tarefas · Mês · Hábitos · Revisão — lateral no computador, barra inferior no celular (componentes do
DS, escolhidos pela largura do aparelho). Configurações abrem pela engrenagem no cabeçalho, fora da navegação.
O conteúdo fica num contêiner próprio (`.moldura`), onde se prendem folhas, menus, avisos e a barra de lote. */
import { useState, type ReactNode } from 'react';
import { Lateral, NavegacaoInferior, Vazio, type DestinoNav } from '@geg-labs/react';
import { Logo } from '../marca/logo';

export type Destino = 'inicio' | 'tarefas' | 'mes' | 'habitos' | 'revisao';
const DESTINOS: DestinoNav[] = [
  { valor: 'inicio', rotulo: 'Início', icone: 'home' },
  { valor: 'tarefas', rotulo: 'Tarefas', icone: 'check' },
  { valor: 'mes', rotulo: 'Mês', icone: 'cal' },
  { valor: 'habitos', rotulo: 'Hábitos', icone: 'refresh' },
  { valor: 'revisao', rotulo: 'Revisão', icone: 'chart' },
];
const TEXTO: Record<Exclude<Destino, 'tarefas'>, string> = {
  inicio: 'Hoje e Semana: executar o dia e distribuir a semana.',
  mes: 'Objetivos do mês, ritmo e rascunho do próximo mês.',
  habitos: 'Consistência, histórico e mapas de calor.',
  revisao: 'Fechamento mensal, estatísticas e comparações.',
};

/** Aparelho: navegação do app + conteúdo. `tarefas` recebe como abrir as Configurações. */
export function Aparelho({
  larg,
  tarefas,
  configuracoes,
  inicio,
  mes,
  destinoInicial = 'tarefas',
}: {
  larg: 'celular' | 'desktop';
  tarefas: (abrirConfig: () => void) => ReactNode;
  configuracoes: (voltar: () => void) => ReactNode;
  /** Início (Hoje e Semana); sem ele, o destino mostra "em breve". */
  inicio?: (irTarefas: () => void) => ReactNode;
  /** Mês (protótipo); sem ele, "em breve". */
  mes?: ReactNode;
  destinoInicial?: Destino;
}) {
  const [destino, setDestino] = useState<Destino>(destinoInicial);
  const [config, setConfig] = useState(false);
  const ir = (d: string) => {
    setDestino(d as Destino);
    setConfig(false);
  };
  const conteudo = config ? (
    configuracoes(() => setConfig(false))
  ) : destino === 'tarefas' ? (
    tarefas(() => setConfig(true))
  ) : destino === 'inicio' && inicio ? (
    inicio(() => ir('tarefas'))
  ) : destino === 'mes' && mes ? (
    mes
  ) : (
    <div className="em-breve">
      <Vazio
        titulo={DESTINOS.find((d) => d.valor === destino)!.rotulo}
        texto={
          <>
            {TEXTO[destino]}
            <br />
            Em breve: esta tela ainda vai ser refinada.
          </>
        }
      />
    </div>
  );
  const nav = { itens: DESTINOS, valor: destino, aoMudar: ir, rotulo: 'Principal' };
  return (
    <div className={`aparelho aparelho--${larg}`}>
      <div className="geg-estrutura">
        <Lateral {...nav} marca={<Logo tamanho={30} />} nome="GEG Tracker" />
        <div className="geg-estrutura-principal">
          <div className={`moldura moldura--${larg}`}>
            {larg === 'celular' ? <div className="rolagem">{conteudo}</div> : conteudo}
          </div>
          <NavegacaoInferior {...nav} />
        </div>
      </div>
    </div>
  );
}
