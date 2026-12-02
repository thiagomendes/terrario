import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { TAMANHOS, type Tamanho } from './guia-palco';

/**
 * Spec 028 (T01): a abertura do Kubitoy no `index.html` (a turma no parque, o nome com o "toy" em
 * mel, o slogan e três bolinhas), desenhada antes de o jogo carregar.
 *
 * - **Aparece na hora:** com o 4G lento simulado (o do Lighthouse: 150 ms de ida e volta, 1,6 Mbit/s)
 *   e o módulo do jogo segurado, o nome na letra dele aparece em menos de 1 s, e a foto da turma
 *   chega logo atrás.
 * - **Pesa pouco:** a letra e a foto da tela somam no máximo 150 KB.
 * - **Nada de texto de "carregando" à vista:** ele fica só para o leitor de tela.
 *
 * As fotos das três telas (em `capturas-028/fase1/`) só com FOTOS_ABERTURA=1.
 */
declare const process: { env: Record<string, string | undefined> };

// (FOTOS_RAIZ: outra pasta, como a da rodada do portão)
const PASTA = process.env.FOTOS_RAIZ ?? 'capturas-028/fase1';

/** Segura o módulo do jogo: só o HTML puro, como no primeiro instante da página. */
async function segurarJogo(page: Page): Promise<() => void> {
  let soltar!: () => void;
  const segurar = new Promise<void>((r) => (soltar = r));
  await page.route(/\/(assets|src)\/.*\.(js|ts)(\?.*)?$/, async (rota) => {
    await segurar;
    await rota.continue();
  });
  return soltar;
}

/** O nome já na letra dele e a foto da turma já desenhada. */
const nomePronto = (page: Page) =>
  // (só a letra do nome: o `document.fonts.status` também espera outras letras da página, e
  // na primeira abertura do servidor ficou em "loading" além dos 10 s)
  page.evaluate(() => document.fonts.check('800 40px "Baloo 2"'));
const fotoPronta = (page: Page) =>
  page.evaluate(() => {
    // (1º dez: a foto é a da turma do logotipo, no céu liso da marca)
    const i = document.querySelector<HTMLImageElement>('#carregando .turma img');
    return !!i && i.complete && i.naturalWidth > 0;
  });

for (const tela of ['empe', 'deitado', 'pc'] as Tamanho[]) {
  test(`a abertura aparece na hora no 4G lento e pesa pouco (${tela})`, async ({ browser }) => {
    test.setTimeout(120_000);
    const ctx = await browser.newContext(TAMANHOS[tela]);
    const page = await ctx.newPage();
    const soltar = await segurarJogo(page);
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
    });
    // o peso de cada arquivo da abertura (a letra e a foto)
    const pesos = new Map<string, number>();
    cdp.on('Network.loadingFinished', (e) => pesos.set(e.requestId, e.encodedDataLength));
    const urls = new Map<string, string>();
    cdp.on('Network.requestWillBeSent', (e) => urls.set(e.requestId, e.request.url));

    const t0 = Date.now();
    await page.goto('/', { waitUntil: 'commit' });
    await expect.poll(() => nomePronto(page), { timeout: 10_000, intervals: [25] }).toBe(true);
    const tNome = Date.now() - t0;
    await expect.poll(() => fotoPronta(page), { timeout: 15_000, intervals: [25] }).toBe(true);
    const tFoto = Date.now() - t0;
    console.log(`ABERTURA ${tela}: o nome em ${tNome} ms, a foto em ${tFoto} ms`);
    // (revisão da 028, B3: a foto também tem teto, e chega com a abertura ainda na tela)
    expect(tFoto).toBeLessThan(1500);
    await expect(page.locator('#carregando')).toBeVisible();
    expect(await page.locator('#carregando').evaluate((el) => el.classList.contains('saindo'))).toBe(false);

    let kb = 0;
    for (const [id, url] of urls) if (/\/(fontes\/baloo2|abertura\/)/.test(url)) kb += (pesos.get(id) ?? 0) / 1024;
    console.log(`ABERTURA ${tela}: a letra e a foto, ${kb.toFixed(1)} KB`);
    expect(kb).toBeGreaterThan(10);
    expect(kb).toBeLessThanOrEqual(150);
    expect(tNome).toBeLessThan(1000);

    // nada de "carregando" à vista: o aviso fica para o leitor de tela
    const aviso = page.locator('[data-carregando-texto]');
    await expect(aviso).toHaveText('Carregando o mundo…');
    const caixa = await page.locator('#carregando .cartao').boundingBox();
    expect((caixa?.width ?? 0) * (caixa?.height ?? 0)).toBeLessThanOrEqual(1);
    await expect(page.locator('#carregando .bolinhas i')).toHaveCount(3);

    if (process.env.FOTOS_ABERTURA) {
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
      mkdirSync(PASTA, { recursive: true });
      // (as bolinhas paradas no meio do pulo, para a foto)
      await page.addStyleTag({ content: '#carregando .bolinhas i { animation-play-state: paused; animation-delay: -0.36s !important; }' });
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${PASTA}/abertura-${tela}.png` });
    }
    soltar();
    await ctx.close();
  });
}

/** Onde estão a turma, o nome e o slogan (na abertura ou no título). */
const caixasDaMarca = (page: Page, raiz: string) =>
  page.evaluate((r) => {
    const caixa = (s: string) => {
      const b = document.querySelector(`${r} ${s}`)!.getBoundingClientRect();
      return [b.left, b.top, b.width, b.height].map((v) => Math.round(v * 10) / 10);
    };
    return { turma: caixa('.turma'), nome: caixa('.nome'), slogan: caixa('.slogan') };
  }, raiz);

for (const tela of ['empe', 'deitado', 'pc'] as Tamanho[]) {
  // (1º dez, pedido do dono: o fundo é o céu liso da marca, que já é a cor, e só a turma tem
  // prévio. A guarda agora é essa: a caixa da turma já reservada no tamanho dela, com o prévio
  // desfocado dentro, e o nome no lugar de sempre, que não pula quando a foto chega)
  test(`antes de a foto chegar, a turma aparece desfocada no lugar dela e o nome não pula (${tela})`, async ({ browser }) => {
    test.setTimeout(60_000);
    const ctx = await browser.newContext(TAMANHOS[tela]);
    const page = await ctx.newPage();
    await segurarJogo(page);
    // a foto da turma segurada: só o prévio embutido no index.html
    let soltarFoto!: () => void;
    const foto = new Promise<void>((r) => (soltarFoto = r));
    await page.route(/\/abertura\/.*\.webp(\?.*)?$/, async (rota) => {
      await foto;
      await rota.continue();
    });
    await page.goto('/', { waitUntil: 'commit' });
    await expect.poll(() => nomePronto(page), { timeout: 10_000, intervals: [25] }).toBe(true);
    expect(await fotoPronta(page)).toBe(false);
    const previo = await page.evaluate(() => {
      const f = document.querySelector('#carregando .turma');
      return f ? getComputedStyle(f, '::before').backgroundImage : '';
    });
    expect(previo).toContain('data:image/webp');
    const antes = await caixasDaMarca(page, '#carregando');
    expect(antes.turma[2], 'a caixa da turma reservada').toBeGreaterThan(80);
    expect(antes.turma[3], 'a caixa da turma reservada').toBeGreaterThan(40);
    if (process.env.FOTOS_ABERTURA) {
      mkdirSync(PASTA, { recursive: true });
      await page.waitForTimeout(200);
      await page.screenshot({ path: `${PASTA}/abertura-previo-${tela}.png` });
    }
    soltarFoto();
    await expect.poll(() => fotoPronta(page), { timeout: 15_000 }).toBe(true);
    expect(await caixasDaMarca(page, '#carregando'), 'nada pula quando a foto chega').toEqual(antes);
    await ctx.close();
  });
}

for (const tela of ['empe', 'deitado', 'pc'] as Tamanho[]) {
  // 1º dez: da abertura para o título, a turma, o nome e o slogan ficam parados (só os botões
  // aparecem): as caixas deles, nas duas, a meio pixel uma da outra
  test(`da abertura para o título, o logotipo com a turma não pula (${tela})`, async ({ browser }) => {
    test.setTimeout(240_000);
    const ctx = await browser.newContext(TAMANHOS[tela]);
    const page = await ctx.newPage();
    const soltar = await segurarJogo(page);
    await page.goto('/', { waitUntil: 'commit' });
    await expect.poll(() => nomePronto(page), { timeout: 10_000, intervals: [25] }).toBe(true);
    await expect.poll(() => fotoPronta(page), { timeout: 15_000 }).toBe(true);
    const abertura = await caixasDaMarca(page, '#carregando');
    soltar();
    await page.waitForFunction(() => window.__brumaluz?.ready === true, null, { timeout: 180_000 });
    await expect(page.locator('.entrada .marca-titulo .turma.chegou')).toHaveCount(1);
    const titulo = await caixasDaMarca(page, '.entrada .marca-titulo');
    for (const k of ['turma', 'nome', 'slogan'] as const)
      abertura[k].forEach((v, i) => expect(Math.abs(titulo[k][i] - v), `${k}[${i}]: ${abertura[k]} e ${titulo[k]}`).toBeLessThanOrEqual(0.5));
    await ctx.close();
  });
}

test('quando a abertura falha, o aviso aparece num cartão por cima da turma', async ({ browser }) => {
  test.setTimeout(60_000);
  const ctx = await browser.newContext(TAMANHOS.empe);
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/');
  const botao = page.locator('[data-tentar-de-novo]');
  await expect(botao).toBeVisible({ timeout: 30_000 });
  const caixa = await page.locator('[data-carregando-texto]').boundingBox();
  expect(caixa?.width ?? 0).toBeGreaterThan(100);
  if (process.env.FOTOS_ABERTURA) {
    mkdirSync(PASTA, { recursive: true });
    await page.screenshot({ path: `${PASTA}/abertura-falhou-empe.png` });
  }
  await ctx.close();
});
