import { expect, test, type Browser, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { criarMundo, TAMANHOS, type Tamanho } from './guia-palco';
import { escolherNaRoleta } from './roleta-palco';
import { fotoSemPiscar } from './sem-piscar';
import { aparenciaPadrao, aplicarCorpo } from '../src/personagem/aparencia';
import { tunelDoTrem } from '../src/jogo/tremBaile';

/**
 * Spec 027, parte 3 (T35): o carrossel de morcegos e o balanço de teia no jogo de verdade (Noite
 * das Fantasias, semente 1337).
 *
 * - **A conferência** (sempre; em pé e no computador): perto do carrossel, um toque de verdade num
 *   morceguinho (o dedo na tela, o clique no computador) senta; ela gira junto, montada; empurrar
 *   o controle desce para fora. Perto do balanço, um toque nele senta; ela vai e vem junto; o
 *   "Sair do brinquedo" desce pela frente ou por trás, fora do vai e vem.
 * - **As fotos** (só com `FOTOS_BRINQUEDOS`, com `E2E_MODO_TESTE=0`): os dois juntos, o carrossel
 *   e o balanço com a criança (de fora e pela câmera do jogo), de dia e de noite, e de perto, em
 *   `capturas-027/parte3/t35/<tela>`:
 *
 *   E2E_MODO_TESTE=0 E2E_ENV="-e FOTOS_BRINQUEDOS=empe,deitado,pc" scripts/e2e-gpu.sh e2e/brinquedos-027.spec.ts --workers 1 --trace off
 *
 * - **Os vídeos** (só com `VIDEO_BRINQUEDOS=1`): a criança montada no carrossel e sentada no
 *   balanço, de fora, no computador, quadro a quadro em `capturas-027/parte3/t35/video-quadros/`
 *   (o mp4 sai pelo ffmpeg). O mundo da criança fica pausado (a aba "escondida") enquanto o relógio
 *   do vídeo anda: desenhando por software, um quadro leva segundos.
 * - **As contagens** (só com `CONTAGEM_BRINQUEDOS=1`): as chamadas de desenho e os triângulos
 *   olhando da estação os dois brinquedos e o laço, com o trem passando.
 */
declare const process: { env: Record<string, string | undefined> };
const FOTOS = (process.env.FOTOS_BRINQUEDOS ?? '').split(',').filter(Boolean) as Tamanho[];
const PASTA = process.env.BRINQUEDOS_PASTA ?? 'capturas-027/parte3/t35';
const DIA = 0.42;
const NOITE = 0.96;
type V3 = [number, number, number];
interface Planos {
  carrossel: { x: number; y: number; z: number; raio: number; beira: number };
  balanco: { x: number; y: number; z: number; meiaViga: number; alto: number; corda: number; raio: number };
  trem: { trilho: { cx: number; cz: number; y: number; meio: number; raio: number }; saida: V3 };
}
interface NaTela {
  carrossel: { visivel: boolean; giro: number; morcegos: V3[] };
  balanco: { visivel: boolean; angulo: number; assento: V3; lugares: V3[] };
}

async function abrir(browser: Browser, tamanho: Tamanho, id: string, nitido = false): Promise<Page> {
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
  await page.goto(`/?mundo=${id}${tamanho === 'pc' && nitido ? '&escala=1' : ''}`);
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 240_000 });
  await page.evaluate((h) => {
    document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
    const e = window.__brumaluz!;
    e.pausarDia = true;
    e.hora = h;
    e.definirClima?.('limpo');
    (window as unknown as { __almaUi?: { hud: { fechar(): void } } }).__almaUi?.hud.fechar();
    // a câmera das fotos e dos vídeos: solta, num lugar e olhando um ponto
    // (`segue`: a câmera de fora que acompanha a criança girando no carrossel, a cada quadro: do
    // meio `c` para ela, a `longe` do meio e na altura `y`, olhando `ay` acima dos pés dela;
    // desenhando por software, entre ler onde ela está e o quadro sair, o carrossel girava e ela
    // ficava atrás do mastro)
    const w = window as unknown as {
      __cam: { p: number[]; a: number[]; fov: number; segue?: { c: [number, number]; longe: number; y: number; ay: number; gira?: number } } | null;
      __encaixar: boolean;
    };
    w.__cam = null;
    w.__encaixar = false;
    const scene = e.cenaBabylon!();
    // a câmera do jogo nas fotos a bordo: num aparelho, a 30 quadros por segundo, ela acompanha a
    // criança girando; desenhando por software, um quadro a cada poucos segundos, ela fica para
    // trás (até 1,5 bloco, o atraso máximo) e a criança saía na beira da tela. Com `__encaixar`, a
    // cada quadro ela vai direto para a criança (o olhar continua o do jogo)
    (scene.getEngine() as unknown as { onEndFrameObservable: { add(f: () => void): void } }).onEndFrameObservable.add(() => {
      if (w.__encaixar) e.encaixarCamera?.();
    });
    scene.onBeforeCameraRenderObservable.add((cam) => {
      const f = w.__cam;
      if (!f) return;
      const c = cam as unknown as {
        fov: number;
        position: { set(x: number, y: number, z: number): void; clone(): { set(x: number, y: number, z: number): unknown } };
        setTarget(v: unknown): void;
        getViewMatrix(f: boolean): unknown;
      };
      c.fov = f.fov;
      let [pp, aa] = [f.p, f.a];
      if (f.segue) {
        const q = e.jogadorPes!();
        const s = f.segue;
        // (`gira`: a câmera desliza na volta, este tanto do rumo dela, para vê-la de três quartos)
        const ang = Math.atan2(q[0] - s.c[0], q[2] - s.c[1]) + (s.gira ?? 0);
        pp = [s.c[0] + Math.sin(ang) * s.longe, s.y, s.c[1] + Math.cos(ang) * s.longe];
        aa = [q[0], q[1] + s.ay, q[2]];
      }
      c.position.set(pp[0], pp[1], pp[2]);
      const alvo = c.position.clone();
      alvo.set(aa[0], aa[1], aa[2]);
      c.setTarget(alvo);
      c.getViewMatrix(true);
      scene.updateTransformMatrix(true);
    });
  }, DIA);
  await page.addStyleTag({ content: '.toast-area, .dica-mira { display: none !important; }' });
  return page;
}

const planos = (page: Page) => page.evaluate(() => window.__brumaluz!.baile!()!.passeios as unknown as Planos);
const naTela = (page: Page) => page.evaluate(() => window.__brumaluz!.baileBrinquedos?.() ?? null) as Promise<NaTela | null>;
const pes = (page: Page) => page.evaluate(() => window.__brumaluz!.jogadorPes!() as V3);
const sentado = (page: Page) => page.evaluate(() => window.__brumaluz!.bailePasseios!.sentado());
/** O item da barra aparece na mão do boneco dela agora? */
const itemNaMao = (page: Page) =>
  page.evaluate(() => {
    const scene = window.__brumaluz!.cenaBabylon!() as unknown as {
      getTransformNodeByName(n: string): { getChildMeshes(d: boolean): { isEnabled(): boolean }[] } | null;
    };
    return !!scene.getTransformNodeByName('personagem-pega')?.getChildMeshes(false).some((m) => m.isEnabled());
  });

/** Vai para (x, z), no chão dos brinquedos, olhando para (ax, az), até os dois estarem desenhados. */
async function irPara(page: Page, [x, y, z]: V3, [ax, az]: [number, number]) {
  // (logo depois de descer de um passeio, a saída que o núcleo deu ainda chega e a leva de volta
  // para ela: vai de novo até ficar onde devia)
  for (let vez = 0; vez < 6; vez++) {
    await page.evaluate(
      ({ x, y, z, ax, az }) => {
        const e = window.__brumaluz!;
        e.teleportar!(x, z, y);
        e.apontar!(Math.atan2(ax - x, az - z), 0.3);
      },
      { x, y, z, ax, az },
    );
    await page.waitForTimeout(1200);
    const [px, , pz] = await pes(page);
    if (Math.hypot(px - x, pz - z) < 1) break;
  }
  await page.waitForFunction(
    () => {
      const b = window.__brumaluz!.baileBrinquedos?.();
      return !!b && b.carrossel.visivel && b.balanco.visivel;
    },
    undefined,
    { timeout: 120_000 },
  );
  await page.waitForTimeout(1500);
}

/** Toca (de verdade) no ponto `q` do mundo: o dedo no celular, o clique no computador. */
async function tocar(page: Page, tamanho: Tamanho, q: () => Promise<V3>) {
  const p0 = await q();
  await page.evaluate(([x, y, z]) => window.__brumaluz!.mirarPonto!(x, y, z), p0);
  await page.waitForFunction(
    ([x, y, z]) => {
      const t = window.__brumaluz!.telaDoPonto!(x, y, z);
      return !!t && Math.hypot(t.x - innerWidth / 2, t.y - innerHeight / 2) < Math.min(innerWidth, innerHeight) * 0.25;
    },
    p0,
    { timeout: 30_000, polling: 100 },
  );
  // (o morceguinho anda: o ponto de agora, logo antes do toque)
  const t = await page.evaluate(([x, y, z]) => window.__brumaluz!.telaDoPonto!(x, y, z), await q());
  expect(t).not.toBeNull();
  if (tamanho === 'pc') await page.mouse.click(t!.x, t!.y);
  else await page.touchscreen.tap(t!.x, t!.y);
}

for (const tela of ['empe', 'pc'] as const)
  test(`os brinquedos (${tela}): um toque no morceguinho monta, gira junto e empurrar desce; um toque no balanço senta, vai e vem e o "Sair" desce`, async ({
    browser,
  }) => {
    test.setTimeout(600_000);
    const page = await abrir(browser, tela, `brinquedos-027-${tela}`);
    const { carrossel: c, balanco: b } = await planos(page);

    // ---------------------------------------------------------------- o carrossel
    await irPara(page, [c.x + c.beira + 1.6, c.y, c.z + 0.3], [c.x, c.z]);
    expect(await sentado(page)).toBeNull();
    // (decisão do orquestrador, 7 dez: sentada num passeio da festa o item da barra sai da mão, e
    // volta ao descer; em pé, com o primeiro da barra, ele está na mão)
    await page.keyboard.press('Digit1');
    await expect.poll(() => itemNaMao(page)).toBe(true);
    // o morceguinho que passa mais perto do meio da tela
    const maisPerto = async (): Promise<V3> => {
      const e = (await naTela(page))!;
      const p = await pes(page);
      return [...e.carrossel.morcegos].sort((m, n) => Math.hypot(m[0] - p[0], m[2] - p[2]) - Math.hypot(n[0] - p[0], n[2] - p[2]))[0];
    };
    const qual = async (): Promise<V3> => {
      const m = await maisPerto();
      return [m[0], m[1] + 0.05, m[2]];
    };
    await tocar(page, tela, qual);
    await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 20_000 });
    expect(await sentado(page)).toMatchObject({ b: 'carrossel', vez: 0 });
    expect(await page.evaluate(() => window.__brumaluz!.noBrinquedo!())).toBe(true);
    await page.waitForTimeout(1000);
    expect(await itemNaMao(page)).toBe(false);
    // montada na sela do morceguinho dela, e girando junto
    const giro = async () =>
      page.evaluate(() => {
        const e = window.__brumaluz!;
        const s = e.bailePasseios!.sentado()!;
        const sela = e.baileBrinquedos!()!.carrossel.morcegos[s.i];
        return { pes: e.jogadorPes!(), sela, giro: e.baileBrinquedos!()!.carrossel.giro };
      });
    const g0 = await giro();
    expect(Math.hypot(g0.pes[0] - g0.sela[0], g0.pes[1] - g0.sela[1], g0.pes[2] - g0.sela[2])).toBeLessThan(0.35);
    await page.waitForTimeout(3000);
    const g1 = await giro();
    expect(g1.giro - g0.giro).toBeGreaterThan(0.3);
    expect(Math.hypot(g1.pes[0] - g0.pes[0], g1.pes[2] - g0.pes[2])).toBeGreaterThan(0.5);
    expect(Math.hypot(g1.pes[0] - g1.sela[0], g1.pes[1] - g1.sela[1], g1.pes[2] - g1.sela[2])).toBeLessThan(0.35);
    // empurrar o controle (solto depois de sentar) desce, para fora
    await page.keyboard.down('w');
    await page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 15_000 });
    await page.keyboard.up('w');
    await page.waitForTimeout(1500);
    const fora = await pes(page);
    const dc = Math.hypot(fora[0] - c.x, fora[2] - c.z);
    expect(dc).toBeGreaterThan(c.beira + 0.3);
    expect(dc).toBeLessThan(c.beira + 4);
    expect(Math.abs(fora[1] - c.y)).toBeLessThan(0.5);
    expect(await sentado(page)).toBeNull();
    expect(await itemNaMao(page)).toBe(true);

    // ---------------------------------------------------------------- o balanço
    await irPara(page, [b.x + 0.4, b.y, b.z + 3.4], [b.x, b.z]);
    await tocar(page, tela, async () => (await naTela(page))!.balanco.assento);
    await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 20_000 });
    expect(await sentado(page)).toMatchObject({ b: 'balanco', vez: 0 });
    await page.waitForTimeout(1000);
    expect(await itemNaMao(page)).toBe(false);
    // sentada na beirada, indo e vindo junto com o balanço
    const vai = async () =>
      page.evaluate(() => {
        const e = window.__brumaluz!;
        const s = e.bailePasseios!.sentado()!;
        return { pes: e.jogadorPes!(), lugar: e.baileBrinquedos!()!.balanco.lugares[s.i] };
      });
    let menor = Infinity;
    let maior = -Infinity;
    for (let k = 0; k < 12; k++) {
      const v = await vai();
      expect(Math.hypot(v.pes[0] - v.lugar[0], v.pes[1] - v.lugar[1], v.pes[2] - v.lugar[2])).toBeLessThan(0.35);
      menor = Math.min(menor, v.pes[2]);
      maior = Math.max(maior, v.pes[2]);
      await page.waitForTimeout(400);
    }
    expect(maior - menor).toBeGreaterThan(0.4);
    const s = (await sentado(page))!;
    if (tela === 'empe') await escolherNaRoleta(page, 'sair-brinquedo');
    else await page.evaluate(() => window.__brumaluz!.sairDoBrinquedo!());
    await page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 10_000 });
    await page.waitForTimeout(1500);
    const fb = await pes(page);
    // pela frente (o lugar 0) ou por trás (os outros dois), fora do vai e vem
    const lado = s.i === 0 ? 1 : -1;
    expect(Math.sign(fb[2] - b.z)).toBe(lado);
    expect(Math.abs(fb[2] - b.z)).toBeGreaterThan(b.raio + 1.2);
    expect(Math.abs(fb[1] - b.y)).toBeLessThan(0.5);
    expect(await itemNaMao(page)).toBe(true);
    await page.context().close();
  });

/**
 * Portão visual da parte 3: a câmera do jogo montada no carrossel, meia volta. No computador, as
 * bolinhas do babado do toldo tomavam o terço de cima da tela, e uma foto deitado saiu tampada por
 * uma coisa borrada perto da lente. Em cada quadro: a coisa mais perto da lente (raios de uma
 * grade na tela), o que estiver entre a lente e a cabeça dela, e se a lente fica do lado de fora
 * do toldo.
 */
const PERTO_DA_LENTE = 0.45;
for (const tela of ['empe', 'deitado', 'pc'] as const)
  test(`a câmera montada no carrossel (${tela}): nada encosta na lente nem tapa a criança, e ela fica fora do toldo`, async ({ browser }) => {
    test.setTimeout(600_000);
    const page = await abrir(browser, tela, `brinquedos-027-lente-${tela}`);
    const { carrossel: c } = await planos(page);
    await irPara(page, [c.x + c.beira + 1.6, c.y, c.z + 0.3], [c.x, c.z]);
    await page.evaluate(() => window.__brumaluz!.bailePasseios!.sentar(1));
    await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 30_000 });
    // (o olhar desce até passar por baixo do toldo: depois, a meia volta)
    await page.waitForTimeout(2500);
    const r = await page.evaluate(
      async ({ c }) => {
        const e = window.__brumaluz!;
        type Malha = { name: string; isEnabled(): boolean; isVisible: boolean; visibility: number; material?: { alpha?: number } | null };
        type Raio = { origin: { x: number; y: number; z: number }; direction: { x: number; y: number; z: number }; length: number };
        const scene = e.cenaBabylon!() as unknown as {
          activeCamera: { getForwardRay(n: number): Raio };
          createPickingRay(x: number, y: number, m: null, c: unknown): Raio;
          pickWithRay(r: Raio, f: (m: Malha) => boolean): { hit: boolean; distance: number; pickedMesh: Malha | null } | null;
          getEngine(): { getRenderWidth(): number; getRenderHeight(): number; getHardwareScalingLevel(): number };
        };
        const conta = (m: Malha) =>
          m.isEnabled() && m.isVisible && m.visibility > 0.5 && !m.name.startsWith('personagem') && (m.material?.alpha ?? 1) > 0.99;
        const quadro = () => new Promise<number>((r) => requestAnimationFrame(r));
        const amostras: { lente: number; perto: string; tapa: string | null; fora: number; cabeca: number; quadril: number }[] = [];
        const ini = performance.now();
        while (performance.now() - ini < 8_000) {
          await quadro();
          const s = (e as unknown as { salaBaile?: () => { camOlho: number[] } }).salaBaile?.();
          if (!s) continue;
          const cam = scene.activeCamera;
          // (o `createPickingRay` divide pela escala do desenho: a grade vai na escala da página)
          const k = scene.getEngine().getHardwareScalingLevel();
          const W = scene.getEngine().getRenderWidth() * k;
          const H = scene.getEngine().getRenderHeight() * k;
          let lente = Infinity;
          let perto = '';
          for (let i = 0; i < 5; i++)
            for (let j = 0; j < 5; j++) {
              const h = scene.pickWithRay(scene.createPickingRay(W * (0.1 + 0.2 * i), H * (0.1 + 0.2 * j), null, cam), conta);
              if (h?.hit && h.distance < lente) [lente, perto] = [h.distance, h.pickedMesh?.name ?? ''];
            }
          // as linhas da lente até a cabeça dela (o meio, dos lados e em cima e embaixo): tapa quando
          // duas ou mais batem antes (um varão fino na frente pega uma só)
          const p = e.jogadorPes!();
          const o = s.camOlho;
          const tapas: string[] = [];
          for (const [ox, oy] of [
            [0, 0],
            [0.18, 0],
            [-0.18, 0],
            [0, 0.18],
            [0, -0.18],
          ]) {
            const cab = [p[0], p[1] + 1.3 + oy, p[2]];
            const d0 = Math.hypot(cab[0] - o[0], cab[2] - o[2]) || 1;
            cab[0] += (-(cab[2] - o[2]) / d0) * ox;
            cab[2] += ((cab[0] - o[0]) / d0) * ox;
            const d = Math.hypot(cab[0] - o[0], cab[1] - o[1], cab[2] - o[2]);
            const ray = cam.getForwardRay(1);
            ray.origin.x = o[0];
            ray.origin.y = o[1];
            ray.origin.z = o[2];
            ray.direction.x = (cab[0] - o[0]) / d;
            ray.direction.y = (cab[1] - o[1]) / d;
            ray.direction.z = (cab[2] - o[2]) / d;
            ray.length = d;
            const h = scene.pickWithRay(ray, conta);
            if (h?.hit && h.distance < d - 0.45) tapas.push(`${h.pickedMesh?.name} a ${h.distance.toFixed(2)} de ${d.toFixed(2)}`);
          }
          const tapa = tapas.length >= 2 ? tapas.join('; ') : null;
          // (onde a cabeça e o quadril dela ficam na tela: a cabeça fora do terço de baixo e o
          // quadril acima da barra; no computador ela ia para baixo, atrás do varão, e o toldo
          // enchia a tela)
          const cab = e.telaDoPonto!(p[0], p[1] + 1.3, p[2]);
          const quadril = e.telaDoPonto!(p[0], p[1] + 0.55, p[2]);
          const barra = document.querySelector('.barra')?.getBoundingClientRect();
          // (quanto a lente fica do lado de fora da beirada do toldo, com o babado)
          amostras.push({
            lente,
            perto,
            tapa,
            fora: Math.hypot(o[0] - c.x, o[2] - c.z) - (c.beira + 0.15),
            cabeca: cab ? cab.y / innerHeight : 1,
            quadril: quadril && barra ? barra.top - quadril.y : -1,
          });
        }
        return amostras;
      },
      { c },
    );
    const tapados = r.filter((a) => a.tapa).map((a) => a.tapa);
    const naLente = r.filter((a) => a.lente < PERTO_DA_LENTE).map((a) => `${a.perto} a ${a.lente.toFixed(2)}`);
    console.log(
      `CARROSSEL-LENTE ${tela} ${JSON.stringify({ quadros: r.length, menor: Math.min(...r.map((a) => a.lente)).toFixed(2), fora: Math.min(...r.map((a) => a.fora)).toFixed(2), cabeca: Math.max(...r.map((a) => a.cabeca)).toFixed(2), quadril: Math.min(...r.map((a) => a.quadril)).toFixed(0), tapados: tapados.length, naLente: naLente.length, exemplos: [...tapados.slice(0, 4), ...naLente.slice(0, 4)] })}`,
    );
    // a criança no meio da tela: a cabeça até 56% da altura (medido: 0,50 nas três telas; antes, no
    // computador, 0,61) e o quadril acima da barra
    expect(Math.max(...r.map((a) => a.cabeca))).toBeLessThan(0.56);
    expect(Math.min(...r.map((a) => a.quadril))).toBeGreaterThan(0);
    expect(r.length).toBeGreaterThan(3);
    expect(tapados).toEqual([]);
    expect(naLente).toEqual([]);
    // a câmera fica do lado de fora do toldo: no computador, desenhando devagar, ela ficava para
    // trás do morceguinho, por dentro, embaixo do toldo e colada na cabeça (o toldo e as bolinhas
    // do babado tomavam o alto da tela). A altura dela, abaixo das bolinhas, é do teste da linha da
    // câmera (brinquedosNaTela)
    expect(Math.min(...r.map((a) => a.fora))).toBeGreaterThan(0.5);
    await page.context().close();
  });

// ------------------------------------------------------------------------------ as fotos
for (const tela of FOTOS)
  test(`fotos dos brinquedos (${tela})`, async ({ browser }) => {
    test.setTimeout(900_000);
    const page = await abrir(browser, tela, `brinquedos-027-fotos-${tela}`, true);
    const pasta = `${PASTA}/${tela === 'pc' ? 'computador' : tela}`;
    mkdirSync(pasta, { recursive: true });
    const foto = async (nome: string, espera = 1500) => {
      await page.waitForTimeout(espera);
      await fotoSemPiscar(page, `${pasta}/${nome}.jpg`);
      console.log(`FOTO ${pasta}/${nome}`);
    };
    const camera = (p: V3 | null, a: V3 = [0, 0, 0], fov = 0.9) =>
      page.evaluate(({ p, a, fov }) => ((window as unknown as { __cam: unknown }).__cam = p ? { p, a, fov } : null), { p, a, fov });
    const { carrossel: c, balanco: b } = await planos(page);
    const longe = tela === 'empe' ? 1.5 : 1;
    const y = c.y;
    // os dois brinquedos: deitado e no computador, do alto, de quem chega pela estação (a câmera
    // passa por cima dela, ao sul deles); em pé (a tela estreita), do lado do carrossel, com o
    // balanço atrás dele, mais longe
    await irPara(page, [c.x + c.beira + 1.6, y, c.z + 0.3], [c.x, c.z]);
    const mx = (c.x + b.x) / 2;
    for (const [h, nome] of [
      [DIA, 'dia'],
      [NOITE, 'noite'],
    ] as const) {
      await page.evaluate((h) => (window.__brumaluz!.hora = h), h);
      // (3ª rodada: em pé, o carrossel saía cortado embaixo, atrás dos botões, e o balanço pequeno
      // no meio. Agora a câmera fica do lado do carrossel de quem olha para o balanço, um tico de
      // banda e do alto: o carrossel inteiro no meio de baixo e o balanço atrás, por cima do toldo)
      if (tela === 'empe') {
        const L = Math.hypot(c.x - b.x, c.z - b.z) || 1;
        const [ux, uz] = [(c.x - b.x) / L, (c.z - b.z) / L];
        const g = 0.05;
        const [rx, rz] = [ux * Math.cos(g) - uz * Math.sin(g), ux * Math.sin(g) + uz * Math.cos(g)];
        // (acabamento de 9 dez: de noite o joystick e os botões ainda tapavam a beira do carrossel.
        // Mais longe e olhando um tico mais para baixo: os dois sobem e ficam entre o mapinha e os
        // botões)
        await camera([c.x + rx * 17, y + 15.5, c.z + rz * 17], [c.x + (b.x - c.x) * 0.3, y - 2.5, c.z + (b.z - c.z) * 0.3], 0.95);
      } else await camera([mx, y + 15, c.z + 12], [mx, y + 0.5, c.z - 1], 0.95);
      await foto(`os-dois-${nome}`, 2500);
      await camera(null);
    }
    // montada no carrossel (pede para sentar pelo jogo: o toque de verdade é da conferência);
    // primeiro a câmera do jogo, como a criança vê (ela vai junto do morceguinho, por baixo do toldo)
    await page.evaluate((h) => (window.__brumaluz!.hora = h), DIA);
    await page.evaluate((b) => window.__brumaluz!.bailePasseios!.sentar(b), 1);
    await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 30_000 });
    const encaixar = (v: boolean) => page.evaluate((v) => ((window as unknown as { __encaixar: boolean }).__encaixar = v), v);
    // (e espera uns quadros desenhados depois de encaixar: o olhar do jogo segue pelo relógio)
    const quadros = (n: number) =>
      page.evaluate(async (n) => {
        for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r));
      }, n);
    await encaixar(true);
    await quadros(3);
    await foto('carrossel-a-bordo-dia', 2500);
    await page.evaluate((h) => (window.__brumaluz!.hora = h), NOITE);
    await quadros(2);
    await foto('carrossel-a-bordo-noite', 1500);
    await encaixar(false);
    // (portão visual da parte 3, 3ª rodada: a foto de fora saía com ela já descendo, de pé
    // dentro do morceguinho: cada foto de fora começa com ela descendo e montando de novo)
    const voltaNova = async () => {
      await page.evaluate(() => window.__brumaluz!.bailePasseios!.sair());
      await page.waitForFunction(() => !window.__brumaluz!.bailePasseios!.sentado(), undefined, { timeout: 30_000, polling: 200 });
      await page.waitForTimeout(800);
      await page.evaluate((b) => window.__brumaluz!.bailePasseios!.sentar(b), 1);
      await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 30_000 });
      await quadros(3);
    };
    for (const [h, nome] of [
      [DIA, 'dia'],
      [NOITE, 'noite'],
    ] as const) {
      await voltaNova();
      await page.evaluate((h) => (window.__brumaluz!.hora = h), h);
      // de fora, um pouco de cima, com ela no meio
      const p = await pes(page);
      const dx = p[0] - c.x;
      const dz = p[2] - c.z;
      const d = Math.hypot(dx, dz) || 1;
      // (portão visual da parte 3: a 7 blocos e 3 de altura, a câmera de teste caía dentro da
      // lanterna de um poste do gramado e a foto saía tampada. Mais perto e mais alta, acima das
      // lanternas; a câmera a bordo do jogo é conferida na lente, em "a câmera montada")
      // (e a cada quadro, atrás dela: `segue`)
      await page.evaluate(
        ({ p, a, s }) => ((window as unknown as { __cam: unknown }).__cam = { p, a, fov: 0.9, segue: s }),
        {
          p: [c.x + (dx / d) * 6 * longe, y + 4.4, c.z + (dz / d) * 6 * longe],
          a: [p[0], p[1] + 0.7, p[2]],
          s: { c: [c.x, c.z] as [number, number], longe: 6 * longe, y: y + 4.4, ay: 0.7 },
        },
      );
      await foto(`carrossel-${nome}`, 2500);
      await camera(null);
    }
    await page.evaluate((h) => (window.__brumaluz!.hora = h), DIA);
    await page.evaluate(() => window.__brumaluz!.sairDoBrinquedo!());
    await page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 30_000 });
    // sentada no balanço
    await irPara(page, [b.x + 0.4, b.y, b.z + 3.4], [b.x, b.z]);
    await page.evaluate((q) => window.__brumaluz!.bailePasseios!.sentar(q), 2);
    await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 30_000 });
    for (const [h, nome] of [
      [DIA, 'dia'],
      [NOITE, 'noite'],
    ] as const) {
      await page.evaluate((h) => (window.__brumaluz!.hora = h), h);
      // de frente para ela, do lado da estação (o poste de luz do gramado fica fora, do lado):
      // o pórtico inteiro e ela indo e vindo
      await camera([b.x - 1.5 * longe, y + 2.4, b.z + 5 * longe], [b.x, y + 1.3, b.z], 0.95);
      await foto(`balanco-${nome}`, 800);
      await camera(null);
    }
    await page.evaluate((h) => (window.__brumaluz!.hora = h), DIA);
    await encaixar(true);
    await quadros(3);
    await foto('balanco-a-bordo-dia', 1500);
    await page.evaluate((h) => (window.__brumaluz!.hora = h), NOITE);
    await quadros(2);
    await foto('balanco-a-bordo-noite', 1500);
    await encaixar(false);
    await page.evaluate((h) => (window.__brumaluz!.hora = h), DIA);
    await page.evaluate(() => window.__brumaluz!.sairDoBrinquedo!());
    await page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 30_000 });
    // de perto: o morceguinho de montar (o que passa agora mais perto do sul, de fora e de lado,
    // um tico de cima) e a teia do balanço, sem ninguém. O morceguinho anda: a câmera vai para
    // onde ele está logo antes da foto
    await page.waitForTimeout(1500);
    const m = await page.evaluate(() => window.__brumaluz!.baileBrinquedos!()!.carrossel.morcegos);
    const q = m.reduce((a, p) => (p[2] > a[2] ? p : a));
    const ux = (q[0] - c.x) / Math.hypot(q[0] - c.x, q[2] - c.z);
    const uz = (q[2] - c.z) / Math.hypot(q[0] - c.x, q[2] - c.z);
    // (fora, 3 blocos; e 1,6 para a frente do giro dele, para ver a carinha)
    await camera([q[0] + ux * 3 + uz * 1.6, q[1] + 1.1, q[2] + uz * 3 - ux * 1.6], [q[0], q[1] + 0.25, q[2]], 0.8);
    await foto('morceguinho-de-perto-dia', 120);
    // (3ª rodada: de banda, o pé do pórtico passava na frente e a cabeça dela, recém-descida, no
    // canto. Agora de frente, entre os dois pés, e ela longe, do lado de fora da viga)
    await irPara(page, [b.x + b.meiaViga + 4, b.y, b.z + 3.4], [b.x, b.z]);
    await camera([b.x + 0.4, y + 3.3, b.z + 3 * longe], [b.x, y + b.alto - b.corda, b.z], 0.8);
    await foto('teia-de-perto-dia', 1500);
    await camera(null);
    await page.context().close();
  });

// ------------------------------------------------------------------------------ os acabamentos
/**
 * Os acabamentos de depois de publicar a parte 3 (a lista 1a do backlog), cada um com as fotos só
 * dele (só com `FOTOS_ACABAMENTOS`, com `E2E_MODO_TESTE=0`; `ACABAMENTOS_SO` escolhe o item), em
 * `capturas-027/acabamentos/<item>/<tela>`:
 *
 *   E2E_MODO_TESTE=0 E2E_ENV="-e FOTOS_ACABAMENTOS=empe,deitado,pc -e ACABAMENTOS_SO=abobora" scripts/e2e-gpu.sh e2e/brinquedos-027.spec.ts -g acabamentos --workers 2 --trace off
 *
 * - `abobora`: a abóbora gigante de frente e de lado, de dia e de noite, e de noite atrás do
 *   balanço (a criança sentada, de fora e pela câmera do jogo).
 * - `morcego`: o morceguinho de montar de perto (de três quartos e de lado), o carrossel inteiro e
 *   ela montada (de fora e pela câmera do jogo), de dia e de noite.
 */
const FOTOS_ACAB = (process.env.FOTOS_ACABAMENTOS ?? '').split(',').filter(Boolean) as Tamanho[];
const SO_ACAB = (process.env.ACABAMENTOS_SO ?? '').split(',').filter(Boolean);
const PASTA_ACAB = process.env.ACABAMENTOS_PASTA ?? 'capturas-027/acabamentos';
const acab = (item: string) => !SO_ACAB.length || SO_ACAB.includes(item);
for (const tela of FOTOS_ACAB)
  test(`fotos dos acabamentos (${tela})`, async ({ browser }) => {
    test.setTimeout(900_000);
    const page = await abrir(browser, tela, `acabamentos-027-${tela}`, true);
    // (lista de depois da 027, 10 dez: no computador, a mira do meio da tela caía na nuca dela nas
    // fotos montada; o resto da interface fica)
    await page.addStyleTag({ content: '.hud .mira { display: none !important; }' });
    const telaNome = tela === 'pc' ? 'computador' : tela;
    const foto = async (item: string, nome: string, espera = 1500) => {
      const pasta = `${PASTA_ACAB}/${item}/${telaNome}`;
      mkdirSync(pasta, { recursive: true });
      await page.waitForTimeout(espera);
      await fotoSemPiscar(page, `${pasta}/${nome}.jpg`);
      console.log(`FOTO ${pasta}/${nome}`);
    };
    const camera = (p: V3 | null, a: V3 = [0, 0, 0], fov = 0.9) =>
      page.evaluate(({ p, a, fov }) => ((window as unknown as { __cam: unknown }).__cam = p ? { p, a, fov } : null), { p, a, fov });
    const hora = (h: number) => page.evaluate((h) => (window.__brumaluz!.hora = h), h);
    const encaixar = (v: boolean) => page.evaluate((v) => ((window as unknown as { __encaixar: boolean }).__encaixar = v), v);
    const quadros = (n: number) =>
      page.evaluate(async (n) => {
        for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r));
      }, n);
    const { balanco: b } = await planos(page);
    const longe = tela === 'empe' ? 1.5 : 1;
    const y = b.y;
    if (acab('abobora')) {
      const ab = await page.evaluate(() => {
        const q = window.__brumaluz!.baile!()!.pecas.find((p) => p.tipo === 'abobora-gigante')!;
        return { x: q.x, y: q.y, z: q.z, dir: q.dir, n: q.n ?? 12 };
      });
      const [fx, fz] = [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ][ab.dir];
      await irPara(page, [b.x + 0.4, b.y, b.z + 3.4], [b.x, b.z]);
      for (const [h, nome] of [
        [DIA, 'dia'],
        [NOITE, 'noite'],
      ] as const) {
        await hora(h);
        // de frente, de onde quem nasce a vê, e a três quartos (como do balanço)
        await camera([ab.x + fx * 16 * longe, ab.y + 3, ab.z + fz * 16 * longe], [ab.x, ab.y + ab.n * 0.35, ab.z], 0.9);
        await foto('abobora', `de-frente-${nome}`, 2500);
        const [lx, lz] = [(fx + fz) / Math.SQRT2, (fz - fx) / Math.SQRT2];
        // (mirando a cara, na frente da casca: mirando o meio, a cara saía na beira da tela)
        await camera(
          [ab.x + lx * 14 * longe, ab.y + 2.5, ab.z + lz * 14 * longe],
          [ab.x + fx * ab.n * 0.4, ab.y + ab.n * 0.35, ab.z + fz * ab.n * 0.4],
          0.9,
        );
        await foto('abobora', `de-lado-${nome}`, 1500);
        await camera(null);
      }
      // sentada no balanço, de noite, de fora e pela câmera do jogo (a abóbora atrás)
      await page.evaluate((q) => window.__brumaluz!.bailePasseios!.sentar(q), 2);
      await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 30_000 });
      await hora(NOITE);
      await camera([b.x - 1.5 * longe, y + 2.4, b.z + 5 * longe], [b.x, y + 1.3, b.z], 0.95);
      await foto('abobora', 'balanco-noite', 1500);
      await camera(null);
      await encaixar(true);
      await quadros(3);
      await foto('abobora', 'balanco-a-bordo-noite', 1500);
      await encaixar(false);
      await hora(DIA);
      await page.evaluate(() => window.__brumaluz!.sairDoBrinquedo!());
      await page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 30_000 });
    }
    if (acab('morcego')) {
      // o morceguinho de montar (acerto do dono, 9 dez: um bicho só, com o tronco, a cabeça e as
      // asas presos): de perto (de três quartos pela frente e de lado), o carrossel inteiro e ela
      // montada, de dia e de noite
      const { carrossel: c } = await planos(page);
      await irPara(page, [c.x + c.beira + 1.6, c.y, c.z + 0.3], [c.x, c.z]);
      const perto = async () => {
        const m = await page.evaluate(() => window.__brumaluz!.baileBrinquedos!()!.carrossel.morcegos);
        const q = m.reduce((a, p) => (p[2] > a[2] ? p : a));
        const d = Math.hypot(q[0] - c.x, q[2] - c.z);
        return { q, ux: (q[0] - c.x) / d, uz: (q[2] - c.z) / d };
      };
      for (const [h, nome] of [
        [DIA, 'dia'],
        [NOITE, 'noite'],
      ] as const) {
        await hora(h);
        await page.waitForTimeout(1200);
        // (fora, 3 blocos; e 1,6 para a frente do giro dele, para ver a carinha)
        let { q, ux, uz } = await perto();
        // (deitado, mais perto: o vizinho da esquerda ficava com a cabeça atrás dos botões)
        const [fo, fr] = tela === 'deitado' ? [2.3, 1.25] : [3, 1.6];
        await camera([q[0] + ux * fo + uz * fr, q[1] + 1.1, q[2] + uz * fo - ux * fr], [q[0], q[1] + 0.25, q[2]], 0.8);
        await foto('morcego', `de-perto-${nome}`, 120);
        // de lado (de fora da roda, na altura dele): o tronco do rabinho à cabeça
        ({ q, ux, uz } = await perto());
        await camera([q[0] + ux * 3.2, q[1] + 0.5, q[2] + uz * 3.2], [q[0], q[1] + 0.1, q[2]], 0.8);
        await foto('morcego', `de-lado-${nome}`, 120);
        // de costas, de perto (a nuca, as orelhonas por trás e os ombros das asas)
        ({ q, ux, uz } = await perto());
        await camera([q[0] + ux * 1.3 - uz * 2.2, q[1] + 1.2, q[2] + uz * 1.3 + ux * 2.2], [q[0] + uz * 0.9, q[1] + 0.35, q[2] - ux * 0.9], 0.8);
        await foto('morcego', `de-costas-${nome}`, 120);
        // o carrossel inteiro, de fora e de cima (em pé, mais longe: mais alto, acima dos postes e
        // das placas do caminho)
        await camera([c.x + 5 * longe, c.y + 2.2 + 2 * longe, c.z + 5 * longe], [c.x, c.y + 0.8, c.z], 0.95);
        await foto('morcego', `carrossel-${nome}`, 1500);
        await camera(null);
      }
      // montada: de fora (a câmera atrás dela, acompanhando o giro) e pela câmera do jogo
      await page.evaluate((b) => window.__brumaluz!.bailePasseios!.sentar(b), 1);
      await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 30_000 });
      await quadros(3);
      for (const [h, nome] of [
        [DIA, 'dia'],
        [NOITE, 'noite'],
      ] as const) {
        await hora(h);
        const p = await pes(page);
        const [dx, dz] = [p[0] - c.x, p[2] - c.z];
        const d = Math.hypot(dx, dz) || 1;
        await page.evaluate(
          ({ p, a, s }) => ((window as unknown as { __cam: unknown }).__cam = { p, a, fov: 0.9, segue: s }),
          {
            p: [c.x + (dx / d) * 6 * longe, c.y + 4.4, c.z + (dz / d) * 6 * longe],
            a: [p[0], p[1] + 0.7, p[2]],
            s: { c: [c.x, c.z] as [number, number], longe: 6 * longe, y: c.y + 4.4, ay: 0.7 },
          },
        );
        await foto('morcego', `montada-${nome}`, 2500);
        // de perto, de três quartos (a câmera da foto: na do jogo, atrás dela, o corpo dela tapava
        // o morceguinho em que ela vai montada)
        // (de três quartos pela frente dela, de fora da roda e um tico de cima: a carinha dele e a
        // dela, as mãos no guidão; de trás, a cabeça dela tapava tudo)
        await page.evaluate(
          ({ p, a, s }) => ((window as unknown as { __cam: unknown }).__cam = { p, a, fov: 0.9, segue: s }),
          // (`gira` positivo vai para a frente dela; com 0,32, de fora da roda, ela saía quase de
          // lado e o cabelo tapava o rosto)
          // (na tela deitada, mirando mais baixo: a barra dos itens cortava o queixo do morceguinho)
          {
            p: [0, 0, 0],
            a: [0, 0, 0],
            s: { c: [c.x, c.z] as [number, number], longe: 2.2 + 3 * longe, y: c.y + 2.8, ay: tela === 'empe' ? 0.6 : 0.3, gira: 0.75 },
          },
        );
        await foto('morcego', `montada-perto-${nome}`, 1500);
        await camera(null);
        await encaixar(true);
        await quadros(3);
        await foto('morcego', `montada-a-bordo-${nome}`, 1500);
        await encaixar(false);
      }
      await hora(DIA);
      await page.evaluate(() => window.__brumaluz!.sairDoBrinquedo!());
      await page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 30_000 });
    }
    // `vampirinha`: a vampirinha montada, de três quartos por trás (a gola alta e a orelhona do
    // morceguinho de trás), de dia e de noite, e pela câmera do jogo
    if (acab('vampirinha')) {
      const { carrossel: c } = await planos(page);
      // (perto do carrossel para sentar: sozinha, sem o `morcego` antes, ela ficava longe dele)
      await irPara(page, [c.x + c.beira + 1.6, c.y, c.z + 0.3], [c.x, c.z]);
      const antes = await page.evaluate(() => window.__brumaluz!.personagem!.aparencia());
      await page.evaluate(
        (a) => window.__brumaluz!.personagem!.definir({ ...a, corpo: 'feminino', cabeloEstilo: 5, fantasia: { id: 'vampirinho-festa', cor: 0 } } as never),
        antes,
      );
      await page.evaluate((b) => window.__brumaluz!.bailePasseios!.sentar(b), 1);
      await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 30_000 });
      await quadros(3);
      for (const [h, nome] of [
        [DIA, 'dia'],
        [NOITE, 'noite'],
      ] as const) {
        await hora(h);
        // (`gira` negativo vai para trás dela: de fora da roda, a nuca dela e a cabeça do de trás)
        await page.evaluate(
          ({ p, a, s }) => ((window as unknown as { __cam: unknown }).__cam = { p, a, fov: 0.9, segue: s }),
          {
            p: [0, 0, 0],
            a: [0, 0, 0],
            s: { c: [c.x, c.z] as [number, number], longe: 2.2 + 2.6 * longe, y: c.y + 2.6, ay: tela === 'empe' ? 0.7 : 0.5, gira: -0.6 },
          },
        );
        await foto('vampirinha', `montada-tres-quartos-costas-${nome}`, 1500);
        await camera(null);
        await encaixar(true);
        await quadros(3);
        await foto('vampirinha', `montada-a-bordo-${nome}`, 1500);
        await encaixar(false);
      }
      await hora(DIA);
      await page.evaluate(() => window.__brumaluz!.sairDoBrinquedo!());
      await page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 30_000 });
      await page.evaluate((a) => window.__brumaluz!.personagem!.definir({ fantasia: undefined, ...a } as never), antes);
    }
    await page.context().close();
  });

// ------------------------------------------------------------------------------ as mãos
/**
 * As fotos das mãos (acerto do dono, só com `FOTOS_MAOS`, com `E2E_MODO_TESTE=0`): de perto, de
 * dia, sentada no carrossel (as mãos no guidão do morceguinho), no balanço (nas duas cordas, com o
 * chapéu de bruxa, a aba mais larga; com o capacete de astronauta; e com o cabelo cacheado da
 * exploradora, o mais largo) e no trem (na beirada do vagão), em
 * `capturas-027/parte3/maos/<tela>`. Ela leva um brigadeiro na barra, escolhido: sentada, ele sai
 * da mão (e volta ao descer). A câmera vai presa ao lugar dela (de frente e de lado, um tico de
 * cima), porque o lugar anda:
 *
 *   E2E_MODO_TESTE=0 E2E_ENV="-e FOTOS_MAOS=empe,pc" scripts/e2e-gpu.sh e2e/brinquedos-027.spec.ts -g maos --workers 1 --trace off
 */
const FOTOS_MAOS = (process.env.FOTOS_MAOS ?? '').split(',').filter(Boolean) as Tamanho[];

/**
 * A câmera presa ao lugar dela (o lugar anda): `perto(rumo, a, d)` olha o ponto `a` de `d` blocos
 * na direção `rumo`, os dois no espaço do lugar (x para o lado, y para cima, z para a frente);
 * `perto(null)` solta.
 */
async function cameraNoLugar(page: Page, longe: number) {
  await page.evaluate(() => {
      const e = window.__brumaluz!;
      const w = window as unknown as { __perto: { p: number[]; a: number[] } | null };
      w.__perto = null;
      const scene = e.cenaBabylon!();
      const noMundo = (l: { x: number; y: number; z: number; yaw: number }, p: number[]) => {
        const c = Math.cos(l.yaw);
        const s = Math.sin(l.yaw);
        return [l.x + p[0] * c + p[2] * s, l.y + p[1], l.z - p[0] * s + p[2] * c];
      };
      scene.onBeforeCameraRenderObservable.add((cam) => {
        const f = w.__perto;
        const l = f && e.bailePasseios!.lugar();
        if (!f || !l) return;
        const c = cam as unknown as {
          fov: number;
          position: { set(x: number, y: number, z: number): void; clone(): { set(x: number, y: number, z: number): unknown } };
          setTarget(v: unknown): void;
          getViewMatrix(f: boolean): unknown;
        };
        const p = noMundo(l, f.p);
        const a = noMundo(l, f.a);
        c.fov = 0.75;
        c.position.set(p[0], p[1], p[2]);
        const alvo = c.position.clone();
        alvo.set(a[0], a[1], a[2]);
        c.setTarget(alvo);
        c.getViewMatrix(true);
        scene.updateTransformMatrix(true);
      });
    });
  // (de `rumo`, a `d` blocos do ponto `a`; `longe` multiplica `d`)
  return (rumo: V3 | null, a: V3 = [0, 0, 0], d = 2.4) => {
    const n = rumo ? Math.hypot(...rumo) : 1;
    const p = rumo ? (rumo.map((v, k) => a[k] + (v / n) * d * longe) as V3) : null;
    return page.evaluate(({ p, a }) => ((window as unknown as { __perto: unknown }).__perto = p ? { p, a } : null), { p, a });
  };
}

/**
 * Portão visual da parte 3 (G1): o que a câmera de agora mostra dela. `lente`: a coisa mais perto
 * da lente, pelos raios de uma grade 5 × 5 na tela (como na conferência do trem: mais perto que
 * `PERTO_DA_LENTE`, ela sai enorme e borrada); `tapa`: o que fica entre a lente e a cabeça dela
 * (das cinco linhas até a cabeça, as que batem antes; uma haste fina pega uma só); `tela`: a
 * cabeça na tela, em frações dela.
 */
/** O alto da beirada do vagão, do chão do trilho (`BEIRADA_VAGAO.alto`, em `src/render/baile/trem.ts`). */
const BEIRADA_DO_VAGAO = 0.145 + 0.5 + 0.46 + 0.035;
const vistaDela = (page: Page) =>
  page.evaluate((BEIRADA) => {
    const e = window.__brumaluz!;
    type Malha = { name: string; isEnabled(): boolean; isVisible: boolean; visibility: number; material?: { alpha?: number } | null };
    type Raio = { origin: { x: number; y: number; z: number }; direction: { x: number; y: number; z: number }; length: number };
    const scene = e.cenaBabylon!() as unknown as {
      activeCamera: { getForwardRay(n: number): Raio; globalPosition: { x: number; y: number; z: number } };
      createPickingRay(x: number, y: number, m: null, c: unknown): Raio;
      pickWithRay(r: Raio, f: (m: Malha) => boolean): { hit: boolean; distance: number; pickedMesh: Malha | null } | null;
      getEngine(): { getRenderWidth(): number; getRenderHeight(): number; getHardwareScalingLevel(): number };
    };
    const conta = (m: Malha) =>
      m.isEnabled() && m.isVisible && m.visibility > 0.5 && !m.name.startsWith('personagem') && (m.material?.alpha ?? 1) > 0.99;
    const cam = scene.activeCamera;
    // (o `createPickingRay` divide pela escala do desenho: a grade vai na escala da página)
    const k = scene.getEngine().getHardwareScalingLevel();
    const W = scene.getEngine().getRenderWidth() * k;
    const H = scene.getEngine().getRenderHeight() * k;
    let lente = Infinity;
    let perto = '';
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 5; j++) {
        const h = scene.pickWithRay(scene.createPickingRay(W * (0.1 + 0.2 * i), H * (0.1 + 0.2 * j), null, cam), conta);
        if (h?.hit && h.distance < lente) [lente, perto] = [h.distance, h.pickedMesh?.name ?? ''];
      }
    const p = e.jogadorPes!();
    const o = cam.globalPosition;
    const tapas: string[] = [];
    for (const [ox, oy] of [
      [0, 0],
      [0.18, 0],
      [-0.18, 0],
      [0, 0.18],
      [0, -0.18],
    ]) {
      const cab = [p[0], p[1] + 1.3 + oy, p[2]];
      const d0 = Math.hypot(cab[0] - o.x, cab[2] - o.z) || 1;
      cab[0] += (-(cab[2] - o.z) / d0) * ox;
      cab[2] += ((cab[0] - o.x) / d0) * ox;
      const r = cam.getForwardRay(1);
      const d = Math.hypot(cab[0] - o.x, cab[1] - o.y, cab[2] - o.z);
      Object.assign(r.origin, { x: o.x, y: o.y, z: o.z });
      Object.assign(r.direction, { x: (cab[0] - o.x) / d, y: (cab[1] - o.y) / d, z: (cab[2] - o.z) / d });
      r.length = d;
      const h = scene.pickWithRay(r, conta);
      if (h?.hit && h.distance < d - 0.45) tapas.push(`${h.pickedMesh?.name} a ${h.distance.toFixed(2)} de ${d.toFixed(2)}`);
    }
    // (portão visual, depois do G1: o corpo até a cintura, por cima da beirada do vagão: a cintura,
    // o peito e os ombros. Nada pode ficar entre a lente e eles; o teto da locomotiva tapava o peito)
    const l = e.bailePasseios!.lugar();
    const corpo: string[] = [];
    if (l) {
      const dx = l.x - o.x;
      const dz = l.z - o.z;
      const dd = Math.hypot(dx, dz) || 1;
      const [lx, lz] = [-dz / dd, dx / dd];
      for (const [alto, lado] of [
        [0.06, 0],
        [0.22, 0],
        [0.22, 0.18],
        [0.22, -0.18],
        [0.36, 0.2],
        [0.36, -0.2],
      ]) {
        const q = [l.x + lx * lado, l.y + BEIRADA + alto, l.z + lz * lado];
        const d = Math.hypot(q[0] - o.x, q[1] - o.y, q[2] - o.z);
        const r = cam.getForwardRay(1);
        Object.assign(r.origin, { x: o.x, y: o.y, z: o.z });
        Object.assign(r.direction, { x: (q[0] - o.x) / d, y: (q[1] - o.y) / d, z: (q[2] - o.z) / d });
        r.length = d;
        const h = scene.pickWithRay(r, conta);
        if (h?.hit && h.distance < d - 0.25) corpo.push(`${alto}/${lado}: ${h.pickedMesh?.name} a ${h.distance.toFixed(2)} de ${d.toFixed(2)}`);
      }
    }
    const t = e.telaDoPonto!(p[0], p[1] + 1.3, p[2]);
    return {
      lente,
      perto,
      corpo,
      tapa: tapas.length >= 2 ? tapas : [],
      tela: t ? [t.x / innerWidth, t.y / innerHeight] : null,
      op: e.camera!.opacidadeBoneco(),
    };
  }, BEIRADA_DO_VAGAO);

/** Senta no passeio `b` pelo jogo e espera o sentar acabar (as mãos fecham depois dele). */
async function sentarNo(page: Page, b: number) {
  await page.evaluate((b) => window.__brumaluz!.bailePasseios!.sentar(b), b);
  await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 120_000 });
  await page.waitForTimeout(2500);
}

/** Desce do passeio pelo "Sair" e espera estar no chão. */
async function descerDo(page: Page) {
  await page.evaluate(() => window.__brumaluz!.sairDoBrinquedo!());
  await page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 60_000 });
}

/**
 * Embarca no trem na estação e espera ele andar com ela num vagão, longe da estação e fora do
 * túnel (a câmera de perto não entra em parede). Quem chega com o trem fora espera na estação e
 * embarca na volta seguinte, e o trem espera um pouco na estação antes de sair.
 */
async function noTremAndando(page: Page, saida: V3) {
  // (logo depois de descer de outro passeio, a saída dele ainda chega: vai de novo até ficar)
  for (let vez = 0; vez < 6; vez++) {
    await page.evaluate(([x, y, z]) => window.__brumaluz!.teleportar!(x, z, y), saida);
    await page.waitForTimeout(1200);
    const [px, , pz] = await pes(page);
    if (Math.hypot(px - saida[0], pz - saida[2]) < 1) break;
  }
  await page.waitForFunction(() => !!window.__brumaluz!.baileTrem?.()?.visivel, undefined, { timeout: 120_000 });
  await page.waitForFunction(() => !window.__brumaluz!.bailePasseios!.sentado(), undefined, { timeout: 120_000 });
  await sentarNo(page, 0);
  const agora = () =>
    page.evaluate(() => {
      const e = window.__brumaluz!;
      const l = e.bailePasseios!.lugar();
      const t = e.baileTrem?.();
      const c = t?.carros[0];
      const noVagao = !!l && !!t && t.carros.some((k) => Math.hypot(k.x - l.x, k.z - l.z) < 1.6);
      return { c: c ? [c.x, c.z] : null, noVagao, livre: !e.baileTchau?.() && !t?.noTunel };
    });
  const [sx, , sz] = saida;
  // (no computador, a bordo, a câmera do jogo fica perto dela e o jogo a deixa meio transparente
  // na tela dela; os amigos a veem inteira, e a foto é essa: o boneco inteiro, como eles veem)
  await page.evaluate(() => (window.__brumaluz!.semTransparenciaDoBoneco = true));
  let andando = false;
  for (let k = 0; k < 120 && !andando; k++) {
    const a = await agora();
    await page.waitForTimeout(1200);
    const b = await agora();
    const andou = !!a.c && !!b.c && Math.hypot(b.c[0] - a.c[0], b.c[1] - a.c[1]) > 1;
    andando = andou && b.noVagao && b.livre && Math.hypot(b.c![0] - sx, b.c![1] - sz) > 9;
  }
  expect(andando, 'o trem andando com ela num vagão').toBe(true);
  await page.waitForTimeout(1500);
}

for (const tela of FOTOS_MAOS)
  test(`fotos das maos nos passeios (${tela})`, async ({ browser }) => {
    test.setTimeout(900_000);
    const page = await abrir(browser, tela, `brinquedos-027-maos-${tela}`, true);
    const pasta = `capturas-027/parte3/maos/${tela === 'pc' ? 'computador' : tela}`;
    mkdirSync(pasta, { recursive: true });
    // (em pé a tela é estreita: mais longe, para caber ela inteira)
    const perto = await cameraNoLugar(page, tela === 'empe' ? 2.2 : 1);
    const foto = async (nome: string, espera = 1500) => {
      await page.waitForTimeout(espera);
      await fotoSemPiscar(page, `${pasta}/${nome}.jpg`);
      console.log(`FOTO ${pasta}/${nome}`);
    };
    const sentar = (b: number) => sentarNo(page, b);
    const descer = async () => {
      await perto(null);
      await descerDo(page);
    };
    const { carrossel: c, balanco: b, trem } = await planos(page);
    // um brinquedo na mão (o brigadeiro, escolhido na barra): sentada, ele sai da mão
    await page.evaluate(() => {
      const e = window.__brumaluz!;
      e.inventario!.definir(0, { item: 'brigadeiro', qtd: 1 });
      e.selecionarSlot!(0);
    });

    // montada no morceguinho: de frente e de lado, as duas mãos no guidão
    await irPara(page, [c.x + c.beira + 1.6, c.y, c.z + 0.3], [c.x, c.z]);
    await sentar(1);
    // (bem de lado, um tico de cima: o mastro do morceguinho não passa na frente do guidão)
    await perto([0.9, 0.55, 0.35], [0, 0.45, 0.3], 1.7);
    await foto('carrossel', 2500);
    await descer();

    // sentada na teia do balanço: as mãos nas cordas, e as cordas por fora da aba do chapéu de
    // bruxa, do capacete de astronauta e do cabelo cacheado da exploradora
    const antes = await page.evaluate(() => window.__brumaluz!.personagem!.aparencia());
    const exploradora = { ...aplicarCorpo(aparenciaPadrao('exploradora'), 'feminino'), cabeloEstilo: 4 };
    for (const [nome, a] of [
      ['balanco', { ...antes, fantasia: { id: 'bruxinha-festa', cor: 0 } }],
      ['balanco-astronauta', { ...antes, fantasia: { id: 'astronauta', cor: 0 } }],
      ['balanco-exploradora', exploradora],
    ] as const) {
      await page.evaluate((a) => window.__brumaluz!.personagem!.definir({ fantasia: undefined, ...a } as never), a);
      await irPara(page, [b.x + 0.4, b.y, b.z + 3.4], [b.x, b.z]);
      await sentar(2);
      // (no computador, mais de longe e mirando mais alto: o chapéu inteiro e as cordas até o aro)
      await perto([0.5, 0.4, 0.8], tela === 'pc' ? [0, 1.0, 0.15] : [0, 0.5, 0.15], tela === 'pc' ? 3.6 : 2.4);
      await foto(nome);
      await descer();
    }
    await page.evaluate((a) => window.__brumaluz!.personagem!.definir({ fantasia: undefined, ...a } as never), antes);

    // no vagão do trem: as mãos na beirada (espera a volta começar, fora do túnel)
    await noTremAndando(page, trem.saida);
    // (no trem, a câmera fica a uns 2,6 blocos dela também em pé: mais longe, presa ao lugar que
    // anda, ela passava para trás do vagão da frente ou da parede do túnel)
    await perto([0.75, 0.55, 0.45], [0, 0.55, 0.2], tela === 'empe' ? 1.2 : 2.4);
    await foto('trem', 800);
    await perto(null);
    await page.context().close();
  });

// --------------------------------------------------------------- as fantasias nos passeios
/**
 * Revisão de 8 dez (só com `FOTOS_FANTASIAS`, com `E2E_MODO_TESTE=0`): a princesa (o vestido de
 * baile), o fantasminha (o lençol), o caipira (a aba do chapéu de palha) e o astronauta (o
 * capacete) sentados nos três passeios, com a câmera presa ao lugar dela, de lado e de frente, um
 * tico de cima, em `capturas-027/parte3/fantasias/<tela>`. No carrossel e no balanço ela troca de
 * fantasia sentada (o boneco se refaz no lugar); no trem, uma volta por fantasia:
 *
 *   E2E_MODO_TESTE=0 E2E_ENV="-e FOTOS_FANTASIAS=empe,pc" scripts/e2e-gpu.sh e2e/brinquedos-027.spec.ts -g fantasias --workers 1 --trace off
 */
const FOTOS_FANTASIAS = (process.env.FOTOS_FANTASIAS ?? '').split(',').filter(Boolean) as Tamanho[];
const PASTA_FANTASIAS = process.env.FANTASIAS_PASTA ?? 'capturas-027/parte3/fantasias';
/** Só estas fantasias (`FANTASIAS_SO=bruxinha`, separadas por vírgula; vazio: todas). */
const SO_FANTASIAS = (process.env.FANTASIAS_SO ?? '').split(',').filter(Boolean);
/** Só estes passeios (`PASSEIOS_SO=carrossel,balanco,trem`; vazio: todos). */
const SO_PASSEIOS = (process.env.PASSEIOS_SO ?? '').split(',').filter(Boolean);
/**
 * Portão visual da parte 3: no carrossel, a foto de agora mostra ela inteira (o alto da cabeça, a
 * `alto` do lugar, e o pé) e o morceguinho dela (a cabeça e a sela), na tela e fora dos botões, e
 * a lente livre (nada a menos de 1 bloco nos raios de uma grade na tela).
 */
const vistaNoCarrossel = (page: Page, alto: number, frente: number) =>
  page.evaluate(({ alto, frente }) => {
    const e = window.__brumaluz!;
    type Malha = { isEnabled(): boolean; isVisible: boolean; visibility: number; name: string };
    const scene = e.cenaBabylon!() as unknown as {
      pick(x: number, y: number, f: (m: Malha) => boolean): { hit: boolean; distance: number; pickedMesh: Malha | null } | null;
      getEngine(): { getRenderWidth(): number; getRenderHeight(): number; getHardwareScalingLevel(): number };
    };
    const l = e.bailePasseios!.lugar();
    if (!l) return { ok: false, fora: ['sem lugar'], lente: 0 };
    const noMundo = (p: number[]) => {
      const c = Math.cos(l.yaw);
      const s = Math.sin(l.yaw);
      return [l.x + p[0] * c + p[2] * s, l.y + p[1], l.z - p[0] * s + p[2] * c];
    };
    const fora: string[] = [];
    for (const [nome, p] of [
      ['cabeça', [0, alto, 0]],
      ['pé', [Math.sin(frente) * 0.1, -0.35, Math.cos(frente) * 0.1]],
      // (3ª rodada: o ponto do morceguinho era o pescoço, a 0,6, e a foto em pé saía com ela grande
      // e só uma orelha dele: agora, a cabeça dele, lá na frente)
      ['morceguinho', [Math.sin(frente) * 1.2, 0.3, Math.cos(frente) * 1.2]],
      ['sela', [-Math.sin(frente) * 0.25, 0, -Math.cos(frente) * 0.25]],
    ] as const) {
      const q = noMundo(p as unknown as number[]);
      const t = e.telaDoPonto!(q[0], q[1], q[2]);
      // (a cabeça do morceguinho inteira, com as orelhonas: longe da beira)
      const mx = nome === 'morceguinho' ? 0.16 : 0.06;
      if (!t || t.x < innerWidth * mx || t.x > innerWidth * (1 - mx) || t.y < innerHeight * 0.1 || t.y > innerHeight * 0.8) fora.push(nome);
    }
    const k = scene.getEngine().getHardwareScalingLevel();
    const W = scene.getEngine().getRenderWidth() * k;
    const H = scene.getEngine().getRenderHeight() * k;
    let lente = Infinity;
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 5; j++) {
        const h = scene.pick(W * (0.1 + 0.2 * i), H * (0.1 + 0.2 * j), (m) => m.isEnabled() && m.isVisible && m.visibility > 0.5);
        if (h?.hit) lente = Math.min(lente, h.distance);
      }
    return { ok: !fora.length && lente > 1, fora, lente: Math.round(lente * 100) / 100 };
  }, { alto, frente });
for (const tela of FOTOS_FANTASIAS)
  test(`fotos das fantasias nos passeios (${tela})`, async ({ browser }) => {
    test.setTimeout(2_400_000);
    const page = await abrir(browser, tela, `brinquedos-027-fantasias-${tela}`, true);
    const pasta = `${PASTA_FANTASIAS}/${tela === 'pc' ? 'computador' : tela}`;
    mkdirSync(pasta, { recursive: true });
    const perto = await cameraNoLugar(page, tela === 'empe' ? 1.6 : 1);
    const { carrossel: c, balanco: b, trem } = await planos(page);
    const antes = await page.evaluate(() => window.__brumaluz!.personagem!.aparencia());
    const feminina = aplicarCorpo(antes as never, 'feminino');
    const fantasias = [
      ['princesa', { ...feminina, fantasia: { id: 'realeza-flores', cor: 0 } }],
      ['fantasminha', { ...antes, fantasia: { id: 'fantasminha-festa', cor: 0 } }],
      ['caipira', { ...antes, fantasia: { id: 'caipira', cor: 0 } }],
      ['astronauta', { ...antes, fantasia: { id: 'astronauta', cor: 0 } }],
      // (portão visual da parte 3: o chapéu de bruxa, o mais alto da festa)
      ['bruxinha', { ...feminina, fantasia: { id: 'bruxinha-festa', cor: 0 } }],
    ].filter(([n]) => !SO_FANTASIAS.length || SO_FANTASIAS.includes(n as string)) as unknown as readonly (readonly [string, unknown])[];
    const vestir = (a: unknown) => page.evaluate((a) => window.__brumaluz!.personagem!.definir(a as never), a);
    const foto = async (nome: string, espera: number) => {
      await page.waitForTimeout(espera);
      await fotoSemPiscar(page, `${pasta}/${nome}.jpg`);
      console.log(`FOTO ${pasta}/${nome}`);
    };
    /** Sentada, uma foto de cada fantasia (`rumo`, `a` e `d` da câmera presa ao lugar). */
    // (`chapeu`: o `a` e o `d` da Bruxinha, com o chapéu alto inteiro na foto)
    const fotos = async (passeio: string, rumo: V3, a: V3, d: number, chapeu?: [V3, number]) => {
      for (const [nome, ap] of fantasias) {
        await vestir(ap);
        if (nome === 'bruxinha' && chapeu) await perto(rumo, chapeu[0], chapeu[1]);
        else await perto(rumo, a, d);
        await foto(`${passeio}-${nome}`, 2500);
      }
      await perto(null);
    };

    // montada no morceguinho, de três quartos pela frente e de fora da roda, um tico de cima: ela
    // inteira (do chapéu ao pé) e o morceguinho dela (a cabeça e a sela)
    // (portão visual da parte 3: de dentro da roda, a câmera ficava perto demais, a cabeça saía
    // cortada e o morceguinho ficava fora. Era a câmera das fotos, e não a do jogo. Agora, de fora,
    // e a foto só sai com a cabeça e o morceguinho na tela, fora dos botões, e a lente livre: os
    // lampiões de fora passam na frente quando a roda gira)
    if (!SO_PASSEIOS.length || SO_PASSEIOS.includes('carrossel')) {
      await irPara(page, [c.x + c.beira + 1.6, c.y, c.z + 0.3], [c.x, c.z]);
      await sentarNo(page, 1);
      for (const [nome, ap] of fantasias) {
        await vestir(ap);
        // (o alto da cabeça, do assento; o da Bruxinha, com o chapéu)
        const alto = nome === 'bruxinha' ? 1.85 : 1.4;
        let tirou = false;
        // (de três quartos pelo lado de fora da roda, o +x do lugar, como a foto montada: a frente
        // dela é o +z, onde fica o varão, e de frente ele cortava a carinha ao meio; baixa, sob a
        // beira do toldo, que de cima tapava metade da foto)
        for (let i = 0; i < 40 && !tirou; i++) {
          const bx = nome === 'bruxinha';
          const empe = tela === 'empe';
          // (3ª rodada: em pé, a tela estreita, mais de frente, para a cabeça do morceguinho caber
          // do lado dela)
          const g = (empe ? [0.75, 0.6, 0.9, 0.5] : [1.1, 0.9, 1.3, 0.75])[i % 4];
          const rumo: V3 = [Math.sin(g), 0.3, Math.cos(g)];
          // (deitado e no computador, a tela baixa: mais longe, para caber do chapéu ao pé acima da
          // barra; a Bruxinha, com o chapéu, mira mais alto e fica mais longe)
          // (3ª rodada: mira entre ela e a cabeça do morceguinho, um tico mais longe)
          await perto(rumo, [0, alto * (bx ? (empe ? 0.42 : 0.34) : 0.32), empe ? 0.6 : 0.45], (empe ? 3.6 : 3.9) + (bx ? (empe ? 0.4 : 0.9) : 0));
          await page.waitForTimeout(i < 2 ? 2500 : 400);
          const v = await vistaNoCarrossel(page, alto, 0);
          if (i % 8 === 0) console.log(`CARROSSEL-${nome} ${tela} ${i}: ${JSON.stringify(v)}`);
          if (!v.ok) continue;
          await foto(`carrossel-${nome}`, 0);
          tirou = true;
        }
        expect(tirou, `carrossel-${nome}: ela e o morceguinho inteiros, a lente livre`).toBe(true);
      }
      await perto(null);
      await descerDo(page);
    }

    // sentada na teia do balanço: de frente e de lado, as cordas e o aro
    if (!SO_PASSEIOS.length || SO_PASSEIOS.includes('balanco')) {
      await irPara(page, [b.x + 0.4, b.y, b.z + 3.4], [b.x, b.z]);
      await sentarNo(page, 2);
      await fotos('balanco', [0.5, 0.4, 0.8], [0, 0.9, 0.15], 3.4);
      await descerDo(page);
    }
    if (SO_PASSEIOS.length && !SO_PASSEIOS.includes('trem')) {
      await page.context().close();
      return;
    }

    // no vagão do trem andando, pela câmera do jogo (o que ela vê a bordo). Uma volta por fantasia
    // (a volta dura 30 s e termina na estação), vestida antes de embarcar.
    // (portão visual da parte 3, G1: a câmera de teste presa ao lugar, a 2,4 blocos dela, caía
    // dentro da parede do vagão ou atrás da coluna da estação, e no computador, desenhando por
    // software, a foto saía com ela já descida na plataforma. Era a foto, não o jogo: a câmera do
    // jogo é a mesma com qualquer fantasia, e a conferência do trem, `trem-027.spec.ts`, passa
    // vestida. Agora a foto é a da câmera do jogo, girada pela criança de três quartos, e só sai com
    // ela sentada no vagão, inteira na tela, a lente livre e nada na frente da cabeça)
    const tun = tunelDoTrem(trem as never);
    /** Ela sentada no trem andando agora, no vagão dela (e não no túnel, com `fora`)? */
    const aBordo = (fora: boolean) =>
      page.evaluate(
        ({ tun, fora }) => {
          const e = window.__brumaluz!;
          const l = e.bailePasseios!.lugar();
          const t = e.baileTrem?.();
          if (!l || !t || !e.bailePasseios!.noLugar()) return false;
          const noVagao = t.carros.some((k) => Math.hypot(k.x - l.x, k.z - l.z) < 1.6);
          const noTunel = l.x > tun.x0 - 1 && l.x < tun.x1 + 1 && Math.abs(l.z - tun.z) < 1.5;
          return noVagao && (!fora || !noTunel);
        },
        { tun, fora },
      );
    const boaVista = (v: Awaited<ReturnType<typeof vistaDela>>) =>
      v.lente >= PERTO_DA_LENTE && !v.tapa.length && !v.corpo.length && v.op === 1 && !!v.tela && v.tela[0] > 0.12 && v.tela[0] < 0.88 && v.tela[1] > 0.15 && v.tela[1] < 0.72;
    for (const [nome, ap] of fantasias) {
      await vestir(ap);
      let tirou = false;
      for (let volta = 0; volta < 3 && !tirou; volta++) {
        await noTremAndando(page, trem.saida);
        // (a foto mostra o boneco como a tela dela desenha)
        await page.evaluate(() => (window.__brumaluz!.semTransparenciaDoBoneco = false));
        // de três quartos pela frente, de um lado ou do outro (o que estiver livre), de lado ou de
        // trás; um tico mais de cima primeiro (por cima do teto da locomotiva, o peito à vista)
        for (const [giro, olhar] of [
          [2.3, 0.5],
          [-2.3, 0.5],
          [1.8, 0.45],
          [-1.8, 0.45],
          [2.3, 0.35],
          [-2.3, 0.35],
          [1.2, 0.45],
          [-1.2, 0.45],
          [0, 0.45],
        ]) {
          if (!(await aBordo(true))) break;
          await page.evaluate(
            ([g, q]) => {
              const e = window.__brumaluz!;
              e.apontar!(e.bailePasseios!.lugar()!.yaw + g, q);
            },
            [giro, olhar],
          );
          await page.waitForTimeout(1200);
          const v = await vistaDela(page);
          console.log(`TREM-${nome} ${tela} giro ${giro}: ${JSON.stringify(v)}`);
          if (!boaVista(v) || !(await aBordo(true))) continue;
          await foto(`trem-${nome}`, 0);
          expect(await aBordo(false), `trem-${nome}: ela sentada no vagão na foto`).toBe(true);
          tirou = true;
          break;
        }
        await page.waitForFunction(() => !window.__brumaluz!.bailePasseios!.sentado(), undefined, { timeout: 120_000, polling: 500 });
      }
      expect(tirou, `trem-${nome}: a câmera do jogo com ela inteira e a lente livre`).toBe(true);
    }
    // o chapéu de bruxa dentro do túnel, pela câmera do jogo (a da passagem, G2): o quadro em que o
    // fantasminha da janelinha de dentro e a cabeça dela estão na tela, fora dos botões, e nada na
    // frente dos dois
    if (fantasias.some(([n]) => n === 'bruxinha')) {
      await vestir(fantasias.find(([n]) => n === 'bruxinha')![1]);
      let tirou = false;
      for (let volta = 0; volta < 3 && !tirou; volta++) {
        await noTremAndando(page, trem.saida);
        await page.evaluate(() => {
          const e = window.__brumaluz!;
          e.semTransparenciaDoBoneco = false;
          e.apontar!(e.bailePasseios!.lugar()!.yaw, 0.3);
        });
        await page.waitForFunction(() => !!window.__brumaluz!.baileTchau?.(), undefined, { timeout: 60_000, polling: 50 });
        const achou = await page.evaluate(async () => {
          const e = window.__brumaluz!;
          const scene = e.cenaBabylon!() as unknown as {
            activeCamera: { globalPosition: { x: number; y: number; z: number } };
            pick(x: number, y: number, f: (n: { isVisible: boolean; isEnabled(): boolean; visibility: number; name: string }) => boolean): { hit: boolean; distance: number } | null;
            getEngine(): { getRenderWidth(): number; getRenderHeight(): number; getRenderingCanvas(): HTMLCanvasElement; getHardwareScalingLevel(): number };
          };
          const livre = (q: number[], ela: boolean) => {
            const t = e.telaDoPonto!(q[0], q[1], q[2]);
            if (!t || t.x < innerWidth * 0.1 || t.x > innerWidth * 0.9 || t.y < innerHeight * 0.12 || t.y > innerHeight * 0.75) return false;
            const m = scene.getEngine();
            const r = m.getRenderingCanvas().getBoundingClientRect();
            const c = scene.activeCamera.globalPosition;
            const d = Math.hypot(q[0] - c.x, q[1] - c.y, q[2] - c.z);
            // (o `pick` divide pela escala do desenho: o ponto vai na escala da página)
            const k = m.getHardwareScalingLevel();
            const p = scene.pick(((t.x - r.left) / r.width) * m.getRenderWidth() * k, ((t.y - r.top) / r.height) * m.getRenderHeight() * k, (n) =>
              n.isVisible && n.isEnabled() && n.visibility > 0 && (ela ? !n.name.startsWith('personagem') : true),
            );
            return !p?.hit || p.distance > d - 0.45;
          };
          for (let i = 0; i < 600 && e.baileTchau?.(); i++) {
            await new Promise((r) => requestAnimationFrame(r));
            const g = e.baileTchau?.()?.ponto;
            const p = e.jogadorPes!();
            if (g && livre(g, false) && livre([p[0], p[1] + 1.3, p[2]], true) && e.camera!.opacidadeBoneco() === 1) return true;
          }
          return false;
        });
        if (achou && (await aBordo(false))) {
          await foto('trem-bruxinha-tunel', 0);
          tirou = await aBordo(false);
        }
        await page.waitForFunction(() => !window.__brumaluz!.bailePasseios!.sentado(), undefined, { timeout: 120_000, polling: 500 });
      }
      expect(tirou, 'trem-bruxinha-tunel: o fantasminha e ela à vista, pela câmera do jogo').toBe(true);
    }
    await page.evaluate((a) => window.__brumaluz!.personagem!.definir({ fantasia: undefined, ...a } as never), antes);
    await page.context().close();
  });

// ------------------------------------------------------------------------------ os vídeos
/**
 * Os vídeos (só com `VIDEO_BRINQUEDOS=1`, no computador, na resolução cheia): o relógio da página
 * anda um quadro de vídeo (1/`FPS_VIDEO` s) por quadro desenhado, e cada quadro desenhado vira uma
 * imagem em `video-quadros/<nome>/`. O mundo da criança fica pausado (a aba "escondida") para ela
 * seguir no lugar com o relógio do vídeo atrasado.
 */
const FPS_VIDEO = 12;
test.describe(() => {
  test.skip(!process.env.VIDEO_BRINQUEDOS, 'os vídeos só com VIDEO_BRINQUEDOS=1');
  for (const nome of ['carrossel', 'balanco'] as const)
    test(`vídeo dos brinquedos: ${nome}`, async ({ browser }) => {
      test.setTimeout(10_800_000);
      const dir = `${PASTA}/video-quadros/${nome}`;
      mkdirSync(dir, { recursive: true });
      const page = await abrir(browser, 'pc', `brinquedos-027-video-${nome}`, true);
      await page.exposeFunction('__salvarQuadro', (i: number, dados: string) =>
        writeFileSync(`${dir}/${String(i).padStart(4, '0')}.jpg`, dados.slice(dados.indexOf(',') + 1), 'base64'),
      );
      const { carrossel: c, balanco: b } = await planos(page);
      if (nome === 'carrossel') await irPara(page, [c.x + c.beira + 1.6, c.y, c.z + 0.3], [c.x, c.z]);
      else await irPara(page, [b.x + 0.4, b.y, b.z + 3.4], [b.x, b.z]);
      await page.evaluate((q) => window.__brumaluz!.bailePasseios!.sentar(q), nome === 'carrossel' ? 1 : 2);
      await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 30_000 });
      await page.waitForTimeout(1500);
      await page.evaluate(
        ({ nome, fps, c, b }) => {
          const e = window.__brumaluz!;
          const w = window as unknown as {
            __cam: { p: number[]; a: number[]; fov: number } | null;
            __salvarQuadro(i: number, d: string): void;
            __videoFim: boolean;
            __videoQuadros: number;
          };
          // o mundo da criança para (como com a aba escondida): ela segue no lugar dela
          Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
          document.dispatchEvent(new Event('visibilitychange'));
          const real = performance.now.bind(performance);
          let virtual = real();
          const v0 = virtual;
          performance.now = () => virtual;
          const r = e.baileReplica!();
          const t0 = r.tempo(v0 / 1000) ?? 0;
          // (meia volta do carrossel; dois vai e vens do balanço)
          const dura = nome === 'carrossel' ? 8 : 8.8;
          r.tempo = () => t0 + (virtual - v0) / 1000;
          const motor = e.cenaBabylon!().getEngine() as unknown as {
            getRenderingCanvas(): HTMLCanvasElement;
            onEndFrameObservable: { add(f: () => void): void };
          };
          const cv = motor.getRenderingCanvas();
          w.__cam =
            nome === 'carrossel'
              ? { p: [c.x + 1.5, c.y + 3.4, c.z + 8.5], a: [c.x, c.y + 1.2, c.z], fov: 0.9 }
              : // (de frente e de lado, perto: o poste de luz do gramado fica fora, ao lado da câmera)
                { p: [b.x + 3, b.y + 2.3, b.z + 3.6], a: [b.x, b.y + 1.4, b.z], fov: 0.9 };
          w.__videoFim = false;
          w.__videoQuadros = 0;
          let primeiro = true;
          motor.onEndFrameObservable.add(() => {
            if (w.__videoFim) return;
            if (!primeiro) w.__salvarQuadro(w.__videoQuadros++, cv.toDataURL('image/jpeg', 0.9));
            primeiro = false;
            virtual += 1000 / fps;
            if ((virtual - v0) / 1000 > dura) {
              w.__videoFim = true;
              performance.now = real;
            }
          });
        },
        { nome, fps: FPS_VIDEO, c, b },
      );
      await page.waitForFunction(() => (window as unknown as { __videoFim: boolean }).__videoFim, undefined, {
        timeout: 10_000_000,
        polling: 2000,
      });
      const n = await page.evaluate(() => (window as unknown as { __videoQuadros: number }).__videoQuadros);
      console.log(`VIDEO ${nome} ${n} quadros a ${FPS_VIDEO} por segundo em ${dir}`);
      await page.waitForTimeout(3000);
      await page.context().close();
    });
});

// ------------------------------------------------------------------------------ as contagens
test.describe(() => {
  test.skip(!process.env.CONTAGEM_BRINQUEDOS, 'as contagens só com CONTAGEM_BRINQUEDOS=1');
  test('as chamadas de desenho e os triângulos olhando da estação os brinquedos e o laço, com o trem passando (em pé)', async ({
    browser,
  }) => {
    test.setTimeout(900_000);
    const page = await abrir(browser, 'empe', 'brinquedos-027-contagem');
    const { carrossel: c, balanco: b, trem } = await planos(page);
    // da beira de baixo da plataforma, de costas para o laço, olhando os dois brinquedos (e, com
    // a câmera atrás dela, o trem passando)
    const [sx, sy, sz] = trem.saida;
    await irPara(page, [sx, sy, sz], [(c.x + b.x) / 2, c.z]);
    let antes = -1;
    for (let i = 0; i < 40; i++) {
      await page.waitForTimeout(1500);
      const n = await page.evaluate(() => window.__brumaluz!.chunksCarregados ?? 0);
      if (n === antes && n >= 12) break;
      antes = n;
    }
    const medir = (olho: V3, alvo: V3) =>
      page.evaluate(
        async ({ olho, alvo }) => {
          const e = window.__brumaluz!;
          const w = window as unknown as { __cam: { p: number[]; a: number[]; fov: number } | null };
          w.__cam = { p: olho, a: alvo, fov: 0.8 };
          const quadro = () => new Promise<number>((r) => requestAnimationFrame(r));
          for (let i = 0; i < 30; i++) await quadro();
          const motor = e.cenaBabylon!().getEngine() as unknown as {
            _gl: Record<string, (...a: number[]) => void>;
            onEndFrameObservable: { add(f: () => void): unknown; remove(o: unknown): void };
          };
          const gl = motor._gl;
          let ch = 0;
          let tq = 0;
          const originais: [string, (...a: number[]) => void][] = [];
          const contar = (nome: string, tri: (a: number[]) => number) => {
            const f = gl[nome];
            if (typeof f !== 'function') return;
            originais.push([nome, f]);
            gl[nome] = function (this: unknown, ...a: number[]) {
              ch++;
              if (a[0] === 4) tq += tri(a);
              return f.apply(this, a);
            };
          };
          contar('drawElements', (a) => a[1] / 3);
          contar('drawArrays', (a) => a[2] / 3);
          contar('drawElementsInstanced', (a) => (a[1] / 3) * a[4]);
          contar('drawArraysInstanced', (a) => (a[2] / 3) * a[3]);
          let n = 0;
          let soma = 0;
          let maior = 0;
          let somaTri = 0;
          let maiorTri = 0;
          const cena = e.cenaBabylon!() as unknown as {
            meshes: { name: string; isEnabled(): boolean; isVisible: boolean; getTotalIndices(): number; instances?: unknown[] }[];
          };
          const o = motor.onEndFrameObservable.add(() => {
            if (ch > 0) {
              soma += ch;
              maior = Math.max(maior, ch);
              somaTri += tq;
              maiorTri = Math.max(maiorTri, tq);
              n++;
            }
            ch = 0;
            tq = 0;
          });
          const t0 = performance.now();
          while (performance.now() - t0 < 3000) await quadro();
          motor.onEndFrameObservable.remove(o);
          for (const [nome, f] of originais) gl[nome] = f;
          w.__cam = null;
          const deles = cena.meshes.filter((m) => m.name.startsWith('baile-carrossel') || m.name.startsWith('baile-balanco'));
          // (as cópias dos morceguinhos estão na lista, cada uma com os triângulos dela; o molde,
          // escondido, não conta)
          const brinquedos = {
            malhas: deles.length,
            triangulos: Math.round(deles.reduce((s, m) => s + (m.getTotalIndices() / 3) * (m.isVisible ? 1 : 0), 0)),
          };
          return { brinquedos, desenhos: Math.round(soma / n), maisDesenhos: maior, triangulos: Math.round(somaTri / n), maisTriangulos: maiorTri, quadros: n };
        },
        { olho, alvo },
      );
    const olho: V3 = [sx, sy + 1.7, sz + 0.5];
    const alvo: V3 = [(c.x + b.x) / 2, sy + 0.6, c.z];
    const parado = await medir(olho, alvo);
    console.log(`BRINQUEDOS-027 contagem parado ${JSON.stringify(parado)}`);
    // com o trem passando: ela senta, o trem sai, ela desce na estação e a câmera volta à medida
    await page.evaluate(() => window.__brumaluz!.bailePasseios!.sentar(0));
    await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 30_000 });
    await page.waitForFunction(
      () => {
        const e = window.__brumaluz!;
        const tr = e.baileEstado?.()?.pa?.tr;
        const t = e.baileReplica?.().tempo(performance.now() / 1000);
        return tr !== undefined && t != null && t > tr + 0.5;
      },
      undefined,
      { timeout: 30_000, polling: 100 },
    );
    await page.evaluate(() => window.__brumaluz!.sairDoBrinquedo!());
    await page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 30_000 });
    // (olhando para o laço, de costas para os brinquedos, e de lado, os dois na mesma vista)
    const passandoLaco = await medir(olho, [trem.trilho.cx, sy + 0.6, trem.trilho.cz]);
    const passandoTodos = await medir([sx + 2, sy + 5, sz - 6], [trem.trilho.cx, sy, trem.trilho.cz - 2]);
    console.log(`BRINQUEDOS-027 contagem passando-laco ${JSON.stringify(passandoLaco)}`);
    console.log(`BRINQUEDOS-027 contagem passando-de-cima ${JSON.stringify(passandoTodos)}`);
    mkdirSync(PASTA, { recursive: true });
    writeFileSync(`${PASTA}/contagem.json`, JSON.stringify({ parado, passandoLaco, passandoTodos }, null, 2));
    await page.context().close();
  });
});
