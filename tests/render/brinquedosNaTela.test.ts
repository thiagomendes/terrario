import { afterAll, describe, expect, it } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Scene } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import '../../src/temas/todos';
import { obterTema } from '../../src/temas';
import { baileDoMundo, definirEstiloMundo, ESTILO_PADRAO } from '../../src/world/chunk';
import { limparPovoados } from '../../src/world/povoado';
import { LUZ_NO_BALANCO, criarBrinquedosNaTela } from '../../src/render/baile/brinquedos';
import {
  INCLINA_DEITADA_NO_CARROSSEL_BAILE,
  INCLINA_EM_PE_NO_CARROSSEL,
  JUNTAS_PASSEIO,
  PITCH_NO_CARROSSEL_BAILE,
  RAIO_DO_MASTRO_BAILE,
  VISTA_DEITADA_NO_CARROSSEL,
  ZOOM_DEITADA_NO_CARROSSEL,
  amigoNoPasseio,
  criarPasseiosNaTela,
  vistaNoCarrossel,
} from '../../src/render/baile/passeios';
import {
  DURA_DESCER,
  DURA_SENTAR,
  SEGUE_NO_CARROSSEL,
  SEGURAR_PARA_SAIR,
  ZOOM_NO_CARROSSEL,
} from '../../src/render/vila/passeio';
import { ALTURA_PIVO, ALTURA_PIVO_TOQUE, LADO_OMBRO, ZOOM_PADRAO, ZOOM_TOQUE_EM_PE } from '../../src/player/camera';
import { ALTURA_OLHOS } from '../../src/player/fisica';
import { criarAnimador } from '../../src/player/animacao';
import { aplicarJuntas, fazerGesto, gestoDoAnimador } from '../../src/personagem/gestos';
import type { Pose } from '../../src/personagem/poses';
import {
  GIRO_MORCEGO,
  LUGARES_BALANCO,
  MORCEGOS_CARROSSEL,
  PERIODO_BALANCO,
  TOLDO_CARROSSEL,
  VOLTA_CARROSSEL_BAILE,
  lugarNoBalanco,
  lugarNoCarrossel,
  pontoNoBalanco,
} from '../../src/jogo/brinquedosBaile';
import { BALANCO_BAILE, CARROSSEL_BAILE, type PasseiosVista } from '../../src/jogo/passeiosBaile';

/**
 * Spec 027, parte 3 (T35) na tela: o carrossel de morcegos e o balanço de teia desenhados onde a
 * conta do relógio do núcleo diz (a mesma do lugar de quem vai sentado: a sela de cada
 * morceguinho e cada lugar na beirada do balanço), só com o chão desenhado, sem criar nada depois
 * do começo. E, sentada neles, a criança desce empurrando o controle (no trem, não).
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
const { carrossel: c, balanco: b } = plano.passeios;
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
const perto = (a: readonly number[], l: { x: number; y: number; z: number }) => Math.hypot(a[0] - l.x, a[1] - l.y, a[2] - l.z);

describe('spec 027 (T35): o carrossel de morcegos e o balanço de teia na tela', () => {
  it('só aparecem com o chão de baixo deles desenhado', () => {
    const { scene } = cena();
    let tudo = false;
    const br = criarBrinquedosNaTela(scene, plano, { temMalha: () => tudo });
    br.quadro({ tNucleo: 3, noite: 0 });
    expect(br.estado().carrossel.visivel).toBe(false);
    expect(br.estado().balanco.visivel).toBe(false);
    tudo = true;
    br.quadro({ tNucleo: 3, noite: 0 });
    expect(br.estado().carrossel.visivel).toBe(true);
    expect(br.estado().balanco.visivel).toBe(true);
    br.descartar();
  });

  it('a sela de cada morceguinho e cada lugar do balanço ficam onde a conta do núcleo põe quem está sentado', () => {
    const { scene } = cena();
    const br = criarBrinquedosNaTela(scene, plano, { temMalha: () => true });
    for (const tn of [0, 1.7, 4.4, 9.25, VOLTA_CARROSSEL_BAILE * 3 + 0.6]) {
      br.quadro({ tNucleo: tn, noite: 0 });
      const e = br.estado();
      expect(e.carrossel.morcegos).toHaveLength(MORCEGOS_CARROSSEL);
      // (as matrizes do desenho são de 32 bits: um milésimo de bloco de folga)
      e.carrossel.morcegos.forEach((m, i) => expect(perto(m, lugarNoCarrossel(c, i, tn)), `morcego ${i} em ${tn}`).toBeLessThan(1e-3));
      expect(e.balanco.lugares).toHaveLength(LUGARES_BALANCO);
      e.balanco.lugares.forEach((m, i) => expect(perto(m, lugarNoBalanco(b, i, tn)), `lugar ${i} em ${tn}`).toBeLessThan(1e-3));
      const [x, y, z] = pontoNoBalanco(b, 0, 0, 0, tn);
      expect(perto(e.balanco.assento, { x, y, z })).toBeLessThan(1e-3);
    }
    // o balanço vai mesmo para os dois lados (e o carrossel gira)
    br.quadro({ tNucleo: PERIODO_BALANCO / 4, noite: 0 });
    const frente = br.estado().balanco.assento[2];
    br.quadro({ tNucleo: (3 * PERIODO_BALANCO) / 4, noite: 0 });
    expect(Math.abs(br.estado().balanco.assento[2] - frente)).toBeGreaterThan(1);
    br.descartar();
  });

  it('nada é criado depois do começo: as malhas são as mesmas girando e balançando, de dia e de noite', () => {
    const { scene } = cena();
    const br = criarBrinquedosNaTela(scene, plano, { temMalha: () => true });
    br.quadro({ tNucleo: 0, noite: 0 });
    const antes = scene.meshes.length;
    const nos = scene.transformNodes.length;
    for (let t = 0; t < VOLTA_CARROSSEL_BAILE; t += 0.5) br.quadro({ tNucleo: t, noite: t / VOLTA_CARROSSEL_BAILE });
    expect(scene.meshes.length).toBe(antes);
    expect(scene.transformNodes.length).toBe(nos);
    expect(br.estado().malhas).toBeLessThanOrEqual(8);
    br.descartar();
  });

  it('portão visual da parte 3 (4ª rodada): os dois brinquedos cabem no orçamento de triângulos do laço', () => {
    // (o pescoço em curva do morceguinho, com 10 gomos em cada bolinha das juntas, levou os
    // brinquedos de uns 68 para 107 mil triângulos, e a vista do laço com o trem passando para
    // 456 mil, acima do teto de 450 mil da spec. A conta da contagem na placa: cada cópia dos
    // morceguinhos está na lista com os triângulos dela, e o molde escondido não conta)
    const { scene } = cena();
    const br = criarBrinquedosNaTela(scene, plano, { temMalha: () => true });
    br.quadro({ tNucleo: 0, noite: 0 });
    const tri = scene.meshes
      .filter((m) => m.isVisible && (m.name.startsWith('baile-carrossel') || m.name.startsWith('baile-balanco')))
      .reduce((s, m) => s + m.getTotalIndices() / 3, 0);
    console.log(`BRINQUEDOS triângulos ${tri}`);
    expect(tri).toBeLessThan(80_000);
    br.descartar();
  });

  it('de noite, a teia e as cordas do balanço (alumiadas pelas lanterninhas) escurecem menos que o resto, sem malha a mais', () => {
    const { scene } = cena();
    const br = criarBrinquedosNaTela(scene, plano, { temMalha: () => true });
    br.quadro({ tNucleo: 0, noite: 1 });
    const luzDe = (nome: string) => {
      const m = scene.getMeshByName(nome)!.material as unknown as { pluginManager?: { getPlugin(n: string): { luz?: number } | null } };
      return m.pluginManager?.getPlugin('Plastico')?.luz;
    };
    const ninho = luzDe('baile-balanco-ninho');
    const portico = luzDe('baile-balanco-portico');
    // (a luz no uniforme do plástico: o pórtico de madeira escurece 0,38, o balanço só LUZ_NO_BALANCO)
    expect(portico).toBeCloseTo(0.62, 2);
    expect(ninho).toBeCloseTo(1 - LUZ_NO_BALANCO, 2);
    expect(ninho! - portico!).toBeGreaterThan(0.2);
    // (o balanço continua uma malha só, no mesmo pêndulo)
    expect(scene.meshes.filter((m) => m.name === 'baile-balanco-ninho')).toHaveLength(1);
    br.descartar();
  });

  it('o amigo sentado aparece no lugar da conta dele, montado no morceguinho ou na beirada do balanço', () => {
    const vista: PasseiosVista = { s: { bia: [CARROSSEL_BAILE, 5, 1, 0], caio: [BALANCO_BAILE, 2, 1, 0] } };
    const a = amigoNoPasseio(plano, vista, 'bia', 7.3)!;
    expect(perto([a.x, a.y, a.z], lugarNoCarrossel(c, 5, 7.3))).toBeLessThan(1e-9);
    expect(a.juntas).toEqual(JUNTAS_PASSEIO.carrossel);
    const q = amigoNoPasseio(plano, vista, 'caio', 7.3)!;
    expect(perto([q.x, q.y, q.z], lugarNoBalanco(b, 2, 7.3))).toBeLessThan(1e-9);
    expect(q.juntas).toEqual(JUNTAS_PASSEIO.balanco);
  });
});

describe('spec 027 (T35): sair andando do carrossel e do balanço', () => {
  function montar(b0: number) {
    const m = {
      vista: null as PasseiosVista | null,
      tn: 50,
      t: 10,
      jogador: { x: c.x + c.beira + 1, y: c.y, z: c.z },
      andando: false,
      saiu: 0,
    };
    const p = criarPasseiosNaTela({
      plano,
      voce: 'ana',
      vista: () => m.vista,
      tempoNucleo: () => m.tn,
      jogador: m.jogador,
      andando: () => m.andando,
      sair: () => m.saiu++,
    });
    const andar = (s: number) => {
      for (let k = 0; k < Math.round(s / 0.05); k++) {
        m.t += 0.05;
        m.tn += 0.05;
        p.quadro(m.t);
      }
    };
    m.vista = { s: { ana: [b0, 1, m.tn, b0 === 0 ? m.tn + 3 : 0] } };
    return { m, p, andar };
  }

  for (const b0 of [CARROSSEL_BAILE, BALANCO_BAILE])
    it(`${b0 === CARROSSEL_BAILE ? 'o carrossel' : 'o balanço'}: segurando o controle ao sentar não desce; solto e empurrado meio segundo, pede uma vez`, () => {
      const { m, p, andar } = montar(b0);
      // sentou com o controle empurrado (ela vinha andando): segue sentada
      m.andando = true;
      andar(DURA_SENTAR + 1);
      expect(p.noLugar()).toBe(true);
      expect(m.saiu).toBe(0);
      // soltou; empurra um tico (menos de meio segundo): nada
      m.andando = false;
      andar(0.3);
      m.andando = true;
      andar(SEGURAR_PARA_SAIR - 0.2);
      m.andando = false;
      andar(0.2);
      expect(m.saiu).toBe(0);
      // empurra meio segundo: pede para sair, uma vez só
      m.andando = true;
      andar(SEGURAR_PARA_SAIR + 0.6);
      expect(m.saiu).toBe(1);
    });

  // revisão de 7 dez: a barra da saia de princesa e o chapéu alto subiam até as cordas no
  // pulinho; revisão de 8 dez: no carrossel, na reverência a cabeça entrava no varão
  for (const b0 of [BALANCO_BAILE, CARROSSEL_BAILE])
    for (const g of b0 === CARROSSEL_BAILE ? (['comemorar', 'reverencia'] as const) : (['comemorar'] as const))
      it(`${b0 === BALANCO_BAILE ? 'no balanço' : 'no carrossel'}, no ${g}, só os braços fazem o gesto (o corpo não pula${b0 === CARROSSEL_BAILE ? ' nem se dobra' : ''}), pelo animador de verdade, na tela dela e na do amigo, e acabado o gesto tudo volta a ser como sem gesto`, () => {
        const { m, p, andar } = montar(b0);
        andar(DURA_SENTAR + 1);
        expect(p.noLugar()).toBe(true);
        const mov = { velocidadeHoriz: 0, correndo: false, noChao: true, voando: false };
        const dela = criarAnimador();
        const doAmigo = criarAnimador();
        // (a mesma, sem gesto nenhum: o mesmo respirar da cabeça, quadro a quadro)
        const semGesto = criarAnimador();
        const corpo = (q: Pose) => [q.corpoY ?? q.tronco, q.troncoX ?? 0, q.troncoY ?? 0, q.troncoZ ?? 0, q.cabeca];
        // a pose de sentada, como a cena põe: o animador (com a camada do gesto), depois o passeio
        const quadro = () => {
          andar(0.05);
          const a = amigoNoPasseio(plano, m.vista, 'ana', m.tn)!;
          const minha = p.pose(dela.atualizar(0.05, mov), gestoDoAnimador(dela) !== null);
          const amigo = aplicarJuntas(doAmigo.atualizar(0.05, mov), gestoDoAnimador(doAmigo) !== null ? a.juntasComGesto : a.juntas, 1);
          const ref = p.pose(semGesto.atualizar(0.05, mov), false);
          const r = corpo(ref);
          const dif = (q: Pose) => Math.max(...corpo(q).map((v, i) => Math.abs(v - r[i])));
          return { minha: dif(minha), amigo: dif(amigo), braco: Math.abs((minha.bracoDireitoAbre ?? 0) - (ref.bracoDireitoAbre ?? 0)) };
        };
        for (let k = 0; k < 10; k++) quadro();
        fazerGesto(dela, g);
        fazerGesto(doAmigo, g);
        let mexe = 0;
        let braco = 0;
        for (let k = 0; k < 50; k++) {
          const q = quadro();
          mexe = Math.max(mexe, q.minha, q.amigo);
          braco = Math.max(braco, q.braco);
        }
        // (os braços fizeram o gesto)
        expect(braco).toBeGreaterThan(0.5);
        if (b0 === CARROSSEL_BAILE || g === 'comemorar') expect(mexe).toBeLessThan(1e-9);
        // o gesto acabou: como sem gesto
        for (let k = 0; k < 10; k++) quadro();
        expect(gestoDoAnimador(dela)).toBeNull();
        const depois = quadro();
        expect(depois.minha).toBeLessThan(1e-9);
        expect(depois.amigo).toBeLessThan(1e-9);
      });

  it('no carrossel a câmera vai junto do morceguinho, de fora e por baixo do toldo, e devolve o zoom ao descer', () => {
    const cam = { yaw: 0.3, pitch: 0.55, zoom: ZOOM_TOQUE_EM_PE, mexeu: -100 };
    const m = { vista: null as PasseiosVista | null, tn: 50, t: 10, jogador: { x: c.x + c.beira + 1, y: c.y, z: c.z } };
    const p = criarPasseiosNaTela({
      plano,
      voce: 'ana',
      vista: () => m.vista,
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
        zoom: () => cam.zoom,
        definirZoom: (z) => void (cam.zoom = z),
      },
    });
    const andar = (s: number) => {
      for (let k = 0; k < Math.round(s / 0.05); k++) {
        m.t += 0.05;
        m.tn += 0.05;
        p.quadro(m.t);
      }
    };
    m.vista = { s: { ana: [CARROSSEL_BAILE, 3, m.tn, 0] } };
    andar(DURA_SENTAR + 2.5);
    expect(p.noLugar()).toBe(true);
    const l = lugarNoCarrossel(c, 3, m.tn);
    const dif = (a: number, q: number) => Math.atan2(Math.sin(a - q), Math.cos(a - q));
    // (vai atrás do morceguinho, que anda: fica para trás o giro dele dividido pela pressa de seguir)
    const atraso = (2 * Math.PI) / VOLTA_CARROSSEL_BAILE / SEGUE_NO_CARROSSEL;
    // (sem `deitada`: a tela em pé, a câmera mais de lado)
    // (o olhar é o da volta: o corpo dela vira `GIRO_MORCEGO` para fora com o morceguinho)
    expect(Math.abs(dif(cam.yaw, l.yaw - GIRO_MORCEGO + INCLINA_EM_PE_NO_CARROSSEL - atraso))).toBeLessThan(0.03);
    expect(cam.pitch).toBeCloseTo(PITCH_NO_CARROSSEL_BAILE, 2);
    expect(cam.zoom).toBeGreaterThanOrEqual(ZOOM_NO_CARROSSEL);
    // a criança arrasta o dedo: a câmera é dela por um tempo (não segue)
    cam.mexeu = m.t;
    cam.yaw += 1.5;
    const dela = cam.yaw;
    andar(1);
    expect(cam.yaw).toBe(dela);
    // desceu: o zoom de antes volta
    m.vista = { s: {} };
    andar(DURA_DESCER + 0.2);
    expect(p.noLugar()).toBe(false);
    expect(cam.zoom).toBe(ZOOM_TOQUE_EM_PE);
    // num aparelho lento (2 quadros por segundo) o olhar também desce até passar por baixo do toldo
    // (portão visual da parte 3: e a câmera também segue o morceguinho, pelo relógio; antes ela
    // ficava quase meia volta para trás e olhava para dentro, colada no mastro)
    cam.pitch = 0.55;
    cam.mexeu = -100;
    cam.yaw += 2;
    m.vista = { s: { ana: [CARROSSEL_BAILE, 4, m.tn, 0] } };
    for (let k = 0; k < 2 * (DURA_SENTAR + 2); k++) {
      m.t += 0.5;
      m.tn += 0.5;
      p.quadro(m.t);
    }
    expect(p.noLugar()).toBe(true);
    expect(cam.pitch).toBeCloseTo(PITCH_NO_CARROSSEL_BAILE, 6);
    const l4 = lugarNoCarrossel(c, 4, m.tn);
    expect(Math.abs(dif(cam.yaw, l4.yaw - GIRO_MORCEGO + INCLINA_EM_PE_NO_CARROSSEL))).toBeLessThan(0.15);
  });

  it('no computador (o pivô mais alto), montada no carrossel a vista baixa até a do celular e volta ao descer; na tela deitada, um tico mais; no celular em pé, nada', () => {
    const casos = [ALTURA_PIVO, ALTURA_PIVO_TOQUE].flatMap((h) => [false, true].map((d) => [h, d] as const));
    for (const [alturaPivo, deitada] of casos) {
      const cam = { yaw: 0.3, pitch: 0.55, zoom: ZOOM_PADRAO, mexeu: -100, vista: 0, chamadas: 0 };
      const m = { vista: null as PasseiosVista | null, tn: 50, t: 10, jogador: { x: c.x + c.beira + 1, y: c.y, z: c.z } };
      const p = criarPasseiosNaTela({
        plano,
        voce: 'ana',
        vista: () => m.vista,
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
          zoom: () => cam.zoom,
          definirZoom: (z) => void (cam.zoom = z),
          alturaPivo: () => alturaPivo,
          deitada: () => deitada,
          baixarVista: (k) => {
            cam.vista = k;
            cam.chamadas++;
          },
        },
      });
      const andar = (s: number) => {
        for (let k = 0; k < Math.round(s / 0.05); k++) {
          m.t += 0.05;
          m.tn += 0.05;
          p.quadro(m.t);
        }
      };
      m.vista = { s: { ana: [CARROSSEL_BAILE, 3, m.tn, 0] } };
      andar(DURA_SENTAR + 2.5);
      expect(p.noLugar()).toBe(true);
      // o olhar é o do celular, e o pivô de verdade (com a vista baixada), na altura do do celular;
      // na tela deitada, `VISTA_DEITADA_NO_CARROSSEL` vezes a distância abaixo dela (a barra dos
      // itens não tapa o morceguinho)
      expect(cam.pitch).toBeCloseTo(PITCH_NO_CARROSSEL_BAILE, 2);
      const extra = deitada ? VISTA_DEITADA_NO_CARROSSEL * cam.zoom : 0;
      expect(alturaPivo - cam.vista * cam.zoom).toBeCloseTo(ALTURA_PIVO_TOQUE - extra, 6);
      if (alturaPivo === ALTURA_PIVO_TOQUE && !deitada) expect(cam.chamadas).toBe(0);
      // desceu: a vista volta
      m.vista = { s: {} };
      andar(DURA_DESCER + 0.2);
      expect(p.noLugar()).toBe(false);
      expect(cam.vista).toBe(0);
    }
  });

  it('a linha da câmera montada até a criança passa por baixo da beirada do toldo e longe do mastro, no computador e no celular', () => {
    const yBeira = c.y + TOLDO_CARROSSEL - 0.6;
    const rBeira = c.beira + 0.15 + 0.25; // (com as bolinhas do babado)
    // (portão visual da parte 3: no computador as bolinhas do babado ficavam logo acima da lente e
    // tomavam o terço de cima da tela: perto do babado, a câmera fica bem abaixo delas)
    const baixoBabado = yBeira - 0.1 - 0.24 * 0.75;
    const piorBabado = new Map<number, number>();
    // (na tela deitada e na em pé, as duas quase do lado de fora dela: lista de depois da 027)
    for (const inclina of [INCLINA_DEITADA_NO_CARROSSEL_BAILE, INCLINA_EM_PE_NO_CARROSSEL])
    for (const alturaPivo of [ALTURA_PIVO, ALTURA_PIVO_TOQUE])
      // (deitada, a câmera começa mais perto: `ZOOM_DEITADA_NO_CARROSSEL`)
      for (const zoom of [ZOOM_DEITADA_NO_CARROSSEL, ZOOM_NO_CARROSSEL, ZOOM_TOQUE_EM_PE, 7])
        for (let t = 0; t < VOLTA_CARROSSEL_BAILE * 2; t += 0.4) {
          const l = lugarNoCarrossel(c, 2, t);
          // (seguindo, ela fica um tico para trás do giro: as duas pontas)
          const atraso = t < VOLTA_CARROSSEL_BAILE ? 0 : (2 * Math.PI) / VOLTA_CARROSSEL_BAILE / SEGUE_NO_CARROSSEL;
          const yaw = l.yaw - GIRO_MORCEGO + inclina - atraso;
          const pitch = PITCH_NO_CARROSSEL_BAILE;
          // o pivô da órbita: nos olhos de quem está em pé, um tico acima, e o ombro à direita; no
          // computador, a vista inteira baixa `vistaNoCarrossel` vezes a distância
          const pv = [
            l.x + Math.cos(yaw) * LADO_OMBRO,
            l.y + ALTURA_OLHOS + alturaPivo - vistaNoCarrossel(alturaPivo, zoom) * zoom,
            l.z - Math.sin(yaw) * LADO_OMBRO,
          ];
          const f = [Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
          for (let k = 0; k <= 40; k++) {
            const s = (zoom * k) / 40;
            const x = pv[0] - f[0] * s;
            const y = pv[1] - f[1] * s;
            const z = pv[2] - f[2] * s;
            const r = Math.hypot(x - c.x, z - c.z);
            const onde = `pivô ${alturaPivo}, zoom ${zoom}, t ${t.toFixed(1)}, ${s.toFixed(2)} atrás`;
            if (r < rBeira) expect(y, onde).toBeLessThan(yBeira - 0.12);
            expect(r, onde).toBeGreaterThan(RAIO_DO_MASTRO_BAILE);
            // (a câmera fica uns 2,3 blocos para fora do babado: na altura dele, as bolinhas mais
            // perto passavam pelo meio de cima da tela)
            if (k === 40 && r < c.beira + 0.15 + 3)
              piorBabado.set(alturaPivo, Math.min(piorBabado.get(alturaPivo) ?? Infinity, baixoBabado - y));
          }
        }
    console.log(`BABADO: a câmera perto do babado fica abaixo dele ${[...piorBabado].map(([h, v]) => `${v.toFixed(2)} (pivô ${h})`).join(', ')}`);
    // (na altura do celular, que passou no portão; antes, no computador, ficava 0,25 acima)
    for (const v of piorBabado.values()) expect(v).toBeGreaterThan(0.25);
  });

  it('no trem, empurrar o controle nunca desce (ele dá a volta)', () => {
    const { m, p, andar } = montar(0);
    m.vista = { tr: m.tn, s: { ana: [0, 1, m.tn, m.tn] } };
    andar(DURA_SENTAR + 0.5);
    expect(p.noLugar()).toBe(true);
    m.andando = false;
    andar(0.3);
    m.andando = true;
    andar(3);
    expect(m.saiu).toBe(0);
  });
});
