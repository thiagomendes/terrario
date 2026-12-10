import { describe, expect, it } from 'vitest';
import '../../src/temas/todos';
import { CORPOS, ESTILOS_CABELO, IDS_MODELOS, aparenciaPadrao, aplicarCorpo, vestirFantasia, type Aparencia } from '../../src/personagem/aparencia';
import { planoBoneco, type Peca, type PlanoBoneco } from '../../src/personagem/boneco';
import { GOLA_FORRO, aberturaDaGola, pontoDaGola } from '../../src/personagem/bonecoFesta';
import { FANTASIAS, FANTASIAS_DE_MORADOR, FANTASIAS_PREMIUM } from '../../src/personagem/fantasias';
import { PREMIUM } from '../../src/jogo/alma';
import { PITCH_BAIXO, PITCH_CIMA } from '../../src/player/camera';
import { distanciaEntre, escalasDaPose, girosDaPose, medirPeca, posesDeTeste, type EscalasJuntas, type GirosJuntas } from './encaixe';
import { calcularPose } from '../../src/personagem/poses';
import { rotacoesDaPose } from '../../src/personagem/boneco';
import { VASSOURA, comprimentoDaCapa, poseNaVassoura } from '../../src/personagem/vassouraBoneco';
import type { EstadoAndar } from '../../src/personagem/brinquedoAndar';
import { posesDaRegua } from '../render/posesDoCarrossel';

/**
 * Acerto do dono (9 dez, jogando no celular): na fantasia de vampirinho da lojinha, andando, a gola
 * ia para a frente e a cabeça a atravessava. A causa: a gola ia presa na junta da capa, que levanta
 * para trás andando, correndo, no pulo e sentada; o alto da gola, acima do ombro de trás, girava
 * para a frente (até uns 30 cm, na passada larga), e a pala subia na nuca. A golinha da capa dos
 * heróis (e a da capa de estrelas da lojinha) e a pelúcia da capa curta da bruxinha tinham o mesmo
 * defeito, menor (subiam uns 5 e 3 cm na nuca e no chapéu, correndo). Agora tudo isso vai preso no
 * tronco, logo na frente da beira de cima do pano; a gola alta, um tico mais larga embaixo.
 *
 * - **Presas no tronco:** a gola alta, o forro e a pala, e a golinha, a pelúcia e os broches das
 *   capas.
 * - **A gola alta** (o vampirinho da festa, o Dudu e o Conde Dudu), em todo modelo, nos dois corpos
 *   e com todo corte de cabelo: em cada quadro da caminhada e da corrida, no pulo, no voo, comendo
 *   e em cada quadro de cada gesto, nenhum ponto da cabeça (o rosto, o cabelo, o que vai nela) passa
 *   para fora do forro, a parede de dentro da gola, e a cabeça não entra na pala.
 * - **O alto da gola** (2ª revisão de 9 dez: montada no carrossel as pontas saíam por cima do
 *   cabelo, como chifres): fica abaixo do alto da cabeça em todo modelo, nos dois corpos, nas
 *   poses do corpo, com o olhar da câmera, nos três passeios e na vassoura.
 * - **A gola nos braços:** nessas poses e minerando, a gola e a pala, fora do tronco, não entram nos
 *   braços nem nas mãos.
 * - **Toda capa** (das fantasias da criança, dos moradores, as premium e a capa de estrelas): o que
 *   vai no pano, balançando, não entra na cabeça mais do que parado.
 *
 * A cabeça que acompanha o olhar da câmera (de baixo, ela deita para trás; minerando para baixo,
 * ela abaixa) mexe dentro da gola como já mexia antes: essa medida sai no registro, e não segura o
 * teste (`OLHAR`).
 */
type V3 = [number, number, number];

/** As fantasias com a gola alta. */
const COM_GOLA = [...FANTASIAS, ...FANTASIAS_DE_MORADOR].filter((f) =>
  CORPOS.some((c) => f.visual[c].pecas.some((p) => p.tipo === 'gola-alta')),
);
/** A cabeça e o que vai nela. */
const EH_CABECA = (p: Peca) => p.junta === 'cabeca' || p.junta === 'topete';
/**
 * O que vai preso no tronco em volta da junta da capa: a gola alta, a golinha e os broches dos
 * heróis e da capa de estrelas, e a pelúcia da capa curta (da realeza e da bruxinha).
 */
const DE_GOLA = /^(gola-|capa-(gola|broche|pelucia))/;

/**
 * Quanto um ponto (no espaço do tronco) passa para fora do forro (positivo: atravessa), ou null se
 * ele não está na altura nem na volta da gola (na frente aberta do rosto, acima ou abaixo dela).
 */
function foraDoForro(troncoH: number, q: V3): number | null {
  const th = Math.atan2(q[0], -q[2]);
  const rho = Math.hypot(q[0], q[2]);
  const { dr, baixa } = GOLA_FORRO;
  // (a altura do pano sobe com t; acha o t do ponto nesta volta)
  const yDe = (t: number) => pontoDaGola(troncoH, t, Math.max(-1, Math.min(1, th / aberturaDaGola(t))), dr, baixa)[1];
  if (q[1] < yDe(0) || q[1] > yDe(1)) return null;
  let [a, b] = [0, 1];
  for (let i = 0; i < 30; i++) {
    const m = (a + b) / 2;
    if (yDe(m) < q[1]) a = m;
    else b = m;
  }
  const t = (a + b) / 2;
  if (Math.abs(th) > aberturaDaGola(t)) return null;
  const p = pontoDaGola(troncoH, t, th / aberturaDaGola(t), dr, baixa);
  // (o forro tem meia espessura de pano para dentro)
  return rho - (Math.hypot(p[0], p[2]) - 0.008);
}

/**
 * As poses do corpo: as de `posesDeTeste` (parado, a passada inteira andando e correndo, o pulo, o
 * voo, comer e cada quadro de cada gesto), sem minerar, com a câmera reta.
 */
const DO_CORPO = posesDeTeste().filter((p) => !/^minerar/.test(p.nome));
/**
 * O olhar da câmera (a metade do pitch dela, `cena.ts`, de PITCH_CIMA a PITCH_BAIXO): minerando
 * para cima e para baixo, e a passada andando e correndo de cima e de baixo.
 */
const OLHAR = (() => {
  const [cima, baixo] = [PITCH_CIMA * 0.5, PITCH_BAIXO * 0.5];
  const todas = posesDeTeste().map((p) => ({ ...p, olhar: Math.max(cima, Math.min(baixo, p.olhar)) }));
  const andando = todas.filter((p) => /^(andar|correr) /.test(p.nome));
  return [
    ...todas.filter((p) => /^minerar/.test(p.nome)),
    ...[cima, baixo].flatMap((olhar) => andando.map((p) => ({ ...p, nome: `${p.nome} olhando ${olhar.toFixed(2)}`, olhar }))),
  ];
})();

/** A pior medida da cabeça contra a gola e a pala de um plano, nas poses dadas. */
function piorNaGola(plano: PlanoBoneco, poses: typeof DO_CORPO): { f: number; onde: string } {
  const gola = plano.pecas.find((p) => p.nome === 'gola-alta-forro')!;
  const pala = plano.pecas.find((p) => p.nome === 'gola-pala')!;
  // (o alto do tronco sai do primeiro ponto do forro, o de baixo na ponta da frente, t = 0 e
  // u = −1: `pontoDaGola` com o tronco em 0 dá a altura dele acima do alto do tronco. Lista de
  // depois da 027, 10 dez: antes a conta tirava só `BASE_DA_GOLA`, mas esse ponto também sobe
  // `ERGUE_GOLA`, e o teste media uma gola 14 cm mais alta que a desenhada)
  const troncoH = gola.malha!.pos[1] - pontoDaGola(0, 0, -1, GOLA_FORRO.dr, GOLA_FORRO.baixa)[1];
  const cabeca = plano.pecas.filter(EH_CABECA);
  let pior = { f: -Infinity, onde: '' };
  for (const pose of poses) {
    const giros = girosDaPose(pose);
    const escalas = escalasDaPose(pose);
    const mg = medirPeca(plano, gola, giros, 6, escalas);
    const mp = medirPeca(plano, pala, giros, 6, escalas);
    for (const c of cabeca) {
      const mc = medirPeca(plano, c, giros, 6, escalas);
      for (const q of mc.pontos) {
        const f = foraDoForro(troncoH, mg.paraDentro(q));
        if (f !== null && f > pior.f) pior = { f, onde: `${c.nome} na gola (${pose.nome})` };
      }
      const d = -distanciaEntre(mc, mp, 0.05);
      if (d > pior.f) pior = { f: d, onde: `${c.nome} na pala (${pose.nome})` };
    }
  }
  return pior;
}

/**
 * Quanto a gola e a pala entram nos braços e nas mãos (positivo: entra). Conta só o pano que está
 * fora do tronco: a beira de baixo e a pala vão por dentro dos ombros (é o que prende a gola).
 */
function golaNosBracos(plano: PlanoBoneco, poses: typeof DO_CORPO): { f: number; onde: string } {
  const gola = plano.pecas.filter((p) => p.nome === 'gola-alta' || p.nome === 'gola-pala');
  const bracos = plano.pecas.filter((p) => ['bracoD', 'bracoE', 'maoD', 'maoE'].includes(p.junta));
  const tronco = plano.pecas.filter((p) => p.junta === 'tronco' && !DE_GOLA.test(p.nome));
  const pior = { f: -Infinity, onde: '' };
  for (const pose of poses) {
    const giros = girosDaPose(pose);
    const escalas = escalasDaPose(pose);
    const mt = tronco.map((c) => medirPeca(plano, c, giros, 6, escalas));
    const fora = gola.flatMap((g) => medirPeca(plano, g, giros, 6, escalas).pontos).filter((q) => mt.every((m) => m.distancia(q) > 0));
    for (const c of bracos) {
      const mc = medirPeca(plano, c, giros, 6, escalas);
      for (const q of fora) {
        const f = -mc.distancia(q);
        if (f > pior.f) Object.assign(pior, { f, onde: `${c.nome} (${pose.nome})` });
      }
    }
  }
  return pior;
}

/** Os giros e as escalas das juntas a partir das rotações de uma pose (como `girosDaPose`). */
function girosDe(r: ReturnType<typeof rotacoesDaPose>): { giros: GirosJuntas; escalas: EscalasJuntas } {
  const { corpo, tronco, cabeca, topete, bracoD, bracoE, pernaD, pernaE, capa, saia, rabo } = r;
  return { giros: { corpo, tronco, cabeca, topete, bracoD, bracoE, pernaD, pernaE, capa, saia, rabo }, escalas: { saia: r.saiaEscala } };
}

/**
 * Todas as poses em que a gola tem de ficar abaixo do alto da cabeça (acabamento de 9 dez, 2ª
 * revisão): as do corpo (andando, correndo, o pulo, o voo, comendo e os gestos), com o olhar da
 * câmera, sentada no trem e no balanço, montada no carrossel e na vassoura (parada e andando).
 */
function posesDoAlto(): { nome: string; pose: (plano: PlanoBoneco) => { giros: GirosJuntas; escalas: EscalasJuntas } }[] {
  const doCorpo = [...DO_CORPO, ...OLHAR].map((p) => ({ nome: p.nome, pose: () => ({ giros: girosDaPose(p), escalas: escalasDaPose(p) }) }));
  const passeios = (['carrossel', 'trem', 'balanco'] as const).flatMap((passeio) =>
    posesDaRegua({ passeio, rotulo: passeio, olhando: true, soDoMundo: passeio !== 'trem' }).map((p) => ({
      nome: p.nome,
      pose: () => girosDe(rotacoesDaPose(p.pose, 0, false)),
    })),
  );
  const parada = calcularPose({ andando: false, correndo: false, noAr: false, minerando: false, colocando: false, tempo: 0 });
  const vassoura = [0, 1, -1].map((s) => ({
    nome: `vassoura ${s ? (s > 0 ? 'andando, uma perna na frente' : 'andando, a outra') : 'parada'}`,
    pose: (plano: PlanoBoneco) => {
      const e = { t: s ? (s * Math.PI) / 2 / VASSOURA.balanca.ritmo : 0, roda: 0, pedal: 0, andando: s ? 1 : 0, vel: s ? 3 : 0 } as EstadoAndar;
      const r = rotacoesDaPose(parada, 0, false);
      poseNaVassoura(r, parada, e, plano.juntas.pernaE.pos[1], comprimentoDaCapa(plano.pecas));
      return girosDe(r);
    },
  }));
  return [...doCorpo, ...passeios, ...vassoura];
}

/** Todo modelo nos dois corpos, e o primeiro modelo com cada corte de cabelo. */
function bonecos(): { rotulo: string; a: Aparencia }[] {
  const out: { rotulo: string; a: Aparencia }[] = [];
  for (const corpo of CORPOS) {
    for (const modelo of IDS_MODELOS) out.push({ rotulo: `${modelo} ${corpo}`, a: aplicarCorpo(aparenciaPadrao(modelo), corpo) });
    for (let c = 0; c < ESTILOS_CABELO; c++)
      out.push({ rotulo: `${IDS_MODELOS[0]} ${corpo} cabelo ${c}`, a: { ...aplicarCorpo(aparenciaPadrao(IDS_MODELOS[0]), corpo), cabeloEstilo: c } });
  }
  return out;
}

/** Todo jeito de vestir uma capa: as fantasias (da criança, do morador e as premium) e as costas da lojinha. */
function vestidas(a: Aparencia): { rotulo: string; plano: PlanoBoneco }[] {
  return [
    ...[...FANTASIAS, ...FANTASIAS_DE_MORADOR].map((f) => ({ rotulo: f.id, plano: planoBoneco(vestirFantasia(a, f.id)) })),
    ...FANTASIAS_PREMIUM.map((f) => ({ rotulo: `premium ${f.id}`, plano: planoBoneco({ ...a, premium: { fantasia: f.id } }) })),
    ...PREMIUM.filter((p) => p.categoria === 'costas').map((p) => ({ rotulo: p.id, plano: planoBoneco({ ...a, premium: { costas: p.id } }) })),
  ];
}

describe('acerto do dono (9 dez): a gola acompanha o corpo, e a cabeça não passa por ela', () => {
  it('há fantasias com a gola alta (a da lojinha entre elas)', () => {
    expect(COM_GOLA.map((f) => f.id)).toContain('vampirinho-festa');
  });

  it('a gola, a golinha, a pelúcia e os broches vão presos no tronco, e não no pano da capa', () => {
    let golas = 0;
    for (const corpo of CORPOS)
      for (const { rotulo, plano } of vestidas(aplicarCorpo(aparenciaPadrao(), corpo)))
        for (const p of plano.pecas.filter((x) => DE_GOLA.test(x.nome))) {
          golas++;
          expect(p.junta, `${rotulo} ${corpo}: ${p.nome}`).toBe('tronco');
        }
    expect(golas).toBeGreaterThan(0);
  });

  it('a gola alta: a cabeça não sai pelo forro nem entra na pala, andando, correndo, no pulo e nos gestos', () => {
    const falhas: string[] = [];
    let pior = { f: -Infinity, quem: '' };
    let olhar = { f: -Infinity, quem: '' };
    for (const f of COM_GOLA)
      for (const { rotulo, a } of bonecos()) {
        const plano = planoBoneco(vestirFantasia(a, f.id));
        const r = piorNaGola(plano, DO_CORPO);
        if (r.f > pior.f) pior = { f: r.f, quem: `${f.id} ${rotulo}: ${r.onde}` };
        if (r.f > 0.003) falhas.push(`${f.id} ${rotulo}: ${r.onde} ${r.f.toFixed(3)}`);
        if (f.id === 'vampirinho-festa') {
          const o = piorNaGola(plano, OLHAR);
          if (o.f > olhar.f) olhar = { f: o.f, quem: `${rotulo}: ${o.onde}` };
        }
      }
    console.log(`GOLA: a cabeça chega a ${pior.f.toFixed(3)} do forro (${pior.quem}); com o olhar da câmera, ${olhar.f.toFixed(3)} (${olhar.quem})`);
    expect(falhas.slice(0, 20)).toEqual([]);
  }, 600_000);

  it('o alto da gola fica abaixo do alto da cabeça, andando, nos gestos, nos passeios e na vassoura', () => {
    // (acabamento de 9 dez, 2ª revisão: até o alto da cabeça, com as pontas levantadas, a gola
    // passava uns 12 cm acima dela parada e 18 dançando; montada no carrossel, pela câmera do jogo,
    // as pontas saíam por cima do cabelo como chifres. Agora ela fica pelo menos `FOLGA_DO_ALTO`
    // abaixo, também com a cabeça que mais desce)
    const FOLGA_DO_ALTO = 0.04;
    const poses = posesDoAlto();
    const falhas: string[] = [];
    let pior = { f: -Infinity, quem: '' };
    for (const f of COM_GOLA)
      for (const { rotulo, a } of bonecos().filter((b) => !/cabelo/.test(b.rotulo))) {
        const plano = planoBoneco(vestirFantasia(a, f.id));
        const gola = plano.pecas.filter((p) => /^gola-(alta|beira)/.test(p.nome));
        const cabeca = plano.pecas.filter(EH_CABECA);
        for (const p of poses) {
          const { giros, escalas } = p.pose(plano);
          const alto = (pecas: Peca[]) => Math.max(...pecas.flatMap((x) => medirPeca(plano, x, giros, 6, escalas).pontos.map((q) => q[1])));
          const d = alto(gola) - alto(cabeca);
          if (d > pior.f) pior = { f: d, quem: `${f.id} ${rotulo} (${p.nome})` };
          if (d > -FOLGA_DO_ALTO) falhas.push(`${f.id} ${rotulo} (${p.nome}): ${d.toFixed(3)}`);
        }
      }
    console.log(`GOLA no alto: o alto da gola fica ${(-pior.f).toFixed(3)} abaixo do alto da cabeça (${pior.quem}), em ${poses.length} poses`);
    expect(falhas.slice(0, 20)).toEqual([]);
  }, 600_000);

  it('a gola não entra nos braços nem nas mãos', () => {
    const falhas: string[] = [];
    let pior = { f: -Infinity, quem: '' };
    // (o corpo é o mesmo em todo cabelo: cada modelo nos dois corpos)
    for (const f of COM_GOLA)
      for (const { rotulo, a } of bonecos().filter((b) => !/cabelo/.test(b.rotulo))) {
        const r = golaNosBracos(planoBoneco(vestirFantasia(a, f.id)), [...DO_CORPO, ...OLHAR]);
        if (r.f > pior.f) pior = { f: r.f, quem: `${f.id} ${rotulo}: ${r.onde}` };
        if (r.f > 0.003) falhas.push(`${f.id} ${rotulo}: ${r.onde} ${r.f.toFixed(3)}`);
      }
    console.log(`GOLA nos braços: ${pior.f.toFixed(3)} (${pior.quem})`);
    expect(falhas.slice(0, 20)).toEqual([]);
  }, 600_000);

  it('em nenhuma capa o que vai no pano, balançando, entra na cabeça mais do que parado', () => {
    const falhas: string[] = [];
    let pior = { f: -Infinity, quem: '' };
    for (const corpo of CORPOS)
      for (const { rotulo, plano } of vestidas(aplicarCorpo(aparenciaPadrao(), corpo))) {
        // (o pano da capa é da régua do balanço, `conferirBalanco`: aqui, o que vai nele. Desde a
        // lista de depois da 027, 10 dez, o pano é uma malha curva com a bainha em rolinho: ficam
        // de fora como a placa reta de antes)
        const naCapa = plano.pecas.filter(
          (x) => x.junta === 'capa' && x.forma !== 'placa' && !/^capa-(pano|veludo)(-bainha)?$/.test(x.nome),
        );
        if (!naCapa.length) continue;
        const cabeca = plano.pecas.filter(EH_CABECA);
        const entra = (giros: ReturnType<typeof girosDaPose>, escalas: ReturnType<typeof escalasDaPose>) => {
          const mc = cabeca.map((c) => medirPeca(plano, c, giros, 6, escalas));
          return naCapa.map((p) => {
            const mp = medirPeca(plano, p, giros, 6, escalas);
            return Math.max(...mc.map((c) => -distanciaEntre(c, mp, 0.02)));
          });
        };
        const parado = entra({}, {});
        for (const pose of DO_CORPO) {
          const agora = entra(girosDaPose(pose), escalasDaPose(pose));
          naCapa.forEach((p, i) => {
            const f = agora[i] - Math.max(0, parado[i]);
            if (f > pior.f) pior = { f, quem: `${rotulo} ${corpo}: ${p.nome} (${pose.nome})` };
            if (f > 0.005) falhas.push(`${rotulo} ${corpo}: ${p.nome} (${pose.nome}) ${f.toFixed(3)}`);
          });
        }
      }
    console.log(`NA CAPA: o balanço leva a peça ${pior.f.toFixed(3)} mais para dentro da cabeça (${pior.quem})`);
    expect(falhas.slice(0, 20)).toEqual([]);
  }, 600_000);
});
