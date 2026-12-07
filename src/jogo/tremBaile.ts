/**
 * O Trem das Risadas (spec 027, parte 3): um brinquedo de cadeiras num trilho
 * (`src/jogo/cadeiras.ts`). Puro: o núcleo, a tela e os testes fazem a mesma conta.
 *
 * - **O trilho** é um laço de duas retas e duas curvas em volta do gramado da festa (o do esboço
 *   aprovado). A reta de cima, a da estação, corre para +x; a de baixo, a do túnel, para −x.
 * - **O horário** (dono, 7 dez, D4): o trem espera na estação e sai `ESPERA_TREM` segundos depois
 *   de a primeira criança sentar; quem senta nesses segundos vai junto. Quem chega com ele fora
 *   espera na estação e embarca quando ele volta (e ele sai de novo `ESPERA_TREM` depois). Cada
 *   embarque é uma volta inteira de `VOLTA_TREM` segundos; no fim, todos descem na estação.
 * - **O núcleo guarda só os lugares e a hora da partida** (a `vez` de cada lugar). Onde está cada
 *   vagão é conta do relógio do mundo: nada vai pela rede a cada quadro. O trem sai devagar,
 *   anda, e chega devagar; a velocidade fica abaixo dos 14 blocos/s da nuvem.
 * - **Os lugares:** 3 vagões de 3 (`MAX_JOGADORES` é 8). Quem senta vai para o vagão que já tem
 *   alguém (dois amigos vão juntos); com todos vazios, o primeiro, atrás da locomotiva.
 * - **Descer** é sempre na estação (ninguém fica preso dentro da cerca do laço).
 */
import type { PlanoTrem } from '../world/noiteFantasias';
import type { BrinquedoDeCadeiras, Lugar, P3 } from './cadeiras';

export type { PlanoTrem } from '../world/noiteFantasias';

/** Uma volta do trem (s, da partida até parar de novo na estação). */
export const VOLTA_TREM = 30;
/** Da primeira criança sentada até a partida (s). */
export const ESPERA_TREM = 3;
/** Que parte da volta ele leva para pegar velocidade (e a mesma para parar). */
export const ACELERA_TREM = 0.12;

/** Os vagões e os lugares de cada um. */
export const VAGOES_TREM = 3;
export const LUGARES_POR_VAGAO = 3;
export const LUGARES_TREM = VAGOES_TREM * LUGARES_POR_VAGAO;

/**
 * A geometria dos carros, em blocos de trilho atrás da frente da locomotiva (o meio de cada um) e
 * a altura do assento (dos pés de quem senta, acima do chão do trilho). Só conta de desenho e de
 * onde a criança fica: o desenho do trem (T34) acerta os números aqui, sem mexer na rede.
 */
export const CARROS_TREM = {
  /** O meio da locomotiva e o de cada vagão. */
  locomotiva: 1.15,
  vagoes: [3.75, 6.65, 9.55] as readonly number[],
  /** Os lugares de um vagão, do meio dele: o da frente, o do meio e o de trás. */
  lugares: [-0.8, 0, 0.8] as readonly number[],
  assento: 0.5,
} as const;

/** Até onde (blocos, no chão) da plataforma da estação a criança alcança o trem para sentar. */
export const ALCANCE_ESTACAO = 3;

const DUAS_PI = Math.PI * 2;

/** O comprimento do laço (blocos). */
export function comprimentoDoTrilho(p: PlanoTrem): number {
  return 4 * p.trilho.meio + DUAS_PI * p.trilho.raio;
}

/** O ponto do trilho na distância `s` (a partir do começo da reta de cima) e o rumo do trem ali. */
export function pontoDoTrilho(p: PlanoTrem, s: number): { x: number; z: number; dx: number; dz: number } {
  const { cx, cz, meio, raio } = p.trilho;
  const L = comprimentoDoTrilho(p);
  const L1 = 2 * meio;
  const L2 = L1 + Math.PI * raio;
  const L3 = L2 + 2 * meio;
  const u = ((s % L) + L) % L;
  if (u < L1) return { x: cx - meio + u, z: cz - raio, dx: 1, dz: 0 };
  if (u < L2) {
    const f = (u - L1) / raio;
    return { x: cx + meio + raio * Math.sin(f), z: cz - raio * Math.cos(f), dx: Math.cos(f), dz: Math.sin(f) };
  }
  if (u < L3) return { x: cx + meio - (u - L2), z: cz + raio, dx: -1, dz: 0 };
  const f = (u - L3) / raio;
  return { x: cx - meio - raio * Math.sin(f), z: cz + raio * Math.cos(f), dx: -Math.cos(f), dz: -Math.sin(f) };
}

/** A distância (no chão) de (x, z) até o meio do trilho. */
export function distanciaAoTrilho(p: PlanoTrem, x: number, z: number): number {
  const { cx, cz, meio, raio } = p.trilho;
  const ax = Math.abs(x - cx);
  if (ax <= meio) return Math.abs(Math.abs(z - cz) - raio);
  return Math.abs(Math.hypot(ax - meio, z - cz) - raio);
}

/**
 * Quanto da volta já foi andado (0 a 1) com `f` da volta passado: sai devagar, anda igual e chega
 * devagar (antes da partida, 0; depois da chegada, 1).
 */
export function andadoNaVolta(f: number): number {
  if (!(f > 0)) return 0;
  if (f >= 1) return 1;
  const a = ACELERA_TREM;
  const v = 1 / (1 - a);
  if (f < a) return (0.5 * v * f * f) / a;
  if (f > 1 - a) return 1 - (0.5 * v * (1 - f) * (1 - f)) / a;
  return v * (f - a / 2);
}

/** A maior velocidade do trem (blocos/s): no meio da volta. */
export function velocidadeMaxima(p: PlanoTrem): number {
  return comprimentoDoTrilho(p) / VOLTA_TREM / (1 - ACELERA_TREM);
}

/** Onde está a frente da locomotiva (distância no trilho) no instante `t`, na volta que saiu em `vez`. */
export function frenteDoTrem(p: PlanoTrem, t: number, vez: number): number {
  const f = Number.isFinite(vez) ? (t - vez) / VOLTA_TREM : 1;
  return p.s0 + comprimentoDoTrilho(p) * andadoNaVolta(f);
}

/** O trem está fora da estação (andando) no instante `t`, na volta que saiu em `vez`? */
export const tremAndando = (t: number, vez: number): boolean => t > vez && t < vez + VOLTA_TREM;

/** O ponto do meio do trilho `atras` blocos atrás da frente da locomotiva, `y` acima do chão dele. */
function noTrem(p: PlanoTrem, t: number, vez: number, atras: number, y = 0): Lugar {
  const q = pontoDoTrilho(p, frenteDoTrem(p, t, vez) - atras);
  return { x: q.x, y: p.trilho.y + y, z: q.z, yaw: Math.atan2(q.dx, q.dz) };
}

/** O carro `c` (0 a locomotiva, 1 a 3 os vagões): o meio dele no chão do trilho e o rumo. */
export function carroDoTrem(p: PlanoTrem, c: number, t: number, vez: number): Lugar {
  const atras = c <= 0 ? CARROS_TREM.locomotiva : (CARROS_TREM.vagoes[c - 1] ?? CARROS_TREM.vagoes[0]);
  return noTrem(p, t, vez, atras);
}

/** O vagão (0 a 2) e o lugar nele (0 a 2) do lugar `i` do trem. */
export const vagaoDoLugar = (i: number): number => Math.floor(i / LUGARES_POR_VAGAO);

/** Onde está o lugar `i` (os pés de quem senta) e para onde o corpo olha. Fora da lista, o 0. */
export function lugarNoTrem(p: PlanoTrem, i: number, t: number, vez: number): Lugar {
  const k = Number.isInteger(i) && i >= 0 && i < LUGARES_TREM ? i : 0;
  const atras = CARROS_TREM.vagoes[vagaoDoLugar(k)] + CARROS_TREM.lugares[k % LUGARES_POR_VAGAO];
  return noTrem(p, t, vez, atras, CARROS_TREM.assento);
}

/** Onde quem estava no lugar `i` desce: na estação, um do lado do outro (nunca dentro do laço). */
export function saidaDoTrem(p: PlanoTrem, i: number): P3 {
  const k = Number.isInteger(i) && i >= 0 && i < LUGARES_TREM ? i : 0;
  const [x, y, z] = p.saida;
  return [x + (k - (LUGARES_TREM - 1) / 2) * 0.5, y, z];
}

/** A distância (no chão) da criança até a plataforma da estação (0 em cima dela). */
export function distanciaDaEstacao(p: PlanoTrem, x: number, z: number): number {
  const e = p.estacao;
  return Math.hypot(Math.max(0, e.x0 - x, x - e.x1), Math.max(0, e.z0 - z, z - e.z1));
}

/**
 * O lugar livre que a criança pega: no vagão que já tem mais gente e ainda tem lugar (dois amigos
 * vão juntos); com todos vazios, o primeiro. -1: o trem está cheio.
 */
export function escolherNoTrem(ocupada: (i: number) => boolean): number {
  let melhor = -1;
  let gente = -1;
  for (let v = 0; v < VAGOES_TREM; v++) {
    let n = 0;
    let livre = -1;
    for (let k = 0; k < LUGARES_POR_VAGAO; k++) {
      const i = v * LUGARES_POR_VAGAO + k;
      if (ocupada(i)) n++;
      else if (livre < 0) livre = i;
    }
    if (livre >= 0 && n > gente) {
      gente = n;
      melhor = livre;
    }
  }
  return melhor;
}

const ms = (t: number) => Math.round(t * 1000) / 1000;

/**
 * Em qual volta (a hora da partida) quem senta agora vai: a que espera na estação; com o trem
 * fora, a próxima (ele volta e sai de novo `ESPERA_TREM` depois); com ele parado e vazio, uma
 * nova, daqui a `ESPERA_TREM`. `atual` é a partida da volta de agora (-Infinity: nunca saiu) e
 * `proxima`, a da volta já marcada por quem espera (null: nenhuma).
 */
export function vezDoEmbarque(atual: number, proxima: number | null, t: number): number {
  if (t < atual) return atual;
  if (proxima !== null) return proxima;
  if (t < atual + VOLTA_TREM) return ms(atual + VOLTA_TREM + ESPERA_TREM);
  return ms(t + ESPERA_TREM);
}

/**
 * Quando quem sentou em `desde` para a volta `vez` entra no trem: na hora, se o trem está na
 * estação; se ele estava fora, quando ele volta (`ESPERA_TREM` antes da partida).
 */
export const embarqueNaVolta = (vez: number, desde: number): number =>
  Math.max(desde, vez - ESPERA_TREM);

/** O trem como brinquedo de cadeiras (a `vez` de cada lugar é a hora da partida). */
export function tremComoBrinquedo(p: PlanoTrem): BrinquedoDeCadeiras {
  return {
    cadeiras: LUGARES_TREM,
    alcance: ALCANCE_ESTACAO,
    lugar: (i, t, vez = -Infinity) => lugarNoTrem(p, i, t, vez),
    saida: (i) => saidaDoTrem(p, i),
    distancia: (x, z) => distanciaDaEstacao(p, x, z),
    escolher: (_x, _z, _t, ocupada) => escolherNoTrem(ocupada),
  };
}
