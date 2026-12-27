/** Google Agenda nas Configurações gerais: conectar, escolher quais agendas aparecem e desconectar. */
import type { CalendarChoice } from '@geg/schemas';
import { Botao, Icone } from '@geg-labs/react';
import { useEffect, useState } from 'react';
import {
  agendas,
  conectarAgenda,
  desconectarAgenda,
  escolherAgendas,
  lerAgenda,
  useAgenda,
} from './dados/agenda';
import { Linha } from './tela/configuracoes';

const SO_LE =
  'O Início mostra os eventos de dia inteiro da sua agenda. O app só lê: não cria nem muda nada nela.';

/** As agendas da conta, cada uma com a sua caixa. Grava a cada toque. */
function Escolha({ falhou }: { falhou: (s: string | null) => void }) {
  const [xs, setXs] = useState<CalendarChoice[] | null>(null);
  useEffect(() => {
    let vivo = true;
    agendas().then(
      (l) => vivo && setXs(l),
      () => {
        if (!vivo) return;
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
  if (!a.available) return null;
  const fazer = (f: () => Promise<unknown>, falha: string) => {
    setErro(null);
    setIndo(true);
    void f()
      .catch(() => setErro(falha))
      .finally(() => setIndo(false));
  };
  const conectar = (
    <Botao
      tamanho="pequeno"
      desativado={indo}
      aoPressionar={() => fazer(conectarAgenda, 'Não deu para abrir o Google · tente de novo')}
    >
      {a.expired ? 'Conectar de novo' : 'Conectar'}
    </Botao>
  );
  return (
    <section className="cfg-grupo" aria-labelledby="cfg-agenda">
      <h3 id="cfg-agenda">Agenda</h3>
      <Linha
        titulo="Google Agenda"
        texto={
          a.expired
            ? 'O Google encerrou a conexão, e os eventos pararam de atualizar.'
            : a.connected
              ? 'Escolha as agendas que aparecem no Início. Só os eventos de dia inteiro entram.'
              : SO_LE
        }
        resumo={a.expired ? 'Precisa conectar de novo' : a.connected ? 'Conectado' : 'Desligado'}
      >
        {a.connected && !a.expired && <Escolha falhou={setErro} />}
        <div className="ag-botoes">
          {(!a.connected || a.expired) && conectar}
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
