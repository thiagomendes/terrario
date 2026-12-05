import { describe, expect, it } from 'vitest';
import { Bloco } from '../../src/world/blocks';
import {
  classeDoSom,
  criarAbrigo,
  dentroDaRegiao,
  medirAbrigo,
  REGRA_ABRIGO,
  type LeitorAbrigo,
} from '../../src/jogo/abrigo';

/**
 * Spec 040 (T01 e T02): o abrigo nas casas que a criança constrói, montadas bloco a bloco num
 * terreno de mentira (chão de terra até y = 9, ar acima), e o custo da medida.
 */
const CHAO = 9;

class Mundo {
  m = new Map<string, number>();
  versao = new Map<string, number>();
  faltando = new Set<string>();
  leituras = 0;
  pos(x: number, y: number, z: number, b: number) {
    this.m.set(`${x},${y},${z}`, b);
    const k = `${Math.floor(x / 16)},${Math.floor(z / 16)}`;
    this.versao.set(k, (this.versao.get(k) ?? 0) + 1);
  }
  ler: LeitorAbrigo = (x, y, z) => {
    this.leituras++;
    if (this.faltando.has(`${Math.floor(x / 16)},${Math.floor(z / 16)}`)) return -1;
    const v = this.m.get(`${x},${y},${z}`);
    if (v !== undefined) return v;
    return y <= CHAO ? Bloco.TERRA : Bloco.AR;
  };
  /** Caixa de blocos (inclusiva). */
  caixa(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, b: number) {
    for (let x = x0; x <= x1; x++)
      for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) this.pos(x, y, z, b);
  }
  /**
   * Casa de miolo `w` × `d` (o miolo começa em (x0, z0)), paredes de 3 de altura, teto de tábua
   * em cima; a porta (2 blocos) no meio da parede sul. Devolve as células do miolo.
   */
  casa(x0: number, z0: number, w: number, d: number, porta: 'fechada' | 'aberta' | 'sem' = 'fechada', parede: number = Bloco.TABUAS) {
    const y0 = CHAO + 1;
    this.caixa(x0 - 1, y0, z0 - 1, x0 + w, y0 + 2, z0 + d, parede);
    this.caixa(x0, y0, z0, x0 + w - 1, y0 + 2, z0 + d - 1, Bloco.AR);
    this.caixa(x0 - 1, y0 + 3, z0 - 1, x0 + w, y0 + 3, z0 + d, Bloco.TABUAS);
    const px = x0 + Math.floor((w - 1) / 2);
    const pz = z0 + d;
    if (porta === 'fechada') this.caixa(px, y0, pz, px, y0 + 1, pz, Bloco.PORTA);
    if (porta === 'aberta') this.caixa(px, y0, pz, px, y0 + 1, pz, Bloco.PORTA_ABERTA);
    const miolo: [number, number][] = [];
    for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + d; z++) miolo.push([x, z]);
    return { miolo, porta: [px, pz] as [number, number] };
  }
}

const pes = (x: number, z: number) => ({ x: x + 0.5, y: CHAO + 1, z: z + 0.5 });
const estado = (w: Mundo, x: number, z: number) => medirAbrigo(w.ler, pes(x, z)).estado;

describe('spec 040: a classe de cada bloco', () => {
  it('todo bloco tem classe (bloco novo sem decisão derruba o teste)', () => {
    const sem = Object.entries(Bloco).filter(([, v]) => classeDoSom(v) === undefined);
    expect(sem).toEqual([]);
  });
  it('as decisões da spec', () => {
    expect(classeDoSom(Bloco.AR)).toBe('passa');
    expect(classeDoSom(Bloco.PORTA_ABERTA)).toBe('passa');
    expect(classeDoSom(Bloco.PORTA)).toBe('construcao');
    expect(classeDoSom(Bloco.VIDRO)).toBe('construcao');
    expect(classeDoSom(Bloco.JANELA)).toBe('construcao');
    expect(classeDoSom(Bloco.TERRA)).toBe('natural');
    expect(classeDoSom(Bloco.FOLHAS_PINHO)).toBe('natural');
    expect(classeDoSom(Bloco.TRONCO_PINHO)).toBe('construcao');
    expect(classeDoSom(Bloco.TAPETE)).toBe('passa');
    // (o metadado nos bits de cima não muda a classe)
    expect(classeDoSom(Bloco.PORTA | (2 << 8))).toBe('construcao');
  });
});

describe('spec 040: as casas da criança', () => {
  for (const [w, d] of [
    [1, 1],
    [2, 2],
    [3, 3],
    [5, 5],
  ] as const) {
    it(`miolo ${w} × ${d}: fechada, aberta e sem teto, em todas as células`, () => {
      const f = new Mundo();
      const cf = f.casa(0, 0, w, d, 'fechada');
      for (const [x, z] of cf.miolo) expect(estado(f, x, z), `fechada ${x},${z}`).toBe('fechado');
      const a = new Mundo();
      const ca = a.casa(0, 0, w, d, 'aberta');
      for (const [x, z] of ca.miolo) expect(estado(a, x, z), `aberta ${x},${z}`).toBe('aberto');
      // a criança na porta aberta também está dentro (é a passagem, com a verga em cima)
      expect(estado(a, ...ca.porta)).toBe('aberto');
      // um passo para fora da porta: fora
      expect(estado(a, ca.porta[0], ca.porta[1] + 1)).toBe('fora');
      const s = new Mundo();
      const cs = s.casa(0, 0, w, d, 'aberta');
      s.caixa(-1, CHAO + 4, -1, w, CHAO + 4, d, Bloco.AR);
      for (const [x, z] of cs.miolo) expect(estado(s, x, z), `sem teto ${x},${z}`).toBe('fora');
    });
  }

  it('janela de vidro é parede; janela vazada pequena deixa aberto', () => {
    const v = new Mundo();
    const c = v.casa(0, 0, 5, 5, 'fechada');
    v.pos(-1, CHAO + 2, 2, Bloco.VIDRO);
    for (const [x, z] of c.miolo) expect(estado(v, x, z)).toBe('fechado');
    const j = new Mundo();
    const cj = j.casa(0, 0, 5, 5, 'fechada');
    j.pos(-1, CHAO + 2, 2, Bloco.AR);
    for (const [x, z] of cj.miolo) expect(estado(j, x, z)).toBe('aberto');
  });

  it('corredor 1 × 6 com porta numa ponta e janela vazada na outra: um estado só', () => {
    const w = new Mundo();
    // corredor ao longo de z, a porta aberta no sul (z = 6) e a janela vazada no norte (z = -1)
    const c = w.casa(0, 0, 1, 6, 'aberta');
    w.pos(0, CHAO + 2, -1, Bloco.AR);
    const estados = new Set(c.miolo.map(([x, z]) => estado(w, x, z)));
    expect(estados.size).toBe(1);
    // e andar por ele, quadro a quadro, não troca de estado no meio
    const ab = criarAbrigo({ leitor: w.ler, versaoDoChunk: () => 0, tem: () => true });
    const vistos = new Set<string>();
    for (let z = 0.5; z < 6; z += 0.25) vistos.add(ab.quadro({ x: 0.5, y: CHAO + 1, z }, true));
    expect(vistos.size).toBe(1);
  });

  it('a toca de tábua é casa; o pergolado, a marquise e a árvore são fora', () => {
    const t = new Mundo();
    t.casa(0, 0, 3, 3, 'fechada', Bloco.TABUAS_PINHO);
    expect(estado(t, 1, 1)).toBe('fechado');
    // pergolado: 4 pilares e o teto de 5 × 5
    const p = new Mundo();
    for (const [x, z] of [
      [0, 0],
      [4, 0],
      [0, 4],
      [4, 4],
    ])
      p.caixa(x, CHAO + 1, z, x, CHAO + 3, z, Bloco.TRONCO_PINHO);
    p.caixa(0, CHAO + 4, 0, 4, CHAO + 4, 4, Bloco.TABUAS);
    for (let x = 1; x <= 3; x++) for (let z = 1; z <= 3; z++) expect(estado(p, x, z)).toBe('fora');
    // marquise: um teto encostado numa parede só
    const m = new Mundo();
    m.caixa(0, CHAO + 1, 0, 6, CHAO + 4, 0, Bloco.TIJOLOS);
    m.caixa(0, CHAO + 4, 1, 6, CHAO + 4, 3, Bloco.LAJE);
    for (let x = 1; x <= 5; x++) for (let z = 1; z <= 3; z++) expect(estado(m, x, z)).toBe('fora');
    // árvore: o tronco e a copa de folhas
    const a = new Mundo();
    a.caixa(0, CHAO + 1, 0, 0, CHAO + 4, 0, Bloco.TRONCO_PINHO);
    a.caixa(-2, CHAO + 4, -2, 2, CHAO + 6, 2, Bloco.FOLHAS_PINHO);
    for (const [x, z] of [
      [1, 0],
      [0, 1],
      [1, 1],
      [-1, -1],
    ])
      expect(estado(a, x, z)).toBe('fora');
  });
});

describe('spec 040: natural é fora (D3)', () => {
  /** Um morro de terra de y 10 a 20, de -20 a 20. */
  function morro() {
    const w = new Mundo();
    w.caixa(-20, CHAO + 1, -20, 20, CHAO + 11, 20, Bloco.TERRA);
    return w;
  }
  it('a cavinha natural de 3 × 3, até com a boca tapada', () => {
    const w = morro();
    w.caixa(0, CHAO + 1, 0, 2, CHAO + 3, 2, Bloco.AR);
    w.caixa(1, CHAO + 1, 3, 1, CHAO + 2, 20, Bloco.AR);
    for (let x = 0; x <= 2; x++) for (let z = 0; z <= 2; z++) expect(estado(w, x, z)).toBe('fora');
    w.caixa(1, CHAO + 1, 4, 1, CHAO + 2, 4, Bloco.TERRA);
    for (let x = 0; x <= 2; x++) for (let z = 0; z <= 2; z++) {
      const m = medirAbrigo(w.ler, pes(x, z));
      expect(m.estado).toBe('fora');
      // de cara, sem espalhar
      expect(m.leituras).toBeLessThanOrEqual(60);
    }
  });
  it('o túnel de 2 × 10 cavado no morro', () => {
    const w = morro();
    w.caixa(0, CHAO + 1, -20, 1, CHAO + 2, -11, Bloco.AR);
    for (let z = -20; z <= -11; z++) for (const x of [0, 1]) expect(estado(w, x, z)).toBe('fora');
  });
});

describe('spec 040: a região e o custo', () => {
  it('a região inclui as paredes da borda; ponto sem altura vale pela coluna', () => {
    const w = new Mundo();
    w.casa(0, 0, 5, 5, 'fechada');
    const m = medirAbrigo(w.ler, pes(2, 2));
    expect(m.estado).toBe('fechado');
    expect(m.colunas).toBe(25);
    // a TV encostada na parede (a coluna da parede oeste)
    expect(dentroDaRegiao(m.regiao, -0.5, CHAO + 1.5, 2.5)).toBe(true);
    expect(dentroDaRegiao(m.regiao, 2.5, undefined, 2.5)).toBe(true);
    expect(dentroDaRegiao(m.regiao, 8.5, undefined, 2.5)).toBe(false);
    // alto demais (no telhado de outro andar)
    expect(dentroDaRegiao(m.regiao, 2.5, CHAO + 30, 2.5)).toBe(false);
  });

  it('casas pequenas medem com no máximo 4 000 leituras; ao ar livre, até 60', () => {
    const w = new Mundo();
    w.casa(0, 0, 10, 10, 'aberta');
    for (let x = 0; x < 10; x++)
      for (let z = 0; z < 10; z++) expect(medirAbrigo(w.ler, pes(x, z)).leituras).toBeLessThanOrEqual(4000);
    expect(medirAbrigo(w.ler, pes(30, 30)).leituras).toBeLessThanOrEqual(60);
  });

  it('cobertura grande de construção estoura o teto e dá fora; a espera de 4 blocos', () => {
    const w = new Mundo();
    // um prédio grande: 10 × 10 salinhas de 4 × 4 ligadas por vãos, com teto de laje (os raios
    // batem nas paredes de cada salinha, e a região passa de sala em sala; os vãos de uma linha
    // de parede para a outra ficam desencontrados, como num prédio de verdade)
    w.caixa(-25, CHAO + 4, -25, 25, CHAO + 4, 25, Bloco.LAJE);
    for (let a = -25; a <= 25; a++)
      for (let b = -25; b <= 25; b += 5) {
        const linha = (((b / 5) % 4) + 4) % 4;
        const vao = (((a - 1 - linha) % 5) + 5) % 5 === 0;
        if (vao && b > -25 && b < 25) continue;
        w.caixa(a, CHAO + 1, b, a, CHAO + 3, b, Bloco.TIJOLOS);
        w.caixa(b, CHAO + 1, a, b, CHAO + 3, a, Bloco.TIJOLOS);
      }
    const m = medirAbrigo(w.ler, pes(1, 1));
    expect(m.estado).toBe('fora');
    expect(m.motivo).toBe('tamanho');
    expect(m.leituras).toBeLessThanOrEqual(REGRA_ABRIGO.maxLeituras + 200);
    const ab = criarAbrigo({ leitor: w.ler, versaoDoChunk: () => 0, tem: () => true });
    let espalhou = 0;
    for (let x = 1; x < 21; x += 0.2) {
      const antes = ab.medidas;
      ab.quadro({ x, y: CHAO + 1, z: 1.5 }, true);
      if (ab.medidas > antes && ab.ultima!.colunas > 1) espalhou++;
    }
    expect(espalhou).toBeLessThanOrEqual(5);
  });

  it('mede só quando muda de bloco; parado e no ar, nada', () => {
    const w = new Mundo();
    const ab = criarAbrigo({ leitor: w.ler, versaoDoChunk: () => 0, tem: () => true });
    for (let x = 0; x < 100; x += 0.1) ab.quadro({ x, y: CHAO + 1, z: 0.5 }, true);
    expect(ab.medidas).toBeLessThanOrEqual(101);
    const n = ab.medidas;
    for (let i = 0; i < 100; i++) ab.quadro({ x: 50.5, y: CHAO + 1, z: 0.5 }, true);
    for (let i = 0; i < 100; i++) ab.quadro({ x: 50.5 + i, y: CHAO + 3, z: 0.5 }, false);
    expect(ab.medidas).toBeLessThanOrEqual(n + 1);
  });

  it('a porta que fecha faz medir de novo; uma edição longe, não', () => {
    const w = new Mundo();
    const c = w.casa(0, 0, 5, 5, 'aberta');
    const versao = (cx: number, cz: number) => w.versao.get(`${cx},${cz}`) ?? 0;
    const ab = criarAbrigo({ leitor: w.ler, versaoDoChunk: versao, tem: () => true });
    expect(ab.quadro(pes(2, 2), true)).toBe('aberto');
    const n = ab.medidas;
    w.pos(200, CHAO + 1, 200, Bloco.TABUAS);
    ab.quadro(pes(2, 2), true);
    expect(ab.medidas).toBe(n);
    w.caixa(c.porta[0], CHAO + 1, c.porta[1], c.porta[0], CHAO + 2, c.porta[1], Bloco.PORTA);
    expect(ab.quadro(pes(2, 2), true)).toBe('fechado');
    expect(ab.medidas).toBe(n + 1);
  });

  it('chunk faltando: semMedida, sem ler o que falta, e mede quando chega', () => {
    const w = new Mundo();
    // a casa cruza a divisa de chunks em x = 16
    w.casa(14, 2, 5, 5, 'fechada');
    w.faltando.add('1,0');
    expect(medirAbrigo(w.ler, pes(14, 4)).estado).toBe('semMedida');
    const ab = criarAbrigo({
      leitor: w.ler,
      versaoDoChunk: () => 0,
      tem: (cx, cz) => !w.faltando.has(`${cx},${cz}`),
    });
    expect(ab.quadro(pes(14, 4), true)).toBe('fora');
    const n = ab.medidas;
    ab.quadro(pes(14, 4), true);
    expect(ab.medidas).toBe(n);
    w.faltando.clear();
    expect(ab.quadro(pes(14, 4), true)).toBe('fechado');
  });

  it('zerar esquece a região e mede de novo', () => {
    const w = new Mundo();
    w.casa(0, 0, 3, 3, 'fechada');
    const ab = criarAbrigo({ leitor: w.ler, versaoDoChunk: () => 0, tem: () => true });
    expect(ab.quadro(pes(1, 1), true)).toBe('fechado');
    ab.zerar();
    expect(ab.estado).toBe('fora');
    expect(ab.regiao).toBeNull();
    expect(ab.quadro(pes(1, 1), true)).toBe('fechado');
  });
});
