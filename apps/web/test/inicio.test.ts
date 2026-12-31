import { beforeAll, describe, expect, it } from 'vitest';
import type { Tarefa } from '../src/tela/dados';
import {
  diaEscolhido,
  duracao,
  minhas,
  minutos,
  montarInicio,
  origem,
  paraEscolher,
  pontuar,
  sugerirDias,
  type Item,
} from '../src/tela/inicio/grupos';
import { definirHoje } from '../src/tela/visoes';

// Hoje: quarta, 16/12/2026 (semana de domingo 13 a sábado 19).
beforeAll(() => definirHoje('2026-12-16', 0));

let n = 0;
const T = (titulo: string, extra: Partial<Tarefa> = {}): Tarefa => ({
  id: `t${++n}`,
  titulo,
  area: '',
  prio: null,
  status: 'todo',
  criada: 1,
  ...extra,
});
const nomes = (xs: Item[]) => xs.map((x) => x.t.titulo);

describe('Início: cada tarefa num lugar (DOMAIN §5.9)', () => {
  const d = montarInicio([
    T('Plano', { plano: { dia: 0 }, prio: 1 }),
    T('Plano que vence hoje', { plano: { dia: 0 }, prazo: 0 }),
    T('Vencida no plano', { plano: { dia: 0 }, prazo: -2 }),
    T('Vence hoje', { prazo: 0 }),
    T('Vencida sem dia', { prazo: -11 }),
    T('Vencida adiada', { prazo: -2, plano: { dia: 1 } }),
    T('Vencida na semana', { prazo: -2, plano: { semana: 0 } }),
    T('De ontem', { plano: { dia: -1 } }),
    T('Prazo sábado', { prazo: 3 }),
    T('Solta'),
    T('Feita do plano', { plano: { dia: 0 }, status: 'done', fechada: 0 }),
    T('Feita por fora', { status: 'done', fechada: 0 }),
    T('Feita ontem', { plano: { dia: 0 }, status: 'done', fechada: 1 }),
    T('Pulada', { plano: { dia: 0 }, status: 'cancelled', fechada: 0 }),
  ]);
  it('plano, vence hoje e replanejar', () => {
    expect(nomes(d.plano)).toEqual(['Plano que vence hoje', 'Vencida no plano', 'Plano']);
    expect(nomes(d.vencem)).toEqual(['Vence hoje']);
    expect(nomes(d.replanejar)).toEqual(['Vencida sem dia', 'De ontem']);
  });
  it('à frente: pelo dia planejado ou, sem ele, pelo prazo', () => {
    expect(d.futuro.map((f) => [f.it.t.titulo, f.dia])).toEqual([
      ['Vencida adiada', 1],
      ['Prazo sábado', 3],
    ]);
    expect(nomes(d.semDia)).toEqual(['Vencida na semana']);
  });
  it('concluída agora, antes de o servidor responder, já conta no placar', () => {
    const agora = montarInicio([T('Agora', { status: 'done' })]);
    expect(nomes(agora.feitas)).toEqual(['Agora']);
  });
  it('progresso só conta o plano: 1 feita de 4; a feita por fora aparece em Feitas', () => {
    expect(d.progresso).toEqual({ feitas: 1, total: 4 });
    expect(nomes(d.feitas)).toEqual(['Feita do plano', 'Feita por fora']);
  });
  it('tempo livre: o que está aberto e sem dia', () => {
    expect(nomes(d.sugestoes).sort()).toEqual(['Prazo sábado', 'Solta', 'Vencida na semana']);
  });
});

describe('Início: tarefa que repete', () => {
  const vez = (dia: string) => ({ serie: 's', dia, modelo: 'Aluguel' });
  it('a vez de hoje está no plano, mesmo quando a data é prazo; a atrasada vai para replanejar', () => {
    const d = montarInicio([
      T('Hoje', { prazo: 0, vez: vez('2026-12-16') }),
      T('Atrasada', { prazo: -1, vez: vez('2026-12-15') }),
    ]);
    expect(nomes(d.plano)).toEqual(['Hoje']);
    expect(nomes(d.replanejar)).toEqual(['Atrasada']);
    expect(d.vencem).toEqual([]);
    expect(origem(d.replanejar[0]!.t)).toBe('Venceu ontem, repete');
  });
});

describe('Início: textos e contas', () => {
  it('origem de cada uma em Replanejar', () => {
    expect(origem(T('', { prazo: -11 }))).toBe('Venceu há 11 dias, sem dia planejado');
    expect(origem(T('', { prazo: -1, plano: { dia: -2 } }))).toBe(
      'Venceu ontem, planejada para seg, 14',
    );
    expect(origem(T('', { plano: { dia: -2 } }))).toBe('Planejada para seg, 14, há 2 dias');
    expect(
      origem({
        ...T('', { plano: { dia: -2 } }),
        vez: { serie: 's', dia: '2026-12-14', modelo: '' },
      }),
    ).toBe('Planejada para seg, 14, há 2 dias, repete');
    expect(origem(T('', { plano: { semana: -1 } }))).toBe('Planejada para a semana passada');
  });
  it('pontos: prioridade 1, 45 dias, na semana → 11', () => {
    expect(pontuar(T('', { prio: 1, criada: 45, plano: { semana: 0 } }))).toBe(11);
  });
  it('minutos: sem estimativa 15, rápida 5, 1 dia conta 2 h; subtarefas abertas somam', () => {
    expect(minutos(T(''))).toBe(15);
    expect(minutos(T('', { rapida: true }))).toBe(5);
    expect(minutos(T('', { tempo: { n: 1, un: 'd' } }))).toBe(120);
    expect(
      minutos(
        T('', { filhos: [T('a', { tempo: { n: 1, un: 'h' } }), T('b', { status: 'done' })] }),
      ),
    ).toBe(60);
    expect([duracao(25), duracao(60), duracao(145)]).toEqual(['25 min', '1 h', '2 h 30']);
  });
  it('sugere dias pelo que cabe: hoje com 3 h de plano recebe 1 h; a de 2 h vai para amanhã', () => {
    const h = (x: number) => ({ tempo: { n: x, un: 'h' as const } });
    const d = montarInicio([
      T('Plano', { plano: { dia: 0 }, ...h(3) }),
      T('A', { prazo: -3, ...h(1) }),
      T('B', { prazo: -2, ...h(2) }),
    ]);
    expect([...sugerirDias(d, d.replanejar).values()]).toEqual([0, 1]);
  });
});

describe('Escolher o que fazer hoje (DOMAIN §5.9)', () => {
  const vez = { serie: 's', dia: '2026-12-16' } as unknown as Tarefa['vez'];
  it('E37: mostra todas as que podem entrar no dia, cada uma num grupo só', () => {
    const e = paraEscolher(
      montarInicio([
        T('Remédio', { plano: { dia: 0 }, vez }),
        T('Vence hoje', { prazo: 0 }),
        T('Vencida', { prazo: -2 }),
        T('De ontem', { plano: { dia: -1 } }),
        T('Vez atrasada', { plano: { dia: -1 }, vez }),
        T('Da semana', { plano: { semana: 0 } }),
        ...Array.from({ length: 8 }, (_, i) => T(`Solta ${i}`)),
        T('Mãe', { filhos: [T('Filha')] }),
        T('Prazo sábado', { prazo: 3 }),
        T('Daqui a 5', { plano: { dia: 5 } }),
        T('Amanhã', { plano: { dia: 1 }, prazo: 4 }),
        T('Daqui a 20', { plano: { dia: 20 } }),
        T('Semana que vem', { plano: { semana: 1 } }),
      ]),
    );
    expect(nomes(e.ja)).toEqual(['Remédio']);
    expect(nomes(e.vence)).toEqual(['Vence hoje']);
    expect(nomes(e.atras)).toEqual(['Vencida', 'De ontem']);
    expect(nomes(e.ideias).slice(0, 2)).toEqual(['Da semana', 'Prazo sábado']);
    expect(e.ideias).toHaveLength(12);
    expect(nomes(e.ideias)).toEqual(expect.arrayContaining(['Mãe', 'Filha', 'Solta 7']));
    expect(nomes(e.amanha)).toEqual(['Amanhã']);
    expect(nomes(e.proximos)).toEqual(['Daqui a 5']);
    expect(nomes(e.depois)).toEqual(['Daqui a 20', 'Semana que vem']);
  });
  it('a que repete não conta como dia escolhido; a posta em hoje conta, mesmo feita', () => {
    const escolhido = (...ts: Tarefa[]) => diaEscolhido(montarInicio(ts));
    expect(escolhido(T('Remédio', { plano: { dia: 0 }, vez }), T('Vence hoje', { prazo: 0 }))).toBe(
      false,
    );
    expect(escolhido(T('Plano', { plano: { dia: 0 } }))).toBe(true);
    expect(escolhido(T('Feita', { plano: { dia: 0 }, status: 'done', fechada: 0 }))).toBe(true);
    expect(escolhido(T('Feita por fora', { status: 'done', fechada: 0 }))).toBe(false);
  });
});

describe('Pra mim (DOMAIN §5.14)', () => {
  it('as abertas marcadas, as de dentro de uma marcada e só a vez que já chegou', () => {
    const vez = (dia: string) => ({ vez: { serie: 's', dia, modelo: 'Regar' }, lazer: true });
    const ts = [
      T('Marcada com dia', { lazer: true, plano: { dia: 3 } }),
      T('Comum'),
      T('Feita', { lazer: true, status: 'done', fechada: 0 }),
      T('Mãe', { lazer: true, filhos: [T('Filha'), T('Filha feita', { status: 'done' })] }),
      T('Vez de hoje', { ...vez('2026-12-16'), plano: { dia: 0 } }),
      T('Vez de amanhã', { ...vez('2026-12-17'), plano: { dia: 1 } }),
    ];
    expect(minhas(ts).map((t) => t.titulo)).toEqual(['Marcada com dia', 'Filha', 'Vez de hoje']);
  });
});
