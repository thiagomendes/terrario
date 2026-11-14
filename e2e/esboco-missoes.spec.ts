import { test, type Browser, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import {
  andarPelaTrilha,
  assentar,
  criarMundo,
  escolherNaRoda,
  tocar,
  TAMANHOS,
  type Tamanho,
} from './guia-palco';

/**
 * Esboço da spec 031 (?esboco=missoes): as missões da Era dos Dinos e do Doce Reino de ponta
 * a ponta (quadro → trilha → ação → ✓ → festa com moedinhas), com o andador da 030 (joystick
 * de verdade) e o toque de verdade no bicho e no fantasma. Capturas em MISSOES_PASTA; com
 * MISSOES_VIDEO=1, quadros a ~8 por segundo e o som do jogo (a montagem é à parte).
 */
declare const process: { env: Record<string, string | undefined> };
const PASTA = process.env.MISSOES_PASTA ?? 'test-results/esboco-missoes';
const VIDEO = !!process.env.MISSOES_VIDEO;
mkdirSync(PASTA, { recursive: true });

async function abrir(
  browser: Browser,
  id: string,
  tema: string,
  tamanho: Tamanho,
  mais = '',
): Promise<Page> {
  const ctx = await browser.newContext(TAMANHOS[tamanho]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`erro na página: ${String(e)}`));
  await page.addInitScript(() => {
    try {
      localStorage.setItem(
        'terrario:config',
        JSON.stringify({ distancia: 3, mostrarFps: false, mostrarAtalhos: false }),
      );
    } catch {
      // sem armazenamento
    }
  });
  await criarMundo(page, id, tema, {});
  await page.goto(`/?mundo=${id}&esboco=missoes${mais}`);
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, {
    timeout: 240_000,
  });
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
    const e = window.__brumaluz!;
    e.pausarDia = true;
    e.hora = 0.42;
    e.definirClima?.('limpo');
    window.dispatchEvent(new Event('resize'));
  });
  await page.addStyleTag({ content: '.toast-area, .dica-mira { display: none !important; }' });
  await assentar(page);
  await page.waitForFunction(() => !!window.__esbMissoes, undefined, { timeout: 30_000 });
  await page.waitForTimeout(2500);
  return page;
}

/** Filma a tela (~8 quadros por segundo) e grava o som do jogo junto. */
async function filmar(page: Page, nome: string, segundos: number) {
  if (!VIDEO) return async () => undefined;
  const dir = `${PASTA}/quadros-${nome}`;
  mkdirSync(dir, { recursive: true });
  const som = page.evaluate((s) => window.__brumaluz!.gravarSom!(s), segundos);
  const t0 = Date.now();
  let vivo = true;
  let i = 0;
  const tempos: number[] = [];
  const laco = (async () => {
    while (vivo) {
      const t = Date.now();
      await page
        .screenshot({ path: `${dir}/${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 82 })
        .then(() => tempos.push(Date.now() - t0))
        .then(() => i++)
        .catch(() => undefined);
      await page.waitForTimeout(Math.max(0, 125 - (Date.now() - t))).catch(() => undefined);
    }
  })();
  return async () => {
    vivo = false;
    await laco;
    writeFileSync(`${dir}/tempos.json`, JSON.stringify(tempos));
    const r = await som;
    if (!r) return console.log(`missoes: ${nome} sem som`);
    const l = Buffer.from(r.l, 'base64');
    const rr = Buffer.from(r.r, 'base64');
    const n = Math.min(l.length, rr.length) / 2;
    const b = Buffer.alloc(44 + n * 4);
    b.write('RIFF', 0);
    b.writeUInt32LE(36 + n * 4, 4);
    b.write('WAVE', 8);
    b.write('fmt ', 12);
    b.writeUInt32LE(16, 16);
    b.writeUInt16LE(1, 20);
    b.writeUInt16LE(2, 22);
    b.writeUInt32LE(r.taxa, 24);
    b.writeUInt32LE(r.taxa * 4, 28);
    b.writeUInt16LE(4, 32);
    b.writeUInt16LE(16, 34);
    b.write('data', 36);
    b.writeUInt32LE(n * 4, 40);
    for (let k = 0; k < n; k++) {
      b.writeInt16LE(l.readInt16LE(k * 2), 44 + k * 4);
      b.writeInt16LE(rr.readInt16LE(k * 2), 46 + k * 4);
    }
    writeFileSync(`${dir}/som.wav`, b as unknown as string);
  };
}

const progresso = (page: Page, id: string) =>
  page.evaluate((id) => window.__esbMissoes!.progresso(id), id);

async function escolher(page: Page, id: string, foto?: string) {
  await escolherNaRoda(page, 'missoes');
  await page.waitForSelector('[data-esb-quadro]', { timeout: 20_000 });
  await page.waitForTimeout(1300);
  if (foto) await page.screenshot({ path: `${PASTA}/${foto}` });
  await tocar(page, `[data-esb-jogar="${id}"]`);
}

async function festa(page: Page, foto?: string) {
  await page.waitForSelector('[data-alma-festa]', { timeout: 20_000 });
  await page.waitForTimeout(2200);
  if (foto) await page.screenshot({ path: `${PASTA}/${foto}` });
  await page.waitForTimeout(600);
  const oba = page.locator('[data-alma-oba]');
  if (await oba.count()) await oba.first().tap();
  await page.waitForTimeout(2600);
}

/** Pega os ovinhos andando pela trilha (o item no chão vem para a mochila sozinho). */
async function ovos(page: Page) {
  for (let k = 0; k < 6 && (await progresso(page, 'd1')) < 3; k++) {
    const r = await andarPelaTrilha(page, 40_000);
    console.log(`missoes: d1 ${r.alvo} ${r.s.toFixed(1)} s`);
    // chega mais um pouquinho (o ovo pula para a mochila)
    await page.evaluate(async () => {
      const e = window.__brumaluz!;
      const a = window.__guia!.alvo();
      if (!a) return;
      for (let t = 0; t < 12; t++) {
        const p = e.jogadorPes!();
        if (Math.hypot(a.x - p[0], a.z - p[2]) < 0.6) break;
        e.apontar!(Math.atan2(a.x - p[0], a.z - p[2]), 0.42);
        e.controleDireto!.mover(0.6, 0);
        await new Promise((r) => setTimeout(r, 80));
      }
      e.controleDireto!.mover(0, 0);
    });
    await page.waitForTimeout(1300);
  }
}

/** Anda até o bicho e toca nele com a comida na mão (o toque de verdade na tela). */
async function darComida(page: Page, id: string, meta: number) {
  for (let k = 0; k < 6 && (await progresso(page, id)) < meta; k++) {
    const r = await andarPelaTrilha(page, 40_000);
    console.log(`missoes: ${id} ${r.alvo} ${r.s.toFixed(1)} s`);
    await page.waitForTimeout(1600);
    for (let t = 0; t < 4; t++) {
      const antes = await progresso(page, id);
      const alvo = await page.evaluate(() => {
        const e = window.__brumaluz!;
        const a = window.__guia!.alvo();
        const id = a?.chave.startsWith('bicho:') ? Number(a.chave.slice(6)) : -1;
        const c = e.criaturas!().find((q) => q.id === id);
        if (!c) return null;
        e.mirarPonto!(c.x, c.y + 0.8, c.z);
        return { id, tela: e.telaDoPonto!(c.x, c.y + 0.7, c.z) };
      });
      if (!alvo?.tela) break;
      await page.waitForTimeout(500);
      const tela = await page.evaluate((id) => {
        const e = window.__brumaluz!;
        const c = e.criaturas!().find((q) => q.id === id);
        return c ? e.telaDoPonto!(c.x, c.y + 0.7, c.z) : null;
      }, alvo.id);
      if (tela) await page.touchscreen.tap(tela.x, tela.y);
      await page.waitForTimeout(1500);
      if ((await progresso(page, id)) > antes) break;
      // o toque não pegou o bicho (ele andou): mira nele e toca, como o teste da criação
      const dbg = await page.evaluate(async (id) => {
        const e = window.__brumaluz!;
        const c = e.criaturas!().find((q) => q.id === id);
        if (!c) return 'sumiu';
        // o outro bicho (o que já comeu) pode estar no meio: dá a volta para o outro lado dele
        const outro = e.criaturas!().find(
          (q) => q.id !== id && q.criado && Math.hypot(q.x - c.x, q.z - c.z) < 4,
        );
        if (outro) {
          const dx = c.x - outro.x;
          const dz = c.z - outro.z;
          const n = Math.hypot(dx, dz) || 1;
          const [gx, gz] = [c.x + (dx / n) * 2, c.z + (dz / n) * 2];
          for (let k = 0; k < 30; k++) {
            const p = e.jogadorPes!();
            if (Math.hypot(gx - p[0], gz - p[2]) < 0.5) break;
            e.apontar!(Math.atan2(gx - p[0], gz - p[2]), 0.42);
            e.controleDireto!.mover(0.6, 0);
            await new Promise((r) => setTimeout(r, 80));
          }
          e.controleDireto!.mover(0, 0);
          await new Promise((r) => setTimeout(r, 300));
        }
        const c2 = e.criaturas!().find((q) => q.id === id) ?? c;
        e.mirarPonto!(c2.x, c2.y + 0.8, c2.z);
        await new Promise((r) => setTimeout(r, 300));
        e.controleDireto!.tocar();
        await new Promise((r) => setTimeout(r, 200));
        e.controleDireto!.soltarMira();
        const p = e.jogadorPes!();
        return `d=${Math.hypot(c.x - p[0], c.z - p[2]).toFixed(1)} trigo=${e.inventario!.contar('trigo')} criado=${c.criado}`;
      }, alvo.id);
      console.log(`missoes: ${id} toque não pegou (${dbg})`);
      await page.waitForTimeout(1500);
      if ((await progresso(page, id)) > antes) break;
    }
  }
}

/** Toca nos fantasmas do bolo (a camada de baixo primeiro), devagar como a criança. */
async function montarBolo(page: Page) {
  const r = await andarPelaTrilha(page, 40_000);
  console.log(`missoes: e1 ${r.alvo} ${r.s.toFixed(1)} s`);
  await page.waitForTimeout(1500);
  // a câmera vira sozinha para o lugar (o esboço)
  for (let k = 0; k < 14 && (await progresso(page, 'e1')) < 1; k++) {
    const m = await page.evaluate(() => window.__esbMissoes!.mao());
    if (!m) {
      await page.waitForTimeout(500);
      continue;
    }
    await page.waitForTimeout(700);
    await page.touchscreen.tap(m.x, m.y);
    await page.waitForTimeout(650);
  }
}

async function escavar(page: Page) {
  const r = await andarPelaTrilha(page, 40_000);
  console.log(`missoes: d3 ${r.alvo} ${r.s.toFixed(1)} s`);
  await page.waitForTimeout(1200);
  // a câmera vira sozinha para o lugar (o esboço)
  for (let k = 0; k < 10 && (await progresso(page, 'd3')) < 3; k++) {
    const m = await page.evaluate(() => window.__esbMissoes!.mao());
    if (!m) {
      await page.waitForTimeout(500);
      continue;
    }
    await page.waitForTimeout(700);
    await page.touchscreen.tap(m.x, m.y);
    await page.waitForTimeout(900);
  }
}

async function ligarSom(page: Page) {
  await page.touchscreen.tap(422, 200);
  await page.waitForTimeout(800);
}

test('dinos: d1 ovinhos e d2 capim, celular deitado, com som', async ({ browser }) => {
  test.setTimeout(600_000);
  const page = await abrir(browser, 'esb-dinos', 'era-dos-dinos', 'deitado');
  await ligarSom(page);
  await page.screenshot({ path: `${PASTA}/dinos-entrada.png` });
  const parar = await filmar(page, 'dinos', 110);
  await page.waitForTimeout(1200);
  await escolher(page, 'd1', 'dinos-quadro.png');
  await page.waitForTimeout(2600);
  await page.screenshot({ path: `${PASTA}/dinos-trilha-ovos.png` });
  await ovos(page);
  await festa(page, 'dinos-festa-d1.png');
  await escolher(page, 'd2');
  await page.waitForTimeout(2600);
  await page.screenshot({ path: `${PASTA}/dinos-trilha-pescocudo.png` });
  await darComida(page, 'd2', 2);
  await festa(page, 'dinos-festa-d2.png');
  await parar();
  console.log(
    `missoes: dinos feitas ${await page.evaluate(() => window.__esbMissoes!.feitas().join(','))}`,
  );
  await page.context().close();
});

test('dinos: d3 fósseis, celular deitado, com som', async ({ browser }) => {
  test.setTimeout(600_000);
  // d1 e d2 já feitas: o quadro abre com a d3
  const page = await abrir(browser, 'esb-dinos-d3', 'era-dos-dinos', 'deitado', '&feitas=d1,d2');
  await ligarSom(page);
  const parar = await filmar(page, 'dinos-d3', 60);
  await page.waitForTimeout(1000);
  await escolher(page, 'd3', 'dinos-quadro-d3.png');
  await page.waitForTimeout(2600);
  await page.screenshot({ path: `${PASTA}/dinos-trilha-fossil.png` });
  await escavar(page);
  await festa(page, 'dinos-festa-d3.png');
  await parar();
  await page.context().close();
});

test('doce: e1 bolo e e2 ovelhas, celular deitado, com som', async ({ browser }) => {
  test.setTimeout(600_000);
  const page = await abrir(browser, 'esb-doce', 'doce-reino', 'deitado');
  await ligarSom(page);
  await page.screenshot({ path: `${PASTA}/doce-entrada.png` });
  const parar = await filmar(page, 'doce', 110);
  await page.waitForTimeout(1200);
  await escolher(page, 'e1', 'doce-quadro.png');
  await page.waitForTimeout(2600);
  await page.screenshot({ path: `${PASTA}/doce-trilha-bolo.png` });
  await montarBolo(page);
  await festa(page, 'doce-festa-e1.png');
  await escolher(page, 'e2');
  await page.waitForTimeout(2600);
  await page.screenshot({ path: `${PASTA}/doce-trilha-ovelha.png` });
  await darComida(page, 'e2', 2);
  await festa(page, 'doce-festa-e2.png');
  await parar();
  console.log(
    `missoes: doce feitas ${await page.evaluate(() => window.__esbMissoes!.feitas().join(','))}`,
  );
  await page.context().close();
});

test('em pé: a trilha nos dois mundos', async ({ browser }) => {
  test.setTimeout(400_000);
  for (const [tema, id, nome] of [
    ['era-dos-dinos', 'd1', 'dinos'],
    ['doce-reino', 'e1', 'doce'],
  ] as const) {
    const page = await abrir(browser, `esb-empe-${nome}`, tema, 'empe');
    await escolher(page, id, `${nome}-quadro-em-pe.png`);
    await page.waitForTimeout(2800);
    await page.screenshot({ path: `${PASTA}/${nome}-trilha-em-pe.png` });
    await page.context().close();
  }
});

test('folha de contato: os cartões das duas listas e a banca', async ({ browser }) => {
  test.setTimeout(300_000);
  const page = await abrir(browser, 'esb-folha', 'era-dos-dinos', 'pc');
  await page.setViewportSize({ width: 1500, height: 1250 });
  await page.evaluate(() => window.__esbMissoes!.folha());
  await page.waitForTimeout(1500);
  await page.locator('[data-esb-folha]').screenshot({ path: `${PASTA}/folha-de-contato.png` });
  await page.context().close();
});
