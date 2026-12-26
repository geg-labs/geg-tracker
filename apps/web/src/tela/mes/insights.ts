/* Insights prontos: o que os registros dizem até o mês em foco e o que dá para fazer com isso. Cada um só aparece quando há diferença que
valha a pena, e leva ao gráfico que a mostra. "Andam juntos" é coincidência de dias, não causa. */
import { AREAS } from '../dados';
import { detalhe, fmt, media, noDia, pct, um } from './contas';
import type { Destino } from '../app-shell';
import { metaDia, noDiaD, type Obj } from './dados';
import type { Hab } from './habitos';
import { diasDoMes, FONTE, MESES, mesMin, noHab, noMes, nomeMes } from './historico';
import { objetivosDe } from './objetivos-resumo';
import { iconeDe } from './pecas';
import { maisAdiadas, planoPorDia } from './planejar';

export type AbaRevisao = 'geral' | 'objetivos' | 'tarefas' | 'habitos' | 'areas';
export interface Dica {
  id: string;
  de: Exclude<AbaRevisao, 'geral'>;
  area?: string;
  icone: string;
  titulo: string;
  detalhe: string;
  /** O gráfico que mostra isso. */ met?: string;
  sel?: string[];
  /** Ou a tela onde dá para agir. */ tela?: Destino;
}
const LONGOS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const meses = (ate: number) => Array.from({ length: ate + MESES + 1 }, (_, k) => k - MESES);
const cheio = (h: Hab, m: number, d: number) => {
  const x = noMes(h.i, m);
  return !!x && noDiaD(x, d) >= metaDia(x);
};

/** Dos dias com A, em quantos houve B, contra os dias sem A. Ex.: 80% e 50% → 30 pontos de diferença. */
function juntos(habs: Hab[], mes: number) {
  const dias = meses(mes)
    .slice(-3)
    .flatMap((m) =>
      Array.from({ length: diasDoMes(m).dia }, (_, k): [number, number] => [m, k + 1]),
    );
  let melhor: { a: Hab; b: Hab; com: number; sem: number } | null = null;
  for (const a of habs)
    for (const b of habs) {
      if (a === b) continue;
      const ds = dias.filter(([m]) => noMes(a.i, m) && noMes(b.i, m)),
        com = ds.filter(([m, d]) => cheio(a, m, d)),
        sem = ds.filter(([m, d]) => !cheio(a, m, d));
      if (com.length < 12 || sem.length < 12) continue;
      const f = (xs: [number, number][]) =>
          xs.filter(([m, d]) => cheio(b, m, d)).length / xs.length,
        c = f(com),
        s = f(sem);
      if (c - s > 0.15 && (!melhor || c - s > melhor.com - melhor.sem))
        melhor = { a, b, com: c, sem: s };
    }
  return melhor;
}
export function insights(habs: Hab[], objs: Obj[], mes: number): Dica[] {
  const ds: Dica[] = [],
    fs = FONTE.feitas().filter((f) => f.mes <= mes && f.mes >= -MESES),
    nomeArea = (id: string) => AREAS.find((a) => a.id === id)?.nome ?? '';
  // tarefas
  const esperas = AREAS.map((a) => ({
    a: a.id,
    xs: fs.filter((f) => f.area === a.id).map((f) => f.espera),
  }))
    .filter((x) => x.xs.length >= 3)
    .map((x) => ({ a: x.a, v: media(x.xs) }))
    .sort((p, q) => q.v - p.v);
  if (esperas[0]) {
    const outras = media(fs.filter((f) => f.area !== esperas[0]!.a).map((f) => f.espera));
    if (esperas[0].v > outras * 1.3)
      ds.push({
        id: 'lenta',
        de: 'tarefas',
        area: esperas[0].a,
        icone: '',
        titulo: `Tarefas de ${nomeArea(esperas[0].a)} costumam ficar paradas`,
        detalhe: `Levam ${um(esperas[0].v)} dias para sair; as outras, ${um(outras)}. Tente dividir em partes menores.`,
        met: 'espera',
        sel: [esperas[0].a],
      });
  }
  const com = fs.filter((f) => f.prazo != null),
    sem = fs.filter((f) => f.prazo == null);
  if (com.length > 4 && sem.length > 4) {
    const c = media(com.map((f) => f.espera)),
      s = media(sem.map((f) => f.espera));
    if (s > c * 1.25)
      ds.push({
        id: 'prazo',
        de: 'tarefas',
        icone: 'cal',
        titulo:
          c / s < 0.6
            ? 'Com prazo, você termina na metade do tempo'
            : 'Com prazo, você termina mais cedo',
        detalhe: `${um(c)} dias em vez de ${um(s)}. Vale pôr uma data no que está parado.`,
        met: 'espera',
        sel: [],
      });
  }
  const porDia = LONGOS.map((_, w) => fs.filter((f) => f.dow === w).length),
    topo = porDia.indexOf(Math.max(...porDia));
  if (fs.length >= 14 && porDia[topo]! / fs.length > 0.17)
    ds.push({
      id: 'dia',
      de: 'tarefas',
      icone: 'check',
      titulo: `${LONGOS[topo]} é quando você mais resolve coisas`,
      detalhe: `Sai 1 em cada ${Math.round(fs.length / porDia[topo]!)} tarefas. Bom dia para deixar as mais difíceis.`,
      met: 'feitas',
      sel: [],
    });
  const recente = (x: { mes: number }) => x.mes <= mes && x.mes > mes - 3,
    adiada = maisAdiadas(FONTE.adiadas().filter((x) => x.aberta && recente(x)))[0];
  if (adiada && adiada.n >= 3)
    ds.push({
      id: 'adiada',
      de: 'tarefas',
      area: adiada.area,
      icone: '',
      titulo: `${adiada.titulo} já foi para depois ${adiada.n} vezes`,
      detalhe: 'Divida em partes menores, peça ajuda ou tire da lista.',
      tela: 'tarefas',
    });
  const plano = planoPorDia(FONTE.planejadas().filter(recente));
  if (plano && plano.dias >= 7 && plano.fez >= 1 && plano.tinha > plano.fez * 1.4)
    ds.push({
      id: 'cheio',
      de: 'tarefas',
      icone: 'cal',
      titulo: 'Seu dia costuma ter mais do que cabe',
      detalhe: `Você planeja ${um(plano.tinha)} tarefas e faz ${um(plano.fez)}. Experimente parar em ${Math.ceil(plano.fez)}.`,
    });
  // hábitos
  const subindo = habs
    .flatMap((h) => {
      const vs = meses(mes < 0 ? mes : -1).map((m) => noHab(h.i, m).v);
      let n = 0;
      while (
        n + 1 < vs.length &&
        vs.at(-1 - n) != null &&
        vs.at(-2 - n) != null &&
        vs.at(-1 - n)! > vs.at(-2 - n)!
      )
        n++;
      return n >= 2 ? [{ h, n, de: vs.at(-1 - n)!, ate: vs.at(-1)! }] : [];
    })
    .sort((a, b) => b.ate - b.de - (a.ate - a.de))[0];
  if (subindo)
    ds.push({
      id: 'sobe',
      de: 'habitos',
      area: subindo.h.area,
      icone: iconeDe(subindo.h.i),
      titulo: `${subindo.h.i.titulo} está virando costume`,
      detalhe: `Subiu ${subindo.n} meses seguidos, de ${pct(subindo.de)} para ${pct(subindo.ate)} do que você combinou.`,
      met: 'meta',
      sel: [subindo.h.i.id],
    });
  const j = juntos(habs, mes);
  if (j)
    ds.push({
      id: 'juntos',
      de: 'habitos',
      area: j.b.area,
      icone: iconeDe(j.b.i),
      titulo: `${j.a.i.titulo} e ${j.b.i.titulo.toLowerCase()} costumam cair no mesmo dia`,
      detalhe: `Aproveite: deixe um puxar o outro. Juntos em ${pct(j.com)} dos dias; sem o primeiro, ${pct(j.sem)}.`,
      met: 'meta',
      sel: [j.a.i.id, j.b.i.id],
    });
  // objetivos
  const os = objetivosDe(objs, mes);
  if (!mes) {
    const { dia, dias } = diasDoMes(0),
      resta = dias - dia,
      fim = (o: Obj) => os.find((x) => x.titulo === o.titulo)?.fim ?? 0,
      abertos = objs
        .filter((o) => o.itens.length && fim(o) < 0.995)
        .sort((a, b) => fim(a) - fim(b));
    /** O item que mais puxa o objetivo para baixo. */ const segura = (o: Obj) =>
      [...o.itens].sort((a, b) => noDia(a, dias) - noDia(b, dias))[0]!.titulo;
    const longe = abertos[0],
      perto = abertos.at(-1);
    if (longe && fim(longe) < 0.6)
      ds.push({
        id: 'longe',
        de: 'objetivos',
        tela: 'mes',
        area: longe.area,
        icone: '',
        titulo: `${longe.titulo} pede uma decisão`,
        detalhe: `Nesse passo, termina em ${pct(fim(longe))}, ${resta > 1 ? `e faltam ${resta} dias` : resta ? 'e falta 1 dia' : 'e hoje é o último dia'}. O que ainda dá tempo de fazer?`,
      });
    if (perto && perto !== longe && fim(perto) >= 0.75)
      ds.push({
        id: 'perto',
        de: 'objetivos',
        tela: 'mes',
        area: perto.area,
        icone: '',
        titulo: `Falta pouco para fechar ${perto.titulo}`,
        detalhe: `Você chega a ${pct(fim(perto))} sem mudar nada. O que mais segura é ${segura(perto)}.`,
      });
    // Hábito atrasado que ainda cabe: 4 de 12, com 16 dias pela frente → 8 em 16, um dia sim, outro não.
    const da = habs
      .filter(
        ({ i }) =>
          i.compromisso &&
          !i.livre &&
          detalhe(i).cabe &&
          detalhe(i).falta > 0 &&
          detalhe(i).previsto < i.compromisso,
      )
      .map((h) => ({
        h,
        falta: detalhe(h.i).falta,
        livres: resta + (noDiaD(h.i, dia) >= metaDia(h.i) ? 0 : 1),
      }))
      .sort((a, b) => a.falta / a.livres - b.falta / b.livres)[0];
    if (da) {
      const p = da.falta / da.livres;
      ds.push({
        id: 'alcanca',
        de: 'habitos',
        tela: 'habitos',
        area: da.h.area,
        icone: iconeDe(da.h.i),
        titulo: `Ainda dá para cumprir ${da.h.i.titulo}`,
        detalhe:
          da.livres < 7
            ? `${da.falta === 1 ? 'Falta 1 dia' : `Faltam ${da.falta} dias`}, e ${da.livres > 1 ? `ainda há ${da.livres} até o dia ${dias}` : 'hoje é o último'}.`
            : `${da.falta === 1 ? 'Falta 1 dia' : `Faltam ${da.falta} dias`} até o dia ${dias}: ${p > 0.85 ? 'quase todos os dias' : p > 0.6 ? 'dois dias a cada três' : p > 0.42 ? 'um dia sim, outro não' : `${um(p * 7)} por semana`}.`,
      });
    }
  }
  const areas = AREAS.map((a) => {
    const xs = meses(Math.min(mes, -1)).flatMap((m) =>
      objetivosDe(objs, m).filter((o) => o.area === a.id),
    );
    return { a: a.id, n: xs.filter((o) => o.v >= 1).length, de: xs.length };
  })
    .filter((x) => x.de >= 3)
    .sort((p, q) => p.n / p.de - q.n / q.de)[0];
  if (areas && areas.n / areas.de < 0.5)
    ds.push({
      id: 'metade',
      de: 'objetivos',
      area: areas.a,
      icone: '',
      titulo: `Em ${nomeArea(areas.a)}, você planeja mais do que cabe`,
      detalhe: `${areas.n} de ${areas.de} objetivos fecharam desde ${mesMin(-MESES)}. Experimente um menor no mês que vem.`,
    });
  // áreas
  const fechado = Math.min(mes, -1),
    horas = (a: string, m: number) =>
      fs.filter((f) => f.area === a && f.mes === m).reduce((s, f) => s + f.horas, 0);
  if (fechado > -MESES) {
    const g = AREAS.map((a) => ({
      a: a.id,
      v: horas(a.id, fechado),
      m: media(meses(fechado - 1).map((m) => horas(a.id, m))),
    })).sort((p, q) => q.v - q.m - (p.v - p.m))[0];
    if (g && g.v - g.m > 2)
      ds.push({
        id: 'ganhou',
        de: 'areas',
        area: g.a,
        icone: '',
        titulo: `${nomeMes(fechado)} foi um mês de ${nomeArea(g.a)}`,
        detalhe: `Foram ${fmt(Math.round(g.v))} horas, ${fmt(Math.round(g.v - g.m))} a mais que o seu normal.`,
        met: 'horas',
        sel: [g.a],
      });
  }
  return ds;
}
