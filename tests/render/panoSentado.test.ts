import { afterAll, describe, expect, it } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Scene } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import '../../src/temas/todos';
import { obterTema } from '../../src/temas';
import { baileDoMundo, definirEstiloMundo, ESTILO_PADRAO } from '../../src/world/chunk';
import { limparPovoados } from '../../src/world/povoado';
import { criarBoneco } from '../../src/render/boneco';
import { normalizarAparencia, type Aparencia } from '../../src/personagem/aparencia';
import { PANO_DO_TRONCO, planoBoneco, rotacoesDaPose, temSaiaLarga, type Peca } from '../../src/personagem/boneco';
import { aplicarJuntas, type Juntas } from '../../src/personagem/gestos';
import { calcularPose, type Pose } from '../../src/personagem/poses';
import { JUNTAS_PASSEIO, PANO_SENTADO, amigoNoPasseio, criarPasseiosNaTela, semOsBracos } from '../../src/render/baile/passeios';
import { DURA_DESCER, DURA_SENTAR, JUNTAS_SENTADO } from '../../src/render/vila/passeio';
import { JUNTAS_SOFA } from '../../src/render/vila/casaNaCena';
import { JUNTAS_NA_RAMPA } from '../../src/render/vila/trilhoSkate';
import { BEIRADA_VAGAO } from '../../src/render/baile/trem';
import { CARROS_TREM } from '../../src/jogo/tremBaile';
import { BALANCO_BAILE, CARROSSEL_BAILE, PASSEIOS_BAILE, type PasseiosVista } from '../../src/jogo/passeiosBaile';
import { cabecas, corpos, medirSentado, posesSentado } from '../jogo/passageiroTrem';

/**
 * Spec 027, parte 3 (revisão de 8 dez, uma regra só para os três passeios da festa): sentada, a
 * barra larga do pano (o vestido de baile e o lençol do fantasminha) fica mais estreita, só no
 * desenho, até ficar por dentro das paredes do vagão, das cordas do balanço e da cabeça do
 * morceguinho (as cordas e o morceguinho se medem em `cordasBalanco` e `varaoCarrossel`). Volta
 * ao descer, o amigo vê igual e na Vila nada muda. A saia comum (que não passa de nada) não muda.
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

type V3 = [number, number, number];
const emPe = (): Pose => ({ tronco: 0, cabeca: 0, bracoDireito: 0, bracoEsquerdo: 0, pernaDireita: 0, pernaEsquerda: 0, tempo: 0 });
const parada = (tempo = 0) => calcularPose({ andando: false, correndo: false, noAr: false, minerando: false, colocando: false, tempo });
const base = normalizarAparencia({ modelo: 'andarilho' });
const doCatalogo = (rotulo: string): Aparencia => cabecas().find((c) => c.rotulo === rotulo)!.a;
/** O vestido de baile (a realeza no corpo feminino) e o lençol do fantasminha. */
const PRINCESA = doCatalogo('ferreiro feminino cabelo 0 fantasia realeza-flores');
const FANTASMINHA = doCatalogo('andarilho feminino cabelo 0 fantasia fantasminha-festa');
/** A saia comum da roupa (a do estilo 6, presa no tronco). */
const SAIA_COMUM: Aparencia = { ...base, roupaEstilo: 6 };
/** O pano que estreita: as peças da saia (do vestido de baile) e o pano comprido do tronco. */
const ehPano = (p: Peca) => p.junta === 'saia' || (PANO_DO_TRONCO.has(p.nome) && !p.subjunta);

describe('spec 027 (revisão de 8 dez): sentada nos passeios da festa, a barra larga do pano fica mais estreita', () => {
  it('as juntas dos três passeios estreitam o pano, também num gesto da roda; as da Vila, não', () => {
    expect(PANO_SENTADO).toBeGreaterThan(0);
    expect(PANO_SENTADO).toBeLessThan(1);
    for (const b of PASSEIOS_BAILE) {
      const j = JUNTAS_PASSEIO[b];
      expect(j.panoJusto, b).toBe(PANO_SENTADO);
      expect(semOsBracos(j).panoJusto, `${b} com gesto`).toBe(PANO_SENTADO);
      expect(rotacoesDaPose(aplicarJuntas(emPe(), j, 1), 0, false).pano, b).toBeCloseTo(PANO_SENTADO, 9);
      // (no meio do pulinho de sentar, no meio do caminho)
      expect(rotacoesDaPose(aplicarJuntas(emPe(), j, 0.5), 0, false).pano, b).toBeCloseTo((1 + PANO_SENTADO) / 2, 9);
    }
    // em pé, andando ou num brinquedo da Vila: a largura de sempre
    expect(rotacoesDaPose(parada(), 0, false).pano).toBe(1);
    const daVila: Juntas[] = [...Object.values(JUNTAS_SENTADO), JUNTAS_SOFA, JUNTAS_NA_RAMPA];
    for (const j of daVila) {
      expect(j.panoJusto).toBeUndefined();
      expect(rotacoesDaPose(aplicarJuntas(emPe(), j, 1), 0, false).pano).toBe(1);
    }
  });

  for (const b0 of [CARROSSEL_BAILE, BALANCO_BAILE])
    it(`${b0 === CARROSSEL_BAILE ? 'no carrossel' : 'no balanço'}: sentada estreita, ao descer volta, e o amigo vê igual (com e sem gesto)`, () => {
      const c = plano.passeios.carrossel;
      const m = { vista: null as PasseiosVista | null, tn: 50, t: 10, jogador: { x: c.x + c.beira + 1, y: c.y, z: c.z } };
      const p = criarPasseiosNaTela({ plano, voce: 'ana', vista: () => m.vista, tempoNucleo: () => m.tn, jogador: m.jogador });
      const andar = (s: number) => {
        for (let k = 0; k < Math.round(s / 0.05); k++) {
          m.t += 0.05;
          m.tn += 0.05;
          p.quadro(m.t);
        }
      };
      const largura = (q: Pose) => rotacoesDaPose(q, 0, false).pano;
      expect(largura(p.pose(parada()))).toBe(1);
      m.vista = { s: { ana: [b0, 1, m.tn, 0] } };
      andar(DURA_SENTAR + 1);
      expect(p.noLugar()).toBe(true);
      expect(largura(p.pose(parada()))).toBeCloseTo(PANO_SENTADO, 9);
      expect(largura(p.pose(parada(), true))).toBeCloseTo(PANO_SENTADO, 9);
      const a = amigoNoPasseio(plano, m.vista, 'ana', m.tn)!;
      expect(largura(aplicarJuntas(parada(), a.juntas, 1))).toBeCloseTo(PANO_SENTADO, 9);
      expect(largura(aplicarJuntas(parada(), a.juntasComGesto, 1))).toBeCloseTo(PANO_SENTADO, 9);
      // desceu: a largura de sempre (na tela dela e na do amigo, que não a vê mais sentada)
      m.vista = { s: {} };
      andar(DURA_DESCER + 0.5);
      expect(p.noLugar()).toBe(false);
      expect(largura(p.pose(parada()))).toBe(1);
      expect(amigoNoPasseio(plano, m.vista, 'ana', m.tn)).toBeNull();
    });

  for (const fundir of [false, true])
    it(`no desenho${fundir ? ' (as peças fundidas, como o amigo e os moradores)' : ''}: o vestido de baile e o lençol estreitam em x e z e voltam ao descer; a saia comum não muda`, () => {
      const engine = new NullEngine();
      const scene = new Scene(engine);
      new FreeCamera('c', new Vector3(0, 0, 0), scene);
      const sentada = aplicarJuntas(emPe(), JUNTAS_PASSEIO.trem, 1);
      const semPano = aplicarJuntas(emPe(), { ...JUNTAS_PASSEIO.trem, panoJusto: undefined }, 1);
      const escalaDaSaia = (prefixo: string) => scene.getTransformNodeByName(`${prefixo}-junta-saia`)!.scaling.clone();

      expect(temSaiaLarga(planoBoneco(PRINCESA))).toBe(true);
      const pr = criarBoneco(scene, PRINCESA, 'princesa', undefined, fundir, true);
      pr.aplicarPose(semPano);
      const larga = escalaDaSaia('princesa');
      pr.aplicarPose(sentada);
      const justa = escalaDaSaia('princesa');
      expect(justa.x).toBeCloseTo(larga.x * PANO_SENTADO, 9);
      expect(justa.z).toBeCloseTo(larga.z * PANO_SENTADO, 9);
      expect(justa.y).toBeCloseTo(larga.y, 9);
      pr.aplicarPose(emPe());
      expect(escalaDaSaia('princesa').x).toBeCloseTo(rotacoesDaPose(emPe(), 0, false).saiaEscala[0], 9);

      // (a saia comum da roupa vai no tronco: não estreita)
      expect(temSaiaLarga(planoBoneco(SAIA_COMUM))).toBe(false);
      const sc = criarBoneco(scene, SAIA_COMUM, 'comum', undefined, fundir, true);
      const daSaia = scene.meshes.filter((q) => q.name.startsWith('comum-') && /saia|tronco/.test(q.name));
      expect(daSaia.length).toBeGreaterThan(0);
      sc.aplicarPose(semPano);
      const comum = daSaia.map((q) => q.scaling.clone());
      sc.aplicarPose(sentada);
      daSaia.forEach((q, i) => expect(Vector3.Distance(q.scaling, comum[i]), q.name).toBeLessThan(1e-9));

      const fa = criarBoneco(scene, FANTASMINHA, 'fantasma', undefined, fundir, true);
      const lencol = scene.meshes.filter((q) => q.name.startsWith('fantasma-') && /lencol-sino|tronco-pano/.test(q.name));
      expect(lencol.length).toBeGreaterThan(0);
      // (as outras peças do tronco não estreitam)
      const tronco = scene.meshes.filter((q) => q.name.startsWith('fantasma-') && q.name.includes('tronco') && !lencol.includes(q));
      if (fundir) expect(tronco.length).toBeGreaterThan(0);
      fa.aplicarPose(semPano);
      const antes = lencol.map((q) => q.scaling.clone());
      const troncoAntes = tronco.map((q) => q.scaling.clone());
      fa.aplicarPose(sentada);
      lencol.forEach((q, i) => {
        expect(q.scaling.x).toBeCloseTo(antes[i].x * PANO_SENTADO, 9);
        expect(q.scaling.z).toBeCloseTo(antes[i].z * PANO_SENTADO, 9);
        expect(q.scaling.y).toBeCloseTo(antes[i].y, 9);
      });
      tronco.forEach((q, i) => expect(Vector3.Distance(q.scaling, troncoAntes[i]), q.name).toBeLessThan(1e-9));
      fa.aplicarPose(emPe());
      lencol.forEach((q, i) => expect(q.scaling.x).toBeCloseTo(antes[i].x, 9));
      engine.dispose();
    });

  it(
    'no trem, a barra do pano fica por dentro das paredes do vagão e longe da parede da frente, em cada modelo e corpo, parada e em cada gesto',
    () => {
      // (no espaço dos pés de quem senta: a parede por dentro, a beirada de cima e a parede da
      // frente do vagão, da fileira da frente; o pano não depende do cabelo nem do enfeite)
      const PAREDE = BEIRADA_VAGAO.lado - 0.04;
      const ALTO = BEIRADA_VAGAO.alto - CARROS_TREM.assento;
      const FRENTE = CARROS_TREM.comprimentoVagao / 2 - 0.1 + CARROS_TREM.lugares[0];
      const vistos = new Set<string>();
      const lista = [...cabecas(), ...corpos()].filter((c) => {
        const pl = planoBoneco(c.a);
        if (!pl.pecas.some(ehPano)) return false;
        const chave = `${pl.escala} ${pl.pecas.filter(ehPano).map((p) => `${p.nome}${p.tamanho.join()}${p.pos.join()}`).join(';')}`;
        if (vistos.has(chave)) return false;
        vistos.add(chave);
        return true;
      });
      expect(lista.some((c) => c.a.fantasia?.id === 'realeza-flores')).toBe(true);
      expect(lista.some((c) => c.a.fantasia?.id === 'fantasminha-festa')).toBe(true);
      const poses = posesSentado();
      let lado = { v: -Infinity, quem: '' };
      let frente = { v: -Infinity, quem: '' };
      for (const c of lista)
        for (const ps of poses) {
          const pts = medirSentado(c.a, ps.pose, ps.gesto, { so: ehPano, volta: 12 }).pontos as V3[];
          for (const [x, y, z] of pts) {
            if (y >= ALTO) continue;
            if (Math.abs(x) > lado.v) lado = { v: Math.abs(x), quem: `${c.rotulo} (${ps.nome})` };
            if (z > frente.v) frente = { v: z, quem: `${c.rotulo} (${ps.nome})` };
          }
        }
      console.log(`PANO no trem: ${lista.length} panos; de lado ${lado.v.toFixed(3)} (${lado.quem}); na frente ${frente.v.toFixed(3)} (${frente.quem})`);
      expect(lado.v, lado.quem).toBeLessThan(PAREDE);
      expect(frente.v, frente.quem).toBeLessThan(FRENTE);
    },
    600_000,
  );
});
