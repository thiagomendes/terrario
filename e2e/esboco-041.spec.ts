import { test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { TAMANHOS, type Tamanho } from './guia-palco';

/**
 * Fotos do esboço da 041 "Brincar junto" (`?esboco=041`), para o dono: o botão das duas carinhas
 * e a bandeirinha do mundo no título, a lista de mundos abertos (os brasões, sem rosto de
 * ninguém), a criança batendo na porta, a porta se abrindo (aceito), a porta com o coraçãozinho
 * (recusado), o mastro com a bandeirinha no mundo e o cartão do dono por cima do jogo. Só na
 * placa, com FOTOS_041=empe,deitado,pc (as telas):
 *
 *   E2E_ENV="-e FOTOS_041=empe,deitado,pc" scripts/e2e-gpu.sh e2e/esboco-041.spec.ts --workers 1 --trace off
 *
 * As fotos vão para capturas-041/esboco/<tela>/.
 */
declare const process: { env: Record<string, string | undefined> };
const TELAS = (process.env.FOTOS_041 ?? '').split(',').filter(Boolean) as Tamanho[];
const BRASOES = process.env.FOTOS_041_BRASOES === '1';
test.skip(!TELAS.length && !BRASOES, 'fotos do esboço 041 só com FOTOS_041 ou FOTOS_041_BRASOES=1');

const PASTA = 'capturas-041/esboco';

// A prancha dos brasões (FOTOS_041_BRASOES=1): os 16 bichos, as 8 cores e os 4 enfeites, em
// capturas-041/esboco/brasoes.png.
if (BRASOES)
  test('esboço 041: a prancha dos brasões', async ({ browser }) => {
    test.setTimeout(240_000);
    const page = await (await browser.newContext({ viewport: { width: 1240, height: 1200 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => console.log(`erro na página: ${String(e)}`));
    await page.goto('/?esboco=041');
    await page.waitForFunction(() => !!window.__esboco041, null, { timeout: 180_000 });
    await page.evaluate(() => window.__esboco041!.brasoes());
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    await page.locator('.esb041-prancha').screenshot({ path: `${PASTA}/brasoes.png` });
    console.log(`FOTO ${PASTA}/brasoes.png`);
    await page.context().close();
  });

async function foto(page: Page, pasta: string, nome: string, espera = 1000) {
  await page.waitForTimeout(espera);
  await page.screenshot({ path: `${pasta}/${nome}.jpg`, type: 'jpeg', quality: 88 });
  console.log(`FOTO ${pasta}/${nome}`);
}
const api = (page: Page, chamada: string) =>
  page.evaluate((c) => {
    const w = window as unknown as { __esboco041: Record<string, (...a: unknown[]) => unknown> };
    const [nome, arg] = c.split(':');
    return w.__esboco041[nome](arg === undefined ? undefined : Number(arg)) as unknown;
  }, chamada);

for (const tela of TELAS)
  test(`esboço 041: brincar junto (${tela})`, async ({ browser }) => {
    test.setTimeout(300_000);
    const nome = tela === 'pc' ? 'computador' : tela;
    const pasta = `${PASTA}/${nome}`;
    mkdirSync(pasta, { recursive: true });
    const page = await (await browser.newContext(TAMANHOS[tela])).newPage();
    page.on('pageerror', (e) => console.log(`erro na página: ${String(e)}`));
    await page.addInitScript(() => {
      try {
        localStorage.setItem('terrario:config', JSON.stringify({ mostrarFps: false, mostrarAtalhos: false }));
      } catch {
        // sem armazenamento
      }
    });
    await page.goto('/?esboco=041');
    await page.waitForFunction(() => window.__brumaluz?.ready === true, null, { timeout: 180_000 });
    await page.waitForSelector('.botao-brincar-junto', { timeout: 30_000 });
    await page.evaluate(() => {
      const e = window.__brumaluz!;
      e.pausarDia = true;
      e.hora = 0.42;
    });
    // (o nome de teste do amigo de mentirinha fica fora da foto)
    await page.addStyleTag({ content: '.toast-area, .rotulo-amigo { display: none !important; }' });
    await foto(page, pasta, '1-titulo', 2500);
    await api(page, 'lista');
    await foto(page, pasta, '2-lista', 1500);
    // (FOTOS_041_ATE=lista: só o título e a lista, para refazer a marca do brincar junto)
    if (process.env.FOTOS_041_ATE === 'lista') {
      await page.context().close();
      return;
    }
    // o toque no cartão do Peixe Azul (o mundo de quem joga aqui, para o fluxo fechar)
    await page.evaluate(() => {
      const c = document.querySelectorAll<HTMLElement>('.esb041 .cartao-mundo')[1];
      const r = c.getBoundingClientRect();
      const d = document.createElement('div');
      d.className = 'esb041-dedo';
      d.style.left = `${r.left + r.width * 0.6}px`;
      d.style.top = `${r.top + r.height * 0.45}px`;
      document.body.append(d);
    });
    await foto(page, pasta, '2b-lista-toque', 400);
    await page.evaluate(() => document.querySelectorAll('.esb041-dedo').forEach((d) => d.remove()));
    await api(page, 'espera:1');
    await foto(page, pasta, '3-espera', 2500);
    await api(page, 'aceito');
    await foto(page, pasta, '4-aceito', 1400);
    await api(page, 'espera:1');
    await page.waitForTimeout(1500);
    await api(page, 'recusado');
    await foto(page, pasta, '5-recusado', 900);
    await api(page, 'fechar');
    // no mundo do dono: o mastro com a bandeirinha do mundo e o cartão de quem bateu
    await page.locator('[data-jogar-titulo]').click();
    await page.waitForTimeout(2500);
    console.log(`MASTRO ${JSON.stringify(await api(page, 'mastro'))}`);
    await foto(page, pasta, '6-mundo-bandeirinha', 2000);
    await api(page, 'dono');
    await foto(page, pasta, '7-dono', 2500);
    // a raia do dono, para a prancha do fluxo: o toque no ✗, o toque no verde e o amigo chegando
    await api(page, 'tocar:0');
    await foto(page, pasta, '8-dono-nao', 600);
    await page.evaluate(() => document.querySelectorAll('.esb041-dedo').forEach((d) => d.remove()));
    await api(page, 'dono');
    await page.waitForTimeout(800);
    await api(page, 'tocar:1');
    await foto(page, pasta, '9-dono-sim', 600);
    await page.evaluate(() => document.querySelectorAll('.esb041-dedo').forEach((d) => d.remove()));
    await api(page, 'chegou');
    await foto(page, pasta, '10-dono-amigo-chegou', 1800);
    await page.context().close();
  });
