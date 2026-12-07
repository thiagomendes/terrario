import { describe, expect, it } from 'vitest';
import '../../src/temas/todos';
import { obterTema } from '../../src/temas';
import { baileDoMundo, definirEstiloMundo, ESTILO_PADRAO } from '../../src/world/chunk';
import { limparPovoados } from '../../src/world/povoado';
import { CORPOS, ESTILOS_CABELO, IDS_MODELOS, aparenciaPadrao, aplicarCorpo } from '../../src/personagem/aparencia';
import { GESTOS, TEMA_DO_GESTO, aplicarGesto, aplicarJuntas } from '../../src/personagem/gestos';
import { calcularPose, type Pose } from '../../src/personagem/poses';
import { FRACAO_CABECA, LIMITE_CABECA } from '../../src/personagem/vida';
import { CORDAS_BALANCO } from '../../src/render/baile/brinquedos';
import { JUNTAS_PASSEIO, semOsBracos } from '../../src/render/baile/passeios';
import { LUGARES_BALANCO, NA_BEIRADA } from '../../src/jogo/brinquedosBaile';
import { cabecas, medirSentado } from '../jogo/passageiroTrem';

/**
 * Spec 027, parte 3 (acerto do dono): as cordas do balanço de teia (duas por criança, do assento
 * ao aro acima das cabeças, e as quatro do aro aos ganchos da viga) contra o boneco sentado na
 * beirada. Quem senta inclina junto com o balanço, então tudo fica parado em volta dela: a medida
 * é no espaço do lugar, uma vez por lugar.
 *
 * - **O rosto nunca:** cada modelo, corpo e cabelo, sem enfeite, parado e em cada gesto da roda
 *   (os braços ficam de fora: as mãos seguram nas cordas), longe de todas as cordas e do aro.
 * - **O chapéu mais largo:** o catálogo inteiro de cabeças (enfeites, fantasias e chapéus premium),
 *   parado. Encostar de leve na aba vale (decisão do orquestrador, 7 dez); o resultado fica no
 *   console, `CORDAS chapéu`, e o quanto a aba entra na corda tem um teto.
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
  const rAro = Math.hypot(rb, cb.lado);
  // (no espaço do pêndulo, como o desenho: o pivô na viga)
  const trechos: [V3, V3][] = [];
  for (let i = 0; i < LUGARES_BALANCO; i++) {
    const a = (i * Math.PI * 2) / LUGARES_BALANCO;
    for (const s of [-1, 1]) {
      const x = Math.sin(a) * rb + s * cb.lado * Math.cos(a);
      const z = Math.cos(a) * rb - s * cb.lado * Math.sin(a);
      trechos.push([
        [x, yA + 0.04, z],
        [x, yA + cb.aro, z],
      ]);
    }
  }
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      trechos.push([
        [sx * 0.45, -0.1, 0],
        [sx * rAro * Math.SQRT1_2, yA + cb.aro, sz * rAro * Math.SQRT1_2],
      ]);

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
  /** A menor folga (blocos, já sem a grossura da corda) dos pontos do boneco até as cordas e o aro. */
  const folga = (pontos: V3[]): number => {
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
    return m;
  };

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
              const fr = folga(medirSentado(a, p.pose, p.gesto, { so: (q) => semBracos(q) && !EH_CABELO.test(q.nome) }).pontos as V3[]);
              if (fr < rosto.f) rosto = { f: fr, quem };
              const fc = folga(medirSentado(a, p.pose, p.gesto, { so: (q) => EH_CABELO.test(q.nome) }).pontos as V3[]);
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
      // todo o catálogo parado; os 12 que mais chegam perto, com todos os gestos
      const medidos = cabecas().map((c) => ({ c, f: folga(medirSentado(c.a, parada.pose, false, { so: semBracos }).pontos as V3[]) }));
      medidos.sort((x, y) => x.f - y.f);
      console.log(
        `CORDAS chapéu (parada): ${medidos.length} cabeças, ${medidos.filter((m) => m.f < 0).length} encostam; a que mais entra ${medidos[0].f.toFixed(3)} (${medidos[0].c.rotulo})`,
      );
      let pior = { f: Infinity, quem: '' };
      for (const m of medidos.slice(0, 12)) {
        let f = m.f;
        let quem = `${m.c.rotulo} (parada)`;
        for (const p of poses) {
          const g = folga(medirSentado(m.c.a, p.pose, p.gesto, { so: semBracos }).pontos as V3[]);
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
