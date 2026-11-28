import { test } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';

/**
 * Esboço da spec 028: as imagens da marca, renderizadas no nosso motor (`?esboco=marca`), em PNG
 * em `capturas-028/marca/`. Só na placa, com a lista das peças:
 *
 *   E2E_ENV="-e FOTOS_MARCA=capa,capa-2,abertura,icone" scripts/e2e-gpu.sh e2e/marca-028.spec.ts --workers 1 --trace off
 *
 * O ícone sai também reduzido (48 e 96 px, como na loja e na tela do aparelho) para conferir se
 * lê pequenininho; os símbolos, os três juntos em 48 px.
 */
declare const process: { env: Record<string, string | undefined> };
const QUAIS = (process.env.FOTOS_MARCA ?? '').split(',').filter(Boolean);
test.skip(!QUAIS.length, 'imagens da marca só com FOTOS_MARCA');

const PASTA = 'capturas-028/marca';
const TAMANHO: Record<string, [number, number]> = {
  'simbolo-dragao': [1024, 1024],
  'simbolo-caixa': [1024, 1024],
  'simbolo-moto': [1024, 1024],
  icone: [1024, 1024],
  'icone-chapado': [1024, 1024],
  capa: [2048, 1000],
  'capa-2': [2048, 1000],
  abertura: [1290, 2796],
};
const TRANSPARENTE = new Set(['simbolo-dragao', 'simbolo-caixa', 'simbolo-moto']);

for (const peca of QUAIS)
  test(`marca: ${peca}`, async ({ browser }) => {
    test.setTimeout(240_000);
    const [w, h] = TAMANHO[peca];
    const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage();
    page.on('pageerror', (e) => console.log(`ERRO ${peca}: ${e.message}`));
    await page.goto(`/?esboco=marca&peca=${peca}`);
    await page.waitForFunction(() => window.__marca?.pronta === true || !!window.__marca?.erro, undefined, { timeout: 180_000 });
    const erro = await page.evaluate(() => window.__marca?.erro ?? null);
    if (erro) throw new Error(erro);
    await page.waitForTimeout(800);
    mkdirSync(PASTA, { recursive: true });
    const arquivo = `${PASTA}/${peca}.png`;
    await page.screenshot({ path: arquivo, type: 'png', omitBackground: TRANSPARENTE.has(peca) });
    console.log(`FOTO ${arquivo}`);
    if (peca.startsWith('icone') || TRANSPARENTE.has(peca)) {
      // pequenininho: 48 e 96 px, num fundo claro e num escuro (a tela do aparelho)
      const b64 = readFileSync(arquivo, 'base64');
      await page.setViewportSize({ width: 360, height: 120 });
      await page.setContent(`<body style="margin:0;display:flex;gap:20px;padding:12px;background:#f2f2f2">
        <img src="data:image/png;base64,${b64}" style="width:48px;height:48px;border-radius:11px">
        <img src="data:image/png;base64,${b64}" style="width:96px;height:96px;border-radius:22px">
        <div style="background:#1e2a5a;padding:10px;border-radius:12px;display:flex;gap:12px">
          <img src="data:image/png;base64,${b64}" style="width:48px;height:48px;border-radius:11px">
        </div></body>`);
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${PASTA}/${peca}-pequeno.png`, type: 'png' });
    }
    await page.context().close();
  });
