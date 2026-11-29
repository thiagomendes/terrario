import { test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { criarMundo, TAMANHOS, type Tamanho } from './guia-palco';

/**
 * Fotos da 027, parte 2 (T30): o desenho das n6 a n8 na tela (os instrumentos no lugar deles, o
 * "blub" do caldeirão e as estrelinhas da poção, o confete da festa no palco e o bumbo do Bento no
 * show). O desenho é chamado direto pela `estado.festaBaile` (os eventos do núcleo são da T29);
 * as fotos pelo toque de verdade (FOTOS_TOQUE) ficam mais abaixo. Só na placa:
 *
 *   E2E_ENV="-e FOTOS_FESTA=empe,pc" scripts/e2e-gpu.sh e2e/festa-027b-fotos.spec.ts --workers 2 --trace off
 */
declare const process: { env: Record<string, string | undefined> };
const QUAL = (process.env.FOTOS_FESTA ?? '').split(',').filter(Boolean);
test.skip(!QUAL.length && !process.env.FOTOS_TOQUE, 'fotos da festa só com FOTOS_FESTA ou FOTOS_TOQUE');
test.describe.configure({ mode: 'parallel' });

type V3 = [number, number, number];
/** (`FOTOS_RAIZ`: outra pasta de fotos, como a da rodada do portão) */
const PASTA = process.env.FOTOS_RAIZ ? `${process.env.FOTOS_RAIZ}/festa` : 'capturas-027/parte2/t30';
const TELAS = (['empe', 'deitado', 'pc'] as Tamanho[]).filter((t) => QUAL.includes(t));

async function abrir(page: Page, tela: Tamanho): Promise<void> {
  await page.addInitScript(() => {
    try {
      localStorage.setItem('terrario:config', JSON.stringify({ distancia: 5, mostrarFps: false, mostrarAtalhos: false, qualidade: 'alta' }));
    } catch {
      // sem armazenamento
    }
  });
  await criarMundo(page, 'festa-027b', 'noite-das-fantasias', {}, 1337);
  await page.goto(`/?mundo=festa-027b${tela === 'pc' ? '&escala=1' : ''}`);
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 240_000 });
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
    const e = window.__brumaluz!;
    e.pausarDia = true;
    e.hora = 0.42;
    e.definirClima?.('limpo');
    const w = window as unknown as { __camFoto: { p: V3; a: V3; fov: number } | null };
    w.__camFoto = null;
    const scene = e.cenaBabylon!();
    scene.onBeforeCameraRenderObservable.add((cam) => {
      const f = w.__camFoto;
      if (!f) return;
      const c = cam as unknown as {
        fov: number;
        position: { set(x: number, y: number, z: number): void; clone(): { set(x: number, y: number, z: number): unknown } };
        setTarget(v: unknown): void;
        getViewMatrix(f: boolean): unknown;
      };
      c.fov = f.fov;
      c.position.set(f.p[0], f.p[1], f.p[2]);
      const alvo = c.position.clone();
      alvo.set(f.a[0], f.a[1], f.a[2]);
      c.setTarget(alvo);
      c.getViewMatrix(true);
      scene.updateTransformMatrix(true);
    });
  });
  await page.addStyleTag({ content: '.toast-area, .dica-mira { display: none !important; }' });
}

const camera = (page: Page, p: V3 | null, a: V3 = [0, 0, 0], fov = 1) =>
  page.evaluate(({ p, a, fov }) => {
    (window as unknown as { __camFoto: unknown }).__camFoto = p ? { p, a, fov } : null;
  }, { p, a, fov });

async function foto(page: Page, pasta: string, nome: string, espera = 1000) {
  mkdirSync(pasta, { recursive: true });
  await page.waitForTimeout(espera);
  await page.screenshot({ path: `${pasta}/${nome}.jpg`, type: 'jpeg', quality: 88 });
  console.log(`FOTO ${pasta}/${nome}`);
}

/** Leva a criança até (x, z) e espera o chão em volta chegar. */
async function ir(page: Page, x: number, y: number, z: number, yaw: number) {
  await page.evaluate(
    ({ x, y, z, yaw }) => {
      window.__brumaluz!.teleportar!(x, z, y);
      window.__brumaluz!.apontar!(yaw, 0.4);
    },
    { x, y, z, yaw },
  );
  await page.waitForTimeout(5000);
}

type Festa = { caldeirao(fim?: boolean): void; festa(tipo: 'desfile' | 'show', desde: number): void; estado(): unknown };
const festa = (page: Page, f: (q: Festa) => void) =>
  page.evaluate((src) => {
    const q = (window.__brumaluz as unknown as { festaBaile: Festa }).festaBaile;
    new Function('q', src)(q);
  }, `(${f.toString()})(q)`);

// ------------------------------------------------------------------ pelo toque de verdade
/*
 * As n6 a n8 jogadas com o dedo (o toque no celular, o clique no computador, no ponto da tela de
 * cada coisa), como a criança joga: os eventos vêm do núcleo (o servidor local) e o desenho é o
 * que eles ligam. As fotos são da câmera do jogo (o que a criança vê) e, nos momentos da festa,
 * mais uma de perto.
 *
 *   E2E_ENV="-e FOTOS_TOQUE=empe,deitado,pc" scripts/e2e-gpu.sh e2e/festa-027b-fotos.spec.ts --workers 2 --trace off
 */
const TOQUE = (process.env.FOTOS_TOQUE ?? '').split(',').filter(Boolean) as Tamanho[];
type P3 = [number, number, number];
type PlanoToque = {
  h: number;
  dentro: {
    macieira: P3;
    caldeirao: P3;
    araras: { x: number; y: number; z: number; dir: number; fantasia: string }[];
    espelho: { x: number; y: number; z: number; dir: number };
    instrumentos: { x: number; y: number; z: number; dir: number; qual: string }[];
    orgao: { x: number; y: number; z: number; dir: number };
  };
  pontos: { parreira: P3; hortela: P3; palco: { x0: number; x1: number; z0: number; z1: number; y: number }; postos: { bento: V3 } };
};

async function abrirToque(page: Page, tela: Tamanho, id: string, feitas: string[]): Promise<PlanoToque> {
  await page.addInitScript(() => {
    try {
      localStorage.setItem('terrario:config', JSON.stringify({ distancia: 5, mostrarFps: false, mostrarAtalhos: false, qualidade: 'alta' }));
    } catch {
      // sem armazenamento
    }
  });
  await criarMundo(page, id, 'noite-das-fantasias', { alma: { local: { feitas } } }, 1337);
  await page.goto(`/?mundo=${id}${tela === 'pc' ? '&escala=1' : ''}`);
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 240_000 });
  await page.waitForFunction(() => !!window.__brumaluz!.baileEstado?.(), undefined, { timeout: 60_000 });
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
    const e = window.__brumaluz!;
    e.pausarDia = true;
    e.hora = 0.42;
    e.definirClima?.('limpo');
  });
  await page.addStyleTag({ content: '.toast-area, .dica-mira { display: none !important; }' });
  // (a câmera de foto de perto, a mesma do teste de cima)
  await page.evaluate(() => {
    const w = window as unknown as { __camFoto: { p: V3; a: V3; fov: number } | null };
    w.__camFoto = null;
    const scene = window.__brumaluz!.cenaBabylon!();
    scene.onBeforeCameraRenderObservable.add((cam) => {
      const f = w.__camFoto;
      if (!f) return;
      const c = cam as unknown as {
        fov: number;
        position: { set(x: number, y: number, z: number): void; clone(): { set(x: number, y: number, z: number): unknown } };
        setTarget(v: unknown): void;
        getViewMatrix(f: boolean): unknown;
      };
      c.fov = f.fov;
      c.position.set(f.p[0], f.p[1], f.p[2]);
      const alvo = c.position.clone();
      alvo.set(f.a[0], f.a[1], f.a[2]);
      c.setTarget(alvo);
      c.getViewMatrix(true);
      scene.updateTransformMatrix(true);
    });
  });
  return page.evaluate(() => window.__brumaluz!.baile!() as unknown as PlanoToque);
}

/** A criança em pé em (x, z), olhando para `alvo` (a câmera do jogo atrás dela). */
async function irOlhando(page: Page, x: number, z: number, y: number, alvo: P3, espera = 2500): Promise<void> {
  const yaw = Math.atan2(alvo[0] - x, alvo[2] - z);
  vistas.set(page, { yaw, pitch: 0.35 });
  await page.evaluate(
    ({ x, z, y, yaw }) => {
      const e = window.__brumaluz!;
      e.voar?.(false);
      e.teleportar!(x, z, y + 0.2);
      e.apontar!(yaw, 0.35);
    },
    { x, z, y, yaw },
  );
  await page.waitForTimeout(espera);
}
/** Para onde a criança olha (o computador mira girando a vista). */
const vistas = new Map<Page, { yaw: number; pitch: number }>();

/**
 * O dedo no ponto do mundo: o toque no celular; no computador, o clique na mira do meio da tela
 * (com o mouse preso o clique vale ali, e soltar o mouse abre a pausa): a vista gira até a mira
 * cair na coisa, como quem joga com o mouse.
 */
async function tocarNoMundo(page: Page, p: P3): Promise<void> {
  const naTela = () => page.evaluate((p) => window.__brumaluz!.telaDoPonto!(p[0], p[1], p[2]), p);
  const t = await naTela();
  if (!t) throw new Error(`o ponto ${p.join(', ')} não está na tela`);
  const toque = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
  if (toque) {
    await page.touchscreen.tap(t.x, t.y);
    return;
  }
  const { w, h } = await page.evaluate(() => ({ w: innerWidth, h: innerHeight }));
  const v = vistas.get(page) ?? { yaw: 0, pitch: 0.35 };
  // (o sentido de cada eixo se acerta sozinho: se o passo afastou, vira)
  let [sx, sy] = [1, 1];
  let antes: { dx: number; dy: number } | null = null;
  for (let i = 0; i < 14; i++) {
    const q = await naTela();
    if (!q) break;
    const dx = q.x - w / 2;
    const dy = q.y - h / 2;
    if (Math.hypot(dx, dy) < 12) break;
    if (antes && Math.abs(dx) > Math.abs(antes.dx) + 2) sx = -sx;
    if (antes && Math.abs(dy) > Math.abs(antes.dy) + 2) sy = -sy;
    antes = { dx, dy };
    v.yaw += sx * (dx / h) * 0.7;
    v.pitch = Math.max(-1.2, Math.min(1.3, v.pitch + sy * (dy / h) * 0.7));
    await page.evaluate(({ yaw, pitch }) => window.__brumaluz!.apontar!(yaw, pitch), v);
    await page.waitForTimeout(120);
  }
  const q = await naTela();
  console.log(`MIRA ${p.map((n) => n.toFixed(1)).join(',')} ${q ? Math.round(Math.hypot(q.x - w / 2, q.y - h / 2)) : 'fora'} px`);
  await page.mouse.click(w / 2, h / 2);
}

/**
 * O cartão da missão feita cobre a tela (o "Oba!" aparece uns 2 s depois): a criança toca nele,
 * como no jogo, e a festa aparece. Sem cartão em `ate` ms, segue.
 */
async function oba(page: Page, ate = 8000): Promise<boolean> {
  const b = page.locator('[data-alma-oba]');
  try {
    await b.waitFor({ state: 'visible', timeout: ate });
  } catch {
    return false;
  }
  await b.click();
  await page.waitForTimeout(700);
  return true;
}

const eventos = (page: Page, e: string) =>
  page.evaluate((e) => (window.__brumaluz!.eventosFesta ?? []).filter((q) => q.e === e).length, e);
const esperarEvento = async (page: Page, e: string, n: number) => {
  for (let i = 0; i < 50 && (await eventos(page, e)) < n; i++) await page.waitForTimeout(200);
  if ((await eventos(page, e)) < n) throw new Error(`o evento ${e} não chegou (${n})`);
};

for (const tela of TOQUE) {
  const pasta = `${PASTA}/toque/${tela === 'pc' ? 'computador' : tela}`;
  const fov = tela === 'empe' ? 1.25 : 0.9;

  test(`toque: n6 a poção (${tela})`, async ({ browser }) => {
    test.setTimeout(600_000);
    const page = await (await browser.newContext(TAMANHOS[tela])).newPage();
    const p = await abrirToque(page, tela, `toque-n6-${tela}`, ['n1', 'n2', 'n3', 'n4', 'n5']);
    const Y = p.h + 1;
    // (o ponto do toque da parreirinha é o da peça, como o da tela do jogo)
    const [px, py, pz] = await page.evaluate(() => (window.__brumaluz!.baileToques!() as unknown as { parreira: P3 }).parreira);
    await irOlhando(page, px, pz + 2.6, Y, [px, py - 1, pz]);
    await foto(page, pasta, 'n6-0-parreira', 300);
    await tocarNoMundo(page, [px, py, pz]);
    await esperarEvento(page, 'baileFruta', 1);
    const [hx, hy, hz] = p.pontos.hortela;
    await irOlhando(page, hx, hz + 1.6, Y, [hx, hy, hz]);
    await tocarNoMundo(page, [hx, hy + 0.4, hz]);
    await esperarEvento(page, 'baileFruta', 2);
    const [mx, my, mz] = p.dentro.macieira;
    // (do lado do quintal, ao sul do tronco, onde o guia leva: a leste, a parede da Vovó fica a um
    // bloco do tronco, e lá a criança ficava espremida, com a câmera dentro da parede)
    // (t34: um pouco mais longe e olhando para cima, como a criança olha para a copa: a árvore e as
    // maçãs à vista; de 2,2 e de cima, só se via o tronco e a sombra da copa)
    // (t35: perto da macieira, a câmera do jogo fica mais baixa e mais longe, olhando a copa de fora)
    await irOlhando(page, mx + 0.8, mz + 3.6, Y, [mx, my + 2, mz]);
    await foto(page, pasta, 'n6-1-macieira', 1500);
    await tocarNoMundo(page, [mx, my + 3.2, mz]);
    await esperarEvento(page, 'baileFruta', 3);
    const [kx, ky, kz] = p.dentro.caldeirao;
    await irOlhando(page, kx, kz + 1.6, Y, [kx, ky, kz]);
    await foto(page, pasta, 'n6-2-caldeirao-antes', 300);
    await tocarNoMundo(page, [kx, ky + 0.8, kz]);
    await esperarEvento(page, 'baileCaldeirao', 1);
    // (o cartão da n6 espera o "blub" e as estrelinhas: elas ficam à vista)
    await foto(page, pasta, 'n6-3-caldeirao-blub', 350);
    await foto(page, pasta, 'n6-4-caldeirao-pocao', 500);
    await page.locator('[data-alma-oba]').waitFor({ state: 'visible', timeout: 10_000 });
    await foto(page, pasta, 'n6-5-cartao-depois', 100);
    await oba(page);
    // (de perto: mexer de novo faz as bolhas. A criança do lado, e a câmera de foto do outro: no
    // meio, o cabelo dela tapava meia foto)
    // (e a estrela de nível, que vem depois do cartão: a criança toca no "certo" dela)
    await oba(page, 6000);
    await irOlhando(page, kx + 1.5, kz + 1.2, Y, [kx, ky, kz], 1500);
    await tocarNoMundo(page, [kx, ky + 0.8, kz]);
    await camera(page, [kx - 0.6, ky + 2.6, kz + 3.0], [kx, ky + 1.4, kz], fov);
    await foto(page, pasta, 'n6-6-caldeirao-perto', 450);
    await camera(page, null);
    await page.context().close();
  });

  test(`toque: n7 o desfile (${tela})`, async ({ browser }) => {
    test.setTimeout(600_000);
    const page = await (await browser.newContext(TAMANHOS[tela])).newPage();
    const p = await abrirToque(page, tela, `toque-n7-${tela}`, ['n1', 'n2', 'n3', 'n4', 'n5']);
    const Y = p.h + 1;
    const a = p.dentro.araras[0];
    await irOlhando(page, a.x, a.z + 1.6, Y, [a.x, a.y + 1, a.z]);
    await foto(page, pasta, 'n7-1-arara', 300);
    await tocarNoMundo(page, [a.x, a.y + 1.3, a.z]);
    await page.waitForFunction((f) => window.__brumaluz!.personagem!.aparencia().fantasia?.id === f, a.fantasia, { timeout: 10_000 });
    await foto(page, pasta, 'n7-2-vestiu', 900);
    const es = p.dentro.espelho;
    const ae = (es.dir * Math.PI) / 2;
    await irOlhando(page, es.x + Math.sin(ae) * 1.6, es.z + Math.cos(ae) * 1.6, Y, [es.x, es.y + 1, es.z]);
    await tocarNoMundo(page, [es.x, es.y + 1.9, es.z]);
    // (colada no espelho, como a criança fica: a câmera vira para o rosto, de três quartos)
    await foto(page, pasta, 'n7-3-espelho', 2000);
    console.log(
      `ESPELHO ${tela} ${JSON.stringify(await page.evaluate(() => {
        const s = (window.__brumaluz as unknown as { salaBaile?: () => { camDist: number; espelho: unknown; vista: number } }).salaBaile?.();
        return s ? { dist: +s.camDist.toFixed(2), espelho: !!s.espelho, lente: +s.vista.toFixed(3), moldura: window.__brumaluz!.molduraEspelho?.() } : null;
      }))}`,
    );
    await page.waitForTimeout(2500);
    const pl = p.pontos.palco;
    const [mx, mz] = [(pl.x0 + pl.x1 + 1) / 2, (pl.z0 + pl.z1 + 1) / 2];
    await irOlhando(page, mx, pl.z1 + 0.5, pl.y + 1, [mx, pl.y + 1, mz]);
    await page.waitForFunction(() => window.__brumaluz!.festaDoPalco?.()?.tipo === 'desfile', undefined, { timeout: 15_000 });
    // (o cartão espera a festa acabar: o desfile fica à vista inteiro)
    await foto(page, pasta, 'n7-4-desfile', 2500);
    await camera(page, [mx + 1.5, pl.y + 4.5, pl.z1 + 9], [mx, pl.y + 1.5, mz], fov);
    await foto(page, pasta, 'n7-5-desfile-de-longe', 400);
    await camera(page, null);
    await page.locator('[data-alma-oba]').waitFor({ state: 'visible', timeout: 16_000 });
    await foto(page, pasta, 'n7-6-cartao-depois', 100);
    await oba(page);
    await page.context().close();
  });

  test(`toque: n8 a banda e o órgão (${tela})`, async ({ browser }) => {
    test.setTimeout(600_000);
    const page = await (await browser.newContext(TAMANHOS[tela])).newPage();
    const p = await abrirToque(page, tela, `toque-n8-${tela}`, ['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7']);
    const Y = p.h + 1;
    // o órgão do castelinho: três notas com o dedo (os canos dão o pulinho)
    const og = p.dentro.orgao;
    const ao = (og.dir * Math.PI) / 2;
    await irOlhando(page, og.x + Math.sin(ao) * 1.8, og.z + Math.cos(ao) * 1.8, Y, [og.x, og.y + 1, og.z]);
    for (let i = 0; i < 3; i++) {
      await tocarNoMundo(page, [og.x, og.y + 1.1, og.z]);
      await page.waitForTimeout(350);
    }
    await foto(page, pasta, 'n8-0-orgao', 60);
    const notas = await page.evaluate(() => (window.__brumaluz!.eventosOrgao ?? []).map((q) => q.i));
    console.log(`NOTAS ${notas.join(' ')}`);
    for (const [i, q] of p.dentro.instrumentos.entries()) {
      const k = q.dir === 2 ? -1.6 : 1.6;
      // (o pandeiro fica perto da porta da Vovó: na frente dele, a criança ficava no vão da porta,
      // com a câmera debaixo do toldo; ela fica do lado, dentro da sala)
      const [ix, iz] = q.qual === 'pandeiro' ? [q.x + 1.6, q.z - 0.2] : [q.x, q.z + k];
      await irOlhando(page, ix, iz, Y, [q.x, q.y, q.z]);
      await foto(page, pasta, `n8-${i + 1}-${q.qual}-antes`, 300);
      await tocarNoMundo(page, [q.x, q.y + 0.3, q.z]);
      await esperarEvento(page, 'baileInstrumento', i + 1);
      await foto(page, pasta, `n8-${i + 1}-${q.qual}-pegou`, 900);
    }
    const pl = p.pontos.palco;
    const [mx, mz] = [(pl.x0 + pl.x1 + 1) / 2, (pl.z0 + pl.z1 + 1) / 2];
    // (ela chega ao palco do lado do Bento, e lá o show começa: a câmera da festa vira para o
    // palco de frente sozinha. Mexer na criança depois de começar contava como mexer na câmera,
    // e a câmera da festa parava; o cartão espera o show acabar)
    const [bx, by, bz] = p.pontos.postos.bento;
    await irOlhando(page, bx - 2.4, Math.min(pl.z1 - 0.3, bz + 1.4), pl.y + 1, [bx, by + 1, pl.z1 + 4], 300);
    await page.waitForFunction(() => window.__brumaluz!.festaDoPalco?.()?.tipo === 'show', undefined, { timeout: 15_000 });
    await foto(page, pasta, 'n8-4-show', 2200);
    await camera(page, [mx + 1.5, pl.y + 4.5, pl.z1 + 9], [mx, pl.y + 1.5, mz], fov);
    await foto(page, pasta, 'n8-5-show-de-longe', 400);
    // (t38: o Bento no bumbo e a criança tocando ao lado dele, os dois inteiros: a câmera de foto no
    // meio dos dois, mais longe; de perto do Bento, ela colava nele e a criança sumia)
    const cxz = await page.evaluate(() => window.__brumaluz!.jogadorPes!());
    const [qx, qz] = [(bx + cxz[0]) / 2, (bz + cxz[2]) / 2];
    // (em pé, estreita, a câmera de foto vai mais longe: o Bento ficava cortado na beira)
    const lf = tela === 'empe' ? 1.6 : 1;
    await camera(page, [qx + 0.8, by + 2.4 * lf, qz + 5.6 * lf], [qx, by + 1.0, qz], fov);
    await foto(page, pasta, 'n8-6-bumbo', 300);
    // (da plateia, na altura dos olhos: o rosto do Bento por cima do bumbo, com a criança do lado)
    await camera(page, [qx + 0.3, by + 1.5, qz + 6.5], [qx, by + 1.2, qz], fov);
    await foto(page, pasta, 'n8-7-bumbo-da-plateia', 200);
    await camera(page, null);
    await page.locator('[data-alma-oba]').waitFor({ state: 'visible', timeout: 16_000 });
    await foto(page, pasta, 'n8-8-cartao-depois', 100);
    await oba(page);
    await page.context().close();
  });
}

for (const tela of TELAS)
  test(`fotos da festa (${tela})`, async ({ browser }) => {
    test.setTimeout(600_000);
    const page = await (await browser.newContext(TAMANHOS[tela])).newPage();
    await abrir(page, tela);
    const pasta = `${PASTA}/${tela === 'pc' ? 'computador' : tela}`;
    const fov = tela === 'empe' ? 1.25 : 0.9;
    const d = await page.evaluate(() => {
      const b = window.__brumaluz!.baile!() as unknown as {
        dentro: { instrumentos: { x: number; y: number; z: number; dir: number; qual: string }[]; caldeirao: V3 };
        pontos: { palco: { x0: number; z0: number; x1: number; z1: number; y: number }; postos: { bento: V3 } };
      };
      return { instrumentos: b.dentro.instrumentos, caldeirao: b.dentro.caldeirao, palco: b.pontos.palco, bento: b.pontos.postos.bento };
    });
    // os três instrumentos no lugar deles (a câmera de foto na frente de cada um)
    for (const q of d.instrumentos) {
      const a = (q.dir * Math.PI) / 2;
      // (a criança do lado, para não tapar a câmera de foto)
      await ir(page, q.x + Math.sin(a) * 1.4 + Math.cos(a) * 1.3, Math.floor(q.y), q.z + Math.cos(a) * 1.4 - Math.sin(a) * 1.3, a + Math.PI);
      await camera(page, [q.x + Math.sin(a) * 2.4, q.y + 1.3, q.z + Math.cos(a) * 2.4], [q.x, q.y + 0.2, q.z], fov);
      await foto(page, pasta, `instrumento-${q.qual}`, 1500);
      await camera(page, null);
    }
    // o caldeirão: o "blub" e as estrelinhas da poção
    const [cx, cy, cz] = d.caldeirao;
    // (t38: a criança do lado, fora do caminho da câmera de foto: no meio, a cabeça dela aparecia
    // borrada no canto)
    await ir(page, cx + 2.2, cy, cz + 2.5, Math.PI);
    await camera(page, [cx + 0.6, cy + 2.6, cz + 3.0], [cx, cy + 1.6, cz], fov);
    await page.waitForTimeout(800);
    await festa(page, (q) => q.caldeirao());
    await foto(page, pasta, 'caldeirao-blub', 600);
    await page.waitForTimeout(1500);
    await festa(page, (q) => q.caldeirao(true));
    await foto(page, pasta, 'caldeirao-pocao', 450);
    await camera(page, null);
    // a festa no palco: o desfile (o confete) e o show (o bumbo do Bento)
    const p = d.palco;
    const [mx, mz] = [(p.x0 + p.x1 + 1) / 2, (p.z0 + p.z1 + 1) / 2];
    // (t38: a criança de lado, longe da câmera de foto: no meio, o cabelo dela aparecia borrado no canto)
    await ir(page, mx + 7, p.y, mz + 8, Math.PI);
    for (const tipo of ['desfile', 'show'] as const) {
      // (a festa desta tela, como a do núcleo: o confete, as cópias do desfile, a dança e o
      // Bento no bumbo)
      await page.evaluate((tipo) => (window.__brumaluz as unknown as { festaDeTeste: (t: string) => void }).festaDeTeste(tipo), tipo);
      await camera(page, [mx + 1.5, p.y + 4.5, p.z1 + 9], [mx, p.y + 1.5, mz], fov);
      await foto(page, pasta, `palco-${tipo}`, 3200);
      if (tipo === 'show') {
        // o Bento de perto, batendo no bumbo (duas batidas: a esquerda e a direita)
        const [bx, by, bz] = d.bento;
        await camera(page, [bx + 1.6, by + 2.0, bz + 4.2], [bx, by + 1.0, bz + 0.6], fov);
        await foto(page, pasta, 'palco-show-bumbo', 300);
        await foto(page, pasta, 'palco-show-bumbo-2', 300);
      }
      await page.waitForTimeout(tipo === 'desfile' ? 6000 : 0);
    }
    await camera(page, null);
  });
