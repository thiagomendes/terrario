import { test, type Browser, type Page } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { criarMundo, TAMANHOS, type Tamanho } from './guia-palco';

/**
 * Fotos do esboço da 027, parte 2 (T25, a folha para o dono): a Casa da Vovó Zuleica, a Loja de
 * Fantasias e o Castelinho do Vampirinho por fora e por dentro, de dia e de noite, com as versões
 * de cada um (a recomendada primeiro), no mundo de verdade com `?esboco=027b`. Só na placa:
 *
 *   E2E_ENV="-e FOTOS_027B=empe,pc" scripts/e2e-gpu.sh e2e/esboco-027b.spec.ts --workers 1 --trace off
 *
 * `FOTOS_027B` escolhe as telas (`empe`, `pc`) e os lugares (`vovo`, `loja`, `castelo`; sem
 * nenhum, os três); `prancha` junta as fotos. As fotos vão para capturas-027/parte2/t25/.
 */
declare const process: { env: Record<string, string | undefined> };
const QUAL = (process.env.FOTOS_027B ?? '').split(',').filter(Boolean);
test.skip(!QUAL.length, 'fotos do esboço 027b só com FOTOS_027B');
test.describe.configure({ mode: 'parallel' });

type V3 = [number, number, number];
type Lugar = 'vovo' | 'loja' | 'castelo';
const PASTA = process.env.T25_PASTA ?? 'capturas-027/parte2/t25';
const DIA = 0.42;
const NOITE = 0.96;
const LUGARES = (['vovo', 'loja', 'castelo'] as Lugar[]).filter((l) => !QUAL.some((q) => ['vovo', 'loja', 'castelo'].includes(q)) || QUAL.includes(l));

interface Sala {
  meio: V3;
  F: [number, number];
  W: number;
  D: number;
  pe: number;
  porta: [number, number];
  fora: [number, number];
}

async function abrir(browser: Browser, tamanho: Tamanho): Promise<Page> {
  const page = await (await browser.newContext(TAMANHOS[tamanho])).newPage();
  page.on('pageerror', (e) => console.log(`erro na página: ${String(e)}`));
  page.on('console', (m) => {
    if (m.text().startsWith('esboco027b')) console.log(m.text());
  });
  await page.addInitScript(() => {
    try {
      localStorage.setItem('terrario:config', JSON.stringify({ distancia: 5, mostrarFps: false, mostrarAtalhos: false, qualidade: 'alta' }));
    } catch {
      // sem armazenamento
    }
  });
  await criarMundo(page, 'esboco-027b', 'noite-das-fantasias', {}, 1337);
  await page.goto(`/?mundo=esboco-027b&esboco=027b${tamanho === 'pc' ? '&escala=1' : ''}`);
  await page.waitForFunction(() => window.__brumaluz?.ready === true && !!window.__dentro027b, undefined, { timeout: 240_000 });
  await page.evaluate((h) => {
    document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
    const e = window.__brumaluz!;
    e.pausarDia = true;
    e.hora = h;
    e.definirClima?.('limpo');
    (window as unknown as { __almaUi?: { hud: { fechar(): void } } }).__almaUi?.hud.fechar();
    const w = window as unknown as { __camFoto: { p: V3; a: V3; fov: number } | null; __semCrianca: boolean };
    w.__camFoto = null;
    w.__semCrianca = false;
    const scene = e.cenaBabylon!();
    scene.onBeforeRenderObservable.add(() => {
      for (const m of scene.meshes)
        if (m.name.startsWith('personagem') || m.name.startsWith('braco') || m.name.startsWith('pp-')) {
          m.isVisible = !w.__semCrianca;
          // (a câmera do jogo bate na parede atrás da criança e o boneco fica meio transparente:
          // na foto, a câmera é outra)
          if (w.__camFoto) m.visibility = 1;
        }
    });
    scene.onBeforeCameraRenderObservable.add((cam) => {
      const f = w.__camFoto;
      if (!f) return;
      const c = cam as unknown as {
        fov: number;
        minZ: number;
        position: { set(x: number, y: number, z: number): void; clone(): { set(x: number, y: number, z: number): unknown } };
        setTarget(v: unknown): void;
        getViewMatrix(f: boolean): unknown;
      };
      c.fov = f.fov;
      c.minZ = 0.05;
      c.position.set(f.p[0], f.p[1], f.p[2]);
      const alvo = c.position.clone();
      alvo.set(f.a[0], f.a[1], f.a[2]);
      c.setTarget(alvo);
      c.getViewMatrix(true);
      scene.updateTransformMatrix(true);
    });
    const cena = document.getElementById('cena')!;
    for (const el of Array.from(document.body.querySelectorAll<HTMLElement>('*')))
      if (el !== cena && !el.contains(cena)) el.style.visibility = 'hidden';
  }, DIA);
  await page.addStyleTag({ content: '.toast-area, .dica-mira { display: none !important; }' });
  return page;
}

/** Leva a criança para perto do lugar e prepara a sala (os pedaços em volta precisam estar lá). */
async function preparar(page: Page, l: Lugar): Promise<Sala> {
  const ent = await page.evaluate((l) => window.__brumaluz!.baile!()!.entradas[l], l);
  await page.evaluate(([x, z]) => window.__brumaluz!.teleportar!(x + 0.5, z + 0.5), ent);
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(1500);
    const s = await page.evaluate((l) => window.__dentro027b!.preparar(l), l);
    if (s) {
      console.log(`SALA ${l} ${JSON.stringify(s)}`);
      await page.waitForTimeout(3500);
      return s as Sala;
    }
  }
  throw new Error(`a sala ${l} não apareceu`);
}

async function camera(page: Page, p: V3 | null, a: V3 = [0, 0, 0], fov = 1.0) {
  await page.evaluate(({ p, a, fov }) => {
    (window as unknown as { __camFoto: unknown }).__camFoto = p ? { p, a, fov } : null;
  }, { p, a, fov });
}
async function foto(page: Page, nome: string, sub: string, espera = 1000) {
  const pasta = `${PASTA}/${sub}`;
  mkdirSync(pasta, { recursive: true });
  await page.waitForTimeout(espera);
  await page.screenshot({ path: `${pasta}/${nome}.jpg`, type: 'jpeg', quality: 88 });
  console.log(`FOTO ${sub}/${nome}`);
}
const hora = (page: Page, h: number) =>
  page.evaluate((h) => {
    window.__brumaluz!.hora = h;
  }, h);

/** Um ponto da sala: (r, f) a partir do meio (r para a direita de quem olha o fundo), na altura y. */
function ponto(s: Sala, r: number, f: number, y: number): V3 {
  const [fx, fz] = s.F;
  const [rx, rz] = [s.F[1], -s.F[0]];
  return [s.meio[0] + rx * r + fx * f, s.meio[1] + y, s.meio[2] + rz * r + fz * f];
}

/**
 * As vistas de dentro de cada lugar: de onde e para onde (r, f, y), e onde a criança fica (r, f),
 * de frente para a câmera (a escala: o boneco de verdade na sala).
 */
const VISTAS: Record<
  Lugar,
  Array<{ nome: string; de: [number, number, number]; para: [number, number, number]; crianca: [number, number] }>
> = {
  vovo: [
    { nome: 'dentro', de: [2.4, -2.0, 1.7], para: [-1.4, 1.8, 1.1], crianca: [0.6, 0.2] },
    // (perto do sofá: o Tufinho é o ponto de carinho da cena)
    { nome: 'dentro-sofa', de: [1.7, -1.75, 1.35], para: [3.9, 0.0, 0.8], crianca: [2.7, 1.5] },
  ],
  loja: [
    { nome: 'dentro', de: [0, -5.6, 1.8], para: [0, 3.5, 1.4], crianca: [0.4, 2.2] },
    { nome: 'dentro-espelho', de: [1.6, 1.4, 1.5], para: [-0.3, 6.3, 1.6], crianca: [0, 5.4] },
  ],
  castelo: [
    { nome: 'dentro', de: [0, -5.2, 1.9], para: [0, 4.5, 1.7], crianca: [0.8, 3.6] },
    { nome: 'dentro-quadros', de: [2.5, -3.5, 1.7], para: [-5.0, 0.4, 1.9], crianca: [-3.6, -0.2] },
  ],
};
/** A criança no ponto (r, f) da sala, olhando para `alvo` (mundo). */
async function crianca(page: Page, s: Sala, r: number, f: number, alvo: V3) {
  const p = ponto(s, r, f, 0);
  await page.evaluate(
    ({ p, alvo }) => {
      const e = window.__brumaluz!;
      e.teleportar!(p[0], p[2], p[1]);
      e.apontar!(Math.atan2(alvo[0] - p[0], alvo[2] - p[2]), 0.1);
    },
    { p, alvo },
  );
}

async function lugar(page: Page, l: Lugar, sub: string, tamanho: Tamanho) {
  const s = await preparar(page, l);
  const pc = tamanho === 'pc';
  const fovDentro = pc ? 1.15 : 1.55;
  // por fora: na frente da porta, um pouco de cima
  const [fx, fz] = s.F;
  // (o castelinho olha para o bosque: na frente da porta, a câmera caía numa árvore ou num poste;
  // ele é visto de onde sai a foto do escorregador, que mostra a porta e a torre)
  const torre = l === 'castelo' ? await page.evaluate(() => window.__brumaluz!.baile!()!.pontos.torre) : null;
  const fora: V3 = torre
    ? [torre[0] - 10 * fx + 6, s.meio[1] + 9, torre[2] - 10 * fz - 4]
    : [s.fora[0] + 0.5 - fx * 10, s.meio[1] + 5, s.fora[1] + 0.5 - fz * 10];
  const portaA: V3 = [s.fora[0] + 0.5 + fx * 2, s.meio[1] + 2.5, s.fora[1] + 0.5 + fz * 2];
  for (const [h, n] of [
    [DIA, 'dia'],
    [NOITE, 'noite'],
  ] as const) {
    await hora(page, h);
    await page.evaluate((l) => window.__dentro027b!.versao(l, 0), l);
    // a criança na porta, de frente para a câmera (a escala da porta)
    await crianca(page, s, 0.8, -s.D / 2 - 1.6, fora);
    await camera(page, fora, portaA, pc ? 0.9 : 1.2);
    await foto(page, `${l}-fora-${n}`, sub, 1800);
    for (const v of VISTAS[l]) {
      await crianca(page, s, v.crianca[0], v.crianca[1], ponto(s, ...v.de));
      await camera(page, ponto(s, ...v.de), ponto(s, ...v.para), fovDentro);
      await foto(page, `${l}-${v.nome}-${n}`, sub, 1400);
    }
    if (n === 'dia') {
      // as versões (a recomendada primeiro), da primeira vista de dentro
      const v = VISTAS[l][l === 'loja' ? 1 : l === 'castelo' ? 0 : 1];
      for (const k of [0, 1, 2] as const) {
        await page.evaluate(({ l, k }) => window.__dentro027b!.versao(l, k), { l, k });
        await camera(page, ponto(s, ...v.de), ponto(s, ...v.para), fovDentro);
        await foto(page, `${l}-versao-${'abc'[k]}`, sub, 1600);
      }
      await page.evaluate((l) => window.__dentro027b!.versao(l, 0), l);
    }
  }
  if (l === 'castelo') {
    // a torre: o escorregador em espiral por fora e a escada em caracol por dentro (de dia)
    await hora(page, DIA);
    const t = await page.evaluate(() => window.__brumaluz!.baile!()!.pontos.torre);
    await camera(page, [t[0] - 10 * s.F[0] + 6, s.meio[1] + 9, t[2] - 10 * s.F[1] - 4], [t[0], s.meio[1] + 5, t[2]], pc ? 1.0 : 1.3);
    await foto(page, 'castelo-torre-escorregador', sub, 1800);
    // (a escada em caracol: a amostra no gramado do lado da torre; por dentro da torre, de 3 × 3,
    // ela não se vê, e no esboço o vão da sala não abre: as paredes da parte 1 são protegidas)
    const [ax, az] = [t[0] - s.F[0] * 6 + 5, t[2] - s.F[1] * 6];
    await crianca(page, s, 0, 0, [0, 0, 0]);
    await page.evaluate(([x, z, y]) => window.__brumaluz!.teleportar!(x + 1.6, z + 1.6, y), [ax, az, s.meio[1]]);
    // (do mesmo lugar da foto do escorregador, que tem a vista limpa, de lente fechada na escada)
    await camera(page, [t[0] - 10 * s.F[0] + 6, s.meio[1] + 9, t[2] - 10 * s.F[1] - 4], [ax, s.meio[1] + 2.0, az], pc ? 0.42 : 0.62);
    await foto(page, 'castelo-torre-escada', sub, 1500);
  }
  // o custo do que o esboço desenha e as chamadas com a vista de dentro (parada)
  await camera(page, ponto(s, ...VISTAS[l][0].de), ponto(s, ...VISTAS[l][0].para), fovDentro);
  await page.waitForTimeout(1200);
  const custo = await page.evaluate(async () => {
    const e = window.__brumaluz!;
    const d0 = e.desenho?.();
    let n = 0;
    await new Promise<void>((ok) => {
      const t0 = performance.now();
      const passo = () => {
        n++;
        if (performance.now() < t0 + 1500) requestAnimationFrame(passo);
        else ok();
      };
      requestAnimationFrame(passo);
    });
    const d1 = e.desenho?.();
    return { chamadas: d0 && d1 ? Math.round((d1.chamadas - d0.chamadas) / n) : -1, esboco: window.__dentro027b!.custo() };
  });
  writeFileSync(`${PASTA}/${sub}/custo-${l}.json`, JSON.stringify({ sala: s, ...custo }, null, 1));
  console.log(`CUSTO ${l} ${JSON.stringify(custo)}`);
}

for (const tamanho of ['empe', 'pc'] as const)
  test(`${tamanho}: as casas por dentro`, async ({ browser }) => {
    test.skip(!QUAL.includes(tamanho), `só com FOTOS_027B=${tamanho}`);
    test.setTimeout(1_800_000);
    const page = await abrir(browser, tamanho);
    const sub = tamanho === 'pc' ? 'computador' : tamanho;
    for (const l of LUGARES) await lugar(page, l, sub, tamanho);
    await page.context().close();
  });

test('prancha: junta as fotos', async ({ browser }) => {
  test.skip(!QUAL.includes('prancha'), 'só com FOTOS_027B=prancha');
  const img = (n: string, s = 'empe') => (existsSync(`${PASTA}/${s}/${n}.jpg`) ? `data:image/jpeg;base64,${readFileSync(`${PASTA}/${s}/${n}.jpg`, 'base64')}` : '');
  const q = (src: string, legenda: string) => (src ? `<figure><img src="${src}"><figcaption>${legenda}</figcaption></figure>` : '');
  const linha = (xs: string[]) => `<div class="linha">${xs.join('')}</div>`;
  const bloco = (l: Lugar, titulo: string, versoes: [string, string, string]) => `
    <h2>${titulo}</h2>
    ${linha([q(img(`${l}-fora-dia`, 'computador'), 'por fora, de dia'), q(img(`${l}-fora-noite`, 'computador'), 'por fora, de noite')])}
    ${linha([q(img(`${l}-dentro-dia`, 'computador'), 'por dentro, de dia'), q(img(`${l}-dentro-noite`, 'computador'), 'por dentro, de noite')])}
    ${linha([q(img(`${l}-dentro-dia`), 'celular em pé, de dia'), q(img(`${l}-dentro-noite`), 'de noite'), q(img(`${l}-${VISTAS[l][1].nome}-dia`), 'outra vista'), q(img(`${l}-${VISTAS[l][1].nome}-noite`), 'de noite')])}
    <h3>As versões (a recomendada primeiro)</h3>
    ${linha([q(img(`${l}-versao-a`, 'computador'), `a (recomendo): ${versoes[0]}`), q(img(`${l}-versao-b`, 'computador'), `b: ${versoes[1]}`), q(img(`${l}-versao-c`, 'computador'), `c: ${versoes[2]}`)])}`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    body { margin: 0; background: #f7f1fb; font-family: system-ui, sans-serif; color: #3a2f4a; width: 1080px; }
    h1 { margin: 22px 26px 2px; font-size: 34px; }
    h2 { margin: 20px 26px 8px; font-size: 26px; }
    h3 { margin: 10px 26px 6px; font-size: 19px; color: #6a5d7a; }
    p.sub { margin: 0 26px 8px; font-size: 18px; color: #6a5d7a; }
    .linha { display: flex; gap: 10px; padding: 0 26px; margin-bottom: 8px; }
    figure { margin: 0; flex: 1; background: #fff; border-radius: 14px; padding: 5px; box-shadow: 0 2px 8px rgba(60,40,80,.12); }
    figure img { width: 100%; border-radius: 10px; display: block; }
    figcaption { font-size: 15px; color: #6a5d7a; padding: 4px 4px 1px; }
  </style></head><body>
    <h1>Noite das Fantasias, parte 2: por dentro</h1>
    <p class="sub">A Casa da Vovó Zuleica, a Loja de Fantasias e o Castelinho do Vampirinho, no mundo de verdade (as casas da parte 1, mobiliadas). De dia e de noite; de noite, os lampiões de abóbora acesos por dentro.</p>
    ${LUGARES.includes('vovo') ? bloco('vovo', 'A Casa da Vovó Zuleica', ['papel lilás de luas, sofá roxo de estrelinhas', 'papel verde-musgo claro, sofá verde-oliva de luas', 'papel pêssego de luas roxas, sofá laranja de bolinhas']) : ''}
    ${LUGARES.includes('loja') ? bloco('loja', 'A Loja de Fantasias', ['papel creme de listras lilás, espelho em arco com a lua', 'papel lilás de listras creme, espelho oval', 'papel musgo de listras laranja, espelho retangular']) : ''}
    ${LUGARES.includes('castelo') ? bloco('castelo', 'O Castelinho do Vampirinho', ['papel roxo de losangos, canos roxos e dourados, quadros ovais', 'papel musgo, canos verde-oliva e laranja', 'papel de madeira, canos dourados e roxos, quadros retangulares']) : ''}
    ${LUGARES.includes('castelo') ? `<h3>A torre: o escorregador por fora e a escada por dentro</h3>${linha([q(img('castelo-torre-escorregador', 'computador'), 'o escorregador em espiral'), q(img('castelo-torre-escada', 'computador'), 'a escada em caracol')])}` : ''}
    <div style="height:16px"></div>
  </body></html>`;
  const p2 = await browser.newPage({ viewport: { width: 1080, height: 800 } });
  await p2.setContent(html, { waitUntil: 'load' });
  await p2.screenshot({ path: `${PASTA}/00-prancha.jpg`, type: 'jpeg', quality: 80, fullPage: true });
  console.log(`FOTO 00-prancha (${await p2.evaluate(() => document.body.scrollHeight)} px)`);
  await p2.close();
});
