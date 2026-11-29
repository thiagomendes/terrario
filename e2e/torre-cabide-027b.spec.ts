import { expect, test, type Page } from '@playwright/test';
import { criarMundo, TAMANHOS } from './guia-palco';

/**
 * Spec 027, parte 2 (T27 e T28): a cola da tela com o núcleo, no aparelho (o servidor local).
 * - **O cabide:** o toque na arara manda ao núcleo, que responde com a fantasia inteira; a tela
 *   veste pela aparência de sempre. Tocar de novo volta a de antes (aqui, nenhuma).
 * - **A torre num toque:** do pé da escada, o corpo sobe sozinho pelo poço, sai pela janela do
 *   alto e desce o escorregador até o gramado; no fim, a física volta, no chão, na saída.
 */
type P3 = [number, number, number];

async function abrir(page: Page): Promise<void> {
  await page.addInitScript(() => {
    try {
      localStorage.setItem('terrario:config', JSON.stringify({ distancia: 5, mostrarFps: false, mostrarAtalhos: false }));
    } catch {
      // sem armazenamento
    }
  });
  await criarMundo(page, 'torre-027b', 'noite-das-fantasias', {}, 1337);
  await page.goto('/?mundo=torre-027b');
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 240_000 });
  await page.evaluate(() => document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', ''));
}

const dentro = (page: Page) =>
  page.evaluate(
    () =>
      (window.__brumaluz!.baile!() as unknown as {
        dentro: {
          araras: { x: number; y: number; z: number; dir: number; fantasia: string }[];
          torre: { pe: P3; alto: number; saida: P3 };
        };
      }).dentro,
  );
const pes = (page: Page) => page.evaluate(() => window.__brumaluz!.jogadorPes!() as P3);

test.describe('027b: o cabide e a torre na tela', () => {
  test.use(TAMANHOS.empe);

  test('a arara veste a fantasia inteira pelo núcleo, e tocar de novo tira', async ({ page }) => {
    test.setTimeout(300_000);
    await abrir(page);
    const d = await dentro(page);
    const a = d.araras[0];
    // na frente da arara (a frente dela olha para +z)
    await page.evaluate(([x, z, y]) => window.__brumaluz!.teleportar!(x, z, y), [a.x, a.z + 1.5, a.y + 0.2]);
    await page.waitForTimeout(1500);
    await page.evaluate(() => window.__brumaluz!.baileDentro!.cabide(0));
    await expect
      .poll(() => page.evaluate(() => window.__brumaluz!.personagem!.aparencia().fantasia?.id ?? null), { timeout: 10_000 })
      .toBe(a.fantasia);
    // gravada no aparelho, como uma escolha da aba: recarregar não tira a roupa
    await page.waitForTimeout(1500);
    await page.reload();
    await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 240_000 });
    await page.evaluate(() => document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', ''));
    await expect
      .poll(() => page.evaluate(() => window.__brumaluz!.personagem!.aparencia().fantasia?.id ?? null), { timeout: 20_000 })
      .toBe(a.fantasia);
    await page.evaluate(([x, z, y]) => window.__brumaluz!.teleportar!(x, z, y), [a.x, a.z + 1.5, a.y + 0.2]);
    await page.waitForTimeout(1500);
    await page.evaluate(() => window.__brumaluz!.baileDentro!.cabide(0));
    const diag = () =>
      page.evaluate(() =>
        JSON.stringify({ cabide: window.__brumaluz!.eventosCabide ?? [], pes: window.__brumaluz!.jogadorPes!() }),
      );
    await expect
      .poll(() => page.evaluate(() => window.__brumaluz!.personagem!.aparencia().fantasia?.id ?? null), { timeout: 10_000 })
      .toBeNull()
      .catch(async (e) => {
        throw new Error(`${String(e)}\n${await diag()}`);
      });
  });

  test('do pé da escada, sobe sozinha, desce o escorregador e acaba no chão, na saída', async ({ page }) => {
    test.setTimeout(300_000);
    await abrir(page);
    const d = await dentro(page);
    const [px, py, pz] = d.torre.pe;
    await page.evaluate(([x, z, y]) => window.__brumaluz!.teleportar!(x, z, y), [px, pz, py + 0.2]);
    await page.waitForTimeout(2000);
    await page.evaluate(() => window.__brumaluz!.baileDentro!.torre());
    await expect.poll(() => page.evaluate(() => !!window.__brumaluz!.baileDentro!.passeio()), { timeout: 10_000 }).toBe(true);
    // o corpo vai no caminho: chega lá no alto e depois desce
    let alto = -Infinity;
    const t0 = Date.now();
    while (Date.now() - t0 < 14_000) {
      const [, y] = await pes(page);
      alto = Math.max(alto, y);
      if (!(await page.evaluate(() => !!window.__brumaluz!.baileDentro!.passeio())) && Date.now() - t0 > 3000) break;
      await page.waitForTimeout(150);
    }
    expect(alto, 'chegou lá no alto da torre').toBeGreaterThan(d.torre.alto - 1);
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => window.__brumaluz!.baileDentro!.passeio())).toBeNull();
    const [x, y, z] = await pes(page);
    const [sx, sy, sz] = d.torre.saida;
    expect(Math.hypot(x - sx, z - sz), 'na saída do escorregador').toBeLessThan(1.5);
    expect(Math.abs(y - sy), 'no chão').toBeLessThan(0.6);
  });
});
