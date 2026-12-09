import { expect, test, type Browser, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { criarMundo, TAMANHOS, type Tamanho } from './guia-palco';
import { fotoSemPiscar } from './sem-piscar';
import { escolherNaRoleta } from './roleta-palco';
import { ESPERA_TREM, folgaNoTunel, TUNEL_TREM, VOLTA_TREM } from '../src/jogo/tremBaile';
import { aplicarCorpo } from '../src/personagem/aparencia';

/**
 * Spec 027, parte 3 (T34): o Trem das Risadas no jogo de verdade (Noite das Fantasias, semente
 * 1337).
 *
 * - **A conferência** (sempre; em pé, deitado e no computador): na plataforma da estação, um toque
 *   de verdade no vagão (o dedo na tela, o clique no computador) senta; o trem sai sozinho e anda
 *   com ela; a câmera a bordo passa pelo túnel sem sair dele (nunca do lado de fora da parede ou do
 *   arco); e o "Sair do brinquedo" no meio do túnel desce na estação, do lado de fora da cerca.
 *   Mede o tempo do toque até sentar e até o trem andar.
 * - **As fotos** (só com `FOTOS_TREM`, com `E2E_MODO_TESTE=0`): a estação com o trem, o túnel
 *   com os fantasminhas e a criança a bordo, de dia e de noite, em `capturas-027/parte3/t34/<tela>`:
 *
 *   E2E_MODO_TESTE=0 E2E_ENV="-e FOTOS_TREM=empe,deitado,pc" scripts/e2e-gpu.sh e2e/trem-027.spec.ts --workers 1 --trace off
 *
 * - **Os vídeos** (só com `VIDEO_TREM=1`): o trem dando a volta, visto de cima (computador), e a
 *   bordo (em pé e deitado), em `capturas-027/parte3/t34/video-bruto` (o mp4 sai pelo ffmpeg).
 * - **As contagens** (só com `CONTAGEM_TREM`): as chamadas de desenho e os triângulos olhando o
 *   laço do gramado, com o trem passando; o mesmo lugar e o mesmo rumo rodam na `main` (sem trem)
 *   para comparar (o lugar vai em `CONTAGEM_TREM=x,y,z,yaw`).
 */
declare const process: { env: Record<string, string | undefined> };
const FOTOS = (process.env.FOTOS_TREM ?? '').split(',').filter(Boolean) as Tamanho[];
const PASTA = process.env.TREM_PASTA ?? 'capturas-027/parte3/t34';
const DIA = 0.42;
const NOITE = 0.96;
/**
 * A coisa mais perto da lente da câmera a bordo, pelos raios de uma grade na tela (blocos): mais
 * perto, ela sai enorme e borrada no canto (portão visual da parte 3).
 */
const PERTO_DA_LENTE = 0.45;
type V3 = [number, number, number];
interface Trem {
  trilho: { cx: number; cz: number; y: number; meio: number; raio: number };
  saida: V3;
  estacao: { x0: number; x1: number; z0: number; z1: number; y: number };
  tunel: { x0: number; x1: number };
  portal: { x: number; z: number; vao: number };
}
interface Carro {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

/**
 * Abre o mundo. `nitido`: no computador, na resolução cheia (as fotos e os vídeos); a conferência
 * fica na resolução do jogo (desenhando por software, a cheia dá poucos quadros por segundo).
 */
async function abrir(browser: Browser, tamanho: Tamanho, id: string, video?: string, nitido = false): Promise<Page> {
  const ctx = await browser.newContext({
    ...TAMANHOS[tamanho],
    ...(video ? { recordVideo: { dir: video, size: TAMANHOS[tamanho].viewport } } : {}),
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`erro na página: ${String(e)}`));
  await page.addInitScript(() => {
    try {
      localStorage.setItem('terrario:config', JSON.stringify({ distancia: 4, mostrarFps: false, mostrarAtalhos: false, qualidade: 'alta' }));
    } catch {
      // sem armazenamento
    }
    // a hora do primeiro toque na tela (antes de o jogo ver: o tempo do toque até sentar)
    const w = window as unknown as { __toqueEm: number | null };
    w.__toqueEm = null;
    window.addEventListener('pointerdown', () => (w.__toqueEm ??= performance.now()), { capture: true });
  });
  await criarMundo(page, id, 'noite-das-fantasias', {}, 1337);
  await page.goto(`/?mundo=${id}${tamanho === 'pc' && nitido ? '&escala=1' : ''}`);
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 240_000 });
  await page.evaluate((h) => {
    document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
    const e = window.__brumaluz!;
    e.pausarDia = true;
    e.hora = h;
    e.definirClima?.('limpo');
    (window as unknown as { __almaUi?: { hud: { fechar(): void } } }).__almaUi?.hud.fechar();
    // a câmera das fotos e do vídeo de cima: solta, num lugar e olhando um ponto
    const w = window as unknown as { __camTrem: { p: number[]; a: number[]; fov: number } | null; __encaixar: boolean };
    w.__camTrem = null;
    w.__encaixar = false;
    const scene = e.cenaBabylon!();
    // a câmera do jogo nas fotos a bordo: num aparelho ela acompanha o trem; desenhando por
    // software, um quadro a cada poucos segundos, ela fica para trás (até 1,5 bloco, o atraso
    // máximo), e no túnel caía fora do vão, longe da criança. Com `__encaixar`, a cada quadro ela vai
    // direto para a criança (o olhar continua o do jogo)
    (scene.getEngine() as unknown as { onEndFrameObservable: { add(f: () => void): void } }).onEndFrameObservable.add(() => {
      if (w.__encaixar) e.encaixarCamera?.();
    });
    scene.onBeforeCameraRenderObservable.add((cam) => {
      const f = w.__camTrem;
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
    // a foto no quadro certo: com `__congelar` armado, o primeiro quadro desenhado com a criança (ou
    // a locomotiva) no trecho é copiado para uma tela por cima da do jogo (os botões continuam por
    // cima dela) até `__retomar()`. Desenhando por software com sombra e brilho, um quadro leva
    // segundos, e a foto tirada depois do gatilho já pegava o trem longe dali. O jogo segue andando
    // por baixo: parar o laço de desenho parava também a posição mandada ao núcleo, e ele descia a
    // criança do trem (longe da cadeira)
    const g = window as unknown as {
      __congelar: { x0: number; x1: number; z: number; dz: number; loco: boolean } | null;
      __congelado: number | null;
      __retomar: (() => void) | null;
    };
    g.__congelar = null;
    g.__congelado = null;
    g.__retomar = null;
    const motor = scene.getEngine() as unknown as {
      getRenderingCanvas(): HTMLCanvasElement;
      onEndFrameObservable: { add(f: () => void): void };
    };
    motor.onEndFrameObservable.add(() => {
      const c = g.__congelar;
      if (!c) return;
      // (o trem escondido, com algum pedaço do chão do laço sem malha, fica parado onde estava)
      if (c.loco && !e.baileTrem?.()?.visivel) {
        (window as unknown as { __escondido: number }).__escondido = ((window as unknown as { __escondido?: number }).__escondido ?? 0) + 1;
        return;
      }
      const k = c.loco ? e.baileTrem?.()?.carros[0] : null;
      const p = c.loco ? (k ? [k.x, k.y, k.z] : null) : e.jogadorPes!();
      if (!p || !(p[0] > c.x0 && p[0] < c.x1 && Math.abs(p[2] - c.z) < c.dz)) return;
      g.__congelar = null;
      g.__congelado = p[0];
      // (no mesmo quadro, antes de o navegador mostrar: o desenho ainda está no canvas)
      const cv = motor.getRenderingCanvas();
      const copia = document.createElement('canvas');
      copia.width = cv.width;
      copia.height = cv.height;
      copia.getContext('2d')!.drawImage(cv, 0, 0);
      const r = cv.getBoundingClientRect();
      Object.assign(copia.style, {
        position: 'fixed',
        left: `${r.left}px`,
        top: `${r.top}px`,
        width: `${r.width}px`,
        height: `${r.height}px`,
        pointerEvents: 'none',
      });
      cv.after(copia);
      g.__retomar = () => {
        g.__retomar = null;
        copia.remove();
      };
    });
  }, DIA);
  await page.addStyleTag({ content: '.toast-area, .dica-mira { display: none !important; }' });
  return page;
}

const planoTrem = (page: Page) => page.evaluate(() => window.__brumaluz!.baile!()!.passeios.trem as unknown as Trem);
const tremNaTela = (page: Page) =>
  page.evaluate(() => window.__brumaluz!.baileTrem?.() ?? null) as Promise<{ visivel: boolean; carros: Carro[]; noTunel: boolean } | null>;
const pes = (page: Page) => page.evaluate(() => window.__brumaluz!.jogadorPes!() as V3);

/** A criança na plataforma, na frente do trem parado, até o laço inteiro estar desenhado. */
async function naEstacao(page: Page, trem: Trem) {
  await page.evaluate(([x, y, z]) => window.__brumaluz!.teleportar!(x, z, y), trem.saida);
  await page.waitForFunction(() => window.__brumaluz!.baileTrem?.()?.visivel === true, undefined, { timeout: 120_000 });
  await page.waitForTimeout(2000);
}

/** Toca (de verdade) no meio do vagão `c` na tela: o dedo no celular, o clique no computador. */
async function tocarNoVagao(page: Page, tamanho: Tamanho, c: number) {
  const carro = (await tremNaTela(page))!.carros[c];
  await page.evaluate((q) => window.__brumaluz!.mirarPonto!(q.x, q.y + 0.85, q.z), carro);
  // a mira chega no vagão no quadro seguinte (desenhando por software, pode levar segundos): o
  // ponto perto do meio da tela
  await page.waitForFunction(
    (q) => {
      const t = window.__brumaluz!.telaDoPonto!(q.x, q.y + 0.85, q.z);
      return !!t && Math.hypot(t.x - innerWidth / 2, t.y - innerHeight / 2) < Math.min(innerWidth, innerHeight) * 0.2;
    },
    carro,
    { timeout: 30_000, polling: 100 },
  );
  const t = await page.evaluate((q) => window.__brumaluz!.telaDoPonto!(q.x, q.y + 0.85, q.z), carro);
  expect(t).not.toBeNull();
  await page.evaluate(() => ((window as unknown as { __toqueEm: number | null }).__toqueEm = null));
  if (tamanho === 'pc') await page.mouse.click(t!.x, t!.y);
  else await page.touchscreen.tap(t!.x, t!.y);
}

/**
 * Portão visual da parte 3 (G1): a conferência de cada tela vai com uma fantasia (o chapéu de
 * bruxa, o mais alto; o vestido de baile, o mais largo; o capacete do astronauta): a câmera a bordo
 * é a mesma com qualquer roupa, e a lente e a cabeça ficam livres com ela.
 */
const FANTASIA_DA_TELA = { empe: 'bruxinha-festa', deitado: 'realeza-flores', pc: 'astronauta' } as const;

for (const tela of ['empe', 'deitado', 'pc'] as const)
  test(`o trem (${tela}): um toque no vagão senta, ele sai e anda, a câmera passa no túnel e o "Sair" no túnel desce na estação`, async ({
    browser,
  }) => {
    test.setTimeout(600_000);
    const page = await abrir(browser, tela, `trem-027-${tela}`);
    const trem = await planoTrem(page);
    const antes = await page.evaluate(() => window.__brumaluz!.personagem!.aparencia());
    const corpo = tela === 'deitado' ? aplicarCorpo(antes as never, 'feminino') : antes;
    await page.evaluate((a) => window.__brumaluz!.personagem!.definir(a as never), { ...corpo, fantasia: { id: FANTASIA_DA_TELA[tela], cor: 0 } });
    await naEstacao(page, trem);
    expect(await page.evaluate(() => window.__brumaluz!.bailePasseios!.sentado())).toBeNull();
    const parado = (await tremNaTela(page))!.carros;

    // o toque no vagão do meio: senta (com o trem na estação, o pulinho é já) e ele sai sozinho
    await tocarNoVagao(page, tela, 2);
    const tempos = await page.evaluate(async (parado) => {
      const e = window.__brumaluz!;
      const w = window as unknown as { __toqueEm: number | null };
      const quadro = () => new Promise<number>((r) => requestAnimationFrame(r));
      let sentou: number | null = null;
      let andou: number | null = null;
      const t0 = performance.now();
      while (performance.now() - t0 < 10_000 && andou === null) {
        const t = await quadro();
        if (sentou === null && e.bailePasseios!.noLugar()) sentou = t;
        const c = e.baileTrem!()!.carros[0];
        if (andou === null && Math.hypot(c.x - parado[0].x, c.z - parado[0].z) > 1e-3) andou = t;
      }
      const toque = w.__toqueEm;
      return {
        toque: toque !== null,
        sentou: toque !== null && sentou !== null ? (sentou - toque) / 1000 : null,
        andou: toque !== null && andou !== null ? (andou - toque) / 1000 : null,
      };
    }, parado);
    console.log(`TREM-027 ${tela} tempos ${JSON.stringify(tempos)}`);
    expect(tempos.toque).toBe(true);
    // (os tempos só valem no aparelho, dono, 4 dez: aqui eles vão para o registro; a conferência é
    // que senta e que o trem sai sozinho, nunca antes da espera)
    // (o trem sai `ESPERA_TREM` depois de a primeira criança sentar, D4: "~3 s"; a medida da spec,
    // "do toque até o trem andar, até 3 s", é essa espera mais a viagem do toque até o núcleo)
    expect(tempos.sentou).not.toBeNull();
    expect(tempos.andou).not.toBeNull();
    expect(tempos.andou!).toBeGreaterThan(ESPERA_TREM - 0.5);
    const sentado = await page.evaluate(() => window.__brumaluz!.bailePasseios!.sentado());
    // (o lugar é o núcleo que escolhe: o vagão que já tem gente, ou o primeiro)
    expect(sentado).toMatchObject({ b: 'trem' });
    // T37: a hora do apito chegou uma vez, na partida (o som é o do pacote, medido na régua em
    // `noite-fantasias-som`)
    await expect.poll(() => page.evaluate(() => window.__brumaluz!.somPasseios!()!.apitos), { timeout: 5_000 }).toBe(1);

    // a bordo, pelo túnel: a câmera fica dentro do vão (nunca do lado de fora da parede de tábuas
    // ou do arco), e a criança segue no lugar dela
    const t0 = trem.tunel.x0;
    const t1 = trem.tunel.x1;
    // (cada quadro da volta inteira, a bordo: a câmera que cai no corte do túnel tem que estar no
    // vão; os quadros com a criança no túnel contam à parte)
    const volta = await page.evaluate(
      async ({ t0, t1, cz, raio }) => {
        const e = window.__brumaluz!;
        const quadro = () => new Promise<number>((r) => requestAnimationFrame(r));
        const amostras: { cam: number[]; pes: number[]; noTunel: boolean; lente: number; tapa: string | null; perto: string; op: number }[] = [];
        // (portão visual da parte 3: a coluna da estação cortava a criança e havia blocos borrados
        // no canto. Em cada quadro, os raios do meio da tela e de uma grade nela: a coisa mais
        // perto da lente, e o que estiver entre a lente e a cabeça dela)
        type Malha = { name: string; isEnabled(): boolean; isVisible: boolean; visibility: number; material?: { alpha?: number } | null };
        type Raio = { origin: { x: number; y: number; z: number }; direction: { x: number; y: number; z: number; normalize(): void }; length: number };
        const scene = e.cenaBabylon!() as unknown as {
          activeCamera: { getForwardRay(n: number): Raio };
          createPickingRay(x: number, y: number, m: null, c: unknown): Raio;
          pickWithRay(
            r: Raio,
            f: (m: Malha) => boolean,
          ): { hit: boolean; distance: number; pickedMesh: Malha | null; pickedPoint: { x: number; y: number; z: number } | null } | null;
          getEngine(): { getRenderWidth(): number; getRenderHeight(): number; getHardwareScalingLevel(): number };
        };
        const conta = (m: Malha) =>
          m.isEnabled() && m.isVisible && m.visibility > 0.5 && !m.name.startsWith('personagem') && (m.material?.alpha ?? 1) > 0.99;
        const ini = performance.now();
        while (performance.now() - ini < 40_000 && e.bailePasseios!.noLugar()) {
          await quadro();
          const p = e.jogadorPes!();
          const noTunel = p[0] > t0 && p[0] < t1 && Math.abs(p[2] - (cz + raio)) < 1;
          const s = (e as unknown as { salaBaile?: () => { camOlho: number[] } }).salaBaile?.();
          if (!s) continue;
          const cam = scene.activeCamera;
          // (o `createPickingRay` divide pela escala do desenho: a grade vai na escala da página)
          const k = scene.getEngine().getHardwareScalingLevel();
          const W = scene.getEngine().getRenderWidth() * k;
          const H = scene.getEngine().getRenderHeight() * k;
          let lente = Infinity;
          let perto = '';
          for (let i = 0; i < 5; i++)
            for (let j = 0; j < 5; j++) {
              const r = scene.createPickingRay(W * (0.1 + 0.2 * i), H * (0.1 + 0.2 * j), null, cam);
              const h = scene.pickWithRay(r, conta);
              if (h?.hit && h.distance < lente) {
                const q = h.pickedPoint;
                const onde = q ? ` em ${q.x.toFixed(2)}, ${q.y.toFixed(2)}, ${q.z.toFixed(2)}` : '';
                [lente, perto] = [h.distance, `${h.pickedMesh?.name ?? ''} (na grade ${i},${j}${onde})`];
              }
            }
          // as linhas da lente até a cabeça dela (o meio, dos lados e em cima e embaixo): tapa quando
          // duas ou mais batem antes (uma haste fina na frente pega uma só)
          const o = s.camOlho;
          const tapas: string[] = [];
          for (const [ox, oy] of [
            [0, 0],
            [0.18, 0],
            [-0.18, 0],
            [0, 0.18],
            [0, -0.18],
          ]) {
            const cab = [p[0], p[1] + 1.3 + oy, p[2]];
            const d0 = Math.hypot(cab[0] - o[0], cab[2] - o[2]) || 1;
            cab[0] += (-(cab[2] - o[2]) / d0) * ox;
            cab[2] += ((cab[0] - o[0]) / d0) * ox;
            const r = cam.getForwardRay(1);
            r.origin.x = o[0];
            r.origin.y = o[1];
            r.origin.z = o[2];
            const d = Math.hypot(cab[0] - o[0], cab[1] - o[1], cab[2] - o[2]);
            r.direction.x = (cab[0] - o[0]) / d;
            r.direction.y = (cab[1] - o[1]) / d;
            r.direction.z = (cab[2] - o[2]) / d;
            r.length = d;
            const h = scene.pickWithRay(r, conta);
            if (h?.hit && h.distance < d - 0.45) tapas.push(`${h.pickedMesh?.name} a ${h.distance.toFixed(2)} de ${d.toFixed(2)}`);
          }
          const tapa = tapas.length >= 2 ? tapas.join('; ') : null;
          // (G2: o boneco dela como a tela o desenha; meio transparente, um véu na lente)
          amostras.push({ cam: o, pes: [...p], noTunel, lente, tapa, perto, op: e.camera!.opacidadeBoneco() });
        }
        return { amostras, fps: amostras.length / ((performance.now() - ini) / 1000) };
      },
      { t0, t1, cz: trem.trilho.cz, raio: trem.trilho.raio },
    );
    const tz = trem.trilho.cz + trem.trilho.raio;
    const ty = trem.trilho.y;
    // A regra, em cada quadro da volta: a linha da câmera até a cabeça da criança nunca atravessa
    // a casca do túnel (as paredes de tábuas, o arco e a moldura das bocas). Entre as bocas, cada
    // ponto dela fica no vão; de fora, a câmera olha pela boca (e nunca fica dentro da casca).
    const BOCA = 0.2;
    let piorFolga = Infinity;
    let noCorte = 0;
    const ruins: { cam: number[]; pes: number[]; folga: number }[] = [];
    const naCasca = (x: number, y: number, z: number) => {
      if (x < t0 - BOCA || x > t1 + BOCA) return null;
      const dz = z - tz;
      const dy = y - ty;
      if (Math.abs(dz) > TUNEL_TREM.raio + 0.3 || dy > TUNEL_TREM.parede + TUNEL_TREM.raio + 0.3) return null;
      return folgaNoTunel(dz, dy);
    };
    for (const { cam, pes } of volta.amostras) {
      const cabeca = [pes[0], pes[1] + 1.3, pes[2]];
      let pior: number | null = null;
      for (let k = 0; k <= 50; k++) {
        const f = k / 50;
        const q = naCasca(cam[0] + (cabeca[0] - cam[0]) * f, cam[1] + (cabeca[1] - cam[1]) * f, cam[2] + (cabeca[2] - cam[2]) * f);
        if (q !== null) pior = pior === null ? q : Math.min(pior, q);
      }
      if (pior === null) continue;
      noCorte++;
      piorFolga = Math.min(piorFolga, pior);
      if (!(pior > 0)) ruins.push({ cam, pes, folga: pior });
    }
    const comElaNoTunel = volta.amostras.filter((a) => a.noTunel).length;
    console.log(
      `TREM-027 ${tela} túnel ${JSON.stringify({ quadros: volta.amostras.length, fps: volta.fps, comElaNoTunel, noCorte, piorFolga, ruins: ruins.length, exemplos: ruins.slice(0, 5) })}`,
    );
    // (a volta inteira desenhada, e quadros com ela e a câmera no túnel)
    expect(volta.amostras.length).toBeGreaterThan(20);
    expect(comElaNoTunel).toBeGreaterThan(0);
    expect(noCorte).toBeGreaterThan(0);
    expect(ruins).toEqual([]);
    expect(piorFolga).toBeLessThan(TUNEL_TREM.raio + 1);
    // (portão visual da parte 3) nada tapa a cabeça dela, e nada fica encostado na lente
    const tapados = volta.amostras.filter((a) => a.tapa).map((a) => a.tapa);
    const naLente = volta.amostras
      .filter((a) => a.lente < PERTO_DA_LENTE)
      .map((a) => `${a.perto} a ${a.lente.toFixed(2)} (a lente em ${a.cam.map((v) => v.toFixed(2)).join(', ')}, ela em ${a.pes.map((v) => v.toFixed(2)).join(', ')})`);
    console.log(
      `TREM-027 ${tela} lente ${JSON.stringify({ menor: Math.min(...volta.amostras.map((a) => a.lente)).toFixed(2), tapados: tapados.length, naLente: naLente.length, exemplos: [...tapados.slice(0, 4), ...naLente.slice(0, 4)] })}`,
    );
    // (suaves: o teste cai do mesmo jeito, e a opacidade de baixo também se mede)
    expect.soft(tapados).toEqual([]);
    expect.soft(naLente).toEqual([]);
    // (portão visual da parte 3, G2) a bordo, nem no túnel, ela nunca fica meio transparente
    const transparente = volta.amostras.filter((a) => a.op < 1);
    console.log(
      `TREM-027 ${tela} opacidade ${JSON.stringify({ menor: Math.min(...volta.amostras.map((a) => a.op)), quadros: transparente.length, noTunel: transparente.filter((a) => a.noTunel).length })}`,
    );
    expect(
      transparente.map((a) => `${a.op} em ${a.pes.map((v) => v.toFixed(1)).join(', ')}, a lente em ${a.cam.map((v) => v.toFixed(2)).join(', ')}`),
    ).toEqual([]);

    // o "Sair do brinquedo" no meio do túnel, na volta seguinte: desce na estação, fora da cerca
    await page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 40_000 });
    await page.waitForTimeout(1500);
    await tocarNoVagao(page, tela, 1);
    await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 10_000 });
    await page.waitForFunction(
      ({ t0, t1, tz }) => {
        const p = window.__brumaluz!.jogadorPes!();
        return p[0] > t0 + 1 && p[0] < t1 - 1 && Math.abs(p[2] - tz) < 1;
      },
      { t0, t1, tz },
      { timeout: 40_000, polling: 50 },
    );
    if (tela === 'empe') await escolherNaRoleta(page, 'sair-brinquedo');
    else await page.evaluate(() => window.__brumaluz!.sairDoBrinquedo!());
    await page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 10_000 });
    await page.waitForTimeout(2000);
    const fora = await pes(page);
    expect(Math.hypot(fora[0] - trem.saida[0], fora[2] - trem.saida[2])).toBeLessThan(3);
    expect(Math.abs(fora[1] - trem.saida[1])).toBeLessThan(0.5);
    await page.context().close();
  });

/**
 * A tela parada não tira a criança do trem (o desenho travou, o celular engasgou: a posição para
 * de ir ao núcleo). Sentada, o lugar é do núcleo: parada 10 s, ela segue no lugar quando a tela
 * volta; parada até passar o fim da volta, ela está na estação. (A aba em segundo plano pausa o
 * mundo da criança; na nuvem, o mundo segue, e é o mesmo caso: os testes do núcleo,
 * `passeiosBaile.test.ts`, cobrem a nuvem.)
 */
test('o trem (em pé): a tela parada 10 s não tira a criança do trem; parada até o fim da volta, ela desce na estação', async ({
  browser,
}) => {
  test.setTimeout(600_000);
  const page = await abrir(browser, 'empe', 'trem-027-parada');
  const trem = await planoTrem(page);
  await naEstacao(page, trem);
  await tocarNoVagao(page, 'empe', 2);
  await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 30_000 });
  const tNucleo = () =>
    page.evaluate(() => {
      const e = window.__brumaluz!;
      return { t: e.baileReplica!()!.tempo(performance.now() / 1000)!, tr: e.baileEstado!()!.pa!.tr! };
    });
  // (o trem saiu)
  await page.waitForFunction(
    () => {
      const e = window.__brumaluz!;
      const tr = e.baileEstado?.()?.pa?.tr;
      const t = e.baileReplica?.()?.tempo(performance.now() / 1000);
      return tr !== undefined && t != null && t > tr + 0.5;
    },
    undefined,
    { timeout: 30_000, polling: 100 },
  );
  const sentado = await page.evaluate(() => window.__brumaluz!.bailePasseios!.sentado());
  /** Para o laço de desenho (e com ele a posição mandada ao núcleo) por `ms` e volta. */
  const parar = (ms: number) =>
    page.evaluate(async (ms) => {
      const m = window.__brumaluz!.cenaBabylon!().getEngine() as unknown as {
        _activeRenderLoops: (() => void)[];
        stopRenderLoop(): void;
        runRenderLoop(f: () => void): void;
      };
      const lacos = [...m._activeRenderLoops];
      m.stopRenderLoop();
      await new Promise((r) => setTimeout(r, ms));
      for (const f of lacos) m.runRenderLoop(f);
    }, ms);

  // parada 10 s no meio da volta: segue no mesmo lugar, e o trem segue com ela
  const antes = await tNucleo();
  await parar(10_000);
  const depois = await tNucleo();
  console.log(`TREM-027 parada ${JSON.stringify({ antes, depois })}`);
  expect(depois.t - antes.t).toBeGreaterThan(9);
  await page.waitForTimeout(2000);
  expect(await page.evaluate(() => window.__brumaluz!.bailePasseios!.noLugar())).toBe(true);
  expect(await page.evaluate(() => window.__brumaluz!.bailePasseios!.sentado())).toEqual(sentado);

  // parada até depois do fim da volta: quando a tela volta, ela está na estação
  const agora = await tNucleo();
  await parar((agora.tr + VOLTA_TREM - agora.t + 2) * 1000);
  await page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 20_000 });
  await page.waitForTimeout(2000);
  const fora = await pes(page);
  expect(Math.hypot(fora[0] - trem.saida[0], fora[2] - trem.saida[2])).toBeLessThan(3);
  expect(Math.abs(fora[1] - trem.saida[1])).toBeLessThan(0.5);
  expect(await page.evaluate(() => window.__brumaluz!.bailePasseios!.sentado())).toBeNull();
  await page.context().close();
});

// ------------------------------------------------------------------------------ as fotos
for (const tela of FOTOS)
  test(`fotos do trem (${tela})`, async ({ browser }) => {
    test.setTimeout(900_000);
    const page = await abrir(browser, tela, `trem-027-fotos-${tela}`, undefined, true);
    const pasta = `${PASTA}/${tela === 'pc' ? 'computador' : tela}`;
    mkdirSync(pasta, { recursive: true });
    const foto = async (nome: string, espera = 1500) => {
      await page.waitForTimeout(espera);
      await fotoSemPiscar(page, `${pasta}/${nome}.jpg`);
      console.log(`FOTO ${pasta}/${nome}`);
    };
    const camera = (p: V3 | null, a: V3 = [0, 0, 0], fov = 0.9) =>
      page.evaluate(({ p, a, fov }) => ((window as unknown as { __camTrem: unknown }).__camTrem = p ? { p, a, fov } : null), { p, a, fov });
    const trem = await planoTrem(page);
    const { cx, cz, y, meio, raio } = trem.trilho;
    const tz = cz + raio;
    // (em pé, a tela estreita: a câmera mais longe)
    const longe = tela === 'empe' ? 1.45 : 1;
    await naEstacao(page, trem);
    for (const [h, nome] of [
      [DIA, 'dia'],
      [NOITE, 'noite'],
    ] as const) {
      await page.evaluate((h) => (window.__brumaluz!.hora = h), h);
      // a estação: o arco com a abóbora, a plataforma e o trem parado, de quem chega da praça
      await camera([trem.portal.x - 3.5 * longe, y + 3.2, trem.portal.z - 6.5 * longe], [trem.portal.x + 1, y + 1.2, trem.portal.z + 3.5]);
      await foto(`estacao-${nome}`, 2500);
      // o túnel claro com os fantasminhas na janelinha de dentro e na boca, do miolo do laço (do
      // lado de fora ficam as árvores da beira, coladas nele). Em pé, a tela estreita vê só umas
      // tábuas do miolo: de cima da plataforma, por cima do trem, o túnel inteiro
      if (tela === 'empe') await camera([cx - 0.6, y + 5.5, cz - raio - 2.5], [cx - 0.6, y + 1.2, tz], 1.15);
      else await camera([cx - 1.2, y + 2.3, tz - 4 - 1.6 * longe], [cx - 0.6, y + 1.5, tz]);
      await foto(`tunel-${nome}`);
      // o laço inteiro de cima: o trilho, a cerquinha, o túnel e a estação
      // (portão visual da parte 3, M8: mirando o meio do laço, a estação e o trem ficavam na beira
      // de baixo, a criança atrás do botão de correr em pé, embaixo da barra deitado, e o túnel
      // embaixo da bússola. Agora a câmera mira o meio entre ela e o túnel, e sobe até ela, cada
      // vagão e as duas bocas do túnel caberem na tela, fora dos controles, da barra, da bússola e
      // do mapinha)
      const medir = () =>
        page.evaluate(
          ({ tunel }) => {
            const e = window.__brumaluz!;
            const caixas = [
              ...document.querySelectorAll<HTMLElement>('[data-toque] .joystick, [data-toque] .botoes > *, .barra, .bussola, .minimapa'),
            ]
              .filter((el) => !el.closest('[hidden]'))
              .map((el) => el.getBoundingClientRect())
              .filter((r) => r.width > 0 && r.height > 0);
            const carros = (e.baileTrem?.()?.carros ?? []) as { x: number; y: number; z: number }[];
            const pes = e.jogadorPes!() as [number, number, number];
            const pontos: [string, number, number, number][] = [
              // (ela inteira, dos pés à cabeça)
              ['ela', pes[0], pes[1] + 0.8, pes[2]],
              ['os pés dela', pes[0], pes[1] + 0.05, pes[2]],
              ['a cabeça dela', pes[0], pes[1] + 1.7, pes[2]],
              // (as duas pontas de cada vagão: parado na estação, o trem vai ao longo de x)
              ...carros.flatMap((c, i) =>
                [-1.6, 1.6].map((d) => [`vagão ${i} (ponta ${d > 0 ? 'da frente' : 'de trás'})`, c.x + d, c.y + 0.6, c.z] as [string, number, number, number]),
              ),
              ...tunel,
            ];
            const ruins: string[] = [];
            const onde: string[] = [];
            for (const [n, x, y, z] of pontos) {
              const t = e.telaDoPonto?.(x, y, z);
              onde.push(`${n} (${x.toFixed(1)}, ${z.toFixed(1)}) em ${t ? `${Math.round(t.x)},${Math.round(t.y)}` : 'nada'}`);
              if (!t || t.x < innerWidth * 0.04 || t.x > innerWidth * 0.96 || t.y < innerHeight * 0.04 || t.y > innerHeight * 0.96) ruins.push(`${n} fora`);
              else {
                // (acabamento de 9 dez: ela com folga de 30 px dos controles; com 6, deitado, os pés
                // dela ficavam rente à barra e ela parecia atrás dela)
                const f = /dela$|^ela$/.test(n) ? 30 : 6;
                if (caixas.some((c) => t.x > c.left - f && t.x < c.right + f && t.y > c.top - f && t.y < c.bottom + f))
                  ruins.push(`${n} embaixo dos controles em ${Math.round(t.x)},${Math.round(t.y)}`);
              }
            }
            return { ruins, onde, carros: carros.length, pontos: pontos.map(([, x, , z]) => [x, z]) };
          },
          {
            tunel: [trem.tunel.x0, trem.tunel.x1].map(
              (x, i) => [`boca ${i} do túnel`, x, y + TUNEL_TREM.parede + TUNEL_TREM.raio, tz] as [string, number, number, number],
            ),
          },
        );
      let tapados = await medir();
      const xs = tapados.pontos.map((q) => q[0]);
      const alvo: V3 = [(Math.min(...xs) + Math.max(...xs)) / 2, y, (tapados.pontos[0][1] + tz) / 2];
      for (let s = tela === 'empe' ? 1.3 : 1, i = 0; i < 12; s *= 1.08, i++) {
        // (acabamento de 9 dez: de muito alto, de noite, o ar entre a câmera e o chão clareava o
        // laço inteiro, e sem o céu roxo ele parecia de dia. Mais baixo e mais de longe, olhando
        // mais deitado: menos ar no caminho e o céu da noite aparece em cima)
        await camera([alvo[0], y + 9 * s, alvo[2] - 15 * s], [alvo[0], y, alvo[2] + 2 * s]);
        await page.waitForTimeout(400);
        tapados = await medir();
        if (!tapados.ruins.length) break;
      }
      await page.waitForTimeout(1100);
      console.log(`LACO ${tela} ${nome}: ${tapados.carros} vagões; ${JSON.stringify(tapados.ruins)}; ${tapados.onde.join('; ')}`);
      await foto(`laco-${nome}`, 0);
      expect(tapados.carros).toBeGreaterThan(0);
      expect(tapados.ruins, 'no laço, ela e o trem à vista, fora dos controles').toEqual([]);
      await camera(null);
    }
    // em movimento: o quadro desenhado com ela (ou a locomotiva) no trecho fica parado na tela até
    // a foto sair (`__congelar`, em `abrir`). Um quadro leva segundos e às vezes pula o trecho
    // inteiro: então outra volta. Devolve se pegou
    const congelarNoTrecho = async (c: { x0: number; x1: number; z: number; dz: number; loco: boolean }) => {
      await page.evaluate((c) => {
        const g = window as unknown as { __congelar: unknown; __congelado: number | null };
        g.__congelado = null;
        g.__congelar = c;
      }, c);
      // (até o quadro, ou até a volta acabar: a bordo, ela desce; olhando a locomotiva de fora, o
      // trem volta à estação)
      await page.waitForFunction(
        ({ loco, volta }) => {
          if ((window as unknown as { __congelado: number | null }).__congelado !== null) return true;
          const e = window.__brumaluz!;
          if (!loco) return !e.noBrinquedo!();
          const tr = e.baileEstado?.()?.pa?.tr;
          const t = e.baileReplica?.().tempo(performance.now() / 1000);
          return tr === undefined || t == null || t > tr + volta;
        },
        { loco: c.loco, volta: VOLTA_TREM },
        { timeout: 120_000, polling: 100 },
      );
      return page.evaluate(() => {
        const g = window as unknown as { __congelar: unknown; __congelado: number | null };
        g.__congelar = null;
        return g.__congelado;
      });
    };
    const retomar = () => page.evaluate(() => (window as unknown as { __retomar: (() => void) | null }).__retomar?.());
    const sentar = async () => {
      // (o trem parado na estação: se o núcleo a desceu no meio da volta, ele ainda está andando)
      await page.waitForFunction(
        (volta) => {
          const e = window.__brumaluz!;
          const tr = e.baileEstado?.()?.pa?.tr;
          const t = e.baileReplica?.().tempo(performance.now() / 1000);
          return tr === undefined || t == null || t > tr + volta + 0.5;
        },
        VOLTA_TREM,
        { timeout: 60_000, polling: 200 },
      );
      await page.waitForTimeout(1500);
      await tocarNoVagao(page, tela, 2);
      try {
        await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 30_000 });
      } catch (e) {
        const d = await page.evaluate(() => {
          const e = window.__brumaluz!;
          return {
            pes: e.jogadorPes!(),
            toque: (window as unknown as { __toqueEm: number | null }).__toqueEm,
            agora: performance.now(),
            noBrinquedo: e.noBrinquedo!(),
            pa: e.baileEstado?.()?.pa ?? null,
            tNucleo: e.baileReplica?.().tempo(performance.now() / 1000),
            sentado: e.bailePasseios!.sentado?.() ?? null,
            eventos: e.eventosPasseios?.slice(-4),
            trem: e.baileTrem?.()?.carros?.map((c) => [c.x.toFixed(1), c.z.toFixed(1)]),
            visivel: e.baileTrem?.()?.visivel,
            congelar: (window as unknown as { __congelar: unknown }).__congelar,
            retomar: !!(window as unknown as { __retomar: unknown }).__retomar,
          };
        });
        console.log(`NAO SENTOU ${JSON.stringify(d)}`);
        throw e;
      }
    };
    const fimDaVolta = () => page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 120_000 });
    // a bordo, na reta do túnel (andando para -x): x0..x1
    const aBordo = async (nome: string, hora: number, x0: number, x1: number) => {
      for (let tentativa = 0; tentativa < 6; tentativa++) {
        await page.evaluate((h) => (window.__brumaluz!.hora = h), hora);
        await sentar();
        await page.evaluate(() => ((window as unknown as { __encaixar: boolean }).__encaixar = true));
        let valeu = true;
        if (x0 === x1) await foto(nome, 1200);
        else {
          // (a câmera olhando para a frente do trem na reta do túnel, para -x: a criança gira a
          // câmera como quiser, e a da estação ficava de lado ou para trás)
          await page.evaluate(() => window.__brumaluz!.apontar!(-Math.PI / 2, 0.12));
          const x = await congelarNoTrecho({ x0, x1, z: tz, dz: 1.5, loco: false });
          valeu = x !== null;
          console.log(`FOTO ${nome} tentativa ${tentativa} ${valeu ? `x=${x!.toFixed(2)}` : 'pulou o trecho'}`);
          if (valeu) {
            await foto(nome, 300);
            await retomar();
          }
        }
        await page.evaluate(() => ((window as unknown as { __encaixar: boolean }).__encaixar = false));
        await fimDaVolta();
        if (valeu) return;
      }
      throw new Error(`a foto ${nome} não pegou o trecho em 6 voltas`);
    };
    const { x0: b0, x1: b1 } = trem.tunel;
    await aBordo('a-bordo-sentada-dia', DIA, 0, 0);
    // (com o trem andando, só no celular: no computador, na resolução cheia, um quadro desenhado
    // por software leva mais de 10 s, a posição dela chega ao núcleo atrasada demais e ele a desce
    // do trem logo na saída; ver o relatório da T34. Na placa de vídeo, nas três telas)
    if (tela !== 'pc' || process.env.E2E_GPU) {
      await aBordo('a-bordo-chegando-no-tunel-dia', DIA, b1 + 1, b1 + 5);
      await aBordo('a-bordo-no-tunel-dia', DIA, b0 + 1, (b0 + b1) / 2 + 2);
      await aBordo('a-bordo-no-tunel-noite', NOITE, b0 + 1, (b0 + b1) / 2 + 2);
    }
    // o trem passando na curva do gramado, de noite, visto do miolo do laço (a fumacinha e as
    // luzinhas): a criança senta, o trem sai, ela desce na estação (a fumacinha só sai sem ninguém
    // a bordo desta tela) e a câmera solta espera a locomotiva na curva
    await page.evaluate((h) => (window.__brumaluz!.hora = h), NOITE);
    for (let tentativa = 0; ; tentativa++) {
      if (tentativa === 6) throw new Error('a foto passando-noite não pegou a curva em 6 voltas');
      await sentar();
      const saiu = await page
        .waitForFunction(
          () => {
            const e = window.__brumaluz!;
            const tr = e.baileEstado?.()?.pa?.tr;
            const t = e.baileReplica?.().tempo(performance.now() / 1000);
            return tr !== undefined && t != null && t > tr + 0.5;
          },
          undefined,
          { timeout: 30_000, polling: 100 },
        )
        .then(() => true)
        .catch(() => false);
      if (!saiu) continue;
      await page.evaluate(() => window.__brumaluz!.sairDoBrinquedo!());
      await page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 30_000 });
      // (a locomotiva no meio da curva, de frente para a câmera; nas pontas da curva ela fica fora
      // da tela estreita do celular em pé. Ela entra na janela vindo do lado de -z, com os vagões
      // atrás: em pé, a câmera mais aberta e mirando esse lado)
      if (tela === 'empe') await camera([cx + meio - 1.5, y + 2.2, cz - 0.5], [cx + meio + raio, y + 0.8, cz - 1.8], 1.4);
      // (3ª rodada: no computador a locomotiva saía cortada na beira da direita: a câmera mira o
      // lado de onde ela vem, como em pé)
      else await camera([cx + meio - 1.5, y + 2.2, cz - 0.5], [cx + meio + raio, y + 0.8, cz - 2.2]);
      const x = await congelarNoTrecho({ x0: cx + meio + raio * 0.8, x1: cx + meio + raio + 1, z: cz, dz: raio, loco: true });
      const escondido = await page.evaluate(() => {
        const w = window as unknown as { __escondido?: number };
        const n = w.__escondido ?? 0;
        w.__escondido = 0;
        return n;
      });
      console.log(
        `FOTO passando-noite tentativa ${tentativa} ${x !== null ? `x=${x.toFixed(2)}` : 'pulou o trecho'} (quadros com o trem escondido: ${escondido})`,
      );
      if (x !== null) {
        await foto('passando-noite', 300);
        await retomar();
      }
      await camera(null);
      await fimDaVolta();
      if (x !== null) break;
    }
    await page.context().close();
  });

// ------------------------------------------------------------------------------ os vídeos
/**
 * Os vídeos (só com `VIDEO_TREM=1`, no computador, na resolução cheia; `VIDEO_TREM=curto`: só 2 s,
 * para conferir o jeito antes da volta inteira). Desenhando por software
 * com sombra e brilho, um quadro leva segundos e o vídeo do Playwright sairia aos pulos: aqui o
 * relógio da página anda só um quadro de vídeo (1/`FPS_VIDEO` s) por quadro desenhado (o
 * `performance.now` da página e o relógio do núcleo na tela, `baileReplica().tempo`), e cada
 * quadro desenhado vira uma imagem em `video-quadros/<nome>/`; o mp4 sai pelo ffmpeg. O trem vai
 * vazio: ela senta, ele sai e ela desce (o núcleo segue no relógio de verdade e desceria quem fica
 * a bordo com a tela atrasada). A volta com a câmera do jogo, a bordo, fica para o aparelho.
 * - `volta-de-cima`: o laço inteiro de cima, de dia;
 * - `seguindo-o-vagao`: a câmera solta atrás e acima do último vagão, olhando para a frente do trem
 *   (a volta inteira, com o túnel), de noite. Não é a câmera do jogo.
 * - `fumaca-de-lado`: 4 s da locomotiva andando, de lado e de perto, de dia (a fumacinha nasce na
 *   boca da chaminé e fica para trás); os quadros ficam em `fumaca/`.
 */
const FPS_VIDEO = 12;
test.describe(() => {
  test.skip(!process.env.VIDEO_TREM, 'os vídeos só com VIDEO_TREM=1');
  for (const nome of ['volta-de-cima', 'seguindo-o-vagao', 'fumaca-de-lado'] as const)
    test(`vídeo do trem: ${nome}`, async ({ browser }) => {
      test.setTimeout(10_800_000);
      const dir = nome === 'fumaca-de-lado' ? `${PASTA}/fumaca` : `${PASTA}/video-quadros/${nome}`;
      mkdirSync(dir, { recursive: true });
      const page = await abrir(browser, 'pc', `trem-027-video-${nome}`, undefined, true);
      await page.exposeFunction('__salvarQuadro', (i: number, dados: string) =>
        writeFileSync(`${dir}/${String(i).padStart(4, '0')}.jpg`, dados.slice(dados.indexOf(',') + 1), 'base64'),
      );
      const trem = await planoTrem(page);
      await naEstacao(page, trem);
      await page.evaluate((h) => (window.__brumaluz!.hora = h), nome === 'seguindo-o-vagao' ? NOITE : DIA);
      // o trem sai com ela, e ela desce na estação: ele faz a volta vazio
      await tocarNoVagao(page, 'pc', 2);
      await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 30_000 });
      await page.waitForFunction(
        () => {
          const e = window.__brumaluz!;
          const tr = e.baileEstado?.()?.pa?.tr;
          const t = e.baileReplica?.().tempo(performance.now() / 1000);
          return tr !== undefined && t != null && t > tr + 0.3;
        },
        undefined,
        { timeout: 30_000, polling: 100 },
      );
      await page.evaluate(() => window.__brumaluz!.sairDoBrinquedo!());
      await page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 30_000 });
      const { cx, cz, y } = trem.trilho;
      await page.evaluate(
        ({ nome, fps, volta, cx, cz, y, curto }) => {
          const e = window.__brumaluz!;
          const w = window as unknown as {
            __camTrem: { p: number[]; a: number[]; fov: number } | null;
            __salvarQuadro(i: number, d: string): void;
            __videoFim: boolean;
            __videoQuadros: number;
          };
          const tr = e.baileEstado!()!.pa!.tr!;
          // o relógio do vídeo: a página e o núcleo na tela, a partir de meio segundo antes da partida
          const real = performance.now.bind(performance);
          let virtual = real();
          const v0 = virtual;
          performance.now = () => virtual;
          const r = e.baileReplica!();
          const deLado = nome === 'fumaca-de-lado';
          // (de lado: com o trem já andando ligeiro, longe da estação)
          const t0 = deLado ? tr + 4 : tr - 0.5;
          const fim = deLado ? t0 + 4 : curto ? t0 + 2 : tr + volta + 1.5;
          r.tempo = () => t0 + (virtual - v0) / 1000;
          const motor = e.cenaBabylon!().getEngine() as unknown as {
            getRenderingCanvas(): HTMLCanvasElement;
            onEndFrameObservable: { add(f: () => void): void };
          };
          const cv = motor.getRenderingCanvas();
          const camera = () => {
            if (nome === 'volta-de-cima') {
              w.__camTrem = { p: [cx, y + 13, cz - 11], a: [cx, y, cz + 1], fov: 0.9 };
              return;
            }
            const cs = e.baileTrem?.()?.carros;
            if (!cs) return;
            if (deLado) {
              // de lado, por fora do laço, na altura da chaminé, com a locomotiva no meio da tela
              const k = cs[0];
              const v = cs[1];
              const d = Math.hypot(k.x - v.x, k.z - v.z) || 1;
              let nx = (k.z - v.z) / d;
              let nz = -(k.x - v.x) / d;
              if (nx * (k.x - cx) + nz * (k.z - cz) < 0) {
                nx = -nx;
                nz = -nz;
              }
              w.__camTrem = { p: [k.x + nx * 4.5, k.y + 1.9, k.z + nz * 4.5], a: [k.x, k.y + 1.5, k.z], fov: 0.95 };
              return;
            }
            const u = cs[cs.length - 1];
            const v = cs[cs.length - 2];
            const d = Math.hypot(v.x - u.x, v.z - u.z) || 1;
            const fx = (v.x - u.x) / d;
            const fz = (v.z - u.z) / d;
            w.__camTrem = {
              p: [u.x - fx * 2, u.y + 2, u.z - fz * 2],
              a: [v.x + fx * 4, v.y + 0.9, v.z + fz * 4],
              fov: 1.05,
            };
          };
          camera();
          w.__videoFim = false;
          w.__videoQuadros = 0;
          let primeiro = true;
          motor.onEndFrameObservable.add(() => {
            if (w.__videoFim) return;
            // (o primeiro quadro ainda é da câmera de antes)
            if (!primeiro) w.__salvarQuadro(w.__videoQuadros++, cv.toDataURL('image/jpeg', 0.9));
            primeiro = false;
            virtual += 1000 / fps;
            camera();
            if (t0 + (virtual - v0) / 1000 > fim) {
              w.__videoFim = true;
              performance.now = real;
            }
          });
        },
        { nome, fps: FPS_VIDEO, volta: VOLTA_TREM, cx, cz, y, curto: process.env.VIDEO_TREM === 'curto' },
      );
      await page.waitForFunction(() => (window as unknown as { __videoFim: boolean }).__videoFim, undefined, {
        timeout: 10_000_000,
        polling: 2000,
      });
      const n = await page.evaluate(() => (window as unknown as { __videoQuadros: number }).__videoQuadros);
      console.log(`VIDEO ${nome} ${n} quadros a ${FPS_VIDEO} por segundo em ${dir}`);
      await page.waitForTimeout(3000);
      await page.context().close();
    });
});

// ------------------------------------------------------------------------------ as contagens
test.describe(() => {
  test.skip(!process.env.CONTAGEM_TREM, 'as contagens só com CONTAGEM_TREM');
  test('as chamadas de desenho e os triângulos olhando o laço, com o trem passando (celular em pé)', async ({ browser }) => {
    test.setTimeout(900_000);
    const page = await abrir(browser, 'empe', 'trem-027-contagem');
    const temTrem = await page.evaluate(() => typeof window.__brumaluz!.baileTrem === 'function');
    let lugar = (process.env.CONTAGEM_TREM ?? '').split(',').map(Number);
    if (temTrem && lugar.length !== 4) {
      // (no ramo: do gramado, fora da cerca, olhando o laço de lado)
      const trem = await planoTrem(page);
      const { cx, cz, y, meio, raio } = trem.trilho;
      lugar = [cx + meio + raio + 5, y, cz - 2, -Math.PI / 2 - 0.25];
    }
    expect(lugar).toHaveLength(4);
    const [x, y, z, yaw] = lugar;
    await page.evaluate(({ x, y, z }) => window.__brumaluz!.teleportar!(x, z, y), { x, y, z });
    // os pedaços param de chegar
    let antes = -1;
    for (let i = 0; i < 40; i++) {
      await page.waitForTimeout(1500);
      const n = await page.evaluate(() => window.__brumaluz!.chunksCarregados ?? 0);
      if (n === antes && n >= 12) break;
      antes = n;
    }
    // no ramo, a medida com o trem parado e, de novo, com ele passando
    const medir = () =>
      page.evaluate(async ({ x, y, z, yaw }) => {
        const e = window.__brumaluz!;
        // a câmera solta, sempre no mesmo lugar e rumo (na altura dos olhos, um tico para baixo),
        // aqui e na `main`: a câmera do jogo, logo depois do passeio, ainda vinha de outro lugar
        const olho = [x, y + 1.7, z];
        const w = window as unknown as { __camTrem: { p: number[]; a: number[]; fov: number } | null };
        w.__camTrem = { p: olho, a: [x + Math.sin(yaw) * 10, olho[1] - 1.5, z + Math.cos(yaw) * 10], fov: 0.8 };
        const quadro = () => new Promise<number>((r) => requestAnimationFrame(r));
        for (let i = 0; i < 30; i++) await quadro();
        // (as chamadas e os triângulos que chegam ao WebGL em cada quadro do motor: o contador do
        // Babylon não vê todas)
        const motor = e.cenaBabylon!().getEngine() as unknown as {
          _gl: Record<string, (...a: number[]) => void>;
          onEndFrameObservable: { add(f: () => void): unknown; remove(o: unknown): void };
        };
        const gl = motor._gl;
        let ch = 0;
        let tq = 0;
        const originais: [string, (...a: number[]) => void][] = [];
        const contar = (nome: string, tri: (a: number[]) => number) => {
          const f = gl[nome];
          if (typeof f !== 'function') return;
          originais.push([nome, f]);
          gl[nome] = function (this: unknown, ...a: number[]) {
            ch++;
            if (a[0] === 4) tq += tri(a);
            return f.apply(this, a);
          };
        };
        contar('drawElements', (a) => a[1] / 3);
        contar('drawArrays', (a) => a[2] / 3);
        contar('drawElementsInstanced', (a) => (a[1] / 3) * a[4]);
        contar('drawArraysInstanced', (a) => (a[2] / 3) * a[3]);
        let n = 0;
        let vazios = 0;
        let soma = 0;
        let maior = 0;
        let somaTri = 0;
        // o que é do trem e do laço (as malhas `baile-trem*` e os fantasminhas): quantas, quantas
        // a câmera vê num quadro desenhado (cada uma, uma chamada de desenho) e os triângulos delas
        const cena = e.cenaBabylon!() as unknown as {
          meshes: { name: string; isEnabled(): boolean; isVisible: boolean; getTotalIndices(): number }[];
          getActiveMeshes(): { length: number; data: { name: string }[] };
        };
        const doTrem = (n: string) => n.startsWith('baile-trem') || n.startsWith('trem-fantasminha');
        let vistasTrem = 0;
        const o = motor.onEndFrameObservable.add(() => {
          if (ch === 0) vazios++;
          else {
            soma += ch;
            maior = Math.max(maior, ch);
            somaTri += tq;
            n++;
            const ativas = cena.getActiveMeshes();
            let v = 0;
            for (let i = 0; i < ativas.length; i++) if (doTrem(ativas.data[i].name)) v++;
            vistasTrem = Math.max(vistasTrem, v);
          }
          ch = 0;
          tq = 0;
        });
        const t0 = performance.now();
        while (performance.now() - t0 < 3000) await quadro();
        motor.onEndFrameObservable.remove(o);
        for (const [nome, f] of originais) gl[nome] = f;
        w.__camTrem = null;
        const proprias = cena.meshes.filter((m) => doTrem(m.name) && m.isEnabled() && m.isVisible);
        const trem = {
          malhas: proprias.length,
          vistas: vistasTrem,
          triangulos: Math.round(proprias.reduce((s, m) => s + m.getTotalIndices() / 3, 0)),
        };
        return {
          trem,
          desenhos: Math.round(soma / n),
          maisDesenhos: maior,
          triangulos: Math.round(somaTri / n),
          malhas: e.desenho!().malhas,
          quadros: n,
          vazios,
        };
      }, { x, y, z, yaw });
    const parado = await medir();
    let passando = null;
    if (temTrem) {
      // a própria criança senta, o trem sai, ela desce (ele termina a volta vazio) e volta ao
      // lugar da medida
      const trem = await planoTrem(page);
      await page.evaluate(([x, y, z]) => window.__brumaluz!.teleportar!(x, z, y), trem.saida);
      await page.waitForTimeout(1500);
      await page.evaluate(() => window.__brumaluz!.bailePasseios!.sentar(0));
      await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 10_000 });
      await page.waitForTimeout(4000);
      await page.evaluate(() => window.__brumaluz!.sairDoBrinquedo!());
      await page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 10_000 });
      await page.evaluate(({ x, y, z }) => window.__brumaluz!.teleportar!(x, z, y), { x, y, z });
      await page.waitForTimeout(2000);
      passando = await medir();
      const andando = await page.evaluate(() => window.__brumaluz!.baileTrem!()!.carros[0]);
      console.log(`CONTAGEM-TREM locomotiva ${JSON.stringify(andando)}`);
    }
    const r = { lugar, temTrem, parado, passando };
    console.log(`CONTAGEM-TREM ${JSON.stringify(r)}`);
    mkdirSync(`${PASTA}`, { recursive: true });
    writeFileSync(`${PASTA}/contagem-${temTrem ? 'ramo' : 'main'}.json`, JSON.stringify(r, null, 2));
    await page.context().close();
  });
});
