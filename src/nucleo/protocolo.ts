/**
 * Protocolo entre o cliente (desenho, som, controles) e o núcleo (o mundo e as regras).
 *
 * Tudo aqui é dado puro e serializável: as mesmas mensagens passam por um Web Worker
 * (servidor local, spec 009) ou por um WebSocket (servidor na nuvem, spec 010).
 * O cliente nunca altera o mundo direto: manda comandos; o núcleo aplica as regras e
 * devolve o que mudou num "quadro" a cada passo (20 por segundo).
 */
import type { RecusaProtecao } from '../jogo/permissao';
import type { Pilha, Slot } from '../jogo/inventario';
import type { EstadoClima, TipoClima } from '../jogo/clima';
import type { EstadoSobrevivencia, CausaDano } from '../jogo/sobrevivencia';
import type { EstadoFornalha } from '../jogo/fornalha';
import type { EstadoFogao } from '../jogo/fogao';
import type { DadosMundo, ModoJogo } from '../jogo/mundos';
import type { EstiloMundo } from '../temas/tipos';
import type { TipoSer } from '../jogo/criaturas';
import type { Profissao } from '../world/povoado';
import type { IdGesto } from '../personagem/gestos';
import type { DonosExportados, DonosMudados } from '../world/edicoes';
import type { PlanoVeiculo } from '../jogo/veiculos';
import type { OcorrenciaVeiculo } from '../jogo/transito';
import type { Ganho, MissaoMovida, RecusaBanca, VistaAlmaMundo } from '../jogo/alma';
import type { EventoVila, VilaVista } from './vila';
import type { EventoBaile } from './baile';
import type { BaileVista } from '../jogo/baile';
import type { BateVista } from '../jogo/bate';
import type { Tapete, TapeteMudado } from '../jogo/tapetes';

/** Sobe quando uma mensagem muda de formato (cliente e servidor precisam concordar). */
export const VERSAO_PROTOCOLO = 1;
/** Passo fixo da simulação, em segundos (20 passos por segundo). */
export const PASSO = 0.05;
/** Segundos entre duas voltas para casa (spec 016: curto, só para não virar teletransporte). */
export const ESPERA_VOLTA_CASA = 8;

export interface Pos {
  x: number;
  y: number;
  z: number;
}

/**
 * Bloco que mudou: valor empacotado (bloco | meta << 8 | dono << 16), como nas edições. O
 * dono (spec 016) é o índice na tabela de donos do mundo (0: o dono do mundo); o cliente
 * nunca manda dono: o núcleo põe o de quem mandou o comando.
 */
export interface BlocoMudado {
  x: number;
  y: number;
  z: number;
  v: number;
}

/** O que o cliente sabe do próprio corpo (a física do jogador roda nele, para responder na hora). */
export interface Telemetria {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  /** Altura dos olhos (submerso, alcance). */
  olhos: number;
  noChao: boolean;
  voando: boolean;
  /** Velocidade horizontal (blocos por segundo). */
  vel: number;
  correndo: boolean;
  /** Olhos dentro da água. */
  submerso: boolean;
  /** Quedas desde a última telemetria (altura de cada aterrissagem). */
  quedas: number[];
  /** Pulos desde a última telemetria (cansam na sobrevivência). */
  pulos: number;
  /** Golpes desde a última telemetria (minerar e bater cansam). */
  golpes: number;
  /** Slot da barra na mão. */
  slot: number;
  /** Raio de chunks que o cliente tem carregados (criaturas só nascem onde ele vê). */
  raio?: number;
}

/** Lugar de um slot numa transação. */
/** Spec 039b: `gel` a geladeira (9 lugares) e `fog` o fogão (0 a entrada, 1 a saída). */
export type LocalSlot = 'inv' | 'bau' | 'forn' | 'gel' | 'fog' | 'tr';

/** Uma mudança de slot vista pelo cliente: o núcleo só aceita se `antes` ainda é o atual. */
export interface MudancaSlot {
  onde: LocalSlot;
  i: number;
  antes: Slot;
  depois: Slot;
}

/** Comando numerado: o anfitrião aplica na ordem de `seq`, mesmo que cheguem trocados. */
export type Comando = ComandoSemSeq & { seq?: number };

type ComandoSemSeq =
  | ({ t: 'jogador' } & Telemetria)
  | {
      t: 'quebrar';
      id: number;
      x: number;
      y: number;
      z: number;
      slot: number;
      /**
       * Spec 039: quebrar o tapete da célula (a camada rente ao chão), e não o bloco dela. Só
       * vale onde não há nada em cima; sai o tapete inteiro.
       */
      tapete?: true;
    }
  /** Enxada (no slot) na grama ou na terra: vira terra arada (spec 013). */
  | { t: 'arar'; id: number; x: number; y: number; z: number; slot: number }
  | {
      t: 'colocar';
      id: number;
      x: number;
      y: number;
      z: number;
      bloco: number;
      meta: number;
      slot: number;
      /**
       * Partes extras do mesmo bloco: a metade de cima da porta; spec 039, as outras células
       * do móvel (até 5, as do tapete). O núcleo calcula a lista dele pela tabela de
       * `jogo/moveis.ts` e confere: qualquer diferença é recusa. O `meta` do móvel é o da âncora
       * (só a direção, parte 0).
       */
      extras?: Pos[];
    }
  /** Vários blocos de uma vez (ferramentas de construção, desfazer, espelho): só no criativo. */
  | { t: 'editar'; id: number; lote: BlocoMudado[] }
  /** Usar um bloco: porta, baú, fornalha, cama (id: a porta é prevista na tela). */
  | {
      t: 'usar';
      id?: number;
      x: number;
      y: number;
      z: number;
      /** Spec 039b: o lugar da mochila com a comida que vai para a mesa (saneado). */
      slot?: number;
    }
  | { t: 'fecharConteiner' }
  | {
      t: 'transacao';
      id: number;
      mudancas: MudancaSlot[];
      /** Receitas feitas nesta transação (o núcleo confere a conta dos itens). */
      fabricou?: { receita: string; vezes: number }[];
    }
  /** Itens que saem das mãos do jogador para o chão (o que não coube, jogar fora). */
  | {
      t: 'soltar';
      itens: Pilha[];
      x: number;
      y: number;
      z: number;
      /**
       * Jogado de propósito (dar a um amigo): sai para a frente do boneco (yaw do corpo) e
       * quem jogou só pega de volta depois de um tempinho.
       */
      jogar?: { yaw: number; /** Slot da mochila de onde sai (Q: o da mão). */ slot?: number };
    }
  | { t: 'atacar'; criatura: number; slot: number }
  | { t: 'domar'; criatura: number; slot: number }
  /** Dar a comida da mão (slot) a um bicho: ele vira criado (spec 013). */
  | { t: 'alimentar'; criatura: number; slot: number }
  /** Falar com um morador: ele vira para o jogador. */
  | { t: 'falar'; criatura: number }
  | { t: 'trocar'; criatura: number; profissao: Profissao; troca: string }
  | { t: 'comer'; slot: number }
  | { t: 'renascer' }
  /**
   * Spec 016: "Voltar para casa" (a cama ou o ponto de nascer), para a criança que ficou
   * presa (cercada por blocos dos amigos, com o dono fora). O núcleo leva; tem um intervalo.
   */
  | { t: 'voltarCasa' }
  | { t: 'salvar'; pedido: number }
  /** Depois de uma queda: o valor oficial destas células (as previsões que ficaram). */
  | { t: 'conferir'; id: number; celulas: Pos[] }
  /** Servidor local: a aba sumiu (ou voltou); o mundo para junto, como antes. */
  | { t: 'pausar'; pausar: boolean }
  | { t: 'depurar'; d: Depuracao }
  /** O jogador trocou a aparência no meio do jogo: os amigos passam a ver a nova. */
  | { t: 'aparencia'; aparencia: Record<string, unknown> }
  /** Spec 015: um gesto da roda (os amigos veem; o morador perto responde; chamar traz bichos). */
  | { t: 'gesto'; id: number; gesto: IdGesto }
  /**
   * Spec 021: pular para perto do amigo `alvo` (o id dele). O núcleo confere o intervalo, o
   * combate e o lugar seguro (a proteção da 016) e leva; sem lugar, recusa 'pularPerto'.
   */
  | { t: 'pularPerto'; alvo: string }
  /** Spec 021: "vem cá!" para a sala toda (no máximo 1 a cada ESPERA_CHAMAR s). */
  | { t: 'chamarAmigos' }
  /** Spec 023: escolhe a missão do cartão do HUD (uma aberta; null: a primeira). */
  | { t: 'almaFixar'; missao: string | null }
  /**
   * Spec 023: comprar na banca do mundo. `saldo`: as moedinhas que o aparelho tem (a carteira
   * mora nele até a 024); o núcleo confere o tema, o saldo, o intervalo e o limite, entrega
   * e responde `almaCompra` (só então o aparelho desconta) ou `almaCompraRecusada`.
   */
  | { t: 'comprarBanca'; item: string; saldo: number }
  /**
   * Spec 026 (Vila Neon): tocar numa caixa do palco (`i`, 0 a 2), o brinquedo fora do show. O
   * núcleo confere o lugar, o show e o limite de toques por segundo.
   */
  | { t: 'vila'; a: 'caixa'; i: number }
  /**
   * Spec 026 (parte 2, o parque): sentar num brinquedo (`b`: 0 a roda-gigante, 1 o carrossel, 2 o
   * bate-bate; o núcleo escolhe a cadeira livre), sair dele e o empurrãozinho na roda-gigante. O
   * núcleo confere o alcance e o limite de toques por segundo.
   */
  | { t: 'vila'; a: 'sentar'; b: number }
  | { t: 'vila'; a: 'sair' | 'roda' }
  /**
   * Spec 026 (parte 2, o bate-bate de guiar): o controle do carrinho da criança, a cada passo
   * enquanto ela guia. `x` e `z` são o rumo no mundo (inteiros de -100 a 100: a força do
   * controle) e `n` o número do controle (só cresce; volta no quadro `bate`, para a tela acertar
   * a previsão). O núcleo confere que ela está num carrinho, o limite por segundo e a fila.
   */
  | { t: 'vila'; a: 'guiar'; x: number; z: number; n: number }
  /**
   * Spec 026 (parte 2, etapa B): as missões do parque e os toques da Rua anos 80. O toque num
   * balão fugido (`i`, 0 a 2), numa barraca de prendas (`i`: 0 a argola, 1 a pescaria), no fardo
   * de feno, no cocho da fazendinha e na parede de fitas da locadora. O núcleo confere a missão
   * aberta, o alcance e o limite de toques por segundo.
   */
  | { t: 'vila'; a: 'balao' | 'prenda'; i: number }
  | { t: 'vila'; a: 'feno' | 'cocho' | 'fita' }
  /**
   * Soltar o balão de presente da Dona Flor (a roda, só enquanto leva ele; dono, 28 nov 2026):
   * ele sobe embora para todos verem e sai do que vai salvo. Sem balão, nada.
   */
  | { t: 'vila'; a: 'soltarBalao' }
  /**
   * Spec 032: comprar o lanche `i` (o índice em `balcoesDaVila`: os três do balcão da Bia, a
   * vitamina da lanchonete, a pipoca e o algodão-doce do parque, a pipoca da pracinha). O núcleo
   * confere o alcance, uma compra por vez, os 3 de cada lanche e a barrinha.
   */
  | { t: 'vila'; a: 'comprar'; i: number }
  /**
   * Spec 027 (T14): na Noite das Fantasias, comprar o lanche `i` (o índice em `balcoesDoBaile`:
   * os três docinhos da Barraca dos Doces, o chocolate quente e a poção da Barraca das Canecas e
   * a surpresa de uva da Bancada da Horta), com as mesmas conferências da Vila.
   */
  | { t: 'baile'; a: 'comprar'; i: number }
  /**
   * Spec 027 (T16): a varinha de condão no ponto do chão tocado. O núcleo confere a varinha na
   * mão (a fantasia), o alcance e a espera, e manda a florzinha para todos (sem estado salvo).
   */
  | { t: 'baile'; a: 'varinha'; x: number; y: number; z: number }
  /**
   * Spec 027 (T18): os toques das missões n1 a n5. A campainha da porta `i` da rua (0 a 5) e a
   * lanterna `i` do bosque (0 a 4); a carinha `c` da bancada (0 a 2); a Lulu escondida, o
   * canteiro marcado (plantar, regar e colher), o lampião na porta da Vovó, o Tufinho e a uva da
   * parreirinha. O núcleo confere a missão aberta, o passo, o alcance e o limite por segundo.
   */
  | { t: 'baile'; a: 'campainha' | 'lanterna'; i: number }
  | { t: 'baile'; a: 'carinha'; c: number }
  | { t: 'baile'; a: 'lulu' | 'horta' | 'lampiao' | 'tufinho' | 'uva' }
  /**
   * Spec 027, parte 2: o cabide da arara `i` da Loja de Fantasias (0 a 5; T27) e o pé da escada
   * da torre do Castelinho (T28). O núcleo confere o alcance e o limite por segundo; o cabide
   * responde à dona com a fantasia que o aparelho veste (`baileCabide`), e a torre põe a criança
   * no passeio (a vista `tr` do quadro da festa).
   */
  | { t: 'baile'; a: 'cabide'; i: number }
  | { t: 'baile'; a: 'torre' }
  /** Spec 027, parte 2 (T28): a nota `i` (0 a 7, grau da escala maior) no órgão do castelinho. */
  | { t: 'baile'; a: 'orgao'; i: number }
  /**
   * Spec 027, parte 2 (T29): as missões n6 a n8. A hortelã e a maçã (a uva é o toque de sempre),
   * o caldeirão da sala da Vovó, o espelho mágico da Loja e o instrumento `i` (0 o pandeiro, 1 o
   * chocalho, 2 o xilofone). O núcleo confere a missão aberta, o passo, o alcance e o limite.
   */
  | { t: 'baile'; a: 'hortela' | 'maca' | 'caldeirao' | 'espelho' }
  | { t: 'baile'; a: 'instrumento'; i: number }
  /**
   * Spec 027, parte 3 (T33): sentar no passeio `b` (0 o Trem das Risadas) e sair dele. O núcleo
   * confere o alcance (a estação), dá o lugar e a volta (`baileSentou`, a vista `pa`) e diz onde
   * ela pisa ao descer (`baileDesceu`).
   */
  | { t: 'baile'; a: 'sentar'; b: number }
  | { t: 'baile'; a: 'sair' }
  /**
   * Spec 027, parte 3 (T36): o tchau aos fantasminhas do túnel (a n10), sentada no trem. O
   * núcleo confere o lugar na janela do túnel pelo relógio e conta uma vez por embarque; o
   * fantasminha acena de volta para todos (`baileTchau`). O "acenar" da roda vale o mesmo.
   */
  | { t: 'baile'; a: 'tchau' }
  /**
   * Spec 026 (parte 3): na Casa anos 80, trocar o canal da TV, pôr a fita da locadora no
   * videocassete, ligar e desligar o disco e pegar um brinquedo do baú; na pista de skate, pedir
   * o trilho da rampa para o lado `l` (1 a curva do leste, -1 a do oeste). O núcleo confere o
   * alcance, a esperinha da sala, a fita na mochila, o skate e o limite de toques por segundo.
   */
  | { t: 'vila'; a: 'tv' | 'videocassete' | 'disco' | 'bau' }
  | { t: 'vila'; a: 'rampa'; l: number }
  /**
   * Parte 3B (f10, arrumar o quarto): pegar o brinquedo espalhado `i` (0 o ioiô, 1 o pião, 2 o
   * cubo). O núcleo confere a missão aberta e o alcance; o baú, com a missão aberta, guarda.
   */
  | { t: 'vila'; a: 'brinquedo'; i: number };

/** Atalhos de teste e captura (o servidor da nuvem só aceita em ambiente de testes). */
export type Depuracao =
  | {
      f: 'invocar';
      tipo: TipoSer;
      x: number;
      y: number;
      z: number;
      /** Spec 015 (testes): já nasce criado, ou domado (raposa). */
      criado?: boolean;
      domada?: boolean;
    }
  | { f: 'clima'; tipo: TipoClima }
  | { f: 'dia'; dia: number }
  | { f: 'hora'; hora: number }
  | { f: 'pausarDia'; pausar: boolean }
  | { f: 'soltarItem'; item: string; qtd: number; x: number; y: number; z: number; dur?: number }
  | { f: 'spawn'; x: number; z: number }
  | { f: 'dano'; qtd: number; causa: CausaDano }
  /** Põe o kit de blocos na barra (os testes que constroem; o jogo começa com ela vazia). */
  | { f: 'kit' }
  /** A lavoura avança como se tantos segundos tivessem passado (até 1 hora). */
  | { f: 'crescer'; segundos: number }
  /** Spec 026 (testes e vídeos): o show tocando pula para `s` s desde o começo dele. */
  | { f: 'pularShow'; s: number }
  /**
   * Spec 034 (a paridade): liga ou desliga o cansaço que vem do relógio na sobrevivência. A
   * sessão gravada dura mais ou menos tempo de verdade conforme a máquina, e a saturação caía
   * ou não na beira de uma queda; sem ele, o retrato não depende da velocidade da máquina.
   */
  | { f: 'relogioCansa'; ligado: boolean };

/** O que é de cada jogador num mundo de vários (salvo à parte do mundo). */
export interface DadosJogador {
  inventario: unknown;
  sobrevivencia: EstadoSobrevivencia;
  spawn: { x: number; z: number };
  pos?: { x: number; y: number; z: number; yaw: number; pitch: number };
}

/** Como os outros veem um jogador: apelido e aparência (o personagem). */
export interface PerfilJogador {
  apelido: string;
  aparencia: Record<string, unknown>;
}

/** Outro jogador no mundo, como o cliente o desenha. */
export interface JogadorVisto {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  vel: number;
  voando: boolean;
  noChao: boolean;
  correndo: boolean;
  /** Item na mão (o que ele segura e mostra). */
  mao: string | null;
  /**
   * Spec 027: quantos docinhos a sacola de doces na mão ainda tem (só com ela na mão): o amigo
   * vê a mesma contagem na beira da sacola.
   */
  maoQtd?: number;
  /**
   * Quantas vezes ele golpeou, colocou bloco e comeu desde que entrou (sempre sobe). Quem vê
   * o amigo dispara o movimento quando um número cresce.
   */
  acoes?: [number, number, number];
  /** Spec 032: o que ele está comendo (durante a refeição): o amigo vê as mordidas certas. */
  come?: string;
  /** Spec 039 (T04): sentado num móvel (ou deitado na cama), também para quem entra no meio. */
  sentado?: AssentoVisto;
}

/**
 * Spec 039 (T04): o assento do móvel como a tela desenha (a pose): qual móvel, a célula do
 * assento (no sofá deitado e na cama, a âncora), a direção do móvel (a de `jogo/moveis.ts`: a
 * frente do móvel olha para quem o pôs), o ponto do corpo (x, z: no sofá deitado e na cama, o
 * meio do móvel inteiro) e se é deitado. As poses: sentado na cadeira ou no sofá; deitado na
 * cama (de costas, com o edredom); deitado no sofá, encolhidinho (decisão do dono, 27 nov: à
 * noite, o sofá deita e conta para o dormir).
 */
export interface AssentoVisto {
  movel: 'cama' | 'sofa' | 'cadeira';
  x: number;
  y: number;
  z: number;
  d: number;
  px: number;
  pz: number;
  deitado?: true;
}

/** Criatura como o cliente a desenha. */
export interface CriaturaVista {
  id: number;
  tipo: TipoSer;
  x: number;
  y: number;
  z: number;
  yaw: number;
  estado: 'vagar' | 'parado' | 'fugir' | 'perseguir' | 'seguir' | 'morrendo';
  dissolver: number;
  noChao: boolean;
  ferida: number;
  domada: boolean;
  vida: number;
  /** Spec 013: bicho criado (ganhou comida; não some e é salvo). */
  criado?: boolean;
  /** Spec 016: id de quem criou ou domou (sem o campo: o dono do mundo). */
  dono?: string;
  /** Só moradores: povoado, número e profissão (nome e roupa saem disso). */
  morador?: { povoado: string; n: number; profissao: Profissao };
}

export interface ItemVisto {
  id: number;
  item: string;
  qtd: number;
  x: number;
  y: number;
  z: number;
}

export interface Ambiente {
  hora: number;
  dia: number;
  clima: EstadoClima;
  pausado: boolean;
}

/** Contêiner aberto; `abertura` é o id do comando que abriu (reabrir é outra abertura). */
export type ConteinerVisto =
  | { tipo: 'bau'; abertura: number; x: number; y: number; z: number; slots: Slot[] }
  | {
      tipo: 'fornalha';
      abertura: number;
      x: number;
      y: number;
      z: number;
      fornalha: EstadoFornalha;
    }
  /** Spec 039b: a geladeira (os 9 lugares, só de comida) e o fogão (a entrada e a saída). */
  | { tipo: 'geladeira'; abertura: number; x: number; y: number; z: number; slots: Slot[] }
  | { tipo: 'fogao'; abertura: number; x: number; y: number; z: number; fogao: EstadoFogao };

/** Fatos do mundo para som, efeitos, avisos e diário. */
export type EventoNucleo =
  /** Spec 026: o acorde no palco, o acorde final, o estojo achado, a caixa, a lhama, o pôster. */
  | EventoVila
  /** Spec 027 (T11): o abraço do Bento (começou e soltou antes). */
  | EventoBaile
  | { e: 'quebra'; x: number; y: number; z: number; bloco: number; meu: boolean }
  | { e: 'colocacao'; x: number; y: number; z: number; bloco: number; meu: boolean }
  /**
   * Motivos: 'quebrar', 'colocar', 'arar', 'semente' (semente fora da terra arada), 'usar',
   * 'editar', 'chamar', 'alimentar', 'visitante'. Spec 016: `protecao` diz de quem é (o
   * cliente mostra o aviso de criança).
   */
  | { e: 'recusa'; comando: number; motivo: string; protecao?: RecusaProtecao }
  /** Plantio (spec 013): som, efeito e diário. */
  | { e: 'arou'; x: number; y: number; z: number; meu: boolean }
  | { e: 'plantou'; x: number; y: number; z: number; bloco: number }
  | { e: 'colheu'; x: number; y: number; z: number; bloco: number; madura: boolean; meu: boolean }
  /** Uma planta perto deste jogador ficou madura (brilhinho e som curto). */
  | { e: 'amadureceu'; x: number; y: number; z: number; bloco: number }
  | { e: 'porta'; x: number; y: number; z: number }
  | { e: 'coletou'; item: string; qtd: number }
  | { e: 'ferramentaQuebrou'; item: string }
  | { e: 'criaturaFerida'; id: number; tipo: TipoSer }
  | { e: 'criaturaMorreu'; id: number; tipo: TipoSer; drops: boolean }
  | { e: 'criaturaSom'; id: number; tipo: TipoSer }
  /** Uma criatura acertou este jogador (o cliente dá o empurrão). */
  | { e: 'ataque'; dano: number }
  | { e: 'domou'; id: number; tipo: TipoSer }
  /** Criação (spec 013): alguém deu comida a um bicho (novo: virou criado agora). */
  | {
      e: 'alimentou';
      id: number;
      tipo: TipoSer;
      x: number;
      y: number;
      z: number;
      novo: boolean;
      meu: boolean;
    }
  | { e: 'criacaoRecusada'; motivo: 'limite'; aviso: string }
  | { e: 'botouOvo'; id: number; x: number; y: number; z: number }
  /** A criatura da noite mansa fugiu deste jogador (o diário conta como espantar). */
  | { e: 'espantou'; id: number; tipo: TipoSer }
  | { e: 'comeu'; item: string }
  /**
   * Spec 039b: a comida posta na mesa (a âncora dela), para quem está perto ver o prato; sem
   * estado e sem salvar. `quantos`: os que comem juntos.
   */
  | { e: 'prato'; x: number; y: number; z: number; item: string; quantos: number }
  | { e: 'dano'; causa: CausaDano; qtd: number }
  | { e: 'morte'; causa: CausaDano }
  /** Levar o jogador a (x, z); y indefinido = topo livre do terreno. */
  | {
      e: 'teleporte';
      x: number;
      z: number;
      y?: number;
      /** Spec 021: foi o pulo para perto deste amigo (o puf, virar para ele e acenar). */
      pulo?: string;
    }
  /** Spec 021: um amigo chamou ("vem cá!"); a carinha dele vem para a frente. */
  | { e: 'chamado'; de: string }
  | { e: 'relampago'; atrasoTrovao: number }
  | { e: 'sono'; dormiu: boolean }
  | { e: 'acordou' }
  /**
   * Spec 039 (T04): este jogador sentou no móvel (ou deitou na cama): o assento e, se estava no
   * brinquedo de andar, `desceu` (a tela tira o brinquedo). Levanta com `levantou` (andou, pulou,
   * o móvel saiu, tocou de novo, renasceu ou voltou para casa).
   */
  | ({ e: 'sentou'; desceu?: true } & AssentoVisto)
  | { e: 'levantou' }
  | { e: 'trocou'; profissao: Profissao; troca: string }
  | { e: 'entrou'; id: string; apelido: string }
  | { e: 'saiu'; id: string; apelido: string }
  /** Deitou, mas a noite só passa quando todos deitarem. */
  | { e: 'sonoEspera'; faltam: number }
  | { e: 'trocaRecusada'; motivo: string }
  /**
   * Spec 015: alguém fez um gesto perto deste jogador: um amigo (`jogador`) ou um morador
   * respondendo (`criatura`; `voz`: este diz "oi"). Quem fez o gesto não recebe o dele.
   */
  | { e: 'gesto'; gesto: IdGesto; jogador?: string; criatura?: number; voz?: boolean }
  /**
   * Spec 014 (T05): a obra do canteiro andou. Cada bloco que entra (x, y, z: a célula; `meu`:
   * foi este jogador; `camada`: fechou uma camada) e, ao terminar (`feita`), os nomes da
   * placa (até 4); quem ajudou recebe `ajudou` e as peças de fantasia ganhas (`recompensa`).
   */
  | {
      e: 'obra';
      canteiro: number;
      cheias: number;
      total: number;
      x?: number;
      y?: number;
      z?: number;
      meu?: boolean;
      camada?: boolean;
      feita?: boolean;
      nomes?: string[];
      ajudou?: boolean;
      recompensa?: string[];
    }
  /** Spec 014 (T05): o pedreiro deu a colher (no slot): ela fica na mão. */
  | { e: 'colher'; slot: number }
  /**
   * Spec 014 (T13): um veículo da cidade buzinou (esperando criança), chegou ao ponto (freio a
   * ar e porta aberta), saiu dele, o sorvete chegou à vaga, a polícia fez "uí-uí" na praça ou
   * o veículo encalhado sumiu num sopro (x, z: onde).
   */
  | { e: 'veiculo'; id: number; o: OcorrenciaVeiculo; x: number; z: number }
  /**
   * Spec 023: a alma deste jogador neste mundo, só para ele. `ganho`: o que o núcleo decidiu
   * que ele ganhou neste quadro (o aparelho soma ao perfil da criança e faz a festa; os
   * presentes de nível saem do XP pela regra pura). `missoes`: as que andaram, terminaram
   * (`concluiu`, com a `fantasia` de prêmio) ou passaram sem prêmio (`pulou`). `quadro`: o
   * quadro de missões inteiro, ao entrar e quando as abertas, a fixada ou o baú mudam.
   */
  | { e: 'alma'; missoes: MissaoMovida[]; ganho: Ganho; quadro?: VistaAlmaMundo }
  /**
   * Spec 023: a compra da banca foi entregue (o aparelho desconta `preco` agora). `guardado`:
   * quanto não coube na mochila e espera no baú da banca (entra sozinho quando couber).
   */
  | { e: 'almaCompra'; item: string; preco: number; guardado?: number }
  /** Spec 023: a banca não vendeu (tema, saldo, espera, limite, cheio ou galinha). */
  | { e: 'almaCompraRecusada'; item: string; motivo: RecusaBanca };

/**
 * Spec 014 (T13): os veículos da cidade. Todo quadro da cidade leva o relógio deles (`t`); os
 * planos (`p`) vão inteiros no primeiro quadro de quem chega e, depois, só os que mudaram.
 */
export interface VeiculosQuadro {
  t: number;
  p?: PlanoVeiculo[];
}

/** O que o núcleo manda a cada passo (só os campos que mudaram, menos o ambiente). */
export interface Quadro {
  t: 'quadro';
  n: number;
  /** Primeiro quadro deste jogador: a sequência começa aqui. */
  primeiro?: boolean;
  /** Último comando com id que o núcleo já processou (confirma as previsões do cliente). */
  ack: number;
  ambiente: Ambiente;
  blocos?: BlocoMudado[];
  criaturas?: CriaturaVista[];
  itens?: ItemVisto[];
  /**
   * Inventário inteiro quando muda (36 slots), com a última transação já aplicada; se
   * uma transação foi recusada, vem também o que está nas mãos (cursor e grade).
   */
  inventario?: { slots: Slot[]; ackTransacao: number; transito?: Slot[] };
  /** Contêiner aberto (null: fechou). */
  conteiner?: ConteinerVisto | null;
  sobrevivencia?: EstadoSobrevivencia;
  eventos?: EventoNucleo[];
  /** Os outros jogadores (posição e item na mão), em todo quadro. */
  jogadores?: JogadorVisto[];
  /** Apelido e aparência de todos, quando alguém entra ou muda. */
  perfis?: Record<string, PerfilJogador>;
  /**
   * Spec 016: tabela de donos do mundo inteira ([id, apelido] na ordem dos índices dos blocos),
   * no primeiro quadro (se tiver alguém) e quando muda.
   */
  donos?: DonosExportados;
  /**
   * Spec 016: só o que entrou ou mudou na tabela de donos desde o último quadro (quem já
   * tem a tabela não recebe as 4095 entradas de novo a cada amigo novo ou apelido trocado).
   */
  donosNovos?: DonosMudados;
  /** Spec 014 (T13): o relógio e os planos dos veículos (só na Cidade Grande). */
  veiculos?: VeiculosQuadro;
  /** Spec 026: o estado da Vila Neon (o show, os instrumentos, as caixas, as lhamas). */
  vila?: VilaVista;
  /** Spec 027 (T18): a festa desta criança (as missões n1 a n5), quando muda. */
  baile?: BaileVista;
  /**
   * Spec 026 (parte 2): os carrinhos do bate-bate que o núcleo simula, só para quem está perto
   * da pista (quem guia, a cada passo; quem olha, passo sim, passo não). O primeiro número é o
   * último controle `guiar` deste jogador que o núcleo já usou.
   */
  bate?: BateVista;
  /**
   * Spec 039: a camada dos tapetes inteira, no primeiro quadro (sem o campo, nenhum tapete: o
   * cliente começa a camada do zero a cada primeiro quadro).
   */
  tapetes?: Tapete[];
  /**
   * Spec 039: o que mudou na camada dos tapetes desde o último quadro, na ordem (o posto, ou a
   * âncora do que saiu), com as correções deste jogador no fim (o tapete previsto e recusado).
   */
  tapetesMudados?: TapeteMudado[];
  /**
   * Spec 039b: os móveis ligados perto (a TV, o som, o fogão cozinhando e a geladeira aberta), a
   * lista inteira de cada vez: vai no primeiro quadro, em toda mudança e a cada 20 passos, para
   * quem está até 32 blocos (as 16 mais perto). Uma lista vazia apaga as de antes; sem o campo,
   * nada mudou.
   */
  moveisLigados?: MovelLigado[];
}

/**
 * Spec 039b: um móvel ligado, pela âncora. `programa`: o desenho da TV (0 a 3) ou a música do
 * som (0); `desde`: quando começou (s do núcleo). O fogão leva a receita (o que sai) e o
 * progresso 0..1; a geladeira, só que está aberta.
 */
export type MovelLigado =
  | { tipo: 'tv' | 'som'; x: number; y: number; z: number; programa: number; desde: number }
  | { tipo: 'fogao'; x: number; y: number; z: number; receita: string; progresso: number }
  | { tipo: 'geladeira'; x: number; y: number; z: number };

/** Parte do salvamento que pertence ao núcleo (o cliente junta a câmera, o diário e o mapa). */
export interface SalvoNucleo {
  edicoes: DadosMundo['edicoes'];
  hora: number;
  extras: Record<string, unknown>;
}

export type Mensagem =
  | Quadro
  | { t: 'salvo'; pedido: number; dados: SalvoNucleo }
  | { t: 'erro'; mensagem: string };

/** Primeira mensagem do cliente para o servidor local: o mundo a abrir. */
export interface Inicio {
  t: 'inicio';
  versao: number;
  semente: number;
  modo: ModoJogo;
  versaoMundo: number;
  estilo: EstiloMundo;
  dados?: DadosMundo;
}
