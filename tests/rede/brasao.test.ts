import { describe, expect, it } from 'vitest';
import {
  BICHOS,
  CORES,
  ENFEITES,
  NOME_DA_COR,
  NOME_DO_BICHO,
  TOTAL_BRASOES,
  brasaoDoIndice,
  brasaoValido,
  chaveDoBrasao,
  indiceDoBrasao,
  limparBrasao,
  nomeDoMundo,
  sortearBrasao,
} from '../../src/rede/brasao';

/** Spec 041 (T00): os 16 bichos, as 8 cores e os 4 enfeites do brasão de cada mundo aberto. */
describe('o brasão dos mundos abertos', () => {
  it('16 bichos, 8 cores e 4 enfeites, sem repetir: 512 brasões', () => {
    expect(BICHOS).toHaveLength(16);
    expect(CORES).toHaveLength(8);
    expect(ENFEITES).toEqual(['nenhum', 'chapeu', 'laco', 'estrelinha']);
    expect(new Set(BICHOS).size).toBe(16);
    expect(new Set(CORES).size).toBe(8);
    expect(TOTAL_BRASOES).toBe(512);
  });

  it('os 8 bichos do esboço estão lá', () => {
    for (const b of ['girafa', 'peixe', 'dragao', 'tartaruga', 'coelho', 'passarinho', 'elefante', 'caracol'])
      expect(BICHOS, b).toContain(b);
  });

  it('nenhuma cor de arco-íris nem multicolorida, e todo id é simples (letras minúsculas)', () => {
    for (const c of CORES) expect(c).not.toMatch(/arco|iris|colorid|multi/);
    for (const id of [...BICHOS, ...CORES, ...ENFEITES]) expect(id).toMatch(/^[a-z]{2,16}$/);
  });

  it('todo bicho e toda cor têm nome em pt-BR', () => {
    for (const b of BICHOS) expect(NOME_DO_BICHO[b].nome, b).toMatch(/^[A-ZÀ-Ú][a-zà-ú]+$/);
    for (const c of CORES) {
      expect(NOME_DA_COR[c].m, c).toMatch(/^[A-ZÀ-Ú][a-zà-ú]+$/);
      expect(NOME_DA_COR[c].f, c).toMatch(/^[A-ZÀ-Ú][a-zà-ú]+$/);
    }
  });

  it('o nome do mundo para os adultos, no gênero do bicho', () => {
    expect(nomeDoMundo({ bicho: 'girafa', cor: 'laranja', enfeite: 'nenhum' })).toBe('Mundo da Girafa Laranja');
    expect(nomeDoMundo({ bicho: 'girafa', cor: 'amarelo', enfeite: 'nenhum' })).toBe('Mundo da Girafa Amarela');
    expect(nomeDoMundo({ bicho: 'urso', cor: 'vermelho', enfeite: 'chapeu' })).toBe(
      'Mundo do Urso Vermelho de Chapéu',
    );
    expect(nomeDoMundo({ bicho: 'peixe', cor: 'azul', enfeite: 'estrelinha' })).toBe(
      'Mundo do Peixe Azul com Estrelinha',
    );
    expect(nomeDoMundo({ bicho: 'dragao', cor: 'lilas', enfeite: 'laco' })).toBe('Mundo do Dragão Lilás de Laço');
  });

  it('os 512 nomes são diferentes, e cada um sem espaço sobrando nem travessão', () => {
    const nomes = new Set<string>();
    for (let i = 0; i < TOTAL_BRASOES; i++) {
      const n = nomeDoMundo(brasaoDoIndice(i));
      expect(n).not.toMatch(/\s{2}|\s$|[—–]/);
      nomes.add(n);
    }
    expect(nomes.size).toBe(512);
  });

  it('índice e brasão vão e voltam, nos 512', () => {
    const chaves = new Set<string>();
    for (let i = 0; i < TOTAL_BRASOES; i++) {
      const b = brasaoDoIndice(i);
      expect(brasaoValido(b)).toBe(true);
      expect(indiceDoBrasao(b)).toBe(i);
      chaves.add(chaveDoBrasao(b));
    }
    expect(chaves.size).toBe(512);
  });

  it('brasão válido só com os três ids conhecidos; limpar tira o que sobra', () => {
    expect(brasaoValido({ bicho: 'girafa', cor: 'laranja', enfeite: 'laco' })).toBe(true);
    for (const ruim of [
      null,
      'girafa',
      [],
      { bicho: 'girafa', cor: 'laranja' },
      { bicho: 'unicornio', cor: 'laranja', enfeite: 'laco' },
      { bicho: 'girafa', cor: 'arco-iris', enfeite: 'laco' },
      { bicho: 'girafa', cor: 'laranja', enfeite: 'coroa' },
      { bicho: 'Girafa', cor: 'laranja', enfeite: 'laco' },
    ])
      expect(brasaoValido(ruim), JSON.stringify(ruim)).toBe(false);
    expect(limparBrasao({ bicho: 'gato', cor: 'rosa', enfeite: 'nenhum', nome: 'Ana' })).toEqual({
      bicho: 'gato',
      cor: 'rosa',
      enfeite: 'nenhum',
    });
    expect(limparBrasao({ bicho: 'gato' })).toBeNull();
  });

  it('o sorteio escolhe só entre os livres e usa o sorteio injetado', () => {
    const usados = new Set<string>();
    // sempre o primeiro livre (sorteio 0): percorre os 512 em ordem, sem repetir
    for (let i = 0; i < TOTAL_BRASOES; i++) {
      const b = sortearBrasao((k) => usados.has(k), () => 0);
      expect(usados.has(chaveDoBrasao(b)), `repetiu no ${i}`).toBe(false);
      usados.add(chaveDoBrasao(b));
    }
    expect(usados.size).toBe(512);
    // todos em uso: ainda dá um (a lista é que não mostra dois iguais)
    expect(brasaoValido(sortearBrasao(() => true, () => 0.5))).toBe(true);
    // o último livre sai mesmo com o sorteio no fim do intervalo
    const so = chaveDoBrasao(brasaoDoIndice(300));
    expect(chaveDoBrasao(sortearBrasao((k) => k !== so, () => 0.9999999))).toBe(so);
  });

  it('o sorteio de verdade espalha pelos livres', () => {
    let s = 7;
    const aleatorio = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    const vistos = new Set<string>();
    for (let i = 0; i < 400; i++) vistos.add(chaveDoBrasao(sortearBrasao(() => false, aleatorio)));
    // 400 sorteios em 512: muitos diferentes (não fica preso num canto)
    expect(vistos.size).toBeGreaterThan(200);
  });
});
