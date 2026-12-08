import { afterEach, describe, expect, it } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Scene } from '@babylonjs/core/scene';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { criarBoneco, definirMundoDaVassoura } from '../../src/render/boneco';
import { normalizarAparencia } from '../../src/personagem/aparencia';
import { planoBoneco } from '../../src/personagem/boneco';
import { CABO_VASSOURA, VASSOURA, pecasDaVassoura, varetasDaVassoura } from '../../src/personagem/vassouraBoneco';
import type { Pose } from '../../src/personagem/poses';
import '../../src/temas/todos';

const emPe = (): Pose => ({ tronco: 0, cabeca: 0, bracoDireito: 0, bracoEsquerdo: 0, pernaDireita: 0, pernaEsquerda: 0, tempo: 0 });

/**
 * Spec 027, parte 3 (T32): a vassoura-patinete no desenho. Pegar, guardar e trocar de lugar (pés
 * e mão) não refazem o boneco: as malhas dele são as mesmas, a vassoura acende num nó próprio
 * debaixo dos pés (ou na mão esquerda) e a varinha da fantasia apaga. As mãos fecham nos
 * pegadores do cabo.
 */
const BRUXA = normalizarAparencia({ fantasia: { id: 'bruxinha-festa', cor: 0 } });
const acesas = (ms: Mesh[]) => ms.filter((m) => m.isEnabled());
const daVassoura = (ms: Mesh[]) => ms.filter((m) => m.name.includes('-vassoura-'));

function montar(a = BRUXA, prefixo = 'personagem') {
  const scene = new Scene(new NullEngine());
  const b = criarBoneco(scene, a, prefixo, undefined, true, true);
  const malhas = () => b.raiz.getChildMeshes() as Mesh[];
  return { scene, b, malhas };
}

afterEach(() => definirMundoDaVassoura(false));

describe('a vassoura no boneco (T32)', () => {
  it('pegar, ir para a mão e guardar: o boneco é o mesmo, só a vassoura e a varinha acendem e apagam', () => {
    definirMundoDaVassoura(true);
    const { scene, b, malhas } = montar();
    const doBoneco = () => malhas().filter((m) => !m.name.includes('-vassoura-'));
    const antes = doBoneco();
    const n = b.contarMalhas();
    // a pé, tudo aceso (a varinha da Bruxinha também) e nada de vassoura
    expect(acesas(antes)).toHaveLength(antes.length);
    expect(daVassoura(malhas())).toHaveLength(0);
    b.definirVassoura?.('pes');
    expect(b.vassoura?.()).toBe('pes');
    expect(doBoneco()).toEqual(antes);
    expect(b.contarMalhas()).toBe(n);
    const vassoura = daVassoura(malhas());
    expect(vassoura.length).toBeGreaterThan(0);
    expect(vassoura.length).toBeLessThanOrEqual(12);
    expect(acesas(vassoura)).toHaveLength(vassoura.length);
    // debaixo dos pés (na junta da prancha); a varinha apagou
    const no = scene.getTransformNodeByName('personagem-vassoura')!;
    expect(no.parent?.name).toBe('personagem-junta-prancha');
    // (só a varinha: as peças dela num grupo à parte, uma malha)
    expect(antes.filter((m) => !m.isEnabled())).toHaveLength(1);
    // na mão esquerda (casa, voo, água, sentada): as mesmas malhas, outro lugar
    b.definirVassoura?.('mao');
    expect(daVassoura(malhas())).toEqual(vassoura);
    expect(no.parent?.name).toBe('personagem-junta-maoE');
    expect(acesas(vassoura)).toHaveLength(vassoura.length);
    // guardada: apaga, e a varinha volta
    b.definirVassoura?.(null);
    expect(acesas(daVassoura(malhas()))).toHaveLength(0);
    expect(acesas(doBoneco())).toHaveLength(antes.length);
    expect(doBoneco()).toEqual(antes);
    scene.dispose();
  });

  it('a aparência com a vassoura já a põe nos pés; refazer o boneco mantém o lugar dela', () => {
    definirMundoDaVassoura(true);
    const { scene, b, malhas } = montar({ ...BRUXA, vassoura: true });
    expect(b.vassoura?.()).toBe('pes');
    expect(acesas(daVassoura(malhas())).length).toBeGreaterThan(0);
    b.definirVassoura?.('mao');
    b.aplicarAparencia({ ...BRUXA, vassoura: true, pele: 3 });
    expect(b.vassoura?.()).toBe('mao');
    expect(scene.getTransformNodeByName('personagem-vassoura')?.parent?.name).toBe('personagem-junta-maoE');
    // sem a vassoura na aparência, ela some
    b.aplicarAparencia(BRUXA);
    expect(b.vassoura?.()).toBeNull();
    expect(daVassoura(malhas())).toHaveLength(0);
    scene.dispose();
  });

  it('fora da Noite das Fantasias, o boneco é o de sempre (a varinha não fica à parte)', () => {
    const fora = montar(BRUXA, 'a');
    definirMundoDaVassoura(true);
    const dentro = montar(BRUXA, 'b');
    // (no mundo da vassoura, a varinha é uma malha a mais; fora dele, nada muda)
    expect(dentro.b.contarMalhas()).toBe(fora.b.contarMalhas() + 1);
    definirMundoDaVassoura(false);
    const sem = montar(normalizarAparencia({}), 'c');
    definirMundoDaVassoura(true);
    const semDentro = montar(normalizarAparencia({}), 'd');
    expect(semDentro.b.contarMalhas()).toBe(sem.b.contarMalhas());
    fora.scene.dispose();
    dentro.scene.dispose();
    sem.scene.dispose();
    semDentro.scene.dispose();
  });

  it('só o que a mão segura se guarda: o tesouro da mão sim, a roupa da mão (as garrinhas do dragão) não', () => {
    definirMundoDaVassoura(true);
    const apagadasNaVassoura = (premium: Record<string, string>, prefixo: string) => {
      const { scene, b, malhas } = montar(normalizarAparencia({ premium }), prefixo);
      const doBoneco = () => malhas().filter((m) => !m.name.includes('-vassoura-'));
      expect(acesas(doBoneco())).toHaveLength(doBoneco().length);
      b.definirVassoura?.('pes');
      const n = doBoneco().filter((m) => !m.isEnabled()).length;
      scene.dispose();
      return n;
    };
    // (o dragão vestido de verdade: as patinhas com as garrinhas na mão esquerda)
    const dragao = planoBoneco(normalizarAparencia({ premium: { fantasia: 'dragao' } }));
    expect(dragao.pecas.some((p) => p.junta === 'maoE' && /garra/.test(p.nome))).toBe(true);
    expect(apagadasNaVassoura({ fantasia: 'dragao' }, 'e')).toBe(0);
    expect(apagadasNaVassoura({ mao: 'guarda-chuva-gotinhas' }, 'f')).toBeGreaterThan(0);
    expect(apagadasNaVassoura({ mao: 'varinha-bolhas' }, 'g')).toBeGreaterThan(0);
  });

  it('portão visual: montada na vassoura, o item da barra sai da mão (e volta a pé); com a vassoura na mão esquerda, a direita segue com ele', () => {
    definirMundoDaVassoura(true);
    const { scene, b } = montar();
    const naMao = () => (scene.getTransformNodeByName('personagem-pega')!.getChildMeshes(false) as Mesh[]).filter((m) => m.isEnabled()).length;
    b.definirNaMao(1, null);
    expect(naMao()).toBeGreaterThan(0);
    b.definirVassoura?.('pes');
    expect(naMao()).toBe(0);
    // (trocar de item, aparecer de novo na tela ou soltar a mão ocupada não traz o item de volta)
    b.definirNaMao(2, null);
    b.definirVisivel(true);
    b.ocuparMao?.(false);
    expect(naMao()).toBe(0);
    // dentro das casas a vassoura vai para a mão esquerda: a direita segura o item
    b.definirVassoura?.('mao');
    expect(naMao()).toBeGreaterThan(0);
    b.definirVassoura?.('pes');
    expect(naMao()).toBe(0);
    // guardou a vassoura: o item volta; sentada num passeio, continua fora
    b.definirVassoura?.(null);
    expect(naMao()).toBeGreaterThan(0);
    b.definirGuardado?.(true);
    b.definirVassoura?.('pes');
    b.definirVassoura?.(null);
    expect(naMao()).toBe(0);
    b.definirGuardado?.(false);
    expect(naMao()).toBeGreaterThan(0);
    // refazer o boneco montada na vassoura: o item continua fora
    b.aplicarAparencia({ ...BRUXA, vassoura: true });
    b.definirNaMao(3, null);
    expect(b.vassoura?.()).toBe('pes');
    expect(naMao()).toBe(0);
    scene.dispose();
  });

  it('montada: as pernas para a frente, abertas dos dois lados do cabo; andando, balançam devagar (parada, quietas)', () => {
    definirMundoDaVassoura(true);
    const { scene, b } = montar({ ...BRUXA, vassoura: true });
    const pernaE = scene.getTransformNodeByName('personagem-junta-pernaE')!;
    const pernaD = scene.getTransformNodeByName('personagem-junta-pernaD')!;
    const vista = (passada: number) => ({ tempo: 0, passada, golpe: null, colocar: null, noAr: 0, comer: null });
    const quadros = (passada: number, n: number) => {
      let menor = Infinity;
      let maior = -Infinity;
      for (let i = 0; i < n; i++) {
        b.aplicarPose(emPe(), { dt: 1 / 30, olhar: 0, vista: vista(passada) });
        menor = Math.min(menor, pernaD.rotation.x);
        maior = Math.max(maior, pernaD.rotation.x);
      }
      return maior - menor;
    };
    // parada: as duas para a frente, quietas, e abertas (cada uma para o seu lado)
    quadros(0, 90);
    for (const p of [pernaE, pernaD]) expect(p.rotation.x).toBeCloseTo(VASSOURA.perna, 2);
    expect(pernaD.rotation.z).toBeCloseTo(VASSOURA.abre, 2);
    expect(pernaE.rotation.z).toBeCloseTo(-VASSOURA.abre, 2);
    // andando 3 s: balançam devagar (nada de pedalar)
    const balanco = quadros(1, 90);
    expect(balanco).toBeGreaterThan(0.04);
    expect(balanco).toBeLessThan(2.5 * VASSOURA.balanca.tanto);
    scene.dispose();
  });

  it('a pé, as pernas não abrem (o giro para o lado só existe montada)', () => {
    const { scene, b } = montar();
    b.aplicarPose(emPe());
    for (const n of ['pernaE', 'pernaD']) expect(scene.getTransformNodeByName(`personagem-junta-${n}`)!.rotation.z).toBe(0);
    scene.dispose();
  });

  it('na vassoura, o fundo do quadril senta no cabo e as mãos fecham no cabo, na dobra de cima', () => {
    definirMundoDaVassoura(true);
    const { scene, b } = montar({ ...BRUXA, vassoura: true });
    b.posicionar(0, 0, 0, 0);
    b.aplicarPose(emPe());
    const corpo = scene.getTransformNodeByName('personagem-junta-corpo')!;
    // (o corpo sobe até o fundo do quadril ficar no alto do cabo)
    expect(corpo.position.y).toBeGreaterThan(VASSOURA.assento - 0.3);
    expect(corpo.position.y).toBeLessThan(VASSOURA.assento);
    const prancha = scene.getTransformNodeByName('personagem-junta-prancha')!;
    const mundo = (n: TransformNode) => {
      for (let p: TransformNode | null = n; p; p = p.parent as TransformNode | null) p.computeWorldMatrix(true);
      n.computeWorldMatrix(true);
      return n.getAbsolutePosition().clone();
    };
    for (const [lado, junta] of [
      ['E', 'maoE'],
      ['D', 'maoD'],
    ] as const) {
      mundo(prancha);
      const alvo = Vector3.TransformCoordinates(new Vector3(...VASSOURA.guidao[lado]), prancha.getWorldMatrix());
      const mao = mundo(scene.getTransformNodeByName(`personagem-junta-${junta}`)!);
      // a mão no pegador (a folga do desenho: a mãozinha em volta dele)
      expect(Vector3.Distance(mao, alvo), lado).toBeLessThan(0.12);
    }
    // a pé, o corpo volta ao chão
    b.definirVassoura?.(null);
    b.aplicarPose(emPe());
    expect(corpo.position.y).toBeCloseTo(0, 6);
    scene.dispose();
  });

  it('as peças: o cabo debaixo do assento, as mãos no cabo, a palha atrás e tudo longe do chão (voando baixinho)', () => {
    const ps = pecasDaVassoura();
    expect(ps.every((p) => p.junta === 'prancha')).toBe(true);
    // o cabo passa debaixo de quem monta, no alto do assento
    const { dobra, maos, raio } = CABO_VASSOURA;
    expect(Math.abs(dobra[1] + raio - VASSOURA.assento)).toBeLessThan(0.01);
    // as mãos fecham no cabo (o punho por cima dele, um de cada lado: a mãozinha em volta)
    for (const lado of ['E', 'D'] as const) {
      const g = VASSOURA.guidao[lado];
      expect(Math.hypot(g[0] - maos[0], g[1] - maos[1], g[2] - maos[2]), lado).toBeLessThan(0.1);
    }
    // a palha cheia atrás (três voltas de varetas) e nada abaixo de um palmo do chão
    const varetas = varetasDaVassoura();
    expect(varetas.length).toBe(27);
    for (const v of varetas) expect(Math.max(v.a[2], v.c[2]), 'palha atrás').toBeLessThan(0);
    for (const v of varetas) expect(Math.min(v.a[1], v.c[1]) - v.raio, 'palha longe do chão').toBeGreaterThan(0.2);
    for (const p of ps) expect(p.pos[1], p.nome).toBeGreaterThan(0.2);
  });
});
