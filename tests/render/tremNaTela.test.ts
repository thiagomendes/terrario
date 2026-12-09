import { afterAll, describe, expect, it, vi } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Scene } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import '../../src/temas/todos';
import { obterTema } from '../../src/temas';
import { ALTURA, TAM_X, TAM_Z, baileDoMundo, definirEstiloMundo, ESTILO_PADRAO, gerarChunk, indice } from '../../src/world/chunk';
import { limparPovoados } from '../../src/world/povoado';
import { Bloco, obterBloco } from '../../src/world/blocks';
import { JANELAS, JR, JY, MOLDURA_JANELA, bocaDaChamine, criarTremNaTela } from '../../src/render/baile/trem';
import { Ray } from '@babylonjs/core/Culling/ray';
import { efeitosPremium } from '../../src/render/premiumMundo';
import {
  CARROS_TREM,
  CERCA_TREM,
  ESPERA_TREM,
  TUNEL_TREM,
  VOLTA_TREM,
  bichoForaDoLaco,
  carroDoTrem,
  comprimentoDoTrilho,
  lugarNoTrem,
  pontoDoTrilho,
  noLaco,
  tremAndando,
  tunelDoTrem,
  seguraCameraNaCerca,
} from '../../src/jogo/tremBaile';
import { amigoNoPasseio, criarPasseiosNaTela } from '../../src/render/baile/passeios';
import { BEIRADA_VAGAO, COSTELA_TUNEL, ESCALA_DA_SAIDA, cascaDoTunelNoPonto, fantasminhaDaSaida } from '../../src/render/baile/trem';
import { naJanelaDoTunel } from '../../src/jogo/tremBaile';
import { CAIXA_DA_MAO, MARGEM_DA_MAO, carinhaNaTela } from '../../src/ui/alma/dicaToque';
import {
  ALTURA_PIVO,
  ALTURA_PIVO_TOQUE,
  ZOOM_PADRAO,
  ZOOM_TOQUE_DEITADO,
  ZOOM_TOQUE_EM_PE,
  criarCameraOrbita,
  degrauOpacidade,
  direcaoOlhar,
  opacidadeBoneco,
  opacidadePitch,
} from '../../src/player/camera';
import { ALTURA_OLHOS } from '../../src/player/fisica';

/**
 * Spec 027, parte 3 (T34) na tela: o Trem das Risadas desenhado. Os carros ficam onde a conta do
 * relógio do núcleo diz (a mesma do lugar de quem vai sentado), parados na estação sem partida; a
 * fumacinha só sai andando, fora do túnel e sem a câmera a bordo; os fantasminhas acenam mais
 * depressa com o trem no túnel; nada é criado depois do começo. E o bichinho premium que segue a
 * criança nunca entra no laço: espera do lado de fora.
 */
// (o Node não tem tela de desenho: as texturas desenhadas com pincel, como o halo das lanterninhas
// e os brilhos do bichinho, ganham uma de mentira que aceita tudo e não desenha nada)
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
const SEMENTE = 1337;
definirEstiloMundo(BAILE);
const plano = baileDoMundo(SEMENTE)!;
const p = plano.passeios.trem;
/** Os blocos do mundo gerado (o morro do túnel), pedaço por pedaço. */
const pedacos = new Map<string, Uint8Array>();
function blocoCheio(x: number, y: number, z: number): boolean {
  const [bx, by, bz] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  if (by < 0 || by >= ALTURA) return false;
  const [cx, cz] = [Math.floor(bx / TAM_X), Math.floor(bz / TAM_Z)];
  const k = `${cx},${cz}`;
  let c = pedacos.get(k);
  if (!c) pedacos.set(k, (c = gerarChunk(cx, cz, SEMENTE)));
  const id = c[indice(bx - cx * TAM_X, by, bz - cz * TAM_Z)];
  return id !== Bloco.AR && !obterBloco(id)?.liquido;
}
afterAll(() => {
  definirEstiloMundo(ESTILO_PADRAO);
  limparPovoados();
});

function cena() {
  const engine = new NullEngine();
  const scene = new Scene(engine);
  new FreeCamera('c', new Vector3(0, 0, 0), scene);
  return { engine, scene };
}

describe('spec 027 (T34): o Trem das Risadas na tela', () => {
  it('só aparece com o chão do laço inteiro desenhado', () => {
    const { scene } = cena();
    let tudo = false;
    const trem = criarTremNaTela(scene, plano, { temMalha: () => tudo });
    trem.quadro({ t: 0, tNucleo: 10, partida: undefined, noite: 0, aBordo: false });
    expect(trem.estado().visivel).toBe(false);
    tudo = true;
    trem.quadro({ t: 0.1, tNucleo: 10, partida: undefined, noite: 0, aBordo: false });
    expect(trem.estado().visivel).toBe(true);
    trem.descartar();
    scene.dispose();
  });

  it('os carros vão onde a conta do núcleo diz, e o passageiro fica dentro do vagão dele', () => {
    const { scene } = cena();
    const trem = criarTremNaTela(scene, plano, { temMalha: () => true });
    // sem partida: o trem inteiro parado na estação
    trem.quadro({ t: 0, tNucleo: 50, partida: undefined, noite: 0, aBordo: false });
    const parado = trem.estado().carros;
    expect(parado).toHaveLength(4);
    parado.forEach((c, i) => {
      const l = carroDoTrem(p, i, 0, -Infinity);
      expect(c.x).toBeCloseTo(l.x, 6);
      expect(c.z).toBeCloseTo(l.z, 6);
    });
    // andando: a cada instante da volta, os carros e os lugares da conta
    const vez = 100;
    for (let tn = vez; tn < vez + ESPERA_TREM + VOLTA_TREM + 2; tn += 0.37) {
      trem.quadro({ t: tn, tNucleo: tn, partida: vez, noite: 0, aBordo: false });
      const carros = trem.estado().carros;
      carros.forEach((c, i) => {
        const l = carroDoTrem(p, i, tn, vez);
        expect(Math.hypot(c.x - l.x, c.z - l.z)).toBeLessThan(1e-6);
        expect(c.yaw).toBeCloseTo(l.yaw, 6);
      });
      // cada passageiro dentro do corpo do vagão dele (meio vagão para a frente e para trás, e
      // entre as paredes), na conta do vagão desenhado
      for (let i = 0; i < 9; i++) {
        const s = lugarNoTrem(p, i, tn, vez);
        const c = carros[1 + Math.floor(i / 3)];
        const dx = s.x - c.x;
        const dz = s.z - c.z;
        const frente = dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw);
        const lado = dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw);
        expect(Math.abs(frente)).toBeLessThan(1.6);
        expect(Math.abs(lado)).toBeLessThan(0.3);
      }
    }
    trem.descartar();
    scene.dispose();
  });

  it('a fumacinha só sai andando, fora do túnel e sem a câmera a bordo', () => {
    const { scene } = cena();
    const trem = criarTremNaTela(scene, plano, { temMalha: () => true });
    trem.quadro({ t: 1, tNucleo: 50, partida: undefined, noite: 0, aBordo: false });
    expect(trem.estado().fumaca).toBe(0);
    const vez = 100;
    let foraDoTunel = 0;
    let noTunel = 0;
    let fortes = 0;
    for (let tn = vez + ESPERA_TREM + 0.5; tn < vez + ESPERA_TREM + VOLTA_TREM - 0.5; tn += 0.2) {
      if (!tremAndando(tn, vez)) continue;
      trem.quadro({ t: tn, tNucleo: tn, partida: vez, noite: 0, aBordo: false });
      const e = trem.estado();
      if (e.noTunel) {
        noTunel++;
        expect(e.fumaca).toBe(0);
      } else {
        foraDoTunel++;
        expect(e.fumaca).toBeGreaterThan(0);
      }
      if (e.acenoForte) fortes++;
      trem.quadro({ t: tn + 0.01, tNucleo: tn + 0.01, partida: vez, noite: 0, aBordo: true });
      expect(trem.estado().fumaca).toBe(0);
    }
    // (a volta passa pelo túnel, e os fantasminhas acenam mais depressa nessa hora)
    expect(noTunel).toBeGreaterThan(3);
    expect(foraDoTunel).toBeGreaterThan(20);
    expect(fortes).toBeGreaterThan(3);
    trem.descartar();
    scene.dispose();
  });

  it('a fumacinha nasce na boca da chaminé e fica para trás do trem andando, em cima da locomotiva', () => {
    const { scene } = cena();
    const trem = criarTremNaTela(scene, plano, { temMalha: () => true });
    const vez = 100;
    const corpo = scene.getMeshByName('baile-trem-locomotiva-corpo')!;
    expect(corpo).toBeTruthy();
    let conferidos = 0;
    for (let tn = vez + 0.6; tn < vez + VOLTA_TREM - 0.6; tn += 0.37) {
      trem.quadro({ t: tn * 1.7, tNucleo: tn, partida: vez, noite: 0, aBordo: false });
      const e = trem.estado();
      // a boca da chaminé onde o desenho a põe: o alto do cano, nos vértices da locomotiva no mundo
      corpo.computeWorldMatrix(true);
      const pos = corpo.getVerticesData('position')!;
      const m = corpo.getWorldMatrix();
      const mundo: Vector3[] = [];
      for (let k = 0; k < pos.length; k += 3) mundo.push(Vector3.TransformCoordinates(new Vector3(pos[k], pos[k + 1], pos[k + 2]), m));
      const topo = Math.max(...mundo.map((v) => v.y));
      const boca = mundo.filter((v) => v.y > topo - 0.01);
      const bx = boca.reduce((a, v) => a + v.x, 0) / boca.length;
      const bz = boca.reduce((a, v) => a + v.z, 0) / boca.length;
      expect(Math.hypot(bx - bocaDaChamine(p, tn, vez)[0], bz - bocaDaChamine(p, tn, vez)[2])).toBeLessThan(0.05);
      expect(Math.abs(topo - bocaDaChamine(p, tn, vez)[1])).toBeLessThan(0.05);
      if (e.noTunel || !e.puxoes.length) continue;
      // a frente do trem (para onde ele anda): da locomotiva um tico antes até a de agora
      const a = carroDoTrem(p, 0, tn - 0.05, vez);
      const l = carroDoTrem(p, 0, tn, vez);
      const d = Math.hypot(l.x - a.x, l.z - a.z);
      const fx = (l.x - a.x) / d;
      const fz = (l.z - a.z) / d;
      const ordem = [...e.puxoes].sort((u, v) => u.idade - v.idade);
      // o mais novo nasce a até meio bloco da boca, por cima dela
      const novo = ordem[0];
      expect(Math.hypot(novo.x - bx, novo.y - topo, novo.z - bz)).toBeLessThan(0.5);
      expect(novo.y).toBeGreaterThan(topo);
      for (const q of ordem) {
        const frente = (q.x - bx) * fx + (q.z - bz) * fz;
        // nunca na frente da boca; para trás, nunca além do fim da locomotiva (os vagões)
        expect(frente).toBeLessThan(0.15);
        expect(frente).toBeGreaterThan(-(CARROS_TREM.comprimentoLocomotiva / 2 + 0.56));
      }
      // e quanto mais velho, mais para trás em relação ao trem (o ar que ele arrasta; saindo e
      // chegando, o trem vai devagar)
      const velho = ordem[ordem.length - 1];
      const v = d / 0.05;
      if (velho.idade > 0.6 && v > 1.5) expect((velho.x - bx) * fx + (velho.z - bz) * fz).toBeLessThan(-0.25 * velho.idade * v);
      conferidos++;
    }
    expect(conferidos).toBeGreaterThan(30);
    trem.descartar();
    scene.dispose();
  });

  it('nada é criado depois do começo: as malhas são as mesmas a volta inteira, de dia e de noite', () => {
    const { scene } = cena();
    const trem = criarTremNaTela(scene, plano, { temMalha: () => true });
    trem.quadro({ t: 0, tNucleo: 0, partida: undefined, noite: 0, aBordo: false });
    const malhas = scene.meshes.length;
    const materiais = scene.materials.length;
    for (let tn = 0; tn < VOLTA_TREM + 10; tn += 0.5)
      trem.quadro({ t: tn, tNucleo: tn, partida: 1, noite: (tn / 10) % 1, aBordo: tn > 20 });
    expect(scene.meshes.length).toBe(malhas);
    expect(scene.materials.length).toBe(materiais);
    // (um número contido de malhas: o laço, o túnel e a estação juntos em poucas)
    expect(trem.estado().malhas).toBeLessThan(80);
    trem.descartar();
    scene.dispose();
  });

  it('portão visual: as janelinhas do túnel ficam abertas (sem tábua na frente) e os fantasminhas delas passam pelo vão sem atravessar a parede', () => {
    const { scene } = cena();
    const trem = criarTremNaTela(scene, plano, { temMalha: () => true });
    trem.quadro({ t: 0, tNucleo: 0, partida: undefined, noite: 0, aBordo: false });
    const t = tunelDoTrem(p);
    const xm0 = (t.x0 + t.x1) / 2;
    const parede = scene.meshes.filter((m) => m.name.startsWith('baile-trem-laco-corpo'));
    expect(parede.length).toBeGreaterThan(0);
    for (const m of parede) m.computeWorldMatrix(true);
    // um raio de lado a lado da parede em cada ponto do vão (uma grade dentro do círculo da janela,
    // longe da moldura): nenhuma malha do túnel no caminho
    let raios = 0;
    for (const lado of [-1, 1])
      for (const j of JANELAS)
        for (let gx = -JR; gx <= JR; gx += 0.04)
          for (let gy = -JR; gy <= JR; gy += 0.04) {
            if (Math.hypot(gx, gy) > JR - 0.03) continue;
            const z = t.z + lado * TUNEL_TREM.raio;
            const raio = new Ray(new Vector3(xm0 + j + gx, t.y + JY + gy, z + 0.3), new Vector3(0, 0, -1), 0.6);
            for (const m of parede) expect(m.intersects(raio, false).hit, `janela ${lado} ${j}: ${gx.toFixed(2)} ${gy.toFixed(2)}`).toBe(false);
            raios++;
          }
    expect(raios).toBeGreaterThan(400);
    // (M9: e a borda, vista de dentro do túnel, sem escadinha: em volta do círculo, de um tico para
    // fora dele até onde as tiras chegam, a linha reta para a parede bate logo na face de dentro,
    // e não entra num degrau das tiras)
    const degraus: string[] = [];
    for (const lado of [-1, 1])
      for (const j of JANELAS)
        for (let r = JR + 0.012; r <= JR + 0.07; r += 0.01)
          for (let s = 0; s < 72; s++) {
            const a = (s / 72) * 2 * Math.PI;
            const zFace = t.z + lado * (TUNEL_TREM.raio - TUNEL_TREM.espessura / 2);
            const raio = new Ray(new Vector3(xm0 + j + r * Math.cos(a), t.y + JY + r * Math.sin(a), zFace - lado * 0.3), new Vector3(0, 0, lado), 0.3 + 0.004);
            if (!parede.some((m) => m.intersects(raio, false).hit) && degraus.length < 6) degraus.push(`${lado} ${j}: r ${r.toFixed(3)} a ${a.toFixed(2)}`);
          }
    expect(degraus).toEqual([]);
    // os fantasminhas das janelinhas (na parede do miolo, -z, de frente para o gramado),
    // flutuando, acenando e respondendo o tchau: o que passa para dentro da face de fora da parede
    // fica no vão da janela
    const zFace = t.z - TUNEL_TREM.raio - TUNEL_TREM.espessura / 2;
    for (const [i, j] of [
      [0, JANELAS[1]],
      [1, JANELAS[0]],
    ]) {
      const fantasma = scene.meshes.filter((m) => m.name.startsWith(`trem-fantasminha${i}`) || m.name.startsWith(`baile-trem-fantasminha${i}-`));
      expect(fantasma.length).toBeGreaterThan(2);
      let atras = 0;
      let piorRaio = 0;
      let atravessa = 0;
      let piorDeFrente = 0;
      for (let k = 0; k < 40; k++) {
        const tt = 3 + k * 0.17;
        if (k === 20) trem.responder(xm0 + j, t.z - TUNEL_TREM.raio - 0.5, tt);
        trem.quadro({ t: tt, tNucleo: 50 + tt, partida: 50, noite: 0, aBordo: true });
        for (const m of fantasma) {
          m.computeWorldMatrix(true);
          const pos = m.getVerticesData('position');
          if (!pos) continue;
          const w = m.getWorldMatrix();
          for (let v = 0; v < pos.length; v += 3) {
            const q = Vector3.TransformCoordinates(new Vector3(pos[v], pos[v + 1], pos[v + 2]), w);
            // (portão visual da parte 3, 3ª rodada: e nada dele atravessa a moldura creme, o anel em
            // volta da janela: do lado de fora, o pé passava por cima dela e ela por cima da orelha)
            const noAnel = Math.hypot(Math.hypot(q.x - (xm0 + j), q.y - (t.y + JY)) - MOLDURA_JANELA.raio, q.z - (t.z - TUNEL_TREM.raio - MOLDURA_JANELA.fora));
            if (noAnel < MOLDURA_JANELA.tubo + 0.005) atravessa++;
            // (e, de frente, ele cabe no vão da moldura: o pé e a orelha não passam por cima dela)
            piorDeFrente = Math.max(piorDeFrente, Math.hypot(q.x - (xm0 + j), q.y - (t.y + JY)));
            if (q.z < zFace) continue;
            atras++;
            piorRaio = Math.max(piorRaio, Math.hypot(q.x - (xm0 + j), q.y - (t.y + JY)));
          }
        }
      }
      console.log(`JANELA ${i}: ${atras} pontos do fantasminha passam da face da parede; o mais longe do meio da janela a ${piorRaio.toFixed(3)} (raio ${JR}); ${atravessa} dentro da moldura; de frente, até ${piorDeFrente.toFixed(3)} do meio`);
      expect(atras).toBeGreaterThan(0);
      expect(piorRaio).toBeLessThan(JR - 0.01);
      expect(atravessa).toBe(0);
      expect(piorDeFrente).toBeLessThan(MOLDURA_JANELA.raio - MOLDURA_JANELA.tubo - 0.01);
    }
    trem.descartar();
    scene.dispose();
  });

  it('o amigo sentado no trem guarda o tesouro e dobra as asas (a mesma regra da criança)', () => {
    const a = amigoNoPasseio(plano, { tr: 100, s: { amiga: [0, 4, 90, 100] } }, 'amiga', 105);
    expect(a).not.toBeNull();
    expect(a!.guardar).toBe(true);
  });

  it('portão visual (n10): o fantasminha da saída do túnel fica na beirada da boca de saída, de frente para o trem que vem, e acena de volta o tchau', () => {
    const { scene } = cena();
    const trem = criarTremNaTela(scene, plano, { temMalha: () => true });
    trem.quadro({ t: 0, tNucleo: 10, partida: undefined, noite: 0, aBordo: false });
    // (a mãozinha toca na barra do lençol dele, embaixo da carinha, e a câmera vira para ele)
    const g = trem.fantasminhaDaSaida()!;
    const s = fantasminhaDaSaida(p);
    const t = tunelDoTrem(p);
    // (a barra fica 0,17 do desenho na frente do meio dele; com a escala da saída, 0,26)
    expect(Math.hypot(g[0] - s[0], g[2] - s[2])).toBeLessThan(0.2 * ESCALA_DA_SAIDA);
    expect(s[1] - g[1]).toBeGreaterThan(0.1);
    expect(s[0]).toBeLessThan(t.x0);
    // a carinha para dentro do túnel, de onde o trem vem (+x)
    const { carinha, olha } = trem.estado().saida!;
    expect(olha[0]).toBeGreaterThan(0.7);
    expect(carinha[0][0]).toBeGreaterThan(s[0]);
    // o tchau de quem passa no trem: o fantasminha da saída acena de volta (e o mais perto)
    for (const x of [p.tunel.x0 - 2, (p.tunel.x0 + p.tunel.x1) / 2, p.tunel.x1 + 2]) {
      trem.responder(x, p.trilho.cz + p.trilho.raio, 1);
      trem.quadro({ t: 1.1, tNucleo: 10, partida: undefined, noite: 0, aBordo: false });
      expect(trem.estado().respondendo).toContain(3);
    }
    trem.descartar();
    scene.dispose();
  });

  /**
   * Portão visual da parte 3 (a n10, G2): antes, na passagem a câmera virava de lado para o
   * fantasminha da janelinha; no túnel estreito ela ficava a um palmo da criança, que ficava
   * transparente (um véu na lente), e o teto da locomotiva tapava o fantasminha. A medida, quadro a
   * quadro da passagem, como no jogo (a órbita de verdade, com a casca do túnel pelo ponto e a
   * cerquinha; o pivô do celular e o do computador; a 30 quadros por segundo e a 2):
   * - a criança nunca transparente (a distância e o olhar), e a câmera sempre no vão do túnel;
   * - ela inteira na tela (do ombro, por cima da beirada do vagão, ao alto do chapéu de bruxa),
   *   fora dos botões, do controle e da barra;
   * - o fantasminha inteiro na tela, fora dos botões, nada entre a lente e ele (a criança, a
   *   locomotiva, os vagões, as paredes) e o rosto dele para a lente, por um bom tempo da passagem.
   * - (portão visual da parte 3, n10: o fantasminha passou da janelinha de dentro para a saída do
   *   túnel, de frente para o trem) a carinha dele (os quatro cantos) à vista e grande o bastante,
   *   a mãozinha da dica nunca em cima dela, e o bracinho do aceno à vista, também no tchau.
   */
  it('portão visual (n10): na passagem do túnel a câmera fica atrás da criança, pela linha do trilho e de cima: ela inteira e nunca transparente, e a carinha do fantasminha da saída à vista; arrastando o dedo, é da criança', () => {
    const { scene } = cena();
    const trem = criarTremNaTela(scene, plano, { temMalha: () => true });
    trem.quadro({ t: 0, tNucleo: 10, partida: undefined, noite: 0, aBordo: false });
    // (o que tapa: as paredes do túnel e da cerca, a locomotiva e os vagões)
    const tapam = scene.meshes.filter((m) => /^baile-trem-(laco-corpo|locomotiva-corpo|caldeira|vagao\d+-corpo)/.test(m.name));
    expect(tapam.length).toBeGreaterThan(5);
    const t = tunelDoTrem(p);
    const FOV = (70 * Math.PI) / 180;
    /** A carinha chega a pelo menos uns 20 x 20 px na passagem, em toda tela (px²). */
    const CARINHA_GRANDE = 400;
    console.log(`TÚNEL de x ${t.x0} a ${t.x1}, z ${t.z}; o fantasminha da saída em ${fantasminhaDaSaida(p).map((v) => v.toFixed(2)).join(', ')}`);
    // (as luzinhas do laço perto do túnel: as das bocas e as lanterninhas de dentro, pelos cantos)
    const luzes: Vector3[] = [];
    for (const m of scene.meshes.filter((m) => m.name === 'baile-trem-laco-luz')) {
      const w = m.computeWorldMatrix(true);
      const pos = m.getVerticesData('position') ?? [];
      for (let i = 0; i < pos.length; i += 3) {
        const q = Vector3.TransformCoordinates(new Vector3(pos[i], pos[i + 1], pos[i + 2]), w);
        if (q.x > t.x0 - 1.5 && q.x < t.x1 + 1.5 && Math.abs(q.z - t.z) < 3) luzes.push(q);
      }
    }
    expect(luzes.length).toBeGreaterThan(20);
    // os botões, o controle, a barra, o mapinha e a bússola de cada tela, em frações dela (as fotos
    // do portão), com folga
    type Caixa = [number, number, number, number];
    const TELAS: Record<string, { asp: number; px: [number, number]; zoom: number; alto: number; tapa: Caixa[] }> = {
      empe: {
        asp: 390 / 844,
        px: [390, 844],
        zoom: ZOOM_TOQUE_EM_PE,
        alto: ALTURA_PIVO_TOQUE,
        tapa: [
          [0.03, 0.68, 0.39, 0.86],
          [0.57, 0.76, 0.98, 0.87],
          [0, 0.91, 1, 1],
          [0, 0, 0.42, 0.075],
          [0.66, 0.04, 1, 0.33],
        ],
      },
      deitado: {
        asp: 844 / 390,
        px: [844, 390],
        zoom: ZOOM_TOQUE_DEITADO,
        alto: ALTURA_PIVO_TOQUE,
        tapa: [
          [0, 0.67, 0.16, 1],
          [0.17, 0.78, 0.83, 1],
          [0.83, 0.81, 1, 1],
          [0, 0, 0.21, 0.54],
          [0.31, 0, 0.69, 0.11],
        ],
      },
      pc: {
        asp: 1280 / 720,
        px: [1280, 720],
        zoom: ZOOM_PADRAO,
        alto: ALTURA_PIVO,
        tapa: [
          [0.28, 0.87, 0.72, 1],
          [0, 0, 0.14, 0.09],
          [0.32, 0, 0.68, 0.06],
          [0.85, 0.05, 1, 0.48],
        ],
      },
    };
    const dif = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
    type P = [number, number, number];
    const volta = (tela: keyof typeof TELAS, fps: number, assento: number, mexe: (t: number) => number, tchau = false) => {
      const T = TELAS[tela];
      const orbita = criarCameraOrbita(T.zoom, T.alto);
      const cam = { yaw: 0, pitch: 0.3, mexeu: -100 };
      const m = { tn: 98, t: 10, jogador: { x: p.saida[0], y: p.saida[1], z: p.saida[2] } };
      const ps = criarPasseiosNaTela({
        plano,
        voce: 'ana',
        vista: () => ({ tr: 100, s: { ana: [0, assento, 98, 100] } }),
        tempoNucleo: () => m.tn,
        jogador: m.jogador,
        camera: {
          yaw: () => cam.yaw,
          pitch: () => cam.pitch,
          apontar: (y, q) => {
            cam.yaw = y;
            cam.pitch = q;
          },
          mexeuEm: () => cam.mexeu,
          zoom: () => orbita.zoom(),
          definirZoom: (d) => void orbita.definirZoom(d),
          alturaPivo: () => orbita.alturaPivo(),
          baixarVista: (k) => orbita.baixarVista(k),
          deitada: () => T.px[0] > T.px[1],
        },
      });
      // (as células: o chão e, a bordo, a cerquinha do laço; a casca do túnel, pelo ponto)
      const bloqueia = (x: number, y: number, z: number) => y < t.y || seguraCameraNaCerca(p, x, y, z);
      const bloqueiaPonto = (x: number, y: number, z: number) => cascaDoTunelNoPonto(p, x, y, z);
      const resumo = {
        quadros: 0,
        transparente: 0,
        foraDoVao: 0,
        /** A menor folga da lente até a face de dentro das costelas do teto (dentro do túnel). */
        costela: Infinity,
        elaFora: 0,
        elaTapada: 0,
        fantasma: 0,
        fantasmaNaTela: 0,
        fantasmaSolto: 0,
        fantasmaLivre: 0,
        fantasmaDeFrente: 0,
        mao: 0,
        /** A área da carinha na tela (px²), em cada quadro com ele à vista. */
        carinhas: [] as number[],
        /** Os quadros em que a mãozinha da dica aparece: ele à vista, ela cabe e a carinha grande. */
        grande: 0,
        /** A maior largura da carinha na tela (px) com ele à vista. */
        largura: 0,
        maoNaCarinha: 0,
        braco: 0,
        menorDist: Infinity,
        lente: Infinity,
        lenteEm: '',
        exemplos: [] as string[],
      };
      let entrou: number | null = null;
      let saiu = -1;
      for (; m.tn < 100 + VOLTA_TREM; m.tn += 1 / fps, m.t += 1 / fps) {
        cam.mexeu = mexe(m.t);
        const antes = cam.yaw;
        ps.quadro(m.t);
        const l = ps.lugar();
        if (!l || !ps.noLugar()) continue;
        const r = orbita.quadro({ dt: 1 / fps, olhos: { x: l.x, y: l.y + ALTURA_OLHOS, z: l.z }, yaw: cam.yaw, pitch: cam.pitch, bloqueia, bloqueiaPonto });
        const na = naJanelaDoTunel(p, l.x, l.z);
        if (na && entrou === null) entrou = dif(antes, l.yaw);
        // (a lente: nenhuma luzinha do túnel e das bocas, nem lanterninha, a um palmo dela na tela,
        // da entrada até a câmera voltar; o pior quadro fica no resumo)
        if (entrou !== null) {
          const o = r.posicao;
          const f = direcaoOlhar(cam.yaw, cam.pitch);
          const th = Math.tan(FOV / 2);
          for (const q of luzes) {
            const v = [q.x - o.x, q.y - o.y, q.z - o.z];
            const zf = v[0] * f.x + v[1] * f.y + v[2] * f.z;
            const dd = Math.hypot(v[0], v[1], v[2]);
            // (na tela: na frente e dentro do canto mais aberto dela)
            if (zf <= 0 || Math.sqrt(dd * dd - zf * zf) / zf > th * Math.hypot(1, T.asp)) continue;
            if (dd < resumo.lente) [resumo.lente, resumo.lenteEm] = [dd, `em ${q.x.toFixed(2)}, ${q.y.toFixed(2)}, ${q.z.toFixed(2)}, a lente em ${o.x.toFixed(2)}, ${o.y.toFixed(2)}, ${o.z.toFixed(2)}`];
          }
        }
        if (!na && entrou !== null && saiu < 0) saiu = m.t;
        if (saiu > 0 && m.t >= saiu + 1.5 - 0.5 / fps) return { resumo, entrou: entrou!, depois: dif(cam.yaw, l.yaw), cam };
        // (o trem a cada quadro, como no jogo: o fantasminha da saída vai junto do lugar dela)
        const deitada = T.px[0] > T.px[1];
        trem.quadro({ t: m.t, tNucleo: m.tn, partida: 100, noite: 0, aBordo: true, voce: l, deitada });
        if (!na) continue;
        // (no tchau, ele acena de volta a passagem inteira)
        if (tchau) trem.responder(l.x, l.z, m.t);
        if (tchau) trem.quadro({ t: m.t, tNucleo: m.tn, partida: 100, noite: 0, aBordo: true, voce: l, deitada });
        for (const k of tapam) k.computeWorldMatrix(true);
        resumo.quadros++;
        const o = r.posicao;
        // a criança nunca transparente (pela distância e pelo olhar), e a câmera no vão
        if (degrauOpacidade(Math.min(opacidadeBoneco(r.distancia), opacidadePitch(cam.pitch))) < 1) resumo.transparente++;
        resumo.menorDist = Math.min(resumo.menorDist, r.distancia);
        if (cascaDoTunelNoPonto(p, o.x, o.y, o.z)) resumo.foraDoVao++;
        // (portão visual da parte 3: as costelas descem do arco; a lente fica longe delas)
        // (até a caixa de cada uma: ao comprido, a meia largura; de lado, a face de dentro do arco)
        if (o.y - t.y > TUNEL_TREM.parede) {
          const rc = TUNEL_TREM.raio - TUNEL_TREM.espessura / 2 - COSTELA_TUNEL.fundo;
          const radial = Math.max(0, rc - Math.hypot(o.z - t.z, o.y - t.y - TUNEL_TREM.parede));
          for (const lx of COSTELA_TUNEL.x) {
            const dx = Math.max(0, Math.abs(o.x - ((t.x0 + t.x1) / 2 + lx)) - COSTELA_TUNEL.largura / 2);
            resumo.costela = Math.min(resumo.costela, Math.hypot(dx, radial));
          }
        }
        // a tela: a câmera olhando pelo yaw e o pitch dela
        const f = direcaoOlhar(cam.yaw, cam.pitch);
        const dir = [Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)];
        const cima = [f.y * dir[2] - f.z * dir[1], f.z * dir[0] - f.x * dir[2], f.x * dir[1] - f.y * dir[0]];
        if (cima[1] < 0) for (let k = 0; k < 3; k++) cima[k] = -cima[k];
        const th = Math.tan(FOV / 2);
        const naTela = (q: P) => {
          const v = [q[0] - o.x, q[1] - o.y, q[2] - o.z];
          const z = v[0] * f.x + v[1] * f.y + v[2] * f.z;
          if (z < 0.1) return null;
          const x = v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2];
          const y = v[0] * cima[0] + v[1] * cima[1] + v[2] * cima[2];
          return [0.5 + (0.5 * x) / (z * th * T.asp), 0.5 - (0.5 * y) / (z * th)];
        };
        const livreNaTela = (q: P) => {
          const s = naTela(q);
          return !!s && s[0] > 0.02 && s[0] < 0.98 && s[1] > 0.02 && s[1] < 0.98 && !T.tapa.some((c) => s[0] > c[0] && s[0] < c[2] && s[1] > c[1] && s[1] < c[3]);
        };
        // a linha da lente até o ponto: nada no caminho (as malhas, a casca do túnel, a criança)
        const cabecaY = l.y + ALTURA_OLHOS - 0.24;
        /** O que tapa a linha da lente até o ponto (vazio: nada). */
        const oQueTapa = (q: P, ela: boolean): string => {
          const d = Math.hypot(q[0] - o.x, q[1] - o.y, q[2] - o.z);
          const u = new Vector3((q[0] - o.x) / d, (q[1] - o.y) / d, (q[2] - o.z) / d);
          const raio = new Ray(new Vector3(o.x, o.y, o.z), u, d - 0.08);
          const k = tapam.find((k) => k.intersects(raio, false).hit);
          if (k) return k.name;
          for (let s = 0.05; s < 0.95; s += 0.05) {
            const c = [o.x + (q[0] - o.x) * s, o.y + (q[1] - o.y) * s, o.z + (q[2] - o.z) * s];
            // (a casca do túnel: o fantasminha fica do lado de fora da boca de saída)
            if (cascaDoTunelNoPonto(p, c[0], c[1], c[2])) return 'a casca do túnel';
          }
          // (o morro de blocos em volta do túnel, do mundo gerado, de 5 em 5 cm: na placa, com os
          // pedaços do mundo já desenhados, ele tapava o fantasminha na tela em pé)
          for (let s = 0.02; s * d < d - 0.3; s += 0.05 / d) {
            const c = [o.x + (q[0] - o.x) * s, o.y + (q[1] - o.y) * s, o.z + (q[2] - o.z) * s];
            if (blocoCheio(c[0], c[1], c[2])) return `o morro em ${c.map((v) => Math.floor(v)).join(',')}`;
          }
          // (a criança: um cilindro do banco ao ombro e, na cabeça grande dos bonecos, mais largo
          // (a meia diagonal da cabeça com o cabelo), de um em um centímetro da linha: de cinco em
          // cinco centímetros de dez, a linha pulava a cabeça, e na tela em pé ela tapava o fantasminha)
          if (!ela)
            for (let s = 0.01; s < 0.99; s += 0.002) {
              const c = [o.x + (q[0] - o.x) * s, o.y + (q[1] - o.y) * s, o.z + (q[2] - o.z) * s];
              if (c[1] < l.y || c[1] > cabecaY + 0.5) continue;
              const r = c[1] > cabecaY - 0.4 ? 0.48 : 0.35;
              if (Math.hypot(c[0] - l.x, c[2] - l.z) < r) return 'a criança';
            }
          return '';
        };
        const semNada = (q: P, ela: boolean) => !oQueTapa(q, ela);
        // ela: do ombro, por cima da beirada do vagão, ao alto do chapéu de bruxa
        const lx = Math.cos(l.yaw);
        const lz = -Math.sin(l.yaw);
        const ombro = l.y + BEIRADA_VAGAO.alto + 0.15;
        const ela: P[] = [
          [l.x + lx * 0.3, ombro, l.z + lz * 0.3],
          [l.x - lx * 0.3, ombro, l.z - lz * 0.3],
          [l.x, cabecaY + 0.45, l.z],
          [l.x, cabecaY + 1.1, l.z],
        ];
        const cabeca: P = [l.x, cabecaY, l.z];
        if (!ela.every(livreNaTela)) {
          resumo.elaFora++;
          if (resumo.exemplos.length < 3) resumo.exemplos.push(`ela fora em x ${l.x.toFixed(1)}: ${ela.map((q) => naTela(q)?.map((v) => v.toFixed(2)).join(',')).join(' ')}`);
        }
        if (!semNada(cabeca, true)) resumo.elaTapada++;
        // o fantasminha: a carinha dele (o meio e os quatro cantos, como está neste quadro)
        const jan = trem.estado().saida!;
        const g = jan.carinha as P[];
        // (na tela como a conferência da foto pede: de 8% a 92% de lado a lado e de 10% a 80% de
        // cima para baixo; na beira, a mãozinha não cabe)
        const gTela = g.every((q) => {
          const s = naTela(q);
          return livreNaTela(q) && !!s && s[0] > 0.08 && s[0] < 0.92 && s[1] > 0.1 && s[1] < 0.8;
        });
        // (e o ponto onde a mãozinha da dica toca, na barra do lençol: a linha da lente até ele
        // também livre, sem pegar a beirada da boca)
        const toque = trem.fantasminhaDaSaida() as P;
        const gLivre = [...g, toque].every((q) => semNada(q, false));
        // e a carinha para a lente (para onde ele olha a menos de 60° da linha até a câmera; de
        // lado, só o perfil)
        const c0 = g[0];
        const vg = [o.x - c0[0], o.y - c0[1], o.z - c0[2]];
        const gFrente = (vg[0] * jan.olha[0] + vg[1] * jan.olha[1] + vg[2] * jan.olha[2]) / Math.hypot(vg[0], vg[1], vg[2]) > Math.cos(Math.PI / 3);
        if (g.every(livreNaTela) && gLivre && gFrente) resumo.fantasmaSolto++;
        if (gTela) resumo.fantasmaNaTela++;
        if (gLivre) resumo.fantasmaLivre++;
        if (gFrente) resumo.fantasmaDeFrente++;
        // (e onde a mãozinha cabe: a mão inteira dentro da tela dos lados, como `maoBoaParaDica`,
        // o dedo a 120 do alto e, sem a barra e os controles aqui, a 150 de baixo)
        const sm = naTela(toque);
        const [W, H] = T.px;
        const naMao =
          !!sm &&
          sm[0] * W - CAIXA_DA_MAO.esq - 8 > MARGEM_DA_MAO &&
          sm[0] * W + CAIXA_DA_MAO.dir + 8 < W - MARGEM_DA_MAO &&
          sm[1] * H > 120 &&
          sm[1] * H < H - 150;
        if (gTela && gLivre && gFrente && naMao) resumo.mao++;
        if (gTela && gLivre && gFrente) {
          resumo.fantasma++;
          // a carinha em pixels (os quatro cantos na tela), e a caixa da mãozinha (do dedo para
          // baixo e para a direita) nunca em cima dela
          const cs = g.slice(1).map((q) => naTela(q)!);
          const px = cs.map(([x, y]) => [x * W, y * H]);
          const ordem = [0, 1, 3, 2];
          let area = 0;
          for (let i = 0; i < 4; i++) {
            const [a, b] = [px[ordem[i]], px[ordem[(i + 1) % 4]]];
            area += a[0] * b[1] - b[0] * a[1];
          }
          resumo.carinhas.push(Math.abs(area) / 2);
          // (a largura, de uma bochecha à outra embaixo: a mesma conta do jogo, `CARINHA_NA_TELA`)
          const larg = Math.hypot(px[0][0] - px[1][0], px[0][1] - px[1][1]);
          resumo.largura = Math.max(resumo.largura, larg);
          if (naMao && larg >= carinhaNaTela(W, H)) resumo.grande++;
          if (naMao) {
            const mx = sm![0] * W;
            const my = sm![1] * H;
            const [x0, x1] = [Math.min(...px.map((q) => q[0])), Math.max(...px.map((q) => q[0]))];
            const [y0, y1] = [Math.min(...px.map((q) => q[1])), Math.max(...px.map((q) => q[1]))];
            if (mx - CAIXA_DA_MAO.esq < x1 && mx + CAIXA_DA_MAO.dir > x0 && my - CAIXA_DA_MAO.cima < y1 && my + CAIXA_DA_MAO.baixo > y0) resumo.maoNaCarinha++;
          }
          // e o bracinho do aceno: a ponta dele na tela e sem nada na frente
          if (livreNaTela(jan.braco as P) && semNada(jan.braco as P, false)) resumo.braco++;
        }
        else if (resumo.exemplos.length < 4 && resumo.quadros % 10 === 0)
          resumo.exemplos.push(`x ${l.x.toFixed(1)}: ${g.map((q) => `${naTela(q)?.map((v) => v.toFixed(2)).join(',')}${oQueTapa(q, false) ? `[${oQueTapa(q, false)}]` : ''}`).join(' ')}`);
      }
      throw new Error('o trem não passou pelo túnel');
    };
    // sem mexer na câmera: em cada tela, no banco da frente (logo atrás da locomotiva) e no do
    // meio, a 30 quadros por segundo e a 2 (a câmera começou olhando para o outro lado)
    const voltas: { tela: string; fps: number; a: ReturnType<typeof volta> }[] = [];
    for (const tela of Object.keys(TELAS) as (keyof typeof TELAS)[])
      for (const [fps, assento, tchau] of [
        [30, 0, false],
        [30, 4, false],
        [2, 0, false],
        [30, 0, true],
      ] as const) {
        const a = volta(tela, fps, assento, () => -100, tchau);
        const r = a.resumo;
        const cs = [...r.carinhas].sort((x, y) => x - y);
        console.log(
          `TÚNEL ${tela} a ${fps} q/s, banco ${assento}${tchau ? ', no tchau' : ''}: ${r.quadros} quadros na passagem; transparente ${r.transparente}, fora do vão ${r.foraDoVao}, a lente a ${r.costela.toFixed(2)} das costelas, menor distância ${r.menorDist.toFixed(2)}; a luzinha mais perto da lente a ${r.lente.toFixed(2)} (${r.lenteEm}); ela fora da tela ${r.elaFora}, tapada ${r.elaTapada}; o fantasminha inteiro à vista ${(r.fantasma / fps).toFixed(1)} s (na tela ${(r.fantasmaNaTela / fps).toFixed(1)} s, sem nada na frente ${(r.fantasmaLivre / fps).toFixed(1)} s, de frente ${(r.fantasmaDeFrente / fps).toFixed(1)} s; com a mãozinha ${(r.mao / fps).toFixed(1)} s); a carinha à vista de ${cs[0]?.toFixed(0)} a ${cs[cs.length - 1]?.toFixed(0)} px² (no meio ${cs[cs.length >> 1]?.toFixed(0)}), a largura até ${r.largura.toFixed(0)} px, grande com a mão ${(r.grande / fps).toFixed(1)} s, a mãozinha nela em ${r.maoNaCarinha} quadros, o bracinho à vista em ${r.braco} de ${r.fantasma}${r.exemplos.length ? ` (${r.exemplos.join('; ')})` : ''}`,
        );
        voltas.push({ tela, fps, a });
      }
    for (const { tela, fps, a } of voltas) {
      const r = a.resumo;
      expect(r.quadros).toBeGreaterThan(fps === 2 ? 6 : 100);
      expect(r.transparente).toBe(0);
      expect(r.foraDoVao).toBe(0);
      // (a lente nunca chega nas costelas do teto: o canto do plano de perto da câmera fica a
      // uns 0,14 dela na tela larga)
      expect(r.costela).toBeGreaterThan(0.15);
      // (na deitada, olhando mais de cima, o canto da tela passava a 0,4 de cada costela na
      // conferência da placa com a lente a 0,23 delas: lá a câmera chega mais perto dela; e no
      // computador, com o pivô mais alto, a 0,41 com a lente a 0,19: lá ela olha mais reto)
      if (tela !== 'empe') expect(r.costela, tela).toBeGreaterThan(0.35);
      // (a luzinha mais perto, pelos cantos dela: longe dos 0,45 da conferência na placa, com a
      // folga do tamanho da lanterninha)
      expect(r.lente, r.lenteEm).toBeGreaterThan(0.6);
      expect(r.elaFora).toBe(0);
      expect(r.elaTapada).toBe(0);
      // (inteiro na tela e mais de 1,5 s; e, no quadro da conferência da foto, longe da beira, o
      // mesmo a 30 quadros; a 2 quadros, de meio em meio segundo, 3 quadros, 1,5 s)
      expect(r.fantasmaSolto / fps).toBeGreaterThan(1.5);
      expect(r.fantasma / fps).toBeGreaterThanOrEqual(fps === 2 ? 1.5 : 1.6);
      // (portão visual da parte 3, 2ª rodada: a mãozinha só aparece com a carinha grande na tela,
      // `CARINHA_NA_TELA` de largura, de uma bochecha à outra (uns 28 px de lado na conta da área,
      // o tamanho do tchau na foto deitada que o portão aprovou). 3ª rodada: com o fantasminha
      // indo junto do vagão dela (`saidaJunto`), a câmera mais perto na passagem
      // (`ZOOM_NO_TUNEL`) e a janela do túnel mais comprida depois da saída, ela cabe nele assim:
      // no computador quase 6 s; em pé uns 5 s (no banco do meio, 4,7 s); deitado, 4 s (antes,
      // 1 s: a janela acabava logo depois de a carinha ficar grande na tela baixa))
      if (fps === 30) expect(r.grande / fps, tela).toBeGreaterThanOrEqual(({ pc: 5, empe: 4, deitado: 3.5 } as Record<string, number>)[tela]);
      expect(r.mao).toBeGreaterThanOrEqual(r.grande);
      // (portão visual da parte 3, n10: a carinha de frente e grande o bastante para se ver no
      // celular, a mãozinha nunca em cima dela, e o bracinho do aceno à vista quase sempre)
      // (a 2 quadros por segundo, de meio em meio segundo, o quadro mais perto pode não cair)
      if (fps === 30) expect(Math.max(...r.carinhas)).toBeGreaterThan(CARINHA_GRANDE);
      expect(r.maoNaCarinha).toBe(0);
      expect(r.braco / r.fantasma).toBeGreaterThan(0.8);
      // depois, a câmera volta para onde olhava
      expect(Math.abs(dif(a.depois, a.entrou))).toBeLessThan(0.02);
    }
    // arrastando o dedo na passagem: a câmera é dela (não vira sozinha)
    const b = volta('pc', 30, 2, (tt) => tt);
    expect(b.resumo.quadros).toBeGreaterThan(0);
    expect(b.cam.yaw).toBe(0);
    expect(b.cam.pitch).toBe(0.3);
    trem.descartar();
    scene.dispose();
  });
});

describe('spec 027 (T34): o bichinho premium não entra no laço do trem', () => {
  const chao = (_x: number, y: number) => (y < p.trilho.y ? Bloco.TERRA_MUSGOSA : Bloco.AR);
  /** A criança em (x, z), no chão do laço, com o pinguim que segue vestido ali (nasce do lado). */
  function comBicho(x: number, z: number) {
    const { engine, scene } = cena();
    vi.spyOn(engine, 'getDeltaTime').mockReturnValue(1000 / 30);
    const fx = efeitosPremium(scene);
    fx.definirChao((x, y) => chao(x, y));
    fx.definirFora(bichoForaDoLaco(p));
    const raiz = new TransformNode('crianca', scene);
    raiz.position.set(x, p.trilho.y, z);
    const reg = fx.registrar(raiz, { bicho: 'pinguim' } as never);
    for (let k = 0; k < 30; k++) scene.render();
    expect(noLaco(p, reg.bicho()!.x, reg.bicho()!.z, 0)).toBe(false);
    return { scene, raiz, reg };
  }

  it('com a criança no trem dando a volta, ele espera do lado de fora', () => {
    // a criança na estação, com o bicho do lado, e senta
    const { scene, raiz, reg } = comBicho(p.saida[0], p.saida[2]);
    const vez = 100;
    let dentro = 0;
    let quadros = 0;
    for (let tn = vez; tn < vez + ESPERA_TREM + VOLTA_TREM; tn += 1 / 30) {
      const s = lugarNoTrem(p, 4, tn, vez);
      raiz.position.set(s.x, s.y, s.z);
      raiz.rotation.y = s.yaw;
      scene.render();
      const b = reg.bicho()!;
      quadros++;
      if (noLaco(p, b.x, b.z, 0)) dentro++;
    }
    expect(quadros).toBeGreaterThan(100);
    expect(dentro).toBe(0);
    scene.dispose();
  });

  for (const sentido of [1, -1])
    it(`andando colada na cerca, por fora (${sentido > 0 ? 'num sentido' : 'no outro'}), ele nunca passa para dentro`, () => {
      // a criança dá a volta por fora da cerca, a 0,3 dela (o corpo encostado), a 4 blocos por
      // segundo: num dos sentidos, o lugar dele (atrás e do lado) cai do lado de dentro
      const L = comprimentoDoTrilho(p);
      const d = CERCA_TREM.afastada + 0.3;
      const fora = (s: number) => {
        const q = pontoDoTrilho(p, ((s % L) + L) % L);
        const [ax, az] = [q.x + q.dz * d, q.z - q.dx * d];
        const [bx, bz] = [q.x - q.dz * d, q.z + q.dx * d];
        const longe = (x: number, z: number) => Math.hypot(x - p.trilho.cx, z - p.trilho.cz);
        return longe(ax, az) > longe(bx, bz) ? { x: ax, z: az } : { x: bx, z: bz };
      };
      // (o caminho por fora é mais comprido nas curvas: os passos são de 4/30 de bloco nele)
      const caminho: { x: number; z: number; yaw: number }[] = [];
      let antes = fora(0);
      let andou = 0;
      for (let s = 0.01; s <= L; s += 0.01) {
        const c = fora(s * sentido);
        andou += Math.hypot(c.x - antes.x, c.z - antes.z);
        if (andou >= 4 / 30) {
          caminho.push({ ...c, yaw: Math.atan2(c.x - antes.x, c.z - antes.z) });
          andou = 0;
        }
        antes = c;
      }
      const { scene, raiz, reg } = comBicho(caminho[0].x, caminho[0].z);
      let dentro = 0;
      let lugarDentro = 0;
      let quadros = 0;
      let maiorLonge = 0;
      for (const c of caminho) {
        expect(noLaco(p, c.x, c.z, 0)).toBe(false);
        raiz.position.set(c.x, p.trilho.y, c.z);
        raiz.rotation.y = c.yaw;
        scene.render();
        const bb = reg.bicho()!;
        quadros++;
        if (noLaco(p, bb.x, bb.z, 0)) dentro++;
        // (e ele vem junto: nunca fica para trás mais que um tanto)
        maiorLonge = Math.max(maiorLonge, Math.hypot(bb.x - c.x, bb.z - c.z));
        // (o lugar dele, atrás e do lado, como o bicho conta)
        const yaw = raiz.rotation.y;
        if (noLaco(p, c.x - Math.sin(yaw) * 1.15 + Math.cos(yaw) * 0.95, c.z - Math.cos(yaw) * 1.15 - Math.sin(yaw) * 0.95, 0))
          lugarDentro++;
      }
      // (num dos dois sentidos o lugar dele cai lá dentro: o teste prova a cerca)
      lugaresDentro[sentido > 0 ? 0 : 1] = lugarDentro;
      scene.dispose();
      expect(quadros).toBeGreaterThan(300);
      expect(maiorLonge).toBeLessThan(14);
      expect(dentro).toBe(0);
    });
  const lugaresDentro = [0, 0];
  it('(num dos sentidos da volta por fora, o lugar do bicho cai do lado de dentro)', () => {
    expect(Math.max(...lugaresDentro)).toBeGreaterThan(50);
  });

  it('nascendo ou caindo lá dentro (vestiu sentada, a criança pulou para perto), aparece do lado de fora', () => {
    const t = tunelDoTrem(p);
    const meio = { x: (t.x0 + t.x1) / 2, z: p.trilho.cz };
    // vestiu o bicho sentada no trem: ele nasce do lado dela, lá dentro, e sai para esperar
    {
      const { engine, scene } = cena();
      vi.spyOn(engine, 'getDeltaTime').mockReturnValue(1000 / 30);
      const fx = efeitosPremium(scene);
      fx.definirChao((x, y) => chao(x, y));
      fx.definirFora(bichoForaDoLaco(p));
      const raiz = new TransformNode('crianca', scene);
      raiz.position.set(meio.x, p.trilho.y, meio.z);
      const reg = fx.registrar(raiz, { bicho: 'pinguim' } as never);
      expect(noLaco(p, reg.bicho()!.x, reg.bicho()!.z, 0)).toBe(true);
      scene.render();
      expect(noLaco(p, reg.bicho()!.x, reg.bicho()!.z, 0)).toBe(false);
      scene.dispose();
    }
    // a criança na plataforma, com o bicho do lado; ela vai num pulo para o meio do laço
    {
      const { scene, raiz, reg } = comBicho(p.saida[0], p.saida[2]);
      raiz.position.set(meio.x, p.trilho.y, meio.z);
      for (let k = 0; k < 10; k++) {
        scene.render();
        expect(noLaco(p, reg.bicho()!.x, reg.bicho()!.z, 0)).toBe(false);
      }
      scene.dispose();
    }
  });
});
