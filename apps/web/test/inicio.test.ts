import { beforeAll, describe, expect, it } from 'vitest';
import type { Tarefa } from '../src/tela/dados';
import { montarHoje, montarSemana, pontuar } from '../src/tela/inicio/grupos';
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

describe('Hoje: grupos sem duplicação (PROPOSTA §3.1)', () => {
  const rocha = T('Rocha', { prazo: 0, plano: { dia: 0 } });
  const resenha = T('Resenha', { prazo: 0 });
  const pr = T('Revisar PR', { plano: { dia: 0 } });
  const reserva = T('Reserva', { plano: { dia: 0 }, status: 'done', fechada: 0 });
  const atrasada = T('Atrasada', { prazo: -2, plano: { dia: 0 } });
  const amanha = T('Amanhã', { prazo: 1 });
  const ontem = T('Plano de ontem', { plano: { dia: -1 } });
  const solta = T('Solta', { prio: 1, criada: 45, plano: { semana: 0 } });
  const h = montarHoje([rocha, resenha, pr, reserva, atrasada, amanha, ontem, solta]);
  const ids = (g: string) => h.grupos.find((x) => x.id === g)!.itens.map((i) => i.t.titulo);

  it('cada tarefa aparece uma vez, no primeiro grupo que casar', () => {
    expect(ids('atrasadas')).toEqual(['Atrasada']);
    expect(ids('prazoHoje')).toEqual(['Rocha', 'Resenha']);
    expect(ids('planoHoje')).toEqual(['Revisar PR', 'Reserva']);
    expect(ids('proximos')).toEqual(['Amanhã']);
    expect(h.anteriores.map((i) => i.t.titulo)).toEqual(['Plano de ontem']);
    expect(h.sugestoes.map((i) => i.t.titulo)).toEqual(['Solta']);
  });

  it('vence em breve: por data, não por prioridade', () => {
    const x = montarHoje([
      T('Em 6 dias', { prazo: 6, prio: 0 }),
      T('Em 2 dias', { prazo: 2, prio: 3 }),
    ]);
    expect(x.grupos[3]!.itens.map((i) => i.t.titulo)).toEqual(['Em 2 dias', 'Em 6 dias']);
  });

  it('placar: prazo hoje ∪ planejadas hoje, cada uma uma vez (a atrasada planejada hoje conta)', () => {
    // Contadas: Rocha, Resenha, PR, Reserva (feita) e a Atrasada planejada hoje.
    expect(h.placar).toEqual({ feitas: 1, total: 5, extras: 0 });
  });

  it('concluída hoje fora das contadas vira extra', () => {
    const x = montarHoje([pr, T('Sugestão feita', { status: 'done', fechada: 0 })]);
    expect(x.placar).toEqual({ feitas: 0, total: 1, extras: 1 });
  });
});

describe('Hoje: questões em aberto como interruptores (PROPOSTA §8)', () => {
  const pr = T('Revisar PR', { plano: { dia: 0 } });
  const atrasada = T('Atrasada sem plano', { prazo: -3 });
  it('questão 4: a atrasada não planejada fica fora do placar por padrão e entra com atrasadasContam', () => {
    expect(montarHoje([pr, atrasada]).placar).toEqual({ feitas: 0, total: 1, extras: 0 });
    expect(montarHoje([pr, atrasada], { atrasadasContam: true }).placar).toEqual({
      feitas: 0,
      total: 2,
      extras: 0,
    });
  });
  it('questão 5: foco da semana com peso 4 → 3×2 + 3 + 4 = 13', () => {
    const t = T('Atualizar portfólio', { prio: 1, criada: 45, plano: { semana: 0 } });
    expect(pontuar(t, 4).pontos).toBe(13);
    expect(pontuar(t, 4).motivo).toBe('separada para a semana · parada há 6 semanas');
  });
});

describe('Hoje: pontos das sugestões (PROPOSTA §3.3, prioridade 0–4)', () => {
  it('prioridade 1, criada há 45 dias, no foco da semana, sem prazo → 3×2 + 3 + 2 = 11', () => {
    const p = pontuar(T('Atualizar portfólio', { prio: 1, criada: 45, plano: { semana: 0 } }));
    expect(p.pontos).toBe(11);
    expect(p.motivo).toBe('parada há 6 semanas · separada para a semana');
  });
  it('sem nada a dizer, o motivo fica vazio', () => {
    expect(pontuar(T('x', { prio: 1 })).motivo).toBe('');
  });
  it('prazo em 4 dias soma (14 − 4) / 2 = 5, mais a idade (1/14)', () => {
    expect(pontuar(T('x', { prazo: 4 })).pontos).toBe(5.1);
  });
});

describe('Semana (PROPOSTA §4)', () => {
  const ts = [
    T('Foco', { plano: { semana: 0 } }),
    T('Sexta', { plano: { dia: 2 } }),
    T('Feita seg', { plano: { dia: -2 }, status: 'done', fechada: 2 }),
    T('Prazo sáb', { prazo: 3 }),
    T('Atrasada', { prazo: -5 }),
    T('Próxima semana', { plano: { semana: 1 } }),
  ];
  const s = montarSemana(ts, 3, 0);
  it('sete dias de domingo a sábado, relativos a hoje (quarta)', () => {
    expect(s.dias.map((d) => d.rel)).toEqual([-3, -2, -1, 0, 1, 2, 3]);
    expect(s.dias[5]!.planejadas.map((i) => i.t.titulo)).toEqual(['Sexta']);
  });
  it('foco, prazos (com atrasados) e placar das planejadas', () => {
    expect(s.foco.map((i) => i.t.titulo)).toEqual(['Foco']);
    expect(s.prazos.map((i) => i.t.titulo)).toEqual(['Atrasada', 'Prazo sáb']);
    expect(s.placar).toEqual({ feitas: 1, total: 3 });
  });
  it('ideal até, prazos das duas semanas seguintes e demoradas sem dia', () => {
    const x = montarSemana(
      [
        T('Ideal sex', { alvo: 2 }),
        T('Ideal e prazo sex', { alvo: 2, prazo: 2 }),
        T('Prazo em 10 dias', { prazo: 10 }), // sábado (+3) + 14 = até +17
        T('Prazo em 18 dias', { prazo: 18 }),
        T('Longa', { tempo: { n: 3, un: 'h' } }),
        T('90 min', { tempo: { n: 90, un: 'min' } }),
        T('Longa com dia', { tempo: { n: 1, un: 'd' }, plano: { dia: 1 } }),
      ],
      3,
      0,
    );
    expect(x.dias[5]!.ideais.map((i) => i.t.titulo)).toEqual(['Ideal sex']);
    expect(x.depois.map((i) => i.t.titulo)).toEqual(['Prazo em 10 dias']);
    expect(x.demoradas.map((i) => i.t.titulo)).toEqual(['Longa']);
  });
  it('próxima semana: só o que foi planejado para ela', () => {
    expect(montarSemana(ts, 3, 0, 1).foco.map((i) => i.t.titulo)).toEqual(['Próxima semana']);
  });
});
