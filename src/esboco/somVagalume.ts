/**
 * Esboço da 030, rodada 3: os sonzinhos do vaga-lume, sintetizados aqui (WebAudio, como os
 * outros sons sintetizados do jogo). Curtos, macios, de sininho; nada de zumbido de inseto.
 *
 * - **chama**: a trilha acende (e o convite): três notinhas subindo, com um brilho em cima;
 * - **chegou**: ele chega ao lugar: um "blup" que sobe e um sino;
 * - **certo**: o ✓ e a moedinha juntando nele: "tim-tim" (terça maior) e três faíscas;
 * - **entrega**: no fim, as moedinhas que ele juntou vão de uma vez: uma cascatinha.
 *
 * O mesmo desenho toca ao vivo e numa `OfflineAudioContext` (o som do vídeo do esboço).
 */
export type SomVagalume = 'chama' | 'chegou' | 'certo' | 'entrega';

/** Um sino macio: senoide com um parcial de oitava bem baixo, ataque curto e queda longa. */
function sino(
  ctx: BaseAudioContext,
  dest: AudioNode,
  t: number,
  freq: number,
  ganho: number,
  queda: number,
): void {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(ganho, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + queda);
  g.connect(dest);
  for (const [mult, amp, tipo] of [
    [1, 1, 'sine'],
    [2.0, 0.18, 'sine'],
    [1.003, 0.35, 'triangle'],
  ] as const) {
    const o = ctx.createOscillator();
    o.type = tipo;
    o.frequency.setValueAtTime(freq * mult, t);
    const a = ctx.createGain();
    a.gain.value = amp;
    o.connect(a).connect(g);
    o.start(t);
    o.stop(t + queda + 0.05);
  }
}

/** Toca um som do vaga-lume no contexto dado, a partir de t0 (segundos do contexto). */
export function desenharSom(ctx: BaseAudioContext, saida: AudioNode, som: SomVagalume, t0: number): void {
  // tudo passa por um passa-baixa (macio, sem chiado) e um teto de volume
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 5200;
  lp.Q.value = 0.4;
  const teto = ctx.createGain();
  teto.gain.value = 0.9;
  lp.connect(teto).connect(saida);
  if (som === 'chama') {
    // sol, ré, sol (subindo) e uma faísca em cima
    [784, 1175, 1568].forEach((f, i) => sino(ctx, lp, t0 + i * 0.085, f, 0.09, 0.42));
    sino(ctx, lp, t0 + 0.3, 2349, 0.03, 0.35);
  } else if (som === 'chegou') {
    // o "blup": uma senoide que sobe rapidinho, depois o sino
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(520, t0);
    o.frequency.exponentialRampToValueAtTime(1040, t0 + 0.11);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.1, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
    o.connect(g).connect(lp);
    o.start(t0);
    o.stop(t0 + 0.2);
    sino(ctx, lp, t0 + 0.1, 1318.5, 0.08, 0.5);
  } else if (som === 'certo') {
    // tim-tim (dó, mi) e três faisquinhas descendo
    sino(ctx, lp, t0, 1046.5, 0.09, 0.4);
    sino(ctx, lp, t0 + 0.11, 1318.5, 0.1, 0.55);
    [3136, 2637, 2093].forEach((f, i) => sino(ctx, lp, t0 + 0.22 + i * 0.05, f, 0.025, 0.22));
  } else {
    // a cascatinha da entrega: cinco notas descendo e o acorde de chegada
    [2093, 1760, 1568, 1318.5, 1046.5].forEach((f, i) => sino(ctx, lp, t0 + i * 0.06, f, 0.06, 0.3));
    [1046.5, 1318.5, 1568].forEach((f) => sino(ctx, lp, t0 + 0.34, f, 0.05, 0.7));
  }
}

// ------------------------------------------------------------------ ao vivo
let ctxVivo: AudioContext | null = null;
/** O que tocou (para o vídeo do esboço: o som entra depois, nos mesmos instantes). */
export const sonsTocados: { som: SomVagalume; t: number }[] = [];

function volumeDosEfeitos(): number {
  try {
    const c = JSON.parse(localStorage.getItem('terrario:config') ?? '{}') as {
      volumeGeral?: number;
      volumeEfeitos?: number;
    };
    const n = (v: unknown) => (typeof v === 'number' ? v : 1);
    return n(c.volumeGeral) * n(c.volumeEfeitos);
  } catch {
    return 1;
  }
}

export function tocarVagalume(som: SomVagalume): void {
  sonsTocados.push({ som, t: performance.now() });
  try {
    ctxVivo ??= new AudioContext();
    if (ctxVivo.state === 'suspended') void ctxVivo.resume();
    const v = ctxVivo.createGain();
    v.gain.value = volumeDosEfeitos();
    v.connect(ctxVivo.destination);
    desenharSom(ctxVivo, v, som, ctxVivo.currentTime + 0.01);
  } catch {
    // sem áudio (título, teste sem placa de som): segue mudo
  }
}

// ------------------------------------------------------------------ para o vídeo
/** WAV 16 bits mono de um buffer (puro, testado). */
export function wav(amostras: Float32Array, taxa: number): Uint8Array {
  const n = amostras.length;
  const b = new DataView(new ArrayBuffer(44 + n * 2));
  const txt = (o: number, s: string) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  txt(0, 'RIFF');
  b.setUint32(4, 36 + n * 2, true);
  txt(8, 'WAVE');
  txt(12, 'fmt ');
  b.setUint32(16, 16, true);
  b.setUint16(20, 1, true);
  b.setUint16(22, 1, true);
  b.setUint32(24, taxa, true);
  b.setUint32(28, taxa * 2, true);
  b.setUint16(32, 2, true);
  b.setUint16(34, 16, true);
  txt(36, 'data');
  b.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const s = Math.max(-1, Math.min(1, amostras[i]));
    b.setInt16(44 + i * 2, Math.round(s * 32767), true);
  }
  return new Uint8Array(b.buffer);
}

/** Renderiza os sons nos instantes dados (s) num WAV, em base64. */
export async function renderizarSons(
  eventos: readonly { som: SomVagalume; s: number }[],
  duracao: number,
): Promise<string> {
  const taxa = 44100;
  const ctx = new OfflineAudioContext(1, Math.ceil(taxa * duracao), taxa);
  for (const e of eventos) if (e.s >= 0 && e.s < duracao) desenharSom(ctx, ctx.destination, e.som, e.s);
  const buf = await ctx.startRendering();
  const bytes = wav(buf.getChannelData(0), taxa);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
