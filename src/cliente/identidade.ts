/**
 * Identidade anônima do aparelho para jogar com amigos (spec 010): um id, uma chave que
 * nunca sai daqui a não ser para o servidor conferir, e o apelido. Nenhum dado pessoal.
 */
import { limparApelido } from '../jogo/apelido';

export interface IdentidadeLocal {
  id: string;
  chave: string;
  apelido: string;
}

/** Onde o aparelho guarda a identidade (o apelido vai junto). */
export const CHAVE_IDENTIDADE = 'terrario:identidade';
const CHAVE = CHAVE_IDENTIDADE;

function aleatorio(bytes: number): string {
  const b = new Uint8Array(bytes);
  crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

function armazenamento(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** A identidade deste aparelho (criada na primeira vez). */
export function identidade(): IdentidadeLocal {
  const a = armazenamento();
  try {
    const v = JSON.parse(a?.getItem(CHAVE) ?? 'null') as IdentidadeLocal | null;
    if (v && typeof v.id === 'string' && typeof v.chave === 'string' && v.chave.length >= 32)
      return {
        id: v.id,
        chave: v.chave,
        // "Jogador" foi o nome que a versão antiga gravava quando ficava vazio: vale como vazio
        apelido: typeof v.apelido === 'string' && v.apelido !== 'Jogador' ? v.apelido : '',
      };
  } catch {
    // estragada: cria outra
  }
  const nova: IdentidadeLocal = { id: aleatorio(12), chave: aleatorio(24), apelido: '' };
  try {
    a?.setItem(CHAVE, JSON.stringify(nova));
  } catch {
    // sem armazenamento: vale só nesta visita
  }
  return nova;
}

// (spec 041: o nome sugerido mora em `src/jogo/apelido.ts`, que o servidor também usa no
// cartão da batida; aqui fica o mesmo nome de sempre para quem já importava daqui)
export {
  MAX_APELIDO,
  limparApelido,
  COMPLEMENTO_PADRAO,
  nomeSugerido,
} from '../jogo/apelido';

export function definirApelido(apelido: string): void {
  const a = armazenamento();
  const atual = identidade();
  try {
    a?.setItem(CHAVE, JSON.stringify({ ...atual, apelido: limparApelido(apelido) }));
  } catch {
    // fica só nesta visita
  }
}

/** Endereço do servidor: o do build (nuvem) ou o da própria máquina em desenvolvimento. */
export function urlServidor(): string {
  const doBuild = import.meta.env.VITE_SERVIDOR_URL as string | undefined;
  if (doBuild) return doBuild;
  const p = location.protocol === 'https:' ? 'wss' : 'ws';
  return `${p}://${location.hostname}:8080/jogo`;
}
