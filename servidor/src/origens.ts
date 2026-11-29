/**
 * Quem pode falar com o servidor (spec 010; spec 028, T05): os sites do jogo, lidos da variável
 * `TERRARIO_ORIGENS` (separados por vírgula), mais a própria máquina (desenvolvimento e testes).
 * Fora do `index.ts` para os testes lerem a variável do mesmo jeito que o servidor no ar.
 */
import type { IncomingMessage } from 'node:http';
import { ORIGEM_LOCAL } from '../../src/rede/enderecos';

/** As origens da variável (sem espaços nem itens vazios). */
export function lerOrigens(env: NodeJS.ProcessEnv = process.env): string[] {
  return (env.TERRARIO_ORIGENS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}

/** A origem pode conectar: está na lista ou é da própria máquina. Sem origem, não. */
export function origemPermitida(origem: string | undefined, lista: readonly string[]): boolean {
  if (!origem) return false;
  if (lista.includes(origem)) return true;
  return ORIGEM_LOCAL.test(origem);
}

/** Endereço de quem pediu: o Container Apps acrescenta o de verdade no fim do cabeçalho. */
export function ipDe(req: IncomingMessage): string {
  return (
    String(req.headers['x-forwarded-for'] ?? '')
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean)
      .pop() ??
    req.socket.remoteAddress ??
    ''
  );
}
