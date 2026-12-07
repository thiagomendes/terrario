import { expect, test, type Browser, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { criarMundo } from '../e2e/guia-palco';

/**
 * Spec 027, parte 3, no site publicado e na sala de teste da nuvem: o que a criança construiu no
 * gramado ao sul da praça, por onde a parte 3 passa o Trem das Risadas, o carrossel, o balanço e os
 * arcos, volta para a mochila dela, e nada some. Em duas fases, como a `baile-027b`, com a
 * publicação do servidor da parte 3 no meio:
 *
 * - **NUVEM_027C=antes** (com o site e o servidor da parte 2 no ar): a Ana leva para a nuvem um
 *   mundo da festa (semente 1337) e põe um pedregulho em cada lugar novo, no chão: no trilho, no
 *   miolo do laço, no carrossel, no balanço e num arco. Anota a mochila, grava a sala em
 *   `capturas-027/parte3/nuvem/sala.json` e sai (a sala dorme e salva).
 * - **NUVEM_027C=depois** (com o servidor e o site da parte 3 publicados): a mesma Ana volta. As
 *   células não têm mais os pedregulhos; a mochila ganhou os 5; o trem leva e desce na estação; o
 *   carrossel senta e, no "sair", desce do lado de fora.
 *
 *   E2E_ENV="-u 1000:1000 -e HOME=/tmp -e NUVEM_027C=antes" \
 *     scripts/e2e-gpu.sh -c playwright.nuvem.config.ts e2e-nuvem/baile-027c.spec.ts --trace off
 *   (depois de publicar o servidor e o site: o mesmo com NUVEM_027C=depois)
 *
 * As células são livres na parte 2 (ar, com chão, sem proteção; conferido com o código da `main`,
 * 7367327d) e todas estão na conversão 3 (`celulasDaConversao`).
 */
declare const process: { env: Record<string, string | undefined> };
const FASE = process.env.NUVEM_027C ?? '';
const PASTA = 'capturas-027/parte3/nuvem';
const ARQUIVO = `${PASTA}/sala.json`;
const TEMA = 'noite-das-fantasias';
const Y = 76;
const PEDREGULHO = 12;
const ITEM = `bloco:${PEDREGULHO}`;
/** Semente 1337: um lugar de cada coisa nova, no chão (y = h + 1 = 76). */
const LUGARES: Record<string, [number, number]> = {
  trilho: [-39, -140],
  miolo: [-36, -138],
  carrossel: [-38, -157],
  balanco: [-15, -155],
  arco: [-44, -207],
};
/** A saída da estação do trem e o meio do carrossel (semente 1337). */
const ESTACAO: [number, number, number] = [-24.5, 76, -147.5];
const CARROSSEL: [number, number] = [-35, -154.5];

type Sala = { codigo: string; id: string; chave: string; mochila: number; quando: string };

async function jogador(browser: Browser, id: string, chave: string): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.addInitScript(
    ([i, c]) => {
      localStorage.setItem('terrario:identidade', JSON.stringify({ id: i, chave: c, apelido: 'Ana' }));
      HTMLElement.prototype.requestPointerLock = function () {
        return Promise.resolve();
      } as typeof HTMLElement.prototype.requestPointerLock;
    },
    [id, chave],
  );
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log(`[Ana] erro: ${String(e)}`));
  return p;
}
const pronto = (p: Page) => p.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 240_000 });
async function entrar(p: Page) {
  const botao = p.locator('[data-entrar-mundo]');
  await Promise.race([pronto(p), botao.waitFor({ timeout: 240_000 }).then(() => botao.click())]);
  await pronto(p);
  await p.evaluate(() => document.querySelector('.entrada')?.setAttribute('hidden', ''));
}
const bloco = (p: Page, x: number, y: number, z: number) => p.evaluate(({ x, y, z }) => window.__brumaluz!.bloco!(x, y, z), { x, y, z });
const pedras = (p: Page) => p.evaluate((i) => window.__brumaluz!.inventario!.contar(i), ITEM);
const pes = (p: Page) => p.evaluate(() => window.__brumaluz!.jogadorPes!()) as Promise<[number, number, number]>;
/**
 * Vai até (x, y, z) como quem voa: o servidor do ar (sem depuração) só aceita posições possíveis,
 * então o teleporte do teste vai em passinhos de 3 blocos a cada 150 ms, por cima dos telhados (y
 * 92), e desce no ponto (como na `baile-027b`).
 */
async function ir(p: Page, x: number, z: number, y = Y) {
  await p.evaluate(() => window.__brumaluz!.voar?.(true));
  const de = await pes(p);
  const ALTO = 92;
  const passo = async (px: number, py: number, pz: number) => {
    await p.evaluate(({ px, py, pz }) => window.__brumaluz!.teleportar!(px, pz, py), { px, py, pz });
    await p.waitForTimeout(150);
  };
  const longe = Math.hypot(x - de[0], z - de[2]);
  if (longe > 3) {
    for (let a = de[1] + 3; a < ALTO; a += 3) await passo(de[0], a, de[2]);
    const n = Math.ceil(longe / 3);
    for (let i = 1; i <= n; i++) await passo(de[0] + ((x - de[0]) * i) / n, ALTO, de[2] + ((z - de[2]) * i) / n);
  }
  await passo(x, y, z);
  await p.evaluate(() => window.__brumaluz!.voar?.(false));
  await p.waitForTimeout(600);
}

test('antes: um pedregulho no trilho, no miolo, no carrossel, no balanço e num arco (o servidor da parte 2)', async ({ browser }) => {
  test.skip(FASE !== 'antes', 'só com NUVEM_027C=antes');
  test.setTimeout(600_000);
  mkdirSync(PASTA, { recursive: true });
  const sufixo = Date.now().toString(36);
  const id = `ana-027c-${sufixo}`;
  const chave = `chave-do-teste-na-nuvem-${id}-0123456789`;
  const ana = await jogador(browser, id, chave);
  await criarMundo(ana, `nuvem-027c-${sufixo}`, TEMA, {}, 1337);
  await ana.goto(`/?mundo=nuvem-027c-${sufixo}`);
  await pronto(ana);
  await ana.evaluate(() => document.querySelector('.entrada')?.setAttribute('hidden', ''));
  await ana.evaluate(() => window.dispatchEvent(new CustomEvent('brumaluz:amigos')));
  await ana.locator('[data-abrir-para-amigos]').click();
  await ana.waitForURL(/sala=/, { timeout: 120_000 });
  await pronto(ana);
  const codigo = await ana.locator('[data-codigo-mundo]').getAttribute('data-codigo-mundo', { timeout: 60_000 });
  console.log(`sala de teste: ${codigo}`);
  await ana.keyboard.press('Escape');
  await ana.evaluate(() => {
    const e = window.__brumaluz!;
    e.pausarDia = true;
    e.hora = 0.42;
  });
  // cada lugar: chega perto, confere que está livre (ar, com chão) e põe o pedregulho
  for (const [nome, [x, z]] of Object.entries(LUGARES)) {
    await ir(ana, x + 2.5, z + 0.5);
    await ana.waitForTimeout(2000);
    expect(await bloco(ana, x, Y, z), `${nome} ${x},${Y},${z} livre`).toBe(0);
    expect(await bloco(ana, x, Y - 1, z), `${nome} ${x},${Y - 1},${z} com chão`).not.toBe(0);
    await ana.evaluate(({ x, z, Y, v }) => window.__brumaluz!.editarLote!([{ x, y: Y, z, v }]), { x, z, Y, v: PEDREGULHO });
    await expect.poll(() => bloco(ana, x, Y, z), { timeout: 30_000, message: nome }).toBe(PEDREGULHO);
  }
  await ir(ana, ESTACAO[0] - 3, ESTACAO[2] - 4);
  await ana.waitForTimeout(1500);
  await ana.screenshot({ path: `${PASTA}/antes.jpg`, type: 'jpeg', quality: 80 });
  const sala: Sala = { codigo: codigo!, id, chave, mochila: await pedras(ana), quando: new Date().toISOString() };
  writeFileSync(ARQUIVO, JSON.stringify(sala, null, 2));
  console.log(`gravado ${ARQUIVO}: ${JSON.stringify(sala)}`);
  // um tempo para o servidor gravar, e a Ana sai (a sala dorme e salva)
  await ana.waitForTimeout(6000);
  await ana.context().close();
});

test('depois: os pedregulhos voltam para a mochila, o trem leva e desce na estação, o carrossel senta (o servidor da parte 3)', async ({ browser }) => {
  test.skip(FASE !== 'depois', 'só com NUVEM_027C=depois');
  test.setTimeout(600_000);
  const sala = JSON.parse(readFileSync(ARQUIVO, 'utf8')) as Sala;
  const ana = await jogador(browser, sala.id, sala.chave);
  await ana.goto(`/?sala=${sala.codigo}`);
  await entrar(ana);
  await ir(ana, ESTACAO[0], ESTACAO[2], ESTACAO[1]);
  await ana.waitForTimeout(4000);
  const celulas = await ana.evaluate(
    ({ cs, Y }) => cs.map(([x, z]) => window.__brumaluz!.bloco!(x, Y, z)),
    { cs: Object.values(LUGARES), Y },
  );
  const ganhou = (await pedras(ana)) - sala.mochila;
  console.log(`NUVEM-027C depois ${JSON.stringify({ sala: sala.codigo, celulas, ganhou })}`);
  await ana.screenshot({ path: `${PASTA}/depois.jpg`, type: 'jpeg', quality: 80 });
  // nada do que ela pôs ficou no caminho, e tudo voltou uma vez só
  for (const b of celulas) expect(b).not.toBe(PEDREGULHO);
  expect(ganhou).toBe(Object.keys(LUGARES).length);
  // o trem: da estação, senta, dá a volta e desce na estação
  await ana.evaluate(() => window.__brumaluz!.bailePasseios!.sentar(0));
  await expect.poll(() => ana.evaluate(() => window.__brumaluz!.bailePasseios!.sentado()?.b ?? null), { timeout: 15_000 }).toBe('trem');
  await expect.poll(() => ana.evaluate(() => window.__brumaluz!.bailePasseios!.noLugar()), { timeout: 30_000 }).toBe(true);
  await expect.poll(() => ana.evaluate(() => window.__brumaluz!.noBrinquedo!()), { timeout: 90_000, intervals: [1000] }).toBe(false);
  await ana.waitForTimeout(2000);
  const fim = await pes(ana);
  console.log(`NUVEM-027C trem ${JSON.stringify({ fim })}`);
  expect(Math.hypot(fim[0] - ESTACAO[0], fim[2] - ESTACAO[2])).toBeLessThan(3);
  // o carrossel: senta, gira e, no "sair", desce do lado de fora
  await ir(ana, CARROSSEL[0], CARROSSEL[1] - 4.5);
  await ana.waitForTimeout(2000);
  await ana.evaluate(() => window.__brumaluz!.bailePasseios!.sentar(1));
  await expect.poll(() => ana.evaluate(() => window.__brumaluz!.bailePasseios!.noLugar()), { timeout: 30_000 }).toBe(true);
  await ana.waitForTimeout(4000);
  await ana.evaluate(() => window.__brumaluz!.bailePasseios!.sair());
  await expect.poll(() => ana.evaluate(() => window.__brumaluz!.noBrinquedo!()), { timeout: 15_000 }).toBe(false);
  await ana.waitForTimeout(2000);
  const fora = await pes(ana);
  console.log(`NUVEM-027C carrossel ${JSON.stringify({ fora })}`);
  expect(Math.hypot(fora[0] - CARROSSEL[0], fora[2] - CARROSSEL[1])).toBeGreaterThan(3);
  await ana.context().close();
});
