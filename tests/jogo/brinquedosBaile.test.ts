import { afterAll, describe, expect, it } from 'vitest';
import '../../src/temas/todos';
import { obterTema } from '../../src/temas';
import { criarNucleo } from '../../src/nucleo/nucleo';
import { baileDoMundo, definirEstiloMundo, ESTILO_PADRAO } from '../../src/world/chunk';
import { limparPovoados } from '../../src/world/povoado';
import { Bloco } from '../../src/world/blocks';
import { ALTURA_JOGADOR, MEIA_LARGURA, type CaixaSolida } from '../../src/player/fisica';
import { caixasDaPecaBaile } from '../../src/world/baileSolidos';
import { celulaTomadaPeloBaile } from '../../src/world/vilaSolidos';
import { Protecao, protecaoDoMundo } from '../../src/world/protecao';
import { celulasDaConversao } from '../../src/nucleo/baileDentro';
import { caixasDoTrem, noLaco, presoNoLaco } from '../../src/jogo/tremBaile';
import {
  AMPLITUDE_BALANCO,
  LUGARES_BALANCO,
  MORCEGOS_CARROSSEL,
  PERIODO_BALANCO,
  SOBE_DESCE_MORCEGO,
  TOLDO_CARROSSEL,
  VOLTA_CARROSSEL_BAILE,
  anguloDoBalanco,
  balancoComoBrinquedo,
  caixasDosBrinquedos,
  carrosselComoBrinquedo,
  celulasDosBrinquedos,
  foraDosBrinquedos,
  lugarNoBalanco,
  lugarNoCarrossel,
  pontoNoBalanco,
  saidaDoBalanco,
  saidaDoCarrossel,
  vaiEVem,
} from '../../src/jogo/brinquedosBaile';
import { alcanca } from '../../src/jogo/cadeiras';
import { PASSEIOS_BAILE, brinquedoDoBaile } from '../../src/jogo/passeiosBaile';

/**
 * Spec 027, parte 3 (T35): o carrossel de morcegos e o balanço de teia como brinquedos de
 * cadeiras. As contas puras (onde cada lugar está, a saída, quem senta do lado de quem) e o lugar
 * deles no gramado da festa, nas 3 sementes do hash: o chão livre, a saída no gramado, fora de
 * qualquer caixa e longe do laço do trem.
 */
const BAILE = obterTema('noite-das-fantasias').mundo;
const SEMENTES = [1337, 42, 7] as const;
afterAll(() => {
  definirEstiloMundo(ESTILO_PADRAO);
  limparPovoados();
});
const plano = (s: number = 1337) => {
  definirEstiloMundo(BAILE);
  return baileDoMundo(s)!;
};

/** O boneco em pé em (x, y, z) entra na caixa? */
const bate = (c: CaixaSolida, x: number, y: number, z: number) =>
  x + MEIA_LARGURA > c[0] && x - MEIA_LARGURA < c[3] && y + ALTURA_JOGADOR > c[1] && y < c[4] && z + MEIA_LARGURA > c[2] && z - MEIA_LARGURA < c[5];

describe('spec 027 (T35): o carrossel de morcegos', () => {
  it('8 morceguinhos na roda, girando sempre e subindo e descendo (os vizinhos em tempos opostos), abaixo de 14 blocos/s', () => {
    const c = plano().passeios.carrossel;
    expect(MORCEGOS_CARROSSEL).toBeGreaterThanOrEqual(8);
    let maior = 0;
    for (let i = 0; i < MORCEGOS_CARROSSEL; i++) {
      let antes = lugarNoCarrossel(c, i, 0);
      for (let t = 0.05; t <= VOLTA_CARROSSEL_BAILE; t += 0.05) {
        const l = lugarNoCarrossel(c, i, t);
        expect(Math.hypot(l.x - c.x, l.z - c.z)).toBeCloseTo(c.raio, 9);
        expect(l.y).toBeGreaterThan(c.y + 0.5);
        expect(l.y).toBeLessThan(c.y + 1.2);
        maior = Math.max(maior, Math.hypot(l.x - antes.x, l.y - antes.y, l.z - antes.z) / 0.05);
        antes = l;
      }
    }
    expect(maior).toBeLessThan(14);
    expect(maior).toBeGreaterThan(0.5);
    // a volta inteira traz o morceguinho de volta; os vizinhos não se encostam
    const a = lugarNoCarrossel(c, 0, 3);
    const b = lugarNoCarrossel(c, 0, 3 + VOLTA_CARROSSEL_BAILE * SOBE_DESCE_MORCEGO * 5);
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1e-6);
    const v0 = lugarNoCarrossel(c, 0, 1.3);
    const v1 = lugarNoCarrossel(c, 1, 1.3);
    expect(Math.hypot(v0.x - v1.x, v0.z - v1.z)).toBeGreaterThan(1.5);
    expect(Math.sign(lugarNoCarrossel(c, 0, 0.4).y - lugarNoCarrossel(c, 0, 0.3).y)).toBe(
      -Math.sign(lugarNoCarrossel(c, 1, 0.4).y - lugarNoCarrossel(c, 1, 0.3).y),
    );
  });

  it('desce para fora, no rumo do morceguinho, além da beira; alcança da grama em volta', () => {
    const c = plano().passeios.carrossel;
    const br = carrosselComoBrinquedo(c);
    for (let i = 0; i < MORCEGOS_CARROSSEL; i++)
      for (const t of [0, 2.7, 9.1]) {
        const [x, y, z] = saidaDoCarrossel(c, i, t);
        const l = lugarNoCarrossel(c, i, t);
        expect(y).toBe(c.y);
        expect(Math.hypot(x - c.x, z - c.z)).toBeCloseTo(c.beira + 1.1, 9);
        // (no rumo dele)
        expect((x - c.x) * (l.x - c.x) + (z - c.z) * (l.z - c.z)).toBeGreaterThan(0);
        expect(alcanca(br, x, z)).toBe(true);
      }
    expect(alcanca(br, c.x + c.beira + 2.9, c.z)).toBe(true);
    expect(alcanca(br, c.x + c.beira + 3.2, c.z)).toBe(false);
  });

  it('amigos juntos: quem senta vai para o lado de quem já está montado; sozinha, o mais perto dela', () => {
    const c = plano().passeios.carrossel;
    const br = carrosselComoBrinquedo(c);
    const t = 5;
    // sozinha, do lado do morceguinho 3: pega o 3
    const l3 = lugarNoCarrossel(c, 3, t);
    const fora = (l: { x: number; z: number }, d: number): [number, number] => {
      const k = Math.hypot(l.x - c.x, l.z - c.z);
      return [c.x + ((l.x - c.x) / k) * d, c.z + ((l.z - c.z) / k) * d];
    };
    const [x3, z3] = fora(l3, c.beira + 1);
    expect(br.escolher(x3, z3, t, () => false)).toBe(3);
    // com a Ana no 3, a Bia, chegando do outro lado, vai para o lado da Ana (2 ou 4)
    const l7 = lugarNoCarrossel(c, 7, t);
    const [x7, z7] = fora(l7, c.beira + 1);
    const bia = br.escolher(x7, z7, t, (i) => i === 3);
    expect([2, 4]).toContain(bia);
    // com os dois lados da Ana ocupados, o seguinte da roda
    expect([1, 5]).toContain(br.escolher(x7, z7, t, (i) => i >= 2 && i <= 4));
    // cheio: ninguém
    expect(br.escolher(x7, z7, t, () => true)).toBe(-1);
  });
});

describe('spec 027 (T35): o balanço de teia', () => {
  it('três lugares na beirada, olhando para fora, indo e vindo devagar em volta da viga, abaixo de 14 blocos/s', () => {
    const b = plano().passeios.balanco;
    expect(LUGARES_BALANCO).toBe(3);
    // parado embaixo: o assento a (alto - corda) do chão
    expect(anguloDoBalanco(0)).toBe(0);
    expect(pontoNoBalanco(b, 0, 0, 0, 0)[1]).toBeCloseTo(b.y + b.alto - b.corda, 9);
    let maior = 0;
    let maxDz = 0;
    for (let i = 0; i < LUGARES_BALANCO; i++) {
      let antes = lugarNoBalanco(b, i, 0);
      for (let t = 0.05; t <= PERIODO_BALANCO; t += 0.05) {
        const l = lugarNoBalanco(b, i, t);
        // (as cordas não esticam: o lugar fica à mesma distância da viga, no plano y-z)
        const dCorda = Math.hypot(l.y - (b.y + b.alto), l.z - b.z);
        expect(dCorda).toBeGreaterThan(b.corda - b.raio);
        expect(dCorda).toBeLessThan(b.corda + b.raio);
        expect(l.y).toBeGreaterThan(b.y + 0.4);
        maior = Math.max(maior, Math.hypot(l.x - antes.x, l.y - antes.y, l.z - antes.z) / 0.05);
        maxDz = Math.max(maxDz, Math.abs(pontoNoBalanco(b, 0, 0, 0, t)[2] - b.z));
        antes = l;
      }
    }
    expect(maior).toBeLessThan(14);
    // devagar: o meio do assento vai e vem até `vaiEVem` (menos de um bloco para cada lado)
    expect(maxDz).toBeCloseTo(vaiEVem(b), 2);
    expect(vaiEVem(b)).toBeLessThan(1);
    expect(AMPLITUDE_BALANCO).toBeLessThan(0.35);
    // os três olham para fora (o rumo do corpo aponta do meio para o lugar)
    for (let i = 0; i < LUGARES_BALANCO; i++) {
      const l = lugarNoBalanco(b, i, 0);
      expect(Math.sin(l.yaw) * (l.x - b.x) + Math.cos(l.yaw) * (l.z - b.z)).toBeGreaterThan(0.5);
    }
  });

  it('desce pela frente ou por trás (o lado de cada lugar, o mesmo em qualquer hora), fora do vai e vem', () => {
    const b = plano().passeios.balanco;
    const br = balancoComoBrinquedo(b);
    for (let i = 0; i < LUGARES_BALANCO; i++) {
      const lado = Math.sign(lugarNoBalanco(b, i, 0).z - b.z);
      for (let t = 0; t < PERIODO_BALANCO; t += 0.1) {
        const s = br.saida(i, t, b.y);
        expect(s).toEqual(saidaDoBalanco(b, i));
        expect(Math.sign(s[2] - b.z)).toBe(lado);
        expect(Math.abs(s[2] - b.z)).toBeGreaterThan(vaiEVem(b) + b.raio + 1);
        expect(s[1]).toBe(b.y);
        expect(alcanca(br, s[0], s[2])).toBe(true);
      }
    }
  });
});

describe('spec 027 (T35): o carrossel e o balanço no gramado da festa (3 sementes)', () => {
  for (const s of SEMENTES)
    it(`semente ${s}: chão livre e firme, saídas no gramado, fora de toda caixa e do laço do trem`, () => {
      const p = plano(s);
      limparPovoados();
      const n = criarNucleo({ semente: s, modo: 'criativo', versaoMundo: 2, confiarNoCliente: true, dono: 'ana' });
      const bloco = (x: number, y: number, z: number) => n.estado.mundo.bloco(x, y, z);
      const { carrossel: c, balanco: b, trem } = p.passeios;
      const g = p.zonas.gramado;
      // o volume livre: só ar (nada sorteado, nenhuma flor, nenhum bloco da festa) em cima do chão
      for (const [x, y, z] of celulasDosBrinquedos(c, b)) {
        expect(bloco(x, y, z), `${x},${y},${z}`).toBe(Bloco.AR);
        expect(x).toBeGreaterThanOrEqual(g.x0);
        expect(x).toBeLessThanOrEqual(g.x1);
        expect(z).toBeGreaterThanOrEqual(g.z0);
        expect(z).toBeLessThanOrEqual(g.z1);
        expect(noLaco(trem, x + 0.5, z + 0.5, 0.5), `${x},${z} no laço`).toBe(false);
      }
      for (const [x, z] of [
        [c.x, c.z],
        [b.x, b.z],
      ])
        expect(bloco(Math.floor(x), c.y - 1, Math.floor(z))).not.toBe(Bloco.AR);
      // as caixas das peças da festa e do trem, e as dos dois brinquedos
      const outras = [...p.pecas.flatMap((q) => caixasDaPecaBaile(q)), ...caixasDoTrem(trem)];
      const deles = caixasDosBrinquedos(c, b);
      // nenhuma peça da festa (lanterna, banco, abóbora) dentro de um brinquedo
      for (const d of deles)
        for (const o of outras)
          expect(o[0] < d[3] && o[3] > d[0] && o[2] < d[5] && o[5] > d[2], `peça ${o} no brinquedo ${d}`).toBe(false);
      const saidas: [number, number, number][] = [];
      for (let t = 0; t < VOLTA_CARROSSEL_BAILE; t += 0.25)
        for (let i = 0; i < MORCEGOS_CARROSSEL; i++) saidas.push(saidaDoCarrossel(c, i, t));
      for (let i = 0; i < LUGARES_BALANCO; i++) saidas.push(saidaDoBalanco(b, i));
      for (const [x, y, z] of saidas) {
        const onde = `${x.toFixed(2)},${z.toFixed(2)}`;
        expect(x - MEIA_LARGURA, onde).toBeGreaterThanOrEqual(g.x0);
        expect(x + MEIA_LARGURA, onde).toBeLessThanOrEqual(g.x1 + 1);
        expect(z - MEIA_LARGURA, onde).toBeGreaterThanOrEqual(g.z0);
        expect(z + MEIA_LARGURA, onde).toBeLessThanOrEqual(g.z1 + 1);
        for (const dx of [-MEIA_LARGURA, MEIA_LARGURA])
          for (const dz of [-MEIA_LARGURA, MEIA_LARGURA]) {
            expect(bloco(Math.floor(x + dx), y, Math.floor(z + dz)), onde).toBe(Bloco.AR);
            expect(bloco(Math.floor(x + dx), y + 1, Math.floor(z + dz)), onde).toBe(Bloco.AR);
            expect(bloco(Math.floor(x + dx), y - 1, Math.floor(z + dz)), onde).not.toBe(Bloco.AR);
          }
        for (const k of [...outras, ...deles]) expect(bate(k, x, y, z), `${onde} bate em ${k}`).toBe(false);
        expect(presoNoLaco(trem, x, y, z), onde).toBe(false);
        expect(foraDosBrinquedos(c, b, x, y, z), onde).toBeNull();
      }
    });

  it('quem está dentro do carrossel ou do balanço (salva, entrando) sai do lado dela, fora das caixas', () => {
    const p = plano();
    const { carrossel: c, balanco: b } = p.passeios;
    const deles = caixasDosBrinquedos(c, b);
    for (const [x, z] of [
      [c.x, c.z],
      [c.x + 1, c.z - 0.5],
      [c.x - c.beira + 0.1, c.z],
      [b.x, b.z],
      [b.x + b.meiaViga, b.z - 0.4],
      [b.x - 1, b.z + vaiEVem(b) + b.raio],
    ]) {
      const f = foraDosBrinquedos(c, b, x, c.y, z);
      expect(f, `${x},${z}`).not.toBeNull();
      for (const k of deles) expect(bate(k, f![0], f![1], f![2]), `${x},${z}`).toBe(false);
      // (do lado dela)
      const meio = Math.hypot(x - c.x, z - c.z) < c.beira + 1 ? [c.x, c.z] : [b.x, b.z];
      if (Math.hypot(x - meio[0], z - meio[1]) > 0.3)
        expect((f![0] - meio[0]) * (x - meio[0]) + (f![2] - meio[1]) * (z - meio[1])).toBeGreaterThan(0);
    }
    // em cima do toldo (voando, no criativo), não: ela está fora da caixa
    expect(foraDosBrinquedos(c, b, c.x, c.y + TOLDO_CARROSSEL + 0.2, c.z)).toBeNull();
    expect(foraDosBrinquedos(c, b, c.x, c.y + TOLDO_CARROSSEL - 0.2, c.z)).not.toBeNull();
    expect(foraDosBrinquedos(c, b, c.x + c.beira + 0.5, c.y, c.z)).toBeNull();
  });

  it('ninguém constrói neles (PASSAGEM), os mundos salvos passam pela conversão 3, e o boneco não os atravessa', () => {
    const p = plano();
    const { carrossel: c, balanco: b } = p.passeios;
    const cels = celulasDosBrinquedos(c, b);
    expect(cels.length).toBeGreaterThan(150);
    for (const [x, y, z] of cels) expect(protecaoDoMundo(x, y, z, 1337), `${x},${y},${z}`).toBe(Protecao.PASSAGEM);
    // (a grama de fora, longe deles, continua livre)
    expect(protecaoDoMundo(Math.floor(c.x + c.beira + 3), c.y, Math.floor(c.z), 1337)).toBe(Protecao.LIVRE);
    expect(protecaoDoMundo(Math.floor(b.x), b.y, Math.floor(b.z + vaiEVem(b) + b.raio + 3), 1337)).toBe(Protecao.LIVRE);
    const chave = ([x, y, z]: readonly number[]) => `${x},${y},${z}`;
    const conv2 = new Set(celulasDaConversao(p, 2).map(chave));
    const conv3 = new Set(celulasDaConversao(p, 3).map(chave));
    for (const k of cels) {
      expect(conv2.has(chave(k)), chave(k)).toBe(true);
      expect(conv3.has(chave(k))).toBe(false);
    }
    // as caixas: o meio do carrossel, os morceguinhos e o vão do balanço seguram o boneco
    for (const [x, z] of [
      [c.x, c.z],
      [c.x + c.raio, c.z],
      [b.x, b.z],
      [b.x + b.meiaViga, b.z],
    ])
      expect(celulaTomadaPeloBaile(p, Math.floor(x), c.y, Math.floor(z)), `${x},${z}`).toBe(true);
    expect(celulaTomadaPeloBaile(p, Math.floor(c.x + c.beira + 1.5), c.y, Math.floor(c.z))).toBe(false);
  });

  it('os números da rede: o trem é o 0, o carrossel o 1 e o balanço o 2', () => {
    const p = plano();
    expect(PASSEIOS_BAILE).toEqual(['trem', 'carrossel', 'balanco']);
    expect(brinquedoDoBaile(p, 1)!.cadeiras).toBe(MORCEGOS_CARROSSEL);
    expect(brinquedoDoBaile(p, 2)!.cadeiras).toBe(LUGARES_BALANCO);
    expect(brinquedoDoBaile(p, 3)).toBeUndefined();
    expect(brinquedoDoBaile(p, 1.5)).toBeUndefined();
  });
});
