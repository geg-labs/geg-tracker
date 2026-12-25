/* Versões do status da tarefa. As cores vêm das classes do app (`st-aro`, `st-preenche`, `st-cheio`). */
import type { ReactNode } from 'react';
import type { Status } from '../../src/tela/dados';
import type { Versoes } from './versoes';

const CHECK = 'M4.9 8.1l2 2 4.2-4.2', XIS = 'M5.6 5.6l4.8 4.8M10.4 5.6l-4.8 4.8';
const roda = (s: 'done' | 'cancelled') => <><circle cx="8" cy="8" r="7" className={s === 'done' ? 'st-cheio' : 'st-cheio-neutro'} /><path d={s === 'done' ? CHECK : XIS} className="st-marca" /></>;
const claro = { stroke: 'var(--geg-contorno-forte)' }, fechado = (s: Status): s is 'done' | 'cancelled' => s === 'done' || s === 'cancelled';
const ponta = { strokeLinecap: 'round' as const, strokeWidth: 2.2 };

export const BOLINHAS: Record<Exclude<Versoes['bolinha'], 'atual'>, (s: Status) => ReactNode> = {
  /** A cobrinha dá a volta no círculo; quando fecha, a tarefa está feita. */
  volta: (s) => fechado(s) ? roda(s) : <><circle cx="8" cy="8" r="6.4" className="st-aro" style={claro} />{s !== 'todo' && <><path d={s === 'doing' ? 'M8 1.6A6.4 6.4 0 1 1 2.46 11.2' : 'M8 1.6A6.4 6.4 0 0 1 8 14.4'} className="st-aro" style={ponta} /><circle cx={s === 'doing' ? 2.46 : 8} cy={s === 'doing' ? 11.2 : 14.4} r="2.1" className="st-preenche" /></>}{s === 'paused' && <path d="M6.6 6.2v3.6M9.4 6.2v3.6" className="st-aro" strokeLinecap="round" />}</>,
  /** A cobrinha anda dentro do círculo; parada, ela se deita. */
  cobrinha: (s) => fechado(s) ? roda(s) : <><circle cx="8" cy="8" r="6.9" className="st-aro" style={s === 'todo' ? undefined : { strokeWidth: 1.2 }} />{s !== 'todo' && <path d={s === 'doing' ? 'M3.9 8.7C4.9 5.5 6.5 5.7 7.5 7.9S10.3 10.7 12.1 7.3' : 'M4.8 8h6.4'} className="st-aro" style={{ strokeLinecap: 'round', strokeWidth: 1.9 }} />}</>,
  /** O quadradinho dos dias do hábito: vazio, pela metade, com traço, cheio. */
  quadrado: (s) => fechado(s) ? <><rect x="1.2" y="1.2" width="13.6" height="13.6" rx="4.2" className={s === 'done' ? 'st-cheio' : 'st-cheio-neutro'} /><path d={s === 'done' ? CHECK : XIS} className="st-marca" /></> : <><rect x="1.9" y="1.9" width="12.2" height="12.2" rx="3.7" className="st-aro" />{s === 'doing' && <path d="M4 8h8v2.4A1.6 1.6 0 0 1 10.4 12H5.6A1.6 1.6 0 0 1 4 10.4z" className="st-preenche" />}{s === 'paused' && <path d="M5.5 8h5" className="st-aro" style={{ strokeLinecap: 'round', strokeWidth: 1.8 }} />}</>,
  /** A mesma pizza do andamento dos hábitos. */
  pizza: (s) => fechado(s) ? roda(s) : <><circle cx="8" cy="8" r="7" style={{ fill: s === 'doing' ? undefined : 'var(--geg-contorno-forte)', opacity: s === 'doing' ? 0.28 : 0.5 }} className={s === 'doing' ? 'st-preenche' : undefined} />{s === 'doing' && <path d="M8 1a7 7 0 0 1 0 14z" className="st-preenche" />}{s === 'paused' && <path d="M6.4 5.8v4.4M9.6 5.8v4.4" className="st-aro" style={{ strokeLinecap: 'round', strokeWidth: 1.7, stroke: 'var(--geg-texto-2)' }} />}</>,
};
