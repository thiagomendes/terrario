/**
 * Esboço da spec 030 "Guia da missão" (só com `?esboco=guia`). O `main.ts` importa este
 * arquivo sob demanda: vira um pedaço à parte que o jogo nunca baixa.
 *
 * O problema (dono, testando a 023 ao vivo): o cartão da missão mostra só um desenho, e nem
 * ele nem as crianças entenderam o que fazer nem para onde ir. O esboço, por cima do jogo de
 * verdade (motor, mundo, núcleo, cartão e quadro de verdade):
 *
 * 1. **Trilha de pegadinhas** (verde-água, no chão, diferente das estrelinhas douradas do amigo)
 *    até o alvo da missão, pelo mesmo caminho a pé da 021 (contorna prédio, morro e água). Acende
 *    quando a criança aceita a missão no quadro ou toca no cartão; as de trás somem enquanto ela
 *    anda; some quando ela chega. Uma onda de passinhos corre para a frente (o sentido).
 * 2. **Placa do alvo**: o mesmo desenho do cartão, flutuando em cima do lugar, sempre à vista
 *    (por cima dos prédios); fora da tela, ela fica presa na borda, do lado do alvo.
 * 3. **Ao chegar**: no passeio (c3), o carimbo de "feito" pula na porta e voa para a bolinha
 *    certa do cartão, e a trilha pula para o próximo lugar; na obra (c6), a mãozinha mostra o
 *    toque no bloco azul (repete com calma se a criança ficar parada ~8 s, nunca trava nada).
 *
 * O que é de mentirinha: os lugares vistos são conferidos aqui também (a vista do núcleo só
 * manda quantos), e o caminho é procurado no aparelho (como na 021).
 */
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import '@babylonjs/core/Meshes/thinInstanceMesh';
import type { Scene } from '@babylonjs/core/scene';
import { missaoPorId, type Missao, type VistaAlmaMundo } from '../jogo/alma';
import {
  buscarCaminho,
  dePe,
  maisPertoDoCaminho,
  type Caminho,
  type LeitorCaminho,
  type V3,
} from '../jogo/caminho';
import { Bloco } from '../world/blocks';
import type { LoteCidade, PlanoCidade } from '../world/cidade';
import { caminhoNaCidade, frenteDaLoja, type LugarCidade } from '../world/ruasCidade';
import { centroDaObra, loteDoCanteiro, noLoteObra } from '../world/obras';
import { arte } from '../ui/alma/arte';
import { desenhoDaObra } from '../ui/alma/figuras';
import { tocarSomInterface } from '../audio/somInterface';
import { marcarQuadroVisto } from '../ui/alma';
import { EXTRAS_RODA } from '../ui/menuRoda';
import { CONVITE_SVG, criarUx, type Ux } from './guiaUx';
import { fantasmaNoRaio } from '../jogo/miraObra';

// ------------------------------------------------------------------ cores (nada de arco-íris)
/** Verde-água das pegadinhas: longe do dourado das estrelinhas do amigo (021). */
const MENTA = '#5fe3c4';
const MENTA_ESCURA = '#1fa889';
const MENTA_BRILHO = '#2fc9a6';
const CREME = '#fffaf0';
const CONTORNO = '#5a3a22';

/** Velocidade de andar do boneco (blocos/s, `player/fisica.ts`). */
const VEL_ANDAR = 4.3;
/** Distância entre duas pegadas e o afastamento do meio (pé esquerdo e direito). */
const PASSO_PEGADA = 0.72;
const LADO_PEGADA = 0.17;
const MAX_PEGADAS = 420;
/** Fatia de tempo da busca por quadro (ms), como na 021. */
const FATIA_BUSCA = 4;
/** Parada sem pôr bloco na obra: a mãozinha mostra de novo (s). */
const ESPERA_MAO = 8;

// ------------------------------------------------------------------ o que é guiado
export interface AlvoGuia {
  /** O que é (o uso do lote ou 'canteiro:4'). */
  chave: string;
  /** Aonde a trilha vai (pés). */
  x: number;
  y: number;
  z: number;
  /** O desenho da placa (o mesmo do cartão). */
  figura: string;
  tipo: 'lugar' | 'obra';
  /** O lugar a pé (a frente na calçada e os passos até lá). */
  lugar: LugarCidade;
  /** Já chegou? (a mesma conta do núcleo para o lugar: dentro do lote) */
  chegou(x: number, z: number): boolean;
}

const dentroDoLote = (l: LoteCidade, x: number, z: number) =>
  x >= l.x0 && x < l.x0 + l.largura && z >= l.z0 && z < l.z0 + l.profundidade;

/** A entrada do canteiro como lugar da cidade (a frente na calçada, um passo para dentro). */
function lugarDoCanteiro(p: PlanoCidade, l: LoteCidade): LugarCidade {
  const meio = (f: number): [number, number] => {
    const [ax, az] = noLoteObra(l, 3, f);
    const [bx, bz] = noLoteObra(l, 4, f);
    return [(ax + bx) / 2 + 0.5, (az + bz) / 2 + 0.5];
  };
  const fora = meio(-1);
  const dentro = meio(1);
  return { frente: fora, passos: [[dentro[0], p.h + 1, dentro[1]]] };
}

/**
 * O resolvedor de alvo (só os tipos do esboço: obra e lugares; o resto fica para a spec).
 * O alvo é um lugar da cidade a pé (a frente na calçada e os passos até a porta), o mesmo
 * que os moradores usam: a trilha vai pelas calçadas e atravessa na faixa.
 * Lugares: o mais perto ainda não visto. Obra: a entrada do tapume, por dentro.
 */
export function alvoDaMissao(
  m: Missao,
  p: PlanoCidade,
  vistos: ReadonlySet<string>,
  de: { x: number; z: number },
): AlvoGuia | null {
  const fim = (lugar: LugarCidade): [number, number, number] => {
    const u = lugar.passos[lugar.passos.length - 1];
    return u ? [u[0], u[1], u[2]] : [lugar.frente[0], p.h + 1, lugar.frente[1]];
  };
  if (m.conta.tipo === 'lugares') {
    let melhor: AlvoGuia | null = null;
    let dMelhor = Infinity;
    for (const uso of m.conta.usos) {
      if (vistos.has(uso)) continue;
      const l = p.lotes.find((q) => q.uso === uso);
      const lugar = l ? frenteDaLoja(p, l) : null;
      if (!l || !lugar) continue;
      const [x, y, z] = fim(lugar);
      // pelo caminho a pé (as calçadas), não em linha reta
      const rota = caminhoNaCidade(p, null, [de.x, de.z], lugar);
      let d = Math.hypot(rota[0]?.[0] - de.x, rota[0]?.[2] - de.z) || 0;
      for (let k = 1; k < rota.length; k++)
        d += Math.hypot(rota[k][0] - rota[k - 1][0], rota[k][2] - rota[k - 1][2]);
      if (d < dMelhor) {
        dMelhor = d;
        melhor = {
          chave: uso,
          x,
          y,
          z,
          figura: uso,
          tipo: 'lugar',
          lugar,
          chegou: (a, b) => dentroDoLote(l, a, b),
        };
      }
    }
    return melhor;
  }
  if (m.conta.tipo === 'obra') {
    const n = m.conta.canteiro;
    const l = loteDoCanteiro(p, n);
    if (!l) return null;
    const lugar = lugarDoCanteiro(p, l);
    const [x, y, z] = fim(lugar);
    return {
      chave: `canteiro:${n}`,
      x,
      y,
      z,
      figura: `obra:${n}`,
      tipo: 'obra',
      lugar,
      chegou: (a, b) => dentroDoLote(l, a, b),
    };
  }
  return null;
}

// ------------------------------------------------------------------ desenho das pegadas
/** Uma pegadinha (pé direito) deitada no chão, a ponta em +z: calcanhar, sola e 5 dedinhos. */
function dadosPegada(): VertexData {
  const pos: number[] = [];
  const ind: number[] = [];
  const nor: number[] = [];
  // [x, z, raio x, raio z]
  const discos: [number, number, number, number][] = [
    [0.0, -0.17, 0.085, 0.1],
    [0.012, 0.03, 0.105, 0.14],
    [-0.07, 0.215, 0.042, 0.048],
    [-0.005, 0.24, 0.032, 0.036],
    [0.048, 0.228, 0.028, 0.032],
    [0.088, 0.2, 0.024, 0.027],
    [0.116, 0.162, 0.02, 0.022],
  ];
  const SEG = 14;
  for (const [cx, cz, rx, rz] of discos) {
    const b = pos.length / 3;
    pos.push(cx, 0, cz);
    nor.push(0, 1, 0);
    for (let i = 0; i < SEG; i++) {
      const a = (i / SEG) * Math.PI * 2;
      pos.push(cx + Math.cos(a) * rx, 0, cz + Math.sin(a) * rz);
      nor.push(0, 1, 0);
    }
    for (let i = 0; i < SEG; i++) ind.push(b, b + 1 + ((i + 1) % SEG), b + 1 + i);
  }
  const vd = new VertexData();
  vd.positions = pos;
  vd.indices = ind;
  vd.normals = nor;
  return vd;
}

function criarPegadas(scene: Scene, discreta = false) {
  /** Duas malhas: a pegada verde-água e a borda escura embaixo (lê em calçada clara e grama). */
  const criar = (nome: string, cor: string, brilho: string, zOffset: number, alfa: number) => {
    const mat = new StandardMaterial(nome, scene);
    // rodada 3: o vaga-lume guia; as pegadas ficam mais quietas (menores e mais claras)
    if (discreta) mat.alpha = alfa;
    mat.diffuseColor = Color3.FromHexString(cor);
    mat.emissiveColor = Color3.FromHexString(brilho);
    mat.specularColor = Color3.Black();
    mat.backFaceCulling = false;
    mat.zOffset = zOffset;
    const pe = new Mesh(nome, scene);
    dadosPegada().applyToMesh(pe);
    pe.material = mat;
    pe.isPickable = false;
    pe.alwaysSelectAsActiveMesh = true;
    pe.doNotSyncBoundingInfo = true;
    const buf = new Float32Array(MAX_PEGADAS * 16);
    pe.thinInstanceSetBuffer('matrix', buf, 16, false);
    pe.thinInstanceCount = 0;
    pe.setEnabled(false);
    return { pe, buf };
  };
  const cima = criar('guia-pegadas', MENTA, MENTA_BRILHO, -3, 0.62);
  const borda = criar('guia-pegadas-borda', '#0b6f5c', '#06493c', -2, 0.38);
  const m = new Matrix();
  const q = new Quaternion();
  const s = new Vector3();
  const p = new Vector3();
  const TAM = discreta ? 1.4 : 1.85;
  return {
    /** pts: [x, y, z, yaw, lado]. */
    desenhar(
      pts: readonly number[][],
      escala: (i: number) => number,
      ergue: (i: number) => number,
    ) {
      const n = Math.min(MAX_PEGADAS, pts.length);
      let k = 0;
      for (let i = 0; i < n; i++) {
        const e = escala(i);
        if (e <= 0.01) continue;
        const [x, y, z, yaw, lado] = pts[i];
        Quaternion.RotationYawPitchRollToRef(yaw, 0, 0, q);
        const h = y + 0.035 + ergue(i);
        s.set(e * TAM * lado, 1, e * TAM);
        p.set(x, h + 0.004, z);
        Matrix.ComposeToRef(s, q, p, m);
        m.copyToArray(cima.buf, k * 16);
        s.set(e * TAM * 1.28 * lado, 1, e * TAM * 1.2);
        p.set(x, h, z);
        Matrix.ComposeToRef(s, q, p, m);
        m.copyToArray(borda.buf, k * 16);
        k++;
      }
      for (const c of [cima, borda]) {
        c.pe.thinInstanceCount = k;
        c.pe.thinInstanceBufferUpdated('matrix');
        c.pe.setEnabled(k > 0);
      }
    },
    tirar() {
      for (const c of [cima, borda]) {
        c.pe.thinInstanceCount = 0;
        c.pe.setEnabled(false);
      }
    },
    get n() {
      return cima.pe.isEnabled() ? cima.pe.thinInstanceCount : 0;
    },
  };
}

/** O desenho (nome da arte ou 'obra:n') como imagem. */
function imagemDaFigura(nome: string): Promise<HTMLImageElement> {
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => ok(img);
    if (nome === '__convite') {
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(CONVITE_SVG)}`;
    } else if (nome.startsWith('obra:')) {
      // o mesmo desenho do cartão (já pronto, com as texturas carregadas)
      const pronto = document.querySelector<HTMLImageElement | HTMLCanvasElement>(
        '[data-alma-missao] .tarefa .principal img, [data-alma-missao] .tarefa .principal canvas',
      );
      let url = '';
      try {
        url = pronto instanceof HTMLCanvasElement ? pronto.toDataURL() : (pronto?.src ?? '');
      } catch {
        url = '';
      }
      img.src = url || desenhoDaObra(Number(nome.slice(5)));
    } else {
      let s = arte(nome);
      if (!s.includes('xmlns')) s = s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;
    }
  });
}

/** A placa do alvo (o desenho do cartão num balão) e o anel no chão. */
function criarFarol(scene: Scene) {
  const tex = new DynamicTexture('guia-placa', { width: 256, height: 320 }, scene, true);
  tex.hasAlpha = true;
  const mat = new StandardMaterial('guia-placa', scene);
  mat.diffuseTexture = tex;
  mat.emissiveTexture = tex;
  mat.useAlphaFromDiffuseTexture = true;
  mat.disableLighting = true;
  mat.backFaceCulling = false;
  // a névoa da distância apagava a placa: ela é a bússola, tem que ser viva de longe
  mat.fogEnabled = false;
  const placa = MeshBuilder.CreatePlane('guia-placa', { width: 1, height: 1.25 }, scene);
  placa.material = mat;
  placa.billboardMode = Mesh.BILLBOARDMODE_ALL;
  placa.isPickable = false;
  // por cima de tudo: a placa é a bússola, vista atrás dos prédios também
  placa.renderingGroupId = 1;
  placa.setEnabled(false);

  const matAnel = new StandardMaterial('guia-anel', scene);
  matAnel.diffuseColor = Color3.FromHexString(MENTA);
  matAnel.emissiveColor = Color3.FromHexString(MENTA_BRILHO);
  matAnel.specularColor = Color3.Black();
  const anel = MeshBuilder.CreateTorus(
    'guia-anel',
    { diameter: 1.7, thickness: 0.13, tessellation: 40 },
    scene,
  );
  anel.material = matAnel;
  anel.isPickable = false;
  anel.setEnabled(false);

  let figura = '';
  async function pintar(nome: string) {
    figura = nome;
    const img = await imagemDaFigura(nome);
    if (figura !== nome) return;
    const c = tex.getContext() as CanvasRenderingContext2D;
    c.clearRect(0, 0, 256, 320);
    // o rabinho para baixo ("é aqui")
    c.beginPath();
    c.moveTo(98, 226);
    c.lineTo(128, 300);
    c.lineTo(158, 226);
    c.closePath();
    c.fillStyle = MENTA_ESCURA;
    c.fill();
    c.beginPath();
    c.arc(128, 128, 118, 0, Math.PI * 2);
    c.fillStyle = MENTA_ESCURA;
    c.fill();
    c.beginPath();
    c.arc(128, 128, 104, 0, Math.PI * 2);
    c.fillStyle = CREME;
    c.fill();
    const lado = 150;
    const r = Math.min(lado / (img.width || 1), lado / (img.height || 1));
    const w = (img.width || 1) * r;
    const h = (img.height || 1) * r;
    try {
      c.drawImage(img, 128 - w / 2, 128 - h / 2, w, h);
    } catch {
      // imagem estragada: a placa fica só com o balão
    }
    tex.update();
  }
  return {
    pintar,
    mostrar(
      x: number,
      y: number,
      z: number,
      agora: number,
      cam: Vector3,
      nasceu: number,
      apagar: number,
    ) {
      const d = Math.hypot(cam.x - x, cam.y - y, cam.z - z);
      // nunca pequena demais de longe, nem enorme de perto
      const base = Math.min(16, Math.max(1.8, d * 0.2));
      const nasce = Math.min(1, (agora - nasceu) / 0.5);
      const pop = nasce < 1 ? 1 + Math.sin(nasce * Math.PI) * 0.25 : 1;
      const s = base * pop * (1 - apagar);
      placa.setEnabled(s > 0.02);
      placa.scaling.set(s, s, s);
      placa.position.set(x, y + 2.6 + s * 0.6 + Math.sin(agora * 2.4) * 0.18, z);
      anel.setEnabled(true);
      const k = (agora * 0.8) % 1;
      const ra = 1 + k * 0.6;
      anel.scaling.set(ra, 1, ra);
      anel.position.set(x, y + 0.06, z);
      matAnel.alpha = (1 - k) * (1 - apagar);
    },
    tirar() {
      placa.setEnabled(false);
      anel.setEnabled(false);
    },
  };
}

// ------------------------------------------------------------------ DOM: mãozinha, carimbo, borda
const MAO_SVG = `<svg viewBox="0 0 80 96" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <g stroke="${CONTORNO}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">
    <path d="M30 8 Q30 2 36 2 Q42 2 42 8 L42 44 L46 42 Q52 38 56 42 L58 44 Q64 40 68 45 L70 48 Q76 46 78 52 L78 70 Q78 92 54 94 L44 94 Q26 92 20 76 L10 60 Q6 52 12 50 Q18 48 22 54 L30 64 Z" fill="#ffd9b5"/>
    <path d="M46 44 L46 58 M58 46 L58 60 M70 50 L70 62" fill="none" stroke-width="2.6"/>
    <path d="M33 10 Q36 7 39 10" fill="none" stroke="#fff3e2" stroke-width="2.4"/>
  </g>
</svg>`;
const CERTO_SVG = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <circle cx="32" cy="34" r="27" fill="#3a9a3a"/>
  <circle cx="32" cy="31" r="27" fill="#6fd35a" stroke="${CONTORNO}" stroke-width="3"/>
  <path d="M18 32 L28 42 L46 22" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const CSS = `
.guia-camada { position: fixed; inset: 0; pointer-events: none; z-index: 8; overflow: hidden; }
.guia-mao { position: absolute; left: 0; top: 0; width: 74px; height: 89px; margin: -4px 0 0 -26px; opacity: 0; will-change: transform, opacity;
  filter: drop-shadow(0 4px 0 rgba(90, 58, 34, 0.25)) drop-shadow(0 6px 10px rgba(20, 14, 6, 0.3)); }
.guia-mao svg { width: 100%; height: 100%; display: block; transform-origin: 36px 6px; }
.guia-mao.mostra { animation: guia-mao-vem 2.6s ease-in-out infinite; }
.guia-mao.mostra svg { animation: guia-mao-toca 2.6s ease-in-out infinite; }
@keyframes guia-mao-vem { 0% { opacity: 0; transform: translate(var(--x), var(--y)) translate(70px, 90px); }
  18% { opacity: 1; } 38% { transform: translate(var(--x), var(--y)); } 70% { opacity: 1; transform: translate(var(--x), var(--y)); }
  100% { opacity: 0; transform: translate(var(--x), var(--y)) translate(40px, 60px); } }
@keyframes guia-mao-toca { 0%, 40% { transform: scale(1); } 47% { transform: scale(0.84) translateY(4px); } 56%, 100% { transform: scale(1); } }
.guia-onda { position: absolute; left: 0; top: 0; width: 60px; height: 60px; margin: -30px 0 0 -30px; border-radius: 50%;
  border: 5px solid ${MENTA}; box-shadow: 0 0 12px ${MENTA}; opacity: 0; }
.guia-onda.mostra { animation: guia-onda 2.6s ease-out infinite; }
@keyframes guia-onda { 0%, 45% { opacity: 0; transform: translate(var(--x), var(--y)) scale(0.3); }
  48% { opacity: 1; } 75%, 100% { opacity: 0; transform: translate(var(--x), var(--y)) scale(1.6); } }
.guia-certo { position: absolute; left: 0; top: 0; width: 104px; height: 104px; margin: -52px 0 0 -52px; will-change: transform, opacity;
  transition: transform 0.75s cubic-bezier(.5,-0.3,.6,1), opacity 0.75s; filter: drop-shadow(0 6px 10px rgba(20, 40, 10, 0.35)); }
.guia-certo svg { width: 100%; height: 100%; display: block; animation: guia-carimbo 0.55s cubic-bezier(.3,1.6,.5,1) both; }
@keyframes guia-carimbo { from { transform: scale(0) rotate(-25deg); } }
.guia-faisca { position: absolute; width: 14px; height: 14px; margin: -7px; border-radius: 50%; background: #fff6c8; box-shadow: 0 0 8px #ffe08a;
  animation: guia-faisca 0.7s ease-out forwards; }
@keyframes guia-faisca { to { transform: translate(var(--dx), var(--dy)) scale(0.2); opacity: 0; } }
.guia-borda { position: absolute; left: 0; top: 0; width: 58px; height: 58px; margin: -29px 0 0 -29px; border-radius: 50%; background: ${CREME};
  box-shadow: 0 0 0 5px ${MENTA_ESCURA}, 0 6px 12px rgba(20, 30, 25, 0.35); display: none; place-items: center; }
.guia-borda.mostra { display: grid; animation: guia-pulsa 1.2s ease-in-out infinite; }
.guia-borda img { width: 40px; height: 40px; object-fit: contain; }
.guia-borda .ponta { position: absolute; left: 50%; top: 50%; width: 0; height: 0; }
.guia-borda .ponta::before { content: ''; position: absolute; left: 34px; top: -11px; border-top: 11px solid transparent; border-bottom: 11px solid transparent;
  border-left: 15px solid ${MENTA_ESCURA}; }
@keyframes guia-pulsa { 50% { scale: 1.1; } }
/* o cartão: o brilho verde-água enquanto a trilha está acesa (tocar no cartão = trilha) */
body.guia-acesa .alma-missao { box-shadow: 0 0 0 4px ${MENTA}, 0 0 16px ${MENTA}, 0 3px 0 rgba(150, 110, 60, 0.35); }
.alma-bolinhas .b { position: relative; }
.alma-bolinhas .b.guia-ok::after { content: ''; position: absolute; right: -6px; bottom: -6px; width: 14px; height: 14px;
  background: url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(CERTO_SVG)}") center / contain no-repeat; }
.alma-bolinhas .b.guia-proximo { box-shadow: 0 0 0 2.5px ${MENTA_ESCURA}; animation: guia-pulsa 1s ease-in-out infinite; }
`;

// ------------------------------------------------------------------ a API dos testes
export interface EsbocoGuia {
  /** A missão guiada agora (null: nenhuma). */
  missao(): string | null;
  /** Acende a trilha da missão (o mesmo do toque no cartão). */
  acender(id?: string): boolean;
  apagar(): void;
  alvo(): { chave: string; x: number; y: number; z: number } | null;
  /** O alvo de uma missão (sem acender), só o lugar `chave` se pedido. */
  alvoDe(id: string, chave?: string): { chave: string; x: number; y: number; z: number } | null;
  /** Pontos do caminho de agora. */
  caminho(): V3[];
  pegadas(): number;
  procurando(): boolean;
  vistos(): string[];
  /** Andar pela trilha de verdade (controle de verdade, sem teleporte), até chegar. */
  andar(op?: {
    velocidade?: number;
    parar?: number;
    teto?: number;
  }): Promise<{ s: number; chegou: boolean }>;
  /** A mãozinha está à vista? */
  mao(): { x: number; y: number } | null;
  /** O fantasma que a mãozinha mostra (para o teste tocar nele). */
  fantasmaDaMao(): { x: number; y: number; z: number } | null;
  /** Virar a câmera para as primeiras pegadas ao acender (padrão: sim). */
  virar: boolean;
  /** Simulação de tempo até o alvo (sem desenho): com trilha, só com a placa, sem nada. */
  simular(op: {
    de: V3;
    ate: V3;
    dentro?: string;
    voltas?: number;
    teto?: number;
    vel?: number;
    missao?: string;
    chave?: string;
  }): {
    trilha: number | null;
    placa: number | null;
    nada: (number | null)[];
  };
}

declare global {
  interface Window {
    __guia?: EsbocoGuia;
  }
}

type AlmaUiJanela = { vista(): VistaAlmaMundo | null };

/** O quadro de missões na roda do menu (decisão 1: ele não abre mais pelo cartão). */
const QUADRO_SVG = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <rect x="3" y="5" width="26" height="22" rx="3" fill="#e6b877" stroke="#5a3a22" stroke-width="2"/>
  <rect x="6" y="8" width="20" height="16" rx="1.5" fill="#f3d9a4"/>
  <rect x="7.5" y="10" width="7.5" height="9" rx="1.2" fill="#fffaf0" stroke="#5a3a22" stroke-width="1.3" transform="rotate(-6 11 14)"/>
  <rect x="17" y="10.5" width="7.5" height="9" rx="1.2" fill="#fffaf0" stroke="#5a3a22" stroke-width="1.3" transform="rotate(5 21 15)"/>
  <path d="M11.2 12.4 l0.9 1.9 2 .2 -1.5 1.3 .5 2 -1.9-1.1 -1.8 1.1 .4-2 -1.5-1.3 2-.2 z" fill="#ffc93d"/>
  <path d="M18.6 16 l2.4-2.2 2.4 2.2 v2.6 h-4.8 z" fill="#5fe3c4" stroke="#5a3a22" stroke-width="1"/>
  <circle cx="11" cy="9.6" r="1.4" fill="#e8402f"/><circle cx="21" cy="10" r="1.4" fill="#e8402f"/>
</svg>`;

export function prepararEsbocoGuia(): void {
  const params = new URLSearchParams(location.search);
  const n = Number(params.get('ux'));
  const ux = n === 1 || n === 2 || n === 3 || n === 4 ? n : 0;
  const convite = Number(params.get('convite') ?? 120) || 120;
  // decisão 7: o quadro NÃO abre sozinho ao entrar no mundo (a criança entra e explora)
  const mundo = params.get('mundo');
  try {
    if (mundo) marcarQuadroVisto(localStorage, mundo);
  } catch {
    // sem armazenamento: o esboço segue
  }
  // decisão 1: o quadro abre pela roda do menu; o baú também (no UX1 a peça do canto é da missão)
  const almaUi = () =>
    (window as unknown as { __almaUi?: { hud: { quadro(): boolean }; bau: { abrir(): void } } })
      .__almaUi;
  if (!EXTRAS_RODA.some((x) => x.id === 'missoes'))
    EXTRAS_RODA.push(
      { id: 'missoes', nome: 'Missões', icone: QUADRO_SVG, aoEscolher: () => almaUi()?.hud.quadro() },
      { id: 'bau', nome: 'Baú', icone: arte('bau'), aoEscolher: () => almaUi()?.bau.abrir() },
    );
  const esperar = () => {
    const e = window.__brumaluz;
    const ui = (window as unknown as { __almaUi?: AlmaUiJanela }).__almaUi;
    if (e?.ready && e.cenaBabylon && e.cidade && ui && ui.vista())
      ligar(e.cenaBabylon() as Scene, ui, ux, convite);
    else setTimeout(esperar, 250);
  };
  esperar();
}

function ligar(scene: Scene, ui: AlmaUiJanela, nUx: 0 | 1 | 2 | 3 | 4, convite: number): void {
  const e = window.__brumaluz!;
  const plano = e.cidade!();
  if (!plano) return;
  const st = document.createElement('style');
  st.textContent = CSS;
  document.head.appendChild(st);
  const camada = document.createElement('div');
  camada.className = 'guia-camada';
  const maoEl = document.createElement('div');
  maoEl.className = 'guia-mao';
  maoEl.innerHTML = MAO_SVG;
  const ondaEl = document.createElement('div');
  ondaEl.className = 'guia-onda';
  const bordaEl = document.createElement('div');
  bordaEl.className = 'guia-borda';
  const bordaImg = document.createElement('img');
  bordaImg.alt = '';
  const ponta = document.createElement('span');
  ponta.className = 'ponta';
  bordaEl.append(bordaImg, ponta);
  camada.append(ondaEl, maoEl, bordaEl);
  document.body.appendChild(camada);

  /** Rodada 3 (ux=4): o vaga-lume guia; sem a bolinha de lado; a câmera vira uma vez só. */
  const r3 = nUx === 4;
  const pegadas = criarPegadas(scene, r3);
  const farol = criarFarol(scene);
  /** O jeito de mostrar (rodada 2): null é o da rodada 1 (o cartão de hoje). */
  let ux: Ux | null = null;

  // ---------------------------------------------------------------- leitura do mundo
  const AR = Bloco.AR;
  /** O aparelho tem a coluna? (o chão de baixo de tudo existe) */
  const temColuna = (x: number, z: number) =>
    (e.bloco?.(Math.floor(x), 0, Math.floor(z)) ?? AR) !== AR;
  /** Os blocos carregados (com as edições); longe, o terreno gerado (a cidade é a mesma). */
  const lerBloco = (x: number, y: number, z: number) =>
    temColuna(x, z) ? e.bloco!(x, y, z) : (e.blocoGerado?.(x, y, z) ?? AR);
  const leitor: LeitorCaminho = { bloco: lerBloco, conhecido: () => true };

  const pes = () => {
    const p = e.jogadorPes?.() ?? [0, 0, 0];
    return { x: p[0], y: p[1], z: p[2] };
  };

  // ---------------------------------------------------------------- estado do guia
  // os lugares do passeio já vistos (o núcleo manda na vista do quadro)
  const vistos = new Set<string>(ui.vista()?.abertas.flatMap((a) => a.usos ?? []) ?? []);
  let missaoId: string | null = null;
  let alvo: AlvoGuia | null = null;
  let brutos: V3[] = [];
  /** [x, y, z, yaw, lado] */
  let marcas: number[][] = [];
  let nasceu = 0;
  let apagando = 0;
  let ultimaBusca = 0;
  let busca: { it: Generator<void, Caminho, void>; nova: boolean; virar: boolean } | null = null;
  let virarAte = 0;
  let virarDe = 0;
  let virarPara = 0;
  let virarPitch = 0.38;
  let virarPitchDe = 0.38;
  /** Quanto dura a virada (s): na rodada 3, mais devagar. */
  const VIRAR_S = r3 ? 1.5 : 0.9;
  /** A mãozinha: onde (o fantasma) e desde quando a criança está parada sem pôr bloco. */
  let maoAtiva = false;
  let maoAlvo: { x: number; y: number; z: number } | null = null;
  /** Quando a mãozinha começou a mostrar (a fase do toque, para o vaga-lume ir junto). */
  let maoDesde = 0;
  let chegouObraEm = 0;
  let ultimaObra = 0;
  let colocadosAntes = -1;
  let dicaPausada = 0;
  /** A pegada mais perto da criança agora (o ajudante voa na frente dela). */
  let pertoAgora = 0;

  const agoraS = () => performance.now() / 1000;
  const missaoDoCartao = (): Missao | null => {
    const id = document.querySelector<HTMLElement>('[data-alma-missao]')?.dataset.missao;
    return id ? (missaoPorId(id) ?? null) : null;
  };
  const guiada = (m: Missao | null | undefined) =>
    !!m && (m.conta.tipo === 'lugares' || m.conta.tipo === 'obra');

  /** Suaviza o caminho em escada da busca (média de 5), sem mexer nas pontas. */
  function suavizar(pts: readonly V3[]): V3[] {
    if (pts.length < 5) return pts.map((p) => [...p] as V3);
    const out: V3[] = [];
    for (let i = 0; i < pts.length; i++) {
      if (i < 2 || i > pts.length - 3) {
        out.push([...pts[i]] as V3);
        continue;
      }
      let x = 0;
      let z = 0;
      for (let k = -2; k <= 2; k++) {
        x += pts[i + k][0];
        z += pts[i + k][2];
      }
      out.push([x / 5, pts[i][1], z / 5]);
    }
    return out;
  }

  /** Pegadas a cada PASSO_PEGADA, esquerda e direita, viradas para a frente. */
  function espalharPegadas(pts: readonly V3[]): number[][] {
    const out: number[][] = [];
    let sobra = 0.9;
    let lado = 1;
    for (let i = 1; i < pts.length && out.length < MAX_PEGADAS; i++) {
      const [ax, ay, az] = pts[i - 1];
      const [bx, by, bz] = pts[i];
      const d = Math.hypot(bx - ax, bz - az);
      if (d < 1e-4) continue;
      const yaw = Math.atan2(bx - ax, bz - az);
      const nx = (bz - az) / d;
      const nz = -(bx - ax) / d;
      let t = sobra;
      while (t < d && out.length < MAX_PEGADAS) {
        const k = t / d;
        const y = by > ay ? (k > 0.5 ? by : ay) : ay;
        out.push([
          ax + (bx - ax) * k + nx * LADO_PEGADA * lado,
          y,
          az + (bz - az) * k + nz * LADO_PEGADA * lado,
          yaw,
          lado,
        ]);
        lado = -lado;
        t += PASSO_PEGADA;
      }
      sobra = t - d;
    }
    return out;
  }

  /**
   * O caminho até o alvo: da criança até a calçada mais perto pelos blocos (a busca da 021),
   * e daí pelas calçadas, atravessando na faixa, até a porta (a rede dos moradores).
   */
  function* buscaPelaCidade(a: AlvoGuia, de: V3): Generator<void, Caminho, void> {
    const rota = caminhoNaCidade(plano!, null, [de[0], de[2]], a.lugar).map((q) => [...q] as V3);
    if (!rota.length) return yield* buscarCaminho(leitor, de, [a.x, a.y, a.z]);
    let antes: V3[] = [];
    if (Math.hypot(rota[0][0] - de[0], rota[0][2] - de[2]) > 2.5) {
      const c = yield* buscarCaminho(leitor, de, rota[0]);
      antes = suavizar(c.pts);
    } else antes = [[de[0], de[1], de[2]]];
    return { pts: [...antes, ...reamostrar(rota)], completo: true };
  }
  /** Um ponto a cada bloco ao longo da linha (a rota das calçadas tem só as quinas). */
  function reamostrar(pts: readonly V3[]): V3[] {
    const out: V3[] = [];
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay, az] = pts[i - 1];
      const [bx, by, bz] = pts[i];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)));
      for (let k = 0; k < n; k++)
        out.push([ax + ((bx - ax) * k) / n, k < n / 2 ? ay : by, az + ((bz - az) * k) / n]);
    }
    const u = pts[pts.length - 1];
    if (u) out.push([...u] as V3);
    return out;
  }

  function comecarBusca(nova: boolean, virar = nova): void {
    if (!alvo) return;
    const p = pes();
    busca = { it: buscaPelaCidade(alvo, [p.x, p.y, p.z]), nova, virar };
    ultimaBusca = agoraS();
  }
  function andarBusca(orcamento: number): void {
    if (!busca) return;
    const t0 = performance.now();
    let r: IteratorResult<void, Caminho>;
    do r = busca.it.next();
    while (!r.done && performance.now() - t0 < orcamento);
    if (!r.done) return;
    const nova = busca.nova;
    const virarAgora = busca.virar;
    busca = null;
    brutos = r.value.pts;
    marcas = espalharPegadas(brutos);
    if (nova) {
      nasceu = agoraS();
      apagando = 0;
      // a câmera vira devagar para as primeiras pegadas (a criança vê para onde ir)
      if (api.virar && virarAgora && marcas.length > 4) {
        const p = pes();
        const m = marcas[Math.min(marcas.length - 1, 8)];
        virarPara = Math.atan2(m[0] - p.x, m[2] - p.z);
        virarDe = yawDaCamera();
        virarPitchDe = r3 ? pitchDaCamera() : 0.38;
        virarPitch = 0.38;
        virarAte = agoraS() + VIRAR_S;
      }
    }
  }
  function pitchDaCamera(): number {
    const c = e.camera?.posicao?.();
    const v = e.camera?.pivo?.();
    if (!c || !v) return 0.38;
    return Math.atan2(c[1] - v[1], Math.hypot(v[0] - c[0], v[2] - c[2]));
  }
  function yawDaCamera(): number {
    const c = e.camera?.posicao?.();
    const v = e.camera?.pivo?.();
    if (!c || !v) return 0;
    return Math.atan2(v[0] - c[0], v[2] - c[2]);
  }

  async function acender(id?: string, virar = true): Promise<boolean> {
    const m = id ? missaoPorId(id) : missaoDoCartao();
    if (!guiada(m)) return false;
    missaoId = m!.id;
    const p = pes();
    alvo = alvoDaMissao(m!, plano!, vistos, p);
    if (!alvo) return false;
    document.body.classList.add('guia-acesa');
    void farol.pintar(alvo.figura);
    void imagemDaFigura(alvo.figura).then((img) => {
      bordaImg.src = img.src;
    });
    if (ux?.aoAcender) ux.aoAcender();
    else tocarSomInterface('plim');
    comecarBusca(true, virar);
    andarBusca(FATIA_BUSCA);
    return true;
  }

  function apagar(): void {
    busca = null;
    alvo = null;
    brutos = [];
    marcas = [];
    pegadas.tirar();
    farol.tirar();
    bordaEl.classList.remove('mostra');
    document.body.classList.remove('guia-acesa');
  }

  // ---------------------------------------------------------------- o cartão (toque e ✓)
  // aceitar a missão no quadro acende a trilha dela (o quadro fecha e a trilha nasce)
  window.addEventListener(
    'click',
    (ev) => {
      const t = ev.target as HTMLElement | null;
      const jogar = t?.closest?.('[data-alma-jogar]');
      if (jogar) {
        const id = jogar.getAttribute('data-alma-jogar') ?? undefined;
        setTimeout(() => void acender(id), 450);
        return;
      }
      const cartao = t?.closest?.('[data-alma-missao]');
      if (cartao && guiada(missaoDoCartao())) {
        // o toque no cartão acende a trilha de novo (o quadro abre pela roda do menu)
        ev.stopPropagation();
        ev.preventDefault();
        tocarSomInterface('toc');
        void acender();
      }
    },
    true,
  );

  function marcarCartao(): void {
    const c = document.querySelector<HTMLElement>('[data-alma-missao]');
    if (!c) return;
    const m = missaoDoCartao();
    if (!guiada(m) || m!.conta.tipo !== 'lugares') return;
    // a bolinha de cada lugar acende quando ESSE lugar foi visto (não "a primeira vazia")
    const bs = c.querySelectorAll<HTMLElement>('.alma-bolinhas .b');
    m!.conta.usos.forEach((u, i) => {
      const b = bs[i];
      if (!b) return;
      const ok = vistos.has(u);
      b.classList.toggle('cheia', ok);
      b.classList.toggle('guia-ok', ok);
      b.classList.toggle('guia-proximo', !ok && alvo?.chave === u);
    });
  }
  const obs = new MutationObserver(() => marcarCartao());
  const ligarObs = () => {
    const c = document.querySelector('[data-alma-missao]');
    if (c)
      obs.observe(c, {
        childList: true,
        subtree: false,
        attributes: true,
        attributeFilter: ['data-missao'],
      });
    else setTimeout(ligarObs, 500);
  };
  ligarObs();

  // ---------------------------------------------------------------- chegar
  function carimbar(uso: string): void {
    const tela = e.telaDoPonto?.(alvo!.x, alvo!.y + 2.2, alvo!.z);
    const W = innerWidth;
    const H = innerHeight;
    const x0 =
      tela && tela.x > 40 && tela.x < W - 40 && tela.y > 40 && tela.y < H - 40 ? tela.x : W / 2;
    const y0 =
      tela && tela.x > 40 && tela.x < W - 40 && tela.y > 40 && tela.y < H - 40 ? tela.y : H * 0.42;
    const el = document.createElement('div');
    el.className = 'guia-certo';
    el.innerHTML = CERTO_SVG;
    el.style.transform = `translate(${x0}px, ${y0}px)`;
    camada.appendChild(el);
    ux?.aoChegar(alvo!.tipo, { x: x0, y: y0 });
    for (let i = 0; i < 8; i++) {
      const f = document.createElement('span');
      f.className = 'guia-faisca';
      const a = (i / 8) * Math.PI * 2;
      f.style.left = `${x0}px`;
      f.style.top = `${y0}px`;
      f.style.setProperty('--dx', `${Math.cos(a) * 80}px`);
      f.style.setProperty('--dy', `${Math.sin(a) * 80}px`);
      camada.appendChild(f);
      setTimeout(() => f.remove(), 800);
    }
    if (!r3) tocarSomInterface('moeda');
    // voa para a bolinha do lugar, no cartão
    setTimeout(() => {
      const m = missaoDoCartao();
      const i = m && m.conta.tipo === 'lugares' ? m.conta.usos.indexOf(uso) : -1;
      const b = document.querySelectorAll<HTMLElement>('[data-alma-missao] .alma-bolinhas .b')[i];
      const r = ux ? ux.destinoCarimbo(uso) : b?.getBoundingClientRect();
      if (r) {
        el.style.transform = `translate(${r.left + r.width / 2}px, ${r.top + r.height / 2}px) scale(0.2)`;
        el.style.opacity = '0.4';
      } else el.style.opacity = '0';
      setTimeout(() => {
        el.remove();
        marcarCartao();
      }, 780);
    }, 1100);
  }

  function chegou(agora: number): void {
    if (!alvo) return;
    const a = alvo;
    apagando = agora;
    if (a.tipo === 'lugar') {
      vistos.add(a.chave);
      // decisão 2: a câmera vira devagar para o lugar ao chegar (a placa e a porta à vista)
      if (api.virar && !r3) {
        const p = pes();
        const l = plano!.lotes.find((q) => q.uso === a.chave);
        if (l) {
          const cx = l.x0 + l.largura / 2;
          const cz = l.z0 + l.profundidade / 2;
          if (Math.hypot(cx - p.x, cz - p.z) > 1.5) {
            virarPara = Math.atan2(cx - p.x, cz - p.z);
            virarDe = yawDaCamera();
            virarPitch = 0.42;
            virarPitchDe = 0.42;
            virarAte = agora + VIRAR_S;
          }
        }
      }
      carimbar(a.chave);
      const m = missaoId ? missaoPorId(missaoId) : null;
      const falta = m && m.conta.tipo === 'lugares' && m.conta.usos.some((u) => !vistos.has(u));
      // o próximo lugar: a trilha pula para lá (o carimbo voa primeiro)
      if (falta) setTimeout(() => void acender(missaoId!, !r3), 2300);
      else setTimeout(() => apagar(), 1000);
    } else {
      chegouObraEm = agora;
      ultimaObra = agora;
      // chegou na obra: a câmera vira para ela (os blocos azuis à vista, a mãozinha neles)
      const n = a.chave.startsWith('canteiro:') ? Number(a.chave.slice(9)) : 0;
      const c = n ? centroDaObra(plano!, n) : null;
      if (c && api.virar && !r3) {
        const p = pes();
        virarPara = Math.atan2(c[0] - p.x, c[2] - p.z);
        virarDe = yawDaCamera();
        virarPitch = 0.5;
        virarPitchDe = 0.5;
        virarAte = agora + VIRAR_S;
      }
      maoAtiva = true;
      colocadosAntes = e.obraColocados ?? 0;
      if (r3) {
        const t = e.telaDoPonto?.(a.x, a.y + 2.2, a.z);
        ux?.aoChegar('obra', t ?? { x: innerWidth / 2, y: innerHeight * 0.42 });
      }
      setTimeout(() => {
        if (alvo === a) {
          pegadas.tirar();
          farol.tirar();
          bordaEl.classList.remove('mostra');
          document.body.classList.remove('guia-acesa');
          alvo = null;
        }
      }, 900);
    }
  }

  // ---------------------------------------------------------------- a mãozinha da obra
  function fantasmaParaMao(): { x: number; y: number; z: number } | null {
    const p = pes();
    const todos = e.fantasmasPerto?.() ?? [];
    const lista = todos.filter((f) => {
      const m = missaoId ? missaoPorId(missaoId) : null;
      return !m || m.conta.tipo !== 'obra' || f.canteiro === m.conta.canteiro;
    });
    if (!lista.length) return null;
    const yMin = Math.min(...lista.map((f) => f.y));
    // nada de mostrar um bloco atrás do pedreiro (o toque abriria as trocas dele)
    const gente = (e.criaturas?.() ?? [])
      .filter((c) => Math.hypot(c.x - p.x, c.z - p.z) < 10)
      .flatMap((c) => [e.telaDoPonto?.(c.x, c.y + 0.7, c.z), e.telaDoPonto?.(c.x, c.y + 1.5, c.z)])
      .filter((t): t is { x: number; y: number } => !!t);
    // nem embaixo do ajudante (UX3)
    if (ux) gente.push(...ux.evitar());
    // nem atrás do próprio boneco (o dedo cairia nele)
    for (const dy of [0.5, 1.1, 1.7]) {
      const t = e.telaDoPonto?.(p.x, p.y + dy, p.z);
      if (t) gente.push(t);
    }
    let melhor: (typeof lista)[number] | null = null;
    let d = Infinity;
    for (const f of lista) {
      // rodada 3 (o bug da 2): só a camada de baixo, a que pulsa. Um fantasma de cima, sem nada
      // embaixo, o núcleo não aceita (o dedo da criança "não fazia nada")
      if (f.y > yMin) continue;
      const t = e.telaDoPonto?.(f.x + 0.5, f.y + 0.5, f.z + 0.5);
      // longe dos botões das bordas (em pé a tela é estreita: a margem encolhe)
      const mx = Math.min(190, innerWidth * 0.2);
      if (!t || t.x < mx || t.x > innerWidth - mx || t.y < 130 || t.y > innerHeight - 150)
        continue;
      if (gente.some((g) => Math.hypot(g.x - t.x, g.y - t.y) < 75)) continue;
      // rodada 3 (o bug da 2): o toque nesse ponto tem que pegar ESSE fantasma, e não um da
      // frente (de outra camada) nem o chão de trás
      if (!toquePega(t.x, t.y, f, todos)) continue;
      const k = Math.hypot(f.x + 0.5 - p.x, f.z + 0.5 - p.z);
      // nem colado no boneco (o corpo tapa), nem longe (o dedo não alcança)
      if (k > 4.5) continue;
      const custo = Math.abs(k - 2.5) + (f.y - yMin) * 1.5;
      if (custo < d) {
        d = custo;
        melhor = f;
      }
    }
    return melhor ? { x: melhor.x, y: melhor.y, z: melhor.z } : null;
  }

  /**
   * Rodada 3: sem bloco bom à vista (a câmera não vira mais ao chegar), o vaga-lume vai para o
   * fantasma de baixo mais perto que o dedo alcança, mesmo fora da tela: a criança olha para ele,
   * e aí a mãozinha aparece.
   */
  let fantasmaLongeCache: { em: number; f: { x: number; y: number; z: number } | null } | null = null;
  function fantasmaParaVagalume(agora: number): { x: number; y: number; z: number } | null {
    if (fantasmaLongeCache && agora - fantasmaLongeCache.em < 1) return fantasmaLongeCache.f;
    const p = pes();
    const m = missaoId ? missaoPorId(missaoId) : null;
    const lista = (e.fantasmasPerto?.() ?? []).filter(
      (f) => !m || m.conta.tipo !== 'obra' || f.canteiro === m.conta.canteiro,
    );
    let f: { x: number; y: number; z: number } | null = null;
    if (lista.length) {
      const yMin = Math.min(...lista.map((q) => q.y));
      let d = Infinity;
      for (const q of lista) {
        if (q.y > yMin) continue;
        const k = Math.hypot(q.x + 0.5 - p.x, q.z + 0.5 - p.z);
        const custo = Math.abs(k - 2.5);
        if (k > 1.2 && custo < d) {
          d = custo;
          f = { x: q.x, y: q.y, z: q.z };
        }
      }
    }
    fantasmaLongeCache = { em: agora, f };
    return f;
  }

  /** O raio do dedo nesse ponto da tela pega o fantasma f (a mesma conta do jogo)? */
  function toquePega(
    x: number,
    y: number,
    f: { x: number; y: number; z: number },
    lista: readonly { x: number; y: number; z: number }[],
  ): boolean {
    const cam = scene.getCameraByName('camera-visao') ?? scene.activeCamera;
    if (!cam) return true;
    const r = scene.createPickingRay(x, y, Matrix.Identity(), cam);
    const o = { x: r.origin.x, y: r.origin.y, z: r.origin.z };
    const d = { x: r.direction.x, y: r.direction.y, z: r.direction.z };
    // o primeiro bloco de verdade no caminho (o tapume, um poste): o dedo bate nele antes
    let solido = Infinity;
    for (let s = 0.3; s < 14; s += 0.1) {
      const bx = Math.floor(o.x + d.x * s);
      const by = Math.floor(o.y + d.y * s);
      const bz = Math.floor(o.z + d.z * s);
      if (lerBloco(bx, by, bz) !== AR) {
        solido = s;
        break;
      }
    }
    const p = fantasmaNoRaio(o, d, lista, { limite: 40, ima: 0.5, solido, alcanca: () => true });
    return !!p && p.x === f.x && p.y === f.y && p.z === f.z;
  }

  function quadroMao(agora: number): void {
    const colocados = e.obraColocados ?? 0;
    if (maoAtiva && colocados > colocadosAntes) {
      // pôs um bloco: a mãozinha sai e só volta se ela ficar parada de novo
      colocadosAntes = colocados;
      ultimaObra = agora;
      dicaPausada = agora;
    }
    const vista = maoAtiva && !document.body.dataset.overlay && agora - chegouObraEm > 1.2;
    // mostra duas vezes ao chegar (2 voltas de 2,6 s); depois, só com ESPERA_MAO s parada
    const mostrar =
      vista &&
      ((dicaPausada === 0 && agora - chegouObraEm < 1.2 + 5.2) ||
        (agora - ultimaObra > ESPERA_MAO && (agora - ultimaObra - ESPERA_MAO) % 20 < 5.2));
    if (!mostrar) {
      maoEl.classList.remove('mostra');
      ondaEl.classList.remove('mostra');
      if (!vista) maoAlvo = null;
      return;
    }
    if (!maoAlvo || !maoEl.classList.contains('mostra')) maoAlvo = fantasmaParaMao();
    if (!maoAlvo) return;
    const t = e.telaDoPonto?.(maoAlvo.x + 0.5, maoAlvo.y + 0.5, maoAlvo.z + 0.5);
    if (!t) return;
    if (!maoEl.classList.contains('mostra')) maoDesde = agora;
    for (const el of [maoEl, ondaEl]) {
      el.style.setProperty('--x', `${t.x}px`);
      el.style.setProperty('--y', `${t.y}px`);
      el.classList.add('mostra');
    }
  }

  // ---------------------------------------------------------------- a cada quadro
  function borda(agora: number): void {
    if (!alvo || apagando || r3) {
      bordaEl.classList.remove('mostra');
      return;
    }
    const W = innerWidth;
    const H = innerHeight;
    const t = e.telaDoPonto?.(alvo.x, alvo.y + 3, alvo.z);
    const dentro = t && t.x > 30 && t.x < W - 30 && t.y > 30 && t.y < H - 30;
    if (dentro) {
      bordaEl.classList.remove('mostra');
      return;
    }
    // a direção do alvo vista de cima, relativa à câmera
    const c = e.camera?.posicao?.();
    if (!c) return;
    const yaw = yawDaCamera();
    const ang = Math.atan2(alvo.x - c[0], alvo.z - c[2]) - yaw;
    const sx = Math.sin(ang);
    const sy = -Math.cos(ang);
    // sempre nas laterais, no meio da altura (em cima e embaixo moram os botões)
    const direita = sx >= 0;
    const x = direita ? W - 170 : 150;
    const y = H / 2 + Math.max(-0.5, Math.min(0.5, sy)) * Math.min(60, H * 0.15);
    bordaEl.style.transform = `translate(${x}px, ${y}px)`;
    ponta.style.transform = `rotate(${Math.atan2(sy, sx)}rad)`;
    bordaEl.classList.add('mostra');
    void agora;
  }

  scene.onBeforeRenderObservable.add(() => {
    const agora = agoraS();
    andarBusca(FATIA_BUSCA);
    quadroMao(agora);
    // a missão do cartão mudou (acabou, trocou): apaga
    const m = missaoDoCartao();
    if (alvo && (!m || m.id !== missaoId)) apagar();
    if (virarAte > agora) {
      const k = 1 - (virarAte - agora) / VIRAR_S;
      let d = virarPara - virarDe;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      // rodada 3: entra e sai devagar (a criança não sente o puxão)
      const q = r3 ? k * k * (3 - 2 * k) : 1 - (1 - k) ** 3;
      e.apontar?.(virarDe + d * q, virarPitchDe + (virarPitch - virarPitchDe) * q);
    }
    if (!alvo) return;
    const p = pes();
    if (!apagando && alvo.chegou(p.x, p.z)) chegou(agora);
    const ap = apagando ? Math.min(1, (agora - apagando) / 0.8) : 0;
    // saiu da trilha, ou a trilha não chegou inteira (o mundo carregou mais): procura de novo
    const mp = maisPertoDoCaminho(marcas as unknown as V3[], p.x, p.z);
    if (!apagando && !busca && agora - ultimaBusca > 1.2) {
      const fim = brutos[brutos.length - 1];
      const longe = fim ? Math.hypot(fim[0] - alvo.x, fim[2] - alvo.z) > 2 : true;
      if (mp.d > 5 || (longe && agora - ultimaBusca > 3)) comecarBusca(false);
    }
    const perto = Math.max(0, mp.i);
    pertoAgora = perto;
    const t = agora - nasceu;
    pegadas.desenhar(
      marcas,
      (i) => {
        const nascer = Math.min(1, Math.max(0, (t * 45 - i) / 4));
        const passou = i < perto - 1 ? Math.max(0, 1 - (perto - 1 - i) / 3) : 1;
        const k = i - perto;
        const onda = k >= 0 ? Math.max(0, Math.cos(k * 0.45 - t * 7)) ** 10 : 0;
        return (1 + 0.45 * onda) * nascer * passou * (1 - ap);
      },
      (i) => {
        const k = i - perto;
        return k >= 0 ? Math.max(0, Math.cos(k * 0.45 - t * 7)) ** 10 * 0.12 : 0;
      },
    );
    const cam = scene.activeCamera?.globalPosition ?? Vector3.ZeroReadOnly;
    farol.mostrar(alvo.x, alvo.y, alvo.z, agora, cam as Vector3, nasceu, ap);
    borda(agora);
    if (ap >= 1 && alvo?.tipo === 'lugar') {
      pegadas.tirar();
      farol.tirar();
    }
  });

  // ---------------------------------------------------------------- simulação (medida)
  /** Passo de célula a célula a pé (sobe 1, desce até 3), como o caminho da 021. */
  function passo(x: number, z: number, y: number): number | null {
    for (const dy of [0, 1, -1, -2, -3]) if (dePe(lerBloco, x, y + dy, z)) return y + dy;
    return null;
  }

  const api: EsbocoGuia = {
    virar: true,
    missao: () => missaoId,
    acender: (id) => {
      void acender(id);
      return true;
    },
    apagar,
    alvo: () => (alvo ? { chave: alvo.chave, x: alvo.x, y: alvo.y, z: alvo.z } : null),
    alvoDe: (id, chave) => {
      const m = missaoPorId(id);
      if (!m) return null;
      const outros = new Set(
        m.conta.tipo === 'lugares' ? m.conta.usos.filter((u) => u !== chave) : [],
      );
      const a = alvoDaMissao(m, plano!, chave ? outros : vistos, pes());
      return a ? { chave: a.chave, x: a.x, y: a.y, z: a.z } : null;
    },
    caminho: () => brutos.map((p) => [...p] as V3),
    pegadas: () => pegadas.n,
    procurando: () => !!busca,
    vistos: () => [...vistos],
    mao: () => {
      if (!maoEl.classList.contains('mostra')) return null;
      return {
        x: parseFloat(maoEl.style.getPropertyValue('--x')),
        y: parseFloat(maoEl.style.getPropertyValue('--y')),
      };
    },
    fantasmaDaMao: () => maoAlvo ?? fantasmaParaMao(),
    async andar(op = {}) {
      const vel = op.velocidade ?? 1;
      const teto = op.teto ?? 120_000;
      const ctl = e.controleDireto!;
      const ini = performance.now();
      const chave = alvo?.chave;
      ctl.tecla('rapido', false);
      let parado = 0;
      let desvio = 0;
      let ladoDesvio = 1;
      let ultimo = pes();
      let chegouLa = false;
      for (;;) {
        const p = pes();
        if (!alvo || alvo.chave !== chave || apagando) {
          chegouLa = !!chave;
          break;
        }
        if (performance.now() - ini > teto) break;
        if (!marcas.length) {
          await new Promise((r) => setTimeout(r, 100));
          continue;
        }
        const mp = maisPertoDoCaminho(marcas as unknown as V3[], p.x, p.z);
        const prox = marcas[Math.min(marcas.length - 1, Math.max(0, mp.i) + 4)];
        const fim = Math.max(0, mp.i) >= marcas.length - 2;
        const [tx, tz] = fim ? [alvo.x, alvo.z] : [prox[0], prox[2]];
        const yaw = Math.atan2(tx - p.x, tz - p.z);
        e.apontar!(yaw, 0.38);
        // emperrou (um morador na frente): desvia de lado um pouquinho, como a criança faz
        if (parado > 8 && desvio <= 0) {
          desvio = 12;
          ladoDesvio = -ladoDesvio;
        }
        if (desvio > 0) desvio--;
        ctl.mover(desvio > 0 ? vel * 0.5 : vel, desvio > 0 ? ladoDesvio : 0);
        // emperrou num degrau: pula
        const andou = Math.hypot(p.x - ultimo.x, p.z - ultimo.z);
        parado = andou < 0.05 ? parado + 1 : 0;
        ultimo = p;
        ctl.tecla('pular', (prox && prox[1] > p.y + 0.4) || parado > 4);
        await new Promise((r) => setTimeout(r, 60));
      }
      ctl.mover(0, 0);
      ctl.tecla('pular', false);
      return { s: (performance.now() - ini) / 1000, chegou: chegouLa };
    },
    simular(op) {
      const vel = op.vel ?? VEL_ANDAR * 0.7;
      const teto = op.teto ?? 300;
      const lote = op.dentro ? plano!.lotes.find((l) => l.uso === op.dentro) : null;
      const chegou = (x: number, z: number) =>
        lote ? dentroDoLote(lote, x, z) : Math.hypot(x - op.ate[0], z - op.ate[2]) < 2.5;
      // 1) com a trilha: o caminho a pé inteiro
      let trilha: number | null = null;
      const m = op.missao ? missaoPorId(op.missao) : null;
      const outros = new Set(
        m && m.conta.tipo === 'lugares' ? m.conta.usos.filter((u) => u !== op.chave) : [],
      );
      const a = m ? alvoDaMissao(m, plano!, outros, { x: op.de[0], z: op.de[2] }) : null;
      const it = a ? buscaPelaCidade(a, op.de) : buscarCaminho(leitor, op.de, op.ate);
      let r = it.next();
      while (!r.done) r = it.next();
      if (r.value.pts.length) {
        let d = 0;
        for (let i = 1; i < r.value.pts.length; i++)
          d += Math.hypot(
            r.value.pts[i][0] - r.value.pts[i - 1][0],
            r.value.pts[i][2] - r.value.pts[i - 1][2],
          );
        // 2 s para ver as pegadas e começar
        trilha = 2 + d / vel;
      }
      // agente que anda em células, com rumo; devolve o tempo até chegar (ou null)
      const andarAgente = (
        rumo: (x: number, z: number, t: number, bateu: boolean, sorte: () => number) => number,
        semente: number,
      ) => {
        let s = semente >>> 0 || 1;
        const sorte = () => {
          s ^= s << 13;
          s ^= s >>> 17;
          s ^= s << 5;
          return ((s >>> 0) % 100000) / 100000;
        };
        let x = op.de[0];
        let z = op.de[2];
        let y = Math.floor(op.de[1]);
        let bateu = false;
        const dt = 0.1;
        for (let t = 0; t < teto; t += dt) {
          if (chegou(x, z)) return t;
          const a = rumo(x, z, t, bateu, sorte);
          const nx = x + Math.sin(a) * vel * dt;
          const nz = z + Math.cos(a) * vel * dt;
          const ny =
            Math.floor(nx) === Math.floor(x) && Math.floor(nz) === Math.floor(z)
              ? y
              : passo(Math.floor(nx), Math.floor(nz), y);
          if (ny === null) {
            bateu = true;
            continue;
          }
          bateu = false;
          x = nx;
          z = nz;
          y = ny;
        }
        return null;
      };
      // 2) só a placa (sem pegadas): vai reto para ela; bateu, escorrega para um lado por um tempo
      let desvio = 0;
      let desvioAte = -1;
      const placa = andarAgente((x, z, t, bateu, sorte) => {
        const reto = Math.atan2(op.ate[0] - x, op.ate[2] - z);
        if (bateu && t > desvioAte) {
          desvio = (sorte() < 0.5 ? 1 : -1) * (Math.PI / 2);
          desvioAte = t + 2 + sorte() * 3;
        }
        return t < desvioAte ? reto + desvio : reto;
      }, 7);
      // 3) sem nada: passeia (reto, vira de vez em quando, vira quando bate) e, quando vê o
      // lugar de perto (12 blocos), vai para ele
      const nada: (number | null)[] = [];
      for (let v = 0; v < (op.voltas ?? 30); v++) {
        let rumoAtual = 0;
        let proxVirada = 0;
        let viu = false;
        let ini = true;
        nada.push(
          andarAgente(
            (x, z, t, bateu, sorte) => {
              if (ini) {
                rumoAtual = sorte() * Math.PI * 2;
                ini = false;
              }
              if (!viu && Math.hypot(op.ate[0] - x, op.ate[2] - z) < 12) viu = true;
              if (viu) {
                const reto = Math.atan2(op.ate[0] - x, op.ate[2] - z);
                return bateu ? reto + (sorte() - 0.5) * 3 : reto;
              }
              if (bateu)
                rumoAtual += (sorte() < 0.5 ? 1 : -1) * (Math.PI / 2 + (sorte() * Math.PI) / 2);
              else if (t > proxVirada) {
                rumoAtual += (sorte() - 0.5) * Math.PI * 1.2;
                proxVirada = t + 3 + sorte() * 5;
              }
              return rumoAtual;
            },
            1000 + v * 7919,
          ),
        );
      }
      return { trilha, placa, nada };
    },
  };
  window.__guia = api;

  // ---------------------------------------------------------------- rodada 2: os três jeitos
  let proximoCache: { em: number; id: string; a: AlvoGuia | null } | null = null;
  const fixadaAgora = (): Missao | null => {
    const id = ui.vista()?.fixada;
    return id ? (missaoPorId(id) ?? null) : null;
  };
  const pub = (a: AlvoGuia | null) =>
    a ? { chave: a.chave, x: a.x, y: a.y, z: a.z, figura: a.figura } : null;
  if (nUx) {
    ux = criarUx({
      n: nUx,
      scene,
      camada,
      convite,
      guia: {
        acesa: () => !!alvo && !apagando,
        alvo: () => (apagando ? null : pub(alvo)),
        proximo: () => {
          const m = fixadaAgora();
          if (!guiada(m)) return null;
          const agora = agoraS();
          if (!proximoCache || proximoCache.id !== m!.id || agora - proximoCache.em > 1) {
            const p = pes();
            proximoCache = { em: agora, id: m!.id, a: alvoDaMissao(m!, plano!, vistos, p) };
          }
          return pub(proximoCache.a);
        },
        marcas: () => marcas,
        perto: () => pertoAgora,
        dica: () => {
          if (maoAlvo && maoEl.classList.contains('mostra'))
            return { ...maoAlvo, fase: ((agoraS() - maoDesde) % 2.6) / 2.6 };
          // rodada 3: chegou na obra e nada bom à vista: ele mostra o bloco (a criança olha)
          if (r3 && maoAtiva && agoraS() - chegouObraEm > 1.2 && !document.body.dataset.overlay) {
            const f = fantasmaParaVagalume(agoraS());
            return f ? { ...f, fase: 0 } : null;
          }
          return null;
        },
        solido: (x, y, z) => lerBloco(Math.floor(x), Math.floor(y), Math.floor(z)) !== AR,
        acender: () => void acender(),
        imagem: imagemDaFigura,
      },
    });
    Object.assign(api, {
      ...ux.extras,
      ux: () => ux!.estado(),
      uxZerar: () => ux!.zerar(),
      uxCaixas: () => ux!.caixaNoMundo(),
    });
  }
}
