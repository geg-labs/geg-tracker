/* Início: Hoje e Semana (PROPOSTA_PLANEJAMENTO §2–4), rodada 3. As regras estão em grupos.ts; a aparência tem
alternativas (`definirVarianteInicio`) para o usuário escolher na demonstração. Trabalha sobre as mesmas linhas da
tela Tarefas (cada vez de uma série é uma linha) e muda pelas mesmas ações; o detalhe é o da tela Tarefas. Objetivos
e agenda só aparecem quando há dados (hoje, só na demonstração). */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Abas, BotaoIcone, Icone } from '@geg-labs/react';
import type { Tarefa } from '../dados';
import {
  Detalhe,
  RecipienteDetalhe,
  acharTarefa,
  type Acoes,
  type FormaDetalhe,
  type FormaDetalheCel,
} from '../detalhe';
import type { Objetivo } from '../mes/ritmo';
import { HOJE, INICIO_SEMANA, MESES } from '../visoes';
import { montarHoje, montarSemana, type Semana } from './grupos';
import { Hoje, type FormaDia } from './hoje';
import { dataLonga, diaDe, itensDoDia, Placar, type Evento, type PropsAba } from './pecas';
import { Blocos, Colunas, DiaAberto, eventosDe, Faixa, LegendaSemana } from './semana';
import './inicio.css';

export type { Evento } from './pecas';

/* ------------------------------------------------------------------ alternativas da rodada */
export interface VarianteInicio {
  /** S1 abas Hoje e Semana, na altura das de Tarefas · S2 os dias da semana são a navegação. */
  seletor: 'abas' | 'faixa';
  /** D1 lista única · D2 uma de cada vez · D3 dois níveis. */
  dia: FormaDia;
}
export const VARIANTE_INICIAL: VarianteInicio = { seletor: 'abas', dia: 'lista' };
let VARIANTE = VARIANTE_INICIAL;
export const definirVarianteInicio = (v: VarianteInicio) => {
  VARIANTE = v;
};

export interface PropsInicio {
  larg: 'celular' | 'desktop';
  /** Linhas da tela Tarefas (séries já expandidas). */
  linhas: Tarefa[];
  acoes: Acoes;
  forma: FormaDetalhe | FormaDetalheCel;
  /** Preferência "Fazendo" da conta, usada pelo detalhe. */
  cor: string;
  /** Leva para a tela Tarefas. */
  irTarefas: () => void;
  objetivos?: Objetivo[];
  agenda?: Evento[];
}
const SEM_AGENDA: Evento[] = [];
const ABAS = [
  { valor: 'hoje', rotulo: 'Hoje' },
  { valor: 'semana', rotulo: 'Semana' },
];
/** "13–19 dez" ou "27 dez – 2 jan". */
function rotuloSemana(s: Semana) {
  const a = diaDe(s.dias[0]!.rel);
  const b = diaDe(s.dias[6]!.rel);
  return a.getMonth() === b.getMonth()
    ? `${a.getDate()}–${b.getDate()} ${MESES[b.getMonth()]}`
    : `${a.getDate()} ${MESES[a.getMonth()]} – ${b.getDate()} ${MESES[b.getMonth()]}`;
}

/* ------------------------------------------------------------------ Início */
export function Inicio({
  larg,
  linhas,
  acoes,
  forma,
  cor,
  irTarefas,
  objetivos,
  agenda = SEM_AGENDA,
}: PropsInicio) {
  // Ao entrar no Início, sempre hoje; a escolha vale só enquanto a tela está aberta.
  const [semana, setSemana] = useState(false);
  const [desloc, setDesloc] = useState(0);
  /** Dia aberto (relativo a hoje). Na semana, null mostra a semana inteira. */
  const [dia, setDia] = useState<number | null>(0);
  const [aberta, setAberta] = useState<string | null>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  useEffect(() => setAncora(raiz.current?.closest<HTMLElement>('.moldura') ?? null), []);
  const achada = aberta ? acharTarefa(linhas, aberta) : undefined;
  const fecharDetalhe = () => {
    const id = aberta;
    setAberta(null);
    requestAnimationFrame(() =>
      raiz.current
        ?.querySelector<HTMLElement>(`[data-id="${id}"] .ln-abrir`)
        ?.focus({ preventScroll: true }),
    );
  };
  // Os itens do dia ficam fixos enquanto a tela está aberta: registrar não faz a linha sumir.
  const [doDia] = useState(() => itensDoDia(objetivos ?? []));
  const [feitos, setFeitos] = useState<Set<string>>(() => new Set());
  const registrar = (id: string) =>
    setFeitos((f) => {
      const n = new Set(f);
      if (!n.delete(id)) n.add(id);
      return n;
    });
  const p: PropsAba = {
    larg,
    linhas,
    agenda,
    mudar: acoes.mudar,
    abrir: setAberta,
    objetivos: doDia.map((x) => ({ ...x, feitoHoje: feitos.has(x.i.id) })),
    registrar,
  };
  const s = useMemo(
    () => montarSemana(linhas, HOJE.getDay(), INICIO_SEMANA, desloc),
    [linhas, desloc],
  );
  const placarHoje = useMemo(() => montarHoje(linhas).placar, [linhas]);
  const desk = larg === 'desktop';
  const faixa = VARIANTE.seletor === 'faixa';
  const verHoje = () => {
    setSemana(false);
    setDesloc(0);
    setDia(0);
  };
  const verSemana = () => {
    setSemana(true);
    setDia(null);
  };
  const ir = (n: number) => {
    setDesloc((d) => d + n);
    setDia(null);
  };
  const noHoje = !semana && dia === 0;
  const aberto = dia == null ? undefined : s.dias.find((d) => d.rel === dia);
  const eventos = noHoje ? eventosDe(agenda, 0) : [];
  const titulo = (
    <div className="in-tit-linha">
      <h2 className="in-data">{dia != null ? dataLonga(dia) : rotuloSemana(s)}</h2>
      {dia == null && (
        <span className="in-sem-nav">
          <BotaoIcone
            icone="chev"
            rotulo="Semana anterior"
            className="in-ant"
            aoPressionar={() => ir(-1)}
          />
          <BotaoIcone icone="chev" rotulo="Próxima semana" aoPressionar={() => ir(1)} />
        </span>
      )}
      {dia == null && desloc !== 0 && (
        <button type="button" className="in-link" onClick={() => ir(-desloc)}>
          Esta semana
        </button>
      )}
      {eventos.map((e) => (
        <span key={e.id} className="in-evento">
          <Icone nome="cal" tamanho={13} />
          {e.titulo}
        </span>
      ))}
    </div>
  );
  const placar = noHoje ? (
    <Placar {...placarHoje} />
  ) : dia == null ? (
    <Placar {...s.placar} />
  ) : null;
  return (
    <div ref={raiz} className="tela in-tela" data-detalhe={achada ? forma : undefined}>
      <div className="inicio" data-larg={larg} data-seletor={VARIANTE.seletor}>
        {!faixa && (
          // As mesmas classes da tela Tarefas, para as abas ficarem na mesma altura nas duas.
          <div className="ctl ctl--desktop">
            <div className="ctl-linha ctl-linha--abas">
              <Abas
                rotulo="Início"
                abas={ABAS}
                valor={semana ? 'semana' : 'hoje'}
                aoMudar={(x) => (x === 'semana' ? verSemana() : verHoje())}
              />
            </div>
          </div>
        )}
        <header className="in-cab">
          <div className="in-cab-sub">
            {titulo}
            {placar}
            {faixa && (
              <button
                type="button"
                className="in-ver"
                onClick={noHoje || dia != null ? verSemana : verHoje}
              >
                {dia != null
                  ? desk
                    ? 'Ver a semana'
                    : 'Semana'
                  : desk
                    ? 'Voltar para hoje'
                    : 'Hoje'}
              </button>
            )}
          </div>
          {(faixa || (semana && !desk)) && (
            <Faixa
              s={s}
              agenda={agenda}
              dia={dia}
              aoEscolher={(d) => {
                if (faixa && d === 0) verHoje();
                else setDia(!faixa && dia === d ? null : d);
              }}
            />
          )}
          {dia == null && !desk && <LegendaSemana s={s} agenda={agenda} />}
        </header>
        {noHoje ? (
          <Hoje {...p} forma={VARIANTE.dia} irTarefas={irTarefas} />
        ) : aberto ? (
          <DiaAberto dia={aberto} p={p} />
        ) : (
          <div className="in-semana">
            {desk && (
              <>
                <Colunas s={s} p={p} semCab={faixa} />
                <LegendaSemana s={s} agenda={agenda} colunas={!faixa} />
              </>
            )}
            <Blocos s={s} desloc={desloc} p={p} />
          </div>
        )}
      </div>
      <RecipienteDetalhe
        forma={forma}
        aberto={!!achada}
        fechar={fecharDetalhe}
        rotulo={achada?.t.titulo ?? ''}
        ancora={ancora}
        voltar="Início"
      >
        {achada && (
          <Detalhe
            t={achada.t}
            mae={achada.mae}
            tarefas={linhas}
            acoes={acoes}
            abrir={setAberta}
            fechar={fecharDetalhe}
            celular={larg === 'celular'}
            forma={forma}
            cor={cor}
          />
        )}
      </RecipienteDetalhe>
    </div>
  );
}
