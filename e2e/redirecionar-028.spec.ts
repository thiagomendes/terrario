import { expect, test, type Page } from '@playwright/test';

/**
 * Spec 028 (T05, "big bang"): um endereço antigo leva ao kubitoy.com com o mesmo caminho, a
 * consulta e o fragmento, e o jogo antigo não arranca por baixo (sem preparar os mundos nem
 * entrar na sala com a identidade antiga, o que cancelaria a ida). Aqui o "antigo" é o 127.0.0.1
 * e o "novo" é o localhost, ligados pela origem de teste do index.html (`__kubitoyEnderecos`,
 * só na própria máquina). O localhost é servido pelo mesmo preview (a rota busca no 127.0.0.1,
 * porque o preview só escuta nele) e chega devagar de propósito: dá tempo de o jogo antigo
 * arrancar, se ele fosse arrancar. (No Chromium, a página antiga some logo depois do replace
 * mesmo sem a marca `__kubitoyIndo`; a marca protege o navegador que deixa ela rodando. O
 * `tests/rede/redirecionar.test.ts` confere que o jogo e a vigia respeitam a marca.)
 */
const ANTIGO = 'http://127.0.0.1:4173';
const NOVO = 'http://localhost:4173';
const SALA = 'LUA-COMETA-01';
const ATRASO_NOVO_MS = 15_000;

/**
 * Quem arrancou o jogo: a página avisa (por uma ligação que sobrevive à troca de página) assim
 * que o jogo põe a tela dele, com a origem dela.
 */
async function vigiarArranque(page: Page, extra: Record<string, unknown> = {}) {
  const arrancou: string[] = [];
  await page.exposeBinding('__kubitoyArrancou', (_fonte, origem: string) => {
    arrancou.push(origem);
  });
  await page.addInitScript(
    ({ antigo, novo, extra }) => {
      const w = window as unknown as Record<string, unknown> & {
        __kubitoyArrancou(o: string): void;
      };
      w.__kubitoyEnderecos = { antigos: [antigo], novo };
      Object.assign(w, extra);
      // a tela do jogo: a da sala (link com ?sala=), o canvas ou qualquer coisa dentro do #app
      const obs = new MutationObserver(() => {
        if (document.querySelector('#app > *, [data-tela-entrar], #cena')) {
          obs.disconnect();
          w.__kubitoyArrancou(location.origin);
        }
      });
      obs.observe(document, { childList: true, subtree: true });
    },
    { antigo: ANTIGO, novo: NOVO, extra },
  );
  // o localhost vem do mesmo preview (buscado pelo teste: trocar a máquina no continue é
  // bloqueado); a página nova (o documento) chega devagar
  await page.route(`${NOVO}/**`, async (rota) => {
    if (rota.request().resourceType() === 'document')
      await new Promise((r) => setTimeout(r, ATRASO_NOVO_MS));
    const resposta = await rota.fetch({ url: rota.request().url().replace(NOVO, ANTIGO) });
    await rota.fulfill({ response: resposta });
  });
  return arrancou;
}

/** O que foi ao servidor das salas (WebSocket e prévia) pela máquina do endereço antigo. */
function vigiarServidorAntigo(page: Page) {
  const idas: string[] = [];
  page.on('websocket', (ws) => idas.push(ws.url()));
  page.on('request', (r) => {
    if (/:8080\//.test(r.url())) idas.push(r.url());
  });
  return () => idas.filter((u) => u.includes('//127.0.0.1:8080'));
}

test('o antigo vai ao novo com o caminho, a consulta e o fragmento, sem o jogo antigo arrancar', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const arrancou = await vigiarArranque(page);
  const servidorAntigo = vigiarServidorAntigo(page);
  await page.goto(`${ANTIGO}/?sala=${SALA}&direto=1#y`, { waitUntil: 'commit' });
  await page.waitForURL(`${NOVO}/?sala=${SALA}&direto=1#y`, { timeout: ATRASO_NOVO_MS + 30_000 });
  // o jogo arranca no novo (o vigia enxerga o arranque: o teste não passa em vazio)
  await expect.poll(() => arrancou, { timeout: 90_000 }).toContain(NOVO);
  expect(arrancou, 'o jogo antigo arrancou por baixo').not.toContain(ANTIGO);
  expect(servidorAntigo(), 'o jogo antigo foi ao servidor das salas').toEqual([]);
  // spec 041 (M3, decisão do dono: só o dono entra pelo código): no novo, quem não é dono
  // daquele código volta para a lista do "Brincar junto" (?brincar=1), e o arranque limpa o
  // endereço; o fragmento fica. A ida em si (com a consulta inteira) foi conferida acima.
  await page.waitForURL(`${NOVO}/#y`, { timeout: ATRASO_NOVO_MS + 30_000 });
  // (a lista abre por cima do título, e a página nova termina de chegar antes de o teste
  // fechar: nenhuma busca da rota fica pendurada)
  await expect(page.locator('[data-brincar-junto-tela]')).toBeVisible({ timeout: 60_000 });
  await page.waitForLoadState('load');
  expect(arrancou, 'o jogo antigo arrancou por baixo').not.toContain(ANTIGO);
  expect(servidorAntigo(), 'o jogo antigo foi ao servidor das salas').toEqual([]);
});

test('o e2e desliga a ida com __kubitoyFicar: o jogo arranca no endereço antigo', async ({ page }) => {
  test.setTimeout(120_000);
  const arrancou = await vigiarArranque(page, { __kubitoyFicar: true });
  await page.goto(`${ANTIGO}/`);
  await expect(page.locator('.entrada')).toBeVisible({ timeout: 90_000 });
  expect(arrancou).toEqual([ANTIGO]);
  expect(new URL(page.url()).origin).toBe(ANTIGO);
});
