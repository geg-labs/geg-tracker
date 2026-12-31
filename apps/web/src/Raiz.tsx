/**
 * Raiz do app: sessão (login), carga inicial (/me, áreas, tarefas), sincronização otimista das tarefas,
 * preferências salvas na conta e o tema. A tela em si é a do protótipo aprovado (`tela/`).
 */
import { logicalDay } from '@geg/domain';
import type { CategoryDto, UserPreferences } from '@geg/schemas';
import { GegProvider, Vazio } from '@geg-labs/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GrupoAgenda } from './Agenda';
import { GrupoAreas } from './Areas';
import { Login } from './Login';
import { Abertura, comAbertura, corGuardada, guardarCor } from './abertura/abertura';
import { areaDe, tarefasDe, type Hoje } from './dados/adaptar';
import {
  esquecerAgenda,
  lerAgenda,
  lerVoltaDoEndereco,
  terminarVolta,
  voltouDoGoogle,
} from './dados/agenda';
import { Historico } from './dados/historico';
import { api, ErroApi, quandoSair } from './dados/api';
import { Conta, lerAntigas } from './dados/conta';
import { configDe, patchPreferencias, principaisDe } from './dados/preferencias';
import { Sincronizador } from './dados/sincronizar';
import { CORES, perfilCom } from './marca/cores';
import { aparenciaNosWidgets, barras, NATIVO, ouvirAgenda, pedirAvisos } from './nativo/nativo';
import { App } from './tela/App';
import type { Largura } from './tela/linhas';
import { Habitos } from './tela/mes/habitos';
import { horaDeDecidir, HoraDeDecidir } from './tela/mes/do-plano';
import { ordenarAnos } from './tela/mes/anual';
import { naOrdem, type Ordem } from './tela/mes/dados';
import { MesNovo } from './tela/mes/mes';
import type { ObjetivoDaTarefa } from './tela/ao-lado';
import { objetivoDaTarefa } from './tela/mes/ligacao';
import { IrRevisao } from './tela/mes/pecas';
import { REV, Revisao, type Ligar, type Rev } from './tela/mes/revisao';
import type { Destino } from './tela/app-shell';
import type { Config } from './tela/configuracoes';
import { definirAreas, type Tarefa } from './tela/dados';
import { definirHoje, type ConfigPrincipais } from './tela/visoes';

/** Celular abaixo de 600 px (mesmo corte em que o DS troca a barra inferior pela lateral). */
function useLargura(): Largura {
  const q = '(max-width: 599px)';
  const [cel, setCel] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const f = () => setCel(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return cel ? 'celular' : 'desktop';
}

/** Cor de fundo pintada no alto da tela, sob a barra de status (sem contar a abertura). */
function fundoDoTopo(): string {
  const e = document.elementsFromPoint(window.innerWidth / 2, 2).find((x) => {
    return (
      !x.closest('.ab') &&
      !/^(transparent|rgba\(.*, 0\))$/.test(getComputedStyle(x).backgroundColor)
    );
  });
  return getComputedStyle(e ?? document.body).backgroundColor;
}

/** Recarga do servidor mantendo a ordem local (a cópia duplicada continua logo abaixo da original). */
function naOrdemDe(local: Tarefa[], doServidor: Tarefa[]): Tarefa[] {
  const pos = new Map(local.map((t, i) => [t.id, i]));
  const ordenar = (ts: Tarefa[], ref: Map<string, number>) =>
    [...ts].sort((a, b) => (ref.get(a.id) ?? -1) - (ref.get(b.id) ?? -1));
  return ordenar(doServidor, pos).map((t) => {
    const velha = local.find((x) => x.id === t.id);
    return t.filhos && velha?.filhos ? { ...t, filhos: naOrdemDe(velha.filhos, t.filhos) } : t;
  });
}

/** Rede da carga inicial: a sessão, as áreas, as tarefas e os hábitos e objetivos. */
async function buscar() {
  const [eu, listaAreas, lista, plano] = await Promise.all([
    api.eu(),
    api.areas(),
    api.tarefas(),
    api.plano(),
  ]);
  return { eu, listaAreas, lista, plano };
}

type Estado =
  | { fase: 'carregando' }
  | { fase: 'login' }
  | { fase: 'erro' }
  | { fase: 'pronto'; hoje: Hoje; prefs: UserPreferences };

export function Raiz() {
  const [estado, setEstado] = useState<Estado>({ fase: 'carregando' });
  const [tarefas, setTarefasEstado] = useState<Tarefa[]>([]);
  const [areas, setAreas] = useState<CategoryDto[]>([]);
  const [cfg, setCfg] = useState<Config | null>(null);
  const [principais, setPrincipais] = useState<ConfigPrincipais | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  /** A Revisão guarda aba, mês, medida e filtro: os atalhos chegam na parte certa. */
  const [rev, setRev] = useState<Rev>(REV);
  const [, redesenhar] = useState(0);
  /** Abertura animada: só na primeira carga do app Android e do site instalado. */
  const [abertura, setAbertura] = useState<'toca' | 'sai' | null>(() =>
    comAbertura() ? 'toca' : null,
  );
  const conta = useRef<Conta | null>(null);
  const sinc = useRef<Sincronizador | null>(null);
  const atual = useRef<Tarefa[]>([]);
  const historico = useRef(new Historico());
  const diaCarregado = useRef<{ dia: string; tz: string; dayStart: string } | null>(null);
  const salvas = useRef<{ cfg: Config; principais: ConfigPrincipais } | null>(null);
  const larg = useLargura();

  const aplicarAreas = useCallback((lista: CategoryDto[]) => {
    const todas = lista.map(areaDe);
    definirAreas(
      todas.filter((_, i) => lista[i]!.archivedAt == null),
      todas,
    );
    setAreas(lista);
  }, []);
  const carregarAreas = useCallback(async () => aplicarAreas(await api.areas()), [aplicarAreas]);
  /** Começa a carga já no login, em paralelo com a animação de entrar. */
  const preCarga = useRef<ReturnType<typeof buscar> | null>(null);

  const carregar = useCallback(
    async (adiantada?: ReturnType<typeof buscar> | null) => {
      setEstado({ fase: 'carregando' });
      try {
        const { eu, listaAreas, lista, plano } = await (adiantada ?? buscar());
        aplicarAreas(listaAreas);
        const hoje: Hoje = {
          dia: logicalDay(Date.now(), eu.timezone, eu.dayStart),
          weekStart: eu.weekStart,
        };
        definirHoje(hoje.dia, hoje.weekStart);
        diaCarregado.current = { dia: hoje.dia, tz: eu.timezone, dayStart: eu.dayStart };
        const ts = tarefasDe(hoje, lista);
        historico.current.limpar();
        atual.current = ts;
        setTarefasEstado(ts);
        sinc.current = new Sincronizador(hoje, ts, {
          recarregada: (doServidor, base) => {
            if (atual.current !== base) return;
            const ordenadas = naOrdemDe(base, doServidor);
            sinc.current?.definirBase(ordenadas);
            atual.current = ordenadas;
            setTarefasEstado(ordenadas);
          },
          falhou: (doServidor) => {
            historico.current.limpar();
            atual.current = doServidor;
            setTarefasEstado(doServidor);
            setAviso('Não deu para salvar · a lista voltou ao que está salvo; tente de novo');
          },
        });
        conta.current?.parar();
        conta.current = new Conta(
          plano,
          () => ({
            dia: hoje.dia,
            agora: Date.now(),
            diaDe: (ms) => logicalDay(ms, eu.timezone, eu.dayStart),
          }),
          {
            tarefas: () => atual.current,
            setTarefas: (f) => mudarTarefas.current(f),
            ocupado: () => sinc.current?.ocupado ?? false,
            mudou: () => redesenhar((n) => n + 1),
            avisar: setAviso,
          },
        );
        const esta = conta.current;
        // O histórico não segura a tela: só a Revisão e os meses fechados precisam dele.
        void (async () => {
          for (let k = 0; k < 3 && conta.current === esta; k++) {
            const ts = await lerAntigas(hoje).catch(() => null);
            if (ts) return void (conta.current === esta && ts.length && esta.comAntigas(ts));
            await new Promise((r) => setTimeout(r, 8000));
          }
        })();
        const c = configDe(eu.preferences);
        const p = principaisDe(eu.preferences);
        salvas.current = { cfg: c, principais: p };
        setCfg(c);
        setPrincipais(p);
        setEstado({ fase: 'pronto', hoje, prefs: eu.preferences });
        // Marcado no site, e este celular ainda não perguntou se pode avisar.
        if (lista.tasks.some((t) => t.reminder) || plano.trackers.some((t) => t.reminder))
          pedirAvisos('se-nunca');
      } catch (e) {
        if (!(e instanceof ErroApi && e.status === 401)) setEstado({ fase: 'erro' });
      }
    },
    [aplicarAreas],
  );

  useEffect(() => {
    quandoSair(() => {
      esquecerAgenda();
      setEstado({ fase: 'login' });
    });
    if (NATIVO) ouvirAgenda(voltouDoGoogle);
    else lerVoltaDoEndereco();
    void carregar();
  }, [carregar]);

  // Virou o dia com o app aberto: as datas relativas mudam, então recarrega (sem gravações pendentes).
  useEffect(() => {
    const ver = () => {
      const d = diaCarregado.current;
      // Saindo do app: o que ainda espera na fila vai agora.
      if (document.visibilityState !== 'visible') return void conta.current?.enviar();
      if (!d || sinc.current?.ocupado || conta.current?.ocupado) return;
      if (logicalDay(Date.now(), d.tz, d.dayStart) !== d.dia) void carregar();
    };
    const voltou = () => {
      if (document.visibilityState !== 'visible') return;
      // No Android, um widget pode ter registrado algo agora mesmo.
      const aPartirDe = NATIVO ? 1500 : 60_000;
      void sinc.current?.atualizar(aPartirDe);
      void conta.current?.atualizar(aPartirDe);
      if (conta.current) void lerAgenda(10 * 60_000);
    };
    document.addEventListener('visibilitychange', ver);
    document.addEventListener('visibilitychange', voltou);
    const x = setInterval(ver, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', ver);
      document.removeEventListener('visibilitychange', voltou);
      clearInterval(x);
    };
  }, [carregar]);

  // Google Agenda: a tela não espera por ele. Se a pessoa está voltando da autorização, termina a ligação.
  const aberta = estado.fase === 'pronto';
  useEffect(() => {
    if (!aberta) return;
    void lerAgenda();
    return terminarVolta(setAviso);
  }, [aberta]);

  // Aviso de erro some sozinho.
  useEffect(() => {
    if (!aviso) return;
    const x = setTimeout(() => setAviso(null), 6000);
    return () => clearTimeout(x);
  }, [aviso]);

  // Preferências: salva só o que mudou, um instante depois da última mudança.
  useEffect(() => {
    if (!cfg || !principais || !salvas.current) return;
    const x = setTimeout(() => {
      const antes = salvas.current!;
      const patch = patchPreferencias(antes.cfg, cfg, antes.principais, principais);
      if (!Object.keys(patch).length) return;
      salvas.current = { cfg, principais };
      api
        .preferencias(patch)
        .catch(() => setAviso('Não deu para salvar a preferência · tente de novo'));
    }, 400);
    return () => clearTimeout(x);
  }, [cfg, principais]);

  const setTarefas = useCallback((f: (ts: Tarefa[]) => Tarefa[]) => {
    const novo = f(atual.current);
    if (novo === atual.current) return;
    atual.current = novo;
    setTarefasEstado(novo);
    sinc.current?.mudou(novo);
  }, []);
  const mudarTarefas = useRef(setTarefas);
  /** Só o que se faz em Início e Tarefas: a tarefa de um objetivo muda junto com ele, e não se desfaz sozinha. */
  const mudarNaTela = useCallback(
    (f: (ts: Tarefa[]) => Tarefa[]) => {
      const antes = atual.current;
      setTarefas(f);
      historico.current.anotar(antes, atual.current);
    },
    [setTarefas],
  );
  const historia = useMemo(() => {
    const andar = (qual: 'desfazer' | 'refazer') => () => {
      const r = historico.current[qual](atual.current);
      if (r) setTarefas(() => r.ts);
      return r?.nome ?? null;
    };
    return { desfazer: andar('desfazer'), refazer: andar('refazer') };
  }, [setTarefas]);

  const mudarRev = (m: Partial<Rev>) => setRev((r) => ({ ...r, ...m }));
  /** O Início pediu para decidir o mês seguinte: Objetivos abre já nisso. */
  const decidirJa = useRef(false);
  /** O objetivo que se pediu para ver a partir de uma tarefa. */
  const verObj = useRef<ObjetivoDaTarefa | undefined>(undefined);
  /** O que Hábitos, Objetivos e Revisão dividem; `ir` troca de tela. */
  const ordemDe = (k: 'ordemAnos' | 'ordemMes') => ({
    modo: (cfg?.prefs[k] ?? 'prioridade') as Ordem,
    mudar: (m: Ordem) => setCfg((c) => (c ? { ...c, prefs: { ...c.prefs, [k]: m } } : c)),
  });
  const ligar = (ir: (d: Destino) => void): Ligar => {
    const dados = conta.current!.dados(),
      ordem = { ano: ordemDe('ordemAnos'), mes: ordemDe('ordemMes') },
      doMes = ordem.mes.modo === 'manual' ? naOrdem : <T,>(xs: T[]) => xs;
    return {
      dados: {
        ...dados,
        objs: doMes(dados.objs),
        jan: doMes(dados.jan),
        anos: ordenarAnos(dados.anos, ordem.ano.modo),
      },
      ordem,
      rev,
      mudar: mudarRev,
      chegou: () => void conta.current?.atualizar(2000),
      ir,
      ver: { objetivo: verObj.current, viu: () => void (verObj.current = undefined) },
      decidir: { ja: decidirJa.current, abriu: () => void (decidirJa.current = false) },
      abrir: (aba, ver) => {
        setRev((r) => ({ ...r, aba, ver: ver ? { ...r.ver, [aba]: ver } : r.ver }));
        ir('revisao');
      },
    };
  };

  const sair = async () => {
    await conta.current?.enviar();
    conta.current?.parar();
    await api.sair().catch(() => {});
    esquecerAgenda();
    setEstado({ fase: 'login' });
  };

  const tema = cfg?.tema ?? 'escuro';
  const cor = cfg?.cor ?? corGuardada();
  useEffect(() => {
    if (cfg) guardarCor(cfg.cor);
  }, [cfg?.cor]);
  // No Android, as barras do sistema acompanham o que está encostado nelas.
  useEffect(() => {
    if (!NATIVO) return;
    if (abertura === 'toca') return barras(CORES[corGuardada()].base, true);
    const x = requestAnimationFrame(() => barras(fundoDoTopo(), tema === 'escuro'));
    return () => cancelAnimationFrame(x);
  }, [abertura, tema, cor, estado.fase]);
  // Os widgets do Android usam as cores do app.
  useEffect(() => {
    if (!NATIVO || !cfg) return;
    void import('./nativo/widgets').then((w) =>
      aparenciaNosWidgets(
        w.aparenciaDosWidgets(
          cor,
          tema,
          areas.flatMap((a) => a.color ?? []),
        ),
      ),
    );
  }, [cor, tema, areas, !cfg]);
  const perfil = useMemo(() => perfilCom(cor), [cor]);
  return (
    <GegProvider perfil={perfil} tema={tema} className="pagina">
      {estado.fase === 'login' && (
        <Login
          autenticou={() => {
            preCarga.current = buscar();
            preCarga.current.catch(() => {});
          }}
          entrou={() => {
            void carregar(preCarga.current);
            preCarga.current = null;
          }}
        />
      )}
      {estado.fase === 'carregando' && <div className="carregando" aria-busy="true" />}
      {estado.fase === 'erro' && (
        <div className="em-breve">
          <Vazio
            titulo="Não deu para carregar"
            texto="Verifique a conexão e recarregue a página."
          />
        </div>
      )}
      {estado.fase === 'pronto' && cfg && principais && (
        <App
          larg={larg}
          tarefas={tarefas}
          setTarefas={mudarNaTela}
          historia={historia}
          cfg={cfg}
          mudar={(m) => setCfg((c) => (c ? { ...c, ...m } : c))}
          principais={principais}
          mudarPrincipais={setPrincipais}
          sair={() => void sair()}
          areas={
            <>
              <GrupoAreas areas={areas} mudou={carregarAreas} celular={larg === 'celular'} />
              <GrupoAgenda />
            </>
          }
          comInicio
          gostos={{
            xs: conta.current!.visao().gostos,
            por: (f) => conta.current!.dados().setGostos(f),
          }}
          objetivos={{
            de: (id) => objetivoDaTarefa(conta.current!.dados(), id),
            ver: (o) => void (verObj.current = o),
          }}
          noInicio={(ir) =>
            horaDeDecidir(conta.current!.dados()) && (
              <HoraDeDecidir
                aoPressionar={() => {
                  decidirJa.current = true;
                  ir('mes');
                }}
              />
            )
          }
          noTitulo={(ir) => (
            <IrRevisao
              de="das tarefas"
              ir={() => {
                mudarRev({ mes: 0 });
                ligar(ir).abrir('tarefas');
              }}
            />
          )}
          telas={{
            mes: (ir) => <MesNovo larg={larg} medida="icone" ligar={ligar(ir)} />,
            habitos: (ir) => <Habitos larg={larg} medida="icone" ligar={ligar(ir)} />,
            revisao: (ir) => <Revisao larg={larg} {...ligar(ir)} />,
          }}
        />
      )}
      {abertura && (
        <Abertura
          carregou={estado.fase !== 'carregando'}
          saindo={() => setAbertura('sai')}
          fim={() => setAbertura(null)}
        />
      )}
      {aviso && (
        <div className="aviso-erro" role="alert">
          {aviso}
        </div>
      )}
    </GegProvider>
  );
}
