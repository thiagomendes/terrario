import { expect, test, type Browser, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { criarMundo, TAMANHOS, type Tamanho } from './guia-palco';
import { escolherNaRoleta } from './roleta-palco';
import { ESPERA_TREM, folgaNoTunel, TUNEL_TREM } from '../src/jogo/tremBaile';

/**
 * Spec 027, parte 3 (T34): o Trem das Risadas no jogo de verdade (Noite das Fantasias, semente
 * 1337).
 *
 * - **A conferência** (sempre; em pé, deitado e no computador): na plataforma da estação, um toque
 *   de verdade no vagão (o dedo na tela, o clique no computador) senta; o trem sai sozinho e anda
 *   com ela; a câmera a bordo passa pelo túnel sem sair dele (nunca do lado de fora da parede ou do
 *   arco); e o "Sair do brinquedo" no meio do túnel desce na estação, do lado de fora da cerca.
 *   Mede o tempo do toque até sentar e até o trem andar.
 * - **As fotos** (só com `FOTOS_TREM`, com `E2E_MODO_TESTE=0`): a estação com o trem, o túnel
 *   com os fantasminhas e a criança a bordo, de dia e de noite, em `capturas-027/parte3/t34/<tela>`:
 *
 *   E2E_MODO_TESTE=0 E2E_ENV="-e FOTOS_TREM=empe,deitado,pc" scripts/e2e-gpu.sh e2e/trem-027.spec.ts --workers 1 --trace off
 *
 * - **Os vídeos** (só com `VIDEO_TREM=1`): o trem dando a volta, visto de cima (computador), e a
 *   bordo (em pé e deitado), em `capturas-027/parte3/t34/video-bruto` (o mp4 sai pelo ffmpeg).
 * - **As contagens** (só com `CONTAGEM_TREM`): as chamadas de desenho e os triângulos olhando o
 *   laço do gramado, com o trem passando; o mesmo lugar e o mesmo rumo rodam na `main` (sem trem)
 *   para comparar (o lugar vai em `CONTAGEM_TREM=x,y,z,yaw`).
 */
declare const process: { env: Record<string, string | undefined> };
const FOTOS = (process.env.FOTOS_TREM ?? '').split(',').filter(Boolean) as Tamanho[];
const PASTA = process.env.TREM_PASTA ?? 'capturas-027/parte3/t34';
const DIA = 0.42;
const NOITE = 0.96;
type V3 = [number, number, number];
interface Trem {
  trilho: { cx: number; cz: number; y: number; meio: number; raio: number };
  saida: V3;
  estacao: { x0: number; x1: number; z0: number; z1: number; y: number };
  tunel: { x0: number; x1: number };
  portal: { x: number; z: number; vao: number };
}
interface Carro {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

/**
 * Abre o mundo. `nitido`: no computador, na resolução cheia (as fotos e os vídeos); a conferência
 * fica na resolução do jogo (desenhando por software, a cheia dá poucos quadros por segundo).
 */
async function abrir(browser: Browser, tamanho: Tamanho, id: string, video?: string, nitido = false): Promise<Page> {
  const ctx = await browser.newContext({
    ...TAMANHOS[tamanho],
    ...(video ? { recordVideo: { dir: video, size: TAMANHOS[tamanho].viewport } } : {}),
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`erro na página: ${String(e)}`));
  await page.addInitScript(() => {
    try {
      localStorage.setItem('terrario:config', JSON.stringify({ distancia: 4, mostrarFps: false, mostrarAtalhos: false, qualidade: 'alta' }));
    } catch {
      // sem armazenamento
    }
    // a hora do primeiro toque na tela (antes de o jogo ver: o tempo do toque até sentar)
    const w = window as unknown as { __toqueEm: number | null };
    w.__toqueEm = null;
    window.addEventListener('pointerdown', () => (w.__toqueEm ??= performance.now()), { capture: true });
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
    // a câmera das fotos e do vídeo de cima: solta, num lugar e olhando um ponto
    const w = window as unknown as { __camTrem: { p: number[]; a: number[]; fov: number } | null };
    w.__camTrem = null;
    const scene = e.cenaBabylon!();
    scene.onBeforeCameraRenderObservable.add((cam) => {
      const f = w.__camTrem;
      if (!f) return;
      const c = cam as unknown as {
        fov: number;
        position: { set(x: number, y: number, z: number): void; clone(): { set(x: number, y: number, z: number): unknown } };
        setTarget(v: unknown): void;
        getViewMatrix(f: boolean): unknown;
      };
      c.fov = f.fov;
      c.position.set(f.p[0], f.p[1], f.p[2]);
      const alvo = c.position.clone();
      alvo.set(f.a[0], f.a[1], f.a[2]);
      c.setTarget(alvo);
      c.getViewMatrix(true);
      scene.updateTransformMatrix(true);
    });
  }, DIA);
  await page.addStyleTag({ content: '.toast-area, .dica-mira { display: none !important; }' });
  return page;
}

const planoTrem = (page: Page) => page.evaluate(() => window.__brumaluz!.baile!()!.passeios.trem as unknown as Trem);
const tremNaTela = (page: Page) =>
  page.evaluate(() => window.__brumaluz!.baileTrem?.() ?? null) as Promise<{ visivel: boolean; carros: Carro[]; noTunel: boolean } | null>;
const pes = (page: Page) => page.evaluate(() => window.__brumaluz!.jogadorPes!() as V3);

/** A criança na plataforma, na frente do trem parado, até o laço inteiro estar desenhado. */
async function naEstacao(page: Page, trem: Trem) {
  await page.evaluate(([x, y, z]) => window.__brumaluz!.teleportar!(x, z, y), trem.saida);
  await page.waitForFunction(() => window.__brumaluz!.baileTrem?.()?.visivel === true, undefined, { timeout: 120_000 });
  await page.waitForTimeout(2000);
}

/** Toca (de verdade) no meio do vagão `c` na tela: o dedo no celular, o clique no computador. */
async function tocarNoVagao(page: Page, tamanho: Tamanho, c: number) {
  const carro = (await tremNaTela(page))!.carros[c];
  await page.evaluate((q) => window.__brumaluz!.mirarPonto!(q.x, q.y + 0.85, q.z), carro);
  await page.waitForTimeout(800);
  const t = await page.evaluate((q) => window.__brumaluz!.telaDoPonto!(q.x, q.y + 0.85, q.z), carro);
  expect(t).not.toBeNull();
  await page.evaluate(() => ((window as unknown as { __toqueEm: number | null }).__toqueEm = null));
  if (tamanho === 'pc') await page.mouse.click(t!.x, t!.y);
  else await page.touchscreen.tap(t!.x, t!.y);
}

for (const tela of ['empe', 'deitado', 'pc'] as const)
  test(`o trem (${tela}): um toque no vagão senta, ele sai e anda, a câmera passa no túnel e o "Sair" no túnel desce na estação`, async ({
    browser,
  }) => {
    test.setTimeout(600_000);
    const page = await abrir(browser, tela, `trem-027-${tela}`);
    const trem = await planoTrem(page);
    await naEstacao(page, trem);
    expect(await page.evaluate(() => window.__brumaluz!.bailePasseios!.sentado())).toBeNull();
    const parado = (await tremNaTela(page))!.carros;

    // o toque no vagão do meio: senta (com o trem na estação, o pulinho é já) e ele sai sozinho
    await tocarNoVagao(page, tela, 2);
    const tempos = await page.evaluate(async (parado) => {
      const e = window.__brumaluz!;
      const w = window as unknown as { __toqueEm: number | null };
      const quadro = () => new Promise<number>((r) => requestAnimationFrame(r));
      let sentou: number | null = null;
      let andou: number | null = null;
      const t0 = performance.now();
      while (performance.now() - t0 < 10_000 && andou === null) {
        const t = await quadro();
        if (sentou === null && e.bailePasseios!.noLugar()) sentou = t;
        const c = e.baileTrem!()!.carros[0];
        if (andou === null && Math.hypot(c.x - parado[0].x, c.z - parado[0].z) > 1e-3) andou = t;
      }
      const toque = w.__toqueEm;
      return {
        toque: toque !== null,
        sentou: toque !== null && sentou !== null ? (sentou - toque) / 1000 : null,
        andou: toque !== null && andou !== null ? (andou - toque) / 1000 : null,
      };
    }, parado);
    console.log(`TREM-027 ${tela} tempos ${JSON.stringify(tempos)}`);
    expect(tempos.toque).toBe(true);
    // (os tempos só valem no aparelho, dono, 4 dez: aqui eles vão para o registro; a conferência é
    // que senta e que o trem sai sozinho, nunca antes da espera)
    // (o trem sai `ESPERA_TREM` depois de a primeira criança sentar, D4: "~3 s"; a medida da spec,
    // "do toque até o trem andar, até 3 s", é essa espera mais a viagem do toque até o núcleo)
    expect(tempos.sentou).not.toBeNull();
    expect(tempos.andou).not.toBeNull();
    expect(tempos.andou!).toBeGreaterThan(ESPERA_TREM - 0.5);
    const sentado = await page.evaluate(() => window.__brumaluz!.bailePasseios!.sentado());
    // (o lugar é o núcleo que escolhe: o vagão que já tem gente, ou o primeiro)
    expect(sentado).toMatchObject({ b: 'trem' });

    // a bordo, pelo túnel: a câmera fica dentro do vão (nunca do lado de fora da parede de tábuas
    // ou do arco), e a criança segue no lugar dela
    const t0 = trem.tunel.x0;
    const t1 = trem.tunel.x1;
    // (cada quadro da volta inteira, a bordo: a câmera que cai no corte do túnel tem que estar no
    // vão; os quadros com a criança no túnel contam à parte)
    const volta = await page.evaluate(
      async ({ t0, t1, cz, raio }) => {
        const e = window.__brumaluz!;
        const quadro = () => new Promise<number>((r) => requestAnimationFrame(r));
        const amostras: { cam: number[]; pes: number[]; noTunel: boolean }[] = [];
        const ini = performance.now();
        while (performance.now() - ini < 40_000 && e.bailePasseios!.noLugar()) {
          await quadro();
          const p = e.jogadorPes!();
          const noTunel = p[0] > t0 && p[0] < t1 && Math.abs(p[2] - (cz + raio)) < 1;
          const s = (e as unknown as { salaBaile?: () => { camOlho: number[] } }).salaBaile?.();
          if (s) amostras.push({ cam: s.camOlho, pes: [...p], noTunel });
        }
        return { amostras, fps: amostras.length / ((performance.now() - ini) / 1000) };
      },
      { t0, t1, cz: trem.trilho.cz, raio: trem.trilho.raio },
    );
    const tz = trem.trilho.cz + trem.trilho.raio;
    const ty = trem.trilho.y;
    // A regra, em cada quadro da volta: a linha da câmera até a cabeça da criança nunca atravessa
    // a casca do túnel (as paredes de tábuas, o arco e a moldura das bocas). Entre as bocas, cada
    // ponto dela fica no vão; de fora, a câmera olha pela boca (e nunca fica dentro da casca).
    const BOCA = 0.2;
    let piorFolga = Infinity;
    let noCorte = 0;
    const ruins: { cam: number[]; pes: number[]; folga: number }[] = [];
    const naCasca = (x: number, y: number, z: number) => {
      if (x < t0 - BOCA || x > t1 + BOCA) return null;
      const dz = z - tz;
      const dy = y - ty;
      if (Math.abs(dz) > TUNEL_TREM.raio + 0.3 || dy > TUNEL_TREM.parede + TUNEL_TREM.raio + 0.3) return null;
      return folgaNoTunel(dz, dy);
    };
    for (const { cam, pes } of volta.amostras) {
      const cabeca = [pes[0], pes[1] + 1.3, pes[2]];
      let pior: number | null = null;
      for (let k = 0; k <= 50; k++) {
        const f = k / 50;
        const q = naCasca(cam[0] + (cabeca[0] - cam[0]) * f, cam[1] + (cabeca[1] - cam[1]) * f, cam[2] + (cabeca[2] - cam[2]) * f);
        if (q !== null) pior = pior === null ? q : Math.min(pior, q);
      }
      if (pior === null) continue;
      noCorte++;
      piorFolga = Math.min(piorFolga, pior);
      if (!(pior > 0)) ruins.push({ cam, pes, folga: pior });
    }
    const comElaNoTunel = volta.amostras.filter((a) => a.noTunel).length;
    console.log(
      `TREM-027 ${tela} túnel ${JSON.stringify({ quadros: volta.amostras.length, fps: volta.fps, comElaNoTunel, noCorte, piorFolga, ruins: ruins.length, exemplos: ruins.slice(0, 5) })}`,
    );
    // (a volta inteira desenhada, e quadros com ela e a câmera no túnel)
    expect(volta.amostras.length).toBeGreaterThan(20);
    expect(comElaNoTunel).toBeGreaterThan(0);
    expect(noCorte).toBeGreaterThan(0);
    expect(ruins).toEqual([]);
    expect(piorFolga).toBeLessThan(TUNEL_TREM.raio + 1);

    // o "Sair do brinquedo" no meio do túnel, na volta seguinte: desce na estação, fora da cerca
    await page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 40_000 });
    await page.waitForTimeout(1500);
    await tocarNoVagao(page, tela, 1);
    await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 10_000 });
    await page.waitForFunction(
      ({ t0, t1, tz }) => {
        const p = window.__brumaluz!.jogadorPes!();
        return p[0] > t0 + 1 && p[0] < t1 - 1 && Math.abs(p[2] - tz) < 1;
      },
      { t0, t1, tz },
      { timeout: 40_000, polling: 50 },
    );
    if (tela === 'empe') await escolherNaRoleta(page, 'sair-brinquedo');
    else await page.evaluate(() => window.__brumaluz!.sairDoBrinquedo!());
    await page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 10_000 });
    await page.waitForTimeout(2000);
    const fora = await pes(page);
    expect(Math.hypot(fora[0] - trem.saida[0], fora[2] - trem.saida[2])).toBeLessThan(3);
    expect(Math.abs(fora[1] - trem.saida[1])).toBeLessThan(0.5);
    await page.context().close();
  });

// ------------------------------------------------------------------------------ as fotos
for (const tela of FOTOS)
  test(`fotos do trem (${tela})`, async ({ browser }) => {
    test.setTimeout(900_000);
    const page = await abrir(browser, tela, `trem-027-fotos-${tela}`, undefined, true);
    const pasta = `${PASTA}/${tela === 'pc' ? 'computador' : tela}`;
    mkdirSync(pasta, { recursive: true });
    const foto = async (nome: string, espera = 1500) => {
      await page.waitForTimeout(espera);
      await page.screenshot({ path: `${pasta}/${nome}.jpg`, type: 'jpeg', quality: 88 });
      console.log(`FOTO ${pasta}/${nome}`);
    };
    const camera = (p: V3 | null, a: V3 = [0, 0, 0], fov = 0.9) =>
      page.evaluate(({ p, a, fov }) => ((window as unknown as { __camTrem: unknown }).__camTrem = p ? { p, a, fov } : null), { p, a, fov });
    const trem = await planoTrem(page);
    const { cx, cz, y, meio, raio } = trem.trilho;
    const tz = cz + raio;
    // (em pé, a tela estreita: a câmera mais longe)
    const longe = tela === 'empe' ? 1.45 : 1;
    await naEstacao(page, trem);
    for (const [h, nome] of [
      [DIA, 'dia'],
      [NOITE, 'noite'],
    ] as const) {
      await page.evaluate((h) => (window.__brumaluz!.hora = h), h);
      // a estação: o arco com a abóbora, a plataforma e o trem parado, de quem chega da praça
      await camera([trem.portal.x - 3.5 * longe, y + 3.2, trem.portal.z - 6.5 * longe], [trem.portal.x + 1, y + 1.2, trem.portal.z + 3.5]);
      await foto(`estacao-${nome}`, 2500);
      // o túnel claro com os fantasminhas nas janelinhas, do gramado de fora do laço (antes das
      // árvores da beira)
      await camera([cx - 1, y + 2.2, tz + 3.6 + 1.2 * longe], [cx, y + 1.5, tz]);
      await foto(`tunel-${nome}`);
      // o laço inteiro de cima: o trilho, a cerquinha, o túnel e a estação
      await camera([cx, y + 14 * longe, cz - 12 * longe], [cx, y, cz + 1]);
      await foto(`laco-${nome}`);
      await camera(null);
    }
    // a bordo: uma foto por volta (desenhando por software, a foto demora mais que a passagem
    // no túnel): senta pelo toque, espera o trecho e tira a foto; depois espera a volta acabar
    const aBordo = async (nome: string, hora: number, x0: number, x1: number) => {
      await page.evaluate((h) => (window.__brumaluz!.hora = h), hora);
      await page.waitForTimeout(1500);
      await tocarNoVagao(page, tela, 2);
      await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 10_000 });
      if (x0 === x1) await foto(nome, 1200);
      else {
        await page.waitForFunction(
          ({ x0, x1, tz }) => {
            const p = window.__brumaluz!.jogadorPes!();
            return p[0] > x0 && p[0] < x1 && Math.abs(p[2] - tz) < 1;
          },
          { x0, x1, tz },
          { timeout: 40_000, polling: 30 },
        );
        await foto(nome, 0);
      }
      await page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 60_000 });
    };
    const { x0: b0, x1: b1 } = trem.tunel;
    await aBordo('a-bordo-sentada-dia', DIA, 0, 0);
    await aBordo('a-bordo-chegando-no-tunel-dia', DIA, b1 + 1.5, b1 + 4);
    await aBordo('a-bordo-no-tunel-dia', DIA, (b0 + b1) / 2 - 1, (b0 + b1) / 2 + 2);
    await aBordo('a-bordo-no-tunel-noite', NOITE, (b0 + b1) / 2 - 1, (b0 + b1) / 2 + 2);
    // o trem passando na curva do gramado, de noite, visto de fora (a fumacinha e as luzinhas): a
    // criança vai nele, e a câmera solta espera a locomotiva na curva
    await page.waitForTimeout(1500);
    await tocarNoVagao(page, tela, 2);
    await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 10_000 });
    await camera([cx + meio + raio + 4.5, y + 2.4, cz - 4], [cx + meio + 2, y + 0.8, cz]);
    await page.waitForFunction(
      ({ xc }) => {
        const c = window.__brumaluz!.baileTrem!()!.carros[0];
        return c.x > xc;
      },
      { xc: cx + meio + raio * 0.5 },
      { timeout: 40_000, polling: 30 },
    );
    await foto('passando-noite', 0);
    await camera(null);
    await page.context().close();
  });

// ------------------------------------------------------------------------------ os vídeos
test.describe(() => {
  test.skip(!process.env.VIDEO_TREM, 'os vídeos só com VIDEO_TREM=1');
  for (const [tela, nome] of [
    ['pc', 'volta-de-cima'],
    ['empe', 'a-bordo-empe'],
    ['deitado', 'a-bordo-deitado'],
  ] as const)
    test(`vídeo do trem: ${nome}`, async ({ browser }) => {
      test.setTimeout(900_000);
      const dir = `${PASTA}/video-bruto`;
      mkdirSync(dir, { recursive: true });
      const t00 = Date.now();
      const page = await abrir(browser, tela, `trem-027-video-${nome}`, dir, true);
      const trem = await planoTrem(page);
      await naEstacao(page, trem);
      const { cx, cz, y } = trem.trilho;
      if (nome === 'volta-de-cima')
        await page.evaluate(
          ({ p, a }) => ((window as unknown as { __camTrem: unknown }).__camTrem = { p, a, fov: 0.9 }),
          { p: [cx, y + 13, cz - 11], a: [cx, y, cz + 1] },
        );
      await tocarNoVagao(page, tela, 2);
      await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 10_000 });
      const ini = (Date.now() - t00) / 1000;
      await page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 60_000 });
      const fim = (Date.now() - t00) / 1000 + 1;
      await page.waitForTimeout(1000);
      const caminho = await page.video()!.path();
      await page.context().close();
      writeFileSync(`${dir}/${nome}.json`, JSON.stringify({ caminho, ini, fim }));
      console.log(`VIDEO ${nome} ${caminho} ${ini} ${fim}`);
    });
});

// ------------------------------------------------------------------------------ as contagens
test.describe(() => {
  test.skip(!process.env.CONTAGEM_TREM, 'as contagens só com CONTAGEM_TREM');
  test('as chamadas de desenho e os triângulos olhando o laço, com o trem passando (celular em pé)', async ({ browser }) => {
    test.setTimeout(900_000);
    const page = await abrir(browser, 'empe', 'trem-027-contagem');
    const temTrem = await page.evaluate(() => typeof window.__brumaluz!.baileTrem === 'function');
    let lugar = (process.env.CONTAGEM_TREM ?? '').split(',').map(Number);
    if (temTrem && lugar.length !== 4) {
      // (no ramo: do gramado, fora da cerca, olhando o laço de lado)
      const trem = await planoTrem(page);
      const { cx, cz, y, meio, raio } = trem.trilho;
      lugar = [cx + meio + raio + 5, y, cz - 2, -Math.PI / 2 - 0.25];
    }
    expect(lugar).toHaveLength(4);
    const [x, y, z, yaw] = lugar;
    await page.evaluate(({ x, y, z }) => window.__brumaluz!.teleportar!(x, z, y), { x, y, z });
    // os pedaços param de chegar
    let antes = -1;
    for (let i = 0; i < 40; i++) {
      await page.waitForTimeout(1500);
      const n = await page.evaluate(() => window.__brumaluz!.chunksCarregados ?? 0);
      if (n === antes && n >= 12) break;
      antes = n;
    }
    // no ramo, a medida com o trem parado e, de novo, com ele passando
    const medir = () =>
      page.evaluate(async (yaw) => {
        const e = window.__brumaluz!;
        e.apontar!(yaw, 0.15);
        const quadro = () => new Promise<number>((r) => requestAnimationFrame(r));
        for (let i = 0; i < 30; i++) await quadro();
        const scene = e.cenaBabylon!() as unknown as { getActiveIndices(): number };
        const d0 = e.desenho!();
        let n = 0;
        let tri = 0;
        const t0 = performance.now();
        while (performance.now() - t0 < 3000) {
          await quadro();
          tri = Math.max(tri, scene.getActiveIndices() / 3);
          n++;
        }
        const d1 = e.desenho!();
        return { desenhos: Math.round((d1.chamadas - d0.chamadas) / n), triangulos: Math.round(tri), malhas: d1.malhas };
      }, yaw);
    const parado = await medir();
    let passando = null;
    if (temTrem) {
      // a própria criança senta, o trem sai, ela desce (ele termina a volta vazio) e volta ao
      // lugar da medida
      const trem = await planoTrem(page);
      await page.evaluate(([x, y, z]) => window.__brumaluz!.teleportar!(x, z, y), trem.saida);
      await page.waitForTimeout(1500);
      await page.evaluate(() => window.__brumaluz!.bailePasseios!.sentar(0));
      await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 10_000 });
      await page.waitForTimeout(4000);
      await page.evaluate(() => window.__brumaluz!.sairDoBrinquedo!());
      await page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 10_000 });
      await page.evaluate(({ x, y, z }) => window.__brumaluz!.teleportar!(x, z, y), { x, y, z });
      await page.waitForTimeout(2000);
      passando = await medir();
      const andando = await page.evaluate(() => window.__brumaluz!.baileTrem!()!.carros[0]);
      console.log(`CONTAGEM-TREM locomotiva ${JSON.stringify(andando)}`);
    }
    const r = { lugar, temTrem, parado, passando };
    console.log(`CONTAGEM-TREM ${JSON.stringify(r)}`);
    mkdirSync(`${PASTA}`, { recursive: true });
    writeFileSync(`${PASTA}/contagem-${temTrem ? 'ramo' : 'main'}.json`, JSON.stringify(r, null, 2));
    await page.context().close();
  });
});
