/**
 * Spec 027, parte 3 (T32): a vassoura de bruxa no boneco. Só dados e contas: o desenho
 * (`render/boneco.ts`) monta as peças uma vez, quando a criança pega a vassoura, num nó próprio
 * debaixo dos pés (na junta `prancha`, como o brinquedo de andar da 036); pegar e guardar só
 * acendem e apagam esse nó e trocam a pose (o boneco nunca é refeito, nem o dos amigos).
 *
 * O desenho é a alternativa `A` que o dono escolheu em 8 dez (as fotos em
 * `capturas-027/parte3/alternativas/`): a criança vai **montada, voando baixinho**, numa vassoura
 * de cabo comprido e palha cheia, no traço das peças do boneco:
 * - **o cabo de madeira** passa quase deitado debaixo dela e, na frente da barriga, entorta para
 *   cima até as mãos e a ponta (o braço do boneco não dobra: reto, o cabo teria de subir uns 35
 *   graus para chegar nas mãos, e a palha bateria no chão), com a bolinha na ponta e o lacinho
 *   laranja perto dela;
 * - **a palha** abre atrás em três voltas de varetas de bloquinho, presas por duas amarras roxas.
 *
 * A pose: sentada no cabo, as pernas para a frente e um tico abertas (de um lado e do outro do
 * cabo), balançando devagar andando; o tronco um tico para a frente e a cabeça olhando para a
 * frente; as mãos fecham no cabo, na dobra de cima.
 *
 * Na mão (dentro das casas, voando, nadando e sentada), o mesmo nó vai para a mão esquerda, menor,
 * presa pelo cabo onde as mãos fecham (`VASSOURA_NA_MAO`), deitada ao lado da perna.
 */
import type { Junta, Peca, RotacoesPose } from './boneco';
import type { Pose } from './poses';
import { Pecas } from './bonecoPremium';
import { QUEDA_DA_CAPA_NA_GOLA } from './bonecoFesta';
import type { EstadoAndar } from './brinquedoAndar';

type V3 = [number, number, number];

const J: Junta = 'prancha';
export const CORES_VASSOURA = {
  palha: '#e6bd52',
  palhaEsc: '#cf9f38',
  palhaClara: '#f0cf72',
  madeira: '#9a6a3a',
  madeiraEsc: '#7d5430',
  roxo: '#6a3e9c',
  laranja: '#ef8a2c',
  laranjaEsc: '#c8621a',
} as const;
const VC = CORES_VASSOURA;

/**
 * A altura do cabo debaixo de quem monta (no espaço da prancha, antes da escala do boneco):
 * voando baixinho, os pés longe do chão.
 */
const ASSENTO = 0.6;
/**
 * O cabo, ponto a ponto (no espaço da prancha): onde a palha amarra (`tras`), a dobra debaixo da
 * barriga, a dobra das mãos e a ponta. Quase deitado debaixo dela (a palha voa reta atrás, longe
 * do chão) e entortado para cima na frente.
 */
export const CABO_VASSOURA = {
  // (a amarra bem atrás do assento: a palha sai de trás da saia, e não de dentro dela)
  tras: [0, ASSENTO - 0.08, -0.38] as V3,
  dobra: [0, ASSENTO - 0.034, 0.05] as V3,
  maos: [0, ASSENTO + 0.12, 0.24] as V3,
  ponta: [0, ASSENTO + 0.23, 0.43] as V3,
  /** A grossura do cabo (o raio). */
  raio: 0.034,
} as const;
/** A palha: o comprimento das varetas (para trás da amarra), o quanto a volta de fora abre e a grossura. */
export const PALHA_VASSOURA = { comp: 0.5, abre: 0.18, raio: 0.04 } as const;

/**
 * As medidas (no espaço da prancha, antes da escala do boneco):
 * - `assento`: o alto do cabo, onde ela senta (o fundo do quadril fica nele);
 * - `guidao`: onde as mãos fecham (no cabo, na dobra de cima), e a `folga` da mão até lá;
 * - `perna`, `abre` e `tronco`: a pose (rad) das pernas para a frente, delas abertas para os lados
 *   (o cabo passa entre elas) e do tronco para a frente;
 * - `balanca`: o tanto que as pernas balançam andando, e o ritmo (rad/s).
 */
export const VASSOURA = {
  assento: ASSENTO,
  guidao: {
    // (o punho por cima do cabo: a mãozinha fecha nele por cima)
    E: [-0.06, CABO_VASSOURA.maos[1] + 0.06, CABO_VASSOURA.maos[2] + 0.01] as V3,
    D: [0.06, CABO_VASSOURA.maos[1] + 0.06, CABO_VASSOURA.maos[2] + 0.01] as V3,
    folga: 0.05,
  },
  perna: -0.72,
  abre: 0.34,
  tronco: 0.36,
  balanca: { tanto: 0.06, ritmo: 2.4 },
  /**
   * O quanto a capa voa para trás a mais, com o vento da vassoura (rad). (Portão visual da parte 3,
   * 2ª rodada: com 0,3, somado ao tronco inclinado, a capa voava quase deitada e, de costas, era uma
   * bandeja de pé; com 0,05 ela cai mais, as dobras ficam à vista e lê como pano.)
   */
  capaNoVento: 0.05,
  /**
   * O quanto a capa levanta para trás com ela sentada (rad), para longe da palha, pelo comprimento
   * dela (`levantaCapaNaVassoura`): `curta` para as capas que chegam até `ate.curta` (do ombro à
   * barra), `longa` para as que chegam a `ate.longa` ou mais, e no meio, em linha. (Portão visual da
   * parte 3, 3ª rodada: era uma junta só para todas as capas, levantada 0,9 por causa da comprida
   * de estrelas; a curta da bruxinha, que nem chega na palha, voava deitada, uma bandeja. Medido em
   * `vassouraMontada.test.ts`: a de estrelas precisa de 0,65, as de herói e de vampiro de 0,55, e
   * as curtas, de nada.)
   */
  capaSentada: { curta: 0.2, longa: 0.9, ate: { curta: 0.45, longa: 0.73 } },
  /** A largura da barra larga do pano (o vestido de baile, o lençol), como sentada nos passeios. */
  pano: 0.5,
} as const;

/**
 * A vassoura na mão esquerda (no espaço da mão, antes da escala do boneco), como a criança leva a
 * vassoura pelo cabo: o ponto das mãos fica na palma, a vassoura menor, deitada ao lado da perna,
 * com a palha para trás. (A esquerda: a direita segura o bloco e a ferramenta, e a varinha da
 * esquerda se guarda na vassoura.)
 */
export const VASSOURA_NA_MAO = {
  escala: 0.5,
  /** Onde o ponto das mãos fica na mão (um tico para fora: a palha não entra na perna). */
  pos: [-0.05, 0, 0] as V3,
  /** O giro (x, y, z) do nó na mão. */
  giro: [0, 0, 0] as V3,
};

/** Um tubo (cilindro) de `a` até `b`, como as peças da 036. */
function tubo(P: Pecas, nome: string, a: V3, b: V3, r1: number, r2: number, cor: string, lados?: number): void {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(d[0], d[1], d[2]);
  const n: V3 = [d[0] / l, d[1] / l, d[2] / l];
  const rz = -Math.asin(Math.max(-1, Math.min(1, n[0])));
  const rx = Math.atan2(n[2], n[1]);
  P.cone(nome, J, undefined, l, r1, r2, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], cor, {
    rot: [rx, 0, rz],
    ...(lados ? { lados } : {}),
  });
}

/** O rumo do cabo de trás (da amarra para a frente), em que a palha se alinha. */
function rumoDaPalha(): V3 {
  const { tras, dobra } = CABO_VASSOURA;
  const d: V3 = [dobra[0] - tras[0], dobra[1] - tras[1], dobra[2] - tras[2]];
  const L = Math.hypot(...d);
  return [d[0] / L, d[1] / L, d[2] / L];
}

/**
 * As varetas da palha (de onde saem, na amarra, até a ponta), em três voltas em volta do eixo do
 * cabo de trás, abrindo como um leque redondo. Os testes medem por elas.
 */
export function varetasDaVassoura(): { a: V3; c: V3; raio: number; cor: string }[] {
  const { tras } = CABO_VASSOURA;
  const n = rumoDaPalha();
  // dois lados perpendiculares ao cabo (o x do mundo e o "para cima" do cabo)
  const ly: V3 = [0, n[2], -n[1]];
  const em = (t: number, a: number, b: number): V3 => [
    tras[0] + n[0] * t + a,
    tras[1] + n[1] * t + ly[1] * b,
    tras[2] + n[2] * t + ly[2] * b,
  ];
  const voltas: [number, number, number][] = [
    // (quantas, raio na amarra, o quanto abre)
    [5, 0.0, 0.45],
    [9, 0.05, 0.8],
    [13, 0.085, 1],
  ];
  const out: { a: V3; c: V3; raio: number; cor: string }[] = [];
  let i = 0;
  for (const [q, r0, fator] of voltas)
    for (let j = 0; j < q; j++) {
      const ang = (j / q) * Math.PI * 2 + (q === 9 ? 0.3 : 0);
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const r1 = r0 + PALHA_VASSOURA.abre * fator;
      const comp = PALHA_VASSOURA.comp * (0.92 + 0.08 * Math.cos(ang * 3 + q));
      const cor = i % 3 === 0 ? VC.palhaEsc : i % 3 === 1 ? VC.palha : VC.palhaClara;
      i++;
      out.push({ a: em(0.02, ca * r0, sa * r0 * 0.85), c: em(-comp, ca * r1, sa * r1 * 0.85), raio: PALHA_VASSOURA.raio, cor });
    }
  return out;
}

/** O cabo, pedaço a pedaço (do meio da palha até a ponta): o desenho e os testes. */
export function pedacosDoCabo(): [V3, V3][] {
  const { tras, dobra, maos, ponta } = CABO_VASSOURA;
  const n = rumoDaPalha();
  const meioDaPalha: V3 = [tras[0] - n[0] * 0.12, tras[1] - n[1] * 0.12, tras[2] - n[2] * 0.12];
  return [
    [meioDaPalha, tras],
    [tras, dobra],
    [dobra, maos],
    [maos, ponta],
  ];
}

/** As peças da vassoura (todas na junta `prancha`; o desenho põe num nó próprio). */
export function pecasDaVassoura(): Peca[] {
  const lista: Peca[] = [];
  const P = new Pecas(lista);
  const { tras, dobra, maos, ponta, raio } = CABO_VASSOURA;
  // o cabo torto: os pedaços retos com a bolinha em cada dobra, e a bolinha mais escura na ponta
  pedacosDoCabo().forEach(([a, b], k) => tubo(P, `vassoura-cabo${k}`, a, b, raio, raio - 0.002, VC.madeira));
  [dobra, maos].forEach((p, k) => P.bola(`vassoura-dobra${k}`, J, undefined, raio + 0.001, p, VC.madeira));
  P.bola('vassoura-ponta', J, undefined, 0.044, ponta, VC.madeiraEsc);
  // o lacinho laranja perto da ponta (dos dois lados do cabo)
  const u = 0.35;
  const laco: V3 = [0, maos[1] + (ponta[1] - maos[1]) * u + 0.035, maos[2] + (ponta[2] - maos[2]) * u];
  for (const s of [-1, 1])
    P.bola(`vassoura-laco${s}`, J, undefined, 0.045, [s * 0.045, laco[1], laco[2]], VC.laranja, [1.2, 0.8, 0.5], {
      rot: [0, Math.PI / 2, s * 0.35],
    });
  P.bola('vassoura-laco-no', J, undefined, 0.024, laco, VC.laranjaEsc);
  // a palha: três voltas de varetas abrindo para trás
  varetasDaVassoura().forEach((v, i) => tubo(P, `vassoura-fiapo${i}`, v.a, v.c, v.raio, v.raio * 0.75, v.cor, 4));
  // as duas amarras roxas
  const n = rumoDaPalha();
  for (const [t, r] of [
    [-0.02, 0.105],
    [-0.12, 0.13],
  ] as const)
    P.cone(`vassoura-amarra${t}`, J, undefined, 0.045, r, r, [tras[0] + n[0] * t, tras[1] + n[1] * t, tras[2] + n[2] * t], VC.roxo, {
      rot: [Math.atan2(n[2], n[1]), 0, 0],
      lados: 10,
    });
  // desempenho (como os brinquedos da 036): a vassoura inteira num brilho só, uma malha por cor
  // no vértice
  for (const p of lista) p.brilho = 0.45;
  return lista;
}

/** Um quadro da vassoura: o tempo e o andar (0 a 1, suavizado) pela velocidade da criança. */
export function avancarVassoura(e: EstadoAndar, dt: number, vel: number): void {
  if (dt <= 0) return;
  e.t += dt;
  e.vel += (vel - e.vel) * Math.min(1, dt * 8);
  e.andando += ((e.vel > 0.4 ? 1 : 0) - e.andando) * Math.min(1, dt * 6);
}

/**
 * Do ombro (a junta da capa) até a barra da capa mais comprida das peças (blocos, no desenho do
 * boneco, antes da escala); 0 sem capa. As peças penduradas: a placa pelo contorno, a malha pelos
 * pontos e o resto pela metade da altura.
 */
export function comprimentoDaCapa(pecas: readonly Peca[]): number {
  let m = 0;
  for (const p of pecas) {
    if (p.junta !== 'capa') continue;
    let baixo = -p.tamanho[1] / 2;
    if (p.perfil) baixo = Math.min(...p.perfil.map((q) => q[1]));
    else if (p.malha) for (let i = 1; i < p.malha.pos.length; i += 3) baixo = Math.min(baixo, p.malha.pos[i]);
    m = Math.min(m, p.pos[1] + baixo);
  }
  // (com a gola alta, o pano cai da beira de baixo da gola, mais abaixo: do ombro até a barra é o
  // mesmo de antes)
  if (m < 0 && pecas.some((p) => p.nome === 'gola-pala')) m -= QUEDA_DA_CAPA_NA_GOLA;
  return m < 0 ? -m : 0;
}

/** O quanto a capa de `comprimento` levanta com ela sentada na vassoura (rad; `VASSOURA.capaSentada`). */
export function levantaCapaNaVassoura(comprimento: number): number {
  const c = VASSOURA.capaSentada;
  const k = Math.min(1, Math.max(0, (comprimento - c.ate.curta) / (c.ate.longa - c.ate.curta)));
  return c.curta + (c.longa - c.curta) * k;
}

/** A capa mais comprida do jogo (a de estrelas, a premium): sem saber a capa, levanta como ela. */
const CAPA_LONGA = 0.73;

/**
 * A pose na vassoura (muda `alvo` no lugar): o fundo do quadril em cima do cabo (`quadril`, o alto
 * do quadril do modelo), as pernas para a frente e um tico abertas (andando, balançam devagar,
 * como quem voa), o tronco um tico para a frente, a cabeça desfazendo quase todo o inclinar (olha
 * para a frente, e não para o chão) e os braços para a frente (as mãos fecham no cabo depois, no
 * desenho). Durante um gesto, o gesto manda nos braços. `capa`: o comprimento da capa vestida
 * (`comprimentoDaCapa`).
 */
export function poseNaVassoura(alvo: RotacoesPose, pose: Pose, e: EstadoAndar, quadril: number, capa = CAPA_LONGA): void {
  alvo.corpoY = VASSOURA.assento + 0.12 - quadril;
  alvo.escala = 1;
  const vai = Math.sin(e.t * VASSOURA.balanca.ritmo) * VASSOURA.balanca.tanto * e.andando;
  alvo.pernaD = [VASSOURA.perna + vai, 0, VASSOURA.abre];
  alvo.pernaE = [VASSOURA.perna - vai, 0, -VASSOURA.abre];
  alvo.tronco = [VASSOURA.tronco, 0, 0];
  alvo.corpo = [0, 0, 0];
  alvo.cabeca = [-VASSOURA.tronco * 0.85, alvo.cabeca[1], alvo.cabeca[2]];
  // o pano como de quem vai sentada (a conta de `rotacoesDaPose` não vê as pernas daqui): a saia
  // deita para a frente por cima das coxas, a barra larga estreita (como nos passeios da festa: a
  // palha não fica por dentro do vestido de baile nem do lençol) e a capa voa para trás, com o
  // vento da vassoura, longe da palha
  const sentado = Math.min(1, -VASSOURA.perna / 1.2);
  alvo.capa = [0.08 + levantaCapaNaVassoura(capa) * sentado + VASSOURA.capaNoVento + 0.04 * Math.sin(e.t * 3.1), 0, alvo.capa[2]];
  alvo.saia = [-0.75 * sentado, 0, alvo.saia[2]];
  alvo.saiaEscala = [1 + 0.2 * sentado, 1 - 0.15 * sentado, 1 + 0.2 * sentado];
  alvo.pano = VASSOURA.pano;
  const w = 1 - Math.min(1, Math.max(0, (pose.pesoGesto ?? 0) / 0.3));
  if (w <= 0) return;
  const mistura = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w];
  alvo.bracoD = mistura(alvo.bracoD, [-0.9, 0, 0.05]);
  alvo.bracoE = mistura(alvo.bracoE, [-0.9, 0, -0.05]);
}
