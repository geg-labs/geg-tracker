/* Rodada 3: cinco evoluções da L (Três momentos). O que muda entre elas é onde fica o que não é a lista de hoje. */
import { useState, type ReactNode } from 'react';
import { Icone } from '@geg-labs/react';
import { dataLonga, diaDe } from '../../src/tela/inicio/pecas';
import { DIAS } from '../../src/tela/visoes';
import { Mai, nomeDia } from './combinado';
import { Txt, type Dia } from './dia';
import { HabAneis, HabColunas, HabLinhas, HabNiveis, resumoHabs, SemanaComHabitos } from './habitos3';
import { DoDia, Encaixe, Entrada, Faixa, Feitas, Plano, Replanejar, Resumo, Secao, semanaDe, Tarefas, Tempos, useR3, Vencem, type Foco, type R3 } from './nucleo3';

type P = { d: Dia; verSemana: () => void };
const Topo = ({ r, children, rel = 0 }: { r: R3; children?: ReactNode; rel?: number }) => (
  <header className="r-topo">
    <div>
      <h2>{dataLonga(rel)}</h2>
      {r.d.eventos.length > 0 && rel === 0 && <p className="r-eventos">{r.d.eventos.map((e) => e.titulo).join(' · ')}</p>}
      <Resumo r={r} />
    </div>
    {children}
  </header>
);
const Voltar = ({ r }: { r: R3 }) => <Txt aoClicar={() => r.setSel(0)}>Voltar para hoje</Txt>;
const Habitos = ({ r, children }: { r: R3; children: ReactNode }) => <Secao titulo="Hábitos" classe="r-habs" lado={<small className="r-cabe">{resumoHabs(r.hs)}</small>}>{children}</Secao>;

/* ================================================================== M · Uma coluna */
export function UmaColuna({ d, verSemana }: P) {
  const r = useR3(d, verSemana);
  return (
    <main className="r r-m">
      <Topo r={r}><Faixa r={r} /></Topo>
      {r.sel !== 0 ? <DoDia key={r.sel} r={r} rel={r.sel} lado={<Voltar r={r} />} /> : (
        <>
          <Plano r={r}>{!r.foco && <Entrada r={r} />}</Plano>
          <Vencem r={r} />
          <Replanejar r={r} recolhe={r.feitas.length > 1} />
          {!r.foco && <Habitos r={r}><HabLinhas hs={r.hs} celular={r.celular} /></Habitos>}
          <Feitas r={r} />
          {r.fim && <DoDia r={r} rel={1} />}
        </>
      )}
    </main>
  );
}

/* ================================================================== N · Margem viva */
export function MargemViva({ d, verSemana }: P) {
  const r = useR3(d, verSemana);
  const dia = r.sel || 1;
  return (
    <div className="r r-n">
      <main>
        <Topo r={r} />
        <Plano r={r}>{!r.foco && <Entrada r={r} />}</Plano>
        <Vencem r={r} />
        <Replanejar r={r} recolhe={r.feitas.length > 1} />
        <Feitas r={r} />
      </main>
      <aside aria-label="Semana e hábitos">
        <SemanaComHabitos hs={r.hs} celular={r.celular} dias={semanaDe(r)} sel={dia} escolher={(x) => r.setSel(x)} soltar={r.m.soltar} />
        <DoDia key={dia} r={r} rel={dia} estreita />
        <Txt aoClicar={verSemana}>Abrir a semana</Txt>
      </aside>
    </div>
  );
}

/* ================================================================== O · Gaveta */
type Aba = 'replanejar' | 'dias' | 'tempo';
export function Gaveta({ d, verSemana }: P) {
  const r = useR3(d, verSemana);
  const [aba, setAba] = useState<Aba | null>(() => (r.replanejar.length && r.feitas.length < 2 ? 'replanejar' : r.fim ? 'dias' : null));
  const [min, setMin] = useState<number | null>(30);
  // Sem pendências, o planejamento acabou: a gaveta fecha sozinha e a lista ganha a largura.
  const vista = aba === 'replanejar' && !r.replanejar.length ? null : aba;
  const B = (k: Aba, t: string, icone: 'refresh' | 'cal' | 'timer', n = 0) => (
    <button type="button" aria-pressed={vista === k} onClick={() => setAba(vista === k ? null : k)}><Icone nome={icone} tamanho={16} />{t}{n > 0 && <small>{n}</small>}</button>
  );
  return (
    <div className="r r-o" data-aberta={vista ? '' : undefined}>
      <main>
        <Topo r={{ ...r, setFoco: (f) => (f === 'replanejar' ? setAba('replanejar') : r.setFoco(f)) }}>
          <nav className="r-abas" aria-label="Planejamento">
            {r.replanejar.length > 0 && B('replanejar', 'Replanejar', 'refresh', r.replanejar.length)}
            {B('dias', 'Próximos dias', 'cal')}
            {B('tempo', 'Tempo livre', 'timer')}
          </nav>
        </Topo>
        <HabAneis hs={r.hs} celular={r.celular} />
        <Plano r={r}>{!r.foco && <Entrada r={r} tempo={false} />}</Plano>
        <Vencem r={r} />
        <Feitas r={r} />
      </main>
      <aside aria-label="Gaveta" inert={!vista}>
        {vista && (
          <div key={vista}>
            <button type="button" className="r-bt r-fecha" aria-label="Fechar gaveta" onClick={() => setAba(null)}><Icone nome="x" tamanho={16} /></button>
            {vista === 'replanejar' && <Replanejar r={{ ...r, foco: null, mostra: () => true }} estreita max={12} />}
            {vista === 'dias' && <>{[1, 2, 3, 4, 5].map((n) => <DoDia key={n} r={r} rel={n} estreita />)}<Txt aoClicar={verSemana}>Abrir a semana</Txt></>}
            {vista === 'tempo' && <Secao titulo="Quanto tempo você tem?"><Tempos min={min} setMin={setMin} />{min != null && <Encaixe r={r} min={min} estreita />}</Secao>}
          </div>
        )}
      </aside>
    </div>
  );
}

/* ================================================================== P · Em andamento */
export function DiaEmAndamento({ d, verSemana }: P) {
  const r = useR3(d, verSemana);
  const [semSugestao, setSem] = useState(false);
  const sug = !semSugestao && !r.fazendo.length && !r.foco ? r.plano.find((x) => !r.tarefa(x).filhos?.length && !d.saindo.has(x.id)) : undefined;
  const F = (f: Foco | null, t: string, n: number) => (n > 0 || f == null) && (
    <li><button type="button" aria-pressed={r.foco === f && r.sel === 0} onClick={() => { r.setSel(0); r.setFoco(f); }}><span>{t}</span><b>{n || ''}</b></button></li>
  );
  return (
    <div className="r r-p">
      <aside aria-label="Resumo do dia">
        <header className="r-andar">
          <h2><small>{r.sel === 0 ? 'Hoje' : r.sel === -1 ? 'Ontem' : r.sel === 1 ? 'Amanhã' : DIAS[diaDe(r.sel).getDay()]}</small>{diaDe(r.sel).getDate()} de {['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][diaDe(r.sel).getMonth()]}</h2>
          <button type="button" className="r-bt" aria-label="Dia anterior" onClick={() => r.setSel(r.sel - 1)}>‹</button>
          <button type="button" className="r-bt" aria-label="Próximo dia" onClick={() => r.setSel(r.sel + 1)}>›</button>
        </header>
        <ul className="r-filtros" aria-label="Mostrar">
          {F(null, 'Tudo de hoje', 0)}
          {F('plano', 'No plano', r.plano.length)}
          {F('vencem', 'Vence hoje', r.vencem.length)}
          {F('replanejar', 'Para replanejar', r.replanejar.length)}
          {F('feitas', 'Feitas', r.feitas.length)}
        </ul>
        <Habitos r={r}><HabNiveis hs={r.hs} celular={r.celular} /></Habitos>
      </aside>
      <main>
        {r.sel !== 0 ? <DoDia key={r.sel} r={r} rel={r.sel} lado={<Voltar r={r} />} /> : (
          <>
            {r.fazendo.length > 0 && r.mostra('plano') && <Secao titulo="Fazendo agora" classe="r-agora"><Tarefas xs={r.fazendo} r={r} rotulo="Fazendo agora" /></Secao>}
            {sug && (
              <p className="r-sugestao">
                <span>Sugestão para começar: <b>{sug.titulo}</b></span>
                <button type="button" className="r-comecar" onClick={() => r.mudar(sug.id, { status: 'doing' })}>Começar</button>
                <Txt rotulo="Dispensar a sugestão" aoClicar={() => setSem(true)}>Dispensar</Txt>
              </p>
            )}
            <Plano r={r} sem={r.fazendo} titulo={r.fazendo.length ? 'Também no plano' : 'No plano de hoje'}>{!r.foco && <Entrada r={r} />}</Plano>
            <Vencem r={r} />
            <Replanejar r={r} recolhe={r.feitas.length > 1} />
            <Feitas r={r} />
            {r.fim && <DoDia r={r} rel={1} />}
          </>
        )}
      </main>
    </div>
  );
}

/* ================================================================== Q · Dias lado a lado */
export function DiasLadoALado({ d, verSemana }: P) {
  const r = useR3(d, verSemana);
  const [de, setDe] = useState(1);
  const [aba, setAba] = useState(0);
  const rep = r.replanejar.length > 0;
  const ver = (n: number) => !r.celular || aba === n;
  return (
    <div className="r r-q" data-rep={rep && !r.foco ? '' : undefined}>
      <Topo r={r} />
      {r.celular && (
        <nav className="r-abas" aria-label="Dias">
          {[0, 1, 2, 3].map((n) => <button key={n} type="button" aria-pressed={aba === n} onClick={() => { r.setFoco(null); setAba(n); }}>{Mai(nomeDia(n))}</button>)}
          {rep && <button type="button" aria-pressed={aba === -1} onClick={() => { r.setFoco(null); setAba(-1); }}>Replanejar<small>{r.replanejar.length}</small></button>}
        </nav>
      )}
      <div className="r-cols">
        {rep && (r.celular ? aba === -1 || r.foco === 'replanejar' : true) && <div className="r-antes"><Replanejar r={r} estreita={!r.celular} max={9} /></div>}
        {ver(0) && (
          <main>
            <Plano r={r} titulo="Hoje">{!r.foco && <Entrada r={r} />}</Plano>
            <Vencem r={r} />
            <Feitas r={r} />
          </main>
        )}
        {(!r.celular || aba > 0) && (
          <div className="r-depois">
            {!r.celular && <nav aria-label="Próximos dias"><button type="button" className="r-bt" aria-label="Dias anteriores" disabled={de === 1} onClick={() => setDe(de - 1)}>‹</button><Txt aoClicar={verSemana}>Semana</Txt><button type="button" className="r-bt" aria-label="Dias seguintes" onClick={() => setDe(de + 1)}>›</button></nav>}
            {(r.celular ? [aba] : [de, de + 1, de + 2]).map((n) => <DoDia key={n} r={r} rel={n} estreita={!r.celular} />)}
          </div>
        )}
      </div>
      {!r.foco && ver(0) && <Habitos r={r}><HabColunas hs={r.hs} celular={r.celular} /></Habitos>}
    </div>
  );
}
