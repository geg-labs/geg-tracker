/* Remover tira daqui, e a coisa continua existindo ou estava só nesta lista: "×", neutro. Excluir apaga: lixeira vermelha, por último
no "…". O "×" ao lado de um item é este botão. */
import { Icone } from '@geg-labs/react';

export const BotaoRemover = ({
  nome,
  aoPressionar,
}: {
  /** O que sai, para o rótulo: "Remover Livro 1". */ nome: string;
  aoPressionar: () => void;
}) => (
  <button
    type="button"
    className="nb x-remover"
    aria-label={`Remover ${nome}`}
    title="Remover"
    onClick={aoPressionar}
  >
    <Icone nome="x" tamanho={15} />
  </button>
);
