import { expect, test, type Browser, type Page } from '@playwright/test';
import { convidarEEntrar } from './brincar-palco';
import { desenhoDuasPaginas } from './modo-teste';

/**
 * Spec 010, critério 1: dois navegadores no mesmo mundo. Ana leva o mundo dela para a
 * nuvem pelo painel "Jogar com amigos"; Bia entra pelo "Brincar junto" (spec 041); o que uma faz
 * a outra vê, as duas veem as mesmas criaturas e cada uma vê a outra no mundo.
 */
// spec 042: as duas janelas desenham a cada 3 s no modo de teste (ver e2e/modo-teste.ts)
const DUAS_PAGINAS = desenhoDuasPaginas(3000);

async function jogador(browser: Browser, id: string, apelido: string): Promise<Page> {
  const ctx = await browser.newContext({ ...DUAS_PAGINAS, viewport: { width: 960, height: 540 } });
  await ctx.addInitScript(
    ([i, a]) => {
      localStorage.setItem(
        'terrario:identidade',
        JSON.stringify({ id: i, chave: `chave-de-teste-${i}-0123456789abcdef`, apelido: a }),
      );
    },
    [id, apelido],
  );
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log(`[${apelido}] erro: ${String(e)}`));
  return p;
}
const pronto = (p: Page) =>
  p.waitForFunction(() => window.__brumaluz?.ready, null, { timeout: 180_000 });
const ressincronizacoes = (p: Page) =>
  p.evaluate(() => window.__brumaluz?.ressincronizacoes ?? 0);
const entrarNoJogo = (p: Page) =>
  p.evaluate(() => {
    document.querySelector('.entrada')?.setAttribute('hidden', '');
    window.__brumaluz!.pausarDia = true;
  });

test('dois navegadores no mesmo mundo: convite, entrada pelo link e tudo sincronizado', async ({
  browser,
}) => {
  test.setTimeout(600_000);
  const ana = await jogador(browser, 'ana-e2e', 'Ana');
  await ana.goto('/');
  await pronto(ana);
  // spec 034: um mundo do Doce Reino, de terreno natural no nascimento (o "Meu primeiro mundo"
  // era do Bruma e Luz, que saiu; na Vila Neon, agora o padrão, o bairro tem paredes no
  // caminho de quem anda e o chão é protegido)
  await ana.locator('[data-abrir-mundos]').click();
  await ana.locator('.cartao-tema[data-tema="doce-reino"]').click();
  await ana.locator('button[data-modo="criativo"]').click();
  await ana.locator('[data-novo-nome]').fill('Mundo da Ana');
  await ana.locator('[data-criar-mundo]').click();
  await ana.waitForURL(/mundo=/);
  await pronto(ana);
  await entrarNoJogo(ana);
  // Ana abre o painel e leva o mundo para a nuvem
  await ana.evaluate(() => window.dispatchEvent(new CustomEvent('brumaluz:amigos')));
  await ana.locator('[data-abrir-para-amigos]').click();
  await ana.waitForURL(/sala=/, { timeout: 60_000 });
  await pronto(ana);
  await entrarNoJogo(ana);
  // o convite abre sozinho na primeira vez (spec 041: sem código nem QR Code)
  await expect(ana.locator('[data-painel-amigos]')).toBeVisible({ timeout: 30_000 });
  await expect(ana.locator('[data-codigo-mundo], .amigos .qr')).toHaveCount(0);
  await ana.screenshot({ path: 'test-results/screens/multiplayer-convite.png' });
  await ana.keyboard.press('Escape');

  // spec 041: a Bia entra pelo "Brincar junto" (acha o mundo, bate, a Ana abre a porta)
  const bia = await jogador(browser, 'bia-e2e', 'Bia');
  const t0 = Date.now();
  await convidarEEntrar(ana, bia);
  const entrada = Date.now() - t0;
  console.log(`do título até o mundo pronto, pela porta: ${entrada} ms`);
  await entrarNoJogo(bia);

  // cada uma vê a outra
  await ana.waitForFunction(
    () => (window.__brumaluz!.outrosJogadores?.() ?? []).some((o) => o.apelido === 'Bia'),
    null,
    { timeout: 30_000 },
  );
  await bia.waitForFunction(
    () => (window.__brumaluz!.outrosJogadores?.() ?? []).some((o) => o.apelido === 'Ana'),
    null,
    { timeout: 30_000 },
  );

  // o item na mão aparece no boneco de quem entrou pelo código (bug visto em família;
  // desde a spec 015 o jogo é só em terceira pessoa: a mão é a do boneco)
  const pecasMao = await bia.evaluate(async () => {
    const e = window.__brumaluz!;
    e.inventario!.definir(0, { item: 'picareta_ferro', qtd: 1 });
    e.selecionarSlot!(0);
    await new Promise((r) => setTimeout(r, 600));
    return {
      mao: e.personagem!.malhasMao(),
      visivel: e.personagem!.visivel(),
    };
  });
  console.log(`mão da Bia: ${JSON.stringify(pecasMao)}`);
  expect(pecasMao.visivel.corpo).toBe(true);
  expect(pecasMao.mao).toBeGreaterThan(0);

  // spec 015: o boneco do amigo vira para onde ele anda (não para onde a câmera dele olha).
  // Ana olha para +z e anda de lado (para +x); Bia vê o corpo dela virado para +x.
  await ana.evaluate(() => window.__brumaluz!.apontar!(0, 0.3));
  await ana.keyboard.down('KeyD');
  const virada = await bia.evaluate(async () => {
    const e = window.__brumaluz!;
    const t0 = performance.now();
    let melhor = { corpo: NaN, olhar: NaN };
    while (performance.now() - t0 < 6000) {
      const a = (e.outrosJogadores?.() ?? []).find((o) => o.apelido === 'Ana');
      if (a?.yawCorpo !== undefined && a.yawOlhar !== undefined) {
        melhor = { corpo: a.yawCorpo, olhar: a.yawOlhar };
        const dif = Math.abs(
          Math.atan2(Math.sin(a.yawCorpo - Math.PI / 2), Math.cos(a.yawCorpo - Math.PI / 2)),
        );
        if (dif < 0.35) break;
      }
      await new Promise((r) => requestAnimationFrame(r));
    }
    return melhor;
  });
  await ana.keyboard.up('KeyD');
  console.log(`boneco da Ana visto pela Bia: ${JSON.stringify(virada)}`);
  const dif = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  expect(dif(virada.corpo, Math.PI / 2), 'o corpo vira para onde anda').toBeLessThan(0.35);
  // a cabeça (o olhar) segue a câmera dela, não o corpo
  expect(dif(virada.olhar, virada.corpo)).toBeGreaterThan(0.8);

  // Ana quebra um bloco perto dela: Bia vê
  const cel = await ana.evaluate(() => {
    const e = window.__brumaluz!;
    const [x, y, z] = e.posicao!.map(Math.floor);
    for (let yy = y; yy > y - 6; yy--)
      if (e.bloco!(x + 1, yy, z) !== 0) return { x: x + 1, y: yy, z };
    return null;
  });
  expect(cel).not.toBeNull();
  const antes = await bia.evaluate(({ x, y, z }) => window.__brumaluz!.bloco!(x, y, z), cel!);
  expect(antes).not.toBe(0);
  const t1 = Date.now();
  await ana.evaluate(({ x, y, z }) => window.__brumaluz!.definirBloco!(x, y, z, 0), cel!);
  await bia.waitForFunction(({ x, y, z }) => window.__brumaluz!.bloco!(x, y, z) === 0, cel!, {
    timeout: 15_000,
  });
  console.log(`bloco quebrado por Ana chegou para Bia em ${Date.now() - t1} ms`);

  // Bia coloca um bloco: Ana vê
  await bia.evaluate(({ x, y, z }) => window.__brumaluz!.definirBloco!(x, y, z, 7), cel!);
  await ana.waitForFunction(({ x, y, z }) => window.__brumaluz!.bloco!(x, y, z) === 7, cel!, {
    timeout: 15_000,
  });

  // spec 012: Bia golpeia (no ritmo de quem segura o botão); Ana vê o boneco dela golpeando
  const golpes = bia.evaluate(async () => {
    const e = window.__brumaluz!;
    for (let i = 0; i < 12; i++) {
      e.barramento!.emitir('golpe', { x: 0, y: 0, z: 0, bloco: 1 });
      await new Promise((r) => setTimeout(r, 250));
    }
  });
  const viuGolpe = await ana.evaluate(async () => {
    const e = window.__brumaluz!;
    const t0 = performance.now();
    let viu = false;
    while (performance.now() - t0 < 6000 && !viu) {
      viu = (e.outrosJogadores?.() ?? []).some((o) => o.apelido === 'Bia' && o.golpeando);
      await new Promise((r) => requestAnimationFrame(r));
    }
    return viu;
  });
  await golpes;
  expect(viuGolpe).toBe(true);

  // spec 015: Ana comemora; Bia vê o boneco dela comemorando e o balão em cima da cabeça
  await bia.evaluate(() => {
    const e = window.__brumaluz!;
    const a = (e.outrosJogadores?.() ?? []).find((o) => o.apelido === 'Ana');
    const [x, , z] = e.posicao!;
    if (a) e.apontar!(Math.atan2(a.x - x, a.z - z), 0.15);
  });
  await bia.waitForTimeout(500);
  await ana.evaluate(() => window.__brumaluz!.gestos!.fazer('comemorar'));
  await bia.waitForFunction(
    () =>
      (window.__brumaluz!.outrosJogadores?.() ?? []).some((o) => {
        const g = o as { apelido: string; gesto?: string | null; balao?: string | null };
        return g.apelido === 'Ana' && g.gesto === 'comemorar' && g.balao === 'comemorar';
      }),
    null,
    { timeout: 10_000 },
  );
  await bia.screenshot({ path: 'test-results/gestos015/multiplayer-bia-ve-ana-comemorar.png' });

  // as mesmas criaturas, no mesmo lugar (até 1 bloco de diferença)
  await ana.waitForTimeout(3000);
  // lidas ao mesmo tempo e comparadas pela identidade de cada criatura
  const [ca, cb] = await Promise.all([
    ana.evaluate(() => window.__brumaluz!.criaturas!()),
    bia.evaluate(() => window.__brumaluz!.criaturas!()),
  ]);
  const comuns = ca.filter((a) =>
    cb.some((b) => b.id === a.id && Math.hypot(a.x - b.x, a.z - b.z) < 1.5),
  );
  console.log(
    `criaturas: Ana vê ${ca.length}, Bia vê ${cb.length}, no mesmo lugar ${comuns.length}`,
  );
  if (ca.length) expect(comuns.length).toBeGreaterThanOrEqual(Math.min(ca.length, cb.length) - 1);
  // o mesmo dia e a mesma hora
  const ha = await ana.evaluate(() => window.__brumaluz!.hora!);
  const hb = await bia.evaluate(() => window.__brumaluz!.hora!);
  expect(Math.abs(ha - hb)).toBeLessThan(0.002);

  await bia.screenshot({ path: 'test-results/screens/multiplayer-bia-ve-ana.png' });
  await ana.screenshot({ path: 'test-results/screens/multiplayer-ana-ve-bia.png' });
  // spec 035: na entrada normal, a rede de segurança não ressincroniza nunca
  expect(await ressincronizacoes(ana), 'a Ana não ressincronizou').toBe(0);
  expect(await ressincronizacoes(bia), 'a Bia não ressincronizou').toBe(0);
});

test('porta sem convite: mensagem para criança, sem falar de código, e volta à lista', async ({
  browser,
}) => {
  test.setTimeout(240_000);
  const caio = await jogador(browser, 'caio-e2e', 'Caio');
  // spec 041 (B10): quem chega pela porta sem o verde do dono ouve um "bata de novo"
  await caio.goto('/?porta=PortaSemDono&direto=1');
  await expect(caio.locator('[data-carregando-nuvem]')).toContainText('Bata de novo', {
    timeout: 60_000,
  });
  // nada de termos técnicos na tela, nem de código
  const texto = await caio.locator('[data-carregando-nuvem]').innerText();
  expect(texto).not.toMatch(/erro \d|websocket|1006|undefined|null|código/i);
  await caio.locator('[data-voltar-meu-mundo]').click();
  await pronto(caio);
  await expect(caio.locator('[data-brincar-junto-tela][data-bj-pronta]')).toBeVisible({
    timeout: 30_000,
  });
});
