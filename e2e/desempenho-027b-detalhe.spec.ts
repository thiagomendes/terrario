import { test, type Page } from '@playwright/test';
import { criarMundo } from './guia-palco';

/**
 * Spec 027, parte 2 (T31): de onde vêm as chamadas e os triângulos por dentro (só com
 * DETALHE_027B=1). As mesmas posições e a mesma câmera de `desempenho-027b.spec.ts`; em cada lugar,
 * no rumo mais pesado, as malhas ativas agrupadas pelo nome (sem as coordenadas do pedaço): quantas,
 * quantos triângulos e quantas instâncias.
 *
 *   E2E_ENV="-u 1000:1000 -e HOME=/tmp -e DETALHE_027B=1" scripts/e2e-gpu.sh e2e/desempenho-027b-detalhe.spec.ts --workers 1 --trace off
 */
declare const process: { env: Record<string, string | undefined> };
test.skip(!process.env.DETALHE_027B, 'só com DETALHE_027B=1');
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

type Sala = { x0: number; z0: number; x1: number; z1: number; y: number };
const SALAS: Record<'vovo' | 'loja' | 'castelo', Sala> = {
  vovo: { x0: -48, z0: -235, x1: -40, z1: -231, y: 76 },
  loja: { x0: -2, z0: -185, x1: 10, z1: -173, y: 76 },
  castelo: { x0: -84, z0: -144, x1: -74, z1: -133, y: 76 },
};
const PALCO = { x0: -33, z0: -195, x1: -17, z1: -191, y: 76 };

async function abrir(page: Page) {
  await page.addInitScript(() => {
    try {
      localStorage.setItem('terrario:config', JSON.stringify({ distancia: 3, mostrarFps: false, mostrarAtalhos: false }));
    } catch {
      // sem armazenamento
    }
  });
  await criarMundo(page, 'detalhe-027b', 'noite-das-fantasias', {}, 1337);
  await page.goto('/?mundo=detalhe-027b&escala=0.75');
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 300_000 });
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
    const e = window.__brumaluz!;
    e.pausarDia = true;
    e.hora = 0.86;
  });
}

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

const detalhe = (page: Page, yaw: number) =>
  page.evaluate(async (yaw) => {
    const e = window.__brumaluz!;
    e.apontar!(yaw, 0.1);
    for (let i = 0; i < 40; i++) await new Promise((r) => requestAnimationFrame(r));
    const scene = e.cenaBabylon!() as unknown as {
      getActiveMeshes(): { data: Array<{ name: string; getTotalIndices(): number; thinInstanceCount?: number; subMeshes?: unknown[]; instances?: unknown[] }>; length: number };
      getActiveIndices(): number;
    };
    const ativos = scene.getActiveMeshes();
    const grupos = new Map<string, { n: number; tri: number; sub: number }>();
    for (let i = 0; i < ativos.length; i++) {
      const m = ativos.data[i];
      const nome = m.name.replace(/-?-?\d+,-?\d+/g, '').replace(/\d+/g, '#');
      const g = grupos.get(nome) ?? { n: 0, tri: 0, sub: 0 };
      g.n++;
      g.tri += (m.getTotalIndices() / 3) * Math.max(1, m.thinInstanceCount ?? 1);
      g.sub += m.subMeshes?.length ?? 1;
      grupos.set(nome, g);
    }
    const lista = [...grupos.entries()].sort((a, b) => b[1].tri - a[1].tri).slice(0, 30);
    return { total: Math.round(scene.getActiveIndices() / 3), malhas: ativos.length, lista: lista.map(([k, v]) => `${k}: ${v.n} malhas, ${Math.round(v.tri / 1000)} mil tri`) };
  }, yaw);

test('de onde vem o peso por dentro', async ({ page }) => {
  test.setTimeout(900_000);
  await abrir(page);
  await assentar(page);
  const lugares: [string, number, number, number][] = [
    // (`SO_PALCO=1`: só o palco, com o show)
    ...(process.env.SO_PALCO
      ? []
      : (Object.entries(SALAS) as [string, Sala][]).map(([k, s]) => [k, (s.x0 + s.x1 + 1) / 2, (s.z0 + s.z1 + 1) / 2, s.y] as [string, number, number, number])),
    ['palco', (PALCO.x0 + PALCO.x1 + 1) / 2, PALCO.z1 + 6.5, PALCO.y],
  ];
  for (const [nome, x, z, y] of lugares) {
    await page.evaluate(({ x, z, y }) => window.__brumaluz!.teleportar!(x, z, y), { x, z, y });
    await assentar(page);
    // (no palco, com o show, como na medida)
    if (nome === 'palco' && (await page.evaluate(() => typeof window.__brumaluz!.festaDeTeste === 'function'))) {
      await page.evaluate(() => window.__brumaluz!.festaDeTeste!('show'));
      await page.waitForFunction(() => window.__brumaluz!.festaDoPalco?.()?.tipo === 'show', undefined, { timeout: 20_000 });
      await page.waitForTimeout(1500);
    }
    // (`PERFIL_027B=1`: de onde vem o tempo de CPU, 6 s parado no rumo 0, as funções que mais
    // gastam por conta própria)
    if (process.env.PERFIL_027B) {
      await page.evaluate((yaw) => window.__brumaluz!.apontar!(yaw, 0.1), nome === 'palco' ? Math.PI : 0);
      await page.waitForTimeout(1500);
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Profiler.enable');
      await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
      await cdp.send('Profiler.start');
      await page.waitForTimeout(6000);
      const { profile } = (await cdp.send('Profiler.stop')) as {
        profile: { nodes: { id: number; callFrame: { functionName: string; url: string; lineNumber: number } }[]; samples: number[] };
      };
      const porNo = new Map<number, string>();
      for (const n of profile.nodes) {
        const arq = n.callFrame.url.split('/').pop()?.split('?')[0] ?? '';
        porNo.set(n.id, `${n.callFrame.functionName || '(anônima)'} ${arq}:${n.callFrame.lineNumber + 1}`);
      }
      const conta = new Map<string, number>();
      for (const s of profile.samples) {
        const k = porNo.get(s) ?? '?';
        conta.set(k, (conta.get(k) ?? 0) + 1);
      }
      const total = profile.samples.length || 1;
      const top = [...conta.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30);
      console.log(`PERFIL ${nome}\n  ${top.map(([k, v]) => `${((v * 100) / total).toFixed(1)}% ${k}`).join('\n  ')}`);
      await cdp.detach();
    }
    let pior: Awaited<ReturnType<typeof detalhe>> | null = null;
    for (let r = 0; r < 4; r++) {
      const d = await detalhe(page, (nome === 'palco' ? Math.PI : 0) + (r * Math.PI) / 2);
      // (o total de cada rumo, com a câmera de verdade e os três grupos mais pesados)
      const cam = await page.evaluate(() => {
        const c = (window.__brumaluz!.cenaBabylon!() as unknown as { activeCamera: { globalPosition: { x: number; y: number; z: number } } }).activeCamera.globalPosition;
        return `${c.x.toFixed(1)},${c.y.toFixed(1)},${c.z.toFixed(1)}`;
      });
      console.log(`RUMO ${nome} ${r} ${d.total} olho ${cam} | ${d.lista.slice(0, 3).join(' | ')}`);
      if (!pior || d.total > pior.total) pior = d;
    }
    console.log(`DETALHE ${nome} total ${pior!.total} tri, ${pior!.malhas} malhas\n  ${pior!.lista.join('\n  ')}`);
  }
});
