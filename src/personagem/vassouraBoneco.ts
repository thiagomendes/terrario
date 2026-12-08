/**
 * Spec 027, parte 3 (T32): a vassoura-patinete no boneco. Só dados e contas: o desenho
 * (`render/boneco.ts`) monta as peças uma vez, quando a criança pega a vassoura, num nó próprio
 * debaixo dos pés (na junta `prancha`, como o brinquedo de andar da 036); pegar e guardar só
 * acendem e apagam esse nó e trocam a pose (o boneco nunca é refeito, nem o dos amigos).
 *
 * O modelo é o do esboço aprovado (`src/esboco/fantasiasPasseios.ts`, dono, 20 nov), no traço das
 * peças do boneco:
 * - **o cabo de madeira em pé é o guidão**, com a barra e os pegadores roxos de ponta lilás, e o
 *   lacinho laranja no meio do cabo;
 * - **a palha deitada é o deque** onde vai um pé, com os fiapos em relevo e as duas amarras roxas;
 *   a ponta da palha abre atrás, em tufos, um tico levantada (não arrasta);
 * - **as rodinhas ficam escondidas** debaixo da palha (só o friso escuro aparece).
 *
 * A pose: um pé no deque, o outro levantado atrás dando impulso (a cada 1,2 s, andando), as mãos
 * no guidão e o corpo um tico para a frente. Parada, o pé de trás descansa, ainda no ar.
 *
 * Na mão (dentro das casas, voando, nadando e sentada), o mesmo nó vai para a mão esquerda, menor,
 * pendurado pelo guidão (`VASSOURA_NA_MAO`).
 */
import type { Junta, Peca, RotacoesPose } from './boneco';
import type { Pose } from './poses';
import { Pecas } from './bonecoPremium';
import type { EstadoAndar } from './brinquedoAndar';

type V3 = [number, number, number];

const J: Junta = 'prancha';
const PALHA = '#e6bd52';
const PALHA_ESC = '#cf9f38';
const MADEIRA = '#9a6a3a';
const ROXO = '#6a3e9c';
const PEGADOR = '#5e3488';
const LILAS = '#b9a0e0';
const LARANJA = '#ef8a2c';
const LARANJA_ESC = '#c8621a';
const FRISO = '#2e2a36';
const RODINHA = '#3a3644';

/**
 * As medidas (no espaço da prancha, antes da escala do boneco, como os brinquedos da 036):
 * - `deque`: o alto da palha, onde o pé pisa (o corpo sobe isto na pose);
 * - `guidao`: onde as mãos fecham (os pegadores), e a `folga` da mão até eles;
 * - `impulso`: o ciclo do pé de trás andando (s).
 */
export const VASSOURA = {
  deque: 0.135,
  guidao: { E: [-0.2, 0.71, 0.27] as V3, D: [0.2, 0.71, 0.27] as V3, folga: 0.07 },
  impulso: 1.2,
} as const;

/**
 * A vassoura na mão esquerda (no espaço da mão, antes da escala do boneco), como a criança leva o
 * patinete pelo guidão: o meio da barra fica na palma, a vassoura menor, pendurada ao lado da
 * perna, com a palha para trás e um tico acima do chão. (A esquerda: a direita segura o bloco e a
 * ferramenta, e a varinha da esquerda se guarda na vassoura.)
 */
export const VASSOURA_NA_MAO = {
  escala: 0.5,
  /** Onde o meio da barra fica na mão (um tico para fora: a palha não entra na perna). */
  pos: [-0.05, 0, 0] as V3,
  /** O giro (x, y, z) do nó na mão. */
  giro: [0, 0, 0] as V3,
};

/** Um tubo (cilindro) de `a` até `b`, como as peças da 036. */
function tubo(P: Pecas, nome: string, a: V3, b: V3, r1: number, r2: number, cor: string): void {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(d[0], d[1], d[2]);
  const n: V3 = [d[0] / l, d[1] / l, d[2] / l];
  const rz = -Math.asin(Math.max(-1, Math.min(1, n[0])));
  const rx = Math.atan2(n[2], n[1]);
  P.cone(nome, J, undefined, l, r1, r2, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], cor, { rot: [rx, 0, rz] });
}

/** As peças da vassoura (todas na junta `prancha`; o desenho põe num nó próprio). */
export function pecasDaVassoura(): Peca[] {
  const lista: Peca[] = [];
  const P = new Pecas(lista);
  const topo = VASSOURA.deque;
  const base = 0.048;
  const h = topo - base;
  // o friso escuro das rodinhas escondidas (rente ao chão, quase todo debaixo da palha)
  P.caixa('vassoura-friso', J, undefined, [0.26, 0.045, 0.52], [0, 0.035, 0.02], FRISO, 0.017);
  for (const z of [-0.17, 0.21])
    for (const x of [-0.1, 0.1])
      P.cone(`vassoura-rodinha${x}${z}`, J, undefined, 0.045, 0.03, 0.03, [x, 0.03, z], RODINHA, { rot: [0, 0, Math.PI / 2], lados: 10 });
  // o deque: a palha deitada e achatada (onde vai o pé), com os fiapos em relevo dos lados
  P.caixa('vassoura-deque', J, undefined, [0.31, h, 0.56], [0, base + h / 2, 0.02], PALHA, 0.03);
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++)
      P.caixa(`vassoura-fiapo${s}${i}`, J, undefined, [0.011, 0.011, 0.52], [s * 0.157, 0.065 + i * 0.022, 0.02], PALHA_ESC, 0.004);
  // a ponta da palha abre atrás, em tufos (um tico levantada: não arrasta no chão)
  for (let i = 0; i < 7; i++) {
    const f = (i - 3) / 3;
    // (os de fora abrem para fora: o giro leva a ponta de trás para o lado de cada um)
    const giro = -f * 0.32;
    const comp = 0.3 - Math.abs(f) * 0.05;
    const z = -0.26 - (comp / 2) * Math.cos(giro);
    const x = f * 0.1 - (comp / 2) * Math.sin(giro);
    P.caixa(`vassoura-tufo${i}`, J, undefined, [0.065, 0.065, comp], [x, 0.083 + Math.abs(f) * 0.009, z], i % 2 ? PALHA_ESC : PALHA, 0.026, {
      rot: [0.12, giro, 0],
    });
  }
  // as amarras roxas da palha (uma atrás do pé, uma na frente)
  for (const z of [-0.235, 0.245]) P.caixa(`vassoura-amarra${z}`, J, undefined, [0.34, h + 0.026, 0.044], [0, base + h / 2, z], ROXO, 0.017);
  // na frente, a palha afina no pescoço (como numa vassoura) e o cabo sai dele
  P.cone('vassoura-pescoco', J, undefined, 0.12, 0.11, 0.052, [0, 0.087, 0.34], PALHA, { rot: [Math.PI / 2, 0, 0] });
  P.cone('vassoura-anel', J, undefined, 0.035, 0.062, 0.062, [0, 0.087, 0.385], ROXO, { rot: [Math.PI / 2, 0, 0] });
  // o cabo de madeira em pé (o guidão): sai do pescoço, dobra para cima e inclina para quem anda
  const pe: V3 = [0, 0.087, 0.435];
  P.cone('vassoura-cabo-pe', J, undefined, 0.07, 0.035, 0.035, [0, 0.087, 0.415], MADEIRA, { rot: [Math.PI / 2, 0, 0] });
  P.bola('vassoura-cotovelo', J, undefined, 0.039, pe, MADEIRA);
  const [, yBar, zBar] = VASSOURA.guidao.D;
  const xm = VASSOURA.guidao.D[0];
  tubo(P, 'vassoura-cabo', pe, [0, yBar, zBar], 0.035, 0.031, MADEIRA);
  // o lacinho laranja no meio do cabo
  const meio: V3 = [0, pe[1] + (yBar - pe[1]) * 0.55, pe[2] + (zBar - pe[2]) * 0.55];
  for (const s of [-1, 1])
    P.bola(`vassoura-laco${s}`, J, undefined, 0.044, [s * 0.044, meio[1], meio[2] + 0.026], LARANJA, [1.2, 0.8, 0.5], { rot: [0, 0, s * 0.35] });
  P.bola('vassoura-laco-no', J, undefined, 0.023, [0, meio[1], meio[2] + 0.04], LARANJA_ESC);
  // a barra do guidão e os pegadores roxos (onde as mãos fecham), de ponta lilás
  P.cone('vassoura-barra', J, undefined, 2 * xm + 0.1, 0.03, 0.03, [0, yBar, zBar], MADEIRA, { rot: [0, 0, Math.PI / 2] });
  P.bola('vassoura-barra-no', J, undefined, 0.039, [0, yBar, zBar], MADEIRA);
  for (const s of [-1, 1]) {
    // (a pega é curta e fina, toda dentro da mãozinha; só a ponta lilás aparece do lado de fora)
    P.cone(`vassoura-pegador${s}`, J, undefined, 0.105, 0.035, 0.035, [s * (xm + 0.015), yBar, zBar], PEGADOR, { rot: [0, 0, Math.PI / 2] });
    P.bola(`vassoura-ponta${s}`, J, undefined, 0.037, [s * (xm + 0.085), yBar, zBar], LILAS, [0.7, 1, 1]);
  }
  // desempenho (como os brinquedos da 036): a vassoura inteira num brilho só, uma malha por cor
  // no vértice
  for (const p of lista) p.brilho = 0.45;
  return lista;
}

/** O impulso do pé de trás (0 a 1): a cada 1,2 s, andando, ele desce um tico e volta. */
export function impulsoVassoura(e: EstadoAndar): number {
  const c = (e.t / VASSOURA.impulso) % 1;
  return (c < 0.32 ? Math.sin((c / 0.32) * Math.PI) : 0) * e.andando;
}

/** Um quadro da vassoura: o tempo e o andar (0 a 1, suavizado) pela velocidade da criança. */
export function avancarVassoura(e: EstadoAndar, dt: number, vel: number): void {
  if (dt <= 0) return;
  e.t += dt;
  e.vel += (vel - e.vel) * Math.min(1, dt * 8);
  e.andando += ((e.vel > 0.4 ? 1 : 0) - e.andando) * Math.min(1, dt * 6);
}

/**
 * A pose na vassoura (muda `alvo` no lugar): o corpo na altura do deque, a perna direita no deque
 * e a esquerda levantada atrás (o impulso andando; parada, descansa mais baixo, ainda no ar), o
 * tronco firme um tico para a frente e os braços para a frente (as mãos fecham no guidão depois,
 * no desenho). Durante um gesto, o gesto manda nos braços.
 */
export function poseNaVassoura(alvo: RotacoesPose, pose: Pose, e: EstadoAndar): void {
  const desce = impulsoVassoura(e);
  alvo.corpoY = VASSOURA.deque;
  alvo.escala = 1;
  const atras = 1.3 - desce * 0.45;
  const pernaE = atras * e.andando + 0.55 * (1 - e.andando);
  alvo.pernaD = [0.02, 0, 0];
  alvo.pernaE = [pernaE, 0, 0];
  alvo.tronco = [0.06 + desce * 0.04, 0, 0];
  alvo.corpo = [0, 0, 0];
  const w = 1 - Math.min(1, Math.max(0, (pose.pesoGesto ?? 0) / 0.3));
  if (w <= 0) return;
  const mistura = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w];
  alvo.bracoD = mistura(alvo.bracoD, [-1.05, 0, 0.1]);
  alvo.bracoE = mistura(alvo.bracoE, [-1.05, 0, -0.1]);
}

/**
 * O desenho da vassoura que o boneco usa: as peças, a pose (com o alto do quadril do modelo) e
 * onde as mãos fecham. No jogo é sempre o de cima; só o esboço das alternativas da parte 3
 * (`?esboco=027alt`, `src/esboco/passeiosAlternativas.ts`) troca, para o dono escolher.
 */
export const DESENHO_VASSOURA: {
  pecas: () => Peca[];
  pose: (alvo: RotacoesPose, pose: Pose, e: EstadoAndar, quadril: number) => void;
  guidao: { E: readonly [number, number, number]; D: readonly [number, number, number]; folga: number };
} = { pecas: pecasDaVassoura, pose: poseNaVassoura, guidao: VASSOURA.guidao };
