import { describe, expect, it } from 'vitest';
import '../../src/temas/todos';
import { obterTema } from '../../src/temas';
import { baileDoMundo, definirEstiloMundo, ESTILO_PADRAO } from '../../src/world/chunk';
import { limparPovoados } from '../../src/world/povoado';
import { CORPOS, ESTILOS_CABELO, IDS_MODELOS, aparenciaPadrao, aplicarCorpo } from '../../src/personagem/aparencia';
import { FANTASIAS_DE_MORADOR } from '../../src/personagem/fantasias';
import { aplicarGesto, aplicarJuntas } from '../../src/personagem/gestos';
import { calcularPose, type Pose } from '../../src/personagem/poses';
import {
  BEIRADA_BALANCO,
  CORDAS_BALANCO,
  PE_DA_CORDA,
  alcaDoBalanco,
  aroDoBalanco,
  cordasDoBalanco,
} from '../../src/render/baile/brinquedos';
import { JUNTAS_PASSEIO, semOsBracos } from '../../src/render/baile/passeios';
import { AMPLITUDE_BALANCO, LUGARES_BALANCO, NA_BEIRADA } from '../../src/jogo/brinquedosBaile';
import { MENOR_ATE, atravessado, cabecas, medirSentado, type MedidaSentado } from '../jogo/passageiroTrem';
import { COMPLETO, posesDaRegua, type PoseMontada } from './posesDoCarrossel';

/**
 * Spec 027, parte 3: as cordas do balanço de teia contra o boneco sentado na beirada. Portão visual
 * da parte 3 (decisão do orquestrador, 8 dez): as três cordas (uma entre cada dois lugares, da
 * beirada ao aro acima das cabeças, abrindo para fora subindo), o aro e as quatro alças dele até
 * os ganchos da viga passam por fora de tudo, e as mãos seguram as alças da beirada, do lado do
 * quadril. Quem senta inclina junto com o balanço, então tudo fica parado em volta dela: a medida
 * é no espaço do lugar, uma vez por lugar, contra as cordas, o aro e as alças de todos os lugares
 * (o vizinho conta).
 *
 * A medida (revisão de 7 dez): os pontos da superfície de cada peça até as cordas, e o eixo de
 * cada corda e do aro até cada peça, com a distância de verdade (negativa dentro dela); a peça
 * furada conta inteira (`atravessado`, revisão de 8 dez).
 *
 * O teto é 0: nenhuma peça encosta. A medida pode dar uma folga positiva até `MENOR_ATE` maior que
 * a de verdade, então a folga medida tem de passar dela.
 *
 * - **O rosto, o corpo e o cabelo:** cada modelo, corpo e cabelo, sem enfeite, parado e em cada
 *   gesto da roda, longe de todas as cordas, do aro e das alças da beirada (os braços e as mãos
 *   ficam de fora: as mãos seguram nas alças).
 * - **Os braços:** parados e em cada gesto, longe das cordas e do aro (das alças da beirada, não:
 *   as mãos seguram nelas).
 * - **O chapéu mais largo:** o catálogo inteiro de cabeças (enfeites, fantasias e chapéus premium),
 *   parado, e os 12 enfeites diferentes que mais chegam perto com a geometria de agora, em cada
 *   gesto; o resultado fica no console, `CORDAS chapéu`.
 *
 * **A régua** (8 dez: o teste entra no Vitest de toda conferência, e a varredura inteira levava uns
 * 7 min), a mesma do carrossel (`posesDoCarrossel.ts`):
 * - as poses: parada olhando para a frente e para os dois lados, o fundo do respirar e os
 *   quadros-chave de cada gesto (o começo, o pico, o contrapico e o fim);
 * - o rosto e o corpo num corte só (o corte não muda eles: um teste confere);
 * - o chapéu: cada enfeite, em cada corte, no boneco em que eles mais chegam perto
 *   (`MAIS_PERTO_DAS_CORDAS`) e cada boneco, corpo e corte sem enfeite, e os 6 piores nos gestos.
 *
 * A varredura inteira (todo o catálogo, os 12 piores, cada gesto de 0,1 em 0,1 s) roda à parte com
 * `CARROSSEL_COMPLETO=1`, e confere que o pior do catálogo é do boneco da régua.
 */
type V3 = [number, number, number];
type Eixo = { a: V3; c: V3; raio: number };

const BAILE = obterTema('noite-das-fantasias').mundo;

/** As peças medidas: todas, menos os braços e as mãos (que seguram nas alças). */
const semBracos = (p: { junta: string }) => !['bracoD', 'bracoE', 'maoD', 'maoE'].includes(p.junta);
/** Só os braços e as mãos. */
const soBracos = (p: { junta: string }) => !semBracos(p);
/**
 * O cabelo, em todos os cortes (o resto da cabeça é o rosto: a cabeça, os olhos, as bochechas, a
 * boca, as sardas, a barba e o bigode).
 */
const EH_CABELO = /^(cabelo|nuca|topete|franja|lado|costas|cacho|rabo|coque|tranca|chanel)/;
/**
 * O boneco e corpo em que os enfeites mais chegam perto das cordas (a varredura inteira de 8 dez:
 * os 12 enfeites que mais chegam perto, todos nele; a varredura confere isso).
 */
const MAIS_PERTO_DAS_CORDAS = 'lanterneiro feminino';

/**
 * Sentada no balanço: parada, com a cabeça virando para onde a câmera olha (até o limite do corpo,
 * nos dois lados), e os gestos da roda deste mundo (o "roqueiro" é só da Vila Neon), pela régua de
 * `posesDoCarrossel.ts` (os quadros-chave; a varredura inteira com `CARROSSEL_COMPLETO=1`).
 */
function posesDoBalanco(): PoseMontada[] {
  return posesDaRegua({ passeio: 'balanco', rotulo: 'sentada', olhando: true, soDoMundo: true });
}

describe('spec 027 (parte 3, portão visual): as cordas do balanço de teia passam por fora de tudo', () => {
  definirEstiloMundo(BAILE);
  const b = baileDoMundo(1337)!.passeios.balanco;
  definirEstiloMundo(ESTILO_PADRAO);
  limparPovoados();
  const cb = CORDAS_BALANCO;
  const rb = b.raio * NA_BEIRADA;
  const yA = -b.corda;
  const aro = aroDoBalanco(b);
  const rAro = aro.r;
  /** Do pêndulo para o espaço do lugar `i` (os pés de quem senta, olhando para +z). */
  const noLugar = (i: number, p: V3): V3 => {
    const a = (i * Math.PI * 2) / LUGARES_BALANCO;
    const dx = p[0] - Math.sin(a) * rb;
    const dy = p[1] - yA;
    const dz = p[2] - Math.cos(a) * rb;
    return [dx * Math.cos(a) - dz * Math.sin(a), dy, dx * Math.sin(a) + dz * Math.cos(a)];
  };
  /** Do espaço do lugar `i` para o do pêndulo. */
  const doLugar = (i: number, p: V3): V3 => {
    const a = (i * Math.PI * 2) / LUGARES_BALANCO;
    return [rb * Math.sin(a) + p[0] * Math.cos(a) + p[2] * Math.sin(a), yA + p[1], rb * Math.cos(a) - p[0] * Math.sin(a) + p[2] * Math.cos(a)];
  };
  // (no espaço do pêndulo, como o desenho: o pivô na viga) as três cordas e as quatro alças do
  // aro, até os ganchos da viga
  const cordas = cordasDoBalanco(b);
  const trechos: [V3, V3][] = [...cordas, ...aro.alcas];
  // e as duas alças da beirada de cada lugar (três trechos cada)
  const alcas: [V3, V3][] = [];
  for (let i = 0; i < LUGARES_BALANCO; i++)
    for (const s of [-1, 1]) {
      const q = alcaDoBalanco(b, s).map((p) => doLugar(i, p));
      for (let j = 0; j < 3; j++) alcas.push([q[j], q[j + 1]]);
    }

  const doTrecho = (p: V3, a: V3, c: V3): number => {
    const ab = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
    const u = Math.max(0, Math.min(1, (ab[0] * ap[0] + ab[1] * ap[1] + ab[2] * ap[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2)));
    return Math.hypot(ap[0] - ab[0] * u, ap[1] - ab[1] * u, ap[2] - ab[2] * u);
  };
  /**
   * O eixo das cordas, do aro (em trechos de 5 cm) e, com `comAlcas`, das alças da beirada, no
   * espaço de cada lugar, com a grossura de cada um. A corda fina que atravessa uma peça larga (a
   * aba do chapéu) fica longe de todos os pontos da superfície dela: só a distância até a peça,
   * medida do eixo, mostra que ela entrou.
   */
  const eixosDe = (comAlcas: boolean): Eixo[][] => {
    const todos: Eixo[][] = [];
    for (let i = 0; i < LUGARES_BALANCO; i++) {
      const l: Eixo[] = [];
      for (const [a0, c0] of comAlcas ? [...trechos, ...alcas] : trechos) l.push({ a: noLugar(i, a0), c: noLugar(i, c0), raio: cb.raio });
      const n = Math.ceil((2 * Math.PI * rAro) / 0.05);
      const noAro = (s: number) => noLugar(i, [Math.cos((s * 2 * Math.PI) / n) * rAro, yA + cb.aro, Math.sin((s * 2 * Math.PI) / n) * rAro]);
      for (let s = 0; s < n; s++) l.push({ a: noAro(s), c: noAro(s + 1), raio: 0.035 });
      todos.push(l);
    }
    return todos;
  };
  const eixosComAlcas = eixosDe(true);
  const eixosSemAlcas = eixosDe(false);
  /**
   * A menor folga (blocos, já sem a grossura da corda) do boneco até as cordas e o aro (e, com
   * `comAlcas`, as alças da beirada).
   */
  const folga = (med: MedidaSentado, comAlcas = true): number => {
    const pontos = med.pontos as V3[];
    const lista = comAlcas ? [...trechos, ...alcas] : trechos;
    let m = Infinity;
    for (let i = 0; i < LUGARES_BALANCO; i++) {
      const tr = lista.map(([a, c]) => [noLugar(i, a), noLugar(i, c)] as const);
      const centro = noLugar(i, [0, yA + cb.aro, 0]);
      for (const p of pontos) {
        for (const [a, c] of tr) m = Math.min(m, doTrecho(p, a, c) - cb.raio);
        const rho = Math.hypot(p[0] - centro[0], p[2] - centro[2]);
        m = Math.min(m, Math.hypot(rho - rAro, p[1] - centro[1]) - 0.035);
      }
    }
    // do eixo de cada corda e do aro até as peças: a peça que o eixo fura conta inteira
    for (const l of comAlcas ? eixosComAlcas : eixosSemAlcas) for (const { a, c, raio } of l) m = Math.min(m, atravessado(med, a, c, raio));
    return m;
  };

  it('as três cordas ficam entre os lugares, abrem para fora subindo, e o aro fica dentro do pórtico, longe das lanterninhas', () => {
    expect(cordas).toHaveLength(LUGARES_BALANCO);
    for (let k = 0; k < LUGARES_BALANCO; k++) {
      const [pe, alto] = cordas[k];
      // (no meio entre o lugar k e o k + 1, a 60 graus de cada criança)
      const meio = ((k + 0.5) * 2 * Math.PI) / LUGARES_BALANCO;
      for (const p of [pe, alto]) expect(Math.atan2(p[0], p[2]) - Math.atan2(Math.sin(meio), Math.cos(meio))).toBeCloseTo(0, 6);
      expect(Math.hypot(alto[0], alto[2])).toBeGreaterThan(Math.hypot(pe[0], pe[2]));
      // (o pé na beirada de corda grossa, por cima dela; o alto no aro)
      expect(Math.abs(Math.hypot(pe[0], pe[2]) - BEIRADA_BALANCO.raio * b.raio)).toBeLessThan(BEIRADA_BALANCO.grossura);
      expect(pe[1]).toBeCloseTo(yA + PE_DA_CORDA, 6);
      expect(Math.hypot(alto[0], alto[2])).toBeCloseTo(rAro, 6);
      expect(alto[1]).toBeCloseTo(aro.y, 6);
    }
    // as lanterninhas: a 0,3 para dentro dos pés em A (a `meiaViga` mais 0,15), com 0,08 de meia largura
    const lanterna = b.meiaViga + 0.15 - 0.3 - 0.08;
    expect(rAro + 0.035).toBeLessThan(lanterna - 0.2);
    // (os ganchos na viga, entre as lanterninhas)
    expect(aro.gancho).toBeLessThan(lanterna - 0.2);
    expect(aro.y).toBeCloseTo(yA + cb.aro, 6);
    // (portão visual da parte 3: no alto do vaivém, a beira do aro subia até a altura da viga e
    // parecia entrar nela. O pivô do pêndulo fica no alto do pórtico, e a viga vai de 0,08 abaixo
    // dele para cima; o ponto mais alto do aro, com a grossura, no balanço inteiro, fica 0,1 abaixo)
    let maisAlto = -Infinity;
    for (let k = 0; k <= 40; k++) {
      const th = AMPLITUDE_BALANCO * (k / 20 - 1);
      for (let s = 0; s < 72; s++) {
        const z = Math.sin((s / 72) * 2 * Math.PI) * rAro;
        maisAlto = Math.max(maisAlto, aro.y * Math.cos(th) + z * Math.sin(th) + 0.035);
      }
    }
    expect(maisAlto).toBeLessThan(-0.08 - 0.1);
  });

  it('as alças da beirada ficam do lado do quadril, uma de cada lado, amarradas na beirada', () => {
    for (const s of [-1, 1]) {
      const q = alcaDoBalanco(b, s);
      // (as duas pontas na beirada de corda grossa, por cima dela)
      for (const p of [q[0], q[3]]) {
        expect(Math.hypot(p[0], p[2] + rb)).toBeCloseTo(BEIRADA_BALANCO.raio * b.raio, 6);
        expect(p[1]).toBeGreaterThan(BEIRADA_BALANCO.y);
      }
      // (o alto do lado dela, ao lado do quadril, e mais alto que a beirada)
      for (const p of [q[1], q[2]]) {
        expect(Math.sign(p[0])).toBe(s);
        expect(p[1]).toBeGreaterThan(q[0][1] + 0.2);
      }
    }
  });

  it('no balanço e no carrossel o gesto da roda não levanta o corpo (os braços fazem o gesto); no trem, levanta', () => {
    const base = (t: number) =>
      calcularPose({ andando: false, correndo: false, noAr: false, minerando: false, colocando: false, tempo: t });
    for (const [g, f] of [
      ['comemorar', 1.1],
      ['pulo-estrela', 0.4],
      ['pulo-estrela', 1.1],
    ] as const) {
      const sentada = (b: keyof typeof JUNTAS_PASSEIO, gesto: boolean) =>
        gesto
          ? aplicarJuntas(aplicarGesto(base(f), g, f), semOsBracos(JUNTAS_PASSEIO[b]), 1)
          : aplicarJuntas(base(f), JUNTAS_PASSEIO[b], 1);
      const altura = (p: Pose) => p.corpoY ?? p.tronco;
      for (const b of ['balanco', 'carrossel'] as const) {
        expect(altura(sentada(b, true)), `${b} ${g} ${f}`).toBeCloseTo(altura(sentada(b, false)), 6);
        // (os braços sobem no gesto)
        expect(sentada(b, true).bracoDireitoAbre, `${b} ${g} ${f}`).not.toBeCloseTo(sentada(b, false).bracoDireitoAbre ?? 0, 1);
      }
      expect(altura(sentada('trem', true)) - altura(sentada('trem', false)), `trem ${g} ${f}`).toBeGreaterThan(0.1);
    }
  });

  it('no carrossel e no balanço o gesto da roda não dobra nem gira o tronco, e a cabeça fica no lugar (a reverência entrava no varão e o cabelo nas alças); no trem, dobra', () => {
    const base = (t: number) =>
      calcularPose({ andando: false, correndo: false, noAr: false, minerando: false, colocando: false, tempo: t });
    for (const [g, f] of [
      ['reverencia', 1.2],
      ['cumprimentar', 0.35],
      ['dancar', 0.3],
      ['chamar', 0.5],
    ] as const) {
      const sentada = (b: keyof typeof JUNTAS_PASSEIO, gesto: boolean) =>
        gesto
          ? aplicarJuntas(aplicarGesto(base(f), g, f), semOsBracos(JUNTAS_PASSEIO[b]), 1)
          : aplicarJuntas(base(f), JUNTAS_PASSEIO[b], 1);
      for (const b of ['carrossel', 'balanco'] as const) {
        const com = sentada(b, true);
        const sem = sentada(b, false);
        expect(com.troncoX ?? 0, `${b} ${g} ${f}`).toBeCloseTo(sem.troncoX ?? 0, 6);
        expect(com.troncoY ?? 0, `${b} ${g} ${f}`).toBeCloseTo(sem.troncoY ?? 0, 6);
        expect(com.troncoZ ?? 0, `${b} ${g} ${f}`).toBeCloseTo(sem.troncoZ ?? 0, 6);
        expect(com.cabeca, `${b} ${g} ${f}`).toBeCloseTo(sem.cabeca, 6);
      }
    }
    const f = 1.2;
    const noTrem = aplicarJuntas(aplicarGesto(base(f), 'reverencia', f), semOsBracos(JUNTAS_PASSEIO.trem), 1);
    expect(noTrem.troncoX ?? 0).toBeGreaterThan(0.5);
  });

  it(
    'nenhuma corda, nem o aro, nem as alças encostam no rosto, no corpo, no cabelo nem nos braços: cada modelo, corpo e cabelo, parada e em cada gesto',
    () => {
      const poses = posesDoBalanco();
      let rosto = { f: Infinity, quem: '' };
      let cabelo = { f: Infinity, quem: '' };
      let bracos = { f: Infinity, quem: '' };
      for (const modelo of IDS_MODELOS)
        for (const corpo of CORPOS)
          for (let cabeloEstilo = 0; cabeloEstilo < ESTILOS_CABELO; cabeloEstilo++) {
            const a = { ...aplicarCorpo(aparenciaPadrao(modelo), corpo), cabeloEstilo, acessorio: 'nenhum' as const };
            for (const p of poses) {
              const quem = `${modelo} ${corpo} cabelo ${cabeloEstilo} (${p.nome})`;
              // (o corte não muda o rosto nem o corpo, conferido no teste de baixo: um corte basta,
              // menos na varredura inteira)
              if (cabeloEstilo === 0 || COMPLETO) {
                const fr = folga(medirSentado(a, p.pose, p.gesto, { so: (q) => semBracos(q) && !EH_CABELO.test(q.nome) }));
                if (fr < rosto.f) rosto = { f: fr, quem };
              }
              const fc = folga(medirSentado(a, p.pose, p.gesto, { so: (q) => EH_CABELO.test(q.nome) }));
              if (fc < cabelo.f) cabelo = { f: fc, quem };
              // (o cabelo não muda os braços: um corte basta)
              if (cabeloEstilo === 0) {
                const fb = folga(medirSentado(a, p.pose, p.gesto, { so: soBracos }), false);
                if (fb < bracos.f) bracos = { f: fb, quem };
              }
            }
          }
      console.log(`CORDAS rosto e corpo: a menor folga ${rosto.f.toFixed(3)} (${rosto.quem})`);
      console.log(`CORDAS cabelo: a menor folga ${cabelo.f.toFixed(3)} (${cabelo.quem})`);
      console.log(`CORDAS braços: a menor folga ${bracos.f.toFixed(3)} (${bracos.quem})`);
      expect(rosto.f, rosto.quem).toBeGreaterThan(MENOR_ATE);
      expect(cabelo.f, cabelo.quem).toBeGreaterThan(MENOR_ATE);
      expect(bracos.f, bracos.quem).toBeGreaterThan(MENOR_ATE);
    },
    COMPLETO ? 1_200_000 : 60_000,
  );

  it('o corte de cabelo não mexe no rosto, no corpo nem nos braços (a régua mede eles num corte só)', () => {
    const pose = posesDoBalanco()[0].pose;
    for (const modelo of IDS_MODELOS)
      for (const corpo of CORPOS) {
        const resto = (cabeloEstilo: number) =>
          medirSentado({ ...aplicarCorpo(aparenciaPadrao(modelo), corpo), cabeloEstilo, acessorio: 'nenhum' }, pose, false, {
            so: (q) => !EH_CABELO.test(q.nome),
          }).pontos;
        const um = resto(0);
        for (let c = 1; c < ESTILOS_CABELO; c++) expect(resto(c), `${modelo} ${corpo} cabelo ${c}`).toEqual(um);
      }
  });

  it(
    'o chapéu mais largo e o mais alto do catálogo: nenhuma aba nem capacete encostam nas cordas, no aro ou nas alças',
    () => {
      const poses = posesDoBalanco();
      const parada = poses[0];
      // o catálogo parado (a régua: cada enfeite, em cada corte, no boneco que chega mais perto das
      // cordas, e cada boneco, corpo e corte sem enfeite; todo o catálogo, na varredura inteira);
      // os enfeites que mais chegam perto, com os gestos
      const regua = (c: { rotulo: string }) => c.rotulo.startsWith(`${MAIS_PERTO_DAS_CORDAS} `) || / nenhum$/.test(c.rotulo);
      const catalogo = cabecas();
      const medidos = (COMPLETO ? catalogo : catalogo.filter(regua)).map((c) => ({
        c,
        f: folga(medirSentado(c.a, parada.pose, false, { so: semBracos })),
      }));
      medidos.sort((x, y) => x.f - y.f);
      // (na varredura inteira, a régua confere: quem mais chega perto é o boneco dela)
      if (COMPLETO) expect(regua(medidos[0].c), `a régua: ${medidos[0].c.rotulo}`).toBe(true);
      console.log(
        `CORDAS chapéu (parada): ${medidos.length} cabeças, ${medidos.filter((m) => m.f <= MENOR_ATE).length} encostam; a que mais chega ${medidos[0].f.toFixed(3)} (${medidos[0].c.rotulo})`,
      );
      // (a bruxinha da festa, a da foto do dono, e o pior do que a criança pode vestir: as
      // fantasias de morador ficam só com os moradores)
      const doMorador = new RegExp(`fantasia (${FANTASIAS_DE_MORADOR.map((f) => f.id).join('|')})$`);
      const bruxinhas = medidos.filter((m) => / fantasia bruxinha-festa$/.test(m.c.rotulo));
      const vestivel = medidos.find((m) => !doMorador.test(m.c.rotulo))!;
      console.log(
        `CORDAS chapéu (parada): a bruxinha da festa, de ${bruxinhas[bruxinhas.length - 1].f.toFixed(3)} a ${bruxinhas[0].f.toFixed(3)} (a pior, ${bruxinhas[0].c.rotulo}); o que a criança veste, ${vestivel.f.toFixed(3)} (${vestivel.c.rotulo})`,
      );
      let pior = { f: Infinity, quem: '' };
      // (os 12 enfeites diferentes que mais chegam perto, cada um no boneco em que chega mais)
      const vistos = new Set<string>();
      const piores = medidos.filter((m) => {
        const enfeite = m.c.rotulo.replace(/^.* cabelo \d+ /, '');
        if (vistos.has(enfeite)) return false;
        vistos.add(enfeite);
        return true;
      });
      for (const m of piores.slice(0, COMPLETO ? 12 : 6)) {
        let f = m.f;
        let quem = `${m.c.rotulo} (parada)`;
        for (const p of poses) {
          const g = folga(medirSentado(m.c.a, p.pose, p.gesto, { so: semBracos }));
          if (g < f) {
            f = g;
            quem = `${m.c.rotulo} (${p.nome})`;
          }
        }
        console.log(`CORDAS chapéu: ${f.toFixed(3)} (${quem})`);
        if (f < pior.f) pior = { f, quem };
      }
      expect(medidos[0].f, medidos[0].c.rotulo).toBeGreaterThan(MENOR_ATE);
      expect(pior.f, pior.quem).toBeGreaterThan(MENOR_ATE);
    },
    COMPLETO ? 1_800_000 : 60_000,
  );
});
