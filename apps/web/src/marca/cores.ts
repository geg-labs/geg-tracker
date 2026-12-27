/* Cor principal do app (preferência `accentColor`). O DS monta o tema inteiro a partir de `marca.primaria`
(GegProvider → criarTemas); no tema claro, cada cor tem um tom mais escuro para o texto e os botões passarem no
contraste (como o laranja original). Conferido com `validarPerfil`: nenhum aviso em nenhuma cor. */
import perfil from '../tela/perfil.json';

export type CorPrincipal =
  'laranja' | 'terracota' | 'verde' | 'petroleo' | 'azul' | 'tokyo' | 'roxo' | 'rosa';

/** [tom base, tom do tema claro]. */
export const CORES: Record<CorPrincipal, { nome: string; base: string; claro: string }> = {
  laranja: { nome: 'Laranja', base: '#D98242', claro: '#A36031' },
  terracota: { nome: 'Terracota', base: '#CF6A4C', claro: '#A04A33' },
  verde: { nome: 'Verde', base: '#4F9D6B', claro: '#357550' },
  petroleo: { nome: 'Petróleo', base: '#2F8F8C', claro: '#226E6B' },
  azul: { nome: 'Azul', base: '#5383DB', claro: '#3A63B0' },
  tokyo: { nome: 'Tokyo Night', base: '#7AA2F7', claro: '#3760BF' },
  roxo: { nome: 'Roxo', base: '#8C6FD6', claro: '#6B4FB0' },
  rosa: { nome: 'Rosa', base: '#D66B94', claro: '#A84E72' },
};

/** O Tokyo Night é mais o fundo azul-marinho do que o realce: esta cor traz também os fundos e os textos do tema. */
const FUNDOS: Partial<Record<CorPrincipal, Record<'claro' | 'escuro', Record<string, string>>>> = {
  tokyo: {
    escuro: {
      fundo: '#16161E',
      superficie: '#1A1B26',
      'superficie-2': '#222436',
      texto: '#C0CAF5',
      'texto-2': '#9AA5CE',
      contorno: '#292E42',
      'contorno-forte': '#4A5178',
      'borda-controle': '#7D86B5',
      'neutro-tonal': '#292E42',
      esqueleto: '#24283B',
      trilho: '#292E42',
      'interruptor-off': '#4A5178',
      // O tom claro de sempre se confundiria com o texto azulado.
      'primaria-texto': '#7AA2F7',
    },
    claro: { fundo: '#E8E9EF', texto: '#343B58', 'texto-2': '#5B6282' },
  },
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
          ...FUNDOS[cor]?.claro,
        },
        escuro: { 'icone-inicio': base, 'icone-fim': claro, ...FUNDOS[cor]?.escuro },
      },
    },
  };
}
