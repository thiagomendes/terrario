import { describe, expect, it } from 'vitest';
import {
  ACELERA_TREM,
  ALCANCE_ESTACAO,
  ESPERA_TREM,
  LUGARES_TREM,
  VOLTA_TREM,
  andadoNaVolta,
  carroDoTrem,
  comprimentoDoTrilho,
  distanciaAoTrilho,
  distanciaDaEstacao,
  embarqueNaVolta,
  escolherNoTrem,
  lugarNoTrem,
  pontoDoTrilho,
  saidaDoTrem,
  tremAndando,
  tremComoBrinquedo,
  vagaoDoLugar,
  velocidadeMaxima,
  vezDoEmbarque,
} from '../../src/jogo/tremBaile';
import { alcanca, cadeiraValida, livreMaisPerto } from '../../src/jogo/cadeiras';
import {
  ALCANCE_SENTAR,
  BRINQUEDOS,
  CADEIRAS,
  brinquedoDaVila,
  distanciaDoBrinquedo,
  escolherCadeira,
  lugarDaCadeira,
  saidaDaCadeira,
  type ImpulsoRoda,
} from '../../src/jogo/parque';
import { planoDoBaile } from '../../src/world/noiteFantasias';
import { planoDaVila } from '../../src/world/vilaNeon';

/**
 * Spec 027 (parte 3, T33): o sentar no brinquedo generalizado. O trem é um brinquedo de cadeiras
 * num trilho: onde cada lugar está é conta do relógio e da hora da partida; os brinquedos do
 * parque da Vila são exemplos do mesmo módulo, com as mesmas contas.
 */
const PLANO = { altura: () => 70, nivelMar: 62 };
const baile = planoDoBaile(1337, PLANO);
const trem = baile.passeios.trem;
const L = comprimentoDoTrilho(trem);

describe('spec 027 (T33): o trem como brinquedo de cadeiras num trilho', () => {
  it('o laço é fechado e contínuo, e o trilho cai inteiro no gramado da festa, como a estação', () => {
    const a = pontoDoTrilho(trem, 0);
    const b = pontoDoTrilho(trem, L);
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1e-9);
    const g = baile.zonas.gramado;
    for (let s = 0; s < L; s += 0.25) {
      const p = pontoDoTrilho(trem, s);
      const q = pontoDoTrilho(trem, s + 0.25);
      // (andar 0,25 no trilho é andar 0,25 no chão: nenhum pulo nas emendas)
      expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeGreaterThan(0.24);
      expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeLessThan(0.2501);
      expect(Math.hypot(p.dx, p.dz)).toBeCloseTo(1, 9);
      expect(distanciaAoTrilho(trem, p.x, p.z)).toBeLessThan(1e-9);
      // (com a largura do vagão, de folga)
      expect(p.x - 1).toBeGreaterThanOrEqual(g.x0);
      expect(p.x + 1).toBeLessThanOrEqual(g.x1);
      expect(p.z - 1).toBeGreaterThanOrEqual(g.z0);
      expect(p.z + 1).toBeLessThanOrEqual(g.z1);
    }
    const e = trem.estacao;
    expect(e.x0).toBeGreaterThanOrEqual(g.x0);
    expect(e.x1).toBeLessThanOrEqual(g.x1);
    expect(e.z0).toBeGreaterThanOrEqual(g.z0);
    expect(e.z1).toBeLessThanOrEqual(g.z1);
    // a plataforma fica fora do trilho (com o vagão passando ao lado, sem raspar)
    for (const [x, z] of [
      [e.x0, e.z0],
      [e.x1, e.z0],
      [e.x0, e.z1],
      [e.x1, e.z1],
    ])
      expect(distanciaAoTrilho(trem, x, z)).toBeGreaterThan(1);
  });

  it('sai devagar, anda igual e chega devagar: abaixo dos 14 blocos/s da nuvem e de volta à estação', () => {
    expect(andadoNaVolta(-1)).toBe(0);
    expect(andadoNaVolta(0)).toBe(0);
    expect(andadoNaVolta(1)).toBe(1);
    expect(andadoNaVolta(2)).toBe(1);
    // contínuo nas emendas e sempre para a frente
    for (const f of [ACELERA_TREM, 1 - ACELERA_TREM])
      expect(Math.abs(andadoNaVolta(f + 1e-9) - andadoNaVolta(f - 1e-9))).toBeLessThan(1e-6);
    let antes = 0;
    for (let f = 0; f <= 1; f += 0.001) {
      expect(andadoNaVolta(f)).toBeGreaterThanOrEqual(antes - 1e-12);
      antes = andadoNaVolta(f);
    }
    // a velocidade de cada lugar, medida na volta inteira
    const vez = 100;
    let maior = 0;
    for (let i = 0; i < LUGARES_TREM; i++) {
      let p = lugarNoTrem(trem, i, vez, vez);
      for (let t = vez; t <= vez + VOLTA_TREM; t += 0.05) {
        const q = lugarNoTrem(trem, i, t + 0.05, vez);
        maior = Math.max(maior, Math.hypot(q.x - p.x, q.z - p.z) / 0.05);
        p = q;
      }
    }
    expect(maior).toBeLessThan(14);
    expect(velocidadeMaxima(trem)).toBeLessThan(14);
    expect(maior).toBeCloseTo(velocidadeMaxima(trem), 0);
    // (e não se arrasta: a volta é um passeio, não uma espera)
    expect(velocidadeMaxima(trem)).toBeGreaterThan(2);
    // parado na estação antes da partida e depois da volta inteira, no mesmo lugar
    for (let i = 0; i < LUGARES_TREM; i++) {
      const a = lugarNoTrem(trem, i, vez - 2, vez);
      const b = lugarNoTrem(trem, i, vez + VOLTA_TREM + 5, vez);
      const c = lugarNoTrem(trem, i, 0, -Infinity);
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1e-6);
      expect(Math.hypot(a.x - c.x, a.z - c.z)).toBeLessThan(1e-6);
    }
    expect(tremAndando(vez - 0.1, vez)).toBe(false);
    expect(tremAndando(vez + 1, vez)).toBe(true);
    expect(tremAndando(vez + VOLTA_TREM, vez)).toBe(false);
  });

  it('os lugares: 3 vagões de 3, todos separados, e parados do lado da plataforma', () => {
    expect(LUGARES_TREM).toBeGreaterThanOrEqual(8);
    const parado = Array.from({ length: LUGARES_TREM }, (_, i) => lugarNoTrem(trem, i, 0, 10));
    for (let i = 0; i < LUGARES_TREM; i++) {
      for (let k = i + 1; k < LUGARES_TREM; k++)
        expect(Math.hypot(parado[i].x - parado[k].x, parado[i].z - parado[k].z)).toBeGreaterThan(0.7);
      // (de cima da plataforma a criança alcança o lugar dela)
      expect(distanciaDaEstacao(trem, parado[i].x, parado[i].z)).toBeLessThan(ALCANCE_ESTACAO);
      // o corpo olha para onde o trem vai (na reta de cima, +x)
      expect(Math.sin(parado[i].yaw)).toBeCloseTo(1, 6);
      expect(parado[i].y).toBeGreaterThan(trem.trilho.y);
    }
    // os vagões ficam atrás da locomotiva, em ordem
    const loco = carroDoTrem(trem, 0, 0, 10);
    const v = [1, 2, 3].map((c) => carroDoTrem(trem, c, 0, 10));
    expect(loco.x).toBeGreaterThan(v[0].x);
    expect(v[0].x).toBeGreaterThan(v[1].x);
    expect(v[1].x).toBeGreaterThan(v[2].x);
    expect(vagaoDoLugar(0)).toBe(0);
    expect(vagaoDoLugar(4)).toBe(1);
    expect(vagaoDoLugar(8)).toBe(2);
  });

  it('desce sempre na estação, um do lado do outro, em cima da plataforma', () => {
    const s = Array.from({ length: LUGARES_TREM }, (_, i) => saidaDoTrem(trem, i));
    for (let i = 0; i < LUGARES_TREM; i++) {
      expect(distanciaDaEstacao(trem, s[i][0], s[i][2])).toBe(0);
      expect(s[i][1]).toBe(trem.trilho.y);
      for (let k = i + 1; k < LUGARES_TREM; k++)
        expect(Math.hypot(s[i][0] - s[k][0], s[i][2] - s[k][2])).toBeGreaterThan(0.4);
    }
    // (lugar fora da lista: o do 0, nunca fora da estação)
    expect(saidaDoTrem(trem, 99)).toEqual(s[0]);
  });

  it('quem senta vai para o vagão que já tem gente (dois amigos juntos); cheio, ninguém', () => {
    const com = (...q: number[]) => (i: number) => q.includes(i);
    expect(escolherNoTrem(com())).toBe(0);
    expect(escolherNoTrem(com(0))).toBe(1);
    expect(escolherNoTrem(com(0, 1))).toBe(2);
    // o primeiro vagão cheio: o seguinte
    expect(escolherNoTrem(com(0, 1, 2))).toBe(3);
    // um vagão com dois e outro com um: o de dois
    expect(escolherNoTrem(com(0, 3, 4))).toBe(5);
    // empate: o da frente
    expect(escolherNoTrem(com(0, 3))).toBe(1);
    expect(escolherNoTrem(com(...Array.from({ length: LUGARES_TREM }, (_, i) => i)))).toBe(-1);
  });

  it('o horário: espera na estação, sai 3 s depois; quem chega com ele fora vai na próxima volta', () => {
    // parado e vazio: uma volta nova daqui a 3 s
    expect(vezDoEmbarque(-Infinity, null, 50)).toBe(50 + ESPERA_TREM);
    // esperando na estação: vai junto
    expect(vezDoEmbarque(53, null, 51.5)).toBe(53);
    // fora: a próxima (ele volta, e sai de novo 3 s depois)
    expect(vezDoEmbarque(53, null, 60)).toBe(53 + VOLTA_TREM + ESPERA_TREM);
    // a próxima já marcada vale para todos os que chegam
    expect(vezDoEmbarque(53, 86, 70)).toBe(86);
    expect(vezDoEmbarque(53, 86, 84)).toBe(86);
    // voltou e ninguém esperava: uma nova
    expect(vezDoEmbarque(53, null, 53 + VOLTA_TREM + 1)).toBe(53 + VOLTA_TREM + 1 + ESPERA_TREM);
    // sozinha, do toque à partida, até 3 s
    const t = 77.25;
    expect(vezDoEmbarque(-Infinity, null, t) - t).toBeLessThanOrEqual(3);
    // quem sentou na estação entra na hora; quem chegou com o trem fora, quando ele volta
    expect(embarqueNaVolta(53, 51.5)).toBe(51.5);
    expect(embarqueNaVolta(86, 70)).toBe(86 - ESPERA_TREM);
  });

  it('o trem como brinquedo de cadeiras: a mesma conta, com o alcance da estação', () => {
    const b = tremComoBrinquedo(trem);
    expect(b.cadeiras).toBe(LUGARES_TREM);
    expect(cadeiraValida(b, 8)).toBe(true);
    expect(cadeiraValida(b, 9)).toBe(false);
    expect(cadeiraValida(b, 1.5)).toBe(false);
    expect(b.lugar(4, 12, 10)).toEqual(lugarNoTrem(trem, 4, 12, 10));
    expect(b.saida(4, 12, 0, 10)).toEqual(saidaDoTrem(trem, 4));
    const [sx, , sz] = trem.saida;
    expect(alcanca(b, sx, sz)).toBe(true);
    expect(alcanca(b, trem.estacao.x1 + ALCANCE_ESTACAO - 0.1, sz)).toBe(true);
    expect(alcanca(b, trem.estacao.x1 + ALCANCE_ESTACAO + 0.1, sz)).toBe(false);
    // (do outro lado do laço, não)
    expect(alcanca(b, trem.trilho.cx, trem.trilho.cz + trem.trilho.raio)).toBe(false);
    expect(b.escolher(sx, sz, 0, (i) => i === 0)).toBe(1);
  });
});

describe('spec 027 (T33): os brinquedos da Vila Neon são exemplos do mesmo módulo', () => {
  const vila = planoDaVila(1337, { altura: () => 70, nivelMar: 62 });
  const p = vila.pontos.parque;
  const imp: ImpulsoRoda = { d: 0.3, ti: 4 };
  it('o lugar, a saída, a distância e a cadeira escolhida são os mesmos de antes', () => {
    for (const nome of BRINQUEDOS) {
      const b = brinquedoDaVila(p, nome, imp);
      expect(b.cadeiras).toBe(CADEIRAS[nome]);
      expect(b.alcance).toBe(ALCANCE_SENTAR);
      for (const t of [0, 3.3, 17.9, 61])
        for (let i = 0; i < b.cadeiras; i++) {
          expect(b.lugar(i, t)).toEqual(lugarDaCadeira(p, nome, i, t, imp));
          expect(b.saida(i, t, 71)).toEqual(saidaDaCadeira(p, nome, i, t, 71));
        }
      for (const [x, z] of [
        [p.roda.x, p.roda.z + 3],
        [p.carrossel.x + 6, p.carrossel.z],
        [p.bate.x, p.bate.z1 + 2],
      ]) {
        expect(b.distancia(x, z)).toBe(distanciaDoBrinquedo(p, nome, x, z));
        const livre = (i: number) => i % 3 === 1;
        expect(b.escolher(x, z, 5, livre)).toBe(escolherCadeira(p, nome, x, z, 5, livre, imp));
      }
    }
    // (no carrossel, a cadeira escolhida é a livre mais perto: a conta do módulo)
    const c = brinquedoDaVila(p, 'carrossel');
    expect(escolherCadeira(p, 'carrossel', p.carrossel.x + 5, p.carrossel.z, 2, () => false)).toBe(
      livreMaisPerto(c, p.carrossel.x + 5, p.carrossel.z, 2, () => false),
    );
  });
});
