import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { PASTA_CAPTURAS } from '../playwright.config';

/**
 * Esboço da spec 030 "Guia da missão" (?esboco=guia): a trilha de pegadinhas até o alvo da
 * missão, a placa do alvo, o carimbo do lugar (c3) e a mãozinha da obra (c6), no motor de
 * verdade. Na placa de vídeo: scripts/e2e-gpu.sh. Capturas e quadros em GUIA_PASTA.
 */
declare const process: { env: Record<string, string | undefined> };
const PASTA = process.env.GUIA_PASTA ?? `${PASTA_CAPTURAS}/guia`;
const TAMANHO = (process.env.GUIA_TAMANHO ?? 'deitado') as Tamanho;
const VIDEO = !!process.env.GUIA_VIDEO;
test.setTimeout(900_000);

const TAMANHOS = {
  pc: { viewport: { width: 1280, height: 720 } },
  deitado: {
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  },
} as const;
type Tamanho = keyof typeof TAMANHOS;

async function assentar(page: Page, minimo = 12) {
  let antes = -1;
  for (let i = 0; i < 30; i++) {
    await page.waitForTimeout(1200);
    const n = await page.evaluate(() => window.__brumaluz!.chunksCarregados ?? 0);
    if (n === antes && n >= minimo) break;
    antes = n;
  }
  await page.waitForTimeout(600);
}

/** Os avisos de boas-vindas cobrem o meio da tela nas fotos. */
async function semAvisos(page: Page) {
  await page.addStyleTag({ content: '.toast-area { display: none !important; }' });
}

/** Mundo da Cidade com as missões de antes feitas (as obras delas prontas). */
async function criarMundoGuia(page: Page, id: string, feitas: string[], obras: number[]) {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(
    ({ id, feitas, obras }) =>
      new Promise<void>((ok, erro) => {
        const req = indexedDB.open('brumaluz', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('kv');
        req.onerror = () => erro(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('kv', 'readwrite');
          const kv = tx.objectStore('kv');
          const agora = 1_700_000_000_000;
          kv.put(
            [
              {
                id,
                nome: 'Guia',
                semente: 1337,
                modo: 'criativo',
                criadoEm: agora,
                jogadoEm: agora,
                versao: 2,
                tema: 'cidade-grande',
              },
            ],
            'mundos',
          );
          const ob: Record<string, unknown> = {};
          for (const n of obras)
            ob[String(n)] = { cheias: [], ajudantes: [['local', 'Guia']], feita: true };
          kv.put(
            {
              versao: 1,
              edicoes: {},
              jogador: null,
              hora: -1,
              extras: {
                obras: ob,
                alma: {
                  local: {
                    feitas,
                    puladas: [],
                    fixada: null,
                    progresso: {},
                    bis: 0,
                    lugares: [],
                    bau: [],
                    livro: { moedas: 0, xp: 0, pontos: {}, gasto: 0, compras: {} },
                  },
                },
              },
            },
            `mundo:${id}`,
          );
          kv.put(2, 'formato');
          tx.oncomplete = () => {
            db.close();
            ok();
          };
          tx.onerror = () => erro(tx.error);
        };
      }),
    { id, feitas, obras },
  );
}

async function abrirGuia(page: Page, id: string) {
  await page.addInitScript(() => {
    try {
      localStorage.setItem(
        'terrario:config',
        JSON.stringify({ distancia: 4, mostrarFps: false, mostrarAtalhos: false }),
      );
    } catch {
      // sem armazenamento
    }
  });
  await page.goto(`/?mundo=${id}&esboco=guia`);
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, {
    timeout: 240_000,
  });
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
    const e = window.__brumaluz!;
    e.pausarDia = true;
    e.hora = 0.4;
    e.definirClima?.('limpo');
    window.dispatchEvent(new Event('resize'));
  });
  await semAvisos(page);
  await assentar(page);
  await page.waitForFunction(() => !!window.__guia, undefined, { timeout: 30_000 });
}

async function foto(page: Page, nome: string) {
  mkdirSync(PASTA, { recursive: true });
  await page.screenshot({ path: `${PASTA}/${nome}.png` });
}

/** Quadros da tela a ~8 por segundo (o vídeo do Playwright corta embaixo na placa de vídeo). */
function filmar(page: Page, nome: string): () => Promise<number> {
  if (!VIDEO) return async () => 0;
  const dir = `${PASTA}/quadros-${nome}`;
  mkdirSync(dir, { recursive: true });
  let vivo = true;
  let i = 0;
  const t0 = Date.now();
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
    // as marcas de tempo de cada quadro (o mp4 sai no ritmo de verdade)
    writeFileSync(`${dir}/tempos.json`, JSON.stringify(tempos));
    return i;
  };
}

const tocar = async (page: Page, sel: string) => {
  const l = page.locator(sel).first();
  if ('hasTouch' in TAMANHOS[TAMANHO]) await l.tap({ timeout: 15_000 });
  else await l.click({ timeout: 15_000 });
};

test('guia: c3, o passeio pela padaria, escola e sorveteria', async ({ browser }) => {
  const ctx = await browser.newContext(TAMANHOS[TAMANHO]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`erro na página: ${String(e)}`));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().startsWith('guia')) console.log(`console: ${m.text()}`);
  });
  await criarMundoGuia(page, 'guia-c3', ['c1', 'c2'], [1, 2]);
  await abrirGuia(page, 'guia-c3');
  await page.waitForSelector('[data-alma-quadro]', { timeout: 30_000 });
  await page.waitForTimeout(1200);
  await foto(page, 'c3-1-quadro');
  const parar = filmar(page, 'c3');
  await page.waitForTimeout(1500);
  const t0 = Date.now();
  await tocar(page, '[data-alma-jogar="c3"]');
  await page.waitForFunction(() => (window.__guia?.pegadas() ?? 0) > 20, undefined, {
    timeout: 20_000,
  });
  await page.waitForTimeout(1600);
  await foto(page, 'c3-2-trilha-acesa');
  const tempos: { lugar: string; s: number }[] = [];
  for (let k = 0; k < 3; k++) {
    const lugar = await page.evaluate(() => window.__guia!.alvo()?.chave ?? null);
    if (!lugar) break;
    // a criança olha a trilha um pouquinho antes de andar
    await page.waitForTimeout(k ? 600 : 1200);
    const r = await page.evaluate(
      (teto) => window.__guia!.andar({ teto }),
      Number(process.env.GUIA_TETO ?? 150000),
    );
    tempos.push({ lugar, s: Math.round(r.s * 10) / 10 });
    console.log(`guia: c3 chegou em ${lugar}: ${r.s.toFixed(1)} s (${r.chegou})`);
    await page.waitForTimeout(500);
    await foto(page, `c3-3-chegou-${k + 1}-${lugar}`);
    await page.waitForTimeout(1300);
    await foto(page, `c3-4-cartao-${k + 1}`);
    await page.waitForTimeout(1800);
    if (k === 0) await foto(page, 'c3-5-trilha-proximo');
  }
  // a festa da missão (de verdade)
  await page.waitForSelector('[data-alma-festa]', { timeout: 20_000 }).catch(() => undefined);
  await page.waitForTimeout(2500);
  await foto(page, 'c3-6-festa');
  const quadros = await parar();
  const total = (Date.now() - t0) / 1000;
  console.log(
    `guia: c3 total ${total.toFixed(1)} s, ${quadros} quadros, ${JSON.stringify(tempos)}`,
  );
  writeFileSync(`${PASTA}/tempos-c3.json`, JSON.stringify({ total, tempos }, null, 1));
  expect(tempos.length).toBe(3);
  await ctx.close();
});

test('guia: c6, a sorveteria do canteiro 4 e a mãozinha', async ({ browser }) => {
  const ctx = await browser.newContext(TAMANHOS[TAMANHO]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`erro na página: ${String(e)}`));
  await criarMundoGuia(page, 'guia-c6', ['c1', 'c2', 'c3', 'c4', 'c5'], [1, 2, 3]);
  await abrirGuia(page, 'guia-c6');
  await page.waitForSelector('[data-alma-quadro]', { timeout: 30_000 });
  await page.waitForTimeout(1200);
  await foto(page, 'c6-1-quadro');
  const parar = filmar(page, 'c6');
  await page.waitForTimeout(1500);
  const t0 = Date.now();
  await tocar(page, '[data-alma-jogar="c6"]');
  await page.waitForFunction(() => (window.__guia?.pegadas() ?? 0) > 20, undefined, {
    timeout: 20_000,
  });
  await page.waitForTimeout(1600);
  await foto(page, 'c6-2-trilha-acesa');
  await page.waitForTimeout(1000);
  const r = await page.evaluate(
    (teto) => window.__guia!.andar({ teto }),
    Number(process.env.GUIA_TETO ?? 150000),
  );
  console.log(`guia: c6 chegou: ${r.s.toFixed(1)} s (${r.chegou})`);
  // a colher do pedreiro vem e a mãozinha mostra o toque no bloco azul
  await page
    .waitForFunction(() => !!window.__guia?.mao(), undefined, { timeout: 20_000 })
    .catch(() => undefined);
  await page.waitForTimeout(1100);
  await foto(page, 'c6-3-mao');
  await page.waitForTimeout(1300);
  await foto(page, 'c6-4-mao-toca');
  await page.waitForTimeout(3500);
  // a criança põe uns blocos onde a mãozinha mostrou (o dedo de verdade no bloco azul)
  let postos = 0;
  for (let k = 0; k < 4; k++) {
    const f = await page.evaluate(() => window.__guia!.fantasmaDaMao());
    if (!f) break;
    const t = await page.evaluate(
      (f) => window.__brumaluz!.telaDoPonto!(f.x + 0.5, f.y + 0.5, f.z + 0.5),
      f,
    );
    if (!t) break;
    const antes = await page.evaluate(() => window.__brumaluz!.obraColocados ?? 0);
    await page.touchscreen.tap(t.x, t.y);
    await page.waitForTimeout(400);
    if ((await page.evaluate(() => window.__brumaluz!.obraColocados ?? 0)) > antes) postos++;
    await page.waitForTimeout(2200);
  }
  console.log(`guia: c6 blocos postos pelo toque: ${postos}`);
  await foto(page, 'c6-5-blocos');
  // parada: a mãozinha volta depois de ~8 s
  await page.waitForTimeout(9500);
  await foto(page, 'c6-6-mao-de-novo');
  await page.waitForTimeout(3000);
  const quadros = await parar();
  const total = (Date.now() - t0) / 1000;
  writeFileSync(`${PASTA}/tempos-c6.json`, JSON.stringify({ total, ate: r.s, postos }, null, 1));
  console.log(`guia: c6 total ${total.toFixed(1)} s, ${quadros} quadros`);
  expect(r.chegou).toBe(true);
  await ctx.close();
});

test('guia: medida do tempo até o alvo (simulação nos blocos de verdade)', async ({ browser }) => {
  const ctx = await browser.newContext(TAMANHOS.pc);
  const page = await ctx.newPage();
  await criarMundoGuia(page, 'guia-medida', ['c1', 'c2'], [1, 2]);
  await abrirGuia(page, 'guia-medida');
  const medida = await page.evaluate(() => {
    const e = window.__brumaluz!;
    const de = e.jogadorPes!();
    const out: Record<string, unknown> = { de };
    const casos: [string, string][] = [
      ['padaria', 'c3'],
      ['escola', 'c3'],
      ['sorveteria', 'c3'],
      ['canteiro:4', 'c6'],
    ];
    for (const [chave, id] of casos) {
      const a = window.__guia!.alvoDe(id, chave)!;
      const t0 = performance.now();
      const r = window.__guia!.simular({
        de,
        ate: [a.x, a.y, a.z],
        dentro: chave.startsWith('canteiro') ? undefined : chave,
        voltas: 40,
        missao: id,
        chave,
      });
      out[chave] = { alvo: a, ...r, ms: Math.round(performance.now() - t0) };
    }
    return out;
  });
  console.log(`guia: medida ${JSON.stringify(medida)}`);
  mkdirSync(PASTA, { recursive: true });
  writeFileSync(`${PASTA}/medida.json`, JSON.stringify(medida, null, 1));
  await ctx.close();
});
