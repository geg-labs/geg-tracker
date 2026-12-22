/* Rodada 6: a escolhida. Abas de Tarefas no topo, barra de hábitos fixa embaixo. */
import { useState, type ReactNode } from 'react';
import { Abas, Icone } from '@geg-labs/react';
import { dataLonga, diaDe } from '../../src/tela/inicio/pecas';
import { Ic, IconeDeArea } from '../../src/tela/icones';
import { DIAS, MESES } from '../../src/tela/visoes';
import type { Dia } from './dia';
import { HabLinhas, Item, resumoHabs } from './habitos3';
import { useR3, type R3 } from './nucleo3';
import { AnelAcao } from './rodada4';
import { Barra, Conteudo, Hoje, icone, useHab, type Aba } from './rodada5';

/** Eventos de hoje em diante, em ordem. O mesmo evento em dias seguidos vira um só. */
function Eventos({ r }: { r: R3 }) {
  const por = r.celular ? 2 : 3;
  const [de, setDe] = useState(0);
  const js: { titulo: string; de: number; ate: number }[] = [];
  for (const e of r.d.agenda.filter((x) => x.dia >= 0).sort((a, b) => a.dia - b.dia)) {
    const j = js.find((x) => x.titulo === e.titulo && x.ate === e.dia - 1);
    if (j) j.ate = e.dia;
    else js.push({ titulo: e.titulo, de: e.dia, ate: e.dia });
  }
  if (!js.length) return null;
  const mes = (d: number) => (diaDe(d).getMonth() === diaDe(0).getMonth() ? DIAS[diaDe(d).getDay()] : MESES[diaDe(d).getMonth()]);
  const quando = (j: (typeof js)[number]) => (j.de === 0 ? 'hoje' : j.ate > j.de ? `até ${diaDe(j.ate).getDate()}, em ${j.de} dias` : j.de === 1 ? 'amanhã' : `em ${j.de} dias`);
  return (
    <section className="z-eventos" aria-label="Eventos">
      <ul key={de}>
        {js.slice(de, de + por).map((j) => (
          <li key={j.titulo + j.de} data-hoje={j.de === 0 ? '' : undefined}>
            <span className="u-folhinha" aria-hidden="true"><small>{mes(j.de)}</small><b>{diaDe(j.de).getDate()}</b></span>
            <span><b>{j.titulo}{/anivers/i.test(j.titulo) && <IconeDeArea nome="presente" tamanho={14} estilo="contorno" />}</b><small>{quando(j)}</small></span>
          </li>
        ))}
      </ul>
      {js.length > por && (
        <span className="z-setas">
          <button type="button" className="geg-botao-icone" aria-label="Eventos anteriores" disabled={de === 0} onClick={() => setDe(Math.max(0, de - por))}><Icone nome="chev" tamanho={16} /></button>
          <button type="button" className="geg-botao-icone" aria-label="Próximos eventos" disabled={de + por >= js.length} onClick={() => setDe(de + por)}><Icone nome="chev" tamanho={16} /></button>
        </span>
      )}
    </section>
  );
}

/** Círculos sem nome; a seta abre a lista com nomes, valores e registro. */
function HabCurto({ r, aberta, abrir }: { r: R3; aberta: boolean; abrir: () => void }) {
  return (
    <div className="z-curto">
      <ul aria-label="Hábitos de hoje">{r.hs.lista.map((h) => <Item key={h.id} h={h} className="hb-an"><AnelAcao h={h} hs={r.hs} celular tam={30} /></Item>)}</ul>
      <button type="button" className="z-mais" aria-expanded={aberta} aria-label={aberta ? 'Recolher hábitos' : 'Ver nomes e valores dos hábitos'} onClick={abrir}><Icone nome="chevd" tamanho={16} /></button>
    </div>
  );
}
type Parte = Aba | 'hoje';
const LONGO: Record<Parte, string> = { hoje: 'Hoje', semana: 'Semana', replanejar: 'Replanejar', tempo: 'Tempo livre', habitos: 'Hábitos', feitas: 'Feitas' };
const CURTO: Record<Parte, string> = { hoje: 'Hoje', semana: 'Semana', replanejar: 'Rever', tempo: 'Livre', habitos: 'Hábitos', feitas: 'Feitas' };

export function Escolhida({ d, verSemana }: { d: Dia; verSemana: () => void }) {
  const r = useR3(d, verSemana);
  const { celular, hs } = r;
  const lugar = celular ? r.c.habCel : null;
  const [ver, setVer] = useState(false);
  const virar = () => setVer(!ver);
  const linhas = <div className="z-habs"><HabLinhas hs={hs} celular={celular} /></div>;
  const h = { ...useHab(r, 'barra'), topo: null, lista: lugar === 'junto' ? linhas : null, pe: null, titulo: false };
  const [a, setAba] = useState<Parte>('hoje');
  const aba = a === 'habitos' && lugar !== 'aba' ? 'hoje' : a;
  const n = r.replanejar.length;
  const partes: Parte[] = ['hoje', 'semana', 'replanejar', 'tempo', ...(lugar === 'aba' ? (['habitos'] as const) : []), 'feitas'];
  const estilo = celular ? r.c.abasCel : null;
  const rotulo = (p: Parte): ReactNode => {
    const longo = LONGO[p];
    const conta = p === 'replanejar' && n > 0 ? n : null;
    const num = conta && <span className="seletor-n">{conta}</span>;
    if (!estilo) return <span className="z-ab">{longo}{num}</span>;
    if (estilo === 'curtas') return <span className="z-ab">{CURTO[p]}{num}</span>;
    const ic = p === 'hoje' ? <Icone nome="sun" tamanho={18} /> : icone(p);
    return <span className="z-ab" data-e={estilo}><span className="z-ab-ic">{ic}{conta && <small>{conta}</small>}</span><span className={estilo === 'so' || (estilo === 'icone' && p !== aba) ? 'z-oculto' : undefined}>{estilo === 'dois' ? CURTO[p] : longo}</span></span>;
  };
  return (
    <div className="r v z" data-abas={estilo ?? undefined}>
      <header className="z-topo">
        <div className="z-tit">
          <h2>{dataLonga(0)}</h2>
          {lugar === 'data' && <button type="button" className="z-bt" aria-expanded={ver} aria-label={`Hábitos, ${resumoHabs(hs)}`} onClick={virar}><Ic nome="repetir" tamanho={16} />{resumoHabs(hs).replace(' de ', '/')}<Icone nome="chevd" tamanho={14} /></button>}
        </div>
        <Abas rotulo="Partes do dia" valor={aba} aoMudar={(v) => setAba(v as Parte)} abas={partes.map((p) => ({ valor: p, rotulo: rotulo(p) as string }))} />
      </header>
      <main key={aba}>
        {lugar === 'data' && ver && <section className="z-aberta" aria-label="Hábitos">{linhas}</section>}
        {estilo === 'so' && aba !== 'hoje' && <h3 className="z-nome">{LONGO[aba]}</h3>}
        {aba === 'habitos' ? linhas : aba !== 'hoje' ? <Conteudo a={aba} r={r} /> : (
          <>
            {lugar === 'topo' && <section className="z-aberta" aria-label="Hábitos"><HabCurto r={r} aberta={ver} abrir={virar} />{ver && linhas}</section>}
            {lugar === 'linha' && <section className="z-aberta" aria-label="Hábitos"><button type="button" className="z-linha" aria-expanded={ver} onClick={virar}><Icone nome="chev" tamanho={14} /><b>Hábitos</b><small>{resumoHabs(hs)}</small></button>{ver && linhas}</section>}
            <Eventos r={r} /><Hoje r={r} h={h} />
          </>
        )}
      </main>
      {(!lugar || lugar === 'solta') && <Barra hs={hs} celular={celular} />}
      {lugar === 'encaixada' && <section className="z-doca" aria-label="Hábitos">{ver && linhas}<HabCurto r={r} aberta={ver} abrir={virar} /></section>}
    </div>
  );
}
