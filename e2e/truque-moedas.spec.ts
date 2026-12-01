import { expect, test, type Page } from '@playwright/test';
import { TAMANHOS } from './guia-palco';

/**
 * TEMPORÁRIO (sai antes da 020): o truque escondido das moedinhas (dono, 29 nov). Na tela de
 * título, 7 toques seguidos no "toy" do logotipo dão 1000 moedinhas uma vez por dia no aparelho
 * (dono, 1 dez); os toques não entram no jogo, e a segunda vez no dia (mesmo recarregando) não dá nada.
 */
const moedas = (page: Page) =>
  page.evaluate(() => {
    try {
      return (JSON.parse(localStorage.getItem('terrario:alma-crianca') ?? '{}') as { moedas?: number }).moedas ?? 0;
    } catch {
      return 0;
    }
  });

/**
 * 7 toques com o dedo no "toy", um logo depois do outro (no ponto dele na tela: o `tap` do
 * localizador espera o logotipo, que flutua, ficar parado, e passava de 1 s entre os toques).
 */
async function seteToques(page: Page): Promise<void> {
  const c = await page.locator('.titulo-oculto span').boundingBox();
  expect(c, 'o "toy" à vista').not.toBeNull();
  for (let i = 0; i < 7; i++) {
    await page.touchscreen.tap(c!.x + c!.width / 2, c!.y + c!.height / 2);
    await page.waitForTimeout(150);
  }
}

test('7 toques no "toy" do título dão 1000 moedinhas, uma vez por dia no aparelho', async ({ browser }) => {
  test.setTimeout(300_000);
  const ctx = await browser.newContext(TAMANHOS.empe);
  const page = await ctx.newPage();
  await page.goto('/');
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 240_000 });
  await expect(page.locator('.entrada')).toBeVisible();
  const antes = await moedas(page);
  await seteToques(page);
  await expect.poll(() => moedas(page), { timeout: 5_000 }).toBe(antes + 1000);
  // os toques não entraram no jogo: o título continua à vista
  await expect(page.locator('.entrada')).toBeVisible();
  // a segunda vez no mesmo dia, mesmo recarregando, não dá nada
  await page.reload();
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 240_000 });
  await seteToques(page);
  await page.waitForTimeout(1000);
  expect(await moedas(page)).toBe(antes + 1000);
  await ctx.close();
});
