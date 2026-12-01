/**
 * Spec 041 (A1, decisão do dono): o apelido que o servidor aceita de quem chega (entrar, olhar e
 * o cartão da batida). Passa pelo filtro compartilhado (`limparApelido`: sem números nem palavra
 * proibida) e, se não sobrar nada, vira o sugerido pelo boneco e pelo tema ("Exploradora da
 * Vila"). Um cliente forjado não pula o filtro da tela.
 */
import { limparApelido, nomeSugerido } from '../../src/jogo/apelido';
import { normalizarAparencia, rotuloDoModelo } from '../../src/personagem/aparencia';

export function apelidoAceito(apelido: unknown, aparencia: unknown, tema?: string): string {
  const limpo = limparApelido(String(apelido ?? ''));
  if (limpo) return limpo;
  return nomeSugerido(rotuloDoModelo(normalizarAparencia(aparencia)), tema);
}
