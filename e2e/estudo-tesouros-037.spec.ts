import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { test, type Page } from '@playwright/test';
import { abrirMundo, assentar, type Tamanho } from './guia-palco';
import { Bloco } from '../src/world/blocks';

/**
 * Estudo 037: os tesouros da mão e o celular deitado na primeira pessoa (as opções para o dono
 * escolher). Só no ramo do estudo, com ESTUDO_TESOUROS=1. As opções vão por
 * `globalThis.__estudoTesouros` (o braço lê; sem ele, nada muda). Fotos em
 * capturas-037/estudo-tesouros/.
 *
 *   E2E_ENV="-u 1000:1000 -e HOME=/tmp -e ESTUDO_TESOUROS=1" \
 *     scripts/e2e-gpu.sh e2e/estudo-tesouros-037.spec.ts --workers 1 --trace off
 */
declare const process: { env: Record<string, string | undefined> };
const PASTA = 'capturas-037/estudo-tesouros';
test.skip(!process.env.ESTUDO_TESOUROS, 'estudo dos tesouros só com ESTUDO_TESOUROS');
test.describe.configure({ mode: 'serial' });
test.setTimeout(1_500_000);

// (cada rodada junta as suas notas às que já estão lá)
const notas: Record<string, unknown> = (() => {
  try {
    return JSON.parse(readFileSync(`${PASTA}/notas.json`, 'utf8')) as Record<string, unknown>;
  } catch {
    return {};
  }
})();
const nota = (k: string, v: unknown) => {
  notas[k] = v;
  mkdirSync(PASTA, { recursive: true });
  writeFileSync(`${PASTA}/notas.json`, JSON.stringify(notas, null, 1));
};
const foto = (p: Page, nome: string) => p.screenshot({ path: `${PASTA}/${nome}.png` });
const ligar = (p: Page, sim: boolean) => p.evaluate((s) => window.__brumaluz!.primeiraPessoa!.ligar(s), sim);
const dentro = (p: Page) => p.waitForFunction(() => window.__brumaluz!.primeiraPessoa!.fracao() === 1, undefined, { timeout: 10_000 });
const fora = (p: Page) => p.waitForFunction(() => window.__brumaluz!.primeiraPessoa!.fracao() === 0, undefined, { timeout: 10_000 });
const olhar = (p: Page, yaw: number, pitch: number) => p.evaluate(([y, pi]) => window.__brumaluz!.apontar!(y, pi), [yaw, pitch] as const);
const naMao = (p: Page, item: string | null, qtd = 1) =>
  p.evaluate(
    ([item, qtd]) => {
      const e = window.__brumaluz!;
      e.inventario!.definir(5, item ? { item: item as string, qtd: qtd as number } : null);
      e.selecionarSlot!(5);
    },
    [item, qtd] as const,
  );
const estudo = (p: Page, op: unknown) =>
  p.evaluate((op) => {
    (globalThis as { __estudoTesouros?: unknown }).__estudoTesouros = op ?? undefined;
  }, op);
const vestir = (p: Page, id: string) =>
  p.evaluate((id) => {
    const a = (window as unknown as {
      __almaCrianca: { aplicarGanho(g: unknown): unknown; comprarPremium(id: string): unknown; vestirPremium(id: string, v: boolean): boolean };
    }).__almaCrianca;
    a.aplicarGanho({ moedas: 500, xp: 0, pontos: {} });
    a.comprarPremium(id);
    return a.vestirPremium(id, true);
  }, id);
/** Onde o boneco (o meio do corpo) e a mão de dentro caem na tela, em frações. */
const ondeNaTela = (p: Page) =>
  p.evaluate(() => {
    const e = window.__brumaluz!;
    const s = e.cenaBabylon!();
    const [x, y, z] = e.jogadorPes!();
    const cam = s.activeCamera!;
    const V = cam.position.constructor as unknown as {
      new (x: number, y: number, z: number): { x: number; y: number; z: number };
      TransformCoordinates(v: unknown, m: unknown): { x: number; y: number; z: number };
    };
    const t = s.getTransformMatrix();
    const meio = V.TransformCoordinates(new V(x, y + 0.85, z), t);
    const cabeca = V.TransformCoordinates(new V(x, y + 1.3, z), t);
    return {
      bonecoMeio: [+((meio.x + 1) / 2).toFixed(3), +((1 - meio.y) / 2).toFixed(3)],
      bonecoCabeca: [+((cabeca.x + 1) / 2).toFixed(3), +((1 - cabeca.y) / 2).toFixed(3)],
      mao: e.primeiraPessoa!.tela(),
    };
  });

/** A interface deitada reorganizada (protótipo só para a foto): a barra no alto, a bússola logo
 * abaixo dela, o mapinha e a mochila na esquerda; à direita, só correr e pular. */
const CSS_BARRA_NO_ALTO = `
.barra { top: max(6px, env(safe-area-inset-top)) !important; bottom: auto !important; }
.bussola { top: 80px !important; }
.progresso-obra { top: 78px !important; }
.minimapa { right: auto !important; left: 10px !important; top: 58px !important; transform-origin: top left !important; }
.menu-hud.mochila { right: auto !important; left: 110px !important; --topo: 104px !important; }
`;

const TELAS: [Tamanho, string][] = [
  ['empe', 'em-pe'],
  ['deitado', 'deitado'],
  ['pc', 'computador'],
];

const GUARDA = {
  // A (recomendada): de verdade, em pé, um tico para a frente e para fora
  A: { guarda: { mundo: true, escala: 1, frente: 8, lado: 8 } },
  // B: de verdade, inclinado para fora (o pano no canto de cima, do lado da mão)
  B: { guarda: { mundo: true, escala: 1, frente: 4, lado: 32 } },
};
const VARINHA = {
  // A (recomendada): a de hoje, subindo da mão para a frente e para o meio
  A: null,
  // B: em pé, bem no alto, o aro por cima da mão
  B: { varinha: [-0.05, 1, 0.12] },
};
const PIPA = {
  // A (recomendada): a de hoje, no céu da frente, com o fio
  A: null,
  // B: onde ela voa de fora (atrás e no alto); de frente só se vê o fio
  B: { pipa: 'atras' },
};

test('estudo: os tesouros nas três telas, de dia', async ({ browser }) => {
  mkdirSync(PASTA, { recursive: true });
  for (const [tam, nome] of TELAS) {
    const page = await abrirMundo(browser, { id: `estudo-tesouros-${nome}`, tema: 'cidade-grande', tamanho: tam });
    await page.evaluate(() => {
      const e = window.__brumaluz!;
      document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
      e.pausarDia = true;
      e.hora = 0.42;
      e.definirClima?.('limpo');
    });
    await assentar(page, 20);
    // no celular deitado, os tesouros já com a opção A do deitado: a barra no alto e a mão do
    // tamanho do em pé (76 px)
    const deitadoA = nome === 'deitado' ? { maoPx: 76, comerPassa: true, botoes: 324 } : {};
    if (nome === 'deitado') await page.addStyleTag({ content: CSS_BARRA_NO_ALTO });
    for (const [id, ops] of [
      ['guarda-chuva-gotinhas', GUARDA],
      ['varinha-bolhas', VARINHA],
      ['pipa-lacinhos', PIPA],
    ] as const) {
      await naMao(page, null);
      await vestir(page, id);
      await page.waitForTimeout(400);
      for (const [letra, op] of Object.entries(ops)) {
        try {
          await estudo(page, { ...deitadoA, ...(op ?? {}) });
          await ligar(page, true);
          await dentro(page);
          await olhar(page, 0.6 + Math.PI / 2, 0.1);
          await page.waitForTimeout(1300);
          nota(`${nome}-${id}-${letra}`, await ondeNaTela(page));
          await foto(page, `${nome}-${id}-${letra}`);
          // a pipa de fora: olhando para cima e para trás, ela aparece
          if (id === 'pipa-lacinhos' && letra === 'B') {
            await olhar(page, 0.6 + Math.PI / 2 + Math.PI, -0.8);
            await page.waitForTimeout(900);
            await foto(page, `${nome}-${id}-B-olhando-para-tras`);
          }
        } catch (err) {
          nota(`erro-${nome}-${id}-${letra}`, String(err).slice(0, 300));
        }
      }
    }
    await estudo(page, null);
    await page.context().close();
  }
});

/** A prancha: as opções lado a lado (hoje, A recomendada, B), uma linha por tela. */
test('estudo: a prancha', async ({ browser }) => {
  test.skip(!process.env.ESTUDO_PRANCHA, 'a prancha só com ESTUDO_PRANCHA');
  const t08b = '../t08b';
  const img = (src: string, legenda: string, classe: string) =>
    `<figure class="${classe}"><img src="${src}"><figcaption>${legenda}</figcaption></figure>`;
  const linha = (titulo: string, figs: string[]) => `<h3>${titulo}</h3><div class="linha">${figs.join('')}</div>`;
  const tesouro = (id: string, nomeBonito: string, a: string, b: string, extra = '') => {
    let h = `<h2>${nomeBonito}</h2>`;
    for (const [nome, classe, titulo] of [
      ['em-pe', 'alta', 'Celular em pé'],
      ['deitado', 'larga', 'Celular deitado (com a mão de 76 px; nestas fotos, a interface da opção B do deitado)'],
      ['computador', 'larga', 'Computador'],
    ])
      h += linha(titulo, [
        img(`${t08b}/${nome}-dia-tesouro-${id}.png`, 'Hoje', classe),
        img(`${nome}-${id}-A.png`, `A (recomendada): ${a}`, `${classe} recomendada`),
        img(`${nome}-${id}-B.png`, `B: ${b}`, classe),
        ...(extra && nome === 'em-pe' ? [img(`${nome}-${id}-B-olhando-para-tras.png`, extra, classe)] : []),
      ]);
    return h;
  };
  let html = `<!doctype html><meta charset="utf-8"><style>
  body { font: 16px system-ui, sans-serif; background: #fff7e8; color: #3b2a1e; margin: 16px; width: 1400px; }
  h1 { font-size: 30px; } h2 { font-size: 26px; margin-top: 40px; border-top: 4px solid #e2c99a; padding-top: 12px; }
  h3 { font-size: 18px; margin: 14px 0 6px; }
  .linha { display: flex; gap: 12px; align-items: flex-start; }
  figure { margin: 0; background: #fff; border: 3px solid #e2c99a; border-radius: 12px; padding: 6px; }
  figure.recomendada { border-color: #3aa05a; border-width: 5px; }
  figure.alta img { width: 230px; } figure.larga img { width: 440px; }
  figcaption { font-size: 15px; max-width: 440px; margin-top: 4px; }
  figure.alta figcaption { max-width: 230px; }
  </style><h1>Estudo 037: os tesouros e o celular deitado na primeira pessoa</h1>
  <p>Verde = a recomendada. "Hoje" = o que está no ramo agora (t08b).</p>`;
  html += `<h2>Celular deitado: a mão do tamanho do em pé</h2>`;
  html += linha('A régua: em pé de hoje e computador (aprovados)', [
    img('regua-em-pe-tabuas.png', 'Em pé de hoje: mão de 76 px', 'alta'),
    img('regua-computador-tabuas.png', 'Computador de hoje: mão de 103 px', 'larga'),
    img(`${t08b}/deitado-dia-bloco-na-obra.png`, 'Deitado de hoje: mão de 24 px no vão entre a mochila e o pular', 'larga'),
  ]);
  html += linha('Deitado: as opções, com a mão de 76 px (a mesma do em pé no mesmo celular)', [
    img('regua-em-pe-tabuas.png', 'Em pé de hoje, para comparar', 'alta'),
    img('deitado-mapinha-na-esquerda-tabuas.png', 'A (recomendada): a barra continua embaixo; só o mapinha e a mochila vão para a esquerda. A mão fica no canto de baixo à direita, como em pé', 'larga recomendada'),
    img('deitado-A-barra-no-alto-tabuas.png', 'B: a barra no alto, junto da bússola, e o mapinha e a mochila na esquerda (a barra fica 20 a 36 mm mais longe do dedão)', 'larga'),
    img('deitado-B-braco-atras-dos-botoes-tabuas.png', 'C: a interface de hoje; o braço passa atrás da coluna de botões, mas o item passa atrás da mochila', 'larga'),
  ]);
  html += linha('Deitado comendo e com a varinha', [
    img('deitado-mapinha-na-esquerda-pipoca-comendo.png', 'A comendo', 'larga recomendada'),
    img('deitado-mapinha-na-esquerda-varinha.png', 'A com a varinha', 'larga recomendada'),
    img('deitado-A-barra-no-alto-pipoca-comendo.png', 'B comendo', 'larga'),
    img('deitado-B-braco-atras-dos-botoes-pipoca-comendo.png', 'C comendo', 'larga'),
  ]);
  html += linha('De fora (terceira pessoa): A e B mudam a tela deitada também de fora', [
    img('deitado-mapinha-na-esquerda-de-fora.png', 'A, de fora', 'larga recomendada'),
    img('deitado-A-barra-no-alto-de-fora.png', 'B, de fora', 'larga'),
    img('deitado-B-braco-atras-dos-botoes-de-fora.png', 'Hoje e C, de fora', 'larga'),
  ]);
  html += linha('De fora, num lugar aberto: onde o boneco fica (o meio do corpo, em frações da largura e da altura)', [
    img('centro-em-pe-de-fora.png', 'Em pé: 0,37 × 0,56 (à esquerda do meio)', 'alta'),
    img('centro-deitado-de-fora.png', 'Deitado hoje: 0,47 × 0,56 (no meio)', 'larga'),
    img('centro-deitado-de-fora-mapinha-na-esquerda.png', 'Deitado com A (mapinha na esquerda): o boneco não muda', 'larga recomendada'),
    img('centro-computador-de-fora.png', 'Computador: 0,46 × 0,66', 'larga'),
  ]);
  html += tesouro('guarda-chuva-gotinhas', 'Guarda-chuva', 'de verdade, em pé na mão: o cabo sobe da mão e a beira do pano faz um telhadinho no alto', 'de verdade, inclinado para fora: o pano no canto de cima, do lado da mão');
  html += tesouro('varinha-bolhas', 'Varinha de bolhas', 'a de hoje, de verdade, subindo da mão para a frente e para o meio', 'em pé, bem no alto, o aro por cima da mão');
  html += tesouro('pipa-lacinhos', 'Pipa', 'a de hoje: no céu da frente, presa à mão pelo fio', 'onde ela voa de fora (atrás e no alto): de frente só se vê o fio', 'B olhando para cima e para trás');
  writeFileSync(`${PASTA}/prancha.html`, html);
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`file://${process.env.PWD ?? '/work'}/${PASTA}/prancha.html`);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${PASTA}/prancha.png`, fullPage: true });
  await ctx.close();
});

test('estudo: o celular deitado com a mão do tamanho do em pé', async ({ browser }) => {
  mkdirSync(PASTA, { recursive: true });
  const fotosDe = async (page: Page, pre: string, op: unknown) => {
    await estudo(page, op);
    // de fora: onde o boneco fica na tela
    await ligar(page, false);
    await fora(page);
    await naMao(page, `bloco:${Bloco.TABUAS}`, 16);
    await olhar(page, 0.6 + Math.PI / 2, 0.25);
    await page.waitForTimeout(1200);
    nota(`${pre}-de-fora`, await ondeNaTela(page));
    await foto(page, `${pre}-de-fora`);
    // de dentro: as tábuas, a pipoca comendo e a varinha
    await ligar(page, true);
    await dentro(page);
    await olhar(page, 0.6 + Math.PI / 2, 0.1);
    await page.waitForTimeout(1500);
    nota(`${pre}-tabuas`, await ondeNaTela(page));
    await foto(page, `${pre}-tabuas`);
    await naMao(page, 'pipoca', 3);
    await page.waitForTimeout(1300);
    await page.evaluate(() => window.__brumaluz!.comer!());
    await page.waitForTimeout(700);
    await foto(page, `${pre}-pipoca-comendo`);
    await page.waitForTimeout(1500);
    await naMao(page, null);
    await page.waitForTimeout(1300);
    await foto(page, `${pre}-varinha`);
  };
  for (const [tam, nome] of TELAS) {
    const page = await abrirMundo(browser, { id: `estudo-deitado-${nome}`, tema: 'cidade-grande', tamanho: tam });
    await page.evaluate(() => {
      const e = window.__brumaluz!;
      document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
      e.pausarDia = true;
      e.hora = 0.42;
      e.definirClima?.('limpo');
    });
    await assentar(page, 20);
    await vestir(page, 'varinha-bolhas');
    await page.waitForTimeout(400);
    try {
      if (nome !== 'deitado') {
        // a régua: em pé e no computador, como hoje
        await fotosDe(page, `regua-${nome}`, null);
      } else {
        // B: a interface de hoje, a mão de 76 px, o braço passando atrás da coluna de botões
        await fotosDe(page, 'deitado-B-braco-atras-dos-botoes', { maoPx: 76, soMao: true, comerPassa: true, botoes: 324 });
        // A (recomendada): a barra no alto, o mapinha e a mochila na esquerda, a mão como em pé
        await page.addStyleTag({ content: CSS_BARRA_NO_ALTO });
        await page.waitForTimeout(1500);
        nota('deitado-A-interface', await page.evaluate(() => {
          const r = (s: string) => {
            const q = document.querySelector(s)?.getBoundingClientRect();
            return q ? [q.left, q.top, q.right, q.bottom].map(Math.round) : null;
          };
          const botoes = [...document.querySelectorAll('.barra button')].map((b) => {
            const q = b.getBoundingClientRect();
            return [Math.round(q.width), Math.round(q.height)];
          });
          return { barra: r('.barra'), bussola: r('.bussola'), minimapa: r('.minimapa'), mochila: r('.menu-hud.mochila'), casinha: r('.progresso-obra'), botaoDaBarra: botoes[0] };
        }));
        await fotosDe(page, 'deitado-A-barra-no-alto', { maoPx: 76, comerPassa: true, botoes: 324 });
      }
    } catch (err) {
      nota(`erro-${nome}`, String(err).slice(0, 300));
    }
    await page.context().close();
  }
});

/** Onde o boneco fica na tela, de fora, num lugar aberto (Doce Reino, numa laje no alto). */
test('estudo: o boneco no meio da tela, de fora, nas três telas', async ({ browser }) => {
  for (const [tam, nome] of TELAS) {
    const page = await abrirMundo(browser, { id: `estudo-centro-${nome}`, tema: 'doce-reino', tamanho: tam });
    await assentar(page, 16);
    const { cx, cz, Y } = await page.evaluate((pedra) => {
      const e = window.__brumaluz!;
      const [px, , pz] = e.posicao!;
      const cx = Math.floor(px);
      const cz = Math.floor(pz);
      let alto = 0;
      for (let dx = -8; dx <= 8; dx++)
        for (let dz = -8; dz <= 8; dz++) {
          let y = 120;
          while (y > 2 && e.bloco!(cx + dx, y, cz + dz) === 0) y--;
          alto = Math.max(alto, y);
        }
      const Y = alto + 4;
      const lote: { x: number; y: number; z: number; v: number }[] = [];
      for (let dx = -9; dx <= 9; dx++)
        for (let dz = -9; dz <= 9; dz++) {
          lote.push({ x: cx + dx, y: Y, z: cz + dz, v: pedra });
          for (let dy = 1; dy <= 6; dy++) lote.push({ x: cx + dx, y: Y + dy, z: cz + dz, v: 0 });
        }
      e.editarLote!(lote);
      return { cx, cz, Y };
    }, Bloco.PEDRA_LISA);
    await page.waitForTimeout(2000);
    await page.evaluate(({ x, y, z }) => window.__brumaluz!.teleportar!(x, z, y), { x: cx + 0.5, y: Y + 1, z: cz + 0.5 });
    await naMao(page, `bloco:${Bloco.TABUAS}`, 16);
    await olhar(page, 0, 0.3);
    await page.waitForTimeout(2500);
    nota(`centro-${nome}-de-fora`, await ondeNaTela(page));
    await foto(page, `centro-${nome}-de-fora`);
    if (nome === 'deitado') {
      await page.addStyleTag({ content: CSS_MAPINHA_NA_ESQUERDA });
      await page.waitForTimeout(800);
      await foto(page, `centro-${nome}-de-fora-mapinha-na-esquerda`);
    }
    await page.context().close();
  }
});

/** Só o mapinha e a mochila vão para a esquerda; a barra continua embaixo (perto do dedão). */
const CSS_MAPINHA_NA_ESQUERDA = `
.minimapa { right: auto !important; left: 10px !important; top: 58px !important; transform-origin: top left !important; }
.menu-hud.mochila { right: auto !important; left: 110px !important; --topo: 104px !important; }
`;

test('estudo: deitado com só o mapinha e a mochila na esquerda', async ({ browser }) => {
  mkdirSync(PASTA, { recursive: true });
  const page = await abrirMundo(browser, { id: 'estudo-deitado-mapinha', tema: 'cidade-grande', tamanho: 'deitado' });
  await page.evaluate(() => {
    const e = window.__brumaluz!;
    document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
    e.pausarDia = true;
    e.hora = 0.42;
    e.definirClima?.('limpo');
  });
  await assentar(page, 20);
  await vestir(page, 'varinha-bolhas');
  await page.addStyleTag({ content: CSS_MAPINHA_NA_ESQUERDA });
  await page.waitForTimeout(1500);
  const pre = 'deitado-mapinha-na-esquerda';
  await estudo(page, { maoPx: 76, comerPassa: true, botoes: 324 });
  nota(`${pre}-interface`, await page.evaluate(() => {
    const r = (s: string) => {
      const q = document.querySelector(s)?.getBoundingClientRect();
      return q ? [q.left, q.top, q.right, q.bottom].map(Math.round) : null;
    };
    return { barra: r('.barra'), minimapa: r('.minimapa'), mochila: r('.menu-hud.mochila'), joystick: r('.joystick'), info: r('.hud-botao-info') };
  }));
  await ligar(page, false);
  await fora(page);
  await naMao(page, `bloco:${Bloco.TABUAS}`, 16);
  await olhar(page, 0.6 + Math.PI / 2, 0.25);
  await page.waitForTimeout(1200);
  nota(`${pre}-de-fora`, await ondeNaTela(page));
  await foto(page, `${pre}-de-fora`);
  await ligar(page, true);
  await dentro(page);
  await olhar(page, 0.6 + Math.PI / 2, 0.1);
  await page.waitForTimeout(1500);
  nota(`${pre}-tabuas`, await ondeNaTela(page));
  await foto(page, `${pre}-tabuas`);
  await naMao(page, 'pipoca', 3);
  await page.waitForTimeout(1300);
  await page.evaluate(() => window.__brumaluz!.comer!());
  await page.waitForTimeout(700);
  await foto(page, `${pre}-pipoca-comendo`);
  await page.waitForTimeout(1500);
  await naMao(page, null);
  await page.waitForTimeout(1300);
  await foto(page, `${pre}-varinha`);
  // os tesouros com esta interface (as opções A de cada um)
  for (const [id, op] of [
    ['guarda-chuva-gotinhas', GUARDA.A],
    ['pipa-lacinhos', {}],
  ] as const) {
    await vestir(page, id);
    await page.waitForTimeout(400);
    await estudo(page, { maoPx: 76, comerPassa: true, botoes: 324, ...op });
    await ligar(page, true);
    await dentro(page);
    await olhar(page, 0.6 + Math.PI / 2, 0.1);
    await page.waitForTimeout(1300);
    await foto(page, `${pre}-${id}`);
  }
  await page.context().close();
});
