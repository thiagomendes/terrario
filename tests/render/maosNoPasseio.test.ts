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
import {
  BEIRADA_BALANCO,
  CORDAS_BALANCO,
  cordasDoBalanco,
  criarBrinquedosNaTela,
  GUIDAO_MORCEGO,
  alcaDoBalanco,
  VARAO_MORCEGO,
} from '../../src/render/baile/brinquedos';
import { BEIRADA_VAGAO, criarTremNaTela } from '../../src/render/baile/trem';
import {
  JUNTAS_PASSEIO,
  amigoNoPasseio,
  criarPasseiosNaTela,
  inclinaNoPasseio,
  inclinarBoneco,
  maosNoPasseio,
  semOsBracos,
} from '../../src/render/baile/passeios';
import { DURA_SENTAR } from '../../src/render/vila/passeio';
import {
  AMPLITUDE_BALANCO,
  LUGARES_BALANCO,
  NA_BEIRADA,
  PERIODO_BALANCO,
  SOBE_DESCE_MORCEGO,
  anguloDoBalanco,
  subidaDoMorcego,
} from '../../src/jogo/brinquedosBaile';
import { VOLTA_TREM, vagaoDoLugar } from '../../src/jogo/tremBaile';
import { BALANCO_BAILE, CARROSSEL_BAILE, lugarNoPasseio, type NoPasseio, type PasseioBaile, type PasseiosVista } from '../../src/jogo/passeiosBaile';

/**
 * Spec 027, parte 3 (acerto do dono): sentada nos passeios da festa, as mãos seguram de verdade,
 * como na vassoura: no carrossel, os pegadores do guidão dourado do morceguinho (com ele subindo e
 * descendo); no balanço, as duas cordas dela (indo e vindo, com ela inclinando junto); no trem, a
 * beirada do vagão (na reta e na curva). A distância é medida até o que está desenhado (o nó do
 * morceguinho, o do balanço e o do vagão, onde as malhas estão), com o boneco onde o núcleo põe
 * quem está sentado.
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
    b.raiz.rotation.x = 0;
    b.raiz.rotation.z = 0;
    inclinarBoneco(b.raiz, l.yaw, inclinaNoPasseio(s, t));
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
    it(`no balanço (${modelo}): cada mão na beirada da teia, do lado do quadril, e nenhuma corda na cabeça, nos três lugares, indo e vindo`, () => {
      const { scene, no, sentar } = montar(modelo);
      const cb = CORDAS_BALANCO;
      const bal = plano.passeios.balanco;
      const yA = -bal.corda;
      const rb = bal.raio * NA_BEIRADA;
      /** Do espaço do lugar `i` (os pés, olhando para fora) para o do pêndulo. */
      const doLugar = (i: number, p: readonly number[]): number[] => {
        const a = (i * Math.PI * 2) / LUGARES_BALANCO;
        return [rb * Math.sin(a) + p[0] * Math.cos(a) + p[2] * Math.sin(a), yA + p[1], rb * Math.cos(a) - p[0] * Math.sin(a) + p[2] * Math.cos(a)];
      };
      // (a pegada é o alto da alça do lado dela)
      const beirada = (i: number, s: number): [number[], number[]] => {
        const q = alcaDoBalanco(bal, s);
        return [doLugar(i, q[1]), doLugar(i, q[2])];
      };
      // (as duas pontas da alça ficam amarradas na beirada de corda grossa, no raio dela, por
      // cima dela)
      for (const s of [-1, 1]) {
        const q = alcaDoBalanco(bal, s);
        for (const p of [doLugar(0, q[0]), doLugar(0, q[3])]) {
          expect(Math.hypot(p[0], p[2])).toBeCloseTo(BEIRADA_BALANCO.raio * bal.raio, 6);
          expect(p[1] - yA - BEIRADA_BALANCO.y).toBeGreaterThan(0);
          expect(p[1] - yA - BEIRADA_BALANCO.y).toBeLessThan(BEIRADA_BALANCO.grossura);
        }
      }
      /** As três cordas, no espaço do pêndulo (da beirada ao aro, abrindo para fora subindo). */
      const todas = cordasDoBalanco(bal);
      const cordas = (j: number): [number[], number[]] => todas[j];
      const pendulo = no('baile-balanco-pendulo');
      const cabeca = [no(`crianca-${modelo}-junta-cabeca`), no(`crianca-${modelo}-junta-topete`)].flatMap(
        (n) => n.getChildMeshes(false) as Mesh[],
      );
      const angulos: number[] = [];
      let folgaCabeca = Infinity;
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < 8; k++) {
          const t = 30 + (k * PERIODO_BALANCO) / 8;
          angulos.push(anguloDoBalanco(t));
          const maos = sentar(lugar('balanco', i), t);
          for (const s of [-1, 1] as const) {
            // a mão na beirada do lado dela
            const [a, b] = beirada(i, s);
            const p = noNo(pendulo, maos[s < 0 ? 'E' : 'D']);
            expect(aoTrecho(p, a, b), `lugar ${i}, t ${t}, mão ${s}`).toBeLessThan(FOLGA);
          }
          // nenhuma das três cordas (a grossura conta) entra na caixa de uma malha da cabeça dela
          for (const m of cabeca) {
            if (!m.isEnabled() || !m.isVisible) continue;
            m.computeWorldMatrix(true);
            const bb = m.getBoundingInfo().boundingBox;
            const doNo = Matrix.Invert(m.getWorldMatrix());
            for (let j = 0; j < LUGARES_BALANCO; j++) {
              const [a, b] = cordas(j);
              for (let u = 0; u <= 1; u += 1 / 60) {
                const pm = Vector3.TransformCoordinates(
                  new Vector3(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u),
                  pendulo.getWorldMatrix(),
                );
                const q = Vector3.TransformCoordinates(pm, doNo);
                const fora = new Vector3(
                  Math.max(bb.minimum.x - q.x, 0, q.x - bb.maximum.x),
                  Math.max(bb.minimum.y - q.y, 0, q.y - bb.maximum.y),
                  Math.max(bb.minimum.z - q.z, 0, q.z - bb.maximum.z),
                );
                folgaCabeca = Math.min(folgaCabeca, fora.length() - cb.raio);
              }
            }
          }
        }
      expect(folgaCabeca, 'da corda até a cabeça').toBeGreaterThan(0.005);
      // (o balanço foi e veio de verdade nas medidas)
      expect(Math.max(...angulos) - Math.min(...angulos)).toBeGreaterThan(AMPLITUDE_BALANCO);
      console.log(`CORDAS ${modelo}: da corda até a cabeça, ${folgaCabeca.toFixed(3)}`);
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

  it('sentada num passeio da festa, o item da barra sai da mão (e volta ao descer); o amigo também', () => {
    const { scene, b, no } = montar('andarilho');
    const naMao = () => no('crianca-andarilho-pega').getChildMeshes(false).filter((m) => m.isEnabled()).length;
    b.definirNaMao(1, null);
    expect(naMao()).toBeGreaterThan(0);
    b.definirGuardado?.(true);
    expect(naMao()).toBe(0);
    // (trocar de item, aparecer de novo na tela ou soltar a mão ocupada não traz o item de volta)
    b.definirNaMao(2, null);
    b.definirVisivel(true);
    b.ocuparMao?.(false);
    expect(naMao()).toBe(0);
    b.definirGuardado?.(false);
    expect(naMao()).toBeGreaterThan(0);
    // o amigo sentado em qualquer passeio da festa: guardado também
    const tn = 50;
    const vista: PasseiosVista = { s: { a: [0, 1, tn, 0], c: [CARROSSEL_BAILE, 2, tn, 0], d: [BALANCO_BAILE, 0, tn, 0] } };
    for (const id of ['a', 'c', 'd']) expect(amigoNoPasseio(plano, vista, id, tn)?.guardar, id).toBe(true);
    scene.dispose();
  });

  it('no balanço, ela e o amigo inclinam junto com ele (na tela, depois do pulinho); nos outros passeios, não', () => {
    const m = { vista: null as PasseiosVista | null, tn: 31.1, t: 10, jogador: { x: 0, y: 0, z: 0 } };
    const p = criarPasseiosNaTela({ plano, voce: 'ana', vista: () => m.vista, tempoNucleo: () => m.tn, jogador: m.jogador });
    m.vista = { s: { ana: [BALANCO_BAILE, 0, m.tn, 0], caio: [BALANCO_BAILE, 1, m.tn, 0], bia: [CARROSSEL_BAILE, 2, m.tn, 0] } };
    p.quadro(m.t);
    expect(p.inclina()).toBe(0);
    for (let k = 0; k < Math.ceil(DURA_SENTAR / 0.05) + 2; k++) {
      m.t += 0.05;
      m.tn += 0.05;
      p.quadro(m.t);
    }
    expect(Math.abs(anguloDoBalanco(m.tn))).toBeGreaterThan(0.1);
    expect(p.inclina()).toBeCloseTo(anguloDoBalanco(m.tn), 6);
    expect(amigoNoPasseio(plano, m.vista, 'caio', m.tn)!.balanco).toBeCloseTo(anguloDoBalanco(m.tn), 6);
    expect(amigoNoPasseio(plano, m.vista, 'bia', m.tn)!.balanco).toBeUndefined();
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
