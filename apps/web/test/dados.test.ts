import { DEFAULT_PREFERENCES, PreferencesPatch, type TaskDto, type TaskList } from '@geg/schemas';
import { describe, expect, it } from 'vitest';
import { criacaoDe, patchDe, tarefasDe, type Hoje } from '../src/dados/adaptar';
import { diferencas } from '../src/dados/diferencas';
import { configDe, patchPreferencias, principaisDe } from '../src/dados/preferencias';
import { Sincronizador } from '../src/dados/sincronizar';
import { progDe, type Tarefa } from '../src/tela/dados';
import { mover } from '../src/tela/lote';
import { CONFIG_INICIAL, SEM_FILTRO, montar } from '../src/tela/visoes';

// 2026-12-16 é uma quarta-feira; semana começando no domingo → 2026-12-13.
const H: Hoje = { dia: '2026-12-16', weekStart: 0 };
const id = (n: number) => `0190f000-0000-7000-8000-${String(n).padStart(12, '0')}`;

function dto(n: number, extra: Partial<TaskDto> = {}): TaskDto {
  return {
    id: id(n),
    parentTaskId: null,
    categoryId: null,
    title: `T${n}`,
    priority: null,
    estimate: null,
    sortOrder: null,
    isQuick: false,
    kind: 'binary',
    status: 'todo',
    createdDay: '2026-12-10',
    completedAt: null,
    completedDay: null,
    cancelledAt: null,
    cancelledDay: null,
    plannedDate: null,
    plannedWeek: null,
    targetDate: null,
    deadline: null,
    recurrence: null,
    reminder: null,
    leisure: false,
    archivedAt: null,
    createdAt: n,
    updatedAt: n,
    ...extra,
  };
}

describe('adaptar', () => {
  const lista: TaskList = {
    tasks: [
      dto(1, {
        deadline: '2026-12-14',
        plannedWeek: '2026-12-20',
        estimate: { value: 2, unit: 'hour' },
        priority: 1,
      }),
      dto(2, { parentTaskId: id(1), status: 'done', completedDay: '2026-12-15' }),
      dto(3, { parentTaskId: id(1), plannedDate: '2026-12-17' }),
      dto(4, { targetDate: '2026-12-31', isQuick: true }),
    ],
    notes: [
      { id: id(11), taskId: id(1), type: 'question', body: 'b', sortOrder: 1 },
      { id: id(10), taskId: id(1), type: 'reminder', body: 'a', sortOrder: 0 },
    ],
  };
  const ts = tarefasDe(H, lista);

  it('monta a árvore: mais novas primeiro, subtarefas na ordem de criação', () => {
    expect(ts.map((t) => t.id)).toEqual([id(4), id(1)]);
    expect(ts[1]!.filhos!.map((t) => t.id)).toEqual([id(2), id(3)]);
  });

  it('converte datas para dias relativos a hoje', () => {
    const [t4, t1] = ts as [Tarefa, Tarefa];
    expect(t1.prazo).toBe(-2); // atrasada 2 dias
    expect(t1.criada).toBe(6);
    expect(t1.plano).toEqual({ semana: 1 }); // semana que vem
    expect(t1.filhos![0]!.fechada).toBe(1); // concluída ontem
    expect(t1.filhos![1]!.plano).toEqual({ dia: 1 }); // amanhã
    expect(t4.alvo).toBe(15);
    expect(t4.rapida).toBe(true);
    expect(t1.tempo).toEqual({ n: 2, un: 'h' });
    expect(t1.notas!.map((n) => [n.tipo, n.texto])).toEqual([
      ['lembrete', 'a'],
      ['duvida', 'b'],
    ]);
  });

  it('ida e volta: criar a partir da tela devolve as mesmas datas absolutas', () => {
    const c = criacaoDe(H, ts[1]!, null);
    expect(c.deadline).toBe('2026-12-14');
    expect(c.plan).toEqual({ type: 'week', day: '2026-12-20' });
    expect(c.estimate).toEqual({ value: 2, unit: 'hour' });
    expect(c.notes!.map((n) => n.type)).toEqual(['reminder', 'question']);
    const sub = criacaoDe(H, ts[1]!.filhos![1]!, id(1));
    expect(sub).toMatchObject({
      parentTaskId: id(1),
      categoryId: null,
      plan: { type: 'day', day: '2026-12-17' },
    });
  });

  it('patch: só o que mudou; status de mãe e área de subtarefa ficam com o servidor', () => {
    const mae = ts[1]!;
    expect(patchDe(H, mae, { ...mae, prazo: 0, status: 'done' }, null, null)).toEqual({
      deadline: '2026-12-16',
    });
    const sub = mae.filhos![1]!;
    expect(patchDe(H, sub, { ...sub, area: 'x', status: 'doing' }, id(1), id(1))).toEqual({
      status: 'doing',
    });
    expect(patchDe(H, sub, { ...sub, plano: undefined }, id(1), id(1))).toEqual({
      plan: { type: 'clear' },
    });
  });
});

describe('diferencas', () => {
  const t = (n: number, extra: Partial<Tarefa> = {}): Tarefa => ({
    id: id(n),
    titulo: `T${n}`,
    area: '',
    prio: null,
    status: 'todo',
    ...extra,
  });
  const antes = [t(1, { filhos: [t(2), t(3)] }), t(4)];

  it('mesma mudança em várias tarefas vira um lote', () => {
    const depois = [t(1, { filhos: [t(2, { status: 'done' }), t(3, { status: 'done' })] }), t(4)];
    expect(diferencas(H, antes, depois, new Set())).toEqual([
      { tipo: 'mudar', ids: [id(2), id(3)], patch: { status: 'done' } },
    ]);
  });

  it('excluir a mãe leva as subtarefas; desfazer é restaurar', () => {
    const depois = [t(4)];
    expect(diferencas(H, antes, depois, new Set())).toEqual([{ tipo: 'excluir', ids: [id(1)] }]);
    expect(diferencas(H, depois, antes, new Set([id(1)]))).toEqual([
      { tipo: 'restaurar', id: id(1) },
    ]);
  });

  it('vários níveis: a neta tem a sua mãe, volta com a raiz e se move com a árvore', () => {
    const funda = [t(1, { filhos: [t(2, { filhos: [t(3)] })] }), t(4)];
    expect(diferencas(H, funda, [t(4)], new Set())).toEqual([{ tipo: 'excluir', ids: [id(1)] }]);
    expect(diferencas(H, [t(4)], funda, new Set([id(1)]))).toEqual([
      { tipo: 'restaurar', id: id(1) },
    ]);
    const { ts, movidas } = mover(funda, [id(2)], id(4));
    expect(movidas).toBe(1);
    expect(ts[1]!.filhos![0]!.filhos![0]!.id).toBe(id(3));
    // Entra no fim da nova mãe.
    const sortOrder = ts[1]!.filhos![0]!.ordem;
    expect(diferencas(H, funda, ts, new Set())).toEqual([
      { tipo: 'mudar', ids: [id(2)], patch: { parentTaskId: id(4), sortOrder } },
    ]);
  });

  it('mover: não entra em si mesma nem numa descendente; a de dentro segue a de fora', () => {
    const funda = [t(1, { filhos: [t(2, { filhos: [t(3)] })] }), t(4)];
    expect(mover(funda, [id(1)], id(3))).toMatchObject({ movidas: 0, puladas: 1 });
    expect(mover(funda, [id(2), id(3)], null)).toMatchObject({ movidas: 1, puladas: 0 });
  });

  it('progresso conta as folhas; o filtro traz as mães de cima como contexto', () => {
    const ts = [
      t(1, {
        filhos: [t(2, { status: 'done' }), t(3, { filhos: [t(5, { status: 'done' }), t(6)] })],
      }),
    ];
    expect(progDe(ts[0]!)).toEqual({ feitas: 2, total: 3 });
    const { blocos, total } = montar(ts, {
      visao: 'todas',
      filtros: { ...SEM_FILTRO, busca: 'T6' },
      ordem: 'prioridade',
      modo: 'arvore',
      cfg: CONFIG_INICIAL,
      recentes: new Set(),
    });
    expect(total).toBe(1);
    expect(blocos[0]!.linhas[0]!.filhos![0]!.filhos![0]!.t.id).toBe(id(6));
  });

  it('nova subtarefa é criada com a mãe; título não vai em lote', () => {
    const depois = [t(1, { filhos: [t(2), t(3), t(5)] }), t(4, { titulo: 'x' })];
    const ops = diferencas(H, antes, depois, new Set());
    expect(ops).toContainEqual(
      expect.objectContaining({
        tipo: 'criar',
        corpo: expect.objectContaining({ id: id(5), parentTaskId: id(1) }),
      }),
    );
    expect(ops).toContainEqual({ tipo: 'mudar', ids: [id(4)], patch: { title: 'x' } });
  });
});

describe('recorrência na sincronização', () => {
  const regra = {
    mode: 'calendar',
    freq: 'month',
    interval: 1,
    monthDay: 5,
    dateRole: 'deadline',
    start: '2026-10-05',
    until: null,
  } as const;
  const serie = (extra: Partial<Tarefa> = {}): Tarefa => ({
    id: id(7),
    titulo: 'Pagar aluguel {Mês}',
    area: '',
    prio: 0,
    status: 'todo',
    repete: regra,
    registros: [{ day: '2026-10-05', status: 'done', completedDay: '2026-10-04' }],
    ...extra,
  });

  it('a lista da API vira a série com a regra e os registros', () => {
    const ts = tarefasDe(H, {
      tasks: [dto(7, { title: 'Pagar aluguel {Mês}', recurrence: regra })],
      notes: [],
      occurrences: [
        { taskId: id(7), day: '2026-11-05', status: 'skipped', completedDay: null },
        { taskId: id(7), day: '2026-10-05', status: 'done', completedDay: '2026-10-04' },
      ],
    });
    expect(ts[0]!.repete).toEqual(regra);
    expect(ts[0]!.registros!.map((r) => r.day)).toEqual(['2026-10-05', '2026-11-05']);
  });

  it('concluir, pular e desfazer vezes viram um lote de registros, depois da regra', () => {
    const depois = serie({
      repete: { ...regra, until: '2026-12-16' },
      registros: [
        { day: '2026-11-05', status: 'skipped', completedDay: null },
        { day: '2026-12-05', status: 'done', completedDay: '2026-12-06' },
      ],
    });
    expect(diferencas(H, [serie()], [depois], new Set())).toEqual([
      { tipo: 'mudar', ids: [id(7)], patch: { recurrence: { ...regra, until: '2026-12-16' } } },
      {
        tipo: 'vezes',
        itens: [
          { taskId: id(7), day: '2026-11-05', status: 'skipped' },
          { taskId: id(7), day: '2026-12-05', status: 'done', completedDay: '2026-12-06' },
          { taskId: id(7), day: '2026-10-05', status: null },
        ],
      },
    ]);
  });

  it('tirar a regra manda recurrence null com a data, sem apagar registros', () => {
    const comum: Tarefa = { ...serie(), repete: undefined, registros: undefined, prazo: -11 };
    expect(diferencas(H, [serie()], [comum], new Set())).toEqual([
      { tipo: 'mudar', ids: [id(7)], patch: { deadline: '2026-12-05', recurrence: null } },
    ]);
  });
});

describe('preferencias', () => {
  const base = configDe(DEFAULT_PREFERENCES);
  const p0 = principaisDe(DEFAULT_PREFERENCES);

  it('padrões da API viram os padrões aprovados da tela', () => {
    expect(base.tema).toBe('escuro');
    expect(base.prefs).toMatchObject({
      prio: 'numero',
      status: 'compacto',
      barra: 'fina',
      anim: 'origem',
    });
    expect([...base.cols]).toEqual(['progresso']);
    expect(patchPreferencias(base, base, p0, p0)).toEqual({});
  });

  // Cada valor de cada preferência fechada vai e volta igual: o mapa cobre o schema inteiro.
  const enums = Object.entries(PreferencesPatch.shape).flatMap(([k, s]) => {
    const inner = s.unwrap() as { options?: readonly string[] };
    return inner.options ? inner.options.map((v) => [k, v] as const) : [];
  });
  it.each(enums)('%s = %s', (k, v) => {
    const outra = configDe({ ...DEFAULT_PREFERENCES, [k]: v });
    const patch = patchPreferencias(base, outra);
    expect(patch).toEqual(
      v === DEFAULT_PREFERENCES[k as keyof typeof DEFAULT_PREFERENCES] ? {} : { [k]: v },
    );
  });

  it('colunas, booleanos e Principais', () => {
    const outra = configDe({
      ...DEFAULT_PREFERENCES,
      visibleColumns: ['plan', 'area'],
      subtaskAtEnd: true,
    });
    expect(patchPreferencias(base, outra, p0, { ...p0, dias: 3 })).toEqual({
      visibleColumns: ['area', 'plan'],
      subtaskAtEnd: true,
      mainDeadlineDays: 3,
    });
  });
});

describe('Sincronizador', () => {
  const t = (n: number, extra: Partial<Tarefa> = {}): Tarefa => ({
    id: id(n),
    titulo: `T${n}`,
    area: '',
    prio: null,
    status: 'todo',
    ...extra,
  });
  const esperar = () => new Promise((r) => setTimeout(r, 0));

  it('manda as mudanças em ordem e entrega a lista recarregada', async () => {
    const feitas: string[] = [];
    const servidor = [t(1, { status: 'done' })];
    let recarregada: Tarefa[] | null = null;
    const s = new Sincronizador(
      H,
      [t(1)],
      { recarregada: (ts) => (recarregada = ts), falhou: () => {} },
      async (op) => feitas.push(op.tipo),
      async () => servidor,
    );
    s.mudou([t(1, { status: 'done' })]);
    await esperar();
    await esperar();
    expect(feitas).toEqual(['mudar']);
    expect(recarregada).toBe(servidor);
    expect(s.ocupado).toBe(false);
  });

  it('de volta ao app, traz o que mudou fora; o que a pessoa mudou aqui tem preferência', async () => {
    const inicial = [t(1)];
    const servidor = [t(1, { status: 'done' })];
    const chegadas: Tarefa[][] = [];
    const s = new Sincronizador(
      H,
      inicial,
      { recarregada: (ts) => chegadas.push(ts), falhou: () => {} },
      async () => {},
      async () => servidor,
    );
    await s.atualizar();
    expect(chegadas).toEqual([]);
    const busca = s.atualizar(0);
    s.mudou([t(1, { titulo: 'x' })]);
    await busca;
    await esperar();
    expect(chegadas).toHaveLength(1);
    await s.atualizar(0);
    expect(chegadas).toEqual([servidor, servidor]);
  });

  it('em erro, volta ao servidor e avisa', async () => {
    const servidor = [t(1)];
    let falhou: Tarefa[] | null = null;
    const s = new Sincronizador(
      H,
      [t(1)],
      { recarregada: () => {}, falhou: (ts) => (falhou = ts) },
      async () => {
        throw new Error('500');
      },
      async () => servidor,
    );
    s.mudou([t(1, { titulo: 'x' })]);
    await esperar();
    await esperar();
    expect(falhou).toBe(servidor);
  });
});
