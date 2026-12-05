import { describe, expect, it } from 'vitest';
import {
  ABRIGO,
  criarMotorAudio,
  Q_ABAFADOR_DB,
  REVER_LUGAR_S,
  TAU_ABRIGO,
  type EstadoAbrigoSom,
  type PontoSom,
} from '../../src/audio/motor';
import { respostaBiquad } from '../../src/audio/resposta';
import { ContextoFalsoComFiltro, FonteFalsa, GanhoComRampa, NoFalso, ParametroFalso } from './falso';

/**
 * Spec 040 (T03): o caminho de fora no motor. O quanto abafa (pela conta dos filtros), a rampa
 * de 0,5 s, a voz com lugar e o abrigo guardado sem som ativo.
 */

// ------------------------------------------------------------------ a conta

/**
 * O método da spec (seção 4): a potência do ruído branco que passa, numa grade de 20 Hz a 20 kHz
 * de 5 em 5 Hz, multiplicando o módulo ao quadrado de cada filtro; a perda é 10·log10 da soma com
 * o caminho de fora sobre a soma sem ele, mais o ganho.
 */
const m2 = (t: 'lowpass' | 'highpass', f0: number, q: number, f: number) => {
  const [r, i] = respostaBiquad(t, f0, q, f);
  return r * r + i * i;
};
/**
 * O Web Audio lê o Q do passa-baixa e do passa-alta em dB (a régua da chuva no navegador, T08,
 * mostrou: a conta com o Q comum errava uns 4 dB). `respostaBiquad` usa o Q comum: converte.
 */
const qDoWebAudio = (qDb: number) => 10 ** (qDb / 20);
function perdaDb(corte: number, ganhoDb: number, fonte: (f: number) => number): number {
  let com = 0;
  let sem = 0;
  for (let f = 20; f < 20000; f += 5) {
    const p = fonte(f);
    sem += p;
    com += p * m2('lowpass', corte, qDoWebAudio(Q_ABAFADOR_DB), f);
  }
  return 10 * Math.log10(com / sem) + ganhoDb;
}
/** O chiado da chuva de hoje (`iniciarAmbiente`): ruído em passa-alta de 900 Hz, `Q.value` 0,4 (em dB). */
const chuva = (f: number) => m2('highpass', 900, qDoWebAudio(0.4), f);
const perdaChuva = (e: EstadoAbrigoSom) => perdaDb(ABRIGO[e].chuvaCorte, ABRIGO[e].chuvaDb, chuva);

describe('spec 040: o quanto abafa (a conta)', () => {
  it('o passa-baixa do abafador é o da conta: Q 0,707, escrito em dB para o Web Audio', () => {
    expect(qDoWebAudio(Q_ABAFADOR_DB)).toBeCloseTo(Math.SQRT1_2, 6);
    // (no corte, −3 dB: sem o pico que o 0,707 lido em dB dava)
    const noCorte = 10 * Math.log10(m2('lowpass', 2500, qDoWebAudio(Q_ABAFADOR_DB), 2500));
    expect(noCorte).toBeCloseTo(-3, 0);
  });

  it('a chuva: −10 a −16 dB no aberto, −16 a −20 no fechado, nunca abaixo de −20', () => {
    const a = perdaChuva('aberto');
    const f = perdaChuva('fechado');
    expect(a).toBeLessThanOrEqual(-10);
    expect(a).toBeGreaterThanOrEqual(-16);
    expect(f).toBeLessThanOrEqual(-16);
    expect(f).toBeGreaterThanOrEqual(-20);
    expect(f).toBeLessThan(a);
    // (fora de casa, a mesma régua da spec para o caminho de fora: menos de 0,5 dB)
    expect(Math.abs(perdaChuva('fora'))).toBeLessThan(0.5);
  });

  it('o caminho de fora (o resto): o fechado abafa mais que o aberto em toda faixa', () => {
    for (const f of [200, 500, 1000, 2000, 4000, 8000]) {
      const a = m2('lowpass', ABRIGO.aberto.corte, Math.SQRT1_2, f) * 10 ** (ABRIGO.aberto.db / 10);
      const c = m2('lowpass', ABRIGO.fechado.corte, Math.SQRT1_2, f) * 10 ** (ABRIGO.fechado.db / 10);
      expect(c).toBeLessThan(a);
      expect(a).toBeLessThan(1);
    }
    // a voz de um bicho em 1 kHz: uns −7 dB no aberto e uns −12 no fechado
    const em1k = (e: EstadoAbrigoSom) =>
      10 * Math.log10(m2('lowpass', ABRIGO[e].corte, Math.SQRT1_2, 1000)) + ABRIGO[e].db;
    expect(em1k('aberto')).toBeCloseTo(-6.5, 0);
    expect(em1k('fechado')).toBeCloseTo(-12, 0);
  });

  it('fora de casa, o caminho de fora fica a menos de 0,5 dB de hoje até 10 kHz', () => {
    for (let f = 20; f <= 10000; f += 10)
      expect(Math.abs(10 * Math.log10(m2('lowpass', ABRIGO.fora.corte, Math.SQRT1_2, f)))).toBeLessThan(0.5);
    expect(ABRIGO.fora.db).toBe(0);
  });
});

// ------------------------------------------------------------------ o motor

async function montar() {
  const ctx = new ContextoFalsoComFiltro(false);
  const motor = criarMotorAudio(() => ctx);
  await motor.ativar();
  // o mestre, os 4 grupos e, depois, o caminho de fora de cada grupo
  const grupos = ctx.gains.slice(1, 5);
  const foraGanhos = ctx.gains.slice(5, 9) as GanhoComRampa[];
  // o filtro 0 é o do mestre (debaixo d'água); os 4 seguintes, os do caminho de fora
  const foraFiltros = ctx.filtros.slice(1, 5);
  return { ctx, motor, grupos, foraGanhos, foraFiltros };
}

/** Uma casa de 5 × 5 em (0..4, 0..4): o lado de dentro. */
const dentroDaCasa = (x: number, _y: number | undefined, z: number) => x >= 0 && x < 5 && z >= 0 && z < 5;

describe('spec 040: o caminho de fora no motor', () => {
  it('cada grupo tem o caminho de fora, transparente fora de casa', async () => {
    const { foraGanhos, foraFiltros, grupos } = await montar();
    expect(foraGanhos).toHaveLength(4);
    for (let i = 0; i < 4; i++) {
      expect(foraGanhos[i].gain.value).toBe(1);
      expect(foraFiltros[i].frequency.value).toBe(ABRIGO.fora.corte);
      // passa-baixa → ganho → grupo
      expect(foraFiltros[i].conectados).toContain(foraGanhos[i]);
      expect(foraGanhos[i].conectados).toContain(grupos[i]);
    }
  });

  it('a passagem é só por rampa, com a constante de 0,17 s (95% em 0,5 s)', async () => {
    const { ctx, motor, foraGanhos, foraFiltros } = await montar();
    expect(3 * TAU_ABRIGO).toBeCloseTo(0.5, 1);
    const diretosAntes = foraGanhos.map((g) => g.rampa.diretos);
    const freqAntes = foraFiltros.map((f) => f.frequency.diretos);
    ctx.currentTime = 2;
    motor.definirAbrigo('aberto', dentroDaCasa);
    for (let i = 0; i < 4; i++) {
      const r = foraGanhos[i].rampa.rampas.at(-1)!;
      expect(r.tau).toBe(TAU_ABRIGO);
      expect(r.t).toBe(2);
      expect(20 * Math.log10(r.alvo)).toBeCloseTo(ABRIGO.aberto.db, 6);
      const rf = foraFiltros[i].frequency.rampas.at(-1)!;
      expect(rf).toEqual({ alvo: ABRIGO.aberto.corte, t: 2, tau: TAU_ABRIGO });
    }
    // trocar de ideia no meio da rampa só agenda o alvo novo
    ctx.currentTime = 2.2;
    motor.definirAbrigo('fechado', dentroDaCasa);
    expect(foraFiltros[0].frequency.rampas.at(-1)).toEqual({ alvo: ABRIGO.fechado.corte, t: 2.2, tau: TAU_ABRIGO });
    ctx.currentTime = 2.3;
    motor.definirAbrigo('fora');
    expect(foraFiltros[0].frequency.rampas.at(-1)!.alvo).toBe(ABRIGO.fora.corte);
    // nenhum valor posto de uma vez depois de ligado
    expect(foraGanhos.map((g) => g.rampa.diretos)).toEqual(diretosAntes);
    expect(foraFiltros.map((f) => f.frequency.diretos)).toEqual(freqAntes);
  });

  it('a voz sem lugar vai direto ao grupo; com `fora`, pelo caminho de fora', async () => {
    const { motor, grupos, foraFiltros } = await montar();
    const f1 = new FonteFalsa();
    const f2 = new FonteFalsa();
    let d1: unknown = null;
    let d2: unknown = null;
    motor.tocar((_c, d) => ((d1 = d), f1), { grupo: 'efeitos' });
    motor.tocar((_c, d) => ((d2 = d), f2), { grupo: 'ambiente', lugar: 'fora' });
    expect(d1).toBe(grupos[0]);
    expect(d2).toBe(foraFiltros[2]);
  });

  it('a voz com lugar: dentro da casa soa normal; fora dela, pelo caminho de fora', async () => {
    const { ctx, motor, grupos, foraFiltros } = await montar();
    motor.definirAbrigo('fechado', dentroDaCasa);
    const tocar = (p: PontoSom) => {
      let entrada: NoFalso | null = null;
      motor.tocar((_c, d) => ((entrada = d as NoFalso), new FonteFalsa()), { grupo: 'vozes', lugar: p });
      const [perto, fora] = entrada!.conectados as GanhoComRampa[];
      return { perto, fora };
    };
    const tv = tocar({ x: 2.5, z: 2.5 });
    expect(tv.perto.conectados).toContain(grupos[3]);
    expect(tv.fora.conectados).toContain(foraFiltros[3]);
    expect(tv.perto.gain.value).toBe(1);
    expect(tv.fora.gain.value).toBe(0);
    const bicho = tocar({ x: 9.5, y: 10, z: 2.5 });
    expect(bicho.perto.gain.value).toBe(0);
    expect(bicho.fora.gain.value).toBe(1);
    expect(motor.ladoDe({ x: 2.5, z: 2.5 })).toBe('dentro');
    expect(motor.ladoDe({ x: 9.5, z: 2.5 })).toBe('fora');
    expect(motor.ladoDe('fora')).toBe('fora');
    expect(motor.ladoDe(undefined)).toBe('normal');
    // a criança sai de casa: tudo normal, pela rampa
    ctx.currentTime = 5;
    motor.definirAbrigo('fora');
    expect(bicho.perto.rampa.rampas.at(-1)).toEqual({ alvo: 1, t: 5, tau: TAU_ABRIGO });
    expect(bicho.fora.rampa.rampas.at(-1)).toEqual({ alvo: 0, t: 5, tau: TAU_ABRIGO });
    expect(motor.ladoDe({ x: 9.5, z: 2.5 })).toBe('normal');
  });

  it('o lugar que anda é revisto a cada 0,25 s do tempo dado, e não a cada quadro', async () => {
    const { motor } = await montar();
    motor.definirAbrigo('aberto', dentroDaCasa);
    let x = 2.5;
    let chamadas = 0;
    let entrada: NoFalso | null = null;
    motor.tocar((_c, d) => ((entrada = d as NoFalso), new FonteFalsa()), {
      grupo: 'vozes',
      lugar: () => {
        chamadas++;
        return { x, z: 2.5 };
      },
    });
    const [perto, fora] = entrada!.conectados as GanhoComRampa[];
    expect(fora.gain.value).toBe(0);
    const n0 = chamadas;
    // o bichinho sai pela porta
    x = 12;
    for (let q = 0; q < 10; q++) motor.atualizar(10 + q / 60);
    // em 10 quadros (1/6 s), uma revisão só
    expect(chamadas - n0).toBe(1);
    expect(fora.gain.value).toBe(1);
    expect(perto.gain.value).toBe(0);
    motor.atualizar(10 + REVER_LUGAR_S + 0.01);
    expect(chamadas - n0).toBe(2);
  });

  it('sem som ativo, o abrigo fica guardado e vale quando o som liga; os ouvintes sabem', async () => {
    const ctx = new ContextoFalsoComFiltro(false);
    const motor = criarMotorAudio(() => ctx);
    const vistos: string[] = [];
    motor.ouvirAbrigo((e) => vistos.push(e));
    motor.definirAbrigo('fechado', dentroDaCasa);
    expect(motor.abrigo).toBe('fechado');
    expect(motor.alvoAbrigo()).toEqual({
      corteHz: ABRIGO.fechado.corte,
      ganhoDb: ABRIGO.fechado.db,
      chuvaCorteHz: ABRIGO.fechado.chuvaCorte,
      chuvaGanhoDb: ABRIGO.fechado.chuvaDb,
    });
    expect(vistos).toEqual(['fechado']);
    await motor.ativar();
    // o caminho de fora já nasce no estado guardado (de uma vez: ainda não soava nada)
    expect(ctx.filtros[1].frequency.value).toBe(ABRIGO.fechado.corte);
    expect((ctx.gains[5].gain as unknown as ParametroFalso).value).toBeCloseTo(10 ** (ABRIGO.fechado.db / 20), 9);
    motor.definirAbrigo('fechado', dentroDaCasa);
    expect(vistos).toEqual(['fechado']);
  });
});
