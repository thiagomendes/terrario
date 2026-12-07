/**
 * Spec 027, parte 3 (T36): as missões dos passeios, n9 e n10. Puro (sem tela): o núcleo, a tela,
 * o guia e os testes fazem as mesmas contas.
 *
 * - **n9 Volta de vassoura:** os três arcos de lanternas da rua e da praça (`p.passeios.arcos`,
 *   a geometria do arco do rinque: `dentroDoArco`). Quem passa de vassoura por dentro de um arco
 *   acende o arco, para todos; com a n9 aberta, ele conta para ela (uma vez por arco em cada
 *   rodada), e o arco já aceso conta e pisca, como as lanternas da n2.
 * - **n10 Tchau, fantasminhas!:** no Trem das Risadas, na janela do túnel (`naJanelaDoTunel`),
 *   qualquer toque na tela (ou o "acenar" da roda) é o tchau: o fantasminha mais perto acena de
 *   volta e, com a n10 aberta, conta uma vez por embarque (dono, 7 dez, D3 e D4: três embarques).
 *
 * Os arcos são só peças (nunca blocos): os postes e a trave seguram o boneco, e o volume deles
 * fica livre (`PASSAGEM`; os mundos salvos passam pela conversão 3).
 */
import type { CaixaSolida } from '../player/fisica';
import type { PlanoTrem } from '../world/noiteFantasias';
import { ALTURA_ARCO, GROSSURA_POSTE, dentroDoArco, type ArcoRinque } from './rinque';
import { lugarNoTrem, naJanelaDoTunel, tremAndando } from './tremBaile';

/** As missões (os ids da alma, `jogo/alma.ts`). */
export const M_VASSOURA = 'n9';
export const M_TCHAU = 'n10';
/** n9: a chave que o núcleo manda uma vez por arco de cada criança em cada rodada. */
export const CHAVE_ARCO_BAILE = 'vassoura:arco';
/** n10: a chave que o núcleo manda uma vez por embarque de cada criança. */
export const CHAVE_TCHAU = 'tchau:fantasminha';
/** Quantos arcos e quantos embarques cada missão pede. */
export const ARCOS_N9 = 3;
export const EMBARQUES_N10 = 3;

/**
 * n10: a folga do relógio (s) na janela do túnel. O aparelho manda o tchau pela conta dele do
 * relógio do núcleo, e o pedido viaja: o lugar vale se estava na janela até `ATRASO` atrás ou vai
 * estar até `ADIANTO` à frente (um toque atrasado na saída não custa uma volta inteira).
 */
export const FOLGA_TUNEL = { atraso: 0.8, adianto: 0.3 } as const;

/**
 * n10: o lugar `i` do trem da volta `vez` está na janela do túnel na hora `t` (o trem andando)? A
 * tela manda o tchau só aí; o núcleo confere com a folga de `FOLGA_TUNEL`.
 */
export function lugarNaJanela(p: PlanoTrem, i: number, vez: number, t: number): boolean {
  if (!tremAndando(t, vez)) return false;
  const l = lugarNoTrem(p, i, t, vez);
  return naJanelaDoTunel(p, l.x, l.z);
}

/** O alto da trave (blocos, do chão): a do rinque. A trave tem `GROSSURA_TRAVE` de altura. */
export const ALTO_ARCO_BAILE = ALTURA_ARCO;
export const GROSSURA_TRAVE = 0.6;
/** A meia grossura do poste (blocos), em x e em z: o do rinque, com um tico de folga. */
const MEIO_POSTE = GROSSURA_POSTE / 2 + 0.07;
const FUNDO_POSTE = 0.43;

/** O meio de cada poste (mundo, no chão) do arco: os dois lados do vão. */
export function postesDoArco(a: ArcoRinque): [[number, number], [number, number]] {
  return a.eixo === 'x'
    ? [
        [a.x - a.meia, a.z],
        [a.x + a.meia, a.z],
      ]
    : [
        [a.x, a.z - a.meia],
        [a.x, a.z + a.meia],
      ];
}

/** O que segura o boneco: os dois postes e a trave de cima (o vão fica livre para passar). */
export function caixasDosArcos(arcos: readonly ArcoRinque[]): CaixaSolida[] {
  const out: CaixaSolida[] = [];
  for (const a of arcos) {
    const y0 = a.y;
    const y1 = a.y + ALTO_ARCO_BAILE;
    const [mx, mz] = a.eixo === 'x' ? [MEIO_POSTE, FUNDO_POSTE] : [FUNDO_POSTE, MEIO_POSTE];
    for (const [px, pz] of postesDoArco(a)) out.push([px - mx, y0, pz - mz, px + mx, y1, pz + mz]);
    const [tx, tz] = a.eixo === 'x' ? [a.meia + MEIO_POSTE, FUNDO_POSTE] : [FUNDO_POSTE, a.meia + MEIO_POSTE];
    out.push([a.x - tx, y1 - GROSSURA_TRAVE, a.z - tz, a.x + tx, y1, a.z + tz]);
  }
  return out;
}

/**
 * As células (mundo) que ficam livres (ninguém constrói nelas): os postes, o vão e a trave, e um
 * bloco de cada lado do vão (quem passa não tropeça num bloco posto colado no arco).
 */
export function celulasDosArcos(arcos: readonly ArcoRinque[]): [number, number, number][] {
  const out: [number, number, number][] = [];
  const vistos = new Set<string>();
  for (const a of arcos) {
    const largo = a.meia + MEIO_POSTE;
    const [ax0, ax1, az0, az1] =
      a.eixo === 'x'
        ? [a.x - largo, a.x + largo, a.z - 1, a.z + 1]
        : [a.x - 1, a.x + 1, a.z - largo, a.z + largo];
    for (let x = Math.floor(ax0); x <= Math.floor(ax1 - 1e-6); x++)
      for (let z = Math.floor(az0); z <= Math.floor(az1 - 1e-6); z++)
        for (let y = a.y; y < Math.ceil(a.y + ALTO_ARCO_BAILE); y++) {
          const k = `${x},${y},${z}`;
          if (vistos.has(k)) continue;
          vistos.add(k);
          out.push([x, y, z]);
        }
  }
  return out;
}

/**
 * Quem está (salva de antes dos arcos, ou entrando) com o corpo dentro de um poste ou da trave sai
 * para a frente ou para trás do arco (o lado dela), no mesmo chão; fora deles, null.
 */
export function foraDosArcos(
  arcos: readonly ArcoRinque[],
  x: number,
  y: number,
  z: number,
  meiaLargura = 0.3,
  altura = 1.8,
): [number, number, number] | null {
  const caixas = caixasDosArcos(arcos);
  for (let i = 0; i < caixas.length; i++) {
    const c = caixas[i];
    const bate =
      x + meiaLargura > c[0] && x - meiaLargura < c[3] && y + altura > c[1] && y < c[4] && z + meiaLargura > c[2] && z - meiaLargura < c[5];
    if (!bate) continue;
    const a = arcos[Math.floor(i / 3)];
    const fundo = FUNDO_POSTE + meiaLargura + 0.3;
    const r = (v: number) => Math.round(v * 1000) / 1000;
    return a.eixo === 'x'
      ? [r(x), a.y, r(a.z + (z >= a.z ? fundo : -fundo))]
      : [r(a.x + (x >= a.x ? fundo : -fundo)), a.y, r(z)];
  }
  return null;
}

/** O arco cujo vão tem os pés (x, y, z), ou -1. */
export function arcoEm(arcos: readonly ArcoRinque[], x: number, y: number, z: number): number {
  return arcos.findIndex((a) => dentroDoArco(a, x, y, z));
}
