/* Um criador só para tarefa e hábito: o campo e os botões da "Nova tarefa" da tela Tarefas. A tarefa ganha Progresso; o
hábito troca datas por frequência e por como se marca o dia. */
import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import { Botao, Icone } from '@geg-labs/react';
import { ComJanela, Op, Painel } from '../controles';
import { Chip } from '../criar';
import type { HabitReminder } from '@geg/schemas';
import type { Tarefa } from '../dados';
import { useProps, type IdProp } from '../detalhe';
import { OpsLembreteHabito, resumoHabito } from '../lembrete';
import { IconeDeArea, ICONES_DE_AREA, type NomeIconeArea } from '../icones';
import { janelaMes } from './ritmo';
import { GlifoStatus } from '../status';
import { id, type Item } from './dados';
import { Anelzinho, Como, lerMedida, Num, type FormaMedida, type Medida } from './medida';
import { Gat } from './pecas';

/** Os botões de propriedade de Tarefas, com os mesmos menus. */
export function Props({
  t,
  mudar,
  ids,
  celular,
  children,
}: {
  t: Tarefa;
  mudar: (c: Partial<Tarefa>) => void;
  ids: IdProp[];
  celular: boolean;
  children?: ReactNode;
}) {
  const { por } = useProps(t, undefined, [], mudar);
  return (
    <div className="cr-chips" role="group" aria-label="Propriedades">
      {children}
      {ids.map((x) => {
        const d = por[x];
        const chip = <Chip d={d} herdado={false} compacto={celular} />;
        return d.janela ? (
          <ComJanela key={x} gatilho={chip} janela={(f) => d.janela!(f, celular)} />
        ) : (
          <Painel
            key={x}
            rotulo={d.rotulo}
            titulo={celular ? d.rotulo : undefined}
            alinhar="esquerda"
            largura={d.largura ?? 280}
            folha={celular}
            gatilho={chip}
          >
            {d.ops}
          </Painel>
        );
      })}
    </div>
  );
}
export const tarefaVazia = (area = ''): Tarefa => ({
  id: 'rascunho',
  titulo: '',
  area,
  prio: null,
  status: 'todo',
  criada: 0,
});

/** Dias que o mês ainda tem para um hábito novo: 31 num mês por começar, 16 no dia 16 de dezembro. */
export const Restam = createContext(31);
/** Vezes por semana nos dias que restam. Ex.: 3 por semana em 16 dias → 7. */
export const porSemana = (n: number, dias: number) =>
  Math.max(1, Math.min(dias, Math.round((n * dias) / 7)));
const FREQ: [number, string][] = [
  [7, 'Todo dia'],
  [5, '5 por semana'],
  [3, '3 por semana'],
  [2, '2 por semana'],
  [1, '1 por semana'],
];
export type TipoNovo = 'tarefa' | 'habito';
const NOMES: Record<TipoNovo, [curto: string, novo: string, campo: string]> = {
  tarefa: ['Tarefa', 'Nova tarefa', 'Título da tarefa'],
  habito: ['Hábito', 'Novo hábito', 'Nome do hábito'],
};
export function Criador({
  tipo,
  area,
  criar,
  fechar,
  celular,
  forma,
}: {
  tipo: TipoNovo;
  area: string;
  criar: (i: Item, area: string) => void;
  fechar: () => void;
  celular: boolean;
  forma: FormaMedida;
}) {
  const hab = tipo === 'habito',
    restam = useContext(Restam);
  const campo = useRef<HTMLInputElement>(null);
  const [t, setT] = useState(() => tarefaVazia(area));
  /** `undefined`: ainda não escolheu, vale o que estiver escrito no nome. */
  const [m, setM] = useState<Medida | null | undefined>(undefined);
  const [freq, setFreq] = useState(() => porSemana(5, restam));
  const [icone, setIcone] = useState<NomeIconeArea>('flame');
  const [lembrete, setLembrete] = useState<HabitReminder | undefined>(undefined);
  const { dia } = janelaMes();
  const med = m !== undefined ? m : (!hab && lerMedida(t.titulo)) || null;
  const mudar = (c: Partial<Tarefa>) => setT((x) => ({ ...x, ...c }));
  const pronto = !!t.titulo.trim() && (!med || med.livre || med.meta > 0);
  const enviar = () => {
    const titulo = t.titulo.trim();
    if (!titulo) return fechar();
    if (!pronto) return;
    const base = {
      id: id(),
      titulo,
      feito: 0,
      log: [],
      prio: t.prio,
      prazo: t.prazo,
      plano: t.plano,
      tempo: t.tempo,
      desde: dia,
      ...(hab && lembrete ? { lembrete } : {}),
    };
    criar(
      hab && med?.livre
        ? {
            ...base,
            tipo: 'habito',
            livre: true,
            compromisso: med.meta,
            unidade: med.un || 'vezes',
            icone,
            porDia: { meta: 0, un: med.un || 'vezes', passo: med.passo },
          }
        : hab
          ? {
              ...base,
              tipo: 'habito',
              compromisso: Math.min(freq || 1, restam),
              unidade: 'dias',
              icone,
              porDia: med ?? undefined,
            }
          : med
            ? {
                ...base,
                tipo: 'quantidade',
                compromisso: med.meta,
                unidade: med.un || 'vezes',
                passo: med.passo,
              }
            : { ...base, tipo: 'tarefa', compromisso: 1 },
      t.area,
    );
    setT(tarefaVazia(area));
    setM(undefined);
    setLembrete(undefined);
    campo.current?.focus();
  };
  return (
    <div
      className="cr cr--linha mn-criador"
      role="group"
      aria-label={NOMES[tipo][1]}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          fechar();
        }
        if (e.key === 'Enter' && (e.target as HTMLElement).className === 'md-num') enviar();
      }}
    >
      <div className="cr-campo">
        <span className="cr-mais">
          {hab ? (
            <IconeDeArea nome={icone} tamanho={16} estilo="contorno" />
          ) : med ? (
            <Anelzinho />
          ) : (
            <GlifoStatus s="todo" />
          )}
        </span>
        <input
          ref={campo}
          autoFocus
          value={t.titulo}
          aria-label={NOMES[tipo][2]}
          placeholder={hab ? 'Novo hábito' : 'Nova tarefa'}
          onChange={(e) => mudar({ titulo: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              enviar();
            }
          }}
        />
        <Botao tamanho="pequeno" className="cr-criar" desativado={!pronto} aoPressionar={enviar}>
          Criar
        </Botao>
        <button type="button" className="nb md-fecha" aria-label="Fechar" onClick={fechar}>
          <Icone nome="x" tamanho={15} />
        </button>
      </div>
      <Como m={med} por={setM} celular={celular} dia={hab} forma={forma} />
      <Props
        t={t}
        mudar={mudar}
        celular={celular}
        ids={hab ? ['area'] : ['area', 'prio', 'prazo', 'plano', 'tempo']}
      >
        {hab && (
          <>
            {!med?.livre && (
              <Painel
                rotulo="Frequência"
                titulo="Quantos dias no mês"
                largura={230}
                alinhar="esquerda"
                folha={celular}
                gatilho={
                  <Gat className="cr-chip">
                    <Icone nome="cal" tamanho={13} />
                    <span className="cr-chip-txt">
                      {freq === 1 ? '1 dia' : `${freq} dias`} no mês
                    </span>
                  </Gat>
                }
              >
                {(f) => (
                  <>
                    {FREQ.map(([n, r]) => {
                      const d = porSemana(n, restam);
                      return (
                        <Op
                          key={n}
                          rotulo={r}
                          extra={
                            <small className="md-nota">
                              {d} {d === 1 ? 'dia' : 'dias'}
                            </small>
                          }
                          radio
                          marcado={freq === d}
                          aoPressionar={() => {
                            setFreq(d);
                            f();
                          }}
                        />
                      );
                    })}
                    <label className="md-outro">
                      Outro{' '}
                      <Num
                        v={freq}
                        por={(n) => setFreq(Math.min(restam, Math.round(n)))}
                        rotulo="Dias no mês"
                      />{' '}
                      dias no mês
                    </label>
                  </>
                )}
              </Painel>
            )}
            <Painel
              rotulo="Lembrete"
              titulo="Lembrete"
              largura={368}
              alinhar="esquerda"
              folha={celular}
              gatilho={
                <Gat className="cr-chip">
                  <Icone nome="bell" tamanho={13} />
                  <span className="cr-chip-txt">
                    {lembrete ? resumoHabito(lembrete) : 'Lembrete'}
                  </span>
                </Gat>
              }
            >
              {() => <OpsLembreteHabito r={lembrete} aoMudar={setLembrete} />}
            </Painel>
            <Painel
              rotulo="Ícone"
              titulo="Ícone"
              largura={276}
              alinhar="esquerda"
              folha={celular}
              gatilho={
                <Gat className="cr-chip">
                  <IconeDeArea nome={icone} tamanho={13} estilo="contorno" />
                  Ícone
                </Gat>
              }
            >
              {(f) => (
                <div className="md-icones">
                  {ICONES_DE_AREA.map(([n, r]) => (
                    <button
                      key={n}
                      type="button"
                      className="nb"
                      aria-label={r}
                      title={r}
                      aria-pressed={n === icone}
                      onClick={() => {
                        setIcone(n);
                        f();
                      }}
                    >
                      <IconeDeArea nome={n} tamanho={18} estilo="contorno" />
                    </button>
                  ))}
                </div>
              )}
            </Painel>
          </>
        )}
      </Props>
    </div>
  );
}

/** Os começos possíveis; o criador abre no lugar. */
export function Adicionar({
  area,
  criar,
  celular,
  forma,
}: {
  area: string;
  criar: (i: Item) => void;
  celular: boolean;
  forma: FormaMedida;
}) {
  const [tipo, setTipo] = useState<TipoNovo | null>(null);
  if (tipo)
    return (
      <Criador
        key={tipo}
        tipo={tipo}
        area={area}
        criar={criar}
        fechar={() => setTipo(null)}
        celular={celular}
        forma={forma}
      />
    );
  return (
    <div className="mn-add">
      {(['tarefa', 'habito'] as const).map((x) => (
        <button key={x} type="button" className="nb" onClick={() => setTipo(x)}>
          <Icone nome="plus" tamanho={14} />
          {NOMES[x][0]}
        </button>
      ))}
    </div>
  );
}
