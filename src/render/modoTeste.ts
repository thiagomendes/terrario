/**
 * Spec 042 (conferência mais rápida): o modo de teste do navegador de teste sem placa de vídeo.
 * Liga só com a chave `terrario:teste` no armazenamento da página, que o Playwright põe
 * (`playwright.config.ts`, nos testes de estado e de fluxo). Sem a chave, o jogo da criança
 * fica igual: nenhum campo vale.
 * - `escala`: nível fixo de resolução (como o `?escala`), sem o ajuste automático;
 * - `leve`: sem sombra, brilho (glow), bloom e FXAA; o desenho continua a cada quadro, então o
 *   que anda no `onBeforeRender` e as matrizes da câmera seguem como no jogo;
 * - `desenhoMs`: desenha no máximo a cada N ms (só para medir; os testes não usam).
 */
export interface ModoTeste {
  escala: number;
  leve: boolean;
  desenhoMs: number;
}

export const CHAVE_MODO_TESTE = 'terrario:teste';

const NENHUM: ModoTeste = { escala: 0, leve: false, desenhoMs: 0 };

/** Lê o modo de um texto JSON (o valor da chave); qualquer coisa estranha vira "nenhum". */
export function lerModoTeste(texto: string | null | undefined): ModoTeste {
  if (!texto) return NENHUM;
  let o: unknown;
  try {
    o = JSON.parse(texto);
  } catch {
    return NENHUM;
  }
  if (!o || typeof o !== 'object') return NENHUM;
  const r = o as Record<string, unknown>;
  const num = (v: unknown, max: number) =>
    typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.min(v, max) : 0;
  return {
    escala: num(r.escala, 8),
    leve: r.leve === true,
    desenhoMs: num(r.desenhoMs, 10_000),
  };
}

/** O modo da página agora (sem armazenamento, ou fora do navegador: nenhum). */
export function modoTesteDaPagina(): ModoTeste {
  try {
    return lerModoTeste(globalThis.localStorage?.getItem(CHAVE_MODO_TESTE));
  } catch {
    return NENHUM;
  }
}
