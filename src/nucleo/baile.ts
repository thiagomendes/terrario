/**
 * A Noite das Fantasias no núcleo (spec 027): o que é da vila da festa e muda com o jogo, igual
 * no aparelho e na nuvem. Puro (sem tela, sem DOM): o núcleo passa o que este módulo precisa.
 *
 * - **Moradores com posto** (T10): a Vovó Zuleica na varanda, o Conde Dudu na entrada do bosque,
 *   a Lulu espiando da quina de uma casinha, o Bento no palco, o Seu Jerônimo na horta, a Tia
 *   Filó e o Seu Olavo nas barracas e os cinco vizinhos das casinhas da rua. Aparecem quando
 *   alguém chega perto, ficam no posto e olham para a criança. Como os da Vila Neon, não vão
 *   salvos.
 * - **O abraço do Bento** (T11): um toque nele, de perto, e o núcleo manda o abraço como evento
 *   (quem, com qual morador, onde), para todos: o amigo perto vê os dois abraçados. Um abraço
 *   por vez; outra criança espera o fim (e mais 0,3 s). Nada prende a criança: quem anda mais
 *   que um tico desde o começo solta na hora, e todos recebem o "soltou".
 * - **O cabide da Loja** (parte 2, T27): cada arara veste uma fantasia do tema inteira. O núcleo
 *   confere o alcance, manda à dona a fantasia que o aparelho veste (tocar de novo volta a de
 *   antes) e conta a chave `vestiu:cabide` (o passo "vestir" da n7, na T29). Vestir pela
 *   aparência não conta: assim a moedinha não se forja com o comando `aparencia`.
 * - **A torre num toque** (parte 2, T28): o toque no pé da escada põe a criança no passeio da
 *   torre (a subida e o escorregador, `jogo/torreBaile.ts`), com 1,5 s entre uma criança e a
 *   outra. Onde ela está é conta do relógio; quem vai para longe por outro caminho solta. Quem
 *   sai do mundo no meio volta ao pé da escada, e a queda do passeio não machuca.
 */
import type { PlanoBaile, PostoBaile } from '../world/noiteFantasias';
import type { Profissao } from '../world/povoado';
import type { Criatura, TipoSer } from '../jogo/criaturas';
import {
  ABRACO,
  DURACAO_ABRACO,
  M_DESFILE,
  N_BAILE,
  POVOADO_BAILE,
  VARINHA,
  VIZINHOS_DA_RUA,
  pertoNoChao,
  ALCANCE_CABIDE,
  ALCANCE_ORGAO,
  NOTAS_ORGAO,
} from '../jogo/baile';
import { temVarinha, type FantasiaVestida } from '../personagem/fantasias';
import {
  ESPACO_TORRE,
  FOLGA_QUEDA_TORRE,
  LONGE_DA_TORRE,
  caminhoDaTorre,
  celulasDoTubo,
  lugarNaTorre,
  pertoDoPeDaTorre,
} from '../jogo/torreBaile';
import type { BaileVista } from '../jogo/baile';
import { VERSAO_DENTRO_BAILE, versaoDoDentro } from './baileDentro';
import { presoNoLaco } from '../jogo/tremBaile';
import { foraDosBrinquedos } from '../jogo/brinquedosBaile';
import { criarPasseiosBaile, type ComandoPasseio, type EventoPasseio } from './passeiosBaile';
import { criarVoltasDoBaile, type EventoVoltas } from './baileVoltas';
import { foraDosArcos } from '../jogo/arcosBaile';

/**
 * De cada item, no máximo tantos esperando o dono (um mundo salvo mexido não enche o chão); cabem
 * alguns baús cheios do mesmo bloco (27 pilhas de 64 cada um).
 */
export const MAX_DEVOLVER = 10_000;
/**
 * T34: entre duas vezes em que a mesma criança é tirada do laço do trem (s): as posições que ela
 * mandou antes de chegar na estação ainda caem no laço, e não viram outro salto.
 */
export const ESPERA_LACO = 1.5;

/** A fantasia vestida da aparência como chega do perfil (só o id, a cor e as peças tiradas). */
function fantasiaVestida(a: unknown): FantasiaVestida | null {
  const f = (a as { fantasia?: unknown } | null | undefined)?.fantasia as
    | { id?: unknown; cor?: unknown; sem?: unknown }
    | undefined;
  if (!f || typeof f.id !== 'string') return null;
  const cor = Number.isInteger(f.cor) ? (f.cor as number) : 0;
  const sem = Array.isArray(f.sem) ? (f.sem.filter((x) => typeof x === 'string') as FantasiaVestida['sem']) : undefined;
  return { id: f.id, cor, ...(sem && sem.length ? { sem } : {}) };
}
import { balcoesDoBaile } from '../jogo/compra';
import { TOQUES_POR_SEGUNDO } from '../jogo/show';
import { criarComprasDaVila, type EventoCompras, type JogadorCompra } from './vilaCompras';
import {
  criarMissoesDoBaile,
  type ComandoMissoesBaile,
  type EventoMissoesBaile,
  type JogadorMissoesBaile,
} from './baileMissoes';
import { criarFestaDoBaile, type ComandoFesta, type EventoFesta, type JogadorFesta } from './baileFesta';

export { POVOADO_BAILE };

/** Os moradores de posto (o número é o `n` do morador) e a profissão de cada um. */
export const MORADORES_BAILE: readonly { n: number; posto: PostoBaile; profissao: Profissao }[] = [
  { n: N_BAILE.vovo, posto: 'vovo', profissao: 'cozinheiro' },
  { n: N_BAILE.dudu, posto: 'dudu', profissao: 'ferreiro' },
  { n: N_BAILE.lulu, posto: 'lulu', profissao: 'cozinheiro' },
  { n: N_BAILE.bento, posto: 'bento', profissao: 'construtor' },
  { n: N_BAILE.jeronimo, posto: 'jeronimo', profissao: 'construtor' },
  { n: N_BAILE.filo, posto: 'filo', profissao: 'cozinheiro' },
  { n: N_BAILE.olavo, posto: 'olavo', profissao: 'cozinheiro' },
];
/**
 * As profissões dos vizinhos da rua, na ordem das portas: a vizinha de gatinho, o marceneiro, a
 * confeiteira, o vizinho de morceguinho e o lanterneiro (as três profissões têm as trocas).
 */
export const PROFISSOES_DA_RUA: readonly Profissao[] = [
  'cozinheiro',
  'construtor',
  'cozinheiro',
  'construtor',
  'ferreiro',
];
/** Aparece quando alguém está a menos disto do posto (blocos), com o chão carregado. */
export const PERTO_DO_POSTO = 56;

/** Um jogador, como o módulo o vê. */
export interface JogadorBaile {
  id: string;
  x: number;
  y: number;
  z: number;
  morto: boolean;
  /** Parte 3: quando a posição chegou (s do núcleo; os passeios só contam a recebida). */
  em?: number;
}

export interface CtxBaile {
  plano: PlanoBaile;
  salvo: unknown;
  agora(): number;
  jogadores(): JogadorBaile[];
  jogador(id: string): JogadorBaile | undefined;
  adicionar(tipo: TipoSer, x: number, y: number, z: number): Criatura;
  criaturas(): readonly Criatura[];
  /** O chão da coluna já está carregado (alguém vê)? */
  carregado(x: number, z: number): boolean;
  /** T14: quem compra (a mochila e a barrinha), ou undefined. */
  comprador?(id: string): JogadorCompra | undefined;
  /** T16: a aparência da criança (o perfil), para saber se a varinha está na mão. */
  aparencia?(id: string): unknown;
  /** T18: as crianças como as missões as veem (a missão aberta, a mochila, os lugares). */
  jogadoresMissoes?(): JogadorMissoesBaile[];
  jogadorMissoes?(id: string): JogadorMissoesBaile | undefined;
  /** T18: o ganho de uma ação (a lanterna da n2). */
  evento?(id: string, chave: string): void;
  /** Evento para todos (o abraço, a compra). */
  espalhar(e: EventoBaile | EventoCompras): void;
  /** O estado mudou: a tela precisa do quadro novo. */
  sujar(): void;
  /**
   * T26: o item existe e é deste tema (a devolução salva só aceita o que o mundo aceitaria). Sem
   * ele, só blocos (`bloco:N`) passam.
   */
  itemValido?(item: string): boolean;
  /** Parte 3: desceu do passeio; a saída (`onde`) vale mesmo longe da posição de antes. */
  soltar?(id: string, onde: [number, number, number]): void;
  /**
   * Parte 3: sentou num passeio. Um lugar por vez: levanta do móvel (039) e desce do brinquedo de
   * andar (036).
   */
  sentouNoPasseio?(id: string): void;
}

export type EventoBaile =
  /** T11: o Bento abraçou a criança `quem` (a criatura é o Bento; x, y, z: os pés dela). */
  | { e: 'baileAbraco'; quem: string; criatura: number; x: number; y: number; z: number }
  /** T11: o abraço acabou antes (a criança mexeu no controle ou saiu). */
  | { e: 'baileSolta'; quem: string; criatura: number }
  /** T16: a varinha de `quem` fez nascer uma florzinha no chão em x, y, z (some sozinha). */
  | { e: 'baileFlor'; quem: string; x: number; y: number; z: number }
  /** T18: as missões n1 a n5 (as portas, as lanternas, a Lulu, a horta, o Tufinho). */
  | EventoMissoesBaile
  /**
   * Parte 2 (T27): o cabide da arara `i` da Loja vestiu (ou tirou) a fantasia de `quem`. `f` é a
   * fantasia que o aparelho dela veste agora (null: sem fantasia, como estava antes); o aparelho
   * veste e manda a aparência como sempre. Só a dona aplica; os amigos veem pela aparência dela.
   */
  | { e: 'baileCabide'; quem: string; i: number; f: FantasiaVestida | null; tirou?: true }
  /**
   * Parte 2 (T28): `quem` tocou a nota `i` (grau da escala maior, 0 a 7) no órgão do castelinho:
   * todos na sala ouvem, e os canos balançam.
   */
  | { e: 'baileOrgao'; quem: string; i: number }
  /** T29: as n6 a n8 (as frutas, o caldeirão, os instrumentos e a festa do palco). */
  | EventoFesta
  /** Parte 3 (T33): sentou e desceu dos passeios (o trem). */
  | EventoPasseio
  /** Parte 3 (T36): a n9 (o arco aceso ou piscando) e a n10 (o fantasminha acenando de volta). */
  | EventoVoltas;

/**
 * O comando `baile`: comprar o lanche `i` de `balcoesDoBaile` (T14); a varinha no ponto x, y, z
 * do chão tocado (T16); os toques das missões (T18); o cabide da arara `i` da Loja (T27) e o pé
 * da escada da torre (T28).
 */
export type ComandoBaile =
  | { a: 'comprar'; i: number }
  | { a: 'varinha'; x: number; y: number; z: number }
  | { a: 'cabide'; i: number }
  | { a: 'torre' }
  /** Parte 2 (T28): a nota `i` (0 a 7) no órgão do castelinho. */
  | { a: 'orgao'; i: number }
  /** T29: as n6 a n8 (a hortelã, a maçã, o caldeirão, o espelho e o instrumento `i`). */
  | ComandoFesta
  | ComandoMissoesBaile
  /** Parte 3 (T33): sentar no passeio `b` (0 o trem) e sair dele. */
  | ComandoPasseio
  /** Parte 3 (T36): o tchau aos fantasminhas do túnel (a n10), sentada no trem. */
  | { a: 'tchau' };

/** O abraço de agora (um por vez). */
interface AbracoAgora {
  quem: string;
  criatura: number;
  inicio: number;
  x: number;
  z: number;
}

/** Um posto: onde o morador fica e, se tiver, para onde ele olha quando ninguém está perto. */
interface Lugar {
  n: number;
  profissao: Profissao;
  posto: [number, number, number];
  yaw?: number;
}

export function criarBaile(ctx: CtxBaile) {
  const p = ctx.plano.pontos;

  /** Todos os moradores com o lugar de cada um. */
  const lugares: Lugar[] = [
    ...MORADORES_BAILE.map((m) => ({ n: m.n, profissao: m.profissao, posto: p.postos[m.posto] })),
    ...p.vizinhos.slice(0, VIZINHOS_DA_RUA).map((v, i) => ({
      n: N_BAILE.rua + i,
      profissao: PROFISSOES_DA_RUA[i],
      posto: [v.x, v.y, v.z] as [number, number, number],
      yaw: v.yaw,
    })),
  ];

  // ------------------------------------------------------------------ moradores
  function cuidarDosMoradores(): void {
    const vivos = new Set<number>();
    for (const c of ctx.criaturas())
      if (c.morador?.povoado === POVOADO_BAILE && c.estado !== 'morrendo') vivos.add(c.morador.n);
    const jogadores = ctx.jogadores();
    for (const m of lugares) {
      if (vivos.has(m.n)) continue;
      const posto = m.posto;
      const perto = jogadores.some(
        (j) => Math.hypot(j.x - posto[0], j.z - posto[2]) < PERTO_DO_POSTO,
      );
      if (!perto || !ctx.carregado(posto[0], posto[2])) continue;
      const c = ctx.adicionar('morador', posto[0], posto[1], posto[2]);
      if (m.yaw !== undefined) c.yaw = c.yawAlvo = m.yaw;
      c.morador = {
        povoado: POVOADO_BAILE,
        n: m.n,
        profissao: m.profissao,
        fora: posto,
        dentro: posto,
        oficina: posto,
        praca: posto,
        rotaCasa: [],
        rotaOficina: [],
        centro: [posto[0] + 1000, posto[2]],
        posto,
      };
    }
  }

  // ------------------------------------------------------------------ o abraço do Bento
  let abraco: AbracoAgora | null = null;
  /** Quando o último abraço acabou (a próxima criança espera `ABRACO.espera` depois dele). */
  let fimDoUltimo = -Infinity;

  function abracar(id: string, c: Criatura): void {
    const j = ctx.jogador(id);
    if (!j || j.morto) return;
    const agora = ctx.agora();
    if (abraco || agora < fimDoUltimo + ABRACO.espera) return;
    // de perto, no mesmo chão (no palco com ele)
    if (Math.hypot(j.x - c.x, j.z - c.z) > ABRACO.alcance || Math.abs(j.y - c.y) > 0.5) return;
    abraco = { quem: id, criatura: c.id, inicio: agora, x: j.x, z: j.z };
    // ele olha para ela
    c.yaw = c.yawAlvo = Math.atan2(j.x - c.x, j.z - c.z);
    ctx.espalhar({
      e: 'baileAbraco',
      quem: id,
      criatura: c.id,
      x: Math.round(j.x * 100) / 100,
      y: Math.round(j.y * 100) / 100,
      z: Math.round(j.z * 100) / 100,
    });
  }

  function cuidarDoAbraco(): void {
    if (!abraco) return;
    const a = abraco;
    const agora = ctx.agora();
    const j = ctx.jogador(a.quem);
    const bento = ctx.criaturas().find((c) => c.id === a.criatura && c.estado !== 'morrendo');
    if (agora - a.inicio >= DURACAO_ABRACO) {
      abraco = null;
      fimDoUltimo = agora;
      return;
    }
    // mexeu no controle (ou saiu, ou o Bento sumiu): solta na hora, para todos
    if (!j || j.morto || !bento || Math.hypot(j.x - a.x, j.z - a.z) > ABRACO.solta) {
      abraco = null;
      fimDoUltimo = agora;
      ctx.espalhar({ e: 'baileSolta', quem: a.quem, criatura: a.criatura });
    }
  }

  // ------------------------------------------------------------------ comprar (T14)
  // o mesmo módulo da Vila Neon (spec 032), com os balcões da festa: a fichinha, a entrega, uma
  // compra por vez, 3 de cada e a barrinha cheia sem perder nada
  const compras = criarComprasDaVila({
    balcoes: balcoesDoBaile(ctx.plano),
    agora: ctx.agora,
    jogador: (id) => ctx.comprador?.(id),
    espalhar: ctx.espalhar,
  });
  // ------------------------------------------------------------------ a varinha (T16)
  /** Quando cada criança fez a última florzinha. */
  const ultimaFlor = new Map<string, number>();
  function varinha(j: JogadorBaile, c: { x: number; y: number; z: number }): void {
    if (!temVarinha(ctx.aparencia?.(j.id))) return;
    // o chão tocado a até 5 blocos (dos pés, no chão; um tico de folga em altura)
    if (Math.hypot(c.x - j.x, c.z - j.z) > VARINHA.alcance || Math.abs(c.y - j.y) > 3) return;
    const t = ctx.agora();
    if (t - (ultimaFlor.get(j.id) ?? -Infinity) < VARINHA.espera) return;
    ultimaFlor.set(j.id, t);
    if (ultimaFlor.size > 256) ultimaFlor.delete(ultimaFlor.keys().next().value as string);
    const r = (v: number) => Math.round(v * 100) / 100;
    ctx.espalhar({ e: 'baileFlor', quem: j.id, x: r(c.x), y: r(c.y), z: r(c.z) });
  }

  // ------------------------------------------------------------------ o cabide da Loja (T27)
  /**
   * A fantasia que cada criança vestia antes do primeiro cabide (tocar de novo volta ela). Vai
   * salva com o mundo (`ac`): recarregar não esquece o que ela vestia antes.
   */
  const antesDoCabide = new Map<string, FantasiaVestida | null>();
  {
    const ac = (ctx.salvo as { ac?: unknown } | undefined)?.ac;
    if (ac && typeof ac === 'object')
      for (const [id, f] of Object.entries(ac as Record<string, unknown>).slice(0, 256)) {
        if (id.length > 64) continue;
        antesDoCabide.set(id, f === null ? null : fantasiaVestida({ fantasia: f }));
      }
  }
  const daArara = (f: FantasiaVestida | null) =>
    !!f && ctx.plano.dentro.araras.some((a) => a.fantasia === f.id);
  function cabide(j: JogadorBaile, i: number): void {
    const a = ctx.plano.dentro.araras[i];
    if (!a || !pertoNoChao(a, j.x, j.y, j.z, ALCANCE_CABIDE)) return;
    const atual = fantasiaVestida(ctx.aparencia?.(j.id));
    if (atual?.id === a.fantasia) {
      // a mesma arara de novo: tira, e volta o que estava antes do primeiro cabide
      const f = antesDoCabide.get(j.id) ?? null;
      antesDoCabide.delete(j.id);
      ctx.espalhar({ e: 'baileCabide', quem: j.id, i, f, tirou: true });
      return;
    }
    // (de uma arara para outra, o "antes" continua o de antes da primeira)
    if (!antesDoCabide.has(j.id) || !daArara(atual)) antesDoCabide.set(j.id, atual);
    if (antesDoCabide.size > 256) antesDoCabide.delete(antesDoCabide.keys().next().value as string);
    ctx.espalhar({ e: 'baileCabide', quem: j.id, i, f: { id: a.fantasia, cor: 0 } });
    // (o passo "vestir" da n7 vem só daqui: vestir pela aparência não conta)
    festa.vestiu(j.id);
  }

  // ------------------------------------------------------------------ a torre num toque (T28)
  const caminho = caminhoDaTorre(ctx.plano);
  /** Quem está no passeio da torre e desde quando (relógio do núcleo). */
  const naTorre = new Map<string, number>();
  /** Quando cada criança desceu (a queda logo depois do passeio não machuca). */
  const desceu = new Map<string, number>();
  /** O começo do último passeio (a próxima criança começa pelo menos 1,5 s depois). */
  let ultimaTorre = -Infinity;
  function subirNaTorre(j: JogadorBaile): void {
    if (naTorre.has(j.id) || !pertoDoPeDaTorre(ctx.plano, j.x, j.y, j.z)) return;
    const desde = Math.max(ctx.agora(), ultimaTorre + ESPACO_TORRE);
    ultimaTorre = desde;
    naTorre.set(j.id, Math.round(desde * 1000) / 1000);
    ctx.sujar();
  }
  function largarDaTorre(id: string): void {
    const desde = naTorre.get(id);
    if (desde === undefined) return;
    naTorre.delete(id);
    // (só quem já tinha começado ganha a folga da queda; quem esperava a vez nem saiu do chão)
    if (desde <= ctx.agora()) {
      desceu.set(id, ctx.agora());
      if (desceu.size > 256) desceu.delete(desceu.keys().next().value as string);
    } else devolverAVez();
    ctx.sujar();
  }
  /**
   * Quem esperava a vez saiu da fila: quem vinha depois anda para a frente (cada um pelo menos
   * 1,5 s depois de quem já começou ou de quem está na frente).
   */
  function devolverAVez(): void {
    const t = ctx.agora();
    let antes = -Infinity;
    const esperando: [string, number][] = [];
    for (const [id, desde] of naTorre)
      if (desde <= t) antes = Math.max(antes, desde);
      else esperando.push([id, desde]);
    esperando.sort((a, b) => a[1] - b[1]);
    for (const [id] of esperando) {
      antes = Math.round(Math.max(t, antes + ESPACO_TORRE) * 1000) / 1000;
      naTorre.set(id, antes);
    }
    ultimaTorre = antes;
  }
  function cuidarDaTorre(): void {
    if (!naTorre.size) return;
    const t = ctx.agora();
    for (const [id, desde] of [...naTorre]) {
      const j = ctx.jogador(id);
      const f = t - (naTorre.get(id) ?? desde);
      if (!j || j.morto || f >= caminho.duracao) {
        largarDaTorre(id);
        continue;
      }
      // esperando a vez, saiu de perto do pé da escada: sai da fila e devolve a vez
      if (f < 0) {
        if (!pertoDoPeDaTorre(ctx.plano, j.x, j.y, j.z)) largarDaTorre(id);
        continue;
      }
      // foi para longe por outro caminho (pulou para um amigo): solta
      const l = lugarNaTorre(caminho, f);
      if (f > 1 && Math.hypot(j.x - l.x, j.z - l.z) > LONGE_DA_TORRE) largarDaTorre(id);
    }
  }
  /** As células do tubo (mundo), para quem volta ao mundo no meio do passeio. */
  const tubo = new Set(celulasDoTubo(ctx.plano).map(([x, y, z]) => `${x},${y},${z}`));

  // ------------------------------------------------------------------ os passeios (parte 3)
  // o trem (T33), com as cadeiras do parque da Vila; um lugar por vez: quem está no passeio da
  // torre (ou na fila dela) não senta, e quem está sentado não sobe na torre
  const passeios = criarPasseiosBaile({
    plano: ctx.plano,
    agora: ctx.agora,
    jogador: ctx.jogador,
    soltar: (id, onde) => ctx.soltar?.(id, onde),
    sentou: (id) => ctx.sentouNoPasseio?.(id),
    pode: (id) => !naTorre.has(id),
    espalhar: ctx.espalhar,
    sujar: ctx.sujar,
  });
  /** T34: quando cada criança foi tirada do laço por último (`tirarDoLaco`). */
  const tiradoDoLaco = new Map<string, number>();

  // ------------------------------------------------------------------ as missões n9 e n10 (T36)
  // os arcos de lanternas (a vassoura vem da aparência, como os patins da f4) e o tchau no túnel
  // (o lugar no trem é do núcleo: a janela é conferida pelo relógio)
  const voltas = criarVoltasDoBaile({
    plano: ctx.plano,
    salvo: ctx.salvo,
    agora: ctx.agora,
    jogadores: () => ctx.jogadoresMissoes?.() ?? [],
    jogador: (id) => ctx.jogadorMissoes?.(id),
    vassoura: (id) => (ctx.aparencia?.(id) as { vassoura?: unknown } | null | undefined)?.vassoura === true,
    sentado: (id) => passeios.sentado(id) || naTorre.has(id),
    noTunel: (id) => passeios.noTunel(id),
    evento: (id, chave) => ctx.evento?.(id, chave),
    espalhar: ctx.espalhar,
    sujar: ctx.sujar,
  });

  // ------------------------------------------------------------------ a devolução (T26)
  /**
   * O que a conversão dos mundos de antes tirou do caminho da parte 2 (os blocos e o que estava
   * dentro dos baús, fornalhas, geladeiras e fogões), esperando o dono voltar ao mundo (o id; ''
   * é o dono do mundo). Vai salvo até ele entrar: `[item, qtd]`, ou `[item, qtd, dur]` (a
   * ferramenta gasta volta como estava). A chave junta o item e o desgaste.
   */
  const devolver = new Map<string, Map<string, { item: string; qtd: number; dur?: number }>>();
  /** O item vale neste mundo (existe e é deste tema): um salvamento mexido não cria nada. */
  const valido = (item: string) => ctx.itemValido?.(item) ?? /^bloco:\d{1,3}$/.test(item);
  function porNaDevolucao(dono: string, item: string, qtd: number, dur?: number): void {
    if (!(qtd > 0) || !valido(item)) return;
    let m = devolver.get(dono);
    if (!m) devolver.set(dono, (m = new Map()));
    const k = dur === undefined ? item : `${item}#${dur}`;
    const t = m.get(k);
    m.set(k, { item, qtd: Math.min((t?.qtd ?? 0) + qtd, MAX_DEVOLVER), ...(dur !== undefined ? { dur } : {}) });
  }
  const s0 = (ctx.salvo ?? {}) as { v?: unknown; dv?: unknown };
  if (s0.dv && typeof s0.dv === 'object')
    for (const [dono, lista] of Object.entries(s0.dv as Record<string, unknown>).slice(0, 256)) {
      if (!Array.isArray(lista) || dono.length > 64) continue;
      for (const t of lista.slice(0, 256))
        if (Array.isArray(t) && typeof t[0] === 'string' && Number.isInteger(t[1]) && t[1] > 0)
          porNaDevolucao(dono, t[0], Math.min(t[1], MAX_DEVOLVER), Number.isInteger(t[2]) && t[2] > 0 ? t[2] : undefined);
    }
  /**
   * Até que versão a conversão já rodou neste mundo (0: nenhuma; 2: a parte 2; 3: o laço do trem
   * da parte 3). Uma versão maior, gravada por um núcleo mais novo, fica como está.
   */
  let versaoDentro = versaoDoDentro(s0.v);

  // ------------------------------------------------------------------ as missões n1 a n5 (T18)
  const missoes = criarMissoesDoBaile({
    plano: ctx.plano,
    salvo: ctx.salvo,
    agora: ctx.agora,
    jogadores: () => ctx.jogadoresMissoes?.() ?? [],
    jogador: (id) => ctx.jogadorMissoes?.(id),
    evento: (id, chave) => ctx.evento?.(id, chave),
    espalhar: ctx.espalhar,
    sujar: ctx.sujar,
  });

  // ------------------------------------------------------------------ as missões n6 a n8 (T29)
  const comConta = (j: JogadorMissoesBaile): JogadorFesta => ({
    ...j,
    progresso: (m: string) => j.progresso?.(m) ?? 0,
  });
  const festa = criarFestaDoBaile({
    plano: ctx.plano,
    agora: ctx.agora,
    jogadores: () => (ctx.jogadoresMissoes?.() ?? []).map(comConta),
    jogador: (id) => {
      const j = ctx.jogadorMissoes?.(id);
      return j ? comConta(j) : undefined;
    },
    aparencia: (id) => ctx.aparencia?.(id),
    evento: (id, chave) => ctx.evento?.(id, chave),
    espalhar: ctx.espalhar,
    sujar: ctx.sujar,
  });

  const toques = new Map<string, number[]>();
  function podeTocar(id: string): boolean {
    const t = ctx.agora();
    const l = (toques.get(id) ?? []).filter((x) => t - x < 1);
    if (l.length >= TOQUES_POR_SEGUNDO) {
      toques.set(id, l);
      return false;
    }
    l.push(t);
    toques.set(id, l);
    if (toques.size > 256) toques.delete(toques.keys().next().value as string);
    return true;
  }

  return {
    /** A cada passo (o núcleo chama com o número do passo). */
    passo(n: number): void {
      if (n % 20 === 0) cuidarDosMoradores();
      cuidarDoAbraco();
      compras.passo();
      missoes.passo(n);
      festa.passo(n);
      cuidarDaTorre();
      passeios.passo();
      voltas.passo();
    },
    /**
     * O comando `baile` (já saneado): comprar numa barraca da festa; a varinha; as missões; o
     * cabide da Loja e o pé da escada da torre.
     */
    comando(id: string, c: ComandoBaile): void {
      const j = ctx.jogador(id);
      if (!j || j.morto || !podeTocar(id)) return;
      if (c.a === 'comprar') compras.comando(id, c);
      else if (c.a === 'varinha') varinha(j, c);
      else if (c.a === 'cabide') cabide(j, c.i);
      else if (c.a === 'torre') {
        if (!passeios.sentado(id)) subirNaTorre(j);
      }
      // (parte 3: sentar no trem e sair dele)
      else if (c.a === 'sentar' || c.a === 'sair') passeios.comando(id, c);
      // (T36: o tchau aos fantasminhas, sentada no trem, na janela do túnel)
      else if (c.a === 'tchau') voltas.tchau(id);
      else if (c.a === 'orgao') {
        // (de perto do órgão; o limite de toques por segundo já passou)
        if (Number.isInteger(c.i) && c.i >= 0 && c.i < NOTAS_ORGAO && pertoNoChao(ctx.plano.dentro.orgao, j.x, j.y, j.z, ALCANCE_ORGAO))
          ctx.espalhar({ e: 'baileOrgao', quem: j.id, i: c.i });
      }
      // (T29: as frutas, o caldeirão, o espelho e os instrumentos das n6 a n8)
      else if (c.a === 'hortela' || c.a === 'maca' || c.a === 'caldeirao' || c.a === 'espelho') festa.comando(id, { a: c.a });
      else if (c.a === 'instrumento') festa.comando(id, { a: 'instrumento', i: c.i });
      else {
        missoes.comando(id, c as ComandoMissoesBaile);
        // (a uva da parreirinha vai para a mão como sempre; com a n6, acende a bolinha dela)
        if (c.a === 'uva') festa.uva(id);
      }
    },
    /** T18: a missão foi escolhida (ou escolhida de novo): o que é dela volta ao lugar. */
    preparar: (id: string, missao: string | null) => {
      missoes.preparar(id, missao);
      voltas.preparar(id, missao);
    },
    /**
     * T36: um gesto da roda que o núcleo aceitou (o limite de gestos já passou): o "acenar" vale o
     * tchau aos fantasminhas do túnel (a n10), sentada no trem.
     */
    gesto(id: string, g: string): void {
      if (g === 'acenar') voltas.tchau(id);
    },
    /** T18: o que a tela desta criança sabe da festa (o quadro); T28: quem está na torre. */
    vistaDe: (id: string): BaileVista => {
      const v = missoes.vistaDe(id);
      const fs = festa.vista();
      // (T29: o passo da n7 desta criança, para o guia e o cartão)
      const jm = ctx.jogadorMissoes?.(id);
      const dp = jm?.aberta(M_DESFILE) ? (jm.progresso?.(M_DESFILE) ?? 0) : undefined;
      // (parte 3: o trem e quem está sentado nos passeios)
      const pa = passeios.vista();
      return {
        ...v,
        // (T36: os arcos acesos e os desta criança, e a volta em que o tchau dela já contou)
        ...voltas.vistaDe(id),
        ...(naTorre.size ? { tr: Object.fromEntries(naTorre) } : {}),
        ...(fs ? { fs } : {}),
        ...(dp !== undefined ? { dp } : {}),
        ...(pa ? { pa } : {}),
      };
    },
    /**
     * T18: o que vai salvo com o mundo (`extras.baile`): as missões; T26: a marca da conversão
     * da parte 2 e os blocos esperando o dono.
     */
    salvar: () => {
      const m = missoes.salvar();
      // (T36: os arcos acesos da n9 e os de cada criança)
      const n9 = voltas.salvar();
      return {
        ...(Object.keys(m).length ? { m } : {}),
        ...(Object.keys(n9).length ? { n9 } : {}),
        ...(versaoDentro > 0 ? { v: versaoDentro } : {}),
        ...(antesDoCabide.size ? { ac: Object.fromEntries(antesDoCabide) } : {}),
        ...(devolver.size
          ? {
              dv: Object.fromEntries(
                [...devolver].map(([d, l]) => [d, [...l.values()].map((t) => (t.dur === undefined ? [t.item, t.qtd] : [t.item, t.qtd, t.dur]))]),
              ),
            }
          : {}),
      };
    },
    // ---------------------------------------------------------------- a parte 2 (T26 a T28)
    /** T26: a conversão dos mundos de antes já rodou (até a versão de agora)? */
    convertido: () => versaoDentro >= VERSAO_DENTRO_BAILE,
    /** T34: até que versão a conversão já rodou (0: nenhuma): a próxima começa dela. */
    versaoConvertida: () => versaoDentro,
    /**
     * T26: a conversão rodou; o que ela tirou espera o dono (`dono`: o id, '' o dono do mundo):
     * os blocos e o que estava dentro dos contêineres (com o desgaste das ferramentas).
     */
    converteu(tirados: readonly { dono: string; item: string; qtd: number; dur?: number }[]): void {
      versaoDentro = Math.max(versaoDentro, VERSAO_DENTRO_BAILE);
      for (const t of tirados) porNaDevolucao(t.dono, t.item, t.qtd, t.dur);
    },
    /**
     * T26: o que espera por quem entrou (e sai da espera): o que é dele e, se ele é o dono do
     * mundo, o que é do dono do mundo.
     */
    entregar(id: string, donoDoMundo: boolean): { item: string; qtd: number; dur?: number }[] {
      const out: { item: string; qtd: number; dur?: number }[] = [];
      for (const k of donoDoMundo ? [id, ''] : [id]) {
        const m = devolver.get(k);
        if (!m) continue;
        devolver.delete(k);
        out.push(...m.values());
      }
      return out;
    },
    /** T28: a criança está no passeio da torre (ou acabou de descer: a queda não machuca)? */
    naTorre(id: string): boolean {
      // (quem ainda espera a vez está no chão, ao pé da escada: a queda machuca como sempre)
      const desde = naTorre.get(id);
      if (desde !== undefined) return ctx.agora() >= desde;
      const d = desceu.get(id);
      return d !== undefined && ctx.agora() - d < FOLGA_QUEDA_TORRE;
    },
    /** T28: onde fica quem sai do mundo no meio do passeio (o pé da escada), ou null. */
    voltaDaTorre(id: string): [number, number, number] | null {
      return naTorre.has(id) ? ctx.plano.dentro.torre.pe : null;
    },
    /** T28: a posição salva cai no caminho da torre (no ar)? Então volta ao pé da escada. */
    noTuboDaTorre(x: number, y: number, z: number): [number, number, number] | null {
      const pe = ctx.plano.dentro.torre.pe;
      // (só no ar: no chão da sala e no gramado da saída, ela fica onde estava)
      if (y < pe[1] + 0.75) return null;
      return tubo.has(`${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`) ? pe : null;
    },
    /** T28: quem sai do mundo deixa o passeio (o "antes" do cabide fica, salvo com o mundo). */
    saiu(id: string): void {
      naTorre.delete(id);
      passeios.saiu(id);
      voltas.saiu(id);
      tiradoDoLaco.delete(id);
    },
    // ---------------------------------------------------------------- a parte 3 (T33)
    /** No passeio (o trem), ou acabou de descer: a queda não machuca. */
    noPasseio: (id: string): boolean => passeios.levado(id),
    /**
     * A posição que chega agora é a do lugar dela no passeio (sentada e perto do caminho da
     * cadeira)? Então vale mesmo longe da última: a aba voltou do segundo plano, a rede soluçou.
     */
    noLugarDoPasseio: (id: string, x: number, y: number, z: number): boolean => passeios.noLugar(id, x, y, z),
    /** Onde fica quem sai do mundo no meio do passeio (a estação), ou null. */
    voltaDoPasseio: (id: string): [number, number, number] | null => passeios.volta(id),
    /**
     * T34: a posição (salva, ou de quem entra) cai no laço do trem, dentro da cerca? Então fica na
     * estação, como no tubo da torre (ninguém fica preso dentro da cerca). T35: e dentro do
     * carrossel ou do balanço (as caixas deles), na saída do brinquedo do lado dela.
     */
    presoNoPasseio(x: number, y: number, z: number): [number, number, number] | null {
      const { trem: t, carrossel, balanco } = ctx.plano.passeios;
      if (presoNoLaco(t, x, y, z)) return [...t.saida];
      // (T36: e dentro de um poste ou da trave de um arco da n9, para a frente ou para trás dele)
      return foraDosBrinquedos(carrossel, balanco, x, y, z) ?? foraDosArcos(ctx.plano.passeios.arcos, x, y, z);
    },
    /**
     * Revisão de 7 dez: o lugar de nascer (só x e z, no chão da festa) que cai no laço do trem ou
     * dentro de um brinquedo (a cama dela estava no miolo e saiu na conversão 3) passa para a
     * saída dele; null quando está fora.
     */
    nascerForaDosPasseios(x: number, z: number): { x: number; z: number } | null {
      const { trem: t, carrossel, balanco, arcos } = ctx.plano.passeios;
      const y = t.trilho.y;
      const f = presoNoLaco(t, x, y, z) ? t.saida : (foraDosBrinquedos(carrossel, balanco, x, y, z) ?? foraDosArcos(arcos, x, y, z));
      return f ? { x: f[0], z: f[2] } : null;
    },
    /**
     * T34: quem pisa no laço sem estar no trem (pulou de cima de um bloco, pousou voando) volta à
     * estação: o lugar dela, ou null. Quem vai no trem, ou acabou de descer, não; e uma vez por
     * `ESPERA_LACO` (as posições de antes do salto ainda chegam).
     */
    tirarDoLaco(id: string, x: number, y: number, z: number): [number, number, number] | null {
      if (passeios.levado(id)) return null;
      const t = ctx.plano.passeios.trem;
      if (!presoNoLaco(t, x, y, z)) return null;
      const agora = ctx.agora();
      const antes = tiradoDoLaco.get(id);
      if (antes !== undefined && agora - antes < ESPERA_LACO) return null;
      tiradoDoLaco.set(id, agora);
      return [...t.saida];
    },
    /**
     * Revisão de 7 dez (o apontamento 1): logo depois de ir para a estação (até `ESPERA_LACO`), a
     * posição que chega ainda de dentro do laço é velha (já estava a caminho quando ela foi
     * levada): não vale. Antes, ela voltava a ser a posição da criança e a da estação, logo depois,
     * era recusada como salto: na nuvem, quem caía no laço ficava indo e voltando.
     */
    posicaoVelhaNoLaco(id: string, x: number, y: number, z: number): boolean {
      if (passeios.levado(id)) return false;
      const antes = tiradoDoLaco.get(id);
      if (antes === undefined || ctx.agora() - antes >= ESPERA_LACO) return false;
      return presoNoLaco(ctx.plano.passeios.trem, x, y, z);
    },
    /** Sentou no móvel: solta o passeio (um lugar por vez). */
    largarPasseio: (id: string): void => passeios.largar(id),
    /**
     * Revisão de 7 dez (o apontamento 5): montou no brinquedo de andar sentada num passeio. Desce
     * como quem pede para sair (na saída, do lado de fora da cerca); na fila da estação, só sai
     * dela.
     */
    sairDoPasseio: (id: string): void => passeios.comando(id, { a: 'sair' }),
    /** Testes: as n9 e n10 (os arcos acesos e os de cada criança). */
    voltas,
    /** Testes: o trem e os lugares. */
    passeios,
    /** Testes: quem está na torre. */
    torre: () => new Map(naTorre),
    /** Testes: as compras (os lanches a caminho). */
    compras,
    /** Testes: as missões (as portas abertas, o Tufinho e as cópias). */
    missoes,
    /** Um toque num morador (o núcleo chama no "falar"): no Bento, o abraço. */
    falou(id: string, c: Criatura): void {
      if (c.morador?.povoado === POVOADO_BAILE && c.morador.n === N_BAILE.bento) abracar(id, c);
    },
    /** Testes: o abraço de agora (quem, com qual morador, desde quando), ou null. */
    abraco: (): Readonly<AbracoAgora> | null => abraco,
    /** Testes: os moradores da festa à vista no núcleo. */
    moradores: () =>
      ctx
        .criaturas()
        .filter((c) => c.morador?.povoado === POVOADO_BAILE && c.estado !== 'morrendo'),
    /** Testes: onde fica cada morador. */
    lugares: (): readonly Lugar[] => lugares,
  };
}

export type BaileNucleo = ReturnType<typeof criarBaile>;
