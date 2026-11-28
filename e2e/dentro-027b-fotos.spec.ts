import { test, type Browser, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { criarMundo, TAMANHOS, type Tamanho } from './guia-palco';

/**
 * Fotos da 027, parte 2 (T26 a T28): a casa da Vovó, a Loja e o Castelinho por dentro, no jogo de
 * verdade (sem esboço): por fora com a porta aberta, e lá dentro com a câmera do jogo (o telhado
 * some e a câmera olha a sala de cima), de dia e de noite. Só na placa:
 *
 *   E2E_ENV="-e FOTOS_DENTRO=empe,deitado,pc,vovo" scripts/e2e-gpu.sh e2e/dentro-027b-fotos.spec.ts --workers 2 --trace off
 *
 * `FOTOS_DENTRO` escolhe as telas (`empe`, `deitado`, `pc`) e os lugares (`vovo`, `loja`,
 * `castelo`; sem nenhum, os três). As fotos vão para capturas-027/parte2/t26 (a Vovó), t27 (a
 * Loja) e t28 (o Castelinho), com o custo de cada sala em `custo-<lugar>-<tela>.json`.
 */
declare const process: { env: Record<string, string | undefined> };
const QUAL = (process.env.FOTOS_DENTRO ?? '').split(',').filter(Boolean);
test.skip(!QUAL.length, 'fotos de dentro só com FOTOS_DENTRO');
test.describe.configure({ mode: 'parallel' });

type V3 = [number, number, number];
type Lugar = 'vovo' | 'loja' | 'castelo';
/** (`FOTOS_RAIZ`: outra pasta de fotos, como a da rodada do portão, com um lugar em cada subpasta) */
const RAIZ = process.env.FOTOS_RAIZ;
const PASTAS: Record<Lugar, string> = RAIZ
  ? { vovo: `${RAIZ}/vovo`, loja: `${RAIZ}/loja`, castelo: `${RAIZ}/castelo` }
  : {
      vovo: 'capturas-027/parte2/t26',
      loja: 'capturas-027/parte2/t27',
      castelo: 'capturas-027/parte2/t28',
    };
const DIA = 0.42;
const NOITE = 0.96;
const LUGARES = (['vovo', 'loja', 'castelo'] as Lugar[]).filter((l) => !QUAL.some((q) => ['vovo', 'loja', 'castelo'].includes(q)) || QUAL.includes(l));
const TELAS = (['empe', 'deitado', 'pc'] as Tamanho[]).filter((t) => QUAL.includes(t));

interface Sala {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  y: number;
  teto: number;
  porta: [number, number];
  fundo: [number, number];
}

async function abrir(browser: Browser, tamanho: Tamanho): Promise<Page> {
  const page = await (await browser.newContext(TAMANHOS[tamanho])).newPage();
  page.on('pageerror', (e) => console.log(`erro na página: ${String(e)}`));
  await page.addInitScript(() => {
    try {
      localStorage.setItem('terrario:config', JSON.stringify({ distancia: 5, mostrarFps: false, mostrarAtalhos: false, qualidade: 'alta' }));
    } catch {
      // sem armazenamento
    }
  });
  await criarMundo(page, 'dentro-027b', 'noite-das-fantasias', {}, 1337);
  await page.goto(`/?mundo=dentro-027b${tamanho === 'pc' ? '&escala=1' : ''}`);
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 240_000 });
  await page.evaluate((h) => {
    document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
    const e = window.__brumaluz!;
    e.pausarDia = true;
    e.hora = h;
    e.definirClima?.('limpo');
    (window as unknown as { __almaUi?: { hud: { fechar(): void } } }).__almaUi?.hud.fechar();
    const w = window as unknown as { __camFoto: { p: V3; a: V3; fov: number } | null };
    w.__camFoto = null;
    const scene = e.cenaBabylon!();
    scene.onBeforeCameraRenderObservable.add((cam) => {
      const f = w.__camFoto;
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
  }, DIA);
  await page.addStyleTag({ content: '.toast-area, .dica-mira { display: none !important; }' });
  return page;
}

async function camera(page: Page, p: V3 | null, a: V3 = [0, 0, 0], fov = 1.0) {
  await page.evaluate(({ p, a, fov }) => {
    (window as unknown as { __camFoto: unknown }).__camFoto = p ? { p, a, fov } : null;
  }, { p, a, fov });
}
async function foto(page: Page, pasta: string, nome: string, espera = 1000) {
  mkdirSync(pasta, { recursive: true });
  await page.waitForTimeout(espera);
  await page.screenshot({ path: `${pasta}/${nome}.jpg`, type: 'jpeg', quality: 88 });
  console.log(`FOTO ${pasta}/${nome}`);
}
const hora = (page: Page, h: number) =>
  page.evaluate((h) => {
    window.__brumaluz!.hora = h;
  }, h);

/** Põe a criança em (x, z) olhando para `yaw` (a câmera do jogo vai atrás dela). */
async function criancaEm(page: Page, x: number, y: number, z: number, yaw: number, pitch = 0.5) {
  await page.evaluate(
    ({ x, y, z, yaw, pitch }) => {
      const e = window.__brumaluz!;
      e.teleportar!(x, z, y);
      e.apontar!(yaw, pitch);
    },
    { x, y, z, yaw, pitch },
  );
}

/** A sala do plano (e espera o pedaço chegar). */
async function sala(page: Page, l: Lugar): Promise<Sala> {
  const s = (await page.evaluate((l) => (window.__brumaluz!.baile!() as unknown as { dentro: { salas: Record<string, unknown> } }).dentro.salas[l], l)) as Sala;
  // perto da porta, do lado de fora, e espera a sala montar
  const [px, pz] = s.porta;
  const [fx, fz] = s.fundo;
  await criancaEm(page, px + 0.5 - fx * 4, s.y, pz + 0.5 - fz * 4, Math.atan2(fx, fz));
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(1000);
    const pronta = await page.evaluate(
      (l) => ((window.__brumaluz as unknown as { salaBaile?: () => { malhas?: { salas: string[] } } }).salaBaile?.()?.malhas?.salas ?? []).includes(l),
      l,
    );
    if (pronta) break;
  }
  await page.waitForTimeout(2500);
  return s;
}

async function lugar(page: Page, l: Lugar, tela: Tamanho) {
  const s = await sala(page, l);
  const pasta = `${PASTAS[l]}/${tela === 'pc' ? 'computador' : tela}`;
  const [px, pz] = s.porta;
  const [fx, fz] = s.fundo;
  const mx = (s.x0 + s.x1 + 1) / 2;
  const mz = (s.z0 + s.z1 + 1) / 2;
  const yawFundo = Math.atan2(fx, fz);
  for (const [h, n] of [
    [DIA, 'dia'],
    [NOITE, 'noite'],
  ] as const) {
    await hora(page, h);
    // por fora: a porta aberta, a criança no vão (a câmera de foto, na frente e um pouco de cima)
    await criancaEm(page, px + 0.5 - fx * 1.5, s.y, pz + 0.5 - fz * 1.5, yawFundo + Math.PI, 0.3);
    // (a câmera de foto no lugar livre mais longe, de 9 a 4 blocos: na frente do Castelinho há uma
    // moita alta, e a 9 a foto saía verde, de dentro dela)
    // (t32: com a tela em pé, estreita, a câmera de foto vai mais longe e mais alto, com a lente mais
    // aberta, e olha mais para cima: a fachada inteira e, no castelinho, a torre; de perto, só se
    // via a porta, e o poste da frente tapava a criança)
    const emPe = tela === 'empe';
    const [d0, alto, olhar] = emPe ? [17, l === 'castelo' ? 13 : 6.5, l === 'castelo' ? 5 : 3] : [9, 4.5, 1.5];
    // (no castelinho, a foto puxa para o lado da torre, que fica na quina, e vai mais alto, por cima
    // da moita da frente)
    let [lx, lz] = [0, 0];
    if (emPe && l === 'castelo') {
      const [tcx, tcz] = await page.evaluate(() => (window.__brumaluz!.baile!() as unknown as { dentro: { torre: { centro: [number, number] } } }).dentro.torre.centro);
      const vx = tcx - (px + 0.5);
      const vz = tcz - (pz + 0.5);
      const ao = vx * fx + vz * fz;
      [lx, lz] = [(vx - ao * fx) * 0.45, (vz - ao * fz) * 0.45];
    }
    const longe = await page.evaluate(
      ({ px, pz, fx, fz, y, d0 }) => {
        const e = window.__brumaluz as unknown as { bloco: (x: number, y: number, z: number) => number };
        const livre = (x: number, yy: number, z: number) =>
          [0, -1, 1].every((dy) => e.bloco(Math.floor(x), Math.floor(yy + dy), Math.floor(z)) === 0);
        for (let dd = d0; dd >= 4; dd -= 0.5) if (livre(px + 0.5 - fx * dd, y, pz + 0.5 - fz * dd)) return dd;
        return 4;
      },
      { px: px + lx, pz: pz + lz, fx, fz, y: s.y + alto, d0 },
    );
    await camera(page, [px + lx + 0.5 - fx * longe, s.y + alto, pz + lz + 0.5 - fz * longe], [px + lx + 0.5, s.y + olhar, pz + lz + 0.5], emPe ? 1.5 : 0.95);
    await foto(page, pasta, `${l}-fora-${n}`, 1500);
    await camera(page, null);
    // entrando: na porta, olhando para o fundo (o telhado começa a sumir)
    await criancaEm(page, px + 0.5 + fx * 1.2, s.y, pz + 0.5 + fz * 1.2, yawFundo);
    await foto(page, pasta, `${l}-entrando-${n}`, 2600);
    // lá dentro, no meio, com a câmera do jogo olhando o fundo, e depois de lado
    await criancaEm(page, mx - fx * 0.5, s.y, mz - fz * 0.5, yawFundo);
    await foto(page, pasta, `${l}-dentro-${n}`, 2600);
    console.log(
      `CAMERA ${l} ${tela} ${JSON.stringify(
        await page.evaluate(() => {
          const e = (window.__brumaluz as unknown as { salaBaile: () => { camOlho: number[]; camDist: number; k: number; paredes: number[] } }).salaBaile();
          return { olho: e.camOlho.map((v) => +v.toFixed(2)), dist: +e.camDist.toFixed(2), k: e.k, paredes: e.paredes, pitch: (window.__brumaluz as unknown as { cenaBabylon: () => { activeCamera: { rotation: { x: number } } } }).cenaBabylon().activeCamera.rotation.x };
        }),
      )}`,
    );
    await criancaEm(page, mx, s.y, mz, yawFundo + Math.PI / 2);
    await foto(page, pasta, `${l}-dentro-lado-${n}`, 2600);
    await criancaEm(page, mx, s.y, mz, yawFundo - Math.PI / 2);
    await foto(page, pasta, `${l}-dentro-outro-lado-${n}`, 2600);
  }
  if (l === 'loja') {
    // vestir a fantasia da arara (a Gatinha) e o espelho mágico virando a câmera para a criança
    await hora(page, DIA);
    const d = await page.evaluate(() => (window.__brumaluz!.baile!() as unknown as { dentro: { araras: { x: number; z: number; dir: number; fantasia: string }[]; espelho: { x: number; z: number; dir: number } } }).dentro);
    for (const [i, nome] of [
      [4, 'gatinha'],
      [5, 'morceguinho'],
    ] as const) {
      const a = d.araras[i];
      if (!a) continue;
      const g = (a.dir * Math.PI) / 2;
      await criancaEm(page, a.x + Math.sin(g) * 1.6, s.y, a.z + Math.cos(g) * 1.6, g + Math.PI);
      await page.waitForTimeout(600);
      await page.evaluate((i) => (window.__brumaluz as unknown as { baileDentro: { cabide(i: number): void } }).baileDentro.cabide(i), i);
      await page.waitForTimeout(1500);
      // a prova: a criança grande no meio, já vestida, de frente, com a arara atrás dela (ela
      // vira de costas para a arara e a câmera de foto fica na frente)
      const [kx, kz] = [a.x + Math.sin(g) * 1.6, a.z + Math.cos(g) * 1.6];
      // (a câmera do jogo do lado da sala: a parede da arara fica de pé atrás dela)
      await criancaEm(page, kx, s.y, kz, g + Math.PI);
      // (o corpo parado, virado para a câmera de foto: ele só vira quando anda)
      await page.evaluate((y) => (window.__brumaluz as unknown as { travarYaw?: (y: number | null) => void }).travarYaw?.(y), g);
      await page.waitForTimeout(500);
      // (a câmera de foto dentro da sala: na loja estreita, a 3 blocos ela passava da parede da
      // frente e aparecia a vila; mirada na criança, inteira e no meio)
      let dd = 3.0;
      const dentroDaSala = (x: number, z: number) => x > s.x0 + 0.3 && x < s.x1 + 0.7 && z > s.z0 + 0.3 && z < s.z1 + 0.7;
      while (dd > 1.6 && !dentroDaSala(kx + Math.sin(g) * dd, kz + Math.cos(g) * dd)) dd -= 0.1;
      await camera(page, [kx + Math.sin(g) * dd, s.y + 1.5, kz + Math.cos(g) * dd], [kx, s.y + 0.95, kz], tela === 'empe' ? 1.25 : 1.05);
      await foto(page, pasta, `loja-vestiu-${nome}`, 900);
      await camera(page, null);
      await page.evaluate(() => (window.__brumaluz as unknown as { travarYaw?: (y: number | null) => void }).travarYaw?.(null));
      const e = d.espelho;
      const ge = (e.dir * Math.PI) / 2;
      await criancaEm(page, e.x + Math.sin(ge) * 3.2, s.y, e.z + Math.cos(ge) * 3.2, ge + Math.PI);
      await page.waitForTimeout(900);
      await page.evaluate(() => (window.__brumaluz as unknown as { baileToque: (q: { a: string }) => void }).baileToque({ a: 'espelho' }));
      await foto(page, pasta, `loja-espelho-${nome}`, 900);
      await page.waitForTimeout(3200);
    }
  }
  if (l === 'castelo') {
    // a torre num toque: subindo (2 s) e descendo pelo escorregador (5,5 s), a câmera do jogo
    const tp = await page.evaluate(() => (window.__brumaluz!.baile!() as unknown as { dentro: { torre: { pe: [number, number, number] } } }).dentro.torre.pe);
    await hora(page, DIA);
    await criancaEm(page, tp[0], s.y, tp[2], 0);
    await page.waitForTimeout(800);
    await page.evaluate(() => (window.__brumaluz as unknown as { baileDentro: { torre(): void } }).baileDentro.torre());
    await foto(page, pasta, 'castelo-torre-subindo', 1400);
    await foto(page, pasta, 'castelo-torre-subindo-2', 1200);
    await foto(page, pasta, 'castelo-torre-subindo-3', 1000);
    await foto(page, pasta, 'castelo-torre-descendo', 1900);
    // (t32: a chegada no chão, com a câmera do jogo: a criança inteira acima da interface)
    await page.waitForFunction(() => !(window.__brumaluz as unknown as { baileDentro: { passeio(): unknown } }).baileDentro.passeio(), undefined, { timeout: 15_000 });
    await foto(page, pasta, 'castelo-torre-chegada', 900);
    await page.waitForTimeout(2000);
  }
  if (l === 'castelo') {
    // a torre por fora: o escorregador em espiral do lado livre (leste), de dia e de noite
    const tr = await page.evaluate(() => (window.__brumaluz!.baile!() as unknown as { dentro: { torre: { eixo: [number, number]; centro: [number, number]; alto: number; pe: [number, number, number] } } }).dentro.torre);
    // o vão da sala para a torre, com a escada em caracol (a câmera do jogo, no pé da escada)
    await hora(page, DIA);
    await criancaEm(page, tr.pe[0], s.y, tr.pe[2], Math.atan2(tr.centro[0] - tr.pe[0], tr.centro[1] - tr.pe[2]));
    await foto(page, pasta, 'castelo-vao-escada-dia', 2600);
    const [ex, ez] = tr.eixo;
    // (t32: a criança na saída do escorregador, de frente para a câmera de foto, que fica mais longe
    // e olha mais baixo: ela inteira acima dos botões e da barra, com a torre e a espiral em cima)
    const [sx, , sz] = (await page.evaluate(() => (window.__brumaluz!.baile!() as unknown as { dentro: { torre: { saida: [number, number, number] } } }).dentro.torre.saida));
    await criancaEm(page, sx, s.y, sz, Math.atan2(9, 8));
    await page.evaluate((y) => (window.__brumaluz as unknown as { travarYaw?: (y: number | null) => void }).travarYaw?.(y), Math.atan2(9, 8));
    // (em pé, mais alto e não tão longe: por cima das árvores da frente)
    const [cl, ch, ca, fovE] = tela === 'empe' ? [1.45, 11, 3.6, 1.45] : [1.35, 7, 3.2, 1.0];
    for (const [h, n] of [
      [DIA, 'dia'],
      [NOITE, 'noite'],
    ] as const) {
      await hora(page, h);
      await camera(page, [ex + 9 * cl, s.y + ch, ez + 8 * cl], [(ex + sx) / 2, s.y + ca, (ez + sz) / 2], fovE);
      await foto(page, pasta, `castelo-torre-escorregador-${n}`, 1800);
      const naTela = await page.evaluate(([x, y, z]) => window.__brumaluz!.telaDoPonto!(x, y, z), [sx, s.y, sz] as const);
      console.log(`ESCORREGADOR ${tela} ${n} pés na tela: ${naTela ? Math.round(naTela.y) : 'fora'}`);
    }
    await camera(page, null);
    await page.evaluate(() => (window.__brumaluz as unknown as { travarYaw?: (y: number | null) => void }).travarYaw?.(null));
  }
  // o custo da sala (as chamadas de desenho da cena e o que a sala soma), de dentro, de dia
  await hora(page, DIA);
  await criancaEm(page, mx, s.y, mz, yawFundo);
  await page.waitForTimeout(2000);
  const custo = await page.evaluate(async () => {
    const e = window.__brumaluz!;
    // (o contador de chamadas soma sempre: a diferença dividida pelos quadros)
    const d0 = e.desenho?.();
    let n = 0;
    await new Promise<void>((ok) => {
      const t0 = performance.now();
      const f = () => {
        n++;
        if (performance.now() - t0 < 1500) requestAnimationFrame(f);
        else ok();
      };
      requestAnimationFrame(f);
    });
    const d1 = e.desenho?.();
    const sb = (e as unknown as { salaBaile?: () => unknown }).salaBaile?.();
    const pecas = (e as unknown as { bailePecas?: () => unknown }).bailePecas?.();
    return { chamadas: d0 && d1 ? Math.round((d1.chamadas - d0.chamadas) / n) : -1, sala: sb, pecas };
  });
  console.log(`CUSTO ${l} ${tela} ${JSON.stringify(custo)}`);
  mkdirSync(PASTAS[l], { recursive: true });
  writeFileSync(`${PASTAS[l]}/custo-${l}-${tela}.json`, JSON.stringify(custo, null, 1));
}

for (const tela of TELAS)
  test(`fotos de dentro (${tela})`, async ({ browser }) => {
    test.setTimeout(900_000);
    const page = await abrir(browser, tela);
    for (const l of LUGARES) await lugar(page, l, tela);
    await page.context().close();
  });
