/**
 * Raiz do app: sessão (login), carga inicial (/me, áreas, tarefas), sincronização otimista das tarefas,
 * preferências salvas na conta e o tema. A tela em si é a do protótipo aprovado (`tela/`).
 */
import { logicalDay } from '@geg/domain';
import type { CategoryDto, UserPreferences } from '@geg/schemas';
import { Alerta, GegProvider, Vazio } from '@geg-labs/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GrupoAreas } from './Areas';
import { Login } from './Login';
import { areaDe, tarefasDe, type Hoje } from './dados/adaptar';
import { api, ErroApi, quandoSair } from './dados/api';
import { configDe, patchPreferencias, principaisDe } from './dados/preferencias';
import { Sincronizador } from './dados/sincronizar';
import { perfilCom } from './marca/cores';
import { App, type Largura } from './tela/App';
import { Mes } from './tela/mes/mes';
import { OBJETIVOS_EXEMPLO, PROXIMO_EXEMPLO } from './tela/mes/exemplo';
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

/** Recarga do servidor mantendo a ordem local (a cópia duplicada continua logo abaixo da original). */
function naOrdemDe(local: Tarefa[], doServidor: Tarefa[]): Tarefa[] {
  const pos = new Map(local.map((t, i) => [t.id, i]));
  const ordenar = (ts: Tarefa[], ref: Map<string, number>) =>
    [...ts].sort((a, b) => (ref.get(a.id) ?? -1) - (ref.get(b.id) ?? -1));
  return ordenar(doServidor, pos).map((t) => {
    const velha = local.find((x) => x.id === t.id);
    if (!t.filhos || !velha?.filhos) return t;
    return { ...t, filhos: ordenar(t.filhos, new Map(velha.filhos.map((f, i) => [f.id, i]))) };
  });
}

/** Rede da carga inicial: a sessão, as áreas e as tarefas. */
async function buscar() {
  const [eu, listaAreas, lista] = await Promise.all([api.eu(), api.areas(), api.tarefas()]);
  return { eu, listaAreas, lista };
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
  const sinc = useRef<Sincronizador | null>(null);
  const atual = useRef<Tarefa[]>([]);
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
        const { eu, listaAreas, lista } = await (adiantada ?? buscar());
        aplicarAreas(listaAreas);
        const hoje: Hoje = {
          dia: logicalDay(Date.now(), eu.timezone, eu.dayStart),
          weekStart: eu.weekStart,
        };
        definirHoje(hoje.dia, hoje.weekStart);
        diaCarregado.current = { dia: hoje.dia, tz: eu.timezone, dayStart: eu.dayStart };
        const ts = tarefasDe(hoje, lista);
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
            atual.current = doServidor;
            setTarefasEstado(doServidor);
            setAviso('Não deu para salvar · a lista voltou ao que está salvo; tente de novo');
          },
        });
        const c = configDe(eu.preferences);
        const p = principaisDe(eu.preferences);
        salvas.current = { cfg: c, principais: p };
        setCfg(c);
        setPrincipais(p);
        setEstado({ fase: 'pronto', hoje, prefs: eu.preferences });
      } catch (e) {
        if (!(e instanceof ErroApi && e.status === 401)) setEstado({ fase: 'erro' });
      }
    },
    [aplicarAreas],
  );

  useEffect(() => {
    quandoSair(() => setEstado({ fase: 'login' }));
    void carregar();
  }, [carregar]);

  // Virou o dia com o app aberto: as datas relativas mudam, então recarrega (sem gravações pendentes).
  useEffect(() => {
    const ver = () => {
      const d = diaCarregado.current;
      if (document.visibilityState !== 'visible' || !d || sinc.current?.ocupado) return;
      if (logicalDay(Date.now(), d.tz, d.dayStart) !== d.dia) void carregar();
    };
    document.addEventListener('visibilitychange', ver);
    const x = setInterval(ver, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', ver);
      clearInterval(x);
    };
  }, [carregar]);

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

  const sair = async () => {
    await api.sair().catch(() => {});
    setEstado({ fase: 'login' });
  };

  const tema = cfg?.tema ?? 'escuro';
  const cor = cfg?.cor ?? 'laranja';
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
          setTarefas={setTarefas}
          cfg={cfg}
          mudar={(m) => setCfg((c) => (c ? { ...c, ...m } : c))}
          principais={principais}
          mudarPrincipais={setPrincipais}
          sair={() => void sair()}
          areas={<GrupoAreas areas={areas} mudou={carregarAreas} celular={larg === 'celular'} />}
          comInicio
          mes={
            <Mes
              larg={larg}
              objetivos={OBJETIVOS_EXEMPLO}
              proximo={PROXIMO_EXEMPLO}
              aviso={
                <Alerta
                  tom="info"
                  titulo="Tela provisória, com dados de exemplo"
                  className="ms-exemplo"
                >
                  Os objetivos do mês ainda não são salvos na conta. O que você marcar aqui some ao
                  recarregar.
                </Alerta>
              }
            />
          }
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
