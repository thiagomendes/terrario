import { expect, test, type Browser, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { criarMundo, TAMANHOS, type Tamanho } from './guia-palco';
import { fotoSemPiscar } from './sem-piscar';

/**
 * A largura da carinha para a mãozinha da n10 aparecer, a mesma de `CARINHA_NA_TELA`
 * (`src/ui/alma/dicaToque.ts`: aquele módulo puxa o desenho do jogo e não carrega no Playwright).
 */
const CARINHA_NA_TELA = 40;

/**
 * Spec 027, parte 3 (T36): as missões n9 (Volta de vassoura) e n10 (Tchau, fantasminhas!) no jogo
 * de verdade (Noite das Fantasias, semente 1337, com a n1 a n8 feitas: as duas abertas).
 *
 * - **A conferência** (sempre; em pé e deitado):
 *   - n9: de vassoura, passando pelos três arcos (a rua e a praça), cada um acende, pisca e conta,
 *     e a missão fecha; a pé, o arco não acende.
 *   - n10: sentada no trem, na passagem do túnel, a mãozinha da dica toca no fantasminha (sem
 *     palavras); um toque de verdade na tela é o tchau: o fantasminha acena de volta na hora e o
 *     núcleo conta o embarque (a dica some). Fora da passagem, o toque não manda nada.
 * - **As fotos** (só com `FOTOS_VOLTAS`, com `E2E_MODO_TESTE=0`): o quadro de missões com a n9 e
 *   a n10, o arco que pisca com a criança de vassoura dentro (de dia e de noite), a mãozinha no
 *   fantasminha e o fantasminha acenando de volta, em `capturas-027/parte3/t36/<tela>`:
 *
 *   E2E_MODO_TESTE=0 E2E_ENV="-e FOTOS_VOLTAS=empe,deitado,pc" scripts/e2e-gpu.sh e2e/voltas-027.spec.ts --workers 1 --trace off
 */
declare const process: { env: Record<string, string | undefined> };
const FOTOS = (process.env.FOTOS_VOLTAS ?? '').split(',').filter(Boolean) as Tamanho[];
const PASTA = process.env.VOLTAS_PASTA ?? 'capturas-027/parte3/t36';
const DIA = 0.42;
const NOITE = 0.96;
const ATE_N8 = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8'];
type V3 = [number, number, number];
interface Arco {
  x: number;
  y: number;
  z: number;
  eixo: 'x' | 'z';
  meia: number;
}
interface Trem {
  saida: V3;
  estacao: { x0: number; x1: number; z0: number; z1: number; y: number };
}

async function abrir(browser: Browser, tamanho: Tamanho, id: string, nitido = false): Promise<Page> {
  const page = await (await browser.newContext(TAMANHOS[tamanho])).newPage();
  page.on('pageerror', (e) => console.log(`erro na página: ${String(e)}`));
  await page.addInitScript(() => {
    try {
      localStorage.setItem('terrario:config', JSON.stringify({ distancia: 4, mostrarFps: false, mostrarAtalhos: false, qualidade: 'alta' }));
    } catch {
      // sem armazenamento
    }
  });
  await criarMundo(page, id, 'noite-das-fantasias', { alma: { local: { feitas: ATE_N8 } } }, 1337);
  await page.goto(`/?mundo=${id}${tamanho === 'pc' && nitido ? '&escala=1' : ''}`);
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 240_000 });
  await page.evaluate((h) => {
    document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
    const e = window.__brumaluz!;
    e.pausarDia = true;
    e.hora = h;
    e.definirClima?.('limpo');
    (window as unknown as { __almaUi?: { hud: { fechar(): void } } }).__almaUi?.hud.fechar();
    // a câmera das fotos: solta, num lugar e olhando um ponto
    const w = window as unknown as { __camVoltas: { p: number[]; a: number[]; fov: number } | null };
    w.__camVoltas = null;
    const scene = e.cenaBabylon!();
    scene.onBeforeCameraRenderObservable.add((cam) => {
      const f = w.__camVoltas;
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
    // a foto no quadro certo (desenhando por software, um quadro leva segundos): com `__congelar`
    // armado, o primeiro quadro desenhado com o arco pulsando (ou o fantasminha acenando de volta,
    // ou, na passagem, a mãozinha da dica) é copiado para uma tela por cima da do jogo até
    // `__retomar()` (o jogo segue por baixo). A mãozinha é da página: vai junto, copiada
    const g = window as unknown as {
      __congelar: 'arco' | 'tchau' | 'dica' | null;
      __congelado: boolean;
      __retomar: (() => void) | null;
    };
    g.__congelar = null;
    g.__congelado = false;
    g.__retomar = null;
    const motor = scene.getEngine() as unknown as {
      getRenderingCanvas(): HTMLCanvasElement;
      onEndFrameObservable: { add(f: () => void): void };
      getHardwareScalingLevel(): number;
      setHardwareScalingLevel(n: number): void;
    };
    // (na n10, em pé, fora da passagem a tela desenha em resolução baixa, com quadros curtos, para
    // chegar nela logo; na passagem, na resolução cheia, e só um quadro cheio vira a foto. Deitado
    // e no computador, o quadro não fica mais curto em resolução baixa: `__rapida` fica desligado)
    let escalaCheia: number | null = null;
    const escala = (rapida: boolean) => {
      if (!(window as unknown as { __rapida?: boolean }).__rapida) rapida = false;
      escalaCheia ??= motor.getHardwareScalingLevel();
      const n = rapida ? escalaCheia * 3 : escalaCheia;
      if (motor.getHardwareScalingLevel() !== n) motor.setHardwareScalingLevel(n);
    };
    // (o que o quadro mostra é conferido logo antes de desenhar, com a câmera do jogo: desenhando
    // por software, no fim do quadro já se passaram segundos e a passagem pode ter acabado)
    let noQuadro: string | null = null;
    scene.onBeforeCameraRenderObservable.add(() => {
      const c = g.__congelar;
      if (!c) return;
      const cheia = escalaCheia === null || motor.getHardwareScalingLevel() === escalaCheia;
      // (na n10, o fantasminha tem que aparecer: na tela, acima da barra de baixo)
      // (e nada na frente dele: o primeiro que a linha da câmera até ele acerta está no fantasminha)
      const naVista = () => {
        const q = e.baileTchau?.()?.ponto;
        const t = q && e.telaDoPonto?.(q[0], q[1], q[2]);
        if (!t || t.x < innerWidth * 0.08 || t.x > innerWidth * 0.92 || t.y < innerHeight * 0.1 || t.y > innerHeight * 0.8) return false;
        const r = motor.getRenderingCanvas().getBoundingClientRect();
        const m = motor as unknown as { getRenderWidth(): number; getRenderHeight(): number };
        const s = scene as unknown as {
          activeCamera: { globalPosition: { x: number; y: number; z: number } } | null;
          pick(x: number, y: number, f: (n: { isVisible: boolean; isEnabled(): boolean; visibility: number }) => boolean): { hit: boolean; distance: number } | null;
        };
        const c = s.activeCamera?.globalPosition;
        if (!c) return false;
        const d = Math.hypot(q[0] - c.x, q[1] - c.y, q[2] - c.z);
        // (o `pick` divide pela escala do desenho: o ponto vai na escala da página)
        const k = motor.getHardwareScalingLevel();
        const p = s.pick(((t.x - r.left) / r.width) * m.getRenderWidth() * k, ((t.y - r.top) / r.height) * m.getRenderHeight() * k, (n) => n.isVisible && n.isEnabled() && n.visibility > 0);
        (window as unknown as { __tapou?: string }).__tapou = p?.hit ? `${(p as unknown as { pickedMesh?: { name: string } }).pickedMesh?.name} a ${p.distance.toFixed(2)} de ${d.toFixed(2)}` : '-';
        return !p?.hit || p.distance > d - 0.45;
      };
      const ok =
        c === 'arco'
          ? !!e.baileArcos?.()?.arcos.some((a) => a.pulsando)
          : c === 'dica'
            ? !!e.baileTchau?.() && e.dicaBaile?.()?.chave === 'tchau' && naVista()
            : // (3ª revisão: o aceno de volta já sem a mãozinha, que some com o tchau aceito)
              (e.baileTrem?.()?.respondendo.length ?? 0) > 0 && e.dicaBaile?.()?.chave !== 'tchau' && (!!w.__camVoltas || naVista());
      noQuadro = ok && (c === 'arco' || cheia) ? c : null;
      // (para o relatório, se nenhum quadro pegar: os quadros desenhados na passagem)
      const tc = e.baileTchau?.();
      if (c !== 'arco' && tc) {
        const q = tc.ponto;
        const t = e.telaDoPonto?.(q[0], q[1], q[2]);
        const w = window as unknown as { __naPassagem?: string[] };
        const lente = (scene as unknown as { activeCamera: { globalPosition: { x: number; y: number; z: number } } | null }).activeCamera?.globalPosition;
        const pes = e.jogadorPes?.();
        const daLente = lente && pes ? Math.hypot(lente.x - pes[0], lente.y - pes[1], lente.z - pes[2]).toFixed(2) : '?';
        (w.__naPassagem ??= []).push(
          `${(performance.now() / 1000).toFixed(1)}s ${c} dica=${e.dicaBaile?.()?.chave ?? '-'} resp=${e.baileTrem?.()?.respondendo.length ?? 0} tela=${t ? `${Math.round(t.x)},${Math.round(t.y)}` : 'fora'} vista=${naVista()} escala=${motor.getHardwareScalingLevel()} lente=${daLente} tapou=${(window as unknown as { __tapou?: string }).__tapou ?? '?'}`,
        );
      }
    });
    motor.onEndFrameObservable.add(() => {
      const c = g.__congelar;
      const pegou = !!c && noQuadro === c;
      noQuadro = null;
      if (c === 'dica' || c === 'tchau') escala(!pegou && !e.baileTchau?.());
      else if (escalaCheia !== null) escala(false);
      if (!pegou) return;
      g.__congelar = null;
      g.__congelado = true;
      // (portão visual da parte 3, n10: a carinha do fantasminha da saída neste quadro, em px² na
      // tela, e quanto da mãozinha da dica cai em cima dela)
      const saida = e.baileTrem?.()?.saida;
      if (saida) {
        const cs = saida.carinha.slice(1).map((q) => e.telaDoPonto?.(q[0], q[1], q[2]) ?? null);
        const ok4 = cs.every((t) => !!t);
        const [a, b, c2, d] = cs as { x: number; y: number }[];
        const area = ok4 ? Math.abs((a.x * b.y - b.x * a.y + b.x * d.y - d.x * b.y + d.x * c2.y - c2.x * d.y + c2.x * a.y - a.x * c2.y) / 2) : 0;
        const mao = document.querySelector<HTMLElement>('[data-dica-toque].guia-mao.mostra')?.getBoundingClientRect();
        let sobre = 0;
        if (ok4 && mao) {
          const xs = cs.map((t) => t!.x);
          const ys = cs.map((t) => t!.y);
          const lw = Math.min(mao.right, Math.max(...xs)) - Math.max(mao.left, Math.min(...xs));
          const lh = Math.min(mao.bottom, Math.max(...ys)) - Math.max(mao.top, Math.min(...ys));
          sobre = lw > 0 && lh > 0 ? lw * lh : 0;
        }
        // (e a largura, de uma bochecha à outra embaixo: a conta do jogo para a mãozinha aparecer)
        const largura = ok4 ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
        (window as unknown as { __carinha?: unknown }).__carinha = { area: Math.round(area), largura: Math.round(largura), maoSobre: Math.round(sobre), comMao: !!mao };
      }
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
      // (a mãozinha e a onda da dica como estavam neste quadro; as de verdade somem até retomar)
      const dica = [...document.querySelectorAll<HTMLElement>('[data-dica-toque]')];
      const copias = dica.map((el) => el.cloneNode(true) as HTMLElement);
      for (const el of copias) el.removeAttribute('data-dica-toque');
      // (a cópia recomeçaria a animação do zero, ainda apagada: a mãozinha fica parada e acesa no
      // dedo, como no meio da animação; só a que está mostrando: a das outras dicas, guardada no
      // canto, acendia lá em cima à esquerda)
      for (const el of copias)
        if (el.classList.contains('guia-mao') && el.classList.contains('mostra'))
          Object.assign(el.style, { animation: 'none', opacity: '1', transform: 'translate(var(--x), var(--y))' });
      document.body.append(...copias);
      for (const el of dica) el.style.visibility = 'hidden';
      g.__retomar = () => {
        g.__retomar = null;
        copia.remove();
        for (const el of copias) el.remove();
        for (const el of dica) el.style.visibility = '';
      };
    });
  }, DIA);
  await page.addStyleTag({ content: '.toast-area, .dica-mira { display: none !important; }' });
  await page.waitForFunction(() => !!window.__brumaluz!.baileEstado?.(), undefined, { timeout: 60_000 });
  return page;
}

const arcos = (page: Page) => page.evaluate(() => window.__brumaluz!.baile!()!.passeios.arcos as unknown as Arco[]);
const feitas = (page: Page) =>
  page.evaluate(() => (window as unknown as { __almaUi: { vista(): { feitas: string[] } | null } }).__almaUi.vista()?.feitas ?? []);
const eventos = (page: Page) => page.evaluate(() => window.__brumaluz!.eventosVoltas ?? []);

/** Anda (de passinho em passinho) de um lado do arco ao outro, por dentro do vão. */
async function passarNoArco(page: Page, a: Arco, dx = 0) {
  await page.evaluate(
    async ({ a, dx }) => {
      const e = window.__brumaluz!;
      const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
      for (let dz = -2.6; dz <= 2.6 + 1e-9; dz += 0.4) {
        e.teleportar!(a.x + dx, a.z + dz, a.y + 0.05);
        await espera(160);
      }
    },
    { a, dx },
  );
  await page.waitForTimeout(800);
}

for (const tela of ['empe', 'deitado'] as const)
  test(`n9 (${tela}): de vassoura, os três arcos acendem, piscam e contam; a pé, nada`, async ({ browser }) => {
    test.setTimeout(600_000);
    const page = await abrir(browser, tela, `voltas-027-n9-${tela}`);
    const as = await arcos(page);
    expect(as).toHaveLength(3);
    // a pé, o arco não acende
    await passarNoArco(page, as[0]);
    expect((await eventos(page)).filter((e) => e.e === 'baileArco')).toEqual([]);
    expect((await page.evaluate(() => window.__brumaluz!.baileArcos!()!)).arcos.every((a) => !a.aceso)).toBe(true);
    // de vassoura: cada arco acende para todos, pisca e conta (uma vez)
    await page.evaluate(() => window.__brumaluz!.baileVassoura!(true));
    await page.waitForTimeout(1200);
    for (const [i, a] of as.entries()) {
      await passarNoArco(page, a);
      await expect
        .poll(async () => (await eventos(page)).filter((e) => e.e === 'baileArco' && e.i === i && e.conta).length, { timeout: 10_000 })
        .toBe(1);
      const vistos = await page.evaluate((i) => window.__brumaluz!.baileArcos!()!.arcos[i], i);
      expect(vistos).toMatchObject({ visivel: true, aceso: true });
    }
    // passar de novo num arco aceso: ele pisca na tela (os quadros com o arco pulsando) e não conta
    const pulsou = await page.evaluate(async (a) => {
      const e = window.__brumaluz!;
      let n = 0;
      const olhar = async (ms: number) => {
        const ini = performance.now();
        while (performance.now() - ini < ms) {
          await new Promise((r) => requestAnimationFrame(r));
          if (e.baileArcos!()!.arcos.some((q) => q.pulsando)) n++;
        }
      };
      for (let dz = -2.6; dz <= 2.6 + 1e-9; dz += 0.4) {
        e.teleportar!(a.x - 1, a.z + dz, a.y + 0.05);
        await olhar(160);
      }
      await olhar(1500);
      return n;
    }, as[2]);
    expect(pulsou).toBeGreaterThan(0);
    expect((await eventos(page)).filter((e) => e.e === 'baileArco' && e.conta).length).toBe(3);
    await expect.poll(() => feitas(page), { timeout: 20_000 }).toContain('n9');
    await page.context().close();
  });

/** A criança no trem: na plataforma, senta, e espera a passagem do túnel (a tela diz). */
async function noTunel(page: Page): Promise<number> {
  const trem = await page.evaluate(() => window.__brumaluz!.baile!()!.passeios.trem as unknown as Trem);
  await page.evaluate(([x, y, z]) => window.__brumaluz!.teleportar!(x, z, y), trem.saida);
  await page.waitForFunction(() => window.__brumaluz!.baileTrem?.()?.visivel === true, undefined, { timeout: 120_000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.__brumaluz!.bailePasseios!.sentar(0));
  await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 20_000 });
  // fora da passagem, um toque não manda nada
  const antes = await page.evaluate(() => window.__brumaluz!.tchausMandados ?? 0);
  await tocarNaTela(page);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.__brumaluz!.tchausMandados ?? 0)).toBe(antes);
  await page.waitForFunction(() => !!window.__brumaluz!.baileTchau?.(), undefined, { timeout: 60_000, polling: 50 });
  return (await page.evaluate(() => window.__brumaluz!.baileTchau!()!.vez)) as number;
}
/** Um toque de verdade no meio da tela (o dedo no celular, o clique no computador). */
async function tocarNaTela(page: Page) {
  const [w, h] = await page.evaluate(() => [innerWidth, innerHeight]);
  const toque = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
  if (toque) await page.touchscreen.tap(w / 2, h * 0.42);
  else await page.mouse.click(w / 2, h * 0.42);
}

for (const tela of ['empe', 'deitado'] as const)
  test(`n10 (${tela}): no túnel, a mãozinha toca no fantasminha; o toque é o tchau, ele acena de volta e conta`, async ({ browser }) => {
    test.setTimeout(600_000);
    const page = await abrir(browser, tela, `voltas-027-n10-${tela}`);
    const vez = await noTunel(page);
    // a passagem é a que a criança vê: o boneco dela, onde a tela o desenha, está na reta do
    // túnel (do vão da entrada ao da saída, com a folga da passagem)
    const { tunel, trilho } = await page.evaluate(
      () =>
        window.__brumaluz!.baile!()!.passeios.trem as unknown as {
          tunel: { x0: number; x1: number };
          trilho: { cz: number; raio: number };
        },
    );
    const onde = (await page.evaluate(() => window.__brumaluz!.bailePasseios!.lugar()))!;
    expect(onde.x).toBeGreaterThanOrEqual(tunel.x0 - 3.5);
    expect(onde.x).toBeLessThanOrEqual(tunel.x1 + 3.5);
    expect(Math.abs(onde.z - (trilho.cz + trilho.raio))).toBeLessThan(1.2);
    // a dica: só a mãozinha, no fantasminha (sem palavras)
    await expect.poll(() => page.evaluate(() => window.__brumaluz!.dicaBaile?.()?.chave ?? null), { timeout: 5_000, intervals: [50] }).toBe('tchau');
    expect(await page.evaluate(() => window.__brumaluz!.dicaBaile!()!.texto)).toBe('');
    expect(await page.locator('.dica-toque.mostra').count()).toBe(0);
    await tocarNaTela(page);
    // na hora, na tela: o fantasminha acena de volta; o núcleo conta o embarque
    // (portão visual da parte 3: e é o da saída do túnel, de frente para o trem, o 3)
    await expect.poll(() => page.evaluate(() => window.__brumaluz!.baileTrem!()!.respondendo), { timeout: 3_000, intervals: [30] }).toContain(3);
    await expect
      .poll(async () => (await eventos(page)).filter((e) => e.e === 'baileTchau' && e.conta).length, { timeout: 10_000 })
      .toBe(1);
    expect(await page.evaluate(() => window.__brumaluz!.baileEstado!()!.tv)).toBe(vez);
    // contou: a dica some (o tchau desta volta já foi)
    await expect.poll(() => page.evaluate(() => window.__brumaluz!.dicaBaile?.()?.chave ?? null), { timeout: 5_000 }).not.toBe('tchau');
    await page.context().close();
  });

// a mãozinha fica na tela na passagem (sem tocar): quanto tempo, quadro a quadro, da janela inteira
// (portão visual da parte 3, a n10: e só com o fantasminha à vista, como a tela de verdade: na
// tela, longe da beira, e nada entre a lente e ele, nem o morro de blocos nem a parede do túnel)
for (const tela of ['empe', 'deitado', 'pc'] as const)
  test(`n10 (${tela}): numa passagem sem toque, a mãozinha fica na tela, sem piscar, e só com o fantasminha à vista`, async ({ browser }) => {
    test.setTimeout(600_000);
    const page = await abrir(browser, tela, `voltas-027-mao-${tela}`);
    await page.evaluate(() => {
      const e = window.__brumaluz!;
      const w = window as unknown as {
        __mao: {
          janela: number;
          mao: number;
          trocas: number;
          antes: boolean;
          t0: number | null;
          fim: boolean;
          debaixo: string[];
          noTunel: number;
          vista: number;
          semVista: string[];
          vistoEm: number;
        };
      };
      w.__mao = { janela: 0, mao: 0, trocas: 0, antes: false, t0: null, fim: false, debaixo: [], noTunel: 0, vista: 0, semVista: [], vistoEm: -Infinity };
      // (à vista como na conferência da foto: o meio dele de 8% a 92% de lado a lado e de 10% a 80%
      // de cima para baixo, e a primeira coisa que a linha da lente acerta é ele mesmo)
      let tapou = '';
      const aVista = (q: [number, number, number]) => {
        const t = e.telaDoPonto?.(q[0], q[1], q[2]);
        if (!t || t.x < innerWidth * 0.08 || t.x > innerWidth * 0.92 || t.y < innerHeight * 0.1 || t.y > innerHeight * 0.8) return false;
        const s = e.cenaBabylon!() as unknown as {
          activeCamera: { globalPosition: { x: number; y: number; z: number } } | null;
          getEngine(): { getRenderingCanvas(): HTMLCanvasElement; getRenderWidth(): number; getRenderHeight(): number; getHardwareScalingLevel(): number };
          pick(x: number, y: number, f: (n: { isVisible: boolean; isEnabled(): boolean; visibility: number }) => boolean): { hit: boolean; distance: number; pickedMesh?: { name: string } } | null;
        };
        const c = s.activeCamera?.globalPosition;
        if (!c) return false;
        const m = s.getEngine();
        const r = m.getRenderingCanvas().getBoundingClientRect();
        const d = Math.hypot(q[0] - c.x, q[1] - c.y, q[2] - c.z);
        // (o `pick` divide pela escala do desenho: o ponto vai na escala da página)
        const k = m.getHardwareScalingLevel();
        const p = s.pick(((t.x - r.left) / r.width) * m.getRenderWidth() * k, ((t.y - r.top) / r.height) * m.getRenderHeight() * k, (n) => n.isVisible && n.isEnabled() && n.visibility > 0);
        // (o que tapa, para o relato quando a mão aparece sem ele à vista)
        tapou = p?.hit ? `${p.pickedMesh?.name} a ${p.distance.toFixed(2)} de ${d.toFixed(2)}` : '';
        return !p?.hit || p.distance > d - 0.45;
      };
      // (portão visual da parte 3: a mãozinha e o fantasminha ficavam embaixo do controle de andar,
      // em pé, e da barra, deitado: nenhum dos dois em cima dos controles nem da barra)
      const controles = () =>
        [...document.querySelectorAll<HTMLElement>('[data-toque] .joystick, [data-toque] .botoes > *, .barra')]
          .filter((el) => !el.closest('[hidden]'))
          .map((el) => el.getBoundingClientRect())
          .filter((r) => r.width > 0 && r.height > 0);
      const trem = e.baile!()!.passeios.trem as unknown as { tunel: { x0: number; x1: number } };
      let ultimo = performance.now();
      let pesAntes = NaN;
      let semTchauDesde = 0;
      e.cenaBabylon!().onAfterRenderObservable.add(() => {
        const agora = performance.now();
        const dt = (agora - ultimo) / 1000;
        ultimo = agora;
        const m = w.__mao;
        if (m.fim) return;
        // (a passagem dela sentada: a que começa com ela no lugar e acaba quando a janelinha fica
        // para trás; um quadro sem ela, com a máquina carregada, não acaba a conta)
        const tc = e.bailePasseios!.noLugar() ? e.baileTchau?.() : null;
        if (!tc) {
          if (m.t0 !== null && agora - semTchauDesde > 300) m.fim = true;
          return;
        }
        semTchauDesde = agora;
        m.t0 ??= agora;
        const com = e.dicaBaile?.()?.chave === 'tchau';
        m.janela += dt;
        if (com) m.mao += dt;
        const visto = aVista(tc.ponto);
        if (visto) {
          m.vista += dt;
          m.vistoEm = agora;
        }
        // (a mãozinha espera 400 ms onde estava com ele tapado um instante; mais que isso, ela some)
        if (com && agora - m.vistoEm > 500 && m.semVista.length < 6) {
          const t = e.telaDoPonto?.(tc.ponto[0], tc.ponto[1], tc.ponto[2]);
          m.semVista.push(`${((agora - m.t0) / 1000).toFixed(1)} s em ${t ? `${Math.round(t.x)},${Math.round(t.y)}` : 'fora'}${tapou ? ` (${tapou})` : ''}`);
        }
        if (com !== m.antes && m.janela > dt) m.trocas++;
        m.antes = com;
        const cx = controles();
        // (a mão como está na tela, a cada quadro: parada e também chegando e indo embora)
        const mao = document.querySelector('.guia-mao.mostra');
        if (com && mao) {
          const r = mao.getBoundingClientRect();
          if (cx.some((c) => r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top))
            m.debaixo.push(`mão ${Math.round(r.left)},${Math.round(r.top)}`);
        }
        // (o fantasminha, com ela dentro do túnel, onde ele aparece pela janelinha, enquanto ele
        // ainda não ficou para trás dela: passado, ele sai da tela pela beira de baixo, do lado da
        // câmera, como tudo que passa rente ao trem, e cruza a barra no caminho)
        const p = e.jogadorPes!();
        const rumo = Math.sign(p[0] - pesAntes);
        pesAntes = p[0];
        if (p[0] > trem.tunel.x0 && p[0] < trem.tunel.x1) {
          m.noTunel++;
          const t = e.telaDoPonto?.(tc.ponto[0], tc.ponto[1], tc.ponto[2]);
          const naFrente = !rumo || (tc.ponto[0] - p[0]) * rumo > 0;
          if (naFrente && t && cx.some((c) => t.x > c.left && t.x < c.right && t.y > c.top && t.y < c.bottom))
            m.debaixo.push(`fantasminha ${Math.round(t.x)},${Math.round(t.y)}`);
        }
      });
    });
    await noTunel(page);
    await page.waitForFunction(() => (window as unknown as { __mao: { fim: boolean } }).__mao.fim, undefined, { timeout: 30_000, polling: 100 });
    const m = await page.evaluate(
      () =>
        (window as unknown as { __mao: { janela: number; mao: number; trocas: number; debaixo: string[]; noTunel: number; vista: number; semVista: string[] } })
          .__mao,
    );
    console.log(
      `N10 ${tela} mãozinha na passagem: ${m.mao.toFixed(2)} s de ${m.janela.toFixed(2)} s, ${m.trocas} trocas; o fantasminha à vista ${m.vista.toFixed(2)} s; a mão sem ele à vista: ${JSON.stringify(m.semVista)}; ${m.noTunel} quadros no túnel; embaixo dos controles: ${JSON.stringify(m.debaixo.slice(0, 6))}`,
    );
    // (antes do conserto: 1,4 s de 5,4 em pé e 2,6 deitado, piscando 5 ou 6 vezes; depois ela
    // aparecia uma vez e ficava a passagem inteira, mesmo com o fantasminha atrás da parede e do
    // morro, chegando no túnel. Portão visual da parte 3: ela aparece com ele à vista, fica com ele
    // e some quando ele passa: uma vez, sem piscar)
    expect(m.janela).toBeGreaterThan(3);
    // (a mãozinha cabe nele por pelo menos 1 s: em pé, ele fica na esquerda da tela estreita, e a
    // conta da tela, `tremNaTela.test.ts`, dá 1,2 s; deitado e no computador, 2,5 s ou mais. À
    // vista: em pé uns 2,1 s e deitado uns 3,9; no computador, 1,4 a 1,6 s: depois ele passa por
    // trás da viga do túnel, que a conta da tela não vê)
    expect(m.vista).toBeGreaterThan(tela === 'pc' ? 1.3 : 1.5);
    expect(m.mao).toBeGreaterThanOrEqual(1);
    expect(m.semVista).toEqual([]);
    expect(m.trocas).toBeLessThanOrEqual(2);
    expect(m.noTunel).toBeGreaterThan(0);
    expect(m.debaixo).toEqual([]);
    await page.context().close();
  });

// ------------------------------------------------------------------------------ as fotos
for (const tela of FOTOS)
  test(`fotos da n9 e da n10 (${tela})`, async ({ browser }) => {
    test.setTimeout(1_800_000);
    const page = await abrir(browser, tela, `voltas-027-fotos-${tela}`, true);
    const pasta = `${PASTA}/${tela === 'pc' ? 'computador' : tela}`;
    mkdirSync(pasta, { recursive: true });
    const foto = async (nome: string, espera = 1500) => {
      await page.waitForTimeout(espera);
      await fotoSemPiscar(page, `${pasta}/${nome}.jpg`);
      console.log(`FOTO ${pasta}/${nome}`);
    };
    const camera = (p: V3 | null, a: V3 = [0, 0, 0], fov = 0.9) =>
      page.evaluate(({ p, a, fov }) => ((window as unknown as { __camVoltas: unknown }).__camVoltas = p ? { p, a, fov } : null), { p, a, fov });
    const congelar = async (o: 'arco' | 'tchau' | 'dica') => {
      await page.evaluate((o) => {
        const g = window as unknown as { __congelar: string | null; __congelado: boolean; __carinha?: unknown };
        g.__congelado = false;
        g.__carinha = null;
        g.__congelar = o;
      }, o);
    };
    const congelado = (timeout = 120_000) =>
      page
        .waitForFunction(() => (window as unknown as { __congelado: boolean }).__congelado, undefined, { timeout, polling: 50 })
        .then(
          () => true,
          () => false,
        );
    const retomar = () => page.evaluate(() => (window as unknown as { __retomar: (() => void) | null }).__retomar?.());

    // o quadro de missões, com a n9 e a n10 abertas (o pedido da roda, sem rodar a roleta: com a
    // sombra e o brilho desenhando por software, cada passo da roleta leva minutos; a roleta é
    // conferida em `alma.spec.ts`)
    await page.evaluate(() => window.dispatchEvent(new Event('brumaluz:missoes')));
    await page.waitForSelector('[data-alma-quadro]', { timeout: 60_000 });
    await foto('quadro', 4000);
    await page.evaluate(() => (window as unknown as { __almaUi?: { hud: { fechar(): void } } }).__almaUi?.hud.fechar());
    await page.waitForTimeout(800);

    // n9: a criança de vassoura passando no arco da praça, que acende e pisca (de 3/4, de fora)
    const as = await arcos(page);
    const a = as[1];
    const longe = tela === 'empe' ? 1.5 : 1;
    await page.evaluate(() => window.__brumaluz!.baileVassoura!(true));
    for (const [h, nome] of [
      [DIA, 'dia'],
      [NOITE, 'noite'],
    ] as const) {
      await page.evaluate((h) => (window.__brumaluz!.hora = h), h);
      await page.evaluate((a) => window.__brumaluz!.teleportar!(a.x - 0.6, a.z - 3, a.y + 0.05), a);
      await camera([a.x + 4.5 * longe, a.y + 2.4, a.z - 6.5 * longe], [a.x - 0.4, a.y + 2, a.z]);
      await page.waitForTimeout(4000);
      // (desenhando por software, um quadro leva mais que a piscada: a passada se repete até um
      // quadro pegar o arco pulsando)
      // (cada passinho espera um quadro desenhado: o jogo manda onde ela está a cada quadro, e
      // um quadro leva segundos)
      const quadros = (n: number) =>
        page.evaluate(
          (n) =>
            new Promise<void>((ok) => {
              const s = window.__brumaluz!.cenaBabylon!();
              let k = 0;
              const o = s.onAfterRenderObservable.add(() => {
                if (++k < n) return;
                s.onAfterRenderObservable.remove(o);
                ok();
              });
            }),
          n,
        );
      let pegou = false;
      for (let vez = 0; vez < 14 && !pegou; vez++) {
        await congelar('arco');
        for (let dz = -3; dz <= 0.01; dz += 1) {
          await page.evaluate(([a, dz]) => window.__brumaluz!.teleportar!(a.x - 0.6, a.z + dz, a.y + 0.05), [a, dz] as const);
          await quadros(1);
        }
        pegou = await congelado(10_000);
        if (pegou) {
          await foto(`n9-arco-${nome}`, 300);
          await retomar();
        }
        // (de novo do lado de fora: a próxima passada conta como entrada)
        await page.evaluate((a) => window.__brumaluz!.teleportar!(a.x - 0.6, a.z - 3, a.y + 0.05), a);
        await quadros(2);
      }
      expect(pegou, `n9-arco-${nome}`).toBe(true);
    }
    await page.evaluate(() => window.__brumaluz!.baileVassoura!(false));
    await page.evaluate((h) => (window.__brumaluz!.hora = h), DIA);
    await camera(null);
    await page.waitForTimeout(1500);

    // n10: no trem, na passagem do túnel: a mãozinha no fantasminha, e o fantasminha acenando de
    // volta depois do toque (a câmera a bordo, a do jogo)
    // (desenhando por software, a passagem leva poucos quadros: a foto é o quadro desenhado na
    // passagem, com a dica, e a do aceno, o quadro desenhado logo depois de um toque; o toque se
    // repete na passagem. Se nenhum quadro pegar, outra volta: o trem dá uma volta por embarque,
    // então ela desce na estação e embarca de novo)
    // (no computador, desenhando por software na resolução cheia, um quadro leva uns 4 s, mais que
    // a passagem inteira, e nem a espera por ela pega a janela: a n10 sai em pé e deitado; na placa
    // de vídeo, nas três telas)
    if (tela === 'pc' && !process.env.E2E_GPU) {
      await page.context().close();
      return;
    }
    // (a festa da missão feita, depois da terceira volta, cobriria o aceno: fica fora das fotos)
    await page.addStyleTag({ content: '[data-alma-festa] { display: none !important; }' });
    const naPassagem = () => page.evaluate(() => !!window.__brumaluz!.baileTchau?.());
    const trem = await page.evaluate(() => window.__brumaluz!.baile!()!.passeios.trem as unknown as Trem);
    const embarcar = async () => {
      await page.waitForFunction(() => !window.__brumaluz!.bailePasseios!.sentado(), undefined, { timeout: 120_000, polling: 200 });
      await page.evaluate(([x, y, z]) => window.__brumaluz!.teleportar!(x, z, y), trem.saida);
      await page.waitForTimeout(1500);
      await page.evaluate(() => window.__brumaluz!.bailePasseios!.sentar(0));
      await page.waitForFunction(() => window.__brumaluz!.bailePasseios!.noLugar(), undefined, { timeout: 120_000, polling: 200 });
      await page.waitForFunction(() => !!window.__brumaluz!.baileTchau?.(), undefined, { timeout: 90_000, polling: 50 });
    };
    await page.evaluate((r) => ((window as unknown as { __rapida: boolean }).__rapida = r), tela === 'empe');
    await congelar('dica');
    let dica = false;
    for (let volta = 0; volta < 6 && !dica; volta++) {
      await embarcar();
      dica = await congelado(30_000);
    }
    const naPassagemLog = () => page.evaluate(() => ((window as unknown as { __naPassagem?: string[] }).__naPassagem ?? []).join('\n'));
    if (!dica) console.log(`QUADROS NA PASSAGEM (${tela}):\n${await naPassagemLog()}`);
    expect(dica, 'n10-dica').toBe(true);
    await foto('n10-dica', 200);
    // (portão visual da parte 3, n10: a carinha à vista na foto, e a mãozinha nunca em cima dela)
    const carinha = () =>
      page.evaluate(() => (window as unknown as { __carinha?: { area: number; largura: number; maoSobre: number; comMao: boolean } }).__carinha ?? null);
    const naDica = await carinha();
    console.log(`CARINHA n10-dica (${tela}): ${JSON.stringify(naDica)}`);
    // (portão visual da parte 3, 2ª rodada: a mãozinha só chega com a carinha grande na tela)
    expect(naDica?.largura ?? 0, 'a carinha na foto da dica').toBeGreaterThanOrEqual(CARINHA_NA_TELA - 1);
    expect(naDica?.maoSobre, 'a mãozinha em cima da carinha').toBe(0);
    await retomar();
    // (o aceno: pela câmera a bordo; se em 2 voltas nenhum quadro pegar o fantasminha acenando à
    // vista, de fora, de frente para ele, do outro lado do trilho e por cima do trem)
    const { tunel, trilho } = await page.evaluate(
      () =>
        window.__brumaluz!.baile!()!.passeios.trem as unknown as {
          tunel: { x0: number; x1: number };
          trilho: { cz: number; raio: number; y: number };
        },
    );
    const zt = trilho.cz + trilho.raio;
    let deFora = false;
    let aceno = false;
    for (let volta = 0; volta < 6 && !aceno; volta++) {
      if (!(await naPassagem())) await embarcar();
      if (volta === 2) {
        const q = await page.evaluate(() => window.__brumaluz!.baileTchau?.()?.ponto ?? null);
        const lado = q && q[2] < zt ? -1 : 1;
        const alvo: V3 = q ? [q[0], q[1] + 0.3, q[2]] : [tunel.x0 - 1.8, trilho.y + 2.3, zt];
        await camera([tunel.x0 - 0.5, trilho.y + 4.5, zt - lado * 5.5 * (tela === 'empe' ? 1.4 : 1)], alvo);
        deFora = true;
      }
      await congelar('tchau');
      while (!aceno && (await naPassagem())) {
        // (portão visual da parte 3, 2ª rodada: como a criança, o toque vem com a mãozinha à
        // vista, e ela só aparece com a carinha grande: o aceno de volta sai com ele grande)
        if (!deFora && !(await page.evaluate(() => window.__brumaluz!.dicaBaile?.()?.chave === 'tchau'))) {
          await page.waitForTimeout(50);
          continue;
        }
        // (no computador, o tchau é o "acenar" da roda: o clique do mouse preso é a mira)
        if (tela === 'pc') await page.evaluate(() => window.__brumaluz!.gestos!.fazer('acenar'));
        else await tocarNaTela(page);
        aceno = await congelado(800);
      }
      aceno ||= await congelado(5_000);
    }
    if (!aceno) console.log(`QUADROS NA PASSAGEM (${tela}):\n${await naPassagemLog()}`);
    expect(aceno, 'n10-tchau').toBe(true);
    await foto(deFora ? 'n10-tchau-de-fora' : 'n10-tchau', 200);
    const noTchau = await carinha();
    console.log(`CARINHA n10-tchau (${tela}): ${JSON.stringify(noTchau)}`);
    if (!deFora) expect(noTchau?.largura ?? 0, 'a carinha na foto do tchau').toBeGreaterThanOrEqual(CARINHA_NA_TELA - 1);
    else expect(noTchau?.area ?? 0, 'a carinha na foto do tchau').toBeGreaterThan(40);
    // (portão visual da parte 3, 3ª revisão: com ele acenando de volta, a mãozinha já sumiu)
    expect(noTchau?.comMao, 'a mãozinha na foto do aceno de volta').toBe(false);
    writeFileSync(`${pasta}/n10-carinha.json`, JSON.stringify({ dica: naDica, tchau: noTchau, deFora }, null, 2));
    await retomar();
    // (e, dado o tchau, a mãozinha some: ela não volta na mesma passagem)
    await page.waitForFunction(() => !window.__brumaluz!.baileTchau?.() || window.__brumaluz!.baileTchau!()!.contou, undefined, { timeout: 15_000, polling: 100 });
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.__brumaluz!.dicaBaile?.()?.chave ?? null), 'a mãozinha depois do tchau').not.toBe('tchau');
    await camera(null);
    await page.context().close();
  });
