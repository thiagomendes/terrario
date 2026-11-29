import { test, type Page } from '@playwright/test';
import { TAMANHOS } from './guia-palco';

/**
 * Spec 028 (3ª revisão): o título com a arte da marca no fundo desenha o mundo escondido só a cada
 * 0,4 s. Aqui, medido no celular em pé: quantos quadros o mundo desenha por segundo no título, e
 * quanto o "Jogar" leva para entrar (do toque até a tela do jogo com 10 quadros desenhados) e o
 * maior tranco nos 3 s seguintes. Só na placa, com MEDIR_JOGAR=1 (rodadas: MEDIR_JOGAR_N).
 */
declare const process: { env: Record<string, string | undefined> };
test.skip(!process.env.MEDIR_JOGAR, 'medida só com MEDIR_JOGAR=1');

const N = Number(process.env.MEDIR_JOGAR_N ?? 3);

async function umaRodada(page: Page): Promise<{ desenhosTitulo: number; entrar: number; tranco: number }> {
  await page.goto('/');
  await page.waitForFunction(() => window.__brumaluz?.ready === true, null, { timeout: 180_000 });
  // os desenhos do mundo no título: conta as chamadas ao WebGL do canvas do jogo em 2 s
  await page.evaluate(() => {
    const w = window as unknown as { __desenhos: number };
    w.__desenhos = 0;
    const c = document.getElementById('cena') as HTMLCanvasElement | null;
    const gl = (c?.getContext('webgl2') ?? c?.getContext('webgl')) as WebGL2RenderingContext | null;
    if (!gl) return;
    const proto = Object.getPrototypeOf(gl) as { clear: (m: number) => void };
    const original = proto.clear;
    proto.clear = function (this: WebGL2RenderingContext, m: number) {
      if (this.canvas === c) w.__desenhos++;
      return original.call(this, m);
    };
  });
  await page.waitForTimeout(4000);
  const d0 = await page.evaluate(() => (window as unknown as { __desenhos: number }).__desenhos);
  await page.waitForTimeout(2000);
  const desenhosTitulo = ((await page.evaluate(() => (window as unknown as { __desenhos: number }).__desenhos)) - d0) / 2;
  // o "Jogar": do toque até 10 quadros desenhados do jogo, e o maior intervalo entre quadros
  const r = await page.evaluate(
    () =>
      new Promise<{ entrar: number; tranco: number }>((ok) => {
        const t0 = performance.now();
        (document.querySelector('[data-jogar-titulo]') as HTMLElement).click();
        let n = 0;
        let ultimo = t0;
        let entrar = 0;
        let tranco = 0;
        const passo = (t: number) => {
          if (!document.body.classList.contains('tela-titulo')) {
            n++;
            if (n === 10) entrar = t - t0;
            if (n > 1) tranco = Math.max(tranco, t - ultimo);
          }
          ultimo = t;
          if (t - t0 < 3000 + (entrar ? 0 : 5000)) requestAnimationFrame(passo);
          else ok({ entrar, tranco });
        };
        requestAnimationFrame(passo);
      }),
  );
  return { desenhosTitulo, ...r };
}

test('o título desenha pouco e o "Jogar" entra na hora', async ({ browser }) => {
  test.setTimeout(N * 240_000);
  const res: { desenhosTitulo: number; entrar: number; tranco: number }[] = [];
  for (let i = 0; i < N; i++) {
    const ctx = await browser.newContext(TAMANHOS.empe);
    const page = await ctx.newPage();
    res.push(await umaRodada(page));
    await ctx.close();
  }
  const med = (k: 'desenhosTitulo' | 'entrar' | 'tranco') => [...res.map((r) => r[k])].sort((a, b) => a - b)[Math.floor(res.length / 2)];
  console.log(`MEDIDA rodadas ${JSON.stringify(res.map((r) => ({ ...r, entrar: Math.round(r.entrar), tranco: Math.round(r.tranco) })))}`);
  console.log(
    `MEDIDA mediana: no título ${med('desenhosTitulo').toFixed(1)} desenhos/s; o Jogar em ${Math.round(med('entrar'))} ms; o maior tranco ${Math.round(med('tranco'))} ms`,
  );
});
