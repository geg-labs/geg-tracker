/* Cor principal do app (preferência `accentColor`). O DS monta o tema inteiro a partir de `marca.primaria`
(GegProvider → criarTemas); no tema claro, cada cor tem um tom mais escuro para o texto e os botões passarem no
contraste (como o laranja original). Conferido com `validarPerfil`: nenhum aviso em nenhuma cor. */
import perfil from '../tela/perfil.json';

export type CorPrincipal =
  'laranja' | 'terracota' | 'verde' | 'petroleo' | 'azul' | 'roxo' | 'rosa';

/** [tom base, tom do tema claro]. */
export const CORES: Record<CorPrincipal, { nome: string; base: string; claro: string }> = {
  laranja: { nome: 'Laranja', base: '#D98242', claro: '#A36031' },
  terracota: { nome: 'Terracota', base: '#CF6A4C', claro: '#A04A33' },
  verde: { nome: 'Verde', base: '#4F9D6B', claro: '#357550' },
  petroleo: { nome: 'Petróleo', base: '#2F8F8C', claro: '#226E6B' },
  azul: { nome: 'Azul', base: '#5383DB', claro: '#3A63B0' },
  roxo: { nome: 'Roxo', base: '#8C6FD6', claro: '#6B4FB0' },
  rosa: { nome: 'Rosa', base: '#D66B94', claro: '#A84E72' },
};

/** Perfil do DS do app (sem cobrinha no cabeçalho) com a cor principal escolhida. */
export function perfilCom(cor: CorPrincipal = 'laranja') {
  const { base, claro } = CORES[cor] ?? CORES.laranja;
  return {
    ...perfil,
    cabecalho: { estilo: 'neutro' },
    cobrinha: { ...perfil.cobrinha, posicao: 'nenhuma' },
    marca: {
      primaria: base,
      sobrescrever: {
        claro: {
          primaria: claro,
          'primaria-texto': claro,
          'icone-inicio': base,
          'icone-fim': claro,
        },
        escuro: { 'icone-inicio': base, 'icone-fim': claro },
      },
    },
  };
}
