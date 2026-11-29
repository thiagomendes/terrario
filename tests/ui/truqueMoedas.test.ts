import { describe, expect, it } from 'vitest';
import {
  CHAVE_TRUQUE_MOEDAS,
  contarToque,
  MOEDAS_DO_TRUQUE,
  truqueJaUsado,
  usarTruqueMoedas,
} from '../../src/ui/truqueMoedas';
import { criarPerfilCrianca } from '../../src/personagem/almaCrianca';
import type { Armazenamento } from '../../src/personagem/persistencia';

/** TEMPORÁRIO (sai antes da 020): o truque escondido das 500 moedinhas (dono, 29 nov). */
function memoria(): Armazenamento {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, String(v)),
  };
}

/** Toques em `tempos` (s): completou os 7? */
function tocar(tempos: number[]): boolean {
  let seq: number[] = [];
  let completo = false;
  for (const t of tempos) {
    const r = contarToque(seq, t);
    seq = r.seq;
    completo ||= r.completo;
  }
  return completo;
}

describe('o truque das moedinhas', () => {
  it('7 toques seguidos, com até 1 s entre eles, completam', () => {
    expect(tocar([0, 0.5, 1.0, 1.9, 2.8, 3.5, 4.4])).toBe(true);
  });

  it('6 toques, ou toques devagar, não completam', () => {
    expect(tocar([0, 0.3, 0.6, 0.9, 1.2, 1.5])).toBe(false);
    // (um intervalo de mais de 1 s recomeça a conta)
    expect(tocar([0, 0.3, 0.6, 2.0, 2.3, 2.6, 2.9])).toBe(false);
    expect(tocar([0, 1.2, 2.4, 3.6, 4.8, 6.0, 7.2])).toBe(false);
  });

  it('o ganho entra no perfil da criança pelo ganho de sempre, e a marca fica guardada', () => {
    const a = memoria();
    const perfil = criarPerfilCrianca(a);
    const antes = perfil.perfil.moedas;
    expect(usarTruqueMoedas(a, perfil)).toBe(true);
    expect(perfil.perfil.moedas).toBe(antes + MOEDAS_DO_TRUQUE);
    expect(perfil.perfil.ganhou).toBeGreaterThanOrEqual(MOEDAS_DO_TRUQUE);
    expect(a.getItem(CHAVE_TRUQUE_MOEDAS)).toBe('1');
    // recarregar (outro perfil lendo o mesmo guardado) mantém as moedinhas
    expect(criarPerfilCrianca(a).perfil.moedas).toBe(antes + MOEDAS_DO_TRUQUE);
  });

  it('a segunda vez nunca dá nada, nem recarregando, nem no dia seguinte', () => {
    const a = memoria();
    const perfil = criarPerfilCrianca(a);
    expect(usarTruqueMoedas(a, perfil)).toBe(true);
    const depois = perfil.perfil.moedas;
    expect(usarTruqueMoedas(a, perfil)).toBe(false);
    // recarregando: um perfil novo no mesmo aparelho
    expect(usarTruqueMoedas(a, criarPerfilCrianca(a))).toBe(false);
    // o relógio adiantado um dia (a marca não depende da data)
    const agora = Date.now;
    Date.now = () => agora() + 24 * 3600 * 1000 + 1;
    try {
      expect(truqueJaUsado(a)).toBe(true);
      expect(usarTruqueMoedas(a, criarPerfilCrianca(a))).toBe(false);
    } finally {
      Date.now = agora;
    }
    expect(criarPerfilCrianca(a).perfil.moedas).toBe(depois);
  });
});
