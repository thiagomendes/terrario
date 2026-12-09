import { describe, expect, it } from 'vitest';
import { MISSOES } from '../../src/jogo/alma';
import { ARTE } from '../../src/ui/alma/arte';
import { ARTE_VILA } from '../../src/ui/alma/arteVila';
import { ARTE_FESTA } from '../../src/ui/alma/arteFesta';

describe('os desenhos das missões (spec 031 e 026)', () => {
  it('toda missão de desenho próprio tem os desenhos dela (nenhum cai na estrela de reserva)', () => {
    for (const m of MISSOES) {
      const d = m.desenho;
      if (d.tipo !== 'arte') continue;
      const nomes = [d.principal, d.selo, d.resultado, d.bolinha, d.placa, ...(d.bolinhas ?? [])];
      for (const n of nomes) {
        if (n.includes(':')) continue;
        expect(ARTE[n], `${m.id}: ${n}`).toBeTruthy();
      }
    }
  });

  it('026 (etapa B): as missões do parque e as dicas de toque da rua têm desenho, sem letra', () => {
    const nomes = [
      'bilhete',
      'bilheteCarimbado',
      'carimbo',
      'carimboRoda',
      'carimboCavalinho',
      'carimboCarrinho',
      'balaoPreso',
      'balaoParque',
      'balaoNaMao',
      'cocho',
      'lhamaComendo',
      'pelucia',
      'argola',
      'peixinho',
      'vovo',
      'vovoPresente',
      'dicaPegarBalao',
      'dicaFeno',
      'dicaCocho',
      'dicaArgola',
      'dicaPescaria',
      'dicaTelefone',
      'dicaFita',
      'dicaVitamina',
      'dicaRevista',
      'feno',
      'sentarBrinquedo',
    ];
    for (const n of nomes) {
      expect(ARTE_VILA[n], n).toMatch(/^<svg viewBox="0 0 64 64"/);
      expect(ARTE[n], n).toBe(ARTE_VILA[n]);
      expect(ARTE_VILA[n], n).not.toMatch(/<text|NaN|undefined/);
    }
    // a mãozinha de "pegar" (o selo da f6) é a do jogo todo
    expect(ARTE.pegar).toBeTruthy();
    // o balão de fala do presente do nível 6 continua sendo o dele (a Vila não troca)
    expect(ARTE.balao).toContain('#ffc93d');
  });

  it('027 (portão visual da parte 3, M3): o arco da n9 e o vagãozinho do quadro são como os do mundo', () => {
    // o arco: a trave reta e larga por cima dos postes, sem a curva grossa de antes
    for (const n of ['arcoLanternas', 'arcoAceso']) {
      const a = ARTE_FESTA[n];
      expect(a, n).not.toMatch(/<text|NaN|undefined/);
      expect(a, n).not.toMatch(/<path d="M[^"]*Q[^"]*"[^>]*stroke-width="(?:[6-9]|\d\d)/);
      const larguras = [...a.matchAll(/<rect [^>]*?\swidth="([\d.]+)"/g)].map((m) => Number(m[1]));
      expect(Math.max(...larguras), n).toBeGreaterThanOrEqual(50);
    }
    // o vagãozinho: a banheira roxa (o vagão onde a criança senta), e não laranja
    const corpo = ARTE_FESTA.vagaozinho.match(/<path d="M7 27[^"]*" fill="(#[0-9a-f]{6})"/i);
    expect(corpo).toBeTruthy();
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(corpo![1].slice(i, i + 2), 16));
    expect(b).toBeGreaterThan(g + 40);
    expect(r).toBeGreaterThan(g);
  });
});
