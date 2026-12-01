import { describe, expect, it } from 'vitest';
import {
  CHAVE_TRUQUE_MOEDAS,
  contarToque,
  diaLocal,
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

  it('dá 1000 de uma vez pelo ganho de sempre, e a marca guarda o dia', () => {
    expect(MOEDAS_DO_TRUQUE).toBe(1000);
    const a = memoria();
    const perfil = criarPerfilCrianca(a);
    const antes = perfil.perfil.moedas;
    expect(usarTruqueMoedas(a, perfil, '2026-12-01')).toBe(true);
    expect(perfil.perfil.moedas).toBe(antes + MOEDAS_DO_TRUQUE);
    expect(perfil.perfil.ganhou).toBeGreaterThanOrEqual(MOEDAS_DO_TRUQUE);
    expect(a.getItem(CHAVE_TRUQUE_MOEDAS)).toBe('2026-12-01');
    // recarregar (outro perfil lendo o mesmo guardado) mantém as moedinhas
    expect(criarPerfilCrianca(a).perfil.moedas).toBe(antes + MOEDAS_DO_TRUQUE);
  });

  it('uma vez por dia: no mesmo dia não dá de novo, nem recarregando; no dia seguinte dá', () => {
    const a = memoria();
    const perfil = criarPerfilCrianca(a);
    expect(usarTruqueMoedas(a, perfil, '2026-12-01')).toBe(true);
    const depois = perfil.perfil.moedas;
    expect(usarTruqueMoedas(a, perfil, '2026-12-01')).toBe(false);
    expect(usarTruqueMoedas(a, criarPerfilCrianca(a), '2026-12-01')).toBe(false);
    expect(truqueJaUsado(a, '2026-12-01')).toBe(true);
    expect(criarPerfilCrianca(a).perfil.moedas).toBe(depois);
    // o dia seguinte
    expect(truqueJaUsado(a, '2026-12-02')).toBe(false);
    expect(usarTruqueMoedas(a, criarPerfilCrianca(a), '2026-12-02')).toBe(true);
    expect(criarPerfilCrianca(a).perfil.moedas).toBe(depois + MOEDAS_DO_TRUQUE);
  });

  it('a marca antiga do "uma vez só" (\'1\') conta como dia anterior: vale de novo hoje', () => {
    const a = memoria();
    a.setItem(CHAVE_TRUQUE_MOEDAS, '1');
    expect(truqueJaUsado(a, '2026-12-01')).toBe(false);
    expect(usarTruqueMoedas(a, criarPerfilCrianca(a), '2026-12-01')).toBe(true);
  });

  it('o dia é o dia local, sem hora', () => {
    expect(diaLocal(new Date(2026, 11, 1, 23, 59).getTime())).toBe('2026-12-01');
    expect(diaLocal(new Date(2026, 11, 2, 0, 1).getTime())).toBe('2026-12-02');
  });
});
