import { afterAll, describe, expect, it } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Scene } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import '../../src/temas/todos';
import { obterTema } from '../../src/temas';
import { baileDoMundo, definirEstiloMundo, ESTILO_PADRAO } from '../../src/world/chunk';
import { limparPovoados } from '../../src/world/povoado';
import { criarBoneco, pontoNoAlcance } from '../../src/render/boneco';
import { normalizarAparencia, type ModeloId } from '../../src/personagem/aparencia';
import { aplicarJuntas } from '../../src/personagem/gestos';
import type { Pose } from '../../src/personagem/poses';
import { criarBrinquedosNaTela, GUIDAO_MORCEGO, VARAO_MORCEGO } from '../../src/render/baile/brinquedos';
import { BEIRADA_VAGAO, criarTremNaTela } from '../../src/render/baile/trem';
import { JUNTAS_PASSEIO, amigoNoPasseio, criarPasseiosNaTela, maosNoPasseio, semOsBracos } from '../../src/render/baile/passeios';
import { DURA_SENTAR } from '../../src/render/vila/passeio';
import { PERIODO_BALANCO, SOBE_DESCE_MORCEGO, subidaDoMorcego } from '../../src/jogo/brinquedosBaile';
import { VOLTA_TREM, vagaoDoLugar } from '../../src/jogo/tremBaile';
import { CARROSSEL_BAILE, lugarNoPasseio, type NoPasseio, type PasseioBaile, type PasseiosVista } from '../../src/jogo/passeiosBaile';

/**
 * Spec 027, parte 3 (acerto do dono): sentada nos passeios da festa, as mãos seguram de verdade,
 * como na vassoura: no carrossel, os pegadores do guidão dourado do morceguinho (com ele subindo e
 * descendo); no balanço, por enquanto, no colo (indo e vindo; as cordas de hoje ficam fora do
 * alcance); no trem, a beirada do vagão (na reta e na curva). A distância é medida até o que está
 * desenhado (o nó do morceguinho e o do vagão, onde as malhas estão, e as pernas do boneco), com o
 * boneco onde o núcleo põe quem está sentado.
 */
if (typeof (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas === 'undefined') {
  const nada = (): unknown => new Proxy(() => {}, { get: (_a, k) => (k === 'then' ? undefined : nada()), apply: () => nada() });
  (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas = class {
    constructor(
      public width: number,
      public height: number,
    ) {}
    getContext() {
      return nada();
    }
  };
}

const BAILE = obterTema('noite-das-fantasias').mundo;
definirEstiloMundo(BAILE);
const plano = baileDoMundo(1337)!;
afterAll(() => {
  definirEstiloMundo(ESTILO_PADRAO);
  limparPovoados();
});

const emPe = (): Pose => ({ tronco: 0, cabeca: 0, bracoDireito: 0, bracoEsquerdo: 0, pernaDireita: 0, pernaEsquerda: 0, tempo: 0 });
/** Os três corpos: o padrão, o mais estreito e o mais largo (ombros e pernas diferentes). */
const MODELOS: ModeloId[] = ['andarilho', 'herbolaria', 'lanterneiro'];
/** A mão (o meio do punho) no que segura: a folga do desenho, como na vassoura. */
const FOLGA = 0.06;

function mundo(n: TransformNode): Vector3 {
  const cadeia: TransformNode[] = [];
  for (let p: TransformNode | null = n; p; p = p.parent as TransformNode | null) cadeia.unshift(p);
  for (const p of cadeia) p.computeWorldMatrix(true);
  return n.getAbsolutePosition().clone();
}
/** Um ponto do mundo no espaço de um nó desenhado. */
function noNo(n: TransformNode, p: Vector3): Vector3 {
  mundo(n);
  return Vector3.TransformCoordinates(p, Matrix.Invert(n.getWorldMatrix()));
}
/** Distância de `p` ao trecho de `a` a `b`. */
function aoTrecho(p: Vector3, a: readonly number[], b: readonly number[]): number {
  const va = new Vector3(a[0], a[1], a[2]);
  const ab = new Vector3(b[0], b[1], b[2]).subtract(va);
  const u = Math.max(0, Math.min(1, Vector3.Dot(p.subtract(va), ab) / ab.lengthSquared()));
  return Vector3.Distance(p, va.add(ab.scale(u)));
}

function montar(modelo: ModeloId) {
  const engine = new NullEngine();
  const scene = new Scene(engine);
  new FreeCamera('c', new Vector3(0, 0, 0), scene);
  const brinquedos = criarBrinquedosNaTela(scene, plano, { temMalha: () => true });
  const trem = criarTremNaTela(scene, plano, { temMalha: () => true });
  const b = criarBoneco(scene, normalizarAparencia({ modelo }), `crianca-${modelo}`, undefined, true, true);
  const no = (nome: string) => scene.getTransformNodeByName(nome)!;
  const mao = (lado: 'E' | 'D') => mundo(no(`crianca-${modelo}-junta-mao${lado}`));
  /** Senta o boneco no lugar `s` no instante `t` (o desenho no mesmo instante) e devolve as mãos. */
  const sentar = (s: NoPasseio, t: number, comMaos = true) => {
    brinquedos.quadro({ tNucleo: t, noite: 0 });
    trem.quadro({ t, tNucleo: t, partida: s.vez, noite: 0, aBordo: false });
    const l = lugarNoPasseio(plano, s, t)!;
    b.posicionar(l.x, l.y, l.z, l.yaw);
    b.definirMaos?.(comMaos ? maosNoPasseio(plano, s, t) : null);
    b.aplicarPose(aplicarJuntas(emPe(), JUNTAS_PASSEIO[s.b], 1));
    return { E: mao('E'), D: mao('D') };
  };
  return { scene, b, no, sentar, brinquedos, trem };
}

/** Sentada no lugar `i` (no trem, desde antes da partida `vez`). */
const lugar = (b: PasseioBaile, i: number, vez = 0): NoPasseio => ({ b, i, desde: vez - 1, vez });

describe('spec 027 (parte 3, acerto do dono): as mãos de quem vai sentado seguram de verdade', () => {
  for (const modelo of MODELOS)
    it(`no carrossel (${modelo}): as duas mãos nos pegadores do guidão, com o morceguinho subindo e descendo`, () => {
      const { scene, no, sentar } = montar(modelo);
      const g = GUIDAO_MORCEGO;
      const subidas: number[] = [];
      // dois morceguinhos vizinhos (sobem em tempos opostos), por um sobe e desce inteiro
      for (const i of [2, 3])
        for (let k = 0; k < 8; k++) {
          const t = 40 + (k * SOBE_DESCE_MORCEGO) / 8;
          subidas.push(subidaDoMorcego(i, t));
          const maos = sentar(lugar('carrossel', i), t);
          const morcego = no(`baile-carrossel-morcego${i}`);
          for (const s of [-1, 1] as const) {
            const p = noNo(morcego, maos[s < 0 ? 'E' : 'D']);
            // no pegador: na barra, do lado dele (entre o começo do pegador e a ponta)
            const d = aoTrecho(p, [s * g.pegador, g.y, g.z], [s * g.meia, g.y, g.z]);
            expect(d, `morcego ${i}, t ${t}, mão ${s}`).toBeLessThan(FOLGA);
          }
        }
      // (o morceguinho subiu e desceu de verdade nas medidas)
      expect(Math.max(...subidas) - Math.min(...subidas)).toBeGreaterThan(0.8);
      scene.dispose();
    });

  for (const modelo of MODELOS)
    it(`no balanço (${modelo}): por enquanto, cada mão no colo, em cima da coxa do seu lado, nos três lugares, indo e vindo`, () => {
      const { scene, no, sentar } = montar(modelo);
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < 8; k++) {
          const t = 30 + (k * PERIODO_BALANCO) / 8;
          const maos = sentar(lugar('balanco', i), t);
          for (const lado of ['E', 'D'] as const) {
            const perna = no(`crianca-${modelo}-junta-perna${lado}`);
            const quadril = mundo(perna);
            // a mão encosta na perna do lado dela (a caixa de cada malha da perna, no espaço dela)
            let perto = Infinity;
            for (const m of perna.getChildMeshes(false) as Mesh[]) {
              if (!m.isEnabled() || !m.isVisible) continue;
              m.computeWorldMatrix(true);
              const bb = m.getBoundingInfo().boundingBox;
              const q = Vector3.TransformCoordinates(maos[lado], Matrix.Invert(m.getWorldMatrix()));
              const fora = new Vector3(
                Math.max(bb.minimum.x - q.x, 0, q.x - bb.maximum.x),
                Math.max(bb.minimum.y - q.y, 0, q.y - bb.maximum.y),
                Math.max(bb.minimum.z - q.z, 0, q.z - bb.maximum.z),
              );
              perto = Math.min(perto, fora.length() * 1.15);
            }
            expect(perto, `lugar ${i}, t ${t}, mão ${lado}`).toBeLessThan(0.09);
            // (por cima da coxa, e não embaixo dela)
            expect(maos[lado].y - quadril.y, `lugar ${i}, t ${t}, mão ${lado}`).toBeGreaterThan(0);
          }
        }
      scene.dispose();
    });

  for (const modelo of MODELOS)
    it(`no trem (${modelo}): as mãos em cima da beirada do vagão, nos nove lugares, na reta e na curva`, () => {
      const { scene, no, sentar } = montar(modelo);
      const vez = 100;
      for (let i = 0; i < 9; i++)
        for (const f of [0.1, 0.3, 0.5, 0.7, 0.9]) {
          const t = vez + f * VOLTA_TREM;
          const maos = sentar(lugar('trem', i, vez), t);
          const vagao = no(`baile-trem-vagao${vagaoDoLugar(i)}`);
          for (const s of [-1, 1] as const) {
            const p = noNo(vagao, maos[s < 0 ? 'E' : 'D']);
            // o punho em cima da beirada do lado dele (o meio dela, no alto), sem entrar na parede
            expect(Math.abs(p.x - s * BEIRADA_VAGAO.lado), `lugar ${i}, ${f}, mão ${s}`).toBeLessThan(FOLGA);
            expect(p.y - BEIRADA_VAGAO.alto, `lugar ${i}, ${f}, mão ${s}`).toBeGreaterThan(0.02);
            expect(p.y - BEIRADA_VAGAO.alto, `lugar ${i}, ${f}, mão ${s}`).toBeLessThan(0.1);
          }
        }
      scene.dispose();
    });

  it('o varão do morceguinho passa na frente do rosto de quem monta (e não dentro dele)', () => {
    const { scene, b, no, sentar } = montar('andarilho');
    sentar(lugar('carrossel', 0), 12);
    const morcego = no('baile-carrossel-morcego0');
    const cabeca = no('crianca-andarilho-junta-cabeca');
    let frente = -Infinity;
    for (const m of cabeca.getChildMeshes(false) as Mesh[]) {
      if (!m.isEnabled() || !m.isVisible) continue;
      m.computeWorldMatrix(true);
      const v = m.getVerticesData(VertexBuffer.PositionKind) ?? [];
      for (let k = 0; k < v.length; k += 3) {
        const p = noNo(morcego, Vector3.TransformCoordinates(new Vector3(v[k], v[k + 1], v[k + 2]), m.getWorldMatrix()));
        if (Math.abs(p.x) < 0.05) frente = Math.max(frente, p.z);
      }
    }
    expect(frente).toBeGreaterThan(0.2);
    // (o varão tem 0,045 de raio)
    expect(VARAO_MORCEGO - 0.045 - frente).toBeGreaterThan(0.02);
    void b;
    scene.dispose();
  });

  it('com a vassoura na mão (depois da n9, sentada no carrossel e no trem): a mão segura do mesmo jeito e a vassoura vai junto dela', () => {
    const { scene, b, no, sentar } = montar('andarilho');
    b.definirVassoura?.('mao');
    const vassoura = no('crianca-andarilho-vassoura');
    const maoE = no('crianca-andarilho-junta-maoE');
    const g = GUIDAO_MORCEGO;
    for (let k = 0; k < 4; k++) {
      const t = 40 + (k * SOBE_DESCE_MORCEGO) / 4;
      const maos = sentar(lugar('carrossel', 2), t);
      const p = noNo(no('baile-carrossel-morcego2'), maos.E);
      expect(aoTrecho(p, [-g.pegador, g.y, g.z], [-g.meia, g.y, g.z]), `t ${t}`).toBeLessThan(FOLGA);
      expect(vassoura.parent).toBe(maoE);
      expect(vassoura.isEnabled()).toBe(true);
    }
    const vez = 100;
    const maos = sentar(lugar('trem', 4, vez), vez + 0.5 * VOLTA_TREM);
    const p = noNo(no(`baile-trem-vagao${vagaoDoLugar(4)}`), maos.E);
    expect(Math.abs(p.x + BEIRADA_VAGAO.lado)).toBeLessThan(FOLGA);
    expect(vassoura.parent).toBe(maoE);
    scene.dispose();
  });

  it('com o tchau da roda os braços são do gesto (a mão solta) e voltam a segurar depois', () => {
    const { scene, b, no, sentar } = montar('andarilho');
    const s = lugar('carrossel', 1);
    sentar(s, 20);
    const braco = no('crianca-andarilho-junta-bracoD');
    const segurando = braco.rotation.z;
    // o acenar: o braço direito lá em cima (o gesto), sem pegada
    b.definirMaos?.(null);
    b.aplicarPose(aplicarJuntas(aplicarJuntas(emPe(), semOsBracos(JUNTAS_PASSEIO.carrossel), 1), { bdZ: 2.6, bdX: 0 }, 1));
    expect(braco.rotation.z).toBeGreaterThan(2);
    expect(Math.abs(braco.rotation.z - segurando)).toBeGreaterThan(1.5);
    // acabou o gesto: segura de novo
    sentar(s, 20);
    expect(braco.rotation.z).toBeCloseTo(segurando, 5);
    scene.dispose();
  });

  it('na tela: a pegada vem depois do pulinho de sentar, some com um gesto, e o amigo também segura', () => {
    const m = { vista: null as PasseiosVista | null, tn: 50, t: 10, jogador: { x: 0, y: 0, z: 0 } };
    const p = criarPasseiosNaTela({ plano, voce: 'ana', vista: () => m.vista, tempoNucleo: () => m.tn, jogador: m.jogador });
    m.vista = { s: { ana: [CARROSSEL_BAILE, 4, m.tn, 0], caio: [CARROSSEL_BAILE, 5, m.tn, 0] } };
    p.quadro(m.t);
    expect(p.maos()).toBeNull();
    for (let k = 0; k < Math.ceil(DURA_SENTAR / 0.05) + 2; k++) {
      m.t += 0.05;
      m.tn += 0.05;
      p.quadro(m.t);
    }
    expect(p.maos()).toEqual(maosNoPasseio(plano, lugar('carrossel', 4), m.tn));
    expect(p.maos(true)).toBeNull();
    expect(amigoNoPasseio(plano, m.vista, 'caio', m.tn)!.maos).toEqual(maosNoPasseio(plano, lugar('carrossel', 5), m.tn));
  });

  it('o ponto no alcance do braço: o mais perto da ponta preferida; sem alcance, o mais perto possível', () => {
    const o = new Vector3(0, 0, 0);
    // uma corda em pé a 0,2 do ombro: a mão fecha embaixo (a ponta preferida) a 0,31
    const p = pontoNoAlcance(o, 0.31, new Vector3(0.2, 1, 0), new Vector3(0.2, -1, 0));
    expect(p.length()).toBeCloseTo(0.31, 6);
    expect(p.y).toBeLessThan(0);
    // longe demais: o ponto do trecho mais perto do ombro
    const q = pontoNoAlcance(o, 0.31, new Vector3(0.5, 1, 0), new Vector3(0.5, -1, 0));
    expect(q.x).toBeCloseTo(0.5, 6);
    expect(q.y).toBeCloseTo(0, 6);
    // perto demais: a ponta mais longe
    const r = pontoNoAlcance(o, 0.31, new Vector3(0, 0.05, 0.1), new Vector3(0, -0.05, 0.1));
    expect(r.length()).toBeCloseTo(Math.hypot(0.05, 0.1), 6);
  });
});
