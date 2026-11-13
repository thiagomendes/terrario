/**
 * Esboço da câmera em lugar apertado (022, só com `?esboco=camera`): contas puras que a câmera,
 * a mira e o desenho dividem, para a criança acertar o que vê.
 *
 * - **Recorte:** entre a câmera e o boneco, um cone com a ponta na câmera e a boca em volta do
 *   ponto que ela olha some do desenho (paredes, teto, folhas, fantasmas da obra). Na tela é
 *   um círculo em volta do boneco e da mira, com a beirada pontilhada. O chão debaixo dos pés
 *   nunca some. O sombreador (`src/render/recorte.ts`) faz a mesma conta por pixel.
 * - **Mira pelo recorte:** o raio do dedo passa pelo que sumiu e pega a primeira face que
 *   aparece de verdade (bloco entrando do ar, fora do recorte).
 * - **Atravessar paredes finas:** a câmera pode ficar do outro lado de até ~2,5 blocos de
 *   parede, numa célula livre, em vez de colar no boneco; o recorte abre a vista.
 * - **Fechamento:** quanto o lugar é fechado (teto em cima, paredes em volta), para a câmera
 *   subir um pouco e olhar para baixo.
 */
import type { BloqueiaCamera, Vec3 } from './camera';

/** Boca do cone na altura do ponto olhado (blocos de raio). */
export const RAIO_RECORTE = 1.6;
/** Raio mínimo perto da câmera (ela nunca fica dentro de um bloco desenhado). */
export const RAIO_RECORTE_MINIMO = 0.3;
/** O recorte acaba esta distância antes do ponto olhado (o que encosta no boneco fica). */
export const MARGEM_RECORTE = 0.6;
/** Largura da beirada pontilhada (blocos). */
export const BORDA_RECORTE = 0.25;
/** Perto da câmera (blocos), a face vista de costas não é desenhada (câmera numa parede). */
export const COSTAS_PERTO = 1.6;

export interface Recorte {
  camera: Vec3;
  foco: Vec3;
  /** Altura dos pés: o chão (face de cima) abaixo disto nunca some. */
  piso: number;
  /** 0 desligado, 1 inteiro (abre e fecha suave). */
  forca: number;
  /**
   * O corpo do boneco (dos pés à cabeça): o que fica na frente dele, visto da câmera, também
   * some (a criança sempre se vê, mesmo com a parede colada nela).
   */
  corpo?: { pes: Vec3; cabeca: Vec3 };
}

/** Raio do corpo para o recorte da silhueta e a folga antes dele (blocos). */
export const RAIO_CORPO = 0.42;
export const FOLGA_CORPO = 0.35;

/** Quanto o ponto tapa o corpo do boneco visto da câmera (0..1, pontilhado na beirada). */
export function quantoTapaCorpo(p: Vec3, r: Recorte): number {
  const c = r.corpo;
  if (!c) return 0;
  const C = r.camera;
  let vx = p.x - C.x;
  let vy = p.y - C.y;
  let vz = p.z - C.z;
  const dp = Math.hypot(vx, vy, vz);
  if (!(dp > 1e-6)) return 0;
  vx /= dp;
  vy /= dp;
  vz /= dp;
  // o ponto do segmento do corpo mais perto do raio câmera → ponto
  const ex = c.cabeca.x - c.pes.x;
  const ey = c.cabeca.y - c.pes.y;
  const ez = c.cabeca.z - c.pes.z;
  const wx = C.x - c.pes.x;
  const wy = C.y - c.pes.y;
  const wz = C.z - c.pes.z;
  const b = vx * ex + vy * ey + vz * ez;
  const cc = ex * ex + ey * ey + ez * ez;
  const d = vx * wx + vy * wy + vz * wz;
  const e = ex * wx + ey * wy + ez * wz;
  const den = cc - b * b;
  let u = den > 1e-9 ? (e - b * d) / den : 0;
  u = Math.min(1, Math.max(0, u));
  const qx = c.pes.x + ex * u;
  const qy = c.pes.y + ey * u;
  const qz = c.pes.z + ez * u;
  const s = (qx - C.x) * vx + (qy - C.y) * vy + (qz - C.z) * vz;
  if (!(dp < s - FOLGA_CORPO)) return 0;
  const dist = Math.hypot(C.x + vx * s - qx, C.y + vy * s - qy, C.z + vz * s - qz);
  return Math.min(1, Math.max(0, (RAIO_CORPO * r.forca - dist) / BORDA_RECORTE + 0.5));
}

/**
 * Quanto do ponto some (0 fica, 1 some inteiro; no meio, pontilhado). `normalY` é a normal da
 * face (1 = face de cima).
 */
export function quantoCorta(p: Vec3, r: Recorte, normalY = 0): number {
  if (!(r.forca > 0)) return 0;
  const ax = r.foco.x - r.camera.x;
  const ay = r.foco.y - r.camera.y;
  const az = r.foco.z - r.camera.z;
  const L = Math.hypot(ax, ay, az);
  // o chão debaixo dos pés, visto de cima, fica
  if (normalY > 0.5 && p.y < r.piso && r.camera.y > p.y) return 0;
  // a silhueta vale com a câmera colada (como no sombreador); o cone, só com espaço
  const corpo = quantoTapaCorpo(p, r);
  if (!(L > MARGEM_RECORTE)) return corpo;
  const ux = ax / L;
  const uy = ay / L;
  const uz = az / L;
  const dx = p.x - r.camera.x;
  const dy = p.y - r.camera.y;
  const dz = p.z - r.camera.z;
  const t = dx * ux + dy * uy + dz * uz;
  const fim = L - MARGEM_RECORTE;
  if (t <= 0 || t >= fim) return corpo;
  const rx = dx - ux * t;
  const ry = dy - uy * t;
  const rz = dz - uz * t;
  const dist = Math.hypot(rx, ry, rz);
  const raio = Math.max(RAIO_RECORTE_MINIMO, (RAIO_RECORTE * t) / L) * r.forca;
  const lado = Math.min(1, Math.max(0, (raio - dist) / BORDA_RECORTE + 0.5));
  const fundo = Math.min(1, Math.max(0, (fim - t) / 0.25));
  return Math.max(corpo, lado * fundo);
}

export const cortado = (p: Vec3, r: Recorte | null, normalY = 0): boolean =>
  !!r && quantoCorta(p, r, normalY) >= 0.5;

export interface AlvoRecorte {
  x: number;
  y: number;
  z: number;
  /** Distância da origem do raio até a face. */
  distancia: number;
  normal: Vec3;
}

/**
 * O raio do dedo com o recorte: anda célula a célula e pega a primeira que existe, entrando
 * do ar (não há face entre dois blocos) e com o ponto de entrada fora do recorte. O alcance
 * conta dos olhos, como em `mirarDaCamera`.
 */
export function mirarComRecorte(
  origem: Vec3,
  direcao: Vec3,
  olhos: Vec3,
  alcance: number,
  existe: (x: number, y: number, z: number) => boolean,
  recorte: Recorte | null,
): AlvoRecorte | null {
  const n = Math.hypot(direcao.x, direcao.y, direcao.z);
  if (!(n > 0)) return null;
  const d = [direcao.x / n, direcao.y / n, direcao.z / n];
  const o = [origem.x, origem.y, origem.z];
  const celula = o.map((v) => Math.floor(v));
  const passo = d.map((v) => (v > 0 ? 1 : v < 0 ? -1 : 0));
  const delta = d.map((v) => (v === 0 ? Infinity : Math.abs(1 / v)));
  const proximo = d.map((v, i) => {
    if (v === 0) return Infinity;
    const borda = v > 0 ? celula[i] + 1 - o[i] : o[i] - celula[i];
    return borda * delta[i];
  });
  const folga = Math.hypot(o[0] - olhos.x, o[1] - olhos.y, o[2] - olhos.z);
  const limite = folga + alcance;
  let anteriorExiste = existe(celula[0], celula[1], celula[2]);
  for (;;) {
    let eixo = 0;
    if (proximo[1] < proximo[eixo]) eixo = 1;
    if (proximo[2] < proximo[eixo]) eixo = 2;
    const t = proximo[eixo];
    if (!(t <= limite)) return null;
    celula[eixo] += passo[eixo];
    proximo[eixo] += delta[eixo];
    const agora = existe(celula[0], celula[1], celula[2]);
    if (agora && !anteriorExiste) {
      const p = { x: o[0] + d[0] * t, y: o[1] + d[1] * t, z: o[2] + d[2] * t };
      const normal = { x: 0, y: 0, z: 0 };
      normal[(['x', 'y', 'z'] as const)[eixo]] = -passo[eixo];
      if (!cortado(p, recorte, normal.y)) {
        if (Math.hypot(p.x - olhos.x, p.y - olhos.y, p.z - olhos.z) > alcance) return null;
        return { x: celula[0], y: celula[1], z: celula[2], distancia: t, normal };
      }
    }
    anteriorExiste = agora;
  }
}

/** Quanto o lugar é fechado (0 céu aberto, 1 casinha com teto), pelos olhos. */
export function fechamento(olhos: Vec3, bloqueia: BloqueiaCamera): number {
  const x = Math.floor(olhos.x);
  const y = Math.floor(olhos.y);
  const z = Math.floor(olhos.z);
  let teto = false;
  for (let dy = 1; dy <= 4 && !teto; dy++) teto = bloqueia(x, y + dy, z);
  let paredes = 0;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const sx = Math.sin(a);
    const sz = Math.cos(a);
    let bateu = false;
    for (let r = 0.6; r <= 2.6 && !bateu; r += 0.5) {
      const cx = Math.floor(olhos.x + sx * r);
      const cz = Math.floor(olhos.z + sz * r);
      bateu = bloqueia(cx, y, cz) || bloqueia(cx, y - 1, cz);
    }
    if (bateu) paredes++;
  }
  const f = paredes / 8;
  const k = (a: number, b: number) => Math.min(1, Math.max(0, (f - a) / (b - a)));
  return teto ? Math.max(0.3, k(0.25, 0.75)) : 0.5 * k(0.5, 0.9);
}

/** A câmera atravessa no máximo isto de parede (blocos ao longo do raio). */
export const PAREDE_MAXIMA = 2.6;
/** Folhas valem só isto de parede (a copa inteira se atravessa; o recorte abre a vista). */
export const PESO_FOLHAS = 0.25;

/**
 * Até onde a câmera pode recuar atravessando paredes finas: a maior distância (até a pedida)
 * com a câmera numa célula livre depois de ter passado por bloco, sem passar de PAREDE_MAXIMA
 * de bloco no caminho (folhas pesam PESO_FOLHAS). 0 se não houver (fica a distância de sempre).
 */
export function distanciaAtravessando(
  pivo: Vec3,
  frente: Vec3,
  desejada: number,
  livre: (p: Vec3) => boolean,
  bloqueia: BloqueiaCamera,
  folhas?: BloqueiaCamera,
): number {
  let parede = 0;
  let melhor = 0;
  for (let d = 0.3; d <= desejada + 1e-9; d += 0.1) {
    const p = { x: pivo.x - frente.x * d, y: pivo.y - frente.y * d, z: pivo.z - frente.z * d };
    const cx = Math.floor(p.x);
    const cy = Math.floor(p.y);
    const cz = Math.floor(p.z);
    if (bloqueia(cx, cy, cz)) {
      const folha = !!folhas && folhas(cx, cy, cz);
      parede += folha ? 0.1 * PESO_FOLHAS : 0.1;
      if (parede > PAREDE_MAXIMA) break;
      // dentro da copa a câmera pode ficar (vê por entre as folhas, o recorte abre a vista)
      if (folha && livre(p)) melhor = d;
      continue;
    }
    if (parede > 0 && livre(p)) melhor = d;
  }
  return melhor;
}
