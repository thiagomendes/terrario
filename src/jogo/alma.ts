/**
 * Spec 023 "Alma do jogo": as regras puras numa peça só (sem DOM, sem Babylon). O núcleo
 * (servidor local e nuvem) confere e decide todo ganho com elas; o cliente prevê e aplica no
 * perfil da criança só o que o núcleo mandou (lição 5 da 014).
 *
 * - **Da criança (universal, no aparelho até a 024):** a carteira de moedinhas, o XP e o nível,
 *   as 5 habilidades, as fantasias ganhas nas missões e os premium (`PerfilAlma`).
 * - **De cada mundo, de cada jogador (no núcleo, `extras.alma[id]`):** as missões feitas, a
 *   fixada, o progresso, o bis, os lugares já vistos, o baú da banca e o livro-razão
 *   (`AlmaMundo`).
 * - **Lojinha premium (universal):** só os 6 de lançamento (decisão do dono): nunca saem de
 *   missão, nível ou habilidade.
 *
 * Cuidados (`.sdd/cuidados-legais.md`): prêmio e preço sempre conhecidos antes, nada sorteado,
 * nada expira, sem limite por dia, sem oferta por tempo; a moedinha não passa a outro jogador.
 */

export type MundoAlma =
  | 'cidade-grande'
  | 'rancho-alegre'
  | 'doce-reino'
  | 'vila-neon'
  | 'noite-das-fantasias';
export const MUNDOS_ALMA: readonly MundoAlma[] = [
  'cidade-grande',
  'rancho-alegre',
  'doce-reino',
  'vila-neon',
  'noite-das-fantasias',
];

/**
 * O mundo da alma pela planta dos povoados (o núcleo só conhece o estilo do mundo): a cidade é
 * a Cidade Grande, o sítio é o Rancho Alegre.
 */
export function mundoAlmaDaPlanta(planta: string | undefined): MundoAlma | null {
  if (planta === 'bairro') return 'vila-neon';
  // spec 027: a planta da festa é a Noite das Fantasias
  if (planta === 'baile') return 'noite-das-fantasias';
  return planta === 'cidade' ? 'cidade-grande' : planta === 'sitio' ? 'rancho-alegre' : null;
}

/**
 * Spec 031: o mundo da alma pelo estilo do mundo, a única coisa de tema que o núcleo conhece.
 * A Cidade, a Vila e o Rancho pela planta; o Doce Reino pela estrutura rara, que só ele usa (a
 * casinha). Não precisa de campo novo no estilo: os mundos já salvos na nuvem (com o estilo de
 * antes) ganham as missões sem mudar nada, e a rede fica igual.
 */
export function mundoAlmaDoEstilo(
  estilo: { estrutura?: string; povoado?: { planta?: string } } | null | undefined,
): MundoAlma | null {
  const pela = mundoAlmaDaPlanta(estilo?.povoado?.planta);
  if (pela) return pela;
  if (estilo?.estrutura === 'casinha') return 'doce-reino';
  return null;
}

export type IdHabilidade = 'construtor' | 'explorador' | 'bichos' | 'fazendeiro' | 'cozinheiro';
export const IDS_HABILIDADE: readonly IdHabilidade[] = [
  'construtor',
  'explorador',
  'bichos',
  'fazendeiro',
  'cozinheiro',
];

/** Como a missão conta: a obra do canteiro, um evento do núcleo (chave) ou lugares da cidade. */
export type ContaMissao =
  | { tipo: 'obra'; canteiro: number }
  | { tipo: 'evento'; chave: string; meta: number }
  | { tipo: 'lugares'; usos: readonly string[] };

/** O desenho da missão (o que fazer), sem texto: o HUD desenha a partir disto. */
export type DesenhoMissao =
  | { tipo: 'obra'; canteiro: number }
  | { tipo: 'item'; item: string; acao?: 'colher' | 'plantar' | 'dar' | 'fazer' | 'pegar' }
  | { tipo: 'bicho'; bicho: 'galinha' | 'vaca'; item: string }
  | { tipo: 'lugares'; usos: readonly string[] }
  /**
   * Spec 031: desenhos próprios (de `arte.ts`). `principal` e `selo` à esquerda do cartão (o
   * que fazer); `resultado` à direita (como fica depois: nunca o mesmo desenho da esquerda);
   * `bolinha` em cada bolinha do progresso; `placa` na placa do lugar e no selinho.
   */
  | {
      tipo: 'arte';
      principal: string;
      selo: string;
      resultado: string;
      bolinha: string;
      /** Uma figura por bolinha (a e1: chocolate, chantilly, vela); sem ela, `bolinha` em todas. */
      bolinhas?: readonly string[];
      placa: string;
    };

export interface Missao {
  id: string;
  mundo: MundoAlma;
  /** Nome curto, só para os pais (a criança vê o desenho). */
  nome: string;
  desenho: DesenhoMissao;
  conta: ContaMissao;
  /** Moedinhas do prêmio (fixas, mostradas antes). */
  moedas: number;
  /** Fantasia de prêmio (só desta missão, deste mundo). */
  fantasia?: string;
  habilidade: IdHabilidade;
  /** Minutos para uma criança de 4 anos (um toque a cada ~6 s). */
  minutos: readonly [number, number];
  /** Corre por baixo das outras (espera a natureza): conta sempre, nunca falha. */
  devagar?: boolean;
  /**
   * Spec 026 (etapa B): quanto a festa espera (ms) para a criança ver o fim no mundo (a vovó que
   * comemora com a prenda, as lhamas que comem e pulam, o balão de presente que chega na mão).
   */
  festaEspera?: number;
}

/** Missões abertas de cada vez (como os dois canteiros abertos da 014). */
export const MISSOES_ABERTAS = 2;
/** Bis (depois da lista): 2 moedinhas, metade do XP, sem fantasia, sem prazo. */
export const MOEDAS_BIS = 2;
/** XP de cada missão feita. */
export const XP_MISSAO = 20;
/** Pontos da habilidade da missão a cada missão feita. */
export const PONTOS_POR_MISSAO = 3;

export const MISSOES: readonly Missao[] = [
  // ------------------------------------------------------------ Cidade Grande (8, 30 moedinhas)
  {
    id: 'c1',
    mundo: 'cidade-grande',
    nome: 'Casinha do cachorro',
    desenho: { tipo: 'obra', canteiro: 1 },
    conta: { tipo: 'obra', canteiro: 1 },
    moedas: 3,
    fantasia: 'capacete-obra',
    habilidade: 'construtor',
    minutos: [2, 3],
  },
  {
    id: 'c2',
    mundo: 'cidade-grande',
    nome: 'Banca de frutas',
    desenho: { tipo: 'obra', canteiro: 2 },
    conta: { tipo: 'obra', canteiro: 2 },
    moedas: 3,
    habilidade: 'construtor',
    minutos: [2, 3],
  },
  {
    id: 'c3',
    mundo: 'cidade-grande',
    nome: 'Passeio: padaria, escola e sorveteria',
    desenho: { tipo: 'lugares', usos: ['padaria', 'escola', 'sorveteria'] },
    conta: { tipo: 'lugares', usos: ['padaria', 'escola', 'sorveteria'] },
    moedas: 3,
    habilidade: 'explorador',
    minutos: [3, 4],
  },
  {
    id: 'c4',
    mundo: 'cidade-grande',
    nome: 'Ponto de ônibus',
    desenho: { tipo: 'obra', canteiro: 3 },
    conta: { tipo: 'obra', canteiro: 3 },
    moedas: 3,
    habilidade: 'construtor',
    minutos: [2, 3],
  },
  {
    id: 'c5',
    mundo: 'cidade-grande',
    nome: 'Pão da padeira',
    desenho: { tipo: 'item', item: 'pao', acao: 'pegar' },
    conta: { tipo: 'evento', chave: 'trocou:cozinheiro', meta: 1 },
    moedas: 3,
    habilidade: 'cozinheiro',
    minutos: [2, 3],
  },
  {
    id: 'c6',
    mundo: 'cidade-grande',
    nome: 'Sorveteria',
    desenho: { tipo: 'obra', canteiro: 4 },
    conta: { tipo: 'obra', canteiro: 4 },
    moedas: 5,
    habilidade: 'construtor',
    minutos: [5, 7],
  },
  {
    id: 'c7',
    mundo: 'cidade-grande',
    nome: 'Casinha com porta e janela',
    desenho: { tipo: 'obra', canteiro: 5 },
    conta: { tipo: 'obra', canteiro: 5 },
    moedas: 5,
    habilidade: 'construtor',
    minutos: [6, 8],
  },
  {
    id: 'c8',
    mundo: 'cidade-grande',
    nome: 'Coreto da praça',
    desenho: { tipo: 'obra', canteiro: 6 },
    conta: { tipo: 'obra', canteiro: 6 },
    moedas: 5,
    fantasia: 'colete-obra',
    habilidade: 'construtor',
    minutos: [6, 8],
  },
  // ------------------------------------------------------------ Rancho Alegre (7, 25 moedinhas)
  {
    id: 'r1',
    mundo: 'rancho-alegre',
    nome: 'Colheita do sítio',
    desenho: { tipo: 'item', item: 'trigo', acao: 'colher' },
    conta: { tipo: 'evento', chave: 'colheu', meta: 5 },
    moedas: 3,
    fantasia: 'caipira',
    habilidade: 'fazendeiro',
    minutos: [2, 3],
  },
  {
    id: 'r2',
    mundo: 'rancho-alegre',
    nome: 'Milho para 2 galinhas',
    desenho: { tipo: 'bicho', bicho: 'galinha', item: 'semente_milho' },
    conta: { tipo: 'evento', chave: 'criou:coelho', meta: 2 },
    moedas: 3,
    habilidade: 'bichos',
    minutos: [2, 3],
  },
  {
    id: 'r3',
    mundo: 'rancho-alegre',
    nome: 'Roça nova',
    desenho: { tipo: 'item', item: 'semente_trigo', acao: 'plantar' },
    conta: { tipo: 'evento', chave: 'plantou', meta: 6 },
    moedas: 3,
    habilidade: 'fazendeiro',
    minutos: [3, 4],
  },
  {
    id: 'r4',
    mundo: 'rancho-alegre',
    nome: 'Trigo para 2 vacas',
    desenho: { tipo: 'bicho', bicho: 'vaca', item: 'trigo' },
    conta: { tipo: 'evento', chave: 'criou:cervo', meta: 2 },
    moedas: 3,
    habilidade: 'bichos',
    minutos: [2, 4],
  },
  {
    id: 'r5',
    mundo: 'rancho-alegre',
    nome: 'Pão caseiro',
    desenho: { tipo: 'item', item: 'pao', acao: 'fazer' },
    conta: { tipo: 'evento', chave: 'fabricou:pao', meta: 1 },
    moedas: 4,
    habilidade: 'cozinheiro',
    minutos: [3, 4],
  },
  {
    id: 'r6',
    mundo: 'rancho-alegre',
    nome: '2 ovos do galinheiro',
    desenho: { tipo: 'item', item: 'ovo', acao: 'pegar' },
    conta: { tipo: 'evento', chave: 'coletou:ovo', meta: 2 },
    moedas: 4,
    habilidade: 'bichos',
    minutos: [6, 10],
    devagar: true,
  },
  {
    id: 'r7',
    mundo: 'rancho-alegre',
    nome: 'A sua roça cresceu',
    desenho: { tipo: 'item', item: 'bloco:65', acao: 'colher' },
    conta: { tipo: 'evento', chave: 'colheu:minha', meta: 6 },
    moedas: 5,
    fantasia: 'peao-campeao',
    habilidade: 'fazendeiro',
    minutos: [6, 10],
    devagar: true,
  },
  // ------------------------------------------------------------ Doce Reino (2, 15 moedinhas)
  {
    id: 'e1',
    mundo: 'doce-reino',
    nome: 'Bolo de aniversário',
    desenho: {
      tipo: 'arte',
      principal: 'boloFantasma',
      selo: 'sacoConfeitar',
      resultado: 'boloAceso',
      bolinha: 'boloAceso',
      bolinhas: ['camadaChocolate', 'camadaChantilly', 'velaAcesa'],
      placa: 'boloAceso',
    },
    // uma bolinha por camada pronta (chocolate, chantilly, a vela)
    conta: { tipo: 'evento', chave: 'bolo:camada', meta: 3 },
    moedas: 8,
    habilidade: 'construtor',
    minutos: [1, 2],
  },
  {
    id: 'e2',
    mundo: 'doce-reino',
    nome: 'Broto-doce para 2 ovelhas',
    desenho: {
      tipo: 'arte',
      principal: 'ovelha',
      selo: 'brotoDoce',
      resultado: 'ovelhaCoracao',
      bolinha: 'ovelha',
      placa: 'ovelha',
    },
    conta: { tipo: 'evento', chave: 'criou:cervo', meta: 2 },
    moedas: 7,
    habilidade: 'bichos',
    minutos: [1, 2],
  },
  // ------------------------------------------------------------ Vila Neon (3, 15 moedinhas)
  // spec 026 (parte 1, rodada 4): um estojo em cada zona, as lhamas do cercadinho da beira do
  // campo até a grade, e a volta no rinque de patins (16 nov 2026); moedinhas só no fim de cada
  // missão
  {
    id: 'f1',
    mundo: 'vila-neon',
    nome: 'Os instrumentos da banda',
    desenho: {
      tipo: 'arte',
      principal: 'estojoRaio',
      selo: 'lupa',
      resultado: 'palcoInstrumentos',
      bolinha: 'estojoRaio',
      bolinhas: ['teclado', 'guitarraRaio', 'baquetas'],
      placa: 'estojoRaio',
    },
    conta: { tipo: 'evento', chave: 'achou:instrumento', meta: 3 },
    moedas: 4,
    habilidade: 'explorador',
    minutos: [1, 2],
  },
  {
    id: 'f2',
    mundo: 'vila-neon',
    nome: 'Levar as lhamas para o show',
    desenho: {
      tipo: 'arte',
      principal: 'lhama',
      selo: 'feno',
      resultado: 'lhamaNotinhas',
      bolinha: 'lhama',
      placa: 'lhama',
    },
    conta: { tipo: 'evento', chave: 'levou:lhama', meta: 2 },
    moedas: 5,
    habilidade: 'bichos',
    minutos: [1, 2],
  },
  {
    // spec 026 (o dono, 16 nov 2026): a volta no rinque, no lugar do grande show (o show agora é
    // do bairro, toda noite, sem missão). Id novo: quem fez a f3 de antes faz esta também (as
    // moedinhas de antes ficam). Os patins vêm do suporte do rinque (um toque nele, sempre)
    id: 'f4',
    mundo: 'vila-neon',
    nome: 'Volta no rinque',
    desenho: {
      tipo: 'arte',
      principal: 'arcoNeon',
      selo: 'patins',
      resultado: 'patinsArco',
      bolinha: 'arcoAceso',
      placa: 'arcoAceso',
    },
    // um arco por bolinha, só de patins (o núcleo confere)
    conta: { tipo: 'evento', chave: 'rinque:arco', meta: 3 },
    moedas: 6,
    habilidade: 'explorador',
    minutos: [1, 2],
  },
  // spec 026 (parte 2, etapa B): as quatro missões do parque (5 + 4 + 4 + 5 = 18 moedinhas; o
  // mundo dá 33: com mais do que isso o unicórnio da lojinha chegava antes da 6ª sessão, e o
  // ritmo da 023 pede entre a 6ª e a 8ª). As regras e os lugares estão em `missoesParque.ts`
  {
    // o bilhete de três carimbos: o passeio inteiro em cada brinquedo carimba o dele (cada
    // carimbo é um "lugar": a bolinha de cada brinquedo acende no lugar dela)
    id: 'f5',
    mundo: 'vila-neon',
    nome: 'Bilhete do parque',
    desenho: {
      tipo: 'arte',
      principal: 'bilhete',
      selo: 'sentarBrinquedo',
      resultado: 'bilheteCarimbado',
      bolinha: 'carimbo',
      bolinhas: ['carimboRoda', 'carimboCavalinho', 'carimboCarrinho'],
      placa: 'bilhete',
    },
    conta: { tipo: 'lugares', usos: ['bilhete:roda', 'bilhete:carrossel', 'bilhete:bate'] },
    moedas: 5,
    habilidade: 'explorador',
    minutos: [2, 4],
  },
  {
    // os três balões da Dona Flor presos no parque: um toque de perto e o balão desce até a mão
    id: 'f6',
    mundo: 'vila-neon',
    nome: 'Balões fugidos',
    desenho: {
      tipo: 'arte',
      principal: 'balaoPreso',
      selo: 'pegar',
      resultado: 'balaoNaMao',
      // ('balao' já é o balão de fala do presente de nível: o do parque tem nome próprio)
      bolinha: 'balaoParque',
      placa: 'balaoParque',
    },
    conta: { tipo: 'evento', chave: 'pegou:balao', meta: 3 },
    // (o terceiro balão desce até a mão, volta para a Dona Flor e o de presente chega)
    festaEspera: 3200,
    moedas: 4,
    habilidade: 'explorador',
    minutos: [1, 2],
  },
  {
    // o feno do fardo no cocho da fazendinha, uma braçada para cada lhama
    id: 'f7',
    mundo: 'vila-neon',
    nome: 'Lanche das lhamas',
    desenho: {
      tipo: 'arte',
      principal: 'cocho',
      selo: 'feno',
      resultado: 'lhamaComendo',
      bolinha: 'feno',
      placa: 'cocho',
    },
    conta: { tipo: 'evento', chave: 'lanche:feno', meta: 2 },
    // (as lhamas chegam no cocho e pulam de alegria)
    festaEspera: 4600,
    moedas: 4,
    habilidade: 'bichos',
    minutos: [1, 2],
  },
  {
    // a argola e a pescaria (sempre acerta), a lhama de pelúcia de prenda e a entrega à vovó, na
    // portãozinho da Casa anos 80 (cada passo é um "lugar")
    id: 'f8',
    mundo: 'vila-neon',
    nome: 'Prenda para a vovó',
    desenho: {
      tipo: 'arte',
      principal: 'pelucia',
      selo: 'argola',
      resultado: 'vovoPresente',
      bolinha: 'pelucia',
      bolinhas: ['argola', 'peixinho', 'vovo'],
      placa: 'pelucia',
    },
    conta: { tipo: 'lugares', usos: ['prenda:argola', 'prenda:pescaria', 'prenda:vovo'] },
    // (a vovó recebe a prenda, comemora e solta corações)
    festaEspera: 2800,
    moedas: 5,
    habilidade: 'bichos',
    minutos: [2, 4],
  },
  // spec 026 (parte 3, etapa B): as quatro missões da Casa anos 80 e da rampa de skate. As regras
  // e os lugares estão em `missoesCasa.ts`; pagas só no fim, sem fantasia
  {
    // a fita da locadora, a fita no videocassete e o filme visto no sofá do lado da vovó
    id: 'f9',
    mundo: 'vila-neon',
    nome: 'Sessão de cinema',
    desenho: {
      tipo: 'arte',
      principal: 'fitaVideo',
      selo: 'tvMadeira',
      resultado: 'sessaoCinema',
      bolinha: 'fitaVideo',
      bolinhas: ['fitaVideo', 'fitaNaTv', 'sofaCinema'],
      placa: 'fitaVideo',
    },
    conta: { tipo: 'lugares', usos: ['cinema:fita', 'cinema:tv', 'cinema:sofa'] },
    // (a íris do fim do filme fecha e a vovó bate palminhas)
    festaEspera: 2200,
    moedas: 5,
    habilidade: 'explorador',
    minutos: [2, 4],
  },
  {
    // o ioiô do quintal, o pião da sala e o cubo do quarto, de volta para o baú
    id: 'f10',
    mundo: 'vila-neon',
    nome: 'Arrumar o quarto',
    desenho: {
      tipo: 'arte',
      principal: 'brinquedosEspalhados',
      selo: 'pegar',
      resultado: 'bauArrumado',
      bolinha: 'bauArrumado',
      bolinhas: ['ioioBolinha', 'piaoBolinha', 'cuboBolinha'],
      placa: 'bauArrumado',
    },
    conta: { tipo: 'lugares', usos: ['quarto:ioio', 'quarto:piao', 'quarto:cubo'] },
    // (o último brinquedo cai no baú e a tampa fecha)
    festaEspera: 1600,
    moedas: 4,
    habilidade: 'construtor',
    minutos: [2, 3],
  },
  {
    // três idas e voltas inteiras na rampa de skate (cada uma um carimbo)
    id: 'f11',
    mundo: 'vila-neon',
    nome: 'Volta na rampa',
    desenho: {
      tipo: 'arte',
      principal: 'rampaU',
      selo: 'skate',
      resultado: 'cartaoRampa',
      bolinha: 'carimboSkate',
      placa: 'rampaU',
    },
    conta: { tipo: 'evento', chave: 'andou:rampa', meta: 3 },
    moedas: 4,
    habilidade: 'explorador',
    minutos: [1, 2],
  },
  {
    // a vitamina da lanchonete para a vovó; ela dá a fatia de bolo de fubá da mesinha
    id: 'f12',
    mundo: 'vila-neon',
    nome: 'Bolo da vovó',
    desenho: {
      tipo: 'arte',
      principal: 'vitamina',
      selo: 'vovo',
      resultado: 'vovoBolo',
      bolinha: 'fatiaBolo',
      bolinhas: ['vitamina', 'fatiaBolo'],
      placa: 'fatiaBolo',
    },
    conta: { tipo: 'lugares', usos: ['bolo:vitamina', 'bolo:vovo'] },
    // (a vovó recebe a vitamina, comemora e a fatia voa até a mão)
    festaEspera: 2600,
    moedas: 5,
    habilidade: 'cozinheiro',
    minutos: [2, 3],
  },
  // ------------------------------------------------------------ Noite das Fantasias (parte 1)
  // spec 027 (T17): n1 a n5, 5 + 4 + 4 + 5 + 4 = 22 moedinhas, só no fim de cada missão e sem
  // fantasia (as do tema são de graça). Cada criança tem o progresso dela com os objetos únicos
  // do mundo (a regra está no núcleo, `nucleo/baile.ts`, T18). De lugares (cada passo uma
  // bolinha, não voltam no bis): n1, n3, n4 e n5; de ação (voltam no bis): n2
  {
    // as cinco portas da rua (a da Vovó é uma): cada campainha, um doce na sacola de quem tocou
    id: 'n1',
    mundo: 'noite-das-fantasias',
    nome: 'Doces ou travessuras',
    desenho: {
      tipo: 'arte',
      principal: 'sacolaVazia',
      selo: 'campainha',
      resultado: 'sacolaCheia',
      bolinha: 'item:brigadeiro',
      placa: 'campainha',
    },
    conta: {
      tipo: 'lugares',
      usos: ['doces:porta1', 'doces:porta2', 'doces:porta3', 'doces:porta4', 'doces:porta5'],
    },
    moedas: 5,
    habilidade: 'explorador',
    minutos: [2, 3],
  },
  {
    // as cinco lanternas do caminho do bosque, um toque em cada (de dia e de noite); a lanterna
    // já acesa por um amigo conta e pisca (o núcleo manda uma chave por lanterna desta criança)
    id: 'n2',
    mundo: 'noite-das-fantasias',
    nome: 'O Conde Dudu tem medo do escuro',
    desenho: {
      tipo: 'arte',
      principal: 'lanternaApagada',
      // (T19: o Conde Dudu no cartão: a lanterna apagada + o Dudu com medo → o bosque aceso
      // com o Dudu sorrindo)
      selo: 'dudu',
      resultado: 'bosqueAceso',
      bolinha: 'lanternaAcesa',
      placa: 'lanternaAcesa',
    },
    conta: { tipo: 'evento', chave: 'acendeu:lanterna', meta: 5 },
    moedas: 4,
    habilidade: 'explorador',
    minutos: [1, 2],
  },
  {
    // três esconderijos, um de cada vez: atrás da abóbora gigante, na quina de uma casinha e
    // atrás de uma árvore do bosque (a Lulu escondida é uma cópia só na tela de quem procura)
    id: 'n3',
    mundo: 'noite-das-fantasias',
    nome: 'Esconde-esconde com a Lulu',
    desenho: {
      tipo: 'arte',
      principal: 'lulu',
      selo: 'lupa',
      resultado: 'luluAchada',
      bolinha: 'lulu',
      placa: 'lulu',
    },
    conta: { tipo: 'lugares', usos: ['lulu:abobora', 'lulu:casinha', 'lulu:bosque'] },
    moedas: 4,
    habilidade: 'explorador',
    minutos: [1, 2],
  },
  {
    // a horta (plantar, regar e colher), a bancada (a carinha) e a porta da Vovó (o lampião)
    id: 'n4',
    mundo: 'noite-das-fantasias',
    nome: 'Abóbora de carinha',
    desenho: {
      tipo: 'arte',
      principal: 'item:bloco:65',
      selo: 'plantar',
      resultado: 'aboboraCarinha',
      bolinha: 'aboboraCarinha',
      bolinhas: ['item:bloco:65', 'aboboraCarinha', 'portaLampiao'],
      placa: 'aboboraCarinha',
    },
    conta: { tipo: 'lugares', usos: ['abobora:horta', 'abobora:carinha', 'abobora:porta'] },
    moedas: 5,
    habilidade: 'fazendeiro',
    minutos: [2, 3],
  },
  {
    // as patinhas do Tufinho da varanda até a horta; um toque chama e ele segue a criança de
    // volta até a Vovó (a entrega conta para quem está perto)
    id: 'n5',
    mundo: 'noite-das-fantasias',
    nome: 'O gato da Vovó sumiu',
    desenho: {
      tipo: 'arte',
      principal: 'tufinho',
      selo: 'patinhas',
      resultado: 'tufinhoColo',
      bolinha: 'tufinho',
      bolinhas: ['tufinho', 'tufinhoColo'],
      placa: 'tufinho',
    },
    conta: { tipo: 'lugares', usos: ['tufinho:achou', 'tufinho:vovo'] },
    moedas: 4,
    habilidade: 'bichos',
    minutos: [2, 3],
  },
  // ------------------------------------------------------------ Noite das Fantasias (parte 2)
  // spec 027 (T29): n6 a n8, 5 + 5 + 5 = 15 moedinhas (o mundo fica com 37; a parte 3 traz 8).
  // De lugares: n6 e n8; de ação (volta no bis): n7. A regra de cada criança está no núcleo
  // (`nucleo/baileFesta.ts`)
  {
    // a uva, a hortelã e a maçã (em qualquer ordem) e, com as três, o caldeirão da sala da Vovó
    id: 'n6',
    mundo: 'noite-das-fantasias',
    nome: 'A poção da Vovó',
    desenho: {
      tipo: 'arte',
      principal: 'caldeiraoVovo',
      selo: 'frutasPocao',
      // (3ª rodada do portão da parte 2: a poção desenhada; a miniatura do item, ampliada no
      // cartão, saía serrilhada)
      resultado: 'pocaoUva',
      bolinha: 'frutasPocao',
      bolinhas: ['item:frutinhas', 'hortela', 'item:maca', 'item:pocao_uva'],
      placa: 'caldeiraoVovo',
    },
    conta: { tipo: 'lugares', usos: ['pocao:uva', 'pocao:hortela', 'pocao:maca', 'pocao:caldeirao'] },
    moedas: 5,
    // (as frutas da horta e do quintal: o fazendeiro, que a festa já alimenta)
    habilidade: 'fazendeiro',
    minutos: [2, 3],
  },
  {
    // vestir no cabide da loja (ou já chegar fantasiada), o espelho mágico e a ponta do palco:
    // com amigos, todos os fantasiados no palco no último passo desfilam juntos
    id: 'n7',
    mundo: 'noite-das-fantasias',
    nome: 'O desfile',
    desenho: {
      tipo: 'arte',
      principal: 'espelhoMagico',
      selo: 'cabideFantasia',
      resultado: 'desfile',
      bolinha: 'desfile',
      bolinhas: ['cabideFantasia', 'espelhoMagico', 'desfile'],
      placa: 'desfile',
    },
    conta: { tipo: 'evento', chave: 'desfile:passo', meta: 3 },
    moedas: 5,
    habilidade: 'explorador',
    minutos: [2, 3],
  },
  {
    // o pandeiro da Vovó, o chocalho da Loja e o xilofone do Castelinho; com os três, o show no
    // palco (o Bento no bumbo e os moradores dançando)
    id: 'n8',
    mundo: 'noite-das-fantasias',
    nome: 'A banda da festa',
    desenho: {
      tipo: 'arte',
      principal: 'item:pandeiro',
      selo: 'bumbo',
      resultado: 'bandaShow',
      bolinha: 'bumbo',
      bolinhas: ['item:pandeiro', 'item:chocalho_abobora', 'item:xilofone', 'bandaShow'],
      placa: 'bandaShow',
    },
    conta: { tipo: 'lugares', usos: ['banda:pandeiro', 'banda:chocalho', 'banda:xilofone', 'banda:show'] },
    moedas: 5,
    habilidade: 'explorador',
    minutos: [2, 3],
  },
  // ------------------------------------------------------------ Noite das Fantasias (parte 3)
  // spec 027 (T36): n9 e n10, 4 + 4 = 8 moedinhas (o mundo fica com 45). As duas são de ação (voltam
  // no bis). A regra de cada criança está no núcleo (`nucleo/baileVoltas.ts`); a habilidade e os
  // minutos seguem a n2 (a irmã de ação mais parecida: um toque ou uma passada em cada lugar)
  {
    // os três arcos de lanternas (um na rua, dois na praça): passar de vassoura acende cada um; o
    // arco já aceso por um amigo conta e pisca (o núcleo manda uma chave por arco desta criança)
    id: 'n9',
    mundo: 'noite-das-fantasias',
    nome: 'Volta de vassoura',
    desenho: {
      tipo: 'arte',
      principal: 'vassoura',
      selo: 'arcoLanternas',
      resultado: 'arcosAcesos',
      bolinha: 'arcoAceso',
      placa: 'arcoAceso',
    },
    conta: { tipo: 'evento', chave: 'vassoura:arco', meta: 3 },
    moedas: 4,
    habilidade: 'explorador',
    minutos: [1, 2],
  },
  {
    // o Trem das Risadas: em cada embarque, na passagem perto do túnel, um toque na tela (ou o
    // "acenar" da roda) e o fantasminha acena de volta; três embarques (uma chave por embarque)
    id: 'n10',
    mundo: 'noite-das-fantasias',
    nome: 'Tchau, fantasminhas!',
    desenho: {
      tipo: 'arte',
      principal: 'vagaozinho',
      selo: 'maozinha',
      resultado: 'fantasminhasAcenando',
      bolinha: 'fantasminhaAcenando',
      placa: 'vagaozinho',
    },
    conta: { tipo: 'evento', chave: 'tchau:fantasminha', meta: 3 },
    moedas: 4,
    habilidade: 'explorador',
    // (três voltas de uns 30 s, com a espera na estação)
    minutos: [2, 3],
  },
];

const POR_ID: ReadonlyMap<string, Missao> = new Map(MISSOES.map((m) => [m.id, m]));
export const missaoPorId = (id: string): Missao | undefined => POR_ID.get(id);
export function missoesDoMundo(mundo: MundoAlma | null): Missao[] {
  return mundo ? MISSOES.filter((m) => m.mundo === mundo) : [];
}
export function moedasDoMundo(mundo: MundoAlma): number {
  return missoesDoMundo(mundo).reduce((s, m) => s + m.moedas, 0);
}
/** Quanto a missão pede (a obra tem a conta dela no núcleo: aqui vale 1). */
export function metaDa(m: Missao): number {
  return m.conta.tipo === 'evento'
    ? m.conta.meta
    : m.conta.tipo === 'lugares'
      ? m.conta.usos.length
      : 1;
}
/** As missões que podem voltar no bis (as de ação; obra e passeio só acontecem uma vez). */
export function missoesDeBis(mundo: MundoAlma | null): Missao[] {
  return missoesDoMundo(mundo).filter((m) => m.conta.tipo === 'evento');
}

// ------------------------------------------------------------------ ganhos das ações soltas
/**
 * XP e pontos de habilidade de cada ação que o núcleo decide (as chaves do diário). Spec: obra
 * 1 por bloco; colher maduro 2; plantar 1; dar comida a um bicho 4; pão 5; lugar novo 5; troca
 * com morador 3; pôr bloco 0,2.
 */
export const GANHO_DE_EVENTO: Readonly<
  Record<string, { xp: number; hab?: readonly [IdHabilidade, number] }>
> = {
  'obra:bloco': { xp: 1, hab: ['construtor', 0.2] },
  colocou: { xp: 0.2, hab: ['construtor', 0.1] },
  'visitou:lugar': { xp: 5, hab: ['explorador', 1] },
  'criou:coelho': { xp: 4, hab: ['bichos', 1] },
  'criou:cervo': { xp: 4, hab: ['bichos', 1] },
  colheu: { xp: 2, hab: ['fazendeiro', 0.5] },
  // a planta que o próprio jogador plantou vem junto com 'colheu' (conta só a missão r7)
  'colheu:minha': { xp: 0 },
  plantou: { xp: 1, hab: ['fazendeiro', 0.25] },
  'coletou:ovo': { xp: 3, hab: ['bichos', 0.5] },
  // spec 031: o bloco do bolo do canto do Doce
  'bolo:bloco': { xp: 1, hab: ['construtor', 0.2] },
  'bolo:camada': { xp: 0 },
  // spec 026: o estojo achado, a lhama levada até a grade e a caixa do show acesa
  'achou:instrumento': { xp: 3, hab: ['explorador', 0.5] },
  'levou:lhama': { xp: 4, hab: ['bichos', 1] },
  'show:caixa': { xp: 2, hab: ['construtor', 0.3] },
  // spec 027: a lanterna do caminho do bosque (a n2), uma vez por lanterna de cada criança
  'acendeu:lanterna': { xp: 2, hab: ['explorador', 0.5] },
  // spec 027 (T36): o arco de lanternas da n9 (uma vez por arco de cada criança em cada rodada) e
  // o tchau no túnel da n10 (uma vez por embarque), no ganho da lanterna da n2
  'vassoura:arco': { xp: 2, hab: ['explorador', 0.5] },
  'tchau:fantasminha': { xp: 2, hab: ['explorador', 0.5] },
  // receita de comida (o pão e as outras): o núcleo manda a chave 'cozinhou' para o ganho
  cozinhou: { xp: 5, hab: ['cozinheiro', 1] },
  // receita que não é comida (ferramenta, bloco): pouco, e conta para o cozinheiro (pedido
  // do dono: fazer coisas na bancada também é cozinhar um pouquinho)
  fabricou: { xp: 1, hab: ['cozinheiro', 0.25] },
  'fundiu:pipoca': { xp: 4, hab: ['cozinheiro', 1] },
  'trocou:cozinheiro': { xp: 3, hab: ['cozinheiro', 1] },
  'trocou:ferreiro': { xp: 3 },
  'trocou:construtor': { xp: 3, hab: ['construtor', 0.5] },
};
/**
 * O ganho de uma chave (pedido do dono: o nível e as habilidades sobem em qualquer mundo): a
 * chave exata, ou a família dela ('criou:ovelha' vale como dar comida a qualquer bicho; a comida
 * tirada da fornalha vale como a pipoca).
 */
export function ganhoDaChave(
  chave: string,
): { xp: number; hab?: readonly [IdHabilidade, number] } | undefined {
  const g = GANHO_DE_EVENTO[chave];
  if (g) return g;
  if (chave.startsWith('criou:')) return GANHO_DE_EVENTO['criou:coelho'];
  if (chave.startsWith('fundiu:')) return GANHO_DE_EVENTO['fundiu:pipoca'];
  if (chave.startsWith('trocou:')) return GANHO_DE_EVENTO['trocou:ferreiro'];
  return undefined;
}
/** Segundos em que o mesmo bicho alimentado de novo não conta (sem limite por dia). */
export const ESPERA_MESMO_BICHO = 60;

// ------------------------------------------------------------------ habilidades
export interface Habilidade {
  id: IdHabilidade;
  desenho: string;
  cor: string;
  nome: string;
  mundos: readonly MundoAlma[];
  conta: string;
}
/** Pontos para cada estrela (1 a 5) de qualquer habilidade. */
export const ESTRELAS_HABILIDADE = [5, 15, 30, 50, 80] as const;
export const HABILIDADES: readonly Habilidade[] = [
  {
    id: 'construtor',
    desenho: 'construtor',
    cor: '#f28b2c',
    nome: 'Construtor',
    mundos: ['cidade-grande', 'rancho-alegre', 'doce-reino', 'vila-neon'],
    conta: 'blocos na obra, construções, trocas com o construtor',
  },
  {
    id: 'explorador',
    desenho: 'explorador',
    cor: '#3f9ad8',
    nome: 'Explorador',
    mundos: ['cidade-grande', 'rancho-alegre', 'vila-neon', 'noite-das-fantasias'],
    conta: 'lugares novos',
  },
  {
    id: 'bichos',
    desenho: 'bichos',
    cor: '#e05a7a',
    nome: 'Amigo dos bichos',
    mundos: ['rancho-alegre', 'doce-reino', 'vila-neon', 'noite-das-fantasias'],
    conta:
      'bicho alimentado ou criado, ovos (o mesmo bicho não conta de novo em menos de 1 minuto)',
  },
  {
    id: 'fazendeiro',
    desenho: 'fazendeiro',
    cor: '#5cbf4f',
    nome: 'Fazendeiro',
    mundos: ['rancho-alegre', 'noite-das-fantasias'],
    conta: 'plantar e colher maduro',
  },
  {
    id: 'cozinheiro',
    desenho: 'cozinheiro',
    cor: '#c9772a',
    nome: 'Cozinheiro',
    mundos: ['cidade-grande', 'rancho-alegre'],
    conta: 'pão, pipoca, pão da padeira',
  },
];
export function estrelasDe(pontos: number): { estrelas: number; fracao: number } {
  let n = 0;
  while (n < 5 && pontos >= ESTRELAS_HABILIDADE[n]) n++;
  if (n >= 5) return { estrelas: 5, fracao: 1 };
  const de = n === 0 ? 0 : ESTRELAS_HABILIDADE[n - 1];
  return { estrelas: n, fracao: (pontos - de) / (ESTRELAS_HABILIDADE[n] - de) };
}

// ------------------------------------------------------------------ nível da criança
/** XP total para chegar aos níveis 1 a 10 (depois do 10: +200 por nível). */
export const XP_DO_NIVEL = [0, 40, 100, 180, 280, 400, 540, 700, 880, 1080] as const;
export const XP_POR_NIVEL_DEPOIS_DO_10 = 200;
/** XP total para chegar ao nível `n` (n >= 1). */
export function xpParaNivel(n: number): number {
  if (n <= 1) return 0;
  if (n <= XP_DO_NIVEL.length) return XP_DO_NIVEL[n - 1];
  return XP_DO_NIVEL[XP_DO_NIVEL.length - 1] + (n - XP_DO_NIVEL.length) * XP_POR_NIVEL_DEPOIS_DO_10;
}
export function nivelDoXp(xp: number): { nivel: number; fracao: number; falta: number } {
  let n = 1;
  while (xp >= xpParaNivel(n + 1)) n++;
  const de = xpParaNivel(n);
  const ate = xpParaNivel(n + 1);
  return { nivel: n, fracao: (xp - de) / (ate - de), falta: Math.max(0, ate - xp) };
}

export interface PresenteNivel {
  nivel: number;
  desenho: string;
  nome: string;
  moedas: number;
}
/** O presentinho de cada nível: pequeno, visível, nunca premium; todos à vista antes. */
export const PRESENTES_NIVEL: readonly PresenteNivel[] = [
  { nivel: 2, desenho: 'etiqueta', nome: 'Etiqueta do nome colorida', moedas: 2 },
  { nivel: 3, desenho: 'gestoEstrela', nome: 'Gesto novo: pulo de estrela', moedas: 2 },
  { nivel: 4, desenho: 'tinta', nome: 'Cor nova para as fantasias: lilás', moedas: 2 },
  { nivel: 5, desenho: 'moldura', nome: 'Moldura de foto de flores', moedas: 3 },
  { nivel: 6, desenho: 'balao', nome: 'Balão de fala com estrelinha', moedas: 3 },
  { nivel: 7, desenho: 'etiquetaEstrela', nome: 'Etiqueta do nome com estrela', moedas: 3 },
  { nivel: 8, desenho: 'gestoReverencia', nome: 'Gesto novo: reverência', moedas: 3 },
  { nivel: 9, desenho: 'tintaMenta', nome: 'Cor nova para as fantasias: menta', moedas: 3 },
  { nivel: 10, desenho: 'trofeu', nome: 'Troféu do nível 10 no álbum', moedas: 5 },
];

// ------------------------------------------------------------------ banca do mundo
/** Item da banca: só do tema do mundo, preço fixo, entregue de verdade pelo núcleo. */
export interface ItemBanca {
  id: string;
  mundo: MundoAlma;
  nome: string;
  preco: number;
  /** O item do jogo que vai para a mochila (a galinha não: vem criada no galinheiro). */
  item: string | null;
  qtd: number;
  desenho: string;
}
export const BANCA: readonly ItemBanca[] = [
  {
    id: 'flores',
    mundo: 'cidade-grande',
    nome: 'Flores para a praça',
    preco: 3,
    item: 'bloco:9',
    qtd: 6,
    desenho: 'item:bloco:9',
  },
  {
    id: 'toldo-verde',
    mundo: 'cidade-grande',
    nome: 'Toldo verde',
    preco: 4,
    item: 'bloco:100',
    qtd: 8,
    desenho: 'item:bloco:100',
  },
  {
    id: 'toldo-vermelho',
    mundo: 'cidade-grande',
    nome: 'Toldo vermelho',
    preco: 4,
    item: 'bloco:99',
    qtd: 8,
    desenho: 'item:bloco:99',
  },
  {
    id: 'poste',
    mundo: 'cidade-grande',
    nome: 'Poste de luz',
    preco: 5,
    item: 'bloco:97',
    qtd: 4,
    desenho: 'item:bloco:97',
  },
  {
    id: 'janela-acesa',
    mundo: 'cidade-grande',
    nome: 'Janela acesa',
    preco: 5,
    item: 'bloco:94',
    qtd: 6,
    desenho: 'item:bloco:94',
  },
  {
    id: 'feno',
    mundo: 'rancho-alegre',
    nome: 'Fardos de feno',
    preco: 3,
    item: 'bloco:81',
    qtd: 4,
    desenho: 'item:bloco:81',
  },
  {
    id: 'sementes-abobora',
    mundo: 'rancho-alegre',
    nome: 'Sementes de abóbora',
    preco: 3,
    item: 'semente_abobora',
    qtd: 6,
    desenho: 'item:semente_abobora',
  },
  {
    id: 'lampiao',
    mundo: 'rancho-alegre',
    nome: 'Lampião de abóbora',
    preco: 4,
    item: 'bloco:66',
    qtd: 2,
    desenho: 'item:bloco:66',
  },
  {
    id: 'porteira',
    mundo: 'rancho-alegre',
    nome: 'Porteira',
    preco: 4,
    item: 'bloco:82',
    qtd: 2,
    desenho: 'item:bloco:82',
  },
  {
    id: 'cerca',
    mundo: 'rancho-alegre',
    nome: 'Cerca do curral',
    preco: 4,
    item: 'bloco:61',
    qtd: 12,
    desenho: 'item:bloco:61',
  },
  {
    id: 'galinha',
    mundo: 'rancho-alegre',
    nome: 'Galinha para o galinheiro',
    preco: 6,
    item: null,
    qtd: 1,
    desenho: 'galinha',
  },
  // spec 031: só blocos do tema, preço fixo (nada de fondant de várias cores junto)
  {
    id: 'flor-confeito',
    mundo: 'doce-reino',
    nome: 'Flor de confeito',
    preco: 3,
    item: 'bloco:9',
    qtd: 6,
    desenho: 'item:bloco:9',
  },
  {
    id: 'velas',
    mundo: 'doce-reino',
    nome: 'Velas de aniversário',
    preco: 3,
    item: 'bloco:37',
    qtd: 4,
    desenho: 'item:bloco:37',
  },
  {
    id: 'bolo-chantilly',
    mundo: 'doce-reino',
    nome: 'Bolo com chantilly',
    preco: 4,
    item: 'bloco:20',
    qtd: 8,
    desenho: 'item:bloco:20',
  },
  {
    id: 'balinhas',
    mundo: 'doce-reino',
    nome: 'Arbusto de balinhas',
    preco: 4,
    item: 'bloco:54',
    qtd: 4,
    desenho: 'item:bloco:54',
  },
  {
    id: 'geleia',
    mundo: 'doce-reino',
    nome: 'Pote de geleia que brilha',
    preco: 5,
    item: 'bloco:38',
    qtd: 4,
    desenho: 'item:bloco:38',
  },
  // spec 026: a banca da Vila Neon (blocos do bairro; patins nunca: são de graça no suporte)
  {
    id: 'pista-neon',
    mundo: 'vila-neon',
    nome: 'Piso de pista que acende',
    preco: 3,
    item: 'bloco:106',
    qtd: 12,
    desenho: 'item:bloco:106',
  },
  {
    id: 'poster',
    mundo: 'vila-neon',
    nome: 'Parede de pôster',
    preco: 3,
    item: 'bloco:108',
    qtd: 4,
    desenho: 'item:bloco:108',
  },
  {
    id: 'letreiro-neon',
    mundo: 'vila-neon',
    nome: 'Letreiro de neon',
    preco: 4,
    item: 'bloco:107',
    qtd: 4,
    desenho: 'item:bloco:107',
  },
  {
    id: 'faixa-neon',
    mundo: 'vila-neon',
    nome: 'Faixa de neon',
    preco: 4,
    item: 'bloco:115',
    qtd: 6,
    desenho: 'item:bloco:115',
  },
  {
    id: 'caixa-som',
    mundo: 'vila-neon',
    nome: 'Caixa de som',
    preco: 5,
    item: 'bloco:104',
    qtd: 2,
    desenho: 'item:bloco:104',
  },
  {
    id: 'trelica',
    mundo: 'vila-neon',
    nome: 'Treliça cromada',
    preco: 5,
    item: 'bloco:105',
    qtd: 8,
    desenho: 'item:bloco:105',
  },
  // spec 027 (pergunta 2): a banca da Noite das Fantasias, só blocos deste mundo. O lampião de
  // abóbora não entra (o Rancho já vende)
  {
    id: 'telha-roxa',
    mundo: 'noite-das-fantasias',
    nome: 'Telha roxa',
    preco: 3,
    item: 'bloco:117',
    qtd: 12,
    desenho: 'item:bloco:117',
  },
  {
    id: 'folhas-laranja',
    mundo: 'noite-das-fantasias',
    nome: 'Folhas laranja',
    preco: 3,
    item: 'bloco:120',
    qtd: 8,
    desenho: 'item:bloco:120',
  },
  {
    id: 'teia-barbante',
    mundo: 'noite-das-fantasias',
    nome: 'Teia de barbante',
    preco: 3,
    item: 'bloco:119',
    qtd: 4,
    desenho: 'item:bloco:119',
  },
  {
    id: 'janela-torta',
    mundo: 'noite-das-fantasias',
    nome: 'Janela torta acesa',
    preco: 4,
    item: 'bloco:125',
    qtd: 4,
    desenho: 'item:bloco:125',
  },
  {
    id: 'toldinho',
    mundo: 'noite-das-fantasias',
    nome: 'Toldinho listrado',
    preco: 4,
    item: 'bloco:126',
    qtd: 4,
    desenho: 'item:bloco:126',
  },
  {
    id: 'caldeirao',
    mundo: 'noite-das-fantasias',
    nome: 'Caldeirão',
    preco: 5,
    item: 'bloco:127',
    qtd: 1,
    desenho: 'item:bloco:127',
  },
];
export function bancaDoMundo(mundo: MundoAlma): ItemBanca[] {
  return BANCA.filter((i) => i.mundo === mundo);
}
/** O item da banca, só se for do tema deste mundo. */
export function itemDaBanca(mundo: MundoAlma | null, id: string): ItemBanca | undefined {
  return mundo ? BANCA.find((i) => i.id === id && i.mundo === mundo) : undefined;
}
/** Segundos entre duas compras na banca, por jogador. */
export const ESPERA_BANCA = 2;
/** Compras na banca por jogador numa sessão da sala (o núcleo aberto). */
export const COMPRAS_POR_SESSAO = 30;
/** Pilhas no baú da banca (o que não coube na mochila espera aqui). */
export const MAX_BAU_BANCA = 12;

export type RecusaBanca = 'tema' | 'saldo' | 'espera' | 'limite' | 'cheio' | 'galinha';

/** A conta da banca: o que o núcleo confere antes de entregar (fora a mochila e a galinha). */
export function conferirBanca(
  mundo: MundoAlma | null,
  id: string,
  saldo: number,
  compras: number,
  segundosDesdeUltima: number,
): { ok: true; item: ItemBanca } | { ok: false; motivo: RecusaBanca } {
  const item = itemDaBanca(mundo, id);
  if (!item) return { ok: false, motivo: 'tema' };
  if (!(saldo >= item.preco)) return { ok: false, motivo: 'saldo' };
  if (segundosDesdeUltima < ESPERA_BANCA - 1e-9) return { ok: false, motivo: 'espera' };
  if (compras >= COMPRAS_POR_SESSAO) return { ok: false, motivo: 'limite' };
  return { ok: true, item };
}

// ------------------------------------------------------------------ lojinha premium
/**
 * O lugar de cada premium no boneco (uma peça por lugar). Spec 036: `andar` (os brinquedos de
 * andar), `chapeu` (o boné de hélice) e `mao` (a varinha de bolhas, o guarda-chuva e a pipa, na
 * mão esquerda). As categorias novas entram sempre no fim (a ordem é a de passar a limpo).
 */
export type CategoriaPremium =
  | 'roupa'
  | 'costas'
  | 'fantasia'
  | 'bicho'
  | 'andar'
  | 'chapeu'
  | 'mao';
export const CATEGORIAS_PREMIUM: readonly CategoriaPremium[] = [
  'roupa',
  'costas',
  'fantasia',
  'bicho',
  'andar',
  'chapeu',
  'mao',
];
export interface ItemPremium {
  id: string;
  categoria: CategoriaPremium;
  nome: string;
  preco: number;
  efeito: string;
  desenho: string;
}
/**
 * Catálogo de lançamento (decisão do dono: só o que está pronto). Preço fixo, sempre à venda,
 * nada some. Nenhuma missão, nível ou habilidade dá estes itens.
 */
export const PREMIUM: readonly ItemPremium[] = [
  {
    id: 'camiseta-aquario',
    categoria: 'roupa',
    nome: 'Camiseta aquário',
    preco: 15,
    efeito: 'peixinhos nadando em volta do corpo e bolhas subindo; brilho de pérola nas bordas',
    desenho: 'premium:camiseta-aquario',
  },
  {
    id: 'tenis-cometa',
    categoria: 'roupa',
    nome: 'Tênis-cometa',
    preco: 20,
    // (spec 038: o tênis Violeta e ouro, sem o azul; o mesmo id e o mesmo preço)
    efeito: 'faixa de luz de ouro; pegadas de luz e estrelinhas a cada passo',
    desenho: 'premium:tenis-cometa',
  },
  {
    id: 'capa-estrelas',
    categoria: 'costas',
    nome: 'Capa de estrelas',
    preco: 30,
    efeito: 'balança com o andar e o vento; estrelas que piscam',
    desenho: 'premium:capa-estrelas',
  },
  {
    id: 'dragao',
    categoria: 'fantasia',
    nome: 'Dragãozinho',
    preco: 55,
    efeito: 'capuz de dragão e asas que batem',
    desenho: 'premium:dragao',
  },
  {
    id: 'pinguim',
    categoria: 'bicho',
    nome: 'Pinguinzinho',
    preco: 60,
    efeito: 'segue gingando e escorrega de barriga',
    desenho: 'premium:pinguim',
  },
  {
    id: 'unicornio',
    categoria: 'bicho',
    nome: 'Unicórnio-pônei',
    preco: 80,
    efeito: 'trota atrás, pula junto, chifre que brilha e coraçõezinhos',
    desenho: 'premium:unicornio',
  },
  // spec 036 (dono, 22 a 24 nov 2026): os 12 da lojinha maior. Os de andar são só enfeite: a
  // mesma velocidade, o mesmo pulo e o mesmo caminho de quem anda a pé.
  {
    id: 'patinete-luz',
    categoria: 'andar',
    nome: 'Patinete de luz',
    preco: 110,
    efeito: 'anda de pé, dando impulso com o pé; as 3 rodinhas acendem em verde-água quando rodam',
    desenho: 'premium:patinete-luz',
  },
  {
    id: 'carrinho-pedal',
    categoria: 'andar',
    nome: 'Carrinho de pedal',
    preco: 140,
    efeito: 'sentada no carrinho aberto, com volante e bandeirinha; os faróis acendem de noite',
    desenho: 'premium:carrinho-pedal',
  },
  {
    id: 'bicicletinha',
    categoria: 'andar',
    nome: 'Bicicletinha',
    preco: 120,
    efeito: 'pedala de verdade, com rodinhas de apoio e cestinha com uma flor',
    desenho: 'premium:bicicletinha',
  },
  {
    id: 'nuvem-fofa',
    categoria: 'andar',
    nome: 'Nuvem fofa',
    preco: 150,
    efeito: 'sentada, flutua baixinho balançando devagar e deixa nuvenzinhas para trás',
    desenho: 'premium:nuvem-fofa',
  },
  // spec 038 (o pedido do filho do dono, 25 nov 2026): a moto dourada, na aba dos de andar,
  // depois da nuvem. Só enfeite, como os outros de andar. A rede continua 18: o servidor e o
  // site de antes a tiram sem quebrar (`tests/rede/versao-038.test.ts`)
  {
    id: 'motoquinha-dourada',
    categoria: 'andar',
    nome: 'Motoquinha dourada',
    preco: 140,
    efeito: 'sentada na motoquinha, com farol que acende de noite e rodinhas de apoio',
    desenho: 'premium:motoquinha-dourada',
  },
  {
    id: 'passarinho-ombro',
    categoria: 'bicho',
    nome: 'Passarinho de ombro',
    preco: 45,
    efeito: 'mora no ombro, balança junto e bate as asinhas',
    desenho: 'premium:passarinho-ombro',
  },
  {
    id: 'bone-helice',
    categoria: 'chapeu',
    nome: 'Boné de hélice',
    preco: 30,
    efeito: 'a hélice gira devagar com a criança parada e rápido quando ela corre',
    desenho: 'premium:bone-helice',
  },
  {
    id: 'pijama-nuvem',
    categoria: 'roupa',
    nome: 'Pijama de nuvem',
    preco: 35,
    efeito: 'azul-céu com nuvenzinhas, gola fofa e pantufas de nuvem',
    desenho: 'premium:pijama-nuvem',
  },
  {
    id: 'asas-borboleta',
    categoria: 'costas',
    nome: 'Asas de borboleta',
    preco: 55,
    efeito: 'lilás e rosa com bolinhas; batem devagar, e mais rápido quando a criança corre',
    desenho: 'premium:asas-borboleta',
  },
  {
    id: 'mochila-foguete',
    categoria: 'costas',
    nome: 'Mochila-foguete',
    preco: 65,
    efeito: 'foguetinho com janelinha, soltando fumacinha branca',
    desenho: 'premium:mochila-foguete',
  },
  {
    id: 'varinha-bolhas',
    categoria: 'mao',
    nome: 'Varinha de bolhas',
    preco: 40,
    efeito: 'solta bolhas que sobem devagar e estouram sozinhas',
    desenho: 'premium:varinha-bolhas',
  },
  {
    id: 'guarda-chuva-gotinhas',
    categoria: 'mao',
    nome: 'Guarda-chuva de gotinhas',
    preco: 45,
    efeito: 'lilás e branco, gira devagar no alto; gotinhas azuis caem em volta, sem molhar',
    desenho: 'premium:guarda-chuva-gotinhas',
  },
  {
    id: 'pipa-lacinhos',
    categoria: 'mao',
    nome: 'Pipa de lacinhos',
    preco: 50,
    efeito: 'amarela e azul, presa na mão por uma linha, voando atrás e acima da criança com o rabo de lacinhos',
    desenho: 'premium:pipa-lacinhos',
  },
];
export const premiumPorId = (id: string): ItemPremium | undefined =>
  PREMIUM.find((p) => p.id === id);

/**
 * Premium que trocaram de nome depois de o site já estar no ar (o id antigo pode estar guardado
 * no aparelho da criança ou chegar de um amigo com o jogo de antes). Quem lê id de fora passa
 * por `idPremiumAtual`: a criança continua com o que comprou e vestiu.
 *
 * - `camiseta-arco-iris` → `camiseta-aquario` (decisão do dono: nada de arco-íris nos premium;
 *   o mesmo lugar no catálogo e o mesmo preço).
 */
export const PREMIUM_RENOMEADOS: Readonly<Record<string, string>> = {
  'camiseta-arco-iris': 'camiseta-aquario',
};
export const idPremiumAtual = (id: string): string =>
  Object.hasOwn(PREMIUM_RENOMEADOS, id) ? PREMIUM_RENOMEADOS[id] : id;

/**
 * Categorias que dividem o mesmo lugar no boneco: as asas do dragãozinho (fantasia) ficam nas
 * costas, onde vai a capa, e o capuz dele fica na cabeça, onde vai o boné (spec 036). Vestir uma
 * tira a outra (às claras, na lojinha), nunca as duas vestidas com uma escondida. A lista vale
 * nos dois sentidos (quem está em `fantasia` tem `fantasia` na lista dele).
 */
export const LUGAR_DIVIDIDO: Readonly<Partial<Record<CategoriaPremium, readonly CategoriaPremium[]>>> =
  {
    fantasia: ['costas', 'chapeu'],
    costas: ['fantasia'],
    chapeu: ['fantasia'],
  };

/** As categorias que saem ao vestir uma de `cat`: ela mesma e as que dividem o lugar com ela. */
export const lugaresDe = (cat: CategoriaPremium): readonly CategoriaPremium[] => [
  cat,
  ...(LUGAR_DIVIDIDO[cat] ?? []),
];

/** O que sai do boneco ao vestir `id`: o da mesma categoria e o que divide o lugar com ele. */
export function saiAoVestir(
  vestidos: Readonly<Partial<Record<CategoriaPremium, string>>>,
  id: string,
): string[] {
  const p = premiumPorId(id);
  if (!p) return [];
  const out: string[] = [];
  for (const cat of lugaresDe(p.categoria))
    if (vestidos[cat] && vestidos[cat] !== id) out.push(vestidos[cat]!);
  return out;
}

// ------------------------------------------------------------------ ritmo
/** O que uma sessão de 15 minutos costuma render (a conta de equilíbrio da spec). */
export const SESSAO = { minutos: 15, missoes: 3, moedasPorMissao: 3.6 } as const;

// ------------------------------------------------------------------ util
const r2 = (v: number) => Math.round(v * 100) / 100;
const objeto = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const numero = (v: unknown, max = 1e7) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(max, n)) : 0;
};

export interface Ganho {
  moedas: number;
  xp: number;
  pontos: Partial<Record<IdHabilidade, number>>;
}
export const ganhoVazio = (): Ganho => ({ moedas: 0, xp: 0, pontos: {} });
export function somarGanho(a: Ganho, b: Ganho): Ganho {
  a.moedas += b.moedas;
  a.xp = r2(a.xp + b.xp);
  for (const [k, v] of Object.entries(b.pontos) as [IdHabilidade, number][])
    a.pontos[k] = r2((a.pontos[k] ?? 0) + v);
  return a;
}
export const ganhoTemAlgo = (g: Ganho) =>
  g.moedas > 0 || g.xp > 0 || Object.values(g.pontos).some((v) => (v ?? 0) > 0);

// ------------------------------------------------------------------ estado do mundo (núcleo)
/** Livro-razão do jogador neste mundo (para a migração da 024 e para auditoria). */
export interface LivroAlma {
  /** Ganho aqui (moedinhas das missões; o presente de nível o aparelho soma do XP). */
  moedas: number;
  xp: number;
  pontos: Partial<Record<IdHabilidade, number>>;
  /** Moedinhas gastas na banca deste mundo e quantas compras de cada item. */
  gasto: number;
  compras: Record<string, number>;
}
export interface PilhaBau {
  item: string;
  qtd: number;
}
/** O que é de cada jogador neste mundo (`extras.alma[id]`). */
export interface AlmaMundo {
  feitas: string[];
  /** Obras feitas por outros antes desta criança ajudar: passam, sem prêmio. */
  puladas: string[];
  fixada: string | null;
  progresso: Record<string, number>;
  /** Missões de bis feitas (a próxima é a seguinte da roda). */
  bis: number;
  /** Lugares já vistos (usos dos lotes: 'padaria', 'sitio:curral'...). */
  lugares: string[];
  /** O que não coube na mochila numa compra da banca (entra sozinho quando couber). */
  bau: PilhaBau[];
  livro: LivroAlma;
}
export const livroVazio = (): LivroAlma => ({
  moedas: 0,
  xp: 0,
  pontos: {},
  gasto: 0,
  compras: {},
});
export function almaMundoVazia(): AlmaMundo {
  return {
    feitas: [],
    puladas: [],
    fixada: null,
    progresso: {},
    bis: 0,
    lugares: [],
    bau: [],
    livro: livroVazio(),
  };
}

const MAX_LUGARES = 64;
/** Passa a limpo o estado de um jogador num mundo (salvo, ou vindo de outro aparelho). */
export function normalizarAlmaMundo(v: unknown, mundo: MundoAlma | null): AlmaMundo {
  const e = almaMundoVazia();
  if (!objeto(v)) return e;
  const ids = new Set(missoesDoMundo(mundo).map((m) => m.id));
  const lista = (x: unknown) =>
    Array.isArray(x)
      ? [...new Set(x.filter((id): id is string => typeof id === 'string' && ids.has(id)))]
      : [];
  e.feitas = lista(v.feitas);
  e.puladas = lista(v.puladas).filter((id) => !e.feitas.includes(id));
  e.fixada = typeof v.fixada === 'string' && ids.has(v.fixada) ? v.fixada : null;
  if (objeto(v.progresso))
    for (const [k, n] of Object.entries(v.progresso)) {
      const m = missaoPorId(k);
      if (m && ids.has(k)) e.progresso[k] = Math.min(metaDa(m), numero(n));
    }
  e.bis = Math.floor(numero(v.bis, 1e6));
  e.lugares = Array.isArray(v.lugares)
    ? [
        ...new Set(v.lugares.filter((l): l is string => typeof l === 'string' && l.length <= 32)),
      ].slice(0, MAX_LUGARES)
    : [];
  if (Array.isArray(v.bau))
    for (const p of v.bau.slice(0, MAX_BAU_BANCA))
      if (
        objeto(p) &&
        typeof p.item === 'string' &&
        p.item.length <= 64 &&
        BANCA.some((b) => b.item === p.item)
      ) {
        const qtd = Math.floor(numero(p.qtd, 64));
        if (qtd > 0) e.bau.push({ item: p.item, qtd });
      }
  if (objeto(v.livro)) {
    const l = v.livro;
    e.livro.moedas = Math.floor(numero(l.moedas));
    e.livro.xp = r2(numero(l.xp));
    e.livro.gasto = Math.floor(numero(l.gasto));
    if (objeto(l.pontos))
      for (const h of IDS_HABILIDADE)
        if (l.pontos[h] !== undefined) e.livro.pontos[h] = r2(numero(l.pontos[h]));
    if (objeto(l.compras))
      for (const b of BANCA)
        if (l.compras[b.id] !== undefined)
          e.livro.compras[b.id] = Math.floor(numero(l.compras[b.id]));
  }
  return e;
}

/** Ids que o saneamento aceita em `extras.alma` (os mesmos do servidor). */
const ID_JOGADOR = /^[A-Za-z0-9_-]{1,64}$/;
export const MAX_JOGADORES_ALMA = 256;
/** `extras.alma` inteiro passado a limpo: { [jogadorId]: AlmaMundo }. */
export function normalizarAlmaDoMundo(
  v: unknown,
  mundo: MundoAlma | null,
): Record<string, AlmaMundo> {
  const out: Record<string, AlmaMundo> = {};
  if (!objeto(v)) return out;
  let n = 0;
  for (const [id, e] of Object.entries(v)) {
    if (n >= MAX_JOGADORES_ALMA) break;
    if (!ID_JOGADOR.test(id)) continue;
    out[id] = normalizarAlmaMundo(e, mundo);
    n++;
  }
  return out;
}

const resolvida = (e: AlmaMundo, id: string) => e.feitas.includes(id) || e.puladas.includes(id);
/** A lista toda já foi (feitas ou puladas): agora é bis. */
export const listaAcabou = (e: AlmaMundo, mundo: MundoAlma | null) =>
  missoesDoMundo(mundo).every((m) => resolvida(e, m.id));

/** A missão de bis da vez (as de ação, em roda), ou null se a lista não acabou. */
export function missaoDeBis(e: AlmaMundo, mundo: MundoAlma | null): Missao | null {
  if (!listaAcabou(e, mundo)) return null;
  const roda = missoesDeBis(mundo);
  return roda.length ? roda[e.bis % roda.length] : null;
}

/**
 * As missões abertas: as primeiras não resolvidas (MISSOES_ABERTAS) e as "devagar" já
 * começadas; acabada a lista, a de bis da vez.
 */
export function abertas(e: AlmaMundo, mundo: MundoAlma | null): Missao[] {
  const bis = missaoDeBis(e, mundo);
  if (bis) return [bis];
  const faltam = missoesDoMundo(mundo).filter((m) => !resolvida(e, m.id));
  const primeiras = faltam.slice(0, MISSOES_ABERTAS);
  const devagar = faltam.filter(
    (m) => m.devagar && !primeiras.includes(m) && (e.progresso[m.id] ?? 0) > 0,
  );
  return [...primeiras, ...devagar];
}
/** As que contam agora: as abertas e as "devagar" ainda não feitas (correm por baixo). */
function contando(e: AlmaMundo, mundo: MundoAlma | null): Missao[] {
  const lista = abertas(e, mundo);
  if (!listaAcabou(e, mundo))
    for (const m of missoesDoMundo(mundo))
      if (m.devagar && !resolvida(e, m.id) && !lista.includes(m)) lista.push(m);
  return lista;
}

export function missaoDoHud(e: AlmaMundo, mundo: MundoAlma): Missao | null {
  const lista = abertas(e, mundo);
  return lista.find((m) => m.id === e.fixada) ?? lista[0] ?? null;
}

/** Fixa a missão do HUD (só uma aberta; null volta à primeira). Devolve se mudou. */
export function fixar(e: AlmaMundo, mundo: MundoAlma, id: string | null): boolean {
  const novo = id !== null && abertas(e, mundo).some((m) => m.id === id) ? id : null;
  if (id !== null && novo === null) return false;
  if (e.fixada === novo) return false;
  e.fixada = novo;
  return true;
}

// ------------------------------------------------------------------ o que o núcleo decide
/** Uma missão que andou ou terminou (vai no evento `alma`). */
export interface MissaoMovida {
  id: string;
  /** Quanto já foi feito e quanto pede (a obra: células cheias e o total). */
  feito: number;
  meta: number;
  /**
   * O passeio (missão de lugares): quais lugares dela já foram vistos, para cada bolinha
   * acender no seu lugar (a sorveteria primeiro acende a da sorveteria, não a primeira).
   */
  usos?: string[];
  concluiu?: true;
  bis?: true;
  /** Passou sem prêmio (a obra que os outros fizeram antes). */
  pulou?: true;
  fantasia?: string;
}
export interface ResultadoAlma {
  ganho: Ganho;
  missoes: MissaoMovida[];
  /** As abertas mudaram (o quadro e o cartão do HUD mudam). */
  mudouLista: boolean;
}
const resultadoVazio = (): ResultadoAlma => ({
  ganho: ganhoVazio(),
  missoes: [],
  mudouLista: false,
});

function anotar(e: AlmaMundo, g: Ganho): void {
  e.livro.moedas += g.moedas;
  e.livro.xp = r2(e.livro.xp + g.xp);
  for (const [k, v] of Object.entries(g.pontos) as [IdHabilidade, number][])
    e.livro.pontos[k] = r2((e.livro.pontos[k] ?? 0) + v);
}

function concluir(
  e: AlmaMundo,
  mundo: MundoAlma | null,
  m: Missao,
  r: ResultadoAlma,
  feito: number,
): void {
  const g = ganhoVazio();
  if (listaAcabou(e, mundo)) {
    // bis: 2 moedinhas e metade do XP, sem fantasia (os pontos da habilidade também)
    e.bis++;
    delete e.progresso[m.id];
    // (como na lista: a missão que acabou sai do selinho; num mundo com um bis só, ela ficava
    // escolhida para sempre e voltava sozinha ao selinho)
    if (e.fixada === m.id) e.fixada = null;
    g.moedas = MOEDAS_BIS;
    g.xp = XP_MISSAO / 2;
    g.pontos[m.habilidade] = PONTOS_POR_MISSAO;
    r.missoes.push({ id: m.id, feito, meta: feito, concluiu: true, bis: true });
  } else {
    e.feitas.push(m.id);
    delete e.progresso[m.id];
    if (e.fixada === m.id) e.fixada = null;
    g.moedas = m.moedas;
    g.xp = XP_MISSAO;
    g.pontos[m.habilidade] = PONTOS_POR_MISSAO;
    r.missoes.push({
      id: m.id,
      feito,
      meta: feito,
      concluiu: true,
      ...(m.fantasia ? { fantasia: m.fantasia } : {}),
    });
  }
  anotar(e, g);
  somarGanho(r.ganho, g);
  r.mudouLista = true;
}

/**
 * Um evento do jogo deste jogador: conta nas missões (abertas e devagar), no XP e nas
 * habilidades. Muda `e`; devolve o ganho e as missões que andaram. Num mundo sem missões
 * (`mundo` null) só dá o XP e os pontos da ação. `chaveGanho`: o ganho de outra chave (a
 * receita de comida conta a missão pela receita e ganha como 'cozinhou').
 */
export function registrarEvento(
  e: AlmaMundo,
  mundo: MundoAlma | null,
  chave: string,
  qtd = 1,
  chaveGanho = chave,
): ResultadoAlma {
  const r = resultadoVazio();
  if (!(qtd > 0)) return r;
  for (const m of contando(e, mundo)) {
    if (m.conta.tipo !== 'evento' || m.conta.chave !== chave) continue;
    const antes = abertas(e, mundo)
      .map((x) => x.id)
      .join();
    const feito = Math.min(m.conta.meta, (e.progresso[m.id] ?? 0) + qtd);
    e.progresso[m.id] = feito;
    if (feito >= m.conta.meta) concluir(e, mundo, m, r, m.conta.meta);
    else {
      r.missoes.push({ id: m.id, feito, meta: m.conta.meta });
      // a devagar começou: entra nas abertas
      if (
        abertas(e, mundo)
          .map((x) => x.id)
          .join() !== antes
      )
        r.mudouLista = true;
    }
  }
  const g = ganhoDaChave(chaveGanho);
  if (g && g.xp > 0) {
    const solto: Ganho = {
      moedas: 0,
      xp: r2(g.xp * qtd),
      pontos: g.hab ? { [g.hab[0]]: r2(g.hab[1] * qtd) } : {},
    };
    anotar(e, solto);
    somarGanho(r.ganho, solto);
  }
  return r;
}

/** Os lugares do passeio `m` que este jogador já viu (na ordem da missão); nada se não é passeio. */
export function lugaresVistos(e: Pick<AlmaMundo, 'lugares'>, m: Missao): string[] | undefined {
  if (m.conta.tipo !== 'lugares') return undefined;
  return m.conta.usos.filter((u) => e.lugares.includes(u));
}

/** Um lugar novo (uso do lote): XP do explorador e o passeio da cidade. */
export function visitarLugar(e: AlmaMundo, mundo: MundoAlma | null, uso: string): ResultadoAlma {
  if (e.lugares.includes(uso) || e.lugares.length >= MAX_LUGARES) return resultadoVazio();
  e.lugares.push(uso);
  const r = registrarEvento(e, mundo, 'visitou:lugar');
  for (const m of contando(e, mundo)) {
    if (m.conta.tipo !== 'lugares' || !m.conta.usos.includes(uso)) continue;
    const usos = lugaresVistos(e, m);
    const feito = usos?.length ?? 0;
    e.progresso[m.id] = feito;
    if (feito >= m.conta.usos.length) concluir(e, mundo, m, r, feito);
    else r.missoes.push({ id: m.id, feito, meta: m.conta.usos.length, usos });
  }
  return r;
}

/** Progresso da obra `canteiro` (células cheias de `total`) para quem tem a missão aberta. */
export function progressoObra(
  e: AlmaMundo,
  mundo: MundoAlma,
  canteiro: number,
  cheias: number,
  total: number,
): MissaoMovida | null {
  const m = abertas(e, mundo).find((x) => x.conta.tipo === 'obra' && x.conta.canteiro === canteiro);
  return m ? { id: m.id, feito: cheias, meta: total } : null;
}

/**
 * Confere as missões de obra abertas com as obras feitas do mundo: a que já está feita
 * conclui (com prêmio) para quem ajudou e passa sem prêmio para quem não ajudou. Repete até
 * parar (concluir abre a próxima, que pode já estar feita). Rodar ao entrar e a cada obra feita.
 */
export function conferirObrasFeitas(
  e: AlmaMundo,
  mundo: MundoAlma,
  feita: (canteiro: number) => boolean,
  ajudou: (canteiro: number) => boolean,
  total: (canteiro: number) => number,
): ResultadoAlma {
  const r = resultadoVazio();
  for (let volta = 0; volta < 16; volta++) {
    const m = abertas(e, mundo).find((x) => x.conta.tipo === 'obra' && feita(x.conta.canteiro));
    if (!m || m.conta.tipo !== 'obra') break;
    const t = total(m.conta.canteiro);
    if (ajudou(m.conta.canteiro)) concluir(e, mundo, m, r, t);
    else {
      e.puladas.push(m.id);
      delete e.progresso[m.id];
      if (e.fixada === m.id) e.fixada = null;
      r.missoes.push({ id: m.id, feito: t, meta: t, pulou: true });
      r.mudouLista = true;
    }
  }
  return r;
}

/** Junta dois resultados (o segundo no primeiro). */
export function juntarResultado(a: ResultadoAlma, b: ResultadoAlma): ResultadoAlma {
  somarGanho(a.ganho, b.ganho);
  for (const m of b.missoes) {
    const i = a.missoes.findIndex((x) => x.id === m.id && !x.concluiu);
    if (i >= 0) a.missoes[i] = m;
    else a.missoes.push(m);
  }
  a.mudouLista ||= b.mudouLista;
  return a;
}

/** O quadro de missões deste jogador neste mundo, como o cliente desenha (vai no evento). */
export interface VistaAlmaMundo {
  mundo: MundoAlma;
  feitas: string[];
  puladas: string[];
  /** `usos`: no passeio, os lugares já vistos (cada bolinha no seu lugar). */
  abertas: { id: string; feito: number; meta: number; usos?: string[]; bis?: true }[];
  fixada: string | null;
  bis: number;
  /** O que espera no baú da banca. */
  bau: PilhaBau[];
}

/**
 * Há missão nova para convidar a criança (dono, 16 nov 2026: "o jogo ficou oferecendo as mesmas
 * missões que eu já tinha feito")? Só conta a missão aberta que ela ainda não fez neste mundo: o
 * bis (as mesmas, de novo) nunca é oferecido. Com tudo feito, o jogo não convida para nada (o
 * bis continua no quadro para quem abrir "Missões" na roda por conta própria).
 */
export function temMissaoNova(v: Pick<VistaAlmaMundo, 'abertas' | 'feitas'> | null): boolean {
  return !!v && v.abertas.some((a) => !a.bis && !v.feitas.includes(a.id));
}

export function vistaAlmaMundo(
  e: AlmaMundo,
  mundo: MundoAlma,
  obra: (canteiro: number) => { cheias: number; total: number } | null,
): VistaAlmaMundo {
  const bis = listaAcabou(e, mundo);
  return {
    mundo,
    feitas: [...e.feitas],
    puladas: [...e.puladas],
    abertas: abertas(e, mundo).map((m) => {
      if (m.conta.tipo === 'obra') {
        const o = obra(m.conta.canteiro);
        return { id: m.id, feito: o?.cheias ?? 0, meta: o?.total ?? 1 };
      }
      const usos = lugaresVistos(e, m);
      return {
        id: m.id,
        feito: e.progresso[m.id] ?? 0,
        meta: metaDa(m),
        ...(usos ? { usos } : {}),
        ...(bis ? { bis: true as const } : {}),
      };
    }),
    fixada: e.fixada,
    bis: e.bis,
    bau: e.bau.map((p) => ({ ...p })),
  };
}

// ------------------------------------------------------------------ o perfil da criança
/** Versão do formato do perfil (a 024 lê esta para migrar à conta da família). */
export const VERSAO_PERFIL_ALMA = 1;
export interface PerfilAlma {
  versao: number;
  moedas: number;
  xp: number;
  pontos: Partial<Record<IdHabilidade, number>>;
  /** Premium comprados (ids do catálogo) e o vestido de cada categoria. */
  premium: string[];
  vestidos: Partial<Record<CategoriaPremium, string>>;
  /**
   * Spec 036: premium comprados que este código não conhece (um site mais novo vendeu, e o
   * site voltou atrás). Ficam guardados como estão e voltam para `premium` quando o catálogo
   * os conhecer de novo: nada do que a criança comprou some.
   */
  depois: string[];
  /** Fantasias ganhas nas missões. */
  fantasias: string[];
  /** Totais (auditoria e migração 024): tudo o que veio do núcleo e tudo o que foi gasto. */
  ganhou: number;
  gastou: number;
}
export function perfilAlmaVazio(): PerfilAlma {
  return {
    versao: VERSAO_PERFIL_ALMA,
    moedas: 0,
    xp: 0,
    pontos: {},
    premium: [],
    vestidos: {},
    depois: [],
    fantasias: [],
    ganhou: 0,
    gastou: 0,
  };
}
export const MAX_MOEDAS = 99_999;
export const MAX_FANTASIAS_ALMA = 32;
/** Spec 036: teto da lista de "depois" (os comprados que este código não conhece). */
export const MAX_PREMIUM_DEPOIS = 64;
/**
 * Spec 036: um id de premium bem formado (letras minúsculas, algarismos e hífen entre eles, até
 * 40), o formato de todo id do catálogo. Só esse vai para a lista de "depois"; o resto é lixo.
 */
export const idPremiumBemFormado = (v: unknown): v is string =>
  typeof v === 'string' && v.length <= 40 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v);

/**
 * Os premium comprados de uma lista guardada: os que o catálogo conhece (com o nome de agora)
 * e os bem formados que ele não conhece ("depois"), sem repetir.
 */
export function separarComprados(...listas: unknown[]): { premium: string[]; depois: string[] } {
  const premium: string[] = [];
  const depois: string[] = [];
  for (const lista of listas) {
    if (!Array.isArray(lista)) continue;
    for (const bruto of lista) {
      if (typeof bruto !== 'string') continue;
      const id = idPremiumAtual(bruto);
      if (premiumPorId(id)) {
        if (!premium.includes(id)) premium.push(id);
      } else if (
        idPremiumBemFormado(id) &&
        !depois.includes(id) &&
        depois.length < MAX_PREMIUM_DEPOIS
      )
        depois.push(id);
    }
  }
  return { premium, depois };
}

/**
 * Lê o perfil guardado (ou de outro aparelho), jogando fora o que não conhece. Spec 036: menos o
 * premium comprado com id bem formado, que vai para `depois` (um site mais novo vendeu).
 */
export function normalizarPerfilAlma(v: unknown): PerfilAlma {
  const c = perfilAlmaVazio();
  if (!objeto(v)) return c;
  c.moedas = Math.floor(numero(v.moedas, MAX_MOEDAS));
  c.xp = r2(numero(v.xp));
  if (objeto(v.pontos))
    for (const h of IDS_HABILIDADE)
      if (v.pontos[h] !== undefined) c.pontos[h] = r2(numero(v.pontos[h]));
  // os ids que trocaram de nome viram o de agora (o guardado de antes continua valendo); o que
  // estava em "depois" e o catálogo de agora conhece volta para os comprados
  const comprados = separarComprados(v.premium, v.depois);
  c.premium = comprados.premium;
  c.depois = comprados.depois;
  if (objeto(v.vestidos))
    for (const [cat, bruto] of Object.entries(v.vestidos)) {
      if (typeof bruto !== 'string') continue;
      const id = idPremiumAtual(bruto);
      if (c.premium.includes(id) && premiumPorId(id)?.categoria === cat)
        c.vestidos[cat as CategoriaPremium] = id;
    }
  // guardado de antes da regra do lugar dividido: a fantasia (as asas, o capuz) fica, e o que
  // divide o lugar com ela (a capa, o boné) sai
  if (c.vestidos.fantasia)
    for (const cat of LUGAR_DIVIDIDO.fantasia ?? []) delete c.vestidos[cat];
  c.fantasias = Array.isArray(v.fantasias)
    ? [
        ...new Set(v.fantasias.filter((f): f is string => typeof f === 'string' && f.length <= 40)),
      ].slice(0, MAX_FANTASIAS_ALMA)
    : [];
  c.ganhou = Math.floor(numero(v.ganhou, 1e9));
  c.gastou = Math.floor(numero(v.gastou, 1e9));
  return c;
}

/** O que mudou no perfil ao aplicar um ganho (as festas do cliente saem daqui). */
export interface MudancaPerfil {
  /** Níveis novos, em ordem, com o presente de cada um. */
  niveis: { nivel: number; presente?: PresenteNivel }[];
  /** Estrelas novas das habilidades. */
  estrelas: { habilidade: IdHabilidade; estrelas: number }[];
  /** Moedinhas que entraram (as do núcleo e as dos presentes de nível). */
  moedas: number;
  fantasias: string[];
}

/**
 * Aplica no perfil o ganho que o núcleo mandou (e as fantasias das missões concluídas). Os
 * presentes de nível são consequência do XP que o núcleo deu (a mesma conta em todo
 * aparelho): o cliente nunca soma um ganho que não veio do núcleo. Muda `c`.
 */
export function aplicarGanho(
  c: PerfilAlma,
  g: Ganho,
  fantasias: readonly string[] = [],
): MudancaPerfil {
  const out: MudancaPerfil = { niveis: [], estrelas: [], moedas: 0, fantasias: [] };
  const moedas = Math.max(0, Math.floor(Number(g.moedas) || 0));
  const xp = Math.max(0, Number(g.xp) || 0);
  const antes = nivelDoXp(c.xp).nivel;
  c.xp = r2(c.xp + xp);
  const depois = nivelDoXp(c.xp).nivel;
  let entrou = moedas;
  for (let n = antes + 1; n <= depois; n++) {
    const presente = PRESENTES_NIVEL.find((p) => p.nivel === n);
    if (presente) entrou += presente.moedas;
    out.niveis.push(presente ? { nivel: n, presente } : { nivel: n });
  }
  c.moedas = Math.min(MAX_MOEDAS, c.moedas + entrou);
  c.ganhou += entrou;
  out.moedas = entrou;
  for (const h of IDS_HABILIDADE) {
    const p = Math.max(0, Number(g.pontos?.[h]) || 0);
    if (!p) continue;
    const e0 = estrelasDe(c.pontos[h] ?? 0).estrelas;
    c.pontos[h] = r2((c.pontos[h] ?? 0) + p);
    const e1 = estrelasDe(c.pontos[h]!).estrelas;
    for (let n = e0 + 1; n <= e1; n++) out.estrelas.push({ habilidade: h, estrelas: n });
  }
  for (const f of fantasias)
    if (
      typeof f === 'string' &&
      !c.fantasias.includes(f) &&
      c.fantasias.length < MAX_FANTASIAS_ALMA
    ) {
      c.fantasias.push(f);
      out.fantasias.push(f);
    }
  return out;
}

/** Desconta o preço que o núcleo confirmou (a banca); nunca fica negativo. */
export function descontar(c: PerfilAlma, preco: number): void {
  const p = Math.max(0, Math.floor(Number(preco) || 0));
  const tirado = Math.min(c.moedas, p);
  c.moedas -= tirado;
  c.gastou += tirado;
}

export type RecusaPremium = 'nao-existe' | 'ja-tem' | 'faltam-moedas';
/** Premium: preço fixo, um de cada, só com a carteira; comprou, já veste. Muda `c`. */
export function comprarPremium(
  c: PerfilAlma,
  bruto: string,
): { ok: true } | { ok: false; motivo: RecusaPremium } {
  const id = idPremiumAtual(bruto);
  const p = premiumPorId(id);
  if (!p) return { ok: false, motivo: 'nao-existe' };
  if (c.premium.includes(id)) return { ok: false, motivo: 'ja-tem' };
  if (c.moedas < p.preco) return { ok: false, motivo: 'faltam-moedas' };
  c.moedas -= p.preco;
  c.gastou += p.preco;
  c.premium.push(id);
  vestirPeca(c, p);
  return { ok: true };
}
function vestirPeca(c: PerfilAlma, p: ItemPremium): void {
  for (const outra of LUGAR_DIVIDIDO[p.categoria] ?? []) delete c.vestidos[outra];
  c.vestidos[p.categoria] = p.id;
}
/** Veste ou tira um premium já comprado (um por categoria). */
export function vestirPremium(c: PerfilAlma, bruto: string, vestir: boolean): boolean {
  const id = idPremiumAtual(bruto);
  const p = premiumPorId(id);
  if (!p || !c.premium.includes(id)) return false;
  if (vestir) vestirPeca(c, p);
  else if (c.vestidos[p.categoria] === id) delete c.vestidos[p.categoria];
  return true;
}
