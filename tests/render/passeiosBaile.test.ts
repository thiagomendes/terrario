import { describe, expect, it } from 'vitest';
import {
  JUNTAS_PASSEIO,
  amigoNoPasseio,
  criarPasseiosNaTela,
  maosNoPasseio,
  semOsBracos,
} from '../../src/render/baile/passeios';
import { DURA_DESCER, DURA_SENTAR } from '../../src/render/vila/passeio';
import type { PasseiosVista, NoPasseio } from '../../src/jogo/passeiosBaile';
import { ESPERA_TREM, lugarNoTrem, saidaDoTrem } from '../../src/jogo/tremBaile';
import { planoDoBaile } from '../../src/world/noiteFantasias';
import { calcularPose } from '../../src/personagem/poses';

/**
 * Spec 027 (parte 3, T33): o passeio de sentar da festa na tela. O núcleo diz quem está sentado e
 * a hora da partida (a vista); aqui o boneco pula até o lugar, vai com o trem pela conta do
 * relógio do núcleo (a mesma dos amigos), desce onde o núcleo mandou e, com um gesto da roda
 * tocando, os braços são do gesto.
 */
const PLANO = planoDoBaile(1337, { altura: () => 70, nivelMar: 62 });
const TREM = PLANO.passeios.trem;

function montar() {
  const [sx, sy, sz] = TREM.saida;
  const m = {
    vista: null as PasseiosVista | null,
    /** O relógio do núcleo. */
    tn: 500,
    /** O relógio da tela. */
    t: 10,
    jogador: { x: sx - 1, y: sy, z: sz },
    sentou: [] as NoPasseio[],
    desceu: [] as NoPasseio[],
  };
  const p = criarPasseiosNaTela({
    plano: PLANO,
    voce: 'ana',
    vista: () => m.vista,
    tempoNucleo: () => m.tn,
    jogador: m.jogador,
    aoSentar: (s) => m.sentou.push(s),
    aoDescer: (s) => m.desceu.push(s),
  });
  /** Os dois relógios andam juntos, de 0,05 em 0,05 s. */
  const andar = (s: number) => {
    for (let k = 0; k < Math.round(s / 0.05); k++) {
      m.t += 0.05;
      m.tn += 0.05;
      p.quadro(m.t);
    }
  };
  const sentar = (i: number, desde: number, vez: number) => {
    m.vista = { tr: vez, s: { ana: [0, i, desde, vez] } };
  };
  return { m, p, andar, sentar };
}

const poseParada = () =>
  calcularPose({ andando: false, correndo: false, noAr: false, minerando: false, colocando: false, tempo: 0 });

describe('spec 027 (T33): o trem na tela da criança', () => {
  it('na estação, senta com um pulinho e daí vai com o trem pela conta do relógio do núcleo', () => {
    const { m, p, andar, sentar } = montar();
    const de = { ...m.jogador };
    const vez = m.tn + ESPERA_TREM;
    sentar(4, m.tn, vez);
    p.quadro(m.t);
    expect(p.sentado()).toMatchObject({ b: 'trem', i: 4, vez });
    expect(p.noLugar()).toBe(true);
    expect(m.sentou.length).toBe(1);
    // começa de onde ela estava
    expect(p.lugar()!.x).toBeCloseTo(de.x, 6);
    expect(p.lugar()!.z).toBeCloseTo(de.z, 6);
    // no meio do pulinho, acima da reta
    andar(DURA_SENTAR / 2);
    const alvo = lugarNoTrem(TREM, 4, m.tn, vez);
    expect(p.lugar()!.y).toBeGreaterThan(Math.max(de.y, alvo.y));
    // depois, é o lugar do trem: parado na estação e, passada a espera, andando
    andar(DURA_SENTAR);
    const parado = lugarNoTrem(TREM, 4, m.tn, vez);
    expect(p.lugar()).toEqual(parado);
    andar(ESPERA_TREM + 2);
    const l = p.lugar()!;
    expect(l).toEqual(lugarNoTrem(TREM, 4, m.tn, vez));
    expect(Math.hypot(l.x - parado.x, l.z - parado.z)).toBeGreaterThan(1);
  });

  it('com o trem fora, espera na estação em pé e livre, e pula para o lugar quando ele volta', () => {
    const { m, p, andar, sentar } = montar();
    // a próxima volta sai daqui a 20 s: o trem chega 3 s antes
    const vez = m.tn + 20;
    sentar(0, m.tn, vez);
    andar(1);
    expect(p.sentado()).toMatchObject({ b: 'trem', vez });
    expect(p.noLugar()).toBe(false);
    expect(p.lugar()).toBeNull();
    expect(m.sentou).toEqual([]);
    // a pose não muda na fila
    const pose = poseParada();
    const perna = pose.pernaDireita;
    expect(p.pose(pose).pernaDireita).toBe(perna);
    andar(vez - ESPERA_TREM - m.tn + 0.1);
    expect(p.noLugar()).toBe(true);
    expect(m.sentou.length).toBe(1);
    andar(DURA_SENTAR + 0.1);
    expect(p.lugar()).toEqual(lugarNoTrem(TREM, 0, m.tn, vez));
  });

  it('quem sai da fila antes de o trem voltar continua onde está, sem pulinho de descer', () => {
    const { m, p, andar, sentar } = montar();
    sentar(0, m.tn, m.tn + 20);
    andar(1);
    const onde = { ...m.jogador };
    m.vista = { tr: m.tn + 19, s: {} };
    andar(1);
    expect(p.sentado()).toBeNull();
    expect(p.lugar()).toBeNull();
    expect(m.desceu).toEqual([]);
    expect(m.jogador).toEqual(onde);
  });

  it('desce com um pulinho até o lugar que o núcleo deu, e a física volta dali', () => {
    const { m, p, andar, sentar } = montar();
    const vez = m.tn + ESPERA_TREM;
    sentar(2, m.tn, vez);
    andar(ESPERA_TREM + 5);
    const antes = p.lugar()!;
    const [x, y, z] = saidaDoTrem(TREM, 2);
    // o evento do núcleo e, no mesmo quadro, a vista sem ela
    p.desceu(x, y, z);
    m.vista = { tr: vez, s: {} };
    andar(0.05);
    expect(m.desceu.length).toBe(1);
    expect(p.sentado()).toBeNull();
    expect(p.noLugar()).toBe(false);
    const meio = p.lugar()!;
    expect(Math.hypot(meio.x - antes.x, meio.z - antes.z)).toBeLessThan(Math.hypot(x - antes.x, z - antes.z));
    andar(DURA_DESCER + 0.1);
    expect(p.lugar()).toBeNull();
    expect(m.jogador).toEqual({ x, y, z });
  });

  it('largar (pulou para um amigo, foi para casa) solta já, e a vista velha não a põe de volta', () => {
    const { m, p, andar, sentar } = montar();
    const vez = m.tn + ESPERA_TREM;
    sentar(1, m.tn, vez);
    andar(1);
    expect(p.largar()).toBe(true);
    expect(p.lugar()).toBeNull();
    // o núcleo ainda não soube: a vista ainda a tem sentada
    andar(0.5);
    expect(p.sentado()).toBeNull();
    expect(p.lugar()).toBeNull();
    expect(m.desceu).toEqual([]);
    // o núcleo soltou; depois ela senta de novo, e vale
    m.vista = { tr: vez, s: {} };
    andar(0.05);
    sentar(1, m.tn, m.tn + ESPERA_TREM);
    andar(0.05);
    expect(p.noLugar()).toBe(true);
    expect(p.largar()).toBe(true);
    expect(p.largar()).toBe(false);
  });

  it('sentada, a pose é a do banco; com um gesto da roda tocando, os braços são do gesto', () => {
    const { m, p, andar, sentar } = montar();
    sentar(0, m.tn, m.tn + ESPERA_TREM);
    andar(1);
    const j = JUNTAS_PASSEIO.trem;
    const sentada = p.pose(poseParada());
    expect(sentada.pernaDireita).toBeCloseTo(j.pernaD!, 6);
    expect(sentada.bracoDireito).toBeCloseTo(j.bdX!, 6);
    // o tchau: o gesto já pôs o braço lá no alto
    const comGesto = poseParada();
    comGesto.bracoDireito = -2.6;
    const tchau = p.pose(comGesto, true);
    expect(tchau.bracoDireito).toBe(-2.6);
    expect(tchau.pernaDireita).toBeCloseTo(j.pernaD!, 6);
    // (revisão de 8 dez: com o gesto, a barra larga do pano continua estreita)
    expect(semOsBracos(j)).toEqual({ pernaD: j.pernaD, pernaE: j.pernaE, corpoY: j.corpoY, panoJusto: j.panoJusto });
  });

  it('o amigo sentado aparece no mesmo lugar que a conta dele (e não aparece enquanto está na fila)', () => {
    const tn = 800;
    const v: PasseiosVista = { tr: tn - 5, s: { bia: [0, 7, tn - 6, tn - 5], caio: [0, 0, tn - 1, tn + 20] } };
    const bia = amigoNoPasseio(PLANO, v, 'bia', tn)!;
    expect(bia).toEqual({
      ...lugarNoTrem(TREM, 7, tn, tn - 5),
      juntas: JUNTAS_PASSEIO.trem,
      juntasComGesto: semOsBracos(JUNTAS_PASSEIO.trem),
      // (T34: no banco, o tesouro guardado e as asas dobradas, como a criança desta tela)
      guardar: true,
      // (acerto do dono: as mãos na beirada do vagão, como as da criança desta tela)
      maos: maosNoPasseio(PLANO, { b: 'trem', i: 7, desde: tn - 6, vez: tn - 5 }, tn),
    });
    expect(bia.maos?.E).toBeTruthy();
    expect(amigoNoPasseio(PLANO, v, 'caio', tn)).toBeNull();
    expect(amigoNoPasseio(PLANO, v, 'dani', tn)).toBeNull();
    expect(amigoNoPasseio(PLANO, undefined, 'bia', tn)).toBeNull();
  });
});
