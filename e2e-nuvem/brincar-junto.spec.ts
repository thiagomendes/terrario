import { expect, test, type Page } from '@playwright/test';
import { abrirLista, acharCartao, brasaoDoMundo, convidarEEntrar, jogadorBJ, prontoBJ } from '../e2e/brincar-palco';

/**
 * Spec 041, no site publicado e na sala da nuvem: o caminho do "Brincar junto" (no lugar do
 * convite pelo link, que entrava por ?sala= e agora é só do dono).
 *  1. a Ana cria um mundo novo com amigos e fica nele;
 *  2. a Bia, no celular, abre o título, toca em "Brincar junto", acha o mundo da Ana pelo brasão
 *     (o mesmo da bandeirinha da Ana) e bate;
 *  3. a Ana toca no verde;
 *  4. a Bia entra e as duas se veem.
 * Mede da batida ao cartão, do verde ao aceito e da saída da página até jogando, e procura
 * mensagem técnica na tela. Identidades de teste próprias, sem dado pessoal; as fotos só da
 * lista já filtrada pelo brasão (a lista da nuvem tem mundos de outras crianças).
 */
const PASTA = 'capturas-041/nuvem';
const TECNICO = /websocket|erro \d|1006|exception|undefined|\bnull\b|NaN/i;

const foto = (p: Page, nome: string) =>
  p.screenshot({ path: `${PASTA}/${nome}.jpg`, type: 'jpeg', quality: 80 });

test('brincar junto no site publicado: achar, bater, o verde e as duas no mesmo mundo', async ({ browser }) => {
  test.setTimeout(900_000);
  const sufixo = Date.now().toString(36);

  // 1. a Ana cria um mundo novo já com amigos (no computador) e fica nele
  const ana = await jogadorBJ(browser, `ana-nuvem-${sufixo}`, 'Ana');
  await ana.goto('/');
  await prontoBJ(ana, 240_000);
  await ana.locator('[data-abrir-mundos]').click();
  await ana.locator('.form-novo [data-tema="exploracao-lunar"]').click();
  await ana.locator('[data-novo-nome]').fill('Base de teste');
  await ana.locator('[data-com-amigos]').check();
  await ana.locator('[data-novo-apelido]').fill('Ana');
  await ana.locator('[data-criar-mundo]').click();
  await ana.waitForURL(/sala=/, { timeout: 120_000 });
  await prontoBJ(ana, 240_000);
  await expect(ana.locator('[data-painel-amigos] [data-esperando]')).toBeVisible({ timeout: 120_000 });
  await foto(ana, 'ana-mundo-com-amigos');
  await ana.keyboard.press('Escape');
  // o brasão da bandeirinha da Ana: é por ele que a Bia acha o mundo
  const brasao = await brasaoDoMundo(ana);
  console.log(`brasão do mundo da Ana: ${JSON.stringify(brasao)}`);

  // 2. a Bia, no celular, abre o título e o "Brincar junto", e acha o mundo pelo brasão
  const bia = await jogadorBJ(browser, `bia-nuvem-${sufixo}`, 'Bia', {
    viewport: { width: 390, height: 844 },
    toque: true,
  });
  await bia.goto('/');
  await prontoBJ(bia, 240_000);
  await abrirLista(bia);
  await acharCartao(bia, brasao);
  await foto(bia, 'bia-lista-filtrada');

  // 2 e 3. bate; a Ana toca no verde; 4. a Bia entra pela porta (as medidas vêm do caminho)
  const m = await convidarEEntrar(ana, bia);
  const saidaAteJogando = m.ateJogando - m.ateEndereco;
  // as duas se veem
  await bia.waitForFunction(() => (window.__brumaluz!.outrosJogadores?.() ?? []).length > 0, undefined, {
    timeout: 60_000,
  });
  await ana.waitForFunction(() => (window.__brumaluz!.outrosJogadores?.() ?? []).length > 0, undefined, {
    timeout: 60_000,
  });
  await bia.waitForTimeout(3000);
  await foto(bia, 'bia-no-mundo-da-ana');
  await foto(ana, 'ana-ve-a-bia');

  // um bloco da Ana chega para a Bia
  const cel = await ana.evaluate(() => {
    const e = window.__brumaluz!;
    const [x, y, z] = e.posicao!;
    const c = { x: Math.floor(x) + 2, y: Math.floor(y), z: Math.floor(z) };
    e.definirBloco!(c.x, c.y, c.z, 7);
    return c;
  });
  await bia.waitForFunction(({ x, y, z }) => window.__brumaluz!.bloco!(x, y, z) === 7, cel, {
    timeout: 30_000,
  });

  // nenhuma mensagem técnica visível
  for (const p of [ana, bia]) {
    const texto = await p.evaluate(() => document.body.innerText);
    expect(texto).not.toMatch(TECNICO);
  }
  const medidas = {
    bateAteCartaoMs: Math.round(m.ateCartao),
    verdeAteAceitoMs: Math.round(m.ateAceito),
    portaAteSairMs: Math.round(m.ateEndereco),
    saidaAteJogandoMs: Math.round(saidaAteJogando),
  };
  console.log(`RESULTADO ${JSON.stringify(medidas)}`);
  // (as metas da spec 041 valem no local; na nuvem as medidas são o registro da publicação)
  await ana.context().close();
  await bia.context().close();
});
