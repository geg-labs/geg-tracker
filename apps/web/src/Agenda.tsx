/** Google Agenda nas Configurações gerais: conectar, escolher quais agendas aparecem e desconectar. */
import type { CalendarChoice } from '@geg/schemas';
import { Botao, Icone } from '@geg-labs/react';
import { useEffect, useState } from 'react';
import {
  agendas,
  conectarAgenda,
  conectarCelular,
  desconectarAgenda,
  escolherAgendas,
  lerAgenda,
  useAgenda,
} from './dados/agenda';
import { NATIVO } from './nativo/nativo';
import { Linha } from './tela/configuracoes';

const SO_LE =
  'O Início mostra os eventos de dia inteiro da sua agenda. O app só lê: não cria nem muda nada nela.';

/** As agendas da conta, cada uma com a sua caixa. Grava a cada toque. */
function Escolha({
  falhou,
  semPermissao,
}: {
  falhou: (s: string | null) => void;
  /** Não deu para ler a agenda do celular. */ semPermissao?: () => void;
}) {
  const [xs, setXs] = useState<CalendarChoice[] | null>(null);
  useEffect(() => {
    let vivo = true;
    agendas().then(
      (l) => vivo && setXs(l),
      () => {
        if (!vivo) return;
        if (semPermissao) return semPermissao();
        falhou('Não deu para ler as suas agendas · tente de novo');
        // Se o motivo for a autorização vencida, a linha passa a oferecer conectar de novo.
        void lerAgenda();
      },
    );
    return () => {
      vivo = false;
    };
  }, []);
  if (!xs) return <p className="cfg-texto" aria-busy="true" />;
  const alternar = (id: string) => {
    const novo = xs.map((x) => (x.id === id ? { ...x, chosen: !x.chosen } : x));
    setXs(novo);
    falhou(null);
    escolherAgendas(novo.filter((x) => x.chosen).map((x) => x.id)).catch(() => {
      setXs(xs);
      falhou('Não deu para salvar · tente de novo');
    });
  };
  return (
    <div className="ag-lista" role="group" aria-label="Agendas que aparecem">
      {xs.map((x) => (
        <button
          key={x.id}
          type="button"
          role="checkbox"
          aria-checked={x.chosen}
          className="ag-item"
          onClick={() => alternar(x.id)}
        >
          <span aria-hidden="true">{x.chosen && <Icone nome="check" tamanho={13} />}</span>
          {x.name}
        </button>
      ))}
    </div>
  );
}

export function GrupoAgenda() {
  const a = useAgenda();
  const [erro, setErro] = useState<string | null>(null);
  const [indo, setIndo] = useState(false);
  /** Ligada pelo celular, mas ele não deixa mais ler: volta o botão. */
  const [semPermissao, setSemPermissao] = useState(false);
  const doCelular = a.source === 'device';
  if (!a.available && !a.connected && !NATIVO) return null;
  const fazer = (f: () => Promise<unknown>, falha: string) => {
    setErro(null);
    setIndo(true);
    void f()
      .catch(() => setErro(falha))
      .finally(() => setIndo(false));
  };
  const deNovo = a.expired || (doCelular && semPermissao);
  const oferecer = !a.connected || deNovo;
  const peloCelular = async () => {
    const ok = await conectarCelular();
    setSemPermissao(!ok);
    if (!ok) setErro('Para conectar, permita que o app leia a agenda');
  };
  const texto = a.expired
    ? 'O Google encerrou a conexão, e os eventos pararam de atualizar.'
    : deNovo
      ? 'O app não consegue mais ler a agenda deste celular.'
      : !a.connected
        ? SO_LE
        : doCelular && !NATIVO
          ? 'Os eventos vêm da agenda do seu celular. As agendas que aparecem se escolhem no app do Android.'
          : 'Escolha as agendas que aparecem no Início. Só os eventos de dia inteiro entram.';
  return (
    <section className="cfg-grupo" aria-labelledby="cfg-agenda">
      <h3 id="cfg-agenda">Agenda</h3>
      <Linha
        titulo="Google Agenda"
        texto={texto}
        resumo={
          deNovo
            ? 'Precisa conectar de novo'
            : !a.connected
              ? 'Desligado'
              : doCelular
                ? 'Conectado pelo celular'
                : 'Conectado'
        }
      >
        {!oferecer && (!doCelular || NATIVO) && (
          <Escolha
            key={a.source}
            falhou={setErro}
            semPermissao={doCelular ? () => setSemPermissao(true) : undefined}
          />
        )}
        <div className="ag-botoes">
          {oferecer && NATIVO && (
            <Botao
              tamanho="pequeno"
              desativado={indo}
              aoPressionar={() => fazer(peloCelular, 'Não deu para conectar · tente de novo')}
            >
              Usar a agenda do celular
            </Botao>
          )}
          {oferecer && a.available && (
            <Botao
              tamanho="pequeno"
              variante={NATIVO ? 'contorno' : 'primario'}
              desativado={indo}
              aoPressionar={() =>
                fazer(conectarAgenda, 'Não deu para abrir o Google · tente de novo')
              }
            >
              {NATIVO ? 'Usar a conta do Google' : a.expired ? 'Conectar de novo' : 'Conectar'}
            </Botao>
          )}
          {a.connected && (
            <Botao
              variante="fantasma"
              neutro
              tamanho="pequeno"
              desativado={indo}
              aoPressionar={() =>
                fazer(desconectarAgenda, 'Não deu para desconectar · tente de novo')
              }
            >
              Desconectar
            </Botao>
          )}
        </div>
        {erro && (
          <p className="ar-erro" role="alert">
            {erro}
          </p>
        )}
      </Linha>
    </section>
  );
}
