import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { TAMANHOS, type Tamanho } from './guia-palco';

/**
 * Fotos da abertura e do título no céu da marca (pedido do dono, 1º dez: o logotipo com a turma,
 * sem a arte da capa): a abertura, a passagem para o título (a abertura sumindo por cima dele), o
 * título e a tela do Personagem, nas três telas, em `capturas-028/titulo-ceu/`. Só com
 * FOTOS_TITULO_CEU=1.
 */
declare const process: { env: Record<string, string | undefined> };
const PASTA = 'capturas-028/titulo-ceu';
test.skip(!process.env.FOTOS_TITULO_CEU, 'fotos só com FOTOS_TITULO_CEU=1');

const fotoPronta = (page: Page) =>
  page.evaluate(() => {
    const i = document.querySelector<HTMLImageElement>('#carregando .turma img');
    return document.fonts.check('800 40px "Baloo 2"') && !!i && i.complete && i.naturalWidth > 0;
  });

for (const tela of ['empe', 'deitado', 'pc'] as Tamanho[]) {
  test(`fotos do céu da marca (${tela})`, async ({ browser }) => {
    test.setTimeout(300_000);
    const nome = tela === 'pc' ? 'computador' : tela;
    mkdirSync(PASTA, { recursive: true });
    const ctx = await browser.newContext(TAMANHOS[tela]);
    const page = await ctx.newPage();
    // a abertura: o módulo do jogo segurado, só o HTML
    let soltar!: () => void;
    const segurar = new Promise<void>((r) => (soltar = r));
    await page.route(/\/(assets|src)\/.*\.(js|ts)(\?.*)?$/, async (rota) => {
      await segurar;
      await rota.continue();
    });
    await page.goto('/', { waitUntil: 'commit' });
    await expect.poll(() => fotoPronta(page), { timeout: 15_000 }).toBe(true);
    await page.addStyleTag({ content: '#carregando .bolinhas i { animation-play-state: paused; animation-delay: -0.36s !important; }' });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${PASTA}/abertura-${nome}.jpg`, type: 'jpeg', quality: 88 });
    soltar();
    // a passagem: a abertura sumindo por cima do título
    await page.waitForFunction(() => !!document.querySelector('#carregando.saindo') || !document.querySelector('#carregando'), null, {
      timeout: 180_000,
      polling: 16,
    });
    await page.waitForTimeout(150);
    await page.screenshot({ path: `${PASTA}/passagem-${nome}.jpg`, type: 'jpeg', quality: 88 });
    await page.waitForFunction(() => window.__brumaluz?.ready === true, null, { timeout: 180_000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${PASTA}/titulo-${nome}.jpg`, type: 'jpeg', quality: 88 });
    await page.locator('[data-abrir-personagem]').click();
    await expect(page.locator('[data-previa-personagem]')).toBeVisible();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${PASTA}/personagem-${nome}.jpg`, type: 'jpeg', quality: 88 });
    console.log(`FOTO ${PASTA} ${nome}`);
    await ctx.close();
  });
}
