/* Hábitos (trackers) com tipo, meta e estados do DOMAIN: valor, zero, pulado e sem registro. Cinco representações. */
import { useContext, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode, type Ref } from 'react';
import { useGeg } from '@geg-labs/react';
import { tonsDaArea } from '../../src/tela/areas';
import { areaPorId, SEM_AREA } from '../../src/tela/dados';
import { Painel } from '../../src/tela/controles';
import { IconeDeArea, type NomeIconeArea } from '../../src/tela/icones';
import { DIAS, HOJE } from '../../src/tela/visoes';
import { diaDe } from '../../src/tela/inicio/pecas';
import { Ctx } from './dia';

export type Valor = number | 'pulado' | null;
export interface Hab {
  id: string;
  nome: string;
  area: string;
  icone: NomeIconeArea;
  tipo: 'sim' | 'quantidade' | 'semana' | 'escala';
  meta: number;
  un?: string;
  passo?: number;
  /** Últimos seis dias, do mais antigo a ontem. */
  antes: Valor[];
}
const HABS: Hab[] = [
  { id: 'agua', nome: 'Água', area: 'saude', icone: 'cafe', tipo: 'quantidade', meta: 2, un: 'L', passo: 0.25, antes: [2, 1.5, 2, 2.25, 2, 1.25] },
  { id: 'ler', nome: 'Ler', area: 'estudos', icone: 'book', tipo: 'quantidade', meta: 20, un: 'páginas', passo: 5, antes: [20, 25, 10, 20, 30, null] },
  { id: 'diario', nome: 'Diário', area: 'pessoas', icone: 'note', tipo: 'sim', meta: 1, antes: [1, null, 1, 1, null, 1] },
  { id: 'cozinhar', nome: 'Cozinhar', area: 'casa', icone: 'comida', tipo: 'semana', meta: 3, antes: [1, null, null, 1, 'pulado', 1] },
  { id: 'alongar', nome: 'Alongar', area: 'saude', icone: 'leaf', tipo: 'sim', meta: 1, antes: [1, 1, 'pulado', 1, 1, 1] },
  { id: 'sono', nome: 'Sono', area: 'saude', icone: 'moon', tipo: 'escala', meta: 4, antes: [3, 4, 4, 2, 5, 4] },
];
const INICIO: Partial<Record<string, Record<string, Valor>>> = {
  cheio: { sono: 4, agua: 0.25 }, atrasos: { sono: 3 }, combinado: { sono: 4, agua: 0.5 }, leve: { sono: 4 },
  meio: { sono: 4, agua: 1.25, alongar: 1, ler: 10 }, feito: { sono: 4, agua: 2, alongar: 1, ler: 20, diario: 1, cozinhar: 'pulado' },
};
export function useHabitos() {
  const { cena } = useContext(Ctx);
  const [v, setV] = useState<Record<string, Valor>>(() => INICIO[cena] ?? {});
  const [a, setA] = useState<Record<string, Valor[]>>({});
  const por = (id: string, x: Valor) => setV((o) => ({ ...o, [id]: x }));
  return {
    lista: HABS.map((h) => ({ ...h, antes: a[h.id] ?? h.antes, hoje: v[h.id] ?? null })),
    por,
    /** Corrige um dos seis dias anteriores: feito, pulado, sem registro. */
    porAntes: (h: HabHoje, i: number) => setA((o) => ({ ...o, [h.id]: h.antes.map((x, k) => (k !== i ? x : x === 'pulado' ? null : cumpre(h, x) ? 'pulado' : h.tipo === 'semana' ? 1 : h.meta)) })),
    /** O toque comum: marca, desmarca ou soma um passo. */
    tocar: (h: HabHoje) => {
      if (h.tipo === 'quantidade') por(h.id, Math.round(((typeof h.hoje === 'number' ? h.hoje : 0) + h.passo!) * 100) / 100);
      else if (h.tipo !== 'escala') por(h.id, h.hoje === 1 ? null : 1);
    },
  };
}
export type HabHoje = Hab & { hoje: Valor };
export type Habs = ReturnType<typeof useHabitos>;
const n = (x: number) => String(x).replace('.', ',');
export const cumpre = (h: Hab, v: Valor) => typeof v === 'number' && v >= (h.tipo === 'semana' ? 1 : h.meta);
const naSemana = (h: HabHoje) => [...h.antes.slice(-HOJE.getDay()), h.hoje].filter((v) => v === 1).length;
export const fracaoHab = (h: HabHoje) => (h.tipo === 'semana' ? Math.min(1, naSemana(h) / h.meta) : typeof h.hoje === 'number' ? Math.min(1, h.hoje / h.meta) : 0);
export const pronto = (h: HabHoje) => cumpre(h, h.hoje) || (h.tipo === 'escala' && h.hoje != null) || (h.tipo === 'semana' && fracaoHab(h) >= 1);
export function rotuloHab(h: HabHoje): string {
  if (h.hoje === 'pulado') return 'pulado hoje';
  if (h.tipo === 'quantidade') return `${n(typeof h.hoje === 'number' ? h.hoje : 0)} de ${n(h.meta)} ${h.un}`;
  if (h.tipo === 'semana') return `${naSemana(h)} de ${h.meta} na semana`;
  if (h.tipo === 'escala') return h.hoje == null ? 'como foi?' : `${h.hoje} de 5`;
  return h.hoje === 1 ? 'feito' : 'todo dia';
}
export const resumoHabs = (hs: Habs) => `${hs.lista.filter((h) => pronto(h) || h.hoje === 'pulado').length} de ${hs.lista.length}`;

function useTom(h: Hab) {
  const { modo, tema } = useGeg();
  const t = tonsDaArea((areaPorId(h.area) ?? SEM_AREA).cor, modo, tema.cores.superficie);
  return { '--h': t.forte, '--h-suave': t.suave } as CSSProperties;
}
/** Valor digitado. Guarda o texto enquanto se escreve ("0," ainda não é número) e já começa selecionado, para digitar por cima. */
function CampoValor({ h, v, por }: { h: Hab; v: number; por: (x: number) => void }) {
  const [texto, setTexto] = useState<string | null>(null);
  return (
    <input inputMode="decimal" aria-label={`Valor em ${h.un}`} value={texto ?? n(v)} onFocus={(e) => e.target.select()} onBlur={() => setTexto(null)}
      onChange={(e) => {
        const t = e.target.value;
        if (!/^\d*[.,]?\d*$/.test(t)) return;
        setTexto(t);
        por(Number(t.replace(',', '.')) || 0);
      }} />
  );
}
/** Botão que abre um Painel (o do app). */
export const Gat = ({ aoPressionar, ref, children, ...r }: { aoPressionar?: () => void; ref?: Ref<HTMLButtonElement>; children: ReactNode; className?: string; title?: string; 'aria-label'?: string }) => (
  <button type="button" ref={ref} {...r} onClick={(e) => { e.stopPropagation(); aoPressionar?.(); }}>{children}</button>
);
/** Registro completo: valor exato, zero, pular, limpar. Abre tocando no valor. */
export function Registro({ h, hs, children, celular, classe = 'hb-valor' }: { h: HabHoje; hs: Habs; children: ReactNode; celular: boolean; classe?: string }) {
  const v = typeof h.hoje === 'number' ? h.hoje : 0;
  return (
    <Painel rotulo={`Registrar ${h.nome}`} titulo={h.nome} largura={268} folha={celular} gatilho={<Gat className={classe} aria-label={`${h.nome}: ${rotuloHab(h)}. Registrar`}>{children}</Gat>}>
      {(fechar) => (
        <div className="hb-painel">
          {h.tipo === 'quantidade' && (
            <div className="hb-passo">
              <button type="button" aria-label="Menos" onClick={() => hs.por(h.id, Math.max(0, v - h.passo!))}>−</button>
              <label><CampoValor h={h} v={v} por={(x) => hs.por(h.id, x)} /> {h.un}</label>
              <button type="button" aria-label="Mais" onClick={() => hs.tocar(h)}>+</button>
            </div>
          )}
          {h.tipo === 'escala' && <div className="hb-escala">{[1, 2, 3, 4, 5].map((x) => <button key={x} type="button" aria-pressed={h.hoje === x} onClick={() => { hs.por(h.id, x); fechar(); }}>{x}</button>)}</div>}
          {(h.tipo === 'sim' || h.tipo === 'semana') && <button type="button" className="hb-op" onClick={() => { hs.por(h.id, 1); fechar(); }}>Feito hoje</button>}
          <button type="button" className="hb-op" onClick={() => { hs.por(h.id, 'pulado'); fechar(); }}>Pular hoje</button>
          {h.hoje != null && <button type="button" className="hb-op" onClick={() => { hs.por(h.id, null); fechar(); }}>Limpar registro</button>}
        </div>
      )}
    </Painel>
  );
}
/** Marca principal do hábito: um toque registra; na escala, abre as opções. */
export function Marca({ h, hs, celular, children: filhos, classe }: { h: HabHoje; hs: Habs; celular: boolean; children: ReactNode; classe: string }) {
  const [toque, setToque] = useState(0);
  const antes = useRef(h.hoje);
  if (antes.current !== h.hoje) { antes.current = h.hoje; if (h.hoje != null) setToque(toque + 1); }
  const children = <>{filhos}{toque > 0 && <span key={toque} className="hb-onda" data-soma={h.tipo === 'quantidade' && h.hoje !== 'pulado' ? `+${n(h.passo!)}` : undefined} aria-hidden="true" />}</>;
  if (h.tipo === 'escala') return <Registro h={h} hs={hs} celular={celular} classe={classe}>{children}</Registro>;
  return (
    <button type="button" className={classe} aria-pressed={h.hoje != null && h.hoje !== 'pulado'} aria-label={h.tipo === 'quantidade' ? `Somar ${n(h.passo!)} ${h.un} em ${h.nome}` : `Marcar ${h.nome}`} onClick={() => hs.tocar(h)}>{children}</button>
  );
}
export function Anel({ h, tam, icone }: { h: HabHoje; tam: number; icone?: boolean }) {
  const r = (tam - 3) / 2, c = 2 * Math.PI * r;
  return (
    <span className="hb-anel" style={{ width: tam, height: tam }} data-pronto={pronto(h) ? '' : undefined} data-pulado={h.hoje === 'pulado' ? '' : undefined}>
      <svg width={tam} height={tam} aria-hidden="true">
        <circle cx={tam / 2} cy={tam / 2} r={r} className="hb-aro" />
        <circle cx={tam / 2} cy={tam / 2} r={r} className="hb-arco" strokeDasharray={`${c * fracaoHab(h)} ${c}`} style={{ opacity: fracaoHab(h) ? 1 : 0 }} transform={`rotate(-90 ${tam / 2} ${tam / 2})`} />
      </svg>
      {icone ? <IconeDeArea nome={h.icone} tamanho={Math.round(tam * 0.46)} estilo="contorno" /> : pronto(h) && <svg viewBox="0 0 16 16" className="hb-ok" aria-hidden="true"><path d="M4.900 8.100l2 2 4.200-4.200" /></svg>}
    </span>
  );
}
export const Dias = ({ h }: { h: HabHoje }) => (
  <span className="hb-pontos" aria-label={`${h.antes.filter((v) => cumpre(h, v)).length} dos últimos 6 dias`}>
    {h.antes.map((v, i) => <i key={i} data-v={v === 'pulado' ? 'pulado' : cumpre(h, v) ? 'ok' : v ? 'parte' : undefined} />)}
  </span>
);
export type PH = { hs: Habs; celular: boolean };
export const Item = ({ h, className, children }: { h: Hab; className: string; children: ReactNode }) => <li className={className} style={useTom(h)}>{children}</li>;

/** M · linhas: a mesma anatomia da tarefa (marca, ícone, nome, valor). */
export const HabLinhas = ({ hs, celular }: PH) => (
  <ul className="hb-linhas">
    {hs.lista.map((h) => (
      <Item key={h.id} h={h} className="hb-ln">
        <Marca h={h} hs={hs} celular={celular} classe="hb-marca"><Anel h={h} tam={18} /></Marca>
        <span className="hb-ic"><IconeDeArea nome={h.icone} tamanho={16} estilo="contorno" /></span>
        <b>{h.nome}</b><Dias h={h} />
        <Registro h={h} hs={hs} celular={celular}>{rotuloHab(h)}</Registro>
      </Item>
    ))}
  </ul>
);
/** O · anéis: progresso em volta do ícone. */
export const HabAneis = ({ hs, celular }: PH) => (
  <ul className="hb-aneis">
    {hs.lista.map((h) => (
      <Item key={h.id} h={h} className="hb-an">
        <Marca h={h} hs={hs} celular={celular} classe="hb-marca"><Anel h={h} tam={42} icone /></Marca>
        <span><b>{h.nome.split(',')[0]}</b><Registro h={h} hs={hs} celular={celular}>{rotuloHab(h)}</Registro></span>
      </Item>
    ))}
  </ul>
);
/** P · nível: o traço embaixo do nome enche; dá para arrastar até o valor. */
function Nivel({ h, hs, celular }: { h: HabHoje; hs: Habs; celular: boolean }) {
  const cx = useRef<number | null>(null);
  const arrastou = useRef(false);
  const mover = (e: PointerEvent<HTMLElement>) => {
    if (cx.current == null || h.tipo !== 'quantidade' || Math.abs(e.clientX - cx.current) < 5) return;
    arrastou.current = true;
    const r = e.currentTarget.getBoundingClientRect();
    hs.por(h.id, Math.round((Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * h.meta) / h.passo!) * h.passo!);
  };
  return (
    <Item h={h} className="hb-nv">
      <span className="hb-nv-cab"><b>{h.nome}</b><Registro h={h} hs={hs} celular={celular}>{rotuloHab(h)}</Registro></span>
      <button type="button" className="hb-trilho" data-pulado={h.hoje === 'pulado' ? '' : undefined} aria-label={h.tipo === 'quantidade' ? `Somar ${n(h.passo!)} ${h.un} em ${h.nome}` : `Marcar ${h.nome}`}
        onPointerDown={(e) => { cx.current = e.clientX; arrastou.current = false; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={mover} onPointerUp={() => (cx.current = null)} onPointerCancel={() => (cx.current = null)}
        onClick={() => !arrastou.current && (h.tipo === 'escala' ? hs.por(h.id, ((typeof h.hoje === 'number' ? h.hoje : 0) % 5) + 1) : hs.tocar(h))}>
        <i style={{ width: `${(h.tipo === 'escala' && typeof h.hoje === 'number' ? h.hoje / 5 : fracaoHab(h)) * 100}%` }} />
        {h.tipo === 'semana' && [1, 2].map((x) => <u key={x} style={{ left: `${(x / h.meta) * 100}%` }} />)}
      </button>
    </Item>
  );
}
export const HabNiveis = ({ hs, celular }: PH) => <ul className="hb-niveis">{hs.lista.map((h) => <Nivel key={h.id} h={h} hs={hs} celular={celular} />)}</ul>;
/** Q · colunas: sete dias em altura; a de hoje registra. */
export const HabColunas = ({ hs, celular }: PH) => (
  <ul className="hb-colunas">
    {hs.lista.map((h) => {
      const alt = (v: Valor) => (typeof v === 'number' ? Math.min(1, v / (h.tipo === 'escala' ? 5 : h.tipo === 'semana' ? 1 : h.meta)) : 0);
      return (
        <Item key={h.id} h={h} className="hb-col">
          <Marca h={h} hs={hs} celular={celular} classe="hb-barras">
            {[...h.antes, h.hoje].map((v, i) => <i key={i} data-hoje={i === 6 ? '' : undefined} data-pulado={v === 'pulado' ? '' : undefined}><s style={{ height: `${alt(v) * 100}%` }} /></i>)}
          </Marca>
          <b>{h.nome.split(',')[0]}</b><Registro h={h} hs={hs} celular={celular}>{rotuloHab(h)}</Registro>
        </Item>
      );
    })}
  </ul>
);
/** N · fio: a semana e os hábitos nas mesmas sete colunas; dias seguidos viram um traço contínuo. */
export function SemanaComHabitos({ hs, celular, dias, sel, escolher, soltar }: PH & { dias: { rel: number; n: number; ev: boolean }[]; sel: number; escolher: (rel: number) => void; soltar: (rel: number) => object }) {
  const hojeCol = dias.findIndex((d) => d.rel === 0);
  const X = (c: number) => c * 30 + 15;
  return (
    <div className="hb-fio">
      <div className="hb-fio-cab" role="group" aria-label="Dias da semana">
        <span />
        {dias.map((d) => (
          <button key={d.rel} type="button" aria-pressed={sel === d.rel} data-hoje={d.rel === 0 ? '' : undefined} data-passado={d.rel < 0 ? '' : undefined} onClick={() => escolher(d.rel)} {...soltar(d.rel)}
            aria-label={`${DIAS[diaDe(d.rel).getDay()]} ${diaDe(d.rel).getDate()}, ${d.n} tarefas`}>
            <small>{DIAS[diaDe(d.rel).getDay()]!.slice(0, 1)}</small><b>{diaDe(d.rel).getDate()}</b><small>{d.n || (d.ev ? '·' : '')}</small>
          </button>
        ))}
      </div>
      <ul>
        {hs.lista.map((h) => {
          const val = dias.map((d) => (d.rel > 0 ? undefined : d.rel === 0 ? h.hoje : (h.antes[6 + d.rel] ?? null)));
          let caminho = '', em = false;
          val.forEach((v, c) => {
            const ok = v !== undefined && (h.tipo === 'escala' ? v != null : cumpre(h, v));
            if (ok && em) caminho += ' q7.5 5 15 0 t15 0';
            else if (ok) caminho += `M${X(c)} 14`;
            em = ok;
          });
          return (
            <Item key={h.id} h={h} className="hb-fio-ln">
              <span className="hb-fio-nome"><b>{h.nome.split(',')[0]}</b><Registro h={h} hs={hs} celular={celular}>{rotuloHab(h)}</Registro></span>
              <span className="hb-fio-trilho">
                <svg viewBox="0 0 210 28" aria-hidden="true">
                  <path d={caminho} className="hb-linha" />
                  {val.map((v, c) => c !== hojeCol && (v === undefined ? <circle key={c} cx={X(c)} cy="14" r="1.5" className="hb-futuro" /> : v === 'pulado' ? <path key={c} d={`M${X(c) - 4} 14h8`} className="hb-pulo" /> : !(h.tipo === 'escala' ? v != null : cumpre(h, v)) && <circle key={c} cx={X(c)} cy="14" r={v ? 4 : 2.5} className={v ? 'hb-parte' : 'hb-falta'} />))}
                </svg>
                {hojeCol >= 0 && <span className="hb-fio-hoje" style={{ left: `${((hojeCol + 0.5) / 7) * 100}%` }}><Marca h={h} hs={hs} celular={celular} classe="hb-marca"><Anel h={h} tam={22} /></Marca></span>}
              </span>
            </Item>
          );
        })}
      </ul>
    </div>
  );
}
