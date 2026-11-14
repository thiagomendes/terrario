import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

/**
 * Esboço da 030, rodada 2 (?esboco=guia&ux=1|2|3): os três jeitos de mostrar a missão no
 * celular. Filma cada um no mesmo roteiro (entra no mundo, nada abre; o convite aparece; a
 * criança escolhe a c3, segue a trilha, ganha o ✓ e as moedinhas) e mede quanto da tela o HUD
 * cobre. Na placa de vídeo: scripts/e2e-gpu.sh. Saída em GUIA_PASTA.
 *
 * GUIA_UX=1|2|3|4, GUIA_TAMANHO=deitado|empe, GUIA_VIDEO=1 (quadros a ~8 por segundo).
 * Rodada 3 (GUIA_UX=4): o vaga-lume novo; o som dele vai num WAV ao lado dos quadros (som.wav,
 * renderizado com os mesmos instantes em que tocou), e o retrato de estúdio dele.
 */
declare const process: { env: Record<string, string | undefined> };
const PASTA = process.env.GUIA_PASTA ?? 'capturas-030b';
const UX = Number(process.env.GUIA_UX ?? 1);
const TAMANHO = (process.env.GUIA_TAMANHO ?? 'deitado') as keyof typeof TAMANHOS;
const VIDEO = !!process.env.GUIA_VIDEO;
test.setTimeout(900_000);

const TAMANHOS = {
  deitado: {
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  },
  empe: {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  },
} as const;

type GuiaUx = {
  retratoVagalume?(): string;
  somDoVideo?(t0: number, duracao: number): Promise<string>;
  amostraDeSom?(): Promise<string>;
  ux(): Record<string, unknown>;
  uxZerar(): void;
  uxCaixas(): { x: number; y: number; w: number; h: number }[];
  pegadas(): number;
  alvo(): { chave: string } | null;
  andar(op?: { teto?: number }): Promise<{ s: number; chegou: boolean }>;
  fantasmaDaMao(): { x: number; y: number; z: number } | null;
  mao(): { x: number; y: number } | null;
  virar: boolean;
};
const G = 'window.__guia';
void G;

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

/** Mundo da Cidade com as missões de antes feitas e, no passeio, a escola já vista. */
async function criarMundo(
  page: Page,
  id: string,
  feitas: string[],
  obras: number[],
  lugares: string[] = [],
) {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(
    ({ id, feitas, obras, lugares }) =>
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
                    progresso: lugares.length ? { c3: lugares.length } : {},
                    bis: 0,
                    lugares,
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
    { id, feitas, obras, lugares },
  );
}

/** Abre o mundo (ux 0: o jogo de hoje, sem esboço, com o quadro já visto). */
async function abrir(page: Page, id: string, ux: number, convite = 9999) {
  await page.addInitScript((id) => {
    try {
      localStorage.setItem(
        'terrario:config',
        JSON.stringify({ distancia: 4, mostrarFps: false, mostrarAtalhos: false }),
      );
      // o jogo de hoje abre o quadro na primeira visita: para medir o HUD, já visto
      localStorage.setItem('terrario:alma-quadro-visto', JSON.stringify([id]));
    } catch {
      // sem armazenamento
    }
  }, id);
  await page.goto(ux ? `/?mundo=${id}&esboco=guia&ux=${ux}&convite=${convite}` : `/?mundo=${id}`);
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
  await page.addStyleTag({ content: '.toast-area { display: none !important; }' });
  await assentar(page);
  if (ux) await page.waitForFunction(() => !!(window.__guia as unknown as GuiaUx)?.ux, undefined, { timeout: 30_000 });
  else await page.waitForSelector('[data-alma-missao]:not([hidden])', { timeout: 30_000 });
}

const guia = (page: Page) => ({
  ux: () => page.evaluate(() => (window.__guia as unknown as GuiaUx).ux()),
  zerar: () => page.evaluate(() => (window.__guia as unknown as GuiaUx).uxZerar()),
});

function filmar(page: Page, nome: string): { parar: () => Promise<number>; marca: (o: string) => void } {
  const dir = `${PASTA}/quadros-${nome}`;
  mkdirSync(dir, { recursive: true });
  const t0 = Date.now();
  // o relógio da página no mesmo instante (o som do vaga-lume é marcado nele)
  const perf0 = page.evaluate(() => performance.now()).then((p) => p - (Date.now() - t0));
  const marcas: { o: string; t: number }[] = [];
  const marca = (o: string) => {
    marcas.push({ o, t: Date.now() - t0 });
    console.log(`guia-ux: ${nome} ${o} ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  };
  if (!VIDEO) return { parar: async () => 0, marca };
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
  return {
    marca,
    parar: async () => {
      vivo = false;
      await laco;
      writeFileSync(`${dir}/tempos.json`, JSON.stringify(tempos));
      writeFileSync(`${dir}/marcas.json`, JSON.stringify(marcas));
      if (UX === 4) {
        const dur = (Date.now() - t0) / 1000 + 1;
        const b64 = await page.evaluate(
          ({ p0, dur }) => (window.__guia as unknown as GuiaUx).somDoVideo!(p0, dur),
          { p0: await perf0, dur },
        );
        writeFileSync(`${dir}/som.wav`, Buffer.from(b64, 'base64') as unknown as string);
      }
      return i;
    },
  };
}

async function foto(page: Page, nome: string) {
  mkdirSync(PASTA, { recursive: true });
  await page.screenshot({ path: `${PASTA}/${nome}.png` });
}

/** O que a criança toca para abrir o convite em cada jeito. */
const SEL_CONVITE: Record<number, string> = {
  1: '[data-alma-carteira]',
  2: '[data-guia-balao]',
  3: '[data-guia-ajudante]',
  4: '[data-guia-ajudante]',
};

/** Olha em volta devagar e dá uns passinhos (a criança explorando). */
async function explorar(page: Page, seg: number) {
  // vira para o lado mais aberto (a criança olha para a praça, não para a parede)
  const yaw0 = await page.evaluate(() => {
    const e = window.__brumaluz!;
    const p = e.jogadorPes!();
    let melhor = 0;
    let dMelhor = -1;
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      let d = 0;
      for (; d < 30; d++) {
        const x = Math.floor(p[0] + Math.sin(a) * d);
        const z = Math.floor(p[2] + Math.cos(a) * d);
        if (e.bloco!(x, Math.floor(p[1]) + 1, z) !== 0) break;
      }
      if (d > dMelhor) {
        dMelhor = d;
        melhor = a;
      }
    }
    return melhor;
  });
  for (let i = 0; i <= 10; i++) {
    await page.evaluate((y) => window.__brumaluz!.apontar!(y, 0.36), yaw0);
    await page.waitForTimeout(30);
  }
  const t0 = Date.now();
  while (Date.now() - t0 < seg * 1000) {
    const t = (Date.now() - t0) / 1000;
    await page.evaluate(
      ({ y, t }) => {
        const e = window.__brumaluz!;
        e.apontar!(y, 0.36);
        // uns passinhos no meio do passeio do olhar
        e.controleDireto!.mover(t > 2 && t < 3.4 ? 0.55 : 0, 0);
      },
      { y: yaw0 + Math.sin((t / seg) * Math.PI * 2) * 0.7, t },
    );
    await page.waitForTimeout(60);
  }
  await page.evaluate(() => window.__brumaluz!.controleDireto!.mover(0, 0));
  await page.evaluate((y) => window.__brumaluz!.apontar!(y, 0.36), yaw0);
}

const tocar = async (page: Page, sel: string) => {
  const l = page.locator(sel).first();
  await l.waitFor({ state: 'visible', timeout: 15_000 });
  // o balão e o ajudante não param quietos: o dedo vai no meio da caixa de agora
  const b = await l.boundingBox();
  if (!b) throw new Error(`sem caixa: ${sel}`);
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
};

test('ux: c3 do começo ao fim (entra, convite, trilha, ✓, moedinhas)', async ({ browser }) => {
  const ctx = await browser.newContext(TAMANHOS[TAMANHO]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`erro na página: ${String(e)}`));
  const id = `ux${UX}-c3-${TAMANHO}`;
  await criarMundo(page, id, ['c1', 'c2'], [1, 2], ['escola']);
  await abrir(page, id, UX, 9);
  const g = guia(page);
  // ninguém abriu nada
  expect(await page.locator('[data-alma-quadro]').count()).toBe(0);
  await g.zerar();
  const nome = `ux${UX}-${TAMANHO}`;
  const f = filmar(page, nome);
  f.marca('entrou');
  await page.waitForTimeout(1200);
  await foto(page, `${nome}-1-entrou`);
  await explorar(page, 6.5);
  await page.waitForFunction(() => (window.__guia as unknown as GuiaUx).ux().convite === true, undefined, {
    timeout: 30_000,
  });
  f.marca('convite');
  await page.waitForTimeout(700);
  await foto(page, `${nome}-2-convite`);
  await page.waitForTimeout(1800);
  expect(await page.locator('[data-alma-quadro]').count()).toBe(0);
  await tocar(page, SEL_CONVITE[UX]);
  await page.waitForSelector('[data-alma-quadro]', { timeout: 10_000 });
  f.marca('quadro');
  await page.waitForTimeout(1600);
  await foto(page, `${nome}-3-quadro`);
  await tocar(page, '[data-alma-jogar="c3"]');
  f.marca('brincar');
  await page.waitForFunction(() => ((window.__guia as unknown as GuiaUx).pegadas() ?? 0) > 20, undefined, {
    timeout: 20_000,
  });
  await page.waitForTimeout(1300);
  await foto(page, `${nome}-4-trilha`);
  await page.waitForTimeout(1200);
  const tempos: { lugar: string; s: number }[] = [];
  if (UX === 4) {
    // ela anda para o outro lado: ele volta ao ombro sem insistir; quando ela vira, ele volta a guiar
    const ida = await page.evaluate(() => (window.__guia as unknown as GuiaUx).ux().modo);
    for (let i = 0; i < 22; i++) {
      await page.evaluate(() => window.__brumaluz!.controleDireto!.mover(-0.8, 0));
      await page.waitForTimeout(60);
    }
    await page.evaluate(() => window.__brumaluz!.controleDireto!.mover(0, 0));
    const volta = await page.evaluate(() => (window.__guia as unknown as GuiaUx).ux().modo);
    f.marca(`outro-lado ${ida}>${volta}`);
    await page.waitForTimeout(900);
    await foto(page, `${nome}-4b-volta`);
  }
  for (let k = 0; k < 3; k++) {
    const lugar = await page.evaluate(() => (window.__guia as unknown as GuiaUx).alvo()?.chave ?? null);
    if (!lugar) break;
    if (k) await page.waitForTimeout(500);
    const r = await page.evaluate(() => (window.__guia as unknown as GuiaUx).andar({ teto: 120_000 }));
    tempos.push({ lugar, s: Math.round(r.s * 10) / 10 });
    f.marca(`chegou-${lugar}`);
    if (UX === 4) console.log(`guia-ux: ${nome} estado ${JSON.stringify(await guia(page).ux())}`);
    await page.waitForTimeout(700);
    await foto(page, `${nome}-5-chegou-${k + 1}`);
    await page.waitForTimeout(1300);
    await foto(page, `${nome}-6-carimbo-${k + 1}`);
    // a festa (a missão acabou) ou a trilha do próximo lugar
    const festa = await page
      .waitForSelector('[data-alma-festa]', { timeout: 2600 })
      .then(() => true)
      .catch(() => false);
    if (festa) break;
    await page.waitForFunction(() => ((window.__guia as unknown as GuiaUx).pegadas() ?? 0) > 20, undefined, {
      timeout: 20_000,
    });
    await page.waitForTimeout(800);
  }
  await page.waitForSelector('[data-alma-festa]', { timeout: 20_000 });
  f.marca('festa');
  await page.waitForSelector('[data-alma-oba]', { timeout: 20_000 });
  await page.waitForTimeout(900);
  await foto(page, `${nome}-7-festa`);
  await tocar(page, '[data-alma-oba]');
  f.marca('oba');
  await page.waitForTimeout(1500);
  await foto(page, `${nome}-8-moedas`);
  await page.waitForTimeout(3200);
  await foto(page, `${nome}-9-depois`);
  f.marca('fim');
  const quadros = await f.parar();
  console.log(`guia-ux: ${nome} ${quadros} quadros ${JSON.stringify(tempos)}`);
  if (UX === 4) {
    console.log(`guia-ux: ${nome} fim ${JSON.stringify(await guia(page).ux())}`);
    const png = await page.evaluate(() => (window.__guia as unknown as GuiaUx).retratoVagalume!());
    writeFileSync(`${PASTA}/vagalume-retrato.png`, Buffer.from(png.split(',')[1], 'base64') as unknown as string);
    const amostra = await page.evaluate(() => (window.__guia as unknown as GuiaUx).amostraDeSom!());
    writeFileSync(`${PASTA}/vagalume-sons.wav`, Buffer.from(amostra, 'base64') as unknown as string);
  }
  writeFileSync(`${PASTA}/tempos-${nome}.json`, JSON.stringify({ tempos }, null, 1));
  await ctx.close();
});

test('ux: c6 pela roda do menu (trilha, chegada, mãozinha)', async ({ browser }) => {
  const ctx = await browser.newContext(TAMANHOS[TAMANHO]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`erro na página: ${String(e)}`));
  const id = `ux${UX}-c6-${TAMANHO}`;
  await criarMundo(page, id, ['c1', 'c2', 'c3', 'c4', 'c5'], [1, 2, 3]);
  await abrir(page, id, UX);
  const nome = `ux${UX}-c6-${TAMANHO}`;
  await page.evaluate(() => {
    const w = window as unknown as { __dicas?: string[] };
    w.__dicas = [];
    window.addEventListener('brumaluz:dicaMira', (ev) => w.__dicas!.push(String((ev as CustomEvent).detail)));
  });
  const f = filmar(page, nome);
  f.marca('entrou');
  await page.waitForTimeout(1500);
  await tocar(page, '[data-botao-roda]');
  await page.waitForTimeout(700);
  await foto(page, `${nome}-1-roda`);
  await tocar(page, '[data-roda] [data-item="missoes"]');
  await page.waitForSelector('[data-alma-quadro]', { timeout: 10_000 });
  f.marca('quadro');
  await page.waitForTimeout(1300);
  await tocar(page, '[data-alma-jogar="c6"]');
  f.marca('brincar');
  await page.waitForFunction(() => ((window.__guia as unknown as GuiaUx).pegadas() ?? 0) > 20, undefined, {
    timeout: 20_000,
  });
  await page.waitForTimeout(1300);
  await foto(page, `${nome}-2-trilha`);
  await page.waitForTimeout(800);
  const r = await page.evaluate(() => (window.__guia as unknown as GuiaUx).andar({ teto: 120_000 }));
  f.marca('chegou');
  console.log(`guia-ux: ${nome} chegou em ${r.s.toFixed(1)} s (${r.chegou})`);
  if (UX === 4) {
    // a câmera não vira mais ao chegar: se a mãozinha não aparece, a criança olha para onde o
    // vaga-lume foi (arrasta a câmera devagar até ele, como um dedo faria)
    const viu = await page
      .waitForFunction(() => !!(window.__guia as unknown as GuiaUx).mao(), undefined, { timeout: 3500 })
      .then(() => true)
      .catch(() => false);
    if (!viu) {
      f.marca('olha-o-vagalume');
      const [de, para] = await page.evaluate(() => {
        const e = window.__brumaluz!;
        const c = e.camera!.posicao();
        const v = e.camera!.pivo();
        const p = e.jogadorPes!();
        const a = (window.__guia as unknown as GuiaUx).ux().ajudante as number[];
        return [Math.atan2(v[0] - c[0], v[2] - c[2]), Math.atan2(a[0] - p[0], a[2] - p[2])];
      });
      let d = para - de;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      for (let i = 1; i <= 20; i++) {
        const q = i / 20;
        await page.evaluate((y) => window.__brumaluz!.apontar!(y, 0.5), de + d * q * q * (3 - 2 * q));
        await page.waitForTimeout(60);
      }
    }
  }
  await page
    .waitForFunction(() => !!(window.__guia as unknown as GuiaUx).mao(), undefined, { timeout: 15_000 })
    .catch(() => undefined);
  await page.waitForTimeout(1200);
  await foto(page, `${nome}-3-mao`);
  if (UX === 4) console.log(`guia-ux: ${nome} na obra ${JSON.stringify(await guia(page).ux())}`);
  let postos = 0;
  for (let k = 0; k < 2; k++) {
    await page.waitForTimeout(1600);
    const fm = await page.evaluate(() => (window.__guia as unknown as GuiaUx).fantasmaDaMao());
    if (!fm) break;
    const t = await page.evaluate(
      (q) => window.__brumaluz!.telaDoPonto!(q.x + 0.5, q.y + 0.5, q.z + 0.5),
      fm,
    );
    if (!t) break;
    const antes = await page.evaluate(() => window.__brumaluz!.obraColocados ?? 0);
    if (UX === 4) {
      // o toque vai onde ELE mostrou (a dica de agora)
      await page.waitForFunction(() => (window.__guia as unknown as GuiaUx).ux().demo === true, undefined, { timeout: 12_000 }).catch(() => undefined);
      await page.waitForTimeout(900);
      await foto(page, `${nome}-3b-mostra-${k + 1}`);
    }
    if (process.env.GUIA_DEBUG)
      console.log(
        `guia-ux: debug ${JSON.stringify(
          await page.evaluate(
            ({ t, fm }) => {
              const e = window.__brumaluz!;
              const w = window as unknown as { __dicas?: string[] };
              return {
                t,
                fm,
                pes: e.jogadorPes?.(),
                dedo: (e as unknown as { alvoDoDedo?: (x: number, y: number) => unknown }).alvoDoDedo?.(t.x, t.y),
                el: document.elementFromPoint(t.x, t.y)?.className,
                dicas: w.__dicas?.slice(-3),
              };
            },
            { t, fm },
          ),
        )}`,
      );
    await page.touchscreen.tap(t.x, t.y);
    await page.waitForTimeout(400);
    if ((await page.evaluate(() => window.__brumaluz!.obraColocados ?? 0)) > antes) postos++;
  }
  await page.waitForTimeout(1500);
  await foto(page, `${nome}-4-blocos`);
  f.marca('fim');
  await f.parar();
  console.log(`guia-ux: ${nome} blocos ${postos}`);
  expect(r.chegou).toBe(true);
  if (UX === 4) expect(postos).toBe(2);
  await ctx.close();
});

// ------------------------------------------------------------------ quanto da tela o HUD cobre
/** Fração da tela coberta pelo HTML por cima do jogo (o 3D escondido, o fundo magenta). */
async function cobertura(page: Page, nome: string): Promise<number> {
  await page.evaluate(() => {
    const cv = window.__brumaluz!.cenaBabylon!().getEngine().getRenderingCanvas();
    if (cv) cv.style.visibility = 'hidden';
    const s = document.createElement('style');
    s.id = 'medir-hud';
    s.textContent =
      'html, body, #app { background: #ff00ff !important; } * { animation-play-state: paused !important; transition: none !important; }';
    document.head.appendChild(s);
  });
  await page.waitForTimeout(120);
  const png = await page.screenshot({ path: `${PASTA}/cobertura/${nome}.png` });
  const frac = await page.evaluate(async (b64) => {
    const blob = await (await fetch(`data:image/png;base64,${b64}`)).blob();
    const bmp = await createImageBitmap(blob);
    const cv = document.createElement('canvas');
    cv.width = bmp.width;
    cv.height = bmp.height;
    const c = cv.getContext('2d')!;
    c.drawImage(bmp, 0, 0);
    const d = c.getImageData(0, 0, cv.width, cv.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4)
      if (Math.abs(d[i] - 255) + d[i + 1] + Math.abs(d[i + 2] - 255) > 90) n++;
    return n / (cv.width * cv.height);
  }, png.toString('base64'));
  await page.evaluate(() => {
    const cv = window.__brumaluz!.cenaBabylon!().getEngine().getRenderingCanvas();
    if (cv) cv.style.visibility = '';
    document.getElementById('medir-hud')?.remove();
  });
  return frac;
}

/** O que está no mundo e não é HTML (o ajudante e a bolha): a soma das caixas na tela. */
async function noMundo(page: Page): Promise<number> {
  return page.evaluate(() => {
    const cx = (window.__guia as unknown as GuiaUx).uxCaixas?.() ?? [];
    const W = innerWidth;
    const H = innerHeight;
    let a = 0;
    for (const c of cx) {
      const x0 = Math.max(0, c.x);
      const y0 = Math.max(0, c.y);
      const x1 = Math.min(W, c.x + c.w);
      const y1 = Math.min(H, c.y + c.h);
      if (x1 > x0 && y1 > y0) a += (x1 - x0) * (y1 - y0);
    }
    return a / (W * H);
  });
}

test('ux: cobertura do HUD (hoje e os três jeitos, deitado e em pé)', async ({ browser }) => {
  mkdirSync(`${PASTA}/cobertura`, { recursive: true });
  const linhas: Record<string, unknown>[] = [];
  const uxs = (process.env.GUIA_UXS ?? '0,1,2,3').split(',').map(Number);
  for (const tam of ['deitado', 'empe'] as const)
    for (const ux of uxs) {
      const ctx = await browser.newContext(TAMANHOS[tam]);
      const page = await ctx.newPage();
      page.on('pageerror', (e) => console.log(`erro na página: ${String(e)}`));
      const id = `cob${ux}-${tam}`;
      await criarMundo(page, id, ['c1', 'c2'], [1, 2], ['escola']);
      await abrir(page, id, ux, 4);
      const linha: Record<string, unknown> = { ux, tam };
      const pct = (x: number) => Math.round(x * 1000) / 10;
      if (ux) {
        await guia(page).zerar();
        await page.waitForTimeout(800);
        linha.sem = pct(await cobertura(page, `${ux}-${tam}-sem`));
        linha.semMundo = pct(await noMundo(page));
        await page.waitForFunction(() => (window.__guia as unknown as GuiaUx).ux().convite === true, undefined, {
          timeout: 20_000,
        });
        await page.waitForTimeout(1500);
        linha.convite = pct(await cobertura(page, `${ux}-${tam}-convite`));
        linha.conviteMundo = pct(await noMundo(page));
        await page.evaluate(() =>
          (window as unknown as { __almaUi: { hud: { quadro(): boolean } } }).__almaUi.hud.quadro(),
        );
      } else {
        linha.sem = pct(await cobertura(page, `${ux}-${tam}-sem`));
        await page.evaluate(() =>
          (window as unknown as { __almaUi: { hud: { quadro(): boolean } } }).__almaUi.hud.quadro(),
        );
      }
      await page.waitForSelector('[data-alma-jogar="c3"]');
      await page.waitForTimeout(500);
      linha.quadro = pct(await cobertura(page, `${ux}-${tam}-quadro`));
      await tocar(page, '[data-alma-jogar="c3"]');
      // o desenho já desceu e virou selinho (UX1), a trilha acesa
      await page.waitForTimeout(7000);
      linha.missao = pct(await cobertura(page, `${ux}-${tam}-missao`));
      if (ux) linha.missaoMundo = pct(await noMundo(page));
      if (ux) {
        // o momento mais cheio: o alvo fora da tela (a bolinha de lado) e, no UX1, a peça aberta
        if (ux === 1) await tocar(page, '[data-alma-carteira]');
        await page.waitForTimeout(1300);
        await page.evaluate(() => {
          const e = window.__brumaluz!;
          const c = e.camera!.posicao();
          const v = e.camera!.pivo();
          e.apontar!(Math.atan2(v[0] - c[0], v[2] - c[2]) + Math.PI, 0.38);
        });
        await page.waitForTimeout(400);
        linha.pico = pct(await cobertura(page, `${ux}-${tam}-pico`));
        linha.picoMundo = pct(await noMundo(page));
      }
      console.log(`guia-ux: cobertura ${JSON.stringify(linha)}`);
      linhas.push(linha);
      await ctx.close();
    }
  writeFileSync(`${PASTA}/cobertura.json`, JSON.stringify(linhas, null, 1));
});
