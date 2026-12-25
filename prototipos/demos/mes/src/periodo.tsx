/* Mês e ano no topo de Objetivos e da Revisão: Mensal e Anual ao lado do período, que anda pelas setas. */
import { ANO_ATUAL } from './anual';
import { nomeMes } from './historico';
import { Nome, Seta } from './pecas';

/** Mês e ano contam a partir do atual: 0 é dezembro de 2026, 1 é janeiro de 2027. */
export interface Alcance {
  rotulo: string; /** Ex.: "Mensais" e "Anuais". */ termos: [mes: string, ano: string]; anual: boolean; mudar: (anual: boolean) => void;
  mes: number; ano: number; /** O primeiro e o último que existem. */ meses: [number, number]; anos: [number, number]; irMes: (m: number) => void; irAno: (a: number) => void;
}
/** À direita do título. `nota` fica sob o nome do período. */
export function TopoPeriodo({ a, celular, nota }: { a: Alcance; celular: boolean; nota?: string }) {
  const { anual } = a, x = anual ? a.ano : a.mes, [de, ate] = anual ? a.anos : a.meses, ir = anual ? a.irAno : a.irMes;
  return (
    <span className="mn-acoes rv-topo" data-troca="">
      <span className="tp-seg" role="group" aria-label={a.rotulo}>{a.termos.map((t, k) => <button key={t} type="button" aria-label={t} aria-pressed={anual === !!k} onClick={() => a.mudar(!!k)}>{celular ? ['Mês', 'Ano'][k] : t}</button>)}</span>
      <span className="nm">
        <Seta d={-1} rotulo={anual ? 'Ano anterior' : 'Mês anterior'} para={x <= de} aoPressionar={() => ir(x - 1)} />
        <Nome nome={anual ? String(ANO_ATUAL + a.ano) : nomeMes(a.mes)} voltar={x ? () => ir(0) : undefined} nota={nota} un={anual ? 'ano' : 'mês'} />
        <Seta d={1} rotulo={anual ? 'Próximo ano' : 'Próximo mês'} para={x >= ate} aoPressionar={() => ir(x + 1)} />
      </span>
    </span>
  );
}
