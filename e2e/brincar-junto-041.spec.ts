import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import {
  abrirLista,
  abrirMundoNaNuvem,
  acharCartao,
  brasaoDoMundo,
  convidarEEntrar,
  criancaDeMentira,
  jogadorBJ,
  prontoBJ,
  redeCortavel,
} from './brincar-palco';

/** As três telas das fotos de prova (o leiaute da lista, da espera e do cartão). */
const TELAS = [
  { nome: 'empe', viewport: { width: 390, height: 844 }, toque: true },
  { nome: 'deitado', viewport: { width: 844, height: 390 }, toque: true },
  { nome: 'computador', viewport: { width: 1280, height: 720 }, toque: false },
] as const;
/** O celular em pé (o aparelho das crianças): o dono leva o mundo pelo botão de porta nele. */
const EMPE = { viewport: { width: 390, height: 844 }, toque: true } as const;

/**
 * Spec 041 (T06/T07): o "Brincar junto" com dois jogadores, sem texto digitado. A visita acha o
 * mundo na lista, bate na porta, e o dono responde no cartão. As fotos de prova vão para
 * `capturas-041/tela/`.
 */
const PASTA = 'capturas-041/tela';
mkdirSync(PASTA, { recursive: true });
const foto = (p: Page, nome: string) =>
  p.screenshot({ path: `${PASTA}/${nome}.jpg`, type: 'jpeg', quality: 82 });
/**
 * O botão do título e o selo da lista sempre com os dois bonecos de verdade (a foto do estúdio,
 * guardada e reusada), com tamanho na tela: nunca só o texto.
 */
async function temOsDoisAmigos(p: Page, onde: string): Promise<void> {
  const amigos = p.locator(`${onde} .bj-amigos img`);
  await expect(amigos).toHaveCount(2);
  for (const img of await amigos.all()) {
    await expect(img).toHaveAttribute('data-bj-foto', 'estudio', { timeout: 20_000 });
    expect(await img.evaluate((i) => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth > 0)).toBe(true);
    expect((await img.boundingBox())!.width).toBeGreaterThan(20);
  }
}
const sufixo = () => Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);

test.describe.configure({ mode: 'serial' });

test('o verde: a visita acha o mundo, bate, o dono abre e ela entra pela porta', async ({ browser }) => {
  test.setTimeout(600_000);
  const s = sufixo();
  const dono = await jogadorBJ(browser, `dono-${s}`, 'ANA_MARCA', EMPE);
  await dono.goto('/');
  await prontoBJ(dono);
  await dono.locator('[data-jogar-titulo]').tap();
  await expect(dono.locator('[data-botao-porta]')).toBeVisible({ timeout: 30_000 });
  await dono.waitForTimeout(800);
  await foto(dono, 'dono-botao-porta-empe');
  await abrirMundoNaNuvem(dono);
  // pelo botão de porta: sem o convite na frente, e a bandeirinha com o brasão perto da chegada
  await expect(dono.locator('[data-painel-amigos]')).toBeHidden();
  const b = await brasaoDoMundo(dono);
  await dono.waitForFunction(() => !!window.__brincarJunto?.mastro(), null, { timeout: 60_000 });
  for (const [nome, hora] of [
    ['dia', 0.42],
    ['noite', 0.92],
  ] as const) {
    await dono.evaluate((h) => {
      const e = window.__brumaluz!;
      e.pausarDia = true;
      e.hora = h;
    }, hora);
    await dono.waitForTimeout(1500);
    await foto(dono, `dono-bandeirinha-${nome}-empe`);
  }
  await dono.evaluate(() => (window.__brumaluz!.hora = 0.42));

  for (const tela of TELAS) {
    const visita = await jogadorBJ(browser, `bia-${tela.nome}-${s}`, 'Bia', {
      viewport: tela.viewport,
      toque: tela.toque,
    });
    await visita.goto('/');
    await prontoBJ(visita);
    // (os dois amigos do botão são fotos do estúdio: um instante para elas chegarem)
    await visita.waitForTimeout(1500);
    await temOsDoisAmigos(visita, '[data-brincar-junto]');
    await foto(visita, `${tela.nome}-1-titulo`);
    await abrirLista(visita);
    // a lista não diz quem está lá: nem o apelido do dono
    await expect(visita.locator('[data-brincar-junto-tela]')).not.toContainText('ANA_MARCA');
    await temOsDoisAmigos(visita, '[data-brincar-junto-tela] .selo-topo');
    await foto(visita, `${tela.nome}-2-lista`);
    const cartao = await acharCartao(visita, b);
    await temOsDoisAmigos(visita, '[data-brincar-junto-tela] .selo-topo');
    await foto(visita, `${tela.nome}-3-lista-filtrada`);
    await cartao.click();
    await expect(visita.locator('[data-brincar-junto-tela][data-bj-estado="esperando"]')).toBeVisible();
    await expect(dono.locator('[data-bj-cartao-dono]')).toBeVisible({ timeout: 15_000 });
    await expect(dono.locator('[data-bj-apelido]')).toHaveText('Bia');
    await visita.waitForTimeout(700);
    await foto(visita, `${tela.nome}-4-espera`);
    // (o cartão do dono nas três telas: a página dele muda de tamanho só para a foto)
    await dono.setViewportSize(tela.viewport);
    await dono.waitForTimeout(800);
    await foto(dono, `dono-cartao-${tela.nome}`);
    await dono.setViewportSize(EMPE.viewport);
    await dono.locator('[data-bj-sim]').tap();
    await expect(dono.locator('[data-bj-cartao-dono]')).toBeHidden();
    await expect(visita.locator('[data-brincar-junto-tela][data-bj-estado="aceito"]')).toBeVisible({
      timeout: 15_000,
    });
    // (a porta abre e a criança entra; a página do mundo vem logo atrás)
    await visita.waitForTimeout(250);
    await foto(visita, `${tela.nome}-5-aceito`);
    await visita.waitForURL(/porta=/, { timeout: 30_000 });
    await prontoBJ(visita);
    // dentro: o painel sem código nem QR, e cada uma vê a outra
    await visita.evaluate(() => window.dispatchEvent(new CustomEvent('brumaluz:amigos')));
    await expect(visita.locator('[data-painel-amigos]')).toBeVisible();
    await expect(visita.locator('[data-codigo-mundo], .amigos .qr, [data-copiar-convite]')).toHaveCount(0);
    await expect(visita.locator('[data-painel-amigos]')).not.toContainText(/código/i);
    await visita.keyboard.press('Escape');
    await dono.waitForFunction(
      () => (window.__brumaluz!.outrosJogadores?.() ?? []).some((o) => o.apelido === 'Bia'),
      null,
      { timeout: 30_000 },
    );
    await visita.context().close();
  }
  await dono.context().close();
});

const estadoDaVisita = (p: Page) =>
  p.locator('[data-brincar-junto-tela]').getAttribute('data-bj-estado');

test('o ✗ bloqueia por 3 min, tocar fora vira sininho, e o prazo de 30 s não bloqueia', async ({ browser }) => {
  test.setTimeout(600_000);
  const s = sufixo();
  const dono = await jogadorBJ(browser, `dono-x-${s}`, 'Ana', EMPE);
  await abrirMundoNaNuvem(dono);
  const b = await brasaoDoMundo(dono);

  // a Bia bate; a Ana toca fora do cartão: ele vira o sininho na borda, sem recusar
  const bia = await jogadorBJ(browser, `bia-x-${s}`, 'Bia', EMPE);
  await bia.goto('/');
  await prontoBJ(bia);
  await abrirLista(bia);
  await (await acharCartao(bia, b)).click();
  await expect(dono.locator('[data-bj-cartao-dono]')).toBeVisible({ timeout: 15_000 });
  await dono.mouse.click(8, 360);
  await expect(dono.locator('[data-bj-cartao-dono]')).toBeHidden();
  await expect(dono.locator('[data-bj-sininho]')).toBeVisible();
  await dono.waitForTimeout(500);
  await foto(dono, 'dono-sininho-empe');
  expect(await estadoDaVisita(bia)).toBe('esperando');
  // o sininho reabre o cartão; o ✗ diz "agora não"
  await dono.locator('[data-bj-sininho]').click();
  await expect(dono.locator('[data-bj-cartao-dono]')).toBeVisible();
  await dono.locator('[data-bj-nao]').click();
  await expect(dono.locator('[data-bj-cartao-dono], [data-bj-sininho]')).toHaveCount(2);
  await expect(dono.locator('[data-bj-cartao-dono]')).toBeHidden();
  await expect(dono.locator('[data-bj-sininho]')).toBeHidden();
  await expect.poll(() => estadoDaVisita(bia), { timeout: 10_000 }).toBe('recusado');
  await bia.waitForTimeout(700);
  await temOsDoisAmigos(bia, '[data-bj-voltar-lista]');
  await foto(bia, 'empe-6-recusado');
  // a volta à lista é sozinha, e o mundo fica esmaecido: tocar nele não bate de novo
  await expect.poll(() => estadoDaVisita(bia), { timeout: 10_000 }).toBeNull();
  const cartao = bia.locator(`[data-bj-grade] [data-bj-porta][aria-label]`).first();
  await expect(cartao).toHaveAttribute('data-bj-esmaecido', '', { timeout: 10_000 });
  await temOsDoisAmigos(bia, '[data-brincar-junto-tela] .selo-topo');
  await foto(bia, 'empe-7-esmaecido');
  await cartao.click({ force: true });
  await bia.waitForTimeout(1500);
  expect(await estadoDaVisita(bia)).toBeNull();
  await expect(dono.locator('[data-bj-cartao-dono]')).toBeHidden();

  // o Caio bate e ninguém responde: em 30 s a porta volta "agora não", sem bloqueio
  const caio = await jogadorBJ(browser, `caio-x-${s}`, 'Caio', EMPE);
  await caio.goto('/');
  await prontoBJ(caio);
  await abrirLista(caio);
  await (await acharCartao(caio, b)).click();
  await expect(dono.locator('[data-bj-cartao-dono]')).toBeVisible({ timeout: 15_000 });
  const t0 = Date.now();
  await expect.poll(() => estadoDaVisita(caio), { timeout: 45_000 }).toBe('recusado');
  const prazo = Date.now() - t0;
  console.log(`MEDIDA prazo do cartão sem resposta: ${prazo} ms`);
  expect(prazo).toBeGreaterThan(25_000);
  // o cartão do dono some junto (o batidaSaiu)
  await expect(dono.locator('[data-bj-cartao-dono]')).toBeHidden({ timeout: 5_000 });
  await expect(dono.locator('[data-bj-sininho]')).toBeHidden();
  await expect.poll(() => estadoDaVisita(caio), { timeout: 10_000 }).toBeNull();
  await expect(caio.locator(`[data-bj-grade] [data-bj-porta]`).first()).not.toHaveAttribute(
    'data-bj-esmaecido',
    '',
  );
  for (const p of [bia, caio, dono]) await p.context().close();
});

test('a aba fechada esperando e o dono que cai com o cartão aberto', async ({ browser }) => {
  test.setTimeout(600_000);
  const s = sufixo();
  const dono = await jogadorBJ(browser, `dono-q-${s}`, 'Ana', EMPE);
  await dono.context().addInitScript(redeCortavel);
  await abrirMundoNaNuvem(dono);
  const b = await brasaoDoMundo(dono);

  // a Bia bate e fecha a aba: o cartão do dono some (a batida sai depois de 10 s sem volta)
  const bia = await jogadorBJ(browser, `bia-q-${s}`, 'Bia', EMPE);
  await bia.goto('/');
  await prontoBJ(bia);
  await abrirLista(bia);
  await (await acharCartao(bia, b)).click();
  await expect(dono.locator('[data-bj-cartao-dono]')).toBeVisible({ timeout: 15_000 });
  await bia.context().close();
  await expect(dono.locator('[data-bj-cartao-dono]')).toBeHidden({ timeout: 20_000 });
  await expect(dono.locator('[data-bj-sininho]')).toBeHidden();

  // a Dani bate; a internet da Ana cai com o cartão aberto: o cartão some; ela volta e o
  // cartão volta (o prazo segue), e o verde ainda deixa a Dani entrar
  const dani = await jogadorBJ(browser, `dani-q-${s}`, 'Dani', EMPE);
  await dani.goto('/');
  await prontoBJ(dani);
  await abrirLista(dani);
  await dono.waitForTimeout(3500);
  await (await acharCartao(dani, b)).click();
  await expect(dono.locator('[data-bj-cartao-dono]')).toBeVisible({ timeout: 15_000 });
  await dono.evaluate(() => (window as unknown as { __e2eRede: { cortar(): void } }).__e2eRede.cortar());
  await expect(dono.locator('[data-bj-cartao-dono]')).toBeHidden({ timeout: 5_000 });
  expect(await estadoDaVisita(dani)).toBe('esperando');
  await dono.waitForTimeout(1500);
  await dono.evaluate(() => (window as unknown as { __e2eRede: { voltar(): void } }).__e2eRede.voltar());
  await expect(dono.locator('[data-bj-cartao-dono]')).toBeVisible({ timeout: 20_000 });
  await dono.locator('[data-bj-sim]').click();
  await expect.poll(() => estadoDaVisita(dani), { timeout: 15_000 }).toBe('aceito');
  await dani.waitForURL(/porta=/, { timeout: 30_000 });
  await prontoBJ(dani);
  for (const p of [dani, dono]) await p.context().close();
});

test('o lotado: 8 de 8 apagado com o cadeadinho, tocar não bate, e volta ao normal ao vivo', async ({
  browser,
}) => {
  test.setTimeout(600_000);
  const s = sufixo();
  const dono = await jogadorBJ(browser, `dono-l-${s}`, 'Ana', EMPE);
  await abrirMundoNaNuvem(dono);
  const b = await brasaoDoMundo(dono);
  const aceitar = async () => {
    await expect(dono.locator('[data-bj-cartao-dono]')).toBeVisible({ timeout: 20_000 });
    await dono.locator('[data-bj-sim]').click();
  };
  // sete crianças de mentira entram, uma por vez (o dono toca no verde de cada uma)
  const dentro: { sair(): void }[] = [];
  for (let i = 0; i < 7; i++) dentro.push(await criancaDeMentira(`bot${i}-${s}`, b, aceitar));
  const bia = await jogadorBJ(browser, `bia-l-${s}`, 'Bia', EMPE);
  await bia.goto('/');
  await prontoBJ(bia);
  await abrirLista(bia);
  const cartao = await acharCartao(bia, b);
  await expect(cartao).toHaveAttribute('data-bj-lotado', '', { timeout: 15_000 });
  await expect(cartao.locator('.gente i.acesa')).toHaveCount(8);
  await expect(cartao.locator('.gente b')).toHaveText('8/8');
  await temOsDoisAmigos(bia, '[data-brincar-junto-tela] .selo-topo');
  await foto(bia, 'empe-8-lotado');
  // tocar não bate: a porta balança e nada acontece
  await cartao.click();
  await bia.waitForTimeout(1500);
  expect(await estadoDaVisita(bia)).toBeNull();
  await expect(dono.locator('[data-bj-cartao-dono]')).toBeHidden();
  // uma sai: o cartão volta ao normal, ao vivo (sem a criança tocar em nada). Quem fecha a
  // conexão fica no mundo pela tolerância da queda do servidor (30 s) antes de liberar a vaga
  dentro.pop()!.sair();
  await expect(cartao).not.toHaveAttribute('data-bj-lotado', '', { timeout: 60_000 });
  await expect(cartao.locator('.gente b')).toHaveText('7/8');
  for (const c of dentro) c.sair();
  for (const p of [bia, dono]) await p.context().close();
});

test('as medidas: a lista na rede lenta, a batida, o verde e a entrada pela porta', async ({ browser }) => {
  test.setTimeout(600_000);
  const s = sufixo();
  const dono = await jogadorBJ(browser, `dono-m-${s}`, 'Ana', EMPE);
  // (a linha do tempo de cada página: quando o bem-vindo chega e quando o mundo fica pronto)
  const linhaDoTempo = () => {
    const Original = window.WebSocket;
    class Medido extends Original {
      constructor(url: string | URL, p?: string | string[]) {
        super(url, p);
        this.addEventListener('message', (ev) => {
          const w = window as unknown as { __bvEm?: number };
          if (w.__bvEm === undefined && String(ev.data).startsWith('{"t":"bemvindo"')) w.__bvEm = performance.now();
        });
      }
    }
    window.WebSocket = Medido;
  };
  const tempos = (p: Page) =>
    p.evaluate(() => ({
      bemvindo: Math.round((window as unknown as { __bvEm?: number }).__bvEm ?? -1),
      agora: Math.round(performance.now()),
    }));
  await dono.context().addInitScript(linhaDoTempo);
  await abrirMundoNaNuvem(dono);
  const bia = await jogadorBJ(browser, `bia-m-${s}`, 'Bia', EMPE);
  await bia.context().addInitScript(linhaDoTempo);
  await bia.goto('/');
  await prontoBJ(bia);
  // a entrada pelo código de hoje (o dono abrindo o mundo dele), para comparar, com as duas
  // páginas abertas, como na entrada pela porta (as duas dividem a placa de vídeo)
  const tCodigo = Date.now();
  await dono.reload();
  await prontoBJ(dono);
  const entradaPorCodigo = Date.now() - tCodigo;
  console.log(`LINHA dono (pelo código): ${JSON.stringify(await tempos(dono))}`);
  // a rede do Chrome em 150 ms de atraso e 1,6 Mbps
  const cdp = await bia.context().newCDPSession(bia);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (1.6 * 1024 * 1024) / 8,
  });
  const t0 = Date.now();
  await bia.locator('[data-brincar-junto]').click();
  await expect(bia.locator('[data-bj-grade] .cartao-mundo, [data-bj-vazio]:not([hidden])').first()).toBeVisible({
    timeout: 10_000,
  });
  const ateLista = Date.now() - t0;
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 0,
    downloadThroughput: -1,
    uploadThroughput: -1,
  });
  await cdp.send('Network.disable');
  await cdp.detach();
  const m = await convidarEEntrar(dono, bia);
  console.log(`LINHA visita (pela porta): ${JSON.stringify(await tempos(bia))}`);
  // (a volta da visita pela porta, recarregando: a mesma página nova, sem o título antes)
  const tVolta = Date.now();
  await bia.reload();
  await prontoBJ(bia);
  const voltaPelaPorta = Date.now() - tVolta;
  console.log(`LINHA visita (recarregando): ${JSON.stringify(await tempos(bia))}`);
  const medidas = { ateLista, ...m, entradaPorCodigo, voltaPelaPorta };
  console.log(`MEDIDAS ${JSON.stringify(medidas)}`);
  expect(ateLista, 'do toque no Brincar junto ao primeiro cartão').toBeLessThanOrEqual(1500);
  expect(m.ateCartao, 'da batida ao cartão do dono').toBeLessThanOrEqual(1000);
  expect(m.ateAceito, 'do verde ao aceito na visita').toBeLessThanOrEqual(1000);
  expect(m.ateJogando, 'do aceito até jogando').toBeLessThanOrEqual(entradaPorCodigo + 500);
  for (const p of [bia, dono]) await p.context().close();
});
