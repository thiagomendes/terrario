import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

/**
 * Spec 040 (T07): o som de dentro de casa, montado no jogo de verdade (Vila Neon, celular em pé).
 * Uma casinha 5 × 5 de tábuas com porta, posta pelas edições: com a porta aberta o abrigo dá
 * `aberto`, com ela fechada `fechado`, e um passo para fora `fora` (com os alvos do caminho de fora
 * no motor). A Casa anos 80 pronta (sem porta) dá `aberto`. Com a criança dentro, o bicho de fora e
 * o trovão passam pelo caminho de fora (`@fora` no registro dos testes de tela). As fotos são só a
 * prova da montagem (nada muda na tela).
 */
const PASTA = 'capturas-040';
const ALVOS = {
  fora: { corteHz: 20000, ganhoDb: 0, chuvaCorteHz: 20000, chuvaGanhoDb: 0 },
  aberto: { corteHz: 1800, ganhoDb: -6, chuvaCorteHz: 4000, chuvaGanhoDb: -6 },
  fechado: { corteHz: 1000, ganhoDb: -9, chuvaCorteHz: 2500, chuvaGanhoDb: -9 },
} as const;
type Estado = keyof typeof ALVOS;

function coletarErros(page: Page): string[] {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') erros.push(`console.error: ${m.text()}`);
  });
  return erros;
}

async function pronto(page: Page) {
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, {
    timeout: 180_000,
  });
}

async function mundoNovo(page: Page) {
  await page.goto('/');
  await pronto(page);
  await page.locator('[data-abrir-mundos]').click();
  await page.locator('.cartao-tema[data-tema="vila-neon"]').click();
  await page.locator('button[data-modo="criativo"]').click();
  await page.locator('[data-novo-nome]').fill('Abrigo');
  await page.locator('[data-criar-mundo]').click();
  await page.waitForURL(/mundo=/);
  await pronto(page);
  expect(await page.evaluate(() => window.__brumaluz!.tema)).toBe('vila-neon');
}

/** Liga o som (o toque em "entrar"): o abrigo mede mesmo sem som, mas o registro e o motor querem. */
async function ligarSom(page: Page) {
  await page.locator('.entrada').click();
  await expect
    .poll(() => page.evaluate(() => window.__brumaluz!.audio!.estado), { timeout: 15_000 })
    .toBe('ativo');
  await page.evaluate(() => {
    document.querySelector('.entrada')?.setAttribute('hidden', '');
    window.__brumaluz!.pausarDia = true;
  });
}

const medidas = (page: Page) => page.evaluate(() => window.__brumaluz!.abrigo!().medidas);

/**
 * Espera uma medida nova (depois de `antes`) com o estado e os alvos do motor (que ele recebe no
 * quadro seguinte ao da medida; o teleporte zera o estado na hora, antes de medir).
 */
async function esperarAbrigo(page: Page, estado: Estado, antes: number) {
  await expect
    .poll(
      async () => {
        const a = await page.evaluate(() => window.__brumaluz!.abrigo!());
        return { estado: a.estado, alvo: a.alvo, mediuDeNovo: a.medidas > antes };
      },
      { timeout: 20_000 },
    )
    .toEqual({ estado, alvo: ALVOS[estado], mediuDeNovo: true });
  return page.evaluate(() => window.__brumaluz!.abrigo!());
}

async function foto(page: Page, nome: string) {
  mkdirSync(PASTA, { recursive: true });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${PASTA}/${nome}.jpg`, quality: 85 });
}

test('a casinha com porta, a Casa anos 80, o bicho de fora e o trovão', async ({ page }) => {
  test.setTimeout(600_000);
  const erros = coletarErros(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await mundoNovo(page);
  await ligarSom(page);

  // o terreno da casinha: longe da vila (o show cala os bichos em volta do festival, e as peças
  // da vila não se desfazem), uma laje de pedra com ar em cima e a casinha de tábuas, com a porta
  // no meio da parede de z0
  const lugar = await page.evaluate(async () => {
    const e = window.__brumaluz!;
    const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
    e.hora = 0.5;
    const f = e.vila!()!.zonas.festival;
    const [x0, , z0] = e.posicao!;
    let fx = Math.floor(x0);
    let fz = Math.floor(z0);
    const cx = (f.x0 + f.x1) / 2;
    const cz = (f.z0 + f.z1) / 2;
    const d = Math.hypot(fx - cx, fz - cz);
    if (d < 150) {
      const ux = d > 0 ? (fx - cx) / d : 1;
      const uz = d > 0 ? (fz - cz) / d : 0;
      fx = Math.floor(cx + ux * 160);
      fz = Math.floor(cz + uz * 160);
    }
    e.teleportar!(fx + 0.5, fz + 0.5);
    await espera(2000);
    const fy = Math.floor(e.posicao![1]);
    const lote: { x: number; y: number; z: number; v: number }[] = [];
    const R = 12;
    for (let dx = -R; dx <= R; dx++)
      for (let dz = -R; dz <= R; dz++) {
        lote.push({ x: fx + dx, y: fy - 1, z: fz + dz, v: 45 });
        // (o ar em cima até passar da altura que o abrigo olha procurando teto)
        for (let h = 0; h < 20; h++) lote.push({ x: fx + dx, y: fy + h, z: fz + dz, v: 0 });
      }
    // a casinha: de fx-3 a fx+3 (5 × 5 por dentro), quatro de altura e o teto
    const TABUAS = 7;
    const PORTA_ABERTA = 58;
    for (let x = fx - 3; x <= fx + 3; x++)
      for (let z = fz - 3; z <= fz + 3; z++) {
        const borda = x === fx - 3 || x === fx + 3 || z === fz - 3 || z === fz + 3;
        for (let h = 0; h < 4; h++) {
          const porta = x === fx && z === fz - 3 && h < 2;
          lote.push({ x, y: fy + h, z, v: porta ? PORTA_ABERTA : borda ? TABUAS : 0 });
        }
        lote.push({ x, y: fy + 4, z, v: TABUAS });
        lote.push({ x, y: fy - 1, z, v: TABUAS });
      }
    e.editarLote!(lote);
    await espera(500);
    await e.sincronizar!();
    // a casinha e o quintal dela ficaram como foram postos (o que valeu por último em cada
    // célula); mais longe, uma folha de árvore que ficou não muda nada
    const posto = new Map<string, number>();
    for (const c of lote)
      if (Math.abs(c.x - fx) <= 6 && Math.abs(c.z - fz) <= 6) posto.set(`${c.x},${c.y},${c.z}`, c.v);
    const diferentes: string[] = [];
    for (const [k, v] of posto) {
      const [x, y, z] = k.split(',').map(Number);
      if (e.bloco!(x, y, z) !== v) diferentes.push(`${k}: ${e.bloco!(x, y, z)} e não ${v}`);
    }
    return { fx, fy, fz, diferentes: diferentes.slice(0, 10) };
  });
  expect(lugar.diferentes).toEqual([]);
  const { fx, fy, fz } = lugar;
  const ir = (x: number, z: number) =>
    page.evaluate(([x, z, y]) => window.__brumaluz!.teleportar!(x, z, y), [x, z, fy] as const);
  const porta = (v: number) =>
    page.evaluate(
      ([fx, fy, fz, v]) => {
        const e = window.__brumaluz!;
        e.editarLote!([
          { x: fx, y: fy, z: fz - 3, v },
          { x: fx, y: fy + 1, z: fz - 3, v },
        ]);
      },
      [fx, fy, fz, v] as const,
    );

  // dentro, com a porta aberta
  let antes = await medidas(page);
  await ir(fx + 0.5, fz + 0.5);
  const aberto = await esperarAbrigo(page, 'aberto', antes);
  // (as 25 colunas de dentro, e o vão da porta aberta pode entrar na região)
  expect(aberto.colunas).toBeGreaterThanOrEqual(25);
  expect(aberto.colunas).toBeLessThanOrEqual(26);
  await foto(page, 'casinha-porta-aberta');
  // a porta fecha: o abrigo mede de novo, sem sair do lugar
  antes = await medidas(page);
  await porta(57);
  await esperarAbrigo(page, 'fechado', antes);
  await foto(page, 'casinha-porta-fechada');
  // um passo para fora (do lado da porta)
  antes = await medidas(page);
  await ir(fx + 0.5, fz - 5.5);
  await esperarAbrigo(page, 'fora', antes);
  await foto(page, 'casinha-fora');

  // a Casa anos 80 pronta (sem porta): no nível da porta aberta
  const casa = await page.evaluate(async () => {
    const e = window.__brumaluz!;
    const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const c = e.vila!()!.pontos.casa;
    const mx = (c.dentro.x0 + c.dentro.x1) / 2;
    const mz = (c.dentro.z0 + c.dentro.z1) / 2;
    e.teleportar!(mx, mz, c.y);
    await espera(2500);
    // a célula andável mais perto do meio (sem móvel nem parede)
    let melhor: [number, number] | null = null;
    let dm = Infinity;
    for (let x = c.dentro.x0; x <= c.dentro.x1; x++)
      for (let z = c.dentro.z0; z <= c.dentro.z1; z++) {
        if (e.bloco!(x, c.y, z) !== 0 || e.bloco!(x, c.y + 1, z) !== 0) continue;
        if (e.bloco!(x, c.y - 1, z) === 0) continue;
        const d = Math.hypot(x + 0.5 - mx, z + 0.5 - mz);
        if (d < dm) {
          dm = d;
          melhor = [x, z];
        }
      }
    const antes = e.abrigo!().medidas;
    if (melhor) e.teleportar!(melhor[0] + 0.5, melhor[1] + 0.5, c.y);
    return { melhor, antes };
  });
  expect(casa.melhor).not.toBeNull();
  await esperarAbrigo(page, 'aberto', casa.antes);
  await foto(page, 'casa-anos-80');

  // de volta à casinha fechada, de noite: os bichos lá fora e o trovão passam pelo caminho de fora
  antes = await medidas(page);
  await ir(fx + 0.5, fz + 0.5);
  await esperarAbrigo(page, 'fechado', antes);
  // (o registro guarda só os últimos 300: cada olhada junta o que viu)
  const vistos = new Set<string>();
  const novos = async () => {
    for (const s of await page.evaluate(() => window.__brumaluz!.sonsTocados!())) vistos.add(s);
    return [...vistos];
  };
  const doBichoOuTrovao = (s: string) => /espectro|trovao/.test(s);
  expect((await novos()).filter(doBichoOuTrovao)).toEqual([]);
  await page.evaluate(
    ([fx, fy, fz]) => {
      const e = window.__brumaluz!;
      e.hora = 0;
      for (const [dx, dz] of [
        [8, 0],
        [-8, 0],
        [0, 8],
      ])
        e.invocar!('espectro', fx + dx + 0.5, fy, fz + dz + 0.5);
      e.definirClima!('tempestade');
    },
    [fx, fy, fz] as const,
  );
  await expect
    .poll(async () => (await novos()).some((s) => /^(gravada|sintese):chamado:espectro@fora$/.test(s)), {
      timeout: 60_000,
      intervals: [1000],
    })
    .toBe(true);
  await expect
    .poll(async () => (await novos()).includes('efeito:trovao@fora'), {
      timeout: 90_000,
      intervals: [1000],
    })
    .toBe(true);
  // o abrigo não saiu do lugar com a chuva e os bichos
  expect((await page.evaluate(() => window.__brumaluz!.abrigo!())).estado).toBe('fechado');
  await foto(page, 'casinha-tempestade');
  expect(erros, erros.join('\n')).toEqual([]);
});
