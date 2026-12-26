/* Widgets da tela inicial do Android. Só o que um widget de verdade permite: desenho parado, listas, botões e toques
   (nada de arrastar, passar o dedo ou animar). Tamanhos em células de 4 colunas. */
import { createContext, type CSSProperties, type ReactNode, useContext } from 'react';
import { tracosCobrinha } from '@geg-labs/core';
import { useGeg } from '@geg-labs/react';
import { tonsDaArea } from '../../src/tela/areas';
import { IconeDeArea, type NomeIconeArea } from '../../src/tela/icones';
import { Glifo } from '../../src/marca/logo';

export type Fundo = 'neutro' | 'cobra' | 'cor';
export const TAREFAS = [
  { id: 't1', nome: 'Pagar a fatura', cor: 'green', icone: 'globe', prio: 1, prazo: 'Hoje' },
  { id: 't2', nome: 'Revisar o capítulo 3', cor: 'purple', icone: 'book', prio: 1 },
  { id: 't3', nome: 'Enviar a proposta', cor: 'yellow', icone: 'folder', prio: 1 },
  { id: 't4', nome: 'Comprar os presentes', cor: 'red', icone: 'heart', prio: 2 },
  { id: 't5', nome: 'Marcar o dentista', cor: 'blue', icone: 'leaf', prio: 2 },
] as { id: string; nome: string; cor: string; icone: NomeIconeArea; prio: number; prazo?: string }[];
/** `dias`: últimos 30, do mais antigo ao de ontem (1 feito, 0 não, 2 pulado). */
const sorteio = (semente: number, chance: number) => {
  let s = semente;
  return Array.from({ length: 30 }, () => ((s = (s * 16807) % 2147483647) / 2147483647 < chance ? 1 : 0));
};
export const HABITOS = [
  { id: 'h1', nome: 'Ler antes de dormir', curto: 'Ler', cor: 'purple', icone: 'book', dias: sorteio(5, 0.8), meta: 25 },
  { id: 'h2', nome: 'Beber água', curto: 'Água', cor: 'blue', icone: 'cafe', dias: sorteio(9, 0.8), meta: 28, partes: 4 },
  { id: 'h3', nome: 'Treinar', curto: 'Treinar', cor: 'orange', icone: 'esporte', dias: sorteio(14, 0.45), meta: 12 },
  { id: 'h4', nome: 'Meditar', curto: 'Meditar', cor: 'green', icone: 'leaf', dias: sorteio(21, 0.6), meta: 20 },
  { id: 'h5', nome: 'Ligar para a família', curto: 'Família', cor: 'red', icone: 'heart', dias: sorteio(33, 0.3), meta: 6 },
] as { id: string; nome: string; curto: string; cor: string; icone: NomeIconeArea; dias: number[]; meta: number; partes?: number }[];
export const OBJETIVOS = [
  { id: 'o1', nome: 'Reserva de emergência', cor: 'green', icone: 'globe', item: 'Guardar', un: 'reais', tem: 1200, meta: 1800, passo: 150 },
  { id: 'o2', nome: 'Avançar no TCC', cor: 'purple', icone: 'book', item: 'Páginas', un: 'páginas', tem: 24, meta: 36, passo: 2 },
  { id: 'o3', nome: 'Correr 60 km', cor: 'blue', icone: 'leaf', item: 'Correr', un: 'km', tem: 45, meta: 60, passo: 5 },
] as { id: string; nome: string; cor: string; icone: NomeIconeArea; item: string; un: string; tem: number; meta: number; passo: number }[];
export const DO_MES = 0.84;

export interface Estado {
  feitas: string[];
  /** Quanto do dia foi feito, por hábito (partes). */
  hoje: Record<string, number>;
  somas: Record<string, number>;
}
export type Acao = (tipo: 'tarefa' | 'habito' | 'soma', id: string) => void;
export const Ctx = createContext<{ e: Estado; agir: Acao; fundo: Fundo }>(null!);

const num = (n: number) => n.toLocaleString('pt-BR');
function useTom() {
  const { tema, modo } = useGeg() as unknown as { tema: { cores: { superficie: string } }; modo: 'claro' | 'escuro' };
  const { fundo } = useContext(Ctx);
  return (cor: string) => (fundo === 'cor' ? '#fff' : tonsDaArea(cor, modo, tema.cores.superficie).forte);
}
const tinta = (cor: string) => ({ '--tom': cor }) as CSSProperties;
const Check = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3.6 8.4l2.9 2.9 5.9-6.3" />
  </svg>
);
export const Mais = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M8 3v10M3 8h10" />
  </svg>
);

function Cobra() {
  const { caixa, tracos } = tracosCobrinha('atravessa', 0.3, 20);
  return (
    <svg className="w-cobra" viewBox={`0 0 ${caixa[0]} ${caixa[1]}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {tracos.map((t, i) => (
        <path key={i} d={t.d} />
      ))}
    </svg>
  );
}
function Caixa({ tam, nome, children }: { tam: string; nome: string; children: ReactNode }) {
  const { fundo } = useContext(Ctx);
  return (
    <div className="w" data-tam={tam} data-fundo={fundo} role="group" aria-label={nome}>
      {fundo !== 'neutro' && <Cobra />}
      <div className="w-dentro">{children}</div>
    </div>
  );
}
function useDia() {
  const { e } = useContext(Ctx);
  const abertas = TAREFAS.filter((t) => !e.feitas.includes(t.id));
  return { abertas, feitas: e.feitas.length, total: TAREFAS.length };
}
const Barra = ({ v, marca, cor }: { v: number; marca?: number; cor?: string }) => (
  <span className="w-barra" style={cor ? tinta(cor) : undefined}>
    <i style={{ width: `${Math.min(1, v) * 100}%` }} />
    {marca != null && <b style={{ left: `${marca * 100}%` }} />}
  </span>
);
function Tarefa({ t, grande }: { t: (typeof TAREFAS)[number]; grande?: boolean }) {
  const { agir, e } = useContext(Ctx),
    tom = useTom(),
    ok = e.feitas.includes(t.id);
  return (
    <div className="w-tarefa" data-grande={grande || undefined} data-ok={ok || undefined}>
      <button type="button" className="w-bola" aria-label={`${ok ? 'Reabrir' : 'Concluir'}: ${t.nome}`} onClick={() => agir('tarefa', t.id)}>
        <span>{ok && <Check />}</span>
      </button>
      {!grande && (
        <span className="w-ic" style={tinta(tom(t.cor))}>
          <IconeDeArea nome={t.icone} tamanho={17} estilo="contorno" />
        </span>
      )}
      <span className="w-nome">{t.nome}</span>
      {t.prazo && !ok && <small>{t.prazo}</small>}
    </div>
  );
}
function Anel({ h, tam, rotulo }: { h: (typeof HABITOS)[number]; tam: number; rotulo?: boolean }) {
  const { agir, e } = useContext(Ctx),
    tom = useTom();
  const partes = h.partes ?? 1,
    v = (e.hoje[h.id] ?? 0) / partes,
    r = (tam - 3) / 2,
    c = 2 * Math.PI * r;
  return (
    <button
      type="button"
      className="w-anel"
      aria-pressed={v >= 1}
      aria-label={`${h.nome}, hoje: ${v >= 1 ? 'feito' : partes > 1 ? `${e.hoje[h.id] ?? 0} de ${partes}` : 'não feito'}`}
      style={tinta(tom(h.cor))}
      onClick={() => agir('habito', h.id)}
    >
      <span style={{ width: tam, height: tam }}>
        <svg width={tam} height={tam} aria-hidden="true">
          <circle cx={tam / 2} cy={tam / 2} r={r} />
          {v > 0 && <circle className="w-arco" cx={tam / 2} cy={tam / 2} r={r} strokeDasharray={`${c * v} ${c}`} transform={`rotate(-90 ${tam / 2} ${tam / 2})`} />}
        </svg>
        <IconeDeArea nome={h.icone} tamanho={Math.round(tam * 0.46)} estilo="contorno" />
      </span>
      {rotulo && <small>{h.curto}</small>}
    </button>
  );
}
const Novo = () => (
  <span className="w-novo" role="img" aria-label="Nova tarefa">
    <Mais />
  </span>
);

/* ------------------------------------------------------------------ Hoje */
function HojeLista() {
  const { abertas, feitas, total } = useDia();
  return (
    <Caixa tam="4x3" nome="Hoje, lista">
      <header>
        <h3>Hoje</h3>
        <Barra v={feitas / total} />
        <em>
          {feitas} de {total}
        </em>
        <Novo />
      </header>
      {abertas.length ? abertas.slice(0, 4).map((t) => <Tarefa key={t.id} t={t} />) : <p className="w-fim">Tudo feito por hoje</p>}
      {abertas.length > 4 && <p className="w-resto">Mais {abertas.length - 4}</p>}
    </Caixa>
  );
}
function HojeProxima() {
  const { abertas, feitas, total } = useDia();
  return (
    <Caixa tam="4x2" nome="Hoje, a próxima">
      <header>
        <h3>Agora</h3>
        <span className="w-vao" />
        <em>
          {feitas} de {total}
        </em>
      </header>
      {abertas[0] ? <Tarefa key={abertas[0].id} t={abertas[0]} grande /> : <p className="w-fim">Tudo feito por hoje</p>}
      <footer>
        <Barra v={feitas / total} />
        {abertas[1] && <p>Depois: {abertas[1].nome}</p>}
      </footer>
    </Caixa>
  );
}
function HojeDia() {
  const { abertas, feitas, total } = useDia();
  return (
    <Caixa tam="4x3" nome="Hoje, o dia inteiro">
      <header>
        <h3>Sábado, 26</h3>
        <span className="w-vao" />
        <em>
          {feitas} de {total}
        </em>
        <Novo />
      </header>
      {abertas.length ? abertas.slice(0, 3).map((t) => <Tarefa key={t.id} t={t} />) : <p className="w-fim">Tudo feito por hoje</p>}
      <div className="w-aneis w-aneis--pe">
        {HABITOS.map((h) => (
          <Anel key={h.id} h={h} tam={40} />
        ))}
      </div>
    </Caixa>
  );
}
/* ------------------------------------------------------------------ Hábitos */
function HabAneis() {
  return (
    <Caixa tam="4x1" nome="Hábitos, anéis">
      <div className="w-aneis">
        {HABITOS.map((h) => (
          <Anel key={h.id} h={h} tam={40} rotulo />
        ))}
      </div>
    </Caixa>
  );
}
function HabSemana() {
  const { e, agir } = useContext(Ctx),
    tom = useTom();
  return (
    <Caixa tam="4x2" nome="Hábitos, semana">
      <div className="w-semana">
        <span />
        {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (
          <small key={i} data-hoje={i === 6 || undefined}>
            {d}
          </small>
        ))}
        {HABITOS.slice(0, 4).map((h) => {
          const v = Math.min(1, (e.hoje[h.id] ?? 0) / (h.partes ?? 1));
          return [
            <span key="n" className="w-nome">
              {h.nome}
            </span>,
            ...h.dias.slice(-6).map((d, i) => <i key={i} data-ok={d || undefined} style={tinta(tom(h.cor))} />),
            <button
              key="h"
              type="button"
              aria-pressed={v >= 1}
              aria-label={`${h.nome}, hoje`}
              style={{ ...tinta(tom(h.cor)), '--v': v } as CSSProperties}
              onClick={() => agir('habito', h.id)}
            />,
          ];
        })}
      </div>
    </Caixa>
  );
}
function HabUm() {
  const { e, agir } = useContext(Ctx),
    tom = useTom(),
    h = HABITOS[0]!;
  const ok = (e.hoje[h.id] ?? 0) >= 1,
    mes = h.dias.slice(-25);
  return (
    <Caixa tam="2x2" nome="Um hábito">
      <div className="w-um" style={tinta(tom(h.cor))}>
        <h3>{h.curto}</h3>
        <button type="button" className="w-marcar" aria-pressed={ok} aria-label={`${h.nome}, hoje`} onClick={() => agir('habito', h.id)}>
          <Check />
        </button>
        <p>
          <strong>{mes.reduce((a, b) => a + b, 0) + +ok}</strong> de {h.meta} dias
        </p>
        <div className="w-grade">
          {[...mes, ok ? 1 : 0].map((d, i) => (
            <i key={i} data-ok={d || undefined} data-hoje={i === 25 || undefined} />
          ))}
          {Array.from({ length: 5 }, (_, i) => (
            <i key={`f${i}`} data-vem="" />
          ))}
        </div>
      </div>
    </Caixa>
  );
}
/* ------------------------------------------------------------------ Objetivos */
const useObj = () => {
  const { e } = useContext(Ctx);
  return OBJETIVOS.map((o) => ({ ...o, tem: o.tem + (e.somas[o.id] ?? 0) * o.passo }));
};
function ObjBarras() {
  const os = useObj(),
    tom = useTom();
  return (
    <Caixa tam="4x2" nome="Objetivos, barras">
      <header>
        <h3>Dezembro</h3>
        <span className="w-vao" />
        <em>faltam 5 dias</em>
      </header>
      <div className="w-objs">
        {os.map((o) => (
          <div key={o.id}>
            <span className="w-ic" style={tinta(tom(o.cor))}>
              <IconeDeArea nome={o.icone} tamanho={16} estilo="contorno" />
            </span>
            <span className="w-nome">{o.nome}</span>
            <b>{Math.min(100, Math.round((o.tem / o.meta) * 100))}%</b>
            <Barra v={o.tem / o.meta} marca={DO_MES} cor={tom(o.cor)} />
          </div>
        ))}
      </div>
    </Caixa>
  );
}
function ObjMes() {
  const os = useObj();
  const v = os.reduce((a, o) => a + Math.min(1, o.tem / o.meta), 0) / os.length;
  return (
    <Caixa tam="2x2" nome="Objetivos, o mês">
      <div className="w-mes">
        <h3>Objetivos</h3>
        <strong>
          {Math.round(v * 100)}
          <small>%</small>
        </strong>
        <Barra v={v} marca={DO_MES} />
        <p>{Math.round(DO_MES * 100)}% do mês passou</p>
      </div>
    </Caixa>
  );
}
function ObjRegistrar() {
  const os = useObj(),
    tom = useTom(),
    { agir } = useContext(Ctx);
  return (
    <Caixa tam="4x2" nome="Objetivos, registrar">
      <div className="w-regs">
        {os.map((o) => (
          <div key={o.id} style={tinta(tom(o.cor))}>
            <span className="w-ic">
              <IconeDeArea nome={o.icone} tamanho={18} estilo="contorno" />
            </span>
            <span className="w-nome">
              {o.item}
              <small>
                {num(o.tem)} de {num(o.meta)} {o.un}
              </small>
              <Barra v={o.tem / o.meta} marca={DO_MES} cor={tom(o.cor)} />
            </span>
            <button type="button" aria-label={`${o.item}: mais ${o.passo} ${o.un}`} onClick={() => agir('soma', o.id)}>
              +{o.passo}
            </button>
          </div>
        ))}
      </div>
    </Caixa>
  );
}
/* ------------------------------------------------------------------ Atalho */
function AtBotao() {
  return (
    <Caixa tam="1x1" nome="Atalho, só o botão">
      <span className="w-so" role="img" aria-label="Nova tarefa">
        <Mais />
      </span>
    </Caixa>
  );
}
function AtBarra() {
  return (
    <Caixa tam="4x1" nome="Atalho, barra">
      <div className="w-campo">
        <Glifo tamanho={18} />
        <span>Nova tarefa</span>
        <Novo />
      </div>
    </Caixa>
  );
}
function AtPlacar() {
  const { feitas, total, abertas } = useDia();
  return (
    <Caixa tam="2x1" nome="Atalho, com o placar">
      <div className="w-placar">
        <p>
          <strong>{abertas.length || <Check />}</strong>
          <span>{abertas.length ? 'para hoje' : 'tudo feito'}</span>
        </p>
        <Novo />
        <Barra v={feitas / total} />
      </div>
    </Caixa>
  );
}

export type Tipo = 'hoje' | 'habitos' | 'objetivos' | 'atalho';
export const WIDGETS: { tipo: Tipo; nome: string; sugestao: string; versoes: [string, string, string, () => ReactNode][] }[] = [
  {
    tipo: 'hoje',
    nome: 'Hoje',
    sugestao: 'C',
    versoes: [
      ['A', 'Lista', 'O plano de hoje. Tocar na bolinha conclui.', HojeLista],
      ['B', 'Uma por vez', 'Só a próxima tarefa, bem grande. Concluiu, vem a seguinte.', HojeProxima],
      ['C', 'O dia inteiro', 'As próximas três tarefas e os hábitos do dia embaixo.', HojeDia],
    ],
  },
  {
    tipo: 'habitos',
    nome: 'Hábitos',
    sugestao: 'B',
    versoes: [
      ['A', 'Anéis', 'Os hábitos de hoje numa faixa fina. Tocar marca.', HabAneis],
      ['B', 'Semana', 'Os últimos sete dias de cada hábito. Tocar em hoje marca.', HabSemana],
      ['C', 'Um hábito', 'Um só, com o mês inteiro. Dá para pôr um widget para cada.', HabUm],
    ],
  },
  {
    tipo: 'objetivos',
    nome: 'Objetivos',
    sugestao: 'C',
    versoes: [
      ['A', 'Barras', 'Cada objetivo do mês e onde ele deveria estar hoje.', ObjBarras],
      ['B', 'O mês', 'Um número só, pequeno.', ObjMes],
      ['C', 'Registrar', 'Soma direto da tela inicial, sem abrir o app.', ObjRegistrar],
    ],
  },
  {
    tipo: 'atalho',
    nome: 'Nova tarefa',
    sugestao: 'C',
    versoes: [
      ['A', 'Só o botão', 'Do tamanho de um ícone. Abre o app já escrevendo.', AtBotao],
      ['B', 'Barra', 'Como a barra de busca do celular.', AtBarra],
      ['C', 'Com o placar', 'O botão e quantas faltam hoje.', AtPlacar],
    ],
  },
];
