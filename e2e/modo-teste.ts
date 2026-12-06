/**
 * Spec 042: o modo de teste dos e2e (ver src/render/modoTeste.ts e playwright.config.ts).
 * - E2E_MODO_TESTE: o modo em JSON; `0` desliga (as rodadas de fotos para o dono).
 *   Sem a variável: o padrão abaixo sem placa; com a placa (E2E_GPU), desligado.
 * - As suítes de duas páginas (duas crianças, dois navegadores) abrem cada janela com
 *   `desenhoDuasPaginas(ms)`: as duas desenham por software ao mesmo tempo e disputam a CPU, e
 *   com o desenho a cada 1 s uma janela ainda atrasava a outra (veiculos: 1,6 blocos de
 *   diferença; com 3 s, 0,19). Só o desenho fica mais espaçado: o jogo anda no mesmo ritmo.
 *   A lista fica em e2e/areas.json (`duasPaginas`), cobrada pelo tests/e2e-areas.test.ts.
 */
declare const process: { env: Record<string, string | undefined> };

export const MODO_PADRAO_SEM_PLACA = '{"escala":2.5,"leve":true,"desenhoMs":1000}';

/** O modo de teste desta rodada, em JSON, ou '' quando desligado. */
export const MODO_TESTE: string = (() => {
  const v = process.env.E2E_MODO_TESTE ?? (process.env.E2E_GPU ? '0' : MODO_PADRAO_SEM_PLACA);
  return v && v !== '0' ? v : '';
})();

export function estadoComModoTeste(valor: string) {
  return {
    cookies: [],
    origins: [{ origin: 'http://127.0.0.1:4173', localStorage: [{ name: 'terrario:teste', value: valor }] }],
  };
}

/**
 * As opções de `browser.newContext` de cada janela de uma suíte de duas páginas: o modo desta
 * rodada com o desenho a cada `ms`. Com o modo desligado, nada muda.
 */
export function desenhoDuasPaginas(ms: number): { storageState?: ReturnType<typeof estadoComModoTeste> } {
  if (!MODO_TESTE) return {};
  let modo: Record<string, unknown>;
  try {
    modo = JSON.parse(MODO_TESTE) as Record<string, unknown>;
  } catch {
    return {};
  }
  return { storageState: estadoComModoTeste(JSON.stringify({ ...modo, desenhoMs: ms })) };
}
