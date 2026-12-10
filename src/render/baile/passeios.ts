/**
 * Os passeios de sentar da Noite das Fantasias na tela (spec 027, parte 3): o "sentar e ser
 * levado", como o parque da Vila Neon (`src/render/vila/passeio.ts`). O núcleo é dono do lugar
 * (quem senta, em qual, a hora da partida, quando desce); aqui fica o que a criança vê e sente:
 *
 * - **sentar:** um pulinho do chão até o lugar (o mesmo do parque), e daí em diante o boneco fica
 *   onde o lugar está (a conta do relógio do mundo, a mesma dos amigos). No trem, quem chegou com
 *   ele fora espera na estação, em pé e livre, e o pulinho é quando ele volta;
 * - **a pose:** sentada no banco do vagão, montada no morceguinho do carrossel ou na beirada do
 *   balanço. Com um gesto da roda tocando (o tchau), os braços são do gesto: o lugar só segura as
 *   pernas e o corpo;
 * - **descer:** um pulinho do lugar até a saída (o lugar que o núcleo deu);
 * - **sair andando** (T35, como o carrossel da Vila): no carrossel e no balanço, empurrar o
 *   controle por meio segundo (solto depois de sentar) também desce. No trem, não: ele dá a volta.
 *
 * A câmera continua da criança (a câmera a bordo, sem raspar no túnel, é da T34). No carrossel ela
 * vai junto do morceguinho, atrás e do lado de fora, olhando ao longo da volta (como o carrossel da
 * Vila), mais baixa, para a vista passar por baixo do toldo, que aqui é baixo. No trem, na passagem
 * do túnel, ela olha para o fantasminha da saída do túnel (a n10) e depois volta.
 */
import {
  DURA_DESCER,
  DURA_SENTAR,
  ESPERA_SEGUIR,
  SEGUE_NO_CARROSSEL,
  SEGURAR_PARA_SAIR,
  VIRA_NA_RODA,
  ZOOM_NO_CARROSSEL,
} from '../vila/passeio';
import {
  PASSEIOS_BAILE,
  brinquedoDoBaile,
  jaEmbarcou,
  lugarNoPasseio,
  noPasseioDaVista,
  type NoPasseio,
  type PasseioBaile,
  type PasseiosVista,
} from '../../jogo/passeiosBaile';
import type { Lugar } from '../../jogo/cadeiras';
import type { PlanoBaile } from '../../world/noiteFantasias';
import { aplicarJuntas, type Juntas } from '../../personagem/gestos';
import type { Pose } from '../../personagem/poses';
import { CARROS_TREM, LUGARES_POR_VAGAO, andadoNoTrilho, carroDoTrem, naJanelaDoTunel, vagaoDoLugar } from '../../jogo/tremBaile';
import type { Pegada, PegadasDasMaos } from '../personagem';
import { BEIRADA_VAGAO, FANTASMA_DA_SAIDA, VAI_JUNTO, saidaJunto } from './trem';
import { GUIDAO_MORCEGO, alcaDoBalanco } from './brinquedos';
import { GIRO_MORCEGO, anguloDoBalanco } from '../../jogo/brinquedosBaile';
import { ALTURA_PIVO_TOQUE } from '../../player/camera';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';

/**
 * Revisão de 8 dez, uma regra só para os três passeios: sentada, a barra larga do pano (a saia de
 * princesa, o lençol do fantasminha) fica com metade da largura, só no desenho, e assim fica por
 * dentro das paredes do vagão (a barra a 0,38 de lado, a parede a 0,41), das cordas do balanço e
 * da cabeça e da haste do guidão do morceguinho. Volta ao descer; o amigo vê igual (as mesmas
 * juntas). A Vila não usa estas juntas.
 */
export const PANO_SENTADO = 0.5;

/** As juntas de quem está sentado em cada passeio (o referencial dos gestos). */
export const JUNTAS_PASSEIO: Readonly<Record<PasseioBaile, Juntas>> = {
  // no banco do vagão: as pernas para a frente, as mãos na beirada
  trem: {
    pernaD: -1.45,
    pernaE: -1.45,
    corpoY: -0.24,
    panoJusto: PANO_SENTADO,
    bdX: -0.75,
    beX: -0.75,
    bdZ: 0.2,
    beZ: -0.2,
  },
  // montada no morceguinho (T35): as pernas abertas para baixo, os braços para a frente (as
  // juntas do cavalinho da Vila; sentada, as mãos fecham no guidão, `maosNoPasseio`). Num gesto
  // da roda só os braços fazem o gesto: o tronco não se dobra nem gira e o corpo não pula (na
  // reverência a cabeça entrava no varão; revisão de 8 dez). A cabeça fica parada, um tico para
  // cima (olhando para a frente, por cima do morceguinho): balançando no respirar, o queixo, a
  // barba e a beirada do lençol chegavam na haste do guidão
  // Portão da parte 3 (M1): as pernas um tico abertas, uma de cada lado do corpo do morceguinho
  // (juntas, as duas entravam inteiras nele); `tests/render/morceguinhoMontado.test.ts` mede
  carrossel: {
    pernaD: -0.5,
    pernaE: -0.5,
    pernasAbre: 0.3,
    corpoY: -0.3,
    cabX: -0.06,
    semPulo: true,
    semDobra: true,
    panoJusto: PANO_SENTADO,
    troncoY: 0,
    troncoZ: 0,
    bdX: -1.3,
    beX: -1.3,
    bdZ: 0,
    beZ: 0,
  },
  // sentada na beirada do balanço, olhando para fora (T35): as pernas penduradas para a frente,
  // os braços para baixo, do lado (sentada, as mãos fecham nas alças da beirada, `maosNoPasseio`);
  // o tronco fica firme, também num gesto da roda, e o corpo não dá o pulinho do comemorar e do
  // pulo-estrela (revisão de 7 dez: a barra da saia de princesa subia até as mãos). Portão visual
  // da parte 3: num gesto o tronco também não se dobra e a cabeça fica no lugar, como no
  // carrossel (na reverência o cabelo comprido caía nas alças da beirada)
  balanco: {
    pernaD: -1.2,
    pernaE: -1.2,
    corpoY: -0.24,
    semPulo: true,
    semDobra: true,
    panoJusto: PANO_SENTADO,
    bdX: -0.6,
    beX: -0.6,
    bdZ: 0.3,
    beZ: -0.3,
    troncoY: 0,
    troncoZ: 0,
  },
};

type P3 = [number, number, number];

/** Um ponto do mundo no espaço de um lugar (os pés de quem senta, olhando para +z). */
function noLugar(l: Lugar, p: readonly number[]): P3 {
  const dx = p[0] - l.x;
  const dz = p[2] - l.z;
  const c = Math.cos(l.yaw);
  const s = Math.sin(l.yaw);
  return [dx * c - dz * s, p[1] - l.y, dx * s + dz * c];
}

/** Um ponto do espaço de um lugar (ou de um carro) no mundo. */
function doLugar(l: Lugar, p: readonly number[]): P3 {
  const c = Math.cos(l.yaw);
  const s = Math.sin(l.yaw);
  return [l.x + p[0] * c + p[2] * s, l.y + p[1], l.z - p[0] * s + p[2] * c];
}

/**
 * Acerto do dono: onde as mãos de quem vai sentado seguram, no espaço do lugar (o da raiz do
 * boneco), no instante `t` do relógio do núcleo (o mesmo que põe o lugar e o brinquedo):
 * - **no carrossel:** os pegadores do guidão dourado do morceguinho (`GUIDAO_MORCEGO`), que sobe e
 *   desce com ele (no espaço do lugar, parado);
 * - **no balanço:** o alto das alças da beirada da teia, dos dois lados do quadril
 *   (`alcaDoBalanco`; portão visual da parte 3: as cordas passam por fora de tudo; ela inclina
 *   junto com o balanço, `inclinaNoPasseio`, e as alças ficam paradas em volta dela);
 * - **no trem:** a beirada de cima das paredes do vagão, dos dois lados (`BEIRADA_VAGAO`), com a
 *   mão por cima dela, para a frente.
 * Null: fora de um lugar.
 */
export function maosNoPasseio(plano: PlanoBaile, s: NoPasseio, t: number): PegadasDasMaos | null {
  const l = lugarNoPasseio(plano, s, t);
  if (!l) return null;
  if (s.b === 'carrossel') {
    const g = GUIDAO_MORCEGO;
    const lado = (x: number): Pegada => [
      [x * g.pegador, g.y, g.z],
      [x * g.meia, g.y, g.z],
    ];
    return { E: lado(-1), D: lado(1) };
  }
  if (s.b === 'trem') {
    const i = Number.isInteger(s.i) && s.i >= 0 ? s.i : 0;
    const carro = carroDoTrem(plano.passeios.trem, vagaoDoLugar(i) + 1, t, s.vez);
    // (o banco, no espaço do vagão: os lugares vão para trás)
    const zb = -(CARROS_TREM.lugares[i % LUGARES_POR_VAGAO] ?? 0);
    const y = BEIRADA_VAGAO.alto + 0.05;
    const x = BEIRADA_VAGAO.lado - 0.02;
    const lado = (sx: number): Pegada => [noLugar(l, doLugar(carro, [sx * x, y, zb - 0.4])), noLugar(l, doLugar(carro, [sx * x, y, zb + 0.7]))];
    return { E: lado(-1), D: lado(1) };
  }
  // no balanço, no alto das alças da beirada, do lado do quadril (no espaço do lugar inclinado
  // junto: as alças ficam paradas em volta dela)
  const b = plano.passeios.balanco;
  const lado = (s: number): Pegada => {
    const q = alcaDoBalanco(b, s);
    return [q[1], q[2]];
  };
  return { E: lado(-1), D: lado(1) };
}

/**
 * Acerto do dono: no balanço, quem senta inclina junto com ele (rad, em volta do x do mundo, como
 * as cordas): sem isso, o vai e vem passava a corda pela cabeça. Nos outros passeios, 0.
 */
export function inclinaNoPasseio(s: NoPasseio, t: number): number {
  return s.b === 'balanco' ? anguloDoBalanco(t) : 0;
}

/**
 * Inclina a raiz do boneco `th` em volta do x do mundo, pelos pés (o lugar), depois de virar para
 * `yaw` (o `posicionar` já pôs a posição e o rumo).
 */
export function inclinarBoneco(raiz: TransformNode, yaw: number, th: number): void {
  if (!th) return;
  Quaternion.RotationAxis(Vector3.Right(), th).multiply(Quaternion.RotationYawPitchRoll(yaw, 0, 0)).toEulerAnglesToRef(raiz.rotation);
}

/** Só as pernas e o corpo de umas juntas de sentado (os braços ficam para o gesto). */
export function semOsBracos(j: Juntas): Juntas {
  const { pernaD, pernaE, corpoY, cabX, troncoY, troncoZ, semPulo, semDobra, panoJusto, pernasAbre } = j;
  return {
    pernaD,
    pernaE,
    corpoY,
    ...(pernasAbre !== undefined ? { pernasAbre } : {}),
    ...(cabX !== undefined ? { cabX } : {}),
    ...(panoJusto !== undefined ? { panoJusto } : {}),
    ...(troncoY !== undefined ? { troncoY } : {}),
    ...(troncoZ !== undefined ? { troncoZ } : {}),
    ...(semPulo ? { semPulo } : {}),
    ...(semDobra ? { semDobra } : {}),
  };
}

export interface DepsPasseios {
  plano: PlanoBaile;
  voce: string;
  vista(): PasseiosVista | null | undefined;
  /** O relógio do núcleo agora (null: sem quadro da festa ainda). */
  tempoNucleo(): number | null;
  jogador: { x: number; y: number; z: number };
  aoSentar?(s: NoPasseio): void;
  aoDescer?(s: NoPasseio): void;
  /** O controle está empurrado (para sair andando do carrossel e do balanço)? */
  andando?(): boolean;
  /** Pede ao núcleo para descer. */
  sair?(): void;
  /** A câmera da criança (no carrossel ela vai junto do morceguinho). */
  camera?: {
    yaw(): number;
    pitch(): number;
    /** Aponta sem contar como a criança mexendo. */
    apontar(yaw: number, pitch: number): void;
    /** Quando a criança mexeu na câmera pela última vez (s, relógio da tela). */
    mexeuEm(): number;
    zoom(): number;
    definirZoom(d: number): void;
    /** O olhar com que o centro da tela passa pelo ponto (sem apontar). */
    olharPara?(x: number, y: number, z: number): { yaw: number; pitch: number };
    /** A altura do pivô da órbita acima dos olhos (sem ela, a do celular). */
    alturaPivo?(): number;
    /** A tela mais larga que alta (o celular deitado, o computador; sem ela, em pé). */
    deitada?(): boolean;
    /** Baixa a vista inteira `k` vezes a distância da câmera (0 volta), suave. */
    baixarVista?(k: number): void;
  };
}

/**
 * No trem, na passagem do túnel, quanto tempo (s, pelo relógio: num aparelho lento, poucos quadros
 * chegam lá do mesmo jeito) a câmera leva para chegar no enquadramento do túnel.
 */
export const ENTRA_NO_TUNEL = 0.8;
/**
 * Portão visual da parte 3: na passagem do túnel a câmera fica atrás da criança, pela linha do
 * trilho, e olha um tico de cima (rad): ela sobe no arco do túnel, e a criança e o fantasminha da
 * saída (mais longe, mais acima na tela) ficam à vista. Virada para a janelinha (de lado), o
 * túnel estreito deixava a câmera a um palmo da criança, transparente, um véu na lente. Deitada,
 * um tico mais de cima: na tela baixa, o fantasminha descia para a barra e a mãozinha não cabia.
 */
export const PITCH_NO_TUNEL = { emPe: 0.3, deitada: 0.5 } as const;
/**
 * O olhar da passagem do túnel com o pivô da órbita dela (a conferência na placa, 9 dez: no
 * computador o pivô fica 0,55 mais alto que no celular, e com o mesmo olhar a lente subia rente
 * ao teto, a 0,19 de cada costela; o canto da tela passava a 0,4 delas). Mais baixo, o bastante
 * para a lente ficar na altura da do celular (`ZOOM_NO_TUNEL`), na distância `zoomNoTunel`.
 */
export function pitchNoTunel(deitada: boolean, alturaPivo: number): number {
  const p = deitada ? PITCH_NO_TUNEL.deitada : PITCH_NO_TUNEL.emPe;
  const z0 = deitada ? ZOOM_NO_TUNEL.deitada : ZOOM_NO_TUNEL.emPe;
  const z = zoomNoTunel(deitada, alturaPivo);
  const acima = Math.max(0, alturaPivo - ALTURA_PIVO_TOQUE);
  return Math.asin(Math.max(0.1, (Math.sin(p) * z0 - acima) / z));
}
/**
 * A distância da passagem do túnel (`ZOOM_NO_TUNEL`); com o pivô mais alto que o do celular (o
 * computador), `PERTO_COM_PIVO_ALTO` mais perto: olhando mais reto (`pitchNoTunel`), de 3 a
 * carinha do fantasminha demorava a chegar aos 50 px da mãozinha (`carinhaNaTela`).
 */
const PERTO_COM_PIVO_ALTO = 0.5;
export function zoomNoTunel(deitada: boolean, alturaPivo: number): number {
  const z = deitada ? ZOOM_NO_TUNEL.deitada : ZOOM_NO_TUNEL.emPe;
  return alturaPivo > ALTURA_PIVO_TOQUE + 1e-6 ? z - PERTO_COM_PIVO_ALTO : z;
}
/**
 * Até quanto (rad, do rumo do trem) a câmera vira para o lado do fantasminha da saída, com ele
 * ainda na frente (passado ele, volta para a linha do trilho): mais que isso, a câmera encosta na
 * parede do túnel e chega perto da criança. Em pé e deitada, pela área visível. (Portão visual da
 * parte 3, a n10, medido em `tremNaTela.test.ts`, com o fantasminha na saída: em pé, sem virar,
 * a cabeça da criança o tapava no meio da passagem, e ele ficava inteiro à vista 1,7 s; com 0,12,
 * 2,4 s. Mais que 0,25, a criança saía da tela estreita.) (2ª rodada, com o fantasminha maior e
 * mais alto: em pé, 0,2 e virada até ele chegar a `VIRA_INTEIRA_A` dela, a carinha fica grande
 * com a mãozinha 1,5 s; com 0,12 e virando de volta a 2 blocos, 1,1 s.)
 */
export const VIRA_NO_TUNEL = { emPe: 0.2, deitada: 0.05 } as const;
/** O fantasminha a esta distância na frente dela (blocos) ou mais: a câmera vira inteira para ele. */
const VIRA_INTEIRA_A = 0.8;
/** Na curva, a câmera vira até isto (rad) a mais para o fantasminha que vai junto. */
const VIRA_NA_CURVA = 0.4;
/** Depois da passagem, quanto tempo (s) a câmera leva para voltar para onde olhava. */
const VOLTA_DO_TUNEL = 1.5;
/**
 * Na passagem do túnel a câmera chega até esta distância da criança (blocos; de mais longe, vem
 * devagar no `ENTRA_NO_TUNEL`, e volta para a de antes depois da passagem). Dentro do túnel a
 * parede já a deixa aí; fora dele, com o fantasminha da saída indo junto do vagão (portão visual
 * da parte 3, 3ª rodada), ele fica do mesmo tamanho na tela a passagem inteira: de mais longe, a
 * carinha dele não chegava a `CARINHA_NA_TELA` na tela deitada. Na deitada, mais perto: com o
 * olhar mais de cima dela (`PITCH_NO_TUNEL`), a 3,4 a lente subia rente ao teto e o canto da tela
 * passava a 0,4 de cada costela (a conferência do trem na placa).
 */
export const ZOOM_NO_TUNEL = { emPe: 3.4, deitada: 3.0 } as const;

/**
 * No carrossel da festa o olhar fica um pouco de cima (rad), baixo o bastante para a vista passar
 * por baixo da beirada do toldo (`TOLDO_CARROSSEL` - 0,6 do chão). É o do celular (o pivô da
 * órbita em `ALTURA_PIVO_TOQUE`); com o pivô mais alto (o computador), a vista baixa
 * (`vistaNoCarrossel`).
 */
export const PITCH_NO_CARROSSEL_BAILE = 0.1;
/**
 * Portão visual da parte 3: no computador o pivô da órbita fica 0,55 mais alto que no celular, e a
 * câmera montada subia até as bolinhas do babado do toldo (elas tomavam o terço de cima da tela);
 * olhando mais para cima, para ficar abaixo delas, o toldo enchia a tela e a criança ia para baixo,
 * atrás do varão. Montada no carrossel, a vista inteira (a câmera e o ponto olhado) baixa essa
 * diferença (`baixarVista`, em vezes a distância): com o mesmo olhar, o enquadramento do celular.
 *
 * Na tela deitada (o celular deitado e o computador) baixa mais `VISTA_DEITADA_NO_CARROSSEL`: na
 * tela baixa, a barra dos itens tapava o morceguinho e as pernas dela (portão visual da parte 3,
 * 2ª rodada). Olhar mais de cima, em vez disso, levava a câmera para o babado do toldo; com a vista
 * mais baixa, ela e o morceguinho sobem na tela e a câmera fica ainda mais longe do babado.
 */
export function vistaNoCarrossel(alturaPivo: number, zoom: number, deitada = false): number {
  return Math.max(0, alturaPivo - ALTURA_PIVO_TOQUE) / Math.max(1, zoom) + (deitada ? VISTA_DEITADA_NO_CARROSSEL : 0);
}
/**
 * Montada no carrossel da festa, o olhar vai ao longo da volta virado este tanto para dentro (rad):
 * a câmera atrás e do lado de fora da criança. Na tela em pé, mais de lado (portão visual da parte
 * 3, 3ª rodada: de trás, o corpo dela tapava o morceguinho, e a tela estreita mostrava só ela de
 * costas e o varão; de lado, a cabeça erguida dele na frente, as asas e ela em cima).
 *
 * Lista de depois da 027 (10 dez): com 1,05 em pé e a da vila (0,62) deitada, a câmera ainda ficava
 * atrás dela o bastante para o corpo dela tapar o morceguinho dela, e a cabeça do morceguinho de
 * trás (mais perto da lente) parecia colada no quadril dela. Agora a câmera fica quase do lado de
 * fora dela, olhando para o mastro. Subir a câmera não dá: ela iria para o babado do toldo
 * (`brinquedosNaTela.test.ts`).
 *
 * 2ª olhada (revisor de 10 dez): com 1,35, a carinha no meio da tela era a do morceguinho de trás,
 * encostada no pé dela, e o dela aparecia de nuca. Nas fotos, com mais de π/2 (1,95) a carinha de
 * trás seguia no meio; com 0,8, o morceguinho dela fica no meio da tela, a carinha dele de lado
 * junto das pernas dela, e a do de trás vai para a beira.
 */
export function inclinaNoCarrossel(deitada: boolean): number {
  return deitada ? INCLINA_DEITADA_NO_CARROSSEL_BAILE : INCLINA_EM_PE_NO_CARROSSEL;
}
export const INCLINA_EM_PE_NO_CARROSSEL = 0.8;
export const INCLINA_DEITADA_NO_CARROSSEL_BAILE = 0.8;
/**
 * A distância da câmera montada no carrossel na tela deitada (acabamento de 9 dez: na de 4, a da
 * vila, a criança ficava pequena num canto da tela baixa, atrás do morceguinho e do varão).
 */
export const ZOOM_DEITADA_NO_CARROSSEL = 3.3;
/**
 * Quanto a vista montada no carrossel baixa a mais na tela deitada (em vezes a distância). Lista de
 * depois da 027 (10 dez): com a câmera de lado, a carinha do morceguinho dela fica mais baixa na tela
 * e, com 0,1, a barra dos itens tapava a boca dele no celular deitado.
 */
export const VISTA_DEITADA_NO_CARROSSEL = 0.17;
/** O mastro do meio, com folga (blocos): a câmera não entra aqui. */
export const RAIO_DO_MASTRO_BAILE = 0.8;

const suave = (k: number) => {
  const c = Math.max(0, Math.min(1, k));
  return c * c * (3 - 2 * c);
};
const dif = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export function criarPasseiosNaTela(d: DepsPasseios) {
  /** O lugar desta criança (no trem, também na fila da estação). */
  let atual: NoPasseio | null = null;
  /** Já está no lugar (o pulinho de sentar já começou)? */
  let embarcou = false;
  let de: [number, number, number] = [0, 0, 0];
  let sentouEm = 0;
  let descendo: { de: Lugar; ate: [number, number, number]; em: number } | null = null;
  let saidaDada: [number, number, number] | null = null;
  let ultimo: Lugar | null = null;
  let largou = false;
  let agora = 0;
  /** Sair andando: o controle foi solto depois de sentar, e há quanto tempo está empurrado. */
  let soltou = false;
  let empurrando = 0;
  /** O relógio do núcleo deste quadro (o do lugar). */
  let tnQuadro: number | null = null;
  /** No carrossel: o zoom de antes de sentar, o que a criança quer e o posto (encurtado pelo mastro). */
  let zoomAntes: number | null = null;
  let zoomQuer = 0;
  let zoomPosto = 0;
  /** Logo ao sentar no carrossel o olhar desce até passar por baixo do toldo (até a criança mexer). */
  let viraDesde: { em: number; pitch: number } | null = null;
  /**
   * No trem, a passagem do túnel (`seguirNoTunel`): para onde a câmera olhava ao entrar (do rumo
   * do trem), quando saiu e se a criança mexeu na câmera nela.
   */
  let noTunel: {
    rel: number;
    pitch: number;
    saiu: number | null;
    dela: boolean;
    /** Quando chegou na passagem (s, o relógio da tela). */
    entrou: number;
    /** O zoom de antes da passagem e o posto agora (null: a criança mexeu no zoom, é dela). */
    zoom: { antes: number; posto: number } | null;
    /** Para onde olhava ao sair (do rumo do trem, e o pitch): a volta começa daqui. */
    de?: [number, number];
  } | null = null;
  /** No computador, montada no carrossel, a vista está baixada (`vistaNoCarrossel`). */
  let vistaBaixa = false;
  /** O zoom de antes da passagem do túnel volta (se a criança não mexeu nele). */
  const devolverZoomDoTunel = () => {
    if (noTunel?.zoom) d.camera?.definirZoom(noTunel.zoom.antes);
    if (noTunel) noTunel.zoom = null;
  };
  const devolverZoom = () => {
    devolverZoomDoTunel();
    if (zoomAntes !== null) d.camera?.definirZoom(zoomAntes);
    zoomAntes = null;
    if (vistaBaixa) d.camera?.baixarVista?.(0);
    vistaBaixa = false;
    viraDesde = null;
    noTunel = null;
  };
  /**
   * No carrossel a câmera vai junto do morceguinho, do lado de fora (atrás e para fora da criança,
   * olhando ao longo da volta e um pouco para dentro): nunca passa pelo mastro do meio. Se a
   * criança arrasta o dedo, é dela, e volta a seguir depois.
   */
  const seguirNoCarrossel = (t: number, dt: number, l: Lugar) => {
    const cam = d.camera;
    if (!cam) return;
    if (viraDesde && cam.mexeuEm() > viraDesde.em) viraDesde = null;
    if (t - cam.mexeuEm() > ESPERA_SEGUIR) {
      const yaw = cam.yaw();
      let pitch = cam.pitch();
      // (o olhar desce pelo relógio, e não por quadro: num aparelho lento ele chega lá do mesmo jeito)
      if (viraDesde) {
        const kv = suave((t - viraDesde.em) / VIRA_NA_RODA);
        pitch = viraDesde.pitch + (PITCH_NO_CARROSSEL_BAILE - viraDesde.pitch) * kv;
        if (kv >= 1) viraDesde = null;
      }
      const k = 1 - Math.exp(-dt * SEGUE_NO_CARROSSEL);
      // (o olhar é o da volta, e não o do corpo dela, que vira um tico para fora com o morceguinho:
      // `GIRO_MORCEGO`; a câmera fica onde ficava, longe do mastro e do babado)
      cam.apontar(yaw + dif(l.yaw - GIRO_MORCEGO + inclinaNoCarrossel(!!cam.deitada?.()), yaw) * k, pitch);
    }
    // a linha para trás da criança não entra no mastro: se chega nele, a câmera fica mais perto
    const c = d.plano.passeios.carrossel;
    const agoraZoom = cam.zoom();
    if (Math.abs(agoraZoom - zoomPosto) > 1e-6) zoomQuer = agoraZoom;
    const yaw = cam.yaw();
    const cp = Math.cos(cam.pitch());
    const bx = -Math.sin(yaw) * cp;
    const bz = -Math.cos(yaw) * cp;
    const px = l.x - c.x;
    const pz = l.z - c.z;
    // |p + b·s| = raio: o primeiro s positivo (onde a linha para trás entra no mastro)
    const A = bx * bx + bz * bz;
    const B = 2 * (px * bx + pz * bz);
    const C = px * px + pz * pz - RAIO_DO_MASTRO_BAILE * RAIO_DO_MASTRO_BAILE;
    const delta = B * B - 4 * A * C;
    let cabe = Infinity;
    if (A > 1e-6 && delta > 0) {
      const s = (-B - Math.sqrt(delta)) / (2 * A);
      if (s > 0) cabe = s - 0.15;
    }
    const zoom = Math.min(zoomQuer, cabe);
    if (Math.abs(zoom - zoomPosto) > 1e-3) {
      cam.definirZoom(zoom);
      zoomPosto = cam.zoom();
    }
    // (no computador: a vista baixa até a altura da do celular; na tela deitada, um tico mais)
    const vista = vistaNoCarrossel(cam.alturaPivo?.() ?? ALTURA_PIVO_TOQUE, zoomPosto, !!cam.deitada?.());
    if (vista > 0 && cam.baixarVista) {
      cam.baixarVista(vista);
      vistaBaixa = true;
    }
  };
  /**
   * Portão visual da parte 3 (a n10): no trem, na passagem do túnel, a câmera vai devagar para trás
   * da criança, pela linha do trilho, olhando um tico de cima (`PITCH_NO_TUNEL`), e vira um pouco
   * enquanto o fantasminha da saída está na frente (`VIRA_NO_TUNEL`): a criança inteira embaixo e
   * o fantasminha mais longe, mais acima, com a mãozinha da dica nele.
   * Acabada a passagem, volta para onde olhava (do rumo do trem). Se a criança arrasta o dedo, a
   * câmera é dela até o fim da passagem.
   */
  const seguirNoTunel = (t: number, l: Lugar) => {
    const cam = d.camera;
    if (!cam) return;
    const trem = d.plano.passeios.trem;
    const na = naJanelaDoTunel(trem, l.x, l.z);
    if (na && (!noTunel || noTunel.saiu !== null))
      noTunel = { rel: dif(cam.yaw(), l.yaw), pitch: cam.pitch(), entrou: t, saiu: null, dela: false, zoom: { antes: cam.zoom(), posto: cam.zoom() } };
    if (!noTunel) return;
    if (!na && noTunel.saiu === null) {
      noTunel.saiu = t;
      noTunel.de = [dif(cam.yaw(), l.yaw), cam.pitch()];
      devolverZoomDoTunel();
    }
    // a distância: de onde estava até `ZOOM_NO_TUNEL`, pelo relógio, como o olhar (se a criança
    // mexe no zoom, ele é dela até o fim da passagem)
    const z = noTunel.zoom;
    if (na && z) {
      if (Math.abs(cam.zoom() - z.posto) > 1e-6) noTunel.zoom = null;
      else {
        const kz = suave((t - noTunel.entrou) / ENTRA_NO_TUNEL);
        const zt = zoomNoTunel(!!cam.deitada?.(), cam.alturaPivo?.() ?? ALTURA_PIVO_TOQUE);
        cam.definirZoom(z.antes + (Math.min(z.antes, zt) - z.antes) * kz);
        z.posto = cam.zoom();
      }
    }
    if (t - cam.mexeuEm() <= ESPERA_SEGUIR) noTunel.dela = true;
    if (noTunel.dela) {
      if (!na) noTunel = null;
      return;
    }
    if (noTunel.saiu !== null && noTunel.de) {
      // a volta: de onde ela olhava ao sair até onde olhava ao entrar (do rumo do trem), suave
      const k = suave((t - noTunel.saiu) / VOLTA_DO_TUNEL);
      const [r0, p0] = noTunel.de;
      cam.apontar(l.yaw + r0 + dif(noTunel.rel, r0) * k, p0 + (noTunel.pitch - p0) * k);
      if (k >= 1) noTunel = null;
      return;
    }
    // (onde o fantasminha da saída está: ele vai junto do vagão dela por um trecho, `saidaJunto`)
    const deitada = !!cam.deitada?.();
    const { x: gx, z: gz } = saidaJunto(trem, andadoNoTrilho(trem, l.x, l.z), deitada);
    // (o fantasminha na frente dela e de que lado; passado ele, a câmera volta para o trilho)
    const sy = Math.sin(l.yaw);
    const cy = Math.cos(l.yaw);
    const frente = (gx - l.x) * sy + (gz - l.z) * cy;
    const lado = (gx - l.x) * cy - (gz - l.z) * sy;
    const vira = deitada ? VIRA_NO_TUNEL.deitada : VIRA_NO_TUNEL.emPe;
    const pitch = pitchNoTunel(deitada, cam.alturaPivo?.() ?? ALTURA_PIVO_TOQUE);
    // (na curva, o fantasminha que vai junto, na frente e do lado de dentro, fica mais para o lado
    // dela, visto de onde a câmera está; a câmera vira um tico mais que esse tanto (girando em
    // volta dela, a câmera também vai para o lado), até `VIRA_NA_CURVA`: na tela em pé, estreita,
    // ele saía pela beira)
    const atras = cam.zoom() * Math.cos(pitch);
    const naReta = Math.atan2(FANTASMA_DA_SAIDA.dz, (deitada ? VAI_JUNTO.frente.deitada : VAI_JUNTO.frente.emPe) + atras);
    const mais = Math.min(VIRA_NA_CURVA, 1.6 * Math.max(0, Math.atan2(Math.abs(lado), frente + atras) - naReta));
    const rel = Math.sign(lado) * (vira + mais) * suave(frente / VIRA_INTEIRA_A);
    // de onde ela olhava ao entrar (do rumo do trem) até o enquadramento do túnel, pelo relógio:
    // depois de `ENTRA_NO_TUNEL` a câmera fica nele, mesmo com o trem andando (e num aparelho
    // lento, que desenha poucos quadros na passagem, chega lá do mesmo jeito)
    const k = suave((t - noTunel.entrou) / ENTRA_NO_TUNEL);
    cam.apontar(l.yaw + noTunel.rel + dif(rel, noTunel.rel) * k, noTunel.pitch + (pitch - noTunel.pitch) * k);
  };

  const lugarDaVez = (): Lugar | null => {
    if (atual && embarcou) {
      const tn = d.tempoNucleo();
      const l = tn === null ? null : lugarNoPasseio(d.plano, atual, tn);
      if (!l) return ultimo;
      const k = suave((agora - sentouEm) / DURA_SENTAR);
      if (k >= 1) return l;
      return {
        x: de[0] + (l.x - de[0]) * k,
        y: de[1] + (l.y - de[1]) * k + Math.sin(k * Math.PI) * 0.7,
        z: de[2] + (l.z - de[2]) * k,
        yaw: l.yaw,
      };
    }
    if (descendo) {
      const k = suave((agora - descendo.em) / DURA_DESCER);
      const a = descendo.de;
      const b = descendo.ate;
      return {
        x: a.x + (b[0] - a.x) * k,
        y: a.y + (b[1] - a.y) * k + Math.sin(k * Math.PI) * 0.6,
        z: a.z + (b[2] - a.z) * k,
        yaw: a.yaw,
      };
    }
    return null;
  };

  return {
    /** Uma vez por quadro, antes da física: `t` é o relógio da tela (s). */
    quadro(t: number): void {
      const dt = Math.max(0, Math.min(0.1, t - agora));
      // (o tempo de verdade deste quadro, até 1 s: a câmera que segue o morceguinho chega nele pelo
      // relógio, e não por quadro; num aparelho lento ela ficava para trás, olhando para dentro)
      const dtCamera = Math.max(0, Math.min(1, t - agora));
      agora = t;
      let s = noPasseioDaVista(d.vista(), d.voce);
      // largou o lugar por outro caminho (pulou para um amigo, foi para casa): não vale mais,
      // mesmo antes de o núcleo confirmar
      if (largou) {
        if (!s) largou = false;
        s = null;
      }
      if (s && (!atual || atual.b !== s.b || atual.i !== s.i || atual.vez !== s.vez)) {
        devolverZoom();
        atual = s;
        embarcou = false;
        descendo = null;
        saidaDada = null;
      } else if (!s && atual) {
        const fim = atual;
        if (embarcou) {
          // desceu: o pulinho até a estação (o lugar do núcleo; sem ele, a mesma conta)
          const tn = d.tempoNucleo() ?? 0;
          const ate =
            saidaDada ??
            brinquedoDoBaile(d.plano, PASSEIOS_BAILE.indexOf(fim.b))?.saida(fim.i, tn, d.jogador.y, fim.vez) ??
            null;
          if (ate)
            descendo = {
              de: ultimo ?? { x: d.jogador.x, y: d.jogador.y, z: d.jogador.z, yaw: 0 },
              ate,
              em: t,
            };
          d.aoDescer?.(fim);
        }
        devolverZoom();
        // (quem estava só na fila da estação continua onde está, em pé)
        atual = null;
        embarcou = false;
        saidaDada = null;
      }
      // o trem voltou (ou ela sentou com ele na estação): o pulinho até o lugar
      const tn = d.tempoNucleo();
      if (atual && !embarcou && tn !== null && jaEmbarcou(atual, tn)) {
        embarcou = true;
        de = [d.jogador.x, d.jogador.y, d.jogador.z];
        sentouEm = t;
        soltou = false;
        empurrando = 0;
        if (atual.b === 'carrossel' && d.camera) {
          // a câmera um pouco mais longe e, por um instante, descendo o olhar até passar por baixo
          // do toldo (depois a altura é da criança)
          zoomAntes = d.camera.zoom();
          // (acabamento de 9 dez: na tela deitada, mais perto, `ZOOM_DEITADA_NO_CARROSSEL`, mesmo se
          // ela estava mais longe: montada, a criança ficava pequena num canto da tela baixa. Na em
          // pé, a de antes, se era maior)
          zoomQuer = d.camera.deitada?.() ? ZOOM_DEITADA_NO_CARROSSEL : Math.max(zoomAntes, ZOOM_NO_CARROSSEL);
          d.camera.definirZoom(zoomQuer);
          zoomPosto = d.camera.zoom();
          // (se ela acabou de mexer na câmera, a câmera é dela: o olhar não desce sozinho)
          viraDesde = t - d.camera.mexeuEm() > ESPERA_SEGUIR ? { em: t, pitch: d.camera.pitch() } : null;
        }
        d.aoSentar?.(atual);
      }
      // sair andando (o carrossel e o balanço): o controle solto depois de sentar e empurrado de
      // novo por meio segundo pede para descer (uma vez)
      if (atual && embarcou && atual.b !== 'trem' && t - sentouEm > DURA_SENTAR && d.andando) {
        if (!d.andando()) {
          soltou = true;
          empurrando = 0;
        } else if (soltou) {
          empurrando += dt;
          if (empurrando >= SEGURAR_PARA_SAIR) {
            soltou = false;
            empurrando = 0;
            d.sair?.();
          }
        }
      }
      if (descendo && t - descendo.em >= DURA_DESCER) {
        // chegou ao chão: a física volta a valer daqui
        d.jogador.x = descendo.ate[0];
        d.jogador.y = descendo.ate[1];
        d.jogador.z = descendo.ate[2];
        descendo = null;
      }
      ultimo = lugarDaVez();
      tnQuadro = d.tempoNucleo();
      if (atual?.b === 'carrossel' && embarcou && ultimo) seguirNoCarrossel(t, dtCamera, ultimo);
      if (atual?.b === 'trem' && embarcou && ultimo && t - sentouEm > DURA_SENTAR) seguirNoTunel(t, ultimo);
    },
    /** Onde o boneco fica agora (null: em pé, a física vale). */
    lugar: (): Lugar | null => ultimo,
    /** Em qual lugar está (null: em pé, ou descendo); no trem, também na fila da estação. */
    sentado: (): NoPasseio | null => atual,
    /** Já no lugar (sentada, sendo levada)? */
    noLugar: (): boolean => !!atual && embarcou,
    /**
     * A criança vai para outro lugar de uma vez (para casa, para perto de um amigo): larga o
     * lugar já, sem o pulinho de descer. Devolve se estava num passeio (para avisar o núcleo).
     */
    largar(): boolean {
      const estava = !!atual;
      if (atual || descendo) {
        largou = !!atual;
        atual = null;
        embarcou = false;
        descendo = null;
        saidaDada = null;
        ultimo = null;
        devolverZoom();
      }
      return estava;
    },
    /** O núcleo disse onde pisar ao descer. */
    desceu(x: number, y: number, z: number): void {
      saidaDada = [x, y, z];
      if (descendo) descendo.ate = [x, y, z];
    },
    /**
     * A pose de sentado por cima da pose do boneco (entra com o pulinho). Com um gesto da roda
     * tocando, os braços são do gesto (o tchau aparece sentado).
     */
    pose(pose: Pose, gesto = false): Pose {
      if (!atual || !embarcou) return pose;
      const j = JUNTAS_PASSEIO[atual.b];
      return aplicarJuntas(pose, gesto ? semOsBracos(j) : j, suave((agora - sentouEm) / 0.3));
    },
    /**
     * Onde as mãos seguram agora (acerto do dono), depois do pulinho de sentar; null com um gesto
     * da roda tocando (os braços são do gesto) e fora de um lugar.
     */
    maos(gesto = false): PegadasDasMaos | null {
      if (gesto || !atual || !embarcou || tnQuadro === null || agora - sentouEm < DURA_SENTAR) return null;
      return maosNoPasseio(d.plano, atual, tnQuadro);
    },
    /** No balanço, o quanto o corpo inclina junto agora (entra com o pulinho de sentar). */
    inclina(): number {
      if (!atual || !embarcou || tnQuadro === null) return 0;
      return inclinaNoPasseio(atual, tnQuadro) * suave((agora - sentouEm) / DURA_SENTAR);
    },
  };
}

export type PasseiosNaTela = ReturnType<typeof criarPasseiosNaTela>;

/** O lugar e a pose de um amigo sentado num passeio (os outros jogadores, na tela de quem olha). */
export function amigoNoPasseio(
  plano: PlanoBaile,
  vista: PasseiosVista | null | undefined,
  id: string,
  tNucleo: number,
): (Lugar & { juntas: Juntas; juntasComGesto: Juntas; guardar: boolean; maos: PegadasDasMaos | null; balanco?: number }) | null {
  const s = noPasseioDaVista(vista, id);
  if (!s) return null;
  const l = lugarNoPasseio(plano, s, tNucleo);
  // (com um gesto da roda tocando, o amigo também vê os braços do gesto; T34: no banco, o tesouro
  // fica guardado e as asas, dobradas; e as mãos onde seguram, como as da criança desta tela)
  const j = JUNTAS_PASSEIO[s.b];
  return l
    ? {
        ...l,
        juntas: j,
        juntasComGesto: semOsBracos(j),
        guardar: true,
        maos: maosNoPasseio(plano, s, tNucleo),
        ...(s.b === 'balanco' ? { balanco: inclinaNoPasseio(s, tNucleo) } : {}),
      }
    : null;
}
