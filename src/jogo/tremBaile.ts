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
import type { CaixaSolida } from '../player/fisica';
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
 * onde a criança fica (a rede leva só o lugar e a partida).
 *
 * T34: a locomotiva do esboço (2,3 de comprido) e os vagões abertos esticados para três bancos em
 * fila (o esboço tinha um banco por vagão): um banco a cada 1,05, a medida do boneco sentado (as
 * costas a 0,41 atrás dos pés e os joelhos a 0,42 na frente, mais o encosto do banco). O assento
 * do banco fica a 0,805 do chão (o do esboço); os pés do boneco sentado, um tico acima.
 */
export const CARROS_TREM = {
  /** O comprimento da locomotiva e o de cada vagão, e o vão do engate entre os carros. */
  comprimentoLocomotiva: 2.3,
  comprimentoVagao: 3.3,
  engate: 0.3,
  /** O meio da locomotiva e o de cada vagão. */
  locomotiva: 1.15,
  vagoes: [4.25, 7.85, 11.45] as readonly number[],
  /** Os lugares de um vagão, do meio dele: o da frente, o do meio e o de trás. */
  lugares: [-1.05, 0, 1.05] as readonly number[],
  /** O alto do banco (do chão do trilho) e os pés de quem senta nele. */
  banco: 0.805,
  assento: 0.82,
  /** A meia largura dos carros. */
  meiaLargura: 0.51,
} as const;

/** O comprimento do trem inteiro (da frente da locomotiva ao fim do último vagão). */
export const COMPRIMENTO_TREM =
  CARROS_TREM.vagoes[CARROS_TREM.vagoes.length - 1] + CARROS_TREM.comprimentoVagao / 2;

/**
 * O túnel curto e claro (o do esboço aprovado, dono, 20 nov: "agora ficou ótimo o trem"): paredes
 * de tábua em pé até `parede`, o teto em arco de raio `raio` por cima (o alto no meio: 4,25), na
 * reta de baixo do laço, com `comprimento` de ponta a ponta. A folga sobre o passageiro mais alto
 * possível é medida no teste (`tests/jogo/tremFolga.test.ts`).
 */
export const TUNEL_TREM = { comprimento: 8, raio: 1.45, parede: 2.8, espessura: 0.12 } as const;

/**
 * A cerquinha baixa do laço (spec: "o trilho é cercado por uma cerquinha baixa, e só se entra
 * pela estação"): por fora e por dentro, a `afastada` do meio do trilho (o vagão e os braços de
 * quem vai sentado passam livres), com `altura`. No túnel as paredes dele fazem a cerca. Fechada:
 * da plataforma, um toque no trem senta.
 *
 * Ela segura até `solida`, mais alto que o desenho e que o pulo do chão (1,45 bloco), como os
 * brinquedos pequenos da Vila (a criança esbarra, nunca pula para dentro). Quem entra mesmo assim
 * (de cima de um bloco, voando no criativo) volta à estação ao pisar no laço (`presoNoLaco`).
 */
export const CERCA_TREM = { afastada: 1.6, altura: 0.85, solida: 1.5, espessura: 0.12 } as const;

/** O arco da estação: a grossura dos postes e o alto da placa (do chão). */
export const PORTAL_TREM = { poste: 0.26, alto: 3.2 } as const;

/**
 * A janela do túnel (a n10, T36): o trecho do trilho do túnel, `antes` blocos antes da boca de
 * entrada e `depois` blocos depois da de saída (pela reta de baixo e o começo da curva), onde o
 * tchau aos fantasminhas conta. Na velocidade do meio da volta, cada lugar passa nela pelo menos
 * 4 s (o teste confere).
 *
 * (Portão visual da parte 3, 3ª rodada: com 3 depois da saída, a janela acabava 1 s depois de a
 * carinha do fantasminha da saída ficar grande na tela deitada. Agora ele vai junto do vagão da
 * criança por esse trecho, e a mãozinha da dica fica uns 3 s à vista em toda tela.)
 */
export const JANELA_TUNEL = { antes: 3, depois: 10.5 } as const;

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

/**
 * Onde quem estava no lugar `i` desce: na plataforma da estação, do lado do banco dele com o trem
 * parado (um do lado do outro, como desceram), fora da cerca e nunca dentro do laço.
 */
export function saidaDoTrem(p: PlanoTrem, i: number): P3 {
  const k = Number.isInteger(i) && i >= 0 && i < LUGARES_TREM ? i : 0;
  const atras = CARROS_TREM.vagoes[vagaoDoLugar(k)] + CARROS_TREM.lugares[k % LUGARES_POR_VAGAO];
  const q = pontoDoTrilho(p, p.s0 - atras);
  const e = p.estacao;
  // (do trilho para o lado da plataforma, a um passo da beira dela)
  const meioZ = (e.z0 + e.z1) / 2;
  const meioX = (e.x0 + e.x1) / 2;
  const nx = q.dz;
  const nz = -q.dx;
  const lado = nx * (meioX - q.x) + nz * (meioZ - q.z) >= 0 ? 1 : -1;
  const d = CERCA_TREM.afastada + 0.15;
  const M = 0.4;
  const x = Math.min(e.x1 - M, Math.max(e.x0 + M, q.x + nx * lado * d));
  const z = Math.min(e.z1 - M, Math.max(e.z0 + M, q.z + nz * lado * d));
  return [Math.round(x * 1000) / 1000, e.y, Math.round(z * 1000) / 1000];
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

// ------------------------------------------------------------------ o túnel, a cerca e o laço

/** O túnel no mundo: as pontas (x), a linha do trilho dentro dele (z) e o chão (y). */
export function tunelDoTrem(p: PlanoTrem): { x0: number; x1: number; z: number; y: number } {
  return { x0: p.tunel.x0, x1: p.tunel.x1, z: p.trilho.cz + p.trilho.raio, y: p.trilho.y };
}

/** O vão de dentro do túnel: até a face de dentro das paredes e do arco. */
const VAO_TUNEL = TUNEL_TREM.raio - TUNEL_TREM.espessura / 2;

/**
 * A folga de um ponto do corte do túnel (`dz` do meio do trilho para o lado, `dy` acima do chão)
 * até a face de dentro: até a parede embaixo do arco, até o arco em cima. Negativa: atravessa.
 */
export function folgaNoTunel(dz: number, dy: number): number {
  const h = TUNEL_TREM.parede;
  return dy <= h ? VAO_TUNEL - Math.abs(dz) : VAO_TUNEL - Math.hypot(dz, dy - h);
}

/**
 * A célula (inteira) segura a câmera por causa do túnel? A casca dele (as paredes, o arco e a
 * moldura das bocas) segura; o vão de dentro não (a câmera a bordo fica dentro dele, chegando
 * perto da criança, e nunca atravessa a parede).
 */
export function seguraCameraNoTunel(p: PlanoTrem, x: number, y: number, z: number): boolean {
  const t = tunelDoTrem(p);
  const R = TUNEL_TREM.raio + TUNEL_TREM.espessura / 2;
  const BOCA = 0.35;
  if (x + 1 <= t.x0 - BOCA || x >= t.x1 + BOCA) return false;
  if (z + 1 <= t.z - R - 0.2 || z >= t.z + R + 0.2) return false;
  if (y + 1 <= t.y || y >= t.y + TUNEL_TREM.parede + R + 0.4) return false;
  for (const dz of [z - t.z, z + 1 - t.z])
    for (const dy of [y - t.y, y + 1 - t.y]) if (dy < 0 || folgaNoTunel(dz, dy) < 0) return true;
  return false;
}

/**
 * T37 (portão visual da T34): a bordo do trem, a célula (inteira) por onde passa a cerquinha do
 * laço, de fora ou de dentro, segura a câmera até o alto da cerca. Sem isso, olhando para cima, a
 * câmera ficava baixa do outro lado da cerca (na plataforma da estação) e as tábuas passavam na
 * frente da cabeça da criança; assim ela para antes da cerca, ou passa por cima dela. No túnel a
 * cerca não existe (as paredes dele seguram, `seguraCameraNoTunel`). Só a bordo: em pé, a câmera
 * continua livre por cima da cerquinha baixa.
 */
export function seguraCameraNaCerca(p: PlanoTrem, x: number, y: number, z: number): boolean {
  const { cx, cz, meio, raio } = p.trilho;
  if (y >= p.trilho.y + CERCA_TREM.altura || y + 1 <= p.trilho.y) return false;
  const t = tunelDoTrem(p);
  // (a célula inteira no trecho do túnel; a das bocas ainda tem cerca até elas)
  if (z + 1 > cz && x >= t.x0 && x + 1 <= t.x1) return false;
  // a distância da célula até a linha do meio do laço (a reta entre os meios das curvas, menos o
  // raio): a menor, da célula inteira; a maior, numa das quinas (a conta é convexa)
  const gx = Math.max(0, x - (cx + meio), cx - meio - (x + 1));
  const gz = Math.max(0, z - cz, cz - (z + 1));
  const menor = Math.hypot(gx, gz) - raio;
  let maior = -Infinity;
  for (const qx of [x, x + 1])
    for (const qz of [z, z + 1])
      maior = Math.max(maior, Math.hypot(Math.max(0, Math.abs(qx - cx) - meio), qz - cz) - raio);
  const a = CERCA_TREM.afastada;
  return (menor <= a && maior >= a) || (menor <= -a && maior >= -a);
}

/**
 * A distância no trilho (de 0 ao comprimento do laço, como em `pontoDoTrilho`) do ponto do meio
 * do trilho mais perto de (x, z): pela reta ou pela curva do lado dele.
 */
export function andadoNoTrilho(p: PlanoTrem, x: number, z: number): number {
  const { cx, cz, meio, raio } = p.trilho;
  const L1 = 2 * meio;
  const L2 = L1 + Math.PI * raio;
  const L3 = L2 + 2 * meio;
  if (x > cx + meio) return L1 + raio * Math.atan2(x - cx - meio, cz - z);
  if (x < cx - meio) return L3 + raio * Math.atan2(cx - meio - x, z - cz);
  return z < cz ? x - (cx - meio) : L2 + (cx + meio - x);
}

/**
 * A janela do túnel na distância do trilho (`andadoNoTrilho`): de `JANELA_TUNEL.antes` antes da
 * boca de entrada a `JANELA_TUNEL.depois` depois da boca de saída.
 */
export function trechoDaJanela(p: PlanoTrem): [number, number] {
  const t = tunelDoTrem(p);
  const { cx, meio, raio } = p.trilho;
  const L2 = 2 * meio + Math.PI * raio;
  return [L2 + (cx + meio - t.x1) - JANELA_TUNEL.antes, L2 + (cx + meio - t.x0) + JANELA_TUNEL.depois];
}

/** O lugar está na janela do túnel (no trilho, do trecho dela: `trechoDaJanela`)? */
export function naJanelaDoTunel(p: PlanoTrem, x: number, z: number): boolean {
  if (distanciaAoTrilho(p, x, z) > 1) return false;
  const u = andadoNoTrilho(p, x, z);
  const [a, b] = trechoDaJanela(p);
  return u >= a && u <= b;
}

/**
 * Dentro da cerca de fora do laço (o trilho, o túnel e o miolo do laço)? `folga` alarga a conta
 * (para fora). A plataforma da estação fica do lado de fora da cerca.
 */
export function noLaco(p: PlanoTrem, x: number, z: number, folga = 0): boolean {
  const { cx, cz, meio, raio } = p.trilho;
  const R = raio + CERCA_TREM.afastada + folga;
  const ax = Math.max(0, Math.abs(x - cx) - meio);
  return Math.hypot(ax, z - cz) <= R;
}

/**
 * O ponto do lado de fora do laço (a `folga` da cerca, para fora) mais perto de (x, z): o mesmo
 * lugar se já está fora. O bichinho premium que segue a criança anda por ali em vez de entrar.
 */
export function foraDoLaco(p: PlanoTrem, x: number, z: number, folga: number): [number, number] {
  if (!noLaco(p, x, z, folga)) return [x, z];
  const { cx, cz, meio, raio } = p.trilho;
  const R = raio + CERCA_TREM.afastada + folga + 1e-6;
  // o ponto mais perto na linha do meio do laço, e daí para fora (do meio exato, para o lado de z)
  const mx = Math.min(cx + meio, Math.max(cx - meio, x));
  const dx = x - mx;
  const dz = z - cz;
  const d = Math.hypot(dx, dz);
  return d < 1e-9 ? [mx, cz + R] : [mx + (dx / d) * R, cz + (dz / d) * R];
}

/**
 * O laço para o bichinho premium que segue a criança (só desenho, `premiumMundo.ts`): ele não
 * entra (a folga do corpo dele, meio bloco); andando ela colada na cerca, ele vai por fora dela;
 * com ela sentada no trem, espera na plataforma, um tico ao lado de onde quem desce pisa.
 */
export function bichoForaDoLaco(p: PlanoTrem): {
  dentro(x: number, z: number): boolean;
  criancaDentro(x: number, z: number): boolean;
  fora(x: number, z: number): [number, number];
  espera(x: number, z: number): [number, number];
} {
  return {
    dentro: (x, z) => noLaco(p, x, z, 0.5),
    criancaDentro: (x, z) => noLaco(p, x, z, -DENTRO_DO_LACO),
    fora: (x, z) => foraDoLaco(p, x, z, 0.6),
    espera: () => [p.saida[0] + 1.2, p.saida[2]],
  };
}

/**
 * A coluna (x, z inteiros) é do laço, com a cerca e meio bloco de fora dela? Quem procura onde pôr
 * a criança (o pulo para perto do amigo sentado no trem) não a põe ali.
 */
export function colunaDoLaco(p: PlanoTrem, x: number, z: number): boolean {
  return noLaco(p, x + 0.5, z + 0.5, 0.5);
}

/** A folga (blocos, para dentro) da conta de quem está preso no laço: quem encosta de fora, não. */
const DENTRO_DO_LACO = 0.25;

/**
 * Quem está em pé no laço, dentro da cerca (pulou de cima de um bloco, pousou voando)? Do chão do
 * trilho até o alto do volume. A estação fica fora da cerca: quem espera nela não conta.
 */
export function presoNoLaco(p: PlanoTrem, x: number, y: number, z: number): boolean {
  const Y = p.trilho.y;
  return y > Y - 0.5 && y < Y + ALTO_DO_LACO && noLaco(p, x, z, -DENTRO_DO_LACO);
}

/**
 * Spec 027 (parte 3): o laço sem bichos soltos, como o festival da Vila Neon (`populacao.ts`). A
 * cerca segura quem anda; nenhum nasce nem escolhe passear dentro, e o que pisar dentro volta
 * para onde estava. O que já estivesse dentro (não há como: o bicho solto não é salvo) sai pela
 * estação, o ponto de fora mais perto do meio da reta de cima.
 */
export function zonaSemBichosDoTrem(p: PlanoTrem): {
  dentro(x: number, z: number): boolean;
  saida(x: number, z: number): [number, number][];
} {
  return {
    dentro: (x, z) => noLaco(p, x, z, 0.3),
    saida: () => [[p.saida[0], p.saida[2]]],
  };
}

/** Um pedaço reto da cerquinha (no chão, mundo). */
export interface PedacoCerca {
  a: [number, number];
  b: [number, number];
  /** A de fora do laço (true) ou a de dentro (false). */
  fora: boolean;
}

/**
 * A cerquinha do laço em pedaços de até um bloco: por fora e por dentro, a `CERCA_TREM.afastada`
 * do meio do trilho, fechada (ninguém anda no trilho: da plataforma, um toque no trem senta). No
 * túnel as paredes dele fazem a cerca: ela vai até a boca, onde o poste da moldura fecha o vão.
 */
export function cercaDoTrem(p: PlanoTrem): PedacoCerca[] {
  const { cx, cz, meio, raio } = p.trilho;
  const t = tunelDoTrem(p);
  const out: PedacoCerca[] = [];
  const reta = (x0: number, x1: number, z: number, fora: boolean) => {
    const n = Math.max(1, Math.ceil((x1 - x0) / 1));
    for (let k = 0; k < n; k++)
      out.push({ a: [x0 + ((x1 - x0) * k) / n, z], b: [x0 + ((x1 - x0) * (k + 1)) / n, z], fora });
  };
  const curva = (mx: number, lado: 1 | -1, r: number, fora: boolean) => {
    const n = Math.ceil((Math.PI * r) / 0.8);
    for (let k = 0; k < n; k++) {
      const f0 = (k / n) * Math.PI;
      const f1 = ((k + 1) / n) * Math.PI;
      out.push({
        a: [mx + lado * r * Math.sin(f0), cz - r * Math.cos(f0)],
        b: [mx + lado * r * Math.sin(f1), cz - r * Math.cos(f1)],
        fora,
      });
    }
  };
  for (const fora of [true, false]) {
    const r = raio + (fora ? CERCA_TREM.afastada : -CERCA_TREM.afastada);
    reta(cx - meio, cx + meio, cz - r, fora);
    reta(cx - meio, t.x0, cz + r, fora);
    reta(t.x1, cx + meio, cz + r, fora);
    curva(cx + meio, 1, r, fora);
    curva(cx - meio, -1, r, fora);
  }
  return out;
}

/**
 * As caixas que seguram no trem (o núcleo e a tela, sem desenho): a cerquinha, as paredes do túnel
 * e a moldura das bocas. O trem andando não segura (ninguém anda dentro da cerca).
 */
export function caixasDoTrem(p: PlanoTrem): CaixaSolida[] {
  const Y = p.trilho.y;
  const c: CaixaSolida[] = [];
  const m = CERCA_TREM.espessura / 2;
  for (const { a, b } of cercaDoTrem(p))
    c.push([
      Math.min(a[0], b[0]) - m,
      Y,
      Math.min(a[1], b[1]) - m,
      Math.max(a[0], b[0]) + m,
      Y + CERCA_TREM.solida,
      Math.max(a[1], b[1]) + m,
    ]);
  const t = tunelDoTrem(p);
  const R = TUNEL_TREM.raio;
  const e = TUNEL_TREM.espessura / 2;
  const H = TUNEL_TREM.parede;
  for (const s of [-1, 1]) {
    const z = t.z + s * R;
    c.push([t.x0, Y, z - e, t.x1, Y + H, z + e]);
    for (const x of [t.x0, t.x1]) c.push([x - 0.2, Y, z - 0.17, x + 0.2, Y + H, z + 0.17]);
  }
  // os dois postes do arco da estação
  const m2 = PORTAL_TREM.poste / 2;
  for (const s of [-1, 1]) {
    const x = p.portal.x + (s * p.portal.vao) / 2;
    c.push([x - m2, Y, p.portal.z - m2, x + m2, Y + PORTAL_TREM.alto, p.portal.z + m2]);
  }
  return c;
}

/** O alto do volume de quem vai sentado (do chão do trilho): o passageiro mais alto e a folga. */
export const ALTO_DO_LACO = 4;

/**
 * As células que ficam livres por causa do trem (a `PASSAGEM` da proteção e a conversão dos mundos
 * salvos, `VERSAO_DENTRO_BAILE` 3): o volume de quem vai sentado no laço inteiro (até a cerquinha,
 * dos dois lados), a casca do túnel, o ar de cima da plataforma da estação e toda célula que uma
 * caixa do trem toca (a cerca, as paredes, a moldura e os postes do arco: nenhum bloco atravessa
 * uma delas). Sem repetir; a mesma lista por plano.
 */
export function celulasDoTrem(p: PlanoTrem): readonly [number, number, number][] {
  const c = celulasPorPlano.get(p);
  if (c) return c;
  const out = calcularCelulasDoTrem(p);
  celulasPorPlano.set(p, out);
  return out;
}

const celulasPorPlano = new WeakMap<PlanoTrem, readonly [number, number, number][]>();

function calcularCelulasDoTrem(p: PlanoTrem): [number, number, number][] {
  const Y = p.trilho.y;
  const { cx, cz, meio, raio } = p.trilho;
  const banda = CERCA_TREM.afastada + 0.2;
  const vistos = new Set<string>();
  const out: [number, number, number][] = [];
  const por = (x: number, y: number, z: number) => {
    const k = `${x},${y},${z}`;
    if (vistos.has(k)) return;
    vistos.add(k);
    out.push([x, y, z]);
  };
  const R = raio + banda + 1;
  for (let x = Math.floor(cx - meio - R); x <= Math.ceil(cx + meio + R); x++)
    for (let z = Math.floor(cz - R); z <= Math.ceil(cz + R); z++) {
      if (distanciaAoTrilho(p, x + 0.5, z + 0.5) > banda) continue;
      for (let y = Y; y < Y + ALTO_DO_LACO; y++) por(x, y, z);
    }
  const t = tunelDoTrem(p);
  const RT = TUNEL_TREM.raio + 1;
  for (let x = Math.floor(t.x0 - 1); x <= Math.ceil(t.x1 + 1); x++)
    for (let z = Math.floor(t.z - RT); z <= Math.ceil(t.z + RT); z++)
      for (let y = Y; y < Y + TUNEL_TREM.parede + TUNEL_TREM.raio + 1; y++)
        if (seguraCameraNoTunel(p, x, y, z)) por(x, y, z);
  const e = p.estacao;
  for (let x = Math.floor(e.x0); x < Math.ceil(e.x1); x++)
    for (let z = Math.floor(e.z0); z < Math.ceil(e.z1); z++) for (let y = Y; y < Y + 3; y++) por(x, y, z);
  for (const q of caixasDoTrem(p))
    for (let x = Math.floor(q[0]); x < q[3]; x++)
      for (let y = Math.floor(q[1]); y < q[4]; y++) for (let z = Math.floor(q[2]); z < q[5]; z++) por(x, y, z);
  return out;
}

/**
 * Revisão de 7 dez (decisão do dono): o miolo do laço, dentro da cerquinha de dentro e fora do
 * volume do trilho (`celulasDoTrem`), na altura de quem anda. Ninguém fica ali (quem pisa vai para
 * a estação, `presoNoLaco`): o que foi construído ali volta à mochila (a conversão 3) e ninguém
 * põe bloco ali (a `PASSAGEM`). As flores e as peças do plano ficam (a conversão só tira edições).
 */
export function celulasDoMiolo(p: PlanoTrem): readonly [number, number, number][] {
  const c = mioloPorPlano.get(p);
  if (c) return c;
  const Y = p.trilho.y;
  const { cx, cz, meio, raio } = p.trilho;
  const banda = CERCA_TREM.afastada + 0.2;
  const out: [number, number, number][] = [];
  for (let x = Math.floor(cx - meio - raio); x <= Math.ceil(cx + meio + raio); x++)
    for (let z = Math.floor(cz - raio); z <= Math.ceil(cz + raio); z++) {
      if (!noLaco(p, x + 0.5, z + 0.5, -DENTRO_DO_LACO) || distanciaAoTrilho(p, x + 0.5, z + 0.5) <= banda) continue;
      for (let y = Y; y < Y + ALTO_DO_LACO; y++) out.push([x, y, z]);
    }
  mioloPorPlano.set(p, out);
  return out;
}
const mioloPorPlano = new WeakMap<PlanoTrem, readonly [number, number, number][]>();
