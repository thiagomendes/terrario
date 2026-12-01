import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { TAMANHOS, type Tamanho } from './guia-palco';

/**
 * Guarda do defeito no ar de 29 nov (achado pelo filho do dono): com a arte da marca no fundo do
 * título (spec 028), ao tocar em "Personagem" a tela ficava vazia, só com o botão "Jogar". O
 * fundo é `position: fixed` e, sem camada, pintava por cima de tudo o que não tem posição
 * própria na tela do Personagem (as abas, as fotos das roupas); só o que tinha posição (o
 * "Jogar") aparecia.
 *
 * Aqui, pelo toque de verdade, nas três telas: em todo botão e toda foto da tela do Personagem
 * que está à vista, quem recebe o toque no meio dele é a própria tela do Personagem, nunca a
 * foto do fundo; o boneco da prévia está desenhado; e o Mundos, as Configurações e o Entrar com
 * código abrem por cima do título. Fotos em `capturas-028/titulo-telas/` só com
 * FOTOS_TITULO_TELAS=1 (FOTOS_TITULO_SUFIXO junta um sufixo ao nome).
 */
declare const process: { env: Record<string, string | undefined> };
const PASTA = 'capturas-028/titulo-telas';
const SUFIXO = process.env.FOTOS_TITULO_SUFIXO ?? '';

/** Rola a tela até o elemento ficar no meio (sem esperar animação nenhuma parar). */
const rolarAte = async (page: Page, seletor: string) => {
  await page.evaluate((s) => document.querySelector(s)?.scrollIntoView({ block: 'center' }), seletor);
  await page.waitForTimeout(300);
};

const pronto = (p: Page) =>
  p.waitForFunction(() => window.__brumaluz?.ready === true, null, { timeout: 180_000 });

/**
 * Os botões e as fotos da tela do Personagem à vista que estão tapados (quem recebe o toque no
 * meio deles não é da tela do Personagem). Devolve quantos olhou e os tapados.
 */
const tapadosNoPersonagem = (page: Page) =>
  page.evaluate(() => {
    const tela = document.querySelector<HTMLElement>('.tela-personagem')!;
    const els = Array.from(tela.querySelectorAll<HTMLElement>('button, canvas, img, input'));
    let olhados = 0;
    const tapados: string[] = [];
    // o fundo da marca não recebe toque (pointer-events: none), e o elementFromPoint passaria
    // por ele: durante a conta, ele recebe, para a conta seguir a ordem em que a tela é pintada
    const sonda = document.createElement('style');
    sonda.textContent = '.entrada .fundo-marca, .entrada .fundo-marca * { pointer-events: auto !important; }';
    document.head.append(sonda);
    for (const el of els) {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      if (r.width < 8 || r.height < 8 || s.visibility === 'hidden' || s.display === 'none') continue;
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      if (x < 0 || y < 0 || x >= window.innerWidth || y >= window.innerHeight) continue;
      olhados++;
      const topo = document.elementFromPoint(x, y);
      if (!topo || !tela.contains(topo))
        tapados.push(`${el.tagName.toLowerCase()}.${el.className || el.getAttribute('data-aba') || ''} por ${topo?.className || topo?.tagName}`);
    }
    sonda.remove();
    return { olhados, tapados };
  });

for (const tela of ['empe', 'deitado', 'pc'] as Tamanho[]) {
  test(`as telas que saem do título aparecem por cima da arte (${tela})`, async ({ browser }) => {
    test.setTimeout(240_000);
    const ctx = await browser.newContext(TAMANHOS[tela]);
    const page = await ctx.newPage();
    await page.goto('/');
    await pronto(page);
    await expect(page.locator('[data-abrir-personagem]')).toBeVisible();

    // o Personagem: tudo o que está à vista é da tela do Personagem, no alto e rolando até o pé
    await page.locator('[data-abrir-personagem]').click();
    await expect(page.locator('.tela-personagem')).toBeVisible();
    await expect(page.locator('[data-previa-personagem]')).toBeVisible();
    await expect(page.locator('.tela-personagem [data-aba]').first()).toBeVisible();
    await page.waitForTimeout(1500);
    for (const alvo of ['[data-previa-personagem]', '.tela-personagem [data-aba]']) {
      // (a prévia respira sem parar: o scrollIntoViewIfNeeded do Playwright esperaria ela parar)
      await rolarAte(page, alvo);
      const { olhados, tapados } = await tapadosNoPersonagem(page);
      // (deitado, com a prévia no meio da tela, só ela e o voltar ficam à vista)
      expect(olhados, `${alvo}: botões e fotos à vista`).toBeGreaterThan(0);
      expect(tapados, `${alvo}: tapados pelo fundo`).toEqual([]);
    }
    // a prévia tem o boneco desenhado (pixels não transparentes)
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const c = document.querySelector<HTMLCanvasElement>('[data-previa-personagem]')!;
            const g = c.getContext('2d');
            if (!g || !c.width || !c.height) return 0;
            const d = g.getImageData(0, 0, c.width, c.height).data;
            let n = 0;
            for (let i = 3; i < d.length; i += 16) if (d[i] > 0) n++;
            return n;
          }),
        { timeout: 20_000 },
      )
      .toBeGreaterThan(50);
    if (process.env.FOTOS_TITULO_TELAS) {
      mkdirSync(PASTA, { recursive: true });
      await rolarAte(page, '[data-previa-personagem]');
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${PASTA}/personagem-${tela}${SUFIXO}.jpg`, type: 'jpeg', quality: 86 });
    }
    await page.locator('[data-voltar-titulo]').click();
    await expect(page.locator('[data-abrir-personagem]')).toBeVisible();

    // o Mundos e as Configurações: cada um abre por cima do título (spec 041: o "Entrar com
    // código" saiu; a lista do "Brincar junto" tem as fotos dela em brincar-junto-041)
    for (const [botao, nome] of [
      ['[data-abrir-mundos]', 'mundos'],
      ['[data-abrir-config]', 'config'],
    ] as const) {
      await page.locator(botao).click();
      const modal = page.locator('.modal-fundo:visible').last();
      await expect(modal, nome).toBeVisible({ timeout: 10_000 });
      const meio = await page.evaluate(() => {
        const topo = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
        return !!topo?.closest('.modal-fundo');
      });
      expect(meio, `${nome}: o meio da tela é do painel`).toBe(true);
      if (process.env.FOTOS_TITULO_TELAS) {
        await page.waitForTimeout(400);
        await page.screenshot({ path: `${PASTA}/${nome}-${tela}${SUFIXO}.jpg`, type: 'jpeg', quality: 86 });
      }
      await page.keyboard.press('Escape');
      await expect(page.locator('.modal-fundo:visible')).toHaveCount(0, { timeout: 5_000 });
      await expect(page.locator('[data-abrir-personagem]')).toBeVisible();
    }
    await ctx.close();
  });
}
