/**
 * Spec 040 (a auditoria): de onde vem cada som do jogo, para abafar com a criança dentro de casa.
 *
 * - `'fora'`: sempre pelo caminho de fora (a natureza, o trovão, a rua);
 * - um ponto (ou uma função que devolve o ponto, para o que anda ou dura): abafa se o ponto está
 *   fora da região de dentro de quem ouve; de dentro da mesma casa, soa normal;
 * - sem lugar (`undefined`): como sempre (a própria criança, a interface, o guia, e o ambiente da
 *   sala onde ela está).
 *
 * As decisões de cada família que mora na `cena.ts` são funções pequenas aqui; a cena só as chama.
 * Uma fonte que ficar sem lado soa como hoje: nada piora.
 */
import type { LugarSom, PontoSom } from './motor';

/** O lado de cada família na tabela da auditoria. */
export type LadoDoSom = 'fora' | 'ponto' | 'normal';

export interface FamiliaDeSom {
  familia: string;
  /** Onde no código. */
  onde: string;
  lado: LadoDoSom;
}

/** A tabela da auditoria (seção 3 da spec 040). O teste confere cada família com a função dela. */
export const LUGAR_DOS_SONS: readonly FamiliaDeSom[] = [
  { familia: 'vento, chuva, passarinhos, grilos e roça', onde: 'iniciarAmbiente (abafador próprio)', lado: 'fora' },
  { familia: 'a rua gravada da Cidade Grande', onde: 'cena.ts, definirSonsDaRua', lado: 'fora' },
  { familia: 'o ambiente das zonas da Noite das Fantasias', onde: 'somBaile, parte 1', lado: 'fora' },
  { familia: 'o ambiente das salas da Vovó, da Loja e do Castelinho', onde: 'somBaile, parte 2', lado: 'normal' },
  { familia: 'o trovão', onde: 'cena.ts, somEfeito', lado: 'fora' },
  { familia: 'os bichos e os moradores', onde: 'cena.ts, vozes', lado: 'ponto' },
  { familia: 'os amigos: bloco, porta, refeição, passos e gestos', onde: 'cena.ts', lado: 'ponto' },
  { familia: 'o show, o público e o tecladista da Vila Neon', onde: 'somVila (barramento do show)', lado: 'ponto' },
  { familia: 'o zumbido do neon e a bicicleta da Vila Neon', onde: 'somVila', lado: 'fora' },
  { familia: 'a batida do rinque e os brinquedos da Vila Neon', onde: 'somVila', lado: 'normal' },
  { familia: 'a festa da Noite das Fantasias (os toques com lugar)', onde: 'somBaile', lado: 'ponto' },
  { familia: 'a rua e o parque da Vila Neon', onde: 'somRua, somParque', lado: 'ponto' },
  { familia: 'os veículos e a obra da Cidade Grande', onde: 'somVeiculos, somObra', lado: 'ponto' },
  { familia: 'a TV, o disco e os toques da Casa anos 80', onde: 'somCasa, casaNaCena', lado: 'ponto' },
  { familia: 'o aparelho de som e os móveis da 039', onde: 'somMoveis', lado: 'ponto' },
  { familia: 'a água da própria criança (o chuá e a braçada)', onde: 'somAgua', lado: 'normal' },
  { familia: 'os passos, as ações, os itens e a voz da própria criança; a interface; o guia', onde: '', lado: 'normal' },
];

/** O lado de um lugar, para a tabela e para o registro dos testes de tela. */
export function ladoDoLugar(l: LugarSom | undefined): LadoDoSom {
  if (l === undefined) return 'normal';
  return l === 'fora' ? 'fora' : 'ponto';
}

/** O trovão vem do céu. */
export function lugarDoTrovao(): LugarSom {
  return 'fora';
}

/** A rua gravada da Cidade Grande (o trânsito, as buzinas longe). */
export function lugarDaRuaGravada(): LugarSom {
  return 'fora';
}

/**
 * O ambiente de cada lugar da Noite das Fantasias: o das zonas (praça, rua, bosque, horta) é de
 * fora; o das salas (Vovó, Loja, Castelinho) é de onde a criança está, e soa normal.
 */
export function lugarDoAmbienteDaFesta(deDentro: boolean): LugarSom | undefined {
  return deDentro ? undefined : 'fora';
}

/** O ambiente da zona da Vila Neon: o zumbido do neon é da rua; a batida do rinque, de onde ela está. */
export function lugarDoAmbienteVila(ambiente: 'neon' | 'batida'): LugarSom | undefined {
  return ambiente === 'neon' ? 'fora' : undefined;
}

/**
 * Os veículos da Cidade Grande andam na rua, nunca dentro de uma casa: o lugar deles é sempre de
 * fora (igual ao ponto do veículo, sem custo por quadro). Com a criança montada, o abrigo é zerado
 * e o caminho de fora fica transparente.
 */
export function lugarDoVeiculo(): LugarSom {
  return 'fora';
}

/** O ponto de um toque no chão (sem altura: vale pela coluna); null é da própria criança. */
export function lugarDoPonto(onde: { x: number; z: number } | null | undefined): LugarSom | undefined {
  return onde ? { x: onde.x, z: onde.z } : undefined;
}

/** Quem tem posição no mundo (bicho, morador, amigo). */
export interface Posicionado {
  x: number;
  y: number;
  z: number;
}

/**
 * O bicho ou o morador: o ponto dele, à altura do corpo (meio bloco acima dos pés). `meu`: o golpe
 * da própria criança soa como sempre, mesmo um pouco longe.
 */
export function lugarDoBicho(c: Posicionado | null | undefined, meu = false): LugarSom | undefined {
  if (!c || meu) return undefined;
  return { x: c.x, y: c.y + 0.5, z: c.z };
}

/** O amigo (outro jogador): o ponto dele; a própria criança fica sem lugar. */
export function lugarDoAmigo(j: Posicionado | null | undefined, meu = false): LugarSom | undefined {
  if (!j || meu) return undefined;
  return { x: j.x, y: j.y + 0.5, z: j.z };
}

/** Um bloco posto ou tirado por um amigo: o meio do bloco. */
export function lugarDoBloco(b: Posicionado): PontoSom {
  return { x: b.x + 0.5, y: b.y + 0.5, z: b.z + 0.5 };
}
