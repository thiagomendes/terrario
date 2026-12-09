import { expect, test, type Browser, type Page } from '@playwright/test';
import { criarMundo, TAMANHOS } from './guia-palco';
import { abrirRoleta, escolherNaRoleta, esperarItem } from './roleta-palco';

/**
 * Spec 027, parte 3 (T33): o sentar no brinquedo generalizado, no jogo de verdade (celular em pé,
 * Noite das Fantasias, semente 1337). A criança de vassoura senta no Trem das Risadas na estação:
 * a vassoura vai para a mão, a câmera sai da 1ª pessoa como no parque da Vila, o trem sai e anda
 * com ela; sentada e andando, a roda de gestos funciona (o tchau sai, com o som e o balão); e o
 * "Sair do brinquedo" da roda (agora em qualquer mundo) a desce na estação, com a vassoura de
 * volta aos pés.
 */
type V3 = [number, number, number];

async function abrir(browser: Browser, id: string): Promise<Page> {
  const page = await (await browser.newContext(TAMANHOS.empe)).newPage();
  page.on('pageerror', (e) => console.log(`erro na página: ${String(e)}`));
  await page.addInitScript(() => {
    try {
      localStorage.setItem('terrario:config', JSON.stringify({ distancia: 4, mostrarFps: false, mostrarAtalhos: false }));
    } catch {
      // sem armazenamento
    }
  });
  await criarMundo(page, id, 'noite-das-fantasias', {}, 1337);
  await page.goto(`/?mundo=${id}`);
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 240_000 });
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
    const e = window.__brumaluz!;
    e.pausarDia = true;
    e.hora = 0.42;
    e.definirClima?.('limpo');
    (window as unknown as { __almaUi?: { hud: { fechar(): void } } }).__almaUi?.hud.fechar();
    // os gestos que a criança fez (o evento da tela, o mesmo que toca o som)
    const w = window as unknown as { __gestosFeitos: string[] };
    w.__gestosFeitos = [];
    window.addEventListener('brumaluz:gesto', (ev) => w.__gestosFeitos.push(String((ev as CustomEvent).detail)));
  });
  await page.addStyleTag({ content: '.toast-area, .dica-mira { display: none !important; }' });
  return page;
}

const pes = (page: Page) => page.evaluate(() => window.__brumaluz!.jogadorPes!() as V3);
const estado = (page: Page) =>
  page.evaluate(() => {
    const e = window.__brumaluz!;
    const p = e.bailePasseios!;
    return {
      sentado: p.sentado(),
      noLugar: p.noLugar(),
      lugar: p.lugar(),
      noBrinquedo: !!e.noBrinquedo?.(),
      desenho: e.vassouraNoDesenho?.() ?? null,
      camera: e.primeiraPessoa?.propria() ?? null,
    };
  });

test('o trem: senta de vassoura, anda, a roda de gestos funciona sentada e o "Sair do brinquedo" desce na estação', async ({
  browser,
}) => {
  test.setTimeout(600_000);
  const page = await abrir(browser, 'passeios-027');
  const trem = await page.evaluate(() => window.__brumaluz!.baile!()!.passeios.trem);
  const [sx, sy, sz] = trem.saida;
  // de vassoura (nos pés), na plataforma da estação
  await page.evaluate(() => window.__brumaluz!.baileVassoura!(true));
  await page.waitForFunction(() => window.__brumaluz!.vassouraNoDesenho?.() === 'pes', undefined, { timeout: 10_000 });
  await page.evaluate(([x, y, z]) => {
    const e = window.__brumaluz!;
    e.teleportar!(x, z, y);
    e.apontar!(0, 0.35);
  }, trem.saida);
  await page.waitForTimeout(3000);
  expect((await estado(page)).sentado).toBeNull();

  // senta: com o trem na estação, o pulinho é já
  await page.evaluate(() => window.__brumaluz!.bailePasseios!.sentar(0));
  await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 10_000 });
  await page.waitForTimeout(800);
  let agora = await estado(page);
  expect(agora.sentado).toMatchObject({ b: 'trem' });
  expect(agora.noBrinquedo).toBe(true);
  // sentada num brinquedo de tema, a vassoura vai para a mão e a câmera é a do parque
  expect(agora.desenho).toBe('mao');
  expect(agora.camera).toBe('parque');
  // o boneco está no lugar do trem
  const noTrem = await pes(page);
  expect(Math.hypot(noTrem[0] - agora.lugar!.x, noTrem[2] - agora.lugar!.z)).toBeLessThan(0.3);

  // o trem sai (até 3 s) e anda com ela
  await page.waitForTimeout(5000);
  const andou = await pes(page);
  expect(Math.hypot(andou[0] - noTrem[0], andou[2] - noTrem[2])).toBeGreaterThan(2);
  expect((await estado(page)).noLugar).toBe(true);

  // a roda de gestos, sentada e andando: o tchau sai (o boneco, o balão e o som)
  await escolherNaRoleta(page, 'gestos', 'acenar');
  await page.waitForFunction(
    () => (window as unknown as { __gestosFeitos: string[] }).__gestosFeitos.includes('acenar'),
    undefined,
    { timeout: 5_000 },
  );
  await expect
    .poll(() => page.evaluate(() => window.__brumaluz!.gestos!.local()), { timeout: 5_000 })
    .toMatchObject({ gesto: 'acenar' });
  // o gesto não tira ninguém do trem
  expect((await estado(page)).noLugar).toBe(true);
  await page.waitForFunction(() => !window.__brumaluz!.gestos!.roda(), undefined, { timeout: 5_000 });

  // "Sair do brinquedo" na roda (na festa também): desce na estação, com a vassoura nos pés
  await abrirRoleta(page);
  await esperarItem(page, 'sair-brinquedo');
  await escolherNaRoleta(page, 'sair-brinquedo');
  await page.waitForFunction(
    () => (window.__brumaluz!.eventosPasseios ?? []).some((e) => e.e === 'baileDesceu'),
    undefined,
    { timeout: 10_000 },
  );
  await page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 5_000 });
  await page.waitForTimeout(1500);
  agora = await estado(page);
  expect(agora.sentado).toBeNull();
  expect(agora.lugar).toBeNull();
  expect(agora.desenho).toBe('pes');
  expect(agora.camera).not.toBe('parque');
  const fora = await pes(page);
  expect(Math.hypot(fora[0] - sx, fora[2] - sz)).toBeLessThan(3);
  expect(Math.abs(fora[1] - sy)).toBeLessThan(0.5);
  // em pé, a roda não tem o "Sair"
  await abrirRoleta(page);
  await esperarItem(page, 'sair-brinquedo', false);
});
