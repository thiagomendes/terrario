/**
 * Núcleo: o mundo e as regras do Terrário, sem tela, som nem DOM.
 *
 * Guarda blocos e edições, baús e fornalhas, itens no chão, criaturas e moradores,
 * o inventário e a sobrevivência de cada jogador, o dia, o clima e as estações. Recebe
 * comandos dos clientes, avança em passos fixos (PASSO) e devolve a cada jogador um
 * quadro com o que mudou. Roda no Web Worker do servidor local (spec 009) e no Node do
 * servidor da nuvem (spec 010) com o mesmo código.
 */
import { registrarCatalogo } from '../jogo/catalogo';
import { normalizarAparencia } from '../personagem/aparencia';
import { sanearDadosMundo, sanearDonos } from './saneamento';
import { blocoDe, criarEdicoes, donoNaCelula, empacotar } from '../world/edicoes';
import { Bloco, ehAlvo, luzDoBloco, obterBloco } from '../world/blocks';
import { ALCANCE_REGRAS, alcancaDosOlhos } from '../jogo/alcance';
import {
  podeLevarBicho,
  ehConteiner,
  outraMetadeDaPorta,
  recusaConteiner,
  recusaColocar,
  recusaQuebrar,
  type MundoDaRegra,
  type RecusaProtecao,
  type TipoConteiner,
} from '../jogo/permissao';
import { CANTEIRO_BOLO, Protecao, criarProtecaoMundo, replantioDaLavoura } from '../world/protecao';
import {
  celulaDoBolo,
  colunasEditadas,
  escolherCanto,
} from '../world/cantoMissoes';
import { criarCacheGeracional } from './mundo';
import {
  TAM_X,
  ALTURA,
  TAM_Z,
  alturaTerreno,
  candidatosDoCanto,
  cantoDoMundo,
  cidadeDoMundo,
  vilaDoMundo,
  baileDoMundo,
  definirEscolhaDoCanto,
  encontrarNascimento,
  estiloMundo,
  metaGerada,
  olharDoNascimento,
  pontoDeNascer,
  povoadoNaColuna,
} from '../world/chunk';
import { VERSAO_CAMAS, converterCamas } from './camas';
import {
  ESPERA_MESMO_BICHO,
  MAX_BAU_BANCA,
  almaMundoVazia,
  conferirBanca,
  conferirObrasFeitas,
  fixar,
  ganhoTemAlgo,
  ganhoVazio,
  juntarResultado,
  abertas,
  missaoDoHud,
  mundoAlmaDoEstilo,
  normalizarAlmaDoMundo,
  progressoObra,
  registrarEvento,
  visitarLugar,
  vistaAlmaMundo,
  type AlmaMundo,
  type ResultadoAlma,
} from '../jogo/alma';
import { AVISO_LIMITE, comeEsse, domaCom, viraCriado } from '../jogo/criacao';
import { TAM_LOTE, definirRegioesSemPovoado, regiaoDoChunk } from '../world/povoado';
import { povoadosPerto } from '../jogo/povoados';
import { LIMITE_CRIADOS } from '../jogo/criacao';
import { abreEFecha, alternado, ehPorta } from '../world/portas';
import { criarConteineres, ehLugarDeConteiner, TAMANHO_BAU } from '../jogo/conteineres';
import { TAMANHO_GELADEIRA, mudancaAceita, noFogao } from '../jogo/fogao';
import { aoLadoDaMesa, direcaoParaAMesa, lugaresDaMesa, quemComeNaMesa } from '../jogo/mesa';
import {
  ALCANCE_LIGADOS,
  MAX_LIGADOS,
  PERTO_DA_TV,
  TV_SOZINHA,
  musicaAcabou,
  tocarSom,
  tocarTv,
  type Ligado,
} from '../jogo/ligados';
import { criarMundoDeItens, dropsDoBloco } from '../jogo/drops';
import { criarPopulacao } from '../jogo/populacao';
import { corpoNaRua, criarTransito, type PessoaNaRua } from '../jogo/transito';
import { arred } from '../jogo/veiculos';
import { criarVila, FENO, type VilaNucleo, type VilaVista } from './vila';
import { criarBaile, type BaileNucleo } from './baile';
import { ESPERA_SAIDA_PASSEIO } from './passeiosBaile';
import { converterDentroDoBaile } from './baileDentro';
import {
  ATRASO_RESPOSTA,
  INTERVALO_GESTO_NUCLEO,
  MORADORES_QUE_RESPONDEM,
  RAIO_RESPOSTA_MORADOR,
  RAIO_VER_GESTO,
  moradorResponde,
  type IdGesto,
} from '../personagem/gestos';
import type { EventoCriatura } from '../jogo/criaturas';
import { criarClima, estacaoDoDia, type EstadoClima } from '../jogo/clima';
import { criarSobrevivencia, type Sobrevivencia } from '../jogo/sobrevivencia';
import { criarInventario, type Inventario, type Slot } from '../jogo/inventario';
import { blocoDoItem, idDoBloco, obterItem } from '../jogo/itens';
import { lugarNaBarra } from '../jogo/compra';
import { DURACAO_REFEICAO } from '../jogo/refeicao';
import { RECEITAS } from '../jogo/receitas';
import { podeColetar } from '../jogo/ferramentas';
import { TROCAS, fazerTroca, trocasDoMundo } from '../jogo/trocas';
import {
  COLHER_PEDREIRO,
  SACOLA_DOCES,
  SACOLA_VAZIA,
  blocoNoMundo,
  itemNoMundo,
} from '../jogo/exclusivos';
import {
  canteirosAbertos,
  celulasPlanejadas,
  chunksDoCanteiro,
  definirObrasFeitas,
  loteDoCanteiro,
  mesmoBlocoDaObra,
  noLoteObra,
  NUM_OBRAS,
  postoDoPedreiro,
  type CelulaPlanejada,
} from '../world/obras';
import { MAX_AJUDANTES_OBRA, type ObraSalva } from './saneamento';
import { COMBATE_PULO, ESPERA_CHAMAR, ESPERA_PULO } from '../jogo/acharAmigo';
import { lugarDoPulo, type MundoDoPulo } from './lugarPulo';
import { comPecas } from '../jogo/caminho';
import { celulaTomadaPelaVila, celulaTomadaPeloBaile } from '../world/vilaSolidos';
import { colunaDoLaco } from '../jogo/tremBaile';
import {
  acesoOuApagado,
  assentosDoMovel,
  ehDeSentar,
  type MovelAchado,
  celulasDoMovel,
  ehMetaDeAncora,
  ehMovel,
  metaDoMovel,
  movelEm,
  pecaSolta,
  PARTE_CURTINHA,
  vetorDoMovel,
  type LeitorMoveis,
} from '../jogo/moveis';
import { decidirLote, gruposDoLote } from '../jogo/loteMoveis';
import {
  celulasDoTapete,
  criarCamadaTapetes,
  recusaPorTapete,
  recusaChaoDoTapete,
  tapeteParaTirar,
  tapeteSemApoio,
  tapetesDoSalvo,
  type Tapete,
  type TapeteMudado,
  type TapeteSalvo,
} from '../jogo/tapetes';
import { roteiroDoMorador, type LugarCidade, type RoteiroCidade } from '../world/ruasCidade';

type DadosFolga = 'casa' | 'loja' | undefined;
import {
  CHANCE_SEMENTE_GRAMA,
  SEGUNDOS_POR_ESTAGIO,
  colheita,
  ehEnxada,
  ehLavoura,
  lavouraDoBloco,
  madura,
  podeArar,
  podePlantar,
  proximoEstagio,
  substituivel,
  velocidadeCrescimento,
} from '../jogo/plantio';
import type { DadosMundo, ModoJogo } from '../jogo/mundos';
import { DURACAO_DIA, HORA_INICIAL, noiteNaHora, normalizarHora } from '../jogo/tempo';
import { criarGerador } from '../audio/variacao';
import {
  blocoApoia,
  blocoOcupa,
  corpoNaCelula,
  corposDoRetrato,
  corposNaRegiao,
  recusaConstruir,
  type Corpo,
} from '../jogo/construir';
import { ALTURA_JOGADOR, MEIA_LARGURA, colideCorpo } from '../player/fisica';
import { preencherKit, SLOTS, KIT_EXTRA } from '../player/hotbar';
import { criarAcessoMundo } from './mundo';
import { contaFecha } from './conta';
import { limparApelido } from '../jogo/apelido';
import { sanear } from './saneamento';
import {
  ESPERA_VOLTA_CASA,
  PASSO,
  type Ambiente,
  type BlocoMudado,
  type Comando,
  type ConteinerVisto,
  type MovelLigado,
  type DadosJogador,
  type JogadorVisto,
  type PerfilJogador,
  type CriaturaVista,
  type Depuracao,
  type EventoNucleo,
  type ItemVisto,
  type MudancaSlot,
  type Quadro,
  type SalvoNucleo,
  type Telemetria,
  type AssentoVisto,
} from './protocolo';

/** Distância máxima para bater, domar e trocar com uma criatura. */
const ALCANCE_CRIATURA = 7;
/** Pés da lavoura que crescem num passo, no máximo (o custo do passo tem teto). */
export const ORCAMENTO_LAVOURA = 1024;
/**
 * Segundos que a luz de tocha guardada da lavoura vale. Pôr ou tirar fonte de luz perto já
 * a esquece na hora; isto é só para conferir de vez em quando.
 */
const LUZ_LAVOURA_VALE = 60;
/** Células de luz da lavoura calculadas num passo, no máximo (cada uma lê 2025 blocos). */
export const ORCAMENTO_LUZ = 32;
/** Pé da lavoura que ainda cresce: progresso no estágio e quando cresceu por último. */
interface PeLavoura {
  x: number;
  y: number;
  z: number;
  p: number;
  t: number;
}
/** De quanto em quanto tempo cada pé da lavoura cresce (segundos). */
const INTERVALO_LAVOURA = 1;
/** Segundos mínimos entre duas comidas dadas ao mesmo bicho já criado. */
const INTERVALO_COMIDA = 1;
/**
 * Auditoria 017: segundos mínimos entre duas aparências aplicadas do mesmo jogador (cada uma
 * refaz o boneco dele na tela de todos; a que chega antes espera e entra depois).
 */
export const INTERVALO_APARENCIA = 0.5;
/** Quem está até aqui da planta vê o brilhinho e ouve o som quando ela amadurece. */
const ALCANCE_MADURA = 24;
/** Espera entre deitar na cama e acordar (o véu escurece a tela). */
const ESPERA_SONO = 1.5;

export interface OpcoesNucleo {
  semente: number;
  modo: ModoJogo;
  /** Versão do mundo salvo (mundos de antes dos povoados têm 1). */
  versaoMundo?: number;
  dados?: DadosMundo;
  /**
   * Servidor local, um jogador só: aceita do cliente o que ele diz do próprio inventário.
   * O servidor da nuvem desliga isto e confere a conta dos itens em cada transação.
   */
  confiarNoCliente?: boolean;
  /** Aceita os atalhos de teste (`depurar`). Padrão: só quando confia no cliente. */
  depuracao?: boolean;
  /**
   * Spec 013: a criatura da noite deste mundo. Padrão: a do estilo do mundo definido antes de
   * criar o núcleo (o servidor só conhece o estilo; cada sala guarda a sua aqui).
   */
  noite?: 'assusta' | 'mansa' | 'devagar';
  /**
   * Spec 016: id do dono do mundo (na nuvem, quem criou a sala; no servidor local, o jogador
   * local). O que ele coloca não entra na tabela de donos: edição sem dono é dele, e assim
   * o "levar para a nuvem" já fica com o dono certo.
   */
  dono?: string;
  /**
   * Apelido do dono do mundo antes de ele entrar (na nuvem, o guardado com a sala): com o
   * dono fora, o aviso diz "Essa parede é da Bia." e não "de um amigo". Passa a limpo aqui.
   */
  apelidoDono?: string;
}

/**
 * Item jogado no chão de propósito: sai para a frente (blocos por segundo). Cai a uns 3
 * blocos, fora do raio que puxa os itens: quem jogou não puxa de volta parado no lugar.
 */
const VELOCIDADE_ARREMESSO = 4.5;

export interface OpcoesConexao {
  /** O que o jogador tinha neste mundo (inventário, vida, renascer, posição). */
  salvo?: DadosJogador;
  perfil?: PerfilJogador;
  /** Pode construir (visitantes só passeiam, se o dono quiser). */
  constroi?: boolean;
  /**
   * Spec 041: sem posição guardada, nasce ao lado deste jogador (a visita que o dono deixou
   * entrar chega perto dele), no lugar seguro do pulo da 021; sem lugar, nasce no nascimento.
   */
  perto?: string;
}

interface Jogador {
  id: string;
  tel: Telemetria;
  inventario: Inventario;
  sobrevivencia: Sobrevivencia;
  spawn: { x: number; z: number };
  /** Itens nas mãos durante a tela de inventário (cursor e grade de criação). */
  transito: Slot[];
  /** O contêiner aberto (spec 039b: a geladeira e o fogão, na âncora do móvel). */
  conteiner: { tipo: TipoConteiner; abertura: number; x: number; y: number; z: number } | null;
  ack: number;
  ackTransacao: number;
  inventarioSujo: boolean;
  /** Uma transação foi recusada: o cursor e a grade voltam junto com o inventário. */
  transitoSujo: boolean;
  /** O primeiro quadro já foi (a sequência do cliente começa nele). */
  iniciado: boolean;
  conteinerSujo: boolean;
  ultimaSobrevivencia: string;
  eventos: EventoNucleo[];
  correcoes: BlocoMudado[];
  /** Spec 039: o tapete previsto e recusado volta como é de verdade (só para este jogador). */
  correcoesTapete: TapeteMudado[];
  /** Acorda quando chega a zero (dormindo). */
  sono: number;
  /**
   * Spec 039 (T04): o assento do móvel em que está sentado (ou deitado, na cama), ou null. Não é
   * salvo: ao abrir o mundo, ao voltar de uma queda e ao renascer, todo mundo está em pé.
   */
  sentado: SentadoNoMovel | null;
  perfil: PerfilJogador;
  constroi: boolean;
  /** Golpes, colocações e comidas desde que entrou (os amigos veem o movimento). */
  acoes: [number, number, number];
  /** Spec 032: o que está comendo e até quando (o relógio do núcleo); null sem refeição. */
  comendo: { item: string; ate: number } | null;
  /** Spec 039b: quantos móveis ligados o último `moveisLigados` deste jogador levou. */
  ligadosVistos: number;
  /** Passo da última telemetria aceita (para conferir se a posição nova é possível). */
  passoTelemetria: number;
  /** O núcleo mandou o jogador para longe (renascer): a próxima posição pode saltar. */
  saltoPermitido: boolean;
  /** Spec 015: passo do último gesto aceito (limite de repetição). */
  passoGesto: number;
  /** Spec 016: passo da última volta para casa (intervalo entre duas). */
  passoVoltaCasa: number;
  /** Spec 021: passo do último pulo para perto e do último "chamar" (intervalos). */
  passoPulo: number;
  passoChamar: number;
  /** Spec 021: passo do último dano (fora a fome): em combate não há pulo. */
  passoDano: number;
  /** Spec 021: para onde o núcleo levou (a primeira posição depois do pulo vale lá). */
  destinoSalto: { x: number; z: number; ate: number } | null;
  /** Auditoria 017: passo da última aparência aplicada (limite de repetição). */
  passoAparencia: number;
  /** Auditoria 017: a última aparência que chegou dentro da janela (aplicada quando ela fecha). */
  aparenciaPendente: Record<string, unknown> | null;
  /** Spec 016: versão da tabela de donos que este jogador já recebeu (-1: nenhuma). */
  versaoDonos: number;
  /** Spec 014: o pedreiro já veio dizer oi (uma vez por visita). */
  pedreiroViu: boolean;
  /** Spec 014: passo da última colher que o pedreiro deu (uma a cada ESPERA_COLHER s). */
  passoColher: number;
  /** Para as criaturas (o mesmo objeto a cada passo: os ataques dizem em quem foi). */
  corpo: {
    x: number;
    y: number;
    z: number;
    vivo: boolean;
    criativo: boolean;
    /** O que está na mão, do inventário do núcleo (os bichos seguem a comida). */
    mao: string | null;
    /** Spec 016: quem é (o bicho criado só segue quem pode levá-lo). */
    id: string;
  };
}

export type Nucleo = ReturnType<typeof criarNucleo>;

type Cel = { x: number; y: number; z: number };

/** Spec 039 (T04): onde o jogador está sentado (ou deitado). */
interface SentadoNoMovel {
  /** As chaves dos assentos (a âncora do móvel e o número): o sofá deitado ocupa os dois. */
  chaves: string[];
  bloco: number;
  ancora: Cel;
  d: number;
  /** A célula do assento e o ponto do corpo (x, z). */
  x: number;
  y: number;
  z: number;
  px: number;
  pz: number;
  deitado: boolean;
  /** A posição do jogador já chegou ao assento (a tela leva o boneco até ele). */
  chegou: boolean;
  /** O passo em que sentou. */
  desde: number;
}

/** Spec 039 (T04): chega ao assento quem está até aqui do ponto dele; levanta quem se afasta mais. */
const PERTO_DO_ASSENTO = 0.9;
/** Spec 039 (T04): quem sentou e não chegou ao assento nesse tempo (segundos) fica de pé. */
const ESPERA_CHEGAR_ASSENTO = 3;

/** Spec 039: as duas listas têm as mesmas células (sem repetir, em qualquer ordem)? */
function mesmasCelulas(a: readonly Cel[], b: readonly Cel[]): boolean {
  if (a.length !== b.length) return false;
  const k = (c: Cel) => `${c.x},${c.y},${c.z}`;
  const de = new Set(b.map(k));
  const vistas = new Set<string>();
  for (const c of a) {
    const ck = k(c);
    if (!de.has(ck) || vistas.has(ck)) return false;
    vistas.add(ck);
  }
  return true;
}

/** A caixa (em células, inclusiva) que junta as células. */
function caixaDe(cs: readonly Cel[]) {
  const r = {
    x0: Infinity,
    y0: Infinity,
    z0: Infinity,
    x1: -Infinity,
    y1: -Infinity,
    z1: -Infinity,
  };
  for (const c of cs) {
    r.x0 = Math.min(r.x0, c.x);
    r.y0 = Math.min(r.y0, c.y);
    r.z0 = Math.min(r.z0, c.z);
    r.x1 = Math.max(r.x1, c.x);
    r.y1 = Math.max(r.y1, c.y);
    r.z1 = Math.max(r.z1, c.z);
  }
  return r;
}

export function criarNucleo(op: OpcoesNucleo) {
  registrarCatalogo();
  const { semente, modo } = op;
  // o salvamento pode vir de qualquer aparelho: o que tem posição fora do mundo sai
  const dados = op.dados ? sanearDadosMundo(op.dados) : undefined;
  const extras = dados?.extras ?? {};
  const confiar = op.confiarNoCliente ?? false;
  const depuracao = op.depuracao ?? confiar;

  const edicoes = criarEdicoes(semente);
  if (dados) edicoes.importar(dados.edicoes);
  // quem colocou cada bloco (fora o dono do mundo): a posição na lista é o índice nas edições
  edicoes.donos.importar(sanearDonos(extras['donos']));
  const donoDoMundo = op.dono ?? null;

  // mundo de antes dos povoados: na primeira carga depois deles, congela a lista de
  // regiões sem povoado (as editadas e as em volta de onde o jogador está) e salva
  // com o mundo; nas cargas seguintes vale a lista salva, então nada some nem aparece
  const salvoPovoados = extras['povoados'] as { semPovoado?: string[] } | undefined;
  const semPovoado: string[] = salvoPovoados?.semPovoado
    ? [...salvoPovoados.semPovoado]
    : (op.versaoMundo ?? 1) < 2 && dados
      ? (() => {
          const r = new Set<string>();
          for (const k of Object.keys(dados.edicoes)) {
            const [cx, cz] = k.split(',').map(Number);
            r.add(regiaoDoChunk(cx, cz));
          }
          const j = dados.jogador;
          const pontos = j ? [[j.x, j.z]] : [];
          const n = encontrarNascimento(semente);
          pontos.push([n.x, n.z]);
          for (const [x, z] of pontos) {
            const rx = Math.floor(x / 128);
            const rz = Math.floor(z / 128);
            for (let dx = -1; dx <= 1; dx++)
              for (let dz = -1; dz <= 1; dz++) r.add(`${rx + dx},${rz + dz}`);
          }
          return [...r];
        })()
      : [];
  definirRegioesSemPovoado(semPovoado);

  /**
   * Spec 031: qual lugar do canto das missões vale (o do Doce Reino). Gravado com o
   * mundo; sem a gravação (mundo novo, ou salvo antes do canto), o primeiro lugar bom sem
   * nenhuma edição na caixa dele: o canto nunca cobre o que alguém construiu ou mexeu.
   */
  const candidatosCanto = candidatosDoCanto(semente);
  const salvoCanto = extras['canto'] as { escolha?: unknown } | undefined;
  const escolhaCanto =
    typeof salvoCanto?.escolha === 'number' &&
    Number.isInteger(salvoCanto.escolha) &&
    salvoCanto.escolha >= -1 &&
    salvoCanto.escolha < candidatosCanto.length
      ? salvoCanto.escolha
      : candidatosCanto.length
        ? (() => {
            const editadas = colunasEditadas(dados?.edicoes ?? {});
            return escolherCanto(candidatosCanto, (x, z) => editadas.has(`${x},${z}`));
          })()
        : 0;
  definirEscolhaDoCanto(escolhaCanto);

  /**
   * Spec 014 (T05): o canteiro de obras da Cidade Grande. Por obra: os ajudantes (quem pôs
   * pelo menos um bloco), as células cheias e se terminou. As feitas mudam a geração (viram
   * parte da cidade), então entram na geração antes de qualquer chunk deste mundo.
   */
  const cidade = cidadeDoMundo(semente);
  const obras = new Map<
    number,
    { ajudantes: Map<string, string>; cheias: number[]; feita: boolean }
  >();
  if (cidade) {
    const salvas = (extras['obras'] ?? {}) as Record<string, ObraSalva>;
    for (const [k, o] of Object.entries(salvas))
      obras.set(Number(k), {
        ajudantes: new Map(o.ajudantes),
        cheias: [...o.cheias],
        feita: o.feita === true,
      });
  }
  const feitasDoMundo = () => [...obras].filter(([, o]) => o.feita).map(([n]) => n);
  definirObrasFeitas(feitasDoMundo());

  // criaturas só nascem e pisam onde algum jogador tem o terreno carregado (como antes)
  const mundo = criarAcessoMundo(semente, edicoes, (cx, cz) => {
    for (const o of jogadores.values()) {
      const r = o.tel.raio ?? 3;
      if (
        Math.abs(cx - Math.floor(o.tel.x / 16)) <= r &&
        Math.abs(cz - Math.floor(o.tel.z / 16)) <= r
      )
        return true;
    }
    return false;
  });
  const conteineres = criarConteineres(extras['conteineres'], semente);
  /**
   * Spec 016: o que o mundo construiu (calculado da geração, como no cliente) e a regra de
   * quem mexe em quê, a mesma que o cliente usa para prever.
   */
  const protecao = criarProtecaoMundo(semente);
  /** Apelido do dono do mundo (ele não entra na tabela de donos; o aviso diz o nome dele). */
  let apelidoDoMundo: string | undefined = limparApelido(String(op.apelidoDono ?? '')) || undefined;
  const regra: MundoDaRegra = {
    protecao,
    bloco: (x, y, z) => mundo.bloco(x, y, z),
    gerado: (x, y, z) => mundo.gerado(x, y, z),
    dono: (x, y, z) => donoNaCelula(edicoes, x, y, z, donoDoMundo),
    apelido: (id) => apelidoDe(id),
    donoDoMundo,
  };
  function apelidoDe(id: string): string | undefined {
    return (
      jogadores.get(id)?.perfil.apelido ??
      (id === donoDoMundo ? apelidoDoMundo : edicoes.donos.apelido(id))
    );
  }
  const rngDrops = criarGerador(911);
  // sorteios do plantio (colheita, semente da grama alta): gerador próprio, para não mexer
  // na sequência dos drops de sempre (a paridade gravada)
  const rngPlantio = criarGerador(semente + 1313);
  const mundoItens = criarMundoDeItens((x, y, z) => {
    const b = mundo.bloco(x, y, z);
    return b !== Bloco.AR && !!obterBloco(b)?.solido;
  });
  mundoItens.carregar(extras['itensSoltos']);
  const noiteDoMundo = op.noite ?? estiloMundo().noite ?? 'assusta';
  const populacao = criarPopulacao(criarGerador(semente + 55), extras['criaturas'], {
    noite: noiteDoMundo,
    donoDoMundo,
  });
  // sorteios da criação (onde o ovo cai): gerador próprio, longe dos de sempre
  const rngCriacao = criarGerador(semente + 1717);
  const clima = criarClima(criarGerador(semente + 31), extras['clima']);
  let dia = Number(extras['dia']) || 0;
  let hora = dados && dados.hora >= 0 ? dados.hora : HORA_INICIAL;
  let horaAnterior = hora;
  let pausado = false;
  /** Spec 034: o atalho de teste da paridade desliga o cansaço do relógio (ver `relogioCansa`). */
  let relogioCansa = true;
  let n = 0;

  /** Blocos que mudaram desde o último quadro (para todos). */
  let blocosMudados: BlocoMudado[] = [];
  /**
   * Spec 039: o que a regra dos móveis lê. O dono é o índice da tabela (a célula sem edição é
   * do mundo, como o índice 0): a mesma leitura da colisão (`world/solido.ts`) e do cliente.
   */
  const leitorMoveis: LeitorMoveis = {
    bloco: (x, y, z) => mundo.bloco(x, y, z),
    meta: (x, y, z) => edicoes.obterMeta(x, y, z),
    dono: (x, y, z) => edicoes.indiceDono(x, y, z),
  };
  /** Spec 039: a camada dos tapetes (rente ao chão, fora das células) e o que mudou nela. */
  const tapetes = criarCamadaTapetes();
  for (const t of tapetesDoSalvo((extras['tapetes'] as TapeteSalvo[] | undefined) ?? []))
    tapetes.por(t);
  let tapetesMudados: TapeteMudado[] = [];
  /** O id de quem pôs o tapete (o índice 0 e o que saiu da tabela são do dono do mundo). */
  const donoDoTapete = (t: Tapete): string | null =>
    (t.dono ? edicoes.donos.id(t.dono) : undefined) || donoDoMundo;
  /** Eventos para todos (relâmpago, sons de criaturas). */
  let eventosGerais: EventoNucleo[] = [];
  /**
   * Spec 014 (T13): os carrinhos e ônibus da cidade. Não são gravados: ao abrir o mundo (ou a
   * sala acordar), cada um começa onde o relógio do mundo dá.
   */
  const transito = cidade
    ? criarTransito({
        plano: cidade,
        relogioMundo: (dia + hora) * DURACAO_DIA,
        obraFeita: (n) => !!obras.get(n)?.feita,
      })
    : null;
  // os bichos não andam para dentro dos veículos (a mesma conta no servidor e no modo local)
  if (transito)
    mundo.criaturas.folgaVeiculo = (x, y, z, yaw, tipo) =>
      transito.folga({ x, y, z, crianca: false, corpo: corpoNaRua(tipo, yaw) });
  /** Planos de veículo que mudaram neste passo (vão a todos no quadro). */
  let veiculosMudados: ReturnType<NonNullable<typeof transito>['tirarMudados']> = [];
  const jogadores = new Map<string, Jogador>();

  // ------------------------------------------------------------ alma (spec 023)
  /**
   * O mundo das missões (Cidade Grande ou Rancho Alegre; null nos outros temas, por enquanto).
   * O núcleo decide todo ganho; cada jogador tem aqui as missões, o progresso, os lugares, o
   * baú da banca e o livro-razão deste mundo (`extras.alma[id]`: cada mundo é uma história).
   * Pedido do dono: o nível e as habilidades sobem brincando em **qualquer** mundo, então as
   * ações soltas (pôr bloco, plantar, colher, dar comida, fazer receita, lugar novo) dão XP e
   * pontos em todo tema, com os mesmos valores; missões e banca, só nos dois.
   */
  const mundoAlma = mundoAlmaDoEstilo(estiloMundo());
  const plantaDoMundo = estiloMundo().povoado?.planta ?? 'povoado';
  const almas = new Map<string, AlmaMundo>(
    Object.entries(normalizarAlmaDoMundo(extras['alma'], mundoAlma)),
  );
  /** O que vai no evento `alma` de cada jogador no próximo quadro. */
  const almaPendente = new Map<string, { r: ResultadoAlma; quadro: boolean }>();
  /** Passo em que cada jogador alimentou cada bicho por último (o mesmo bicho: 1 minuto). */
  const almaBichos = new Map<string, number>();
  /**
   * Ovos postos pelas galinhas e comida posta na saída da fornalha: pegar de novo o ovo que
   * se jogou no chão (ou tirar a pipoca que se pôs na saída) não conta outra vez.
   */
  let ovosPostos = 0;
  const postoNaSaida = new Map<string, number>();
  function almaDe(id: string): AlmaMundo {
    let e = almas.get(id);
    if (!e) {
      e = almaMundoVazia();
      almas.set(id, e);
    }
    return e;
  }
  function ganharAlma(id: string, r: ResultadoAlma, quadro = false): void {
    if (!jogadores.has(id)) return;
    const p = almaPendente.get(id);
    if (p) {
      juntarResultado(p.r, r);
      p.quadro ||= quadro || r.mudouLista;
    } else almaPendente.set(id, { r, quadro: quadro || r.mudouLista });
  }
  /**
   * Uma ação deste jogador que conta (as chaves do diário). `chaveGanho`: o ganho é o de outra
   * chave (a receita de comida conta a missão pela receita e ganha como 'cozinhou').
   */
  function almaEvento(id: string, chave: string, qtd = 1, chaveGanho = chave): void {
    if (!jogadores.has(id)) return;
    ganharAlma(id, registrarEvento(almaDe(id), mundoAlma, chave, qtd, chaveGanho));
  }
  /** O quadro de missões inteiro vai no próximo evento (entrou, fixou, o baú mudou). */
  function pedirQuadroAlma(id: string): void {
    if (!mundoAlma) return;
    ganharAlma(id, { ganho: ganhoVazio(), missoes: [], mudouLista: false }, true);
  }
  const totalObra = (k: number) => (cidade ? celulasPlanejadas(cidade, k).length : 0);
  /** A obra como o cartão mostra (células cheias e o total). */
  const vistaObra = (k: number) => {
    const t = totalObra(k);
    if (!t) return null;
    const o = obras.get(k);
    return { cheias: o?.feita ? t : (o?.cheias.length ?? 0), total: t };
  };
  /** As missões de obra deste jogador diante das obras feitas (ajudou: ganha; senão passa). */
  function almaObrasFeitas(id: string): void {
    const e = almaDe(id);
    if (!mundoAlma || !cidade) return;
    ganharAlma(
      id,
      conferirObrasFeitas(
        e,
        mundoAlma,
        (k) => !!obras.get(k)?.feita,
        (k) => !!obras.get(k)?.ajudantes.has(id),
        totalObra,
      ),
    );
  }
  /** O uso do lote em (x, z): da cidade, ou do sítio ('sitio:curral'...). */
  function lugarEm(x: number, z: number): string | null {
    if (cidade) {
      const l = cidade.lotes.find(
        (q) => x >= q.x0 && x < q.x0 + q.largura && z >= q.z0 && z < q.z0 + q.profundidade,
      );
      return l?.uso ?? null;
    }
    const p = povoadoNaColuna(Math.floor(x), Math.floor(z), semente);
    const l = p?.lotes.find(
      (q) => x >= q.x0 && x < q.x0 + TAM_LOTE && z >= q.z0 && z < q.z0 + TAM_LOTE,
    );
    return l?.uso ? `${plantaDoMundo}:${l.uso}` : null;
  }
  /** Compras na banca de cada jogador nesta sessão da sala (o núcleo aberto) e a última. */
  const bancaSessao = new Map<string, { compras: number; passo: number }>();

  /** Onde a galinha comprada vai morar: o miolo do galinheiro mais perto (ou do lado). */
  function lugarDaGalinha(j: Jogador): [number, number, number] {
    let melhor: [number, number, number] | null = null;
    let dMelhor = Infinity;
    for (const p of povoadosPerto(j.tel.x, j.tel.z, 160, semente))
      for (const c of p.currais ?? []) {
        if (c.bicho !== 'coelho') continue;
        const x = (c.x0 + c.x1) / 2 + 0.5;
        const z = (c.z0 + c.z1) / 2 + 0.5;
        const d = Math.hypot(x - j.tel.x, z - j.tel.z);
        if (d < dMelhor) {
          dMelhor = d;
          melhor = [x, p.h + 1, z];
        }
      }
    // galinheiro longe (fora do que está carregado): ela vem para perto da criança
    if (melhor && dMelhor <= 48) return melhor;
    return [
      j.tel.x + Math.sin(j.tel.yaw) * 1.5,
      j.tel.y + 0.5,
      j.tel.z + Math.cos(j.tel.yaw) * 1.5,
    ];
  }

  /**
   * Spec 023 (T04): a banca do mundo. Só item do tema, saldo do aparelho que cubra o preço, 1
   * compra a cada 2 s e 30 por sessão; o pacote vai de verdade para a mochila (o que não cabe
   * espera no baú da banca); a galinha nasce criada no galinheiro mais perto. Só depois da
   * entrega o aparelho desconta (almaCompra); o gasto fica no livro-razão.
   */
  function comprarBanca(j: Jogador, c: Extract<Comando, { t: 'comprarBanca' }>): void {
    const recusar = (motivo: Extract<EventoNucleo, { e: 'almaCompraRecusada' }>['motivo']) => {
      j.eventos.push({ e: 'almaCompraRecusada', item: String(c.item).slice(0, 32), motivo });
    };
    const e = almaDe(j.id);
    if (!mundoAlma || j.sobrevivencia.estado.morto) return recusar('tema');
    const ses = bancaSessao.get(j.id) ?? { compras: 0, passo: -Infinity };
    const r = conferirBanca(mundoAlma, c.item, c.saldo, ses.compras, (n - ses.passo) * PASSO);
    if (!r.ok) return recusar(r.motivo);
    const it = r.item;
    let guardado = 0;
    if (it.item) {
      // cabe? o que não couber vai para o baú da banca (que também tem fim)
      const prova = criarInventario();
      prova.carregar(j.inventario.salvar());
      const sobra = prova.adicionar(it.item, it.qtd);
      const noBau = e.bau.find((p) => p.item === it.item);
      if (sobra > 0 && !noBau && e.bau.length >= MAX_BAU_BANCA) return recusar('cheio');
      guardado = j.inventario.adicionar(it.item, it.qtd);
      if (guardado > 0) {
        if (noBau) noBau.qtd += guardado;
        else e.bau.push({ item: it.item, qtd: guardado });
        pedirQuadroAlma(j.id);
      }
    } else {
      // a galinha: já criada, de quem comprou (o limite de bichos do mundo vale)
      if (populacao.criados >= LIMITE_CRIADOS) return recusar('galinha');
      const [x, y, z] = lugarDaGalinha(j);
      const g = populacao.adicionar('coelho', x, y, z);
      populacao.criar(g, j.id === donoDoMundo ? undefined : j.id);
    }
    bancaSessao.set(j.id, { compras: ses.compras + 1, passo: n });
    e.livro.gasto += it.preco;
    e.livro.compras[it.id] = (e.livro.compras[it.id] ?? 0) + 1;
    j.eventos.push({
      e: 'almaCompra',
      item: it.id,
      preco: it.preco,
      ...(guardado ? { guardado } : {}),
    });
  }

  /** O baú da banca entrega sozinho o que agora cabe na mochila (a cada segundo). */
  function entregarBauBanca(): void {
    for (const j of jogadores.values()) {
      const e = almas.get(j.id);
      if (!e?.bau.length || j.sobrevivencia.estado.morto) continue;
      let mudou = false;
      for (const p of e.bau) {
        const resto = j.inventario.adicionar(p.item, p.qtd);
        if (resto < p.qtd) {
          j.eventos.push({ e: 'coletou', item: p.item, qtd: p.qtd - resto });
          p.qtd = resto;
          mudou = true;
        }
      }
      if (!mudou) continue;
      e.bau = e.bau.filter((p) => p.qtd > 0);
      pedirQuadroAlma(j.id);
    }
  }

  // ------------------------------------------------------------ canto das missões (spec 031)
  /**
   * O canto das missões do Doce Reino (perto do nascer, da geração). O que é de cada missão
   * volta quando ela é escolhida de novo (nunca sozinho, com o tempo): os dois bichos do pasto
   * ainda sem comida (e2) e o bolo vazio (e1).
   */
  const canto = cantoDoMundo(semente);
  /** Quem pôs bloco no bolo desta vez (ganha quando ele fica pronto). */
  const ajudantesBolo = new Set<string>();
  /** Os bichos do pasto que o canto chamou (o guia da criança vai até eles). */
  const bichosDoPasto = new Set<number>();
  /** Missões do canto que contam para o jogador agora (abertas: as duas da vez, ou o bis). */
  const missaoAberta = (id: string, missao: string) =>
    !!mundoAlma && abertas(almaDe(id), mundoAlma).some((m) => m.id === missao);
  /** Perto do bicho (blocos): a comida aparece na mão. */
  const PERTO_DO_BICHO = 3.2;
  function prepararCanto(j: Jogador, missao: string | null): void {
    if (!canto || !mundoAlma || !missao || !missaoAberta(j.id, missao)) return;
    if (missao === 'e2') prepararPasto();
    else if (missao === 'e1' && canto.bolo.every((c) => mundo.bloco(c.x, c.y, c.z) === c.bloco)) {
      // o bolo de antes já foi festejado: a mesa fica limpa para fazer outro
      for (const c of canto.bolo) editar(c.x, c.y, c.z, Bloco.AR);
      ajudantesBolo.clear();
    }
  }
  /** Dois bichos do pasto ainda sem comida (os que faltarem nascem ali, sem dono). */
  function prepararPasto(): void {
    if (!canto) return;
    const [px, py, pz] = canto.pasto;
    for (const id of [...bichosDoPasto]) {
      const c = criatura(id);
      if (!c || c.estado === 'morrendo' || Math.hypot(c.x - px, c.z - pz) > 24)
        bichosDoPasto.delete(id);
    }
    const semComida = populacao.lista.filter(
      (c) =>
        c.tipo === 'cervo' &&
        !c.criado &&
        c.estado !== 'morrendo' &&
        Math.hypot(c.x - px, c.z - pz) < 10,
    );
    for (const c of semComida) if (bichosDoPasto.size < 2) bichosDoPasto.add(c.id);
    for (let k = semComida.length; k < 2; k++) {
      const a = canto.yaw + (k ? 1.4 : -1.4);
      const c = populacao.adicionar(
        'cervo',
        px + Math.sin(a) * 1.6,
        py + 0.2,
        pz + Math.cos(a) * 1.6,
      );
      bichosDoPasto.add(c.id);
    }
    // os do pasto moram no pasto (passeiam ali perto, não somem pelo mundo)
    for (const id of bichosDoPasto) {
      const c = criatura(id);
      if (c && !c.criado) c.casa = [px, pz];
    }
  }
  /**
   * A comida na mão ao chegar perto de um bicho do pasto ainda sem comida (e2): o broto-doce
   * (o item é o trigo), como os blocos que a obra dá. Só para quem tem a missão no selinho.
   */
  function cuidarDoPasto(): void {
    if (!canto || !mundoAlma) return;
    for (const j of jogadores.values()) {
      if (j.sobrevivencia.estado.morto) continue;
      const m = missaoDoHud(almaDe(j.id), mundoAlma);
      if (m?.id !== 'e2') continue;
      if (j.inventario.contar('trigo') > 0) continue;
      const perto = populacao.lista.some(
        (c) =>
          c.tipo === 'cervo' &&
          !c.criado &&
          c.estado !== 'morrendo' &&
          Math.hypot(c.x - j.tel.x, c.z - j.tel.z) <= PERTO_DO_BICHO,
      );
      if (!perto) continue;
      // na mão: a casinha de agora, se vazia; senão a primeira vazia da barra
      const slots = j.inventario.slots;
      let slot = slots[j.tel.slot] ? -1 : j.tel.slot;
      for (let i = 0; i < 9 && slot < 0; i++) if (!slots[i]) slot = i;
      if (slot >= 0) j.inventario.definir(slot, { item: 'trigo', qtd: 2 });
      else if (j.inventario.adicionar('trigo', 2) >= 2) continue;
      j.eventos.push({ e: 'coletou', item: 'trigo', qtd: 2 });
    }
  }
  /**
   * O bolo ganhou um bloco: cada camada pronta (o chocolate, o chantilly, a vela) acende uma
   * bolinha da e1 de todos que ajudaram nesta rodada; a vela fecha a missão.
   */
  function encheuBolo(quem: string): void {
    if (!canto || !mundoAlma) return;
    ajudantesBolo.add(quem);
    almaEvento(quem, 'bolo:bloco');
    let prontas = 0;
    for (let c = 0; c < 3; c++)
      if (
        canto.bolo
          .filter((q) => q.camada === c)
          .every((q) => mundo.bloco(q.x, q.y, q.z) === q.bloco)
      )
        prontas = c + 1;
      else break;
    for (const id of ajudantesBolo) {
      if (!missaoAberta(id, 'e1')) continue;
      const falta = prontas - (almaDe(id).progresso['e1'] ?? 0);
      if (falta > 0) almaEvento(id, 'bolo:camada', falta);
    }
    if (prontas >= 3) ajudantesBolo.clear();
  }

  // ------------------------------------------------------------ a Vila Neon (spec 026)
  /** O bairro da Vila Neon (o show, os estojos, as lhamas e os moradores com posto). */
  const planoVila = vilaDoMundo(semente);
  /** Quem precisa do estado da vila no próximo quadro (todos, quando muda). */
  let vilaSuja = true;
  const jogadorDaVila = (o: Jogador) => ({
    id: o.id,
    x: o.tel.x,
    y: o.tel.y,
    z: o.tel.z,
    morto: o.sobrevivencia.estado.morto,
    olhar: o.tel.yaw,
    patins: (o.perfil.aparencia as { patins?: unknown } | undefined)?.patins === true,
    skate: (o.perfil.aparencia as { skate?: unknown } | undefined)?.skate === true,
    missao: mundoAlma ? (missaoDoHud(almaDe(o.id), mundoAlma)?.id ?? null) : null,
    aberta: (m: string) => missaoAberta(o.id, m),
    // (a f6 já feita: a Dona Flor dá outro balão de presente)
    fez: (m: string) => !!mundoAlma && almaDe(o.id).feitas.includes(m),
    contar: (item: string) => o.inventario.contar(item),
    darNaMao(item: string, qtd: number) {
      const slots = o.inventario.slots;
      let slot = slots[o.tel.slot] ? -1 : o.tel.slot;
      for (let i = 0; i < 9 && slot < 0; i++) if (!slots[i]) slot = i;
      if (slot >= 0) o.inventario.definir(slot, { item, qtd });
      else if (o.inventario.adicionar(item, qtd) >= qtd) return;
      o.eventos.push({ e: 'coletou', item, qtd });
    },
    dar(item: string, qtd: number) {
      const resto = o.inventario.adicionar(item, qtd);
      if (resto < qtd) o.eventos.push({ e: 'coletou', item, qtd: qtd - resto });
      return resto;
    },
    // spec 026 (parte 2): desceu de um brinquedo do parque (o lugar seguinte vale, mesmo longe)
    soltar() {
      o.saltoPermitido = true;
    },
    // spec 026 (parte 2, etapa B): o feno no cocho e a pelúcia para a vovó saem da mochila; o
    // carimbo do bilhete e os passos da prenda são "lugares" das missões de lugares
    tirar(item: string, qtd: number) {
      const n = Math.min(Math.floor(qtd), o.inventario.contar(item));
      return n > 0 && o.inventario.consumir(item, n) ? n : 0;
    },
    visitar(uso: string) {
      ganharAlma(o.id, visitarLugar(almaDe(o.id), mundoAlma, uso));
    },
    visitou: (uso: string) => almaDe(o.id).lugares.includes(uso),
    // spec 032: o lanche comprado entra na barrinha (a pilha dele, a mão vazia ou um espaço vazio)
    cabeNaBarra: (item: string) =>
      lugarNaBarra(o.inventario.slots, item, o.tel.slot, obterItem(item)?.pilha) >= 0,
    porNaBarra(item: string) {
      const i = lugarNaBarra(o.inventario.slots, item, o.tel.slot, obterItem(item)?.pilha);
      if (i < 0) return false;
      const s = o.inventario.obter(i);
      o.inventario.definir(i, { item, qtd: (s?.item === item ? s.qtd : 0) + 1 });
      o.eventos.push({ e: 'coletou', item, qtd: 1 });
      return true;
    },
  });
  const vila: VilaNucleo | null = planoVila
    ? criarVila({
        plano: planoVila,
        salvo: extras['vila'],
        agora: () => n * PASSO,
        hora: () => hora,
        dia: () => dia,
        jogadores: () => [...jogadores.values()].map(jogadorDaVila),
        jogador: (id) => {
          const o = jogadores.get(id);
          return o ? jogadorDaVila(o) : undefined;
        },
        adicionar: (tipo, x, y, z) => populacao.adicionar(tipo, x, y, z),
        criaturas: () => populacao.lista,
        carregado: (x, z) => mundo.criaturas.superficie(Math.floor(x), Math.floor(z)) !== null,
        evento: (id, chave, qtd) => almaEvento(id, chave, qtd),
        espalhar: (e) => eventosGerais.push(e),
        sujar: () => {
          vilaSuja = true;
        },
      })
    : null;
  void FENO;

  // ------------------------------------------------------------ a Noite das Fantasias (spec 027)
  /** A vila da festa (os moradores com posto). */
  const planoBaile = baileDoMundo(semente);
  /** T18: quem precisa do estado da festa no próximo quadro (todos, quando muda). */
  let baileSujo = true;
  /** T18: a criança como as missões da festa a veem (a da Vila, e trocar no mesmo espaço). */
  const jogadorDoBaile = (o: Jogador) => ({
    ...jogadorDaVila(o),
    // (parte 2, T29: o passo da n7, que é de ação, vem da conta da alma)
    progresso: (m: string) => (mundoAlma ? (almaDe(o.id).progresso[m] ?? 0) : 0),
    /**
     * T18/T19: um docinho entra na sacola de doces (a cheia ganha um; a vazia vira a cheia no
     * mesmo espaço; sem sacola, uma nova na mão). O aviso da tela é o docinho que entrou ("+1
     * Brigadeiro"), não uma sacola nova.
     */
    porNaSacola(doce: string): void {
      const slots = o.inventario.slots;
      // (a da mão primeiro)
      const ordem = [o.tel.slot, ...slots.keys()];
      const pilha = obterItem(SACOLA_DOCES)?.pilha ?? 8;
      const cheia = ordem.find((k) => slots[k]?.item === SACOLA_DOCES && slots[k]!.qtd < pilha);
      const vazia = ordem.find((k) => slots[k]?.item === SACOLA_VAZIA);
      if (cheia !== undefined) o.inventario.definir(cheia, { item: SACOLA_DOCES, qtd: slots[cheia]!.qtd + 1 });
      else if (vazia !== undefined) o.inventario.definir(vazia, { item: SACOLA_DOCES, qtd: 1 });
      else return jogadorDaVila(o).darNaMao(SACOLA_DOCES, 1);
      o.eventos.push({ e: 'coletou', item: doce, qtd: 1 });
    },
  });
  const baile: BaileNucleo | null = planoBaile
    ? criarBaile({
        plano: planoBaile,
        salvo: extras['baile'],
        agora: () => n * PASSO,
        jogadores: () =>
          [...jogadores.values()].map((o) => ({
            id: o.id,
            x: o.tel.x,
            y: o.tel.y,
            z: o.tel.z,
            morto: o.sobrevivencia.estado.morto,
          })),
        jogador: (id) => {
          const o = jogadores.get(id);
          // (parte 3: `em`, quando a posição chegou; nos passeios, só a recebida conta)
          return o
            ? {
                id: o.id,
                x: o.tel.x,
                y: o.tel.y,
                z: o.tel.z,
                morto: o.sobrevivencia.estado.morto,
                em: o.passoTelemetria * PASSO,
              }
            : undefined;
        },
        adicionar: (tipo, x, y, z) => populacao.adicionar(tipo, x, y, z),
        criaturas: () => populacao.lista,
        carregado: (x, z) => mundo.criaturas.superficie(Math.floor(x), Math.floor(z)) !== null,
        // T14: quem compra nas barracas da festa (a mochila e a barrinha, como na Vila)
        comprador: (id) => {
          const o = jogadores.get(id);
          return o ? jogadorDaVila(o) : undefined;
        },
        // T16: a fantasia da criança (a varinha na mão)
        aparencia: (id) => jogadores.get(id)?.perfil.aparencia,
        // T18: as missões n1 a n5 (a missão aberta, a mochila, os lugares e a lanterna)
        jogadoresMissoes: () => [...jogadores.values()].map(jogadorDoBaile),
        jogadorMissoes: (id) => {
          const o = jogadores.get(id);
          return o ? jogadorDoBaile(o) : undefined;
        },
        evento: (id, chave) => almaEvento(id, chave),
        espalhar: (e) => eventosGerais.push(e),
        sujar: () => {
          baileSujo = true;
        },
        // T26: a devolução salva só aceita item que existe (bloco sem item não) e é deste tema
        itemValido: (item) => !!obterItem(item) && itemNoMundo(item, estiloMundo()),
        // parte 3 (T33): desceu do passeio (a saída vale, mesmo longe) e, ao sentar, um lugar
        // por vez: levanta do móvel e desce do brinquedo de andar
        soltar: (id, [x, , z]) => {
          const o = jogadores.get(id);
          // (revisão de 7 dez: como o pulo para perto, só a saída vale, até ela chegar lá; a folga
          // de 80 blocos do salto não abre. Um pulo ou um renascer ainda a caminho continua valendo.
          // O parque da Vila segue com a folga: a Vila não muda nesta spec.)
          if (!o || o.saltoPermitido || (o.destinoSalto && n <= o.destinoSalto.ate)) return;
          o.destinoSalto = { x, z, ate: n + Math.round(ESPERA_SAIDA_PASSEIO / PASSO) };
        },
        sentouNoPasseio: (id) => {
          const o = jogadores.get(id);
          if (!o) return;
          levantar(o);
          descerDoMontado(o);
        },
      })
    : null;

  /** Lugares novos (conferidos no passo, a cada meio segundo). */
  function cuidarDosLugares(): void {
    for (const j of jogadores.values()) {
      if (j.sobrevivencia.estado.morto) continue;
      const uso = lugarEm(j.tel.x, j.tel.z);
      if (!uso) continue;
      const e = almaDe(j.id);
      if (e.lugares.includes(uso)) continue;
      ganharAlma(j.id, visitarLugar(e, mundoAlma, uso));
    }
  }

  /**
   * Lavoura que ainda cresce: célula → progresso no estágio atual (segundos na velocidade 1).
   * Sai das edições ao abrir o mundo; o progresso vem de `extras.lavoura` (faltando, 0).
   */
  const lavoura = new Map<string, PeLavoura>();
  /** Relógio da lavoura (segundos): cada pé guarda quando cresceu por último. */
  let relogioLavoura = 0;
  /** Onde parou a volta pela lavoura (cada passo cresce uma parte dela). */
  let cursorLavoura: Iterator<[string, PeLavoura]> | null = null;
  /**
   * Luz de cada célula 2x2x2 da lavoura (só da lavoura; as criaturas têm a delas). Só muda
   * quando entra ou sai uma fonte de luz perto, e aí a célula é esquecida na hora.
   */
  const luzLavoura = criarCacheGeracional<{ v: number; t: number }>(16384);
  /** Células de luz calculadas neste passo (têm teto, como os pés). */
  let luzesNoPasso = 0;
  /** Spec 034 (T14): pés que cresceram neste passo (os testes contam o trabalho do passo). */
  let pesNoPasso = 0;
  {
    const salvo = extras['lavoura'];
    const progresso =
      salvo && typeof salvo === 'object' && !Array.isArray(salvo)
        ? (salvo as Record<string, unknown>)
        : {};
    const exportadas = edicoes.exportar();
    for (const k of Object.keys(exportadas)) {
      const [cx, cz] = k.split(',').map(Number);
      for (const [i, v] of exportadas[k]) {
        const b = blocoDe(v);
        if (!ehLavoura(b) || madura(b)) continue;
        const x = cx * TAM_X + (i % TAM_X);
        const z = cz * TAM_Z + (Math.floor(i / TAM_X) % TAM_Z);
        const y = Math.floor(i / (TAM_X * TAM_Z));
        const chave = `${x},${y},${z}`;
        const p = Number(progresso[chave]);
        lavoura.set(chave, {
          x,
          y,
          z,
          t: 0,
          p: Number.isFinite(p) && p > 0 ? Math.min(p, SEGUNDOS_POR_ESTAGIO) : 0,
        });
      }
    }
  }

  // jogador do mundo salvo (o servidor local tem um só)
  // quem chega pela primeira vez nunca nasce em cima de uma árvore
  const nascimento = pontoDeNascer(semente);
  const posSalva = dados?.jogador;
  const spawnSalvo = extras['spawn'] as { x: number; z: number } | undefined;

  /**
   * Mundo novo começa com a barra vazia, nos dois modos (pedido do dono): o jogador escolhe o
   * que pôr em cada espaço — no criativo pelo catálogo do inventário, na sobrevivência com o
   * que for coletando.
   */
  function novoInventario(salvo: unknown): Inventario {
    const inv = criarInventario();
    if (salvo) inv.carregar(salvo);
    return inv;
  }
  let perfisSujos = false;

  /**
   * Põe um jogador no mundo. Sem opções (servidor local): o jogador do mundo salvo.
   * Com opções (nuvem): os dados dele neste mundo, ou um jogador novo no nascimento.
   */
  /**
   * Spec 037: a primeira altura, de `y` para cima, em que o corpo cabe sem tocar bloco nenhum
   * (nunca procura do fundo nem do topo). Sem lugar até o céu, fica em `y`.
   */
  function livreAcima(x: number, y: number, z: number): number {
    for (let yy = y; yy < ALTURA; yy = Math.floor(yy) + 1)
      if (!colideCorpo(mundo.solido, x, yy, z, MEIA_LARGURA, ALTURA_JOGADOR)) return yy;
    return y;
  }

  function conectar(id: string, oc?: OpcoesConexao): void {
    if (jogadores.has(id)) return;
    const legado = !oc;
    const salva = legado ? posSalva : oc.salvo?.pos;
    // spec 027 (parte 2): quem saiu no meio do passeio da torre (no ar) volta ao pé da escada
    // (parte 3, T34: e quem ficou salva no laço do trem, dentro da cerca, volta à estação; T35:
    // dentro do carrossel ou do balanço, na saída dele)
    const pe = salva
      ? (baile?.noTuboDaTorre(salva.x, salva.y, salva.z) ?? baile?.presoNoPasseio(salva.x, salva.y, salva.z))
      : null;
    const pos = salva && pe ? { ...salva, x: pe[0], y: pe[1], z: pe[2] } : salva;
    // spec 041: a visita que entra pela porta (sem posição guardada) chega ao lado do dono, no
    // lugar seguro do pulo da 021 (vindo do lado do nascimento); sem lugar, no nascimento
    // (com o dono desmaiado na sobrevivência, nasce no nascimento: a mesma guarda do pulo da 021)
    const perto = !pos && oc?.perto ? jogadores.get(oc.perto) : undefined;
    const amigo = perto && !perto.sobrevivencia.estado.morto ? perto : undefined;
    const lugar = amigo ? lugarDoPulo(mundoDoPulo, id, nascimento, amigo.tel) : null;
    // o nascimento já é o centro de um bloco
    const x = lugar ? lugar[0] : (pos?.x ?? nascimento.x);
    const z = lugar ? lugar[2] : (pos?.z ?? nascimento.z);
    // quem chega pela primeira vez fica em cima do terreno do nascimento; spec 037: se alguém
    // construiu ali (no nascimento ou onde ela estava ao sair), nasce no primeiro lugar livre
    // logo acima
    const y0 = lugar
      ? lugar[1]
      : livreAcima(x, pos?.y ?? alturaTerreno(Math.floor(x), Math.floor(z), semente) + 1, z);
    const j: Jogador = {
      id,
      tel: {
        x,
        y: y0,
        z,
        // mundo de sítio: quem chega pela primeira vez olha para o sítio mais perto; spec 041:
        // quem chega ao lado do dono olha para ele (como no pulo da 021)
        yaw:
          lugar && amigo
            ? Math.atan2(amigo.tel.x - x, amigo.tel.z - z)
            : (pos?.yaw ?? olharDoNascimento(semente) ?? 0),
        pitch: pos?.pitch ?? 0,
        olhos: y0 + 1.62,
        noChao: false,
        voando: false,
        vel: 0,
        correndo: false,
        submerso: false,
        quedas: [],
        pulos: 0,
        golpes: 0,
        slot: 0,
      },
      inventario: novoInventario(legado ? extras['inventario'] : oc.salvo?.inventario),
      sobrevivencia: criarSobrevivencia(legado ? extras['sobrevivencia'] : oc.salvo?.sobrevivencia),
      // spec 039: o lugar de nascer gravado em cima de uma cama passa para o lado dela
      // (spec 041: quem chegou ao lado do dono renasce no nascimento, como no pulo da 021)
      spawn: foraDaCama(
        (legado ? spawnSalvo : oc.salvo?.spawn) ??
          (lugar ? { x: nascimento.x, z: nascimento.z } : { x, z }),
      ),
      transito: Array.from({ length: 10 }, () => null),
      conteiner: null,
      ack: 0,
      ackTransacao: 0,
      inventarioSujo: true,
      transitoSujo: false,
      iniciado: false,
      conteinerSujo: false,
      ultimaSobrevivencia: '',
      eventos: [],
      correcoes: [],
      correcoesTapete: [],
      sono: 0,
      sentado: null,
      acoes: [0, 0, 0],
      comendo: null,
      ligadosVistos: 0,
      passoTelemetria: n,
      saltoPermitido: true,
      passoGesto: -Infinity,
      passoVoltaCasa: -Infinity,
      passoPulo: -Infinity,
      passoChamar: -Infinity,
      passoDano: -Infinity,
      destinoSalto: null,
      passoAparencia: -Infinity,
      aparenciaPendente: null,
      versaoDonos: -1,
      pedreiroViu: false,
      passoColher: -Infinity,
      // (spec 027, T32: a vassoura que chega na entrada, fora da Noite das Fantasias, sai)
      perfil: oc?.perfil
        ? { ...oc.perfil, aparencia: semVassouraForaDoBaile(oc.perfil.aparencia) }
        : { apelido: 'Jogador', aparencia: {} },
      constroi: oc?.constroi ?? true,
      corpo: { x, y: y0, z, vivo: true, criativo: modo === 'criativo', mao: null, id },
    };
    j.inventario.ouvir(() => {
      j.inventarioSujo = true;
    });
    j.sobrevivencia.ouvir((ev) => {
      if (ev.tipo === 'dano') {
        j.eventos.push({ e: 'dano', causa: ev.causa, qtd: ev.qtd });
        // spec 021: em combate (ou caindo, afogando) o pulo espera; a fome não conta
        if (ev.causa !== 'fome') j.passoDano = n;
      } else if (ev.tipo === 'morte') {
        // espalha o inventário no lugar da morte
        for (let i = 0; i < j.inventario.slots.length; i++) {
          const p = j.inventario.obter(i);
          if (!p) continue;
          mundoItens.soltar(p.item, p.qtd, j.tel.x, j.tel.y + 1, j.tel.z, rngDrops, p.dur);
          j.inventario.definir(i, null);
        }
        j.eventos.push({ e: 'morte', causa: ev.causa });
      }
    });
    for (const o of jogadores.values())
      o.eventos.push({ e: 'entrou', id, apelido: j.perfil.apelido });
    // o apelido guardado com os blocos dele segue o atual (o aviso diz o nome de agora)
    edicoes.donos.renomear(id, j.perfil.apelido);
    if (id === donoDoMundo) apelidoDoMundo = j.perfil.apelido;
    jogadores.set(id, j);
    perfisSujos = true;
    // spec 027 (parte 2, T26): os blocos que a conversão tirou do caminho da parte 2 voltam para a
    // mochila de quem os pôs (o que não couber cai do lado dela)
    for (const t of baile?.entregar(id, id === donoDoMundo || (donoDoMundo === null && confiar)) ?? []) {
      const sobra = j.inventario.adicionar(t.item, t.qtd, t.dur);
      if (sobra > 0) mundoItens.soltar(t.item, sobra, x, y0 + 0.5, z, rngDrops, t.dur);
      if (t.qtd > sobra) j.eventos.push({ e: 'coletou', item: t.item, qtd: t.qtd - sobra });
    }
    // spec 027 (parte 2): quem ficou salva no ar, no caminho da torre, volta ao pé da escada também
    // na tela (no aparelho, a tela põe a criança onde estava gravada: sem isto ela cairia)
    if (pe) j.eventos.push({ e: 'teleporte', x: pe[0], z: pe[2], y: pe[1] });
    // spec 023: o quadro de missões vai no primeiro quadro; a obra feita enquanto ele estava
    // fora dá o prêmio a quem ajudou (ou passa a missão, para quem não ajudou)
    if (mundoAlma) {
      almaObrasFeitas(id);
      pedirQuadroAlma(id);
      // spec 031: a missão do canto que ficou no selinho (os bichos do pasto esperando)
      prepararCanto(j, missaoDoHud(almaDe(id), mundoAlma)?.id ?? null);
    }
  }

  /** O que é do jogador neste mundo (o que estava nas mãos volta à mochila). */
  function dadosJogador(id: string): DadosJogador | null {
    const j = jogadores.get(id);
    if (!j) return null;
    const inv = criarInventario();
    inv.carregar(j.inventario.salvar());
    for (const p of j.transito) if (p) inv.adicionar(p.item, p.qtd, p.dur);
    return {
      inventario: inv.salvar(),
      sobrevivencia: { ...j.sobrevivencia.estado },
      spawn: { ...j.spawn },
      pos: posDeSalvar(j),
    };
  }

  /** Onde o jogador fica salvo: no meio do passeio da torre (no ar), no pé da escada (spec 027). */
  function posDeSalvar(j: Jogador): NonNullable<DadosJogador['pos']> {
    // (parte 3: e quem sai no meio do passeio, ou dentro da cerca do laço, do carrossel ou do
    // balanço, fica na saída dele)
    const pe =
      baile?.voltaDaTorre(j.id) ?? baile?.voltaDoPasseio(j.id) ?? baile?.presoNoPasseio(j.tel.x, j.tel.y, j.tel.z);
    const [x, y, z] = pe ?? [j.tel.x, j.tel.y, j.tel.z];
    return { x, y, z, yaw: j.tel.yaw, pitch: j.tel.pitch };
  }

  /** Tira o jogador do mundo e devolve os dados dele para salvar. */
  function desconectar(id: string): DadosJogador | null {
    const d = dadosJogador(id);
    const j = jogadores.get(id);
    if (!j) return d;
    // spec 039 (T04): quem sai deixa o assento livre
    levantar(j);
    // spec 027 (parte 2): e o passeio da torre
    baile?.saiu(id);
    jogadores.delete(id);
    almaPendente.delete(id);
    perfisSujos = true;
    for (const o of jogadores.values())
      o.eventos.push({ e: 'saiu', id, apelido: j.perfil.apelido });
    return d;
  }

  /**
   * Pode mexer em blocos agora? Spec 016: com a tabela de donos cheia (MAX_DONOS pessoas),
   * quem não está nela passeia como visitante: o bloco dele não pode virar do dono do mundo.
   */
  function constroiAgora(j: Jogador): boolean {
    if (!j.constroi) return false;
    return j.id === donoDoMundo || !edicoes.donos.cheia || edicoes.donos.procurar(j.id) > 0;
  }

  /** Índice do dono para as edições: o dono do mundo é o 0 (não entra na tabela). */
  function indiceDe(id: string): number {
    if (id === donoDoMundo) return 0;
    return edicoes.donos.indice(id, jogadores.get(id)?.perfil.apelido);
  }

  /**
   * Muda um bloco. `dono`: quem colocou (o bloco passa a ser dele); sem ele, a célula fica
   * com o dono que já tinha (porta que abre, fornalha que acende, planta que cresce). Ar
   * nunca tem dono.
   */
  function editar(
    x: number,
    y: number,
    z: number,
    bloco: number,
    meta = 0,
    dono?: string,
  ): boolean {
    const antes = mundo.bloco(x, y, z);
    if (!edicoes.definir(x, y, z, bloco, meta, dono === undefined ? undefined : indiceDe(dono)))
      return false;
    if (luzDoBloco(antes) > 0 || luzDoBloco(bloco) > 0) esquecerLuzPerto(x, y, z);
    blocosMudados.push({ x, y, z, v: edicoes.obterValor(x, y, z) ?? empacotar(bloco, meta) });
    // spec 014: bloco posto numa célula da obra aberta (quem pôs vira ajudante)
    if (cidade && dono !== undefined && bloco !== Bloco.AR) {
      const pl = protecao.planejado(x, y, z);
      if (pl && mesmoBlocoDaObra(bloco, pl.bloco)) encheuObra(pl, dono);
    }
    // spec 031: o bloco certo no bolo do canto
    if (canto?.bolo.length && dono !== undefined && bloco !== Bloco.AR) {
      const b = celulaDoBolo(canto, x, y, z);
      if (b && b.bloco === bloco) encheuBolo(dono);
    }
    // a lavoura que cresce: entra ao ser plantada, sai quando amadurece ou some
    const k = `${x},${y},${z}`;
    if (ehLavoura(bloco) && !madura(bloco)) {
      if (!lavoura.has(k)) lavoura.set(k, { x, y, z, p: 0, t: relogioLavoura });
    } else lavoura.delete(k);
    // planta não flutua: sem a terra arada embaixo, a lavoura sai e devolve o que é dela
    if (bloco !== Bloco.TERRA_ARADA) {
      const cima = mundo.bloco(x, y + 1, z);
      if (ehLavoura(cima)) {
        editar(x, y + 1, z, Bloco.AR);
        if (modo === 'sobrevivencia') soltarColheita(cima, x, y + 1, z);
      }
    }
    // spec 039 (o tapete que perdeu o chão): a célula de chão embaixo de um tapete sumiu sem
    // ninguém querer tirar o tapete (o lote da própria dona, a lavoura, uma porta): o tapete sai
    // inteiro e volta para a dona, para não ficar boiando nem deixar a criança cair pelo buraco.
    // O chão do tapete de outra criança não sai pelas mãos de quem não pode mexer nele
    // (`recusaChaoDoTapete`, no quebrar, no arar e no lote)
    if (!blocoApoia(bloco)) {
      const t = tapetes.em(x, y + 1, z);
      if (t) tapeteSemChao(t);
    }
    return true;
  }

  /**
   * Spec 039: o tapete sem chão sai inteiro. Na sobrevivência, volta para a mochila de quem o pôs
   * (se ele está na sala; o que não couber, ou sem ele, cai ali, para ninguém perder o tapete).
   */
  function tapeteSemChao(t: Tapete): void {
    tapetes.tirar(t.x, t.y, t.z);
    tapetesMudados.push({ x: t.x, y: t.y, z: t.z, fora: true });
    if (modo !== 'sobrevivencia') return;
    const item = idDoBloco(Bloco.TAPETE);
    const dono = donoDoTapete(t);
    const j = dono ? jogadores.get(dono) : undefined;
    const sobra = j ? j.inventario.adicionar(item, 1) : 1;
    if (sobra <= 0) return;
    // (cai numa célula do tapete que ainda tem chão, e não no buraco)
    const c =
      celulasDoTapete(t.x, t.y, t.z, t.d).find((q) => blocoApoia(mundo.bloco(q.x, q.y - 1, q.z))) ?? t;
    mundoItens.soltar(item, sobra, c.x + 0.5, c.y + 0.2, c.z + 0.5, rngDrops);
  }

  /** Spec 039: a recusa de mexer no chão embaixo do tapete de quem não se pode mexer. */
  const recusaChao = (j: Jogador, x: number, y: number, z: number) =>
    recusaChaoDoTapete(regra, tapetes, j.id, x, y, z, donoDoTapete);

  function soltarColheita(b: number, x: number, y: number, z: number): void {
    for (const d of colheita(b, rngPlantio))
      mundoItens.soltar(d.item, d.qtd, x + 0.5, y + 0.4, z + 0.5, rngPlantio);
  }

  function corrigir(j: Jogador, x: number, y: number, z: number): void {
    // o valor inteiro, com o dono (o cliente guarda o mesmo que o núcleo)
    j.correcoes.push({
      x,
      y,
      z,
      v: edicoes.obterValor(x, y, z) ?? empacotar(mundo.bloco(x, y, z)),
    });
  }

  /**
   * Spec 037: os corpos na região (x0..x1, y0..y1, z0..z1, em células) que um bloco não pode
   * prender. Quem coloca vai com a caixa do corpo (ou fica de fora: o lote do criativo), os
   * amigos com a folga pela velocidade e os bichos, moradores e peixes com o tamanho deles (o
   * que está morrendo, não).
   */
  function corposPerto(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    quem: Jogador,
    semQuem = false,
  ): Corpo[] {
    const amigos: Telemetria[] = [];
    for (const o of jogadores.values()) if (o !== quem) amigos.push(o.tel);
    const todos = corposDoRetrato(semQuem ? null : quem.tel, amigos, populacao.lista);
    return corposNaRegiao(todos, x0, y0, z0, x1, y1, z1);
  }

  function perto(j: Jogador, x: number, y: number, z: number, raio: number): boolean {
    return alcancaDosOlhos({ x: j.tel.x, y: j.tel.olhos, z: j.tel.z }, x, y, z, raio);
  }

  function recusar(
    j: Jogador,
    comando: number,
    motivo: string,
    celulas: { x: number; y: number; z: number }[],
    protecao?: RecusaProtecao,
  ): void {
    j.eventos.push(
      protecao ? { e: 'recusa', comando, motivo, protecao } : { e: 'recusa', comando, motivo },
    );
    for (const c of celulas) corrigir(j, c.x, c.y, c.z);
  }

  // ------------------------------------------------------------ tapetes (spec 039)

  /**
   * O tapete previsto na tela de quem mandou volta como é de verdade: o da âncora prevista sai
   * (se não é de verdade) e os tapetes de verdade das células voltam.
   */
  function corrigirTapetes(j: Jogador, celulas: readonly Cel[], previsto?: Cel): void {
    if (previsto)
      j.correcoesTapete.push({ x: previsto.x, y: previsto.y, z: previsto.z, fora: true });
    const vistos = new Set<Tapete>();
    for (const c of celulas) {
      const t = tapetes.em(c.x, c.y, c.z);
      if (t && !vistos.has(t)) {
        vistos.add(t);
        j.correcoesTapete.push({ ...t });
      }
    }
  }

  function recusarTapete(
    j: Jogador,
    comando: number,
    motivo: string,
    protecao: RecusaProtecao | undefined,
  ): void {
    j.eventos.push(
      protecao ? { e: 'recusa', comando, motivo, protecao } : { e: 'recusa', comando, motivo },
    );
  }

  /**
   * Pôr o tapete (a âncora é a do toque; as outras 5 células, as da tabela). Ninguém fica preso:
   * o tapete não ocupa espaço. Ele vai para a camada, com o dono e a direção.
   */
  function colocarTapete(j: Jogador, c: Extract<Comando, { t: 'colocar' }>): void {
    const { x, y, z, meta } = c;
    const d = meta & 3;
    const cs = celulasDoTapete(x, y, z, d);
    const p = j.inventario.obter(c.slot);
    const temItem =
      modo === 'criativo' || (!!p && blocoDoItem(p.item) === Bloco.TAPETE && p.qtd > 0);
    const pode =
      constroiAgora(j) &&
      blocoNoMundo(Bloco.TAPETE, estiloMundo()) &&
      ehMetaDeAncora(meta) &&
      mesmasCelulas(c.extras ?? [], cs.slice(1)) &&
      temItem &&
      perto(j, x, y, z, ALCANCE_REGRAS) &&
      !j.sobrevivencia.estado.morto;
    const r = pode
      ? recusaPorTapete(regra, tapetes, j.id, x, y, z, d, Bloco.TAPETE, ALTURA)
      : { motivo: 'lugar' as const };
    const t: Tapete = { x, y, z, d, dono: r ? 0 : indiceDe(j.id) };
    if (r || !tapetes.por(t)) {
      recusarTapete(j, c.id, 'colocar', r && 'protecao' in r ? r.protecao : undefined);
      corrigirTapetes(j, cs, c);
      // as células também voltam (o aparelho de antes da camada podia ter previsto o bloco)
      for (const q of cs) corrigir(j, q.x, q.y, q.z);
      return;
    }
    tapetesMudados.push({ ...t });
    if (modo === 'sobrevivencia') j.inventario.remover(c.slot, 1);
    j.acoes[1]++;
    for (const o of jogadores.values())
      o.eventos.push({ e: 'colocacao', x, y, z, bloco: Bloco.TAPETE, meu: o === j });
    almaEvento(j.id, 'colocou');
  }

  /**
   * Tirar o tapete da célula, onde não há nada em cima: sai o tapete inteiro, com a proteção de
   * quebrar; na sobrevivência, vai para a mochila de quem tirou (o que não couber cai ali).
   */
  function quebrarTapete(j: Jogador, c: Extract<Comando, { t: 'quebrar' }>): void {
    const { x, y, z } = c;
    const pode =
      constroiAgora(j) && perto(j, x, y, z, ALCANCE_REGRAS) && !j.sobrevivencia.estado.morto;
    const r = pode ? tapeteParaTirar(regra, tapetes, j.id, c, donoDoTapete) : 'nada';
    if (r === 'nada' || 'protecao' in r) {
      recusarTapete(j, c.id, 'quebrar', r === 'nada' ? undefined : r.protecao);
      corrigirTapetes(j, [c]);
      return;
    }
    tapetes.tirar(r.x, r.y, r.z);
    tapetesMudados.push({ x: r.x, y: r.y, z: r.z, fora: true });
    if (modo === 'sobrevivencia') {
      const item = idDoBloco(Bloco.TAPETE);
      const sobra = j.inventario.adicionar(item, 1);
      if (sobra > 0) mundoItens.soltar(item, sobra, x + 0.5, y + 0.2, z + 0.5, rngDrops);
    }
    for (const o of jogadores.values())
      o.eventos.push({ e: 'quebra', x, y, z, bloco: Bloco.TAPETE, meu: o === j });
  }

  const ferramentaDe = (p: Slot) => (p ? obterItem(p.item)?.ferramenta : undefined);

  function quebrar(j: Jogador, c: Extract<Comando, { t: 'quebrar' }>): void {
    if (c.tapete) {
      quebrarTapete(j, c);
      return;
    }
    const { x, y, z } = c;
    const b = mundo.bloco(x, y, z);
    // spec 039: quebrar qualquer parte leva o móvel inteiro, que vira um item só; a peça solta
    // (sem o móvel inteiro em volta) sai sozinha e não dá item
    const movel = ehMovel(b) ? movelEm(leitorMoveis, x, y, z) : null;
    const solta = !movel && pecaSolta(leitorMoveis, x, y, z);
    const voltam = movel ? [c, ...movel.celulas] : [c, { x, y: y - 1, z }, { x, y: y + 1, z }];
    if (
      !ehAlvo(b) ||
      !constroiAgora(j) ||
      !perto(j, x, y, z, ALCANCE_REGRAS) ||
      j.sobrevivencia.estado.morto
    ) {
      recusar(j, c.id, 'quebrar', voltam);
      return;
    }
    // spec 016: o que o mundo construiu não quebra; o que alguém pôs, só ele e o dono do mundo
    // (o móvel, em todas as células)
    let protegido = recusaQuebrar(regra, j.id, x, y, z) ?? recusaChao(j, x, y, z);
    for (const q of movel?.celulas ?? []) protegido ??= recusaQuebrar(regra, j.id, q.x, q.y, q.z);
    if (protegido) {
      recusar(j, c.id, 'quebrar', voltam, protegido);
      return;
    }
    // a lavoura do mundo se replanta: o estágio 0 da mesma planta volta na hora (colher
    // verde só recomeça, sem dar nada: senão o sítio virava fonte de sementes)
    const replantio =
      ehLavoura(b) && protecao.em(x, y, z) === Protecao.LAVOURA ? replantioDaLavoura(b) : null;
    // baú do mundo (ruína, celeiro) ainda no lugar em que nasceu: nunca foi trocado, então o
    // tesouro dele ainda vale. Quebrado uma vez, a célula ganha edição; o baú posto de novo
    // ali é um baú comum (vazio), senão quebrar e recolocar dava o tesouro outra vez.
    const intocado = edicoes.obter(x, y, z) === undefined;
    // quebrar meia porta leva a outra metade (a do mesmo par, do mesmo dono, se puder)
    const outraMetade = outraMetadeDaPorta(regra, j.id, x, y, z);
    // spec 023: colheita madura; "minha" é a planta que este jogador plantou (não a do sítio)
    const colhida = ehLavoura(b) && madura(b);
    const minha =
      colhida &&
      donoNaCelula(edicoes, x, y, z, donoDoMundo) === j.id &&
      protecao.em(x, y, z) !== Protecao.LAVOURA;
    if (replantio !== null) {
      // entra de novo na lista da lavoura que cresce, do começo
      lavoura.delete(`${x},${y},${z}`);
      if (!editar(x, y, z, replantio, edicoes.obterMeta(x, y, z)))
        lavoura.set(`${x},${y},${z}`, { x, y, z, p: 0, t: relogioLavoura });
    } else editar(x, y, z, Bloco.AR);
    const darColheita = (replantio === null || madura(b)) && !solta;
    if (outraMetade !== null) editar(x, outraMetade, z, Bloco.AR);
    for (const q of movel?.celulas ?? [])
      if (q.x !== x || q.y !== y || q.z !== z) editar(q.x, q.y, q.z, Bloco.AR);
    // sobrevivência: a ferramenta gasta e o bloco vira item no chão
    if (modo === 'sobrevivencia') {
      const p = j.inventario.obter(c.slot);
      const ferramenta = ferramentaDe(p);
      if (ferramenta && p && p.dur !== undefined && (obterBloco(b)?.dureza ?? 0) > 0) {
        const dur = p.dur - 1;
        if (dur <= 0) {
          j.inventario.definir(c.slot, null);
          j.eventos.push({ e: 'ferramentaQuebrou', item: p.item });
        } else j.inventario.definir(c.slot, { ...p, dur });
      }
      if (darColheita)
        for (const drop of dropsDoBloco(b, rngDrops, podeColetar(b, ferramenta))) {
          mundoItens.soltar(drop.item, drop.qtd, x + 0.5, y + 0.4, z + 0.5, rngDrops);
        }
      // colher: madura dá o produto e sementes; verde devolve a semente
      if (ehLavoura(b) && darColheita) soltarColheita(b, x, y, z);
      // a grama alta às vezes tem uma semente de trigo (sorteio à parte dos drops)
      if (b === Bloco.GRAMA_ALTA && rngPlantio() < CHANCE_SEMENTE_GRAMA)
        mundoItens.soltar('semente_trigo', 1, x + 0.5, y + 0.4, z + 0.5, rngPlantio);
    }
    // quebrar baú ou fornalha espalha o conteúdo (o de ruína nunca aberto também); spec 039b: a
    // geladeira e o fogão espalham o deles (guardado na âncora, de qualquer parte quebrada)
    if (ehConteiner(b) && !solta) {
      const a = movel?.ancora ?? { x, y, z };
      const gerado = b === Bloco.BAU && intocado && mundo.gerado(x, y, z) === Bloco.BAU;
      for (const p of conteineres.remover(a.x, a.y, a.z, gerado)) {
        if (p) mundoItens.soltar(p.item, p.qtd, a.x + 0.5, a.y + 0.5, a.z + 0.5, rngDrops, p.dur);
      }
      fecharConteinerEm(a);
    }
    // spec 039b: a TV e o som quebrados saem da lista na hora
    if ((b === Bloco.TV || b === Bloco.SOM) && movel && ligados.delete(chaveDoMovel(movel.ancora)))
      ligadosSujo = true;
    for (const o of jogadores.values()) {
      o.eventos.push({ e: 'quebra', x, y, z, bloco: b, meu: o === j });
      if (ehLavoura(b))
        o.eventos.push({ e: 'colheu', x, y, z, bloco: b, madura: madura(b), meu: o === j });
    }
    if (colhida) {
      almaEvento(j.id, 'colheu');
      if (minha) almaEvento(j.id, 'colheu:minha');
    }
  }

  /** Enxada na grama ou na terra: vira terra arada (planta baixa em cima sai junto). */
  function arar(j: Jogador, c: Extract<Comando, { t: 'arar' }>): void {
    const { x, y, z } = c;
    const p = j.inventario.obter(c.slot);
    const acima = mundo.bloco(x, y + 1, z);
    if (
      !ehEnxada(ferramentaDe(p)) ||
      !constroiAgora(j) ||
      !perto(j, x, y, z, ALCANCE_REGRAS) ||
      j.sobrevivencia.estado.morto ||
      !podeArar(mundo.bloco(x, y, z), acima)
    ) {
      recusar(j, c.id, 'arar', [c, { x, y: y + 1, z }]);
      return;
    }
    // spec 016: arar é mexer no chão (e na planta de cima): a mesma regra de quebrar
    const protegido =
      recusaQuebrar(regra, j.id, x, y, z) ??
      recusaChao(j, x, y, z) ??
      (acima !== Bloco.AR ? recusaQuebrar(regra, j.id, x, y + 1, z) : null);
    if (protegido) {
      recusar(j, c.id, 'arar', [c, { x, y: y + 1, z }], protegido);
      return;
    }
    // a terra arada é de quem arou (a lavoura dele)
    editar(x, y, z, Bloco.TERRA_ARADA, 0, j.id);
    if (acima !== Bloco.AR) {
      editar(x, y + 1, z, Bloco.AR);
      // a flor ou a grama alta que sai solta o que soltaria quebrada (sorteios do plantio,
      // para não mexer na sequência dos drops de sempre)
      if (modo === 'sobrevivencia') {
        for (const d of dropsDoBloco(acima, rngPlantio, true))
          mundoItens.soltar(d.item, d.qtd, x + 0.5, y + 1.4, z + 0.5, rngPlantio);
        if (acima === Bloco.GRAMA_ALTA && rngPlantio() < CHANCE_SEMENTE_GRAMA)
          mundoItens.soltar('semente_trigo', 1, x + 0.5, y + 1.4, z + 0.5, rngPlantio);
      }
    }
    if (modo === 'sobrevivencia' && p && p.dur !== undefined) {
      const dur = p.dur - 1;
      if (dur <= 0) {
        j.inventario.definir(c.slot, null);
        j.eventos.push({ e: 'ferramentaQuebrou', item: p.item });
      } else j.inventario.definir(c.slot, { ...p, dur });
    }
    j.acoes[0]++;
    for (const o of jogadores.values()) o.eventos.push({ e: 'arou', x, y, z, meu: o === j });
  }

  const celulaLuz = (x: number, y: number, z: number) => `${x & ~1},${y & ~1},${z & ~1}`;
  /** A luz guardada do pé, se ainda vale. */
  function luzGuardada(c: PeLavoura): number | undefined {
    const g = luzLavoura.obter(celulaLuz(c.x, c.y, c.z));
    return g && relogioLavoura - g.t < LUZ_LAVOURA_VALE ? g.v : undefined;
  }
  /** Luz de fontes perto do pé (guardada; uma tocha nova vale na hora). */
  function luzDoPe(c: PeLavoura): number {
    const g = luzGuardada(c);
    if (g !== undefined) return g;
    const v = mundo.luzDaCelula(c.x, c.y, c.z);
    luzesNoPasso++;
    luzLavoura.guardar(celulaLuz(c.x, c.y, c.z), { v, t: relogioLavoura });
    return v;
  }
  /** Uma fonte de luz entrou ou saiu: esquece a luz das células que ela alcança. */
  function esquecerLuzPerto(x: number, y: number, z: number): void {
    if (luzLavoura.tamanho === 0) return;
    for (let dy = -6; dy <= 6; dy += 2)
      for (let dz = -8; dz <= 8; dz += 2)
        for (let dx = -8; dx <= 8; dx += 2) luzLavoura.apagar(celulaLuz(x + dx, y + dy, z + dz));
  }

  /** Um pé cresce `segundos` (sem sorteio): estágio novo quando o progresso enche. */
  function crescerPe(
    k: string,
    c: PeLavoura,
    segundos: number,
    noite: number,
    chuva: boolean,
  ): void {
    let b = mundo.bloco(c.x, c.y, c.z);
    if (proximoEstagio(b) === null) {
      lavoura.delete(k);
      return;
    }
    const v = velocidadeCrescimento({
      noite,
      chuva,
      ceuAberto: mundo.criaturas.ceuAberto(c.x, c.y, c.z),
      luz: () => luzDoPe(c),
    });
    c.p += v * segundos;
    let prox = proximoEstagio(b);
    let mudou = false;
    while (prox !== null && c.p >= SEGUNDOS_POR_ESTAGIO) {
      c.p -= SEGUNDOS_POR_ESTAGIO;
      b = prox;
      prox = proximoEstagio(b);
      mudou = true;
    }
    if (!mudou) return;
    const resto = c.p;
    editar(c.x, c.y, c.z, b, edicoes.obterMeta(c.x, c.y, c.z));
    const ainda = lavoura.get(k);
    if (ainda) ainda.p = resto;
    if (madura(b))
      for (const o of jogadores.values())
        if (Math.hypot(c.x + 0.5 - o.tel.x, c.z + 0.5 - o.tel.z) <= ALCANCE_MADURA)
          o.eventos.push({ e: 'amadureceu', x: c.x, y: c.y, z: c.z, bloco: b });
  }

  function chuvaNoMundo(): boolean {
    return clima.estado.tipo === 'chuva' || clima.estado.tipo === 'tempestade';
  }

  /** A lavoura inteira cresce `segundos` de uma vez (depuração: testes e capturas). */
  function crescer(segundos: number): void {
    if (lavoura.size === 0) return;
    const noite = noiteNaHora(hora);
    const chuva = chuvaNoMundo();
    for (const [k, c] of lavoura) crescerPe(k, c, segundos, noite, chuva);
  }

  /**
   * A cada passo, uma parte da lavoura cresce o tempo que passou desde a vez dela: cada
   * pé uma vez por segundo, e no máximo ORCAMENTO_LAVOURA pés por passo (numa lavoura
   * enorme a volta demora mais, mas cada pé cresce o tempo todo que esperou; a velocidade
   * de crescer é a mesma e o custo do passo tem teto).
   */
  function crescerAosPoucos(dt: number): void {
    relogioLavoura += dt;
    if (lavoura.size === 0) return;
    const cota = Math.min(ORCAMENTO_LAVOURA, Math.ceil((lavoura.size * dt) / INTERVALO_LAVOURA));
    const noite = noiteNaHora(hora);
    const chuva = chuvaNoMundo();
    luzesNoPasso = 0;
    pesNoPasso = 0;
    let reinicios = 0;
    for (let i = 0; i < cota; i++) {
      let r = cursorLavoura?.next();
      if (!r || r.done) {
        // uma volta inteira já foi feita neste passo (lavoura pequena): basta
        if (++reinicios > 1) break;
        cursorLavoura = lavoura.entries();
        r = cursorLavoura.next();
        if (r.done) break;
      }
      const [k, c] = r.value;
      // sem sol, o pé precisa da luz de tocha; calculada demais neste passo, ele fica para
      // a próxima volta (e cresce então todo o tempo que esperou)
      if (
        luzesNoPasso >= ORCAMENTO_LUZ &&
        !(noite < 0.5 && mundo.criaturas.ceuAberto(c.x, c.y, c.z)) &&
        luzGuardada(c) === undefined
      )
        continue;
      const passou = relogioLavoura - c.t;
      c.t = relogioLavoura;
      if (passou > 0) {
        pesNoPasso++;
        crescerPe(k, c, passou, noite, chuva);
      }
    }
  }

  /** Spec 039: a célula aceita um bloco novo (livre, ou a peça solta de um móvel, que não é nada). */
  const livreParaPor = (x: number, y: number, z: number) =>
    substituivel(mundo.bloco(x, y, z)) || pecaSolta(leitorMoveis, x, y, z);

  function colocar(j: Jogador, c: Extract<Comando, { t: 'colocar' }>): void {
    // spec 039: o tapete vai para a camada rente ao chão, não para a célula
    if (c.bloco === Bloco.TAPETE) {
      colocarTapete(j, c);
      return;
    }
    const { x, y, z, bloco } = c;
    let { meta } = c;
    // spec 039b: a cadeira posta colada à mesa vira de frente para ela (a tela prevê pela mesma
    // conta); no lote, no colar e no espelho do criativo a direção fica como veio
    const paraAMesa = bloco === Bloco.CADEIRA ? direcaoParaAMesa(leitorMoveis, x, y, z) : null;
    if (paraAMesa !== null && ehMetaDeAncora(meta)) meta = paraAMesa;
    // spec 039: o móvel ocupa as células da tabela (a âncora é a do toque, com a parte 0); a
    // tela volta inteira se não entrar
    const movel = ehMovel(bloco) ? celulasDoMovel(bloco, x, y, z, meta & 3) : null;
    const celulas = [c, ...(c.extras ?? []), ...(movel ?? [])];
    const p = j.inventario.obter(c.slot);
    const def = obterBloco(bloco);
    const blocoAtual = mundo.bloco(x, y, z);
    // planta baixa e água dão lugar; a lavoura não (colocar em cima dela é recusado)
    const livre = livreParaPor(x, y, z);
    // semente só na terra arada
    const lav = lavouraDoBloco(bloco);
    const plantavel = !lav || podePlantar(mundo.bloco(x, y - 1, z), blocoAtual);
    // spec 014: a célula da obra aberta pede um bloco; com a colher de pedreiro, ele entra
    // sem gastar nada (na sobrevivência também), sempre com a direção da planta
    const plano = cidade || canto?.bolo.length ? protecao.planejado(x, y, z) : null;
    // spec 031: no bolo do canto, quem tem a e1 põe o bloco certo de graça (a mão do guia
    // mostra qual; sem colher, que é só da cidade)
    const doBolo =
      !!plano &&
      plano.canteiro === CANTEIRO_BOLO &&
      plano.bloco === bloco &&
      missaoAberta(j.id, 'e1');
    const daColher = (p?.item === COLHER_PEDREIRO && !!plano && plano.bloco === bloco) || doBolo;
    if (plano && plano.bloco === bloco) meta = plano.meta;
    const temItem =
      modo === 'criativo' || daColher || (!!p && blocoDoItem(p.item) === bloco && p.qtd > 0);
    // a outra parte só existe para a porta (dois blocos de altura): exatamente a célula de
    // cima, que tem de estar livre. Qualquer outra "parte extra" é truque (uma semente
    // plantando três pés, uma tábua virando três blocos longe dali) e o pedido é recusado.
    // Spec 039: o móvel leva exatamente as outras células da tabela (nem mais, nem menos), todas
    // dentro do mundo e livres; o pedido vem com a âncora (parte 0) e o móvel apagado.
    const metade = !movel && c.extras && c.extras.length > 0 ? c.extras : null;
    const extrasOk = movel
      ? ehMetaDeAncora(meta) &&
        !def?.semItem &&
        mesmasCelulas(c.extras ?? [], movel.slice(1)) &&
        movel.every((q) => q.y >= 0 && q.y < ALTURA && livreParaPor(q.x, q.y, q.z))
      : !metade ||
        (bloco === Bloco.PORTA &&
          metade.length === 1 &&
          metade[0].x === x &&
          metade[0].y === y + 1 &&
          metade[0].z === z &&
          y + 1 < ALTURA &&
          substituivel(mundo.bloco(x, y + 1, z)));
    if (
      !def ||
      !constroiAgora(j) ||
      bloco === Bloco.AR ||
      // spec 014: bloco só de outro tema não existe neste mundo (nem no criativo)
      !blocoNoMundo(bloco, estiloMundo()) ||
      !livre ||
      !extrasOk ||
      !plantavel ||
      !temItem ||
      !perto(j, x, y, z, ALCANCE_REGRAS) ||
      j.sobrevivencia.estado.morto
    ) {
      recusar(j, c.id, lav && livre && !plantavel ? 'semente' : 'colocar', celulas);
      return;
    }
    // spec 016: passagem e construção do mundo ficam livres; a flor do amigo não some (o
    // móvel, em todas as células)
    const ocupadas = movel ?? (metade ? [c, { x, y: y + 1, z }] : [c]);
    let protegido: RecusaProtecao | null = null;
    for (const q of ocupadas) protegido ??= recusaColocar(regra, j.id, q.x, q.y, q.z, bloco);
    if (protegido) {
      recusar(j, c.id, 'colocar', celulas, protegido);
      return;
    }
    // spec 037: nunca em cima de um corpo, e o bloco novo encosta num sólido ou no chão (a
    // planta da obra e do bolo segue a própria planta; a recusa da proteção vem antes)
    const caixa = caixaDe(ocupadas);
    const naoEntra = recusaConstruir({
      bloco,
      celulas: ocupadas,
      planejada: !!plano && plano.bloco === bloco,
      ler: mundo.bloco,
      corpos: corposPerto(caixa.x0, caixa.y0, caixa.z0, caixa.x1, caixa.y1, caixa.z1, j),
    });
    if (naoEntra) {
      recusar(j, c.id, 'colocar', celulas);
      return;
    }
    // spec 016: o bloco guarda quem o colocou; spec 039: o núcleo grava as partes do móvel
    if (movel)
      for (const q of movel) editar(q.x, q.y, q.z, bloco, metaDoMovel(meta, q.parte), j.id);
    else editar(x, y, z, bloco, meta, j.id);
    // a metade de cima da porta (já conferida: ar, planta baixa ou água)
    if (metade)
      editar(x, y + 1, z, bloco, (cidade && protecao.planejado(x, y + 1, z)?.meta) || meta, j.id);
    if (modo === 'sobrevivencia' && !daColher) j.inventario.remover(c.slot, 1);
    j.acoes[1]++;
    for (const o of jogadores.values())
      o.eventos.push({ e: 'colocacao', x, y, z, bloco, meu: o === j });
    if (lav) j.eventos.push({ e: 'plantou', x, y, z, bloco });
    // spec 023: pôr bloco e plantar contam (o bloco da obra conta à parte, em encheuObra)
    almaEvento(j.id, 'colocou');
    if (lav) almaEvento(j.id, 'plantou');
  }

  /**
   * Spec 039b: (x, y, z) ainda é a âncora da geladeira ou do fogão inteiro? A mesma conta serve
   * ao abrir o mundo, ao lote do criativo e ao `moveisLigados`.
   */
  function ancoraDoConteiner(
    x: number,
    y: number,
    z: number,
    tipo: 'geladeira' | 'fogao',
  ): boolean {
    const m = movelEm(leitorMoveis, x, y, z);
    const bloco = tipo === 'geladeira' ? Bloco.GELADEIRA : Bloco.FOGAO;
    return !!m && m.bloco === bloco && m.ancora.x === x && m.ancora.y === y && m.ancora.z === z;
  }

  /** O contêiner de (x, y, z) saiu: fecha para quem estava com ele aberto. */
  function fecharConteinerEm(a: Cel): void {
    for (const o of jogadores.values())
      if (o.conteiner && o.conteiner.x === a.x && o.conteiner.y === a.y && o.conteiner.z === a.z) {
        o.conteiner = null;
        o.conteinerSujo = true;
      }
  }

  function editarLote(j: Jogador, c: Extract<Comando, { t: 'editar' }>): void {
    if ((modo !== 'criativo' && !confiar) || !constroiAgora(j) || c.lote.length > 20000) {
      recusar(j, c.id, 'editar', c.lote.slice(0, 20000));
      return;
    }
    if (!confiar) {
      const longe = c.lote.some(
        (e) =>
          e.y < 0 || e.y >= 128 || Math.max(Math.abs(e.x - j.tel.x), Math.abs(e.z - j.tel.z)) > 64,
      );
      if (longe) {
        recusar(j, c.id, 'editar', c.lote.slice(0, 500));
        return;
      }
    }
    // spec 039: os móveis entram e saem inteiros (só a âncora vale; cada uma vira o móvel
    // inteiro, se couber), e cada móvel é um grupo que entra inteiro ou volta inteiro
    const grupos = gruposDoLote(c.lote, leitorMoveis);
    // as partes que saíram do lote (e o tapete) foram previstas na tela: voltam
    const noLote = new Set<string>();
    for (const g of grupos) for (const e of g.celulas) noLote.add(`${e.x},${e.y},${e.z}`);
    for (const e of c.lote) if (!noLote.has(`${e.x},${e.y},${e.z}`)) corrigir(j, e.x, e.y, e.z);
    // a lavoura segue a regra de plantar (terra arada embaixo): primeiro o resto do lote
    // (que pode trazer a terra arada), depois as plantas; planta sem terra arada não entra
    // (e a tela é corrigida). Sem isso, milhares de pés no ar faziam o crescer pesar.
    const plantas: { x: number; y: number; z: number; v: number }[] = [];
    // spec 037: o lote não prende amigo nem bicho (quem manda o lote, sim: são as ferramentas
    // do computador e os ganchos dos testes); sem a regra de apoio
    let corpos: Corpo[] | null = null;
    const corposDoLote = (): Corpo[] => {
      if (corpos) return corpos;
      const ocupa: Cel[] = [];
      for (const g of grupos) for (const e of g.celulas) if (blocoOcupa(e.v & 255)) ocupa.push(e);
      const k = caixaDe(ocupa);
      corpos = ocupa.length ? corposPerto(k.x0, k.y0, k.z0, k.x1, k.y1, k.z1, j, true) : [];
      return corpos;
    };
    // spec 016: cada célula segue a regra de quebrar (o que sai) e de colocar (o que entra);
    // a igual não muda nada (nem o dono), a lavoura do mundo só se colhe
    const atual = (x: number, y: number, z: number) =>
      empacotar(mundo.bloco(x, y, z), edicoes.obterMeta(x, y, z));
    // spec 039: o grupo que tira o chão do tapete de quem não se pode mexer volta inteiro (o
    // mesmo aviso "amigo"); o resto do lote segue
    let recusaTapete: RecusaProtecao | null = null;
    const gruposLivres = grupos.filter((g) => {
      const rr = g.celulas.reduce<RecusaProtecao | null>(
        (a, e) => a ?? (blocoApoia(e.v & 255) ? null : recusaChao(j, e.x, e.y, e.z)),
        null,
      );
      if (!rr) return true;
      recusaTapete ??= rr;
      for (const e of g.celulas) corrigir(j, e.x, e.y, e.z);
      return false;
    });
    const r = decidirLote(gruposLivres, regra, j.id, atual, corposDoLote);
    r.primeira ??= recusaTapete;
    for (const e of r.voltam) corrigir(j, e.x, e.y, e.z);
    // spec 039b: a geladeira e o fogão que o lote cobre (a âncora de cada um, antes)
    const cobertos = new Map<string, Cel & { tipo: 'geladeira' | 'fogao' }>();
    for (const e of r.vai) {
      const b0 = mundo.bloco(e.x, e.y, e.z);
      if (b0 !== Bloco.GELADEIRA && b0 !== Bloco.FOGAO) continue;
      const m = movelEm(leitorMoveis, e.x, e.y, e.z);
      if (m)
        cobertos.set(`${m.ancora.x},${m.ancora.y},${m.ancora.z}`, {
          ...m.ancora,
          tipo: b0 === Bloco.GELADEIRA ? 'geladeira' : 'fogao',
        });
    }
    for (const e of r.vai) {
      const b = e.v & 255;
      const meta = (e.v >> 8) & 255;
      if (e.manterDono) {
        // colheita da lavoura do mundo: entra de novo na lista que cresce, do começo
        lavoura.delete(`${e.x},${e.y},${e.z}`);
        editar(e.x, e.y, e.z, b, meta);
      } else if (ehLavoura(b)) plantas.push(e);
      else editar(e.x, e.y, e.z, b, meta, j.id);
    }
    if (r.primeira)
      j.eventos.push({ e: 'recusa', comando: c.id, motivo: 'editar', protecao: r.primeira });
    else if (r.prendia || r.naoCabia)
      j.eventos.push({ e: 'recusa', comando: c.id, motivo: 'editar' });
    for (const e of plantas) {
      if (mundo.bloco(e.x, e.y - 1, e.z) === Bloco.TERRA_ARADA)
        editar(e.x, e.y, e.z, e.v & 255, (e.v >> 8) & 255, j.id);
      else corrigir(j, e.x, e.y, e.z);
    }
    // a que não é mais o móvel inteiro naquela âncora some com o que tinha (o lote é do
    // criativo, onde o catálogo dá de tudo), e o painel de quem estava com ela fecha; a nova
    // que o lote põe na mesma âncora começa vazia
    for (const a of cobertos.values())
      if (!ancoraDoConteiner(a.x, a.y, a.z, a.tipo)) {
        conteineres.remover(a.x, a.y, a.z);
        fecharConteinerEm(a);
      }
  }

  // ------------------------------------------------------------ canteiro (spec 014, T05)

  /** Obras que ganharam bloco neste comando (conferidas no fim dele). */
  const obrasTocadas = new Map<number, { quem: string; c: CelulaPlanejada }>();
  function estadoObra(n: number) {
    let o = obras.get(n);
    if (!o) {
      o = { ajudantes: new Map(), cheias: [], feita: false };
      obras.set(n, o);
    }
    return o;
  }
  function encheuObra(c: CelulaPlanejada, quem: string): void {
    const o = estadoObra(c.canteiro);
    if (!o.ajudantes.has(quem) && o.ajudantes.size < MAX_AJUDANTES_OBRA)
      o.ajudantes.set(quem, apelidoDe(quem) ?? '');
    obrasTocadas.set(c.canteiro, { quem, c });
    almaEvento(quem, 'obra:bloco');
  }

  /** As obras tocadas: o progresso para todos, ou a obra feita. */
  function conferirObras(): void {
    if (!cidade || obrasTocadas.size === 0) return;
    for (const [n, { quem, c }] of obrasTocadas) {
      const celulas = celulasPlanejadas(cidade, n);
      const o = estadoObra(n);
      const cheia = (q: CelulaPlanejada) => mesmoBlocoDaObra(mundo.bloco(q.x, q.y, q.z), q.bloco);
      o.cheias = celulas.filter(cheia).map((q) => q.i);
      if (o.cheias.length >= celulas.length) {
        concluirObra(n);
        continue;
      }
      const camada = celulas.every((q) => q.camada !== c.camada || cheia(q));
      // spec 023: a bolinha do cartão de quem tem esta obra aberta
      for (const p of jogadores.values()) {
        const e = almaDe(p.id);
        const mv = mundoAlma
          ? progressoObra(e, mundoAlma, n, o.cheias.length, celulas.length)
          : null;
        if (mv) ganharAlma(p.id, { ganho: ganhoVazio(), missoes: [mv], mudouLista: false });
      }
      for (const p of jogadores.values())
        p.eventos.push({
          e: 'obra',
          canteiro: n,
          cheias: o.cheias.length,
          total: celulas.length,
          x: c.x,
          y: c.y,
          z: c.z,
          meu: p.id === quem,
          ...(camada ? { camada: true } : {}),
        });
    }
    obrasTocadas.clear();
  }

  /**
   * A obra terminou: vira parte da cidade (a geração passa a pintá-la, as edições das células
   * dela saem), o próximo canteiro abre, todos perto festejam e cada ajudante ganha a peça.
   */
  function concluirObra(n: number): void {
    if (!cidade) return;
    const o = estadoObra(n);
    if (o.feita) return;
    o.feita = true;
    const antes = canteirosAbertos();
    definirObrasFeitas(feitasDoMundo());
    const abriram = canteirosAbertos().filter((k) => !antes.includes(k));
    for (const k of [n, ...abriram])
      for (const [cx, cz] of chunksDoCanteiro(cidade, k)) mundo.esquecer(cx, cz);
    const celulas = celulasPlanejadas(cidade, n);
    for (const c of celulas) edicoes.remover?.(c.x, c.y, c.z);
    if (celulas[0]) esquecerLuzPerto(celulas[0].x, celulas[0].y, celulas[0].z);
    const todas = feitasDoMundo().length >= NUM_OBRAS;
    const nomes = [...o.ajudantes]
      .slice(0, 4)
      .map(([id, a]) => apelidoDe(id) ?? a)
      .filter((a) => a);
    for (const p of jogadores.values()) {
      const ajudou = o.ajudantes.has(p.id);
      p.eventos.push({
        e: 'obra',
        canteiro: n,
        cheias: celulas.length,
        total: celulas.length,
        feita: true,
        nomes,
        ...(ajudou
          ? { ajudou: true, recompensa: ['capacete-obra', ...(todas ? ['colete-obra'] : [])] }
          : {}),
      });
    }
    // spec 023: a missão da obra (todo ajudante ganha; quem não ajudou passa para a próxima)
    for (const p of jogadores.values()) almaObrasFeitas(p.id);
    // o pedreiro bate palmas e vai para o próximo canteiro aberto
    const ped = pedreiro();
    if (ped) {
      ped.yawAlvo = ped.yaw;
      ped.pausaGesto = 2.4;
      espalharGesto(ped.x, ped.z, { e: 'gesto', gesto: 'aplaudir', criatura: ped.id });
      moverPedreiro(ped, n);
    }
  }

  /** O canteiro onde o pedreiro trabalha: o primeiro aberto (todas feitas: o último). */
  const canteiroDoPedreiro = () => canteirosAbertos()[0] ?? NUM_OBRAS;
  const pedreiro = () =>
    populacao.lista.find((c) => c.morador?.povoado === 'cidade' && c.morador.n === 0);
  /** A entrada do canteiro, por dentro (f = 1) ou pela calçada (f = -1). */
  function entradaDoCanteiro(n: number, f: number): [number, number] | null {
    const l = cidade ? loteDoCanteiro(cidade, n) : undefined;
    if (!l) return null;
    const [ax, az] = noLoteObra(l, 3, f);
    const [bx, bz] = noLoteObra(l, 4, f);
    return [(ax + bx) / 2 + 0.5, (az + bz) / 2 + 0.5];
  }
  /**
   * Spec 014 (T08): o canteiro `n` como lugar da cidade a pé: a frente na calçada, a entrada
   * no tapume e o posto do pedreiro.
   */
  function lugarDoCanteiro(n: number): LugarCidade | null {
    const fora = entradaDoCanteiro(n, -1);
    const dentro = entradaDoCanteiro(n, 1);
    const posto = cidade ? postoDoPedreiro(cidade, n) : null;
    if (!cidade || !fora || !dentro || !posto) return null;
    return { frente: fora, passos: [[dentro[0], cidade.h + 1, dentro[1]], posto] };
  }
  /** Caminho a pé até o canteiro `n`, pelas calçadas (sem o posto: a rotina vai até ele). */
  function caminhoAteCanteiro(
    m: NonNullable<ReturnType<typeof pedreiro>>['morador'],
    de: LugarCidade | null,
    aqui: [number, number],
    n: number,
  ): [number, number][] | null {
    const para = lugarDoCanteiro(n);
    if (!m?.cidade || !para) return null;
    const r = m.cidade.rota(de, aqui, para).map(([x, , z]) => [x, z] as [number, number]);
    r.pop();
    return r;
  }
  /** Do canteiro `de` para o posto do canteiro de agora: sai pela entrada e vai pela calçada. */
  function moverPedreiro(c: NonNullable<ReturnType<typeof pedreiro>>, de: number): void {
    const novo = canteiroDoPedreiro();
    const posto = cidade ? postoDoPedreiro(cidade, novo) : null;
    if (!posto || !c.morador) return;
    c.morador.posto = posto;
    c.morador.caminho =
      novo === de
        ? []
        : (caminhoAteCanteiro(c.morador, lugarDoCanteiro(de), [c.x, c.z], novo) ??
          ([
            entradaDoCanteiro(de, 1),
            entradaDoCanteiro(de, -1),
            entradaDoCanteiro(novo, -1),
            entradaDoCanteiro(novo, 1),
          ].filter((p) => p) as [number, number][]));
  }

  /** Alguém (acordado) a até `r` blocos de (x, z)? */
  const alguemPerto = (x: number, z: number, r: number) =>
    [...jogadores.values()].some(
      (o) => !o.sobrevivencia.estado.morto && Math.hypot(o.tel.x - x, o.tel.z - z) < r,
    );

  /** Os roteiros dos moradores da cidade (casa, loja e praça), um por número. */
  const roteiros = new Map<number, RoteiroCidade | null>();
  const roteiro = (n: number): RoteiroCidade | null => {
    if (!cidade) return null;
    if (!roteiros.has(n)) {
      const mo = cidade.moradores.find((m) => m.n === n);
      roteiros.set(n, mo ? roteiroDoMorador(cidade, mo) : null);
    }
    return roteiros.get(n)!;
  };

  /**
   * Spec 014 (T08): o dia do pedreiro. No horário do canteiro (e sempre que tem criança perto
   * dele ou do canteiro) fica no posto; de manhãzinha passa na loja de construção; à noite vai
   * para casa. Nunca deixa uma criança sozinha na obra: chegou alguém, ele volta.
   */
  function horarioDoPedreiro(c: NonNullable<ReturnType<typeof pedreiro>>): void {
    const m = c.morador;
    if (!m?.cidade || !m.posto) return;
    const n = canteiroDoPedreiro();
    const raio = m.folga ? 20 : 32;
    const perto = alguemPerto(m.posto[0], m.posto[2], raio) || alguemPerto(c.x, c.z, raio / 2);
    const folga: DadosFolga =
      perto || (hora >= 0.3 && hora < 0.74)
        ? undefined
        : hora >= 0.24 && hora < 0.3
          ? 'loja'
          : 'casa';
    if (folga === m.folga) return;
    if (folga && !m.folga) {
      // sai do canteiro pela entrada do tapume
      m.lugar = lugarDoCanteiro(n);
      m.ir = undefined;
      m.caminho = [];
    } else if (!folga) {
      if (m.emCasa) {
        c.x = m.cidade.fora[0];
        c.y = m.cidade.fora[1];
        c.z = m.cidade.fora[2];
        m.emCasa = false;
        m.lugar = m.cidade.casa;
      }
      m.caminho = caminhoAteCanteiro(m, m.lugar ?? null, [c.x, c.z], n) ?? [];
    }
    m.folga = folga;
    m.rumo = undefined;
    m.trilha = undefined;
    m.pausa = undefined;
  }

  let relogioCidade = 0;
  /**
   * Spec 014 (T08): os moradores da cidade (os do planejador, menos o pedreiro, que cuida do
   * canteiro) aparecem na porta de casa (ou dentro dela, de noite) quando alguém chega perto,
   * e o cachorro vem morar na casinha da obra 1 quando ela fica pronta.
   */
  function cuidarDaCidade(dt: number): void {
    if (!cidade) return;
    relogioCidade -= dt;
    if (relogioCidade > 0) return;
    relogioCidade = 1;
    const vivos = new Set<number>();
    let cachorro = false;
    for (const c of populacao.lista) {
      if (c.morador?.povoado === 'cidade') vivos.add(c.morador.n);
      if (c.lar === 1) cachorro = true;
    }
    const deNoite = noiteNaHora(hora) > 0.35;
    for (const mo of cidade.moradores) {
      if (mo.n === 0 || vivos.has(mo.n)) continue;
      const r = roteiro(mo.n);
      if (!r || !alguemPerto(r.fora[0], r.fora[2], 64)) continue;
      if (mundo.criaturas.superficie(Math.floor(r.fora[0]), Math.floor(r.fora[2])) === null)
        continue;
      const q = deNoite ? r.dentro : r.fora;
      const c = populacao.adicionar('morador', q[0], q[1], q[2]);
      c.morador = {
        povoado: 'cidade',
        n: mo.n,
        profissao: mo.profissao,
        fora: r.fora,
        dentro: r.dentro,
        oficina: r.loja.passos[r.loja.passos.length - 1],
        praca: r.pracas[0].passos[r.pracas[0].passos.length - 1],
        rotaCasa: [],
        rotaOficina: [],
        centro: r.centro,
        cidade: r,
        lugar: r.casa,
        emCasa: deNoite,
        rumoDia: mo.n % 2 === 0 ? 'praca' : 'loja',
      };
    }
    // o cachorro da casinha: mora no quintal do canteiro 1 (a obra feita)
    if (!cachorro && obras.get(1)?.feita) {
      const l = loteDoCanteiro(cidade, 1);
      if (!l) return;
      const [x, z] = noLoteObra(l, 3, 4);
      if (!alguemPerto(x, z, 48) || mundo.criaturas.superficie(x, z) === null) return;
      const c = populacao.adicionar('cervo', x + 0.5, cidade.h + 1, z + 0.5);
      c.lar = 1;
      const [ax, az] = noLoteObra(l, 1, 1);
      const [bx, bz] = noLoteObra(l, 6, 7);
      c.cerca = [Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz)];
      // a casa dele é a porta da casinha: passeia ali pertinho, sem ir longe dela
      const [px, pz] = noLoteObra(l, 3, 2);
      c.casa = [px + 0.5, pz + 0.5];
    }
  }

  /** Raio em que o pedreiro vê a criança chegar (acena, vem até ela e dá a colher). */
  const RAIO_PEDREIRO = 8;
  /** Segundos entre duas colheres para o mesmo jogador (quem perdeu ganha outra). */
  const ESPERA_COLHER = 5;
  let relogioPedreiro = 0;
  const temColher = (j: Jogador) =>
    j.inventario.contar(COLHER_PEDREIRO) > 0 || j.transito.some((p) => p?.item === COLHER_PEDREIRO);

  /**
   * O pedreiro da cidade: aparece no posto quando alguém chega perto do canteiro; acena e vem
   * até a criança que chegou e dá a colher a quem não tem (ela entra na barra e fica na mão).
   */
  function cuidarDoPedreiro(dt: number): void {
    if (!cidade) return;
    relogioPedreiro -= dt;
    if (relogioPedreiro > 0) return;
    relogioPedreiro = 0.25;
    const posto = postoDoPedreiro(cidade, canteiroDoPedreiro());
    if (!posto) return;
    let c = pedreiro();
    if (!c) {
      const alguem = [...jogadores.values()].some(
        (o) => Math.hypot(o.tel.x - posto[0], o.tel.z - posto[2]) < 60,
      );
      if (
        !alguem ||
        mundo.criaturas.superficie(Math.floor(posto[0]), Math.floor(posto[2])) === null
      )
        return;
      c = populacao.adicionar('morador', posto[0], posto[1], posto[2]);
      // spec 014 (T08): o pedreiro também mora num apartamento e passa na loja de construção
      const r = roteiro(0);
      c.morador = {
        povoado: 'cidade',
        n: 0,
        profissao: 'construtor',
        fora: r?.fora ?? posto,
        dentro: r?.dentro ?? posto,
        oficina: r ? r.loja.passos[r.loja.passos.length - 1] : posto,
        praca: posto,
        rotaCasa: [],
        rotaOficina: [],
        centro: r?.centro ?? [posto[0] + 1000, posto[2]],
        posto,
        ...(r ? { cidade: r, lugar: lugarDoCanteiro(canteiroDoPedreiro()) } : {}),
      };
    }
    horarioDoPedreiro(c);
    for (const j of jogadores.values()) {
      if (j.sobrevivencia.estado.morto) continue;
      const d = Math.hypot(j.tel.x - c.x, j.tel.z - c.z);
      if (d > RAIO_PEDREIRO || Math.abs(j.tel.y - c.y) > 4) continue;
      if (!j.pedreiroViu) {
        j.pedreiroViu = true;
        c.yawAlvo = Math.atan2(j.tel.x - c.x, j.tel.z - c.z);
        espalharGesto(c.x, c.z, { e: 'gesto', gesto: 'acenar', criatura: c.id, voz: true });
        if (c.morador && d > 2.5) c.morador.ir = { x: j.tel.x, z: j.tel.z, t: 3 };
      }
      if (!j.constroi || temColher(j) || (n - j.passoColher) * PASSO < ESPERA_COLHER) continue;
      j.passoColher = n;
      const resto = j.inventario.adicionar(COLHER_PEDREIRO, 1);
      if (resto > 0) {
        mundoItens.soltar(COLHER_PEDREIRO, resto, j.tel.x, j.tel.y + 0.5, j.tel.z, rngCriacao);
        continue;
      }
      const slot = j.inventario.slots.findIndex((q) => q?.item === COLHER_PEDREIRO);
      if (slot >= 0) j.eventos.push({ e: 'colher', slot });
    }
  }

  function alternarPorta(x: number, y: number, z: number): void {
    const b = mundo.bloco(x, y, z);
    const novo = alternado(b);
    editar(x, y, z, novo, edicoes.obterMeta(x, y, z));
    // a porteira tem um bloco só; a porta leva a outra metade junto
    if (!ehPorta(b)) return;
    for (const dy of [-1, 1]) {
      const v = mundo.bloco(x, y + dy, z);
      if (v === Bloco.PORTA || v === Bloco.PORTA_ABERTA)
        editar(x, y + dy, z, novo, edicoes.obterMeta(x, y + dy, z));
    }
  }

  /**
   * Spec 039 (T03): onde a criança nasce, ao lado da cama: a célula livre mais perto (dois de
   * altura livres e chão sólido embaixo), primeiro dos lados da cabeceira, depois dos lados do
   * pé, depois depois do pé e, por último, atrás da cabeceira. null se a cama está cercada.
   */
  function ladoDaCama(celulas: readonly Cel[], d: number): { x: number; z: number } | null {
    const naCama = (x: number, z: number) => celulas.some((c) => c.x === x && c.z === z);
    const livre = (x: number, y: number, z: number) =>
      !blocoOcupa(mundo.bloco(x, y, z)) &&
      !blocoOcupa(mundo.bloco(x, y + 1, z)) &&
      !obterBloco(mundo.bloco(x, y, z))?.liquido &&
      blocoApoia(mundo.bloco(x, y - 1, z));
    const ultima = celulas[celulas.length - 1];
    const tentativas: [Cel, number][] = [];
    for (const c of celulas) tentativas.push([c, d + 1], [c, d + 3]);
    tentativas.push([ultima, d], [celulas[0], d + 2]);
    for (const [c, dir] of tentativas) {
      const [dx, dz] = vetorDoMovel(dir);
      const x = c.x + dx;
      const z = c.z + dz;
      if (!naCama(x, z) && livre(x, c.y, z)) return { x: x + 0.5, z: z + 0.5 };
    }
    return null;
  }

  /**
   * Spec 037: fechar a porta ou a porteira aberta em (x, y, z) prenderia um corpo (a criança,
   * um amigo, um bicho)? As duas metades da porta contam.
   */
  function fechariaEmCima(j: Jogador, x: number, y: number, z: number): boolean {
    const b = mundo.bloco(x, y, z);
    if (!blocoOcupa(alternado(b))) return false;
    const celulas = [{ x, y, z }];
    if (ehPorta(b))
      for (const dy of [-1, 1])
        if (mundo.bloco(x, y + dy, z) === Bloco.PORTA_ABERTA) celulas.push({ x, y: y + dy, z });
    const corpos = corposPerto(x, y - 1, z, x, y + 1, z, j);
    return corpos.some((k) => celulas.some((c) => corpoNaCelula(c, k)));
  }

  let aberturas = 0;
  function usar(j: Jogador, c: Extract<Comando, { t: 'usar' }>): void {
    const { x, y, z } = c;
    if (!perto(j, x, y, z, ALCANCE_REGRAS) || j.sobrevivencia.estado.morto) {
      // a porta foi prevista na tela: volta as duas metades
      if (c.id !== undefined) recusar(j, c.id, 'usar', [c, { x, y: y - 1, z }, { x, y: y + 1, z }]);
      return;
    }
    const abertura = c.id ?? 1_000_000 + ++aberturas;
    const b = mundo.bloco(x, y, z);
    if (abreEFecha(b) && fechariaEmCima(j, x, y, z)) {
      // spec 037: fechar a porta (ou a porteira) em cima de alguém o prenderia: fica aberta
      if (c.id !== undefined) recusar(j, c.id, 'usar', [c, { x, y: y - 1, z }, { x, y: y + 1, z }]);
      else j.eventos.push({ e: 'recusa', comando: 0, motivo: 'usar' });
    } else if (abreEFecha(b)) {
      alternarPorta(x, y, z);
      for (const o of jogadores.values()) o.eventos.push({ e: 'porta', x, y, z });
    } else if (acesoOuApagado(b) !== null) {
      // spec 039: o abajur e o criado-mudo acendem e apagam inteiros (o toque na cúpula vai
      // para a âncora); as células trocam de id juntas, com o dono e a parte de cada uma. A
      // peça solta não acende
      const m = movelEm(leitorMoveis, x, y, z);
      const novo = acesoOuApagado(b)!;
      if (m) for (const q of m.celulas) editar(q.x, q.y, q.z, novo, metaDoMovel(m.d, q.parte));
    } else if (ehConteiner(b) && !j.constroi) {
      // quem só passeia não mexe nos baús, fornalhas, geladeiras e fogões dos outros
      j.eventos.push({ e: 'recusa', comando: c.id ?? 0, motivo: 'visitante' });
    } else if (ehConteiner(b) && recusaConteiner(regra, j.id, x, y, z)) {
      // spec 016: o baú e a fornalha que alguém pôs abrem só para ele e para o dono do mundo
      // (spec 039b: a geladeira e o fogão também)
      j.eventos.push({
        e: 'recusa',
        comando: c.id ?? 0,
        motivo: 'usar',
        protecao: recusaConteiner(regra, j.id, x, y, z)!,
      });
    } else if (b === Bloco.GELADEIRA || b === Bloco.FOGAO) {
      // spec 039b: o contêiner do móvel mora na âncora (o toque em qualquer parte abre o mesmo);
      // a peça solta não abre nada
      const m = movelEm(leitorMoveis, x, y, z);
      if (!m) return;
      const { x: ax, y: ay, z: az } = m.ancora;
      if (b === Bloco.GELADEIRA) {
        conteineres.geladeira(ax, ay, az);
        j.conteiner = { tipo: 'geladeira', abertura, x: ax, y: ay, z: az };
      } else {
        conteineres.fogao(ax, ay, az);
        j.conteiner = { tipo: 'fogao', abertura, x: ax, y: ay, z: az };
      }
      j.conteinerSujo = true;
    } else if (b === Bloco.BAU) {
      // baú sem edição no lugar foi gerado pelo mundo (ruína): vem com tesouro
      conteineres.bau(x, y, z, edicoes.obter(x, y, z) === undefined);
      j.conteiner = { tipo: 'bau', abertura, x, y, z };
      j.conteinerSujo = true;
    } else if (b === Bloco.FORNALHA || b === Bloco.FORNALHA_ACESA) {
      conteineres.fornalha(x, y, z);
      j.conteiner = { tipo: 'fornalha', abertura, x, y, z };
      j.conteinerSujo = true;
    } else if (b === Bloco.CAMA) {
      // spec 039: a cama inteira (de qualquer parte); a peça solta não é cama
      const cama = movelEm(leitorMoveis, x, y, z);
      if (!cama) return;
      // tocar de novo na cama em que está deitado: levanta
      if (noMesmoMovel(j, cama.ancora)) {
        levantar(j);
        return;
      }
      // nasce ao lado da cama, na célula livre mais perto (nunca em cima da cabeceira)
      j.spawn = ladoDaCama(cama.celulas, cama.d) ?? { x: x + 0.5, z: z + 0.5 };
      // spec 039 (T04): deita (a cama tem um lugar só: a de um amigo deitado não serve)
      if (!sentarNoMovel(j, cama, c)) return;
      if (noiteNaHora(hora) < 0.4) {
        j.eventos.push({ e: 'sono', dormiu: false });
        return;
      }
      depoisDeDeitar(j);
    } else if (ehDeSentar(b)) {
      // spec 039 (T04): o sofá e a cadeira; tocar de novo no mesmo móvel levanta
      const m = movelEm(leitorMoveis, x, y, z);
      if (!m) return;
      const deitaNoSofa = m.bloco === Bloco.SOFA && noiteNaHora(hora) >= 0.4;
      // à noite, quem já está sentado no sofá e toca nele deita (se o outro lugar está livre)
      if (noMesmoMovel(j, m.ancora) && !(deitaNoSofa && !j.sentado!.deitado)) levantar(j);
      // decisão do dono (27 nov): à noite, o sofá deita (inteiro, encolhidinha) e conta para o
      // dormir; o lugar de nascer continua sendo só o da cama
      else if (deitaNoSofa) {
        if (deitarNoSofa(j, m)) depoisDeDeitar(j);
      } else sentarNoMovel(j, m, c);
    } else if (b === Bloco.MESA) {
      // spec 039b: a comida posta na mesa alimenta os sentados em volta (até 4)
      const m = movelEm(leitorMoveis, x, y, z);
      if (m) porNaMesa(j, m, c);
    } else if (b === Bloco.TV || b === Bloco.SOM) {
      // spec 039b: a TV passa os desenhos (o quinto toque desliga) e o som toca a musiquinha
      const m = movelEm(leitorMoveis, x, y, z);
      if (m) tocarLigado(m);
    }
  }

  // ------------------------------------------------------------ a mesa (spec 039b, T01b)

  /**
   * Quem está sentado em volta da mesa, ou em pé ao lado dela, com comida na mão, põe o prato:
   * os sentados em volta comem juntos (até 4), cada um uma refeição inteira, como no `comer`.
   * Sem ninguém para comer, nada sai da mochila e a criança ouve o "não". Vale para o visitante
   * e no criativo; não dá moedinha nem missão além do que comer já dá.
   */
  function porNaMesa(j: Jogador, mesa: MovelAchado, c: Extract<Comando, { t: 'usar' }>): void {
    const slot = c.slot ?? j.tel.slot;
    const p = j.inventario.obter(slot);
    const comida = p ? obterItem(p.item)?.comida : undefined;
    const nao = (): void => {
      j.eventos.push({ e: 'recusa', comando: c.id ?? 0, motivo: 'mesa' });
    };
    if (!p || !comida) return nao();
    const lugares = lugaresDaMesa(leitorMoveis, mesa);
    const naCadeira = (o: Jogador) => {
      const s = o.sentado;
      return !!s && s.chegou && !s.deitado ? { x: s.x, y: s.y, z: s.z } : null;
    };
    const meu = naCadeira(j);
    const emVolta = !!meu && lugares.some((l) => l.x === meu.x && l.y === meu.y && l.z === meu.z);
    // sentado longe (ou deitado) não alcança; em pé, só ao lado da mesa
    if (!emVolta && (j.sentado || !aoLadoDaMesa(mesa, j.tel.x, j.tel.y, j.tel.z))) return nao();
    const t = n * PASSO;
    const sentados: { id: string; lugar: Cel; o: Jogador }[] = [];
    for (const o of jogadores.values()) {
      const lugar = naCadeira(o);
      // quem já está comendo termina a sua refeição e fica fora da conta
      if (!lugar || o.sobrevivencia.estado.morto || (o.comendo && t < o.comendo.ate)) continue;
      sentados.push({ id: o.id, lugar, o });
    }
    const comem = quemComeNaMesa(lugares, sentados, j.id);
    if (!comem.length) return nao();
    j.inventario.remover(slot, 1);
    for (const { o } of comem) {
      if (modo === 'sobrevivencia') o.sobrevivencia.comer(comida.fome, comida.saturacao);
      o.comendo = { item: p.item, ate: t + DURACAO_REFEICAO };
      o.eventos.push({ e: 'comeu', item: p.item });
      o.acoes[2]++;
    }
    const a = mesa.ancora;
    for (const o of jogadores.values())
      if (Math.hypot(o.tel.x - a.x - 0.5, o.tel.z - a.z - 0.5) <= ALCANCE_LIGADOS)
        o.eventos.push({ e: 'prato', x: a.x, y: a.y, z: a.z, item: p.item, quantos: comem.length });
  }

  // ------------------------------------------- os móveis ligados (spec 039b, T01b)

  /** A TV e o som ligados, pela chave da âncora (não vai salvo: ao abrir, tudo desligado). */
  const ligados = new Map<
    string,
    Ligado & { tipo: 'tv' | 'som'; bloco: number; d: number; ancora: Cel; perto: number }
  >();
  /** Algo ligou, desligou ou trocou: o próximo quadro leva a lista de novo. */
  let ligadosSujo = false;

  function tocarLigado(m: MovelAchado): void {
    const k = chaveDoMovel(m.ancora);
    const tipo = m.bloco === Bloco.TV ? 'tv' : 'som';
    // o que estava ligado nesta âncora com outro móvel (ou virado) conta como desligado
    const antes = ligados.get(k);
    const atual = antes && antes.bloco === m.bloco && antes.d === m.d ? antes : null;
    const t = n * PASSO;
    const novo = tipo === 'tv' ? tocarTv(atual, t) : tocarSom(atual, t);
    if (novo === undefined) return;
    if (novo === null) ligados.delete(k);
    else {
      const e = { ...novo, tipo, bloco: m.bloco, d: m.d, ancora: { ...m.ancora }, perto: t } as const;
      ligados.set(k, e);
    }
    ligadosSujo = true;
  }

  /**
   * Uma vez por segundo: sai o que não é mais o mesmo móvel na âncora (a regra do
   * `cuidarDosAssentos`), a musiquinha que acabou e a TV sem ninguém perto há 3 minutos.
   */
  function cuidarDosLigados(): void {
    const t = n * PASSO;
    for (const [k, e] of ligados) {
      const m = movelEm(leitorMoveis, e.ancora.x, e.ancora.y, e.ancora.z);
      const mesmo =
        !!m &&
        m.bloco === e.bloco &&
        m.d === e.d &&
        m.ancora.x === e.ancora.x &&
        m.ancora.y === e.ancora.y &&
        m.ancora.z === e.ancora.z;
      if (e.tipo === 'tv')
        for (const o of jogadores.values())
          if (Math.hypot(o.tel.x - e.ancora.x - 0.5, o.tel.z - e.ancora.z - 0.5) <= PERTO_DA_TV)
            e.perto = t;
      const acabou = e.tipo === 'som' ? musicaAcabou(e, t) : t - e.perto >= TV_SOZINHA;
      if (!mesmo || acabou) {
        ligados.delete(k);
        ligadosSujo = true;
      }
    }
  }

  /** O que muda a lista sem tirar nem pôr (o fogão que começa ou para; a geladeira aberta). */
  let chaveDosLigados = '';
  /**
   * O fogão cozinhando e a geladeira aberta, só onde a âncora ainda é o móvel inteiro certo (a
   * conta do abrir o mundo): um contêiner sem o móvel não aparece ligado.
   */
  function conteineresLigados(): MovelLigado[] {
    const out: MovelLigado[] = [];
    for (const [k, f] of conteineres.fogoesCozinhando()) {
      const [x, y, z] = k.split(',').map(Number);
      const receita = f.entrada ? noFogao(f.entrada.item) : undefined;
      const progresso = Math.round(f.progresso * 1000) / 1000;
      if (receita && ancoraDoConteiner(x, y, z, 'fogao'))
        out.push({ tipo: 'fogao', x, y, z, receita, progresso });
    }
    const abertas = new Set<string>();
    for (const o of jogadores.values())
      if (o.conteiner?.tipo === 'geladeira') {
        const { x, y, z } = o.conteiner;
        const k = `${x},${y},${z}`;
        if (!abertas.has(k) && ancoraDoConteiner(x, y, z, 'geladeira'))
          out.push({ tipo: 'geladeira', x, y, z });
        abertas.add(k);
      }
    return out;
  }

  function chaveDosLigadosAgora(): string {
    return conteineresLigados()
      .map((e) => `${e.tipo}${e.x},${e.y},${e.z}:${e.tipo === 'fogao' ? e.receita : ''}`)
      .sort()
      .join('|');
  }

  /** Os móveis ligados perto de `j` (as 16 mais perto, até 32 blocos). */
  function ligadosPerto(j: Jogador): MovelLigado[] {
    const todos: MovelLigado[] = conteineresLigados();
    for (const e of ligados.values()) {
      const desde = Math.round(e.desde * 1000) / 1000;
      todos.push({ tipo: e.tipo, ...e.ancora, programa: e.programa, desde });
    }
    const dist = (e: MovelLigado) => Math.hypot(e.x + 0.5 - j.tel.x, e.z + 0.5 - j.tel.z);
    return todos
      .filter((e) => dist(e) <= ALCANCE_LIGADOS)
      .sort((a, b) => dist(a) - dist(b) || a.x - b.x || a.z - b.z || a.y - b.y)
      .slice(0, MAX_LIGADOS);
  }

  /**
   * Deitou de noite: a noite só passa com todos deitados, numa cama ou num sofá (com um jogador
   * só, na hora); quem deitou espera os outros enquanto ficar deitado.
   */
  function depoisDeDeitar(j: Jogador): void {
    const faltam = [...jogadores.values()].filter((o) => !o.sentado?.deitado).length;
    if (faltam > 0) {
      j.eventos.push({ e: 'sonoEspera', faltam });
      return;
    }
    dormirTodos();
  }

  /** A noite passa para todos (cada um dorme, e acorda junto em `acordar`). */
  function dormirTodos(): void {
    for (const o of jogadores.values()) {
      o.sono = ESPERA_SONO;
      o.eventos.push({ e: 'sono', dormiu: true });
    }
  }

  /** Spec 039 (T04): de noite, com todos deitados (e ninguém dormindo ainda), a noite passa. */
  function conferirSono(): void {
    if (jogadores.size === 0 || noiteNaHora(hora) < 0.4) return;
    for (const o of jogadores.values()) if (!o.sentado?.deitado || o.sono !== 0) return;
    dormirTodos();
  }

  // ------------------------------------------------------------ assentos (spec 039, T04)

  /** Os assentos dos móveis ocupados: a chave (a âncora e o número) → quem está ali. */
  const assentos = new Map<string, string>();
  const chaveDoMovel = (a: Cel) => `${a.x},${a.y},${a.z}`;
  const noMesmoMovel = (j: Jogador, a: Cel) =>
    !!j.sentado && j.sentado.chaves[0].startsWith(`${chaveDoMovel(a)}:`);
  const livreParaMim = (j: Jogador, chave: string) => {
    const dono = assentos.get(chave);
    return dono === undefined || dono === j.id;
  };

  /**
   * Senta (ou deita, na cama) no assento livre do móvel: o da parte tocada primeiro (o sofá tem
   * dois). Quem está montado desce antes. Devolve se sentou (todos ocupados: o "não" curtinho).
   */
  function sentarNoMovel(j: Jogador, m: MovelAchado, tocada: Cel): boolean {
    const lugares = assentosDoMovel(m);
    const base = chaveDoMovel(m.ancora);
    const ordem = lugares
      .map((l, i) => ({ l, i }))
      .sort(
        (a, b) =>
          Number(!(a.l.x === tocada.x && a.l.z === tocada.z)) -
          Number(!(b.l.x === tocada.x && b.l.z === tocada.z)),
      );
    const livre = ordem.find(({ i }) => livreParaMim(j, `${base}:${i}`));
    if (!livre) {
      j.eventos.push({ e: 'recusa', comando: 0, motivo: 'sentar' });
      return false;
    }
    ocupar(j, m, [`${base}:${livre.i}`], livre.l);
    return true;
  }

  /**
   * Decisão do dono (27 nov): à noite, o sofá deita a criança, encolhidinha, no sofá inteiro (os
   * dois lugares; o corpo no meio dele). Com alguém sentado nele, o "não" curtinho.
   */
  function deitarNoSofa(j: Jogador, m: MovelAchado): boolean {
    const base = chaveDoMovel(m.ancora);
    const chaves = assentosDoMovel(m).map((_, i) => `${base}:${i}`);
    if (!chaves.every((k) => livreParaMim(j, k))) {
      j.eventos.push({ e: 'recusa', comando: 0, motivo: 'sentar' });
      return false;
    }
    const px = m.celulas.reduce((s, c) => s + c.x + 0.5, 0) / m.celulas.length;
    const pz = m.celulas.reduce((s, c) => s + c.z + 0.5, 0) / m.celulas.length;
    ocupar(j, m, chaves, { ...m.ancora, px, pz, deitado: true });
    return true;
  }

  /**
   * Quem está no brinquedo de andar desce antes de sentar (no móvel ou num passeio). Devolve se
   * estava montada.
   */
  function descerDoMontado(j: Jogador): boolean {
    const montado = j.perfil.aparencia.montado === true;
    if (montado) {
      const { montado: _m, ...resto } = j.perfil.aparencia;
      void _m;
      aplicarAparencia(j, resto);
    }
    // a aparência que ainda espera a janela não monta de novo depois de sentar (o resto dela,
    // uma roupa trocada, continua valendo)
    if (j.aparenciaPendente?.montado === true) {
      const { montado: _p, ...resto } = j.aparenciaPendente;
      void _p;
      j.aparenciaPendente = resto;
    }
    return montado;
  }

  /** Ocupa os assentos (quem está montado desce antes) e conta a quem sentou. */
  function ocupar(
    j: Jogador,
    m: MovelAchado,
    chaves: string[],
    l: { x: number; y: number; z: number; px: number; pz: number; deitado: boolean },
  ): void {
    levantar(j);
    // spec 027 (parte 3): um lugar por vez; sentar no móvel solta o passeio da festa
    baile?.largarPasseio(j.id);
    const montado = descerDoMontado(j);
    for (const k of chaves) assentos.set(k, j.id);
    j.sentado = {
      chaves,
      bloco: m.bloco,
      ancora: { ...m.ancora },
      d: m.d,
      x: l.x,
      y: l.y,
      z: l.z,
      px: l.px,
      pz: l.pz,
      deitado: l.deitado,
      chegou: Math.hypot(j.tel.x - l.px, j.tel.z - l.pz) <= PERTO_DO_ASSENTO,
      desde: n,
    };
    j.eventos.push({
      e: 'sentou',
      ...assentoVisto(j.sentado),
      ...(montado ? { desceu: true as const } : {}),
    });
  }

  /** O assento como a tela desenha (o jogador visto e o evento `sentou`). */
  function assentoVisto(s: SentadoNoMovel): AssentoVisto {
    return {
      movel: s.bloco === Bloco.CAMA ? 'cama' : s.bloco === Bloco.SOFA ? 'sofa' : 'cadeira',
      x: s.x,
      y: s.y,
      z: s.z,
      d: s.d,
      px: s.px,
      pz: s.pz,
      ...(s.deitado ? { deitado: true as const } : {}),
    };
  }

  /** Fica de pé (os assentos ficam livres para outro). */
  function levantar(j: Jogador): void {
    if (!j.sentado) return;
    for (const k of j.sentado.chaves) if (assentos.get(k) === j.id) assentos.delete(k);
    j.sentado = null;
    j.eventos.push({ e: 'levantou' });
  }

  /**
   * A cada passo: quem está sentado levanta se o móvel saiu ou mudou (quebrado, trocado pelo
   * lote), se desmaiou ou se não chegou ao assento a tempo.
   */
  function cuidarDosAssentos(): void {
    for (const j of jogadores.values()) {
      const s = j.sentado;
      if (!s) continue;
      const m = movelEm(leitorMoveis, s.ancora.x, s.ancora.y, s.ancora.z);
      const mesmo =
        !!m &&
        m.bloco === s.bloco &&
        m.d === s.d &&
        m.ancora.x === s.ancora.x &&
        m.ancora.y === s.ancora.y &&
        m.ancora.z === s.ancora.z;
      const tarde = !s.chegou && (n - s.desde) * PASSO > ESPERA_CHEGAR_ASSENTO;
      if (!mesmo || tarde || j.sobrevivencia.estado.morto) levantar(j);
    }
  }

  /** A posição nova do jogador sentado: chegou ao assento, ou se afastou (andou, pulou). */
  function assentoNaTelemetria(j: Jogador, c: Telemetria): void {
    const s = j.sentado;
    if (!s) return;
    const longe = Math.hypot(c.x - s.px, c.z - s.pz) > PERTO_DO_ASSENTO;
    if (c.pulos > 0 || (s.chegou && longe)) levantar(j);
    else if (!longe) s.chegou = true;
  }

  /** A noite passa (uma vez) e quem dormia acorda. */
  function acordar(): void {
    // dormir à noite (antes da meia-noite) já conta como o dia seguinte
    if (hora > 0.5) dia++;
    hora = 0.265;
    horaAnterior = hora;
    for (const o of jogadores.values())
      if (o.sono !== 0) {
        o.sono = 0;
        o.eventos.push({ e: 'acordou' });
      }
  }

  /** Slots que um lugar da transação alcança. */
  function slotsDe(
    j: Jogador,
    onde: MudancaSlot['onde'],
  ): { ler(i: number): Slot; gravar(i: number, p: Slot): void; tamanho: number } | null {
    if (onde === 'inv')
      return {
        ler: (i) => j.inventario.obter(i),
        gravar: (i, p) => j.inventario.definir(i, p),
        tamanho: j.inventario.slots.length,
      };
    if (onde === 'tr')
      return {
        ler: (i) => j.transito[i] ?? null,
        gravar: (i, p) => {
          j.transito[i] = p;
        },
        tamanho: j.transito.length,
      };
    const ct = j.conteiner;
    if (onde === 'bau' && ct?.tipo === 'bau') {
      const s = conteineres.bau(ct.x, ct.y, ct.z, false);
      return {
        ler: (i) => s[i] ?? null,
        gravar: (i, p) => {
          s[i] = p;
        },
        tamanho: TAMANHO_BAU,
      };
    }
    if (onde === 'forn' && ct?.tipo === 'fornalha') {
      const f = conteineres.fornalha(ct.x, ct.y, ct.z);
      const campos = ['entrada', 'combustivel', 'saida'] as const;
      return {
        ler: (i) => f[campos[i]] ?? null,
        gravar: (i, p) => {
          f[campos[i]] = p;
        },
        tamanho: 3,
      };
    }
    // spec 039b: a geladeira (9 lugares) e o fogão (a entrada e a saída), na âncora
    if (onde === 'gel' && ct?.tipo === 'geladeira') {
      const s = conteineres.geladeira(ct.x, ct.y, ct.z);
      return {
        ler: (i) => s[i] ?? null,
        gravar: (i, p) => {
          s[i] = p;
        },
        tamanho: TAMANHO_GELADEIRA,
      };
    }
    if (onde === 'fog' && ct?.tipo === 'fogao') {
      const f = conteineres.fogao(ct.x, ct.y, ct.z);
      const campos = ['entrada', 'saida'] as const;
      return {
        ler: (i) => f[campos[i]] ?? null,
        gravar: (i, p) => {
          f[campos[i]] = p;
        },
        tamanho: 2,
      };
    }
    return null;
  }

  const igual = (a: Slot, b: Slot) =>
    (a === null && b === null) ||
    (!!a && !!b && a.item === b.item && a.qtd === b.qtd && (a.dur ?? -1) === (b.dur ?? -1));

  function transacao(j: Jogador, c: Extract<Comando, { t: 'transacao' }>): void {
    j.ackTransacao = Math.max(j.ackTransacao, c.id);
    // confere tudo antes de mexer: ou a transação inteira vale, ou nada muda
    const alvos = c.mudancas.map((m) => ({ m, s: slotsDe(j, m.onde) }));
    const valida = alvos.every(
      ({ m, s }) =>
        !!s &&
        m.i >= 0 &&
        m.i < s.tamanho &&
        igual(s.ler(m.i), m.antes) &&
        // spec 039b: a geladeira só guarda comida; o fogão só cozinha comida e a saída dele
        // não aceita item posto
        (m.onde !== 'gel' && m.onde !== 'fog'
          ? true
          : mudancaAceita(m.onde, m.i, m.antes, m.depois)),
    );
    // na nuvem a conta dos itens tem que fechar (no criativo o catálogo dá de tudo)
    const contaOk = confiar || modo === 'criativo' || contaFecha(c.mudancas, c.fabricou ?? []);
    const noConteiner = c.mudancas.some((m) => ehLugarDeConteiner(m.onde));
    const ct = j.conteiner;
    const alcanca = !ct || confiar || perto(j, ct.x, ct.y, ct.z, ALCANCE_REGRAS + 2);
    // foi embora com o baú aberto: fecha
    if (noConteiner && !alcanca) j.conteiner = null;
    // spec 016: o baú e a fornalha de outra pessoa não abrem; nem por transação mandada direto
    const donoOk = !ct || !recusaConteiner(regra, j.id, ct.x, ct.y, ct.z, ct.tipo);
    const conteinerOk = !noConteiner || (j.constroi && alcanca && donoOk);
    if (!valida || !contaOk || !conteinerOk) {
      // Tudo volta ao oficial, inclusive o que estava nas mãos (nada duplica nem some).
      j.inventarioSujo = true;
      j.transitoSujo = true;
      j.conteinerSujo = true;
      return;
    }
    for (const { m, s } of alvos) s!.gravar(m.i, m.depois ? { ...m.depois } : null);
    j.inventarioSujo = true;
    almaDaTransacao(j, c);
    if (noConteiner) {
      // outros jogadores com o mesmo contêiner aberto veem a mudança
      for (const o of jogadores.values())
        if (
          o !== j &&
          o.conteiner &&
          j.conteiner &&
          o.conteiner.x === j.conteiner.x &&
          o.conteiner.y === j.conteiner.y &&
          o.conteiner.z === j.conteiner.z
        )
          o.conteinerSujo = true;
    }
  }

  /**
   * Spec 023: o que a transação fez e conta: receitas feitas (na nuvem, só com a conta dos
   * itens fechando, também no criativo) e pipoca tirada da saída da fornalha.
   */
  function almaDaTransacao(j: Jogador, c: Extract<Comando, { t: 'transacao' }>): void {
    // receita de comida (o pão e as outras) ganha como 'cozinhou'; as outras, como 'fabricou'
    if (c.fabricou?.length && (confiar || contaFecha(c.mudancas, c.fabricou)))
      for (const f of c.fabricou) {
        const r = RECEITAS.find((x) => x.id === f.receita);
        const comida = r?.categoria === 'comida' || !!obterItem(r?.resultado.item ?? '')?.comida;
        almaEvento(j.id, `fabricou:${f.receita}`, f.vezes, comida ? 'cozinhou' : 'fabricou');
      }
    for (const m of c.mudancas) {
      // spec 039b: a saída do fogão dá o mesmo XP de cozinheiro (decisão do dono, 27 nov)
      const saida = (m.onde === 'forn' && m.i === 2) || (m.onde === 'fog' && m.i === 1);
      if (!saida) continue;
      // comida que sai da fornalha ou do fogão (pipoca, carne e peixe assados, ovo cozido)
      const item = m.antes?.item ?? m.depois?.item;
      if (!item || !obterItem(item)?.comida) continue;
      const antes = m.antes?.item === item ? m.antes.qtd : 0;
      const depois = m.depois?.item === item ? m.depois.qtd : 0;
      // o fogão: a saída não recebe item (o filtro da transação), então todo o tirado foi
      // cozido ali; sem o desconto do mundo, que passaria o XP de uma criança para outra
      if (m.onde === 'fog') {
        if (antes > depois) almaEvento(j.id, `fundiu:${item}`, antes - depois);
        continue;
      }
      // pôr comida na saída não é cozinhar: a que foi posta não conta ao sair
      const posta = postoNaSaida.get(item) ?? 0;
      if (depois > antes) postoNaSaida.set(item, posta + depois - antes);
      else if (antes > depois) {
        const tirou = antes - depois;
        const descontada = Math.min(tirou, posta);
        postoNaSaida.set(item, posta - descontada);
        if (tirou > descontada) almaEvento(j.id, `fundiu:${item}`, tirou - descontada);
      }
    }
  }

  function criatura(id: number) {
    return populacao.lista.find((c) => c.id === id);
  }

  function tratarCriaturas(
    eventos: EventoCriatura[],
    alvo: Jogador | undefined,
    golpe = false,
  ): void {
    for (const ev of eventos) {
      const c = ev.criatura;
      const atacado = ev.jogador
        ? [...jogadores.values()].find((o) => o.corpo === ev.jogador)
        : alvo;
      if (ev.tipo === 'ataque' && atacado && modo === 'sobrevivencia') {
        atacado.sobrevivencia.dano(ev.dano ?? 2, 'criatura');
        atacado.eventos.push({ e: 'ataque', dano: ev.dano ?? 2 });
      } else if (ev.tipo === 'ataque') {
        // criativo: as criaturas não machucam
      } else if (ev.tipo === 'ferida') {
        eventosGerais.push({ e: 'criaturaFerida', id: c.id, tipo: c.tipo });
      } else if (ev.tipo === 'morte') {
        for (const d of ev.drops ?? [])
          mundoItens.soltar(d.item, d.qtd, c.x, c.y + 0.5, c.z, rngDrops);
        // derrotada é só a que caiu num golpe (o sol que desfaz o espectro não conta no diário)
        eventosGerais.push({ e: 'criaturaMorreu', id: c.id, tipo: c.tipo, drops: golpe });
      } else if (ev.tipo === 'som') {
        eventosGerais.push({ e: 'criaturaSom', id: c.id, tipo: c.tipo });
      } else if (ev.tipo === 'ovo') {
        // a galinha criada botou: o ovo cai do lado dela
        mundoItens.soltar('ovo', 1, c.x, c.y + 0.3, c.z, rngCriacao);
        ovosPostos++;
        eventosGerais.push({ e: 'botouOvo', id: c.id, x: c.x, y: c.y, z: c.z });
      } else if (ev.tipo === 'espantada' && atacado) {
        // a criatura da noite mansa fugiu de quem chegou perto (o diário conta como espantar)
        atacado.eventos.push({ e: 'espantou', id: c.id, tipo: c.tipo });
      }
    }
  }

  function atacar(j: Jogador, c: Extract<Comando, { t: 'atacar' }>): void {
    const cr = criatura(c.criatura);
    if (!cr || Math.hypot(cr.x - j.tel.x, cr.z - j.tel.z) > ALCANCE_CRIATURA) return;
    // morador não apanha
    if (cr.morador) return;
    // spec 016: o bicho criado ou domado do amigo também não (só quem criou e o dono do mundo)
    if ((cr.criado || cr.domada) && !podeLevarBicho(j.id, cr, donoDoMundo)) {
      j.eventos.push(recusaBicho('atacar', cr));
      return;
    }
    const p = j.inventario.obter(c.slot);
    const f = ferramentaDe(p);
    const dano = f ? (f.tipo === 'espada' ? f.dano : Math.max(2, f.dano)) : 1;
    tratarCriaturas(populacao.ferir(cr, dano, j.tel.x, j.tel.z), j, true);
    if (modo === 'sobrevivencia' && f && p?.dur !== undefined) {
      const dur = p.dur - (f.tipo === 'espada' ? 1 : 2);
      j.inventario.definir(c.slot, dur > 0 ? { ...p, dur } : null);
    }
  }

  function domar(j: Jogador, c: Extract<Comando, { t: 'domar' }>): void {
    const cr = criatura(c.criatura);
    const p = j.inventario.obter(c.slot);
    if (!cr || cr.tipo !== 'raposa' || cr.domada || !domaCom(estiloMundo().domar, p?.item)) return;
    if (Math.hypot(cr.x - j.tel.x, cr.z - j.tel.z) > ALCANCE_CRIATURA) return;
    if (modo === 'sobrevivencia') j.inventario.remover(c.slot, 1);
    // spec 016: a raposa é de quem domou (o dono do mundo não entra: sem dono, é dele)
    if (populacao.domar(cr, j.id === donoDoMundo ? undefined : j.id))
      j.eventos.push({ e: 'domou', id: cr.id, tipo: cr.tipo });
  }

  /**
   * Dar comida a um bicho (spec 013): a comida tem que estar mesmo na mão (no inventário do
   * núcleo). O bicho vira criado (gasta 1 na sobrevivência); se já era, ganha carinho e a
   * casa passa a ser onde está, sem gastar nada.
   */
  /** Spec 015: moradores que vão acenar de volta (no passo `passo`). */
  let respostasGesto: { passo: number; criatura: number; gesto: IdGesto; voz: boolean }[] = [];

  /** Manda o gesto a quem está perto de (x, z), menos a quem fez. */
  function espalharGesto(
    x: number,
    z: number,
    ev: Extract<EventoNucleo, { e: 'gesto' }>,
    menos?: Jogador,
  ): void {
    for (const o of jogadores.values())
      if (
        o !== menos &&
        Math.abs(o.tel.x - x) < RAIO_VER_GESTO &&
        Math.abs(o.tel.z - z) < RAIO_VER_GESTO
      )
        o.eventos.push(ev);
  }

  /** A aparência passada a limpo, em texto (as chaves saem sempre na mesma ordem). */
  const chaveAparencia = (a: unknown): string => JSON.stringify(normalizarAparencia(a));
  /** Spec 027 (T32): fora da Noite das Fantasias, a aparência sem a vassoura (a de lá sai igual). */
  function semVassouraForaDoBaile<T extends Record<string, unknown>>(a: T): T {
    if (planoBaile || !('vassoura' in a)) return a;
    const { vassoura: _v, ...resto } = a;
    void _v;
    return resto as T;
  }

  function aplicarAparencia(j: Jogador, a: Record<string, unknown>): void {
    // spec 039 (T04): quem está sentado e monta no brinquedo de andar levanta (nunca os dois)
    if (j.sentado && a.montado === true) levantar(j);
    // spec 027 (revisão de 7 dez): e quem está num passeio da festa desce dele, na saída
    if (a.montado === true) baile?.sairDoPasseio(j.id);
    j.perfil = { ...j.perfil, aparencia: a };
    j.passoAparencia = n;
    perfisSujos = true;
  }

  /**
   * Auditoria 017: o editor manda a aparência a cada toque. A igual à de agora é ignorada (não
   * refaz o boneco de ninguém); fora isso, no máximo uma a cada `INTERVALO_APARENCIA` por
   * jogador. A que chega dentro da janela fica guardada (só a última) e entra quando a janela
   * fecha: o visual final sempre chega.
   */
  function pedirAparencia(j: Jogador, recebida: Record<string, unknown>): void {
    // spec 027 (T32): a vassoura-patinete é só da Noite das Fantasias (nos outros mundos, sai)
    const a = semVassouraForaDoBaile(recebida);
    const chave = chaveAparencia(a);
    if (chave === chaveAparencia(j.perfil.aparencia)) {
      j.aparenciaPendente = null;
      return;
    }
    if ((n - j.passoAparencia) * PASSO < INTERVALO_APARENCIA - 1e-9) {
      j.aparenciaPendente = a;
      return;
    }
    j.aparenciaPendente = null;
    aplicarAparencia(j, a);
  }

  /** A aparência guardada entra quando a janela do jogador fecha. */
  function aparenciasPendentes(): void {
    for (const j of jogadores.values()) {
      const a = j.aparenciaPendente;
      if (!a || (n - j.passoAparencia) * PASSO < INTERVALO_APARENCIA - 1e-9) continue;
      j.aparenciaPendente = null;
      aplicarAparencia(j, a);
    }
  }

  /**
   * Spec 015: um gesto da roda. Um por jogador a cada `INTERVALO_GESTO_NUCLEO` (o resto é
   * descartado sem aviso); desmaiado não gesticula. Os amigos perto veem; o morador perto
   * vira e acena de volta; "chamar" traz a raposa domada e os bichos criados.
   */
  function gesto(j: Jogador, g: IdGesto): void {
    if (j.sobrevivencia.estado.morto) return;
    if ((n - j.passoGesto) * PASSO < INTERVALO_GESTO_NUCLEO - 1e-9) return;
    j.passoGesto = n;
    const { x, y, z } = j.tel;
    espalharGesto(x, z, { e: 'gesto', gesto: g, jogador: j.id }, j);
    // spec 027 (T36): no trem, na janela do túnel, o "acenar" é o tchau aos fantasminhas (a n10)
    baile?.gesto(j.id, g);
    if (moradorResponde(g)) {
      const perto: [number, number][] = [];
      for (const c of populacao.lista) {
        if (c.tipo !== 'morador' || c.estado === 'morrendo' || Math.abs(c.y - y) > 4) continue;
        const d = Math.hypot(c.x - x, c.z - z);
        if (d <= RAIO_RESPOSTA_MORADOR) perto.push([d, c.id]);
      }
      perto.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      perto.slice(0, MORADORES_QUE_RESPONDEM).forEach(([, id], i) => {
        const c = criatura(id)!;
        // para, vira para quem acenou e acena depois de um instante
        c.yawAlvo = Math.atan2(x - c.x, z - c.z);
        c.pausaGesto = ATRASO_RESPOSTA + 2.2;
        respostasGesto.push({
          passo: n + Math.round(ATRASO_RESPOSTA / PASSO),
          criatura: id,
          gesto: 'acenar',
          voz: i === 0,
        });
      });
    } else if (g === 'chamar') {
      // spec 016: vêm só os bichos de quem chamou (o dono do mundo chama todos); se só
      // havia bicho dos outros por perto, o aviso diz de quem é
      const r = populacao.chamar(x, y, z, j.id);
      if (r.vem === 0 && r.deOutro) j.eventos.push(recusaBicho('chamar', r.deOutro));
    }
  }

  /** Os moradores que chegou a hora de acenar de volta. */
  function responderGestos(): void {
    if (!respostasGesto.length) return;
    const fica: typeof respostasGesto = [];
    for (const r of respostasGesto) {
      if (r.passo > n) {
        fica.push(r);
        continue;
      }
      const c = criatura(r.criatura);
      if (!c || c.estado === 'morrendo') continue;
      espalharGesto(c.x, c.z, {
        e: 'gesto',
        gesto: r.gesto,
        criatura: c.id,
        ...(r.voz ? { voz: true } : {}),
      });
    }
    respostasGesto = fica;
  }

  /** O aviso "esse bichinho é da Ana" (spec 016). */
  function recusaBicho(
    motivo: string,
    cr: { dono?: string },
  ): Extract<EventoNucleo, { e: 'recusa' }> {
    const dono = cr.dono ?? donoDoMundo;
    const apelido = dono ? apelidoDe(dono) : undefined;
    return {
      e: 'recusa',
      comando: 0,
      motivo,
      protecao: apelido ? { motivo: 'bicho', dono: apelido } : { motivo: 'bicho' },
    };
  }

  /** Passo em que cada bicho ganhou comida por último (os corações têm intervalo). */
  const ultimaComida = new Map<number, number>();
  function alimentar(j: Jogador, c: Extract<Comando, { t: 'alimentar' }>): void {
    const cr = criatura(c.criatura);
    const p = j.inventario.obter(c.slot);
    if (
      !cr ||
      cr.estado === 'morrendo' ||
      !viraCriado(cr.tipo) ||
      !comeEsse(cr.tipo, p?.item) ||
      j.sobrevivencia.estado.morto ||
      Math.hypot(cr.x - j.tel.x, cr.z - j.tel.z) > ALCANCE_CRIATURA
    )
      return;
    // criar bicho novo é mexer no mundo (como arar e plantar): quem só passeia não cria
    if (!cr.criado && !j.constroi) {
      j.eventos.push({ e: 'recusa', comando: 0, motivo: 'visitante' });
      return;
    }
    // o já criado ganha corações no máximo uma vez por segundo (senão um clique repetido
    // enchia todo mundo de eventos e vozes)
    if (cr.criado) {
      const ultima = ultimaComida.get(cr.id);
      if (ultima !== undefined && (n - ultima) * PASSO < INTERVALO_COMIDA) return;
    }
    // spec 016: o bicho de outra pessoa ganha carinho, mas continua morando onde mora (e o
    // aviso diz de quem é); o novo é de quem deu a comida
    const meu = podeLevarBicho(j.id, cr, donoDoMundo);
    const r = populacao.criar(cr, j.id === donoDoMundo ? undefined : j.id, meu);
    if (r === 'ja' && !meu) j.eventos.push(recusaBicho('alimentar', cr));
    if (r === 'limite') {
      j.eventos.push({ e: 'criacaoRecusada', motivo: 'limite', aviso: AVISO_LIMITE });
      return;
    }
    if (r === 'nao') return;
    ultimaComida.set(cr.id, n);
    // spec 031: o bicho do pasto que comeu sai andando contente (a trilha vai para o outro)
    if (r === 'novo' && bichosDoPasto.has(cr.id)) cr.satisfeito = 7;
    if (ultimaComida.size > 256) ultimaComida.delete(ultimaComida.keys().next().value as number);
    if (r === 'novo' && modo === 'sobrevivencia') j.inventario.remover(c.slot, 1);
    // spec 023: dar comida conta para o amigo dos bichos; o mesmo bicho, só depois de 1 minuto
    // (sem limite por dia, decisão do dono)
    {
      const k = `${j.id}:${cr.id}`;
      const ultima = almaBichos.get(k);
      if (ultima === undefined || (n - ultima) * PASSO >= ESPERA_MESMO_BICHO - 1e-9) {
        almaBichos.delete(k);
        almaBichos.set(k, n);
        if (almaBichos.size > 512) almaBichos.delete(almaBichos.keys().next().value as string);
        almaEvento(j.id, `criou:${cr.tipo}`);
      }
    }
    for (const o of jogadores.values())
      o.eventos.push({
        e: 'alimentou',
        id: cr.id,
        tipo: cr.tipo,
        x: cr.x,
        y: cr.y,
        z: cr.z,
        novo: r === 'novo',
        meu: o === j,
      });
  }

  function trocar(j: Jogador, c: Extract<Comando, { t: 'trocar' }>): void {
    const cr = criatura(c.criatura);
    const t = TROCAS[c.profissao]
      ? trocasDoMundo(c.profissao, estiloMundo()).find((x) => x.id === c.troca)
      : undefined;
    if (!t || !cr?.morador || cr.morador.profissao !== c.profissao) {
      j.eventos.push({ e: 'trocaRecusada', motivo: 'morador' });
      return;
    }
    if (Math.hypot(cr.x - j.tel.x, cr.z - j.tel.z) > ALCANCE_CRIATURA + 3) {
      j.eventos.push({ e: 'trocaRecusada', motivo: 'longe' });
      return;
    }
    const ok = fazerTroca(j.inventario, t, (item, qtd) =>
      mundoItens.soltar(item, qtd, j.tel.x, j.tel.olhos - 1, j.tel.z, rngDrops),
    );
    j.eventos.push(
      ok
        ? { e: 'trocou', profissao: c.profissao, troca: t.id }
        : { e: 'trocaRecusada', motivo: 'faltam' },
    );
    if (ok) almaEvento(j.id, `trocou:${c.profissao}`);
  }

  /**
   * Spec 032: comer vale em todo modo. A refeição come no começo (tira da mochila e, na
   * sobrevivência, sobe a fome; de barriga cheia ela fica no máximo) e a tela faz as três
   * mordidas; outra refeição só depois de `DURACAO_REFEICAO`. No criativo é brincadeira (sem
   * conta), mas a comida acaba como de verdade.
   */
  function comer(j: Jogador, c: Extract<Comando, { t: 'comer' }>): void {
    if (j.sobrevivencia.estado.morto) return;
    const p = j.inventario.obter(c.slot);
    const comida = p ? obterItem(p.item)?.comida : undefined;
    if (!p || !comida) return;
    const t = n * PASSO;
    if (j.comendo && t < j.comendo.ate) return;
    if (modo === 'sobrevivencia') j.sobrevivencia.comer(comida.fome, comida.saturacao);
    j.inventario.remover(c.slot, 1);
    j.comendo = { item: p.item, ate: t + DURACAO_REFEICAO };
    j.eventos.push({ e: 'comeu', item: p.item });
    j.acoes[2]++;
  }

  /**
   * Spec 016: "Voltar para casa" leva o jogador à cama (ou ao ponto de nascer), sem curar e
   * sem mexer no inventário: é a saída de quem ficou cercado. Quem desmaiou usa o renascer;
   * entre duas voltas, ESPERA_VOLTA_CASA segundos (o aviso diz para esperar).
   */
  function voltarCasa(j: Jogador): void {
    if (j.sobrevivencia.estado.morto) return;
    if ((n - j.passoVoltaCasa) * PASSO < ESPERA_VOLTA_CASA - 1e-9) {
      j.eventos.push({ e: 'recusa', comando: 0, motivo: 'voltarCasa' });
      return;
    }
    j.passoVoltaCasa = n;
    irParaCasa(j);
  }

  /**
   * Leva o jogador ao lugar de nascer (renascer, voltar para casa): ele levanta do móvel e, se o
   * lugar cai numa cama (o lugar gravado antes da 039, no meio da cama de uma célula), passa
   * para o lado dela, pela regra do nascer ao lado. O lugar corrigido fica gravado.
   */
  function irParaCasa(j: Jogador): void {
    j.spawn = foraDaCama(j.spawn);
    levantar(j);
    j.saltoPermitido = true;
    j.eventos.push({ e: 'teleporte', x: j.spawn.x, z: j.spawn.z });
  }

  /**
   * Spec 039: o lugar de nascer (só x e z) fora da cama. A tela põe a criança no primeiro vão de
   * dois blocos da coluna, subindo do terreno: se antes dele há uma cama, ela nasceria em cima
   * da cama, então vai para o lado dela.
   */
  function foraDaCama(s: { x: number; z: number }): { x: number; z: number } {
    // spec 027 (revisão de 7 dez): o lugar de nascer dentro do laço do trem ou de um brinquedo da
    // festa (a cama estava no miolo do laço e voltou à mochila na conversão 3) vai para a saída
    const fora = baile?.nascerForaDosPasseios(s.x, s.z);
    if (fora) return fora;
    const x = Math.floor(s.x);
    const z = Math.floor(s.z);
    const livre = (y: number) => !obterBloco(mundo.bloco(x, y, z))?.solido;
    for (let y = alturaTerreno(x, z, semente) + 1; y < ALTURA - 2; y++) {
      if (mundo.bloco(x, y, z) === Bloco.CAMA) {
        const cama = movelEm(leitorMoveis, x, y, z);
        return (cama && ladoDaCama(cama.celulas, cama.d)) || s;
      }
      if (livre(y) && livre(y + 1)) return s;
    }
    return s;
  }

  /** Spec 021: o mundo como o lugar do pulo o vê (blocos, proteção da 016 e donos). */
  const mundoDoPulo: MundoDoPulo = {
    // spec 026: nunca cair dentro de um carro ou banco da Vila Neon (spec 027, T34: nem dentro da
    // cerca do laço do trem, com o amigo sentado nele: cai do lado de fora; revisão de 7 dez: nem
    // dentro das peças da festa, do carrossel, do balanço ou dos arcos)
    bloco: comPecas(
      (x, y, z) => mundo.bloco(x, y, z),
      planoVila
        ? (x, y, z) => celulaTomadaPelaVila(planoVila, x, y, z)
        : planoBaile
          ? (x, y, z) => colunaDoLaco(planoBaile.passeios.trem, x, z) || celulaTomadaPeloBaile(planoBaile, x, y, z)
          : null,
    ),
    protecao: (x, y, z) => protecao.em(x, y, z),
    dono: (x, y, z) => donoNaCelula(edicoes, x, y, z, donoDoMundo),
  };

  /**
   * Spec 021: "pular para perto" do amigo. Não pede licença; o que protege é a regra da 016
   * (nunca cair dentro do que o mundo ou outra pessoa construiu). Não leva itens nem cura;
   * na sobrevivência não vale para quem está caído nem em combate (dano há menos de
   * COMBATE_PULO s); entre dois, ESPERA_PULO s. Sem lugar seguro: recusa, e a carinha
   * balança "não" no cliente.
   */
  function pularPerto(j: Jogador, alvo: string): void {
    const recusa = () => j.eventos.push({ e: 'recusa', comando: 0, motivo: 'pularPerto' });
    const o = jogadores.get(alvo);
    if (!o || o === j || j.sobrevivencia.estado.morto || o.sobrevivencia.estado.morto)
      return void recusa();
    if ((n - j.passoPulo) * PASSO < ESPERA_PULO - 1e-9) return void recusa();
    if (modo === 'sobrevivencia' && (n - j.passoDano) * PASSO < COMBATE_PULO - 1e-9)
      return void recusa();
    const l = lugarDoPulo(mundoDoPulo, j.id, j.tel, o.tel);
    if (!l) return void recusa();
    j.passoPulo = n;
    levantar(j);
    j.saltoPermitido = true;
    j.destinoSalto = { x: l[0], z: l[2], ate: n + Math.round(3 / PASSO) };
    j.eventos.push({ e: 'teleporte', x: l[0], z: l[2], y: l[1], pulo: alvo });
  }

  /** Spec 021: "vem cá!" para todos da sala (não só os 48 blocos do gesto). */
  function chamarAmigos(j: Jogador): void {
    if (j.sobrevivencia.estado.morto) return;
    if ((n - j.passoChamar) * PASSO < ESPERA_CHAMAR - 1e-9) return;
    j.passoChamar = n;
    for (const o of jogadores.values()) if (o !== j) o.eventos.push({ e: 'chamado', de: j.id });
  }

  /** Mais rápido que isto é teletransporte (blocos por segundo, com folga). */
  const VEL_MAX = modo === 'criativo' ? 40 : 14;
  function telemetria(j: Jogador, c: Telemetria): void {
    const { quedas, pulos, golpes } = c;
    // spec 021: o pulo para perto vale por uns segundos (o cliente mostra o puf antes de ir)
    const destino = j.destinoSalto && n <= j.destinoSalto.ate ? j.destinoSalto : null;
    // spec 027 (parte 3): sentada num passeio, o lugar é do núcleo; a posição do lugar dela vale
    // mesmo longe da última (a aba voltou do segundo plano, a rede soluçou: o trem andou sem ela
    // mandar nada). Quem se afasta do lugar passa pelas regras de sempre, e o passo a desce.
    const noPasseio = !!baile &&Number.isFinite(c.x + c.y + c.z) && baile.noLugarDoPasseio(j.id, c.x, c.y, c.z);
    const chegouNoDestino = !!destino && Math.hypot(c.x - destino.x, c.z - destino.z) <= 8;
    // revisão de 7 dez: logo depois de ir para a estação, a posição velha de dentro do laço (ainda
    // a caminho) não vale; a da estação vale pelo destino do salto (abaixo, em `estacao`)
    if (baile && Number.isFinite(c.x + c.y + c.z) && baile.posicaoVelhaNoLaco(j.id, c.x, c.y, c.z)) return;
    // depois de entrar ou renascer, a primeira posição ainda tem que ser perto de onde
    // o núcleo sabe que o jogador está (ou do ponto de renascer)
    if (!confiar && !depuracao && j.saltoPermitido && !noPasseio) {
      const pertoDe = (x: number, z: number) => Math.hypot(c.x - x, c.z - z) <= 80;
      if (!pertoDe(j.tel.x, j.tel.z) && !pertoDe(j.spawn.x, j.spawn.z) && !chegouNoDestino) {
        j.eventos.push({ e: 'teleporte', x: j.tel.x, z: j.tel.z, y: j.tel.y });
        return;
      }
    }
    // na nuvem a posição tem que ser possível: andar, correr, voar e cair, não saltar
    if (!confiar && !depuracao && !j.saltoPermitido && !chegouNoDestino && !noPasseio) {
      // ficar calado não dá direito a saltar mais longe depois
      const dt = Math.min((n - j.passoTelemetria) * PASSO, 1) + 0.3;
      const horiz = Math.hypot(c.x - j.tel.x, c.z - j.tel.z);
      const sobe = c.y - j.tel.y;
      if (
        !Number.isFinite(c.x + c.y + c.z) ||
        horiz > VEL_MAX * dt + 2 ||
        sobe > VEL_MAX * dt + 2
      ) {
        j.eventos.push({ e: 'teleporte', x: j.tel.x, z: j.tel.z, y: j.tel.y });
        return;
      }
    }
    j.saltoPermitido = false;
    if (chegouNoDestino || (j.destinoSalto && n > j.destinoSalto.ate)) j.destinoSalto = null;
    j.passoTelemetria = n;
    j.tel = { ...c, quedas: [], pulos: 0, golpes: 0 };
    // spec 039 (T04): andar, pular ou voar levanta do móvel
    assentoNaTelemetria(j, c);
    // spec 027 (T34): quem pisa no laço do trem sem estar nele (pulou de cima de um bloco, pousou
    // voando) volta à estação: ninguém fica preso dentro da cerca
    const estacao =
      baile && c.noChao && !c.voando && !j.sobrevivencia.estado.morto ? baile.tirarDoLaco(j.id, c.x, c.y, c.z) : null;
    if (estacao) {
      const [x, y, z] = estacao;
      j.tel = { ...j.tel, x, y, z };
      // (revisão de 7 dez: como o pulo para perto, só a estação vale por uns segundos; a folga de
      // 80 blocos do salto não abre)
      j.saltoPermitido = false;
      j.destinoSalto = { x, z, ate: n + Math.round(3 / PASSO) };
      j.eventos.push({ e: 'teleporte', x, z, y });
    }
    if (golpes > 0) j.acoes[0] += Math.min(golpes, 20);
    for (let i = 0; i < golpes; i++) j.sobrevivencia.acao();
    if (modo !== 'sobrevivencia' || j.sobrevivencia.estado.morto) return;
    // spec 027 (parte 2): o passeio da torre (a subida e o escorregador) nunca machuca
    // (parte 3: nem o dos passeios, nem o pulinho de descer deles)
    if (!baile?.naTorre(j.id) && !baile?.noPasseio(j.id))
      for (const q of quedas) if (q > 0) j.sobrevivencia.queda(q);
    for (let i = 0; i < pulos; i++) j.sobrevivencia.pulo(c.correndo);
  }

  function depurar(j: Jogador, d: Depuracao): void {
    switch (d.f) {
      case 'invocar': {
        const c = populacao.adicionar(d.tipo, d.x, d.y, d.z);
        if (d.domada && c.tipo === 'raposa') c.domada = true;
        // spec 016: o bicho criado pelo atalho é de quem chamou o atalho (como dar comida)
        if (d.criado) populacao.criar(c, j.id === donoDoMundo ? undefined : j.id);
        if (d.domada && c.tipo === 'raposa' && j.id !== donoDoMundo) c.dono = j.id;
        break;
      }
      case 'clima':
        clima.definir(d.tipo);
        break;
      case 'dia':
        dia = Math.max(0, Math.floor(d.dia));
        break;
      case 'hora':
        hora = normalizarHora(d.hora);
        break;
      case 'pausarDia':
        pausado = d.pausar;
        break;
      case 'soltarItem':
        mundoItens.soltar(d.item, d.qtd, d.x, d.y, d.z, rngDrops, d.dur);
        break;
      case 'spawn':
        j.spawn = { x: d.x, z: d.z };
        break;
      case 'dano':
        j.sobrevivencia.dano(d.qtd, d.causa, true);
        break;
      case 'crescer':
        // testes e capturas: a lavoura avança como se tantos segundos tivessem passado
        crescer(Math.min(Math.max(0, Number(d.segundos) || 0), 3600));
        break;
      case 'kit':
        preencherKit(j.inventario, [...SLOTS.map((s) => s.bloco), ...KIT_EXTRA]);
        j.inventarioSujo = true;
        break;
      case 'pularShow':
        vila?.pularShow(Number(d.s) || 0);
        break;
      case 'relogioCansa':
        relogioCansa = d.ligado !== false;
        break;
    }
  }

  /** Tira do que o jogador tem (primeiro das mãos, depois da mochila); devolve quanto tirou. */
  function retirar(
    j: Jogador,
    item: string,
    qtd: number,
    /** Slot da mochila de onde tirar primeiro (Q tira do que está na mão). */
    preferir?: number,
  ): { item: string; qtd: number; dur?: number }[] {
    let falta = Math.max(0, Math.floor(qtd));
    const tirados: { item: string; qtd: number; dur?: number }[] = [];
    const de = (ler: (i: number) => Slot, gravar: (i: number, p: Slot) => void, n: number) => {
      for (let i = 0; i < n && falta > 0; i++) {
        const p = ler(i);
        if (!p || p.item !== item) continue;
        const t = Math.min(falta, p.qtd);
        gravar(i, p.qtd - t > 0 ? { ...p, qtd: p.qtd - t } : null);
        tirados.push({ item, qtd: t, dur: p.dur });
        falta -= t;
      }
    };
    if (preferir !== undefined && j.inventario.obter(preferir)?.item === item)
      de(
        (i) => (i === 0 ? j.inventario.obter(preferir) : null),
        (_i, p) => j.inventario.definir(preferir, p),
        1,
      );
    de(
      (i) => j.transito[i] ?? null,
      (i, p) => {
        j.transito[i] = p;
      },
      j.transito.length,
    );
    de(
      (i) => j.inventario.obter(i),
      (i, p) => j.inventario.definir(i, p),
      j.inventario.slots.length,
    );
    j.transitoSujo = true;
    j.inventarioSujo = true;
    return tirados;
  }

  /** Onde e com que velocidade sai um item jogado para a frente (yaw: para onde o boneco olha). */
  function arremesso(j: Jogador, yaw: number) {
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    return {
      de: j.id,
      x: j.tel.x + fx * 0.35,
      y: j.tel.olhos - 0.45,
      z: j.tel.z + fz * 0.35,
      vx: fx * VELOCIDADE_ARREMESSO,
      vy: 2.6,
      vz: fz * VELOCIDADE_ARREMESSO,
    };
  }

  function comando(id: string, bruto: Comando): void {
    const j = jogadores.get(id);
    if (!j) return;
    // na nuvem, mensagem fora do formato (números absurdos, tamanhos enormes) não entra
    const c = confiar ? bruto : sanear(bruto);
    if (!c) return;
    if ('id' in c && typeof c.id === 'number') j.ack = Math.max(j.ack, c.id);
    switch (c.t) {
      case 'jogador':
        telemetria(j, c);
        break;
      case 'quebrar':
        quebrar(j, c);
        break;
      case 'colocar':
        colocar(j, c);
        break;
      case 'arar':
        arar(j, c);
        break;
      case 'editar':
        editarLote(j, c);
        break;
      case 'usar':
        usar(j, c);
        break;
      case 'fecharConteiner':
        j.conteiner = null;
        j.conteinerSujo = true;
        break;
      case 'transacao':
        transacao(j, c);
        break;
      case 'soltar': {
        // jogado de propósito (dar a um amigo): sai na frente do boneco, para onde ele olha,
        // e quem jogou só pega de volta depois de um tempinho
        const arr = c.jogar ? arremesso(j, c.jogar.yaw) : undefined;
        for (const p of c.itens) {
          if (confiar) {
            if (arr) mundoItens.soltar(p.item, p.qtd, arr.x, arr.y, arr.z, rngDrops, p.dur, arr);
            else mundoItens.soltar(p.item, p.qtd, c.x, c.y, c.z, rngDrops, p.dur);
            continue;
          }
          // na nuvem só sai o que o jogador tem, com a durabilidade que tem
          for (const t of retirar(j, p.item, p.qtd, c.jogar?.slot))
            if (arr) mundoItens.soltar(t.item, t.qtd, arr.x, arr.y, arr.z, rngDrops, t.dur, arr);
            else
              mundoItens.soltar(
                t.item,
                t.qtd,
                j.tel.x,
                j.tel.olhos - 0.4,
                j.tel.z,
                rngDrops,
                t.dur,
              );
        }
        break;
      }
      case 'atacar':
        atacar(j, c);
        break;
      case 'domar':
        domar(j, c);
        break;
      case 'alimentar':
        alimentar(j, c);
        break;
      case 'falar': {
        const cr = criatura(c.criatura);
        if (cr?.morador) cr.yawAlvo = Math.atan2(j.tel.x - cr.x, j.tel.z - cr.z);
        // spec 026: o vocalista dá o pôster da banda (uma vez por mundo a cada criança)
        if (cr && vila) vila.falou(j.id, cr);
        // spec 027: os moradores da festa (o abraço do Bento)
        if (cr && baile) baile.falou(j.id, cr);
        break;
      }
      case 'trocar':
        trocar(j, c);
        break;
      case 'comer':
        comer(j, c);
        break;
      case 'renascer':
        // na nuvem só quem desmaiou renasce (senão seria cura e teletransporte de graça)
        if (!confiar && !j.sobrevivencia.estado.morto) break;
        j.sobrevivencia.renascer();
        irParaCasa(j);
        break;
      case 'voltarCasa':
        voltarCasa(j);
        break;
      case 'pularPerto':
        pularPerto(j, c.alvo);
        break;
      case 'chamarAmigos':
        chamarAmigos(j);
        break;
      case 'conferir':
        for (const q of c.celulas.slice(0, 500)) corrigir(j, q.x, q.y, q.z);
        break;
      case 'depurar':
        if (depuracao) depurar(j, c.d);
        break;
      case 'gesto':
        gesto(j, c.gesto);
        break;
      case 'aparencia':
        pedirAparencia(j, c.aparencia);
        break;
      case 'comprarBanca':
        comprarBanca(j, c);
        break;
      case 'almaFixar': {
        // spec 023: a missão do cartão do HUD (só uma aberta; null volta à primeira)
        const e = almaDe(j.id);
        if (e && mundoAlma && fixar(e, mundoAlma, c.missao)) pedirQuadroAlma(j.id);
        // spec 031: escolheu (ou escolheu de novo) uma missão do canto: o que é dela volta
        prepararCanto(j, c.missao);
        // spec 026: a missão da Vila Neon escolhida de novo: o que é dela volta ao lugar
        if (e && mundoAlma && missaoAberta(j.id, c.missao ?? '')) vila?.preparar(c.missao, j.id);
        // spec 027 (T18): a missão da festa escolhida de novo (as lanternas, a sacola)
        if (e && mundoAlma && missaoAberta(j.id, c.missao ?? '')) baile?.preparar(j.id, c.missao);
        break;
      }
      case 'vila': {
        // spec 026: a caixa do palco (brinquedo fora do show; o módulo confere o lugar e o limite)
        // e, no parque (parte 2), sentar no brinquedo, sair, o empurrão da roda e o controle do
        // carrinho do bate-bate
        if (c.a === 'caixa') vila?.comando(j.id, { a: 'caixa', i: c.i });
        else if (c.a === 'sentar') vila?.comando(j.id, { a: 'sentar', b: c.b });
        else if (c.a === 'guiar') vila?.comando(j.id, { a: 'guiar', x: c.x, z: c.z, n: c.n });
        // (etapa B: o balão fugido, a barraca de prendas, o feno, o cocho, a fita e a vitamina)
        else if (c.a === 'balao' || c.a === 'prenda') vila?.comando(j.id, { a: c.a, i: c.i });
        // (parte 3: o trilho da rampa de skate, para um lado)
        else if (c.a === 'rampa') vila?.comando(j.id, { a: 'rampa', l: c.l });
        // (parte 3B: o brinquedo espalhado do quarto)
        else if (c.a === 'brinquedo') vila?.comando(j.id, { a: 'brinquedo', i: c.i });
        // (spec 032: comprar o lanche de uma barraca)
        else if (c.a === 'comprar') vila?.comando(j.id, { a: 'comprar', i: c.i });
        else vila?.comando(j.id, { a: c.a });
        break;
      }
      case 'baile':
        // spec 027 (T14): comprar nas barracas da festa (o módulo confere o resto)
        if (c.a === 'comprar') baile?.comando(j.id, { a: 'comprar', i: c.i });
        // (T16: a varinha de condão)
        else if (c.a === 'varinha') baile?.comando(j.id, { a: 'varinha', x: c.x, y: c.y, z: c.z });
        // (T18: a campainha da porta e a lanterna do bosque, a carinha da bancada e os toques
        // sem número: a Lulu, a horta, o lampião da porta, o Tufinho e a uva da parreirinha)
        else if (c.a === 'campainha' || c.a === 'lanterna') baile?.comando(j.id, { a: c.a, i: c.i });
        else if (c.a === 'carinha') baile?.comando(j.id, { a: 'carinha', c: c.c });
        // (parte 2: o cabide da arara da Loja e o pé da escada da torre)
        else if (c.a === 'cabide') baile?.comando(j.id, { a: 'cabide', i: c.i });
        else if (c.a === 'orgao') baile?.comando(j.id, { a: 'orgao', i: c.i });
        else if (c.a === 'instrumento') baile?.comando(j.id, { a: 'instrumento', i: c.i });
        // (parte 3: sentar no passeio `b` e sair dele)
        else if (c.a === 'sentar') baile?.comando(j.id, { a: 'sentar', b: c.b });
        else baile?.comando(j.id, { a: c.a });
        break;
      case 'salvar':
        // o anfitrião responde (precisa do pedido)
        break;
    }
    // spec 014: o bloco que entrou numa obra (o progresso, ou a obra feita)
    conferirObras();
  }

  /** Bicho na faixa: segundos ali (passou de 2 s, ganha um destino fora dela). */
  const bichosNaRua = new Map<number, number>();
  function cuidarDoTransito(dt: number): void {
    if (!transito || !cidade) return;
    const pessoas: PessoaNaRua[] = [];
    for (const o of jogadores.values()) {
      if (o.sobrevivencia.estado.morto) continue;
      pessoas.push({ x: o.tel.x, y: o.tel.y, z: o.tel.z, crianca: true });
    }
    const pl = cidade.plana;
    for (const c of populacao.lista) {
      if (c.dissolver > 0 || c.x < pl.x0 || c.x > pl.x1 + 1 || c.z < pl.z0 || c.z > pl.z1 + 1)
        continue;
      pessoas.push({ x: c.x, y: c.y, z: c.z, crianca: false, corpo: corpoNaRua(c.tipo, c.yaw) });
      if (c.morador || c.domada || c.criado || c.tipo === 'peixe') continue;
      if (!transito.pista(c.x, c.z)) {
        bichosNaRua.delete(c.id);
        continue;
      }
      const t = (bichosNaRua.get(c.id) ?? 0) + dt;
      bichosNaRua.set(c.id, t);
      // na rua: sai dela em 2 s, ou logo (meio segundo) com um veículo andando perto
      if (t < 2 && !(t >= 0.5 && transito.andandoPerto(c.x, c.z, 12))) continue;
      bichosNaRua.delete(c.id);
      const fora = foraDaRua(c.x, c.z);
      if (fora) {
        c.alvoX = fora[0];
        c.alvoZ = fora[1];
        // anda até lá (o passeio sorteia outro destino só quando o tempo acaba)
        c.estado = 'vagar';
        c.tempoEstado = 6;
      }
    }
    transito.passo(dt, pessoas);
    for (const e of transito.tirarEventos())
      eventosGerais.push({ e: 'veiculo', id: e.id, o: e.o, x: arred(e.x, 2), z: arred(e.z, 2) });
    const mud = transito.tirarMudados();
    if (mud.length)
      veiculosMudados = veiculosMudados.filter((p) => !mud.some((q) => q.id === p.id)).concat(mud);
  }
  /** A célula de calçada (ou grama) mais perto, fora da pista. */
  function foraDaRua(x: number, z: number): [number, number] | null {
    if (!transito) return null;
    const cx = Math.floor(x);
    const cz = Math.floor(z);
    for (let r = 1; r <= 8; r++)
      for (let dz = -r; dz <= r; dz++)
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          if (!transito.pista(cx + dx + 0.5, cz + dz + 0.5)) return [cx + dx + 0.5, cz + dz + 0.5];
        }
    return null;
  }

  function passo(dt = PASSO): void {
    n++;
    mundo.avancar(dt);
    if (!pausado) hora = normalizarHora(hora + dt / DURACAO_DIA);
    if (horaAnterior > 0.9 && hora < 0.1) dia++;
    horaAnterior = hora;
    const noite = noiteNaHora(hora);
    const raio = clima.atualizar(dt, estacaoDoDia(dia), noite < 0.5);
    if (raio) eventosGerais.push({ e: 'relampago', atrasoTrovao: raio.atrasoTrovao });

    aparenciasPendentes();
    let amanhece = false;
    // spec 039 (T04): quem está sentado no móvel que saiu (ou desmaiou) levanta; de noite, com
    // todos deitados (alguém saiu da sala, ou levantou e deitou de novo), a noite passa
    cuidarDosAssentos();
    conferirSono();
    // spec 039b: a TV e o som que saem (uma vez por segundo); o fogão que começa ou para e a
    // geladeira que abre ou fecha mandam a lista de novo
    if (n % 20 === 0) cuidarDosLigados();
    const chave = chaveDosLigadosAgora();
    if (chave !== chaveDosLigados) {
      chaveDosLigados = chave;
      ligadosSujo = true;
    }
    // spec 039b: na nuvem, o contêiner aberto fecha quando a criança sai do alcance (uma vez por
    // segundo; a transação de longe já era recusada)
    if (!confiar && n % 20 === 0)
      for (const j of jogadores.values()) {
        const ct = j.conteiner;
        if (ct && !perto(j, ct.x, ct.y, ct.z, ALCANCE_REGRAS + 2)) {
          j.conteiner = null;
          j.conteinerSujo = true;
        }
      }
    for (const j of jogadores.values()) {
      if (j.sono > 0) {
        j.sono -= dt;
        if (j.sono <= 0) {
          j.sono = -1;
          amanhece = true;
        }
      }
    }
    if (amanhece) acordar();
    for (const j of jogadores.values()) {
      if (modo !== 'sobrevivencia') continue;
      j.sobrevivencia.atualizar(dt, {
        correndo: j.tel.correndo,
        andando: j.tel.vel > 0.5,
        submerso: j.tel.submerso,
        relogioCansa,
      });
      if (j.tel.y < -20) j.sobrevivencia.dano(100, 'queda', true);
    }

    // criaturas e itens: cada um reage ao jogador mais perto (com um só, é ele)
    const lista = [...jogadores.values()];
    if (lista.length) {
      for (const o of lista) {
        o.corpo.x = o.tel.x;
        o.corpo.y = o.tel.y;
        o.corpo.z = o.tel.z;
        o.corpo.vivo = !o.sobrevivencia.estado.morto;
        o.corpo.mao = o.inventario.obter(o.tel.slot)?.item ?? null;
      }
      const ev = populacao.atualizar(
        dt,
        mundo.criaturas,
        lista.map((o) => o.corpo),
        noite,
      );
      tratarCriaturas(ev, lista[0]);
      const coletados = mundoItens.atualizar(
        dt,
        lista.map((o) => ({ x: o.tel.x, y: o.tel.y, z: o.tel.z, id: o.id })),
        (item, qtd, dur, quem) => lista[quem].inventario.adicionar(item, qtd, dur),
      );
      for (const c of coletados) {
        lista[c.quem].eventos.push({ e: 'coletou', item: c.item, qtd: c.qtd });
        // spec 023: só o ovo que a galinha pôs (o jogado no chão e pego de novo não conta)
        if (c.item === 'ovo' && ovosPostos > 0) {
          const q = Math.min(c.qtd, ovosPostos);
          ovosPostos -= q;
          almaEvento(lista[c.quem].id, 'coletou:ovo', q);
        }
      }
    }

    // spec 015: moradores acenando de volta
    responderGestos();
    // spec 023: lugares novos, a cada meio segundo
    if (n % 10 === 0) cuidarDosLugares();
    // spec 023: o baú da banca entrega o que agora cabe, a cada segundo
    if (mundoAlma && n % 20 === 0) entregarBauBanca();
    // spec 031: a comida na mão perto do bicho do pasto, 4 vezes por segundo
    if (canto && n % 5 === 0) cuidarDoPasto();
    // spec 026: a Vila Neon (estojos, show, lhamas e moradores com posto)
    vila?.passo(n);
    // spec 027: a Noite das Fantasias (os moradores com posto)
    baile?.passo(n);

    // spec 014: o pedreiro do canteiro (aparece, acena e dá a colher), os moradores da cidade
    // e o cachorro da casinha
    cuidarDoPedreiro(dt);
    cuidarDaCidade(dt);
    // spec 014 (T13): os carrinhos e ônibus, e os bichos que ficam parados na rua
    cuidarDoTransito(dt);

    // a lavoura cresce com o mundo aberto (cada pé uma vez por segundo, com teto por passo)
    crescerAosPoucos(dt);

    // fornalhas trabalham mesmo com o painel fechado
    conteineres.atualizar(
      dt,
      (x, y, z) => mundo.bloco(x, y, z) === Bloco.FORNALHA_ACESA,
      (x, y, z, acesa) => {
        const atual = mundo.bloco(x, y, z);
        if (atual !== Bloco.FORNALHA && atual !== Bloco.FORNALHA_ACESA) return;
        editar(x, y, z, acesa ? Bloco.FORNALHA_ACESA : Bloco.FORNALHA, edicoes.obterMeta(x, y, z));
      },
    );
  }

  function ambiente(): Ambiente {
    return { hora, dia, clima: { ...clima.estado } as EstadoClima, pausado };
  }

  function vistaCriaturas(): CriaturaVista[] {
    return populacao.lista.map((c) => ({
      id: c.id,
      tipo: c.tipo,
      x: c.x,
      y: c.y,
      z: c.z,
      yaw: c.yaw,
      estado: c.estado,
      dissolver: c.dissolver,
      noChao: c.noChao,
      ferida: c.ferida,
      domada: c.domada,
      vida: c.vida,
      ...(c.criado ? { criado: true } : {}),
      ...((c.criado || c.domada) && c.dono ? { dono: c.dono } : {}),
      morador: c.morador
        ? { povoado: c.morador.povoado, n: c.morador.n, profissao: c.morador.profissao }
        : undefined,
    }));
  }

  function vistaItens(): ItemVisto[] {
    return mundoItens.itens.map((i) => ({
      id: i.id,
      item: i.item,
      qtd: i.qtd,
      x: i.x,
      y: i.y,
      z: i.z,
    }));
  }

  function vistaConteiner(j: Jogador): ConteinerVisto | null {
    const c = j.conteiner;
    if (!c) return null;
    if (c.tipo === 'bau')
      return {
        ...c,
        tipo: 'bau',
        slots: conteineres.bau(c.x, c.y, c.z, false).map((p) => (p ? { ...p } : null)),
      };
    // spec 039b: a geladeira e o fogão
    if (c.tipo === 'geladeira')
      return {
        ...c,
        tipo: 'geladeira',
        slots: conteineres.geladeira(c.x, c.y, c.z).map((p) => (p ? { ...p } : null)),
      };
    if (c.tipo === 'fogao')
      return {
        ...c,
        tipo: 'fogao',
        fogao: JSON.parse(JSON.stringify(conteineres.fogao(c.x, c.y, c.z))),
      };
    const f = conteineres.fornalha(c.x, c.y, c.z);
    return { ...c, tipo: 'fornalha', fornalha: JSON.parse(JSON.stringify(f)) };
  }

  /** Monta o quadro de cada jogador e limpa o que já foi mandado. */
  function quadros(): Map<string, Quadro> {
    const out = new Map<string, Quadro>();
    const criaturas = vistaCriaturas();
    const itens = vistaItens();
    const amb = ambiente();
    const todos: JogadorVisto[] = [...jogadores.values()].map((o) => {
      const naMao = o.inventario.obter(o.tel.slot);
      return {
        id: o.id,
        x: o.tel.x,
        y: o.tel.y,
        z: o.tel.z,
        yaw: o.tel.yaw,
        pitch: o.tel.pitch,
        vel: o.tel.vel,
        voando: o.tel.voando,
        noChao: o.tel.noChao,
        correndo: o.tel.correndo,
        mao: naMao?.item ?? null,
        // spec 027: a sacola de doces leva a contagem (o amigo vê quantos docinhos restam)
        ...(naMao?.item === SACOLA_DOCES ? { maoQtd: naMao.qtd } : {}),
        acoes: [o.acoes[0], o.acoes[1], o.acoes[2]],
        // spec 032: o que está comendo (o amigo vê as mordidas na comida certa)
        ...(o.comendo && n * PASSO < o.comendo.ate ? { come: o.comendo.item } : {}),
        // spec 039 (T04): sentado no móvel (ou deitado na cama): o amigo vê, e quem entra também
        ...(o.sentado ? { sentado: assentoVisto(o.sentado) } : {}),
      };
    });
    const perfis = perfisSujos
      ? Object.fromEntries([...jogadores.values()].map((o) => [o.id, o.perfil]))
      : undefined;
    perfisSujos = false;
    const relogioVeiculos = transito ? arred(transito.relogio) : 0;
    const vistaVila: VilaVista | null = vila ? vila.vista() : null;
    const todosPlanos = transito ? transito.planos() : null;
    for (const j of jogadores.values()) {
      const q: Quadro = { t: 'quadro', n, ack: j.ack, ambiente: amb, criaturas, itens };
      // spec 026: o estado da Vila Neon quando muda (e o relógio a cada segundo)
      // (com os arcos do rinque que este jogador já acendeu: a f4 é de cada um)
      if (vila && vistaVila && (vilaSuja || !j.iniciado || n % 20 === 0))
        q.vila = vila.vistaDe(j.id, vistaVila);
      // spec 027 (T18): a festa desta criança (as portas, as lanternas, a horta, o Tufinho)
      if (baile && (baileSujo || !j.iniciado || n % 20 === 0)) q.baile = baile.vistaDe(j.id);
      // spec 026 (parte 2): os carrinhos do bate-bate, só para quem está perto da pista
      const carrinhos = vila?.bateDe(j.id, n);
      if (carrinhos) q.bate = carrinhos;
      // spec 014 (T13): o relógio dos veículos sempre; os planos inteiros para quem chega
      if (todosPlanos)
        q.veiculos = !j.iniciado
          ? { t: relogioVeiculos, p: todosPlanos.map((p) => ({ ...p })) }
          : veiculosMudados.length
            ? { t: relogioVeiculos, p: veiculosMudados }
            : { t: relogioVeiculos };
      // na nuvem a lista vai sempre (vazia também: quem saiu some da tela)
      if (!confiar || todos.length > 1) q.jogadores = todos.filter((o) => o.id !== j.id);
      if (perfis) q.perfis = perfis;
      // spec 039: quem chega recebe a camada dos tapetes inteira; depois, só o que mudou (e a
      // correção do tapete dele que foi recusado)
      const mudados = j.iniciado ? [...tapetesMudados, ...j.correcoesTapete] : [];
      if (!j.iniciado && tapetes.tamanho) q.tapetes = tapetes.todos();
      if (mudados.length) q.tapetesMudados = mudados;
      j.correcoesTapete = [];
      // spec 039b: os móveis ligados perto, a lista inteira (no primeiro quadro, em toda mudança
      // e a cada 20 passos); a lista vazia só vai para apagar a que a tela tinha
      if (!j.iniciado || ligadosSujo || n % 20 === 0) {
        const perto = ligadosPerto(j);
        if (perto.length || j.ligadosVistos) q.moveisLigados = perto;
        j.ligadosVistos = perto.length;
      }
      if (!j.iniciado) {
        q.primeiro = true;
        j.iniciado = true;
        // tabela vazia não precisa ir no começo (é o que o cliente já supõe)
        if (j.versaoDonos < 0 && edicoes.donos.tamanho === 0) j.versaoDonos = edicoes.donos.versao;
      }
      // spec 016: quem chega recebe a tabela de donos inteira (se o "bem-vindo" já não
      // levou); depois, só o que entrou ou mudou
      if (j.versaoDonos !== edicoes.donos.versao) {
        if (j.versaoDonos < 0) q.donos = edicoes.donos.exportar();
        else q.donosNovos = edicoes.donos.mudadasDesde(j.versaoDonos);
        j.versaoDonos = edicoes.donos.versao;
      }
      const blocos = [...blocosMudados, ...j.correcoes];
      if (blocos.length) q.blocos = blocos;
      if (j.inventarioSujo) {
        q.inventario = {
          slots: j.inventario.slots.map((p) => (p ? { ...p } : null)),
          ackTransacao: j.ackTransacao,
        };
        if (j.transitoSujo) q.inventario.transito = j.transito.map((p) => (p ? { ...p } : null));
        j.inventarioSujo = false;
        j.transitoSujo = false;
      }
      // a fornalha aberta anda sozinha: vai em todo quadro
      // (spec 039b: o fogão também cozinha sozinho)
      if (j.conteinerSujo || j.conteiner?.tipo === 'fornalha' || j.conteiner?.tipo === 'fogao') {
        q.conteiner = vistaConteiner(j);
        j.conteinerSujo = false;
      }
      const sob = JSON.stringify(j.sobrevivencia.estado);
      if (sob !== j.ultimaSobrevivencia) {
        j.ultimaSobrevivencia = sob;
        q.sobrevivencia = { ...j.sobrevivencia.estado };
      }
      // spec 023: a alma deste jogador (só ele recebe o que ganhou)
      const pa = almaPendente.get(j.id);
      if (pa && (ganhoTemAlgo(pa.r.ganho) || pa.r.missoes.length || pa.quadro))
        j.eventos.push({
          e: 'alma',
          missoes: pa.r.missoes,
          ganho: pa.r.ganho,
          ...(pa.quadro && mundoAlma
            ? { quadro: vistaAlmaMundo(almaDe(j.id), mundoAlma, vistaObra) }
            : {}),
        });
      const eventos = [...eventosGerais, ...j.eventos];
      if (eventos.length) q.eventos = eventos;
      j.eventos = [];
      j.correcoes = [];
      out.set(j.id, q);
    }
    blocosMudados = [];
    tapetesMudados = [];
    eventosGerais = [];
    veiculosMudados = [];
    almaPendente.clear();
    vilaSuja = false;
    baileSujo = false;
    ligadosSujo = false;
    return out;
  }

  /** Parte do salvamento que é do núcleo (o jogador local é o primeiro). */
  function salvar(): SalvoNucleo {
    const j = jogadores.values().next().value as Jogador | undefined;
    const out: Record<string, unknown> = {
      povoados: { semPovoado },
      // spec 031: o lugar do canto das missões (só nos mundos que têm canto)
      ...(candidatosCanto.length ? { canto: { escolha: escolhaCanto } } : {}),
      itensSoltos: mundoItens.salvar(),
      criaturas: populacao.salvar(),
      clima: clima.salvar(),
      dia,
      conteineres: conteineres.salvar(),
      lavoura: Object.fromEntries([...lavoura].map(([k, c]) => [k, Math.round(c.p * 100) / 100])),
    };
    // spec 016: quem colocou blocos (fora o dono); mundo sem amigos grava igual a antes
    if (edicoes.donos.tamanho > 0) out['donos'] = edicoes.donos.exportar();
    // spec 039: a camada dos tapetes (mundo que nunca teve tapete grava igual a antes; o que
    // teve grava a lista vazia, senão a cópia do aparelho, que junta os extras de antes, traria
    // de volta o tapete tirado)
    if (tapetes.tamanho > 0 || 'tapetes' in extras) out['tapetes'] = tapetes.salvar();
    // spec 039 (T03): as camas deste mundo já são as novas (a conversão não roda de novo)
    out['camas'] = VERSAO_CAMAS;
    // spec 014: as obras do canteiro (mundo sem obra começada grava igual a antes)
    if (obras.size > 0) out['obras'] = obrasSalvas();
    // spec 023: a alma de cada jogador neste mundo (mundo sem alma grava igual a antes)
    if (almas.size > 0) out['alma'] = JSON.parse(JSON.stringify(Object.fromEntries(almas)));
    // spec 026: a Vila Neon (instrumentos no palco, caixas acesas, quem já ganhou o pôster)
    if (vila) out['vila'] = vila.salvar();
    // spec 027 (T18): as missões da festa (mundo sem nada começado grava igual a antes)
    if (baile) {
      const b = baile.salvar();
      if (Object.keys(b).length) out['baile'] = b;
    }
    // na nuvem cada jogador é salvo à parte (dadosJogador); localmente vai junto do mundo
    if (j && confiar) {
      out['sobrevivencia'] = j.sobrevivencia.salvar();
      out['spawn'] = j.spawn;
      const inv = criarInventario();
      inv.carregar(j.inventario.salvar());
      for (const p of j.transito) if (p) inv.adicionar(p.item, p.qtd, p.dur);
      out['inventario'] = inv.salvar();
    }
    return { edicoes: edicoes.exportar(), hora, extras: out };
  }

  function obrasSalvas(): Record<string, ObraSalva> {
    const r: Record<string, ObraSalva> = {};
    for (const [k, o] of obras)
      r[String(k)] = {
        cheias: [...o.cheias],
        ajudantes: [...o.ajudantes],
        ...(o.feita ? { feita: true as const } : {}),
      };
    return r;
  }

  // spec 039 (T03): as camas de uma célula dos mundos de antes viram a cama nova (ou a
  // curtinha), uma vez por mundo e antes da regra da peça solta; quem entra recebe as células no
  // primeiro quadro
  if (extras['camas'] !== VERSAO_CAMAS) {
    const corposDoMundo = corposDoRetrato(null, [], populacao.lista);
    const gravada = (x: number, y: number, z: number) =>
      blocosMudados.push({
        x,
        y,
        z,
        v:
          edicoes.obterValor(x, y, z) ??
          empacotar(mundo.bloco(x, y, z), edicoes.obterMeta(x, y, z)),
      });
    converterCamas({
      edicoes,
      bloco: (x, y, z) => mundo.bloco(x, y, z),
      gerado: (x, y, z) => mundo.gerado(x, y, z),
      metaGerada: (x, y, z) => metaGerada(x, y, z, semente),
      regra,
      ocupada: (c) => corposDoMundo.some((k) => corpoNaCelula(c, k)),
      gravar(x, y, z, b, meta, dono) {
        if (edicoes.definir(x, y, z, b, meta, dono)) gravada(x, y, z);
      },
      remover(x, y, z) {
        if (edicoes.remover?.(x, y, z)) gravada(x, y, z);
      },
    });
  }

  // spec 027 (parte 2, T26): os mundos da festa salvos na parte 1 abrem com o lado de dentro:
  // uma vez por mundo, as edições do caminho da parte 2 (as salas, o poço e o tubo da torre)
  // saem, e o bloco volta para a mochila do dono quando ele entrar (parte 3, T34: e as do laço do
  // trem; o mundo já convertido na parte 2 passa só pelo laço)
  if (baile && planoBaile && !baile.convertido())
    baile.converteu(
      converterDentroDoBaile(planoBaile, {
        edicoes,
        dono: (k) => (k > 0 ? edicoes.donos.id(k) : '') || (donoDoMundo ?? ''),
        remover(x, y, z) {
          if (!edicoes.remover?.(x, y, z)) return;
          blocosMudados.push({ x, y, z, v: empacotar(mundo.bloco(x, y, z), metaGerada(x, y, z, semente)) });
        },
        // o que estava dentro do baú, da fornalha, da geladeira ou do fogão (nada some)
        esvaziar: (x, y, z) => conteineres.remover(x, y, z).filter((p) => !!p),
      }, baile.versaoConvertida()),
    );

  // spec 039: ao abrir o mundo, a peça solta de um móvel (a parte sem o móvel inteiro em
  // volta, e o id do tapete numa célula) vira ar; quem entra recebe o ar no primeiro quadro
  for (const [k, lista] of Object.entries(edicoes.exportar())) {
    const [cx, cz] = k.split(',').map(Number);
    for (const [i, v] of lista) {
      const b = v & 255;
      if (b !== Bloco.TAPETE && !ehMovel(b)) continue;
      const x = cx * TAM_X + (i % TAM_X);
      const z = cz * TAM_Z + (Math.floor(i / TAM_X) % TAM_Z);
      const y = Math.floor(i / (TAM_X * TAM_Z));
      if (!pecaSolta(leitorMoveis, x, y, z)) continue;
      // a cama de uma célula (a cabeceira sem o pé) vira a curtinha, e não ar: num mundo já
      // marcado, ela vem de um aparelho de antes (uma aba aberta antes da publicação)
      const meta = (v >> 8) & 255;
      if (b === Bloco.CAMA && meta >> 2 === 0) {
        if (edicoes.definir(x, y, z, Bloco.CAMA, metaDoMovel(meta & 3, PARTE_CURTINHA)))
          blocosMudados.push({ x, y, z, v: edicoes.obterValor(x, y, z)! });
      } else editar(x, y, z, Bloco.AR);
    }
  }
  // spec 039b: a geladeira e o fogão cuja âncora não é mais o móvel certo saem (a peça solta já
  // saiu; um salvamento mexido por fora não deixa um contêiner sem móvel)
  conteineres.limparMoveis((k, tipo) => {
    const [x, y, z] = k.split(',').map(Number);
    return ancoraDoConteiner(x, y, z, tipo);
  });
  // spec 039 (o tapete que não saía, no ar em 27 nov): um mundo salvo pode ter tapete boiando
  // sobre um buraco (o chão de baixo foi quebrado no lugar dele). Ao abrir, depois da peça
  // solta, o tapete com alguma célula sem chão sai inteiro. Ninguém está na sala ainda: ele cai
  // numa célula dele que ainda tem chão (o caminho de `tapeteSemChao`), na sobrevivência
  for (const t of tapetes.todos()) if (tapeteSemApoio(mundo, t)) tapeteSemChao(t);

  return {
    semente,
    modo,
    /** Spec 031: o lugar do canto das missões (o servidor da nuvem põe de volta ao trocar de sala). */
    escolhaCanto,
    /** Spec 014: as obras feitas deste mundo (o servidor da nuvem põe de volta ao trocar de sala). */
    get obrasFeitas(): readonly number[] {
      return feitasDoMundo();
    },
    /** Spec 014: as obras do canteiro como vão no salvamento e no "bem-vindo" da nuvem. */
    obras: obrasSalvas,
    /** Regiões sem povoado deste mundo (o servidor da nuvem põe de volta ao trocar de sala). */
    semPovoado: semPovoado as readonly string[],
    conectar,
    desconectar,
    dadosJogador,
    /**
     * Spec 016: a tabela de donos inteira já foi a este jogador por fora (o "bem-vindo" da
     * nuvem): o primeiro quadro não manda de novo, só o que mudar daqui em diante.
     */
    donosEnviados(id: string) {
      const j = jogadores.get(id);
      if (j) j.versaoDonos = edicoes.donos.versao;
    },
    /** Visitantes podem construir? (o dono decide) */
    definirConstrucao(id: string, pode: boolean) {
      const j = jogadores.get(id);
      if (!j) return;
      j.constroi = pode;
      // spec 039b: quem passa a só passear não fica com o contêiner aberto
      if (!pode && j.conteiner) {
        j.conteiner = null;
        j.conteinerSujo = true;
      }
    },
    /** Voltou da queda: o próximo quadro recomeça a sequência e leva tudo de novo. */
    reiniciarQuadros(id: string) {
      const j = jogadores.get(id);
      if (!j) return;
      // spec 039 (T04): quem volta de uma queda volta de pé (a tela nova não sabe do assento)
      levantar(j);
      // spec 039b: e com o contêiner fechado (a tela nova não tem o painel aberto); os móveis
      // ligados vão de novo no primeiro quadro
      j.conteiner = null;
      j.ligadosVistos = 0;
      j.iniciado = false;
      j.inventarioSujo = true;
      j.transitoSujo = true;
      j.conteinerSujo = true;
      j.ultimaSobrevivencia = '';
      // a tabela de donos vai de novo (a conexão nova pode ser outro navegador)
      j.versaoDonos = -1;
      perfisSujos = true;
      // spec 023: o quadro de missões também
      pedirQuadroAlma(id);
    },
    definirPerfil(id: string, perfil: PerfilJogador) {
      const j = jogadores.get(id);
      if (!j) return;
      j.perfil = perfil;
      edicoes.donos.renomear(id, perfil.apelido);
      if (id === donoDoMundo) apelidoDoMundo = perfil.apelido;
      perfisSujos = true;
    },
    /** Spec 016: id do dono do mundo (null: o núcleo não sabe; tudo vai para a tabela). */
    donoDoMundo,
    /**
     * Spec 016: quem colocou o bloco desta célula (null: terreno natural, ar ou célula sem
     * edição). O cliente faz a mesma conta com `donoNaCelula` na cópia dele.
     */
    donoDoBloco(x: number, y: number, z: number): string | null {
      return donoNaCelula(edicoes, x, y, z, donoDoMundo);
    },
    /** Apelido guardado de quem colocou blocos (mesmo fora do mundo agora). */
    apelidoDoDono(id: string): string | undefined {
      return apelidoDe(id);
    },
    /** Spec 016: a proteção do que o mundo construiu (a mesma conta do cliente). */
    protecao,
    get quantos() {
      return jogadores.size;
    },
    comando,
    passo,
    quadros,
    salvar,
    /** Leitura para testes (não use para mudar nada). */
    get estado() {
      return {
        n,
        hora,
        dia,
        pausado,
        clima: clima.estado,
        edicoes,
        mundo,
        populacao,
        mundoItens,
        conteineres,
        jogadores,
        lavoura,
        /** Spec 034 (T14): o trabalho da lavoura no último passo (pés e células de luz). */
        trabalhoLavoura: { pes: pesNoPasso, luzes: luzesNoPasso },
        /** A criatura da noite deste mundo ('assusta' ou 'mansa'). */
        noite: noiteDoMundo,
        /** Spec 014 (T13): os veículos da cidade (null fora dela). */
        transito,
        /** Spec 023: o mundo da alma (null fora da Cidade e do Rancho) e a de cada jogador. */
        mundoAlma,
        almas,
        /** Spec 026: a Vila Neon (null fora dela). */
        vila,
        /** Spec 027: a Noite das Fantasias (null fora dela). */
        baile,
        /** Spec 039: a camada dos tapetes. */
        tapetes,
      };
    },
  };
}
