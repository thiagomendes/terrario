import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { TAMANHOS, type Tamanho } from './guia-palco';

/**
 * Os ícones novos dos botões do título (pedido do dono, 1º dez: sem pixel, uma família macia de
 * brinquedo): cada botão do título tem o ícone novo, desenhado em vetor (sem os quadradinhos dos
 * pixicones), e o Voltar da tela do Personagem segue com o pixicone. Fotos do título inteiro e de
 * perto dos botões, nas três telas, em `capturas-028/icones/` só com FOTOS_ICONES=1.
 */
declare const process: { env: Record<string, string | undefined> };
const PASTA = 'capturas-028/icones';
const FOTOS = !!process.env.FOTOS_ICONES;

for (const tela of ['empe', 'deitado', 'pc'] as Tamanho[]) {
  test(`os ícones do título são da família nova (${tela})`, async ({ browser }) => {
    test.setTimeout(240_000);
    // (2× também no computador: a foto de perto precisa ver o traço)
    const ctx = await browser.newContext({ ...TAMANHOS[tela], deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.goto('/');
    await page.waitForFunction(() => window.__brumaluz?.ready === true, null, { timeout: 180_000 });
    for (const sel of ['[data-jogar-titulo]', '[data-abrir-mundos]', '[data-abrir-personagem]', '[data-abrir-config]', '[data-entrar-com-codigo]']) {
      const botao = page.locator(sel);
      await expect(botao, sel).toBeVisible();
      await expect(botao.locator('.icone-titulo svg'), `${sel}: o ícone novo`).toHaveCount(1);
      await expect(botao.locator('.pixicone'), `${sel}: sem pixicone`).toHaveCount(0);
    }
    if (FOTOS) {
      mkdirSync(PASTA, { recursive: true });
      const nome = tela === 'pc' ? 'computador' : tela;
      await page.waitForTimeout(2500);
      await page.screenshot({ path: `${PASTA}/titulo-${nome}.jpg`, type: 'jpeg', quality: 88 });
      await page.locator('.menu-titulo').screenshot({ path: `${PASTA}/botoes-${nome}.png` });
      console.log(`FOTO ${PASTA}/titulo-${nome}`);
    }
    await ctx.close();
  });
}
