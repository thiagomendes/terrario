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
    // (spec 041: o "Entrar com código" saiu; o "Brincar junto" leva os dois bonecos, sem ícone)
    await expect(page.locator('[data-entrar-com-codigo]')).toHaveCount(0);
    for (const sel of ['[data-jogar-titulo]', '[data-abrir-mundos]', '[data-abrir-personagem]', '[data-abrir-config]']) {
      const botao = page.locator(sel);
      await expect(botao, sel).toBeVisible();
      await expect(botao.locator('.icone-titulo svg'), `${sel}: o ícone novo`).toHaveCount(1);
      await expect(botao.locator('.pixicone'), `${sel}: sem pixicone`).toHaveCount(0);
    }
    // o menu não cresce com o ícone novo (a coluna do título foi acertada para acabar acima da
    // turma): a altura de cada botão e do menu, com o ícone novo e com ele na caixa de 1em do
    // pixicone que ele substituiu
    const alturas = () =>
      page.evaluate(() => {
        const sels = ['[data-jogar-titulo]', '[data-abrir-mundos]', '[data-abrir-personagem]', '[data-abrir-config]', '[data-brincar-junto]', '.menu-titulo'];
        return sels.map((s) => Math.round(document.querySelector(s)!.getBoundingClientRect().height * 10) / 10);
      });
    const novas = await alturas();
    await page.addStyleTag({ content: '.icone-titulo-svg { width: 1em !important; height: 1em !important; margin: 0 !important; }' });
    const antigas = await alturas();
    await page.evaluate(() => document.querySelectorAll('style').forEach((s) => s.textContent?.includes('1em !important') && s.remove()));
    console.log(`ALTURAS ${tela} novas ${JSON.stringify(novas)} na caixa antiga ${JSON.stringify(antigas)}`);
    novas.forEach((h, i) => expect(h, `altura ${i}`).toBeLessThanOrEqual(antigas[i] + 0.5));
    if (FOTOS) {
      mkdirSync(PASTA, { recursive: true });
      const nome = tela === 'pc' ? 'computador' : tela;
      await page.waitForTimeout(2500);
      await page.locator('.menu-titulo').screenshot({ path: `${PASTA}/botoes-${nome}.png` });
      if (tela === 'pc') {
        // (o título inteiro do computador a 1×, como num monitor comum)
        const ctx1 = await browser.newContext(TAMANHOS.pc);
        const p1 = await ctx1.newPage();
        await p1.goto('/');
        await p1.waitForFunction(() => window.__brumaluz?.ready === true, null, { timeout: 180_000 });
        await p1.waitForTimeout(2500);
        await p1.screenshot({ path: `${PASTA}/titulo-${nome}.jpg`, type: 'jpeg', quality: 90 });
        await ctx1.close();
      } else await page.screenshot({ path: `${PASTA}/titulo-${nome}.jpg`, type: 'jpeg', quality: 88 });
      console.log(`FOTO ${PASTA}/titulo-${nome}`);
    }
    await ctx.close();
  });
}
