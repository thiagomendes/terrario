/**
 * Spec 041 (2b): as portas onde a criança já entrou pelo "Brincar junto", guardadas só neste
 * aparelho (as VISITADOS_MAX mais recentes, a mais nova primeiro). Vão no `olhar`, e o servidor
 * responde quais estão abertas agora (a fileira "já brinquei aqui"). Nada aqui diz quem está lá.
 */
import { VISITADOS_MAX } from '../rede/protocolo';

export const CHAVE_VISITADOS = 'terrario:brincar-visitados';
/** O formato da porta (o mesmo que o servidor confere). */
const PORTA = /^[A-Za-z0-9_-]{12}$/;

export const portaValida = (p: unknown): p is string => typeof p === 'string' && PORTA.test(p);

/** As portas guardadas (lixo e repetidas saem). */
export function lerVisitados(armazem: Pick<Storage, 'getItem'> | null): string[] {
  try {
    const v = JSON.parse(armazem?.getItem(CHAVE_VISITADOS) ?? '[]') as unknown;
    if (!Array.isArray(v)) return [];
    const out: string[] = [];
    for (const p of v) if (portaValida(p) && !out.includes(p)) out.push(p);
    return out.slice(0, VISITADOS_MAX);
  } catch {
    return [];
  }
}

/** Guarda a porta como a mais recente (a mais velha sai depois de VISITADOS_MAX). */
export function guardarVisitado(
  armazem: Pick<Storage, 'getItem' | 'setItem'> | null,
  porta: string,
): string[] {
  if (!portaValida(porta)) return lerVisitados(armazem);
  const lista = [porta, ...lerVisitados(armazem).filter((p) => p !== porta)].slice(
    0,
    VISITADOS_MAX,
  );
  try {
    armazem?.setItem(CHAVE_VISITADOS, JSON.stringify(lista));
  } catch {
    // sem armazenamento: a fileira só não aparece
  }
  return lista;
}
