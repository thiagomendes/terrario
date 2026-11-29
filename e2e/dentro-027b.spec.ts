import { expect, test, type Page } from '@playwright/test';
import { criarMundo, TAMANHOS } from './guia-palco';

/**
 * Spec 027, parte 2 (T26 a T28): o lado de dentro dos três lugares na tela.
 * - Lá dentro, o telhado some (o corte chega a 1) e a câmera fica dentro da sala: em quatro
 *   rumos, ela nunca fica dentro de um bloco e fica em cima da sala (nunca do lado de fora).
 * - A conta da noite por dentro: de noite, a sala não fica escura (o brilho médio da tela).
 * - O Tufinho mora no sofá da Vovó (no assento, a 0,64 do chão).
 */
type Lugar = 'vovo' | 'loja' | 'castelo';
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
type Estado = {
  k: number;
  dentro: boolean;
  camLivre: boolean;
  camOlho: [number, number, number];
  tufinho: { x: number; y: number; z: number } | null;
};

const lerEstado = (page: Page) => page.evaluate(() => (window.__brumaluz as unknown as { salaBaile: () => Estado }).salaBaile());

async function abrir(page: Page): Promise<void> {
  await page.addInitScript(() => {
    try {
      localStorage.setItem('terrario:config', JSON.stringify({ distancia: 5, mostrarFps: false, mostrarAtalhos: false }));
    } catch {
      // sem armazenamento
    }
  });
  await criarMundo(page, 'dentro-027b-t', 'noite-das-fantasias', {}, 1337);
  await page.goto('/?mundo=dentro-027b-t');
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 240_000 });
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
    const e = window.__brumaluz!;
    e.pausarDia = true;
    e.hora = 0.42;
    e.definirClima?.('limpo');
  });
}

async function entrar(page: Page, l: Lugar): Promise<Sala> {
  const s = (await page.evaluate((l) => (window.__brumaluz!.baile!() as unknown as { dentro: { salas: Record<string, Sala> } }).dentro.salas[l], l)) as Sala;
  const mx = (s.x0 + s.x1 + 1) / 2;
  const mz = (s.z0 + s.z1 + 1) / 2;
  await page.evaluate(([x, z, y]) => window.__brumaluz!.teleportar!(x, z, y), [mx, mz, s.y]);
  await expect.poll(async () => (await lerEstado(page)).k, { timeout: 60_000 }).toBe(1);
  return s;
}

test.describe('027b: por dentro', () => {
  test.use(TAMANHOS.empe);

  test('lá dentro o telhado some e a câmera fica dentro da sala, nos três lugares; de noite, nunca escuro', async ({ page }) => {
    test.setTimeout(600_000);
    await abrir(page);
    for (const l of ['vovo', 'loja', 'castelo'] as Lugar[]) {
      const s = await entrar(page, l);
      for (const giro of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        await page.evaluate((g) => window.__brumaluz!.apontar!(g, 0.5), giro);
        await page.waitForTimeout(1200);
        const e = await lerEstado(page);
        expect(e.dentro, `${l}: dentro`).toBe(true);
        expect(e.camLivre, `${l} ${giro.toFixed(2)}: a câmera fora de bloco`).toBe(true);
        const [cx, cy, cz] = e.camOlho;
        // em cima da sala (por cima da parede que sumiu, até o beiral), nunca lá fora; fora do
        // miolo, só por cima da parede (nunca no pé dela, do lado de fora)
        expect(cx, `${l}: a câmera em x`).toBeGreaterThan(s.x0 - 3.2);
        expect(cx).toBeLessThan(s.x1 + 4.2);
        expect(cz, `${l}: a câmera em z`).toBeGreaterThan(s.z0 - 3.2);
        expect(cz).toBeLessThan(s.z1 + 4.2);
        const noMiolo = cx >= s.x0 && cx < s.x1 + 1 && cz >= s.z0 && cz < s.z1 + 1;
        if (!noMiolo) expect(cy, `${l}: fora do miolo, por cima da parede`).toBeGreaterThan(s.y + 2);
      }
      // a conta da noite por dentro: o brilho médio do meio da tela, de noite, lá dentro
      await page.evaluate(() => {
        window.__brumaluz!.hora = 0.96;
      });
      await page.waitForTimeout(1500);
      const png = await page.screenshot({ clip: { x: 95, y: 260, width: 200, height: 320 } });
      const brilho = await page.evaluate(async (b64) => {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const g = c.getContext('2d')!;
        g.drawImage(img, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data;
        let soma = 0;
        for (let i = 0; i < d.length; i += 4) soma += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
        return soma / (d.length / 4) / 255;
      }, png.toString('base64'));
      console.log(`BRILHO DE NOITE ${l} ${brilho.toFixed(3)}`);
      // (de noite de verdade, morna: o brilho médio de uma sala acesa fica bem acima do escuro, que
      // é perto de 0,05; e abaixo do de dia, para a noite parecer noite)
      expect(brilho, `${l}: de noite, a sala não fica escura`).toBeGreaterThan(0.18);
      await page.evaluate(() => {
        window.__brumaluz!.hora = 0.42;
      });
      if (l === 'vovo') {
        // o Tufinho mora no sofá (o assento, a 0,64 do chão da sala)
        const t = (await lerEstado(page)).tufinho;
        expect(t).not.toBeNull();
        expect(Math.abs(t!.y - (s.y + 0.64))).toBeLessThan(0.05);
        expect(t!.x).toBeGreaterThanOrEqual(s.x0);
        expect(t!.x).toBeLessThanOrEqual(s.x1 + 1);
      }
      if (l === 'loja') {
        // o espelho mágico: na frente dele, o toque vira a câmera para a criança em até 0,5 s, e
        // ela volta sozinha depois
        const esp = await page.evaluate(() => (window.__brumaluz!.baile!() as unknown as { dentro: { espelho: { x: number; z: number; dir: number } } }).dentro.espelho);
        const a = (esp.dir * Math.PI) / 2;
        const [kx, kz] = [esp.x + Math.sin(a) * 3.2, esp.z + Math.cos(a) * 3.2];
        await page.evaluate(([x, z, y, g]) => {
          window.__brumaluz!.teleportar!(x, z, y);
          window.__brumaluz!.apontar!(g, 0.9);
        }, [kx, kz, s.y, a + Math.PI]);
        await page.waitForTimeout(1500);
        await page.evaluate(() => (window.__brumaluz as unknown as { baileToque: (q: { a: string }) => void }).baileToque({ a: 'espelho' }));
        await page.waitForTimeout(500);
        const giro = await page.evaluate(() => {
          const e = (window.__brumaluz as unknown as { salaBaile: () => { espelho: { yaw: number } | null; yaw: number } }).salaBaile();
          const alvo = e.espelho?.yaw ?? NaN;
          const y = e.yaw;
          return Math.abs(Math.atan2(Math.sin(alvo - y), Math.cos(alvo - y)));
        });
        expect(giro, 'o espelho vira a câmera em até 0,5 s').toBeLessThan(0.15);
        await page.screenshot({ path: 'test-results/espelho-027b.jpg', type: 'jpeg' });
        await expect.poll(async () => (await lerEstado(page) as unknown as { espelho: unknown }).espelho, { timeout: 6000 }).toBeNull();
      }
      // sai: o telhado volta
      await page.evaluate(([x, z, y]) => window.__brumaluz!.teleportar!(x, z, y), [s.porta[0] + 0.5 - s.fundo[0] * 4, s.porta[1] + 0.5 - s.fundo[1] * 4, s.y]);
      await expect.poll(async () => (await lerEstado(page)).k, { timeout: 30_000 }).toBe(0);
    }
  });

  test('a torre nunca se desfaz: na subida inteira, o corte fica de uma vez e a criança inteira; entrando, nunca transparente', async ({ page }) => {
    test.setTimeout(300_000);
    await abrir(page);
    // entrando pela porta (a câmera ainda do lado de fora): o corte já vale e a criança fica inteira
    const s = (await page.evaluate(() => (window.__brumaluz!.baile!() as unknown as { dentro: { salas: Record<string, Sala> } }).dentro.salas.loja)) as Sala;
    const [px, pz] = s.porta;
    const [fx, fz] = s.fundo;
    await page.evaluate(([x, z, y]) => window.__brumaluz!.teleportar!(x, z, y), [px + 0.5 - fx * 4, pz + 0.5 - fz * 4, s.y]);
    await expect.poll(async () => (await lerEstado(page) as unknown as { malhas?: { salas: string[] } }).malhas?.salas.includes('loja') ?? false, { timeout: 60_000 }).toBe(true);
    await page.evaluate(([x, z, y, yaw]) => {
      window.__brumaluz!.teleportar!(x, z, y);
      window.__brumaluz!.apontar!(yaw, 0.5);
    }, [px + 0.5 + fx * 1.2, pz + 0.5 + fz * 1.2, s.y, Math.atan2(fx, fz)]);
    for (let i = 0; i < 12; i++) {
      await page.waitForTimeout(200);
      const e = (await lerEstado(page)) as unknown as { k: number; paredes: number[] };
      expect([0, 1], 'o corte é de uma vez').toContain(e.k);
      for (const p of e.paredes) expect([0, 1], 'a parede sai de uma vez').toContain(p);
      const op = await page.evaluate(() => (window.__brumaluz as unknown as { personagem: { opacidade?: () => number } }).personagem.opacidade?.() ?? 1);
      expect(op, 'a criança nunca transparente lá dentro').toBe(1);
    }
    // a subida da torre: durante ela toda, o corte do poço fica inteiro (1), sem meio-termo
    const tp = await page.evaluate(() => (window.__brumaluz!.baile!() as unknown as { dentro: { torre: { pe: [number, number, number] } } }).dentro.torre.pe);
    await page.evaluate(([x, z, y]) => window.__brumaluz!.teleportar!(x, z, y), [tp[0], tp[2], tp[1]]);
    await page.waitForTimeout(1500);
    await page.evaluate(() => (window.__brumaluz as unknown as { baileDentro: { torre(): void } }).baileDentro.torre());
    let viuSubida = 0;
    for (let i = 0; i < 40; i++) {
      await page.waitForTimeout(150);
      const fase = await page.evaluate(() => (window.__brumaluz as unknown as { baileDentro: { passeio(): { fase: string } | null } }).baileDentro.passeio()?.fase ?? null);
      if (fase === 'desce') break;
      if (fase !== 'sobe') continue;
      // (o corte e a fase do mesmo quadro: o passeio lido aqui pode já estar na subida um quadro
      // antes do desenho, com a criança ainda no pé da escada, fora da sala; a conta não muda)
      const e = (await lerEstado(page)) as unknown as { k: number; paredes: number[]; subindo: boolean };
      if (!e.subindo) continue;
      viuSubida++;
      expect(e.k, 'na subida, o corte do poço fica inteiro').toBe(1);
      for (const p of e.paredes) expect([0, 1]).toContain(p);
    }
    expect(viuSubida, 'a subida foi vista').toBeGreaterThan(3);
  });

  test('o cartão da n7 espera a festa do palco acabar (a festa é a recompensa; o cartão fecha)', async ({ page }) => {
    test.setTimeout(300_000);
    await criarMundo(page, 'dentro-027b-cartao', 'noite-das-fantasias', { alma: { local: { feitas: ['n1', 'n2', 'n3', 'n4', 'n5'] } } }, 1337);
    await page.goto('/?mundo=dentro-027b-cartao');
    await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 240_000 });
    await page.waitForFunction(() => !!window.__brumaluz!.baileEstado?.(), undefined, { timeout: 60_000 });
    await page.evaluate(() => document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', ''));
    const p = await page.evaluate(
      () =>
        window.__brumaluz!.baile!() as unknown as {
          h: number;
          dentro: { araras: { x: number; z: number }[]; espelho: { x: number; z: number } };
          pontos: { palco: { x0: number; x1: number; z0: number; z1: number; y: number } };
        },
    );
    const ir = async (x: number, z: number, y: number) => {
      await page.evaluate(([x, z, y]) => window.__brumaluz!.teleportar!(x, z, y), [x, z, y + 0.2]);
      await page.waitForTimeout(900);
    };
    const Y = p.h + 1;
    await ir(p.dentro.araras[0].x, p.dentro.araras[0].z + 1.5, Y);
    await page.evaluate(() => window.__brumaluz!.baileDentro!.cabide(0));
    await expect.poll(() => page.evaluate(() => window.__brumaluz!.baileEstado!()?.dp ?? 0), { timeout: 10_000 }).toBe(1);
    await ir(p.dentro.espelho.x - 1.6, p.dentro.espelho.z, Y);
    await page.evaluate(() => window.__brumaluz!.baileDentro!.tocar('espelho'));
    await expect.poll(() => page.evaluate(() => window.__brumaluz!.baileEstado!()?.dp ?? 0), { timeout: 10_000 }).toBe(2);
    const pl = p.pontos.palco;
    await ir((pl.x0 + pl.x1 + 1) / 2, pl.z1 + 0.5, pl.y + 1);
    await page.waitForFunction(() => window.__brumaluz!.festaDoPalco?.()?.tipo === 'desfile', undefined, { timeout: 15_000 });
    const comeco = Date.now();
    // durante a festa, nada de cartão por cima (a criança vê o desfile e continua com os controles)
    for (let i = 0; i < 20; i++) {
      await page.waitForTimeout(500);
      const f = await page.evaluate(() => ({
        festa: !!window.__brumaluz!.festaDoPalco?.(),
        cartao: document.body.dataset.overlay === 'alma-festa' || !!document.querySelector('[data-alma-oba]'),
      }));
      if (!f.festa) break;
      expect(f.cartao, 'o cartão não cobre a festa').toBe(false);
    }
    // e quando ela acaba, o cartão vem (com o "Oba!")
    await page.locator('[data-alma-oba]').waitFor({ state: 'visible', timeout: 15_000 });
    expect(Date.now() - comeco, 'o cartão veio depois da festa').toBeGreaterThan(5000);
  });
});
