import { describe, expect, it } from 'vitest';
import '../../src/temas/todos';
import { aparenciaPadrao, aplicarCorpo } from '../../src/personagem/aparencia';
import { planoBoneco } from '../../src/personagem/boneco';
import { calcularPose } from '../../src/personagem/poses';
import { aplicarJuntas } from '../../src/personagem/gestos';
import { JUNTAS_PASSEIO } from '../../src/render/baile/passeios';
import { atravessado, medirSentado, type MedidaSentado } from './passageiroTrem';

/**
 * Revisão de 8 dez: o medidor das coisas finas (a corda, o varão, a haste) contra o boneco. Uma
 * corda que fura uma aba fina tem de dar a espessura inteira da aba (mais o raio dela), e não só
 * até o meio da aba, como dava antes (e por isso nunca passava do teto).
 */
type V3 = [number, number, number];

describe('o medidor das coisas finas (atravessado)', () => {
  // uma aba feita de propósito: um disco de 0,7 de raio e 2,2 cm de espessura, deitado em y 0
  const ESP = 0.022;
  const aba: MedidaSentado = {
    alto: ESP / 2,
    pontos: [],
    caixa: { min: [-0.9, -0.1, -0.9], max: [0.9, 0.1, 0.9] },
    distancia: (q) => Math.max(Math.abs(q[1]) - ESP / 2, Math.hypot(q[0], q[2]) - 0.7),
  };
  const R = 0.035;

  it('a corda de pé que fura a aba dá a espessura inteira, mais o raio', () => {
    const f = atravessado(aba, [0.3, -1, 0], [0.3, 1, 0], R);
    expect(f).toBeLessThan(-(R + ESP) + 0.004);
    expect(f).toBeGreaterThan(-(R + ESP) - 0.004);
  });

  it('a corda inclinada a 45 graus atravessa mais aba: a espessura vezes raiz de 2', () => {
    const f = atravessado(aba, [0.3 - 1, -1, 0], [0.3 + 1, 1, 0], R);
    expect(f).toBeLessThan(-(R + ESP * Math.SQRT2) + 0.004);
    expect(f).toBeGreaterThan(-(R + ESP * Math.SQRT2) - 0.004);
  });

  it('fora da aba: a distância menos o raio; de raspão, a casca da corda encosta sem o eixo entrar', () => {
    expect(atravessado(aba, [0.8, -1, 0], [0.8, 1, 0], R)).toBeCloseTo(0.1 - R, 2);
    const raspao = atravessado(aba, [0.72, -1, 0], [0.72, 1, 0], R);
    expect(raspao).toBeCloseTo(0.02 - R, 2);
    expect(raspao).toBeGreaterThan(-R);
  });

  it('no boneco de verdade: o eixo que fura a aba do chapéu de palha dá a aba inteira', () => {
    const a = { ...aplicarCorpo(aparenciaPadrao('andarilho'), 'feminino'), acessorio: 'chapeu-palha' as const };
    const pose = aplicarJuntas(
      calcularPose({ andando: false, correndo: false, noAr: false, minerando: false, colocando: false, tempo: 0 }),
      JUNTAS_PASSEIO.carrossel,
      1,
    );
    const med = medirSentado(a, pose, false);
    // a espessura da aba no espaço do boneco: a do plano vezes a escala dele
    const plano = planoBoneco(a);
    const peca = plano.pecas.find((p) => p.nome === 'palha-aba')!;
    const esp = peca.tamanho[0] * plano.escala;
    // (no cilindro, o segundo número é o raio)
    const raioDaAba = peca.tamanho[1] * plano.escala;
    // o eixo de pé a uns quatro quintos da aba, na frente: fura a aba e passa longe da copa e do rosto
    let pior = Infinity;
    for (const z of [0.75, 0.8, 0.85]) {
      const zz = z * raioDaAba;
      pior = Math.min(pior, atravessado(med, [0, 0.4, zz] as V3, [0, 2.5, zz] as V3, 0.045));
    }
    // (a aba pode estar um tico inclinada: entre a espessura inteira e uma vez e meia ela)
    expect(pior).toBeLessThan(-(0.045 + esp * 0.9));
    expect(pior).toBeGreaterThan(-(0.045 + esp * 1.5));
  });
});
