/**
 * A torre do Castelinho num toque (spec 027, parte 2, T28; decisão do dono, 28 nov 2026). Puro:
 * o núcleo, a tela e os testes fazem a mesma conta.
 *
 * - **Um passeio só, de uns 8 s:** o toque no pé da escada leva a criança escada acima sozinha
 *   (a subida em caracol por dentro do poço, uns 4 s) e, lá em cima, ela sai pela janela do alto
 *   direto no escorregador em espiral (uns 4 s), que desce pela faixa livre a leste do corpo do
 *   castelinho e acaba no gramado do lote. Ninguém anda dentro do poço da torre.
 * - **Onde ela está** é conta do relógio do núcleo a partir do começo (`desde`), como o trilho da
 *   rampa de skate da Vila: ninguém manda a posição a cada quadro, e os amigos veem igual.
 * - **O caminho é uma linha de pontos** (a escada e a espiral amostradas bem fino), com o tempo de
 *   cada ponto: a mesma linha serve para o desenho da calha, para o trilho e para o teste que
 *   confere a folga contra os blocos do plano.
 */
import type { PlanoBaile } from '../world/noiteFantasias';

/** A subida (s) e a descida (s). */
export const SUBIDA_TORRE = 4;
export const DESCIDA_TORRE = 4;
/** Entre duas crianças na torre, pelo menos isto (s): a segunda espera no pé da escada. */
export const ESPACO_TORRE = 1.5;
/** O raio da escada em caracol por dentro do poço (a criança vai em volta do poste do meio). */
export const RAIO_ESCADA = 0.7;
/** As voltas da escada: começa do lado do vão (oeste) e acaba virada para a janela (sul). */
export const VOLTAS_ESCADA = 1.75;
/** No fim do escorregador os pés ficam nesta altura acima do chão (a calha encosta no gramado). */
export const FIM_CALHA = 0.35;
/** Alcance do toque no pé da escada (blocos, dos pés). */
export const ALCANCE_TORRE = 3;
/** Longe do caminho por mais que isto (blocos), a criança foi para outro lugar e solta o passeio. */
export const LONGE_DA_TORRE = 5;
/** Depois de descer, a queda não machuca por tanto tempo (s): o passeio acaba no gramado. */
export const FOLGA_QUEDA_TORRE = 1.5;

export type FaseTorre = 'sobe' | 'desce';

export interface PontoTorre {
  x: number;
  y: number;
  z: number;
  /** O tempo do ponto, desde o começo do passeio (s). */
  t: number;
  fase: FaseTorre;
}

export interface CaminhoTorre {
  pontos: PontoTorre[];
  /** Quando a subida acaba e o passeio inteiro (s). */
  fimSubida: number;
  duracao: number;
}

export interface LugarTorre {
  x: number;
  y: number;
  z: number;
  /** Para onde ela olha (yaw: frente = seno, cosseno), a direção do caminho. */
  yaw: number;
  fase: FaseTorre;
}

type P3 = [number, number, number];

/** Os pontos de um trecho com o tempo distribuído pelo comprimento (amostrados a cada 0,2 bloco). */
function comTempo(brutos: P3[], t0: number, dura: number, fase: FaseTorre): PontoTorre[] {
  const pts: P3[] = [brutos[0]];
  for (let i = 1; i < brutos.length; i++) {
    const [a, b] = [brutos[i - 1], brutos[i]];
    const k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.2));
    for (let j = 1; j <= k; j++)
      pts.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k, a[2] + ((b[2] - a[2]) * j) / k]);
  }
  const comp = [0];
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    comp.push(comp[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  }
  const total = comp[comp.length - 1] || 1;
  return pts.map(([x, y, z], i) => ({ x, y, z, t: t0 + (comp[i] / total) * dura, fase }));
}

const cache = new WeakMap<PlanoBaile, CaminhoTorre>();

/** O caminho inteiro da torre (a subida e a descida), amostrado bem fino. */
export function caminhoDaTorre(p: PlanoBaile): CaminhoTorre {
  const c = cache.get(p);
  if (c) return c;
  const tr = p.dentro.torre;
  const [cx, cz] = tr.centro;
  const [pex, pey, pez] = tr.pe;
  const [jx, jy, jz] = tr.janela;
  // ---- a subida: do pé, no vão da sala, sobe o degrau do piso do poço, entra, vai em caracol em
  // volta do poste do meio até o alto, vira para a janela e sai por ela
  const sobe: P3[] = [[pex, pey, pez]];
  // (sobe o degrau ainda no vão, antes de entrar: a parede do poço nunca passa pelo corpo)
  const vaoX = Math.floor(cx) - 1.4;
  sobe.push([vaoX, pey, cz + 0.4], [vaoX, tr.piso + 0.05, cz + 0.4]);
  const a0 = Math.PI;
  const a1 = a0 + VOLTAS_ESCADA * Math.PI * 2;
  const n = Math.ceil(VOLTAS_ESCADA * 40);
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const a = a0 + (a1 - a0) * k;
    sobe.push([cx + Math.cos(a) * RAIO_ESCADA, tr.piso + 0.05 + (tr.alto - tr.piso - 0.05) * k, cz + Math.sin(a) * RAIO_ESCADA]);
  }
  sobe.push([jx, jy, cz + RAIO_ESCADA + 0.35], [jx, jy, jz]);
  // ---- a descida: da janela ao começo da espiral (o ponto do norte dela), a espiral em volta do
  // eixo (a primeira volta para o leste, longe do corpo do castelinho) e o fim, reto, no gramado
  const [ex, ez] = tr.eixo;
  const R = tr.raio;
  const chao = pey;
  const desce: P3[] = [[jx, jy, jz]];
  const topo = jy - 0.25;
  const m = Math.ceil(tr.voltas * 48);
  const b1 = tr.voltas * Math.PI * 2;
  for (let i = 0; i <= m; i++) {
    const k = i / m;
    const a = b1 * k;
    desce.push([ex + Math.sin(a) * R, topo + (chao + FIM_CALHA - topo) * k, ez - Math.cos(a) * R]);
  }
  const [sx, sy, sz] = tr.saida;
  const ult = desce[desce.length - 1];
  desce.push([(ult[0] + sx) / 2, chao + FIM_CALHA / 2, (ult[2] + sz) / 2], [sx, sy, sz]);
  const pontos = [...comTempo(sobe, 0, SUBIDA_TORRE, 'sobe'), ...comTempo(desce, SUBIDA_TORRE, DESCIDA_TORRE, 'desce').slice(1)];
  const out = { pontos, fimSubida: SUBIDA_TORRE, duracao: SUBIDA_TORRE + DESCIDA_TORRE };
  cache.set(p, out);
  return out;
}

/** Onde a criança está `f` segundos depois de começar (o fim depois da duração). */
export function lugarNaTorre(c: CaminhoTorre, f: number): LugarTorre {
  const ps = c.pontos;
  const t = Math.max(0, Math.min(c.duracao, f));
  // (busca binária pelo trecho)
  let lo = 0;
  let hi = ps.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (ps[mid].t <= t) lo = mid;
    else hi = mid;
  }
  const a = ps[lo];
  const b = ps[hi];
  const k = b.t > a.t ? (t - a.t) / (b.t - a.t) : 1;
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  return {
    x: a.x + dx * k,
    y: a.y + (b.y - a.y) * k,
    z: a.z + dz * k,
    yaw: Math.atan2(dx, dz),
    fase: t < c.fimSubida ? 'sobe' : 'desce',
  };
}

/**
 * Onde `id` está no passeio da torre agora, pela vista do núcleo (`tr`: id → desde) e o relógio
 * do núcleo, ou null (fora do passeio, ou já acabou). Antes do `desde` (a vez de um amigo), ela
 * espera no pé da escada. A tela de cada um faz a mesma conta, para a criança e para os amigos.
 */
export function lugarNaTorreDe(
  p: PlanoBaile,
  tr: Readonly<Record<string, number>> | undefined,
  id: string,
  agora: number,
): LugarTorre | null {
  const desde = tr?.[id];
  if (desde === undefined) return null;
  const c = caminhoDaTorre(p);
  const f = agora - desde;
  return f >= c.duracao ? null : lugarNaTorre(c, f);
}

/** Pode começar a torre daqui (os pés perto do pé da escada, no chão da sala)? */
export function pertoDoPeDaTorre(p: PlanoBaile, x: number, y: number, z: number): boolean {
  const [px, py, pz] = p.dentro.torre.pe;
  return Math.hypot(x - px, z - pz) <= ALCANCE_TORRE && Math.abs(y - py) <= 1.5;
}

/**
 * As células que o corpo de quem vai na torre atravessa (o tubo da subida e da descida, com a
 * calha embaixo): a proteção as marca como PASSAGEM (ninguém constrói no caminho) e a conversão
 * dos mundos de antes tira o que estava nelas. `[x, y, z]` em blocos (mundo).
 */
export function celulasDoTubo(p: PlanoBaile): readonly [number, number, number][] {
  const c = tubos.get(p);
  if (c) return c;
  const vistos = new Set<string>();
  const out: [number, number, number][] = [];
  for (const q of caixasDoCorpo(p))
    for (let x = Math.floor(q[0]); x <= Math.floor(q[3] - 1e-6); x++)
      for (let y = Math.floor(q[1]); y <= Math.floor(q[4] - 1e-6); y++)
        for (let z = Math.floor(q[2]); z <= Math.floor(q[5] - 1e-6); z++) {
          const k = `${x},${y},${z}`;
          if (vistos.has(k)) continue;
          vistos.add(k);
          out.push([x, y, z]);
        }
  tubos.set(p, out);
  return out;
}
const tubos = new WeakMap<PlanoBaile, [number, number, number][]>();

/** O corpo (meia largura e altura) de quem vai na torre, e a calha embaixo na descida. */
export const CORPO_TORRE = { meia: 0.3, alto: 1.75, calha: 0.3 } as const;

/**
 * As caixas do corpo em cada ponto do caminho ([x0, y0, z0, x1, y1, z1], mundo): na descida,
 * com a calha embaixo dos pés. Os testes conferem que nenhuma toca um bloco do plano.
 */
export function caixasDoCorpo(p: PlanoBaile): [number, number, number, number, number, number][] {
  const { meia, alto, calha } = CORPO_TORRE;
  // (no fim a calha deita no gramado: ela nunca entra no chão)
  const chao = p.dentro.torre.pe[1];
  return caminhoDaTorre(p).pontos.map((q) => {
    const baixo = q.fase === 'desce' ? Math.min(calha, Math.max(0, q.y - chao)) : 0;
    return [q.x - meia, q.y + 0.05 - baixo, q.z - meia, q.x + meia, q.y + alto, q.z + meia];
  });
}
