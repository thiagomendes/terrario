import { test, type Page } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { criarMundo } from './guia-palco';

/**
 * Esboço da spec 028: as imagens da marca, renderizadas no nosso motor (`?esboco=marca`), em PNG
 * em `capturas-028/marca/`. Só na placa, com a lista das peças:
 *
 *   E2E_ENV="-e FOTOS_MARCA=icone-2,icone-3,retrato-turma,capa,abertura" scripts/e2e-gpu.sh e2e/marca-028.spec.ts --workers 1 --trace off
 *
 * Os ícones e o retrato saem do estúdio (sem o jogo). A capa e a abertura saem do jogo de verdade:
 * um mundo da Vila Neon gravado, aberto com `&esboco=marca`, e a turma posta no cenário que o
 * jogo gerou (`src/esboco/marcaCena.ts`), desenhada no dobro dos pixels e reduzida pelo navegador.
 *
 * `explorar` (com MARCA_VISTAS, o caminho de um arquivo com uma lista JSON de {nome, olho, alvo, fov, ir?}) tira fotos de
 * reconhecimento do cenário, para escolher o lugar, em `capturas-028/marca/explorar/`.
 *
 * Os ícones e o retrato saem também reduzidos (48 e 96 px, como na loja e na tela do aparelho),
 * para conferir se leem pequenininho.
 */
declare const process: { env: Record<string, string | undefined> };
const QUAIS = (process.env.FOTOS_MARCA ?? '').split(',').filter(Boolean);
test.skip(!QUAIS.length, 'imagens da marca só com FOTOS_MARCA');

const PASTA = 'capturas-028/marca';
const TAMANHO: Record<string, [number, number]> = {
  'icone-2': [1024, 1024],
  'icone-3': [1024, 1024],
  'retrato-turma': [1024, 1024],
  'turma-ceu': [1400, 1000],
  capa: [2048, 1000],
  abertura: [1290, 2796],
  explorar: [1280, 720],
};
const TRANSPARENTE = new Set(['retrato-turma', 'turma-ceu']);
/** As peças que saem do jogo de verdade (o cenário da Vila Neon). */
const NO_JOGO = new Set(['capa', 'abertura', 'explorar']);

type V3 = [number, number, number];
interface Vista {
  nome: string;
  olho: V3;
  alvo: V3;
  fov: number;
  /** Leva a criança (e o chão carregado) para lá antes da foto. */
  ir?: [number, number];
}

async function esperarPronta(page: Page, peca: string): Promise<void> {
  await page.waitForFunction(() => window.__marca?.pronta === true || !!window.__marca?.erro, undefined, {
    timeout: 400_000,
  });
  const erro = await page.evaluate(() => window.__marca?.erro ?? null);
  if (erro) throw new Error(`${peca}: ${erro}`);
}

for (const peca of QUAIS)
  test(`marca: ${peca}`, async ({ browser }) => {
    test.setTimeout(600_000);
    const [w, h] = TAMANHO[peca];
    const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage();
    page.on('pageerror', (e) => console.log(`ERRO ${peca}: ${e.message}`));
    page.on('console', (m) => {
      if (m.text().startsWith('MARCA') || m.type() === 'error') console.log(`[página] ${m.text()}`);
    });
    mkdirSync(PASTA, { recursive: true });
    if (NO_JOGO.has(peca)) {
      await page.addInitScript(() => {
        try {
          localStorage.setItem(
            'terrario:config',
            JSON.stringify({ distancia: 5, mostrarFps: false, mostrarAtalhos: false }),
          );
        } catch {
          // sem armazenamento
        }
      });
      const id = `marca-${peca}`;
      await criarMundo(page, id, 'vila-neon', {}, 1337);
      const hora = process.env.MARCA_HORA ? `&hora=${process.env.MARCA_HORA}` : '';
      // (para escolher o lugar: MARCA_ANCORAS="u,v,graus/u,v,graus" tira uma foto por âncora,
      // em `capturas-028/marca/explorar/<peça>-<n>.png`, com MARCA_CAM a câmera do quadro)
      const ancoras = (process.env.MARCA_ANCORAS ?? '').split('/').filter(Boolean);
      const cam = process.env.MARCA_CAM ? `&cam=${process.env.MARCA_CAM}` : '';
      if (ancoras.length && peca !== 'explorar') {
        mkdirSync(`${PASTA}/explorar`, { recursive: true });
        for (const [i, a] of ancoras.entries()) {
          await page.goto(`/?mundo=${id}&esboco=marca&peca=${peca}${hora}${cam}&ancora=${a}`);
          await esperarPronta(page, peca);
          await page.waitForTimeout(1500);
          await page.screenshot({ path: `${PASTA}/explorar/${peca}-${i + 1}.png`, type: 'png' });
          console.log(`FOTO explorar/${peca}-${i + 1} (${a})`);
        }
        await page.context().close();
        return;
      }
      await page.goto(`/?mundo=${id}&esboco=marca&peca=${peca}${hora}${cam}`);
      await esperarPronta(page, peca);
      if (peca === 'explorar') {
        const plano = await page.evaluate(() => window.__marcaCena?.plano);
        console.log(`PLANO ${JSON.stringify(plano)}`);
        const vistas = JSON.parse(readFileSync(process.env.MARCA_VISTAS ?? '', 'utf8')) as Vista[];
        mkdirSync(`${PASTA}/explorar`, { recursive: true });
        // (as vistas vêm no mapa da vila: u para o leste, a altura acima do chão, v para o sul)
        const p = plano as { ox: number; oz: number; h: number };
        const mundo = (q: V3): V3 => [p.ox + q[0], p.h + 1 + q[1], p.oz + q[2]];
        for (const v of vistas) {
          if (v.ir) await page.evaluate(([x, z]) => window.__marcaCena!.irPara(x, z), [p.ox + v.ir[0], p.oz + v.ir[1]]);
          await page.evaluate(
            ([o, a, f]) => window.__marcaCena!.olhar(o as V3, a as V3, f as number),
            [mundo(v.olho), mundo(v.alvo), v.fov] as const,
          );
          await page.waitForTimeout(1200);
          await page.screenshot({ path: `${PASTA}/explorar/${v.nome}.png`, type: 'png' });
          console.log(`FOTO explorar/${v.nome}`);
        }
        await page.context().close();
        return;
      }
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${PASTA}/${peca}.png`, type: 'png' });
      console.log(`FOTO ${PASTA}/${peca}.png`);
      // (um recorte em tamanho real do meio da turma, para conferir a nitidez das bordas)
      if (process.env.MARCA_RECORTE) {
        const [x, y] = process.env.MARCA_RECORTE.split(',').map(Number);
        mkdirSync(`${PASTA}/explorar`, { recursive: true });
        await page.screenshot({ path: `${PASTA}/explorar/${peca}-recorte.png`, clip: { x, y, width: 640, height: 400 } });
      }
      await page.context().close();
      return;
    }
    await page.goto(`/?esboco=marca&peca=${peca}`);
    await esperarPronta(page, peca);
    await page.waitForTimeout(800);
    const arquivo = `${PASTA}/${peca}.png`;
    await page.screenshot({ path: arquivo, type: 'png', omitBackground: TRANSPARENTE.has(peca) });
    console.log(`FOTO ${arquivo}`);
    if (peca.startsWith('icone') || TRANSPARENTE.has(peca)) {
      // pequenininho: 48 e 96 px, num fundo claro e num escuro (a tela do aparelho)
      const b64 = readFileSync(arquivo, 'base64');
      await page.setViewportSize({ width: 360, height: 120 });
      await page.setContent(`<body style="margin:0;display:flex;gap:20px;padding:12px;background:#f2f2f2">
        <img src="data:image/png;base64,${b64}" style="width:48px;height:48px;border-radius:11px">
        <img src="data:image/png;base64,${b64}" style="width:96px;height:96px;border-radius:22px">
        <div style="background:#1e2a5a;padding:10px;border-radius:12px;display:flex;gap:12px">
          <img src="data:image/png;base64,${b64}" style="width:48px;height:48px;border-radius:11px">
        </div></body>`);
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${PASTA}/${peca}-pequeno.png`, type: 'png' });
    }
    await page.context().close();
  });
