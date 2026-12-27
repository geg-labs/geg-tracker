/**
 * Sincronização otimista: a tela muda o estado na hora; aqui as mudanças viram chamadas, uma rodada de
 * cada vez, sempre comparando com a última versão que o servidor confirmou. Depois de cada rodada a lista
 * é recarregada (o servidor recalcula a mãe e as datas), e em erro a tela volta ao que está no servidor.
 */
import type { Tarefa } from '../tela/dados';
import type { Hoje } from './adaptar';
import { tarefasDe } from './adaptar';
import { api } from './api';
import { diferencas, type Operacao } from './diferencas';

export interface Ganchos {
  /** Lista vinda do servidor depois de uma rodada; a tela só aplica se não mudou nada desde então. */
  recarregada: (ts: Tarefa[], base: Tarefa[]) => void;
  /** Uma chamada falhou: a tela volta ao servidor e avisa. */
  falhou: (ts: Tarefa[]) => void;
}

type Executar = (op: Operacao) => Promise<unknown>;

export const executarNaApi: Executar = (op) => {
  switch (op.tipo) {
    case 'criar':
      return api.criar(op.corpo);
    case 'restaurar':
      return api.restaurar(op.id);
    case 'notas':
      return api.notas(op.id, op.notas);
    case 'mudar':
      return op.ids.length === 1 ? api.mudar(op.ids[0]!, op.patch) : api.lote(op.ids, op.patch);
    case 'excluir':
      return op.ids.length === 1 ? api.excluir(op.ids[0]!) : api.lote(op.ids, { delete: true });
    case 'vezes':
      return api.vezes(op.itens);
  }
};

export class Sincronizador {
  private base: Tarefa[];
  private alvo: Tarefa[] | null = null;
  private rodando = false;
  private lida = Date.now();
  private readonly excluidas = new Set<string>();

  constructor(
    private hoje: Hoje,
    inicial: Tarefa[],
    private readonly g: Ganchos,
    private readonly executar: Executar = executarNaApi,
    private readonly carregar: () => Promise<Tarefa[]> = async () =>
      tarefasDe(this.hoje, await api.tarefas()),
  ) {
    this.base = inicial;
  }

  /** A tela mudou: agenda uma rodada. */
  mudou(ts: Tarefa[]) {
    if (ts === this.base) return;
    this.alvo = ts;
    if (!this.rodando) void this.rodada();
  }

  /** Lista trocada pelo servidor (recarga): passa a ser a base, sem gerar chamadas. */
  definirBase(ts: Tarefa[]) {
    this.base = ts;
  }

  /** De volta ao app: traz o que mudou em outro aparelho ou num widget, se nada mudou aqui enquanto isso. */
  async atualizar(aPartirDe = 60_000): Promise<void> {
    if (this.rodando || Date.now() - this.lida < aPartirDe) return;
    const base = this.base;
    const doServidor = await this.carregar().catch(() => null);
    if (!doServidor || this.rodando || this.base !== base) return;
    this.lida = Date.now();
    this.base = doServidor;
    this.g.recarregada(doServidor, base);
  }

  get ocupado() {
    return this.rodando;
  }

  private async rodada(): Promise<void> {
    this.rodando = true;
    try {
      while (this.alvo && this.alvo !== this.base) {
        const alvo = this.alvo;
        this.alvo = null;
        for (const op of diferencas(this.hoje, this.base, alvo, this.excluidas)) {
          await this.executar(op);
          if (op.tipo === 'excluir') op.ids.forEach((id) => this.excluidas.add(id));
          if (op.tipo === 'restaurar') this.excluidas.delete(op.id);
        }
        this.base = alvo;
        if (!this.alvo) {
          const doServidor = await this.carregar();
          if (!this.alvo) {
            this.lida = Date.now();
            this.base = doServidor;
            this.g.recarregada(doServidor, alvo);
          }
        }
      }
    } catch {
      this.alvo = null;
      const doServidor = await this.carregar().catch(() => this.base);
      this.base = doServidor;
      this.g.falhou(doServidor);
    } finally {
      this.rodando = false;
    }
  }
}
