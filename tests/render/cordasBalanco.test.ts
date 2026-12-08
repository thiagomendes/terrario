import { describe, expect, it } from 'vitest';
import '../../src/temas/todos';
import { obterTema } from '../../src/temas';
import { baileDoMundo, definirEstiloMundo, ESTILO_PADRAO } from '../../src/world/chunk';
import { limparPovoados } from '../../src/world/povoado';
import { CORPOS, ESTILOS_CABELO, IDS_MODELOS, aparenciaPadrao, aplicarCorpo } from '../../src/personagem/aparencia';
import { FANTASIAS_DE_MORADOR } from '../../src/personagem/fantasias';
import { GESTOS, TEMA_DO_GESTO, aplicarGesto, aplicarJuntas } from '../../src/personagem/gestos';
import { calcularPose, type Pose } from '../../src/personagem/poses';
import { FRACAO_CABECA, LIMITE_CABECA } from '../../src/personagem/vida';
import { CORDAS_BALANCO, PE_DA_CORDA, aroDoBalanco, ladoDaCorda } from '../../src/render/baile/brinquedos';
import { JUNTAS_PASSEIO, semOsBracos } from '../../src/render/baile/passeios';
import { LUGARES_BALANCO, NA_BEIRADA } from '../../src/jogo/brinquedosBaile';
import { atravessado, cabecas, medirSentado, type MedidaSentado } from '../jogo/passageiroTrem';

/**
 * Spec 027, parte 3 (acerto do dono): as cordas do balanço de teia (duas por criança, do assento
 * ao aro acima das cabeças, abrindo para fora subindo, e as quatro do aro aos ganchos da viga)
 * contra o boneco sentado na beirada. Quem senta inclina junto com o balanço, então tudo fica
 * parado em volta dela: a medida é no espaço do lugar, uma vez por lugar, contra as cordas e o aro
 * de todos os lugares (o vizinho conta).
 *
 * A medida (revisão de 7 dez): os pontos da superfície de cada peça até as cordas, e o eixo de
 * cada corda e do aro até cada peça, com a distância de verdade (negativa dentro dela). Só os
 * pontos não viam a corda fina atravessando a aba larga de um chapéu.
 *
 * - **O rosto nunca:** cada modelo, corpo e cabelo, sem enfeite, parado e em cada gesto da roda
 *   (os braços ficam de fora: as mãos seguram nas cordas), longe de todas as cordas e do aro.
 * - **O chapéu mais largo:** o catálogo inteiro de cabeças (enfeites, fantasias e chapéus premium),
 *   parado, e os 12 enfeites que mais chegam perto em cada gesto. Encostar de leve vale (decisão
 *   do orquestrador, 7 dez); o resultado fica no console, `CORDAS chapéu`, e o quanto a peça entra
 *   na corda tem um teto.
 */
type V3 = [number, number, number];

const BAILE = obterTema('noite-das-fantasias').mundo;

/** As peças medidas: todas, menos os braços e as mãos (que seguram nas cordas). */
const semBracos = (p: { junta: string }) => !['bracoD', 'bracoE', 'maoD', 'maoE'].includes(p.junta);
/**
 * O cabelo, em todos os cortes (o resto da cabeça é o rosto: a cabeça, os olhos, as bochechas, a
 * boca, as sardas, a barba e o bigode).
 */
const EH_CABELO = /^(cabelo|nuca|topete|franja|lado|costas|cacho|rabo|coque|tranca|chanel)/;

function posesDoBalanco(): { nome: string; pose: Pose; gesto: boolean }[] {
  const base = (tempo: number) =>
    calcularPose({ andando: false, correndo: false, noAr: false, minerando: false, colocando: false, tempo });
  const lista: { nome: string; pose: Pose; gesto: boolean }[] = [];
  // parada, com a cabeça virando para onde a câmera olha (até o limite do corpo, nos dois lados)
  const virada = LIMITE_CABECA * FRACAO_CABECA;
  for (let t = 0; t < 2; t += 0.5)
    for (const giro of [0, -virada, virada])
      lista.push({
        nome: `sentada ${t}${giro ? ` olhando ${giro > 0 ? 'para um lado' : 'para o outro'}` : ''}`,
        pose: aplicarJuntas({ ...base(t), cabecaGiro: giro }, JUNTAS_PASSEIO.balanco, 1),
        gesto: false,
      });
  // (os gestos da roda deste mundo: o "roqueiro" é só da Vila Neon)
  for (const g of GESTOS.filter((g) => (TEMA_DO_GESTO[g.id] ?? 'noite-das-fantasias') === 'noite-das-fantasias')) {
    const dur = Number.isFinite(g.duracao) ? g.duracao : 1.5;
    for (let f = 0.1; f <= dur; f += 0.1)
      lista.push({
        nome: `${g.id} ${f.toFixed(1)}`,
        pose: aplicarJuntas(aplicarGesto(base(f), g.id, f), semOsBracos(JUNTAS_PASSEIO.balanco), 1),
        gesto: true,
      });
  }
  return lista;
}

describe('spec 027 (parte 3, acerto do dono): as cordas do balanço de teia', () => {
  definirEstiloMundo(BAILE);
  const b = baileDoMundo(1337)!.passeios.balanco;
  definirEstiloMundo(ESTILO_PADRAO);
  limparPovoados();
  const cb = CORDAS_BALANCO;
  const rb = b.raio * NA_BEIRADA;
  const yA = -b.corda;
  const pe = ladoDaCorda(PE_DA_CORDA);
  const topo = ladoDaCorda(cb.aro);
  const aro = aroDoBalanco(b);
  const rAro = aro.r;
  // (no espaço do pêndulo, como o desenho: o pivô na viga)
  const trechos: [V3, V3][] = [];
  for (let i = 0; i < LUGARES_BALANCO; i++) {
    const a = (i * Math.PI * 2) / LUGARES_BALANCO;
    for (const s of [-1, 1]) {
      const em = (lado: number, y: number): V3 => [Math.sin(a) * rb + s * lado * Math.cos(a), y, Math.cos(a) * rb - s * lado * Math.sin(a)];
      trechos.push([em(pe, yA + PE_DA_CORDA), em(topo, yA + cb.aro)]);
    }
  }
  // (as quatro alças do aro, até os ganchos da viga)
  trechos.push(...aro.alcas);

  /** Do pêndulo para o espaço do lugar `i` (os pés de quem senta, olhando para +z). */
  const noLugar = (i: number, p: V3): V3 => {
    const a = (i * Math.PI * 2) / LUGARES_BALANCO;
    const dx = p[0] - Math.sin(a) * rb;
    const dy = p[1] - yA;
    const dz = p[2] - Math.cos(a) * rb;
    return [dx * Math.cos(a) - dz * Math.sin(a), dy, dx * Math.sin(a) + dz * Math.cos(a)];
  };
  const doTrecho = (p: V3, a: V3, c: V3): number => {
    const ab = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
    const u = Math.max(0, Math.min(1, (ab[0] * ap[0] + ab[1] * ap[1] + ab[2] * ap[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2)));
    return Math.hypot(ap[0] - ab[0] * u, ap[1] - ab[1] * u, ap[2] - ab[2] * u);
  };
  /**
   * Revisão de 7 dez: o eixo das cordas e do aro (o aro em trechos de 5 cm), no espaço de cada
   * lugar, com a grossura de cada um. A corda fina que atravessa uma peça larga (a aba do chapéu)
   * fica longe de todos os pontos da superfície dela: só a distância até a peça, medida do eixo,
   * mostra que ela entrou.
   */
  const eixos: { a: V3; c: V3; raio: number }[][] = [];
  for (let i = 0; i < LUGARES_BALANCO; i++) {
    const l: { a: V3; c: V3; raio: number }[] = [];
    for (const [a0, c0] of trechos) l.push({ a: noLugar(i, a0), c: noLugar(i, c0), raio: cb.raio });
    const n = Math.ceil((2 * Math.PI * rAro) / 0.05);
    const noAro = (s: number) => noLugar(i, [Math.cos((s * 2 * Math.PI) / n) * rAro, yA + cb.aro, Math.sin((s * 2 * Math.PI) / n) * rAro]);
    for (let s = 0; s < n; s++) l.push({ a: noAro(s), c: noAro(s + 1), raio: 0.035 });
    eixos.push(l);
  }
  /** A menor folga (blocos, já sem a grossura da corda) do boneco até as cordas e o aro. */
  const folga = (med: MedidaSentado): number => {
    const pontos = med.pontos as V3[];
    let m = Infinity;
    for (let i = 0; i < LUGARES_BALANCO; i++) {
      const tr = trechos.map(([a, c]) => [noLugar(i, a), noLugar(i, c)] as const);
      const centro = noLugar(i, [0, yA + cb.aro, 0]);
      for (const p of pontos) {
        for (const [a, c] of tr) m = Math.min(m, doTrecho(p, a, c) - cb.raio);
        const rho = Math.hypot(p[0] - centro[0], p[2] - centro[2]);
        m = Math.min(m, Math.hypot(rho - rAro, p[1] - centro[1]) - 0.035);
      }
    }
    // do eixo de cada corda e do aro até as peças: a peça que o eixo fura conta inteira
    // (`atravessado`, revisão de 8 dez: antes, a aba fina furada dava só a meia espessura)
    for (const l of eixos) for (const { a, c, raio } of l) m = Math.min(m, atravessado(med, a, c, raio));
    return m;
  };

  it('as cordas abrem para fora subindo, e o aro fica dentro do pórtico, longe das lanterninhas penduradas na viga', () => {
    // (na altura das mãos, a corda segue a 0,58 do meio dela, no alcance do braço)
    expect(ladoDaCorda(cb.maos)).toBeCloseTo(0.58, 6);
    expect(cb.pegaAte).toBeLessThan(cb.maos);
    expect(cb.pega).toBeGreaterThan(cb.maos);
    expect(topo).toBeGreaterThan(pe);
    // (o pé da corda fica no assento, dentro da beirada de corda grossa)
    expect(Math.hypot(rb, pe)).toBeLessThan(b.raio - 0.1);
    // as lanterninhas: a 0,3 para dentro dos pés em A (a `meiaViga` mais 0,15), com 0,08 de meia largura
    const lanterna = b.meiaViga + 0.15 - 0.3 - 0.08;
    expect(rAro + 0.035).toBeLessThan(lanterna - 0.2);
    // (os ganchos na viga, entre as lanterninhas)
    expect(aro.gancho).toBeLessThan(lanterna - 0.2);
    expect(aro.y).toBeCloseTo(yA + cb.aro, 6);
  });

  it('a corda de um lugar e a do vizinho terminam num nó só no aro e não se cruzam no caminho', () => {
    // (as cordas na ordem: lugar 0 de um lado e do outro, lugar 1, ...; o lado +1 de um lugar
    // encontra o lado -1 do lugar seguinte)
    const entre = (p: V3, q: V3) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    for (let i = 0; i < LUGARES_BALANCO; i++) {
      const [pe1, alto1] = trechos[2 * i + 1];
      const [pe2, alto2] = trechos[2 * ((i + 1) % LUGARES_BALANCO)];
      expect(entre(alto1, alto2), `nó ${i}`).toBeLessThan(0.01);
      // em V: subindo, as duas cordas só se aproximam, e só se encontram no nó (no assento, ficam
      // bem separadas)
      let antes = Infinity;
      for (let k = 0; k <= 99; k++) {
        const u = k / 100;
        const d = doTrecho([pe1[0] + (alto1[0] - pe1[0]) * u, pe1[1] + (alto1[1] - pe1[1]) * u, pe1[2] + (alto1[2] - pe1[2]) * u], pe2, alto2);
        expect(d, `cordas ${i}, ${k}%`).toBeLessThan(antes);
        expect(d, `cordas ${i}, ${k}%`).toBeGreaterThan(0);
        if (k === 0) expect(d, `cordas ${i} no assento`).toBeGreaterThan(0.5);
        antes = d;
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

  it('no carrossel o gesto da roda não dobra nem gira o tronco, e a cabeça fica no lugar (a reverência entrava no varão); no trem, dobra', () => {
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
      const com = sentada('carrossel', true);
      const sem = sentada('carrossel', false);
      expect(com.troncoX ?? 0, `${g} ${f}`).toBeCloseTo(sem.troncoX ?? 0, 6);
      expect(com.troncoY ?? 0, `${g} ${f}`).toBeCloseTo(sem.troncoY ?? 0, 6);
      expect(com.troncoZ ?? 0, `${g} ${f}`).toBeCloseTo(sem.troncoZ ?? 0, 6);
      expect(com.cabeca, `${g} ${f}`).toBeCloseTo(sem.cabeca, 6);
    }
    const f = 1.2;
    const noTrem = aplicarJuntas(aplicarGesto(base(f), 'reverencia', f), semOsBracos(JUNTAS_PASSEIO.trem), 1);
    expect(noTrem.troncoX ?? 0).toBeGreaterThan(0.5);
  });

  it(
    'nenhuma corda nem o aro chegam no rosto nem no corpo, e o cabelo encosta no máximo de leve: cada modelo, corpo e cabelo, parada e em cada gesto',
    () => {
      const poses = posesDoBalanco();
      let rosto = { f: Infinity, quem: '' };
      let cabelo = { f: Infinity, quem: '' };
      for (const modelo of IDS_MODELOS)
        for (const corpo of CORPOS)
          for (let cabeloEstilo = 0; cabeloEstilo < ESTILOS_CABELO; cabeloEstilo++) {
            const a = { ...aplicarCorpo(aparenciaPadrao(modelo), corpo), cabeloEstilo, acessorio: 'nenhum' as const };
            for (const p of poses) {
              const quem = `${modelo} ${corpo} cabelo ${cabeloEstilo} (${p.nome})`;
              const fr = folga(medirSentado(a, p.pose, p.gesto, { so: (q) => semBracos(q) && !EH_CABELO.test(q.nome) }));
              if (fr < rosto.f) rosto = { f: fr, quem };
              const fc = folga(medirSentado(a, p.pose, p.gesto, { so: (q) => EH_CABELO.test(q.nome) }));
              if (fc < cabelo.f) cabelo = { f: fc, quem };
            }
          }
      console.log(`CORDAS rosto e corpo: a menor folga ${rosto.f.toFixed(3)} (${rosto.quem})`);
      console.log(`CORDAS cabelo: a menor folga ${cabelo.f.toFixed(3)} (${cabelo.quem})`);
      expect(rosto.f, rosto.quem).toBeGreaterThan(0.02);
      // (o cacheado volumoso é mais largo que a cabeça: a ponta do cacho pode roçar na corda)
      expect(cabelo.f, cabelo.quem).toBeGreaterThan(-0.04);
    },
    240_000,
  );

  it(
    'o chapéu mais largo e o mais alto do catálogo: a aba pode encostar de leve na corda, mas não passa dela',
    () => {
      const poses = posesDoBalanco();
      const parada = poses[0];
      // todo o catálogo parado; os 12 enfeites que mais chegam perto, com todos os gestos
      const medidos = cabecas().map((c) => ({ c, f: folga(medirSentado(c.a, parada.pose, false, { so: semBracos })) }));
      medidos.sort((x, y) => x.f - y.f);
      console.log(
        `CORDAS chapéu (parada): ${medidos.length} cabeças, ${medidos.filter((m) => m.f < 0).length} encostam; a que mais entra ${medidos[0].f.toFixed(3)} (${medidos[0].c.rotulo})`,
      );
      // (a bruxinha da festa, a da foto do dono, e o pior do que a criança pode vestir: as
      // fantasias de morador ficam só com os moradores)
      const doMorador = new RegExp(`fantasia (${FANTASIAS_DE_MORADOR.map((f) => f.id).join('|')})$`);
      const bruxinhas = medidos.filter((m) => / fantasia bruxinha-festa$/.test(m.c.rotulo));
      const vestivel = medidos.find((m) => !doMorador.test(m.c.rotulo))!;
      console.log(
        `CORDAS chapéu (parada): a bruxinha da festa, de ${bruxinhas[bruxinhas.length - 1].f.toFixed(3)} a ${bruxinhas[0].f.toFixed(3)} (${bruxinhas.filter((m) => m.f < 0).length} de ${bruxinhas.length} encostam; a pior, ${bruxinhas[0].c.rotulo}); o que a criança veste, ${vestivel.f.toFixed(3)} (${vestivel.c.rotulo})`,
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
      for (const m of piores.slice(0, 12)) {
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
      // (encostar de leve: a aba entra no máximo um dedinho na corda)
      expect(pior.f, pior.quem).toBeGreaterThan(-0.06);
    },
    480_000,
  );
});
