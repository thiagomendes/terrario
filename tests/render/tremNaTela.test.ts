import { afterAll, describe, expect, it, vi } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Scene } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import '../../src/temas/todos';
import { obterTema } from '../../src/temas';
import { baileDoMundo, definirEstiloMundo, ESTILO_PADRAO } from '../../src/world/chunk';
import { limparPovoados } from '../../src/world/povoado';
import { Bloco } from '../../src/world/blocks';
import { JANELAS, JR, JY, bocaDaChamine, criarTremNaTela } from '../../src/render/baile/trem';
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
} from '../../src/jogo/tremBaile';
import { VIRA_NO_TUNEL, amigoNoPasseio, criarPasseiosNaTela } from '../../src/render/baile/passeios';
import { janelaDeDentro } from '../../src/render/baile/trem';
import { naJanelaDoTunel } from '../../src/jogo/tremBaile';
import { ALTURA_PERTO, ALTURA_PIVO, ALTURA_PIVO_TOQUE, LADO_OMBRO } from '../../src/player/camera';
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

  it('portão visual: as janelinhas do túnel ficam abertas (sem tábua na frente) e o fantasminha de dentro passa pelo vão sem atravessar a parede', () => {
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
    // o fantasminha de dentro (na parede de -z, de frente para o túnel), flutuando, acenando e
    // respondendo o tchau: o que passa para trás da face de dentro da parede fica no vão da janela
    const zFace = t.z - TUNEL_TREM.raio + TUNEL_TREM.espessura / 2;
    const fantasma = scene.meshes.filter((m) => m.name.startsWith('trem-fantasminha4') || m.name.startsWith('baile-trem-fantasminha4-'));
    expect(fantasma.length).toBeGreaterThan(2);
    let atras = 0;
    let piorRaio = 0;
    for (let k = 0; k < 40; k++) {
      const tt = 3 + k * 0.17;
      if (k === 20) trem.responder(xm0 - 1.7, t.z - TUNEL_TREM.raio, tt);
      trem.quadro({ t: tt, tNucleo: 50 + tt, partida: 50, noite: 0, aBordo: true });
      for (const m of fantasma) {
        m.computeWorldMatrix(true);
        const pos = m.getVerticesData('position');
        if (!pos) continue;
        const w = m.getWorldMatrix();
        for (let v = 0; v < pos.length; v += 3) {
          const q = Vector3.TransformCoordinates(new Vector3(pos[v], pos[v + 1], pos[v + 2]), w);
          if (q.z > zFace) continue;
          atras++;
          piorRaio = Math.max(piorRaio, Math.hypot(q.x - (xm0 - 1.7), q.y - (t.y + JY)));
        }
      }
    }
    console.log(`JANELA: ${atras} pontos do fantasminha passam da face da parede; o mais longe do meio da janela a ${piorRaio.toFixed(3)} (raio ${JR})`);
    expect(atras).toBeGreaterThan(0);
    expect(piorRaio).toBeLessThan(JR - 0.01);
    trem.descartar();
    scene.dispose();
  });

  it('o amigo sentado no trem guarda o tesouro e dobra as asas (a mesma regra da criança)', () => {
    const a = amigoNoPasseio(plano, { tr: 100, s: { amiga: [0, 4, 90, 100] } }, 'amiga', 105);
    expect(a).not.toBeNull();
    expect(a!.guardar).toBe(true);
  });

  it('portão visual (n10): na passagem do túnel a câmera a bordo segue o fantasminha da janelinha de dentro e depois volta; arrastando o dedo, é da criança', () => {
    const { scene } = cena();
    const trem = criarTremNaTela(scene, plano, { temMalha: () => true });
    trem.quadro({ t: 0, tNucleo: 10, partida: undefined, noite: 0, aBordo: false });
    // (a mãozinha toca no fantasminha da janela, e a câmera olha para o meio da janela)
    const g = trem.fantasminhaDaJanela()!;
    const jd = janelaDeDentro(p);
    expect(Math.hypot(g[0] - jd[0], g[2] - jd[2])).toBeLessThan(1e-6);
    expect(Math.abs(g[1] - jd[1])).toBeLessThan(JR);
    // o tchau de quem passa no trem: o fantasminha da janelinha acena de volta (e o mais perto)
    for (const x of [p.tunel.x0 - 2, (p.tunel.x0 + p.tunel.x1) / 2, p.tunel.x1 + 2]) {
      trem.responder(x, p.trilho.cz + p.trilho.raio, 1);
      trem.quadro({ t: 1.1, tNucleo: 10, partida: undefined, noite: 0, aBordo: false });
      expect(trem.estado().respondendo).toContain(4);
    }
    trem.descartar();
    scene.dispose();

    // o pivô da órbita, como no jogo: nos olhos, um tico acima (no celular, no computador e com a
    // câmera perto, subindo), e o ombro à direita
    const dif = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
    const volta = (mexe: (t: number) => number, fps = 30, alto = ALTURA_PIVO) => {
      const pivo = (l: { x: number; y: number; z: number }, yaw: number) => [
        l.x + Math.cos(yaw) * LADO_OMBRO,
        l.y + ALTURA_OLHOS + alto,
        l.z - Math.sin(yaw) * LADO_OMBRO,
      ];
      const cam = { yaw: 0, pitch: 0.3, mexeu: -100 };
      const m = { tn: 98, t: 10, jogador: { x: p.saida[0], y: p.saida[1], z: p.saida[2] } };
      const ps = criarPasseiosNaTela({
        plano,
        voce: 'ana',
        vista: () => ({ tr: 100, s: { ana: [0, 2, 98, 100] } }),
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
          zoom: () => 4,
          definirZoom: () => {},
          olharPara: (x, y, z) => {
            let yaw = cam.yaw;
            let pitch = cam.pitch;
            const l = ps.lugar()!;
            for (let i = 0; i < 6; i++) {
              const q = pivo(l, yaw);
              yaw = Math.atan2(x - q[0], z - q[2]);
              pitch = -Math.atan2(y - q[1], Math.hypot(x - q[0], z - q[2]));
            }
            return { yaw, pitch };
          },
        },
      });
      const amostras: { na: boolean; dentro: boolean; erro: number; erroPitch: number; rel: number; t: number; saiu: number }[] = [];
      let entrou: number | null = null;
      let saiu = -1;
      for (; m.tn < 100 + VOLTA_TREM; m.tn += 1 / fps, m.t += 1 / fps) {
        cam.mexeu = mexe(m.t);
        const antes = cam.yaw;
        ps.quadro(m.t);
        const l = ps.lugar();
        if (!l || !ps.noLugar()) continue;
        const na = naJanelaDoTunel(p, l.x, l.z);
        // (para onde ela olhava ao chegar na passagem, antes da câmera virar)
        if (na && entrou === null) entrou = dif(antes, l.yaw);
        if (!na && entrou !== null && saiu < 0) saiu = m.t;
        const q = pivo(l, cam.yaw);
        const quer = Math.atan2(jd[0] - q[0], jd[2] - q[2]);
        const querPitch = -Math.atan2(jd[1] - q[1], Math.hypot(jd[0] - q[0], jd[2] - q[2]));
        const t = tunelDoTrem(p);
        amostras.push({
          na,
          dentro: na && l.x > t.x0 && l.x < t.x1,
          erro: Math.abs(dif(cam.yaw, quer)),
          erroPitch: Math.abs(cam.pitch - querPitch),
          rel: Math.abs(dif(quer, l.yaw)),
          t: m.t,
          saiu,
        });
        // (a volta leva VOLTA_DO_TUNEL, 1,5 s; depois a câmera fica parada, como sempre no trem)
        if (saiu > 0 && m.t >= saiu + 1.5 - 0.5 / fps) {
          return { amostras, entrou: entrou!, depois: dif(cam.yaw, l.yaw), cam };
        }
      }
      throw new Error('o trem não passou pelo túnel');
    };
    // sem mexer: dentro do túnel, o fantasminha fica no meio da tela (o centro passa nele, ou no
    // limite de virar para trás), de lado e de altura; depois volta para onde olhava. A 30 quadros
    // por segundo e num aparelho lento, a 2; com o pivô do celular, do computador e com a câmera
    // perto (o pivô sobe até ALTURA_PERTO, e o olhar desce mais)
    // (a câmera começou olhando para o outro lado, 1,6 rad longe: na boca do túnel ela já chegou)
    for (const [fps, alto] of [
      [30, ALTURA_PIVO],
      [2, ALTURA_PIVO],
      [30, ALTURA_PIVO_TOQUE],
      [30, ALTURA_PERTO],
    ]) {
      const a = volta(() => -100, fps, alto);
      const dentro = a.amostras.filter((s) => s.dentro && s.rel < VIRA_NO_TUNEL - 0.05);
      expect(dentro.length).toBeGreaterThan(fps === 2 ? 3 : 30);
      const pior = Math.max(...dentro.map((s) => s.erro));
      const piorPitch = Math.max(...dentro.map((s) => s.erroPitch));
      console.log(
        `TÚNEL a ${fps} q/s, pivô ${alto}: ${dentro.length} quadros dentro, o centro da tela a no máximo ${pior.toFixed(3)} rad do fantasminha de lado e ${piorPitch.toFixed(3)} de altura`,
      );
      expect(pior).toBeLessThan(0.02);
      expect(piorPitch).toBeLessThan(0.02);
      expect(Math.abs(dif(a.depois, a.entrou))).toBeLessThan(0.02);
    }
    // arrastando o dedo na passagem: a câmera é dela (não vira sozinha)
    const b = volta((t) => t);
    expect(b.amostras.some((s) => s.dentro)).toBe(true);
    expect(b.cam.yaw).toBe(0);
    expect(b.cam.pitch).toBe(0.3);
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
