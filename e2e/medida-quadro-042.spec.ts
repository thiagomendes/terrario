import { test, type Page } from '@playwright/test';
import { mkdirSync, appendFileSync } from 'node:fs';
import { abrirMundo, assentar, type Tamanho } from './guia-palco';

/**
 * Spec 042 (conferência mais rápida), a medida: quanto o jogo anda por segundo de relógio no
 * navegador de teste. Só com MEDIR_QUADRO=1. Abre os mundos das suítes que caíam por lentidão,
 * fica parado e depois anda, e mede a cada volta do `requestAnimationFrame`:
 * - os quadros por segundo e o intervalo médio do quadro;
 * - o tempo da lógica (`logicaQuadroMs`) e do `scene.render()` (`desenhoQuadroMs`) na linha
 *   principal; o resto do intervalo é a placa (no contêiner, o SwiftShader rasterizando);
 * - a câmera lenta: o tempo de jogo sobre o tempo de relógio com cada teto de passo do laço
 *   (1/30 s, 0,05 s e 0,1 s), e quanto o boneco andou em blocos por segundo de relógio.
 * O caso vem de MEDIR_MODO: o modo de teste em JSON (src/render/modoTeste.ts: escala, leve,
 * desenhoMs) posto no armazenamento da página; sem ele, o jogo como a criança vê (a suíte fica
 * no projeto `jogo`). Cada medida vira uma linha JSON em MEDIR_SAIDA (padrão
 * test-results/medida-quadro-042.jsonl). Não confere nada: é só a régua.
 */
declare const process: { env: Record<string, string | undefined> };
test.skip(!process.env.MEDIR_QUADRO, 'só com MEDIR_QUADRO');
const MODO = process.env.MEDIR_MODO ?? '';
if (MODO)
  test.use({
    storageState: {
      cookies: [],
      origins: [{ origin: 'http://127.0.0.1:4173', localStorage: [{ name: 'terrario:teste', value: MODO }] }],
    },
  });
test.setTimeout(900_000);
const SAIDA = process.env.MEDIR_SAIDA ?? 'test-results/medida-quadro-042.jsonl';
const CASO = process.env.MEDIR_CASO ?? 'hoje';
const SEGUNDOS = Number(process.env.MEDIR_SEGUNDOS ?? 12);

interface Amostra {
  sombra: boolean;
  glow: boolean;
  triangulos: number;
  malhas: number;
  chamadas: number;
  /** Tarefas longas (> 50 ms) na linha principal e a fração do relógio que elas ocuparam. */
  longas: number;
  linhaOcupada: number;
  quadros: number;
  relogioS: number;
  jogo30: number;
  jogo05: number;
  jogo10: number;
  fps: number;
  quadroMs: number;
  logicaMs: number;
  desenhoMs: number;
  escala: number;
  alivio: number;
  canvas: [number, number];
  andouBlocosPorS: number;
}

async function amostrar(page: Page, segundos: number, andar: boolean): Promise<Amostra> {
  return page.evaluate(
    async ({ segundos, andar }) => {
      const e = window.__brumaluz!;
      const p0 = e.jogadorPes!();
      if (andar) {
        // anda em volta (vira um pouco a cada quadro) para não parar numa parede
        e.controleDireto!.mover(1, 0);
      }
      let soma = 0;
      let s30 = 0;
      let s05 = 0;
      let s10 = 0;
      let n = 0;
      let ultimo = -1;
      let caminho = 0;
      let pAnt = p0;
      let yaw = 0;
      // quanto a linha principal ficou ocupada (tarefas longas, acima de 50 ms)
      let ocupadoMs = 0;
      let longas = 0;
      const obs = new PerformanceObserver((l) => {
        for (const x of l.getEntries()) {
          ocupadoMs += x.duration;
          longas++;
        }
      });
      try {
        obs.observe({ type: 'longtask', buffered: false });
      } catch {
        // sem longtask
      }
      const fim = performance.now() + segundos * 1000;
      await new Promise<void>((ok) => {
        const volta = (t: number) => {
          if (ultimo >= 0) {
            const dt = (t - ultimo) / 1000;
            soma += dt;
            s30 += Math.min(dt, 1 / 30);
            s05 += Math.min(dt, 0.05);
            s10 += Math.min(dt, 0.1);
            n++;
          }
          ultimo = t;
          if (andar) {
            const p = e.jogadorPes!();
            caminho += Math.hypot(p[0] - pAnt[0], p[2] - pAnt[2]);
            pAnt = p;
            yaw += 0.02;
            e.apontar!(yaw, 0.32);
          }
          if (t >= fim) ok();
          else requestAnimationFrame(volta);
        };
        requestAnimationFrame(volta);
      });
      if (andar) e.controleDireto!.mover(0, 0);
      obs.disconnect();
      const c = document.querySelector('canvas')!;
      // o que está ligado no desenho (para conferir que o modo leve pegou)
      const cena = (
        e as unknown as {
          cenaBabylon?: () => {
            lights: { shadowEnabled: boolean; getShadowGenerator(): unknown }[];
            effectLayers: { isEnabled: boolean }[];
            getActiveIndices(): number;
            getActiveMeshes(): { length: number };
            getEngine(): { _drawCalls?: { current: number } };
          };
        }
      ).cenaBabylon?.();
      return {
        // (toda luz vem com shadowEnabled; conta só a que tem gerador de sombra)
        sombra: !!cena?.lights.some((l) => l.shadowEnabled && !!l.getShadowGenerator()),
        glow: !!cena?.effectLayers.some((x) => x.isEnabled),
        // o tamanho do desenho, independente dos pixels (do último quadro desenhado)
        triangulos: Math.round((cena?.getActiveIndices() ?? 0) / 3),
        malhas: cena?.getActiveMeshes().length ?? 0,
        chamadas: cena?.getEngine()._drawCalls?.current ?? -1,
        longas,
        linhaOcupada: soma ? ocupadoMs / 1000 / soma : 0,
        quadros: n,
        relogioS: soma,
        jogo30: soma ? s30 / soma : 0,
        jogo05: soma ? s05 / soma : 0,
        jogo10: soma ? s10 / soma : 0,
        fps: soma ? n / soma : 0,
        quadroMs: n ? (soma * 1000) / n : 0,
        logicaMs: e.logicaQuadroMs ?? -1,
        desenhoMs: e.desenhoQuadroMs ?? -1,
        escala: e.escalaResolucao,
        alivio: e.alivioEfeitos ?? 0,
        canvas: [c.width, c.height] as [number, number],
        andouBlocosPorS: soma ? caminho / soma : 0,
      };
    },
    { segundos, andar },
  );
}

function gravar(linha: Record<string, unknown>): void {
  mkdirSync(SAIDA.replace(/\/[^/]*$/, ''), { recursive: true });
  appendFileSync(SAIDA, `${JSON.stringify({ caso: CASO, ...linha })}\n`);
  console.log(`medida: ${JSON.stringify({ caso: CASO, ...linha })}`);
}

/**
 * As fotos da página saem com o mundo (e não só o céu)? Tira `n` fotos seguidas e devolve o
 * desvio do brilho de cada uma (0 a 255): uma foto lisa, só a cor do fundo, dá perto de 0.
 */
async function desviosDasFotos(page: Page, n = 6): Promise<number[]> {
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const png = (await page.screenshot({ type: 'png' })).toString('base64');
    out.push(
      await page.evaluate(async (b64) => {
        const bin = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
        const bmp = await createImageBitmap(new Blob([bin], { type: 'image/png' }));
        const c = new OffscreenCanvas(bmp.width, bmp.height);
        const g = c.getContext('2d')!;
        g.drawImage(bmp, 0, 0);
        const d = g.getImageData(0, 0, bmp.width, bmp.height).data;
        let s = 0;
        let s2 = 0;
        const total = d.length / 4;
        for (let k = 0; k < d.length; k += 4) {
          const y = 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2];
          s += y;
          s2 += y * y;
        }
        const m = s / total;
        return Math.round(Math.sqrt(Math.max(0, s2 / total - m * m)) * 10) / 10;
      }, png),
    );
    await page.waitForTimeout(170);
  }
  return out;
}

async function medirCena(page: Page, cena: string, paginas = 1): Promise<void> {
  // aquece a média móvel da lógica e do desenho (parte de 0)
  await amostrar(page, 4, false);
  gravar({ cena, paginas, momento: 'parado', ...(await amostrar(page, SEGUNDOS, false)) });
  gravar({ cena, paginas, momento: 'andando', ...(await amostrar(page, SEGUNDOS, true)) });
  // andando, para o quadro mudar entre as fotos
  await page.evaluate(() => window.__brumaluz!.controleDireto!.mover(1, 0));
  gravar({ cena, paginas, momento: 'fotos', desvios: await desviosDasFotos(page) });
  await page.evaluate(() => window.__brumaluz!.controleDireto!.mover(0, 0));
}

const CENAS: { cena: string; tema: string; tamanho: Tamanho }[] = [
  { cena: 'vila-neon empe', tema: 'vila-neon', tamanho: 'empe' },
  { cena: 'noite-das-fantasias empe', tema: 'noite-das-fantasias', tamanho: 'empe' },
  { cena: 'doce-reino pc', tema: 'doce-reino', tamanho: 'pc' },
  // cruzadas: o tema e a tela trocados, para separar o custo do tema do da tela
  { cena: 'vila-neon pc', tema: 'vila-neon', tamanho: 'pc' },
  { cena: 'doce-reino empe', tema: 'doce-reino', tamanho: 'empe' },
];

for (const c of CENAS) {
  test(`quadro: ${c.cena}`, async ({ browser }) => {
    const t0 = Date.now();
    const page = await abrirMundo(browser, { id: `medida-${c.tema}`, tema: c.tema, tamanho: c.tamanho });
    await assentar(page);
    gravar({ cena: c.cena, momento: 'abrir', abrirS: (Date.now() - t0) / 1000 });
    await medirCena(page, c.cena);
    await page.context().close();
  });
}

test('quadro: duas páginas na Vila Neon (empe)', async ({ browser }) => {
  const a = await abrirMundo(browser, { id: 'medida-dupla-a', tema: 'vila-neon', tamanho: 'empe' });
  const b = await abrirMundo(browser, { id: 'medida-dupla-b', tema: 'vila-neon', tamanho: 'empe' });
  await Promise.all([assentar(a), assentar(b)]);
  const [ma, mb] = await Promise.all([amostrar(a, SEGUNDOS, true), amostrar(b, SEGUNDOS, true)]);
  gravar({ cena: 'vila-neon empe', paginas: 2, momento: 'andando (a)', ...ma });
  gravar({ cena: 'vila-neon empe', paginas: 2, momento: 'andando (b)', ...mb });
  await a.context().close();
  await b.context().close();
});
