import { test, type Browser, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { criarMundo, TAMANHOS, type Tamanho } from './guia-palco';
import { aplicarCorpo } from '../src/personagem/aparencia';
import type {} from '../src/esboco/passeiosAlternativas';

/**
 * Esboço da 027, parte 3 (`?esboco=027alt`): as fotos das alternativas do morceguinho do
 * carrossel (M2), da vassoura (M4) e do fantasminha (M5), para o dono escolher, no mundo de verdade
 * da Noite das Fantasias (semente 1337), cada uma ao lado da de hoje, de dia e de noite, e de
 * perto, em `capturas-027/parte3/alternativas/<peça>/`, com a prancha de cada peça
 * (`prancha-<peça>.jpg`) e os triângulos (`triangulos.json`). Só com `FOTOS_027ALT` (as telas) e
 * `E2E_MODO_TESTE=0`:
 *
 *   E2E_MODO_TESTE=0 E2E_ENV="-e FOTOS_027ALT=empe" scripts/e2e-gpu.sh e2e/esboco-027alt.spec.ts --workers 1 --trace off
 *
 * `ALT_SO=morcego,vassoura` faz só essas peças.
 */
declare const process: { env: Record<string, string | undefined> };
const TELAS = (process.env.FOTOS_027ALT ?? '').split(',').filter(Boolean) as Tamanho[];
const SO = (process.env.ALT_SO ?? '').split(',').filter(Boolean);
const PASTA = process.env.ALT_PASTA ?? 'capturas-027/parte3/alternativas';
const DIA = 0.42;
const NOITE = 0.96;
type V3 = [number, number, number];
type Peca = 'morcego' | 'vassoura' | 'fantasminha';
const VERSOES: Record<Peca, string[]> = {
  morcego: ['hoje', 'A', 'B', 'C'],
  vassoura: ['hoje', 'A', 'B', 'C'],
  fantasminha: ['hoje', 'A', 'B'],
};
const quer = (p: Peca) => !SO.length || SO.includes(p);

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
  await page.goto(`/?mundo=${id}&esboco=027alt${tamanho === 'pc' ? '&escala=1' : ''}`);
  await page.waitForFunction(() => window.__brumaluz?.ready === true && !!window.__alt027, undefined, { timeout: 240_000 });
  await page.evaluate((h) => {
    document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
    const e = window.__brumaluz!;
    e.pausarDia = true;
    e.hora = h;
    e.definirClima?.('limpo');
    (window as unknown as { __almaUi?: { hud: { fechar(): void } } }).__almaUi?.hud.fechar();
    // as câmeras das fotos: `__cam` solta (um lugar e um ponto); `__perto` presa ao lugar dela
    // num passeio (o lugar anda); `__pes` presa aos pés dela, de pé (de um rumo, no giro dela)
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
        // (no espaço do boneco dela: x para a direita, z para a frente, pelo giro de verdade do
        // corpo, que não segue o `apontar`)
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

const hora = (page: Page, h: number) =>
  page.evaluate((h) => {
    window.__brumaluz!.hora = h;
  }, h);
const usar = (page: Page, p: Peca, v: string) => page.evaluate(({ p, v }) => window.__alt027!.usar(p, v as never), { p, v });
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
/** Os triângulos das malhas acesas do boneco dela (`so`: só as que têm isto no nome). */
const triangulosDoBoneco = (page: Page, so?: string) =>
  page.evaluate((so) => {
    const scene = window.__brumaluz!.cenaBabylon!() as unknown as {
      meshes: { name: string; isEnabled(): boolean; isVisible: boolean; getTotalIndices(): number }[];
    };
    let n = 0;
    for (const m of scene.meshes)
      if (m.name.startsWith('personagem') && m.isEnabled() && m.isVisible && (!so || m.name.includes(so))) n += m.getTotalIndices() / 3;
    return Math.round(n);
  }, so);

/** Senta no passeio `b` pelo jogo e espera o sentar acabar. */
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
      // (o corpo fica preso neste rumo nas fotos de câmera presa aos pés; andando, solto)
      e.travarYaw!(travar ? yaw : null);
      (window as unknown as { __giro: number | null }).__giro = travar ? yaw : null;
    },
    { x, y, z, yaw, pitch, travar },
  );
}

/** A prancha de uma peça: uma linha por versão, uma coluna por foto, com os nomes. */
async function prancha(browser: Browser, pasta: string, peca: Peca, versoes: string[], fotos: string[], legendas: Record<string, string>) {
  const page = await (await browser.newContext({ viewport: { width: 200 + fotos.length * 220, height: 200 } })).newPage();
  const img = (f: string) => {
    try {
      return `data:image/jpeg;base64,${readFileSync(`${pasta}/${f}.jpg`, 'base64')}`;
    } catch {
      return '';
    }
  };
  const linhas = versoes
    .map(
      (v) =>
        `<tr><th>${legendas[v] ?? v}</th>${fotos.map((f) => `<td><img src="${img(`${v}-${f}`)}"></td>`).join('')}</tr>`,
    )
    .join('');
  await page.setContent(
    `<html><body style="margin:0;background:#2a2238;font:14px sans-serif;color:#fff">
    <table style="border-spacing:6px"><tr><th></th>${fotos.map((f) => `<th>${f}</th>`).join('')}</tr>${linhas}</table>
    <style>img{width:210px;display:block;border-radius:6px}th{padding:4px;max-width:180px;text-align:left;vertical-align:middle}</style>
    </body></html>`,
  );
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${PASTA}/prancha-${peca}.jpg`, type: 'jpeg', quality: 86, fullPage: true });
  await page.context().close();
}

const LEGENDAS: Record<Peca, Record<string, string>> = {
  morcego: { hoje: 'hoje', A: 'A (recomendada): orelhonas, olhos do jogo, asa de dedos', B: 'B: de bloquinhos', C: 'C: a A com as asas em V' },
  vassoura: { hoje: 'hoje (patinete)', A: 'A (recomendada): montada, voando baixinho', B: 'B: cavalinho de vassoura, a pé', C: 'C: montada de selinha, pernas para trás' },
  fantasminha: { hoje: 'hoje (aro)', A: 'A (recomendada): capuz sem aro, carinha no alto', B: 'B: touquinha, carinha no peito' },
};

test.describe(() => {
  test.skip(!TELAS.length, 'as fotos só com FOTOS_027ALT');
  for (const tela of TELAS)
    test(`alternativas da parte 3 (${tela})`, async ({ browser }) => {
      test.setTimeout(3_600_000);
      const page = await abrir(browser, tela, `esboco-027alt-${tela}`);
      const triangulos: Record<string, unknown> = {};
      const pastaDe = (p: Peca) => `${PASTA}/${p}${tela === 'empe' ? '' : `-${tela === 'pc' ? 'computador' : tela}`}`;
      const foto = async (pasta: string, nome: string, espera = 1500) => {
        await page.waitForTimeout(espera);
        await page.screenshot({ path: `${pasta}/${nome}.jpg`, type: 'jpeg', quality: 88 });
        console.log(`FOTO ${pasta}/${nome}`);
      };
      const antes = await page.evaluate(() => window.__brumaluz!.personagem!.aparencia());
      const passeios = await page.evaluate(() => window.__brumaluz!.baile!()!.passeios as unknown as { carrossel: { x: number; y: number; z: number; beira: number } });
      const c = passeios.carrossel;

      // ---------------------------------------------------------------- M2, o morceguinho
      if (quer('morcego')) {
        const pasta = pastaDe('morcego');
        mkdirSync(pasta, { recursive: true });
        triangulos.morcego = await page.evaluate(() => window.__alt027!.triangulos().morcego);
        await criancaEm(page, c.x + c.beira + 1.6, c.y, c.z + 0.3, Math.atan2(-(c.beira + 1.6), -0.3), 0.35, false);
        await page.waitForFunction(() => !!window.__brumaluz!.baileBrinquedos?.()?.carrossel.visivel, undefined, { timeout: 120_000 });
        await page.waitForTimeout(1500);
        await sentarNo(page, 1);
        for (const v of VERSOES.morcego) {
          await usar(page, 'morcego', v);
          for (const [h, n] of [
            [DIA, 'dia'],
            [NOITE, 'noite'],
          ] as const) {
            await hora(page, h);
            // montada, de 3/4 pela frente e um tico de cima (a criança, a cabeça e as asas)
            // (o x do lugar aponta para o mastro: as câmeras de fora ficam no x negativo)
            await camera(page, '__perto', { p: [-3.4, 1.9, 3.6], a: [0, 0.15, 0.35], fov: 0.85 });
            await foto(pasta, `${v}-montada-${n}`, 1500);
          }
          await hora(page, DIA);
          // de lado (a silhueta das asas e das orelhas)
          await camera(page, '__perto', { p: [-4.2, 0.7, 0.4], a: [0, 0.05, 0.35], fov: 0.85 });
          await foto(pasta, `${v}-de-lado-dia`, 1200);
          // de perto, a carinha de frente
          await camera(page, '__perto', { p: [-0.9, 0.25, 3.0], a: [0, -0.15, 0.9], fov: 0.7 });
          await foto(pasta, `${v}-de-perto-dia`, 1200);
          // o carrossel inteiro, de fora (de longe, como a criança chega)
          await camera(page, '__cam', { p: [c.x + 1.2, c.y + 2.6, c.z + 7.6], a: [c.x, c.y + 0.9, c.z], fov: 0.95 });
          await foto(pasta, `${v}-carrossel-dia`, 1200);
          await hora(page, NOITE);
          await foto(pasta, `${v}-carrossel-noite`, 1200);
          await hora(page, DIA);
          // pela câmera do jogo, montada
          await solta(page);
          await page.evaluate(() => ((window as unknown as { __encaixar: boolean }).__encaixar = true));
          await foto(pasta, `${v}-a-bordo-dia`, 2000);
          await page.evaluate(() => ((window as unknown as { __encaixar: boolean }).__encaixar = false));
        }
        await usar(page, 'morcego', 'hoje');
        await descer(page);
        await prancha(browser, pasta, 'morcego', VERSOES.morcego, ['montada-dia', 'montada-noite', 'de-lado-dia', 'de-perto-dia', 'carrossel-dia', 'a-bordo-dia'], LEGENDAS.morcego);
      }

      // ---------------------------------------------------------------- M4, a vassoura
      const n = await page.evaluate(() => {
        const b = window.__brumaluz!.baile!() as unknown as { nascimento: { x: number; z: number }; h: number };
        return { x: b.nascimento.x, z: b.nascimento.z - 4, y: b.h + 1 };
      });
      const yaw = 0.6;
      /** Um rumo no espaço dela (x para a direita, z para a frente): a câmera `__pes` gira junto. */
      const rumo = (x: number, y: number, z: number): V3 => [x, y, z];
      const feminina = aplicarCorpo(antes as never, 'feminino');
      const vestir = async (a: unknown) => {
        // (troca a fantasia duas vezes: o boneco se refaz, com a vassoura e o lençol da versão)
        await page.evaluate((a) => window.__brumaluz!.personagem!.definir({ ...(a as object), fantasia: undefined } as never), a);
        await page.waitForTimeout(300);
        await page.evaluate((a) => window.__brumaluz!.personagem!.definir(a as never), a);
        await page.waitForTimeout(500);
      };
      if (quer('vassoura')) {
        const pasta = pastaDe('vassoura');
        mkdirSync(pasta, { recursive: true });
        const tri: Record<string, number> = {};
        const bruxinha = { ...feminina, fantasia: { id: 'bruxinha-festa', cor: 0 } };
        const longe = tela === 'empe' ? 5.2 : 4.2;
        for (const v of VERSOES.vassoura) {
          await page.evaluate(() => window.__brumaluz!.baileVassoura!(false));
          await usar(page, 'vassoura', v);
          await criancaEm(page, n.x, n.y, n.z, yaw);
          await vestir(bruxinha);
          await page.waitForTimeout(1500);
          await page.evaluate(() => window.__brumaluz!.baileVassoura!(true));
          await page.waitForTimeout(800);
          tri[v] = await triangulosDoBoneco(page, 'vassoura');
          for (const [h, nome] of [
            [DIA, 'dia'],
            [NOITE, 'noite'],
          ] as const) {
            await hora(page, h);
            await criancaEm(page, n.x, n.y, n.z, yaw);
            // de 3/4 pela frente, um tico de cima
            await camera(page, '__pes', { d: rumo(longe * 0.55, 1.7, longe * 0.85), a: [0, 0.65, 0], fov: 0.9 });
            await foto(pasta, `${v}-parada-${nome}`, 2000);
          }
          await hora(page, DIA);
          // de lado (a silhueta da vassoura inteira; andando, o jogo vira a criança para longe da
          // câmera de lado, então parada)
          await criancaEm(page, n.x, n.y, n.z, yaw);
          // (um tico pela frente: bem de lado, o cabelo tapa o rosto)
          await camera(page, '__pes', { d: rumo(-longe * 0.92, 1.0, longe * 0.3), a: [0, 0.6, 0], fov: 0.9 });
          await foto(pasta, `${v}-de-lado-dia`, 1300);
          // de perto, de 3/4 pela frente (as mãos no cabo e a palha)
          await criancaEm(page, n.x, n.y, n.z, yaw);
          await camera(page, '__pes', { d: rumo(2.0, 1.55, 2.6), a: [0, 0.8, 0], fov: 0.8 });
          await foto(pasta, `${v}-de-perto-dia`, 1500);
          // pela câmera do jogo, andando (de costas, como a criança vê)
          await solta(page);
          await criancaEm(page, n.x, n.y, n.z, yaw, 0.3, false);
          await page.keyboard.down('KeyW');
          await foto(pasta, `${v}-jogo-andando-dia`, 1600);
          await page.keyboard.up('KeyW');
        }
        triangulos.vassoura = tri;
        await page.evaluate(() => window.__brumaluz!.baileVassoura!(false));
        await usar(page, 'vassoura', 'hoje');
        await prancha(browser, pasta, 'vassoura', VERSOES.vassoura, ['parada-dia', 'parada-noite', 'de-lado-dia', 'de-perto-dia', 'jogo-andando-dia'], LEGENDAS.vassoura);
      }

      // ---------------------------------------------------------------- M5, o fantasminha
      if (quer('fantasminha')) {
        const pasta = pastaDe('fantasminha');
        mkdirSync(pasta, { recursive: true });
        const tri: Record<string, number> = {};
        const fantasminha = { ...antes, fantasia: { id: 'fantasminha-festa', cor: 0 } };
        for (const v of VERSOES.fantasminha) {
          await usar(page, 'fantasminha', v);
          await criancaEm(page, n.x, n.y, n.z, yaw);
          await vestir(fantasminha);
          await page.waitForTimeout(1500);
          tri[v] = await triangulosDoBoneco(page);
          for (const [h, nome] of [
            [DIA, 'dia'],
            [NOITE, 'noite'],
          ] as const) {
            await hora(page, h);
            await criancaEm(page, n.x, n.y, n.z, yaw);
            // de frente, o corpo inteiro (como de longe)
            await camera(page, '__pes', { d: rumo(0.4, 1.3, 3.6), a: [0, 0.75, 0], fov: 0.8 });
            await foto(pasta, `${v}-frente-${nome}`, 2000);
          }
          await hora(page, DIA);
          await criancaEm(page, n.x, n.y, n.z, yaw);
          // de perto, o rosto de frente
          await camera(page, '__pes', { d: rumo(0.3, 1.45, 2.7), a: [0, 1.05, 0], fov: 0.7 });
          await foto(pasta, `${v}-de-perto-dia`, 1500);
          // de lado e de costas (de novo no lugar a cada foto: a câmera de foto vira o boneco)
          await criancaEm(page, n.x, n.y, n.z, yaw);
          // (um tico pela frente: bem de lado, o cabelo e o capuz tapam o rosto)
          await camera(page, '__pes', { d: rumo(-3.2, 1.3, 1.1), a: [0, 0.75, 0], fov: 0.8 });
          await foto(pasta, `${v}-de-lado-dia`, 1200);
          await criancaEm(page, n.x, n.y, n.z, yaw);
          await camera(page, '__pes', { d: rumo(-0.6, 1.4, -3.4), a: [0, 0.75, 0], fov: 0.8 });
          await foto(pasta, `${v}-de-costas-dia`, 1200);
          // de longe, de 3/4 (lê como fantasminha de longe?)
          await criancaEm(page, n.x, n.y, n.z, yaw);
          await camera(page, '__pes', { d: rumo(4.5, 2.6, 7.5), a: [0, 0.7, 0], fov: 0.8 });
          await foto(pasta, `${v}-de-longe-dia`, 1200);
        }
        triangulos.fantasminha = tri;
        await solta(page);
        await page.evaluate((a) => window.__brumaluz!.personagem!.definir({ ...(a as object), fantasia: undefined } as never), antes);
        await usar(page, 'fantasminha', 'hoje');
        await prancha(browser, pasta, 'fantasminha', VERSOES.fantasminha, ['frente-dia', 'frente-noite', 'de-perto-dia', 'de-lado-dia', 'de-costas-dia', 'de-longe-dia'], LEGENDAS.fantasminha);
      }
      mkdirSync(PASTA, { recursive: true });
      let anterior: Record<string, unknown> = {};
      try {
        anterior = JSON.parse(readFileSync(`${PASTA}/triangulos.json`, 'utf8'));
      } catch {
        // primeira vez
      }
      writeFileSync(`${PASTA}/triangulos.json`, JSON.stringify({ ...anterior, ...triangulos }, null, 2));
      await page.context().close();
    });
});
