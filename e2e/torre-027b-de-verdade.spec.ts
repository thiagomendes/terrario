import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { criarMundo, TAMANHOS, type Tamanho } from './guia-palco';

/**
 * Conserto da torre do castelinho (Noite das Fantasias v2, achado do dono no iPhone): como a
 * criança sobe de verdade, sem chamar o `baileDentro.torre()` direto.
 * - **O dedo na escada:** o toque na tela (em pé e deitado) e o clique no computador, num ponto da
 *   escada desenhada, como a criança faz.
 * - **Andando até a escada:** com o controle (as teclas), entrando no vão.
 * Nos dois, o passeio inteiro: sobe pelo poço até o alto, passa pela janela, desce o escorregador
 * e acaba no gramado, na saída. As fotos de prova vão para `capturas-027/torre-fix/<tela>/`.
 */
declare const process: { env: Record<string, string | undefined> };
type P3 = [number, number, number];
const PASTA = process.env.FOTOS_RAIZ ?? 'capturas-027/torre-fix';

interface Torre {
  pe: P3;
  centro: [number, number];
  piso: number;
  alto: number;
  janela: P3;
  saida: P3;
}

async function abrir(page: Page, id: string): Promise<Torre> {
  await page.addInitScript(() => {
    try {
      localStorage.setItem('terrario:config', JSON.stringify({ distancia: 5, mostrarFps: false, mostrarAtalhos: false }));
    } catch {
      // sem armazenamento
    }
  });
  await criarMundo(page, id, 'noite-das-fantasias', {}, 1337);
  await page.goto(`/?mundo=${id}`);
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 240_000 });
  // spec 042: os ícones de brinquedo saem antes do passeio (sem placa, cada um segurava a linha
  // principal por até 0,6 s e o passeio do computador andava a 3 quadros por segundo)
  await page.waitForFunction(() => window.__brumaluz?.iconesProntos === true, undefined, { timeout: 120_000 });
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
    const e = window.__brumaluz!;
    e.pausarDia = true;
    e.hora = 0.42;
  });
  return page.evaluate(() => (window.__brumaluz!.baile!() as unknown as { dentro: { torre: Torre } }).dentro.torre);
}

const pes = (page: Page) => page.evaluate(() => window.__brumaluz!.jogadorPes!() as P3);
const noPasseio = (page: Page) => page.evaluate(() => !!window.__brumaluz!.baileDentro!.passeio());

/**
 * Acompanha o passeio do começo ao fim: o alto, a passagem pela janela, a descida e a chegada no
 * gramado, na saída. Tira as fotos de cada parte.
 */
async function passeioInteiro(page: Page, t: Torre, pasta: string): Promise<void> {
  await expect.poll(() => noPasseio(page), { timeout: 10_000 }).toBe(true);
  let alto = -Infinity;
  let pertoDaJanela = Infinity;
  let desceu = false;
  const fotos = new Set<string>();
  const foto = async (nome: string) => {
    if (fotos.has(nome)) return;
    fotos.add(nome);
    mkdirSync(pasta, { recursive: true });
    await page.screenshot({ path: `${pasta}/${nome}.jpg`, type: 'jpeg', quality: 86 });
  };
  const t0 = Date.now();
  while (Date.now() - t0 < 16_000) {
    const [x, y, z] = await pes(page);
    alto = Math.max(alto, y);
    pertoDaJanela = Math.min(pertoDaJanela, Math.hypot(x - t.janela[0], y - t.janela[1], z - t.janela[2]));
    const fase = await page.evaluate(
      () => (window.__brumaluz!.baileDentro!.passeio() as { fase?: string } | null)?.fase ?? null,
    );
    if (fase === 'sobe' && y > t.piso + 3) await foto('torre-subindo');
    if (fase === 'desce') {
      desceu = true;
      if (y < t.alto - 2) await foto('torre-descendo');
    }
    if (!fase && Date.now() - t0 > 3000) break;
    await page.waitForTimeout(120);
  }
  expect(alto, 'chegou lá no alto da torre').toBeGreaterThan(t.alto - 1);
  expect(pertoDaJanela, 'passou pela janela do alto').toBeLessThan(1);
  expect(desceu, 'desceu pelo escorregador').toBe(true);
  await page.waitForTimeout(800);
  expect(await noPasseio(page)).toBe(false);
  const [x, y, z] = await pes(page);
  expect(Math.hypot(x - t.saida[0], z - t.saida[2]), 'na saída do escorregador').toBeLessThan(1.5);
  expect(Math.abs(y - t.saida[1]), 'no chão do gramado').toBeLessThan(0.6);
  await foto('torre-chegada');
  // logo ao chegar, nada de subir de novo sozinha
  await page.waitForTimeout(2500);
  expect(await noPasseio(page)).toBe(false);
}

for (const tela of ['empe', 'deitado', 'pc'] as Tamanho[]) {
  test(`o dedo na escada sobe a torre e desce o escorregador (${tela})`, async ({ browser }) => {
    test.setTimeout(300_000);
    const ctx = await browser.newContext(TAMANHOS[tela]);
    const page = await ctx.newPage();
    const t = await abrir(page, `torre-dedo-${tela}`);
    const pasta = `${PASTA}/${tela === 'pc' ? 'computador' : tela}`;
    // no pé da escada, olhando para o poço
    const [px, py, pz] = t.pe;
    const yaw = Math.atan2(t.centro[0] - px, t.centro[1] - pz);
    await page.evaluate(
      ([x, z, y, yaw]) => {
        window.__brumaluz!.teleportar!(x, z, y);
        window.__brumaluz!.apontar!(yaw, 0.35);
      },
      [px, pz, py + 0.2, yaw] as const,
    );
    await page.waitForTimeout(2500);
    expect(await noPasseio(page)).toBe(false);
    mkdirSync(pasta, { recursive: true });
    await page.screenshot({ path: `${pasta}/torre-antes.jpg`, type: 'jpeg', quality: 86 });
    // o dedo num degrau da escada desenhada, já subindo no caracol (um quarto da subida, como a
    // conta de `jogo/torreBaile.ts`): longe do ponto único de antes, entre o pé e o meio do poço,
    // que era o único que valia
    const k = 0.25;
    const ang = Math.PI + 1.75 * Math.PI * 2 * k;
    const degrau: P3 = [t.centro[0] + Math.cos(ang) * 0.7, t.piso + 0.05 + (t.alto - t.piso - 0.05) * k + 0.6, t.centro[1] + Math.sin(ang) * 0.7];
    const p = await page.evaluate(([x, y, z]) => window.__brumaluz!.telaDoPonto!(x, y, z), degrau);
    expect(p, 'o degrau à vista na tela').not.toBeNull();
    const { w, h } = await page.evaluate(() => ({ w: innerWidth, h: innerHeight }));
    expect(p!.x > 0 && p!.x < w && p!.y > 0 && p!.y < h, 'o degrau dentro da tela').toBe(true);
    // (longe do ponto único de antes: mais que o raio do dedo, 60 px)
    const antigo = await page.evaluate(
      ([x, y, z]) => window.__brumaluz!.telaDoPonto!(x, y, z),
      [(t.pe[0] + t.centro[0]) / 2, t.pe[1] + 1.2, (t.pe[2] + t.centro[1]) / 2] as P3,
    );
    expect(Math.hypot(p!.x - antigo!.x, p!.y - antigo!.y), 'longe do ponto de antes').toBeGreaterThan(60);
    if (tela === 'pc') await page.mouse.click(p!.x, p!.y);
    else await page.touchscreen.tap(p!.x, p!.y);
    await passeioInteiro(page, t, pasta);
    await ctx.close();
  });
}

test('andando com o controle para dentro do vão da escada, sobe a torre e desce o escorregador', async ({
  browser,
}) => {
  test.setTimeout(300_000);
  const ctx = await browser.newContext(TAMANHOS.pc);
  const page = await ctx.newPage();
  const t = await abrir(page, 'torre-andando');
  // um passo antes do pé da escada, de frente para o vão
  const [px, py, pz] = t.pe;
  const vao: [number, number] = [Math.floor(t.centro[0]) - 1.4, t.centro[1] + 0.4];
  const yaw = Math.atan2(vao[0] - px, vao[1] - pz);
  const [ax, az] = [px - Math.sin(yaw) * 1.5, pz - Math.cos(yaw) * 1.5];
  await page.evaluate(
    ([x, z, y, yaw]) => {
      window.__brumaluz!.teleportar!(x, z, y);
      window.__brumaluz!.apontar!(yaw, 0.35);
    },
    [ax, az, py + 0.2, yaw] as const,
  );
  await page.waitForTimeout(2500);
  expect(await noPasseio(page)).toBe(false);
  // anda para a frente até o passeio começar (no máximo 6 s)
  await page.keyboard.down('KeyW');
  await expect
    .poll(() => noPasseio(page), { timeout: 6_000, intervals: [100] })
    .toBe(true)
    .finally(() => page.keyboard.up('KeyW'));
  await page.keyboard.up('KeyW');
  await passeioInteiro(page, t, `${PASTA}/andando`);
  await ctx.close();
});
