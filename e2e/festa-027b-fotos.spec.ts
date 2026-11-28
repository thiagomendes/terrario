import { test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { criarMundo, TAMANHOS, type Tamanho } from './guia-palco';

/**
 * Fotos da 027, parte 2 (T30): o desenho das n6 a n8 na tela (os instrumentos no lugar deles, o
 * "blub" do caldeirão e as estrelinhas da poção, o confete da festa no palco e o bumbo do Bento no
 * show). O desenho é chamado direto pela `estado.festaBaile` (os eventos do núcleo são da T29).
 * Só na placa:
 *
 *   E2E_ENV="-e FOTOS_FESTA=empe,pc" scripts/e2e-gpu.sh e2e/festa-027b-fotos.spec.ts --workers 2 --trace off
 */
declare const process: { env: Record<string, string | undefined> };
const QUAL = (process.env.FOTOS_FESTA ?? '').split(',').filter(Boolean);
test.skip(!QUAL.length, 'fotos da festa só com FOTOS_FESTA');
test.describe.configure({ mode: 'parallel' });

type V3 = [number, number, number];
const PASTA = 'capturas-027/parte2/t30';
const TELAS = (['empe', 'deitado', 'pc'] as Tamanho[]).filter((t) => QUAL.includes(t));

async function abrir(page: Page, tela: Tamanho): Promise<void> {
  await page.addInitScript(() => {
    try {
      localStorage.setItem('terrario:config', JSON.stringify({ distancia: 5, mostrarFps: false, mostrarAtalhos: false, qualidade: 'alta' }));
    } catch {
      // sem armazenamento
    }
  });
  await criarMundo(page, 'festa-027b', 'noite-das-fantasias', {}, 1337);
  await page.goto(`/?mundo=festa-027b${tela === 'pc' ? '&escala=1' : ''}`);
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 240_000 });
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
    const e = window.__brumaluz!;
    e.pausarDia = true;
    e.hora = 0.42;
    e.definirClima?.('limpo');
    const w = window as unknown as { __camFoto: { p: V3; a: V3; fov: number } | null };
    w.__camFoto = null;
    const scene = e.cenaBabylon!();
    scene.onBeforeCameraRenderObservable.add((cam) => {
      const f = w.__camFoto;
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
  });
  await page.addStyleTag({ content: '.toast-area, .dica-mira { display: none !important; }' });
}

const camera = (page: Page, p: V3 | null, a: V3 = [0, 0, 0], fov = 1) =>
  page.evaluate(({ p, a, fov }) => {
    (window as unknown as { __camFoto: unknown }).__camFoto = p ? { p, a, fov } : null;
  }, { p, a, fov });

async function foto(page: Page, pasta: string, nome: string, espera = 1000) {
  mkdirSync(pasta, { recursive: true });
  await page.waitForTimeout(espera);
  await page.screenshot({ path: `${pasta}/${nome}.jpg`, type: 'jpeg', quality: 88 });
  console.log(`FOTO ${pasta}/${nome}`);
}

/** Leva a criança até (x, z) e espera o chão em volta chegar. */
async function ir(page: Page, x: number, y: number, z: number, yaw: number) {
  await page.evaluate(
    ({ x, y, z, yaw }) => {
      window.__brumaluz!.teleportar!(x, z, y);
      window.__brumaluz!.apontar!(yaw, 0.4);
    },
    { x, y, z, yaw },
  );
  await page.waitForTimeout(5000);
}

type Festa = { caldeirao(fim?: boolean): void; festa(tipo: 'desfile' | 'show', desde: number): void; estado(): unknown };
const festa = (page: Page, f: (q: Festa) => void) =>
  page.evaluate((src) => {
    const q = (window.__brumaluz as unknown as { festaBaile: Festa }).festaBaile;
    new Function('q', src)(q);
  }, `(${f.toString()})(q)`);

for (const tela of TELAS)
  test(`fotos da festa (${tela})`, async ({ browser }) => {
    test.setTimeout(600_000);
    const page = await (await browser.newContext(TAMANHOS[tela])).newPage();
    await abrir(page, tela);
    const pasta = `${PASTA}/${tela === 'pc' ? 'computador' : tela}`;
    const fov = tela === 'empe' ? 1.25 : 0.9;
    const d = await page.evaluate(() => {
      const b = window.__brumaluz!.baile!() as unknown as {
        dentro: { instrumentos: { x: number; y: number; z: number; dir: number; qual: string }[]; caldeirao: V3 };
        pontos: { palco: { x0: number; z0: number; x1: number; z1: number; y: number }; postos: { bento: V3 } };
      };
      return { instrumentos: b.dentro.instrumentos, caldeirao: b.dentro.caldeirao, palco: b.pontos.palco, bento: b.pontos.postos.bento };
    });
    // os três instrumentos no lugar deles (a câmera de foto na frente de cada um)
    for (const q of d.instrumentos) {
      const a = (q.dir * Math.PI) / 2;
      // (a criança do lado, para não tapar a câmera de foto)
      await ir(page, q.x + Math.sin(a) * 1.4 + Math.cos(a) * 1.3, Math.floor(q.y), q.z + Math.cos(a) * 1.4 - Math.sin(a) * 1.3, a + Math.PI);
      await camera(page, [q.x + Math.sin(a) * 2.4, q.y + 1.3, q.z + Math.cos(a) * 2.4], [q.x, q.y + 0.2, q.z], fov);
      await foto(page, pasta, `instrumento-${q.qual}`, 1500);
      await camera(page, null);
    }
    // o caldeirão: o "blub" e as estrelinhas da poção
    const [cx, cy, cz] = d.caldeirao;
    await ir(page, cx, cy, cz + 2.5, Math.PI);
    await camera(page, [cx + 0.6, cy + 2.6, cz + 3.0], [cx, cy + 1.6, cz], fov);
    await page.waitForTimeout(800);
    await festa(page, (q) => q.caldeirao());
    await foto(page, pasta, 'caldeirao-blub', 600);
    await page.waitForTimeout(1500);
    await festa(page, (q) => q.caldeirao(true));
    await foto(page, pasta, 'caldeirao-pocao', 450);
    await camera(page, null);
    // a festa no palco: o desfile (o confete) e o show (o bumbo do Bento)
    const p = d.palco;
    const [mx, mz] = [(p.x0 + p.x1 + 1) / 2, (p.z0 + p.z1 + 1) / 2];
    await ir(page, mx, p.y, mz + 8, Math.PI);
    for (const tipo of ['desfile', 'show'] as const) {
      // (a festa desta tela, como a do núcleo: o confete, as cópias do desfile, a dança e o
      // Bento no bumbo)
      await page.evaluate((tipo) => (window.__brumaluz as unknown as { festaDeTeste: (t: string) => void }).festaDeTeste(tipo), tipo);
      await camera(page, [mx + 1.5, p.y + 4.5, p.z1 + 9], [mx, p.y + 1.5, mz], fov);
      await foto(page, pasta, `palco-${tipo}`, 3200);
      if (tipo === 'show') {
        // o Bento de perto, batendo no bumbo (duas batidas: a esquerda e a direita)
        const [bx, by, bz] = d.bento;
        await camera(page, [bx + 1.6, by + 2.0, bz + 4.2], [bx, by + 1.0, bz + 0.6], fov);
        await foto(page, pasta, 'palco-show-bumbo', 300);
        await foto(page, pasta, 'palco-show-bumbo-2', 300);
      }
      await page.waitForTimeout(tipo === 'desfile' ? 6000 : 0);
    }
    await camera(page, null);
  });
