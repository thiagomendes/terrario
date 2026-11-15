import { test, type Page } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { abrirPalco, camera, pontosDoPalco, type V3 } from './esboco-palco';

/**
 * Capturas do esboço da spec 026 (o festival de rock dos anos 80) com o motor de verdade: o
 * palco de `src/esboco/anos80.ts`, que só existe com `?esboco=anos80`. Pesado e só para o
 * esboço: roda com ESBOCO_80=1, na GPU (E2E_ENV="-e ESBOCO_80=1" scripts/e2e-gpu.sh
 * e2e/esboco-anos80.spec.ts). As fotos vão para capturas-temas/esboco-anos80/.
 */
declare const process: { env: Record<string, string | undefined> };
test.skip(!process.env.ESBOCO_80, 'capturas do esboço só com ESBOCO_80');
const PASTA = 'capturas-temas/esboco-anos80';
mkdirSync(PASTA, { recursive: true });

type Api = {
  hora(h: 0 | 1 | 2): void;
  show(f: 0 | 1 | 2): void;
  semJogador(): void;
  correr(sim: boolean): void;
};
const api = (page: Page, f: string, ...a: unknown[]) =>
  page.evaluate(
    ([f, a]) => {
      const e = (window as unknown as { __esboco: Record<string, (...x: unknown[]) => void> })
        .__esboco;
      e[f as string](...(a as unknown[]));
    },
    [f, a] as const,
  );
const foto = (page: Page, nome: string) =>
  page.screenshot({ path: `${PASTA}/${nome}.jpg`, type: 'jpeg', quality: 88 });
const soma = (a: V3, d: V3): V3 => [a[0] + d[0], a[1] + d[1], a[2] + d[2]];
void (null as unknown as Api);

async function preparar(page: Page, w: number, h: number) {
  await abrirPalco(page, w, h, 'anos80', 8, [130, 115]);
  await api(page, 'semJogador');
  await page.waitForTimeout(3000);
  return pontosDoPalco(page);
}

test('esboço do festival: computador', async ({ page }) => {
  test.setTimeout(900_000);
  const p = await preparar(page, 1280, 720);
  const palco = p.palco;
  // 1. o festival inteiro no entardecer, com o show ligado
  await api(page, 'hora', 1);
  await api(page, 'show', 2);
  await page.waitForTimeout(4000);
  await camera(page, soma(palco, [4, 9, 58]), soma(palco, [-2, 4, 6]), 62);
  await foto(page, '01-festival-entardecer');
  // 2. o palco de noite, o show
  await api(page, 'hora', 2);
  await page.waitForTimeout(5000);
  await camera(page, soma(palco, [0, 3.5, 30]), soma(palco, [0, 5, 0]), 64);
  await foto(page, '02-palco-noite-show');
  await api(page, 'show', 3);
  await page.waitForTimeout(1200);
  await camera(page, soma(palco, [0, 2.4, 27]), soma(palco, [0, 5.5, 4]), 66);
  await foto(page, '24-acorde-final');
  await api(page, 'show', 2);
  // 3. o vocalista de perto (o morador-símbolo)
  const v = p.vocalista;
  await api(page, 'sigaMe', false);
  await camera(page, soma(v, [1.6, 1.5, 4.1]), soma(v, [0, 1.2, 0]), 40);
  await foto(page, '03-vocalista-perto-noite');
  await api(page, 'hora', 1);
  await page.waitForTimeout(4000);
  await camera(page, soma(v, [-1.5, 1.3, 4.2]), soma(v, [0, 1.25, 0]), 40);
  await foto(page, '04-vocalista-perto-entardecer');
  await api(page, 'sigaMe', true);
  // 4. a guitarrista e a bateria
  await camera(page, soma(palco, [-6, 2.2, 8]), soma(palco, [-6.5, 1.3, 1]), 48);
  await foto(page, '05-guitarrista-e-bateria');
  // 5. a plateia vista de cima do palco
  await camera(page, soma(palco, [0, 3, -1]), soma(p.plateia, [0, 1, 0]), 62);
  await foto(page, '06-plateia-do-palco');
  // 6. o palco de dia, vazio (a missão dos instrumentos) e um estojo no chão
  await api(page, 'hora', 0);
  await api(page, 'show', 0);
  await page.waitForTimeout(4000);
  await camera(page, soma(palco, [8, 6, 40]), soma(palco, [0, 3, 2]), 62);
  await foto(page, '07-palco-dia-vazio');
  await camera(page, soma(p.estojo, [3, 2.4, 4]), soma(p.estojo, [0, 0.4, 0]), 50);
  await foto(page, '08-estojo-no-campo');
  await api(page, 'show', 1);
  await page.waitForTimeout(1500);
  await camera(page, soma(palco, [0, 4, 22]), soma(palco, [0, 2.5, 0]), 60);
  await foto(page, '09-banda-montada-dia');
  // 7. o fliperama e a pista, de noite
  await api(page, 'hora', 2);
  await page.waitForTimeout(5000);
  await camera(page, soma(p.pista, [4, 3.2, 12]), soma(p.fliperama, [0, 3, 0]), 60);
  await foto(page, '10-fliperama-e-pista-noite');
  await camera(page, soma(p.fliperama, [1, 2.0, 2.2]), soma(p.fliperama, [0, 1.8, -10]), 64);
  await foto(page, '11-fliperama-por-dentro');
  await api(page, 'hora', 1);
  await page.waitForTimeout(4000);
  await camera(page, soma(p.pista, [6, 3.4, 14]), soma(p.fliperama, [0, 2.5, 0]), 60);
  await foto(page, '12-fliperama-entardecer');
  // 8. o rádio gigante e a fita com o lápis
  await camera(page, soma(p.radio, [3.5, 2.4, 8]), soma(p.radio, [0, 1.8, 0]), 55);
  await foto(page, '13-radio-gigante');
  await camera(page, soma(p.fliperama, [13, 2.6, -5.5]), soma(p.fliperama, [8.5, 2.2, -5.5]), 58);
  await foto(page, '20-posteres');
  await camera(page, soma(p.barraca, [3.2, 2.4, 7]), soma(p.barraca, [0, 1.4, 0]), 55);
  await foto(page, '21-barraca-do-lanche');
  await camera(page, soma(p.provador, [0, 1.7, 5.6]), soma(p.provador, [0, 1.1, 0]), 50);
  await foto(page, '22-fantasias');
  await api(page, 'hora', 2);
  await page.waitForTimeout(4000);
  await camera(page, soma(p.pista, [5.5, 1.8, 4.2]), soma(p.pista, [2.5, 0.9, 0.6]), 52);
  await foto(page, '23-patins-na-pista');
  await camera(page, soma(p.patins, [2.4, 2.2, 3.8]), soma(p.patins, [0, 2.0, 0]), 52);
  await foto(page, '25-suporte-dos-patins');
  await camera(page, soma(p.fita, [-1.5, 2.6, 8]), soma(p.fita, [0, 2, 0]), 50);
  await foto(page, '14-fita-com-lapis');
  // 9. as lhamas e o ouricinho da noite
  await api(page, 'hora', 0);
  await page.waitForTimeout(4000);
  await api(page, 'hora', 2);
  await api(page, 'show', 2);
  await page.waitForTimeout(4000);
  await camera(page, soma(p.lhamas, [-1.5, 3.0, -6]), soma(p.lhamas, [0.5, 1.8, 0.5]), 52);
  await foto(page, '15-lhamas');
  await api(page, 'hora', 2);
  await page.waitForTimeout(5000);
  await camera(page, soma(p.ourico, [1.4, 1.2, 2.6]), soma(p.ourico, [0, 0.4, 0]), 45);
  await foto(page, '16-ourico-noite');
  // 10. o festival do alto, de noite
  await api(page, 'show', 2);
  await page.waitForTimeout(2000);
  await camera(page, soma(palco, [20, 13, 50]), soma(palco, [-4, 2, 14]), 62);
  await foto(page, '17-festival-de-cima-noite');
  await camera(page, soma(palco, [-9, 1.9, 24]), soma(palco, [2, 3.5, 4]), 66);
  await foto(page, '19-no-meio-da-plateia');
  await api(page, 'hora', 1);
  await page.waitForTimeout(4000);
  await camera(page, soma(palco, [6, 3.2, 30]), soma(palco, [-6, 2.5, 60]), 64);
  await foto(page, '18-portao-e-barracas');
});

test('esboço do festival: celular', async ({ page }) => {
  test.setTimeout(600_000);
  const p = await preparar(page, 390, 844);
  const palco = p.palco;
  await api(page, 'hora', 2);
  await api(page, 'show', 2);
  await page.waitForTimeout(5000);
  await camera(page, soma(palco, [0, 3, 34]), soma(palco, [0, 6, 0]), 74);
  await foto(page, 'celular-em-pe-palco');
  await api(page, 'sigaMe', false);
  await camera(page, soma(p.vocalista, [0.8, 1.4, 3.6]), soma(p.vocalista, [0, 1.3, 0]), 55);
  await foto(page, 'celular-em-pe-vocalista');
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(2500);
  await camera(page, soma(palco, [0, 4, 30]), soma(palco, [0, 4.5, 0]), 60);
  await foto(page, 'celular-deitado-palco');
});

test('esboço do festival: quadro, banca e festa', async ({ page }) => {
  test.setTimeout(600_000);
  const p = await preparar(page, 844, 390);
  await api(page, 'hora', 2);
  await api(page, 'show', 1);
  await page.waitForTimeout(4000);
  await camera(page, soma(p.palco, [0, 2.4, 22]), soma(p.palco, [0, 3.5, 0]), 62);
  await api(page, 'mostrarUi');
  await page.addStyleTag({ content: '.toast-area, .dica-mira { display: none !important; }' });
  await page.waitForTimeout(800);
  for (const [w, h, nome] of [
    [844, 390, 'deitado'],
    [390, 844, 'em-pe'],
    [1280, 720, 'computador'],
  ] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(1500);
    await foto(page, `ui-${nome}-0-tela`);
    await api(page, 'quadro');
    await page.waitForTimeout(1600);
    await foto(page, `ui-${nome}-1-quadro`);
    await page.keyboard.press('Escape');
    await page.evaluate(() => document.querySelector<HTMLElement>('[data-alma-fechar]')?.click());
    await page.waitForTimeout(600);
    await api(page, 'banca');
    await page.waitForTimeout(1200);
    await foto(page, `ui-${nome}-2-banca`);
    await page.evaluate(() => document.querySelector<HTMLElement>('[data-alma-fechar]')?.click());
    await page.waitForTimeout(600);
  }
  await api(page, 'festa');
  await page.waitForTimeout(2600);
  await foto(page, 'ui-computador-3-festa');
  await page.evaluate(() => document.querySelector<HTMLElement>('.alma-festa button')?.click());
  await page.waitForTimeout(1500);
  await api(page, 'folha');
  await page.waitForTimeout(800);
  await foto(page, 'desenhos-folha');
});

test('esboço do festival: filme do show', async ({ page }) => {
  test.setTimeout(600_000);
  const p = await preparar(page, 1280, 720);
  await api(page, 'hora', 2);
  await api(page, 'show', 2);
  await api(page, 'correr', true);
  await page.waitForTimeout(5000);
  const dir = `${PASTA}/filme`;
  mkdirSync(dir, { recursive: true });
  // a câmera chega devagar da plateia até o vocalista (~12 s a 10 quadros por segundo)
  const N = 150;
  const v = p.vocalista;
  for (let i = 0; i < N; i++) {
    // chega da plateia até perto do vocalista e, no acorde final, abre para ver a explosão
    const k = Math.min(1, i / 105);
    const e = k * k * (3 - 2 * k);
    const volta = i > 112 ? Math.min(1, (i - 112) / 14) : 0;
    const vv = volta * volta * (3 - 2 * volta);
    const pos: V3 = [
      v[0] + 6 * Math.cos(e * 1.2 + 0.4) - 1 - vv * 0.5,
      v[1] + 2.4 - e * 1.0 + vv * 1.4,
      v[2] + 22 - e * 17.5 + vv * 7,
    ];
    const alvo: V3 = [v[0], v[1] + 3.5 - e * 2.3 + vv * 2.2, v[2] - 1 + e - vv * 2];
    const fov = 58 - e * 14 + vv * 18;
    await page.evaluate(
      ([a, b, f]) =>
        (
          window as unknown as { __esboco: { camera(a: V3, b: V3, f: number): void } }
        ).__esboco.camera(a, b, f),
      [pos, alvo, fov] as const,
    );
    if (i === 95) await api(page, 'sigaMe', false);
    if (i === 118) await api(page, 'show', 3);
    await page.waitForTimeout(40);
    await page.screenshot({
      path: `${dir}/${String(i).padStart(4, '0')}.jpg`,
      type: 'jpeg',
      quality: 85,
    });
  }
});

test('esboço do festival: o bairro anos 80', async ({ page }) => {
  test.setTimeout(900_000);
  const p = await preparar(page, 1280, 720);
  // a limpeza das sobras do terreno passa até ~34 s depois de montar
  await page.waitForTimeout(30000);
  const c = (n: string) => p[n];
  // 1. o bairro inteiro do alto, no entardecer
  await api(page, 'hora', 1);
  await api(page, 'show', 2);
  await page.waitForTimeout(6000);
  const meio = soma(c('nascer'), [-22, 0, 5]);
  await camera(page, soma(meio, [70, 58, 95]), soma(meio, [-12, 0, -14]), 60);
  await foto(page, '30-bairro-do-alto-entardecer');
  await camera(page, soma(meio, [-80, 45, -60]), soma(meio, [8, 0, 20]), 62);
  await foto(page, '30b-bairro-do-alto-sudoeste');
  // 2. o que a criança vê ao nascer, na pracinha
  await camera(page, soma(c('nascer'), [0, 2.2, -10.5]), soma(c('nascer'), [14, 6, 20]), 80);
  await foto(page, '39-ao-nascer');
  await camera(page, soma(c('nascer'), [2, 3.2, -6]), soma(c('nascer'), [-40, 9, -32]), 72);
  await foto(page, '39b-ao-nascer-olhando-o-palco');
  // 3. as zonas, na altura dos olhos
  await camera(page, soma(c('rua'), [12, 2.4, -2.6]), soma(c('rua'), [19.5, 3.6, 8]), 70);
  await foto(page, '31-rua-anos80');
  await camera(page, soma(c('sala'), [5, 3.2, -8.5]), soma(c('sala'), [-5, 2, 4]), 74);
  await foto(page, '32-casa-por-dentro');
  await camera(page, soma(c('sala'), [9, 2.1, -6]), soma(c('sala'), [12.5, 1.4, 6]), 62);
  await foto(page, '32b-quarto-de-brinquedos');
  await camera(page, soma(c('carrossel'), [-8, 3, -21]), soma(c('carrossel'), [12, 7, 8]), 66);
  await foto(page, '33-parque');
  await camera(page, soma(c('rampa'), [-15, 4, 3]), soma(c('rampa'), [2, 1.5, 0]), 64);
  await foto(page, '34-pista-e-rampa');
  await camera(page, soma(c('palco'), [4, 3, 30]), soma(c('palco'), [0, 4, 2]), 64);
  await foto(page, '35-festival');
  // 4. os brinquedos de andar: a roda-gigante e o bate-bate
  await camera(
    page,
    soma(c('rodaCadeira'), [7, 2.2, -2.5]),
    soma(c('rodaCadeira'), [0, 1.0, 0.3]),
    58,
  );
  await foto(page, '37-passeio-na-roda-gigante');
  await camera(page, soma(c('bateBate'), [-9, 5.5, -11]), soma(c('bateBate'), [-1, 1, 0]), 56);
  await foto(page, '38-carrinho-bate-bate');
  // 5. a rua de noite, com o neon
  await api(page, 'hora', 2);
  await page.waitForTimeout(6000);
  await camera(page, soma(c('rua'), [12, 2.4, -2.6]), soma(c('rua'), [19.5, 3.6, 8]), 70);
  await foto(page, '36-rua-de-noite');
  await camera(page, soma(meio, [70, 58, 95]), soma(meio, [-12, 0, -14]), 60);
  await foto(page, '30c-bairro-do-alto-noite');
  await camera(page, soma(c('roda'), [-6, -11, -34]), soma(c('roda'), [0, -2, 0]), 60);
  await foto(page, '33b-parque-de-noite');
});

test('esboço do festival: o mapa do bairro', async ({ page }) => {
  const svg = readFileSync('.sdd/specs/026-mundo-anos-80/referencia/mapa.svg', 'utf8');
  await page.setViewportSize({ width: 1180, height: 700 });
  await page.setContent(`<!doctype html><html><body style="margin:0">${svg}</body></html>`);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${PASTA}/mapa.png` });
});
