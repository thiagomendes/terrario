import { expect, test, type Browser, type Page } from '@playwright/test';
import { abrirMundo, assentar } from './guia-palco';

/**
 * Spec 027, parte 2 (T29): as missões n6 a n8 de ponta a ponta na tela, pela cola com o núcleo
 * (o servidor local): os toques chegam ao núcleo, a alma conta e a festa do palco aparece na tela
 * (as cópias do desfile de quem desfila sozinha). O dedo de verdade e as fotos são da T30.
 */
test.setTimeout(600_000);
type P3 = [number, number, number];
type Dentro = {
  macieira: P3;
  caldeirao: P3;
  araras: { x: number; y: number; z: number; dir: number; fantasia: string }[];
  espelho: { x: number; y: number; z: number };
  instrumentos: { x: number; y: number; z: number; dir: number }[];
};
type Plano = { h: number; dentro: Dentro; pontos: { parreira: P3; hortela: P3; palco: { x0: number; x1: number; z0: number; z1: number; y: number } } };

async function abrir(browser: Browser, id: string, feitas: string[]): Promise<Page> {
  const page = await abrirMundo(browser, { id, tema: 'noite-das-fantasias', tamanho: 'empe', extras: { alma: { local: { feitas } } } });
  await assentar(page);
  await page.waitForFunction(() => !!window.__brumaluz!.baileEstado?.(), undefined, { timeout: 60_000 });
  return page;
}
const plano = (page: Page) => page.evaluate(() => window.__brumaluz!.baile!() as unknown as Plano);
async function ir(page: Page, x: number, z: number, y: number): Promise<void> {
  await page.evaluate(([x, z, y]) => window.__brumaluz!.teleportar!(x, z, y), [x, z, y + 0.2]);
  await page.waitForTimeout(900);
}
const feitas = (page: Page) =>
  page.evaluate(() => (window as unknown as { __almaUi: { vista(): { feitas: string[] } | null } }).__almaUi.vista()?.feitas ?? []);
const fechouA = (page: Page, id: string) => expect.poll(() => feitas(page), { timeout: 20_000 }).toContain(id);

test.describe('027b: as missões n6 a n8 na tela', () => {
  test('n6 a poção: as três frutas e o caldeirão', async ({ browser }) => {
    const page = await abrir(browser, 'festa-n6', ['n1', 'n2', 'n3', 'n4', 'n5']);
    const p = await plano(page);
    const Y = p.h + 1;
    await ir(page, p.pontos.parreira[0], p.pontos.parreira[2] + 1.6, Y);
    await page.evaluate(() => window.__brumaluz!.baileMissao!({ a: 'uva' }));
    await ir(page, p.pontos.hortela[0], p.pontos.hortela[2] + 1.4, Y);
    await page.evaluate(() => window.__brumaluz!.baileDentro!.tocar('hortela'));
    // (do lado do quintal, ao sul do tronco, onde o guia leva: a leste, a parede da Vovó)
    await ir(page, p.dentro.macieira[0], p.dentro.macieira[2] + 2.2, Y);
    await page.evaluate(() => window.__brumaluz!.baileDentro!.tocar('maca'));
    await ir(page, p.dentro.caldeirao[0], p.dentro.caldeirao[2] + 1.4, Y);
    await page.evaluate(() => window.__brumaluz!.baileDentro!.tocar('caldeirao'));
    await fechouA(page, 'n6');
    const evs = await page.evaluate(() => window.__brumaluz!.eventosFesta ?? []);
    expect(evs.filter((e) => e.e === 'baileFruta').length).toBe(3);
    expect(evs.some((e) => e.e === 'baileCaldeirao' && e.fim)).toBe(true);
    await page.close();
  });

  test('n7 o desfile sozinha: o cabide, o espelho e a ponta do palco, com a Lulu, o Dudu e o Bento', async ({ browser }) => {
    const page = await abrir(browser, 'festa-n7', ['n1', 'n2', 'n3', 'n4', 'n5']);
    const p = await plano(page);
    const Y = p.h + 1;
    const a = p.dentro.araras[0];
    await ir(page, a.x, a.z + 1.5, Y);
    await page.evaluate(() => window.__brumaluz!.baileDentro!.cabide(0));
    await expect.poll(() => page.evaluate(() => window.__brumaluz!.personagem!.aparencia().fantasia?.id ?? null), { timeout: 10_000 }).toBe(a.fantasia);
    await expect.poll(() => page.evaluate(() => window.__brumaluz!.baileEstado!()?.dp ?? 0), { timeout: 10_000 }).toBe(1);
    await ir(page, p.dentro.espelho.x - 1.6, p.dentro.espelho.z, Y);
    await page.evaluate(() => window.__brumaluz!.baileDentro!.tocar('espelho'));
    await expect.poll(() => page.evaluate(() => window.__brumaluz!.baileEstado!()?.dp ?? 0), { timeout: 10_000 }).toBe(2);
    const pl = p.pontos.palco;
    await ir(page, (pl.x0 + pl.x1 + 1) / 2, pl.z1 + 0.5, pl.y + 1);
    await expect.poll(() => page.evaluate(() => window.__brumaluz!.festaDoPalco!()), { timeout: 15_000 }).toMatchObject({ tipo: 'desfile', copias: 3 });
    await fechouA(page, 'n7');
    await page.close();
  });

  test('n8 a banda: os três instrumentos e o show no palco', async ({ browser }) => {
    const page = await abrir(browser, 'festa-n8', ['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7']);
    const p = await plano(page);
    const Y = p.h + 1;
    for (const [i, q] of p.dentro.instrumentos.entries()) {
      const k = q.dir === 2 ? -1.4 : 1.4;
      await ir(page, q.x, q.z + k, Y);
      await page.evaluate((i) => window.__brumaluz!.baileDentro!.instrumento(i), i);
    }
    await expect
      .poll(() => page.evaluate(() => (window.__brumaluz!.eventosFesta ?? []).filter((e) => e.e === 'baileInstrumento').length), { timeout: 10_000 })
      .toBe(3);
    const pl = p.pontos.palco;
    await ir(page, (pl.x0 + pl.x1 + 1) / 2, (pl.z0 + pl.z1 + 1) / 2, pl.y + 1);
    await expect.poll(() => page.evaluate(() => window.__brumaluz!.festaDoPalco!()), { timeout: 15_000 }).toMatchObject({ tipo: 'show' });
    await fechouA(page, 'n8');
    await page.close();
  });
});
