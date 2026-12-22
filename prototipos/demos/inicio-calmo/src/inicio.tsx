/* Ocupa o lugar de tela/inicio/inicio dentro do App, só nesta demonstração (ver vite.config.ts). */
import { useContext, useEffect, useRef, useState } from 'react';
import { Inicio as Atual, type PropsInicio } from '../../src/tela/inicio/inicio';
import { Detalhe, RecipienteDetalhe, acharTarefa } from '../../src/tela/detalhe';
import { Blocos, Colunas, DiaAberto, Faixa } from '../../src/tela/inicio/semana';
import { dataLonga, itensDoDia, type PropsAba } from '../../src/tela/inicio/pecas';
import { Ctx, Desfazer, Txt, useDia, type Dia } from './dia';
import { Combinado, EmPalavras, Enxuta, LinhaDosDias, Palco } from './propostas';

import { Escolhida } from './rodada6';
import { BlocosComPrevia, AbasNoTopo, DiasNoTopo, FaixaQueAbre, FraseQueAbre, LinhasQueAbrem } from './rodada5';
import { ColunaEGaveta, ColunaEHabitosAoLado } from './rodada4';
import { DiaEmAndamento, DiasLadoALado, Gaveta, MargemViva, UmaColuna } from './rodada3';
import { AteAqui, DiasEmLinha, DiasECombinado, FraseELista, FraseEmLinhas, SoDecidir, TresMomentos } from './propostas2';

export type { PropsInicio };
const TELAS = { a: Enxuta, b: Palco, c: EmPalavras, d: LinhaDosDias, e: Combinado, f: FraseELista, g: FraseEmLinhas, h: AteAqui, i: SoDecidir, j: DiasEmLinha, k: DiasECombinado, l: TresMomentos, m: UmaColuna, n: MargemViva, o: Gaveta, p: DiaEmAndamento, q: DiasLadoALado, r: ColunaEGaveta, s: ColunaEHabitosAoLado, t: FaixaQueAbre, u: AbasNoTopo, v: FraseQueAbre, w: BlocosComPrevia, x: DiasNoTopo, y: LinhasQueAbrem, z: Escolhida };

/** A Semana de hoje no app, sem mudança: a exploração é da tela do dia. */
function SemanaInteira({ d, abrir, voltar }: { d: Dia; abrir: (id: string) => void; voltar: () => void }) {
  const [dia, setDia] = useState<number | null>(null);
  const p: PropsAba = {
    larg: d.p.larg,
    linhas: d.p.linhas,
    agenda: d.agenda,
    mudar: d.p.acoes.mudar,
    abrir,
    objetivos: itensDoDia(d.p.objetivos ?? []).map((x) => ({ ...x, feitoHoje: false })),
    registrar: d.marcarHabito,
  };
  const aberto = d.semana.dias.find((x) => x.rel === dia);
  return (
    <div className="inicio k-semana" data-larg={d.p.larg}>
      <header className="k-topo">
        <h2>{aberto ? dataLonga(aberto.rel) : 'Semana'}</h2>
        <Txt aoClicar={voltar}>Voltar para hoje</Txt>
      </header>
      {d.celular ? (
        <Faixa s={d.semana} agenda={d.agenda} dia={dia} aoEscolher={(x) => setDia(x === dia ? null : x)} />
      ) : (
        <Colunas s={d.semana} p={p} />
      )}
      {aberto ? <DiaAberto dia={aberto} p={p} /> : <Blocos s={d.semana} desloc={0} p={p} />}
    </div>
  );
}

export function Inicio(p: PropsInicio) {
  const { proposta } = useContext(Ctx);
  return proposta === 'atual' ? <Atual {...p} /> : <Nova key={proposta} {...p} qual={proposta} />;
}
function Nova({ qual, ...p }: PropsInicio & { qual: keyof typeof TELAS }) {
  const [aberta, setAberta] = useState<string | null>(null);
  const [semana, setSemana] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  useEffect(() => setAncora(raiz.current?.closest<HTMLElement>('.moldura') ?? null), []);
  const d = { ...useDia(p, setAberta), aberta };
  const achada = aberta ? acharTarefa(p.linhas, aberta) : undefined;
  const fechar = () => setAberta(null);
  const Tela = TELAS[qual];
  return (
    <div ref={raiz} className="tela in-tela" data-detalhe={achada ? p.forma : undefined}>
      <div className="k" data-p={qual} data-larg={p.larg}>
        {semana ? <SemanaInteira d={d} abrir={setAberta} voltar={() => setSemana(false)} /> : <Tela d={d} verSemana={() => setSemana(true)} />}
      </div>
      <Desfazer d={d} />
      <RecipienteDetalhe forma={p.forma} aberto={!!achada} fechar={fechar} rotulo={achada?.t.titulo ?? ''} ancora={ancora} voltar="Início">
        {achada && (
          <Detalhe t={achada.t} mae={achada.mae} tarefas={p.linhas} acoes={p.acoes} abrir={setAberta} fechar={fechar} celular={p.larg === 'celular'} forma={p.forma} cor={p.cor} />
        )}
      </RecipienteDetalhe>
    </div>
  );
}
