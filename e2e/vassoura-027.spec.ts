import { expect, test, type Browser, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { criarMundo, TAMANHOS, type Tamanho } from './guia-palco';
import { fotoSemPiscar } from './sem-piscar';

/**
 * Spec 027, parte 3 (T32): a vassoura-patinete no jogo de verdade.
 *
 * - **A conferência** (sempre, no celular em pé): um toque no porta-vassouras da varanda da Vovó
 *   pega a vassoura (ela acende debaixo dos pés, sem refazer o boneco), dentro da casa ela vai
 *   para a mão e volta aos pés na porta, outro toque no porta-vassouras devolve, e o "Guardar
 *   vassoura" da roda também guarda.
 * - **As fotos** (só com `FOTOS_VASSOURA`, na placa, com `E2E_MODO_TESTE=0`): a Bruxinha na
 *   vassoura de 3/4 de frente, parada e andando (o rastro de estrelinhas), de dia e de noite, e
 *   a vassoura na mão dentro da casa, em `capturas-027/parte3/t32/<tela>`:
 *
 *   E2E_MODO_TESTE=0 E2E_ENV="-e FOTOS_VASSOURA=empe,deitado,pc" scripts/e2e-gpu.sh e2e/vassoura-027.spec.ts --workers 1 --trace off
 */
declare const process: { env: Record<string, string | undefined> };
const FOTOS = (process.env.FOTOS_VASSOURA ?? '').split(',').filter(Boolean) as Tamanho[];
const PASTA = process.env.VASSOURA_PASTA ?? 'capturas-027/parte3/t32';
const DIA = 0.42;
const NOITE = 0.96;
type V3 = [number, number, number];

async function abrir(browser: Browser, tamanho: Tamanho, id: string): Promise<Page> {
  const page = await (await browser.newContext(TAMANHOS[tamanho])).newPage();
  page.on('pageerror', (e) => console.log(`erro na página: ${String(e)}`));
  await page.addInitScript(() => {
    try {
      localStorage.setItem('terrario:config', JSON.stringify({ distancia: 4, mostrarFps: false, mostrarAtalhos: false, qualidade: 'alta' }));
    } catch {
      // sem armazenamento
    }
  });
  await criarMundo(page, id, 'noite-das-fantasias', {}, 1337);
  await page.goto(`/?mundo=${id}${tamanho === 'pc' ? '&escala=1' : ''}`);
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 240_000 });
  await page.evaluate((h) => {
    document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
    const e = window.__brumaluz!;
    e.pausarDia = true;
    e.hora = h;
    e.definirClima?.('limpo');
    (window as unknown as { __almaUi?: { hud: { fechar(): void } } }).__almaUi?.hud.fechar();
    // a câmera das fotos: presa à criança (de 3/4 de frente, ela andando também), ou solta
    const w = window as unknown as { __camVassoura: { d: number[]; a: number[]; fov: number } | null };
    w.__camVassoura = null;
    const scene = e.cenaBabylon!();
    // (portão visual da parte 3: com a câmera da foto solta, o contorno claro do bloco que a mira
    // da criança marca, uma abóbora no caminho dela andando, aparecia como um retângulo claro em
    // volta da abóbora, de noite. No jogo ele fica na frente da mira; na foto de fora, sai, como nas
    // fotos dos moradores)
    scene.onBeforeRenderObservable.add(() => {
      if (!w.__camVassoura) return;
      for (const m of scene.meshes) if (m.name === 'destaque') m.isVisible = false;
    });
    scene.onBeforeCameraRenderObservable.add((cam) => {
      const f = w.__camVassoura;
      if (!f) return;
      const p = e.jogadorPes!();
      const c = cam as unknown as {
        fov: number;
        position: { set(x: number, y: number, z: number): void; clone(): { set(x: number, y: number, z: number): unknown } };
        setTarget(v: unknown): void;
        getViewMatrix(f: boolean): unknown;
      };
      c.fov = f.fov;
      c.position.set(p[0] + f.d[0], p[1] + f.d[1], p[2] + f.d[2]);
      const alvo = c.position.clone();
      alvo.set(p[0] + f.a[0], p[1] + f.a[1], p[2] + f.a[2]);
      c.setTarget(alvo);
      c.getViewMatrix(true);
      scene.updateTransformMatrix(true);
    });
  }, DIA);
  await page.addStyleTag({ content: '.toast-area, .dica-mira { display: none !important; }' });
  return page;
}

const estado = (page: Page) =>
  page.evaluate(() => {
    const e = window.__brumaluz!;
    return {
      vassoura: !!e.personagem!.aparencia().vassoura,
      desenho: e.vassouraNoDesenho?.() ?? null,
      trocas: e.vassouraTrocas ?? 0,
      refeito: e.bonecoRefeito ?? 0,
    };
  });

/** A criança em (x, z) olhando para `yaw` (a câmera do jogo vai atrás dela). */
async function criancaEm(page: Page, x: number, y: number, z: number, yaw: number, pitch = 0.35) {
  await page.evaluate(
    ({ x, y, z, yaw, pitch }) => {
      const e = window.__brumaluz!;
      e.teleportar!(x, z, y);
      e.apontar!(yaw, pitch);
    },
    { x, y, z, yaw, pitch },
  );
}

/** O porta-vassouras e o lugar da criança na frente dele (do lado da varanda, de frente para ele). */
async function portaVassouras(page: Page) {
  return page.evaluate(() => {
    const b = window.__brumaluz!.baile!() as unknown as { pontos: { portaVassouras: V3 }; dentro: { salas: { vovo: { fundo: [number, number] } } } };
    const [x, y, z] = b.pontos.portaVassouras;
    const [fx, fz] = b.dentro.salas.vovo.fundo;
    return { x, y, z, fx, fz };
  });
}

/** Toca no porta-vassouras na tela (o dedo no meio das vassourinhas). */
async function tocarPortaVassouras(page: Page) {
  const p = await portaVassouras(page);
  await page.evaluate((p) => window.__brumaluz!.mirarPonto!(p.x, p.y + 1, p.z), p);
  await page.waitForTimeout(600);
  const t = await page.evaluate((p) => window.__brumaluz!.telaDoPonto!(p.x, p.y + 1.1, p.z), p);
  expect(t).not.toBeNull();
  await page.touchscreen.tap(t!.x, t!.y);
}

test('a vassoura: pega e devolve no porta-vassouras, vai para a mão dentro da casa e a roda guarda', async ({ browser }) => {
  test.setTimeout(600_000);
  const page = await abrir(browser, 'empe', 'vassoura-027');
  const p = await portaVassouras(page);
  // na varanda, 2 blocos na frente do porta-vassouras, de frente para ele
  const [px, pz] = [p.x - p.fx * 2, p.z - p.fz * 2];
  const olhar = Math.atan2(p.fx, p.fz);
  await criancaEm(page, px, p.y, pz, olhar);
  await page.waitForTimeout(4000);
  const antes = await estado(page);
  expect(antes.vassoura).toBe(false);
  expect(antes.desenho).toBeNull();
  // um toque pega: a vassoura acende debaixo dos pés, sem refazer o boneco
  await tocarPortaVassouras(page);
  await page.waitForFunction((n) => (window.__brumaluz!.vassouraTrocas ?? 0) > n, antes.trocas, { timeout: 10_000 });
  let agora = await estado(page);
  expect(agora).toMatchObject({ vassoura: true, desenho: 'pes', refeito: antes.refeito });
  // de vassoura, a primeira pessoa sai (conta como montada: a câmera é a de fora)
  await page.waitForFunction(() => window.__brumaluz!.primeiraPessoa?.propria() === 'montada', undefined, { timeout: 5_000 });
  // dentro da casa da Vovó, a vassoura vai para a mão; na porta, volta aos pés
  const sala = await page.evaluate(() => (window.__brumaluz!.baile!() as unknown as { dentro: { salas: { vovo: { x0: number; x1: number; z0: number; z1: number; y: number } } } }).dentro.salas.vovo);
  await criancaEm(page, (sala.x0 + sala.x1 + 1) / 2, sala.y, (sala.z0 + sala.z1 + 1) / 2, olhar);
  await page.waitForFunction(() => window.__brumaluz!.vassouraNoDesenho?.() === 'mao', undefined, { timeout: 10_000 });
  await criancaEm(page, px, p.y, pz, olhar);
  await page.waitForFunction(() => window.__brumaluz!.vassouraNoDesenho?.() === 'pes', undefined, { timeout: 10_000 });
  expect((await estado(page)).refeito).toBe(antes.refeito);
  // outro toque devolve
  await page.waitForTimeout(800);
  await tocarPortaVassouras(page);
  await page.waitForFunction(() => !window.__brumaluz!.personagem!.aparencia().vassoura, undefined, { timeout: 10_000 });
  agora = await estado(page);
  expect(agora).toMatchObject({ vassoura: false, desenho: null, refeito: antes.refeito });
  // pega de novo e guarda pela roda (o mesmo que o "Guardar vassoura" faz)
  await page.evaluate(() => window.__brumaluz!.baileVassoura!(true));
  expect((await estado(page)).desenho).toBe('pes');
  await page.evaluate(() => window.__brumaluz!.baileVassoura!(false));
  agora = await estado(page);
  expect(agora).toMatchObject({ vassoura: false, desenho: null, refeito: antes.refeito });
  await page.context().close();
});

for (const tela of FOTOS)
  test(`fotos da vassoura (${tela})`, async ({ browser }) => {
    test.setTimeout(900_000);
    const page = await abrir(browser, tela, `vassoura-027-${tela}`);
    const pasta = `${PASTA}/${tela === 'pc' ? 'computador' : tela}`;
    mkdirSync(pasta, { recursive: true });
    const foto = async (nome: string, espera = 1200) => {
      await page.waitForTimeout(espera);
      await fotoSemPiscar(page, `${pasta}/${nome}.jpg`);
      console.log(`FOTO ${pasta}/${nome}`);
    };
    const camera = (d: V3 | null, a: V3 = [0, 0.6, 0], fov = 0.9) =>
      page.evaluate(
        ({ d, a, fov }) => {
          (window as unknown as { __camVassoura: unknown }).__camVassoura = d ? { d, a, fov } : null;
        },
        { d, a, fov },
      );
    // (portão visual da parte 3) o porta-vassouras na varanda da Vovó, com a criança chegando
    // nele, sem fantasia (o chapéu de bruxa tapava as vassourinhas): ela 1 bloco na frente e 1,2
    // do lado aberto da varanda (do outro, a parede e a cerca chegavam a câmera do jogo nela, que
    // ficava apagadinha), e a câmera 2,6 atrás dela, de cima, mirando entre os dois (a câmera do
    // jogo, atrás da cabeça, tapava o porta-vassouras e pegava a coluna da cerca de perto), de dia
    // e de noite
    const pv = await portaVassouras(page);
    // (o lado aberto da varanda, à direita de quem olha para o porta-vassouras)
    const [rx, rz] = [pv.fz, -pv.fx];
    const abertura = tela === 'empe' ? 1.25 : 0.9;
    for (const [h, nome] of [
      [DIA, 'dia'],
      [NOITE, 'noite'],
    ] as const) {
      await page.evaluate((h) => {
        window.__brumaluz!.hora = h;
      }, h);
      await criancaEm(page, pv.x - pv.fx + rx * 1.2, pv.y, pv.z - pv.fz + rz * 1.2, Math.atan2(pv.fx, pv.fz));
      // (portão visual da parte 3, M7: de trás, a câmera caía em cima do caldeirão da varanda, com
      // a tampa dele enorme na lente e a nuca dela colada. Agora de três quartos, do lado aberto da
      // varanda: o lugar livre, com nada a menos de 0,6 bloco da lente)
      // (portão visual da parte 3: de 2,4 para o lado e 1,2 para trás dela, a linha da lente até o
      // porta-vassouras passava pela nuca. Agora a câmera fica do lado, um tico na frente dela: ela
      // de perfil, chegando, e o porta-vassouras livre, conferido pelos raios até ele)
      // (acabamentos da parte 3: em pé, a tela estreita, a nuca dela, a 2,6 da lente, enchia o
      // lado esquerdo da foto. Em pé, primeiro a câmera mais na frente dela, de três quartos pela
      // frente: o rosto chegando e ela menor, com o porta-vassouras do lado)
      let livre = Infinity;
      let tapado: string[] = [];
      for (const [lado, atras, alto] of [
        ...(tela === 'empe'
          ? ([
              // (bem na frente dela e para o lado, a uns 4 blocos: o rosto chegando e ela menor;
              // a mira mais perto do porta-vassouras, para ele entrar inteiro)
              [3.0, -2.6, 2.2],
              [2.8, -2.4, 2.1],
              [2.6, -2.2, 2.0],
            ] as const)
          : []),
        [2.6, -0.2, 1.8],
        [2.4, 0.3, 1.9],
        [3.0, -0.6, 2.0],
        [2.0, -0.4, 1.6],
      ] as const) {
        const [mf, mr] = tela === 'empe' && atras < -1 ? [0.6, 0.62] : [0.5, 0.5];
        await camera(
          [rx * lado - pv.fx * atras, alto, rz * lado - pv.fz * atras],
          [pv.fx * mf - rx * mr, 0.8, pv.fz * mf - rz * mr],
          abertura,
        );
        await page.waitForTimeout(600);
        livre = await page.evaluate(() => {
          type Malha = { name: string; isEnabled(): boolean; isVisible: boolean; visibility: number; material?: { alpha?: number } | null };
          const scene = window.__brumaluz!.cenaBabylon!() as unknown as {
            activeCamera: unknown;
            createPickingRay(x: number, y: number, m: null, c: unknown): unknown;
            pickWithRay(r: unknown, f: (m: Malha) => boolean): { hit: boolean; distance: number } | null;
            getEngine(): { getRenderWidth(): number; getRenderHeight(): number; getHardwareScalingLevel(): number };
          };
          // (o `createPickingRay` divide pela escala do desenho: a grade vai na escala da página)
          const k = scene.getEngine().getHardwareScalingLevel();
          const W = scene.getEngine().getRenderWidth() * k;
          const H = scene.getEngine().getRenderHeight() * k;
          let m = Infinity;
          for (let i = 0; i < 5; i++)
            for (let j = 0; j < 5; j++) {
              const h = scene.pickWithRay(scene.createPickingRay(W * (0.1 + 0.2 * i), H * (0.1 + 0.2 * j), null, scene.activeCamera), (k) =>
                k.isEnabled() && k.isVisible && k.visibility > 0.5 && !k.name.startsWith('personagem') && (k.material?.alpha ?? 1) > 0.99,
              );
              if (h?.hit) m = Math.min(m, h.distance);
            }
          return m;
        });
        // (e nada, nem ela, entre a lente e o porta-vassouras: o pé, o meio e as vassourinhas)
        tapado = await page.evaluate((pv) => {
          type Malha = { name: string; isEnabled(): boolean; isVisible: boolean; visibility: number; material?: { alpha?: number } | null };
          type Raio = { origin: { x: number; y: number; z: number }; direction: { x: number; y: number; z: number }; length: number };
          const scene = window.__brumaluz!.cenaBabylon!() as unknown as {
            activeCamera: { getForwardRay(n: number): Raio; globalPosition: { x: number; y: number; z: number } };
            pickWithRay(r: Raio, f: (m: Malha) => boolean): { hit: boolean; distance: number; pickedMesh: Malha | null } | null;
          };
          const o = scene.activeCamera.globalPosition;
          const fora: string[] = [];
          for (const alto of [0.35, 0.75, 1.1]) {
            const q = [pv.x, pv.y + alto, pv.z];
            const d = Math.hypot(q[0] - o.x, q[1] - o.y, q[2] - o.z);
            const r = scene.activeCamera.getForwardRay(1);
            Object.assign(r.origin, { x: o.x, y: o.y, z: o.z });
            Object.assign(r.direction, { x: (q[0] - o.x) / d, y: (q[1] - o.y) / d, z: (q[2] - o.z) / d });
            r.length = d;
            const h = scene.pickWithRay(r, (k) => k.isEnabled() && k.isVisible && k.visibility > 0.5 && (k.material?.alpha ?? 1) > 0.99);
            if (h?.hit && h.distance < d - 0.35) fora.push(`${alto}: ${h.pickedMesh?.name} a ${h.distance.toFixed(2)} de ${d.toFixed(2)}`);
          }
          return fora;
        }, pv);
        console.log(`PORTA-VASSOURAS ${tela} ${nome} lado ${lado}: a coisa mais perto da lente a ${livre.toFixed(2)}; tapado ${JSON.stringify(tapado)}`);
        if (livre >= 0.6 && !tapado.length) break;
      }
      expect(livre, 'porta-vassouras: nada encostado na lente').toBeGreaterThanOrEqual(0.6);
      expect(tapado, 'porta-vassouras: nada na frente dele').toEqual([]);
      await foto(`porta-vassouras-${nome}`, 2500);
      await camera(null);
    }
    // (só o porta-vassouras, com `VASSOURA_SO_PORTA`: as fotos de um acabamento só dele)
    if (process.env.VASSOURA_SO_PORTA) {
      await page.context().close();
      return;
    }
    // a Bruxinha, na praça (a pedrinha lilás), de vassoura
    await page.evaluate(() => window.__brumaluz!.personagem!.definir({ fantasia: { id: 'bruxinha-festa', cor: 0 } } as never));
    const n = await page.evaluate(() => {
      const b = window.__brumaluz!.baile!() as unknown as { nascimento: { x: number; z: number }; h: number };
      return { x: b.nascimento.x, z: b.nascimento.z - 4, y: b.h + 1 };
    });
    const yaw = 0.6;
    await criancaEm(page, n.x, n.y, n.z, yaw);
    await page.waitForTimeout(5000);
    await page.evaluate(() => window.__brumaluz!.baileVassoura!(true));
    // a câmera de 3/4 pela frente dela (a frente é a direção do olhar), um tico de cima
    const [sx, cz] = [Math.sin(yaw), Math.cos(yaw)];
    // (em pé, a tela estreita: mais longe, para caber a criança inteira com a vassoura)
    const longe = tela === 'empe' ? 5.6 : 4.2;
    const frente: V3 = [sx * longe + cz * longe * 0.62, 1.7, cz * longe - sx * longe * 0.62];
    for (const [h, nome] of [
      [DIA, 'dia'],
      [NOITE, 'noite'],
    ] as const) {
      await page.evaluate((h) => {
        window.__brumaluz!.hora = h;
      }, h);
      await criancaEm(page, n.x, n.y, n.z, yaw);
      await camera(frente, [0, 0.75, 0]);
      await foto(`parada-${nome}`, 2000);
      // andando na pedrinha (o impulso e o rastro de estrelinhas)
      await page.keyboard.down('KeyW');
      await foto(`andando-${nome}`, 1300);
      await page.keyboard.up('KeyW');
      await camera(null);
    }
    // a vassoura na mão, dentro da casa da Vovó (de noite: o lampião aceso lá dentro)
    const sala = await page.evaluate(() => (window.__brumaluz!.baile!() as unknown as { dentro: { salas: { vovo: { x0: number; x1: number; z0: number; z1: number; y: number; fundo: [number, number] } } } }).dentro.salas.vovo);
    const olharFundo = Math.atan2(sala.fundo[0], sala.fundo[1]);
    await criancaEm(page, (sala.x0 + sala.x1 + 1) / 2, sala.y, (sala.z0 + sala.z1 + 1) / 2, olharFundo + Math.PI / 2);
    await page.waitForFunction(() => window.__brumaluz!.vassouraNoDesenho?.() === 'mao', undefined, { timeout: 10_000 });
    await foto('na-mao-dentro-noite', 2600);
    await page.context().close();
  });
