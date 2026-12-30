/* Exemplos do plano do ano. `ini` é o plano inicial: guardado uma vez, nunca muda. */
export interface ObjAno { id: string; titulo: string; area: string; meta?: number; un?: string }
/** O que se pretende num mês: uma parte do número do objetivo (`n`) ou uma frase (`txt`). */
export interface Int {
  id: string; o: string | null; area?: string; m: number; n?: number; txt?: string;
  feito?: number; fora?: boolean; ini?: { m: number; n?: number; txt?: string } | null;
}
export interface Plano { objs: ObjAno[]; ints: Int[]; guardado: boolean; /** Mês atual (0 é janeiro); −1 é antes do ano. */ hoje: number; parte: number }
let k = 0;
export const novoId = () => `n${++k}`;

export const OBJS: ObjAno[] = [
  { id: 'correr', titulo: 'Correr 400 km', area: 'saude', meta: 400, un: 'km' },
  { id: 'portfolio', titulo: 'Montar o portfólio', area: 'carreira' },
  { id: 'guardar', titulo: 'Guardar 12.000 reais', area: 'financas', meta: 12000, un: 'reais' },
  { id: 'familia', titulo: 'Mais presença com a família', area: 'pessoas' },
  { id: 'ler', titulo: 'Ler 12 livros', area: 'estudos', meta: 12, un: 'livros' },
  { id: 'quarto', titulo: 'Reformar o quarto', area: 'casa' },
];
const num = (o: string, ns: number[]): Int[] => ns.flatMap((n, m) => (n ? [{ id: novoId(), o, m, n }] : []));
const txt = (o: string | null, m: number, t: string, area?: string): Int => ({ id: novoId(), o, m, txt: t, area });
const frases = () => [
  txt('portfolio', 0, 'Escolher projetos'), txt('portfolio', 1, 'Escrever os textos'), txt('portfolio', 2, 'Publicar'),
  txt('portfolio', 5, 'Mostrar a cinco pessoas'),
  txt('familia', 1, 'Viagem para a praia'), txt('familia', 6, 'Férias juntos'), txt('familia', 11, 'Natal em casa'),
  txt('quarto', 3, 'Pintar as paredes'), txt('quarto', 5, 'Trocar a cama'),
  txt(null, 5, 'Renovar o passaporte', 'pessoas'),
];
export const MONTAR = (): Plano => ({
  objs: OBJS, guardado: false, hoje: -1, parte: 0,
  ints: [...num('correr', [20, 30, 35]), ...num('guardar', [800, 800, 1000]), ...num('ler', Array(12).fill(1)), ...frases()],
});
/** 20 de maio: quatro meses fechados e um pela metade. */
export const ANDAMENTO = (): Plano => {
  const ints = [
    ...num('correr', [20, 30, 35, 30, 35, 35, 40, 40, 35, 40, 35, 25]),
    ...num('guardar', [800, 800, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1200, 1200]),
    ...num('ler', Array(12).fill(1)), ...frases(),
  ].map((i): Int => ({ ...i, ini: { m: i.m, n: i.n, txt: i.txt } }));
  const feito: Record<string, number[]> = { correr: [22, 31, 32, 18, 14], guardar: [800, 800, 1000, 1000, 600], ler: [1, 0, 2, 1, 0] };
  for (const i of ints) if (i.o && feito[i.o]) i.feito = feito[i.o]![i.m];
  const acha = (t: string) => ints.find((i) => i.txt === t)!;
  acha('Escolher projetos').feito = 1; acha('Escrever os textos').feito = 1; acha('Viagem para a praia').feito = 1;
  acha('Publicar').m = 4;
  ints.find((i) => i.o === 'guardar' && i.m === 5)!.n = 700;
  ints.push({ id: novoId(), o: 'familia', m: 4, txt: 'Aniversário da avó', feito: 1, ini: null });
  return { objs: OBJS, ints, guardado: true, hoje: 4, parte: 20 / 31 };
};

/* ---------- contas */
export const doObj = (p: Plano, o: ObjAno) => p.ints.filter((i) => i.o === o.id && !i.fora);
const soma = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
/** Mês fechado conta o feito; os outros, o planejado. Ex.: 103 km até abril e 285 de maio em diante → 388 de 400, faltam 12. */
export const distribuido = (p: Plano, o: ObjAno) => soma(doObj(p, o).map((i) => (i.m < p.hoje ? i.feito ?? 0 : i.n ?? 0)));
export const vale = (i: Int) => (i.n != null ? i.n : 1);
export const cumprido = (i: Int) => (i.feito ?? 0) >= vale(i);
export const total = (p: Plano, o: ObjAno) => o.meta ?? Math.max(1, soma(doObj(p, o).map(vale)));
export const feitoDe = (p: Plano, o: ObjAno) => soma(doObj(p, o).map((i) => i.feito ?? 0));
/** O plano como estava no começo. */
export const inicial = (p: Plano): Plano => ({
  ...p, hoje: -1, ints: p.ints.flatMap((i) => (i.ini ? [{ ...i, m: i.ini.m, n: i.ini.n, txt: i.ini.txt, fora: false, ini: i.ini }] : [])),
});

/** O pior caso, para ver se a tela aguenta: dez objetivos, textos longos, um passo em quase todo mês e dois no mesmo. */
export const encher = (p: Plano): Plano => {
  const g = p.guardado, add = (o: string, m: number, t: string, era = m): Int => ({ ...txt(o, m, t), feito: m < p.hoje && m !== 1 ? 1 : 0, ini: g ? { m: era, txt: t } : null });
  const longos = ['Escolher os seis melhores projetos dos últimos três anos', 'Escrever os textos de apresentação e pedir a revisão de duas pessoas', 'Fotografar tudo de novo com luz natural', 'Montar a primeira versão do site', 'Corrigir o que as pessoas não entenderam', 'Publicar e avisar a rede de contatos', 'Mandar para cinco estúdios que admiro', 'Marcar três conversas', 'Atualizar com os trabalhos do semestre', 'Preparar a palestra do evento de design', 'Apresentar a palestra', 'Rever o ano e escolher o que sai'];
  const objs: ObjAno[] = [
    ...p.objs, { id: 'casa2', titulo: 'Juntar para a entrada do apartamento', area: 'financas', meta: 120000, un: 'reais' },
    { id: 'ingles', titulo: 'Conduzir uma reunião inteira em inglês sem travar e sem precisar de legenda', area: 'estudos' },
    { id: 'treino', titulo: 'Fazer 150 treinos', area: 'saude', meta: 150, un: 'treinos' },
  ];
  const novos = [
    ...num('casa2', Array(12).fill(10000)), ...num('treino', [10, 12, 12, 13, 13, 13, 13, 13, 13, 13, 13, 12]),
    ...['Fazer a prova de nível', 'Achar um professor', 'Conversar uma vez por semana', 'Assistir a uma série sem legenda', 'Apresentar algo curto para o time'].map((t, k) => add('ingles', k * 2 + 1, t)),
  ].map((i): Int => ({ ...i, feito: i.n && i.m < p.hoje ? Math.round(i.n * (i.m % 2 ? 0.85 : 1.1)) : i.feito, ini: g ? { m: i.m, n: i.n, txt: i.txt } : null }));
  return { ...p, objs, ints: [...p.ints.filter((i) => i.o !== 'portfolio'), ...longos.map((t, m) => add('portfolio', m, t)), add('portfolio', 7, 'Pedir duas cartas de recomendação', 5), ...novos] };
};
