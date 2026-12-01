/**
 * O apelido passado a limpo (spec 010): o aparelho limpa ao escrever e o servidor e o núcleo
 * limpam de novo o que chega (vai para os avisos dos outros e para o Storage).
 *
 * Spec 041 (A1, dono, 1 dez): o mesmo filtro, no aparelho e no servidor, tira os números (nada
 * de telefone) e as palavras proibidas (`palavrasProibidas.ts`: palavrão, termos racistas e
 * preconceituosos e jeitos de pedir contato). A comparação ignora acento, maiúscula e letra
 * repetida. Um cliente forjado não pula o filtro: o servidor passa tudo por ele de novo.
 */
import { DENTRO, INTEIRAS } from './palavrasProibidas';

/** Tamanho máximo do apelido (cabe "Exploradora da Cidade"). */
export const MAX_APELIDO = 22;

/** Para comparar: sem acento, minúscula e sem letra repetida em seguida ("Zaaap" → "zap"). */
export function formaDeComparar(palavra: string): string {
  return palavra
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '')
    .replace(/(.)\1+/g, '$1');
}

const INTEIRAS_C = new Set(INTEIRAS.map(formaDeComparar));
const DENTRO_C = DENTRO.map(formaDeComparar);

/** A palavra é proibida (inteira, ou com um termo de dentro em qualquer lugar dela). */
export function palavraProibida(palavra: string): boolean {
  const p = formaDeComparar(palavra);
  if (!p) return false;
  return INTEIRAS_C.has(p) || DENTRO_C.some((d) => p.includes(d));
}

/**
 * Apelido: até 22 letras, sem nada estranho, sem números e sem palavra proibida. Pode sobrar
 * vazio: quem chama põe o sugerido no lugar (`nomeSugerido`).
 */
export function limparApelido(texto: string): string {
  return (
    String(texto ?? '')
      .replace(/[^\p{L}\p{N} _-]/gu, '')
      // os números saem (e separam: "zap11999" vira "zap", que sai também)
      .replace(/\p{N}/gu, ' ')
      .split(/\s+/)
      // a palavra com um pedaço proibido sai inteira ("Ana-Zap" sai; "Ana-Clara" fica)
      .filter((p) => p && !p.split(/[_-]+/).some(palavraProibida))
      .join(' ')
      .trim()
      .slice(0, MAX_APELIDO)
      .trim()
  );
}

/** Spec 041: o apelido passa no filtro como está (para a tela recusar com um balançar, T06). */
export function apelidoPermitido(texto: string): boolean {
  const t = String(texto ?? '').replace(/\s+/g, ' ').trim();
  return !!t && limparApelido(t) === t.slice(0, MAX_APELIDO).trim();
}

/** O complemento do nome sugerido em cada tema (neutro: vale para menina e menino). */
const DO_TEMA: Record<string, string> = {
  'doce-reino': 'Doce',
  'exploracao-lunar': 'Lunar',
  'rancho-alegre': 'do Rancho',
  'cidade-grande': 'da Cidade',
  'vila-neon': 'da Vila',
  'noite-das-fantasias': 'da Festa',
};

/** O complemento do tema padrão (spec 034: a Vila Neon). */
export const COMPLEMENTO_PADRAO = DO_TEMA['vila-neon'];

/**
 * Nome sugerido quando a criança não escreve nenhum (spec 011): o personagem dela mais o tema
 * do mundo, como "Exploradora Lunar". Nunca mais "Jogador". Spec 041: o servidor usa o mesmo
 * quando o apelido filtrado fica vazio.
 */
export function nomeSugerido(personagem: string, tema?: string): string {
  const base = limparApelido(personagem) || 'Aventureiro';
  // sem tema (ou um que saiu do jogo), o do tema padrão (spec 034: a Vila Neon)
  const extra = (tema && DO_TEMA[tema]) || COMPLEMENTO_PADRAO;
  return limparApelido(`${base} ${extra}`);
}
