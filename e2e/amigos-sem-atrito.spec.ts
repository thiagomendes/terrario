import { expect, test, type Browser, type Page } from '@playwright/test';
import { IDS_TEMAS } from './temas';
import { abrirLista, acharCartao, agoraMs, brasaoDoMundo, convidarEEntrar } from './brincar-palco';

/**
 * Spec 011, amigos sem atrito: o mundo já nasce para jogar junto e entrar é um toque.
 * Mede toques e tempos de cada caminho (criar com amigos e, spec 041, entrar pelo "Brincar
 * junto", no lugar do link e do código) e confere o "parar de jogar com amigos" com o que os
 * amigos construíram.
 */
async function jogador(
  browser: Browser,
  id: string,
  apelido: string,
  celular = false,
): Promise<Page> {
  const ctx = await browser.newContext(
    celular
      ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1280, height: 720 } },
  );
  // a identidade só é criada uma vez (depois o jogo guarda o apelido que a criança escolher)
  await ctx.addInitScript(
    ([i, a]) => {
      if (localStorage.getItem('terrario:identidade')) return;
      localStorage.setItem(
        'terrario:identidade',
        JSON.stringify({ id: i, chave: `chave-de-teste-${i}-0123456789abcdef`, apelido: a }),
      );
    },
    [id, apelido],
  );
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log(`[${id}] erro: ${String(e)}`));
  return p;
}
const pronto = (p: Page) =>
  p.waitForFunction(() => window.__brumaluz?.ready === true, null, { timeout: 180_000 });
const ressincronizacoes = (p: Page) =>
  p.evaluate(() => window.__brumaluz?.ressincronizacoes ?? 0);
const TECNICO = /websocket|erro \d|1006|exception|undefined|\bnull\b|NaN/i;

test('criar com amigos, entrar pelo link e pelo código, e parar de jogar com amigos', async ({
  browser,
}) => {
  test.setTimeout(900_000);
  const sufixo = Date.now().toString(36);

  // 1. Ana cria um mundo já com amigos, sem apelido no aparelho
  const ana = await jogador(browser, `ana-${sufixo}`, '');
  await ana.goto('/');
  await pronto(ana);
  await ana.locator('[data-abrir-mundos]').click();
  await ana.locator('.form-novo [data-tema="exploracao-lunar"]').click();
  await ana.locator('[data-novo-nome]').fill('Base da Ana');
  await ana.locator('[data-com-amigos]').check();
  // nome sugerido do tema já preenchido (nunca "Jogador")
  const sugerido = await ana.locator('[data-novo-apelido]').inputValue();
  expect(sugerido).toMatch(/Lunar$/);
  expect(sugerido).not.toMatch(/Jogador/);
  // spec 041: o apelido com número (ou palavra proibida) é recusado com um balançar gentil, e o
  // campo ganha a sugestão no lugar
  await ana.locator('[data-novo-apelido]').fill('Ana 11999');
  await ana.locator('[data-criar-mundo]').click();
  await expect(ana.locator('[data-novo-apelido]')).toHaveAttribute('data-apelido-recusado', '');
  await expect(ana.locator('[data-novo-apelido]')).toHaveValue(sugerido);
  await ana.locator('[data-novo-apelido]').fill('Ana');
  const t0 = Date.now();
  await ana.locator('[data-criar-mundo]').click();
  // o convite aparece no mundo, sem tela intermediária para tocar; spec 041: sem código, link,
  // QR nem "Copiar convite" (os amigos acham o mundo no "Brincar junto")
  await expect(ana.locator('[data-painel-amigos] [data-esperando]')).toBeVisible({
    timeout: 120_000,
  });
  const ateCodigo = Date.now() - t0;
  console.log(`criar com amigos até o convite na tela: ${ateCodigo} ms`);
  await expect(ana.locator('[data-codigo-mundo], .amigos .qr, [data-copiar-convite]')).toHaveCount(0);
  await expect(ana.locator('[data-painel-amigos]')).not.toContainText(/código/i);
  // (o código do mundo é só da dona, no endereço dela: um link antigo, mais embaixo)
  const codigo = new URL(ana.url()).searchParams.get('sala');
  expect(codigo).toMatch(/^[A-Z]+-[A-Z]+-\d\d$/);
  // a tela de título não aparece em mundo com amigos
  await expect(ana.locator('.entrada')).toBeHidden();
  await ana.screenshot({
    path: 'capturas-temas/amigos-convite-no-mundo.jpg',
    type: 'jpeg',
    quality: 80,
  });

  // 2. Bia, no celular e sem apelido, entra pelo "Brincar junto" (spec 041): acha o mundo na
  // lista, bate, e a Ana abre a porta no cartão; nada digitado
  const bia = await jogador(browser, `bia-${sufixo}`, '', true);
  const medidaBia = await convidarEEntrar(ana, bia);
  const linkAteJogando = medidaBia.ateJogando;
  console.log(`porta: do aceito até jogando: ${linkAteJogando} ms`);
  await expect(bia.locator('.entrada')).toBeHidden();
  await expect(bia.locator('input[type=text]:visible')).toHaveCount(0);
  await bia.waitForTimeout(1500);
  await bia.screenshot({
    path: 'capturas-temas/amigos-bia-no-mundo-celular.jpg',
    type: 'jpeg',
    quality: 80,
  });
  // o som sai no primeiro toque no mundo (a página nova veio da porta, sem toque nela)
  await bia.touchscreen.tap(200, 420);
  await expect
    .poll(() => bia.evaluate(() => window.__brumaluz!.audio?.estado), { timeout: 10_000 })
    .toBe('ativo');

  // a Ana vê a Bia chegar no cartão (brilhando) e no botão de amigos, com o nome sugerido
  await expect(ana.locator('[data-lista-jogadores] li')).toHaveCount(2, { timeout: 5_000 });
  const nomeBia = await ana.locator('[data-lista-jogadores] li').nth(1).innerText();
  console.log(`nome da Bia no cartão da Ana: ${nomeBia}`);
  // (o sugerido leva o tema do mundo em que ela entrou pela porta: a Exploração Lunar)
  expect(nomeBia).toMatch(/Lunar/);
  expect(nomeBia).not.toMatch(/Jogador/);
  await ana.locator('[data-comecar-a-jogar]').click();
  await expect(ana.locator('[data-botao-amigos]')).toHaveAttribute('data-quantos', '2');

  // 3. Caio, no computador, também entra pelo "Brincar junto" (spec 041: o "Entrar com código"
  // saiu do título)
  const caio = await jogador(browser, `caio-${sufixo}`, 'Caio');
  await caio.goto('/');
  await pronto(caio);
  await expect(caio.locator('[data-entrar-com-codigo]')).toHaveCount(0);
  await convidarEEntrar(ana, caio);
  // sem segundo "Jogar": já está no mundo
  await expect(caio.locator('.entrada')).toBeHidden();
  // entrou direto (sem toque nesta página): a tela cheia entra no primeiro clique no jogo
  expect(await caio.evaluate(() => !!document.fullscreenElement)).toBe(false);
  await caio.mouse.click(400, 300);
  await expect
    .poll(() => caio.evaluate(() => !!document.fullscreenElement), { timeout: 5_000 })
    .toBe(true);
  await expect(ana.locator('[data-botao-amigos]')).toHaveAttribute('data-quantos', '3', {
    timeout: 5_000,
  });

  // a meta da spec 041 para a entrada (no lugar do "do toque em Entrar até jogando" do link, que
  // entrava sem trocar de página e saiu por decisão do dono): da saída da página pela porta até
  // jogando, no máximo a entrada da mesma visita pelo código mais 0,5 s, na mesma rodada e na
  // mesma máquina. Cada lado vale a melhor de duas (a carga de página varia segundos de uma vez
  // para outra): a porta é a primeira entrada e a volta recarregando pelo mesmo endereço; o
  // código, duas idas pelo endereço do código (o servidor aceita o código de quem já esteve lá)
  const tVolta = agoraMs();
  await bia.reload();
  await pronto(bia);
  const voltaPelaPorta = agoraMs() - tVolta;
  const entradaPelaPorta = Math.min(linkAteJogando - medidaBia.ateEndereco, voltaPelaPorta);
  const cargasPorCodigo: number[] = [];
  for (let k = 0; k < 2; k++) {
    const tc = agoraMs();
    await bia.goto(`/?sala=${codigo}&direto=1`);
    await pronto(bia);
    cargasPorCodigo.push(agoraMs() - tc);
  }
  const visitaPorCodigo = Math.min(...cargasPorCodigo);
  await expect(ana.locator('[data-botao-amigos]')).toHaveAttribute('data-quantos', '3', {
    timeout: 30_000,
  });

  // a Bia constrói: depois de parar, a construção dela fica no mundo da Ana
  const cel = await bia.evaluate(() => {
    const e = window.__brumaluz!;
    const [x, y, z] = e.posicao!;
    const c = { x: Math.floor(x) + 2, y: Math.floor(y), z: Math.floor(z) };
    e.definirBloco!(c.x, c.y, c.z, 7);
    return c;
  });
  await ana.waitForFunction(({ x, y, z }) => window.__brumaluz!.bloco!(x, y, z) === 7, cel, {
    timeout: 30_000,
  });
  // spec 035: na entrada normal (criar com amigos, link e código), nenhuma ressincronização
  for (const [nome, p] of [['Ana', ana], ['Bia', bia], ['Caio', caio]] as const)
    expect(await ressincronizacoes(p), `${nome} não ressincronizou`).toBe(0);

  // 4. Ana para de jogar com amigos: o mundo volta inteiro para o aparelho dela
  // (pela pausa ou pelo botão fixo: o navegador de teste solta o mouse e a pausa abre)
  await ana.evaluate(() => window.dispatchEvent(new CustomEvent('brumaluz:amigos')));
  await ana.locator('[data-devolver-mundo]').click();
  await ana.locator('[data-dialogo-confirmar]').click();
  await ana.waitForURL(/mundo=/, { timeout: 60_000 });
  await pronto(ana);
  expect(new URL(ana.url()).searchParams.get('sala')).toBeNull();
  await ana.waitForFunction(({ x, y, z }) => window.__brumaluz!.bloco!(x, y, z) === 7, cel, {
    timeout: 60_000,
  });
  // os amigos recebem uma despedida gentil, sem nada técnico
  for (const p of [bia, caio]) {
    await expect(p.locator('[data-carregando-nuvem]')).toContainText('levou este mundo de volta', {
      timeout: 30_000,
    });
    expect(await p.locator('[data-carregando-nuvem]').innerText()).not.toMatch(TECNICO);
  }
  // na lista da Ana o mundo não tem mais o selo, e o código deixou de valer
  await ana.locator('[data-abrir-mundos]').click();
  await expect(ana.locator('.cartao-mundo-item', { hasText: 'Base da Ana' })).toBeVisible();
  await expect(
    ana.locator('.cartao-mundo-item', { hasText: 'Base da Ana' }).locator('[data-selo-amigos]'),
  ).toHaveCount(0);
  // spec 041: um link antigo com o código abre o título com a lista do "Brincar junto" (sem
  // entrar direto), e o endereço perde o código
  const dani = await jogador(browser, `dani-${sufixo}`, 'Dani');
  await dani.goto(`/?sala=${codigo}`);
  await expect(dani.locator('[data-brincar-junto-tela][data-bj-pronta]')).toBeVisible({
    timeout: 120_000,
  });
  expect(new URL(dani.url()).searchParams.get('sala')).toBeNull();

  console.log(
    `MEDIDAS ${JSON.stringify({ ateCodigo, linkAteJogando, entradaPelaPorta, voltaPelaPorta, visitaPorCodigo, cargasPorCodigo })}`,
  );
  // critérios de tempo (GPU da máquina de teste)
  expect(ateCodigo).toBeLessThan(15_000);
  // (spec 041: a porta abrindo até a página sair, 1 s da porta mais a saída; e a entrada
  // contra a mesma visita pelo código, mais 0,5 s)
  expect(medidaBia.ateEndereco, 'a porta abrindo até a página sair').toBeLessThanOrEqual(1000 + 600);
  expect(entradaPelaPorta, 'da saída da página pela porta até jogando').toBeLessThanOrEqual(
    visitaPorCodigo + 500,
  );
});

const TEMAS = IDS_TEMAS;

test('capturas: convite e o cartão na lista do "Brincar junto" em todos os temas, no computador e no celular', async ({
  browser,
}) => {
  test.skip(!process.env.CAPTURAS_BRINQUEDO, 'capturas só com CAPTURAS_BRINQUEDO');
  test.setTimeout(900_000);
  const sufixo = Date.now().toString(36);
  for (const tema of TEMAS) {
    const dono = await jogador(browser, `dono-${tema}-${sufixo}`, 'Luiza');
    await dono.goto('/');
    await pronto(dono);
    await dono.locator('[data-abrir-mundos]').click();
    await dono.locator(`.form-novo [data-tema="${tema}"]`).click();
    await dono.locator('[data-novo-nome]').fill(`Mundo de ${tema}`);
    await dono.locator('[data-com-amigos]').check();
    await dono.locator('[data-criar-mundo]').click();
    await expect(dono.locator('[data-painel-amigos] [data-esperando]')).toBeVisible({
      timeout: 120_000,
    });
    const b = await brasaoDoMundo(dono);
    await dono.waitForTimeout(1500);
    await dono.screenshot({
      path: `capturas-temas/amigos-convite-${tema}.jpg`,
      type: 'jpeg',
      quality: 80,
    });
    for (const celular of [false, true]) {
      const visita = await jogador(browser, `visita-${tema}-${celular}-${sufixo}`, '', celular);
      await visita.goto('/');
      await pronto(visita);
      await abrirLista(visita);
      const cartao = await acharCartao(visita, b);
      await visita.waitForTimeout(800);
      await visita.screenshot({
        path: `capturas-temas/amigos-entrar-${tema}-${celular ? 'celular' : 'computador'}.jpg`,
        type: 'jpeg',
        quality: 80,
      });
      // alvos de toque de 44 px ou mais (o cartão e o voltar)
      for (const alvo of [cartao, visita.locator('[data-bj-voltar]')]) {
        const caixa = await alvo.boundingBox();
        expect(caixa!.height).toBeGreaterThanOrEqual(44);
      }
      await visita.context().close();
    }
    await dono.context().close();
  }
});

test('lista de mundos: ligar e parar de jogar com amigos sem entrar no mundo', async ({
  browser,
}) => {
  test.setTimeout(600_000);
  const sufixo = Date.now().toString(36);
  const ana = await jogador(browser, `ana-lista-${sufixo}`, 'Ana');
  await ana.goto('/');
  await pronto(ana);
  // um bloco no mundo do aparelho, para conferir que ele vai e volta
  const cel = await ana.evaluate(() => {
    const e = window.__brumaluz!;
    const [x, y, z] = e.posicao!;
    const c = { x: Math.floor(x) + 2, y: Math.floor(y), z: Math.floor(z) };
    e.definirBloco!(c.x, c.y, c.z, 7);
    return c;
  });
  await ana.waitForTimeout(500);
  await ana.locator('[data-abrir-mundos]').click();
  await ana.locator('.cartao-mundo-item.atual [data-ligar-amigos]').click();
  // (spec 041: o painel não mostra o código; ele fica só no endereço da dona)
  await ana.waitForURL(/sala=/, { timeout: 120_000 });
  const codigo = new URL(ana.url()).searchParams.get('sala');
  expect(codigo).toMatch(/^[A-Z]+-[A-Z]+-\d\d$/);
  await expect(ana.locator('[data-codigo-mundo]')).toHaveCount(0);
  await ana.waitForFunction(({ x, y, z }) => window.__brumaluz!.bloco!(x, y, z) === 7, cel, {
    timeout: 60_000,
  });
  // volta ao começo (outro mundo do aparelho) e para pela lista, sem entrar no mundo
  await ana.goto('/');
  await pronto(ana);
  await ana.locator('[data-abrir-mundos]').click();
  const item = ana.locator('.cartao-mundo-item', { has: ana.locator('[data-selo-amigos]') });
  await expect(item).toHaveCount(1);
  await item.locator('[data-parar-amigos]').click();
  await ana.locator('[data-dialogo-confirmar]').click();
  await expect(ana.locator('[data-selo-amigos]')).toHaveCount(0, { timeout: 60_000 });
  // o mundo voltou com o bloco, e o código morreu
  const id = await ana
    .locator('.cartao-mundo-item', { has: ana.locator('[data-ligar-amigos]') })
    .first()
    .getAttribute('data-mundo');
  expect(id).toBeTruthy();
  // spec 041: o link antigo abre o título com a lista do "Brincar junto", sem entrar
  const dani = await jogador(browser, `dani-lista-${sufixo}`, 'Dani');
  await dani.goto(`/?sala=${codigo}`);
  await expect(dani.locator('[data-brincar-junto-tela][data-bj-pronta]')).toBeVisible({
    timeout: 120_000,
  });
  expect(new URL(dani.url()).searchParams.get('sala')).toBeNull();
});
