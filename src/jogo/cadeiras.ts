/**
 * Os brinquedos de cadeiras (spec 027, parte 3: "sentar no brinquedo generalizado"). Puro: o
 * núcleo, a tela e os testes fazem a mesma conta, em qualquer mundo.
 *
 * Um brinquedo de cadeiras diz quantas cadeiras tem, onde está cada uma num instante do relógio
 * do mundo (`lugar`), onde a criança pisa ao descer (`saida`), a distância da criança até ele e
 * até onde ela alcança para sentar, e qual cadeira livre ela pega (`escolher`). O núcleo é dono
 * de quem senta em qual (`src/nucleo/cadeiras.ts`); a tela só desenha onde a conta manda.
 *
 * - **Na Vila Neon** (spec 026): a roda-gigante, o carrossel e o bate-bate
 *   (`brinquedoDaVila` em `src/jogo/parque.ts`), com as mesmas contas de antes.
 * - **Na Noite das Fantasias** (spec 027, parte 3): o Trem das Risadas, um brinquedo de cadeiras
 *   num trilho (`src/jogo/tremBaile.ts`); depois o carrossel de morcegos e o balanço de teia.
 *
 * A `vez` é o passeio em que a cadeira está: no trem, a hora da partida (a mesma cadeira serve a
 * uma criança em cada volta); nos brinquedos que giram sempre, 0.
 */

/** Um lugar no mundo com o rumo do corpo (yaw: frente = seno, cosseno). */
export interface Lugar {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export type P3 = [number, number, number];

export interface BrinquedoDeCadeiras {
  /** Quantas cadeiras (cadeirinhas, cavalinhos, carrinhos, lugares nos vagões). */
  readonly cadeiras: number;
  /** Até onde (blocos, no chão) a criança alcança o brinquedo para sentar. */
  readonly alcance: number;
  /** Onde está a cadeira `i` no instante `t` (os pés de quem senta e o rumo do corpo). */
  lugar(i: number, t: number, vez?: number): Lugar;
  /** Onde a criança desce da cadeira `i` (no chão, do lado de fora, nunca dentro). */
  saida(i: number, t: number, chao: number, vez?: number): P3;
  /** A distância (no chão) da criança em (x, z) até o brinquedo: 0 dentro da pegada dele. */
  distancia(x: number, z: number): number;
  /** A cadeira livre que a criança em (x, z) pega no instante `t` (-1: nenhuma). */
  escolher(x: number, z: number, t: number, ocupada: (i: number) => boolean, vez?: number): number;
}

/** A cadeira `i` existe neste brinquedo? */
export const cadeiraValida = (b: BrinquedoDeCadeiras, i: number): boolean =>
  Number.isInteger(i) && i >= 0 && i < b.cadeiras;

/** A criança em (x, z) alcança o brinquedo para sentar? (A mesma conta na tela e no núcleo.) */
export function alcanca(b: BrinquedoDeCadeiras, x: number, z: number): boolean {
  return b.distancia(x, z) <= b.alcance;
}

/** A cadeira livre mais perto da criança em (x, z) agora (-1: nenhuma livre). */
export function livreMaisPerto(
  b: BrinquedoDeCadeiras,
  x: number,
  z: number,
  t: number,
  ocupada: (i: number) => boolean,
  vez?: number,
): number {
  let melhor = -1;
  let dist = Infinity;
  for (let i = 0; i < b.cadeiras; i++) {
    if (ocupada(i)) continue;
    const l = b.lugar(i, t, vez);
    const d = Math.hypot(l.x - x, l.z - z);
    if (d < dist) {
      dist = d;
      melhor = i;
    }
  }
  return melhor;
}
