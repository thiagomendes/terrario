/**
 * Spec 027, parte 3 (T32): a vassoura-patinete da Noite das Fantasias. Puro (sem tela).
 *
 * - **Um brinquedo de tema**, como os patins e o skate da Vila: de graça, só deste mundo, um campo
 *   `vassoura` na aparência (`personagem/aparencia.ts`), nunca guardado e tirado ao abrir
 *   qualquer mundo. Pegar e devolver é no porta-vassouras da varanda da Vovó (um toque pega,
 *   outro devolve; dono, 7 dez, D1: a Bruxinha vem sem ela), e "Guardar vassoura" na roda guarda
 *   de qualquer lugar.
 * - **Um de cada vez:** nunca com patins, skate nem montada (`normalizarAparencia`,
 *   `manterMontado`, `motivoSemMontar`).
 * - **O deslize:** só na pedrinha lilás (a praça e os caminhos), com a velocidade máxima de andar
 *   e os 0,5 s de embalo ao soltar (`player/fisica.ts`, o mesmo dos patins). Fora dela, nada muda.
 *   É só do aparelho: a posição vai ao núcleo como sempre (nunca mais rápido que andar, ali).
 * - **Na mão** (só no desenho): dentro das casas, voando, nadando e sentada; volta aos pés ao
 *   sair, pousar ou levantar.
 */
import { Bloco } from '../world/blocks';

/** O chão onde a vassoura desliza: a pedrinha lilás (bloco 122) da praça e dos caminhos. */
export const PISTA_DA_VASSOURA = Bloco.PEDRINHA_LILAS;

/**
 * Até quantos blocos abaixo dos pés o chão ainda conta. No ar (um pulo, um degrau), vale o primeiro
 * chão embaixo: pular correndo em cima da pedrinha não passa da velocidade de andar.
 */
export const FUNDO_DA_PISTA = 4;

/** Até onde (blocos, dos pés ao porta-vassouras, no chão) o toque pega ou devolve a vassoura. */
export const ALCANCE_PORTA_VASSOURAS = 3;

/**
 * A vassoura desliza aqui? O primeiro bloco que não é ar, dos pés para baixo (até
 * `FUNDO_DA_PISTA`), é a pedrinha lilás. `bloco(x, y, z)` lê o mundo (células inteiras).
 */
export function naPedrinhaLilas(
  bloco: (x: number, y: number, z: number) => number,
  x: number,
  z: number,
  y: number,
): boolean {
  const fx = Math.floor(x);
  const fz = Math.floor(z);
  const y0 = Math.floor(y - 0.05);
  for (let yy = y0; yy > y0 - FUNDO_DA_PISTA; yy--) {
    const b = bloco(fx, yy, fz);
    if (b !== Bloco.AR) return b === PISTA_DA_VASSOURA;
  }
  return false;
}

/** Onde a vassoura está no desenho: debaixo dos pés (andando nela) ou na mão. */
export type ModoVassoura = 'pes' | 'mao';

/** O que a tela sabe de quem está com a vassoura agora. */
export interface SituacaoVassoura {
  /** Dentro da Casa da Vovó, da Loja ou do Castelinho (`dentroDoBaile`). */
  dentroDeCasa: boolean;
  voando: boolean;
  nadando: boolean;
  /** Sentada (o móvel, a torre, um brinquedo de tema). */
  sentada: boolean;
}

/** A vassoura vai na mão (só no desenho) dentro das casas, voando, nadando e sentada. */
export function modoDaVassoura(s: SituacaoVassoura): ModoVassoura {
  return s.dentroDeCasa || s.voando || s.nadando || s.sentada ? 'mao' : 'pes';
}

/** Perto do porta-vassouras para pegar ou devolver (dos pés, no chão; um tico de folga em altura). */
export function pertoDoPortaVassouras(
  porta: readonly [number, number, number],
  x: number,
  y: number,
  z: number,
): boolean {
  return Math.hypot(x - porta[0], z - porta[2]) <= ALCANCE_PORTA_VASSOURAS && Math.abs(y - porta[1]) <= 2;
}
