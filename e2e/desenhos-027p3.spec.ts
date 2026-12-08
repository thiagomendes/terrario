import { test, type Browser, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { criarMundo, TAMANHOS, type Tamanho } from './guia-palco';
import { aplicarCorpo } from '../src/personagem/aparencia';

/**
 * Spec 027, parte 3 (portão visual): as fotos dos três desenhos que o dono escolheu em 8 dez (a
 * alternativa `A` nas três), no jogo de verdade da Noite das Fantasias (semente 1337), de dia e de
 * noite, com duas fantasias em cada um, em `capturas-027/parte3/desenhos/<tela>/`:
 * - **o morceguinho do carrossel** (orelhonas, olhos do jogo, asa de dedos), montada de
 *   fantasminha e de princesa: de 3/4 pela frente, de lado, de costas, o carrossel de fora e pela
 *   câmera do jogo;
 * - **a vassoura montada** (voando baixinho, cabo comprido, palha cheia), de bruxinha e de
 *   fantasminha: parada, de lado, de perto e andando pela câmera do jogo; e o porta-vassouras;
 * - **o capuz do fantasminha** (sem aro, a carinha no alto), nos dois corpos: de frente, de
 *   perto, de lado, de costas e de longe.
 *
 * Só com `FOTOS_027P3` (as telas) e `E2E_MODO_TESTE=0`:
 *
 *   E2E_MODO_TESTE=0 E2E_ENV="-e FOTOS_027P3=empe,deitado,pc" scripts/e2e-gpu.sh e2e/desenhos-027p3.spec.ts --workers 1 --trace off
 *
 * `P3_SO=morcego,vassoura,fantasminha` faz só essas peças.
 */
declare const process: { env: Record<string, string | undefined> };
const TELAS = (process.env.FOTOS_027P3 ?? '').split(',').filter(Boolean) as Tamanho[];
const SO = (process.env.P3_SO ?? '').split(',').filter(Boolean);
const PASTA = process.env.P3_PASTA ?? 'capturas-027/parte3/desenhos';
const DIA = 0.42;
const NOITE = 0.96;
type V3 = [number, number, number];
type Peca = 'morcego' | 'vassoura' | 'fantasminha';
const quer = (p: Peca) => !SO.length || SO.includes(p);
const NOME_TELA: Record<Tamanho, string> = { empe: 'empe', deitado: 'deitado', pc: 'computador' };

async function abrir(browser: Browser, tamanho: Tamanho, id: string): Promise<Page> {
  const page = await (await browser.newContext(TAMANHOS[tamanho])).newPage();
  page.on('pageerror', (e) => console.log(`erro na página: ${String(e)}`));
  await page.addInitScript(() => {
    try {
      localStorage.setItem('terrario:config', JSON.stringify({ distancia: 4, mostrarFps: false, mostrarAtalhos: false, qualidade: 'alta' }));
    } catch {
      // sem armazenamento
    }
  });
  await criarMundo(page, id, 'noite-das-fantasias', {}, 1337);
  await page.goto(`/?mundo=${id}${tamanho === 'pc' ? '&escala=1' : ''}`);
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 240_000 });
  await page.evaluate((h) => {
    document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
    const e = window.__brumaluz!;
    e.pausarDia = true;
    e.hora = h;
    e.definirClima?.('limpo');
    (window as unknown as { __almaUi?: { hud: { fechar(): void } } }).__almaUi?.hud.fechar();
    // as câmeras das fotos: `__cam` solta (um lugar e um ponto); `__perto` presa ao lugar dela
    // num passeio (o lugar anda); `__pes` presa aos pés dela, de pé (no giro dela)
    const w = window as unknown as {
      __cam: { p: number[]; a: number[]; fov: number } | null;
      __perto: { p: number[]; a: number[]; fov: number } | null;
      __pes: { d: number[]; a: number[]; fov: number } | null;
      __encaixar: boolean;
      __giro: number | null;
    };
    w.__giro = null;
    w.__cam = null;
    w.__perto = null;
    w.__pes = null;
    w.__encaixar = false;
    const scene = e.cenaBabylon!();
    (scene.getEngine() as unknown as { onEndFrameObservable: { add(f: () => void): void } }).onEndFrameObservable.add(() => {
      if (w.__encaixar) e.encaixarCamera?.();
    });
    const noLugar = (l: { x: number; y: number; z: number; yaw: number }, p: number[]) => {
      const c = Math.cos(l.yaw);
      const s = Math.sin(l.yaw);
      return [l.x + p[0] * c + p[2] * s, l.y + p[1], l.z - p[0] * s + p[2] * c];
    };
    scene.onBeforeCameraRenderObservable.add((cam) => {
      let pp: number[] | null = null;
      let aa: number[] | null = null;
      let fov = 0.8;
      if (w.__cam) [pp, aa, fov] = [w.__cam.p, w.__cam.a, w.__cam.fov];
      else if (w.__perto) {
        const l = e.bailePasseios!.lugar();
        if (l) [pp, aa, fov] = [noLugar(l, w.__perto.p), noLugar(l, w.__perto.a), w.__perto.fov];
      } else if (w.__pes) {
        const q = e.jogadorPes!();
        // (o giro fica preso o tempo da foto: o corpo vira para o rumo da câmera do jogo, e esta
        // câmera, que gira junto com ele, o faria rodar sem parar)
        if (w.__giro === null) {
          w.__giro = e.yawBoneco!();
          e.travarYaw!(w.__giro);
        }
        const g = w.__giro;
        const [s, c] = [Math.sin(g), Math.cos(g)];
        const mundo = (v: number[]) => [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
        const d = mundo(w.__pes.d);
        const a = mundo(w.__pes.a);
        [pp, aa, fov] = [[q[0] + d[0], q[1] + d[1], q[2] + d[2]], [q[0] + a[0], q[1] + a[1], q[2] + a[2]], w.__pes.fov];
      }
      if (!pp || !aa) return;
      const c = cam as unknown as {
        fov: number;
        position: { set(x: number, y: number, z: number): void; clone(): { set(x: number, y: number, z: number): unknown } };
        setTarget(v: unknown): void;
        getViewMatrix(f: boolean): unknown;
      };
      c.fov = fov;
      c.position.set(pp[0], pp[1], pp[2]);
      const alvo = c.position.clone();
      alvo.set(aa[0], aa[1], aa[2]);
      c.setTarget(alvo);
      c.getViewMatrix(true);
      scene.updateTransformMatrix(true);
    });
  }, DIA);
  await page.addStyleTag({ content: '.toast-area, .dica-mira { display: none !important; }' });
  return page;
}

/**
 * Portão visual da parte 3 (a princesa saiu piscando numa foto): espera a criança piscar e abrir
 * os olhos (pisca a cada 3,3 s, por 0,12 s); a foto sai logo depois, com uns 3 s de folga. Sem
 * piscada em 3,6 s (a carinha feliz, de olhos fechadinhos, não pisca), segue.
 */
const semPiscar = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((ok) => {
        const s = window.__brumaluz!.cenaBabylon!() as unknown as {
          meshes: { name: string; scaling: { y: number } }[];
          transformNodes: { name: string; scaling: { y: number } }[];
        };
        const olhos = [...s.meshes, ...s.transformNodes].filter((n) => /^personagem-.*(olho|brilho)/.test(n.name));
        if (!olhos.length) return ok();
        const maior = new Map(olhos.map((n) => [n, n.scaling.y]));
        let fechou = false;
        const t0 = performance.now();
        const olhar = () => {
          let fechado = false;
          for (const n of olhos) {
            const m = Math.max(maior.get(n)!, n.scaling.y);
            maior.set(n, m);
            if (n.scaling.y < m * 0.6) fechado = true;
          }
          if (fechado) fechou = true;
          else if (fechou || performance.now() - t0 > 3600) return ok();
          requestAnimationFrame(olhar);
        };
        olhar();
      }),
  );

const hora = (page: Page, h: number) =>
  page.evaluate((h) => {
    window.__brumaluz!.hora = h;
  }, h);
const camera = (page: Page, qual: '__cam' | '__perto' | '__pes', f: unknown) =>
  page.evaluate(({ qual, f }) => {
    const w = window as unknown as Record<string, unknown>;
    w.__cam = null;
    w.__perto = null;
    w.__pes = null;
    if (qual !== '__pes' && w.__giro !== null) {
      w.__giro = null;
      window.__brumaluz!.travarYaw!(null);
    }
    w[qual] = f;
  }, { qual, f });
const solta = (page: Page) => camera(page, '__cam', null);

async function sentarNo(page: Page, b: number) {
  await page.evaluate((b) => window.__brumaluz!.bailePasseios!.sentar(b), b);
  await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 120_000 });
  await page.waitForTimeout(2500);
}
async function descer(page: Page) {
  await page.evaluate(() => window.__brumaluz!.sairDoBrinquedo!());
  await page.waitForFunction(() => !window.__brumaluz!.noBrinquedo!(), undefined, { timeout: 60_000 });
}
async function criancaEm(page: Page, x: number, y: number, z: number, yaw: number, pitch = 0.35, travar = true) {
  await page.evaluate(
    ({ x, y, z, yaw, pitch, travar }) => {
      const e = window.__brumaluz!;
      e.teleportar!(x, z, y);
      e.apontar!(yaw, pitch);
      e.travarYaw!(travar ? yaw : null);
      (window as unknown as { __giro: number | null }).__giro = travar ? yaw : null;
    },
    { x, y, z, yaw, pitch, travar },
  );
}

test.describe(() => {
  test.skip(!TELAS.length, 'as fotos só com FOTOS_027P3');
  for (const tela of TELAS)
    test(`os desenhos da parte 3 (${tela})`, async ({ browser }) => {
      test.setTimeout(3_600_000);
      const page = await abrir(browser, tela, `desenhos-027p3-${tela}`);
      const pasta = `${PASTA}/${NOME_TELA[tela]}`;
      mkdirSync(pasta, { recursive: true });
      const foto = async (nome: string, espera = 1500) => {
        await page.waitForTimeout(espera);
        await semPiscar(page);
        await page.screenshot({ path: `${pasta}/${nome}.jpg`, type: 'jpeg', quality: 88 });
        console.log(`FOTO ${pasta}/${nome}`);
      };
      // (portão visual da parte 3: a câmera das fotos que gira com o carrossel passava por dentro
      // do poste de um lampião de fora da roda. Nada a menos de 1 bloco da lente, no meio e nos
      // cantos da tela; se tiver, espera a roda girar mais um pouco)
      const lenteLivre = () =>
        page.evaluate(() => {
          const s = window.__brumaluz!.cenaBabylon!() as unknown as {
            getEngine(): { getRenderWidth(): number; getRenderHeight(): number; getHardwareScalingLevel(): number };
            pick(x: number, y: number, f: (m: { isVisible: boolean; isEnabled(): boolean; visibility: number }) => boolean): { hit: boolean; distance: number } | null;
          };
          const m = s.getEngine();
          const k = m.getHardwareScalingLevel();
          const [W, H] = [m.getRenderWidth() * k, m.getRenderHeight() * k];
          for (const [u, v] of [
            [0.5, 0.5],
            [0.15, 0.15],
            [0.85, 0.15],
            [0.15, 0.85],
            [0.85, 0.85],
            [0.5, 0.15],
            [0.5, 0.85],
            [0.15, 0.5],
            [0.85, 0.5],
          ]) {
            const p = s.pick(u * W, v * H, (n) => n.isVisible && n.isEnabled() && n.visibility > 0);
            if (p?.hit && p.distance < 1) return false;
          }
          return true;
        });
      const fotoLivre = async (nome: string, espera = 1500) => {
        await page.waitForTimeout(espera);
        let livre = false;
        for (let i = 0; i < 30 && !livre; i++) {
          // (depois de uma piscada, que leva até 3,3 s: a lente conferida logo antes da foto)
          await semPiscar(page);
          livre = await lenteLivre();
          if (!livre) await page.waitForTimeout(150);
        }
        if (!livre) throw new Error(`${nome}: a lente encostada em alguma peça`);
        await page.screenshot({ path: `${pasta}/${nome}.jpg`, type: 'jpeg', quality: 88 });
        console.log(`FOTO ${pasta}/${nome}`);
      };
      const antes = await page.evaluate(() => window.__brumaluz!.personagem!.aparencia());
      const feminina = aplicarCorpo(antes as never, 'feminino');
      const masculino = aplicarCorpo(antes as never, 'masculino');
      const vestir = async (a: unknown) => {
        // (troca a fantasia duas vezes: o boneco se refaz)
        await page.evaluate((a) => window.__brumaluz!.personagem!.definir({ ...(a as object), fantasia: undefined } as never), a);
        await page.waitForTimeout(300);
        await page.evaluate((a) => window.__brumaluz!.personagem!.definir(a as never), a);
        await page.waitForTimeout(500);
      };
      const fantasia = (base: unknown, id: string) => ({ ...(base as object), fantasia: { id, cor: 0 } });

      // ---------------------------------------------------------------- o morceguinho
      if (quer('morcego')) {
        const c = await page.evaluate(
          () => (window.__brumaluz!.baile!()!.passeios as unknown as { carrossel: { x: number; y: number; z: number; beira: number } }).carrossel,
        );
        for (const [rotulo, a] of [
          ['fantasminha', fantasia(feminina, 'fantasminha-festa')],
          // (a princesa é a fantasia de realeza no corpo feminino: a saia mais larga, o pior caso da asa)
          ['princesa', fantasia(feminina, 'realeza-flores')],
        ] as const) {
          await criancaEm(page, c.x + c.beira + 1.6, c.y, c.z + 0.3, Math.atan2(-(c.beira + 1.6), -0.3), 0.35, false);
          await vestir(a);
          await page.waitForFunction(() => !!window.__brumaluz!.baileBrinquedos?.()?.carrossel.visivel, undefined, { timeout: 120_000 });
          await page.waitForTimeout(1500);
          await sentarNo(page, 1);
          for (const [h, n] of [
            [DIA, 'dia'],
            [NOITE, 'noite'],
          ] as const) {
            await hora(page, h);
            // montada, de 3/4 pela frente e um tico de cima (a criança, as pernas, a cabeça e as asas)
            // (o x do lugar aponta para o mastro: as câmeras de fora ficam no x negativo)
            await camera(page, '__perto', { p: [-3.4, 1.9, 3.6], a: [0, 0.15, 0.35], fov: 0.85 });
            await fotoLivre(`morcego-${rotulo}-montada-${n}`, 1500);
          }
          await hora(page, DIA);
          // de lado (as pernas de um lado e do outro, e as asas dobradas para cima)
          await camera(page, '__perto', { p: [-4.2, 0.7, 0.4], a: [0, 0.05, 0.35], fov: 0.85 });
          await fotoLivre(`morcego-${rotulo}-de-lado-dia`, 1200);
          // de costas, de cima (as asas atrás dela, longe da cintura e da saia)
          await camera(page, '__perto', { p: [-2.2, 2.3, -3.2], a: [0, 0.1, 0.1], fov: 0.85 });
          await fotoLivre(`morcego-${rotulo}-de-costas-dia`, 1200);
          // de frente, um tico de baixo e de fora da roda (as pernas abertas: naturais, e não
          // arreganhadas; de fora, a câmera não fica atrás das asas do morceguinho da frente)
          await camera(page, '__perto', { p: [-2.3, 0.7, 2.9], a: [0, 0.2, 0.2], fov: 0.8 });
          await fotoLivre(`morcego-${rotulo}-de-frente-dia`, 1200);
          if (rotulo === 'fantasminha') {
            // o carrossel inteiro, de fora (como a criança chega)
            await camera(page, '__cam', { p: [c.x + 1.2, c.y + 2.6, c.z + 7.6], a: [c.x, c.y + 0.9, c.z], fov: 0.95 });
            await foto('morcego-carrossel-dia', 1200);
            await hora(page, NOITE);
            await foto('morcego-carrossel-noite', 1200);
            await hora(page, DIA);
          }
          // pela câmera do jogo, montada, de dia e de noite
          await solta(page);
          await page.evaluate(() => ((window as unknown as { __encaixar: boolean }).__encaixar = true));
          await foto(`morcego-${rotulo}-a-bordo-dia`, 2000);
          await hora(page, NOITE);
          await foto(`morcego-${rotulo}-a-bordo-noite`, 1500);
          await hora(page, DIA);
          await page.evaluate(() => ((window as unknown as { __encaixar: boolean }).__encaixar = false));
          await descer(page);
        }
      }

      // ---------------------------------------------------------------- a vassoura
      const n = await page.evaluate(() => {
        const b = window.__brumaluz!.baile!() as unknown as { nascimento: { x: number; z: number }; h: number };
        return { x: b.nascimento.x, z: b.nascimento.z - 4, y: b.h + 1 };
      });
      const yaw = 0.6;
      if (quer('vassoura')) {
        // (deitado, a tela é baixa: mais longe, para o chapéu não ir para trás da bússola)
        const longe = tela === 'empe' ? 5.2 : tela === 'deitado' ? 5.6 : 4.4;
        for (const [rotulo, a] of [
          ['bruxinha', fantasia(feminina, 'bruxinha-festa')],
          ['fantasminha', fantasia(masculino, 'fantasminha-festa')],
        ] as const) {
          await page.evaluate(() => window.__brumaluz!.baileVassoura!(false));
          await criancaEm(page, n.x, n.y, n.z, yaw);
          await vestir(a);
          await page.waitForTimeout(1500);
          await page.evaluate(() => window.__brumaluz!.baileVassoura!(true));
          await page.waitForTimeout(800);
          for (const [h, nome] of [
            [DIA, 'dia'],
            [NOITE, 'noite'],
          ] as const) {
            await hora(page, h);
            await criancaEm(page, n.x, n.y, n.z, yaw);
            // de 3/4 pela frente, um tico de cima
            await camera(page, '__pes', { d: [longe * 0.55, 1.7, longe * 0.85], a: [0, 0.65, 0], fov: 0.9 });
            await foto(`vassoura-${rotulo}-parada-${nome}`, 2000);
          }
          await hora(page, DIA);
          // de lado (um tico pela frente: bem de lado, o cabelo tapa o rosto)
          await criancaEm(page, n.x, n.y, n.z, yaw);
          await camera(page, '__pes', { d: [-longe * 0.92, 1.0, longe * 0.3], a: [0, 0.6, 0], fov: 0.9 });
          await foto(`vassoura-${rotulo}-de-lado-dia`, 1300);
          // de costas (a palha, a capa e a barra do lençol)
          await criancaEm(page, n.x, n.y, n.z, yaw);
          await camera(page, '__pes', { d: [longe * 0.4, 1.6, -longe * 0.85], a: [0, 0.65, 0], fov: 0.9 });
          await foto(`vassoura-${rotulo}-de-costas-dia`, 1300);
          // de perto, de 3/4 pela frente (as mãos no cabo, as pernas dos dois lados dele)
          await criancaEm(page, n.x, n.y, n.z, yaw);
          await camera(page, '__pes', { d: [2.0, 1.55, 2.6], a: [0, 0.8, 0], fov: 0.8 });
          await foto(`vassoura-${rotulo}-de-perto-dia`, 1500);
          // pela câmera do jogo, andando (de costas, como a criança vê), de dia e de noite
          await solta(page);
          await criancaEm(page, n.x, n.y, n.z, yaw, 0.3, false);
          await page.keyboard.down('KeyW');
          await foto(`vassoura-${rotulo}-jogo-andando-dia`, 1600);
          await hora(page, NOITE);
          await foto(`vassoura-${rotulo}-jogo-andando-noite`, 1200);
          await page.keyboard.up('KeyW');
          await hora(page, DIA);
        }
        await page.evaluate(() => window.__brumaluz!.baileVassoura!(false));
        // o porta-vassouras da varanda da Vovó (o desenho novo, em pé)
        const pv = await page.evaluate(() => {
          const b = window.__brumaluz!.baile!() as unknown as { pecas: { tipo: string; x: number; y: number; z: number; dir: number }[] };
          return b.pecas.find((p) => p.tipo === 'porta-vassouras') ?? null;
        });
        if (pv) {
          // (a frente: 0 +z, 1 +x, 2 -z, 3 -x)
          const [fx, fz] = [
            [0, 1],
            [1, 0],
            [0, -1],
            [-1, 0],
          ][pv.dir & 3];
          // (a criança vai para perto, de lado, para o pedaço da varanda ser desenhado; fora do quadro)
          await criancaEm(page, pv.x + fx * 2.5 - fz * 3.5, pv.y + 0.5, pv.z + fz * 2.5 + fx * 3.5, 0, 0.35, false);
          await page.waitForTimeout(5000);
          for (const [h, nome] of [
            [DIA, 'dia'],
            [NOITE, 'noite'],
          ] as const) {
            await hora(page, h);
            await camera(page, '__cam', { p: [pv.x + fx * 3.2 + fz * 1.0, pv.y + 1.9, pv.z + fz * 3.2 - fx * 1.0], a: [pv.x, pv.y + 1.0, pv.z], fov: 0.8 });
            await foto(`porta-vassouras-${nome}`, 1500);
          }
          await hora(page, DIA);
        } else console.log('sem porta-vassouras no plano');
      }

      // ---------------------------------------------------------------- o fantasminha
      if (quer('fantasminha')) {
        for (const [rotulo, base] of [
          ['menina', feminina],
          ['menino', masculino],
        ] as const) {
          await solta(page);
          await criancaEm(page, n.x, n.y, n.z, yaw);
          await vestir(fantasia(base, 'fantasminha-festa'));
          await page.waitForTimeout(1500);
          for (const [h, nome] of [
            [DIA, 'dia'],
            [NOITE, 'noite'],
          ] as const) {
            await hora(page, h);
            await criancaEm(page, n.x, n.y, n.z, yaw);
            await camera(page, '__pes', { d: [0.4, 1.3, 3.6], a: [0, 0.75, 0], fov: 0.8 });
            await foto(`fantasminha-${rotulo}-frente-${nome}`, 2000);
          }
          await hora(page, DIA);
          await criancaEm(page, n.x, n.y, n.z, yaw);
          await camera(page, '__pes', { d: [0.3, 1.45, 2.7], a: [0, 1.05, 0], fov: 0.7 });
          await foto(`fantasminha-${rotulo}-de-perto-dia`, 1500);
          await criancaEm(page, n.x, n.y, n.z, yaw);
          await camera(page, '__pes', { d: [-3.2, 1.3, 1.1], a: [0, 0.75, 0], fov: 0.8 });
          await foto(`fantasminha-${rotulo}-de-lado-dia`, 1200);
          await criancaEm(page, n.x, n.y, n.z, yaw);
          await camera(page, '__pes', { d: [-0.6, 1.4, -3.4], a: [0, 0.75, 0], fov: 0.8 });
          await foto(`fantasminha-${rotulo}-de-costas-dia`, 1200);
          await criancaEm(page, n.x, n.y, n.z, yaw);
          await camera(page, '__pes', { d: [4.5, 2.6, 7.5], a: [0, 0.7, 0], fov: 0.8 });
          await foto(`fantasminha-${rotulo}-de-longe-dia`, 1200);
          // pela câmera do jogo, de noite (de costas, como a criança vê)
          await solta(page);
          await criancaEm(page, n.x, n.y, n.z, yaw, 0.3, false);
          await hora(page, NOITE);
          await foto(`fantasminha-${rotulo}-jogo-noite`, 1600);
          await hora(page, DIA);
        }
      }
      await page.context().close();
    });
});

/**
 * Portão visual da parte 3 (o lençol do fantasminha de noite): de noite o lençol virava cinza de
 * pedra. A medida: o brilho médio de um quadradinho do pano (no peito, de frente e de costas), de
 * noite como fração do de dia, no lençol e no traje branco do astronauta (outra roupa branca), e
 * o morno (o vermelho menos o azul). Com `LUAR_027=<telas>` e `E2E_MODO_TESTE=0`; as medidas e
 * as fotos vão para `capturas-027/parte3/portao/luar/`.
 */
const LUAR = (process.env.LUAR_027 ?? '').split(',').filter(Boolean) as Tamanho[];
test.describe(() => {
  test.skip(!LUAR.length, 'só com LUAR_027');
  for (const tela of LUAR)
    test(`o lençol de noite (${tela})`, async ({ browser }) => {
      test.setTimeout(900_000);
      const page = await abrir(browser, tela, `luar-027-${tela}`);
      const pasta = `capturas-027/parte3/portao/luar/${NOME_TELA[tela]}`;
      mkdirSync(pasta, { recursive: true });
      const antes = await page.evaluate(() => window.__brumaluz!.personagem!.aparencia());
      const base = aplicarCorpo(antes as never, 'feminino');
      const n = await page.evaluate(() => {
        const b = window.__brumaluz!.baile!() as unknown as { nascimento: { x: number; z: number }; h: number };
        return { x: b.nascimento.x, z: b.nascimento.z - 4, y: b.h + 1 };
      });
      const yaw = 0.6;
      /** O brilho médio (0 a 255) e o morno de um quadradinho em volta do ponto, na tela. */
      const quadradinho = async (alto: number) => {
        const t = await page.evaluate((alto) => {
          const e = window.__brumaluz!;
          const q = e.jogadorPes!();
          return e.telaDoPonto?.(q[0], q[1] + alto, q[2]) ?? null;
        }, alto);
        if (!t) return null;
        const lado = tela === 'pc' ? 18 : 12;
        const png = await page.screenshot({ clip: { x: t.x - lado / 2, y: t.y - lado / 2, width: lado, height: lado } });
        return page.evaluate(async (b64) => {
          const img = new Image();
          img.src = `data:image/png;base64,${b64}`;
          await img.decode();
          const c = document.createElement('canvas');
          c.width = img.width;
          c.height = img.height;
          const g = c.getContext('2d')!;
          g.drawImage(img, 0, 0);
          const d = g.getImageData(0, 0, c.width, c.height).data;
          let y = 0;
          let morno = 0;
          for (let i = 0; i < d.length; i += 4) {
            y += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
            morno += d[i] - d[i + 2];
          }
          const k = d.length / 4;
          return { brilho: Math.round(y / k), morno: Math.round(morno / k) };
        }, png.toString('base64'));
      };
      const medidas: Record<string, unknown> = {};
      for (const [rotulo, id] of [
        ['lencol', 'fantasminha-festa'],
        ['astronauta', 'astronauta'],
      ] as const) {
        await camera(page, '__cam', null);
        await criancaEm(page, n.x, n.y, n.z, yaw);
        await page.evaluate((a) => window.__brumaluz!.personagem!.definir({ ...(a as object), fantasia: undefined } as never), base);
        await page.waitForTimeout(300);
        await page.evaluate((a) => window.__brumaluz!.personagem!.definir(a as never), { ...(base as object), fantasia: { id, cor: 0 } });
        await page.waitForTimeout(1500);
        for (const [lado, d] of [
          ['frente', [0.4, 1.3, 3.6]],
          ['costas', [-0.6, 1.4, -3.4]],
        ] as const)
          for (const [h, nome] of [
            [DIA, 'dia'],
            [NOITE, 'noite'],
          ] as const) {
            await hora(page, h);
            await criancaEm(page, n.x, n.y, n.z, yaw);
            await camera(page, '__pes', { d, a: [0, 0.75, 0], fov: 0.8 });
            await page.waitForTimeout(1800);
            medidas[`${rotulo}-${lado}-${nome}`] = await quadradinho(0.62);
            await page.screenshot({ path: `${pasta}/${rotulo}-${lado}-${nome}.jpg`, type: 'jpeg', quality: 88 });
          }
      }
      const m = medidas as Record<string, { brilho: number; morno: number } | null>;
      for (const r of ['lencol', 'astronauta'])
        for (const l of ['frente', 'costas']) {
          const dia = m[`${r}-${l}-dia`];
          const noite = m[`${r}-${l}-noite`];
          if (dia && noite) medidas[`${r}-${l}-fracao`] = Math.round((noite.brilho / dia.brilho) * 100) / 100;
        }
      console.log(`LUAR ${tela}: ${JSON.stringify(medidas)}`);
      writeFileSync(`${pasta}/medidas.json`, JSON.stringify(medidas, null, 2));
      await page.context().close();
    });
});
