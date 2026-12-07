/**
 * Os sons dos passeios da Noite das Fantasias (spec 027, parte 3, T37), feitos em código: nada
 * novo no pacote de sons. Puro (sem WebAudio): cada função devolve as amostras (mono) na taxa
 * pedida, e `src/audio/somPasseiosFesta.ts` as toca pelo motor do jogo. O apito do trem já é do
 * pacote do tema (`festa.apito`, aprovado no esboço) e sai por `somBaile.ts`.
 *
 * - **O realejo do carrossel de morcegos:** uma valsinha nossa, da festa (e não a da Vila: cada
 *   tema com o seu conteúdo), em Fá maior, 16 compassos de 3/4 a 150 batidas (19,2 s), com o
 *   mesmo órgão de brinquedo do realejo da Vila (`./realejo`). Saltinhos e notas repetidas, como
 *   morceguinhos subindo e descendo; sempre em escala maior, nada de menor nem de suspense.
 * - **O rangido do balanço de teia:** um "nhec" curto e macio de corda de brinquedo, na volta de
 *   cada lado do vai e vem (o "ida" sobe um tico, o "volta" desce). Meio-agudo, sem chiado, com o
 *   "toc" de madeira bem baixinho no começo.
 * - **A régua (019):** -23 dBFS RMS "enquanto soa", pico até 0,9 (o acabamento de `./realejo`).
 */
import {
  TAXA_PARQUE,
  acabarToque,
  montarPartitura,
  somVazio,
  sorteioComSemente,
  type Acorde,
  type MusicaRealejo,
} from './realejo';

const DUAS_PI = Math.PI * 2;

/** A harmonia: frase A (1 a 8) e frase B (9 a 16), que termina no Dó com sétima e volta no Fá. */
// prettier-ignore
const HARMONIA_FESTA: Acorde[] = [
  'F', 'F', 'C7', 'F', 'Bb', 'F', 'C7', 'F',
  'Dm', 'Gm', 'C7', 'F', 'Bb', 'F', 'C7', 'C7',
];

/** A melodia (nossa), compasso a compasso: [altura MIDI, batidas]. Cada compasso soma 3. */
const MELODIA_FESTA: [number, number][][] = [
  [[72, 1], [77, 1], [81, 1]],
  [[84, 1.5], [81, 0.5], [77, 1]],
  [[79, 1], [82, 1], [88, 1]],
  [[89, 2], [84, 1]],
  [[86, 1], [82, 0.5], [86, 0.5], [89, 1]],
  [[84, 1], [81, 0.5], [84, 0.5], [77, 1]],
  [[79, 0.5], [81, 0.5], [82, 1], [76, 1]],
  [[77, 2], [72, 1]],
  [[74, 1], [77, 1], [81, 1]],
  [[82, 1.5], [79, 0.5], [74, 1]],
  [[76, 1], [79, 1], [82, 1]],
  [[81, 2], [77, 1]],
  [[82, 1], [86, 1], [89, 1]],
  [[88, 0.5], [89, 0.5], [84, 1], [81, 1]],
  [[79, 1], [76, 1], [82, 1]],
  // o Mi desce para o Dó do primeiro compasso: o laço volta sem tropeço
  [[79, 2], [76, 1]],
];

const BPM_FESTA = 150;
const COMPASSOS_FESTA = 16;

/** A valsinha do carrossel de morcegos: 16 compassos de 3/4 a 150 batidas (19,2 s), em laço. */
export const REALEJO_FESTA: MusicaRealejo = {
  bpm: BPM_FESTA,
  compassos: COMPASSOS_FESTA,
  duracao: (COMPASSOS_FESTA * 3 * 60) / BPM_FESTA,
  notas: montarPartitura(MELODIA_FESTA, HARMONIA_FESTA),
};

/** A escala de Fá maior (as classes de altura), para o teste: nada fora dela. */
export const ESCALA_FESTA: readonly number[] = [5, 7, 9, 10, 0, 2, 4];

/** A duração do rangido (s). */
export const DURA_RANGIDO = 0.3;

/**
 * O rangido do balanço: `0` na ida (sobe de ~430 para ~540 Hz), `1` na volta (desce de ~520 para
 * ~420). Um tubo de poucos harmônicos com o brilho da madeira perto de 1,2 kHz, a "fricção" da
 * corda em uns 30 pulsinhos por segundo (macios, nunca um chiado), e o "toc" de madeira baixinho.
 */
export function rangido(n: 0 | 1 = 0, taxa = TAXA_PARQUE): Float32Array {
  const x = somVazio(DURA_RANGIDO, taxa);
  const rnd = sorteioComSemente(41 + n);
  const [fa, fb] = n === 0 ? [430, 540] : [520, 420];
  const fr = n === 0 ? 31 : 27;
  const dur = 0.27;
  let fase = 0;
  let ruido = 0;
  const aRuido = Math.exp((-DUAS_PI * 1800) / taxa);
  for (let i = 0; i < x.length; i++) {
    const t = i / taxa;
    // o "toc" da madeira, curtinho e grave
    let v = 0.35 * Math.sin(DUAS_PI * 160 * t) * Math.exp(-t / 0.018);
    if (t < dur) {
      const u = t / dur;
      const f = fa + (fb - fa) * (0.5 - 0.5 * Math.cos(Math.PI * u));
      fase += (DUAS_PI * f) / taxa;
      let s = 0;
      for (let k = 1; k <= 6; k++) {
        if (k * f > 0.45 * taxa) break;
        const madeira = 1 + 1.2 * Math.exp(-(((k * f - 1200) / 400) ** 2));
        s += (madeira / Math.pow(k, 1.4)) * Math.sin(k * fase);
      }
      const friccao = 0.6 + 0.4 * Math.pow(Math.max(0, Math.cos(DUAS_PI * fr * t)), 3);
      ruido = ruido * aRuido + (rnd() * 2 - 1) * (1 - aRuido);
      const env = Math.pow(Math.sin(Math.PI * u), 1.2);
      v += env * (s * friccao + 0.25 * ruido);
    }
    x[i] = v;
  }
  return acabarToque(x, taxa);
}
