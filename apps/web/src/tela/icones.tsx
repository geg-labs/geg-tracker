import { Icone } from '@geg-labs/react';
import type { NomeIcone } from '@geg-labs/core';
import { DO_LUCIDE } from './icones-lucide';

/** Versões preenchidas dos ícones de área. O conjunto do DS só tem contorno (proposta ao DS: variante cheia).
`cheio`: forma preenchida na cor da área · `recorte`: detalhes desenhados na cor do fundo, por cima. */
const CHEIOS: Partial<
  Record<NomeIcone, { cheio: string; recorte?: string; furo?: [number, number, number] }>
> = {
  heart: { cheio: 'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z' },
  folder: { cheio: 'M3 6h6l2 2h10v11H3z' },
  leaf: { cheio: 'M5 19C5 9 11 4 20 4c0 9-5 15-15 15z', recorte: 'M6.5 17.5l7-7' },
  book: { cheio: 'M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z', recorte: 'M6.2 19H20' },
  globe: {
    cheio: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z',
    recorte: 'M4 12h16M12 4c2.6 3 2.6 13 0 16M12 4c-2.6 3-2.6 13 0 16',
  },
  img: {
    cheio: 'M3 5h18v14H3z',
    recorte: 'M8 10.6a1.6 1.6 0 1 0 0-3.2a1.6 1.6 0 0 0 0 3.2zM20 15l-4-4-9 8',
  },
  gear: {
    cheio:
      'M12 5.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13zM12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1',
    furo: [12, 12, 2.6],
  },
};

/** O contorno da engrenagem com dentes. */
const ENGRENAGEM = (() => {
  const n = 8,
    ext = 10,
    int = 7.6,
    p: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2,
      d = Math.PI / n;
    const pt = (r: number, t: number) =>
      `${(12 + r * Math.cos(t)).toFixed(2)} ${(12 + r * Math.sin(t)).toFixed(2)}`;
    p.push(
      pt(int, a - d * 0.95),
      pt(ext, a - d * 0.5),
      pt(ext, a + d * 0.5),
      pt(int, a + d * 0.95),
    );
  }
  return `M${p.join('L')}Z`;
})();

/** Ícones de área que o DS não tem (proposta ao DS em DESIGN_FEEDBACK), no mesmo traço do `Icone`. */
export const DE_AREA = {
  ...DO_LUCIDE,
  trabalho: 'M3 8h18v12H3zM8 8V4h8v4M3 13h18',
  estudo: 'M2 9l10-5 10 5-10 5zM6 11.5V16c3 3 9 3 12 0v-4.5M22 9v6',
  pilhadelivros: 'M5 4h14v5H5zM3 9h14v6H3zM6 15h15v5H6zM9 4v5M7 9v6M10 15v5',
  codigo: 'M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14',
  alvo: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8zM12 12h.01',
  ideia: 'M9 18h6M10 21h4M9 18c0-3-3-4-3-8.5a6 6 0 0 1 12 0C18 14 15 15 15 18',
  trofeu: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H3.5c0 3 1 5 4 5M17 6h3.5c0 3-1 5-4 5M12 14v6M8 20h8',
  dinheiro:
    'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM15 9.3c-1-1.6-6-1.4-6 .8 0 2.3 6 1.4 6 3.8 0 2.2-5 2.4-6 .8M12 6.5v11',
  carteira:
    'M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7a3 3 0 0 1 3-3h11v3M16.5 13.5h.01',
  compras: 'M5 8h14l1 13H4zM8.5 11V7a3.5 3.5 0 0 1 7 0v4',
  presente:
    'M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7C7.5 7 7 3 9.3 3 11.5 3 12 7 12 7s.5-4 2.7-4C17 3 16.5 7 12 7z',
  saude: 'M3 12h4l3-7 4 14 3-7h4',
  esporte: 'M7 7v10M3.5 9.5v5M17 7v10M20.5 9.5v5M7 12h10',
  bicicleta:
    'M6 13a4 4 0 1 0 0 8a4 4 0 0 0 0-8zM18 13a4 4 0 1 0 0 8a4 4 0 0 0 0-8zM6 17l3.5-7H15l3 7M9.5 10l3 7H6M8 7h3M15 10l-1-4h2.5',
  planta: 'M12 21v-9M12 12c0-5-3-7-8-7 0 5 3 7 8 7zM12 15c0-4 3-6 8-6 0 4-3 6-8 6z',
  espirito:
    'M12 19c-4-4-4-9 0-14 4 5 4 10 0 14zM12 19c-5 1-9-2-10-7.5 2.5-.3 4.5.3 6.5 1.500M12 19c5 1 9-2 10-7.5-2.5-.3-4.5.3-6.5 1.5',
  comida: 'M7 3v18M4 3v4a3 3 0 0 0 6 0V3M17 21V3c-3 1-4 5-4 10h4',
  cafe: 'M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.500a2.5 2.5 0 0 1 0 5H17M8 3v2.500M13 3v2.5',
  viagem: 'M21 3 3 10l7 4 4 7zM21 3 10 14',
  mala: 'M5 8h14v12H5zM9 8V4h6v4M9.5 12v4M14.5 12v4',
  montanha: 'M2 20 9 7l4 7 3-4 6 10z',
  carro: 'M3 17v-5l2.5-6h13L21 12v5zM3 12h18M6.5 17v2.500M17.5 17v2.5',
  pet: 'M12 12c-3 0-5 3-5 5.5 0 3 3 2 5 2s5 1 5-2c0-2.5-2-5.5-5-5.500zM5 10.500v1M9.3 5.500v1.500M14.7 5.500v1.500M19 10.500v1',
  jogo: 'M7.5 7h9a5 5 0 0 1 5 5c0 5.5-3 7-5.5 3.500H8C5.5 19 2.5 17.5 2.5 12a5 5 0 0 1 5-5zM8 10v4M6 12h4M16 12h.01',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3zM12 10a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7z',
  arte: 'M20 4 10.5 13.500M4 20c0-4 1-6.5 4-6.500a2.7 2.7 0 0 1 2.7 2.700C10.7 19.5 7.5 20 4 20z',
  roupa: 'M8 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5-3c-1 3-7 3-8 0z',
  ferramenta:
    'M20 7.500a4.8 4.8 0 0 1-6.5 5L7 19a2.1 2.1 0 0 1-3-3l6.5-6.500a4.8 4.8 0 0 1 6-6L13.5 6.500l3 3z',
  conversa: 'M4 5h16v11h-8l-4 4v-4H4z',
  fe: 'M12 4.500a1.700 1.700 0 0 0-3.300-.5L6 12v4l-3.500 2M12 4.500V15c0 2-1 3.500-2.500 4.500L6 22M12 4.500a1.700 1.700 0 0 1 3.300-.5L18 12v4l3.500 2M12 15c0 2 1 3.500 2.500 4.500L18 22M9 14.500l.5-3.500M15 14.500l-.5-3.500',
  igreja: 'M12 2v5M10 4h4M12 7l-5 4.500V21h10v-9.500zM7 14l-4 2v5h18v-5l-4-2M12 21v-4',
  cruz: 'M10 3h4v5h5v4h-5v9h-4v-9H5V8h5z',
  biblia:
    'M5 4.500A2.500 2.500 0 0 1 7.500 2H19v20H7.500A2.500 2.500 0 0 1 5 19.500zM12 6.500v9M9 9.500h6',
  vela: 'M9 11h6v10H9zM12 11V8.500M12 2c2.500 3 2.500 6.500 0 6.500S9.500 5 12 2zM5 21h14',
  bebe: 'M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16zM9 11.500h.01M15 11.500h.01M9.500 15.500c1.500 1.300 3.500 1.300 5 0M12 4c-2 1.500-.5 4 1.500 3',
  casamento: 'M12 9a6 6 0 1 0 0 12a6 6 0 0 0 0-12zM9.500 2.500h5L16 5l-4 4-4-4z',
  festa:
    'M12 2a6 6 0 0 0-6 6.500C6 12 9 15 12 15s6-3 6-6.500A6 6 0 0 0 12 2zM12 15c0 2.500-2 2-2 4s2 1.500 2 3',
  aniversario:
    'M4 21h16v-9H4zM4 16c2.700 2 5.300 2 8 0 2.700 2 5.300 2 8 0M12 12V8.500M12 3c1.500 1.700 1.300 3 0 3s-1.500-1.300 0-3z',
  medico: 'M4 4h16v16H4zM12 8v8M8 12h8',
  remedio: 'M10 20 20 10a4.240 4.240 0 0 0-6-6L4 14a4.240 4.240 0 0 0 6 6zM9 9l6 6',
  dente:
    'M12 6c-2-1.500-3.500-2-5-2C4.500 4 3 6 3 8.500c0 3 2 4 2.500 7 .5 3 1 5.500 2.500 5.500 2 0 1.500-6 4-6s2 6 4 6c1.500 0 2-2.500 2.500-5.500.5-3 2.500-4 2.500-7C21 6 19.500 4 17 4c-1.500 0-3 .5-5 2z',
  mente: 'M9 21v-3H7.500a2 2 0 0 1-2-2v-2.500L4 12.500l1.500-3A7 7 0 1 1 17 15v6',
  corrida:
    'M15.500 2.500a1.500 1.500 0 1 0 0 3a1.500 1.500 0 0 0 0-3zM6 10l3.500-2.500 4 1-2.500 5 4 2.500-1 5M10.500 14 9 17H4.500M13.500 8.500l2 3H19',
  futebol:
    'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 8l3.800 2.800-1.500 4.400H9.700l-1.500-4.400zM12 8V3.500M15.800 10.800l4.500-1.500M14.300 15.200l2.700 4M9.700 15.200 7 19.200M8.200 10.800 3.700 9.300',
  natacao:
    'M2 16c1.700-1.300 3.300-1.300 5 0s3.300 1.300 5 0 3.300-1.300 5 0 3.300 1.300 5 0M2 20.500c1.700-1.300 3.300-1.300 5 0s3.300 1.300 5 0 3.300-1.300 5 0 3.300 1.300 5 0M6 12l5.500-6 4.500 5.500M18.500 5a1.500 1.500 0 1 0 0 3a1.500 1.500 0 0 0 0-3z',
  cama: 'M3 5v15M3 17h18M21 20v-6a3 3 0 0 0-3-3H3M6.500 11V8.500h5V11',
  banho:
    'M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM7 19v2M17 19v2M6 12V5.500a2.500 2.500 0 0 1 5 0',
  beleza:
    'M6 4a2.500 2.500 0 1 0 0 5a2.500 2.500 0 0 0 0-5zM6 15a2.500 2.500 0 1 0 0 5a2.500 2.500 0 0 0 0-5zM8 8l12 10M8 16 20 6',
  limpeza: 'M20 3l-7.500 7.500M8 9.500l6.500 6.500-7 5L3 16.500zM6 14l4.500 4.500',
  chave:
    'M7.500 11.500a4.500 4.500 0 1 0 0 9a4.500 4.500 0 0 0 0-9zM10.700 12.800 20 3.500M16 7.500l3 3M13 10.500l2 2',
  computador: 'M4 4h16v12H4zM2 20h20',
  celular: 'M7 2h10v20H7zM11 18h2',
  email: 'M3 5h18v14H3zM3 7.500l9 6 9-6',
  documento: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h6M9 17h6',
  lapis: 'M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500',
  idioma:
    'M3 5h10M8 3v2M11 5c-1 4-4 7-7.500 8.500M5.500 8c1 2.500 3 4.500 5.500 5.500M12 21l4.500-10L21 21M13.500 18h6',
  foguete:
    'M12 2c4 3 5 7 4 13H8C7 9 8 5 12 2zM8 11l-4 4v4l4-4M16 11l4 4v4l-4-4M10.500 18.500V21M13.500 18.500V21M12 8.500h.01',
  crescimento: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  banco: 'M3 9l9-6 9 6zM5 9v9M10 9v9M14 9v9M19 9v9M3 21h18',
  justica: 'M12 3v18M7 21h10M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z',
  escudo: 'M12 2.500 20 6v6c0 5-3.500 8-8 9.500C7.500 20 4 17 4 12V6z',
  energia: 'M13 2 4 14h7l-1 8 9-12h-7z',
  agua: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z',
  fruta:
    'M12 8c-2-1.500-7-1.500-7 4 0 4 2.500 9 5 9 1 0 1-.5 2-.5s1 .5 2 .5c2.500 0 5-5 5-9 0-5.500-5-5.500-7-4zM12 8c0-2.500 1-4.500 3.500-5',
  arvore: 'M12 3 6.500 10H9l-4 7h14l-4-7h2.500zM12 17v5',
  guardachuva: 'M12 4a9 9 0 0 1 9 8H3a9 9 0 0 1 9-8zM12 4V2.500M12 12v6.500a2 2 0 0 1-4 0',
  aviao:
    'M21 3c-1.500-.7-3 0-4.500 1.500L13 8 4.500 6 3 7.500l7 4L6.500 15H4l-1 1 3.500 1.500L8 21l1-1v-2.500l3.500-3.500 4 7 1.500-1.500L16 11l3.500-3.500C21 6 21.700 4.500 21 3z',
  onibus: 'M5 4h14v13H5zM5 11h14M8 17v3M16 17v3M8 14h.01M16 14h.01',
  lugar:
    'M12 21c-4-4.500-7-8-7-11a7 7 0 0 1 14 0c0 3-3 6.500-7 11zM12 7.500a2.500 2.500 0 1 0 0 5a2.500 2.500 0 0 0 0-5z',
  filme: 'M3 5h18v14H3zM8 5v14M16 5v14M3 12h18',
  tv: 'M3 7h18v12H3zM8 2l4 5 4-5',
  microfone:
    'M12 2a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v4M8 22h8',
  fone: 'M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H5a1 1 0 0 1-1-1zM20 14h-3v6h2a1 1 0 0 0 1-1z',
  engrenagem: `${ENGRENAGEM}M12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6z`,
} as const;
export type NomeIconeArea = NomeIcone | keyof typeof DE_AREA;

/** Ícones oferecidos para áreas e hábitos, por assunto: nome (dica e leitor de tela) e outras palavras que os acham na busca. */
export const ICONES_DE_AREA: [NomeIconeArea, string, string][] = [
  ['home', 'Casa', 'lar moradia família apartamento'],
  ['cama', 'Cama', 'dormir sono quarto descanso'],
  ['sofa', 'Sofá', 'sala descanso móveis'],
  ['luminaria', 'Luminária', 'abajur luz quarto'],
  ['tomada', 'Tomada', 'energia eletricidade luz'],
  ['banho', 'Banho', 'banheira banheiro higiene chuveiro'],
  ['limpeza', 'Limpeza', 'vassoura faxina arrumar organização'],
  ['lavaroupa', 'Máquina de lavar', 'roupa lavanderia'],
  ['ducha', 'Ducha', 'banho chuveiro'],
  ['sabonete', 'Sabonete', 'lavar mãos higiene skincare'],
  ['spray', 'Spray', 'limpeza desinfetante perfume'],
  ['vaso', 'Vaso sanitário', 'banheiro'],
  ['lixo', 'Lixo', 'lixeira reciclagem'],
  ['chave', 'Chave', 'aluguel imóvel segurança'],
  ['ferramenta', 'Ferramenta', 'conserto manutenção reforma chave'],
  ['martelo', 'Martelo', 'obra construção conserto'],
  ['furadeira', 'Furadeira', 'obra conserto'],
  ['rolo', 'Rolo de pintura', 'pintar parede reforma'],
  ['pa', 'Pá', 'jardim obra cavar'],
  ['heart', 'Coração', 'amor relacionamento namoro afeto'],
  ['user', 'Pessoa', 'eu pessoal perfil'],
  ['users', 'Pessoas', 'família amigos grupo equipe'],
  ['bebe', 'Bebê', 'filho criança maternidade'],
  ['casamento', 'Casamento', 'anel aliança noivado casal'],
  ['pet', 'Pets', 'cachorro gato animal bicho pata'],
  ['cachorro', 'Cachorro', 'cão animal pet passear'],
  ['gato', 'Gato', 'animal pet'],
  ['passaro', 'Pássaro', 'ave animal'],
  ['coelho', 'Coelho', 'animal páscoa'],
  ['tartaruga', 'Tartaruga', 'animal devagar'],
  ['inseto', 'Inseto', 'joaninha bicho erro'],
  ['osso', 'Osso', 'cachorro ração'],
  ['conversa', 'Conversa', 'mensagem social comunidade'],
  ['fe', 'Fé', 'mãos orando oração rezar orar religião gratidão deus'],
  ['bandeirinha', 'Bandeirinha', 'marco etapa chegada'],
  ['cadeado', 'Cadeado', 'segredo senha segurança'],
  ['igreja', 'Igreja', 'fé religião missa culto capela templo'],
  ['cruz', 'Cruz', 'fé religião jesus cristo igreja'],
  ['biblia', 'Bíblia', 'fé religião leitura escritura livro igreja'],
  ['vela', 'Vela', 'fé oração luz ritual'],
  ['espirito', 'Espiritualidade', 'lótus meditação yoga paz flor fé'],
  ['trabalho', 'Trabalho', 'maleta emprego carreira escritório negócio'],
  ['reuniao', 'Acordo', 'aperto de mão reunião negócio parceria'],
  ['loja', 'Loja', 'comércio venda negócio'],
  ['predio', 'Prédio', 'empresa escritório condomínio'],
  ['fabrica', 'Fábrica', 'indústria produção'],
  ['relogio', 'Relógio', 'pulso hora pontualidade'],
  ['ampulheta', 'Ampulheta', 'tempo espera prazo'],
  ['despertador', 'Despertador', 'acordar cedo alarme hora'],
  ['computador', 'Computador', 'notebook tecnologia trabalho'],
  ['robo', 'Robô', 'inteligência artificial automação'],
  ['teclado', 'Teclado', 'digitar computador'],
  ['impressora', 'Impressora', 'imprimir papel'],
  ['chip', 'Processador', 'chip hardware eletrônica'],
  ['wifi', 'Wi-Fi', 'internet rede'],
  ['celular', 'Celular', 'telefone ligação tela'],
  ['email', 'E-mail', 'carta mensagem correio'],
  ['documento', 'Documento', 'papel arquivo contrato burocracia'],
  ['folder', 'Pasta', 'arquivo organização geral'],
  ['box', 'Caixa', 'pacote mudança estoque entrega'],
  ['cal', 'Calendário', 'agenda data evento'],
  ['chart', 'Gráfico', 'dados resultado relatório'],
  ['crescimento', 'Crescimento', 'evolução investimento progresso seta'],
  ['alvo', 'Alvo', 'meta objetivo foco'],
  ['foguete', 'Foguete', 'projeto lançamento startup empresa'],
  ['codigo', 'Código', 'programação desenvolvimento software'],
  ['engrenagem', 'Engrenagem', 'configuração sistema ajuste processo máquina'],
  ['ideia', 'Ideia', 'lâmpada criatividade luz'],
  ['estudo', 'Estudo', 'faculdade escola formatura curso aula'],
  ['book', 'Livro', 'leitura ler estudo'],
  ['livroaberto', 'Livro aberto', 'leitura ler página'],
  ['pilhadelivros', 'Pilha de livros', 'leitura ler lista coleção estudo'],
  ['livros', 'Estante', 'livros biblioteca coleção leitura'],
  ['livromarcado', 'Livro marcado', 'marcador página leitura'],
  ['livropronto', 'Livro lido', 'leitura terminado concluído'],
  ['audiolivro', 'Audiolivro', 'livro ouvir leitura'],
  ['livrofavorito', 'Livro favorito', 'romance leitura diário'],
  ['livroletra', 'Dicionário', 'livro palavra vocabulário idioma'],
  ['jornal', 'Jornal', 'notícia leitura revista'],
  ['lapis', 'Lápis', 'escrever escrita desenho'],
  ['note', 'Anotações', 'caderno texto escrever nota'],
  ['idioma', 'Idioma', 'língua inglês tradução'],
  ['flask', 'Ciência', 'química laboratório pesquisa'],
  ['atomo', 'Átomo', 'física ciência'],
  ['microscopio', 'Microscópio', 'biologia ciência laboratório'],
  ['dna', 'DNA', 'genética biologia ciência'],
  ['telescopio', 'Telescópio', 'astronomia espaço'],
  ['calc', 'Calculadora', 'matemática conta números'],
  ['mente', 'Mente', 'cabeça terapia psicologia mental foco'],
  ['dinheiro', 'Dinheiro', 'finanças moeda salário'],
  ['cofrinho', 'Cofrinho', 'porquinho poupança economizar guardar'],
  ['moedas', 'Moedas', 'troco economia finanças'],
  ['cartao', 'Cartão', 'crédito fatura pagamento'],
  ['recibo', 'Recibo', 'nota conta boleto fatura'],
  ['carteira', 'Carteira', 'finanças gastos orçamento'],
  ['banco', 'Banco', 'finanças investimento governo'],
  ['escola', 'Escola', 'aula criança prédio'],
  ['martelojuiz', 'Leilão', 'martelo juiz direito tribunal'],
  ['compras', 'Compras', 'sacola mercado loja'],
  ['carrinho', 'Carrinho', 'mercado supermercado compras'],
  ['cesta', 'Cesta', 'feira mercado compras'],
  ['pedrapreciosa', 'Diamante', 'joia luxo valor'],
  ['presente', 'Presente', 'aniversário natal surpresa'],
  ['justica', 'Justiça', 'balança direito advogado lei equilíbrio'],
  ['escudo', 'Proteção', 'escudo segurança seguro'],
  ['saude', 'Saúde', 'batimento exame coração'],
  ['medico', 'Médico', 'hospital consulta clínica saúde'],
  ['estetoscopio', 'Estetoscópio', 'médico consulta saúde'],
  ['vacina', 'Vacina', 'seringa injeção exame'],
  ['termometro', 'Termômetro', 'febre temperatura'],
  ['curativo', 'Curativo', 'machucado ferida'],
  ['cerebro', 'Cérebro', 'mente memória foco estudo'],
  ['olho', 'Olho', 'visão oftalmologista'],
  ['oculos', 'Óculos', 'visão grau'],
  ['ouvido', 'Ouvido', 'escutar audição'],
  ['semcigarro', 'Não fumar', 'cigarro parar vício'],
  ['remedio', 'Remédio', 'comprimido vitamina farmácia saúde'],
  ['dente', 'Dente', 'dentista escovar saúde'],
  ['beleza', 'Beleza', 'tesoura cabelo salão artesanato costura'],
  ['esporte', 'Academia', 'halter esporte treino musculação exercício'],
  ['biceps', 'Bíceps', 'braço músculo força treino'],
  ['kettlebell', 'Peso', 'carga treino força'],
  ['passos', 'Passos', 'caminhada andar pegada'],
  ['volei', 'Vôlei', 'bola esporte'],
  ['caiaque', 'Caiaque', 'remo água esporte'],
  ['medalha', 'Medalha', 'prêmio conquista'],
  ['espada', 'Espada', 'luta esgrima guerreiro aventura medieval'],
  ['espadas', 'Espadas cruzadas', 'luta esgrima batalha arte marcial'],
  ['corrida', 'Corrida', 'correr caminhada esporte exercício'],
  ['futebol', 'Futebol', 'bola esporte jogo'],
  ['natacao', 'Natação', 'nadar piscina mar esporte'],
  ['bicicleta', 'Bicicleta', 'pedalar ciclismo bike esporte'],
  ['comida', 'Comida', 'talheres cozinha refeição restaurante'],
  ['fruta', 'Fruta', 'maçã dieta alimentação nutrição'],
  ['ovo', 'Ovo', 'café da manhã proteína galinha comida'],
  ['ovofrito', 'Ovo frito', 'café da manhã proteína cozinha'],
  ['banana', 'Banana', 'fruta lanche'],
  ['uva', 'Uva', 'fruta vinho'],
  ['cereja', 'Cereja', 'fruta doce'],
  ['laranja', 'Laranja', 'limão fruta suco cítrico'],
  ['cenoura', 'Cenoura', 'legume verdura horta dieta'],
  ['verdura', 'Verdura', 'alface folha legume salada dieta'],
  ['salada', 'Salada', 'dieta verdura legume almoço'],
  ['sopa', 'Sopa', 'caldo jantar tigela'],
  ['carne', 'Carne', 'bife churrasco proteína'],
  ['frango', 'Frango', 'coxa carne proteína'],
  ['peixe', 'Peixe', 'aquário pesca proteína mar'],
  ['camarao', 'Camarão', 'frutos do mar'],
  ['trigo', 'Trigo', 'pão glúten fibra grão'],
  ['croissant', 'Croissant', 'pão padaria café da manhã'],
  ['sanduiche', 'Sanduíche', 'pão lanche'],
  ['hamburguer', 'Hambúrguer', 'lanche fast food'],
  ['pizza', 'Pizza', 'massa lanche'],
  ['castanha', 'Castanha', 'noz amendoim lanche'],
  ['panela', 'Panela', 'cozinhar fogão marmita receita'],
  ['chef', 'Chef', 'cozinhar receita cozinha gastronomia'],
  ['geladeira', 'Geladeira', 'cozinha mercado'],
  ['doce', 'Doce', 'bala açúcar'],
  ['biscoito', 'Biscoito', 'bolacha doce lanche'],
  ['rosquinha', 'Rosquinha', 'donut doce'],
  ['bolo', 'Bolo', 'fatia torta doce sobremesa'],
  ['sorvete', 'Sorvete', 'doce sobremesa gelado'],
  ['pipoca', 'Pipoca', 'cinema lanche'],
  ['agua', 'Água', 'gota beber hidratação'],
  ['copo', 'Copo de água', 'beber hidratação'],
  ['leite', 'Leite', 'garrafa laticínio'],
  ['refrigerante', 'Refrigerante', 'suco copo canudo bebida'],
  ['vinho', 'Vinho', 'taça bebida álcool'],
  ['cerveja', 'Cerveja', 'chopp bar bebida álcool'],
  ['graos', 'Grãos', 'feijão semente café'],
  ['cafe', 'Café', 'xícara chá pausa'],
  ['leaf', 'Natureza', 'folha sustentabilidade'],
  ['flor', 'Flor', 'jardim primavera'],
  ['rosa', 'Rosa', 'flor romance'],
  ['trevo', 'Trevo', 'sorte'],
  ['palmeira', 'Palmeira', 'praia coqueiro férias'],
  ['broto', 'Broto', 'planta crescer semente'],
  ['planta', 'Planta', 'jardim horta broto'],
  ['arvore', 'Árvore', 'natureza parque pinheiro natal'],
  ['sun', 'Sol', 'dia manhã verão'],
  ['amanhecer', 'Amanhecer', 'acordar cedo manhã sol'],
  ['nuvem', 'Nuvem', 'céu tempo'],
  ['chuva', 'Chuva', 'nuvem tempo clima'],
  ['neve', 'Neve', 'frio inverno gelo'],
  ['arcoiris', 'Arco-íris', 'céu cor'],
  ['vento', 'Vento', 'ar respirar brisa'],
  ['moon', 'Lua', 'sono noite dormir'],
  ['guardachuva', 'Guarda-chuva', 'chuva clima praia'],
  ['viagem', 'Viagem', 'enviar férias aviãozinho'],
  ['aviao', 'Avião', 'viagem voo férias'],
  ['mala', 'Mala', 'viagem bagagem férias'],
  ['globe', 'Mundo', 'globo viagem internet planeta'],
  ['lugar', 'Lugar', 'mapa local endereço'],
  ['montanha', 'Montanha', 'trilha natureza aventura'],
  ['barraca', 'Barraca', 'acampamento camping'],
  ['onda', 'Ondas', 'mar praia piscina'],
  ['bussola', 'Bússola', 'direção explorar'],
  ['mapa', 'Mapa', 'trajeto roteiro'],
  ['ancora', 'Âncora', 'mar firme'],
  ['mochila', 'Mochila', 'escola trilha viagem'],
  ['carro', 'Carro', 'dirigir transporte veículo'],
  ['caminhao', 'Caminhão', 'frete mudança entrega'],
  ['moto', 'Moto', 'motocicleta transporte'],
  ['trem', 'Trem', 'metrô transporte'],
  ['navio', 'Navio', 'cruzeiro barco'],
  ['veleiro', 'Veleiro', 'barco vela mar'],
  ['combustivel', 'Combustível', 'gasolina posto'],
  ['onibus', 'Ônibus', 'transporte trem metrô'],
  ['music', 'Música', 'nota instrumento tocar'],
  ['violao', 'Violão', 'guitarra instrumento tocar'],
  ['piano', 'Piano', 'teclado instrumento tocar'],
  ['bateria', 'Bateria', 'tambor instrumento tocar'],
  ['disco', 'Disco', 'vinil música'],
  ['radio', 'Rádio', 'ouvir música'],
  ['fone', 'Fone', 'ouvir música podcast'],
  ['microfone', 'Microfone', 'cantar podcast voz'],
  ['filme', 'Filme', 'cinema vídeo série'],
  ['teatro', 'Teatro', 'máscara peça drama'],
  ['ingresso', 'Ingresso', 'show evento cinema'],
  ['claquete', 'Claquete', 'cinema gravar vídeo'],
  ['tv', 'TV', 'televisão série vídeo'],
  ['jogo', 'Jogos', 'videogame controle diversão'],
  ['dados', 'Dados', 'tabuleiro jogo sorte'],
  ['quebracabeca', 'Quebra-cabeça', 'montar jogo lógica'],
  ['xadrez', 'Xadrez', 'cavalo tabuleiro jogo'],
  ['brinquedo', 'Brinquedo', 'blocos lego criança'],
  ['fantasma', 'Fantasma', 'terror halloween'],
  ['camera', 'Câmera', 'foto fotografia'],
  ['img', 'Imagem', 'foto quadro'],
  ['arte', 'Arte', 'pincel pintura desenho'],
  ['paleta', 'Paleta', 'pintura tinta cor desenho'],
  ['linha', 'Linha', 'costura bordado crochê'],
  ['roupa', 'Roupa', 'camiseta moda'],
  ['festa', 'Festa', 'balão comemoração evento'],
  ['confete', 'Confete', 'comemoração festa carnaval'],
  ['coroa', 'Coroa', 'rei rainha prêmio'],
  ['doacao', 'Doação', 'cuidado voluntário ajuda caridade'],
  ['aniversario', 'Aniversário', 'bolo festa comemoração'],
  ['trofeu', 'Troféu', 'prêmio conquista vitória'],
  ['star', 'Estrela', 'favorito importante'],
  ['flame', 'Fogo', 'chama sequência motivação'],
  ['energia', 'Energia', 'raio luz elétrica disposição'],
  ['bell', 'Lembrete', 'sino alarme aviso'],
  ['timer', 'Tempo', 'relógio cronômetro hora'],
  ['tag', 'Etiqueta', 'marcador outros'],
];
const simples = (x: string) =>
  x
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
/** Os que têm, no nome ou nas outras palavras, algo começando com cada palavra escrita; os achados pelo nome vêm antes. */
export function buscarIcones(texto: string) {
  const partes = simples(texto).split(/\s+/).filter(Boolean);
  if (!partes.length) return ICONES_DE_AREA;
  const tem = (x: string) => {
    const ps = simples(x).split(/[\s-]+/);
    return partes.every((p) => ps.some((q) => q.startsWith(p)));
  };
  const inteiro = (n: string) => Number(simples(n) === partes.join(' '));
  const nome = ICONES_DE_AREA.filter(([, n]) => tem(n)).sort(
    (a, b) => inteiro(b[1]) - inteiro(a[1]),
  );
  return [...nome, ...ICONES_DE_AREA.filter((x) => !nome.includes(x) && tem(`${x[1]} ${x[2]}`))];
}

export type EstiloIcone = 'contorno' | 'cheio';

export function IconeDeArea({
  nome,
  tamanho,
  estilo,
}: {
  nome: NomeIconeArea;
  tamanho: number;
  estilo: EstiloIcone;
}) {
  if (nome in DE_AREA) return <Traco d={DE_AREA[nome as keyof typeof DE_AREA]} tamanho={tamanho} />;
  const doDs = nome as NomeIcone;
  const c = CHEIOS[doDs];
  if (estilo === 'contorno' || !c) return <Icone nome={doDs} tamanho={tamanho} />;
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamanho}
      height={tamanho}
      aria-hidden="true"
      focusable="false"
      className="geg-icone icone-cheio"
    >
      <path
        d={c.cheio}
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {c.recorte && (
        <path
          d={c.recorte}
          fill="none"
          stroke="var(--recorte, var(--geg-superficie))"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {c.furo && (
        <circle
          cx={c.furo[0]}
          cy={c.furo[1]}
          r={c.furo[2]}
          fill="var(--recorte, var(--geg-superficie))"
        />
      )}
    </svg>
  );
}

/** Ícones que o conjunto do DS ainda não tem (proposta ao DS em DESIGN_FEEDBACK). Mesmo traço do `Icone`. */
const EXTRAS = {
  /** Repetição de tarefa: duas setas em laço. Distinto de `refresh`, que é Hábitos. */
  /** Prazo obrigatório nos calendários do Início. */
  bandeira: 'M5 22V3M5 4h13l-3 4.5 3 4.5H5',
  alvo: DE_AREA.alvo,
  ideia: DE_AREA.ideia,
  seta: 'M5 12h14M13 6l6 6-6 6',
  /** Troca entre duas vistas da mesma página. */
  trocar: 'M4 8h16M16 4l4 4-4 4M20 16H4M8 12l-4 4 4 4',
  repetir: 'M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3',
} as const;

export type NomeIconeApp = NomeIcone | keyof typeof EXTRAS;

/** `Icone` do DS, mais os ícones próprios do app. */
export function Ic({ nome, tamanho = 20 }: { nome: NomeIconeApp; tamanho?: number }) {
  if (!(nome in EXTRAS)) return <Icone nome={nome as NomeIcone} tamanho={tamanho} />;
  return <Traco d={EXTRAS[nome as keyof typeof EXTRAS]} tamanho={tamanho} />;
}

function Traco({ d, tamanho }: { d: string; tamanho: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamanho}
      height={tamanho}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="geg-icone"
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} />
    </svg>
  );
}

/** Engrenagem com dentes (a "gear" do DS lembra um sol; proposta no DESIGN_FEEDBACK). */
export function IconeEngrenagem({ tamanho = 19 }: { tamanho?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamanho}
      height={tamanho}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ENGRENAGEM} />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
