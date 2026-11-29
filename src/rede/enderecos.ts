/**
 * Spec 028 (T05): os endereços do jogo, num lugar só. O jogo mora em `https://kubitoy.com`; os
 * antigos (o domínio do Terrário e o endereço da Azure, que não se desliga) servem o mesmo site
 * durante a mudança e depois só levam ao novo. Quem usa: o convite de amigos, a mudança dos
 * dados (fase 3) e o guarda-volumes do servidor (que importa daqui as origens de cada direção).
 *
 * Os testes na própria máquina (e2e com duas portas) ligam uma origem de teste pela página
 * (`window.__kubitoyEnderecos`, posto antes do jogo por um `addInitScript`). Só vale quando a
 * página e as origens de teste são da própria máquina: no ar, nada que a página faça muda a lista.
 */

/** O endereço do jogo. */
export const ENDERECO_NOVO = 'https://kubitoy.com';

/** Os endereços antigos: servem o jogo durante a mudança (4 semanas) e depois só levam ao novo. */
export const ENDERECOS_ANTIGOS: readonly string[] = [
  'https://terrario.tmdevlab.com',
  'https://yellow-field-0d32c420f.5.azurestaticapps.net',
];

export interface Enderecos {
  novo: string;
  antigos: readonly string[];
}

export const ENDERECOS: Enderecos = { novo: ENDERECO_NOVO, antigos: ENDERECOS_ANTIGOS };

/** Uma origem da própria máquina (desenvolvimento e testes). */
export const ORIGEM_LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

/** A origem (esquema, máquina e porta) de um endereço; vazio se não for um endereço. */
function origemDe(endereco: string): string {
  try {
    return new URL(endereco).origin;
  } catch {
    return '';
  }
}

/** A origem é um endereço antigo do jogo. */
export function ehEnderecoAntigo(origem: string, e: Enderecos = ENDERECOS): boolean {
  const o = origemDe(origem);
  return !!o && e.antigos.includes(o);
}

/**
 * Onde o convite de amigos leva: a origem de agora, a não ser que ela seja antiga (aí, o novo).
 * Assim o desenvolvimento e os testes continuam convidando para a própria máquina.
 */
export function origemDoConvite(origemAtual: string, e: Enderecos = ENDERECOS): string {
  return ehEnderecoAntigo(origemAtual, e) ? e.novo : origemDe(origemAtual) || e.novo;
}

/**
 * A lista que vale nesta página: a de sempre ou, só numa página da própria máquina, a de teste
 * (cada origem de teste também tem de ser da própria máquina; o que não for é ignorado).
 */
export function enderecosComTeste(origemAtual: string, teste: unknown): Enderecos {
  if (!ORIGEM_LOCAL.test(origemAtual) || !teste || typeof teste !== 'object') return ENDERECOS;
  const t = teste as { novo?: unknown; antigos?: unknown };
  const local = (v: unknown): v is string => typeof v === 'string' && ORIGEM_LOCAL.test(v);
  const antigos = Array.isArray(t.antigos) ? t.antigos.filter(local) : [];
  return {
    novo: local(t.novo) ? t.novo : ENDERECO_NOVO,
    antigos: [...ENDERECOS_ANTIGOS, ...antigos],
  };
}

/** A lista desta página (no navegador); fora dele, a de sempre. */
export function enderecosDaPagina(): Enderecos {
  const g = globalThis as { location?: { origin?: string }; __kubitoyEnderecos?: unknown };
  const origem = g.location?.origin;
  return typeof origem === 'string' ? enderecosComTeste(origem, g.__kubitoyEnderecos) : ENDERECOS;
}
