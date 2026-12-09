/**
 * O Trem das Risadas na tela (spec 027, parte 3, T34), portado do esboço aprovado (dono, 20 nov:
 * "agora ficou ótimo o trem"). A conta de onde está cada carro é de `src/jogo/tremBaile.ts` (o
 * relógio do mundo e a hora da partida que o núcleo guarda): todo mundo vê o trem no mesmo lugar.
 *
 * - **O laço:** o trilho de dormentes de madeira e trilhos escuros, a cerquinha baixa dos dois
 *   lados (fechada: da plataforma, um toque no trem senta) e o arco da estação, na beira da
 *   plataforma de pedrinha lilás, com a abóbora sorridente no alto.
 * - **O túnel curto e claro:** paredes de tábuas roxas com duas janelinhas redondas de cada lado,
 *   o teto em arco de ripas roxas e laranja com frestas para o céu, as bocas de arco grosso com
 *   as luzinhas, as lanterninhas acesas penduradas por dentro (nunca escuro) e a abóbora
 *   sorridente em cima da boca de entrada.
 * - **Os fantasminhas** sorridentes nas janelinhas e nas bocas, flutuando e acenando; quando o
 *   trem passa no túnel, acenam mais depressa.
 * - **A locomotiva-abóbora** com a chaminezinha e a fumacinha clara (que descansa no túnel e com a
 *   câmera a bordo), e os três vagõezinhos abertos (roxo, laranja e musgo), cada um com três
 *   bancos em fila (o esboço tinha um).
 *
 * Tudo só com o chão de todos os pedaços do laço desenhado (a regra do campo de visão) e com um
 * número fixo de malhas: nada é criado depois do começo.
 */
import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { InstancedMesh } from '@babylonjs/core/Meshes/instancedMesh';
import '@babylonjs/core/Meshes/instancedMesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { CreateCylinderVertexData } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { CreateSphere, CreateSphereVertexData } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { CreatePlane } from '@babylonjs/core/Meshes/Builders/planeBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { criarPlasticos, dadosAnel, dadosPlaca } from '../formas';
import { caixa as caixaSolida, Pecas } from '../solidos';
import { dadosRoda } from '../veiculosModelos';
import { modeloDeBloco } from '../blocosBrinquedo';
import { criarPaletaLuz } from '../vila/luzes';
import { perfilEstrela } from '../vila/ref';
import { montar, type Montado } from './bichos';
import { bicho } from '../../temas/rancho-alegre/criaturas';
import { COR_BAILE } from '../../temas/noite-das-fantasias/criaturas';
import type { PecaCriatura } from '../../temas/tipos';
import { Bloco } from '../../world/blocks';
import type { PlanoBaile, PlanoTrem } from '../../world/noiteFantasias';
import {
  CARROS_TREM,
  CERCA_TREM,
  PORTAL_TREM,
  TUNEL_TREM,
  andadoNoTrilho,
  carroDoTrem,
  cercaDoTrem,
  comprimentoDoTrilho,
  folgaNoTunel,
  frenteDoTrem,
  naJanelaDoTunel,
  pontoDoTrilho,
  tremAndando,
  tunelDoTrem,
} from '../../jogo/tremBaile';

type V3 = [number, number, number];

/** A moldura das bocas do túnel (blocos para fora de cada ponta): segura a câmera também. */
const BOCA_DO_TUNEL = 0.35;

/**
 * Portão visual da parte 3 (spec 027): a casca do túnel segura a câmera pelo ponto (as paredes,
 * o arco e a moldura das bocas), e o vão de dentro inteiro fica livre. A mesma casca de
 * `seguraCameraNoTunel` (a do núcleo, pela célula), sem arredondar: pela célula inteira, o vão
 * ficava com dois blocos de largura e o teto um bloco e meio abaixo do alto do arco, e a câmera a
 * bordo colava na criança (que ficava transparente, um véu na lente).
 */
export function cascaDoTunelNoPonto(p: PlanoTrem, x: number, y: number, z: number): boolean {
  const t = tunelDoTrem(p);
  const R = TUNEL_TREM.raio + TUNEL_TREM.espessura / 2;
  if (x < t.x0 - BOCA_DO_TUNEL || x > t.x1 + BOCA_DO_TUNEL) return false;
  const dz = z - t.z;
  const dy = y - t.y;
  if (Math.abs(dz) > R + 0.2 || dy > TUNEL_TREM.parede + R + 0.4) return false;
  return dy < 0 || folgaNoTunel(dz, dy) < 0;
}

/** As cores do trem (as da festa: o roxo, o laranja, o musgo e o creme do esboço). */
export const COR = {
  roxo: COR_BAILE.roxo,
  roxoEscuro: COR_BAILE.roxoEscuro,
  laranja: COR_BAILE.laranja,
  laranjaEscuro: COR_BAILE.laranjaEscuro,
  musgo: COR_BAILE.oliva,
  musgoClaro: COR_BAILE.olivaClaro,
  creme: COR_BAILE.creme,
  ouro: COR_BAILE.ouro,
  madeira: '#8a5a32',
  madeiraEscura: '#734a28',
  metal: '#3e3a48',
} as const;

export interface OpcoesTremNaTela {
  /** A malha do chunk está desenhada? */
  temMalha(cx: number, cz: number): boolean;
  /** A malha brilha no glow (as lanterninhas, o sorriso aceso, o farol). */
  brilha?(m: Mesh): void;
  /** A malha não brilha mas tapa o brilho do que fica atrás. */
  tapaOGlow?(m: Mesh): void;
  /** A malha fica fora do mapa do brilho (o halo morno das lanterninhas). */
  semBrilho?(m: Mesh): void;
}

export interface QuadroTrem {
  /** O relógio da tela (s): os fantasminhas e a fumacinha. */
  t: number;
  /** O relógio do núcleo agora (null: sem quadro da festa ainda; o trem fica na estação). */
  tNucleo: number | null;
  /** A partida da volta de agora (a vista `pa.tr`; sem ela, o trem nunca saiu). */
  partida: number | undefined;
  /** 0 de dia, 1 de noite. */
  noite: number;
  /** A criança desta tela vai sentada no trem (a câmera a bordo: sem fumacinha por cima). */
  aBordo: boolean;
  /** Onde ela vai sentada no trem (o lugar dela): o fantasminha da saída vai junto (`saidaJunto`). */
  voce?: { x: number; z: number } | null;
  /** A tela é mais larga que alta (o celular deitado e o computador). */
  deitada?: boolean;
}

export interface TremNaTela {
  quadro(q: QuadroTrem): void;
  /**
   * T36 (n10): o tchau de uma criança no túnel. O fantasminha mais perto de (x, z) e o da janelinha
   * de dentro acenam de volta, com os dois bracinhos lá em cima e um pulinho, por `RESPOSTA_TCHAU` s
   * (`t`: o relógio da tela).
   */
  responder(x: number, z: number, t: number): void;
  /** T36: onde está (no mundo) o fantasminha mais perto de (x, z): a mãozinha da dica toca nele. */
  fantasminhaPerto(x: number, z: number): V3 | null;
  /**
   * T36 (portão visual da parte 3): onde a mãozinha da dica toca no fantasminha da saída do túnel,
   * o que olha para quem vai no trem (no mundo): na barra do lençol, embaixo da carinha.
   */
  fantasminhaDaSaida(): V3 | null;
  /** Testes e fotos: o que está desenhado e onde. */
  estado(): {
    visivel: boolean;
    carros: { x: number; y: number; z: number; yaw: number }[];
    fumaca: number;
    /** Os puxões de fumaça que aparecem: onde estão e a idade de cada um (s). */
    puxoes: { x: number; y: number; z: number; idade: number }[];
    noTunel: boolean;
    acenoForte: boolean;
    /** T36: os fantasminhas que estão acenando de volta agora (o tchau). */
    respondendo: number[];
    malhas: number;
    /**
     * O fantasminha da saída (n10): a carinha (o meio e os quatro cantos), para onde ele olha e a
     * ponta do bracinho do aceno, no mundo.
     */
    saida: { carinha: V3[]; olha: V3; braco: V3 } | null;
  };
  descartar(): void;
}

// ------------------------------------------------------------------ o kit de peças

/** Giro (x, y, z) e lugar de uma peça, no jeito das peças do boneco. */
const mat = (c: V3, rot: V3 = [0, 0, 0], esc: V3 = [1, 1, 1]) =>
  Matrix.Compose(new Vector3(...esc), Quaternion.RotationYawPitchRoll(rot[1], rot[0], rot[2]), new Vector3(...c));

/**
 * Os gomos de uma bolinha pelo tamanho (o raio, blocos): as miúdas com menos, como nos bichos de
 * longe (T22). As contagens da T34 contra a `main`: as 142 bolinhas da cerquinha, as do sorriso
 * das abóboras, os enfeites dos vagões e os fantasminhas, com 10 a 12 gomos cada, eram mais da
 * metade dos triângulos do trem.
 */
export const gomos = (r: number): number => (r >= 0.2 ? 10 : r >= 0.1 ? 7 : r >= 0.05 ? 5 : 4);

/**
 * Um punhado de peças de brinquedo (caixas de quina redonda, cilindros e bolas) numa malha. (T35:
 * o carrossel de morcegos e o balanço de teia, `brinquedos.ts`, usam o mesmo kit.)
 */
export class Kit {
  readonly p = new Pecas();
  caixa(t: V3, c: V3, cor: string, b = 0.03, rot?: V3): void {
    const [w, h, d] = t;
    const vd = caixaSolida(-w / 2, w / 2, -h / 2, h / 2, -d / 2, d / 2, Math.min(b, w / 3, h / 3), Math.min(b, d / 3), cor, 1);
    vd.transform(mat(c, rot));
    this.p.add(vd);
  }
  cil(h: number, rb: number, rt: number, c: V3, cor: string, rot?: V3, lados = 14): void {
    const vd = CreateCylinderVertexData({ height: h, diameterBottom: rb * 2, diameterTop: rt * 2, tessellation: lados });
    vd.transform(mat(c, rot));
    this.p.add(vd, cor);
  }
  bola(r: number, c: V3, cor: string, esc: V3 = [1, 1, 1], rot?: V3, seg = gomos(r * Math.max(...esc))): void {
    const vd = CreateSphereVertexData({ diameter: r * 2, segments: seg });
    vd.transform(mat(c, rot, esc));
    this.p.add(vd, cor);
  }
  anel(diam: number, esp: number, c: V3, cor: string, rot?: V3): void {
    const vd = dadosAnel(diam, esp);
    vd.transform(mat(c, rot));
    this.p.add(vd, cor);
  }
  placa(perfil: Array<[number, number]>, esp: number, c: V3, cor: string, rot?: V3): void {
    const vd = dadosPlaca(perfil, esp);
    vd.uvs = null;
    vd.transform(mat(c, rot));
    this.p.add(vd, cor);
  }
  dados(vd: VertexData, m: Matrix, cor?: string): void {
    vd.transform(m);
    this.p.add(vd, cor);
  }
  get vazio(): boolean {
    return this.p.partes.length === 0;
  }
}

/** O fantasminha de lençol da festa, sem os bracinhos (eles são nós à parte, para acenar). */
function fantasminhaAcenando(): PecaCriatura[] {
  const corpo = '#f4f0ff';
  const barra = '#e4dafa';
  const b = bicho(1);
  b.bola(0.3, corpo, [1, 1.02, 0.95], [0, 0.58, 0], { brilho: 0.3 });
  b.bola(0.27, corpo, [1, 0.9, 0.92], [0, 0.38, 0], { brilho: 0.3 });
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * Math.PI * 2 + 0.3;
    b.bola(0.1, barra, [1, 0.9, 1], [Math.sin(t) * 0.19, 0.17, Math.cos(t) * 0.18], { brilho: 0.3 });
  }
  for (const s of [-1, 1]) {
    b.bola(0.05, '#2a2240', [0.85, 1.1, 0.45], [s * 0.1, 0.62, 0.27]);
    b.bola(0.017, '#ffffff', [1, 1, 0.5], [s * 0.1 + 0.016, 0.645, 0.29], { brilho: 0.3 });
    b.bola(0.04, '#ffb0c4', [1.4, 0.75, 0.3], [s * 0.19, 0.53, 0.25]);
  }
  // o sorriso aberto (o "oi!"): uma risca só, de bolinhas encostadas uma na outra (portão visual
  // da parte 3, M9: sete bolinhas separadas pareciam uma boca costurada)
  for (let i = 0; i <= 12; i++) {
    const u = -1 + i / 6;
    b.bola(0.017, '#5a3a7a', [1.25, 1, 0.5], [u * 0.075, 0.525 - 0.03 * (1 - u * u), 0.285]);
  }
  return b.fim().pecas;
}

/** O topo do trilho (os pés das rodas) e o raio das rodas. */
const RT = 0.145;
const RODA = 0.2;
/**
 * A beirada de cima das paredes do lado do vagão (no espaço do vagão, do chão do trilho): o meio
 * dela para o lado e o alto dela (onde as mãos de quem vai sentado se apoiam, `passeios.ts`).
 */
export const BEIRADA_VAGAO = { lado: 0.45, alto: RT + 0.5 + 0.46 + 0.035 } as const;
/** A chaminé na locomotiva (local): um tico para o lado (a câmera de bordo vê o trilho) e na frente. */
const XCH = 0.2;
const ZCH = 0.56;
/** A boca da chaminé (do chão do trilho): o alto do cano creme. */
const YCH = RT + 0.46 + 0.5 + 0.6 + 0.085;
/**
 * O ar que o trem arrasta: o puxão nasce na boca e fica para trás devagar, mais devagar que o
 * trem anda (parado, só sobe). Ele sai da boca de onde a chaminé estava `ARRASTO_FUMACA × idade`
 * s antes, seguindo o trilho: na vida dele, fica em cima da locomotiva e nunca chega nos vagões.
 */
const ARRASTO_FUMACA = 0.45;
/** O quanto o puxão sobe na vida dele (blocos). */
const SOBE_FUMACA = 0.95;

/**
 * A boca da chaminé no mundo no instante `t` (o relógio do núcleo), na volta que saiu em `vez`: o
 * mesmo lugar e o mesmo giro da locomotiva na tela (o nó gira em y: o +z dela vai para a frente
 * do trilho e o +x, para o lado).
 */
export function bocaDaChamine(p: PlanoTrem, t: number, vez: number): V3 {
  const l = carroDoTrem(p, 0, t, vez);
  const s = Math.sin(l.yaw);
  const c = Math.cos(l.yaw);
  return [l.x + XCH * c + ZCH * s, p.trilho.y + YCH, l.z - XCH * s + ZCH * c];
}
/** As janelinhas do túnel (do meio dele, em x), o raio e a altura do meio delas. */
export const JANELAS = [-1.7, 1.7] as const;
/**
 * As costelas do teto do túnel (do meio dele, ao comprido), onde as lanterninhas penduram: o
 * `fundo` (quanto descem do teto para dentro), a `largura` ao comprido e os gomos do arco.
 */
export const COSTELA_TUNEL = { x: [-2.6, 0, 2.6], fundo: 0.06, largura: 0.2, gomos: 9 } as const;
export const JR = 0.46;
export const JY = 1.25;
/** A largura das tiras das tábuas cortadas pela janela (a sobra de cada uma fica sob a moldura). */
const TIRA_JANELA = 0.05;
/**
 * A arruela creme da face de dentro de cada janelinha (portão visual da parte 3, M9): do raio da
 * janela (um tico para fora: a corda de cada gomo não entra no vão) até onde a escadinha das tiras
 * chega, fininha e rente à parede.
 */
export const ARRUELA_JANELA = { de: JR + 0.005, ate: JR + 0.08, esp: 0.012, gomos: 24 } as const;
/**
 * A moldura creme de fora de cada janelinha (um anel): o raio até o meio do tubo, o raio do tubo e
 * quanto ela fica para fora do meio da parede.
 */
export const MOLDURA_JANELA = { raio: JR + 0.03, tubo: 0.04, fora: 0.03 } as const;
/** O halo de uma lanterna apaga com a câmera a menos disto dela (blocos). */
const HALO_LONGE_DA_LENTE = 2.5;
/**
 * O fantasminha da saída do túnel (o da n10): logo depois da boca de saída, flutuando por cima
 * da cerquinha, de frente para o trem que vem lá de dentro.
 * - `lado`: do lado do miolo do laço (-z). A câmera a bordo passa um tico para o outro lado do
 *   trilho, e por isso o vê pelo vão da boca sem a beirada da parede na frente.
 * - `fora`: o meio dele fica isso para fora da boca de saída (`x0`), pelo trilho.
 * - `dz`: o meio dele fica isso do meio do trilho para o lado, na linha da cerquinha. Mais para
 *   dentro, o braço de quem passa no trem chegaria nele (a prova "FOLGA" de `tremFolga.test.ts`).
 * - `pe`: o pé dele, do trilho para cima: a carinha um tico acima da cabeça de quem passa sentado.
 *   Mais baixo, a cabeça da criança o tapava na tela em pé (a câmera vai atrás dela, de cima); com
 *   ele maior (2ª rodada), em 2,2 ela o tapava de novo bem quando ele ficava grande na tela.
 * - `vira`: de frente para a boca (+x), virado isso (rad) para o trilho.
 *
 * (Portão visual da parte 3, n10. Antes ele ficava numa janelinha da parede de dentro do túnel:
 * a câmera vai atrás da criança, pela linha do trilho, e via a janela quase de lado; da carinha
 * sobrava uma faixa branca. Na saída, ele fica bem na frente da câmera, de cara, com a boca
 * clarinha atrás.)
 */
export const FANTASMA_DA_SAIDA = { lado: -1, fora: 1.8, dz: 1.45, pe: 2.4, vira: 0.6 } as const;
/** O lado do miolo do laço, a partir do túnel (z): o que se vê do gramado e da estação. */
const MIOLO = -1;
/** O giro (y) do fantasminha da saída: de frente para a boca (+x), virado `vira` para o trilho. */
const GIRO_DA_SAIDA = Math.PI / 2 + FANTASMA_DA_SAIDA.lado * FANTASMA_DA_SAIDA.vira;
/** O ombro do aceno do fantasminha da saída: o do lado do trilho (0: o da direita dele, +x). */
const OMBRO_DA_SAIDA = FANTASMA_DA_SAIDA.lado > 0 ? 0 : 1;
/**
 * A escala do fantasminha da saída: maior que os das janelinhas (portão visual da parte 3, 2ª
 * rodada: com 0,95, no celular em pé a carinha não passava de uns 37 px de largura na passagem, e a
 * mãozinha só aparece com ela de `CARINHA_NA_TELA` ou mais).
 */
export const ESCALA_DA_SAIDA = 1.5;
/**
 * O aceno do fantasminha da saída (o giro do ombro de dentro, em z: 0 é o braço para cima): mais
 * em pé que o dos outros, para a mãozinha de pano não chegar em quem passa no trem. `meio ± amplo`
 * no aceno de sempre, e `tchau ± amplo` no tchau respondido (mais depressa).
 */
export const ACENO_DA_SAIDA = { meio: -0.1, amplo: 0.25, tchau: -0.2 } as const;
/**
 * A carinha do fantasminha (no desenho dele, antes da escala): o meio dos olhos, das bochechas e
 * da boca, e o quanto ela tem de largura e de altura.
 */
export const CARINHA = { y: 0.575, frente: 0.27, largura: 0.42, altura: 0.2 } as const;
/** O braço do desenho do fantasminha: o ombro (x de cada lado, y, z) e o comprimento até a ponta. */
const OMBRO_FANTASMA = { x: 0.25, y: 0.45, z: 0.05, ponta: 0.22 } as const;
/**
 * Logo abaixo da barra do lençol, na frente, no desenho do fantasminha: a ponta do dedo da
 * mãozinha encosta nele por baixo (3ª revisão: no meio da barra, a mão pendurada tapava a parte
 * de baixo do corpo; as bolinhas da barra descem até uns 0,08).
 */
const BARRA_FANTASMA: V3 = [0, 0.08, 0.17];
/** O fantasminha da saída é o último da lista dos fantasminhas do túnel. */
const DA_SAIDA = 3;
/**
 * Onde fica o fantasminha da saída do túnel (mundo; o meio dele, parado), o que olha para quem
 * passa no trem (a n10): a câmera a bordo vira um tico para cá na passagem.
 */
export function fantasminhaDaSaida(p: PlanoTrem): V3 {
  const t = tunelDoTrem(p);
  const { lado, fora, dz, pe } = FANTASMA_DA_SAIDA;
  return [t.x0 - fora, p.trilho.y + pe + 0.33, t.z + lado * dz];
}
/**
 * O fantasminha da saída vai junto do vagão da criança desta tela (a n10, portão visual da parte 3,
 * 3ª rodada: parado, a carinha dele ficava grande na tela só 1 s antes de a janela do túnel acabar,
 * e a criança de 3 anos não dava conta de tocar). Pelo trilho (blocos, na distância do trilho da
 * criança):
 * - `frente`: ele vai isso na frente dela; na tela em pé, estreita, mais longe (mais perto, ele
 *   saía pelo lado da tela); na deitada, baixa, mais perto (mais longe, a carinha não chegava a
 *   `CARINHA_NA_TELA`);
 * - `arranca`: sai do lugar dele com a criança `frente + arranca / 2` atrás e ganha a velocidade
 *   do trem nisso;
 * - `ate`: anda junto, pela reta e o começo da curva, do lado do miolo, e para devagar (no
 *   `arranca`) com a criança isso depois do lugar dele, um tico antes de a janela do túnel acabar
 *   (`JANELA_TUNEL.depois` - `FANTASMA_DA_SAIDA.fora`): ela passa por ele acenando;
 * - `sobe`: indo junto, flutua isso mais alto (na tela em pé, na curva, a cabeça da criança o
 *   tapava);
 * - `espera` depois de parar, sai voando para dentro do laço e para cima (`afasta`, `voa`, em
 *   `sai` blocos do trilho da criança), antes de a câmera, atrás dela, chegar onde ele parou (a
 *   conferência do trem: voltando pelo trilho, ele passava pela lente e tapava a criança); fora
 *   da janela, volta ao lugar dele.
 */
export const VAI_JUNTO = {
  frente: { emPe: 3, deitada: 1.1 },
  sobe: { emPe: 0.5, deitada: 0 },
  arranca: 1.4,
  ate: 8.2,
  espera: 0.8,
  sai: 1.6,
  afasta: 2.6,
  voa: 1.2,
} as const;
/** Uma rampa macia: 0 até 0, a parábola até `w` e depois a reta (`d - w / 2`). */
const rampa = (d: number, w: number): number => (d <= 0 ? 0 : d < w ? (d * d) / (2 * w) : d - w / 2);
/**
 * Onde o fantasminha da saída fica (o meio dele, mundo) e o giro dele, com a criança desta tela
 * sentada no trem em `u` (a distância no trilho do lugar dela: `andadoNoTrilho`; null: ela não
 * está no trem, e ele fica no lugar dele). Do lado do miolo, a `dz` do meio do trilho como parado,
 * e virado para o trilho do mesmo jeito. `deitada`: a tela mais larga que alta.
 */
export function saidaJunto(
  p: PlanoTrem,
  u: number | null,
  deitada = false,
): { x: number; y: number; z: number; giro: number; andou: number } {
  const [x0, y, z0] = fantasminhaDaSaida(p);
  const S = FANTASMA_DA_SAIDA;
  const giro0 = GIRO_DA_SAIDA;
  if (u === null) return { x: x0, y, z: z0, giro: giro0, andou: 0 };
  const J = VAI_JUNTO;
  const w = J.arranca;
  const frente = deitada ? J.frente.deitada : J.frente.emPe;
  const u0 = andadoNoTrilho(p, x0, z0 - S.lado * S.dz);
  // (d: o quanto ela já passou de onde ele sai; ele anda `trecho` e para com ela em `ate`)
  const d = u + frente + w / 2 - u0;
  const trecho = J.ate - w / 2 + frente;
  const fim = trecho + w + J.espera;
  const s = Math.min(1, Math.max(0, (d - fim) / J.sai));
  const k = s * s * (3 - 2 * s);
  const andou = rampa(d, w) - rampa(d - trecho, w);
  if (andou <= 0) return { x: x0, y, z: z0, giro: giro0, andou: 0 };
  const q = pontoDoTrilho(p, u0 + andou);
  // (o lado do miolo: o trilho virado um quarto de volta para dentro do laço)
  const nx = -q.dz;
  const nz = q.dx;
  const sobe = Math.min(1, andou / 2);
  const lado = S.lado * (S.dz + J.afasta * k);
  return {
    x: q.x - lado * nx,
    y: y + (deitada ? J.sobe.deitada : J.sobe.emPe) * sobe * sobe * (3 - 2 * sobe) + J.voa * k,
    z: q.z - lado * nz,
    giro: Math.atan2(-q.dx, -q.dz) + S.lado * S.vira,
    andou,
  };
}
/** T36: quanto tempo (s) o fantasminha acena de volta o tchau. */
export const RESPOSTA_TCHAU = 1.6;
/** O quanto os fantasminhas flutuam (para cima e para baixo) e o pulinho do tchau respondido. */
const FLUTUA = 0.06;
const PULINHO = 0.14;

/**
 * O fantasminha da saída no corte do trilho (a prova "FOLGA", `tremFolga.test.ts`): pontos da
 * casca do lençol e do bracinho do aceno, em todo o vaivém do aceno, do tchau e do giro, com o
 * quanto cada um fica do meio do trilho para o lado dele (`dz`) e a altura dele acima do trilho,
 * de `dy0` (lá embaixo na flutuação) a `dy1` (lá em cima, com o pulinho).
 */
export function silhuetaDaSaida(): { dz: number; dy0: number; dy1: number }[] {
  const desenho = fantasminhaAcenando();
  let base = Infinity;
  for (const q of desenho) base = Math.min(base, q.p[1] - q.t[1] / 2);
  const { lado, dz: dz0, pe } = FANTASMA_DA_SAIDA;
  const giro = GIRO_DA_SAIDA;
  const esc = ESCALA_DA_SAIDA;
  const J = ACENO_DA_SAIDA;
  // (os pontos de um elipsoide de tamanho t no meio c, por 6 x 12 direções)
  const casca = (c: V3, t: V3, giroOmbro: number | null): V3[] => {
    const r: V3[] = [];
    for (let i = 0; i <= 6; i++)
      for (let j = 0; j < 12; j++) {
        const a = (i / 6) * Math.PI;
        const b = (j / 12) * Math.PI * 2;
        let q: V3 = [c[0] + (Math.sin(a) * Math.cos(b) * t[0]) / 2, c[1] + (Math.cos(a) * t[1]) / 2, c[2] + (Math.sin(a) * Math.sin(b) * t[2]) / 2];
        if (giroOmbro !== null) {
          // (o braço: do ombro, girado em z)
          const [x, y] = [q[0], q[1]];
          q = [OMBRO_FANTASMA.x + x * Math.cos(giroOmbro) - y * Math.sin(giroOmbro), OMBRO_FANTASMA.y + x * Math.sin(giroOmbro) + y * Math.cos(giroOmbro), OMBRO_FANTASMA.z + q[2]];
        }
        r.push(q);
      }
    return r;
  };
  const pontos: V3[] = desenho.flatMap((q) => casca(q.p, q.t, null));
  // o bracinho do lado do trilho (o do aceno) em todo o vaivém (o outro fica do lado de fora); o
  // da esquerda dele (o ombro 1) é o da direita espelhado
  const espelho = OMBRO_DA_SAIDA === 1 ? -1 : 1;
  for (const [m, a] of [
    [J.meio, J.amplo],
    [J.tchau, J.amplo],
  ])
    for (let k = 0; k <= 8; k++)
      for (const [x, y, z] of casca([0, 0.1, 0], [0.128, 0.248, 0.128], m - a + (2 * a * k) / 8)) pontos.push([espelho * x, y, z]);
  const r: { dz: number; dy0: number; dy1: number }[] = [];
  for (const g of [giro - 0.12, giro, giro + 0.12])
    for (const [x, y, z] of pontos) {
      // (o giro em y, como o do Babylon: x local vai para (cos, -sen), z local para (sen, cos))
      const wz = (-x * Math.sin(g) + z * Math.cos(g)) * esc;
      const dy = pe + (y - base) * esc;
      r.push({ dz: dz0 + lado * wz, dy0: dy - FLUTUA, dy1: dy + FLUTUA + PULINHO });
    }
  return r;
}

export function criarTremNaTela(scene: Scene, plano: PlanoBaile, opcoes: OpcoesTremNaTela): TremNaTela {
  const p = plano.passeios.trem;
  const Y = p.trilho.y;
  const L = comprimentoDoTrilho(p);
  const tun = tunelDoTrem(p);
  const RA = TUNEL_TREM.raio;
  const HP = TUNEL_TREM.parede;
  const pl = criarPlasticos(scene, 'baile-trem');
  const matCorpo = pl.corVertice(0.3) ?? pl.cor('#ffffff', 0.3);
  // os fantasminhas no plástico deles: de noite não escurecem com o resto (no esboço aprovado eles
  // têm luz própria e ficam clarinhos nas janelas; no plástico do trem saíam cinza)
  const plFantasma = criarPlasticos(scene, 'baile-trem-fantasma');
  const matFantasma = plFantasma.corVertice(0.3) ?? plFantasma.cor('#ffffff', 0.3);
  const paleta = criarPaletaLuz(scene, 'baile-trem-luz');
  const todas: Mesh[] = [];
  const raizes: TransformNode[] = [];
  const corpo = (k: Kit, nome: string, pai: TransformNode | null): Mesh => {
    const m = new Mesh(nome, scene);
    k.p.juntar().applyToMesh(m);
    m.material = matCorpo;
    m.isPickable = false;
    m.receiveShadows = true;
    if (pai) m.parent = pai;
    opcoes.tapaOGlow?.(m);
    todas.push(m);
    return m;
  };
  /** As peças acesas (a cor sai da paleta: o brilho da noite sai da cor de cada uma). */
  const luzes = (k: Kit, nome: string, pai: TransformNode | null): Mesh | null => {
    if (k.vazio) return null;
    const m = new Mesh(nome, scene);
    const vd = k.p.juntar();
    paleta.aplicar(vd);
    vd.applyToMesh(m);
    m.material = paleta.material;
    m.isPickable = false;
    if (pai) m.parent = pai;
    opcoes.brilha?.(m);
    todas.push(m);
    return m;
  };

  // o halo morno das lanterninhas (só de noite), como o das lanternas do palco
  const texHalo = new DynamicTexture('baile-trem-halo', { width: 64, height: 64 }, scene, false);
  {
    const g = texHalo.getContext();
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,214,120,0.8)');
    gr.addColorStop(0.35, 'rgba(255,190,90,0.28)');
    gr.addColorStop(1, 'rgba(255,170,60,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    texHalo.update();
    texHalo.hasAlpha = true;
  }
  const matHalo = new StandardMaterial('baile-trem-halo', scene);
  matHalo.disableLighting = true;
  matHalo.emissiveTexture = texHalo;
  matHalo.opacityTexture = texHalo;
  matHalo.diffuseColor = Color3.Black();
  matHalo.specularColor = Color3.Black();
  matHalo.alphaMode = 1;
  matHalo.backFaceCulling = false;
  const halos: Mesh[] = [];
  const halo = (c: V3, tam: number) => {
    const m = CreatePlane(`baile-trem-halo${halos.length}`, { size: tam }, scene);
    m.material = matHalo;
    m.billboardMode = Mesh.BILLBOARDMODE_ALL;
    m.position.set(...c);
    m.isPickable = false;
    opcoes.semBrilho?.(m);
    halos.push(m);
    todas.push(m);
  };

  /**
   * A abóbora de brinquedo do jogo (o modelo de gomos) com o rosto da família da abóbora gigante
   * da praça: olhos redondos castanhos com o brilhinho, bochechas rosadas e o sorriso aceso. A raiz
   * fica no meio da abóbora (a base a 0,4 × lado abaixo); o rosto olha para +z.
   */
  const aboboraSorridente = (nome: string, lado: number, pai: TransformNode | null): TransformNode => {
    const raiz = new TransformNode(nome, scene);
    if (pai) raiz.parent = pai;
    for (const m of modeloDeBloco(scene, pl, Bloco.ABOBORA, `${nome}-modelo`, lado) ?? []) {
      m.parent = raiz;
      m.receiveShadows = true;
      m.isPickable = false;
      opcoes.tapaOGlow?.(m);
      todas.push(m);
    }
    const Lb = lado;
    const k = new Kit();
    const luz = new Kit();
    for (const s of [-1, 1]) {
      k.bola(0.085 * Lb, [s * 0.155 * Lb, 0.08 * Lb, 0.505 * Lb], '#3a1a0c', [1, 1.18, 0.5]);
      k.bola(0.027 * Lb, [(s * 0.155 - 0.03) * Lb, 0.12 * Lb, 0.545 * Lb], '#fff4e6', [1, 1, 0.5]);
      k.bola(0.06 * Lb, [s * 0.285 * Lb, -0.04 * Lb, 0.47 * Lb], '#f4a27a', [1, 0.7, 0.4], [0, s * 0.55, 0]);
    }
    for (let i = 0; i <= 12; i++) {
      const u = -1 + i / 6;
      luz.bola(0.034 * Lb, [u * 0.17 * Lb, (-0.1 - 0.07 * (1 - u * u)) * Lb, (0.565 - 0.08 * u * u) * Lb], '#ffcf4a');
    }
    corpo(k, `${nome}-rosto`, raiz);
    luzes(luz, `${nome}-sorriso`, raiz);
    return raiz;
  };

  // ================================================================ o laço (parado no mundo)
  const laco = new TransformNode('baile-trem-laco', scene);
  raizes.push(laco);
  const kLaco = new Kit();
  const luzLaco = new Kit();
  // ---------------------------------------------------------------- o trilho
  {
    // os dormentes de madeira a cada meio bloco
    for (let s = 0, i = 0; s < L - 0.1; s += 0.5, i++) {
      const q = pontoDoTrilho(p, s);
      kLaco.caixa([1.25, 0.07, 0.2], [q.x, Y + 0.035, q.z], i % 3 ? COR.madeira : COR.madeiraEscura, 0.025, [0, Math.atan2(q.dx, q.dz), 0]);
    }
    // os trilhos de metal escuro: inteiros nas retas, em pedacinhos que acompanham as curvas
    const { cx, cz, meio, raio } = p.trilho;
    for (const lado of [-0.45, 0.45])
      for (const zr of [cz - raio, cz + raio]) {
        const z = zr + (zr < cz ? lado : -lado);
        kLaco.caixa([2 * meio + 0.06, 0.075, 0.085], [cx, Y + 0.07 + 0.0375, z], COR.metal, 0.03);
      }
    const PASSO = 0.4;
    for (const [s0, s1] of [
      [2 * meio, 2 * meio + Math.PI * raio],
      [4 * meio + Math.PI * raio, L],
    ])
      for (let s = s0; s < s1 - 1e-6; s += PASSO) {
        const a = pontoDoTrilho(p, s);
        const b = pontoDoTrilho(p, Math.min(s + PASSO, s1));
        for (const lado of [-0.45, 0.45]) {
          const ax = a.x + a.dz * lado;
          const az = a.z - a.dx * lado;
          const bx = b.x + b.dz * lado;
          const bz = b.z - b.dx * lado;
          const comp = Math.hypot(bx - ax, bz - az) + 0.03;
          // (sem a quina redonda: 12 triângulos em vez de 60 em cada um dos 188 pedacinhos; no
          // metal escuro e fininho ela não aparece)
          kLaco.caixa([0.085, 0.075, comp], [(ax + bx) / 2, Y + 0.07 + 0.0375, (az + bz) / 2], COR.metal, 0, [
            0,
            Math.atan2(bx - ax, bz - az),
            0,
          ]);
        }
      }
  }
  // ---------------------------------------------------------------- a cerquinha
  {
    const H = CERCA_TREM.altura;
    const postes = new Set<string>();
    const poste = (x: number, z: number) => {
      const k = `${Math.round(x * 20)},${Math.round(z * 20)}`;
      if (postes.has(k)) return;
      postes.add(k);
      kLaco.caixa([0.13, H - 0.06, 0.13], [x, Y + (H - 0.06) / 2, z], COR.roxo, 0.04);
      kLaco.bola(0.075, [x, Y + H - 0.02, z], COR.laranja, [1, 0.85, 1]);
    };
    for (const { a, b } of cercaDoTrem(p)) {
      poste(a[0], a[1]);
      poste(b[0], b[1]);
      const comp = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
      for (const y of [0.32, 0.64])
        kLaco.caixa([0.06, 0.07, comp + 0.02], [(a[0] + b[0]) / 2, Y + y, (a[1] + b[1]) / 2], COR.creme, 0.025, [0, yaw, 0]);
    }
  }
  // ---------------------------------------------------------------- o arco da estação
  {
    const { x: px, z: pz, vao } = p.portal;
    const A = PORTAL_TREM.alto;
    const P = PORTAL_TREM.poste;
    for (const s of [-1, 1]) {
      const x = px + (s * vao) / 2;
      kLaco.caixa([P, A - 0.4, P], [x, Y + (A - 0.4) / 2, pz], COR.roxo, 0.05);
      // as faixas creme e o pé laranja
      for (const y of [0.9, 1.9]) kLaco.caixa([P + 0.04, 0.1, P + 0.04], [x, Y + y, pz], COR.creme, 0.03);
      kLaco.caixa([P + 0.1, 0.22, P + 0.1], [x, Y + 0.11, pz], COR.laranja, 0.05);
      // a lanterninha pendurada do lado de dentro de cada poste
      const lx = x - s * 0.34;
      kLaco.caixa([0.42, 0.06, 0.06], [x - s * 0.2, Y + 2.35, pz], COR.roxoEscuro, 0.02);
      kLaco.cil(0.2, 0.012, 0.012, [lx, Y + 2.22, pz], '#3a2c50');
      kLaco.caixa([0.2, 0.05, 0.2], [lx, Y + 2.1, pz], '#5a3a22', 0.02);
      kLaco.caixa([0.18, 0.04, 0.18], [lx, Y + 1.84, pz], '#5a3a22', 0.02);
      luzLaco.caixa([0.14, 0.2, 0.14], [lx, Y + 1.97, pz], '#ffd36a', 0.03);
      halo([lx, Y + 1.97, pz], 1.4);
    }
    // a viga em arco de tábuas (roxo e laranja), de um poste ao outro, com as luzinhas por baixo
    const SEG = 9;
    const rr = vao / 2;
    const base = A - 0.55 - rr * 0.35;
    for (let i = 0; i < SEG; i++) {
      const a0 = (i / SEG) * Math.PI;
      const a1 = ((i + 1) / SEG) * Math.PI;
      const am = (a0 + a1) / 2;
      const comp = 2 * rr * Math.sin((a1 - a0) / 2) + 0.03;
      const x = px - Math.cos(am) * rr;
      const y = Y + base + Math.sin(am) * rr * 0.35;
      kLaco.caixa([comp, 0.26, 0.32], [x, y, pz], i % 2 ? COR.laranja : COR.roxo, 0.05, [0, 0, Math.atan2(Math.cos(am) * 0.35, Math.sin(am))]);
      const cor = i % 2 ? '#ffd36a' : '#e6d4ff';
      luzLaco.bola(0.055, [x, y - 0.17, pz], cor);
    }
    // as estrelinhas douradas no arco, dos dois lados
    for (const s of [-1, 1])
      for (const dz of [-0.17, 0.17])
        kLaco.placa(perfilEstrela(0.11), 0.03, [px + s * rr * 0.55, Y + base + rr * 0.3, pz + dz], COR.ouro, [0, dz > 0 ? 0 : Math.PI, 0]);
    // a abóbora sorridente no meio do arco, olhando para quem chega (a praça, a -z)
    const topo = aboboraSorridente('baile-trem-portal-abobora', 0.62, laco);
    topo.position.set(px, Y + base + rr * 0.35 + 0.16 + 0.4 * 0.62, pz);
    topo.rotation.y = Math.PI;
  }
  // ---------------------------------------------------------------- o túnel curto e claro
  const fantasminhas: {
    m: Montado;
    x: number;
    y: number;
    z: number;
    giro: number;
    f: number;
    base: number;
    ombros: TransformNode[];
    /** T36: até quando (o relógio da tela) acena de volta o tchau. */
    resp: number;
  }[] = [];
  {
    const zc = tun.z;
    const { x0, x1 } = tun;
    const xm0 = (x0 + x1) / 2;
    const roxo = '#7a4aae';
    const TAB = 0.5;
    const n = Math.round((x1 - x0) / TAB);
    for (const lado of [-1, 1]) {
      const z = zc + lado * RA;
      for (let i = 0; i < n; i++) {
        const xm = x0 + (i + 0.5) * TAB;
        // (as paredes em dois roxos; o laranja fica no teto e nas bocas: nada de listra de circo)
        const cor = i % 2 ? roxo : COR.roxo;
        const lx = xm - xm0;
        // (portão visual da parte 3: as tábuas encostadas, sem fresta, para a parede não parecer
        // grade, e toda tábua que chega no círculo da janela é cortada: a janela fica aberta)
        const jan = JANELAS.find((j) => Math.abs(lx - j) < JR + TAB / 2);
        if (jan === undefined) {
          kLaco.caixa([TAB, HP, 0.12], [xm, Y + HP / 2, z], cor, 0.04);
          continue;
        }
        // (a tábua que cruza a janela: o pedaço fora do círculo inteiro, e o de dentro em tiras
        // finas, cada uma em dois pedaços, debaixo e em cima do círculo; a sobra de cada tira fica
        // por baixo da moldura)
        const xa = lx - TAB / 2;
        const xb = lx + TAB / 2;
        const ca = Math.max(xa, jan - JR);
        const cb = Math.min(xb, jan + JR);
        for (const [u0, u1] of [
          [xa, ca],
          [cb, xb],
        ])
          if (u1 - u0 > 1e-3) kLaco.caixa([u1 - u0, HP, 0.12], [xm0 + (u0 + u1) / 2, Y + HP / 2, z], cor, 0.04);
        const n = Math.max(1, Math.ceil((cb - ca) / TIRA_JANELA));
        for (let k = 0; k < n; k++) {
          const u0 = ca + ((cb - ca) * k) / n;
          const u1 = ca + ((cb - ca) * (k + 1)) / n;
          const perto = Math.max(0, Math.max(u0 - jan, jan - u1));
          const meia = Math.sqrt(Math.max(0, JR * JR - perto * perto));
          const y0 = JY - meia;
          const y1 = JY + meia;
          const xt = xm0 + (u0 + u1) / 2;
          kLaco.caixa([u1 - u0, y0, 0.12], [xt, Y + y0 / 2, z], cor, 0);
          kLaco.caixa([u1 - u0, HP - y1, 0.12], [xt, Y + (y1 + HP) / 2, z], cor, 0);
        }
      }
      // a moldura creme de cada janelinha e a viga de cima das paredes
      for (const j of JANELAS)
        kLaco.anel(MOLDURA_JANELA.raio * 2, MOLDURA_JANELA.tubo * 2, [xm0 + j, Y + JY, z + lado * MOLDURA_JANELA.fora], COR.creme, [Math.PI / 2, 0, 0]);
      // (portão visual da parte 3, M9: na face de dentro, a que a criança vê do trem, as pontas das
      // tiras ficavam em escadinha em volta da janela. Uma arruela creme fininha, rente à face,
      // cobre a escadinha sem fechar o vão nem ficar na frente do fantasminha, de lado)
      const { de, ate, esp, gomos } = ARRUELA_JANELA;
      for (const j of JANELAS)
        for (let s = 0; s < gomos; s++) {
          const a0 = (s / gomos) * 2 * Math.PI;
          const a1 = ((s + 1) / gomos) * 2 * Math.PI;
          kLaco.placa(
            [
              [de * Math.cos(a0), de * Math.sin(a0)],
              [ate * Math.cos(a0), ate * Math.sin(a0)],
              [ate * Math.cos(a1), ate * Math.sin(a1)],
              [de * Math.cos(a1), de * Math.sin(a1)],
            ],
            esp,
            [xm0 + j, Y + JY, z - lado * (TUNEL_TREM.espessura / 2 + esp / 2)],
            COR.creme,
          );
        }
      kLaco.caixa([x1 - x0 + 0.1, 0.12, 0.2], [xm0, Y + HP + 0.02, z], COR.creme, 0.04);
    }
    // o teto em arco: ripas ao comprido (roxo e laranja), com frestas abertas para o céu
    const RIPAS = 15;
    for (let i = 0; i < RIPAS; i++) {
      const a = ((i + 0.5) / RIPAS) * Math.PI;
      kLaco.caixa([x1 - x0, 0.1, 0.29], [xm0, Y + HP + Math.sin(a) * RA, zc + Math.cos(a) * RA], i % 2 ? COR.laranjaEscuro : COR.laranja, 0.04, [
        -(a - Math.PI / 2),
        0,
        0,
      ]);
    }
    // (portão visual da parte 3: com a câmera alta, só as ripas compridas do teto, de boca a boca,
    // ficavam esticadas no canto da tela, e o túnel parecia sem teto. Três costelas roxas por
    // dentro do arco, de uma parede à outra, onde as lanterninhas penduram: o teto se lê em
    // vãos, como o de um túnel de brinquedo. Rasas: a câmera e quem vai sentado passam longe)
    const { fundo, largura, gomos: gc } = COSTELA_TUNEL;
    const rc = RA - 0.05 - fundo / 2;
    for (const lx of COSTELA_TUNEL.x)
      for (let i = 0; i < gc; i++) {
        const a0 = (i / gc) * Math.PI;
        const a1 = ((i + 1) / gc) * Math.PI;
        const am = (a0 + a1) / 2;
        const comp = 2 * rc * Math.sin((a1 - a0) / 2) + 0.02;
        kLaco.caixa([largura, fundo, comp], [xm0 + lx, Y + HP + Math.sin(am) * rc, zc + Math.cos(am) * rc], COR.roxo, 0.03, [Math.PI / 2 - am, 0, 0]);
      }
    // as duas bocas: o arco grosso de tábuas, os pés de madeira e as luzinhas em volta
    for (const xb of [x0 - 0.05, x1 + 0.05]) {
      for (const lado of [-1, 1]) kLaco.caixa([0.3, HP + 0.05, 0.34], [xb, Y + (HP + 0.05) / 2, zc + lado * RA], COR.creme, 0.05);
      const SEG = 9;
      for (let i = 0; i < SEG; i++) {
        const a0 = (i / SEG) * Math.PI;
        const a1 = ((i + 1) / SEG) * Math.PI;
        const am = (a0 + a1) / 2;
        const rr = RA + 0.1;
        const comp = 2 * rr * Math.sin((a1 - a0) / 2) + 0.03;
        kLaco.caixa([0.32, 0.26, comp], [xb, Y + HP + Math.sin(am) * rr, zc + Math.cos(am) * rr], i % 2 ? COR.laranja : COR.roxo, 0.05, [
          Math.PI / 2 - am,
          0,
          0,
        ]);
        // (as luzinhas na beira de fora do arco: na de dentro, a câmera a bordo, rente ao teto,
        // passava a um palmo da do alto, um borrão aceso no canto da tela; portão visual da parte 3)
        // (portão visual da parte 3, 3ª rodada: rentes ao arco, de longe pareciam bolinhas soltas
        // no ar; cada uma tem o bocal roxo-escuro que a prende na tábua)
        const rs = RA + 0.265;
        kLaco.caixa([0.1, 0.075, 0.1], [xb, Y + HP + Math.sin(am) * rs, zc + Math.cos(am) * rs], '#3a2c50', 0.015, [Math.PI / 2 - am, 0, 0]);
        const rl = RA + 0.33;
        luzLaco.bola(0.055, [xb, Y + HP + Math.sin(am) * rl, zc + Math.cos(am) * rl], i % 2 ? '#ffd36a' : '#e6d4ff');
      }
    }
    // as lanterninhas acesas penduradas no teto, por dentro (o túnel nunca fica escuro), perto das
    // paredes: o meio fica livre para o trem e a chaminé. Todas do lado das janelinhas: do outro,
    // a câmera a bordo passa rente ao teto, e a do meio ficava a um palmo da lente (portão visual
    // da parte 3)
    for (const [lx, lz] of COSTELA_TUNEL.x.map((x) => [x, -1.0])) {
      const x = xm0 + lx;
      const z = zc + lz;
      const yTeto = Y + HP + Math.sqrt(RA * RA - lz * lz) - 0.06;
      kLaco.cil(0.32, 0.012, 0.012, [x, yTeto - 0.16, z], '#3a2c50');
      kLaco.caixa([0.22, 0.05, 0.22], [x, yTeto - 0.34, z], '#5a3a22', 0.02);
      kLaco.caixa([0.2, 0.04, 0.2], [x, yTeto - 0.62, z], '#5a3a22', 0.02);
      luzLaco.caixa([0.16, 0.24, 0.16], [x, yTeto - 0.48, z], '#ffd36a', 0.03);
      // (3ª rodada: menor, para a parede ao lado, a 0,45 da lanterna, não cortar o halo reto)
      halo([x, yTeto - 0.48, z], 0.9);
    }
    // a abóbora de rosto redondo em cima da boca de entrada, olhando para +x (de onde o trem vem)
    const topo = aboboraSorridente('baile-trem-tunel-abobora', 0.75, laco);
    topo.position.set(x1, Y + HP + RA + 0.22 + 0.4 * 0.75, zc);
    topo.rotation.y = Math.PI / 2;
    // os fantasminhas (portão visual da parte 3):
    // - um em cada janelinha da parede do miolo, a que se vê do gramado e da estação, de cara para
    //   quem olha de lá (na parede de fora do laço, as janelinhas ficam abertas, e quem vai no trem
    //   vê as árvores por elas);
    // - um na boca de entrada, espiando do lado, para quem olha de fora;
    // - e o da saída (`DA_SAIDA`, o da n10), espiando pela beirada da boca de saída, de frente
    //   para o trem que vem lá de dentro.
    const desenho = fantasminhaAcenando();
    let base = Infinity;
    for (const q of desenho) base = Math.min(base, q.p[1] - q.t[1] / 2);
    const meio = TUNEL_TREM.comprimento / 2;
    const S = FANTASMA_DA_SAIDA;
    const lugares: [number, number, number, number, number][] = [
      // (portão visual da parte 3, 3ª rodada: com 0,82, de fora, o pé passava por cima da moldura
      // e a moldura por cima da orelha; menores, eles cabem no vão dela)
      [xm0 + JANELAS[1], JY - 0.28, zc + MIOLO * (RA + 0.18), Math.PI - 0.15, 0.64],
      [xm0 + JANELAS[0], JY - 0.28, zc + MIOLO * (RA + 0.2), Math.PI + 0.15, 0.64],
      [xm0 + meio + 0.45, 0.25, zc + MIOLO * (RA + 0.25), Math.PI / 2 + 0.5, 0.95],
      [xm0 - meio - S.fora, S.pe, zc + S.lado * S.dz, GIRO_DA_SAIDA, ESCALA_DA_SAIDA],
    ];
    lugares.forEach(([x, y, z, giro, esc], i) => {
      // (o lençol redondinho como sempre; o rosto e a barra com menos gomos)
      const m = montar(scene, `trem-fantasminha${i}`, desenho, matFantasma, (r) => (r >= 0.2 ? 12 : gomos(r)));
      m.raiz.parent = laco;
      m.raiz.scaling.setAll(esc);
      for (const mm of m.malhas) {
        mm.receiveShadows = true;
        opcoes.tapaOGlow?.(mm);
        todas.push(mm);
      }
      // os bracinhos de pano: uma bolinha comprida presa num ombro (o nó gira em z: 0 aponta
      // para cima), no mesmo plástico e na mesma cor do corpo
      const ombros = [1, -1].map((s) => {
        const ombro = new TransformNode(`baile-trem-fantasminha${i}-ombro${s}`, scene);
        ombro.parent = m.raiz;
        ombro.position.set(s * OMBRO_FANTASMA.x, OMBRO_FANTASMA.y, OMBRO_FANTASMA.z);
        const b = CreateSphere(`baile-trem-fantasminha${i}-braco${s}`, { diameter: 0.16, segments: 8 }, scene);
        b.parent = ombro;
        b.scaling.set(0.8, 1.55, 0.8);
        b.position.set(0, 0.1, 0);
        const cor = Color3.FromHexString('#f4f0ff');
        const nv = b.getTotalVertices();
        const cores = new Float32Array(nv * 4);
        for (let k = 0; k < nv; k++) cores.set([cor.r, cor.g, cor.b, 1], k * 4);
        b.setVerticesData(VertexBuffer.ColorKind, cores);
        b.material = matFantasma;
        b.isPickable = false;
        opcoes.tapaOGlow?.(b);
        todas.push(b);
        return ombro;
      });
      fantasminhas.push({ m, x, y: Y + y, z, giro, f: i * 1.3, base: base * esc, ombros, resp: -Infinity });
    });
  }
  corpo(kLaco, 'baile-trem-laco-corpo', laco);
  luzes(luzLaco, 'baile-trem-laco-luz', laco);

  // ================================================================ a locomotiva e os vagões
  const carros: TransformNode[] = [];
  const rodas = (k: Kit, zs: number[], aro: string) => {
    for (const z of zs)
      for (const s of [-1, 1]) {
        k.dados(dadosRoda(), Matrix.Scaling(RODA, RODA, RODA * 0.75).multiply(Matrix.RotationY(Math.PI / 2)).multiply(Matrix.Translation(s * 0.47, RT + RODA, z)));
        k.cil(0.03, 0.08, 0.08, [s * 0.53, RT + RODA, z], aro, [0, 0, Math.PI / 2]);
      }
  };
  // ---------------------------------------------------------------- a locomotiva-abóbora
  {
    const no = new TransformNode('baile-trem-locomotiva', scene);
    const k = new Kit();
    const luz = new Kit();
    // o chassi e a saia laranja
    k.caixa([0.82, 0.24, 2.3], [0, RT + 0.34, 0], COR.roxoEscuro, 0.06);
    k.caixa([0.9, 0.08, 2.2], [0, RT + 0.28, 0], COR.laranja, 0.03);
    rodas(k, [-0.75, 0, 0.75], COR.laranja);
    // a biela creme ligando as rodas de cada lado
    for (const s of [-1, 1]) k.caixa([0.04, 0.05, 1.6], [s * 0.565, RT + RODA + 0.06, 0], COR.creme, 0.02);
    // o para-choque da frente, o limpa-trilho em cunha e o farolzinho
    k.caixa([0.95, 0.14, 0.12], [0, RT + 0.3, 1.18], COR.laranja, 0.05);
    for (let i = 0; i < 4; i++) k.caixa([0.8 - i * 0.16, 0.06, 0.08], [0, RT + 0.16 - i * 0.03, 1.27 + i * 0.03], COR.roxoEscuro, 0.02);
    luz.bola(0.07, [0, RT + 0.5, 1.2], '#fff1b0');
    k.cil(0.06, 0.1, 0.1, [0, RT + 0.5, 1.15], COR.creme, [Math.PI / 2, 0, 0]);
    // a cabine de trás (roxa, janelas creme, telhado musgo de beira redonda)
    const zc = -0.62;
    k.caixa([0.92, 0.12, 0.92], [0, RT + 0.52, zc], COR.roxoEscuro, 0.04);
    for (const s of [-1, 1]) {
      k.caixa([0.09, 0.78, 0.86], [s * 0.42, RT + 0.97, zc], COR.roxo, 0.04);
      k.caixa([0.1, 0.32, 0.4], [s * 0.43, RT + 1.08, zc + 0.02], COR.creme, 0.05);
      k.caixa([0.11, 0.24, 0.32], [s * 0.43, RT + 1.08, zc + 0.02], '#d9c8f2', 0.04);
    }
    k.caixa([0.92, 0.78, 0.09], [0, RT + 0.97, zc - 0.42], COR.roxo, 0.04);
    k.caixa([0.92, 0.36, 0.09], [0, RT + 0.76, zc + 0.42], COR.roxo, 0.04);
    for (const s of [-1, 1]) k.caixa([0.1, 0.44, 0.09], [s * 0.41, RT + 1.15, zc + 0.42], COR.roxo, 0.04);
    k.caixa([1.12, 0.1, 1.12], [0, RT + 1.41, zc], COR.musgo, 0.05);
    k.caixa([0.96, 0.08, 0.96], [0, RT + 1.49, zc], COR.musgoClaro, 0.04);
    // a chaminezinha em cima da frente da abóbora, de boca larga creme (o pé entra na casca)
    const yb = RT + 0.46 + 0.5;
    k.cil(0.58, 0.1, 0.12, [XCH, yb + 0.29, ZCH], '#3a2c50');
    k.cil(0.1, 0.17, 0.15, [XCH, yb + 0.6, ZCH], COR.creme);
    corpo(k, 'baile-trem-locomotiva-corpo', no);
    luzes(luz, 'baile-trem-locomotiva-luz', no);
    // a caldeira: a abóbora de brinquedo de rosto redondo e doce, com o sorriso aceso, para a frente
    const cald = aboboraSorridente('baile-trem-caldeira', 1.08, no);
    cald.position.set(0, RT + 0.46 + 0.4 * 1.08, 0.42);
    carros.push(no);
    raizes.push(no);
  }
  // ---------------------------------------------------------------- os três vagõezinhos abertos
  const CORES_VAGAO = [COR.roxo, COR.laranja, COR.musgo];
  const VAGAO = CARROS_TREM.comprimentoVagao;
  CORES_VAGAO.forEach((cor, i) => {
    const no = new TransformNode(`baile-trem-vagao${i}`, scene);
    const k = new Kit();
    const borda = i === 1 ? COR.roxo : COR.creme;
    const enfeite = i === 1 ? COR.roxo : COR.laranja;
    k.caixa([0.82, 0.12, VAGAO], [0, RT + 0.42, 0], COR.roxoEscuro, 0.04);
    rodas(k, [-1.15, 0, 1.15], i === 1 ? COR.roxo : COR.laranja);
    // a banheira aberta: o fundo e as quatro paredes, com a beirada redonda por cima
    const yF = RT + 0.5;
    const H = 0.46;
    k.caixa([0.98, 0.08, VAGAO - 0.04], [0, yF, 0], cor, 0.03);
    for (const s of [-1, 1]) {
      k.caixa([0.08, H, VAGAO - 0.04], [s * 0.45, yF + H / 2, 0], cor, 0.035);
      k.caixa([0.98, H, 0.08], [0, yF + H / 2, s * (VAGAO / 2 - 0.06)], cor, 0.035);
      k.caixa([0.12, 0.07, VAGAO], [s * BEIRADA_VAGAO.lado, yF + H, 0], borda, 0.03);
      k.caixa([1.02, 0.07, 0.12], [0, yF + H, s * (VAGAO / 2 - 0.06)], borda, 0.03);
      // os enfeites de cada lado: bolinhas de abóbora, uma por banco
      for (const zl of CARROS_TREM.lugares) {
        k.bola(0.09, [s * 0.5, yF + H * 0.5, -zl - 0.42], enfeite, [0.4, 0.85, 1]);
        k.bola(0.03, [s * 0.5, yF + H * 0.5 + 0.09, -zl - 0.42], COR.musgo, [0.6, 1, 0.6]);
      }
    }
    // os três bancos de madeira (assento e encosto), um por lugar: o boneco sentado fica com o
    // fundo da calça no assento e as costas no encosto (`CARROS_TREM.lugares`, para trás)
    const yA = CARROS_TREM.banco;
    for (const zl of CARROS_TREM.lugares) {
      const z = -zl - 0.06;
      k.caixa([0.82, 0.1, 0.36], [0, yA - 0.05, z], '#9a6a3a', 0.03);
      k.caixa([0.82, 0.12, 0.3], [0, yA - 0.16, z], '#7a4e2a', 0.03);
      k.caixa([0.82, 0.34, 0.08], [0, yA + 0.17, z - 0.2], '#9a6a3a', 0.03);
    }
    // o engate escuro na frente
    k.caixa([0.1, 0.08, 0.3], [0, RT + 0.38, VAGAO / 2 + 0.1], '#3a3644', 0.03);
    corpo(k, `baile-trem-vagao${i}-corpo`, no);
    carros.push(no);
    raizes.push(no);
  });

  // ---------------------------------------------------------------- a fumacinha clara
  const matFumaca = new StandardMaterial('baile-trem-fumaca', scene);
  matFumaca.diffuseColor = new Color3(0.93, 0.91, 0.97);
  matFumaca.emissiveColor = new Color3(0.55, 0.53, 0.6);
  matFumaca.specularColor = Color3.Black();
  matFumaca.alpha = 0.9;
  // (cada bolinha é uma nuvenzinha de quatro bolas, de brinquedo, não uma bola lisa)
  const nuvem = new Kit();
  nuvem.bola(0.32, [0, 0, 0], '#ffffff', [1, 0.9, 1], undefined, 10);
  nuvem.bola(0.22, [0.26, -0.06, 0.05], '#ffffff', [1, 0.9, 1], undefined, 8);
  nuvem.bola(0.22, [-0.25, -0.04, -0.06], '#ffffff', [1, 0.9, 1], undefined, 8);
  nuvem.bola(0.2, [0.04, 0.2, -0.04], '#ffffff', [1, 0.9, 1], undefined, 8);
  const baseFumaca = new Mesh('baile-trem-fumaca', scene);
  nuvem.p.juntar().applyToMesh(baseFumaca);
  baseFumaca.material = matFumaca;
  baseFumaca.isVisible = false;
  baseFumaca.isPickable = false;
  opcoes.semBrilho?.(baseFumaca);
  todas.push(baseFumaca);
  const fumacas: InstancedMesh[] = [];
  for (let i = 0; i < 11; i++) {
    const m = baseFumaca.createInstance(`baile-trem-fumaca${i}`);
    m.isPickable = false;
    fumacas.push(m);
  }

  // ================================================================ a cada quadro
  /** Os pedaços do mundo onde o laço pisa (o trilho, a cerca, o túnel, a estação e o arco). */
  const pedacos: [number, number][] = [];
  {
    const { cx, cz, meio, raio } = p.trilho;
    const R = raio + CERCA_TREM.afastada + 1;
    const x0 = Math.min(cx - meio - R, p.estacao.x0);
    const x1 = Math.max(cx + meio + R, p.estacao.x1);
    const z0 = Math.min(cz - R, p.estacao.z0, p.portal.z - 1);
    const z1 = cz + R;
    for (let a = Math.floor(x0 / 16); a <= Math.floor(x1 / 16); a++)
      for (let b = Math.floor(z0 / 16); b <= Math.floor(z1 / 16); b++) pedacos.push([a, b]);
  }
  let visivel = false;
  let luzAtual = -1;
  let fumacaVisivel = 0;
  const puxoes: { x: number; y: number; z: number; idade: number }[] = [];
  let noTunel = false;
  let acenoForte = false;
  /** Onde o fantasminha da saída está agora (no chão, mundo), o giro dele e o relógio da tela. */
  let junto: { x: number; y: number; z: number; giro: number; t: number; y0: number } | null = null;
  const respondendo: number[] = [];
  /** O fantasminha mais perto de (x, z), no chão (-1: nenhum). */
  const maisPerto = (x: number, z: number): number => {
    let k = -1;
    let d = Infinity;
    fantasminhas.forEach((q, i) => {
      const dd = Math.hypot(q.x - x, q.z - z);
      if (dd < d) [k, d] = [i, dd];
    });
    return k;
  };
  /** Um ponto do desenho do fantasminha da saída, no mundo (como está agora). */
  const pontoDaSaida = (q: V3, no?: TransformNode): V3 | null => {
    const f = fantasminhas[DA_SAIDA];
    if (!f) return null;
    const v = Vector3.TransformCoordinates(new Vector3(q[0], q[1], q[2]), (no ?? f.m.raiz).computeWorldMatrix(true));
    return [v.x, v.y, v.z];
  };
  /**
   * Testes e fotos (portão visual da parte 3, n10): a carinha do fantasminha da saída (o meio e os
   * quatro cantos: embaixo à esquerda, embaixo à direita, em cima à esquerda, em cima à direita),
   * para onde ela olha, e a ponta do bracinho de dentro, o do aceno.
   */
  const saidaNoMundo = () => {
    const f = fantasminhas[DA_SAIDA];
    if (!f) return null;
    const { y, frente, largura, altura } = CARINHA;
    const carinha = [
      [0, y, frente],
      [-largura / 2, y - altura / 2, frente],
      [largura / 2, y - altura / 2, frente],
      [-largura / 2, y + altura / 2, frente],
      [largura / 2, y + altura / 2, frente],
    ].map((q) => pontoDaSaida(q as V3)!);
    const o = pontoDaSaida([0, y, 0])!;
    const c = carinha[0];
    const n = Math.hypot(c[0] - o[0], c[1] - o[1], c[2] - o[2]);
    const olha = [(c[0] - o[0]) / n, (c[1] - o[1]) / n, (c[2] - o[2]) / n] as V3;
    return { carinha, olha, braco: pontoDaSaida([0, OMBRO_FANTASMA.ponta, 0], f.ombros[OMBRO_DA_SAIDA])! };
  };
  const ligar = (sim: boolean) => {
    for (const r of raizes) if (r.isEnabled() !== sim) r.setEnabled(sim);
    for (const h of halos) if (h.isEnabled() !== sim) h.setEnabled(sim);
    for (const f of fumacas) if (f.isEnabled() !== sim) f.setEnabled(sim);
  };
  ligar(false);

  return {
    quadro({ t, tNucleo, partida, noite, aBordo, voce, deitada }) {
      const ver = pedacos.every(([a, b]) => opcoes.temMalha(a, b));
      if (ver !== visivel) {
        visivel = ver;
        ligar(ver);
      }
      if (!ver) return;
      // de noite o plástico escurece um pouco com o chão (nunca escuro: a noite é mansa aqui)
      const luzPecas = 1 - 0.38 * noite;
      if (Math.abs(luzPecas - luzAtual) > 0.01) {
        luzAtual = luzPecas;
        pl.definirLuz(luzPecas);
        // (os fantasminhas, ao contrário, clareiam um pouco: luz própria de lençol)
        plFantasma.definirLuz(1 + 0.3 * noite);
      }
      // (portão visual da parte 3, 3ª rodada: perto da lente, o halo de uma lanterninha do túnel
      // ficava enorme na tela e a parede o cortava reto: uma mancha rosa no roxo e uma placa bege
      // solta embaixo da lanterna. Perto da câmera, ele apaga)
      const lente = scene.activeCamera?.globalPosition;
      for (const h of halos) {
        const perto = !!lente && Vector3.DistanceSquared(h.position, lente) < HALO_LONGE_DA_LENTE ** 2;
        const acesa = noite > 0.3 && !perto;
        if (h.isVisible !== acesa) h.isVisible = acesa;
      }
      // os carros onde o relógio do mundo diz (sem quadro da festa, na estação)
      const tn = tNucleo ?? 0;
      const vez = tNucleo === null || partida === undefined ? -Infinity : partida;
      carros.forEach((no, c) => {
        const l = carroDoTrem(p, c, tn, vez);
        no.position.set(l.x, l.y, l.z);
        no.rotation.y = l.yaw;
      });
      // a fumacinha: bolinhas que nascem na boca da chaminé, sobem, crescem e ficam para trás (o
      // ar que o trem arrasta) e somem ali perto; só andando, nunca no túnel (nada atravessando o
      // teto) nem com a câmera a bordo. Cada uma sai de onde a boca estava um tico antes, pelo
      // relógio (a mesma conta dos carros): parado, só sobe
      const s = frenteDoTrem(p, tn, vez);
      const q0 = pontoDoTrilho(p, s);
      noTunel = Math.abs(q0.z - tun.z) < 0.5 && q0.x > tun.x0 - 1.2 && q0.x < tun.x1 + 0.6;
      const andando = tremAndando(tn, vez);
      const VIDA = 1.3;
      fumacaVisivel = 0;
      puxoes.length = 0;
      for (let i = 0; i < fumacas.length; i++) {
        const idade = (((t + (i * VIDA) / fumacas.length) % VIDA) + VIDA) % VIDA;
        const f = idade / VIDA;
        const [bx, by, bz] = bocaDaChamine(p, tn - ARRASTO_FUMACA * idade, vez);
        const r = 0.1 + f * 0.2;
        const x = bx + Math.sin(i * 2.1) * 0.08 * f;
        const y = by + 0.05 + f * SOBE_FUMACA;
        const z = bz + Math.cos(i * 1.7) * 0.08 * f;
        fumacas[i].position.set(x, y, z);
        fumacas[i].rotation.y = i * 1.3 + f;
        const some = !andando || noTunel || aBordo ? 0 : f > 0.7 ? 1 - (f - 0.7) / 0.3 : Math.min(1, f * 7);
        if (some > 0) {
          fumacaVisivel++;
          puxoes.push({ x, y, z, idade });
        }
        fumacas[i].scaling.setAll(Math.max(0.001, r * 1.6 * some));
      }
      // os fantasminhas flutuam e acenam (o bracinho de fora para cima e para baixo); com o trem
      // passando no túnel, acenam mais depressa
      const cabeca = carroDoTrem(p, 1, tn, vez);
      acenoForte = andando && naJanelaDoTunel(p, cabeca.x, cabeca.z);
      const ritmo = acenoForte ? 11 : 6;
      // o da saída vai junto do vagão da criança desta tela (`saidaJunto`); se ela desce ou some
      // no meio do caminho, ele volta flutuando para o lugar dele, sem pular
      const gs = fantasminhas[DA_SAIDA];
      if (gs) {
        const alvo = saidaJunto(p, voce && aBordo && andando ? andadoNoTrilho(p, voce.x, voce.z) : null, !!deitada);
        const dt = junto ? Math.min(1, Math.max(0, t - junto.t)) : 1;
        const longe = junto ? Math.hypot(alvo.x - junto.x, alvo.z - junto.z) : 0;
        const passo = 3 * dt;
        const k = !junto || longe <= passo + 0.2 + 4 * dt ? 1 : passo / longe;
        // (y0: do meio dele, da conta, ao y da raiz do desenho; na primeira vez, ele está parado)
        const j = junto ?? { ...alvo, t, y0: gs.y - fantasminhaDaSaida(p)[1] };
        j.x += (alvo.x - j.x) * k;
        j.y += (alvo.y - j.y) * k;
        j.z += (alvo.z - j.z) * k;
        j.giro += Math.atan2(Math.sin(alvo.giro - j.giro), Math.cos(alvo.giro - j.giro)) * k;
        j.t = t;
        junto = j;
        gs.x = j.x;
        gs.y = j.y + j.y0;
        gs.z = j.z;
        gs.giro = j.giro;
      }
      respondendo.length = 0;
      fantasminhas.forEach((q, k) => {
        const r = q.m.raiz;
        // T36: o tchau respondido: os dois bracinhos lá em cima, depressa, e um pulinho manso
        const falta = q.resp - t;
        const resp = falta > 0 && falta <= RESPOSTA_TCHAU ? 1 - falta / RESPOSTA_TCHAU : -1;
        const pulo = resp >= 0 ? Math.sin(resp * Math.PI) * PULINHO : 0;
        r.position.set(q.x, q.y + Math.sin(t * 1.8 + q.f) * FLUTUA + pulo - q.base, q.z);
        r.rotation.y = q.giro + Math.sin(t * 0.9 + q.f) * 0.12;
        // (o da saída acena com o bracinho do lado do trilho, mais em pé: `ACENO_DA_SAIDA`; o
        // ombro 1 é o 0 espelhado, e gira para o outro lado)
        const daSaida = k === DA_SAIDA;
        const J = ACENO_DA_SAIDA;
        const [w, o] = daSaida && OMBRO_DA_SAIDA === 1 ? [1, 0] : [0, 1];
        const sg = w === 0 ? 1 : -1;
        if (resp >= 0) {
          respondendo.push(k);
          const vai = Math.sin(t * 13 + q.f);
          q.ombros[w].rotation.z = sg * (daSaida ? J.tchau + vai * J.amplo : -0.6 + vai * 0.5);
          q.ombros[o].rotation.z = -sg * (-0.6 + vai * 0.5);
          return;
        }
        const acena = Math.sin(t * ritmo + q.f);
        q.ombros[w].rotation.z = sg * (daSaida ? J.meio + acena * J.amplo : -0.45 + acena * (acenoForte ? 0.5 : 0.38));
        q.ombros[o].rotation.z = -sg * (-2.45 - Math.sin(t * 2 + q.f) * 0.08);
      });
    },
    responder(x, z, t) {
      const k = maisPerto(x, z);
      if (k >= 0) fantasminhas[k].resp = t + RESPOSTA_TCHAU;
      // (portão visual da parte 3: e o da saída, o que olha para quem vai no trem e em que a
      // mãozinha da dica toca; o mais perto podia ser outro)
      if (fantasminhas[DA_SAIDA]) fantasminhas[DA_SAIDA].resp = t + RESPOSTA_TCHAU;
    },
    fantasminhaPerto(x, z) {
      const k = maisPerto(x, z);
      if (k < 0) return null;
      const r = fantasminhas[k].m.raiz;
      return [r.position.x, r.position.y + fantasminhas[k].base + 0.5, r.position.z];
    },
    fantasminhaDaSaida() {
      // (portão visual da parte 3, n10: a ponta do dedo na barra do lençol, embaixo da carinha; a
      // mãozinha fica pendurada para baixo do dedo e nunca tapa a carinha)
      return pontoDaSaida(BARRA_FANTASMA);
    },
    estado() {
      return {
        visivel,
        carros: carros.map((c) => ({ x: c.position.x, y: c.position.y, z: c.position.z, yaw: c.rotation.y })),
        fumaca: fumacaVisivel,
        puxoes: puxoes.map((q) => ({ ...q })),
        noTunel,
        acenoForte,
        respondendo: [...respondendo],
        malhas: todas.length,
        saida: saidaNoMundo(),
      };
    },
    descartar() {
      for (const f of fumacas) f.dispose();
      for (const m of todas) m.dispose();
      for (const r of raizes) r.dispose();
      for (const q of fantasminhas) q.m.raiz.dispose();
      matHalo.dispose();
      texHalo.dispose();
      matFumaca.dispose();
      paleta.descartar();
      pl.descartar();
      plFantasma.descartar();
    },
  };
}
