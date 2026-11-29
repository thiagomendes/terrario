import { expect, test, type Page } from '@playwright/test';

/**
 * Spec 028 (T05, "big bang"): um endereço antigo leva ao kubitoy.com com o mesmo caminho, a
 * consulta e o fragmento, e o jogo antigo não arranca por baixo (sem entrar na sala com a
 * identidade antiga, o que cancelaria a ida). Aqui o "antigo" é o 127.0.0.1 e o "novo" é o
 * localhost, ligados pela origem de teste do index.html (`__kubitoyEnderecos`, só na própria
 * máquina). A página nova chega devagar de propósito: dá tempo de o jogo antigo arrancar, se
 * ele fosse arrancar.
 */
const ANTIGO = 'http://127.0.0.1:4173';
const NOVO = 'http://localhost:4173';
const SALA = 'LUA-COMETA-01';
const ATRASO_NOVO_MS = 5000;

/** Tudo o que foi ao servidor das salas (WebSocket e prévia), pela máquina de cada endereço. */
function vigiarServidor(page: Page) {
  const idas: string[] = [];
  page.on('websocket', (ws) => idas.push(ws.url()));
  page.on('request', (r) => {
    if (/:8080\//.test(r.url())) idas.push(r.url());
  });
  return {
    doAntigo: () => idas.filter((u) => u.includes('//127.0.0.1:8080')),
    doNovo: () => idas.filter((u) => u.includes('//localhost:8080')),
  };
}

test('o antigo vai ao novo com o caminho, a consulta e o fragmento, sem o jogo antigo entrar na sala', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.addInitScript(
    ([antigo, novo]) => {
      (window as unknown as { __kubitoyEnderecos: unknown }).__kubitoyEnderecos = {
        antigos: [antigo],
        novo,
      };
    },
    [ANTIGO, NOVO],
  );
  // a página nova demora: o jogo antigo teria tempo de arrancar e ir para a sala
  await page.route(`${NOVO}/**`, async (rota) => {
    if (rota.request().isNavigationRequest()) await new Promise((r) => setTimeout(r, ATRASO_NOVO_MS));
    await rota.continue();
  });
  const servidor = vigiarServidor(page);
  await page.goto(`${ANTIGO}/?sala=${SALA}&direto=1#y`, { waitUntil: 'commit' });
  await page.waitForURL(`${NOVO}/?sala=${SALA}&direto=1#y`, { timeout: 30_000 });
  // o jogo antigo nunca falou com o servidor das salas
  expect(servidor.doAntigo(), 'o jogo antigo foi à sala').toEqual([]);
  // e o novo fala (a vigia enxerga o que vai ao servidor: o teste não passa em vazio)
  await expect.poll(() => servidor.doNovo().length, { timeout: 60_000 }).toBeGreaterThan(0);
  expect(servidor.doAntigo()).toEqual([]);
});

test('o e2e desliga a ida com __kubitoyFicar: o jogo abre no endereço antigo', async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(
    ([antigo, novo]) => {
      const w = window as unknown as { __kubitoyEnderecos: unknown; __kubitoyFicar: boolean };
      w.__kubitoyEnderecos = { antigos: [antigo], novo };
      w.__kubitoyFicar = true;
    },
    [ANTIGO, NOVO],
  );
  await page.goto(`${ANTIGO}/`);
  await expect(page.locator('.entrada')).toBeVisible({ timeout: 90_000 });
  expect(new URL(page.url()).origin).toBe(ANTIGO);
});
