/**
 * Hábitos, objetivos e revisão salvos na conta. A tela muda na hora; as linhas que mudaram entram numa fila (a última
 * versão de cada uma vale) e seguem juntas um instante depois. Sem rede, a fila espera e tenta de novo; se o servidor
 * recusar, a tela volta ao que está salvo.
 */
import { addDays } from '@geg/domain';
import type { PlanDto, TaskList } from '@geg/schemas';
import type { Prioridade, Tarefa } from '../tela/dados';
import type { Dados } from '../tela/mes/habitos';
import { definirFonte } from '../tela/mes/historico';
import { porPrio } from '../tela/mes/dados';
import { tarefasDe, type Hoje } from './adaptar';
import { api, ErroApi } from './api';
import { fonteDe, mudancas, semLinhas, ver, type Ctx, type Linhas, type Visao } from './plano';

export interface Ligacao {
  tarefas: () => Tarefa[];
  setTarefas: (f: (ts: Tarefa[]) => Tarefa[]) => void;
  /** As tarefas ainda estão indo: um item não pode chegar antes da tarefa dele. */ ocupado: () => boolean;
  mudou: () => void;
  avisar: (txt: string) => void;
}
interface Rede {
  ler: () => Promise<PlanDto>;
  gravar: (l: Linhas) => Promise<void>;
}
type Tabela = keyof Linhas;
/** Quem é citado vai antes de quem cita. */
const ORDEM: Tabela[] = [
  'trackers',
  'goals',
  'targets',
  'items',
  'steps',
  'entries',
  'reviews',
  'leisure',
];
const LOTE = 40;
const ESPERA = 400;
const DE_NOVO = 8000;
const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** A fila em lotes: anuais antes dos mensais, e estes na ordem em que nasceram. */
export function lotes(l: Linhas, tamanho = LOTE): Linhas[] {
  const goals = [...l.goals].sort(
    (a, b) =>
      Number(b.periodType === 'year') - Number(a.periodType === 'year') ||
      a.createdAt - b.createdAt ||
      (a.periodKey < b.periodKey ? -1 : 1),
  );
  const tudo = ORDEM.flatMap((t) =>
    (t === 'goals' ? goals : l[t]).map((linha) => [t, linha] as const),
  );
  const r: Linhas[] = [];
  for (let k = 0; k < tudo.length; k += tamanho) {
    const x = semLinhas();
    for (const [t, linha] of tudo.slice(k, k + tamanho)) (x[t] as unknown[]).push(linha);
    r.push(x);
  }
  return r;
}

/** Tudo o que fechou há mais de 30 dias (`GET /tasks` só traz os últimos 30), de ano em ano, até quatro anos. */
export async function lerAntigas(
  hoje: Hoje,
  ler: (de: string, ate: string) => Promise<TaskList> = api.historico,
): Promise<Tarefa[]> {
  const listas: TaskList[] = [];
  let ate = addDays(hoje.dia, -31);
  for (let k = 0; k < 4; k++) {
    const l = await ler(addDays(ate, -365), ate);
    if (!l.tasks.length) break;
    listas.push(l);
    ate = addDays(ate, -366);
  }
  const vistas = new Set<string>();
  return listas
    .flatMap((l) => tarefasDe(hoje, l))
    .filter((t) => !vistas.has(t.id) && vistas.add(t.id));
}

export class Conta {
  private antigas: Tarefa[] = [];
  private fila = new Map<string, [Tabela, unknown]>();
  private relogio: ReturnType<typeof setTimeout> | null = null;
  private enviando = false;
  private guardada: { dto: PlanDto; tarefas: Tarefa[]; v: Visao } | null = null;
  /** A ordem em que a tela deixou cada lista: mudar a prioridade não faz a linha pular. */
  private ordem: Partial<Record<'objs' | 'jan' | 'anos', string[]>> = {};
  private lida = Date.now();

  constructor(
    private dto: PlanDto,
    private readonly ctx: () => Ctx,
    private readonly l: Ligacao,
    private readonly rede: Rede = { ler: api.plano, gravar: api.gravarPlano },
  ) {}

  get ocupado() {
    return this.enviando || this.fila.size > 0;
  }

  visao(): Visao {
    const tarefas = this.l.tarefas();
    const g = this.guardada;
    if (g && g.dto === this.dto && g.tarefas === tarefas) return g.v;
    const ctx = this.ctx();
    const ids = new Set(tarefas.map((t) => t.id));
    const todas = [...tarefas, ...this.antigas.filter((t) => !ids.has(t.id))];
    definirFonte(fonteDe(this.dto, todas, ctx));
    const v = ver(this.dto, todas, ctx);
    const naOrdem = <T extends { id: string; prio?: Prioridade }>(
      xs: T[],
      k: 'objs' | 'jan' | 'anos',
    ) => {
      const pos = new Map((this.ordem[k] ?? []).map((id, n) => [id, n]));
      return porPrio(xs).sort((a, b) => (pos.get(a.id) ?? 1e6) - (pos.get(b.id) ?? 1e6));
    };
    v.objs = naOrdem(v.objs, 'objs');
    v.jan = naOrdem(v.jan, 'jan');
    v.anos = [naOrdem(v.anos[0], 'anos'), naOrdem(v.anos[1], 'anos')];
    this.guardada = { dto: this.dto, tarefas, v };
    return v;
  }

  private mudar(f: (v: Visao) => Parameters<typeof mudancas>[3]) {
    const antes = this.visao();
    const m = f(antes);
    if (m.objs) this.ordem.objs = m.objs.map((o) => o.id);
    if (m.jan) this.ordem.jan = m.jan.map((o) => o.id);
    if (m.anos) this.ordem.anos = m.anos.flat().map((o) => o.id);
    const tarefas = this.l.tarefas();
    const r = mudancas({ dto: this.dto, tarefas, antigas: this.antigas }, this.ctx(), antes, m);
    this.dto = r.dto;
    this.guardada = null;
    if (r.tarefas !== tarefas) this.l.setTarefas(() => r.tarefas);
    for (const t of ORDEM)
      for (const linha of r.linhas[t]) this.fila.set(`${t}/${linha.id}`, [t, linha]);
    if (this.fila.size) this.agendar(ESPERA);
    this.l.mudou();
  }

  dados(): Dados {
    const v = this.visao();
    type Lista = 'objs' | 'jan' | 'soltos' | 'anos' | 'esqueletos' | 'gostos';
    const troca =
      <K extends Lista>(k: K) =>
      (f: Visao[K] | ((x: Visao[K]) => Visao[K])) =>
        this.mudar((x) => ({ [k]: typeof f === 'function' ? f(x[k]) : f }));
    const por =
      <K extends keyof Visao>(k: K) =>
      (x: Visao[K]) =>
        this.mudar(() => ({ [k]: x }));
    return {
      ...v,
      setObjs: troca('objs'),
      setJan: troca('jan'),
      setSoltos: troca('soltos'),
      setAnos: troca('anos'),
      setEsqueletos: troca('esqueletos'),
      setGostos: troca('gostos'),
      setPlano: por('plano'),
      setPlanoJan: por('planoJan'),
      setNotas: por('notas'),
      setFora: por('fora'),
      setDecidido: por('decidido'),
      tirar: (i, como) => this.mudar(() => ({ tirar: [i, como] })),
      voltar: (i) => this.mudar(() => ({ tirar: [i, 'voltar'] })),
    };
  }

  private agendar(ms: number) {
    if (this.relogio) clearTimeout(this.relogio);
    this.relogio = setTimeout(() => void this.enviar(), ms);
  }

  /** Manda o que estiver na fila. */
  async enviar(): Promise<void> {
    if (this.relogio) clearTimeout(this.relogio);
    this.relogio = null;
    if (this.enviando || !this.fila.size) return;
    this.enviando = true;
    let indo = new Map<string, [Tabela, unknown]>();
    try {
      while (this.fila.size) {
        while (this.l.ocupado()) await dormir(150);
        indo = this.fila;
        this.fila = new Map();
        const linhas = semLinhas();
        for (const [t, linha] of indo.values()) (linhas[t] as unknown[]).push(linha);
        for (const x of lotes(linhas)) await this.rede.gravar(x);
        indo = new Map();
      }
    } catch (e) {
      if (e instanceof ErroApi && e.status !== 401 && e.status < 500) {
        this.fila = new Map();
        const salvo = await this.rede.ler().catch(() => null);
        if (salvo) this.trocar(salvo);
        this.l.avisar('Não deu para salvar · a tela voltou ao que está salvo; tente de novo');
      } else {
        // Gravar de novo a mesma linha não muda nada, então a leva inteira pode ir outra vez.
        this.fila = new Map([...indo, ...this.fila]);
        this.l.avisar('Sem conexão para salvar · suas mudanças seguem quando ela voltar');
        this.agendar(DE_NOVO);
      }
    } finally {
      this.enviando = false;
    }
  }

  /** O histórico chega depois da tela: os meses fechados se completam. */
  comAntigas(ts: Tarefa[]) {
    this.antigas = ts;
    this.guardada = null;
    this.l.mudou();
  }

  private trocar(dto: PlanDto) {
    this.dto = dto;
    this.lida = Date.now();
    this.guardada = null;
    this.l.mudou();
  }
  /** De volta ao app depois de um tempo: traz o que mudou em outro aparelho. */
  async atualizar(aPartirDe = 60_000) {
    for (let k = 0; k < 40 && this.l.ocupado(); k++) await dormir(150);
    if (this.ocupado || Date.now() - this.lida < aPartirDe) return;
    const base = this.dto;
    const dto = await this.rede.ler().catch(() => null);
    if (dto && !this.ocupado && this.dto === base) this.trocar(dto);
  }
  parar() {
    if (this.relogio) clearTimeout(this.relogio);
  }
}
