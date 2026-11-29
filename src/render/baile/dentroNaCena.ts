/**
 * O lado de dentro dos três lugares da Noite das Fantasias na câmera (spec 027, parte 2): a
 * generalização do que a Casa anos 80 faz (`render/vila/casaNaCena.ts`), com a sala onde a
 * criança está (`dentroDoBaile`, puro, do plano):
 * - **o telhado some e a câmera sobe**: com a criança lá dentro, os blocos de cima do forro (o
 *   telhado e o beiral) e as paredes entre a câmera e a criança somem aos pedacinhos no desenho
 *   dos blocos, deixam de segurar a câmera e o dedo, e a câmera olha a sala de cima, como uma
 *   casinha de bonecas; na saída, tudo volta;
 * - **a câmera nunca dentro de parede**: com a criança lá dentro, a câmera fica dentro da sala
 *   (por cima, sem o telhado); o lado de fora das paredes segura;
 * - **a luz de dentro**: a luz do dia entra como lá fora (sem o telhado), e de noite a sala fica
 *   morna (a mesma conta do abajur da Casa anos 80).
 *
 * Só uma sala por vez usa os uniformes do desenho dos blocos (a criança está em uma só).
 */
import { dentroDoBaile, type PlanoBaile, type SalaBaile } from '../../world/noiteFantasias';
import type { PluginMundo } from '../materialMundo';
import { ABERTURA_NA_CASA } from '../vila/casaNaCena';
import { tapaACamera } from '../vila/casa';
import { pertoDoPeDaTorre, RAIO_ESCADA } from '../../jogo/torreBaile';

/** A distância da câmera à criança lá dentro (blocos). */
const ZOOM_NA_SALA = 4.6;
/** Até onde ela recua quando a lente fecha (deitado e no computador; o máximo da pinça). */
const ZOOM_MAXIMO_NA_SALA = 7;

/**
 * A inclinação da câmera lá dentro, mais de cima que na Casa anos 80: as salas daqui são
 * estreitas (a da Vovó tem 5 de fundo), e de lado a câmera saía da sala; de cima, ela fica em
 * cima da sala, como uma casinha de bonecas.
 */
// (t34: menos de cima: de 0,95, só se via o alto da cabeça, o corpo sumia embaixo dela e a lente
// aberta entortava a Vovó na beira da tela; de 0,6, o rosto e o corpo de três quartos, e a sala
// ainda inteira, com as paredes do lado da câmera cortadas)
const PITCH_NA_SALA = 0.6;
const PITCH_MINIMO_NA_SALA = 0.45;

/**
 * O telhado e as paredes somem (e voltam) de uma vez, num quadro: aos pedacinhos (o corte da Casa
 * anos 80), no meio do caminho eles viravam cacos e manchas com buracos para o céu.
 */
const DURA_CORTE = 0;
const VIRA = 2.4;
/** Até onde o corte do telhado vai além das paredes (o beiral). */
const BEIRAL = 2;
/** A parede do lado da câmera também sai quando a câmera chega a esta distância dela. */
const PERTO = 2.6;
/**
 * Desempenho (T31): lá dentro, o que fica fora da sala e além desta beirada (blocos), atrás das
 * paredes de pé, não é desenhado; e o leque da porta (o cosseno: uns 60° para cada lado) fica.
 */
const MARGEM_DE_FORA = 3;
/** Do lado da parede cortada (a da câmera), a beirada de fora que ainda aparece (blocos). */
const BEIRADA_DO_CORTE = 6;
/** O leque da porta (o cosseno: uns 40° para cada lado) e até onde se vê por ela, de cima. */
const LEQUE_DA_PORTA = 0.76;
const ALCANCE_DA_PORTA = 22;
/** 3ª rodada do portão: até onde da lente o bloco do mundo some (blocos; o chão, nunca). */
const RAIO_LENTE_BLOCOS = 1.2;
/** Na festa do palco, até onde (acima do piso dele) o que fica atrás da parede do fundo pode subir. */
const ALTO_ATRAS_DO_PALCO = 14;

/**
 * Portão da parte 2 (t32): a varanda coberta da Vovó (o toldinho listrado, 3 fileiras fora da
 * parede da porta) some junto com a parede da porta: de cima, a câmera de dentro ficava logo acima
 * dele, e o toldo enorme e borrado tomava o pé da tela em pé. Só na Vovó: no castelinho, a torre
 * fica do lado da porta e não pode sumir.
 */
const ALEM_DA_PORTA: Record<string, number> = { vovo: 2 };
/**
 * Portão da parte 2 (t32): a lente lá dentro nunca abre mais que isto na horizontal (rad, uns
 * 92°). Deitado (e no computador), a lente de sempre já passava de 110°, e as paredes tombavam em
 * funil e as janelas entortavam; a câmera recua na mesma conta e a sala continua inteira.
 */
const LARGURA_MAXIMA = 1.6;
/** A torre do castelinho: perto do pé da escada, a câmera baixa e olha pelo vão (a escada à vista). */
const PITCH_ESCADA = 0.42;
/** Provar a fantasia da arara: a criança vira de frente para a câmera, que chega perto e baixa. */
export const DURA_PROVA = 3;
const PITCH_PROVA = 0.22;
const ZOOM_PROVA = 2.9;
/** O caldeirão ao lado: o quanto a câmera gira de lado da linha da criança até ele (rad, uns 43°). */
const GIRO_DO_FOCO = 0.75;
/** t36: a inclinação da câmera mostrando o caldeirão (menos de cima que o resto da sala). */
const PITCH_FOCO = 0.46;
/**
 * t35: parada lá dentro, a câmera dá a volta devagar até ver o rosto de três quartos: este tanto de
 * lado da frente dela (rad, uns 35°), depois de `PARADA_ANTES` s parada, e na taxa `TAXA_ROSTO` (uns
 * 2 s, suave). Andando, ela volta a seguir as costas (o recentrar de sempre).
 */
const ROSTO_DE_LADO = 0.6;
const PARADA_ANTES = 0.8;
const TAXA_ROSTO = 1.4;
/** t35: perto da macieira, a câmera mais baixa e mais longe, olhando a copa de fora. */
const PITCH_MACIEIRA = 0.05;
const ZOOM_MACIEIRA = 6.5;
/** Depois de chegar no chão pelo escorregador, a criança fica enquadrada por mais este tempo (s). */
const ENQUADRA_CHEGADA = 2.5;

export interface DepsDentroNaCena {
  plano: PlanoBaile;
  plugins: PluginMundo[];
  jogador: { x: number; y: number; z: number };
  camera: {
    yaw(): number;
    pitch(): number;
    apontar(yaw: number, pitch: number): void;
    mexeuEm(): number;
    zoom(): number;
    definirZoom(d: number): void;
    /** Onde o olho da câmera está agora (mundo). */
    olho?(): { x: number; y: number; z: number };
    /** O campo de visão de sempre (vertical, rad), antes da abertura de dentro. */
    fov?(): number;
    /**
     * Inclina só a lente (rad, positivo olha mais para baixo) sem mexer onde a câmera está: a
     * criança sobe na tela. Baixar a câmera inteira a punha atrás do tablado do espelho.
     */
    inclinar?(rad: number, girar?: number): void;
  };
  /**
   * Portão da parte 2 (t32): onde os pés e o alto da cabeça da criança caem na tela (px), e a
   * faixa da tela livre da interface no meio (o topo, abaixo do que fica em cima, e a base, acima
   * dos botões, do controle de andar e da barra). No espelho, na prova da fantasia e na chegada do
   * escorregador, a lente inclina até a criança inteira caber nessa faixa.
   */
  criancaNaTela?(): { pes: number; cabeca: number; x?: number } | null;
  faixaLivre?(): { topo: number; base: number } | null;
  /** t38: onde o ponto (mundo) cai na tela (px), ou null fora dela. */
  naTela?(x: number, y: number, z: number): { x: number; y: number } | null;
  /** O corte nas malhas da sala (o forro e as paredes de `render/baile/dentro.ts`). */
  corte?(lugar: string | null, teto: number, paredes: readonly number[]): void;
  /** O passeio da torre agora (a criança subindo ou descendo), ou null. */
  naTorre?(): unknown;
  /**
   * Portão da parte 2 (t34): a coisa que a câmera mostra ao lado da criança (o caldeirão, na hora de
   * pôr as frutas), em (x, z), ou null.
   */
  foco?(): [number, number] | null;
  /**
   * t35: a macieira (x, z) quando a criança está perto dela com a n6 aberta, ou null: a copa é baixa,
   * e a câmera fica mais baixa e mais longe, olhando a copa de fora.
   */
  macieira?(): [number, number] | null;
  /** t35: o rumo do corpo da criança (o mesmo da câmera: a câmera de rumo `y` olha para as costas dela). */
  corpoYaw?(): number;
  /** A 1ª pessoa da 037 (o espelho passa para a 3ª enquanto está virado e volta depois). */
  primeiraPessoa?: { ligada(): boolean; ligar(sim: boolean): void };
}

/** O espelho mágico: quanto tempo a câmera fica virada para a criança (s). */
export const DURA_ESPELHO = 3.5;
/**
 * A inclinação da câmera no espelho: quase de frente para o rosto. (t33: um pouco de cima: a câmera
 * fica atrás da parede do espelho, e a meia-parede da sala, que não some, tapava os pés deitado)
 */
const PITCH_ESPELHO = 0.3;
/** Com a tela em pé (estreita), a câmera do espelho vai mais longe: a criança inteira, sem cortar o lado. */
const LONGE_ESPELHO_EM_PE = 1.45;
/** O passeio da torre: a câmera de fora, mais longe e mais baixa (3/4). */
// (t34: de fora da curva; t35: um pouco mais longe e mais alta, bem para o leste: a calha e a
// criança tomam a tela, e não a muralha)
const ZOOM_TORRE = 7;
/** Na descida, a câmera fica sempre deste tanto para o leste (o lado livre do escorregador). */
const LESTE_MINIMO = 0.85;
const PITCH_TORRE = 0.65;
/** t38: saindo pela janela do alto da torre para o escorregador. */
const PITCH_SAINDO = 0.95;
/** Na subida, por dentro do poço (com o corte): mais perto, a criança grande e a escada em volta. */
// (t36: de cima, dentro do poço: de lado, a câmera ficava presa na parede da torre, que tapava
// metade da tela em pé e deitado; de cima, ela fica no meio do poço, olhando a criança na escada,
// sem nada entre as duas, e a escada acima dos pés dela já some)
const ZOOM_SUBIDA = 3.6;
const PITCH_SUBIDA = 0.95;
/** A distância da câmera à criança no espelho (blocos). */
const ZOOM_ESPELHO = 2.3;
/**
 * A festa do palco: a câmera de frente para o palco. (Desempenho, T31, decisão do orquestrador: na
 * tela deitada e no computador, na distância de sempre, 5, e não mais 7: de 7, olhando para a
 * praça, ela pegava cinco moradores dançando inteiros. Em pé, a tela estreita só cabe a banda
 * inteira de 7; de 5 o Bento ficava fora do quadro.) Pelo formato da área visível.
 */
const zoomDaFesta = (): number => {
  const forma = typeof innerWidth === 'number' && innerHeight > 0 ? innerWidth / innerHeight : 0.5;
  return 5 + 2 * Math.max(0, Math.min(1, (1.25 - forma) / 0.6));
};
const PITCH_FESTA = 0.3;

export function ligarDentroDoBaile(d: DepsDentroNaCena) {
  /** A sala de agora (a de dentro, ou a última, enquanto o corte volta). */
  let sala: SalaBaile | null = null;
  let lugar: string | null = null;
  let k = 0;
  const kParede = [0, 0, 0, 0];
  let naSala = false;
  let antes: { zoom: number; pitch: number } | null = null;
  let entrouEm = -Infinity;
  /**
   * O espelho: a câmera vira para a criança (o "reflexo"), passa da 1ª para a 3ª pessoa e volta
   * depois de `DURA_ESPELHO` (ou quando ela anda).
   */
  let espelho: { yaw: number; zoom: number; rosto: number; desde: number; volta: { yaw: number; pitch: number; zoom: number }; pes: [number, number]; primeira: boolean } | null = null;
  let agora = 0;
  let naTorreAntes = false;
  let subindo = false;
  let noPasseio = false;
  let voltaTorre: { yaw: number; pitch: number; zoom: number } | null = null;
  /** A festa do palco desta criança: o rumo da câmera (de frente para o palco), ou null. */
  let festa: number | null = null;
  /** O desfile desta criança no palco (quem fica no lugar dela sai, com mais folga). */
  let desfileDela = false;
  /** A câmera de antes da festa (volta no fim dela, se a criança não mexeu). */
  let voltaFesta: { yaw: number; pitch: number; zoom: number; em: number } | null = null;
  /** A opacidade de cada morador lá dentro (some devagar e volta devagar). */
  const vultos = new Map<number, { a: number; em: number }>();
  /**
   * Provar a fantasia da arara (portão da parte 2, t32): a criança vira de frente para a câmera,
   * que chega perto e baixa, como no espelho; volta depois de `DURA_PROVA` ou quando ela anda.
   */
  let prova: { desde: number; volta: { pitch: number; zoom: number }; pes: [number, number]; primeira: boolean } | null = null;
  /** Quanto a lente está inclinada para enquadrar a criança acima da interface (rad; 0: nada). */
  let vista = 0;
  /** Quanto a lente gira de lado para a criança ficar no meio da largura (rad; só no espelho). */
  let giro = 0;
  /** t35: onde os pés estavam e desde quando ela está parada ali (o rosto de três quartos). */
  let paradaEm: { x: number; z: number; t: number } | null = null;
  /** t35: a câmera deu a volta para o rosto (e volta para as costas quando ela anda). */
  let girouRosto = false;
  /** t35: a câmera de antes da macieira (volta quando a criança sai de perto, se não mexeu). */
  let voltaMacieira: { pitch: number; zoom: number; em: number } | null = null;
  let pesMacieira: [number, number] | null = null;
  /** Quando a criança chegou no chão pelo escorregador (a câmera ainda a enquadra um pouco). */
  let chegouEm = -Infinity;
  /** Desde quando ela está perto do pé da escada da torre (a câmera baixa e olha pelo vão). */
  let escadaDesde: number | null = null;
  /** Desde quando há uma coisa para mostrar ao lado dela (o caldeirão), ou null. */
  let focoDesde: number | null = null;
  /** t38: no alto da subida, saindo da escada para a janela do escorregador. */
  let saindoDaTorre = false;
  /** t38: a coisa que a câmera está mostrando ao lado dela agora (o enquadrar a põe no meio), ou null. */
  let focoMostrado: [number, number] | null = null;
  /** A coisa do foco no quadro de antes. */
  let focoPonto: [number, number] | null = null;

  /**
   * As quatro paredes da sala (sul, norte, oeste, leste): a fileira de blocos da parede e mais
   * uma do lado de fora (o toldinho da vitrine da loja, colado na parede, virava uma caixa na
   * frente da câmera); do lado da porta da Vovó, também a varanda coberta (`ALEM_DA_PORTA`).
   */
  const paredesDe = (s: SalaBaile) => {
    const a = alemDe(s);
    return [
      { x0: s.x0 - 2, z0: s.z0 - 2 - a[0], x1: s.x1 + 2, z1: s.z0 - 1 },
      { x0: s.x0 - 2, z0: s.z1 + 1, x1: s.x1 + 2, z1: s.z1 + 2 + a[1] },
      { x0: s.x0 - 2 - a[2], z0: s.z0 - 2, x1: s.x0 - 1, z1: s.z1 + 2 },
      { x0: s.x1 + 1, z0: s.z0 - 2, x1: s.x1 + 2 + a[3], z1: s.z1 + 2 },
    ];
  };
  /** Quantas fileiras a mais saem além de cada parede (sul, norte, oeste, leste): só a da porta. */
  function alemDe(s: SalaBaile): [number, number, number, number] {
    const n = s === sala && lugar ? (ALEM_DA_PORTA[lugar] ?? 0) : 0;
    if (!n || !s.fundo) return [0, 0, 0, 0];
    // (a porta fica do lado oposto ao fundo)
    const [fx, fz] = s.fundo;
    return [fz > 0 ? n : 0, fz < 0 ? n : 0, fx > 0 ? n : 0, fx < 0 ? n : 0];
  }
  /** A caixa do corte do telhado (com o beiral, e a varanda do lado da porta). */
  function corteDe(s: SalaBaile): { x0: number; z0: number; x1: number; z1: number } {
    const a = alemDe(s);
    return { x0: s.x0 - BEIRAL - a[2], z0: s.z0 - BEIRAL - a[0], x1: s.x1 + BEIRAL + a[3], z1: s.z1 + BEIRAL + a[1] };
  }

  /** Os uniformes do desenho dos blocos para a sala `s` (uma vez, quando ela muda). */
  function usar(s: SalaBaile): void {
    const c = corteDe(s);
    for (const p of d.plugins) {
      p.casaDentro.set([s.x0 - 0.02, s.z0 - 0.02, s.x1 + 1.02, s.z1 + 1.02]);
      p.casaCorte.set([c.x0, c.z0, c.x1 + 1, c.z1 + 1]);
      // (a parede sai inteira, desde a primeira fileira: a vitrine de vidro da loja, embaixo, virava
      // uma caixa acesa na frente da câmera; a planta da sala fica desenhada pela meia-parede, que
      // é peça da sala)
      p.casaY[0] = s.y - 1 - 0.02;
      p.casaY[1] = s.teto;
      paredesDe(s).forEach((r, i) => p.casaParede.set([r.x0, r.z0, r.x1 + 1, r.z1 + 1], i * 4));
      // (a quinta parede, a do meio da Casa anos 80, não existe aqui)
      p.casaParede.set([1e9, 1e9, -1e9, -1e9], 16);
      p.casaParedeK[7] = 0;
    }
  }

  /** A célula é do telhado cortado ou de uma parede que sumiu (não segura a câmera nem o dedo)? */
  function cortado(x: number, y: number, z: number): boolean {
    const s = sala;
    if (!s || k <= 0.5) return false;
    const c = corteDe(s);
    if (y >= s.teto && x >= c.x0 && x <= c.x1 && z >= c.z0 && z <= c.z1) return true;
    if (y < s.y || y >= s.teto) return false;
    const ps = paredesDe(s);
    for (let i = 0; i < 4; i++) {
      const r = ps[i];
      if (kParede[i] > 0.5 && x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return true;
    }
    return false;
  }

  /**
   * O que segura a câmera com a criança lá dentro: a câmera fica dentro da sala (por cima dela,
   * sem telhado), nunca do lado de fora das paredes. true segura, false não segura (o que sumiu),
   * undefined a conta de sempre.
   */
  function seguraCamera(x: number, y: number, z: number): boolean | undefined {
    // (no passeio da torre, a câmera fica de fora, solta: a parede da torre não a puxa para o poço)
    // (no espelho também: ela passa pelo espelho e pela parede dele, que somem)
    if (naTorreAntes || espelho) return false;
    const s = sala;
    if (!s || k <= 0.5) return undefined;
    // (até um bloco além do beiral: mais longe, a câmera via o avesso do telhado da varanda)
    const L = BEIRAL + 1;
    const naCaixa = x >= s.x0 - L && x <= s.x1 + L && z >= s.z0 - L && z <= s.z1 + L;
    if (!naCaixa || y < s.y) return undefined;
    const noMiolo = x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1;
    // (fora do miolo, segura só embaixo, até 2 blocos do chão: a câmera não sai da sala pelo pé da
    // parede; mais alto, por cima da parede que sumiu, ela pode ir, e olha a sala de cima, como uma
    // casinha de bonecas: nas salas estreitas, presa na parede, ela ficava colada na criança)
    // (portão da parte 2: a parede que sumiu não segura nem embaixo: na porta, o raio da câmera
    // passava baixo por ela e prendia a câmera nas costas da criança, que tomava a tela)
    // (t38: e não passa da fileira da parede, até um pouco acima do telhado: na arara, perto da
    // parede, a câmera saía da loja e olhava de fora, por cima da fachada)
    // (do lado da porta, não: entrando, com a criança logo depois do vão, a câmera presa ali colava
    // na cabeça dela, e o cabelo tomava meia tela)
    const alemDaParede = x < s.x0 - 1 || x > s.x1 + 1 || z < s.z0 - 1 || z > s.z1 + 1;
    const [fx, fz] = s.fundo ?? [0, 0];
    const ladoDaPorta = (fz < 0 && z > s.z1 + 1) || (fz > 0 && z < s.z0 - 1) || (fx < 0 && x > s.x1 + 1) || (fx > 0 && x < s.x0 - 1);
    if (!noMiolo && alemDaParede && !ladoDaPorta && y < s.teto + 2) return true;
    if (!noMiolo) return cortado(x, y, z) ? false : y < s.y + 2;
    return cortado(x, y, z) ? false : undefined;
  }

  /** Quais paredes ficam entre a câmera e a criança (somem). */
  function paredesNaFrente(s: SalaBaile): boolean[] {
    const j = d.jogador;
    const yaw = d.camera.yaw();
    const atras = Math.cos(d.camera.pitch()) * d.camera.zoom() + 1.2;
    const cx = j.x - Math.sin(yaw) * atras;
    const cz = j.z - Math.cos(yaw) * atras;
    // (t38: só a parede que fica atrás da câmera, a que ela olha de costas: a do lado, perto dela num
    // canto, saía também, e pelo buraco se via o lado de fora da loja, na arara)
    const [vx, vz] = [Math.sin(yaw), Math.cos(yaw)];
    const atrasDela = [vz > 0.3, vz < -0.3, vx > 0.3, vx < -0.3];
    const perto = [cz < s.z0 + PERTO, cz > s.z1 + 1 - PERTO, cx < s.x0 + PERTO, cx > s.x1 + 1 - PERTO];
    return perto.map((p, i) => p && atrasDela[i]);
  }

  /**
   * Desempenho (T31): com a criança lá dentro, a caixa (x0, z0)-(x1, z1) fica atrás das paredes de
   * pé da sala, onde a câmera de dentro não a vê? Fora da sala e da beirada (`MARGEM_DE_FORA`),
   * longe do leque da porta (o vão, por onde se vê a rua) e do lado de uma parede que está de pé
   * (do lado da parede cortada, a da câmera, a beirada de fora aparece). O que fica atrás não é
   * desenhado: de cima, sem telhado, a câmera pegava a vila inteira em volta, que as paredes tapam.
   */
  function atrasDasParedes(x0: number, z0: number, x1: number, z1: number, y0?: number, y1?: number): boolean {
    const s = sala;
    if (!naSala && festa !== null && !noPasseio && !espelho) return atrasDoFundoDoPalco(x0, z0, x1, z1, y0, y1);
    if (!naSala || !s || k < 0.5 || noPasseio || espelho) return false;
    // (a distância da caixa até a sala, em x e em z)
    const gx = Math.max(0, s.x0 - x1, x0 - (s.x1 + 1));
    const gz = Math.max(0, s.z0 - z1, z0 - (s.z1 + 1));
    const longe = Math.max(gx, gz);
    if (longe <= MARGEM_DE_FORA) return false;
    // (do lado de uma parede cortada, a da câmera, a beirada de fora aparece embaixo na tela; mais
    // longe, fica atrás da câmera)
    const lados = [z1 < s.z0, z0 > s.z1 + 1, x1 < s.x0, x0 > s.x1 + 1];
    for (let i = 0; i < 4; i++) if (lados[i] && kParede[i] > 0.5 && longe <= BEIRADA_DO_CORTE) return false;
    // (no leque da porta, fica: pelo vão se vê a rua, até onde a câmera de cima alcança)
    if (s.porta && s.fundo) {
      const px = s.porta[0] + 0.5;
      const pz = s.porta[1] + 0.5;
      // (do meio do vão ao ponto da caixa mais perto dele e aos quatro cantos, com o sinal: se um
      // deles cai no leque e no alcance, a caixa aparece pelo vão)
      const pontos: [number, number][] = [
        [Math.min(Math.max(px, x0), x1), Math.min(Math.max(pz, z0), z1)],
        [x0, z0],
        [x1, z0],
        [x0, z1],
        [x1, z1],
      ];
      for (const [qx, qz] of pontos) {
        const vx = qx - px;
        const vz = qz - pz;
        const len = Math.hypot(vx, vz);
        if (len < 1e-3) return false;
        if (len <= ALCANCE_DA_PORTA && (vx * -s.fundo[0] + vz * -s.fundo[1]) / len > LEQUE_DA_PORTA) return false;
      }
    }
    return true;
  }

  /**
   * Desempenho (T31): na festa do palco, com a câmera de frente para ele, a caixa (x0, z0)-(x1, z1)
   * fica inteira escondida pela parede do fundo do palco? Cada canto da caixa (na altura dela, de
   * `y0` a `y1`; sem ela, do chão até bem acima dos telhados, `ALTO_ATRAS_DO_PALCO`), visto da
   * câmera, cai dentro da parede. O que fica atrás dela não é desenhado: a câmera da festa pegava a
   * vila inteira atrás do palco.
   */
  function atrasDoFundoDoPalco(x0: number, z0: number, x1: number, z1: number, y0?: number, y1?: number): boolean {
    const pl = d.plano.pontos.palco;
    const olho = d.camera.olho?.();
    // (a parede do fundo é a fileira logo atrás do piso; a margem de dentro, um tico de folga)
    const zf = pl.z0 - 1;
    if (!olho || olho.z <= pl.z0 || z1 >= zf - 0.5) return false;
    const fx0 = pl.x0 + 0.3;
    const fx1 = pl.x1 + 0.7;
    const fy0 = pl.y + 0.3;
    const fy1 = pl.y + 6.2;
    for (const x of [x0, x1])
      for (const z of [z0, z1])
        for (const y of [y0 ?? pl.y - 3, y1 ?? pl.y + ALTO_ATRAS_DO_PALCO]) {
          // (onde a linha do olho até o canto passa pelo plano da parede)
          const t = (zf - olho.z) / (z - olho.z);
          const px = olho.x + (x - olho.x) * t;
          const py = olho.y + (y - olho.y) * t;
          if (px < fx0 || px > fx1 || py < fy0 || py > fy1) return false;
        }
    return true;
  }

  /**
   * Quanto a lente muda lá dentro (vezes o campo de visão `fov`, vertical, rad): abre com a tela em
   * pé (a sala inteira na largura estreita) e nunca passa de `LARGURA_MAXIMA` na horizontal (na
   * tela deitada e no computador, fecha um pouco). Pelo formato da área visível.
   */
  function fatorDaLente(fov: number): number {
    const forma = typeof innerWidth === 'number' && innerHeight > 0 ? innerWidth / innerHeight : 0.5;
    const emPe = Math.max(0, Math.min(1, (1.25 - forma) / 0.6));
    const v = fov * (1 + (ABERTURA_NA_CASA - 1) * emPe);
    const vMax = 2 * Math.atan(Math.tan(LARGURA_MAXIMA / 2) / Math.max(0.1, forma));
    return Math.min(v, vMax) / fov;
  }
  /** t38: as coisas de tocar lá dentro (x, z): os instrumentos, as araras, o órgão, o espelho e o caldeirão. */
  const coisasDeTocar: [number, number][] = [
    ...d.plano.dentro.instrumentos.map((q): [number, number] => [q.x, q.z]),
    ...d.plano.dentro.araras.map((q): [number, number] => [q.x, q.z]),
    [d.plano.dentro.orgao.x, d.plano.dentro.orgao.z],
    [d.plano.dentro.espelho.x, d.plano.dentro.espelho.z],
    [d.plano.dentro.caldeirao[0], d.plano.dentro.caldeirao[2]],
  ];
  /** A criança está a até 2,2 blocos de uma coisa de tocar (de onde ela toca)? */
  const coisaDeTocarPerto = (x: number, z: number): boolean => coisasDeTocar.some(([cx, cz]) => Math.hypot(cx - x, cz - z) < 2.2);
  /** t38: o instrumento da banda a até 2,4 blocos dela (x, z), ou null. */
  function instrumentoPerto(x: number, z: number): [number, number] | null {
    for (const q of d.plano.dentro.instrumentos) if (Math.hypot(q.x - x, q.z - z) < 2.4) return [q.x, q.z];
    return null;
  }
  /** Com a lente de dentro mais fechada, quanto a câmera recua (1: nada) para ver o mesmo tanto. */
  function recuo(): number {
    const fov = d.camera.fov?.() ?? 1.22;
    const f = fatorDaLente(fov);
    return f < 1 ? Math.tan(fov / 2) / Math.tan((fov * f) / 2) : 1;
  }
  /** A distância da câmera lá dentro (recua com a lente mais fechada). */
  const zoomNaSala = (): number => Math.min(ZOOM_MAXIMO_NA_SALA, ZOOM_NA_SALA * recuo());

  /**
   * Portão da parte 2 (t32): a criança inteira acima da interface (os botões, o controle de andar,
   * a barra) e abaixo do que fica em cima: a lente inclina para baixo (ou volta) aos poucos até os
   * pés e a cabeça caberem na faixa livre da tela. Fora desses momentos, ela volta devagar.
   */
  function enquadrar(ativo: boolean, dt: number, centrar = false, junto?: [number, number, number] | null): void {
    if (!ativo || !centrar) {
      if (giro !== 0) giro = Math.abs(giro) < 0.005 ? 0 : giro * (1 - Math.min(1, dt * 4));
    }
    if (!ativo) {
      if (vista !== 0 || giro !== 0) {
        vista = Math.abs(vista) < 0.005 ? 0 : vista * (1 - Math.min(1, dt * 4));
        d.camera.inclinar?.(vista, giro);
      }
      return;
    }
    const t = d.criancaNaTela?.();
    const f = d.faixaLivre?.();
    const H = typeof innerHeight === 'number' ? innerHeight : 0;
    const W = typeof innerWidth === 'number' ? innerWidth : 0;
    if (!t || !f || H <= 0 || W <= 0) return;
    // (t33: no espelho, a criança no meio da largura: a câmera mira um pouco ao lado dela, por cima
    // do ombro, e na tela em pé, estreita, ela saía cortada na beira)
    if (centrar && t.x !== undefined) {
      const fov = d.camera.fov?.() ?? 1.22;
      const campo = fov * (k > 0.5 ? fatorDaLente(fov) : 1);
      const campoH = 2 * Math.atan((W / H) * Math.tan(campo / 2));
      // (t38: na festa do palco, o meio entre a criança e o colega da banda: os dois inteiros)
      const outro = junto ? d.naTela?.(junto[0], junto[1], junto[2]) : null;
      const meioX = outro ? (t.x + outro.x) / 2 : t.x;
      const erroX = meioX - W / 2;
      giro = Math.max(-0.4, Math.min(0.4, giro + (erroX / W) * campoH * Math.min(1, dt * 5)));
    }
    // (t34: a folga cobre a borda da moldura do espelho, que fica nessa mesma faixa)
    const folga = Math.max(26, (f.base - f.topo) * 0.06);
    // (sobe só até a cabeça encostar no topo, e desce só até os pés encostarem na base: se ela
    // não cabe inteira, a vista fica parada, sem balançar)
    const baixo = t.pes - (f.base - folga);
    const cima = f.topo + folga - t.cabeca;
    let erro = 0;
    if (baixo > 0 && cima < 0) erro = Math.min(baixo, -cima);
    else if (cima > 0 && baixo < 0) erro = -Math.min(cima, -baixo);
    // (um px de tela vale uns `campo / H` rad de lente; aos poucos)
    const fov = d.camera.fov?.() ?? 1.22;
    const campo = fov * (k > 0.5 ? fatorDaLente(fov) : 1);
    vista = Math.max(0, Math.min(0.5, vista + (erro / H) * campo * Math.min(1, dt * 5)));
    d.camera.inclinar?.(vista, giro);
  }

  return {
    cortado,
    seguraCamera,
    atrasDasParedes,
    /** Está dentro de um dos três lugares agora? (o nome, ou null) */
    dentro: (): SalaBaile | null => (naSala ? sala : null),
    /** O campo de visão abre lá dentro (a sala inteira na tela). */
    // (portão da parte 2: só com a tela em pé; deitada, a lente aberta entortava as paredes em
    // funil e os quadros, e a sala já cabe na largura. Pelo formato da área visível)
    // (t32: e, na tela deitada e no computador, a lente lá dentro até fecha um pouco: nunca passa
    // de `LARGURA_MAXIMA` na horizontal; a câmera recua na mesma conta, `zoomNaSala`)
    abertura: (fov = d.camera.fov?.() ?? 1.22) => k * fatorDaLente(fov) + (1 - k),
    /** Testes: quanto o telhado e cada parede já sumiram, e o espelho. */
    estado: () => ({
      k,
      paredes: [...kParede],
      dentro: naSala,
      yaw: d.camera.yaw(),
      pitch: d.camera.pitch(),
      espelho: espelho ? { yaw: espelho.yaw, desde: espelho.desde } : null,
      prova: prova ? { desde: prova.desde } : null,
      // (a fase da torre do último quadro, o mesmo do `k`: o passeio lido na hora do teste podia já
      // estar na subida um quadro antes do corte)
      subindo,
      foco: focoMostrado,
      sala: naSala ? lugar : null,
      vista,
    }),
    /**
     * Portão da parte 2 (t32): a criança vestiu a fantasia da arara: ela vira de frente para a
     * câmera, que chega perto e baixa (a fantasia de frente, como no espelho), e volta depois.
     */
    provar(): void {
      const j = d.jogador;
      const primeira = !!d.primeiraPessoa?.ligada();
      if (primeira) d.primeiraPessoa!.ligar(false);
      prova = {
        desde: agora,
        volta: prova?.volta ?? { pitch: d.camera.pitch(), zoom: d.camera.zoom() },
        pes: [j.x, j.z],
        primeira: prova?.primeira ?? primeira,
      };
    },
    /** Na prova da fantasia, o rumo do corpo (de frente para a câmera); null fora dela. */
    rostoNaProva: (): number | null => (prova && !espelho ? d.camera.yaw() + Math.PI : null),
    /**
     * A opacidade de um morador (a Vovó na sala, o Dudu no castelinho): lá dentro, quem fica
     * colado na câmera ou entre ela e a criança vira um vulto (o chapéu da Vovó tomava um quarto
     * da tela do celular); fora, sempre inteiro. Vai e volta devagar.
     */
    opacidadeDeMorador(id: number, x: number, y: number, z: number): number {
      const v = vultos.get(id) ?? { a: 1, em: agora };
      const dt = Math.min(0.1, Math.max(0, agora - v.em));
      v.em = agora;
      vultos.set(id, v);
      // (desempenho, T31: quem fica atrás das paredes de pé da sala não é desenhado: de cima, a
      // câmera de dentro pegava os moradores da vila inteira em volta, que as paredes tapam)
      if (atrasDasParedes(x - 0.5, z - 0.5, x + 0.5, z + 0.5, y, y + 2.3)) {
        v.a = 0;
        return 0;
      }
      const olho = d.camera.olho?.();
      const j = d.jogador;
      const caixa = { x0: x - 0.4, y0: y, z0: z - 0.4, x1: x + 0.4, y1: y + 1.9, z1: z + 0.4 };
      // (nas salas pequenas, a câmera de cima fica a uns 2 blocos de quem está do lado da criança:
      // até 2,6 blocos da lente, também vira vulto)
      const perto = olho
        ? Math.hypot(Math.max(caixa.x0 - olho.x, 0, olho.x - caixa.x1), Math.max(caixa.y0 - olho.y, 0, olho.y - caixa.y1), Math.max(caixa.z0 - olho.z, 0, olho.z - caixa.z1)) < 2.6
        : false;
      // (3ª rodada do portão: ninguém dentro da criança. Quem fica no lugar dela sai num fade; na
      // festa do palco, com mais folga: o Monstrinho, largo, no lugar do meio do desfile, saía das
      // costas e da cabeça dela)
      const colado = Math.hypot(x - j.x, z - j.z) < (desfileDela ? 2.6 : 0.8) && Math.abs(y - j.y) < 1.5;
      const some = colado || (naSala && k > 0.5 && !!olho && (perto || tapaACamera(caixa, olho, { x: j.x, y: j.y + 0.95, z: j.z })));
      // (some de vez, num fade rápido: o vulto meio transparente, com o contorno, lia como sujeira
      // na tela do celular)
      const alvo = some ? 0 : 1;
      v.a = Math.abs(alvo - v.a) < 0.02 ? alvo : v.a + (alvo - v.a) * Math.min(1, dt * 12);
      return v.a;
    },
    /** No espelho, o rumo do corpo (de frente para ele); null fora dele. */
    /** t38: saindo pela janela do alto da torre (a escada inteira some: ela passava rente à lente). */
    saindoDaTorre: (): boolean => saindoDaTorre,
    rostoNoEspelho: (): number | null => (espelho ? espelho.rosto : null),
    /**
     * Portão da parte 2: a festa do palco desta criança (`yaw`: o rumo da câmera, de frente para
     * o palco), ou null quando ela acaba ou a criança sai de perto. A câmera vira para o palco,
     * um pouco mais longe e mais baixa; no fim, volta a de antes.
     */
    festaNoPalco(yaw: number | null, desfile = false): void {
      festa = yaw;
      desfileDela = yaw !== null && desfile;
    },
    /** Na festa do palco, o rumo do corpo parado (de frente para a câmera), ou null. */
    rostoNaFesta: (): number | null => (festa !== null && !espelho && !noPasseio ? festa + Math.PI : null),
    /**
     * O toque no espelho mágico em (ex, ez), que olha para `dir`: a câmera vira para a criança,
     * de frente (ou de lado, se ela está colada no espelho). Devolve se virou.
     */
    espelho(ex: number, ez: number): boolean {
      const j = d.jogador;
      const dx = j.x - ex;
      const dz = j.z - ez;
      const dist = Math.hypot(dx, dz);
      if (dist > 6) return false;
      // (a câmera fica do lado do espelho, de frente para a criança: o "reflexo". Portão da parte
      // 2: colada no espelho, de lado, a criança saía de três quartos e cortada; agora a câmera
      // passa pelo espelho (que some) e pela parede dele (cortada, como a parede da frente),
      // sempre na mesma distância: a criança de frente, inteira e no meio, nas três telas)
      const yaw = Math.atan2(dx, dz);
      // (t32: com a lente de dentro mais fechada, deitado e no computador, um pouco mais longe)
      // (t33: e em pé mais longe, pelo formato da área visível)
      const forma = typeof innerWidth === 'number' && innerHeight > 0 ? innerWidth / innerHeight : 1;
      const emPe = Math.max(0, Math.min(1, (1.25 - forma) / 0.6));
      const zoom = ZOOM_ESPELHO * recuo() * (1 + (LONGE_ESPELHO_EM_PE - 1) * emPe);
      const primeira = !!d.primeiraPessoa?.ligada();
      if (primeira) d.primeiraPessoa!.ligar(false);
      espelho = {
        yaw,
        zoom,
        rosto: Math.atan2(ex - j.x, ez - j.z),
        desde: agora,
        volta: espelho?.volta ?? { yaw: d.camera.yaw(), pitch: d.camera.pitch(), zoom: d.camera.zoom() },
        pes: [j.x, j.z],
        primeira: espelho?.primeira ?? primeira,
      };
      return true;
    },
    /** Depois da física: dentro ou fora (o telhado, as paredes e a câmera). */
    depois(q: { t: number; dt: number; noite: number }): void {
      agora = q.t;
      const j = d.jogador;
      // (3ª rodada do portão: o bloco colado na lente some, acima do chão de quem anda; a copa
      // laranja e o batente, de perto, enchiam a tela)
      const olhoLente = d.camera.olho?.();
      for (const p of d.plugins) {
        if (olhoLente) p.lente.set([olhoLente.x, olhoLente.y, olhoLente.z, RAIO_LENTE_BLOCOS]);
        p.pisoLente = j.y + 0.6;
      }
      // o passeio da torre: a câmera de fora, em 3/4, do lado do escorregador (sem o corte de
      // dentro: o poço da torre conta como castelinho, e a câmera de cima ficava colada nela)
      // (na subida, por dentro do poço, vale o corte de dentro: a parede da torre some e a escada
      // em caracol aparece; na descida, pelo escorregador, a câmera de fora)
      const fase = (d.naTorre?.() as { fase?: string } | null)?.fase;
      const torre = fase === 'desce';
      subindo = fase === 'sobe';
      // (t38: no alto da subida, saindo da escada para a janela, a câmera já vai para fora, a de
      // descida: olhando do meio do poço, a parede da janela tomava a tela)
      const trr = d.plano.dentro.torre;
      saindoDaTorre =
        subindo && j.y > trr.alto - 0.3 && Math.hypot(j.x - trr.centro[0], j.z - trr.centro[1]) > RAIO_ESCADA + 0.3;
      naTorreAntes = torre || saindoDaTorre;
      // (a câmera de antes do passeio volta no fim dele)
      const passeio = !!fase;
      if (passeio !== noPasseio) {
        noPasseio = passeio;
        if (passeio) voltaTorre = { yaw: d.camera.yaw(), pitch: d.camera.pitch(), zoom: d.camera.zoom() };
        else if (voltaTorre) {
          d.camera.definirZoom(voltaTorre.zoom);
          // (t32: a de antes era a de dentro da sala, bem de cima; no gramado, na chegada do
          // escorregador, ela fica mais baixa, de frente)
          const fora = !dentroDoBaile(d.plano, j.x, j.y, j.z);
          d.camera.apontar(d.camera.yaw(), fora ? Math.min(voltaTorre.pitch, 0.45) : voltaTorre.pitch);
          voltaTorre = null;
        }
        // (t32: chegou no chão pelo escorregador: a câmera ainda a enquadra acima da interface)
        if (!passeio) chegouEm = q.t;
      }
      if (passeio) {
        // do sul, um tico para o leste, em 3/4: a torre no meio e o escorregador do lado (do lado
        // do escorregador, a calha ficava entre a câmera e a criança). Na subida, mais perto, com o
        // corte de dentro (a parede da torre da frente some, e a escada fica em volta dela); na
        // descida, de fora, mais longe
        // (t34: na descida, a câmera fica do lado de fora da curva, na linha do eixo da espiral até a
        // criança: de um rumo só, ela sumia entre a borda da calha e a muralha)
        // (só do lado livre, o leste: do lado do corpo do castelinho, a câmera de fora ficava em cima
        // da muralha)
        const [ex, ez] = d.plano.dentro.torre.eixo;
        const r = Math.hypot(j.x - ex, j.z - ez);
        const naCurva = (!subindo || saindoDaTorre) && r > 0.3;
        let [ox, oz] = naCurva ? [(j.x - ex) / r, (j.z - ez) / r] : [0, 0];
        if (naCurva && ox < LESTE_MINIMO) {
          ox = LESTE_MINIMO;
          oz = Math.sign(oz || 1) * Math.sqrt(1 - LESTE_MINIMO * LESTE_MINIMO);
        }
        // (t36: na subida, a câmera fica do lado do meio do poço: olhando de cima, para fora, ela cai
        // no meio dele, e não na parede)
        const [tcx, tcz] = d.plano.dentro.torre.centro;
        const yaw = subindo && !saindoDaTorre
          ? Math.atan2(j.x - tcx, j.z - tcz)
          : naCurva
            ? Math.atan2(-ox, -oz)
            : Math.atan2(-0.35, -1);
        const y = d.camera.yaw();
        let gira = Math.atan2(Math.sin(yaw - y), Math.cos(yaw - y));
        const kk = Math.min(1, q.dt * 3);
        gira *= kk;
        const p = d.camera.pitch();
        // (t38: saindo pela janela, mais de cima: a parede do corpo do castelinho, do lado, tapava
        // meia criança; de cima, ela aparece inteira em cima da calha)
        const [alvoP, alvoZ] = saindoDaTorre
          ? [PITCH_SAINDO, ZOOM_TORRE]
          : subindo
            ? [PITCH_SUBIDA, ZOOM_SUBIDA]
            : [PITCH_TORRE, ZOOM_TORRE];
        d.camera.apontar(y + gira, p + (alvoP - p) * kk);
        if (Math.abs(d.camera.zoom() - alvoZ) > 0.05) d.camera.definirZoom(alvoZ);
      }
      // a festa do palco (portão da parte 2): a câmera vira para o palco de frente, mais longe e
      // mais baixa (a criança, o Bento no bumbo e o palco inteiro), até a criança mexer na câmera;
      // no fim, a de antes volta (se ela não mexeu)
      const naFesta = festa !== null && !passeio && !espelho && !naSala;
      if (naFesta && !voltaFesta) voltaFesta = { yaw: d.camera.yaw(), pitch: d.camera.pitch(), zoom: d.camera.zoom(), em: q.t };
      if (naFesta && voltaFesta && d.camera.mexeuEm() < voltaFesta.em) {
        const y = d.camera.yaw();
        const gira = Math.atan2(Math.sin(festa! - y), Math.cos(festa! - y));
        const kk = Math.min(1, q.dt * 2.5);
        const p = d.camera.pitch();
        d.camera.apontar(y + gira * kk, p + (PITCH_FESTA - p) * kk);
        const zf = zoomDaFesta();
        if (Math.abs(d.camera.zoom() - zf) > 0.05) d.camera.definirZoom(zf);
      } else if (!naFesta && voltaFesta) {
        if (d.camera.mexeuEm() < voltaFesta.em) {
          d.camera.apontar(voltaFesta.yaw, voltaFesta.pitch);
          d.camera.definirZoom(voltaFesta.zoom);
        }
        voltaFesta = null;
      }
      // o espelho: vira devagar (meio segundo) e volta quando o tempo acaba ou a criança anda
      if (espelho) {
        const andou = Math.hypot(j.x - espelho.pes[0], j.z - espelho.pes[1]) > 0.6;
        if (andou || q.t - espelho.desde > DURA_ESPELHO) {
          if (!andou) d.camera.apontar(espelho.volta.yaw, espelho.volta.pitch);
          d.camera.definirZoom(espelho.volta.zoom);
          if (espelho.primeira) d.primeiraPessoa?.ligar(true);
          espelho = null;
        } else {
          const y = d.camera.yaw();
          let gira = espelho.yaw - y;
          gira = Math.atan2(Math.sin(gira), Math.cos(gira));
          const k = Math.min(1, q.dt * 9);
          const p = d.camera.pitch();
          d.camera.apontar(y + gira * k, p + (PITCH_ESPELHO - p) * k);
          // (mais perto da criança: encostada no espelho, a câmera via o tablado dourado enorme)
          if (Math.abs(d.camera.zoom() - espelho.zoom) > 0.05) d.camera.definirZoom(espelho.zoom);
        }
      }
      // a prova da fantasia (t32): a criança vira de frente para a câmera (`rostoNaProva`), que
      // chega perto e baixa; volta quando o tempo acaba ou a criança anda
      if (prova) {
        const andou = Math.hypot(j.x - prova.pes[0], j.z - prova.pes[1]) > 0.6;
        if (espelho || andou || q.t - prova.desde > DURA_PROVA) {
          if (!espelho) {
            if (!andou) d.camera.apontar(d.camera.yaw(), prova.volta.pitch);
            d.camera.definirZoom(prova.volta.zoom);
          }
          if (prova.primeira && !espelho) d.primeiraPessoa?.ligar(true);
          prova = null;
        } else {
          const p = d.camera.pitch();
          d.camera.apontar(d.camera.yaw(), p + (PITCH_PROVA - p) * Math.min(1, q.dt * 5));
          const z = ZOOM_PROVA * recuo();
          if (Math.abs(d.camera.zoom() - z) > 0.05) d.camera.definirZoom(z);
        }
      }
      // (no espelho, na prova e na chegada do escorregador, a criança inteira acima da interface)
      // (t38: e na festa do palco, com a câmera da festa: a criança e o Bento no bumbo inteiros, no
      // meio da largura, acima da interface)
      const festaComCamera = naFesta && !!voltaFesta && d.camera.mexeuEm() < voltaFesta.em;
      const bento = d.plano.pontos.postos.bento;
      // (t38: e perto do caldeirão ou de um instrumento, com a câmera de lado: a coisa e a criança
      // no meio da largura, a coisa à vista e longe da beira)
      const comFoco = focoMostrado !== null;
      enquadrar(
        !!espelho || !!prova || naTorreAntes || q.t - chegouEm < ENQUADRA_CHEGADA || festaComCamera || comFoco,
        q.dt,
        !!espelho || festaComCamera || comFoco,
        festaComCamera ? [bento[0], bento[1] + 1, bento[2]] : focoMostrado ? [focoMostrado[0], j.y + 0.8, focoMostrado[1]] : null,
      );
      // (t35: perto da macieira com a n6 aberta, a copa é baixa e a câmera ficava debaixo dela: mais
      // baixa e mais longe, ela olha a copa de fora; ao sair de perto, volta a de antes, se ela não
      // mexeu na câmera)
      const mac = !passeio && !espelho ? (d.macieira?.() ?? null) : null;
      if (mac && !voltaMacieira) voltaMacieira = { pitch: d.camera.pitch(), zoom: d.camera.zoom(), em: q.t };
      // (andando perto dela, a câmera volta a ajudar, mesmo que a criança tenha mexido nela antes:
      // a hortelã fica perto, e mexer lá desligava a ajuda na macieira)
      if (mac && voltaMacieira && pesMacieira && Math.hypot(j.x - pesMacieira[0], j.z - pesMacieira[1]) > 0.05) voltaMacieira.em = q.t;
      pesMacieira = mac ? [j.x, j.z] : null;
      if (mac && voltaMacieira && d.camera.mexeuEm() < voltaMacieira.em) {
        const p = d.camera.pitch();
        d.camera.apontar(d.camera.yaw(), p + (PITCH_MACIEIRA - p) * Math.min(1, q.dt * 2.5));
        if (Math.abs(d.camera.zoom() - ZOOM_MACIEIRA) > 0.05) d.camera.definirZoom(ZOOM_MACIEIRA);
      } else if (!mac && voltaMacieira) {
        if (d.camera.mexeuEm() < voltaMacieira.em) {
          d.camera.apontar(d.camera.yaw(), voltaMacieira.pitch);
          d.camera.definirZoom(voltaMacieira.zoom);
        }
        voltaMacieira = null;
      }
      // (na subida da torre, o corte do poço fica até a criança sair pela janela para o
      // escorregador: lá no alto ela passava do teto do poço, e o corte voltava no meio da subida)
      const onde = torre
        ? null
        : subindo
          ? { lugar: 'castelo' as const, sala: d.plano.dentro.torreDentro }
          : dentroDoBaile(d.plano, j.x, j.y, j.z);
      const dentroAgora = !!onde;
      // (o corte é de uma vez: a sala troca na hora, sem um quadro com o telhado de volta)
      if (onde && onde.sala !== sala) {
        sala = onde.sala;
        lugar = onde.lugar;
        usar(sala);
      }
      if (dentroAgora !== naSala) {
        naSala = dentroAgora;
        if (naSala) {
          antes = { zoom: d.camera.zoom(), pitch: d.camera.pitch() };
          entrouEm = q.t;
          // (mais perto que na Casa anos 80: de longe, na loja grande, a criança ficava pequenina
          // no fundo e as peças grandes do caminho, cortadas, tomavam a frente da tela)
          d.camera.definirZoom(zoomNaSala());
        } else if (antes) {
          d.camera.definirZoom(antes.zoom);
          d.camera.apontar(d.camera.yaw(), Math.min(d.camera.pitch(), Math.max(0.2, antes.pitch)));
          antes = null;
        }
      }
      // (portão da parte 2: no espelho, o telhado volta: a câmera baixa, de frente, via o céu por
      // cima das paredes, um vazio cor de pêssego no alto da tela)
      const alvo = naSala && onde?.sala === sala && !espelho ? 1 : 0;
      const anda = (de: number, para: number) =>
        DURA_CORTE <= 0 ? para : de + Math.sign(para - de) * Math.min(Math.abs(para - de), q.dt / DURA_CORTE);
      k = anda(k, alvo);
      const frente = naSala && sala ? paredesNaFrente(sala) : [false, false, false, false];
      for (let i = 0; i < 4; i++) kParede[i] = anda(kParede[i], frente[i] ? 1 : 0);
      if (!sala) return;
      // o forro e o que fica nas paredes (as malhas da sala) somem junto com os blocos
      d.corte?.(lugar, k, kParede);
      for (const p of d.plugins) {
        p.casaY[2] = k;
        // (de noite, a sala morna dos lampiões: nunca escura, mas de noite, não clara como de dia)
        p.casaY[3] = k > 0 || (naSala && espelho) ? q.noite : 0;
        p.casaNoite = 0.45 * q.noite;
        // (portão da parte 2: a rua de fora das paredes na penumbra, mais de dia; de noite ela já
        // é escura)
        p.casaFora = k * (0.42 - 0.22 * q.noite);
        p.casaParedeK.set(kParede, 0);
        p.casaParedeK[4] = 0;
      }
      // (t32: no pé da escada da torre, a câmera baixa e olha pelo vão: de cima, a parede da torre
      // tapava a escada em caracol. Só se a criança não mexer na câmera)
      // (só com a câmera olhando para o lado da torre: de costas para ela, a câmera ficaria na parede)
      const tr = d.plano.dentro.torre;
      const yc = d.camera.yaw();
      const paraTorre = (Math.sin(yc) * (tr.centro[0] - j.x) + Math.cos(yc) * (tr.centro[1] - j.z)) / Math.max(0.01, Math.hypot(tr.centro[0] - j.x, tr.centro[1] - j.z));
      const escada = naSala && lugar === 'castelo' && !subindo && paraTorre > 0.5 && pertoDoPeDaTorre(d.plano, j.x, j.y, j.z);
      if (escada && escadaDesde === null) escadaDesde = q.t;
      else if (!escada) escadaDesde = null;
      const olhaEscada = escadaDesde !== null && d.camera.mexeuEm() < escadaDesde;
      if (naSala && !espelho && !prova && !subindo) {
        const p = d.camera.pitch();
        if (olhaEscada) d.camera.apontar(d.camera.yaw(), p + (PITCH_ESCADA - p) * Math.min(1, q.dt * VIRA));
        else if (q.t - entrouEm < 1.6 && d.camera.mexeuEm() < entrouEm)
          d.camera.apontar(d.camera.yaw(), p + (PITCH_NA_SALA - p) * Math.min(1, q.dt * VIRA));
        else if (p < PITCH_MINIMO_NA_SALA && escadaDesde === null)
          d.camera.apontar(d.camera.yaw(), p + (PITCH_MINIMO_NA_SALA - p) * Math.min(1, q.dt * 4));
      }
      // (t34: perto do caldeirão com as três frutas, a câmera vira de lado, e o caldeirão fica ao lado
      // da criança, à vista; de trás dela, ele ficava atrás da cabeça. Só se ela não mexer na câmera)
      // (t38: e perto de um instrumento da banda: de trás dela, ele ficava atrás da criança)
      const f = naSala && !espelho && !prova ? (d.foco?.() ?? instrumentoPerto(j.x, j.z)) : null;
      // (uma coisa nova recomeça a conta: de um instrumento direto para outro, a ajuda continuava
      // desligada pela câmera mexida no primeiro)
      const outraCoisa = !!f && (!focoPonto || f[0] !== focoPonto[0] || f[1] !== focoPonto[1]);
      if (f && (focoDesde === null || outraCoisa)) focoDesde = q.t;
      else if (!f) focoDesde = null;
      focoPonto = f;
      focoMostrado = f && focoDesde !== null && d.camera.mexeuEm() < focoDesde ? f : null;
      if (f && focoDesde !== null && d.camera.mexeuEm() < focoDesde) {
        // (a lente gira para pôr a coisa e a criança no meio da largura: `enquadrar`)
        const alvo = Math.atan2(f[0] - j.x, f[1] - j.z) + GIRO_DO_FOCO;
        const y = d.camera.yaw();
        const gira = Math.atan2(Math.sin(alvo - y), Math.cos(alvo - y));
        // (t36: e menos de cima: de 0,6, a criança vista do alto parecia achatada)
        const p = d.camera.pitch();
        d.camera.apontar(y + gira * Math.min(1, q.dt * 3), p + (PITCH_FOCO - p) * Math.min(1, q.dt * 3));
      }
      // (t35: parada lá dentro, a câmera dá a volta devagar até o rosto de três quartos; andando,
      // volta a seguir as costas. Só se ela não mexer na câmera, e fora do caldeirão e da escada)
      if (!paradaEm || Math.hypot(j.x - paradaEm.x, j.z - paradaEm.z) > 0.15) paradaEm = { x: j.x, z: j.z, t: q.t };
      const corpo = d.corpoYaw?.();
      const quieta = q.t - paradaEm.t > PARADA_ANTES && d.camera.mexeuEm() < paradaEm.t + PARADA_ANTES;
      // (t38: nunca perto de uma coisa de tocar à frente dela, o instrumento, a arara, o órgão, o
      // espelho, o caldeirão: virada para o rosto, a câmera punha a coisa atrás dela, fora da tela,
      // bem na hora de tocar)
      if (naSala && quieta && corpo !== undefined && !espelho && !prova && !f && escadaDesde === null && q.t - entrouEm > 1.6 && !coisaDeTocarPerto(j.x, j.z)) {
        // (t38: dos dois lados possíveis, o que deixa a câmera mais perto do meio da sala: do outro,
        // ela ficava rente à parede, e a chaminé da Vovó tapava metade da tela e a Vovó)
        const s = sala!;
        const [mcx, mcz] = [(s.x0 + s.x1 + 1) / 2, (s.z0 + s.z1 + 1) / 2];
        const longe = Math.cos(d.camera.pitch()) * d.camera.zoom();
        const ondeFica = (a: number) => Math.hypot(j.x - Math.sin(a) * longe - mcx, j.z - Math.cos(a) * longe - mcz);
        const [a1, a2] = [corpo + Math.PI - ROSTO_DE_LADO, corpo + Math.PI + ROSTO_DE_LADO];
        const alvo = ondeFica(a1) <= ondeFica(a2) ? a1 : a2;
        const y = d.camera.yaw();
        const gira = Math.atan2(Math.sin(alvo - y), Math.cos(alvo - y));
        if (Math.abs(gira) > 0.01) d.camera.apontar(y + gira * Math.min(1, q.dt * TAXA_ROSTO), d.camera.pitch());
        girouRosto = true;
      } else if (girouRosto && corpo !== undefined && q.t - paradaEm.t < 0.3 && d.camera.mexeuEm() < q.t - 0.5) {
        // (andando de novo: a câmera volta para as costas dela, na mesma taxa suave)
        const y = d.camera.yaw();
        const gira = Math.atan2(Math.sin(corpo - y), Math.cos(corpo - y));
        if (Math.abs(gira) < 0.05) girouRosto = false;
        else d.camera.apontar(y + gira * Math.min(1, q.dt * TAXA_ROSTO * 1.5), d.camera.pitch());
      } else if (!naSala) girouRosto = false;
    },
  };
}

export type DentroNaCena = ReturnType<typeof ligarDentroDoBaile>;
