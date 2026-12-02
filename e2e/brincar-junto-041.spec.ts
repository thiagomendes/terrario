import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import {
  abrirLista,
  abrirMundoNaNuvem,
  acharCartao,
  agoraMs,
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
const PASTA = 'capturas-041/tela5';
mkdirSync(PASTA, { recursive: true });
const foto = (p: Page, nome: string) =>
  p.screenshot({ path: `${PASTA}/${nome}.jpg`, type: 'jpeg', quality: 82 });
/**
 * A mesma tela nas três medidas: a página muda de tamanho só para as fotos e volta para a de
 * antes (`nome` ganha o sufixo da tela).
 */
async function fotoNasTres(p: Page, nome: string, espera = 500): Promise<void> {
  const antes = p.viewportSize()!;
  for (const tela of TELAS) {
    await p.setViewportSize(tela.viewport);
    await p.waitForTimeout(espera);
    await foto(p, `${nome}-${tela.nome}`);
  }
  await p.setViewportSize(antes);
}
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
  await fotoNasTres(dono, 'dono-botao-porta', 800);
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
    await fotoNasTres(dono, `dono-bandeirinha-${nome}`, 1500);
  }
  await dono.evaluate(() => (window.__brumaluz!.hora = 0.42));

  // (cada tela com uma visita de nome próprio: o aviso de quem saiu é da visita de antes, não
  // da que está batendo)
  const NOMES = { empe: 'Bia', deitado: 'Caio', computador: 'Duda' } as const;
  for (const tela of TELAS) {
    const nomeVisita = NOMES[tela.nome];
    const visita = await jogadorBJ(browser, `bia-${tela.nome}-${s}`, nomeVisita, {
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
    // (a ida para o mundo espera a foto do aceito)
    await visita.evaluate(() => ((window as unknown as { __bjSegurarAceito: boolean }).__bjSegurarAceito = true));
    await cartao.click();
    await expect(visita.locator('[data-brincar-junto-tela][data-bj-estado="esperando"]')).toBeVisible();
    await expect(dono.locator('[data-bj-cartao-dono]')).toBeVisible({ timeout: 15_000 });
    await expect(dono.locator('[data-bj-apelido]')).toHaveText(nomeVisita);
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
    // (a porta abre e a criança entra em 1 s; depois a página vai para o mundo)
    await visita.waitForTimeout(1000);
    await foto(visita, `${tela.nome}-5-aceito`);
    await visita.evaluate(() => ((window as unknown as { __bjSegurarAceito: boolean }).__bjSegurarAceito = false));
    await visita.waitForURL(/porta=/, { timeout: 30_000 });
    await prontoBJ(visita);
    // dentro: o painel sem código nem QR, e cada uma vê a outra
    await visita.evaluate(() => window.dispatchEvent(new CustomEvent('brumaluz:amigos')));
    await expect(visita.locator('[data-painel-amigos]')).toBeVisible();
    await expect(visita.locator('[data-codigo-mundo], .amigos .qr, [data-copiar-convite]')).toHaveCount(0);
    await expect(visita.locator('[data-painel-amigos]')).not.toContainText(/código/i);
    await visita.keyboard.press('Escape');
    await dono.waitForFunction(
      (n) => (window.__brumaluz!.outrosJogadores?.() ?? []).some((o) => o.apelido === n),
      nomeVisita,
      { timeout: 30_000 },
    );
    await visita.context().close();
  }
  await dono.context().close();
});

/**
 * Um saguão de mentira, dentro da página (só para o leiaute da lista grande): 9 mundos em duas
 * páginas, com um lotado e um esmaecido, 4 abas, 3 "já brinquei aqui", e o filtro da lupa. As
 * outras conexões seguem para o servidor de verdade.
 */
function saguaoDeMentira() {
  const Original = window.WebSocket;
  const bichos = ['girafa', 'peixe', 'dragao', 'coelho', 'urso', 'gato', 'leao', 'polvo', 'coruja'];
  const cores = ['laranja', 'azul', 'verde', 'rosa', 'vermelho', 'amarelo', 'lilas', 'turquesa', 'azul'];
  const temas = ['vila-neon', 'doce-reino', 'rancho-alegre', 'exploracao-lunar'];
  const todos = bichos.map((bicho, i) => ({
    porta: `mentira${i}`.padEnd(12, 'x'),
    bicho,
    cor: cores[i],
    enfeite: ['nenhum', 'chapeu', 'laco', 'estrelinha'][i % 4],
    tema: temas[i % 4],
    gente: i === 2 ? 8 : (i % 4) + 1,
  }));
  class Saguao extends EventTarget {
    static OPEN = 1;
    readyState = 0;
    onopen: ((e: Event) => void) | null = null;
    onmessage: ((e: MessageEvent) => void) | null = null;
    onclose: ((e: Event) => void) | null = null;
    onerror: ((e: Event) => void) | null = null;
    url: string;
    constructor(url: string) {
      super();
      this.url = url;
      setTimeout(() => {
        this.readyState = 1;
        this.onopen?.(new Event('open'));
      }, 30);
    }
    private chega(m: unknown) {
      setTimeout(() => this.onmessage?.(new MessageEvent('message', { data: JSON.stringify(m) })), 40);
    }
    send(t: string) {
      const p = JSON.parse(t) as { t: string; pagina?: number; filtro?: Record<string, string> };
      (window as unknown as { __pedidosSaguao: unknown[] }).__pedidosSaguao.push(p);
      if (p.t === 'olhar') {
        const f = p.filtro ?? {};
        const lista = todos.filter(
          (m) => (!f.tema || m.tema === f.tema) && (!f.bicho || m.bicho === f.bicho) && (!f.cor || m.cor === f.cor),
        );
        const paginas = Math.max(1, Math.ceil(lista.length / 6));
        const pagina = Math.min(p.pagina ?? 0, paginas - 1);
        this.chega({
          t: 'lista',
          mundos: lista.slice(pagina * 6, pagina * 6 + 6),
          pagina,
          paginas,
          jaBrinquei: [todos[1], todos[4], todos[7]],
          temas,
          esmaecidos: [todos[3].porta],
        });
      } else if (p.t === 'bater')
        this.chega({ t: 'porta', estado: 'esperando', porta: (p as unknown as { porta: string }).porta });
    }
    close() {
      this.readyState = 3;
      this.onclose?.(new Event('close'));
    }
  }
  (window as unknown as { __pedidosSaguao: unknown[] }).__pedidosSaguao = [];
  // (só a conexão do saguão é de mentira: ela é a que nasce com a tela do "Brincar junto" aberta)
  window.WebSocket = function (url: string | URL, p?: string | string[]) {
    return document.body?.hasAttribute('data-brincar-junto')
      ? (new Saguao(String(url)) as unknown as WebSocket)
      : new Original(url, p);
  } as unknown as typeof WebSocket;
  (window.WebSocket as unknown as { OPEN: number }).OPEN = 1;
}

test('a lista grande: páginas com deslizar e bolinhas, abas, já brinquei aqui, lupa e a lista vazia', async ({
  browser,
}) => {
  test.setTimeout(600_000);
  const s = sufixo();
  for (const tela of TELAS) {
    const p = await jogadorBJ(browser, `lista-${tela.nome}-${s}`, 'Bia', {
      viewport: tela.viewport,
      toque: tela.toque,
    });
    await p.context().addInitScript(saguaoDeMentira);
    await p.goto('/');
    await prontoBJ(p);
    await abrirLista(p);
    const grade = p.locator('[data-bj-grade] .cartao-mundo[data-bj-porta]');
    await expect(grade).toHaveCount(6);
    await expect(p.locator('[data-bj-paginas] button')).toHaveCount(2);
    await expect(p.locator('[data-bj-ja-brinquei] button')).toHaveCount(3);
    await expect(p.locator('[data-bj-abas] button')).toHaveCount(5);
    // 5º portão: as abas numa linha só (a que não cabe rola de lado, não desce)
    const topos = await p.locator('[data-bj-abas] button').evaluateAll((bs) =>
      bs.map((b) => Math.round(b.getBoundingClientRect().top)),
    );
    expect(new Set(topos).size, `as abas quebram linha no ${tela.nome}: ${topos}`).toBe(1);
    await expect(p.locator('[data-bj-grade] [data-bj-lotado]')).toHaveCount(1);
    await expect(p.locator('[data-bj-grade] [data-bj-esmaecido]')).toHaveCount(1);
    await temOsDoisAmigos(p, '[data-brincar-junto-tela] .selo-topo');
    await p.waitForTimeout(600);
    await foto(p, `${tela.nome}-9-lista-grande`);
    // 5º portão: o brasão de bom tamanho em toda tela, e as bolinhas de gente fora de cima dele
    const brasoes = await grade.evaluateAll((cs) =>
      cs.map((c) => {
        const b = c.querySelector('.brasao')!.getBoundingClientRect();
        const g = c.querySelector('.gente')!.getBoundingClientRect();
        const cruza = g.left < b.right && g.right > b.left && g.top < b.bottom && g.bottom > b.top;
        return { altura: Math.round(b.height), cruza };
      }),
    );
    for (const b of brasoes) {
      expect(b.altura, `brasão pequeno no ${tela.nome}`).toBeGreaterThanOrEqual(64);
      expect(b.cruza, `as bolinhas cobrem o brasão no ${tela.nome}`).toBe(false);
    }
    // deslizar para o lado: a segunda página (3 mundos)
    const caixa = (await p.locator('.grade-vista').boundingBox())!;
    const y = caixa.y + caixa.height / 2;
    await p.mouse.move(caixa.x + caixa.width * 0.8, y);
    await p.mouse.down();
    await p.mouse.move(caixa.x + caixa.width * 0.5, y, { steps: 6 });
    await p.mouse.move(caixa.x + caixa.width * 0.2, y, { steps: 6 });
    await p.mouse.up();
    await expect(grade).toHaveCount(3);
    await expect(p.locator('[data-bj-paginas] button').nth(1)).toHaveAttribute('aria-current', 'true');
    await p.waitForTimeout(500);
    await foto(p, `${tela.nome}-10-pagina-2`);
    // a bolinha volta para a primeira
    await p.locator('[data-bj-paginas] button').first().click();
    await expect(grade).toHaveCount(6);
    // a aba de um tema: só os mundos dele
    await p.locator('[data-bj-aba="doce-reino"]').click();
    await expect(grade).toHaveCount(2);
    await expect(p.locator('[data-bj-aba="doce-reino"]')).toHaveAttribute('aria-pressed', 'true');
    await foto(p, `${tela.nome}-11-aba`);
    await p.locator('[data-bj-aba="todos"]').click();
    await expect(grade).toHaveCount(6);
    // a lupa: os 16 bichos, as 8 cores do bicho; sem mundo daquela cor, o desenho da lista vazia
    await p.locator('[data-bj-lupa]').click();
    await expect(p.locator('[data-bj-bicho]')).toHaveCount(16);
    await p.waitForTimeout(400);
    await foto(p, `${tela.nome}-12-lupa-bichos`);
    await p.locator('[data-bj-bicho="tartaruga"]').click();
    await expect(p.locator('[data-bj-cor]')).toHaveCount(8);
    await foto(p, `${tela.nome}-13-lupa-cores`);
    await p.locator('[data-bj-cor="rosa"]').click();
    await expect(p.locator('[data-bj-vazio]')).toBeVisible();
    await expect(grade).toHaveCount(0);
    await p.waitForTimeout(400);
    await foto(p, `${tela.nome}-14-vazia`);
    // 4º portão: o "x" do filtro não encosta em nenhuma aba nem em botão nenhum da tela
    const encostaNoX = await p.evaluate(() => {
      const x = document.querySelector('[data-bj-tirar-filtro]')!.getBoundingClientRect();
      const tela = document.querySelector('[data-brincar-junto-tela]')!;
      const caixa = tela.getBoundingClientRect();
      const fora = x.left < caixa.left || x.right > caixa.right || x.top < caixa.top || x.bottom > caixa.bottom;
      const nomes: string[] = fora ? ['fora da tela'] : [];
      for (const el of tela.querySelectorAll('button')) {
        if (el.matches('[data-bj-tirar-filtro]') || el.closest('[hidden]')) continue;
        const b = el.getBoundingClientRect();
        if (b.width === 0 || b.height === 0) continue;
        // (da aba cortada pela rolagem da faixa, só conta o pedaço que se vê)
        const faixa = el.closest('.faixa');
        const f = faixa ? faixa.getBoundingClientRect() : b;
        const r = { left: Math.max(b.left, f.left), right: Math.min(b.right, f.right), top: b.top, bottom: b.bottom };
        if (r.right <= r.left) continue;
        if (r.left < x.right && r.right > x.left && r.top < x.bottom && r.bottom > x.top)
          nomes.push(el.getAttribute('data-bj-aba') ?? el.className ?? el.tagName);
      }
      return nomes;
    });
    expect(encostaNoX, `o "x" do filtro encosta em algo no ${tela.nome}`).toEqual([]);
    const toposVazia = await p.locator('[data-bj-abas] button').evaluateAll((bs) =>
      bs.map((b) => Math.round(b.getBoundingClientRect().top)),
    );
    expect(new Set(toposVazia).size, `as abas quebram linha na lista vazia (${tela.nome})`).toBe(1);
    await p.locator('[data-bj-tirar-filtro]').click();
    await expect(grade).toHaveCount(6);
    // depois de deslizar, o toque num cartão bate de verdade (o deslizar não engole o toque)
    await p.mouse.move(caixa.x + caixa.width * 0.8, y);
    await p.mouse.down();
    await p.mouse.move(caixa.x + caixa.width * 0.2, y, { steps: 8 });
    await p.mouse.up();
    await expect(grade).toHaveCount(3);
    await grade.first().tap({ timeout: 10_000 }).catch(() => grade.first().click());
    await expect(p.locator('[data-brincar-junto-tela][data-bj-estado="esperando"]')).toBeVisible();
    await p.context().close();
  }
});

const estadoDaVisita = (p: Page) =>
  p.locator('[data-brincar-junto-tela]').getAttribute('data-bj-estado');

test('o ✗ bloqueia por 3 min, tocar fora vira sininho, e o prazo de 30 s não bloqueia', async ({ browser }) => {
  test.setTimeout(600_000);
  const s = sufixo();
  const dono = await jogadorBJ(browser, `dono-x-${s}`, 'Ana', EMPE);
  await abrirMundoNaNuvem(dono);
  const b = await brasaoDoMundo(dono);

  // primeiro o Caio, de outro endereço, bate e ninguém responde: em 30 s a porta volta "agora
  // não", sem bloqueio (antes do ✗: o ✗ bloqueia também o endereço da Bia naquele mundo, M4)
  const caio = await jogadorBJ(browser, `caio-x-${s}`, 'Caio', EMPE);
  await caio.goto('/');
  await prontoBJ(caio);
  await abrirLista(caio);
  await (await acharCartao(caio, b)).click();
  await expect(dono.locator('[data-bj-cartao-dono]')).toBeVisible({ timeout: 15_000 });
  const t0 = agoraMs();
  await expect.poll(() => estadoDaVisita(caio), { timeout: 45_000 }).toBe('recusado');
  const prazo = agoraMs() - t0;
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
  // (entre um cartão e o próximo, o servidor espera 3 s)
  await dono.waitForTimeout(3500);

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
  // (o sininho nas três telas, sem cobrir nenhum botão nem o minimapa do HUD)
  for (const tela of TELAS) {
    await dono.setViewportSize(tela.viewport);
    await dono.waitForTimeout(600);
    const cobre = await dono.evaluate(() => {
      const s = document.querySelector('[data-bj-sininho]')!.getBoundingClientRect();
      const outros = [...document.querySelectorAll<HTMLElement>(
        'button, .minimapa, .bussola, .barra, .missao-hud, .alma-carteira, .toque .joystick',
      )].filter((el) => !el.closest('[data-bj-sininho], [data-bj-cartao-dono]') && el.offsetParent !== null);
      return outros
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.left < s.right && r.right > s.left && r.top < s.bottom && r.bottom > s.top;
        })
        .map((el) => el.className || el.tagName);
    });
    expect(cobre, `o sininho cobre algo no ${tela.nome}`).toEqual([]);
    await foto(dono, `dono-sininho-${tela.nome}`);
  }
  await dono.setViewportSize(EMPE.viewport);
  expect(await estadoDaVisita(bia)).toBe('esperando');
  // o sininho reabre o cartão; o ✗ diz "agora não"
  await dono.locator('[data-bj-sininho]').click();
  await expect(dono.locator('[data-bj-cartao-dono]')).toBeVisible();
  // (a volta sozinha à lista espera as três fotos do "agora não")
  await bia.evaluate(() => ((window as unknown as { __bjSegurarAceito: boolean }).__bjSegurarAceito = true));
  await dono.locator('[data-bj-nao]').click();
  await expect(dono.locator('[data-bj-cartao-dono], [data-bj-sininho]')).toHaveCount(2);
  await expect(dono.locator('[data-bj-cartao-dono]')).toBeHidden();
  await expect(dono.locator('[data-bj-sininho]')).toBeHidden();
  await expect.poll(() => estadoDaVisita(bia), { timeout: 10_000 }).toBe('recusado');
  await bia.waitForTimeout(500);
  await temOsDoisAmigos(bia, '[data-bj-voltar-lista]');
  await fotoNasTres(bia, '6-recusado', 400);
  await bia.evaluate(() => ((window as unknown as { __bjSegurarAceito: boolean }).__bjSegurarAceito = false));
  // a volta à lista é sozinha, e o mundo fica esmaecido: tocar nele não bate de novo
  await expect.poll(() => estadoDaVisita(bia), { timeout: 10_000 }).toBeNull();
  const cartao = bia.locator(`[data-bj-grade] [data-bj-porta][aria-label]`).first();
  await expect(cartao).toHaveAttribute('data-bj-esmaecido', '', { timeout: 10_000 });
  await temOsDoisAmigos(bia, '[data-brincar-junto-tela] .selo-topo');
  await fotoNasTres(bia, '7-esmaecido');
  await cartao.click({ force: true });
  await bia.waitForTimeout(1500);
  expect(await estadoDaVisita(bia)).toBeNull();
  await expect(dono.locator('[data-bj-cartao-dono]')).toBeHidden();

  // M4: uma terceira criança do mesmo endereço da Bia (outro aparelho da mesma casa) também vê
  // o mundo esmaecido por 3 min
  const dani = await jogadorBJ(browser, `dani-x-${s}`, 'Dani', EMPE);
  await dani.goto('/');
  await prontoBJ(dani);
  await abrirLista(dani);
  await expect(await acharCartao(dani, b)).toHaveAttribute('data-bj-esmaecido', '', { timeout: 10_000 });
  // (todo jogador do teste sai do mesmo 127.0.0.1: o Chromium não manda cabeçalho extra no
  // aperto de mão do WebSocket, então "outro endereço" não dá para provar aqui; o servidor
  // prova nos testes dele)
  for (const p of [bia, caio, dani, dono]) await p.context().close();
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

test('a bandeirinha nos seis temas: em chão seco e livre perto da chegada (B1)', async ({ browser }) => {
  test.setTimeout(900_000);
  const s = sufixo();
  for (const tema of [
    'vila-neon',
    'noite-das-fantasias',
    'cidade-grande',
    'rancho-alegre',
    'doce-reino',
    'exploracao-lunar',
  ]) {
    // (num mundo do aparelho, pelo gancho dos testes: uma sala por tema passaria do limite de
    // salas novas por endereço, e todo o teste sai do mesmo 127.0.0.1; o lugar do mastro é o
    // mesmo, pela semente)
    const dono = await jogadorBJ(browser, `dono-b-${tema}-${s}`, 'Ana', EMPE);
    await dono.goto('/');
    await prontoBJ(dono);
    await dono.locator('[data-abrir-mundos]').click();
    await dono.locator(`.form-novo [data-tema="${tema}"], .cartao-tema[data-tema="${tema}"]`).first().click();
    await dono.locator('[data-criar-mundo]').click();
    await dono.waitForURL(/mundo=/);
    await prontoBJ(dono);
    await dono.locator('[data-jogar-titulo]').tap({ timeout: 30_000 });
    // (a câmera do título volta para trás do boneco: o mastro procura o lugar à vista dela)
    await dono.waitForTimeout(1500);
    await dono.evaluate(() =>
      window.__bandeirinhaDeTeste!({ bicho: 'leao', cor: 'laranja', enfeite: 'laco' }),
    );
    await dono.waitForFunction(() => !!window.__brincarJunto?.mastro(), null, { timeout: 60_000 });
    // o pé do mastro em cima de chão firme, com ar em volta da bandeira
    const lugar = await dono.evaluate(() => {
      const [x, y, z] = window.__brincarJunto!.mastro()!;
      const e = window.__brumaluz!;
      return {
        chao: e.bloco!(Math.floor(x), y - 1, Math.floor(z)),
        ar: [0, 1, 2, 3].map((k) => e.bloco!(Math.floor(x), y + k, Math.floor(z))),
      };
    });
    console.log(`BANDEIRINHA ${tema} ${JSON.stringify(lugar)}`);
    expect(lugar.chao, `${tema}: o chão do mastro`).not.toBe(0);
    expect(lugar.chao, `${tema}: nada de água`).not.toBe(67);
    expect(lugar.ar, `${tema}: 4 de ar em cima`).toEqual([0, 0, 0, 0]);
    // (a foto com a câmera de quem chega, sem mexer em nada: o mastro escolhe um lugar à vista
    // dela; em pé e deitado)
    await dono.evaluate(() => {
      const e = window.__brumaluz!;
      e.pausarDia = true;
      e.hora = 0.42;
    });
    for (const tela of TELAS.slice(0, 2)) {
      await dono.setViewportSize(tela.viewport);
      await dono.waitForTimeout(1500);
      await foto(dono, `bandeirinha-${tema}-${tela.nome}`);
    }
    await dono.context().close();
  }
});

test('o lotado: 8 de 8 apagado com o cadeadinho, tocar não bate, e volta ao normal ao vivo', async ({
  browser,
}) => {
  test.setTimeout(600_000);
  const s = sufixo();
  const dono = await jogadorBJ(browser, `dono-l-${s}`, 'Ana', EMPE);
  // (num mundo do Rancho Alegre: a bandeirinha fora da Vila, sem cair em telhado nem na água)
  await abrirMundoNaNuvem(dono, 'rancho-alegre');
  const b = await brasaoDoMundo(dono);
  await dono.waitForFunction(() => !!window.__brincarJunto?.mastro(), null, { timeout: 60_000 });
  await dono.evaluate(() => {
    const e = window.__brumaluz!;
    e.pausarDia = true;
    e.hora = 0.42;
  });
  await fotoNasTres(dono, 'dono-bandeirinha-rancho', 1500);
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
  await fotoNasTres(bia, '8-lotado');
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
  // (a carga de uma página varia segundos de uma vez para outra na mesma máquina: cada lado é
  // medido duas vezes e vale a melhor, para comparar página com página)
  // (e a outra página fica congelada enquanto uma carrega: no teste as duas dividem a mesma
  // placa; no de verdade, cada criança tem o seu aparelho)
  const congelar = async (p: Page, sim: boolean) => {
    const c = await p.context().newCDPSession(p);
    await c.send('Page.enable');
    await c.send('Page.setWebLifecycleState', { state: sim ? 'frozen' : 'active' });
    await c.detach();
  };
  const cargasPorCodigo: number[] = [];
  await congelar(bia, true);
  for (let k = 0; k < 2; k++) {
    const tCodigo = agoraMs();
    await dono.reload();
    await prontoBJ(dono);
    cargasPorCodigo.push(agoraMs() - tCodigo);
  }
  await congelar(bia, false);
  // (B8: a entrada do dono pelo código é só a referência de carga de página, para o registro;
  // a comparação da spec é com a visita entrando pelo código, mais embaixo)
  const entradaPorCodigo = Math.min(...cargasPorCodigo);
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
  const t0 = agoraMs();
  await bia.locator('[data-brincar-junto]').click();
  await expect(bia.locator('[data-bj-grade] .cartao-mundo, [data-bj-vazio]:not([hidden])').first()).toBeVisible({
    timeout: 10_000,
  });
  const ateLista = agoraMs() - t0;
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
  await congelar(dono, true);
  const tVolta = agoraMs();
  await bia.reload();
  await prontoBJ(bia);
  const voltaPelaPorta = agoraMs() - tVolta;
  // a mesma visita entrando pelo código (o caminho de antes da 041: o servidor ainda aceita o
  // código de quem volta de uma queda), na mesma página e com o dono congelado: é a "entrada de
  // antes" de quem visita (a visita monta a tinta das construções do dono, o dono não)
  const codigo = new URL(dono.url()).searchParams.get('sala')!;
  const cargasVisitaPorCodigo: number[] = [];
  for (let k = 0; k < 2; k++) {
    const tc = agoraMs();
    await bia.goto(`/?sala=${codigo}&direto=1`);
    await prontoBJ(bia);
    cargasVisitaPorCodigo.push(agoraMs() - tc);
  }
  await congelar(dono, false);
  console.log(`LINHA visita (recarregando): ${JSON.stringify(await tempos(bia))}`);
  const medidas = { ateLista, ...m, entradaPorCodigo, voltaPelaPorta };
  console.log(`MEDIDAS ${JSON.stringify(medidas)}`);
  expect(ateLista, 'do toque no Brincar junto ao primeiro cartão').toBeLessThanOrEqual(1500);
  expect(m.ateCartao, 'da batida ao cartão do dono').toBeLessThanOrEqual(1000);
  expect(m.ateAceito, 'do verde ao aceito na visita').toBeLessThanOrEqual(1000);
  // (a medida em duas partes, decisão do orquestrador de 1 dez: a porta abrindo tem o teto dela,
  // 1 s, mais a saída da página; a entrada, da saída da página até jogando, contra a de antes)
  expect(m.ateEndereco, 'a porta abrindo até a página sair').toBeLessThanOrEqual(1000 + 600);
  // (a entrada pela porta: a primeira, da saída da página até jogando, e a volta recarregando,
  // pelo mesmo caminho; vale a melhor, como do lado do código)
  const entradaPelaPorta = Math.min(m.ateJogando - m.ateEndereco, voltaPelaPorta);
  const visitaPorCodigo = Math.min(...cargasVisitaPorCodigo);
  console.log(
    `ENTRADAS porta ${entradaPelaPorta} ms, visita pelo código ${visitaPorCodigo} ms (${cargasVisitaPorCodigo.join(', ')}), dono pelo código ${entradaPorCodigo} ms (${cargasPorCodigo.join(', ')})`,
  );
  expect(entradaPelaPorta, 'da saída da página até jogando').toBeLessThanOrEqual(visitaPorCodigo + 500);
  for (const p of [bia, dono]) await p.context().close();
});
