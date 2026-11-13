import { test, type Browser, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Bloco } from '../src/world/blocks';
import { comecarGravacao, pararGravacao } from './gravarCena';

/**
 * Esboço 022 (câmera em lugar apertado, `?esboco=camera`): a câmera de hoje e a nova lado a
 * lado nas mesmas cenas, no mesmo mundo e na mesma sessão (a cena troca de modo na hora).
 *
 * Cenas (feitas à mão, sempre iguais, na Cidade Grande): corredor de 1 de largura com teto,
 * casinha 3×3 com teto e porta, a obra do canteiro 1 encostado no tapume e debaixo da copa
 * de uma árvore.
 *
 * - ESBOCO_CAMERA=capturas: fotos de hoje e do esboço (de frente, de lado, de costas);
 * - ESBOCO_CAMERA=mira: a "criança simulada" tenta acertar blocos e fantasmas em cada cena;
 * - ESBOCO_CAMERA=video: entrando na casinha e dando a volta, hoje e esboço;
 * - ESBOCO_CAMERA=fps: quadros por segundo de hoje (sem o parâmetro) e do esboço.
 * TELAS=computador,celular escolhe as telas.
 */
declare const process: { env: Record<string, string | undefined> };
const QUAL = process.env.ESBOCO_CAMERA ?? '';
test.skip(!QUAL, 'esboço só com ESBOCO_CAMERA');
test.setTimeout(3_600_000);
const PASTA = process.env.ESBOCO_PASTA ?? 'test-results/esboco-camera';

const TELAS = [
  { nome: 'computador', viewport: { width: 1280, height: 720 }, toque: false },
  {
    nome: 'celular',
    viewport: { width: 844, height: 390 },
    toque: true,
  },
] as const;
type Tela = (typeof TELAS)[number];
const telas = (process.env.TELAS ?? 'computador,celular').split(',');

type V3 = { x: number; y: number; z: number };
type Alvo =
  | { tipo: 'quebrar'; x: number; y: number; z: number }
  | { tipo: 'colocar'; x: number; y: number; z: number }
  | { tipo: 'fantasma'; x: number; y: number; z: number };
interface Cena {
  nome: string;
  /** Pés da criança e o yaw "de frente" (para dentro do lugar). */
  pes: V3;
  yaw: number;
  alvos: Alvo[];
}

async function abrir(browser: Browser, tela: Tela, esboco: boolean) {
  const ctx = await browser.newContext({
    viewport: tela.viewport,
    ...(tela.toque ? { isMobile: true, hasTouch: true, deviceScaleFactor: 3 } : {}),
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`erro na página: ${String(e)}`));
  await page.addInitScript(() => {
    try {
      localStorage.setItem(
        'terrario:config',
        JSON.stringify({ distancia: 3, mostrarFps: false, mostrarAtalhos: false }),
      );
    } catch {
      // sem armazenamento
    }
  });
  await page.goto(`/?tema=cidade-grande${esboco ? '&esboco=camera' : ''}`);
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, {
    timeout: 240_000,
  });
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
    document.body.classList.remove('tela-titulo');
    const e = window.__brumaluz!;
    e.pausarDia = true;
    e.hora = 0.42;
    e.definirClima?.('limpo');
    e.darKit?.();
  });
  await assentar(page);
  // um bloco na mão (tábuas): coloca nos blocos e enche os fantasmas da obra
  await page.evaluate(() => {
    const e = window.__brumaluz!;
    const i = e.inventario as unknown as { obter(i: number): { item: string } | null };
    for (let k = 0; k < 9; k++) {
      const p = i.obter(k);
      if (p && /tabuas|pedra|terra|tijolo/.test(p.item)) {
        e.selecionarSlot!(k);
        return;
      }
    }
    e.selecionarSlot!(0);
  });
  return { ctx, page };
}

async function assentar(page: Page, minimo = 16) {
  let antes = -1;
  for (let i = 0; i < 30; i++) {
    await page.waitForTimeout(1200);
    const n = await page.evaluate(() => window.__brumaluz!.chunksCarregados ?? 0);
    if (n === antes && n >= minimo) break;
    antes = n;
  }
  await page.waitForTimeout(600);
}

/** Monta as quatro cenas (uma vez por sessão) e devolve onde ficam. */
async function montarCenas(page: Page): Promise<Cena[]> {
  return page.evaluate(
    (B) => {
      const e = window.__brumaluz!;
      const p = e.cidade!()!;
      const caixa = (
        x0: number,
        y0: number,
        z0: number,
        x1: number,
        y1: number,
        z1: number,
        b: number,
      ) => {
        for (let x = x0; x <= x1; x++)
          for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) e.definirBloco!(x, y, z, b);
      };
      const cenas: Cena[] = [];
      // bem no alto (acima dos prédios da cidade): nada da cidade entra nas cenas feitas à mão
      const Y = 114;
      const N = { x: Math.floor(p.nascimento.x), z: Math.floor(p.nascimento.z) };

      // 1. corredor de 1 de largura, 3 de altura, com teto (túnel de tijolo de pedra), para +z
      {
        const X = N.x + 40;
        const Z = N.z - 6;
        caixa(X - 6, Y - 1, Z - 6, X + 6, Y - 1, Z + 14, B.pedra);
        caixa(X - 6, Y, Z - 6, X + 6, Y + 10, Z + 14, 0);
        caixa(X - 1, Y, Z, X - 1, Y + 2, Z + 10, B.tijolo);
        caixa(X + 1, Y, Z, X + 1, Y + 2, Z + 10, B.tijolo);
        // teto de tijolo e tochas em nichos das paredes (o túnel não fica preto)
        caixa(X - 1, Y + 3, Z, X + 1, Y + 3, Z + 10, B.tijolo);
        for (const [x, z] of [
          [X - 1, Z + 2],
          [X + 1, Z + 5],
          [X - 1, Z + 9],
        ])
          e.definirBloco!(x, Y + 1, z, B.tocha);
        caixa(X, Y, Z + 11, X, Y + 2, Z + 11, B.tijolo);
        cenas.push({
          nome: 'corredor',
          pes: { x: X + 0.5, y: Y, z: Z + 5.5 },
          yaw: 0,
          alvos: [
            { tipo: 'quebrar', x: X - 1, y: Y + 1, z: Z + 6 },
            { tipo: 'quebrar', x: X + 1, y: Y, z: Z + 4 },
            { tipo: 'quebrar', x: X + 1, y: Y + 2, z: Z + 7 },
            { tipo: 'quebrar', x: X, y: Y - 1, z: Z + 7 },
            { tipo: 'quebrar', x: X, y: Y + 3, z: Z + 6 },
            { tipo: 'colocar', x: X, y: Y, z: Z + 7 },
            { tipo: 'colocar', x: X, y: Y, z: Z + 3 },
          ],
        });
      }
      // 2. casinha 3x3 por dentro, teto, porta em -z
      {
        const X = N.x + 56;
        const Z = N.z - 2;
        caixa(X - 6, Y - 1, Z - 8, X + 8, Y - 1, Z + 8, B.pedra);
        caixa(X - 6, Y, Z - 8, X + 8, Y + 10, Z + 8, 0);
        caixa(X - 1, Y, Z - 1, X + 3, Y + 2, Z + 3, B.tabuas);
        caixa(X, Y, Z, X + 2, Y + 2, Z + 2, 0);
        caixa(X - 1, Y + 3, Z - 1, X + 3, Y + 3, Z + 3, B.tabuas);
        caixa(X + 1, Y, Z - 1, X + 1, Y + 1, Z - 1, 0);
        e.definirBloco!(X + 3, Y + 1, Z + 1, B.vidro);
        e.definirBloco!(X, Y, Z, B.tocha);
        cenas.push({
          nome: 'casinha',
          pes: { x: X + 1.5, y: Y, z: Z + 1.5 },
          yaw: 0,
          alvos: [
            { tipo: 'quebrar', x: X - 1, y: Y + 1, z: Z + 1 },
            { tipo: 'quebrar', x: X + 3, y: Y + 1, z: Z + 2 },
            { tipo: 'quebrar', x: X + 1, y: Y + 2, z: Z + 3 },
            { tipo: 'quebrar', x: X, y: Y + 1, z: Z - 1 },
            { tipo: 'quebrar', x: X + 2, y: Y + 3, z: Z },
            { tipo: 'quebrar', x: X, y: Y - 1, z: Z + 2 },
            { tipo: 'colocar', x: X + 2, y: Y, z: Z + 2 },
          ],
        });
      }
      // 3. a obra do canteiro 1, encostado no tapume, os fantasmas em volta
      {
        const l = p.lotes.find((q) => q.canteiro === 1)!;
        const fs = (e.fantasmasPerto?.() ?? []).filter((f) => f.canteiro === 1);
        const fantasma = new Set(fs.map((f) => `${f.x},${f.y},${f.z}`));
        const yc = p.h + 1;
        let melhor: { x: number; z: number; n: number } | null = null;
        for (let x = l.x0 + 1; x < l.x0 + l.largura - 1; x++)
          for (let z = l.z0 + 1; z < l.z0 + l.profundidade - 1; z++) {
            if (fantasma.has(`${x},${yc},${z}`) || fantasma.has(`${x},${yc + 1},${z}`)) continue;
            if (e.bloco!(x, yc, z) !== 0 || e.bloco!(x, yc + 1, z) !== 0) continue;
            const parede = [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ].some(
              ([dx, dz]) =>
                e.bloco!(x + dx, yc + 1, z + dz) !== 0 &&
                !fantasma.has(`${x + dx},${yc + 1},${z + dz}`),
            );
            if (!parede) continue;
            const n = fs.filter(
              (f) => Math.hypot(f.x + 0.5 - (x + 0.5), f.z + 0.5 - (z + 0.5)) < 2.6,
            ).length;
            if (!melhor || n > melhor.n) melhor = { x, z, n };
          }
        const c = melhor ?? { x: l.x0 + 2, z: l.z0 + 2, n: 0 };
        const olhos = { x: c.x + 0.5, y: yc + 1.62, z: c.z + 0.5 };
        const perto = fs
          .map((f) => ({
            f,
            d: Math.hypot(f.x + 0.5 - olhos.x, f.y + 0.5 - olhos.y, f.z + 0.5 - olhos.z),
          }))
          .filter((q) => q.d < 3.2 && q.d > 0.9)
          .sort((a, b) => a.d - b.d)
          .slice(0, 7);
        // de frente: para o meio dos fantasmas perto
        const mx = perto.reduce((s, q) => s + q.f.x + 0.5, 0) / Math.max(1, perto.length);
        const mz = perto.reduce((s, q) => s + q.f.z + 0.5, 0) / Math.max(1, perto.length);
        cenas.push({
          nome: 'obra',
          pes: { x: c.x + 0.5, y: yc, z: c.z + 0.5 },
          yaw: Math.atan2(mx - olhos.x, mz - olhos.z),
          alvos: perto.map((q) => ({ tipo: 'fantasma' as const, x: q.f.x, y: q.f.y, z: q.f.z })),
        });
      }
      // 4. debaixo da copa de uma árvore (tronco, copa baixa e folhas penduradas)
      {
        const X = N.x + 72;
        const Z = N.z - 2;
        caixa(X - 6, Y - 1, Z - 6, X + 6, Y - 1, Z + 6, B.grama);
        caixa(X - 6, Y, Z - 6, X + 6, Y + 10, Z + 6, 0);
        for (let dx = -2; dx <= 2; dx++)
          for (let dz = -2; dz <= 2; dz++) {
            if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
            e.definirBloco!(X + dx, Y + 2, Z + dz, B.folhas);
            e.definirBloco!(X + dx, Y + 3, Z + dz, B.folhas);
            if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1)
              e.definirBloco!(X + dx, Y + 4, Z + dz, B.folhas);
          }
        for (const [dx, dz] of [
          [2, 1],
          [-2, -1],
          [1, -2],
          [-1, 2],
        ])
          e.definirBloco!(X + dx, Y + 1, Z + dz, B.folhas);
        caixa(X, Y, Z, X, Y + 3, Z, B.tronco);
        cenas.push({
          nome: 'copa',
          pes: { x: X + 1.5, y: Y, z: Z + 0.5 },
          yaw: -Math.PI / 2,
          alvos: [
            { tipo: 'quebrar', x: X, y: Y + 1, z: Z },
            { tipo: 'quebrar', x: X + 1, y: Y + 2, z: Z - 1 },
            { tipo: 'quebrar', x: X + 2, y: Y + 1, z: Z + 1 },
            { tipo: 'quebrar', x: X + 1, y: Y - 1, z: Z + 2 },
            { tipo: 'quebrar', x: X + 2, y: Y + 2, z: Z },
            { tipo: 'colocar', x: X + 1, y: Y, z: Z - 1 },
            { tipo: 'colocar', x: X + 3, y: Y, z: Z + 1 },
          ],
        });
      }
      return cenas;
    },
    {
      pedra: Bloco.PEDREGULHO,
      tijolo: Bloco.TIJOLOS_PEDRA,
      tabuas: Bloco.TABUAS,
      vidro: Bloco.VIDRO,
      tocha: Bloco.TOCHA,
      grama: Bloco.TERRA_MUSGOSA,
      folhas: Bloco.FOLHAGEM,
      tronco: Bloco.MADEIRA_RETORCIDA,
    },
  );
}

/** Leva a criança para a cena, de frente + `giro`, e espera a câmera chegar. */
async function irPara(page: Page, c: Cena, giro = 0, pitch = 0.3, espera = 900) {
  await page.evaluate(
    ([c, giro, pitch]) => {
      const e = window.__brumaluz!;
      e.voar?.(false);
      e.teleportar!(c.pes.x, c.pes.z, c.pes.y);
      e.apontar!(c.yaw + giro, pitch);
    },
    [c, giro, pitch] as const,
  );
  await page.waitForTimeout(espera);
}

const modo = (page: Page, m: 'hoje' | 'esboco' | 'sem-afastar' | 'esboco-ima') =>
  page.evaluate((m) => window.__brumaluz!.esbocoCamera!.modo(m), m);

async function foto(page: Page, nome: string) {
  mkdirSync(`${PASTA}/fotos`, { recursive: true });
  await page.screenshot({ path: `${PASTA}/fotos/${nome}.jpg`, type: 'jpeg', quality: 86 });
}

// --------------------------------------------------------------------------------- capturas

const POSES = [
  { nome: 'frente', giro: 0, pitch: 0.3 },
  { nome: 'lado', giro: Math.PI / 2, pitch: 0.3 },
  { nome: 'costas', giro: Math.PI, pitch: 0.3 },
  { nome: 'baixo', giro: Math.PI / 4, pitch: 0.75 },
];

test('capturas: hoje e esboço nas quatro cenas', async ({ browser }) => {
  test.skip(QUAL !== 'capturas' && QUAL !== 'tudo');
  for (const tela of TELAS.filter((t) => telas.includes(t.nome))) {
    const { ctx, page } = await abrir(browser, tela, true);
    const cenas = await montarCenas(page);
    writeFileSync(`${PASTA}-cenas-${tela.nome}.json`, JSON.stringify(cenas, null, 1));
    const so = process.env.CAP_CENAS?.split(',');
    for (const c of cenas.filter((q) => !so || so.includes(q.nome))) {
      await irPara(page, c, 0, 0.3, 2500);
      await assentar(page, 8);
      for (const pose of POSES)
        for (const m of (process.env.CAP_MODOS ?? 'hoje,esboco').split(',') as (
          | 'hoje'
          | 'esboco'
          | 'sem-afastar'
          | 'esboco-ima'
        )[]) {
          await modo(page, m);
          await irPara(page, c, pose.giro, pose.pitch, 1400);
          const info = await page.evaluate(() => window.__brumaluz!.esbocoCamera!.info());
          console.log(`FOTO ${tela.nome} ${c.nome} ${pose.nome} ${m} ${JSON.stringify(info)}`);
          await foto(page, `${tela.nome}-${c.nome}-${pose.nome}-${m}`);
        }
    }
    await ctx.close();
  }
});

// ------------------------------------------------------------------------- criança simulada

/** Gerador com semente (mulberry32) e normal de Box–Muller. */
function sorteio(semente: number) {
  let a = semente >>> 0;
  const u = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const normal = () => {
    const r = Math.sqrt(-2 * Math.log(Math.max(1e-9, u())));
    return r * Math.cos(2 * Math.PI * u());
  };
  return { u, normal };
}

/**
 * Os pontos do alvo que a criança vê e em que um toque (ou a mira) acertaria: amostras 4×4 em
 * cada face do alvo que dá para o ar (fantasma: as seis), projetadas na tela, fora da barra e
 * dos botões, sem o boneco opaco na frente, e conferidas pela mesma conta do toque.
 */
async function pontosVistos(page: Page, a: Alvo) {
  return page.evaluate((a) => {
    const e = window.__brumaluz!;
    const ec = e.esbocoCamera!;
    const solido = (x: number, y: number, z: number) => {
      const b = e.bloco!(x, y, z);
      return b !== 0 && b !== 8 && b !== 9;
    };
    const faces: { c: { x: number; y: number; z: number }; n: [number, number, number] }[] = [];
    const D: [number, number, number][] = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ];
    if (a.tipo === 'quebrar') {
      for (const n of D) if (!solido(a.x + n[0], a.y + n[1], a.z + n[2])) faces.push({ c: a, n });
    } else if (a.tipo === 'fantasma') {
      for (const n of D) faces.push({ c: a, n });
    } else {
      // colocar na célula a: a face do vizinho sólido que dá para ela
      for (const k of D) {
        const v = { x: a.x + k[0], y: a.y + k[1], z: a.z + k[2] };
        if (solido(v.x, v.y, v.z)) faces.push({ c: v, n: [-k[0], -k[1], -k[2]] });
      }
    }
    const info = ec.info();
    const cam = e.camera!.posicao();
    const [ox, oy, oz] = e.posicao!;
    // o boneco opaco tapa: caixa dele na tela
    let caixa: [number, number, number, number] | null = null;
    const dBoneco = Math.hypot(ox - cam[0], oy - 0.7 - cam[1], oz - cam[2]);
    if (info.opacidade >= 0.7) {
      let x0 = Infinity,
        y0 = Infinity,
        x1 = -Infinity,
        y1 = -Infinity;
      for (const dx of [-0.3, 0.3])
        for (const dy of [-1.62, 0.2])
          for (const dz of [-0.3, 0.3]) {
            const s = e.telaDoPonto!(ox + dx, oy + dy, oz + dz);
            if (!s) continue;
            x0 = Math.min(x0, s.x);
            x1 = Math.max(x1, s.x);
            y0 = Math.min(y0, s.y);
            y1 = Math.max(y1, s.y);
          }
      if (x1 > x0) {
        const mx = (x1 - x0) * 0.12;
        const my = (y1 - y0) * 0.06;
        caixa = [x0 + mx, y0 + my, x1 - mx, y1 - my];
      }
    }
    const canvas = document.getElementById('cena');
    const pontos: { sx: number; sy: number; w: [number, number, number] }[] = [];
    let naTela = 0;
    for (const f of faces) {
      const [nx, ny, nz] = f.n;
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const u = 0.14 + i * 0.24;
          const v = 0.14 + j * 0.24;
          // ponto na face: o eixo da normal fica na borda, os outros dois variam
          const p = [0, 0, 0];
          const eixos = [0, 1, 2].filter((k) => f.n[k] === 0);
          const k = [0, 1, 2].find((q) => f.n[q] !== 0)!;
          p[k] = f.n[k] > 0 ? 1.01 : -0.01;
          p[eixos[0]] = u;
          p[eixos[1]] = v;
          const w: [number, number, number] = [f.c.x + p[0], f.c.y + p[1], f.c.z + p[2]];
          void nx;
          void ny;
          void nz;
          const s = e.telaDoPonto!(w[0], w[1], w[2]);
          if (!s) continue;
          if (s.x < 2 || s.y < 2 || s.x > innerWidth - 2 || s.y > innerHeight - 2) continue;
          // fora da barra e dos botões: o dedo cai na cena (no toque, na camada de olhar)
          const sob = document.elementFromPoint(s.x, s.y);
          if (sob !== canvas && !sob?.classList.contains('olhar')) continue;
          naTela++;
          if (caixa && s.x > caixa[0] && s.x < caixa[2] && s.y > caixa[1] && s.y < caixa[3]) {
            const dw = Math.hypot(w[0] - cam[0], w[1] - cam[1], w[2] - cam[2]);
            if (dw > dBoneco) continue;
          }
          // o que a criança vê ali: o raio cru (sem o ímã)
          const r = ec.prever(s.x, s.y, true);
          if (!acerta(r, a)) continue;
          pontos.push({ sx: s.x, sy: s.y, w });
        }
    }
    return { pontos, naTela, info };
    function acerta(r: ReturnType<typeof ec.prever>, a: Alvo): boolean {
      if (a.tipo === 'fantasma')
        return !!r.fantasma && r.fantasma.x === a.x && r.fantasma.y === a.y && r.fantasma.z === a.z;
      if (r.fantasma || !r.alvo) return false;
      if (a.tipo === 'quebrar') return r.alvo.x === a.x && r.alvo.y === a.y && r.alvo.z === a.z;
      return (
        r.alvo.x + r.alvo.normal.x === a.x &&
        r.alvo.y + r.alvo.normal.y === a.y &&
        r.alvo.z + r.alvo.normal.z === a.z
      );
    }
  }, a);
}

/** O que o toque (ou o clique no centro) faria: acerto, outro bloco (erro) ou nada. */
async function resultado(page: Page, a: Alvo, x?: number, y?: number) {
  return page.evaluate(
    ([a, x, y]) => {
      const r = window.__brumaluz!.esbocoCamera!.prever(x ?? undefined, y ?? undefined);
      let ok = false;
      if (a.tipo === 'fantasma')
        ok = !!r.fantasma && r.fantasma.x === a.x && r.fantasma.y === a.y && r.fantasma.z === a.z;
      else if (!r.fantasma && r.alvo) {
        ok =
          a.tipo === 'quebrar'
            ? r.alvo.x === a.x && r.alvo.y === a.y && r.alvo.z === a.z
            : r.alvo.x + r.alvo.normal.x === a.x &&
              r.alvo.y + r.alvo.normal.y === a.y &&
              r.alvo.z + r.alvo.normal.z === a.z;
      }
      return ok ? 'acerto' : r.fantasma || r.alvo ? 'erro' : 'nada';
    },
    [a, x ?? null, y ?? null] as const,
  );
}

/** Custos da criança (segundos simulados): um toque e virar a câmera arrastando. */
const CUSTO_TOQUE = 1.2;
const CUSTO_VIRAR = 2.0;
const MAX_TOQUES = 4;
const MAX_VIRADAS = 3;
/** Erro do dedo de 3–4 anos (~4 mm; px CSS) e do mouse. */
const SIGMA_DEDO = 24;
const SIGMA_MOUSE = 10;

interface Tentativa {
  cena: string;
  modo: string;
  alvo: number;
  giro: number;
  semente: number;
  acertou: boolean;
  primeiro: boolean;
  toques: number;
  viradas: number;
  erros: number;
  tempo: number;
  visivelInicio: number;
}

async function tentar(
  page: Page,
  tela: Tela,
  c: Cena,
  a: Alvo,
  giro: number,
  semente: number,
): Promise<Omit<Tentativa, 'cena' | 'modo' | 'alvo' | 'giro' | 'semente'>> {
  const r = sorteio(semente);
  await irPara(page, c, giro, 0.3, 1300);
  let toques = 0;
  let viradas = 0;
  let erros = 0;
  let tempo = 0;
  let visivelInicio = -1;
  while (toques < MAX_TOQUES) {
    const v = await pontosVistos(page, a);
    if (visivelInicio < 0) visivelInicio = v.pontos.length;
    if (!v.pontos.length) {
      if (viradas >= MAX_VIRADAS) break;
      // vira a câmera arrastando para o lado do alvo (com o erro da criança)
      viradas++;
      tempo += CUSTO_VIRAR;
      await page.evaluate(
        ([a, ruidoYaw, ruidoPitch]) => {
          const e = window.__brumaluz!;
          const [x, y, z] = e.posicao!;
          const dx = a.x + 0.5 - x;
          const dy = a.y + 0.5 - y;
          const dz = a.z + 0.5 - z;
          const yaw = Math.atan2(dx, dz) + ruidoYaw;
          const pitch = Math.min(
            1.2,
            Math.max(-0.3, -Math.atan2(dy, Math.hypot(dx, dz)) * 0.8 + 0.25 + ruidoPitch),
          );
          e.apontar!(yaw, pitch);
        },
        [a, r.normal() * 0.35, r.normal() * 0.15] as const,
      );
      await page.waitForTimeout(700);
      continue;
    }
    // mira no meio do que vê (o ponto visto mais perto do centro deles), com o erro
    const mx = v.pontos.reduce((s, p) => s + p.sx, 0) / v.pontos.length;
    const my = v.pontos.reduce((s, p) => s + p.sy, 0) / v.pontos.length;
    let m = v.pontos[0];
    for (const p of v.pontos)
      if (Math.hypot(p.sx - mx, p.sy - my) < Math.hypot(m.sx - mx, m.sy - my)) m = p;
    toques++;
    tempo += CUSTO_TOQUE;
    let res: string;
    if (tela.toque) {
      res = await resultado(
        page,
        a,
        m.sx + r.normal() * SIGMA_DEDO,
        m.sy + r.normal() * SIGMA_DEDO,
      );
    } else {
      // mouse: gira a câmera para a mira do centro cair no ponto (com o erro) e clica
      await page.evaluate(
        ([w, ex, ey]) => {
          const e = window.__brumaluz!;
          const cam = e.camera!.posicao();
          const d = Math.hypot(w[0] - cam[0], w[1] - cam[1], w[2] - cam[2]);
          const cb = e.cenaBabylon!().activeCamera!;
          const k = (d * Math.tan(cb.fov / 2)) / (innerHeight / 2);
          const m = cb.getWorldMatrix();
          // direita e cima da câmera (colunas da matriz)
          const rx = m.m[0];
          const ry = m.m[1];
          const rz = m.m[2];
          const ux = m.m[4];
          const uy = m.m[5];
          const uz = m.m[6];
          e.mirarPonto!(
            w[0] + (rx * ex - ux * ey) * k,
            w[1] + (ry * ex - uy * ey) * k,
            w[2] + (rz * ex - uz * ey) * k,
          );
        },
        [m.w, r.normal() * SIGMA_MOUSE, r.normal() * SIGMA_MOUSE] as const,
      );
      await page.waitForTimeout(250);
      res = await resultado(page, a);
    }
    if (res === 'acerto')
      return {
        acertou: true,
        primeiro: toques === 1,
        toques,
        viradas,
        erros,
        tempo,
        visivelInicio,
      };
    if (res === 'erro') erros++;
  }
  return {
    acertou: false,
    primeiro: false,
    toques,
    viradas,
    erros,
    tempo: tempo + 3,
    visivelInicio,
  };
}

test('mira: a criança simulada, hoje e esboço', async ({ browser }) => {
  test.skip(QUAL !== 'mira' && QUAL !== 'tudo');
  const giros = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  const sementes = (process.env.SEMENTES ?? '11,23').split(',').map(Number);
  for (const tela of TELAS.filter((t) => telas.includes(t.nome))) {
    const { ctx, page } = await abrir(browser, tela, true);
    const cenas = await montarCenas(page);
    const todas: Tentativa[] = [];
    for (const c of cenas) {
      await irPara(page, c, 0, 0.3, 2500);
      await assentar(page, 8);
      // MODOS=hoje,esboco,esboco-perto (esboço com a distância confortável de 2,2 blocos)
      for (const m of (process.env.MODOS ?? 'hoje,esboco').split(',')) {
        // esboco-ima-28: o modo do ímã com raio de 28 px
        const ima = /^esboco-ima-(\d+)(-sc)?$/.exec(m);
        await modo(
          page,
          m === 'hoje'
            ? 'hoje'
            : m === 'sem-afastar'
              ? 'sem-afastar'
              : ima
                ? 'esboco-ima'
                : 'esboco',
        );
        if (ima)
          await page.evaluate(([r, c]) => window.__brumaluz!.esbocoCamera!.ima(r, c), [
            Number(ima[1]),
            !ima[2],
          ] as const);
        await page.evaluate(
          (d) => window.__brumaluz!.esbocoCamera!.conforto(d),
          m === 'esboco-perto' ? 2.2 : 3.2,
        );
        for (let i = 0; i < c.alvos.length; i++)
          for (const giro of giros)
            for (const s of sementes) {
              const semente = s * 1000 + i * 10 + giros.indexOf(giro);
              const t = await tentar(page, tela, c, c.alvos[i], giro, semente);
              todas.push({ cena: c.nome, modo: m, alvo: i, giro, semente, ...t });
            }
        const minhas = todas.filter((t) => t.cena === c.nome && t.modo === m);
        const ac = minhas.filter((t) => t.acertou);
        console.log(
          `MIRA ${tela.nome} ${c.nome} ${m} acertos ${ac.length}/${minhas.length} primeiro ${
            minhas.filter((t) => t.primeiro).length
          } toques/acerto ${(ac.reduce((s, t) => s + t.toques, 0) / Math.max(1, ac.length)).toFixed(2)} tempo ${(
            minhas.reduce((s, t) => s + t.tempo, 0) / minhas.length
          ).toFixed(2)} erros ${minhas.reduce((s, t) => s + t.erros, 0)}`,
        );
      }
    }
    mkdirSync(PASTA, { recursive: true });
    writeFileSync(`${PASTA}/mira-${tela.nome}.json`, JSON.stringify(todas));
    await ctx.close();
  }
});

// ---------------------------------------------------------------------------------- vídeos

test('vídeo: entrando na casinha e dando a volta', async ({ browser }) => {
  test.skip(QUAL !== 'video' && QUAL !== 'tudo');
  for (const tela of TELAS.filter((t) => telas.includes(t.nome))) {
    const { ctx, page } = await abrir(browser, tela, true);
    const cenas = await montarCenas(page);
    const c = cenas.find((q) => q.nome === 'casinha')!;
    await irPara(page, c, 0, 0.3, 2500);
    await assentar(page, 8);
    mkdirSync(`${PASTA}/videos`, { recursive: true });
    for (const m of ['hoje', 'esboco'] as const) {
      await modo(page, m);
      // do lado de fora, 4 blocos na frente da porta, olhando para ela
      await page.evaluate((c) => {
        const e = window.__brumaluz!;
        e.teleportar!(c.pes.x, c.pes.z - 5.5, c.pes.y);
        e.apontar!(0, 0.3);
      }, c);
      await page.waitForTimeout(1500);
      await comecarGravacao(page, 30);
      await page.waitForTimeout(500);
      await page.keyboard.down('KeyW');
      await page.waitForFunction((z) => window.__brumaluz!.posicao![2] > z, c.pes.z - 0.2, {
        timeout: 8000,
      });
      await page.keyboard.up('KeyW');
      await page.waitForTimeout(500);
      // dá a volta devagar (4 s) e olha um pouco para baixo no fim
      await page.evaluate(async () => {
        const e = window.__brumaluz!;
        const y0 = e.rotacao![1];
        const t0 = performance.now();
        await new Promise<void>((ok) => {
          const passo = () => {
            const t = Math.min(1, (performance.now() - t0) / 4000);
            e.apontar!(y0 + t * Math.PI * 2, 0.3 + 0.35 * Math.sin(t * Math.PI));
            if (t < 1) requestAnimationFrame(passo);
            else ok();
          };
          requestAnimationFrame(passo);
        });
      });
      await page.waitForTimeout(700);
      await pararGravacao(page, `${PASTA}/videos/${tela.nome}-casinha-${m}.webm`);
    }
    await ctx.close();
  }
});

// ---------------------------------------------------------------------------------- fps

async function medir(page: Page, girar: boolean) {
  return page.evaluate(async (girar) => {
    const e = window.__brumaluz!;
    const amostras: number[] = [];
    let yaw = e.rotacao![1];
    const pitch = e.rotacao![0];
    const fim = performance.now() + 5000;
    let ultimo = performance.now();
    await new Promise<void>((ok) => {
      const passo = () => {
        const agora = performance.now();
        if (girar) {
          yaw += (agora - ultimo) * 0.0008;
          e.apontar!(yaw, pitch);
        }
        amostras.push(agora - ultimo);
        ultimo = agora;
        if (agora < fim) requestAnimationFrame(passo);
        else ok();
      };
      requestAnimationFrame(passo);
    });
    amostras.sort((a, b) => a - b);
    return {
      fps: Math.round((amostras.length / 5) * 10) / 10,
      p95ms: Math.round(amostras[Math.floor(amostras.length * 0.95)] * 10) / 10,
      recorte: e.esbocoCamera?.info().recorte ?? 0,
    };
  }, girar);
}

test('fps: hoje (sem o parâmetro) e esboço', async ({ browser }) => {
  test.skip(QUAL !== 'fps');
  const lento = Number(process.env.DESACELERAR_CPU ?? 0);
  for (const tela of TELAS.filter((t) => telas.includes(t.nome))) {
    for (const esboco of process.env.FPS_SO_ESBOCO ? [true] : [false, true]) {
      const { ctx, page } = await abrir(browser, tela, esboco);
      if (lento > 1 && tela.toque) {
        const cdp = await page.context().newCDPSession(page);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: lento });
      }
      const cenas = await montarCenas(page);
      // FPS_MODO=sem-afastar: a sessão com o parâmetro mede esse modo no lugar do esboço
      const fpsModo = process.env.FPS_MODO;
      if (esboco && (fpsModo === 'sem-afastar' || fpsModo === 'esboco-ima'))
        await modo(page, fpsModo);
      for (const c of cenas) {
        await irPara(page, c, Math.PI / 2, 0.3, 2500);
        await assentar(page, 8);
        const parado = await medir(page, false);
        const girando = await medir(page, true);
        console.log(
          `FPS ${tela.nome} ${esboco ? (process.env.FPS_MODO ?? 'esboco') : 'hoje'} ${c.nome} ${JSON.stringify({ parado, girando })}`,
        );
      }
      await ctx.close();
    }
  }
});

// ------------------------------------------------------------------------- ímã: falsos e vídeo

/**
 * Falsos positivos do ímã: toques no céu logo acima de um pilar e no chão em volta dele. O
 * céu não devia pegar nada; o chão devia pegar o chão (não o pilar).
 */
test('ímã: toques no céu e no chão perto de um bloco', async ({ browser }) => {
  test.skip(QUAL !== 'falsos');
  const tela = TELAS.find((t) => t.nome === 'celular')!;
  const { ctx, page } = await abrir(browser, tela, true);
  await montarCenas(page);
  const pilar = await page.evaluate(
    (B) => {
      const e = window.__brumaluz!;
      const p = e.cidade!()!;
      const X = Math.floor(p.nascimento.x) + 90;
      const Z = Math.floor(p.nascimento.z);
      const Y = 114;
      for (let x = X - 7; x <= X + 7; x++)
        for (let z = Z - 7; z <= Z + 7; z++) {
          e.definirBloco!(x, Y - 1, z, B.pedra);
          for (let y = Y; y <= Y + 6; y++) e.definirBloco!(x, y, z, 0);
        }
      e.definirBloco!(X, Y, Z, B.tabuas);
      e.definirBloco!(X, Y + 1, Z, B.tabuas);
      return { X, Y, Z };
    },
    { pedra: Bloco.PEDREGULHO, tabuas: Bloco.TABUAS },
  );
  const linhas: string[] = [];
  const contas: Record<string, { ceu: number; ceuN: number; chao: number; chaoN: number }> = {};
  const modos = (process.env.MODOS ?? 'hoje,esboco-ima-20,esboco-ima-28,esboco-ima-40').split(',');
  for (const m of modos) {
    const ima = /^esboco-ima-(\d+)(-sc)?$/.exec(m);
    await modo(page, m === 'hoje' ? 'hoje' : 'esboco-ima');
    if (ima)
      await page.evaluate(([r, c]) => window.__brumaluz!.esbocoCamera!.ima(r, c), [
        Number(ima[1]),
        !ima[2],
      ] as const);
    const c = (contas[m] = { ceu: 0, ceuN: 0, chao: 0, chaoN: 0 });
    for (const giro of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      // a criança a 2,5 blocos do pilar, olhando para ele, um pouco para baixo
      const pes = {
        x: pilar.X + 0.5 - Math.sin(giro) * 2.5,
        y: pilar.Y,
        z: pilar.Z + 0.5 - Math.cos(giro) * 2.5,
      };
      await irPara(page, { nome: 'pilar', pes, yaw: giro, alvos: [] }, 0, 0.15, 1300);
      const r = await page.evaluate(
        ({ P }) => {
          const e = window.__brumaluz!;
          const ec = e.esbocoCamera!;
          const o: { ceu: boolean[]; chao: boolean[] } = { ceu: [], chao: [] };
          // céu: acima do topo do pilar, de 8 em 8 px a partir da beirada
          const topo = e.telaDoPonto!(P.X + 0.5, P.Y + 2, P.Z + 0.5);
          if (topo) {
            let y = topo.y;
            while (y > 0 && ec.prever(topo.x, y, true).alvo) y -= 2;
            for (const d of [6, 12, 20, 30]) {
              const cru = ec.prever(topo.x, y - d, true);
              if (cru.alvo) continue;
              o.ceu.push(!!ec.prever(topo.x, y - d).alvo);
            }
          }
          // chão: o centro das faces de cima das 8 células em volta do pilar
          for (const [dx, dz] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
            [1, 1],
            [-1, 1],
            [1, -1],
            [-1, -1],
          ]) {
            const s = e.telaDoPonto!(P.X + dx + 0.5, P.Y, P.Z + dz + 0.5);
            if (!s) continue;
            const cru = ec.prever(s.x, s.y, true).alvo;
            if (!cru || cru.y !== P.Y - 1) continue;
            const a = ec.prever(s.x, s.y).alvo;
            o.chao.push(!!a && a.x === P.X && a.z === P.Z && a.y >= P.Y);
          }
          return o;
        },
        { P: pilar },
      );
      c.ceu += r.ceu.filter(Boolean).length;
      c.ceuN += r.ceu.length;
      c.chao += r.chao.filter(Boolean).length;
      c.chaoN += r.chao.length;
    }
    linhas.push(`FALSOS ${m} ceu ${c.ceu}/${c.ceuN} chao-pegou-o-pilar ${c.chao}/${c.chaoN}`);
    console.log(linhas[linhas.length - 1]);
  }
  mkdirSync(PASTA, { recursive: true });
  writeFileSync(`${PASTA}/falsos.json`, JSON.stringify(contas));
  await ctx.close();
});

/** Vídeo do ímã na obra (celular): toques de verdade com o erro do dedo, hoje e esboco-ima. */
test('ímã: vídeo na obra', async ({ browser }) => {
  test.skip(QUAL !== 'video-ima');
  const tela = TELAS.find((t) => t.nome === 'celular')!;
  const { ctx, page } = await abrir(browser, tela, true);
  const cenas = await montarCenas(page);
  const c = cenas.find((q) => q.nome === 'obra')!;
  await irPara(page, c, 0, 0.3, 2500);
  // a colher do pedreiro (enche qualquer fantasma)
  await page
    .waitForFunction(() => (window.__brumaluz!.colherRecebida ?? 0) > 0, undefined, {
      timeout: 25_000,
    })
    .catch(() => undefined);
  await page.evaluate(() => {
    const e = window.__brumaluz!;
    const i = e.inventario as unknown as { obter(i: number): { item: string } | null };
    for (let k = 0; k < 9; k++) if (i.obter(k)?.item === 'colher_pedreiro') e.selecionarSlot!(k);
  });
  mkdirSync(`${PASTA}/videos`, { recursive: true });
  for (const m of ['hoje', 'esboco-ima'] as const) {
    await modo(page, m);
    await page.evaluate(() => window.__brumaluz!.esbocoCamera!.ima(28));
    await irPara(page, c, Math.PI * 0.75, 0.45, 1800);
    const r = sorteio(77);
    await comecarGravacao(page, 30);
    await page.waitForTimeout(600);
    let feitos = 0;
    for (const a of c.alvos) {
      const s = await page.evaluate(
        (a) => window.__brumaluz!.telaDoPonto!(a.x + 0.5, a.y + 0.5, a.z + 0.5),
        a,
      );
      const dx = r.normal() * SIGMA_DEDO;
      const dy = r.normal() * SIGMA_DEDO;
      if (!s) continue;
      const antes = await page.evaluate(() => window.__brumaluz!.obraColocados ?? 0);
      await page.touchscreen.tap(s.x + dx, s.y + dy);
      await page.waitForTimeout(900);
      if ((await page.evaluate(() => window.__brumaluz!.obraColocados ?? 0)) > antes) feitos++;
    }
    await page.waitForTimeout(600);
    await pararGravacao(page, `${PASTA}/videos/celular-obra-${m}.webm`);
    console.log(`VIDEO-IMA ${m} encheu ${feitos}/${c.alvos.length}`);
    // desfaz: os fantasmas voltam para o outro modo
    await page.evaluate((as) => {
      const e = window.__brumaluz!;
      for (const a of as) e.definirBloco!(a.x, a.y, a.z, 0);
    }, c.alvos);
    await page.waitForTimeout(1500);
  }
  await ctx.close();
});
