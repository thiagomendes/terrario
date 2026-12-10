/**
 * O carrossel de morcegos e o balanço de teia da Noite das Fantasias (spec 027, parte 3, T35), como
 * brinquedos de cadeiras (`src/jogo/cadeiras.ts`). Puro: o núcleo, a tela e os testes fazem a
 * mesma conta, no relógio do mundo (o do núcleo), sem mensagem nenhuma por quadro.
 *
 * - **O carrossel de morcegos** gira sempre (como o da Vila) e os morceguinhos de montar sobem e
 *   descem, os vizinhos em tempos opostos. A criança desce quando escolhe, para fora, no rumo do
 *   morceguinho dela. Quem senta vai para o lado de quem já está lá: dois amigos vão juntos.
 * - **O balanço de teia** é um balanço redondo, pendurado por quatro cordas numa viga de tábua;
 *   cabem três, sentados na beirada e olhando para fora; balança sozinho, devagar, para a frente e
 *   para trás. Desce quando escolhe, pela frente ou por trás, longe de onde ele vai e vem.
 *
 * Nada aqui acaba sozinho: o passeio é de quem está sentado até ela pedir para sair.
 */
import type { CaixaSolida } from '../player/fisica';
import type { BalancoBaile, CarrosselBaile } from '../world/noiteFantasias';
import { livreMaisPerto, type BrinquedoDeCadeiras, type Lugar, type P3 } from './cadeiras';

const DUAS_PI = Math.PI * 2;

// ------------------------------------------------------------------ o carrossel de morcegos

/** Os morceguinhos de montar (os 8 da sala cabem juntos, como no carrossel da Vila). */
export const MORCEGOS_CARROSSEL = 8;
/** Uma volta a cada tantos segundos; o morceguinho sobe e desce a cada tantos, tanto (blocos). */
export const VOLTA_CARROSSEL_BAILE = 16;
export const SOBE_DESCE_MORCEGO = 3.2;
export const ALTURA_SOBE_DESCE_MORCEGO = 0.15;
/**
 * O alto da plataforma (do chão) e o assento do morceguinho embaixo (os pés, do chão). Portão
 * visual da parte 3 (8 dez): o morceguinho subiu no varão (era 0,75, subindo 0,3), como bichinho de
 * carrossel, com o corpo e a barriga à vista embaixo de quem monta, e não mais com os pés e a
 * cabeça rentes ao chão; o alto de cima ficou onde era (1,05), para a câmera de quem monta seguir
 * por baixo da beirada do toldo.
 */
export const PLATAFORMA_CARROSSEL = 0.3;
export const ASSENTO_MORCEGO = 0.9;
/** Até onde (blocos, da beira) a criança alcança o carrossel para sentar. */
export const ALCANCE_CARROSSEL = 3;
/**
 * O alto do toldo, do chão (o mastro do meio vai até ele; a beirada fica 0,6 abaixo). Alto o
 * bastante para a câmera de quem vai montada passar por baixo da beirada (a altura dos olhos de
 * quem está em pé, com o morceguinho lá em cima, chega a 2,9).
 */
export const TOLDO_CARROSSEL = 3.9;

/**
 * O quanto cada morceguinho (com quem monta, o varão e o guidão) vira para fora da roda (rad,
 * negativo: para fora). Acabamento de 9 dez: na roda de 2,2 com oito, o morceguinho de trás, reto
 * na volta, punha a cara e a orelhona nas costas de quem monta no da frente (até 10 cm para dentro
 * dela); virado um tico para fora, olhando para quem está vendo, a cabeça dele passa ao lado, longe
 * das costas. Só o rumo do corpo muda: o lugar (os pés) e o sobe e desce são os mesmos, e o núcleo
 * não usa o rumo.
 */
export const GIRO_MORCEGO = -0.25;

/** O ângulo do morceguinho `i` no instante `t` (rad, só cresce). */
export function anguloDoMorcego(i: number, t: number): number {
  return (DUAS_PI * t) / VOLTA_CARROSSEL_BAILE + (i * DUAS_PI) / MORCEGOS_CARROSSEL;
}

/** Quanto o morceguinho `i` subiu agora (0 embaixo, 1 em cima; os vizinhos em tempos opostos). */
export function subidaDoMorcego(i: number, t: number): number {
  return (1 + Math.sin((DUAS_PI * t) / SOBE_DESCE_MORCEGO + i * Math.PI)) / 2;
}

/** Onde está o morceguinho `i` (os pés de quem monta) e para onde o corpo olha (a roda gira). */
export function lugarNoCarrossel(c: CarrosselBaile, i: number, t: number): Lugar {
  const k = Number.isInteger(i) && i >= 0 && i < MORCEGOS_CARROSSEL ? i : 0;
  const a = anguloDoMorcego(k, t);
  return {
    x: c.x + Math.sin(a) * c.raio,
    y: c.y + ASSENTO_MORCEGO + subidaDoMorcego(k, t) * ALTURA_SOBE_DESCE_MORCEGO,
    z: c.z + Math.cos(a) * c.raio,
    yaw: a + Math.PI / 2 + GIRO_MORCEGO,
  };
}

/** Onde desce quem estava no morceguinho `i`: para fora, no rumo dele, um passo além da beira. */
export function saidaDoCarrossel(c: CarrosselBaile, i: number, t: number): P3 {
  const l = lugarNoCarrossel(c, i, t);
  const d = Math.hypot(l.x - c.x, l.z - c.z) || 1;
  const fora = c.beira + 1.1;
  return [c.x + ((l.x - c.x) / d) * fora, c.y, c.z + ((l.z - c.z) / d) * fora];
}

/**
 * O morceguinho livre que a criança em (x, z) pega: com alguém já montado, o livre do lado dele
 * (dois amigos vão juntos); sem ninguém, o livre mais perto dela. -1: nenhum livre.
 */
export function escolherNoCarrossel(c: CarrosselBaile, x: number, z: number, t: number, ocupada: (i: number) => boolean): number {
  const n = MORCEGOS_CARROSSEL;
  const montados = [...Array(n).keys()].filter((i) => ocupada(i));
  if (!montados.length) return livreMaisPerto(carrosselComoBrinquedo(c), x, z, t, ocupada);
  for (let d = 1; d < n; d++)
    for (const m of montados)
      for (const lado of [1, -1]) {
        const i = (((m + lado * d) % n) + n) % n;
        if (!ocupada(i)) return i;
      }
  return -1;
}

export function carrosselComoBrinquedo(c: CarrosselBaile): BrinquedoDeCadeiras {
  return {
    cadeiras: MORCEGOS_CARROSSEL,
    alcance: ALCANCE_CARROSSEL,
    lugar: (i, t) => lugarNoCarrossel(c, i, t),
    saida: (i, t) => saidaDoCarrossel(c, i, t),
    distancia: (x, z) => Math.max(0, Math.hypot(x - c.x, z - c.z) - c.beira),
    escolher: (x, z, t, ocupada) => escolherNoCarrossel(c, x, z, t, ocupada),
  };
}

// ------------------------------------------------------------------ o balanço de teia

/** Os lugares na beirada do balanço (cabem três). */
export const LUGARES_BALANCO = 3;
/** Um vai e vem a cada tantos segundos, até tanto (rad) para cada lado: devagar. */
export const PERIODO_BALANCO = 4.4;
export const AMPLITUDE_BALANCO = 0.28;
/** Quem senta fica um tico para dentro da beirada (do meio, em raios). */
export const NA_BEIRADA = 0.62;
/** Até onde (blocos, da pegada) a criança alcança o balanço para sentar. */
export const ALCANCE_BALANCO = 2.5;

/** O ângulo das cordas agora (rad; 0 parado embaixo; positivo, o assento vai para -z). */
export function anguloDoBalanco(t: number): number {
  return AMPLITUDE_BALANCO * Math.sin((DUAS_PI * t) / PERIODO_BALANCO);
}

/**
 * Um ponto do balanço no mundo no instante `t`: `lado` em x e `frente` em z no referencial do
 * balanço (o meio do assento na origem, deitado), `alto` acima do assento. As cordas giram em
 * volta da viga (em x): o balanço inteiro gira junto, como pendurado.
 */
export function pontoNoBalanco(b: BalancoBaile, lado: number, frente: number, alto: number, t: number): P3 {
  const th = anguloDoBalanco(t);
  // (da viga para baixo, até o assento, e daí para o ponto: tudo girado de `th` em volta de x)
  const dy = -b.corda + alto;
  const dz = frente;
  const c = Math.cos(th);
  const s = Math.sin(th);
  return [b.x + lado, b.y + b.alto + dy * c - dz * s, b.z + dy * s + dz * c];
}

/** Onde está o lugar `i` (os pés de quem senta, na beirada) e para onde o corpo olha (para fora). */
export function lugarNoBalanco(b: BalancoBaile, i: number, t: number): Lugar {
  const k = Number.isInteger(i) && i >= 0 && i < LUGARES_BALANCO ? i : 0;
  // (um olhando para a frente, os outros dois um de cada lado, para trás)
  const a = (k * DUAS_PI) / LUGARES_BALANCO;
  const r = b.raio * NA_BEIRADA;
  const [x, y, z] = pontoNoBalanco(b, Math.sin(a) * r, Math.cos(a) * r, 0, t);
  return { x, y, z, yaw: a };
}

/** Quanto o balanço vai e vem para cada lado (blocos, em z, o meio do assento). */
export const vaiEVem = (b: BalancoBaile): number => Math.sin(AMPLITUDE_BALANCO) * b.corda;

/**
 * Onde desce quem estava no lugar `i`: pela frente ou por trás (o lado para onde ele olha, que não
 * muda com o vai e vem), fora do vai e vem, na altura dele na viga.
 */
export function saidaDoBalanco(b: BalancoBaile, i: number): P3 {
  const k = Number.isInteger(i) && i >= 0 && i < LUGARES_BALANCO ? i : 0;
  const a = (k * DUAS_PI) / LUGARES_BALANCO;
  const lado = Math.cos(a) >= 0 ? 1 : -1;
  return [b.x + Math.sin(a) * b.raio * NA_BEIRADA, b.y, b.z + lado * (vaiEVem(b) + b.raio + 1.1)];
}

/** A distância (no chão) da criança até o balanço: 0 dentro da pegada (a viga e o vai e vem). */
export function distanciaDoBalanco(b: BalancoBaile, x: number, z: number): number {
  const fz = vaiEVem(b) + b.raio;
  return Math.hypot(Math.max(0, Math.abs(x - b.x) - b.meiaViga), Math.max(0, Math.abs(z - b.z) - fz));
}

export function balancoComoBrinquedo(b: BalancoBaile): BrinquedoDeCadeiras {
  return {
    cadeiras: LUGARES_BALANCO,
    alcance: ALCANCE_BALANCO,
    lugar: (i, t) => lugarNoBalanco(b, i, t),
    saida: (i) => saidaDoBalanco(b, i),
    distancia: (x, z) => distanciaDoBalanco(b, x, z),
    escolher: (x, z, t, ocupada) => livreMaisPerto(balancoComoBrinquedo(b), x, z, t, ocupada),
  };
}

// ------------------------------------------------------------------ as caixas e o volume livre

/**
 * O que segura o boneco andando: o carrossel inteiro e o balanço inteiro, com o vai e vem e o
 * pórtico (sobe-se pelo toque; ninguém atravessa o balanço nem os amigos sentados nele).
 */
export function caixasDosBrinquedos(c: CarrosselBaile, b: BalancoBaile): CaixaSolida[] {
  const r = c.beira * Math.cos(Math.PI / 8);
  const fz = vaiEVem(b) + b.raio;
  return [
    [c.x - r, c.y, c.z - r * 0.42, c.x + r, c.y + TOLDO_CARROSSEL, c.z + r * 0.42],
    [c.x - r * 0.42, c.y, c.z - r, c.x + r * 0.42, c.y + TOLDO_CARROSSEL, c.z + r],
    [c.x - r * 0.72, c.y, c.z - r * 0.72, c.x + r * 0.72, c.y + TOLDO_CARROSSEL, c.z + r * 0.72],
    [b.x - b.meiaViga - PE_DO_PORTICO, b.y, b.z - fz, b.x + b.meiaViga + PE_DO_PORTICO, b.y + b.alto + 0.2, b.z + fz],
  ];
}

/** Até onde os pés do pórtico vão além da ponta da viga (blocos, em x). */
export const PE_DO_PORTICO = 0.35;

/**
 * Quem está (salva, ou entrando) dentro do carrossel ou do balanço, abaixo do alto deles, sai pela
 * saída do brinquedo do lado dela: o lugar, ou null (fora dos dois). Ninguém fica preso numa caixa.
 */
export function foraDosBrinquedos(c: CarrosselBaile, b: BalancoBaile, x: number, y: number, z: number): P3 | null {
  const M = 0.3;
  if (y < c.y + TOLDO_CARROSSEL && y > c.y - 2 && Math.hypot(x - c.x, z - c.z) < c.beira + M) {
    const d = Math.hypot(x - c.x, z - c.z);
    const [ux, uz] = d > 1e-6 ? [(x - c.x) / d, (z - c.z) / d] : [0, 1];
    const fora = c.beira + 1.1;
    return [c.x + ux * fora, c.y, c.z + uz * fora];
  }
  const fz = vaiEVem(b) + b.raio;
  if (
    y < b.y + b.alto + 0.2 &&
    y > b.y - 2 &&
    Math.abs(x - b.x) < b.meiaViga + PE_DO_PORTICO + M &&
    Math.abs(z - b.z) < fz + M
  ) {
    const lado = z >= b.z ? 1 : -1;
    return [Math.max(b.x - b.meiaViga, Math.min(b.x + b.meiaViga, x)), b.y, b.z + lado * (fz + 1.1)];
  }
  return null;
}

/**
 * As células (mundo) que ficam livres (ninguém constrói nelas): o carrossel com o que ele alcança
 * e o balanço com o vai e vem dele, até o alto do toldo e da viga.
 */
export function celulasDosBrinquedos(c: CarrosselBaile, b: BalancoBaile): [number, number, number][] {
  const out: [number, number, number][] = [];
  const R = c.beira + 0.5;
  for (let x = Math.floor(c.x - R); x <= Math.floor(c.x + R); x++)
    for (let z = Math.floor(c.z - R); z <= Math.floor(c.z + R); z++) {
      if (Math.hypot(x + 0.5 - c.x, z + 0.5 - c.z) > R + 0.71) continue;
      for (let y = c.y; y < c.y + Math.ceil(TOLDO_CARROSSEL) + 1; y++) out.push([x, y, z]);
    }
  const fz = vaiEVem(b) + b.raio + 0.5;
  for (let x = Math.floor(b.x - b.meiaViga - 0.6); x <= Math.floor(b.x + b.meiaViga + 0.6); x++)
    for (let z = Math.floor(b.z - fz); z <= Math.floor(b.z + fz); z++)
      for (let y = b.y; y < b.y + Math.ceil(b.alto) + 1; y++) out.push([x, y, z]);
  return out;
}
