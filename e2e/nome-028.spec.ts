import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { TAMANHOS, type Tamanho } from './guia-palco';

/**
 * Spec 028 (T03): nada de "Terrário" que o jogador veja.
 *
 * - **Nas telas:** o texto, o `title`, o `aria-label` e o `alt` à vista na tela de título, na pausa,
 *   nos créditos (Configurações → Áudio) e no convite de amigos, sem distinguir maiúscula nem acento.
 * - **No jogo montado:** "Terrário" acentuado em nenhum `dist/assets/*.js` (o `npm run build` do
 *   servidor do teste acabou de montar o `dist`).
 *
 * As fotos da T04 (a abertura, o título, a pausa e os créditos, nas três telas, em
 * `capturas-028/fase1/`) só com FOTOS_NOME=1.
 */
declare const process: { env: Record<string, string | undefined> };

const TERRARIO = /terr[aá]rio/i;
// (FOTOS_RAIZ: outra pasta, como a da rodada do portão)
const PASTA = process.env.FOTOS_RAIZ ?? 'capturas-028/fase1';

const pronto = (p: Page) =>
  p.waitForFunction(() => window.__brumaluz?.ready === true, null, { timeout: 180_000 });

/** O que aparece em `raiz` (o texto e os atributos que o leitor de tela e o dedo veem). */
const textoDe = (page: Page, raiz: string) =>
  page.evaluate((raiz) => {
    const r = document.querySelector(raiz);
    if (!r) return null;
    const partes: string[] = [];
    const visivel = (el: Element) => {
      const s = getComputedStyle(el);
      return s.display !== 'none' && s.visibility !== 'hidden';
    };
    for (const el of [r, ...r.querySelectorAll('*')]) {
      if (!visivel(el)) continue;
      for (const a of ['title', 'aria-label', 'alt']) {
        const v = el.getAttribute(a);
        if (v) partes.push(v);
      }
    }
    partes.push((r as HTMLElement).innerText ?? '');
    return partes.join(' | ');
  }, raiz);

test('nada de Terrário na tela de título, na pausa e nos créditos', async ({ page }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await pronto(page);
  expect(await page.title()).toBe('Kubitoy');
  // a tela de título: o logotipo é o nome, com o "toy" em mel
  const titulo = await textoDe(page, '.entrada');
  expect(titulo).toContain('Kubitoy');
  expect(titulo?.match(TERRARIO)?.[0] ?? null).toBeNull();
  await expect(page.locator('.titulo-oculto')).toHaveAttribute('aria-label', 'Kubitoy');
  // a pausa
  await page.locator('[data-jogar-titulo]').click();
  await page.waitForTimeout(2500);
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('brumaluz:pausar')));
  await expect(page.locator('[data-pausa]')).toBeVisible();
  expect((await textoDe(page, '[data-pausa]'))?.match(TERRARIO)?.[0] ?? null).toBeNull();
  // os créditos (Configurações → Áudio), com a letra do nome e a licença dela. Cada toque pelo
  // próprio clique do botão: a pausa e o painel entram animados, e o vizinho ainda em movimento
  // cobria o ponto do mouse
  await page.locator('[data-pausa-config]').dispatchEvent('click');
  await expect(page.locator('[data-painel-config]')).toBeVisible();
  await page.locator('.abas [data-aba="audio"]').dispatchEvent('click');
  const cred = page.locator('[data-creditos-sons]');
  await expect(cred).toBeVisible();
  await cred.locator('summary').dispatchEvent('click');
  await expect(cred).toContainText('Baloo 2');
  await expect(cred).toContainText('Open Font License');
  const config = await textoDe(page, '[data-painel-config]');
  expect(config).toContain('Kubitoy');
  expect(config?.match(TERRARIO)?.[0] ?? null).toBeNull();
});

test('nada de Terrário no convite de amigos', async ({ page }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await pronto(page);
  await page.locator('[data-abrir-mundos]').click();
  await page.locator('.form-novo [data-tema="vila-neon"]').click();
  await page.locator('[data-novo-nome]').fill('Casa da Ana');
  await page.locator('[data-com-amigos]').check();
  await page.locator('[data-novo-apelido]').fill('Ana');
  await page.locator('[data-criar-mundo]').click();
  // (spec 041: o convite sem código; o painel espera os amigos)
  await expect(page.locator('[data-painel-amigos] [data-esperando]')).toBeVisible({ timeout: 120_000 });
  const convite = await textoDe(page, '[data-painel-amigos]');
  expect(convite?.match(TERRARIO)?.[0] ?? null).toBeNull();
});

test('nada de Terrário acentuado no jogo montado (dist/assets)', () => {
  const pasta = 'dist/assets';
  const achados = readdirSync(pasta)
    .filter((f) => f.endsWith('.js'))
    .filter((f) => readFileSync(`${pasta}/${f}`, 'utf8').includes('Terrário'));
  expect(achados, `"Terrário" em: ${achados.join(', ')}`).toEqual([]);
});

// (revisão da 028, B7: a licença da letra do nome vai junto com o jogo montado; o texto curto dos
// créditos é cobrado no tests/ui/nomeKubitoy.test.ts)
test('a licença da Baloo 2 vai junto com o jogo montado (dist/fontes)', () => {
  expect(readFileSync('dist/fontes/baloo2-OFL.txt', 'utf8')).toContain('SIL Open Font License, Version 1.1');
});

// ------------------------------------------------------------------ as fotos da T04
const FOTOS = !!process.env.FOTOS_NOME;
for (const tela of ['empe', 'deitado', 'pc'] as Tamanho[]) {
  test(`fotos do nome: abertura, título, pausa e créditos (${tela})`, async ({ browser }) => {
    test.skip(!FOTOS, 'fotos só com FOTOS_NOME=1');
    test.setTimeout(300_000);
    const nome = tela === 'pc' ? 'computador' : tela;
    const pasta = `${PASTA}/${nome}`;
    mkdirSync(pasta, { recursive: true });
    const ctx = await browser.newContext(TAMANHOS[tela]);
    const page = await ctx.newPage();
    // a abertura: o módulo do jogo segurado, só o HTML (como no primeiro instante)
    let soltar!: () => void;
    const segurar = new Promise<void>((r) => (soltar = r));
    await page.route(/\/(assets|src)\/.*\.(js|ts)(\?.*)?$/, async (rota) => {
      await segurar;
      await rota.continue();
    });
    // (sem esperar o "load": ele espera o módulo do jogo, que está segurado)
    await page.goto('/', { waitUntil: 'commit' });
    await page.waitForFunction(() => {
      const i = document.querySelector<HTMLImageElement>('#carregando .fundo img');
      return document.fonts.check('800 40px "Baloo 2"') && !!i && i.complete && i.naturalWidth > 0;
    });
    await page.screenshot({ path: `${pasta}/nome-abertura.jpg`, type: 'jpeg', quality: 86 });
    soltar();
    // (3ª revisão: a passagem da abertura para o título, no meio, com a abertura sumindo por cima
    // do título; a foto e o nome têm de estar no mesmo lugar nas duas)
    await page.waitForFunction(() => !!document.querySelector('#carregando.saindo') || !document.querySelector('#carregando'), null, {
      timeout: 180_000,
      polling: 16,
    });
    await page.screenshot({ path: `${pasta}/nome-passagem.jpg`, type: 'jpeg', quality: 86 });
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${pasta}/nome-passagem-2.jpg`, type: 'jpeg', quality: 86 });
    await pronto(page);
    await page.evaluate(() => {
      const e = window.__brumaluz!;
      e.pausarDia = true;
      e.hora = 0.42;
    });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${pasta}/nome-titulo.jpg`, type: 'jpeg', quality: 86 });
    await page.locator('[data-jogar-titulo]').click();
    await page.waitForTimeout(2500);
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('brumaluz:pausar')));
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${pasta}/nome-pausa.jpg`, type: 'jpeg', quality: 86 });
    await page.locator('[data-pausa-config]').dispatchEvent('click');
    await expect(page.locator('[data-painel-config]')).toBeVisible();
    await page.locator('.abas [data-aba="audio"]').dispatchEvent('click');
    const cred = page.locator('[data-creditos-sons]');
    await expect(cred).toBeVisible();
    await cred.locator('summary').dispatchEvent('click');
    await cred.locator('.lista-creditos').evaluate((el) => {
      const h = [...el.querySelectorAll('h4')].find((q) => q.textContent === 'Letra do nome');
      h?.scrollIntoView({ block: 'start' });
    });
    await cred.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${pasta}/nome-creditos.jpg`, type: 'jpeg', quality: 86 });
    await ctx.close();
  });
}
