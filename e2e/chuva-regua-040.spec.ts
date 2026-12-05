import { expect, test } from '@playwright/test';

/**
 * Spec 040 (T08): a régua da chuva no navegador. A natureza de verdade da Vila Neon, renderizada
 * offline pelo Web Audio do navegador nos três estados do abrigo (`src/audio/reguaChuva.ts`): a
 * chuva cai nas faixas da spec contra o `fora`, com 1 dB de folga (de −10 a −16 dB no `aberto`,
 * de −16 a −20 no `fechado`), e o `fechado` abafa mais que o `aberto`. Não depende de tempo de
 * quadro nem de placa: roda na nuvem.
 */
const FOLGA_DB = 1;

test('a chuva dentro de casa: aberto e fechado nas faixas da spec', async ({ page }, info) => {
  test.setTimeout(240_000);
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await page.goto('/?tema=vila-neon');
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, {
    timeout: 180_000,
  });
  const r = await page.evaluate(() => window.__brumaluz!.reguaChuva!());
  await info.attach('regua-chuva', { body: JSON.stringify(r, null, 2), contentType: 'application/json' });
  for (const l of r.linhas) console.log(`chuva ${l.estado}: ${l.rmsDb} dB FS, ${l.perdaDb} dB contra o fora`);
  const de = (e: string) => r.linhas.find((l) => l.estado === e)!;
  expect(Number.isFinite(de('fora').rmsDb)).toBe(true);
  expect(de('fora').rmsDb).toBeGreaterThan(-60);
  const aberto = de('aberto').perdaDb;
  const fechado = de('fechado').perdaDb;
  expect(aberto).toBeLessThanOrEqual(-10 + FOLGA_DB);
  expect(aberto).toBeGreaterThanOrEqual(-16 - FOLGA_DB);
  expect(fechado).toBeLessThanOrEqual(-16 + FOLGA_DB);
  expect(fechado).toBeGreaterThanOrEqual(-20 - FOLGA_DB);
  expect(fechado).toBeLessThan(aberto);
  expect(erros).toEqual([]);
});
