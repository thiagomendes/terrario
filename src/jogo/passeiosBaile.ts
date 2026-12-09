/**
 * Os passeios de sentar da Noite das Fantasias (spec 027, parte 3), puros: o número de cada
 * brinquedo na rede, o que vai no quadro e onde está quem está sentado. O núcleo é
 * `src/nucleo/passeiosBaile.ts`; a conta de cada brinquedo, `src/jogo/tremBaile.ts` (o trem) e
 * `src/jogo/brinquedosBaile.ts` (o carrossel de morcegos e o balanço de teia, T35).
 */
import type { PlanoBaile } from '../world/noiteFantasias';
import type { BrinquedoDeCadeiras, Lugar } from './cadeiras';
import { embarqueNaVolta, tremComoBrinquedo } from './tremBaile';
import { balancoComoBrinquedo, carrosselComoBrinquedo } from './brinquedosBaile';

/** Os brinquedos de sentar da festa, pelo número que vai na rede. */
export const PASSEIOS_BAILE = ['trem', 'carrossel', 'balanco'] as const;
export type PasseioBaile = (typeof PASSEIOS_BAILE)[number];
export const TREM = 0;
export const CARROSSEL_BAILE = 1;
export const BALANCO_BAILE = 2;

/** O que vai para a tela (dentro do quadro da festa), só com o trem já usado ou alguém sentado. */
export interface PasseiosVista {
  /** A partida da volta de agora do trem (s do núcleo); sem ela, o trem nunca saiu. */
  tr?: number;
  /** Quem está sentado (ou na fila da estação): id → [brinquedo, lugar, desde, vez]. */
  s: Record<string, [number, number, number, number]>;
}

/** Um lugar num passeio: o brinquedo, o lugar, desde quando e a vez (no trem, a partida). */
export interface NoPasseio {
  b: PasseioBaile;
  i: number;
  desde: number;
  vez: number;
}

/** O brinquedo `b` da festa como brinquedo de cadeiras (undefined: não existe). */
export function brinquedoDoBaile(p: PlanoBaile, b: number): BrinquedoDeCadeiras | undefined {
  let porPlano = brinquedos.get(p);
  if (!porPlano) {
    porPlano = [
      tremComoBrinquedo(p.passeios.trem),
      carrosselComoBrinquedo(p.passeios.carrossel),
      balancoComoBrinquedo(p.passeios.balanco),
    ];
    brinquedos.set(p, porPlano);
  }
  return Number.isInteger(b) ? porPlano[b] : undefined;
}
const brinquedos = new WeakMap<PlanoBaile, BrinquedoDeCadeiras[]>();

/** O chão de quem está em volta do brinquedo `b` (os pés; no trem, a plataforma da estação). */
export function chaoDoPasseio(p: PlanoBaile, b: number): number {
  if (b === CARROSSEL_BAILE) return p.passeios.carrossel.y;
  if (b === BALANCO_BAILE) return p.passeios.balanco.y;
  return p.passeios.trem.estacao.y;
}

/** O lugar de um jogador na vista (null: em pé). */
export function noPasseioDaVista(v: PasseiosVista | null | undefined, id: string): NoPasseio | null {
  const s = v?.s[id];
  if (!s) return null;
  const b = PASSEIOS_BAILE[s[0]];
  if (!b) return null;
  return { b, i: s[1], desde: s[2], vez: s[3] };
}

/** Já está no lugar (no trem: quem esperava na fila só entra quando ele volta)? */
export const jaEmbarcou = (s: NoPasseio, t: number): boolean =>
  s.b !== 'trem' || t >= embarqueNaVolta(s.vez, s.desde);

/** Onde está quem está sentado agora (null: em pé, ou ainda na fila da estação). */
export function lugarNoPasseio(p: PlanoBaile, s: NoPasseio, t: number): Lugar | null {
  if (!jaEmbarcou(s, t)) return null;
  return brinquedoDoBaile(p, PASSEIOS_BAILE.indexOf(s.b))?.lugar(s.i, t, s.vez) ?? null;
}
