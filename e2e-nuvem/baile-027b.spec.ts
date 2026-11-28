import { expect, test, type Browser, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { criarMundo } from '../e2e/guia-palco';

/**
 * Spec 027, parte 2 (T31), no site publicado e na sala de teste da nuvem: o que a criança construiu
 * no quintal a leste do castelinho, por onde a parte 2 passa o escorregador, volta para a mochila
 * dela, e nada some. Em duas fases, com a publicação do servidor 21 no meio:
 *
 * - **NUVEM_027B=antes** (com o site e o servidor da parte 1 no ar, o 20): a Ana leva para a nuvem
 *   um mundo da festa (semente 1337) e, na saída do escorregador (as células da parte 2 rentes ao
 *   chão, `celulasDoTubo`), põe 3 tábuas roxas, um baú com 20 tijolos tortos e um sofá com uma
 *   parte no caminho e a outra fora. Anota a mochila, grava a sala em
 *   `capturas-027/parte2/t31-nuvem/sala.json` e sai (a sala dorme e salva).
 * - **NUVEM_027B=depois** (com o servidor 21 e o site da parte 2 publicados): a mesma Ana volta. As
 *   células do caminho não têm mais o que ela pôs; a mochila ganhou as 3 tábuas, o baú, os 20
 *   tijolos e um sofá só (a outra parte, de fora do caminho, saiu junto); e a torre funciona (o
 *   passeio sobe até o alto e desce).
 *
 *   E2E_ENV="-u 1000:1000 -e HOME=/tmp -e NUVEM_027B=antes" \
 *     scripts/e2e-gpu.sh -c playwright.nuvem.config.ts e2e-nuvem/baile-027b.spec.ts --trace off
 *   (depois de publicar o servidor e o site: o mesmo com NUVEM_027B=depois)
 */
declare const process: { env: Record<string, string | undefined> };
const FASE = process.env.NUVEM_027B ?? '';
const PASTA = 'capturas-027/parte2/t31-nuvem';
const ARQUIVO = `${PASTA}/sala.json`;
const TEMA = 'noite-das-fantasias';
const Y = 76;
/** Blocos (src/world/blocks.ts): os da festa e os gerais. */
const TABUA_ROXA = 123;
const TIJOLO_TORTO = 118;
const BAU = 42;
const SOFA = 128;
/** Na saída do escorregador (semente 1337; `celulasDoTubo` rentes ao chão, y = h + 1 = 76). */
const TABUAS: [number, number][] = [
  [-69, -141],
  [-69, -140],
  [-68, -140],
];
const BAU_EM: [number, number] = [-68, -138];
/** O sofá olhando para +z (direção 0): as partes em x -70 (fora) e -69 (no caminho). */
const SOFA_EM: [number, number] = [-70, -137];
const TIJOLOS = 20;
const ITENS = [`bloco:${TABUA_ROXA}`, `bloco:${TIJOLO_TORTO}`, `bloco:${BAU}`, `bloco:${SOFA}`];

type Sala = { codigo: string; id: string; chave: string; mochila: Record<string, number>; quando: string };

async function jogador(browser: Browser, id: string, chave: string): Promise<Page> {
  // no computador: o painel do baú usa o shift para mandar a pilha inteira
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
const mochila = (p: Page) =>
  p.evaluate((itens) => Object.fromEntries(itens.map((i) => [i, window.__brumaluz!.inventario!.contar(i)])), ITENS);
const overlay = (p: Page) => p.evaluate(() => document.body.dataset.overlay ?? '');
/**
 * Vai até (x, y, z) como quem voa: o servidor do ar (sem depuração) só aceita posições possíveis
 * (no criativo, até 40 blocos por segundo), então o teleporte do teste vai em passinhos de 3 blocos
 * a cada 150 ms (20 por segundo), por cima dos telhados (y 92), e desce no ponto.
 */
async function ir(p: Page, x: number, z: number, y = Y) {
  await p.evaluate(() => window.__brumaluz!.voar?.(true));
  const pes = (await p.evaluate(() => window.__brumaluz!.jogadorPes!())) as [number, number, number];
  const ALTO = 92;
  const passo = async (px: number, py: number, pz: number) => {
    await p.evaluate(({ px, py, pz }) => window.__brumaluz!.teleportar!(px, pz, py), { px, py, pz });
    await p.waitForTimeout(150);
  };
  const longe = Math.hypot(x - pes[0], z - pes[2]);
  if (longe > 3) {
    for (let a = pes[1] + 3; a < ALTO; a += 3) await passo(pes[0], a, pes[2]);
    const n = Math.ceil(longe / 3);
    for (let i = 1; i <= n; i++) await passo(pes[0] + ((x - pes[0]) * i) / n, ALTO, pes[2] + ((z - pes[2]) * i) / n);
  }
  await passo(x, y, z);
  await p.evaluate(() => window.__brumaluz!.voar?.(false));
  await p.waitForTimeout(600);
}

test('antes: o quintal do castelinho com tábuas, um baú cheio e um sofá na beira (o servidor da parte 1)', async ({ browser }) => {
  test.skip(FASE !== 'antes', 'só com NUVEM_027B=antes');
  test.setTimeout(600_000);
  mkdirSync(PASTA, { recursive: true });
  const sufixo = Date.now().toString(36);
  const id = `ana-027b-${sufixo}`;
  const chave = `chave-do-teste-na-nuvem-${id}-0123456789`;
  const ana = await jogador(browser, id, chave);
  // o mundo da festa no aparelho, levado para a nuvem
  await criarMundo(ana, `nuvem-027b-${sufixo}`, TEMA, {}, 1337);
  await ana.goto(`/?mundo=nuvem-027b-${sufixo}`);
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
  // no quintal, a leste do castelinho, de frente para a saída do escorregador
  await ir(ana, -64.5, -139.5);
  await ana.waitForTimeout(3000);
  // as células estão livres (ar, com chão), e são as do caminho novo
  for (const [x, z] of [...TABUAS, BAU_EM, SOFA_EM, [SOFA_EM[0] + 1, SOFA_EM[1]] as [number, number]]) {
    expect(await bloco(ana, x, Y, z), `${x},${Y},${z} livre`).toBe(0);
    expect(await bloco(ana, x, Y - 1, z), `${x},${Y - 1},${z} com chão`).not.toBe(0);
  }
  await ana.evaluate(
    ({ tabuas, bau, sofa, Y, TABUA_ROXA, BAU, SOFA }) =>
      window.__brumaluz!.editarLote!([
        ...tabuas.map(([x, z]) => ({ x, y: Y, z, v: TABUA_ROXA })),
        { x: bau[0], y: Y, z: bau[1], v: BAU },
        // a âncora do sofá (direção 0): o núcleo põe a outra parte
        { x: sofa[0], y: Y, z: sofa[1], v: SOFA },
      ]),
    { tabuas: TABUAS, bau: BAU_EM, sofa: SOFA_EM, Y, TABUA_ROXA, BAU, SOFA },
  );
  for (const [x, z] of TABUAS) await expect.poll(() => bloco(ana, x, Y, z), { timeout: 30_000 }).toBe(TABUA_ROXA);
  await expect.poll(() => bloco(ana, BAU_EM[0], Y, BAU_EM[1]), { timeout: 30_000 }).toBe(BAU);
  await expect.poll(() => bloco(ana, SOFA_EM[0] + 1, Y, SOFA_EM[1]), { timeout: 30_000 }).toBe(SOFA);
  // o baú cheio: 20 tijolos tortos, pelo painel (shift: a pilha inteira)
  await ana.evaluate((t) => {
    const e = window.__brumaluz!;
    for (let i = 0; i < 36; i++) e.inventario!.definir(i, null as never);
    e.inventario!.definir(0, { item: `bloco:${t.item}`, qtd: t.qtd });
  }, { item: TIJOLO_TORTO, qtd: TIJOLOS });
  await ana.waitForTimeout(1000);
  // de um dos quatro lados, a 2,5 blocos (as tábuas e o sofá tapam alguns)
  const alvo = { x: BAU_EM[0], y: Y, z: BAU_EM[1] };
  let mirou = false;
  const tentativas: unknown[] = [];
  for (const [dx, dz] of [
    [2.5, 0],
    [0, 2.5],
    [-2.5, 0],
    [0, -2.5],
  ]) {
    await ir(ana, BAU_EM[0] + 0.5 + dx, BAU_EM[1] + 0.5 + dz);
    await ana.waitForTimeout(800);
    for (let t = 0; t < 10 && !mirou; t++) {
      mirou = await ana.evaluate((c) => window.__brumaluz!.mirarBloco!(c.x, c.y, c.z), alvo);
      if (!mirou) await ana.waitForTimeout(300);
    }
    tentativas.push({ dx, dz, pes: await ana.evaluate(() => window.__brumaluz!.jogadorPes!()), mirou });
    if (mirou) break;
  }
  console.log(`mira no baú: ${JSON.stringify(tentativas)}`);
  expect(mirou, 'mirou no baú').toBe(true);
  await ana.evaluate((c) => {
    const e = window.__brumaluz!;
    e.mirarBloco!(c.x, c.y, c.z);
    e.usarOuColocar!();
  }, alvo);
  await expect.poll(() => overlay(ana), { timeout: 15_000 }).toBe('inventario');
  await expect(ana.locator('[data-painel-bau]')).toBeVisible();
  const b = (await ana.locator('.inventario .slot-inv[data-indice="0"]').first().boundingBox())!;
  await ana.keyboard.down('Shift');
  await ana.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await ana.keyboard.up('Shift');
  await expect
    .poll(() => ana.evaluate(() => document.querySelector<HTMLElement>('[data-externo="bau:0"]')?.dataset.item ?? ''))
    .toBe(`bloco:${TIJOLO_TORTO}`);
  await ana.keyboard.press('Escape');
  await ana.waitForTimeout(1500);
  await ir(ana, -64.5, -139.5);
  await ana.waitForTimeout(1500);
  await ana.screenshot({ path: `${PASTA}/antes.jpg`, type: 'jpeg', quality: 80 });
  const m = await mochila(ana);
  expect(m[`bloco:${TIJOLO_TORTO}`]).toBe(0);
  const sala: Sala = { codigo: codigo!, id, chave, mochila: m, quando: new Date().toISOString() };
  writeFileSync(ARQUIVO, JSON.stringify(sala, null, 2));
  console.log(`gravado ${ARQUIVO}: ${JSON.stringify(sala)}`);
  // um tempo para o servidor gravar, e a Ana sai (a sala dorme e salva)
  await ana.waitForTimeout(6000);
  await ana.context().close();
});

test('depois: o que estava no caminho volta para a mochila, nada some e a torre funciona (o servidor da parte 2)', async ({ browser }) => {
  test.skip(FASE !== 'depois', 'só com NUVEM_027B=depois');
  test.setTimeout(600_000);
  const sala = JSON.parse(readFileSync(ARQUIVO, 'utf8')) as Sala;
  const ana = await jogador(browser, sala.id, sala.chave);
  await ana.goto(`/?sala=${sala.codigo}`);
  await entrar(ana);
  await ir(ana, -64.5, -139.5);
  await ana.waitForTimeout(4000);
  const celulas = await ana.evaluate(
    ({ cs, Y }) => cs.map(([x, z]) => window.__brumaluz!.bloco!(x, Y, z)),
    { cs: [...TABUAS, BAU_EM, SOFA_EM, [SOFA_EM[0] + 1, SOFA_EM[1]] as [number, number]], Y },
  );
  const m = await mochila(ana);
  const ganhou = Object.fromEntries(ITENS.map((i) => [i, (m[i] ?? 0) - (sala.mochila[i] ?? 0)]));
  console.log(`NUVEM-027B depois ${JSON.stringify({ sala: sala.codigo, celulas, mochila: m, ganhou })}`);
  await ana.screenshot({ path: `${PASTA}/depois.jpg`, type: 'jpeg', quality: 80 });
  // nada do que ela pôs ficou no caminho (nem a parte do sofá de fora)
  for (const b of celulas) expect([TABUA_ROXA, BAU, SOFA]).not.toContain(b);
  // tudo voltou, uma vez só: as 3 tábuas, o baú, os 20 tijolos de dentro dele e um sofá
  expect(ganhou).toEqual({
    [`bloco:${TABUA_ROXA}`]: TABUAS.length,
    [`bloco:${TIJOLO_TORTO}`]: TIJOLOS,
    [`bloco:${BAU}`]: 1,
    [`bloco:${SOFA}`]: 1,
  });
  // a torre: do pé da escada, o passeio sobe até o alto e desce
  const torre = await ana.evaluate(() => (window.__brumaluz!.baile!() as unknown as { dentro: { torre: { pe: [number, number, number]; alto: number } } }).dentro.torre);
  await ir(ana, torre.pe[0], torre.pe[2], torre.pe[1] + 0.2);
  await ana.waitForTimeout(2000);
  await ana.evaluate(() => window.__brumaluz!.baileDentro!.torre());
  await expect.poll(() => ana.evaluate(() => !!window.__brumaluz!.baileDentro!.passeio()), { timeout: 10_000 }).toBe(true);
  let alto = -Infinity;
  const t0 = Date.now();
  while (Date.now() - t0 < 16_000) {
    const [, y] = (await ana.evaluate(() => window.__brumaluz!.jogadorPes!())) as [number, number, number];
    alto = Math.max(alto, y);
    if (!(await ana.evaluate(() => !!window.__brumaluz!.baileDentro!.passeio())) && Date.now() - t0 > 3000) break;
    await ana.waitForTimeout(150);
  }
  console.log(`NUVEM-027B torre ${JSON.stringify({ alto, topo: torre.alto })}`);
  expect(alto, 'chegou lá no alto da torre').toBeGreaterThan(torre.alto - 1);
  await ana.context().close();
});
