import { describe, expect, it } from 'vitest';
import { criarMotorAudio } from '../../src/audio/motor';
import { REALEJO_FESTA } from '../../src/audio/passeiosFesta';
import { TAXA_PARQUE } from '../../src/audio/realejo';
import { GANHO_REALEJO_DB } from '../../src/audio/somParque';
import {
  APITO_DEPOIS,
  GANHO_RANGIDO_DB,
  GANHO_REALEJO_FESTA_DB,
  criarSomPasseiosFesta,
  horaDoApito,
  pontaDoBalanco,
  voltaDoBalanco,
} from '../../src/audio/somPasseiosFesta';
import { posicaoNoLaco } from '../../src/audio/somVila';
import { AMPLITUDE_BALANCO, PERIODO_BALANCO, anguloDoBalanco } from '../../src/jogo/brinquedosBaile';

/**
 * Spec 027 (parte 3, T37): o tocador dos passeios da festa, num contexto de áudio falso: o realejo
 * do carrossel pela distância e no compasso do núcleo, o rangido do balanço nas pontas do vai e
 * vem, e o apito uma vez por partida do trem, só na hora.
 */
interface Ponto {
  t: string;
  v: number;
}
class Param {
  value = 1;
  pontos: Ponto[] = [];
  setValueAtTime(v: number) {
    this.pontos.push({ t: 'set', v });
  }
  setTargetAtTime(v: number) {
    this.pontos.push({ t: 'alvo', v });
  }
  linearRampToValueAtTime(v: number) {
    this.pontos.push({ t: 'rampa', v });
  }
  cancelScheduledValues() {}
}
class No {
  gain = new Param();
  ligados: No[] = [];
  connect(d: No) {
    this.ligados.push(d);
    return d;
  }
  disconnect() {}
}
class Buf {
  dados: Float32Array | null = null;
  constructor(
    public length: number,
    public sampleRate: number,
  ) {}
  copyToChannel(d: Float32Array) {
    this.dados = d;
  }
}
class Fonte extends No {
  buffer: Buf | null = null;
  loop = false;
  onended: (() => void) | null = null;
  inicio: [number, number] | null = null;
  paradaEm: number | null = null;
  start(t = 0, off = 0) {
    this.inicio = [t, off];
  }
  stop(t = 0) {
    this.paradaEm = t;
  }
}
class Ctx {
  destination = {};
  currentTime = 0;
  state = 'running';
  fontes: Fonte[] = [];
  buffers: Buf[] = [];
  resume() {
    return Promise.resolve();
  }
  createGain() {
    return new No();
  }
  createDynamicsCompressor() {
    return new No();
  }
  createBuffer(_c: number, n: number, taxa: number) {
    const b = new Buf(n, taxa);
    this.buffers.push(b);
    return b;
  }
  createBufferSource() {
    const f = new Fonte();
    this.fontes.push(f);
    return f;
  }
}

const dbLin = (db: number) => Math.pow(10, db / 20);
/** O carrossel no (0, 0) e o balanço 21 blocos a leste (como no plano: x 58 e x 79). */
const CARROSSEL = { x: 0, z: 0 };
const BALANCO = { x: 21, z: 0 };

async function montar(o: { D?: number; ativar?: boolean; musica?: () => number } = {}) {
  const ctx = new Ctx();
  const motor = criarMotorAudio(() => ctx as never, { maxVozes: 40 });
  if (o.ativar !== false) await motor.ativar();
  ctx.fontes.length = 0;
  ctx.buffers.length = 0;
  const calar: number[] = [];
  const tocados: string[] = [];
  let apitos = 0;
  const som = criarSomPasseiosFesta({
    motor,
    carrossel: CARROSSEL,
    balanco: BALANCO,
    musica: o.musica,
    aoCalarTrilha: (f) => calar.push(f),
    apitar: () => apitos++,
    aoTocar: (id) => tocados.push(id),
  });
  /** Relógios: núcleo = AudioContext + D. */
  const D = o.D ?? 100;
  const passo = (t: number, ouv: { x: number; z: number }, partida?: number) => {
    ctx.currentTime = t;
    som.quadro(ouv, t + D, partida);
  };
  const andar = (de: number, ate: number, ouv: { x: number; z: number }, partida?: number) => {
    for (let t = de; t <= ate + 1e-9; t += 1 / 60) passo(t, ouv, partida);
  };
  const preparar = (ouv = { x: 3, z: 0 }) => {
    let q = 0;
    while (!som.info().pronto && q < 4000) passo(++q / 60, ouv);
    return q;
  };
  const fontesDe = (id: string) => ctx.fontes.filter((_, i) => tocados[i] === id);
  return { ctx, som, calar, tocados, passo, andar, preparar, fontesDe, D, apitos: () => apitos };
}
const alvoDe = (f: Fonte) => {
  const g = (f.ligados[0] as No).gain;
  const a = g.pontos.filter((p) => p.t === 'alvo');
  return a.length ? a[a.length - 1].v : g.value;
};

describe('o tocador dos passeios da festa (contexto falso)', () => {
  it('sem o som ligado não faz amostra nem fonte', async () => {
    const { som, ctx, passo, calar } = await montar({ ativar: false });
    passo(1, { x: 0, z: 0 });
    expect(som.info().pronto).toBe(false);
    expect(ctx.fontes).toHaveLength(0);
    expect(calar).toEqual([]);
  });

  it('as amostras só são feitas perto do carrossel, aos poucos', async () => {
    const { som, passo, preparar, ctx } = await montar();
    passo(0.1, { x: 200, z: 0 });
    passo(0.2, { x: 61, z: 0 });
    expect(ctx.buffers).toHaveLength(0);
    const quadros = preparar({ x: 59, z: 0 });
    expect(quadros).toBeGreaterThan(1);
    expect(som.info().pronto).toBe(true);
    expect(ctx.buffers.some((b) => b.length === Math.round(REALEJO_FESTA.duracao * TAXA_PARQUE))).toBe(true);
  });

  it('o realejo cresce perto do carrossel, cala a trilha, segue a "Música" e some longe', async () => {
    let musica = 1;
    const { som, preparar, andar, fontesDe, calar } = await montar({ musica: () => musica });
    preparar({ x: 40, z: 0 });
    andar(70, 71, { x: 40, z: 0 });
    expect(som.info().realejo).toBe(0);
    expect(fontesDe('realejo')).toHaveLength(0);
    const niveis: number[] = [];
    let t = 72;
    for (const d of [18, 12, 8, 5, 2]) {
      andar(t, t + 2, { x: d, z: 0 });
      t += 2.1;
      niveis.push(som.info().realejo);
    }
    for (let i = 1; i < niveis.length; i++) expect(niveis[i]).toBeGreaterThan(niveis[i - 1] - 1e-9);
    expect(niveis[0]).toBeGreaterThan(0);
    expect(niveis[0]).toBeLessThan(0.1);
    expect(niveis[3]).toBe(1);
    const [f] = fontesDe('realejo');
    expect(f.loop).toBe(true);
    expect(alvoDe(f)).toBeCloseTo(dbLin(GANHO_REALEJO_FESTA_DB), 6);
    // o mesmo nível do realejo da Vila
    expect(GANHO_REALEJO_FESTA_DB).toBe(GANHO_REALEJO_DB);
    expect(calar[calar.length - 1]).toBe(1);
    musica = 0.5;
    andar(t, t + 0.5, { x: 2, z: 0 });
    expect(alvoDe(f)).toBeCloseTo(dbLin(GANHO_REALEJO_FESTA_DB) * 0.5, 6);
    // na beira da praça (7,5 blocos do carrossel) ainda toca, mas a 20 já não
    andar(t + 0.6, t + 6, { x: 25, z: 0 });
    expect(som.info().realejo).toBe(0);
    expect(calar[calar.length - 1]).toBe(0);
    expect(f.paradaEm).not.toBeNull();
  });

  it('entra no compasso do relógio do núcleo (dois relógios diferentes, o mesmo compasso)', async () => {
    const a = await montar({ D: 100 });
    const b = await montar({ D: 7.3 });
    a.preparar({ x: 40, z: 0 });
    b.preparar({ x: 40, z: 0 });
    const tn = 153.5;
    a.passo(tn - a.D, { x: 2, z: 0 });
    b.passo(tn - b.D, { x: 2, z: 0 });
    const [fa] = a.fontesDe('realejo');
    const [fb] = b.fontesDe('realejo');
    expect(fa.inicio![1]).toBeCloseTo(fb.inicio![1], 6);
    expect(fa.inicio![1]).toBeCloseTo(posicaoNoLaco(fa.inicio![0] + a.D, 0, REALEJO_FESTA.duracao), 6);
  });

  it('as voltas do balanço mudam nas pontas do vai e vem (onde o ângulo é o maior)', () => {
    for (let k = -3; k < 6; k++) {
      const p = pontaDoBalanco(k);
      expect(Math.abs(anguloDoBalanco(p))).toBeCloseTo(AMPLITUDE_BALANCO, 9);
      expect(voltaDoBalanco(p + 0.01)).toBe(k);
      expect(voltaDoBalanco(p - 0.01)).toBe(k - 1);
    }
  });

  it('o rangido sai uma vez em cada ponta, alternando ida e volta, baixinho, e só perto', async () => {
    const { preparar, andar, tocados, fontesDe, D } = await montar();
    preparar({ x: 21, z: 1 });
    const antes = tocados.filter((x) => x.startsWith('rangido')).length;
    // 22 s ao lado do balanço: 10 pontas
    const t0 = 200;
    andar(t0, t0 + 22, { x: 21, z: 1 });
    const ids = tocados.filter((x) => x.startsWith('rangido')).slice(antes);
    expect(ids.length).toBe(Math.round(22 / (PERIODO_BALANCO / 2)));
    for (let i = 1; i < ids.length; i++) expect(ids[i]).not.toBe(ids[i - 1]);
    for (const f of [...fontesDe('rangido0'), ...fontesDe('rangido1')])
      expect(alvoDe(f)).toBeLessThanOrEqual(dbLin(GANHO_RANGIDO_DB) + 1e-9);
    // a hora de cada um: logo depois da ponta, no relógio do núcleo
    const ultimo = fontesDe(ids[ids.length - 1]).pop()!;
    const tn = ultimo.inicio![0] + D;
    expect(tn - pontaDoBalanco(voltaDoBalanco(tn))).toBeLessThan(0.05);
    // longe (no carrossel, 21 blocos), nenhum
    const n = tocados.length;
    andar(t0 + 23, t0 + 33, { x: 0, z: 0 });
    expect(tocados.slice(n).filter((x) => x.startsWith('rangido'))).toHaveLength(0);
  });

  it('o rangido é mais baixo que o realejo e que os toques do parque', () => {
    expect(GANHO_RANGIDO_DB).toBeLessThan(GANHO_REALEJO_FESTA_DB);
    expect(GANHO_RANGIDO_DB).toBeLessThanOrEqual(-12);
  });

  it('o apito: uma vez por partida, na hora; quem chega depois da partida não ouve', async () => {
    expect(horaDoApito(undefined, 10, null)).toBe(false);
    expect(horaDoApito(50, null, null)).toBe(false);
    expect(horaDoApito(50, 49, null)).toBe(false);
    expect(horaDoApito(50, 50, null)).toBe(true);
    expect(horaDoApito(50, 50, 50)).toBe(false);
    expect(horaDoApito(50, 50 + APITO_DEPOIS + 0.01, null)).toBe(false);

    const { passo, apitos, D } = await montar();
    // a partida marcada 3 s antes (a primeira criança sentou): nada até a hora
    const partida = 300 + D;
    for (let t = 297; t < 299.6; t += 1 / 60) passo(t, { x: 40, z: 0 }, partida);
    expect(apitos()).toBe(0);
    for (let t = 299.6; t < 304; t += 1 / 60) passo(t, { x: 40, z: 0 }, partida);
    expect(apitos()).toBe(1);
    // a próxima partida (a outra volta): apita de novo
    const outra = 340 + D;
    for (let t = 335; t < 345; t += 1 / 60) passo(t, { x: 40, z: 0 }, outra);
    expect(apitos()).toBe(2);

    // quem chega com o trem já andando (a partida 2 s atrás) não ouve o apito velho
    const tarde = await montar();
    for (let t = 302; t < 310; t += 1 / 60) tarde.passo(t, { x: 40, z: 0 }, 300 + tarde.D);
    expect(tarde.apitos()).toBe(0);
  });

  it('liberar para o realejo e solta a trilha', async () => {
    const { som, preparar, andar, fontesDe, calar } = await montar();
    preparar({ x: 2, z: 0 });
    andar(70, 72, { x: 2, z: 0 });
    expect(calar[calar.length - 1]).toBe(1);
    som.liberar();
    expect(calar[calar.length - 1]).toBe(0);
    expect(fontesDe('realejo')[0].paradaEm).not.toBeNull();
    expect(som.info().pronto).toBe(false);
  });
});
