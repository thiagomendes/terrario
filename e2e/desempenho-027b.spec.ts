import { test, type Page } from '@playwright/test';
import { criarMundo } from './guia-palco';

/**
 * Spec 027, parte 2 (T31): o pior caso por dentro de cada sala e da festa no palco, na placa, só
 * com MEDIR_027B=1 (e E2E_SEM_VSYNC=1). Roda igual na `main` (a parte 1: as mesmas posições, sem o
 * lado de dentro nem o show) e no ramo, para alternar os dois na mesma sessão.
 * Celular em pé (390x844, toque), CPU 4x, a resolução fixa (`?escala=0.75`), de noite (0,86),
 * a distância 3 (a da T22).
 *
 * - **vovo, loja, castelo:** a criança no meio da sala; quatro rumos, 3 s parada em cada.
 * - **palco:** na plateia, a 6 blocos da beira, olhando para o palco; no ramo, com o show
 *   (`festaDeTeste('show')`: a banda, o Bento no bumbo e a dança); quatro rumos.
 *
 * Por lugar, o pior dos quatro rumos: as chamadas de desenho por quadro, os triângulos do quadro e
 * os quadros por segundo. A régua da spec: até 250 chamadas e 450 mil triângulos no pior caso.
 *
 *   E2E_ENV="-u 1000:1000 -e HOME=/tmp -e MEDIR_027B=1 -e E2E_SEM_VSYNC=1" \
 *     scripts/e2e-gpu.sh e2e/desempenho-027b.spec.ts --workers 1 --trace off
 */
declare const process: { env: Record<string, string | undefined> };
test.skip(!process.env.MEDIR_027B, 'só com MEDIR_027B=1');
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

const LENTO = Number(process.env.DESACELERAR_CPU ?? 4);
const NOITE = 0.86;
type Sala = { x0: number; z0: number; x1: number; z1: number; y: number };
/**
 * As salas e o palco da semente 1337 (de `baileDoMundo(1337)` no ramo): na `main` o lado de dentro
 * não existe, e a medida vai às mesmas posições. No ramo, a suíte lê do jogo e confere.
 */
const SALAS: Record<'vovo' | 'loja' | 'castelo', Sala> = {
  vovo: { x0: -48, z0: -235, x1: -40, z1: -231, y: 76 },
  loja: { x0: -2, z0: -185, x1: 10, z1: -173, y: 76 },
  castelo: { x0: -84, z0: -144, x1: -74, z1: -133, y: 76 },
};
const PALCO = { x0: -33, z0: -195, x1: -17, z1: -191, y: 76 };

async function abrir(page: Page) {
  await page.addInitScript(() => {
    HTMLElement.prototype.requestPointerLock = function () {
      return Promise.resolve();
    } as typeof HTMLElement.prototype.requestPointerLock;
    try {
      localStorage.setItem('terrario:config', JSON.stringify({ distancia: 3, mostrarFps: false, mostrarAtalhos: false }));
    } catch {
      // sem armazenamento
    }
  });
  await criarMundo(page, 'desempenho-027b', 'noite-das-fantasias', {}, 1337);
  await page.goto('/?mundo=desempenho-027b&escala=0.75');
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 300_000 });
  await page.evaluate((h) => {
    document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
    const e = window.__brumaluz!;
    e.pausarDia = true;
    e.hora = h;
    e.definirClima?.('limpo');
    (window as unknown as { __almaUi?: { hud: { fechar(): void } } }).__almaUi?.hud.fechar();
  }, NOITE);
  await page.addStyleTag({ content: '.toast-area, .dica-mira { display: none !important; }' });
}

/** Espera os pedaços pararem de chegar. */
async function assentar(page: Page) {
  let antes = -1;
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(1500);
    const n = await page.evaluate(() => window.__brumaluz!.chunksCarregados ?? 0);
    if (n === antes && n >= 12) break;
    antes = n;
  }
  await page.waitForTimeout(1500);
}

/** 3 s parada no rumo `yaw`: os quadros, as chamadas por quadro e os triângulos do quadro. */
const medirRumo = (page: Page, yaw: number) =>
  page.evaluate(async (yaw) => {
    const e = window.__brumaluz!;
    e.apontar!(yaw, 0.1);
    const quadro = () => new Promise<number>((r) => requestAnimationFrame(r));
    for (let i = 0; i < 30; i++) await quadro();
    const scene = e.cenaBabylon!() as unknown as { getActiveIndices(): number };
    const d0 = e.desenho!();
    const t0 = performance.now();
    let n = 0;
    let tri = 0;
    let maior = 0;
    let ultimo = t0;
    while (performance.now() - t0 < 3000) {
      const t = await quadro();
      maior = Math.max(maior, t - ultimo);
      ultimo = t;
      tri = Math.max(tri, scene.getActiveIndices() / 3);
      n++;
    }
    const d1 = e.desenho!();
    return {
      fps: Math.round((n / ((performance.now() - t0) / 1000)) * 10) / 10,
      desenhos: Math.round((d1.chamadas - d0.chamadas) / n),
      triangulos: Math.round(tri),
      maiorMs: Math.round(maior),
    };
  }, yaw);

test('o pior caso por dentro das três salas e da festa no palco (celular em pé, CPU 4x)', async ({ page }) => {
  test.setTimeout(900_000);
  await abrir(page);
  await assentar(page);
  // no ramo, as salas vêm do jogo (a medida confere que são as mesmas da tabela)
  const doJogo = await page.evaluate(() => (window.__brumaluz!.baile!() as unknown as { dentro?: { salas: Record<string, unknown> } }).dentro?.salas ?? null);
  const temShow = await page.evaluate(() => typeof window.__brumaluz!.festaDeTeste === 'function');
  const cdp = await page.context().newCDPSession(page);
  const lugares: [string, number, number, number, number][] = [
    ...(Object.entries(SALAS) as [string, Sala][]).map(
      ([k, s]) => [k, (s.x0 + s.x1 + 1) / 2, (s.z0 + s.z1 + 1) / 2, s.y, 0] as [string, number, number, number, number],
    ),
    ['palco', (PALCO.x0 + PALCO.x1 + 1) / 2, PALCO.z1 + 6.5, PALCO.y, Math.PI],
  ];
  const resultado: Record<string, unknown> = {};
  for (const [nome, x, z, y, olhar] of lugares) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await page.evaluate(({ x, z, y }) => {
      const e = window.__brumaluz!;
      e.voar?.(false);
      e.teleportar!(x, z, y);
    }, { x, z, y });
    await assentar(page);
    if (nome === 'palco' && temShow) {
      await page.evaluate(() => window.__brumaluz!.festaDeTeste!('show'));
      await page.waitForFunction(() => window.__brumaluz!.festaDoPalco?.()?.tipo === 'show', undefined, { timeout: 20_000 });
      await page.waitForTimeout(3000);
    }
    const sala = await page.evaluate(() => (window.__brumaluz as unknown as { salaBaile?: () => { k: number; dentro: boolean } }).salaBaile?.() ?? null);
    if (LENTO > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: LENTO });
    await page.waitForTimeout(2000);
    const rumos = [];
    for (let r = 0; r < 4; r++) rumos.push(await medirRumo(page, olhar + (r * Math.PI) / 2));
    resultado[nome] = {
      pior: {
        desenhos: Math.max(...rumos.map((m) => m.desenhos)),
        triangulos: Math.max(...rumos.map((m) => m.triangulos)),
        fps: Math.min(...rumos.map((m) => m.fps)),
        maiorMs: Math.max(...rumos.map((m) => m.maiorMs)),
      },
      rumos,
      dentro: sala?.dentro ?? null,
      show: nome === 'palco' ? temShow : undefined,
    };
    console.log(`DESEMPENHO-027B ${nome} ${JSON.stringify(resultado[nome])}`);
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  console.log(`DESEMPENHO-027B resumo ${JSON.stringify({ salasDoJogo: doJogo, mesmas: doJogo ? Object.keys(SALAS).every((k) => JSON.stringify((doJogo as Record<string, Sala>)[k]).includes(`"x0":${SALAS[k as keyof typeof SALAS].x0}`)) : null })}`);
});
