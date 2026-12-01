// Ramo provisório (041-titulo-ceu): recorta o retrato da turma (o PNG transparente do estúdio da
// marca, `capturas-028/marca/turma-ceu.png`) e grava o webp da abertura, o prévio de 32 px (data
// URI, para o index.html) e uma prova sobre o azul-céu da marca. Roda no contêiner (o Chromium do
// Playwright):
//
//   docker run --rm -u 1000:1000 -e HOME=/tmp -v <worktree>:<worktree> -v <node_modules>:<node_modules> \
//     terrario-workspace:latest node scripts/turma-ceu.mjs <png> <saida.webp> <previo.txt> <prova.png> [largura=800] [qualidade=0.82]
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../package.json', import.meta.url));
const { chromium } = require('playwright');

const [, , entrada, saida, previoTxt, prova, largura = '800', qualidade = '0.82'] = process.argv;
const png = `data:image/png;base64,${readFileSync(entrada).toString('base64')}`;
const navegador = await chromium.launch();
const page = await navegador.newPage();
const r = await page.evaluate(
  async ({ png, W, q }) => {
    const img = await new Promise((ok) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.src = png;
    });
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y++)
      for (let x = 0; x < c.width; x++)
        if (d[(y * c.width + x) * 4 + 3] > 8) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    const m = Math.round((x1 - x0) * 0.015);
    x0 -= m; y0 -= m; x1 += m; y1 += m;
    const w = x1 - x0, h = y1 - y0;
    const H = Math.round((W * h) / w);
    const o = document.createElement('canvas');
    o.width = W;
    o.height = H;
    const og = o.getContext('2d');
    og.imageSmoothingQuality = 'high';
    og.drawImage(c, x0, y0, w, h, 0, 0, W, H);
    const webp = o.toDataURL('image/webp', q);
    const p = document.createElement('canvas');
    p.width = 32;
    p.height = Math.round((32 * h) / w);
    p.getContext('2d').drawImage(c, x0, y0, w, h, 0, 0, p.width, p.height);
    const previo = p.toDataURL('image/webp', 0.5);
    const s = document.createElement('canvas');
    s.width = W + 80;
    s.height = H + 80;
    const sg = s.getContext('2d');
    sg.fillStyle = '#5BB6F0';
    sg.fillRect(0, 0, s.width, s.height);
    const im2 = await new Promise((ok) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.src = webp;
    });
    sg.drawImage(im2, 40, 40);
    return { webp, previo, prova: s.toDataURL('image/png'), W, H };
  },
  { png, W: Number(largura), q: Number(qualidade) },
);
writeFileSync(saida, Buffer.from(r.webp.split(',')[1], 'base64'));
writeFileSync(previoTxt, r.previo);
writeFileSync(prova, Buffer.from(r.prova.split(',')[1], 'base64'));
console.log(JSON.stringify({ W: r.W, H: r.H, previo: r.previo.length }));
await navegador.close();
