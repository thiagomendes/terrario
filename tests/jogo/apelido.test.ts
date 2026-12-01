import { describe, expect, it } from 'vitest';
import {
  MAX_APELIDO,
  apelidoPermitido,
  formaDeComparar,
  limparApelido,
  nomeSugerido,
  palavraProibida,
} from '../../src/jogo/apelido';
import { DENTRO, INTEIRAS } from '../../src/jogo/palavrasProibidas';

/**
 * Spec 041 (A1, dono, 1 dez): o filtro do apelido, o mesmo no aparelho e no servidor. Tira os
 * números e as palavras proibidas (palavrão, termos racistas e preconceituosos e jeitos de pedir
 * contato), comparando sem acento, sem maiúscula e sem letra repetida.
 */
describe('o filtro do apelido', () => {
  it('apelido de criança passa igual', () => {
    for (const a of ['Bia', 'Ana Clara', 'Ana-Clara', 'João Pedro', 'Exploradora da Cidade', 'Estela', 'Telma', 'Duda'])
      expect(limparApelido(a), a).toBe(a);
  });

  it('os números saem (nada de telefone)', () => {
    expect(limparApelido('Bia 11 99999 8888')).toBe('Bia');
    expect(limparApelido('Bia2')).toBe('Bia');
    expect(limparApelido('119999988887777')).toBe('');
    // números de outras escritas também
    expect(limparApelido('Bia ١٢٣')).toBe('Bia');
  });

  it('jogos de pedir contato saem, também dentro de outra palavra e com letra repetida', () => {
    expect(limparApelido('Bia zap')).toBe('Bia');
    expect(limparApelido('Bia ZAAAP')).toBe('Bia');
    expect(limparApelido('meuzap Bia')).toBe('Bia');
    expect(limparApelido('Bia whatsapp')).toBe('Bia');
    expect(limparApelido('chamanoinsta')).toBe('');
    expect(limparApelido('Bia tel 9999')).toBe('Bia');
    expect(limparApelido('Bia arroba')).toBe('Bia');
    // "tel" só sai inteiro: dentro de nome, fica
    expect(limparApelido('Estela')).toBe('Estela');
  });

  it('palavrão sai, sem acento e sem maiúscula', () => {
    expect(limparApelido('Bia Porra')).toBe('Bia');
    expect(limparApelido('Bia Caralhoooo')).toBe('Bia');
    expect(limparApelido('Bia MERDA')).toBe('Bia');
    // "puta" só inteira: "Computador" fica
    expect(limparApelido('Computador')).toBe('Computador');
  });

  it('termo racista ou preconceituoso sai', () => {
    expect(limparApelido('Bia Macaco')).toBe('Bia');
    expect(limparApelido('Crioulo')).toBe('');
    expect(limparApelido('Bia Retardado')).toBe('Bia');
    expect(limparApelido('Bia Sapatão')).toBe('Bia');
  });

  it('a palavra com um pedaço proibido sai inteira', () => {
    expect(limparApelido('Ana-Zap Bia')).toBe('Bia');
    expect(limparApelido('Ana_Clara')).toBe('Ana_Clara');
  });

  it('sobrou vazio: quem chama põe o sugerido (do boneco e do tema)', () => {
    expect(limparApelido('zap 11 99999')).toBe('');
    const sugerido = limparApelido('porra') || nomeSugerido('Exploradora', 'vila-neon');
    expect(sugerido).toBe('Exploradora da Vila');
  });

  it('continua com o teto de tamanho e sem caracteres estranhos', () => {
    expect(limparApelido('Bia <script>!').includes('<')).toBe(false);
    expect(limparApelido('A'.repeat(40))).toHaveLength(MAX_APELIDO);
  });

  it('a tela pode saber se o apelido passa como está (para recusar com um balançar, T06)', () => {
    expect(apelidoPermitido('Bia')).toBe(true);
    expect(apelidoPermitido('Bia 2')).toBe(false);
    expect(apelidoPermitido('Bia zap')).toBe(false);
    expect(apelidoPermitido('')).toBe(false);
  });

  it('a comparação ignora acento, maiúscula, letra repetida e o que não é letra', () => {
    expect(formaDeComparar('ZÁÁÁP')).toBe('zap');
    expect(formaDeComparar('Ação')).toBe('acao');
    expect(palavraProibida('Zaaaaap')).toBe(true);
    expect(palavraProibida('Bia')).toBe(false);
  });

  it('as listas são palavras simples, sem acento e sem repetição, e cada uma é recusada', () => {
    for (const p of [...INTEIRAS, ...DENTRO]) {
      expect(p, p).toMatch(/^[a-z]+$/);
      expect(palavraProibida(p), p).toBe(true);
      expect(limparApelido(`Bia ${p}`), p).toBe('Bia');
    }
    expect(new Set([...INTEIRAS, ...DENTRO]).size).toBe(INTEIRAS.length + DENTRO.length);
  });
});
