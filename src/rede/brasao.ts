/**
 * Spec 041 (T00): o brasão de cada mundo aberto, para achar o mundo na lista do "Brincar junto"
 * sem nome de ninguém: um bicho, uma cor e um enfeite, 16 × 8 × 4 = 512 combinações. O nome
 * pequeno é para os adultos ("Mundo da Girafa Laranja").
 *
 * Arquivo puro (sem tela, sem DOM): o servidor importa daqui os ids para sortear o brasão de
 * cada sala, e o navegador, para desenhar. Os bichos são originais e sem personagem conhecido;
 * as cores são uma por brasão, sem arco-íris.
 */

/** Os 16 bichos: os 8 do esboço (`esboco/041-brincar-junto`) e mais 8. */
export const BICHOS = [
  'girafa',
  'peixe',
  'dragao',
  'tartaruga',
  'coelho',
  'passarinho',
  'elefante',
  'caracol',
  'urso',
  'gato',
  'cachorro',
  'leao',
  'pinguim',
  'joaninha',
  'polvo',
  'coruja',
] as const;

/** As 8 cores (as seis do esboço e mais duas), cada brasão com uma só. */
export const CORES = [
  'laranja',
  'azul',
  'verde',
  'lilas',
  'rosa',
  'amarelo',
  'vermelho',
  'turquesa',
] as const;

/** Os 4 enfeites do bicho. */
export const ENFEITES = ['nenhum', 'chapeu', 'laco', 'estrelinha'] as const;

export type IdBicho = (typeof BICHOS)[number];
export type IdCor = (typeof CORES)[number];
export type IdEnfeite = (typeof ENFEITES)[number];

export interface Brasao {
  bicho: IdBicho;
  cor: IdCor;
  enfeite: IdEnfeite;
}

export const TOTAL_BRASOES = BICHOS.length * CORES.length * ENFEITES.length;

/** O nome do bicho e se ele é "a" (feminino) ou "o", para o nome do mundo. */
export const NOME_DO_BICHO: Readonly<Record<IdBicho, { nome: string; f: boolean }>> = {
  girafa: { nome: 'Girafa', f: true },
  peixe: { nome: 'Peixe', f: false },
  dragao: { nome: 'Dragão', f: false },
  tartaruga: { nome: 'Tartaruga', f: true },
  coelho: { nome: 'Coelho', f: false },
  passarinho: { nome: 'Passarinho', f: false },
  elefante: { nome: 'Elefante', f: false },
  caracol: { nome: 'Caracol', f: false },
  urso: { nome: 'Urso', f: false },
  gato: { nome: 'Gato', f: false },
  cachorro: { nome: 'Cachorro', f: false },
  leao: { nome: 'Leão', f: false },
  pinguim: { nome: 'Pinguim', f: false },
  joaninha: { nome: 'Joaninha', f: true },
  polvo: { nome: 'Polvo', f: false },
  coruja: { nome: 'Coruja', f: true },
};

/** O nome da cor no masculino e no feminino. */
export const NOME_DA_COR: Readonly<Record<IdCor, { m: string; f: string }>> = {
  laranja: { m: 'Laranja', f: 'Laranja' },
  azul: { m: 'Azul', f: 'Azul' },
  verde: { m: 'Verde', f: 'Verde' },
  lilas: { m: 'Lilás', f: 'Lilás' },
  rosa: { m: 'Rosa', f: 'Rosa' },
  amarelo: { m: 'Amarelo', f: 'Amarela' },
  vermelho: { m: 'Vermelho', f: 'Vermelha' },
  turquesa: { m: 'Turquesa', f: 'Turquesa' },
};

/** O fim do nome pelo enfeite (o "nenhum" não diz nada). */
export const NOME_DO_ENFEITE: Readonly<Record<IdEnfeite, string>> = {
  nenhum: '',
  chapeu: 'de Chapéu',
  laco: 'de Laço',
  estrelinha: 'com Estrelinha',
};

const ehDe = <T extends string>(lista: readonly T[], v: unknown): v is T =>
  typeof v === 'string' && (lista as readonly string[]).includes(v);

/** Um brasão bem formado (o que veio do armazém ou da rede pode ser lixo). */
export function brasaoValido(v: unknown): v is Brasao {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const b = v as Record<string, unknown>;
  return ehDe(BICHOS, b.bicho) && ehDe(CORES, b.cor) && ehDe(ENFEITES, b.enfeite);
}

/** Só os três campos do brasão (nada mais vai junto). */
export function limparBrasao(v: unknown): Brasao | null {
  if (!brasaoValido(v)) return null;
  return { bicho: v.bicho, cor: v.cor, enfeite: v.enfeite };
}

/** A posição do brasão entre os 512 (0 a 511). */
export function indiceDoBrasao(b: Brasao): number {
  return (
    (BICHOS.indexOf(b.bicho) * CORES.length + CORES.indexOf(b.cor)) * ENFEITES.length +
    ENFEITES.indexOf(b.enfeite)
  );
}

/** O brasão da posição (0 a 511). */
export function brasaoDoIndice(i: number): Brasao {
  const n = ((Math.floor(i) % TOTAL_BRASOES) + TOTAL_BRASOES) % TOTAL_BRASOES;
  const enfeite = ENFEITES[n % ENFEITES.length];
  const cor = CORES[Math.floor(n / ENFEITES.length) % CORES.length];
  const bicho = BICHOS[Math.floor(n / (ENFEITES.length * CORES.length))];
  return { bicho, cor, enfeite };
}

/** Uma chave curta e única por brasão ("girafa.laranja.chapeu"), para índices e conjuntos. */
export function chaveDoBrasao(b: Brasao): string {
  return `${b.bicho}.${b.cor}.${b.enfeite}`;
}

export function mesmoBrasao(a: Brasao, b: Brasao): boolean {
  return a.bicho === b.bicho && a.cor === b.cor && a.enfeite === b.enfeite;
}

/** O nome para os adultos: "Mundo da Girafa Laranja", "Mundo do Urso Vermelho de Chapéu". */
export function nomeDoMundo(b: Brasao): string {
  const bicho = NOME_DO_BICHO[b.bicho];
  const cor = NOME_DA_COR[b.cor];
  const fim = NOME_DO_ENFEITE[b.enfeite];
  return `Mundo ${bicho.f ? 'da' : 'do'} ${bicho.nome} ${bicho.f ? cor.f : cor.m}${fim ? ` ${fim}` : ''}`;
}

/**
 * Sorteia um brasão que nenhuma sala conhecida usa (`emUso` pela chave). Se todos os 512 estão
 * em uso, sorteia qualquer um: a lista nunca mostra dois iguais (quem abre depois usa um livre
 * por aquela vez). `sorteio` devolve um número em [0, 1).
 */
export function sortearBrasao(emUso: (chave: string) => boolean, sorteio: () => number): Brasao {
  const livres: number[] = [];
  for (let i = 0; i < TOTAL_BRASOES; i++) if (!emUso(chaveDoBrasao(brasaoDoIndice(i)))) livres.push(i);
  const de = livres.length ? livres : null;
  const r = Math.min(0.999999, Math.max(0, sorteio()));
  return brasaoDoIndice(de ? de[Math.floor(r * de.length)] : Math.floor(r * TOTAL_BRASOES));
}
