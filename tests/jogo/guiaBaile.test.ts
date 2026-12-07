import { afterAll, describe, expect, it } from 'vitest';
import '../../src/temas/todos';
import { obterTema } from '../../src/temas';
import { baileDoMundo, definirEstiloMundo, ESTILO_PADRAO } from '../../src/world/chunk';
import { limparPovoados } from '../../src/world/povoado';
import { dentroDoBaile } from '../../src/world/noiteFantasias';
import { alvoDaMissao, chegouAoAlvo, type MundoDoGuia } from '../../src/jogo/guia';
import { missaoPorId } from '../../src/jogo/alma';
import { MISSOES_BAILE, USOS_ABOBORA, USOS_LULU, USOS_TUFINHO, type BaileVista } from '../../src/jogo/baile';
import { ARTE } from '../../src/ui/alma/arte';
import { caixasDaPecaBaile } from '../../src/world/baileSolidos';
import { ALCANCE_PORTA_VASSOURAS } from '../../src/jogo/vassoura';
import { ALCANCE_ESTACAO, distanciaDaEstacao } from '../../src/jogo/tremBaile';
import { dentroDoArco } from '../../src/jogo/rinque';

/**
 * Spec 027 (T19): o guia nas missões da Noite das Fantasias. Cada missão leva ao alvo de agora (a
 * porta, a lanterna, o esconderijo da Lulu, o canteiro, a bancada, a porta da Vovó, o Tufinho), um
 * por vez, o mais perto que ainda falta; a trilha acaba ao alcance do toque (o núcleo aceita de lá).
 */
const BAILE = obterTema('noite-das-fantasias').mundo;
afterAll(() => {
  definirEstiloMundo(ESTILO_PADRAO);
  limparPovoados();
});
function plano() {
  definirEstiloMundo(BAILE);
  limparPovoados();
  return baileDoMundo(1337)!;
}
const vazia = (): BaileVista => ({ t: 0, pt: [], ln: [false, false, false, false, false], lc: [], tf: { o: 'casa' } });
function mundo(v: BaileVista): MundoDoGuia {
  return {
    cidade: null,
    sitios: [],
    bloco: () => 0,
    moradores: () => [],
    baile: plano(),
    estadoBaile: () => v,
  };
}
const m = (id: string) => missaoPorId(id)!;

describe('spec 027 (T19): o guia das missões da festa', () => {
  it('n1: a porta mais perto que ainda não deu doce; a trilha acaba ao alcance da campainha', () => {
    const p = plano();
    const v = vazia();
    const de = { x: p.nascimento.x, z: p.nascimento.z };
    const vistas = new Set<string>();
    for (let k = 0; k < 5; k++) {
      const a = alvoDaMissao(m('n1'), mundo(v), vistas, de)!;
      expect(a.chave).toMatch(/^porta:\d$/);
      const i = Number(a.chave.split(':')[1]);
      expect(v.pt).not.toContain(i);
      const q = p.pontos.portas[i];
      // chegou na trilha: a campainha responde dali
      // (o dedo na tela vale até meio bloco antes do alcance do núcleo)
      expect(Math.hypot(a.x - q.x, a.z - q.z)).toBeLessThan(MISSOES_BAILE.campainha - 0.5 - (a.raio ?? 0));
      expect(ARTE[a.figura], a.figura).toBeDefined();
      v.pt.push(i);
    }
  });

  it('n2: a lanterna que ainda não contou nesta rodada, com a trilha no caminho do bosque', () => {
    const p = plano();
    const v = vazia();
    const de = { x: p.pontos.trilha[0][0], z: p.pontos.trilha[0][1] };
    for (let k = 0; k < 5; k++) {
      const a = alvoDaMissao(m('n2'), mundo(v), new Set(), de)!;
      const i = Number(a.chave.split(':')[1]);
      expect(a.chave).toBe(`lanterna:${i}`);
      const l = p.pontos.lanternas[i];
      expect(Math.hypot(a.x - l[0], a.z - l[2])).toBeLessThan(MISSOES_BAILE.lanterna - 0.5 - (a.raio ?? 0));
      v.lc.push(i);
    }
    expect(alvoDaMissao(m('n2'), mundo(v), new Set(), de)).toBeNull();
  });

  it('n3: o esconderijo da vez, a uns 2 blocos (a risadinha e o lençol mostram o caminho)', () => {
    const p = plano();
    const vistos = new Set<string>();
    for (let k = 0; k < 3; k++) {
      const a = alvoDaMissao(m('n3'), mundo(vazia()), vistos, { x: 0, z: 0 })!;
      expect(a.chave).toBe(`lulu:${k}`);
      const e = p.pontos.esconderijos[k];
      const d = Math.hypot(a.x - e.x, a.z - e.z);
      expect(d).toBeGreaterThan(2);
      expect(d + (a.raio ?? 0)).toBeLessThan(MISSOES_BAILE.risadinha);
      // o fim da trilha deixa a Lulu ao alcance do toque
      expect(d + (a.raio ?? 0)).toBeLessThan(MISSOES_BAILE.lulu - 0.5);
      vistos.add(USOS_LULU[k]);
    }
    expect(alvoDaMissao(m('n3'), mundo(vazia()), vistos, { x: 0, z: 0 })).toBeNull();
  });

  it('n4: o canteiro, a bancada e a porta da Vovó, cada passo ao alcance do toque', () => {
    const p = plano();
    const vistos = new Set<string>();
    const vovo = p.pontos.portas.find((q) => q.vovo)!;
    const lugares: [string, readonly number[] | { x: number; z: number }, number][] = [
      ['horta', p.pontos.canteiro, MISSOES_BAILE.canteiro],
      ['bancada', p.pontos.bancada, MISSOES_BAILE.bancada],
      ['portaVovo', vovo, MISSOES_BAILE.porta],
    ];
    lugares.forEach(([chave, q, alcance], k) => {
      const a = alvoDaMissao(m('n4'), mundo(vazia()), vistos, { x: 0, z: 0 })!;
      expect(a.chave).toBe(chave);
      const [x, z] = Array.isArray(q) ? [q[0], q[2]] : [(q as { x: number }).x, (q as { z: number }).z];
      expect(Math.hypot(a.x - x, a.z - z) + (a.raio ?? 0)).toBeLessThan(alcance - 0.5);
      vistos.add(USOS_ABOBORA[k]);
    });
  });

  it('n5: a horta enquanto ele está fugido; com ele atrás, a Vovó; a cópia fugida manda na tela dela', () => {
    const p = plano();
    const v = vazia();
    v.tf = { o: 'horta' };
    let a = alvoDaMissao(m('n5'), mundo(v), new Set(), { x: 0, z: 0 })!;
    expect(a.chave).toBe('tufinho');
    const [hx, , hz] = p.pontos.tufinhoHorta;
    expect(Math.hypot(a.x - hx, a.z - hz) + (a.raio ?? 0)).toBeLessThan(MISSOES_BAILE.tufinho - 0.5);
    // ele segue esta criança: a Vovó na sala (parte 2), e chegar lá é a entrega
    v.tf = { o: 'segue', q: 'ana' };
    v.tc = 'segue';
    a = alvoDaMissao(m('n5'), mundo(v), new Set([USOS_TUFINHO[0]]), { x: 0, z: 0 })!;
    expect(a.chave).toBe('vovo');
    const [vx, , vz] = p.pontos.postos.vovo;
    expect(dentroDoBaile(p, a.x, p.h + 1, a.z)?.lugar).toBe('vovo');
    expect(chegouAoAlvo(a, vx, vz + 1)).toBe(true);
    expect(Math.hypot(a.x - vx, a.z - vz) + (a.raio ?? 0)).toBeLessThan(MISSOES_BAILE.entrega);
    // o de verdade já em casa (a amiga entregou), a cópia fugida na horta: o guia vai para a horta
    v.tf = { o: 'casa' };
    v.tc = 'horta';
    a = alvoDaMissao(m('n5'), mundo(v), new Set([USOS_TUFINHO[0]]), { x: 0, z: 0 })!;
    expect(a.chave).toBe('tufinho');
  });

  it('parte 2 (T29): n6 as frutas e o caldeirão, n7 pelo passo do núcleo, n8 os instrumentos e o palco', () => {
    const p = plano();
    const d = p.dentro;
    const v = vazia();
    const de = { x: p.nascimento.x, z: p.nascimento.z };
    // n6: uma fruta de cada vez (a que falta, a mais perto), e no fim o caldeirão, na sala da Vovó
    const vistos = new Set<string>();
    for (let k = 0; k < 3; k++) {
      const a = alvoDaMissao(m('n6'), mundo(v), vistos, de)!;
      expect(a.chave).toMatch(/^pocao:(uva|hortela|maca)$/);
      expect(vistos.has(a.chave)).toBe(false);
      vistos.add(a.chave);
    }
    let a = alvoDaMissao(m('n6'), mundo(v), vistos, de)!;
    expect(a.chave).toBe('caldeirao');
    expect(dentroDoBaile(p, a.x, p.h + 1, a.z)?.lugar).toBe('vovo');
    expect(Math.hypot(a.x - d.caldeirao[0], a.z - d.caldeirao[2]) + (a.raio ?? 0)).toBeLessThan(3.5);
    vistos.add('pocao:caldeirao');
    expect(alvoDaMissao(m('n6'), mundo(v), vistos, de)).toBeNull();
    // n7: a arara, o espelho e a ponta do palco, pelo passo que o núcleo manda
    a = alvoDaMissao(m('n7'), mundo({ ...v, dp: 0 }), new Set(), de)!;
    expect(a.chave).toMatch(/^arara:[0-3]$/);
    expect(dentroDoBaile(p, a.x, p.h + 1, a.z)?.lugar).toBe('loja');
    a = alvoDaMissao(m('n7'), mundo({ ...v, dp: 1 }), new Set(), de)!;
    expect(a.chave).toBe('espelho');
    expect(Math.hypot(a.x - d.espelho.x, a.z - d.espelho.z)).toBeLessThan(4);
    a = alvoDaMissao(m('n7'), mundo({ ...v, dp: 2 }), new Set(), de)!;
    expect(a.chave).toBe('palco');
    expect(a.y).toBe(p.pontos.palco.y + 1);
    // n8: os instrumentos que faltam, e com os três o palco
    const banda = new Set<string>();
    for (let k = 0; k < 3; k++) {
      a = alvoDaMissao(m('n8'), mundo(v), banda, de)!;
      expect(a.chave).toMatch(/^banda:(pandeiro|chocalho|xilofone)$/);
      banda.add(a.chave);
    }
    expect(alvoDaMissao(m('n8'), mundo(v), banda, de)!.chave).toBe('palco');
  });

  it('parte 3 (T36): n9 o porta-vassouras a pé e os arcos de vassoura; n10 a estação, e no trem nada', () => {
    const p = plano();
    const v = vazia();
    const de = { x: p.nascimento.x, z: p.nascimento.z };
    // n9 a pé: na frente do porta-vassouras, ao alcance do toque, numa célula livre da varanda
    let a = alvoDaMissao(m('n9'), mundo(v), new Set(), de)!;
    expect(a.chave).toBe('portaVassouras');
    const [vx, , vz] = p.pontos.portaVassouras;
    expect(Math.hypot(a.x - vx, a.z - vz) + (a.raio ?? 0)).toBeLessThan(ALCANCE_PORTA_VASSOURAS - 0.3);
    for (const c of p.pecas.flatMap((q) => caixasDaPecaBaile(q)))
      expect(a.x > c[0] - 0.3 && a.x < c[3] + 0.3 && a.z > c[2] - 0.3 && a.z < c[5] + 0.3, `${c}`).toBe(false);
    expect(ARTE[a.figura]).toBeDefined();
    // de vassoura: o arco mais perto que ainda não contou para ela; a trilha acaba dentro do vão
    const comVassoura = (w: BaileVista): MundoDoGuia => ({ ...mundo(w), comVassoura: () => true });
    const am: number[] = [];
    for (let k = 0; k < 3; k++) {
      a = alvoDaMissao(m('n9'), comVassoura({ ...v, am: [...am] }), new Set(), de)!;
      const i = Number(a.chave.split(':')[1]);
      expect(a.chave).toBe(`arcoBaile:${i}`);
      expect(am).not.toContain(i);
      const q = p.passeios.arcos[i];
      expect(dentroDoArco(q, a.x, q.y, a.z)).toBe(true);
      expect(ARTE[a.figura]).toBeDefined();
      am.push(i);
    }
    expect(alvoDaMissao(m('n9'), comVassoura({ ...v, am }), new Set(), de)).toBeNull();
    // n10 em pé: na plataforma da estação (dali o toque no trem senta); no trem, nada
    a = alvoDaMissao(m('n10'), mundo(v), new Set(), de)!;
    expect(a.chave).toBe('estacao');
    const tr = p.passeios.trem;
    expect(a.y).toBe(tr.estacao.y);
    expect(distanciaDaEstacao(tr, a.x, a.z) + (a.raio ?? 0)).toBeLessThan(ALCANCE_ESTACAO);
    expect(ARTE[a.figura]).toBeDefined();
    expect(alvoDaMissao(m('n10'), { ...mundo(v), noTrem: () => true }, new Set(), de)).toBeNull();
  });

  it('o desenho de cada placa e de cada missão existe (o Dudu no cartão da n2)', () => {
    for (const id of ['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8', 'n9', 'n10']) {
      const d = m(id).desenho;
      if (d.tipo !== 'arte') continue;
      for (const nome of [d.principal, d.selo, d.resultado, d.placa, ...(d.bolinhas ?? [])])
        if (!nome.startsWith('item:')) expect(ARTE[nome], `${id}: ${nome}`).toBeDefined();
    }
    const n2 = m('n2').desenho;
    expect(n2.tipo === 'arte' && n2.selo).toBe('dudu');
  });
});
