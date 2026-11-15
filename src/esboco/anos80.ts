/**
 * Esboço da spec 026 (o mundo do festival de rock dos anos 80) com o motor de verdade. Só roda
 * com `?esboco=anos80`: o `main.ts` importa este arquivo sob demanda, então ele vira um pedaço
 * à parte que o jogo nunca baixa. Nada aqui é o mundo de verdade (esse vem nas tarefas da
 * spec); é um palco para as capturas do esboço (`e2e/esboco-anos80.spec.ts`).
 *
 * - Céu PROVISÓRIO: os quadros do céu do tema ativo trocados por um entardecer magenta e uma
 *   noite roxa estrelada (o tema de verdade ganha o céu dele na T05).
 * - Texturas PROVISÓRIAS: duas lãs repintadas (rosa-choque e turquesa); o resto são lãs,
 *   vidro e tábuas de hoje. Os blocos novos do tema vêm na T02.
 * - Peças de brinquedo PROVISÓRIAS (o plástico do jogo, `criarPlasticos`): torres de treliça,
 *   holofotes, caixas de som, bateria, guitarra, neon, fliperama, rádio gigante, fita, lhamas,
 *   ouricinho, confete e faíscas. Os moradores são o boneco de verdade com peças por cima.
 * - Nada de pessoa real, marca, banda ou música de verdade; nada de caveira; nada de arco-íris
 *   em roupa ou objeto (cores fortes, nunca o espectro em ordem como faixas).
 */
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import type { TargetCamera } from '@babylonjs/core/Cameras/targetCamera';
import { tema } from '../temas/ativo';
import type { Pintor, Px, QuadroCeu } from '../temas/tipos';
import { hash2 } from '../world/noise';
import { Bloco } from '../world/blocks';
import { caixaArredondada, cilindro, criarPlasticos, dadosPlaca, esfera } from '../render/formas';
import { criarBoneco } from '../render/boneco';
import type { Peca, PlanoBoneco, Junta } from '../personagem/boneco';
import { aparenciaPadrao, type Aparencia } from '../personagem/aparencia';
import { construirBairro, type CtxBairro } from './anos80Bairro';
import { abrirBanca80, abrirQuadro80, festa80, folhaDeDesenhos, ligarUi80 } from './anos80Ui';

// ------------------------------------------------------------------ céu e texturas provisórias
const rgb = (h: string): [number, number, number] => {
  const n = parseInt(h.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const com = (h: string, f = 1): Px => {
  const [r, g, b] = rgb(h);
  return [r * f, g * f, b * f, 255];
};
const feltro =
  (base: string): Pintor =>
  (x, y, s) =>
    com(base, 0.92 + hash2(x, y, s) * 0.1);
const PINTORES_ESBOCO: Record<string, Pintor> = {
  // rosa-choque (lã laranja) e turquesa (lã verde): as cores do neon nos blocos
  la_laranja: feltro('#d92b22'),
  la_verde: feltro('#22408a'),
  // a lã preta vira o pano do palco (azul-noite, quase preto, com trama)
  // a vitrine: só a moldura escura (o vidro é vazio no recorte)
  vidro: (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? com('#2e2d36') : [0, 0, 0, 0]),
  la_branca: (x, y, s) =>
    com(y % 8 === 7 ? '#e6dcc8' : '#f4ecdc', 0.95 + hash2(x >> 1, y >> 1, s) * 0.06),
  // o chão do bairro (rodada 3): gramado aparado em faixas, asfalto, calçada de cimento, muro pastel
  grama_topo: (x, y, s) =>
    com(((x >> 3) & 1) === 0 ? '#4ea64a' : '#47994a', 0.95 + hash2(x, y, s) * 0.08),
  pedra_lisa: (x, y, s) =>
    com(['#3a3a40', '#404047', '#36363c', '#3d3d44'][Math.floor(hash2(x, y, s) * 4)]),
  tijolos_pedra: (x, y, s) =>
    y < 2 ? com('#f4f1e6') : com('#f2d48a', 0.95 + hash2(x, y, s) * 0.06),
  // o ladrilho aceso da pista de dança (o cristal-luz já brilha e espalha luz de noite)
  cristal: (x, y) =>
    x === 0 || y === 0 || x === 15 || y === 15
      ? com('#b0206e')
      : com(x + y < 12 ? '#ffb8e2' : '#ff4fb4'),
  la_preta: (x, y, s) =>
    com((x + y) % 4 === 0 ? '#2b2a33' : '#33323c', 0.94 + hash2(x, y, s) * 0.08),
};

const NOITE: Omit<QuadroCeu, 'h'> = {
  zen: [0.05, 0.02, 0.16],
  meio: [0.14, 0.05, 0.3],
  hor: [0.42, 0.12, 0.42],
  luz: [0.5, 0.45, 0.95],
  il: 0.18,
  ceu: [0.24, 0.18, 0.46],
  chao: [0.04, 0.03, 0.07],
  ic: 0.18,
  amb: [0.07, 0.05, 0.14],
  dens: 0.006,
};
/** Um dia de verão azul forte e um entardecer magenta e laranja (o "pôr do sol de fita"). */
const QUADROS_ESBOCO: QuadroCeu[] = [
  { h: 0, ...NOITE },
  { h: 0.22, ...NOITE },
  {
    h: 0.27,
    zen: [0.3, 0.36, 0.78],
    meio: [0.9, 0.56, 0.74],
    hor: [1, 0.66, 0.5],
    luz: [1, 0.78, 0.62],
    il: 1,
    ceu: [0.76, 0.62, 0.78],
    chao: [0.26, 0.2, 0.18],
    ic: 0.44,
    amb: [0.2, 0.15, 0.2],
    dens: 0.006,
  },
  {
    h: 0.4,
    zen: [0.14, 0.38, 0.92],
    meio: [0.42, 0.66, 1],
    hor: [0.86, 0.82, 0.98],
    luz: [1, 0.96, 0.9],
    il: 2,
    ceu: [0.64, 0.76, 1],
    chao: [0.32, 0.32, 0.3],
    ic: 0.55,
    amb: [0.23, 0.23, 0.28],
    dens: 0.004,
  },
  {
    h: 0.62,
    zen: [0.16, 0.36, 0.9],
    meio: [0.46, 0.64, 1],
    hor: [0.92, 0.8, 0.92],
    luz: [1, 0.94, 0.86],
    il: 1.9,
    ceu: [0.64, 0.74, 1],
    chao: [0.32, 0.3, 0.3],
    ic: 0.55,
    amb: [0.23, 0.22, 0.28],
    dens: 0.004,
  },
  {
    // o entardecer do festival: magenta em cima, laranja quente no horizonte
    h: 0.72,
    zen: [0.2, 0.1, 0.46],
    meio: [0.78, 0.22, 0.56],
    hor: [1, 0.5, 0.28],
    luz: [1, 0.56, 0.5],
    il: 1.1,
    ceu: [0.62, 0.36, 0.62],
    chao: [0.24, 0.14, 0.16],
    ic: 0.42,
    amb: [0.22, 0.13, 0.22],
    dens: 0.006,
  },
  {
    h: 0.78,
    zen: [0.1, 0.04, 0.26],
    meio: [0.36, 0.1, 0.4],
    hor: [0.78, 0.26, 0.38],
    luz: [0.8, 0.5, 0.8],
    il: 0.5,
    ceu: [0.44, 0.28, 0.6],
    chao: [0.12, 0.07, 0.12],
    ic: 0.3,
    amb: [0.15, 0.09, 0.2],
    dens: 0.006,
  },
  { h: 0.84, ...NOITE },
  { h: 1, ...NOITE },
];

/** Antes da cena: céu e tiles provisórios no tema ativo (o atlas lê `tema().pintores`). */
export function prepararEsbocoAnos80(): void {
  ligarUi80();
  const t = tema();
  Object.assign(t.pintores, PINTORES_ESBOCO);
  (t as { quadrosCeu: QuadroCeu[] }).quadrosCeu = QUADROS_ESBOCO;
  Object.assign(t.ceu, { densidadeEstrelas: 0.85, corEstrelas: [1, 0.92, 1] });
  const esperar = () => {
    const e = window.__brumaluz;
    if (e?.ready && e.cenaBabylon) ligar(e.cenaBabylon() as Scene);
    else setTimeout(esperar, 200);
  };
  esperar();
}

// ------------------------------------------------------------------ o palco
type V3 = [number, number, number];
interface Esboco80 {
  montar(): { ox: number; oz: number; y: number };
  camera(pos: V3 | null, alvo?: V3, fovGraus?: number): void;
  /** 0 dia, 1 entardecer, 2 noite. */
  hora(h: 0 | 1 | 2): void;
  /** O show: 0 palco vazio (instrumentos no chão), 1 banda montada, 2 o show com a festa. */
  show(f: 0 | 1 | 2 | 3): void;
  /** Esconde o jogador (fica atrás do palco). */
  semJogador(): void;
  pontos: Record<string, V3>;
}

const NEON: Record<string, string> = {
  rosa: '#ff3a2e',
  pink: '#ff3fae',
  ciano: '#2f8cff',
  amarelo: '#ffe14a',
  roxo: '#c8ccd6',
  azul: '#3a8bff',
  laranja: '#ff8a2a',
  branco: '#fff6e8',
};

const estrelaPerfil = (r: number, ri = r * 0.48): Array<[number, number]> => {
  const p: Array<[number, number]> = [];
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? ri : r;
    p.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  return p;
};
const raioPerfil = (k: number): Array<[number, number]> =>
  (
    [
      [0.1, 1],
      [0.55, 1],
      [0.25, 0.15],
      [0.6, 0.15],
      [-0.25, -1],
      [0.02, -0.1],
      [-0.32, -0.1],
    ] as Array<[number, number]>
  ).map(([x, y]) => [x * k, y * k]);

function ligar(scene: Scene): void {
  const e = window.__brumaluz!;
  const pl = criarPlasticos(scene, 'esb80');
  const lote: { x: number; y: number; z: number; v: number }[] = [];
  let soPecas = false;
  let soBlocos = false;
  /** O que o palco pôs acima do chão (a limpeza das sobras do terreno não apaga). */
  const nossos = new Set<string>();
  const por = (x: number, y: number, z: number, b: number) => {
    if (soPecas) return;
    lote.push({ x, y, z, v: b });
    if (b !== Bloco.AR) nossos.add(`${x},${y},${z}`);
  };
  const enviar = () => e.editarLote!(lote.splice(0));
  let O = { ox: 0, oz: 0, y: 64 };
  const pecas: Mesh[] = [];
  const FALSO = new TransformNode('esb80-falso', scene) as unknown as Mesh;
  const peca = (m: Mesh) => {
    m.receiveShadows = true;
    pecas.push(m);
    return m;
  };
  const neons = new Map<string, StandardMaterial>();
  /** Material de luz própria (o neon brilha no glow do jogo). */
  const neon = (hex: string, forca = 1) => {
    const k = `${hex}|${forca}`;
    let m = neons.get(k);
    if (!m) {
      m = new StandardMaterial(`esb80-neon-${k}`, scene);
      m.disableLighting = true;
      m.emissiveColor = Color3.FromHexString(hex).scale(forca);
      neons.set(k, m);
    }
    return m;
  };
  const gradiente = (() => {
    let t: DynamicTexture | null = null;
    return () => {
      if (t) return t;
      t = new DynamicTexture('esb80-degrade', { width: 4, height: 64 }, scene, false);
      const g = t.getContext() as unknown as CanvasRenderingContext2D;
      const lg = g.createLinearGradient(0, 0, 0, 64);
      lg.addColorStop(0, '#000');
      lg.addColorStop(0.55, '#555');
      lg.addColorStop(1, '#fff');
      g.fillStyle = lg;
      g.fillRect(0, 0, 4, 64);
      t.update();
      t.getAlphaFromRGB = true;
      return t;
    };
  })();
  /** Feixe de luz que some na ponta (forte no holofote, suave no chão). */
  const feixeDegrade = (hex: string, a: number) => {
    const m = new StandardMaterial(`esb80-feixe-d-${hex}`, scene);
    m.disableLighting = true;
    m.emissiveColor = Color3.FromHexString(hex);
    m.opacityTexture = gradiente();
    m.alpha = a;
    m.backFaceCulling = false;
    m.fogEnabled = false;
    m.alphaMode = 1;
    return m;
  };
  const sigaMe: Mesh[] = [];
  let sigaMeLigado = true;
  const feixes = new Map<string, StandardMaterial>();
  const feixe = (hex: string, a = 0.16) => {
    const k = `${hex}|${a}`;
    let m = feixes.get(k);
    if (!m) {
      m = new StandardMaterial(`esb80-feixe-${k}`, scene);
      m.disableLighting = true;
      m.emissiveColor = Color3.FromHexString(hex);
      m.alpha = a;
      m.backFaceCulling = false;
      m.fogEnabled = false;
      feixes.set(k, m);
    }
    return m;
  };
  const caixa = (
    w: number,
    h: number,
    d: number,
    cor: string | StandardMaterial,
    x: number,
    y: number,
    z: number,
    r = 0.06,
    brilho = 0.3,
  ) => {
    if (soBlocos) return FALSO;
    const mat = typeof cor === 'string' ? pl.cor(cor, brilho) : cor;
    const m = caixaArredondada('esb80', scene, w, h, d, Math.min(r, w / 2, h / 2, d / 2), mat, 2);
    m.position.set(x, y, z);
    return peca(m);
  };
  const cil = (
    h: number,
    r0: number,
    r1: number,
    cor: string | StandardMaterial,
    x: number,
    y: number,
    z: number,
    brilho = 0.3,
  ) => {
    if (soBlocos) return FALSO;
    const mat = typeof cor === 'string' ? pl.cor(cor, brilho) : cor;
    const m = cilindro('esb80', scene, h, r0, r1, mat);
    m.position.set(x, y, z);
    return peca(m);
  };
  const bola = (
    r: number,
    cor: string | StandardMaterial,
    x: number,
    y: number,
    z: number,
    br = 0.4,
  ) => {
    if (soBlocos) return FALSO;
    const mat = typeof cor === 'string' ? pl.cor(cor, br) : cor;
    const m = esfera('esb80', scene, r, mat);
    m.position.set(x, y, z);
    return peca(m);
  };
  const placa = (
    perfil: Array<[number, number]>,
    esp: number,
    mat: StandardMaterial,
    x: number,
    y: number,
    z: number,
    rotY = 0,
  ) => {
    if (soBlocos) return FALSO;
    const m = new Mesh('esb80-placa', scene);
    dadosPlaca(perfil, esp).applyToMesh(m);
    m.material = mat;
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    return peca(m);
  };
  /** Tubo entre dois pontos (treliça, corrimão, haste). */
  const tubo = (a: V3, b: V3, r: number, cor: string | StandardMaterial) => {
    if (soBlocos) return FALSO;
    const va = new Vector3(...a);
    const vb = new Vector3(...b);
    const d = vb.subtract(va);
    const m = cil(d.length(), r, r, cor, 0, 0, 0, 0.5);
    m.position.copyFrom(va.add(d.scale(0.5)));
    const eixo = d.normalize();
    const up = new Vector3(0, 1, 0);
    const ang = Math.acos(Math.max(-1, Math.min(1, Vector3.Dot(up, eixo))));
    const giro = Vector3.Cross(up, eixo);
    if (giro.length() > 1e-6) m.rotate(giro.normalize(), ang);
    else if (ang > 3) m.rotation.x = Math.PI;
    return m;
  };
  const textura = (w: number, h: number, pintar: (g: CanvasRenderingContext2D) => void) => {
    const t = new DynamicTexture('esb80-tex', { width: w, height: h }, scene, true);
    pintar(t.getContext() as unknown as CanvasRenderingContext2D);
    t.update();
    return t;
  };
  /** Um quadro com desenho (pôster, tela do fliperama): plano de luz própria ou de plástico. */
  const quadro = (
    w: number,
    h: number,
    tex: DynamicTexture,
    x: number,
    y: number,
    z: number,
    rotY: number,
    luz = false,
  ) => {
    if (soBlocos) return FALSO;
    const mat = new StandardMaterial('esb80-quadro', scene);
    if (luz) {
      mat.disableLighting = true;
      mat.emissiveTexture = tex;
    } else {
      mat.diffuseTexture = tex;
      mat.emissiveColor = new Color3(0.25, 0.25, 0.25);
      mat.specularColor = new Color3(0, 0, 0);
    }
    const m = MeshBuilder.CreatePlane('esb80-quadro', { width: w, height: h }, scene);
    m.material = mat;
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    return peca(m);
  };

  // ---------------------------------------------------------------- moradores (o boneco de verdade)
  type Look = {
    corpo: 'feminino' | 'masculino';
    pele: number;
    cabelo: number;
    corCabelo: string;
    peito: string;
    manga?: string;
    camiseta?: string;
    calca: string;
    sapato: string;
    extras?: (p: PlanoBoneco) => Peca[];
    /** Juba de roqueiro: volume extra de cabelo atrás e dos lados. */
    juba?: boolean;
    jubaGrande?: boolean;
  };
  const bonecos: {
    raiz: TransformNode;
    pose: Partial<Record<Junta, V3>>;
    base: V3;
    prefixo: string;
  }[] = [];
  const pc = (
    nome: string,
    junta: Junta,
    forma: Peca['forma'],
    tamanho: V3,
    pos: V3,
    cor: string,
    extra: Partial<Peca> = {},
  ): Peca => ({ nome, junta, forma, tamanho, pos, cor, brilho: 0.35, ...extra });
  /** Faixa no braço (as dos roqueiros), munhequeira de tachinhas, faixa na testa, polainas. */
  const faixaBraco = (cor: string): Peca[] =>
    (['bracoE', 'bracoD'] as Junta[]).map((j) =>
      pc(`${j}-faixa`, j, 'caixa', [0.155, 0.055, 0.165], [0, -0.06, 0], cor, { raio: 0.025 }),
    );
  const munhequeira = (cor: string, tacha = '#e6e8f0'): Peca[] =>
    (['bracoE', 'bracoD'] as Junta[]).flatMap((j) => [
      pc(`${j}-munheca`, j, 'caixa', [0.16, 0.07, 0.17], [0, -0.2, 0], cor, { raio: 0.025 }),
      ...[-0.045, 0, 0.045].map((dx, i) =>
        pc(`${j}-tacha${i}`, j, 'esfera', [0.028, 0.028, 0.02], [dx, -0.2, 0.09], tacha, {
          brilho: 0.9,
        }),
      ),
    ]);
  const testa = (cor: string, y = 0.14): Peca[] => [
    pc('faixa-testa', 'cabeca', 'caixa', [0.745, 0.05, 0.675], [0, y, 0.0], cor, { raio: 0.02 }),
  ];
  const polainas = (cor: string): Peca[] =>
    (['pernaE', 'pernaD'] as Junta[]).flatMap((j) =>
      [-0.13, -0.18].map((y, i) =>
        pc(`${j}-polaina${i}`, j, 'caixa', [0.2, 0.055, 0.21], [0, y, 0], cor, { raio: 0.03 }),
      ),
    );
  const tenisCanoAlto = (cor: string, sola = '#fff6e8'): Peca[] =>
    (['pernaE', 'pernaD'] as Junta[]).flatMap((j) => [
      pc(`${j}-cano`, j, 'caixa', [0.2, 0.06, 0.22], [0, -0.215, 0.0], cor, { raio: 0.03 }),
      pc(`${j}-sola`, j, 'caixa', [0.23, 0.04, 0.3], [0, -0.33, 0.035], sola, { raio: 0.015 }),
      pc(`${j}-cadarco`, j, 'caixa', [0.08, 0.1, 0.02], [0, -0.22, 0.115], sola, { raio: 0.01 }),
    ]);
  /** Tachinhas no ombro da jaqueta e a gola levantada. */
  const jaquetaTachas = (couro: string, friso = couro): Peca[] => [
    pc('gola-alta', 'tronco', 'caixa', [0.5, 0.12, 0.38], [0, 0.44, -0.01], friso, { raio: 0.04 }),
    pc('lapela-e', 'tronco', 'caixa', [0.09, 0.32, 0.02], [-0.12, 0.25, 0.18], friso, {
      rot: [0, 0, -0.2],
      raio: 0.02,
    }),
    pc('lapela-d', 'tronco', 'caixa', [0.09, 0.32, 0.02], [0.12, 0.25, 0.18], friso, {
      rot: [0, 0, 0.2],
      raio: 0.02,
    }),
    ...(['bracoE', 'bracoD'] as Junta[]).flatMap((j) =>
      [0, 1, 2, 3].map((i) =>
        pc(
          `${j}-tachaombro${i}`,
          j,
          'esfera',
          [0.035, 0.035, 0.03],
          [i % 2 ? 0.035 : -0.035, 0.035, i < 2 ? 0.05 : -0.05],
          '#eef0f8',
          { brilho: 0.95 },
        ),
      ),
    ),
    ...[-0.17, 0.17].flatMap((x) =>
      [0.1, 0.18, 0.26].map((y, i) =>
        pc(
          `tacha-peito${x}${i}`,
          'tronco',
          'esfera',
          [0.03, 0.03, 0.018],
          [x, y, 0.178],
          '#eef0f8',
          {
            brilho: 0.95,
          },
        ),
      ),
    ),
  ];
  /** Remendos nas costas (raio, estrela, coração): o colete de batalha que a plateia vê. */
  const remendosCostas = (fundo: string): Peca[] => [
    pc('costas-colete', 'tronco', 'caixa', [0.4, 0.36, 0.02], [0, 0.22, -0.178], fundo, {
      raio: 0.02,
    }),
    pc('costas-raio', 'tronco', 'placa', [0.16, 0.16, 0.014], [0, 0.26, -0.19], '#ffe14a', {
      perfil: raioPerfil(0.11),
    }),
    pc('costas-estrela', 'tronco', 'placa', [0.08, 0.08, 0.014], [-0.12, 0.12, -0.19], '#e8302a', {
      perfil: estrelaPerfil(0.05),
    }),
    pc('costas-coracao', 'tronco', 'esfera', [0.035, 0.03, 0.01], [0.12, 0.13, -0.19], '#ff5a7a'),
  ];
  /** Remendos (estrela, raio) no colete de brim. */
  const remendos = (): Peca[] => [
    pc('remendo-estrela', 'tronco', 'placa', [0.1, 0.1, 0.012], [-0.13, 0.27, 0.178], '#ffe14a', {
      perfil: estrelaPerfil(0.06),
    }),
    pc('remendo-raio', 'tronco', 'placa', [0.1, 0.1, 0.012], [0.13, 0.2, 0.178], '#3a9cff', {
      perfil: raioPerfil(0.07),
    }),
    pc('remendo-quadro', 'tronco', 'caixa', [0.09, 0.07, 0.012], [0.12, 0.33, 0.176], '#e8302a', {
      raio: 0.01,
    }),
  ];
  /**
   * Cabelo comprido e LISO dos roqueiros (rodada 3, pedido do dono): uma cortina reta atrás, na
   * largura da cabeça, caindo além dos ombros; laterais retas; pontas em mechas separadas; topo
   * liso e franja reta. Nunca mais largo que a cabeça: o boneco vem primeiro, o cabelo é detalhe.
   * Grande = o do vocalista (mais comprido, não mais largo).
   */
  const jubaPecas = (cor: string, grande = false): Peca[] => {
    const l: Peca[] = [];
    const comp = grande ? 0.78 : 0.45;
    const bl = (n: string, t: V3, p: V3, raio = 0.05, c = cor) =>
      l.push(pc(`juba-${n}`, 'cabeca', 'caixa', t, p, c, { raio, brilho: 0.5 }));
    const h = 0.5 + comp;
    bl('costas', [0.74, h, 0.12], [0, 0.25 - h / 2, -0.36], 0.05);
    bl(
      'reflexo',
      [0.05, h * 0.7, 0.02],
      [0.16, 0.25 - h * 0.4, -0.425],
      0.01,
      misturarCor(cor, '#ffffff', 0.22),
    );
    for (const lado of [-1, 1]) {
      const hl = 0.42 + comp * 0.55;
      bl(`lado${lado}`, [0.07, hl, 0.44], [lado * 0.385, 0.2 - hl / 2, -0.1], 0.03);
    }
    [-0.24, 0, 0.24].forEach((x, i) =>
      bl(
        `mecha${i}`,
        [0.21, 0.2, 0.1],
        [x + (i - 1) * 0.02, 0.25 - h - 0.06 - (i === 1 ? 0.06 : 0), -0.36],
        0.04,
      ),
    );
    bl('topo', [0.78, 0.14, 0.72], [0, 0.37, -0.02], 0.06);
    bl('franja', [0.64, 0.11, 0.06], [0, 0.27, 0.33], 0.03);
    return l;
  };
  function misturarCor(a: string, b: string, t: number): string {
    const pa = parseInt(a.slice(1), 16);
    const pb = parseInt(b.slice(1), 16);
    const c = [16, 8, 0].map((sh) =>
      Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t),
    );
    return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  }
  function morador(
    nome: string,
    look: Look,
    x: number,
    y: number,
    z: number,
    yaw: number,
    pose: Partial<Record<Junta, V3>> = {},
  ) {
    if (soBlocos) return null;
    const a: Aparencia = {
      ...aparenciaPadrao(look.corpo === 'feminino' ? 'herbolaria' : 'andarilho'),
      corpo: look.corpo,
      pele: look.pele,
      cabeloEstilo: look.juba ? 0 : 2,
      cabeloCor: look.cabelo,
      roupaEstilo: 2,
      acessorio: 'nenhum',
    };
    const ajustar = (p: PlanoBoneco): PlanoBoneco => {
      for (const q of p.pecas) {
        if (q.nome === 'peito' || q.nome.endsWith('-ombro') || q.nome.endsWith('-manga'))
          q.cor =
            q.nome.endsWith('-manga') || q.nome.endsWith('-ombro')
              ? (look.manga ?? look.peito)
              : look.peito;
        if (q.nome === 'camiseta' && look.camiseta) q.cor = look.camiseta;
        if (q.nome === 'gola') q.cor = look.manga ?? look.peito;
        if (q.nome.endsWith('-punho')) q.cor = look.manga ?? look.peito;
        if (q.nome.endsWith('-perna') || q.nome === 'quadril') q.cor = look.calca;
        if (q.nome.endsWith('-sapato')) q.cor = look.sapato;
        if (['cabelo', 'nuca', 'lado-1', 'lado1', 'costas'].includes(q.nome))
          q.cor = look.corCabelo;
      }
      if (look.juba) p.pecas.push(...jubaPecas(look.corCabelo, !!look.jubaGrande));
      if (look.extras) p.pecas.push(...look.extras(p));
      return p;
    };
    const b = criarBoneco(scene, a, `personagem80-${nome}`, ajustar, true, true);
    b.aplicarPose({
      bracoDireito: 0,
      bracoEsquerdo: 0,
      pernaDireita: 0,
      pernaEsquerda: 0,
      tronco: 0,
      cabeca: 0,
    });
    b.posicionar(x, y, z, yaw);
    b.definirLuz(1);
    bonecos.push({ raiz: b.raiz, pose, base: [x, y, z], prefixo: `personagem80-${nome}` });
    aplicarPoseFixa(`personagem80-${nome}`, pose);
    return b;
  }
  const nos = new Map<string, TransformNode>();
  function aplicarPoseFixa(prefixo: string, pose: Partial<Record<Junta, V3>>) {
    for (const [j, r] of Object.entries(pose)) {
      const k = `${prefixo}-junta-${j}`;
      let no = nos.get(k);
      if (!no || no.isDisposed()) {
        no = scene.getTransformNodeByName(k) ?? undefined;
        if (no) nos.set(k, no);
      }
      if (no && r) no.rotation.set(r[0], r[1], r[2]);
    }
  }

  // os looks (arquétipos da época, de brinquedo: nenhum é pessoa de verdade)
  const VOCALISTA: Look = {
    corpo: 'masculino',
    pele: 0,
    cabelo: 2,
    corCabelo: '#1c1a20',
    peito: '#2a2930',
    manga: '#2a2930',
    camiseta: '#e8302a',
    calca: '#25407a',
    sapato: '#fff6e8',
    juba: true,
    jubaGrande: true,
    extras: () => [
      ...jaquetaTachas('#2a2930', '#2f8cff'),
      ...remendosCostas('#3a6fb8'),
      ...faixaBraco('#e8302a'),
      ...munhequeira('#2a2930'),
      ...testa('#e8302a'),
      ...tenisCanoAlto('#e8302a'),
      // a listra branca de lado na calça justa (uma cor só)
      ...(['pernaE', 'pernaD'] as Junta[]).map((j, i) =>
        pc(`${j}-listra`, j, 'caixa', [0.02, 0.2, 0.05], [i ? 0.087 : -0.087, -0.1, 0], '#fff6e8', {
          raio: 0.008,
        }),
      ),
      // o microfone erguido na mão direita (cabo escuro, grade cinza para cima)
      pc('mic-cabo', 'maoD', 'cilindro', [0.18, 0.03, 0.045], [0, -0.09, 0.0], '#2e2d36'),
      pc('mic-anel', 'maoD', 'cilindro', [0.03, 0.06, 0.06], [0, -0.18, 0.0], '#e6e8f0', {
        brilho: 0.9,
      }),
      pc('mic-cabeca', 'maoD', 'esfera', [0.075, 0.075, 0.075], [0, -0.23, 0.0], '#6a7088', {
        brilho: 0.7,
      }),
      pc('mic-grade', 'maoD', 'esfera', [0.065, 0.078, 0.078], [0, -0.235, 0.0], '#9aa0b4', {
        brilho: 0.9,
      }),
    ],
  };
  const GUITARRISTA: Look = {
    corpo: 'feminino',
    pele: 6,
    cabelo: 6,
    corCabelo: '#f0d27a',
    peito: '#3a6fb8',
    manga: '#2a5ad8',
    camiseta: '#2a5ad8',
    calca: '#e8302a',
    sapato: '#2e2d36',
    juba: true,
    extras: () => [
      // colete de brim aberto por cima da camiseta roxa, com remendos
      ...remendos(),
      ...remendosCostas('#3a6fb8'),
      ...faixaBraco('#3a9cff'),
      ...munhequeira('#2e2d36'),
      ...tenisCanoAlto('#2e2d36', '#ffe14a'),
    ],
  };
  const ROADIE: Look = {
    corpo: 'masculino',
    pele: 3,
    cabelo: 0,
    corCabelo: '#1e1a22',
    peito: '#2e2d36',
    manga: '#2e2d36',
    camiseta: '#ffe14a',
    calca: '#5a6a3a',
    sapato: '#6a4a2a',
    extras: () => [
      // boné virado para trás e o fone de técnico de palco, a fita crepe no cinto
      pc('bone-copa', 'cabeca', 'caixa', [0.78, 0.2, 0.72], [0, 0.36, 0], '#ffe14a', {
        raio: 0.09,
      }),
      pc('bone-aba', 'cabeca', 'caixa', [0.42, 0.04, 0.24], [0, 0.29, -0.44], '#ffe14a', {
        raio: 0.02,
      }),
      pc('fone-arco', 'cabeca', 'caixa', [0.86, 0.04, 0.08], [0, 0.22, 0.02], '#3d3c48', {
        raio: 0.02,
      }),
      pc('fone-e', 'cabeca', 'cilindro', [0.08, 0.1, 0.1], [-0.42, -0.02, 0], '#3d3c48', {
        rot: [0, 0, Math.PI / 2],
      }),
      pc('fone-d', 'cabeca', 'cilindro', [0.08, 0.1, 0.1], [0.42, -0.02, 0], '#3d3c48', {
        rot: [0, 0, Math.PI / 2],
      }),
      pc('fone-haste', 'cabeca', 'caixa', [0.03, 0.03, 0.22], [0.42, -0.1, 0.16], '#3d3c48', {
        rot: [0, -0.4, 0],
      }),
      pc('fita', 'tronco', 'cilindro', [0.06, 0.08, 0.08], [0.24, -0.03, 0.06], '#e8d8a8', {
        rot: [0, 0, Math.PI / 2],
      }),
    ],
  };
  const DANCARINA: Look = {
    corpo: 'feminino',
    pele: 2,
    cabelo: 0,
    corCabelo: '#2a1a14',
    peito: '#ff3fae',
    manga: '#ff3fae',
    camiseta: '#ff8fd0',
    calca: '#1a1822',
    sapato: '#fff6e8',
    juba: true,
    extras: () => [...testa('#16f2e0', 0.16), ...polainas('#16f2e0')],
  };
  const PATINADOR: Look = {
    corpo: 'masculino',
    pele: 7,
    cabelo: 3,
    corCabelo: '#c9a45c',
    peito: '#2f8cff',
    manga: '#fff6e8',
    camiseta: '#2f8cff',
    calca: '#1d3a8a',
    sapato: '#fff6e8',
    extras: () => [
      pc('viseira', 'cabeca', 'caixa', [0.82, 0.08, 0.3], [0, 0.2, 0.36], '#ff8a2a', {
        raio: 0.03,
        rot: [-0.25, 0, 0],
      }),
      ...(['pernaE', 'pernaD'] as Junta[]).flatMap((j) => [
        pc(`${j}-joelheira`, j, 'caixa', [0.2, 0.1, 0.06], [0, -0.04, 0.09], '#ff8a2a', {
          raio: 0.03,
        }),
        pc(`${j}-patins`, j, 'caixa', [0.22, 0.16, 0.3], [0, -0.25, 0.03], '#fff6e8', {
          raio: 0.04,
        }),
        pc(`${j}-base`, j, 'caixa', [0.18, 0.04, 0.32], [0, -0.35, 0.03], '#3d3c48', {
          raio: 0.01,
        }),
        ...[-0.09, 0.15].map((dz, i) =>
          pc(`${j}-roda${i}`, j, 'cilindro', [0.07, 0.06, 0.06], [0, -0.39, dz], '#e8302a', {
            rot: [0, 0, Math.PI / 2],
          }),
        ),
      ]),
    ],
  };
  const LANCHE: Look = {
    corpo: 'feminino',
    pele: 4,
    cabelo: 0,
    corCabelo: '#1e1a22',
    peito: '#e8402f',
    manga: '#fff6e8',
    camiseta: '#fff6e8',
    calca: '#2a3a6a',
    sapato: '#2e2d36',
    extras: () => [
      pc('viseira-lanche', 'cabeca', 'caixa', [0.8, 0.1, 0.34], [0, 0.2, 0.34], '#e8402f', {
        raio: 0.03,
        rot: [-0.2, 0, 0],
      }),
      pc('avental', 'tronco', 'caixa', [0.4, 0.42, 0.02], [0, 0.08, 0.18], '#fff6e8', {
        raio: 0.02,
      }),
    ],
  };
  const LOOKS = { VOCALISTA, GUITARRISTA, ROADIE, DANCARINA, PATINADOR, LANCHE };

  // ---------------------------------------------------------------- peças do palco
  const ferro = '#d4d8e2';
  /** Torre de treliça quadrada (4 pernas e as diagonais). */
  function torre(x: number, z: number, y0: number, alt: number, lado = 1.4) {
    const h = lado / 2;
    const cantos: [number, number][] = [
      [-h, -h],
      [h, -h],
      [h, h],
      [-h, h],
    ];
    for (const [dx, dz] of cantos)
      tubo([x + dx, y0, z + dz], [x + dx, y0 + alt, z + dz], 0.07, ferro);
    for (let y = y0; y < y0 + alt - 0.1; y += lado) {
      for (let i = 0; i < 4; i++) {
        const [ax, az] = cantos[i];
        const [bx, bz] = cantos[(i + 1) % 4];
        tubo([x + ax, y, z + az], [x + bx, Math.min(y0 + alt, y + lado), z + bz], 0.04, ferro);
        tubo([x + ax, y, z + az], [x + bx, y, z + bz], 0.04, ferro);
      }
    }
  }
  /** Viga de treliça (3 tubos e os zigue-zagues) de a até b, na mesma altura. */
  function viga(a: V3, b: V3) {
    const [ax, ay, az] = a;
    const [bx, , bz] = b;
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 1.2));
    tubo([ax, ay, az], [bx, ay, bz], 0.06, ferro);
    tubo([ax, ay + 0.7, az], [bx, ay + 0.7, bz], 0.06, ferro);
    for (let i = 0; i < n; i++) {
      const t0 = i / n;
      const t1 = (i + 1) / n;
      tubo(
        [ax + (bx - ax) * t0, ay + (i % 2 ? 0.7 : 0), az + (bz - az) * t0],
        [ax + (bx - ax) * t1, ay + (i % 2 ? 0 : 0.7), az + (bz - az) * t1],
        0.035,
        ferro,
      );
    }
  }
  const holofotes: { no: TransformNode; base: number; fase: number; lente: Mesh; luz: Mesh }[] = [];
  /** Holofote pendurado (lata, lente que acende e o feixe de luz em cone). */
  function holofote(x: number, y: number, z: number, cor: string, fase: number) {
    if (soBlocos) return;
    const no = new TransformNode('esb80-holofote', scene);
    no.position.set(x, y, z);
    const lata = cilindro('esb80-lata', scene, 0.7, 0.26, 0.32, pl.cor('#2e2d36', 0.6));
    lata.parent = no;
    lata.position.y = -0.3;
    const lente = cilindro('esb80-lente', scene, 0.04, 0.29, 0.29, neon(cor, 0.3));
    lente.parent = no;
    lente.position.y = -0.66;
    const luz = MeshBuilder.CreateCylinder(
      'esb80-feixe',
      { height: 11, diameterTop: 0.45, diameterBottom: 2.6, tessellation: 18, cap: 0 },
      scene,
    );
    luz.material = feixeDegrade(cor, 0.5);
    luz.parent = no;
    luz.position.y = -6.1;
    luz.isPickable = false;
    luz.setEnabled(false);
    pecas.push(lata, lente, luz);
    holofotes.push({ no, base: (fase % 2 ? 1 : -1) * 0.35, fase, lente, luz });
  }
  /** Pilha de amplificadores (caixas pretas com tela de pano, botões dourados). */
  const amps: { tela: Mesh; cor: string }[] = [];
  function pilhaAmp(x: number, y: number, z: number, cor: string, andares = 3) {
    for (let k = 0; k < andares; k++) {
      const yy = y + 0.6 + k * 1.22;
      caixa(1.9, 1.18, 1.0, '#24232b', x, yy, z, 0.08, 0.5);
      caixa(1.7, 0.9, 0.04, '#3d3c48', x, yy - 0.06, z + 0.51, 0.04, 0.1);
      if (k === andares - 1) {
        caixa(1.86, 0.16, 0.06, '#c9a24a', x, yy + 0.47, z + 0.5, 0.03, 0.8);
        for (let i = 0; i < 5; i++)
          bola(0.045, '#ffe7a0', x - 0.6 + i * 0.3, yy + 0.47, z + 0.55, 0.9);
      }
      const t = caixa(1.5, 0.08, 0.04, neon(cor, 0.25), x, yy - 0.42, z + 0.53, 0.02);
      if (t !== FALSO) amps.push({ tela: t, cor });
    }
  }
  /** Bateria de dois bumbos (pele branca com a estrela), tambores e pratos dourados. */
  function bateria(x: number, y: number, z: number) {
    for (const dx of [-0.75, 0.75]) {
      const b = cil(0.9, 0.78, 0.78, '#e8402f', x + dx, y + 0.8, z, 0.6);
      b.rotation.x = Math.PI / 2;
      const pele = cil(0.05, 0.7, 0.7, '#fff6e8', x + dx, y + 0.8, z + 0.47, 0.3);
      pele.rotation.x = Math.PI / 2;
      placa(estrelaPerfil(0.36), 0.04, pl.cor('#ffe14a', 0.6), x + dx, y + 0.8, z + 0.51);
      cil(0.06, 0.8, 0.8, '#c9cdd6', x + dx, y + 0.8, z + 0.45, 0.9).rotation.x = Math.PI / 2;
    }
    for (const [dx, dy, r] of [
      [-0.55, 1.75, 0.34],
      [0.55, 1.75, 0.34],
      [-1.5, 1.2, 0.42],
    ] as const) {
      const t = cil(0.42, r, r, '#e8402f', x + dx, y + dy, z - 0.2, 0.6);
      t.rotation.x = 0.35;
      cil(0.03, r * 0.95, r * 0.95, '#fff6e8', x + dx, y + dy + 0.22, z - 0.12, 0.3).rotation.x =
        0.35;
    }
    for (const [dx, h] of [
      [-1.7, 2.4],
      [1.6, 2.6],
      [1.1, 2.1],
    ] as const) {
      tubo([x + dx, y, z - 0.4], [x + dx, y + h, z - 0.4], 0.035, '#c9cdd6');
      const p = cil(0.04, 0.6, 0.62, '#f2c24a', x + dx, y + h, z - 0.4, 0.95);
      p.rotation.z = dx > 0 ? -0.2 : 0.2;
    }
    caixa(0.6, 0.5, 0.6, '#3d3c48', x, y + 0.6, z - 1.3, 0.2);
  }
  /** A guitarra em V de brinquedo (corpo rosa-choque, braço, cabeça pontuda). */
  function guitarraV(x: number, y: number, z: number, rotZ: number, rotY = 0) {
    if (soBlocos) return;
    const no = new TransformNode('esb80-guitarra', scene);
    no.position.set(x, y, z);
    no.rotation.set(0, rotY, rotZ);
    const corpo = new Mesh('esb80-guitarra-corpo', scene);
    // o corpo em raio gordinho (forma inventada aqui, nada de guitarra de marca)
    dadosPlaca(
      [
        [-0.1, 0.12],
        [0.34, 0.12],
        [0.06, -0.2],
        [0.42, -0.2],
        [-0.22, -0.78],
        [-0.04, -0.34],
        [-0.38, -0.34],
      ],
      0.14,
    ).applyToMesh(corpo);
    corpo.material = pl.cor('#e8302a', 0.8);
    corpo.parent = no;
    const braco = caixaArredondada(
      'esb80-braco',
      scene,
      0.09,
      0.95,
      0.06,
      0.02,
      pl.cor('#f2c27a', 0.5),
      2,
    );
    braco.parent = no;
    braco.position.y = 0.55;
    const cab = new Mesh('esb80-guitarra-cab', scene);
    dadosPlaca(
      [
        [-0.07, 0],
        [0.08, 0],
        [0.14, 0.28],
        [-0.03, 0.2],
      ],
      0.07,
    ).applyToMesh(cab);
    cab.material = pl.cor('#2e2d36', 0.6);
    cab.parent = no;
    cab.position.y = 1.0;
    const est = new Mesh('esb80-guitarra-estrela', scene);
    dadosPlaca(estrelaPerfil(0.11), 0.14).applyToMesh(est);
    est.material = pl.cor('#ffe14a', 0.7);
    est.parent = no;
    est.position.set(0.02, -0.26, 0);
    pecas.push(corpo, braco, cab, est);
  }
  /** O teclado no pedestal (azul-elétrico, teclas brancas e pretas). */
  function teclado(x: number, y: number, z: number) {
    tubo([x - 0.4, y, z + 0.3], [x + 0.4, y + 1.1, z - 0.3], 0.04, '#3d3c48');
    tubo([x + 0.4, y, z + 0.3], [x - 0.4, y + 1.1, z - 0.3], 0.04, '#3d3c48');
    const t = caixa(1.6, 0.14, 0.5, '#2f7fff', x, y + 1.2, z, 0.05, 0.7);
    t.rotation.x = -0.15;
    caixa(1.4, 0.04, 0.24, '#fff6e8', x, y + 1.29, z + 0.08, 0.01, 0.4).rotation.x = -0.15;
    for (let i = 0; i < 9; i++)
      if (i % 7 !== 2 && i % 7 !== 6)
        caixa(
          0.07,
          0.05,
          0.12,
          '#2e2d36',
          x - 0.62 + i * 0.155,
          y + 1.32,
          z + 0.02,
          0.01,
        ).rotation.x = -0.15;
  }
  /** O pedestal do microfone. */
  function pedestal(x: number, y: number, z: number) {
    tubo([x, y, z], [x, y + 1.45, z], 0.03, '#c9cdd6');
    tubo([x, y + 1.45, z], [x, y + 1.6, z + 0.25], 0.03, '#c9cdd6');
    for (const a of [0, 2.1, 4.2])
      tubo([x, y + 0.02, z], [x + Math.cos(a) * 0.35, y, z + Math.sin(a) * 0.35], 0.025, '#c9cdd6');
  }
  /** O estojo de instrumento no chão (o que a criança acha na missão), com o brilho em cima. */
  const estojos: Mesh[] = [];
  function estojo(x: number, y: number, z: number, rot: number) {
    const m = caixa(1.1, 0.3, 0.55, '#3d3c48', x, y + 0.15, z, 0.12, 0.6);
    m.rotation.y = rot;
    const f = caixa(1.12, 0.06, 0.1, '#ffe14a', x, y + 0.2, z, 0.02, 0.8);
    f.rotation.y = rot;
    const est = placa(raioPerfil(0.2), 0.03, neon('#e8302a', 0.8), x, y + 0.31, z);
    est.rotation.x = Math.PI / 2;
    const brilho = placa(estrelaPerfil(0.22, 0.08), 0.02, neon('#fff2a0', 1.2), x, y + 1.0, z);
    if (brilho !== FALSO) estojos.push(m, f, est, brilho);
  }
  /** Faíscas de brinquedo (chafariz de estrelinhas que sobe e cai, frio e sem fogo). */
  const faiscas: { m: Mesh; x: number; y: number; z: number; v: number; f: number }[] = [];
  function chafariz(x: number, y: number, z: number) {
    if (soBlocos) return;
    caixa(0.5, 0.3, 0.5, '#3d3c48', x, y + 0.15, z, 0.06);
    for (let i = 0; i < 26; i++) {
      const m = new Mesh('esb80-faisca', scene);
      dadosPlaca(estrelaPerfil(0.11, 0.045), 0.01).applyToMesh(m);
      m.material = neon(i % 3 ? '#fff2a0' : '#ffd23d', 0.9);
      m.billboardMode = Mesh.BILLBOARDMODE_ALL;
      m.setEnabled(false);
      faiscas.push({ m, x, y: y + 0.3, z, v: 4.5 + hash2(i, 3, 7) * 2.5, f: hash2(i, 5, 9) });
      pecas.push(m);
    }
  }
  const estouro: { m: Mesh; c: Vector3; d: Vector3 }[] = [];
  const lhamasNos: TransformNode[] = [];
  const confetes: { m: Mesh; x0: number; z0: number; v: number; f: number; giro: number }[] = [];
  const fumaca: Mesh[] = [];

  // ---------------------------------------------------------------- o contexto do bairro (rodada 3)
  const ctxBairro: CtxBairro & { luzesRua?: Mesh[] } = {
    X: (x) => O.ox + x,
    Z: (z) => O.oz + z,
    get Y() {
      return O.y;
    },
    soPecas: () => soPecas,
    por,
    caixa,
    cil,
    bola,
    placa,
    tubo,
    textura,
    quadro,
    neon,
    cor: (hex, brilho = 0.3, alfa = 1) => pl.cor(hex, brilho, alfa),
    // rodada 3, regra do dono: nada de liso redondo no bairro (barra quadrada, cubo, coluna quadrada)
    barra(a, b, lado, cor) {
      if (soBlocos) return FALSO;
      const va = new Vector3(...a);
      const vb = new Vector3(...b);
      const d = vb.subtract(va);
      const m = caixa(
        lado * 2,
        d.length(),
        lado * 2,
        cor,
        0,
        0,
        0,
        Math.min(0.02, lado * 0.3),
        0.5,
      );
      m.position.copyFrom(va.add(d.scale(0.5)));
      const eixo = d.normalize();
      const up = new Vector3(0, 1, 0);
      const ang = Math.acos(Math.max(-1, Math.min(1, Vector3.Dot(up, eixo))));
      const giro = Vector3.Cross(up, eixo);
      if (giro.length() > 1e-6) m.rotate(giro.normalize(), ang);
      else if (ang > 3) m.rotation.x = Math.PI;
      return m;
    },
    cubo: (r, cor, x, y, z, br = 0.4) =>
      caixa(r * 2, r * 2, r * 2, cor, x, y, z, Math.min(0.05, r * 0.25), br),
    coluna: (h, r0, r1, cor, x, y, z, br = 0.3) => {
      const r = Math.max(r0, r1);
      return caixa(r * 2, h, r * 2, cor, x, y, z, Math.min(0.04, r * 0.2), br);
    },
    matTextura(tex) {
      const m = new StandardMaterial('esb80-tecido', scene);
      m.diffuseTexture = tex;
      m.specularColor = new Color3(0.05, 0.05, 0.05);
      m.emissiveColor = new Color3(0.25, 0.25, 0.25);
      return m;
    },
    grupo(x, y, z, rotY, fazer) {
      if (soBlocos) {
        fazer();
        return null;
      }
      const no = new TransformNode('esb80-grupo', scene);
      no.position.set(x, y, z);
      no.rotation.y = rotY;
      const antes = pecas.length;
      fazer();
      for (let i = antes; i < pecas.length; i++) if (!pecas[i].parent) pecas[i].parent = no;
      return no;
    },
    morador: (nome, look, x, y, z, yaw, pose) => morador(nome, look as Look, x, y, z, yaw, pose),
    pc,
    looks: LOOKS as unknown as Record<string, Record<string, unknown>>,
    estrela: (r, ri) => estrelaPerfil(r, ri),
    raio: (k) => raioPerfil(k),
    van,
    lhama,
    estojo,
    torre,
    get pontos() {
      return pontos;
    },
    rodas: [],
  };

  // ---------------------------------------------------------------- montar
  const pontos: Record<string, V3> = {};
  let fase: 0 | 1 | 2 | 3 = 0;
  const showPecas: Mesh[] = [];
  const bandaPecas: TransformNode[] = [];
  function montar() {
    /** A coluna já chegou (tem chão de pedra em algum lugar lá embaixo)? */
    const vistas = new Map<number, boolean>();
    const carregada = (x: number, z: number) => {
      const k = x * 100003 + z;
      const v = vistas.get(k);
      if (v !== undefined) return v;
      let r = false;
      for (let y = 8; y < 60 && !r; y += 6) if ((e.bloco!(x, y, z) ?? 0) !== 0) r = true;
      vistas.set(k, r);
      return r;
    };
    const eb = (x: number, y: number, z: number) =>
      carregada(x, z) ? e.bloco!(x, y, z) : (e.blocoGerado?.(x, y, z) ?? 0);
    const [px, , pz] = e.posicao!;
    const ox = Math.floor(px) - 92;
    // o bairro fica 32 blocos ao norte do jogador: a estrutura rara protegida deste mundo cai no
    // fundo do bairro, atrás das casas, e não dentro da Casa anos 80
    const oz = Math.floor(pz) - 40;
    const W = 180,
      D = 150,
      M = 40;
    const naoChao = new Set<number>([
      Bloco.FOLHAGEM,
      Bloco.FOLHAS_BETULA,
      Bloco.FOLHAS_PINHO,
      Bloco.FOLHAS_LANTERNA,
      Bloco.FOLHAS_OUTONO,
      Bloco.MADEIRA_RETORCIDA,
      Bloco.TRONCO_BETULA,
      Bloco.TRONCO_PINHO,
      Bloco.TRONCO_LANTERNA,
      Bloco.GRAMA_ALTA,
      Bloco.FLOR,
      Bloco.ARBUSTO_FRUTINHAS,
      Bloco.NEVE,
    ]);
    const alt: number[] = [];
    for (let x = ox; x < ox + W; x += 4)
      for (let z = oz; z < oz + D; z += 4)
        for (let y = 120; y > 1; y--) {
          const b = eb(x, y, z);
          if (b && !naoChao.has(b)) {
            alt.push(y);
            break;
          }
        }
    alt.sort((a, b) => a - b);
    const Y = Math.max(63, alt[Math.floor(alt.length / 2)] ?? 64);
    O = { ox, oz, y: Y };
    for (let x = ox - M; x < ox + W + M; x++)
      for (let z = oz - M; z < oz + D + M; z++) {
        for (let y = Y + 1; y < Math.min(127, Y + 60); y++) if (eb(x, y, z)) por(x, y, z, Bloco.AR);
        for (let y = Y - 1; y > Y - 30; y--) {
          const b = eb(x, y, z);
          if (b && b !== Bloco.AGUA && !naoChao.has(b)) break;
          por(x, y, z, Bloco.TERRA);
        }
        por(x, Y, z, Bloco.TERRA_MUSGOSA);
      }
    construir();
    enviar();
    // o terreno que chega depois (chunk que ainda não tinha carregado) é limpo de novo: nada de
    // morro da roça dentro do bairro
    const limparSobras = () => {
      for (let x = ox - M; x < ox + W + M; x++)
        for (let z = oz - M; z < oz + D + M; z++) {
          vistas.delete(x * 100003 + z);
          if (!carregada(x, z)) continue;
          for (let y = Y + 1; y < Math.min(127, Y + 50); y++) {
            const b = e.bloco!(x, y, z);
            if (b && !nossos.has(`${x},${y},${z}`)) lote.push({ x, y, z, v: Bloco.AR });
          }
          const topo = e.bloco!(x, Y, z);
          if (!topo || topo === Bloco.AGUA) lote.push({ x, y: Y, z, v: Bloco.TERRA_MUSGOSA });
        }
      enviar();
    };
    for (const ms of [5000, 12000, 22000, 34000]) setTimeout(limparSobras, ms);
    // as peças só depois que os blocos chegaram (como no esboço da 014)
    setTimeout(() => {
      soPecas = true;
      soBlocos = false;
      construir();
      soPecas = false;
      show(fase);
    }, 2500);
    return O;
  }

  function construir() {
    const { ox, oz, y: Y } = O;
    const X = (x: number) => ox + x;
    const Z = (z: number) => oz + z;
    soBlocos = !soPecas;
    // rodada 3 (bairro compacto): o palco chega 20 blocos mais perto da avenida
    const ZS = (z: number) => Z(z + 20);
    // ------------------------------------------------ o palco gigante (de frente para +z)
    const x0 = 44,
      x1 = 76,
      z0 = 8,
      z1 = 22;
    const H = 3; // altura do tablado
    for (let x = x0; x <= x1; x++)
      for (let z = z0; z <= z1; z++) {
        for (let y = 1; y < H; y++) por(X(x), Y + y, ZS(z), Bloco.LA_PRETA);
        // tablado preto fosco (o quadriculado fica só na pista de dança)
        por(X(x), Y + H, ZS(z), Bloco.LA_PRETA);
      }
    // a beira da frente do tablado em rosa-choque, a saia do palco em turquesa
    for (let x = x0; x <= x1; x++) {
      por(X(x), Y + H, ZS(z1), Bloco.LA_LARANJA);
      for (let y = 1; y < H; y++) por(X(x), Y + y, ZS(z1), Bloco.LA_PRETA);
    }
    // o fundo do palco: pano roxo-noite alto, com as asas laterais
    for (let x = x0; x <= x1; x++)
      for (let y = H + 1; y <= H + 12; y++) por(X(x), Y + y, ZS(z0), Bloco.LA_PRETA);
    for (const xa of [x0, x1])
      for (let z = z0; z <= z0 + 5; z++)
        for (let y = H + 1; y <= H + 12; y++)
          por(X(xa), Y + y, ZS(z), y === H + 12 ? Bloco.LA_LARANJA : Bloco.LA_PRETA);
    // a passarela que entra na plateia (o vocalista canta na ponta)
    for (let x = 58; x <= 63; x++)
      for (let z = z1 + 1; z <= z1 + 5; z++) {
        for (let y = 1; y < H; y++)
          por(
            X(x),
            Y + y,
            ZS(z),
            x === 58 || x === 63 || z === z1 + 5 ? Bloco.LA_VERDE : Bloco.LA_PRETA,
          );
        por(
          X(x),
          Y + H,
          ZS(z),
          x === 58 || x === 63 || z === z1 + 5 ? Bloco.LA_LARANJA : Bloco.LA_PRETA,
        );
      }
    // escadinha do lado direito (a criança sobe no palco)
    for (let k = 0; k < H; k++)
      for (let z = z1 - 3; z <= z1 - 1; z++)
        por(X(x1 + 1 + (H - 1 - k)), Y + 1 + k, ZS(z), Bloco.TABUAS);
    pontos.palco = [X(60), Y + H + 1, ZS(16)];
    pontos.frente = [X(60), Y + 1, ZS(34)];
    // barreira da plateia
    for (let x = x0 - 2; x <= x1 + 2; x++)
      if (x < 56 || x > 65) por(X(x), Y + 1, ZS(z1 + 5), Bloco.CERCA);
    for (let z = z1 + 5; z <= z1 + 7; z++) {
      por(X(56), Y + 1, ZS(z), Bloco.CERCA);
      por(X(65), Y + 1, ZS(z), Bloco.CERCA);
    }
    for (let x = 56; x <= 65; x++) por(X(x), Y + 1, ZS(z1 + 7), Bloco.CERCA);

    if (soPecas) {
      const yT = Y + H + 1;
      // torres de treliça dos dois lados e a viga de luzes por cima
      for (const xt of [x0 - 2, x1 + 2]) {
        torre(X(xt), ZS(z0 + 2), Y + 1, 18);
        torre(X(xt), ZS(z1 - 1), Y + 1, 18);
      }
      for (const zt of [z0 + 2, z1 - 1])
        viga([X(x0 - 2), Y + 18, ZS(zt)], [X(x1 + 2), Y + 18, ZS(zt)]);
      viga([X(x0 - 2), Y + 18, ZS(z0 + 2)], [X(x0 - 2), Y + 18, ZS(z1 - 1)]);
      viga([X(x1 + 2), Y + 18, ZS(z0 + 2)], [X(x1 + 2), Y + 18, ZS(z1 - 1)]);
      // holofotes na viga da frente: duas cores por vez, nunca o espectro em ordem
      const cores = [NEON.rosa, NEON.ciano, '#fff1c8', NEON.ciano, NEON.amarelo, NEON.rosa];
      for (let i = 0; i < 8; i++)
        holofote(X(x0 + 2 + i * 4), Y + 17.9, ZS(z1 - 1), cores[i % cores.length], i);
      // caixas de som penduradas nas torres (as torres de PA)
      for (const xt of [x0 - 2, x1 + 2])
        for (let k = 0; k < 4; k++)
          for (const dx of [-0.82, 0.82]) {
            caixa(1.6, 1.4, 1.2, '#24232b', X(xt) + dx, Y + 15 - k * 1.5, ZS(z1 + 1.2), 0.08, 0.5);
            caixa(
              1.3,
              1.0,
              0.04,
              '#3d3c48',
              X(xt) + dx,
              Y + 15 - k * 1.5,
              ZS(z1 + 1.82),
              0.04,
              0.1,
            );
          }
      // o letreiro de neon no fundo: a estrela grande, os raios e os arcos
      const zF = ZS(z0) + 1.08;
      // a logo do Festival Trovão: o raio grande (cromo, vermelho e amarelo por dentro)
      placa(raioPerfil(5.2), 0.12, neon('#c8ccd6', 0.55), X(60.5), yT + 7.2, zF + 0.02);
      placa(raioPerfil(4.7), 0.14, pl.cor('#2b2a33', 0.2), X(60.5), yT + 7.2, zF + 0.05);
      placa(raioPerfil(4.25), 0.18, neon(NEON.rosa, 1.05), X(60.5), yT + 7.2, zF + 0.08);
      for (const [dx, cor, k] of [
        [-7.5, NEON.ciano, 2.6],
        [8.5, NEON.ciano, 2.6],
        [-12.5, NEON.amarelo, 1.9],
        [13.5, NEON.amarelo, 1.9],
      ] as const)
        placa(raioPerfil(k), 0.14, neon(cor, 1), X(60.5 + dx), yT + 6.4, zF + 0.06);
      // o arco de lâmpadas redondas (de letreiro de teatro), uma cor só
      for (let i = 0; i <= 28; i++) {
        const a = Math.PI * (0.1 + (0.8 * i) / 28);
        bola(
          0.2,
          neon('#fff1c8', 1.1),
          X(60.5) + Math.cos(a) * 10.8,
          yT - 0.5 + Math.sin(a) * 10.8 * 0.8,
          zF + 0.2,
        );
      }
      // marcas de fita no chão do palco (amarelo e rosa)
      for (const [dx, dz, cor] of [
        [-6, 6, '#ffe14a'],
        [6, 6.5, '#e8302a'],
        [0, 9, '#ffe14a'],
      ] as const) {
        caixa(0.7, 0.03, 0.1, cor, X(60.5 + dx), yT + 0.01, ZS(z0 + dz), 0.01).rotation.y = 0.785;
        caixa(0.7, 0.03, 0.1, cor, X(60.5 + dx), yT + 0.01, ZS(z0 + dz), 0.01).rotation.y = -0.785;
      }
      // a parede de amplificadores no fundo, de ponta a ponta
      for (let xa = x0 + 7.5; xa <= x1 - 7; xa += 2.1)
        if (Math.abs(xa - 60.5) > 4.2)
          pilhaAmp(X(xa), yT - 1, ZS(z0 + 1.2), xa < 60 ? NEON.rosa : NEON.ciano, 2);
      // flâmulas compridas nas torres (só a estrela, sem letra)
      for (const [xt, cor] of [
        [x0 - 2, '#e8302a'],
        [x1 + 2, '#2f8cff'],
      ] as const) {
        placa(
          [
            [-1, 0],
            [1, 0],
            [1, -6],
            [0, -7],
            [-1, -6],
          ],
          0.08,
          pl.cor(cor, 0.4),
          X(xt),
          Y + 17,
          ZS(z1 - 1) + 0.9,
        );
        placa(raioPerfil(1.0), 0.12, pl.cor('#ffe14a', 0.6), X(xt), Y + 13.4, ZS(z1 - 1) + 0.96);
      }
      // pilhas de amplificadores dos dois lados do tablado
      for (const [xa, cor] of [
        [x0 + 3, NEON.ciano],
        [x0 + 5.2, NEON.rosa],
        [x1 - 4.2, NEON.rosa],
        [x1 - 2, NEON.ciano],
      ] as const)
        pilhaAmp(X(xa), yT - 1, ZS(z0 + 2.2), cor);
      // o praticável da bateria (degrau vermelho) e a bateria de dois bumbos
      caixa(7, 1.6, 4.4, '#e8402f', X(60.5), yT - 1 + 0.8, ZS(z0 + 4.2), 0.08, 0.5);
      caixa(7.1, 0.12, 4.5, '#fff6e8', X(60.5), yT - 1 + 1.62, ZS(z0 + 4.2), 0.04, 0.5);
      // os instrumentos da banda (só depois da missão dos instrumentos)
      const banda = new TransformNode('esb80-banda', scene);
      const antes = pecas.length;
      bateria(X(60.5), yT - 1 + 1.6, ZS(z0 + 4.4));
      teclado(X(67.5), yT - 1 + 1, ZS(z1 - 6));
      for (let i = antes; i < pecas.length; i++) pecas[i].parent = banda;
      bandaPecas.push(banda);
      pedestal(X(58.6), yT - 1 + 1, ZS(z1 + 3.2));
      // chafarizes de faíscas na beira do palco e os canhões de confete
      for (const xc of [x0 + 1, x0 + 9, x1 - 9, x1 - 1]) chafariz(X(xc), yT - 1 + 1, ZS(z1 - 0.6));
      // as estrelinhas do acorde final: saem de cima da passarela para todo lado (frias, de brinquedo)
      {
        const coresE = ['#ffe14a', '#fff6e8', '#ffd23d', '#fff6e8'];
        const c = new Vector3(X(60.5), yT + 4.5, ZS(z1 + 2));
        for (let i = 0; i < 160; i++) {
          const m = new Mesh('esb80-estouro', scene);
          dadosPlaca(estrelaPerfil(0.36, 0.16), 0.02).applyToMesh(m);
          m.material = neon(coresE[i % 4], 1.2);
          m.billboardMode = Mesh.BILLBOARDMODE_ALL;
          m.setEnabled(false);
          const u = hash2(i, 11, 3) * 2 - 1;
          const a = hash2(i, 12, 3) * Math.PI * 2;
          const r = Math.sqrt(1 - u * u);
          const d = new Vector3(
            Math.cos(a) * r,
            Math.abs(u) * 0.8 + 0.2,
            Math.sin(a) * r * 0.7 + 0.25,
          );
          d.scaleInPlace(0.55 + hash2(i, 13, 3) * 0.45);
          estouro.push({ m, c, d });
          pecas.push(m);
        }
      }
      for (let i = 0; i < 260; i++) {
        const m = MeshBuilder.CreatePlane('esb80-confete', { width: 0.22, height: 0.13 }, scene);
        const cores = ['#e8302a', '#3a9cff', '#ffe14a', '#c8ccd6', '#fff6e8', '#2a6bff'];
        m.material = pl.cor(cores[i % cores.length], 0.4);
        (m.material as StandardMaterial).backFaceCulling = false;
        const x0c = X(x0 + hash2(i, 1, 3) * (x1 - x0));
        const z0c = ZS(z1 - 6 + hash2(i, 2, 3) * 22);
        m.position.set(x0c, Y + 2 + hash2(i, 4, 3) * 15, z0c);
        m.setEnabled(false);
        confetes.push({
          m,
          x0: x0c,
          z0: z0c,
          v: 0.8 + hash2(i, 5, 3),
          f: hash2(i, 6, 3),
          giro: hash2(i, 7, 3) * 6,
        });
        pecas.push(m);
      }
      // fumaça de palco (bolas macias rente ao chão do tablado)
      for (let i = 0; i < 34; i++) {
        const f = esfera(
          'esb80-fumaca',
          scene,
          0.9 + hash2(i, 1, 8) * 0.8,
          feixe(i % 3 ? '#dfe8ff' : '#f4f6ff', 0.2),
        );
        f.position.set(
          X(x0 + 2 + hash2(i, 2, 8) * (x1 - x0 - 4)),
          yT - 0.5,
          ZS(z0 + 3 + hash2(i, 3, 8) * 12),
        );
        f.scaling.set(1.6, 0.55, 1.2);
        f.setEnabled(false);
        fumaca.push(f);
        pecas.push(f);
      }
      // a banda: o vocalista (o morador-símbolo do mundo), a guitarrista e o roadie
      const yP = yT;
      morador('vocalista', VOCALISTA, X(60.5), yP, ZS(z1 + 3.6), 0, {
        // a pose de vocalista: o microfone na boca e o punho lá no alto
        bracoD: [-2.5, 0.1, 0.85],
        bracoE: [-0.35, 0, -1.85],
        cabeca: [-0.26, 0.08, 0.06],
        tronco: [-0.14, 0.1, 0.04],
        pernaE: [0.05, 0, -0.62],
        pernaD: [-0.05, 0, 0.62],
      });
      pontos.vocalista = [X(60.5), yP, ZS(z1 + 3.6)];
      {
        const sg = MeshBuilder.CreateCylinder(
          'esb80-sigame',
          { height: 15, diameterTop: 0.3, diameterBottom: 1.7, tessellation: 20, cap: 0 },
          scene,
        );
        sg.material = feixeDegrade('#fff1c8', 0.13);
        const topo = new Vector3(X(60.5), Y + 18, ZS(z1 - 1));
        const pe = new Vector3(X(60.5), yP, ZS(z1 + 3.6));
        sg.position.copyFrom(topo.add(pe).scale(0.5));
        const d = pe.subtract(topo);
        sg.scaling.y = d.length() / 15;
        sg.rotation.x = -Math.atan2(d.z, -d.y);
        sg.setEnabled(false);
        sigaMe.push(sg);
        pecas.push(sg);
      }
      const gt = morador('guitarrista', GUITARRISTA, X(53.5), yP, ZS(z1 - 4), 0.35, {
        bracoD: [-0.9, 0, 0.5],
        bracoE: [-1.1, 0.3, -0.35],
        cabeca: [0.25, 0, -0.1],
        tronco: [0.12, 0, -0.06],
        pernaE: [0, 0, -0.2],
        pernaD: [0, 0, 0.2],
      });
      if (gt) {
        const tronco = scene.getTransformNodeByName('personagem80-guitarrista-junta-tronco');
        guitarraV(0, 0, 0, -1.05);
        const g = scene.getTransformNodeByName('esb80-guitarra');
        if (g && tronco) {
          g.parent = tronco;
          g.position.set(0.02, 0.18, 0.3);
          g.rotation.set(0.1, 0, -1.15);
          g.scaling.setAll(0.95);
        }
      }
      morador('roadie', ROADIE, X(x0 + 1.2), yP, ZS(z1 - 2), 0.9, {
        bracoD: [-0.6, 0, 0.3],
        bracoE: [-0.2, 0, -0.2],
      });
      // os estojos dos instrumentos espalhados pelo campo (a missão a1)
      estojo(X(144), Y + 1, Z(44), 0.4);
      estojo(X(66), Y + 1, Z(66), 1.2);
      pontos.estojo = [X(66), Y + 1, Z(66)];

      // ------------------------------------------------ a plateia (moradores de braços para o alto)
      const plateia: [keyof typeof LOOKS, number, number][] = [
        ['ROADIE', 50, 30.5],
        ['PATINADOR', 54.5, 32],
        ['LANCHE', 58, 30.2],
        ['GUITARRISTA', 66.5, 31.5],
        ['ROADIE', 47, 33.5],
        ['PATINADOR', 71, 30.5],
        ['LANCHE', 62, 34],
        ['ROADIE', 52, 35.5],
        ['DANCARINA', 69, 35],
        ['PATINADOR', 74.5, 33],
        ['ROADIE', 57, 37],
        ['LANCHE', 45, 31],
      ];
      plateia.forEach(([k, xx, zz], i) =>
        morador(
          `plateia${i}`,
          LOOKS[k],
          X(xx),
          Y + 1 + (i % 3 === 0 ? 0.35 : 0),
          ZS(zz),
          Math.PI + (hash2(i, 1, 2) - 0.5) * 0.5,
          {
            // braços abertos em V (o boneco tem cabeça grande: o V aparece dos lados da cabeça)
            bracoD: [-0.35, 0, 2.05 + (i % 2) * 0.25],
            bracoE: [-0.35, 0, -2.05 - (i % 3) * 0.12],
            cabeca: [-0.2, (hash2(i, 2, 2) - 0.5) * 0.4, 0],
            pernaE: i % 3 === 0 ? [0.4, 0, 0] : [0, 0, 0],
            pernaD: i % 3 === 0 ? [0.4, 0, 0] : [0, 0, 0],
          },
        ),
      );
      pontos.plateia = [X(60), Y + 1, ZS(32)];
    }

    // o fliperama na beira da avenida (rodada 3: a Rua anos 80 começa nele)
    // rodada 3 (bairro compacto): o fliperama e a pista de patins vão para perto da pracinha
    const XF = (x: number) => X(x + 122);
    const ZF = (z: number) => Z(z + 34);
    const XP = (x: number) => X(x + 122);
    // ------------------------------------------------ o fliperama (à esquerda, de frente para +z)
    const fx0 = 6,
      fx1 = 22,
      fz0 = 30,
      fz1 = 42,
      FH = 7;
    for (let x = fx0; x <= fx1; x++)
      for (let z = fz0; z <= fz1; z++) {
        por(XF(x), Y, ZF(z), Bloco.LA_VERDE);
        for (let y = 1; y <= FH; y++) {
          const borda = x === fx0 || x === fx1 || z === fz0 || z === fz1;
          if (!borda) continue;
          let b: number = Bloco.LA_PRETA;
          if (y === 3) b = Bloco.LA_LARANJA;
          if (y === FH) b = Bloco.LA_VERDE;
          // a vitrine da frente (vidro do chão ao teto, com a porta no meio)
          // a frente aberta (de shopping), com colunas a cada 4
          if (z === fz1 && x > fx0 && x < fx1 && y >= 1 && y <= 5 && (x - fx0) % 4 !== 2)
            b = Bloco.AR;
          por(XF(x), Y + y, ZF(z), b);
        }
        por(XF(x), Y + FH + 1, ZF(z), Bloco.LA_PRETA);
      }
    for (let x = fx0; x <= fx1; x++) por(XF(x), Y + FH + 1, ZF(fz1), Bloco.LA_LARANJA);
    pontos.fliperama = [XF(14.5), Y + 1, ZF(fz1)];
    if (soPecas) {
      // as máquinas de fliperama encostadas no fundo, com a tela acesa
      const corpos = ['#e8302a', '#2f8cff', '#ffd23d', '#e8302a', '#2f8cff'];
      for (let i = 0; i < 5; i++) {
        const mx = XF(fx0 + 2.5 + i * 2.8);
        const mz = ZF(fz0 + 1.8);
        caixa(1.5, 2.6, 1.2, corpos[i], mx, Y + 1 + 1.3, mz, 0.08, 0.6);
        caixa(1.5, 0.5, 0.5, '#2e2d36', mx, Y + 1 + 1.15, mz + 0.75, 0.06, 0.4);
        bola(0.11, '#e8402f', mx - 0.3, Y + 1 + 1.55, mz + 0.85, 0.8);
        cil(0.25, 0.03, 0.03, '#2e2d36', mx - 0.3, Y + 1 + 1.42, mz + 0.85);
        bola(0.07, '#ffe14a', mx + 0.15, Y + 1 + 1.45, mz + 0.9, 0.8);
        bola(0.07, '#3a9cff', mx + 0.38, Y + 1 + 1.45, mz + 0.9, 0.8);
        const tela = textura(128, 112, (g) => telaFliperama(g, i));
        quadro(1.15, 1.0, tela, mx, Y + 1 + 2.05, mz + 0.62, Math.PI, true).rotation.x = -0.12;
        const marq = textura(128, 32, (g) => letreiroMaquina(g, i));
        quadro(1.4, 0.36, marq, mx, Y + 1 + 2.85, mz + 0.61, Math.PI, true);
      }
      // tubos de neon no teto, rosa e turquesa
      for (const [dz, cor] of [
        [fz0 + 3, NEON.rosa],
        [fz0 + 6, NEON.ciano],
        [fz0 + 9, NEON.rosa],
      ] as const)
        tubo(
          [XF(fx0 + 1.5), Y + FH - 0.3, ZF(dz)],
          [XF(fx1 - 0.5), Y + FH - 0.3, ZF(dz)],
          0.06,
          neon(cor, 0.9),
        );
      // o letreiro de neon em cima da porta: o controle (manche) e duas estrelas
      const yL = Y + FH + 3.4;
      const zL = ZF(fz1) + 0.7;
      caixa(9, 3.2, 0.3, '#24232b', XF(14.5), yL, zL - 0.1, 0.2, 0.3);
      cil(0.3, 0.9, 1.1, neon(NEON.ciano, 0.9), XF(14.5), yL - 1, zL + 0.15).rotation.x =
        Math.PI / 2;
      tubo(
        [XF(14.5), yL - 0.9, zL + 0.25],
        [XF(14.5) + 0.5, yL + 0.6, zL + 0.25],
        0.14,
        neon(NEON.amarelo, 0.9),
      );
      bola(0.5, neon(NEON.rosa, 1.1), XF(14.5) + 0.6, yL + 0.85, zL + 0.25);
      for (const dx of [-3, 3])
        placa(
          estrelaPerfil(0.8),
          0.1,
          neon(dx < 0 ? NEON.amarelo : NEON.rosa, 1),
          XF(14.5 + dx),
          yL,
          zL + 0.12,
        );
      // os pôsteres na parede de fora (desenhos nossos: guitarra, estrela, fita)
      for (const [k, dz] of [
        [0, 33.5],
        [1, 36.5],
        [2, 39.5],
      ] as const) {
        const p = textura(96, 128, (g) => poster(g, k));
        quadro(1.5, 2.0, p, XF(fx1) + 1.02, Y + 3.2, ZF(dz), -Math.PI / 2);
      }
      // a pista quadriculada na frente do fliperama, com o globo de espelhos no arco
      torre(XP(8), Z(48), Y + 1, 6.6, 0.6);
      torre(XP(21), Z(48), Y + 1, 6.6, 0.6);
      viga([XP(8), Y + 6.7, Z(48)], [XP(21), Y + 6.7, Z(48)]);
      for (let i = 0; i < 14; i++)
        bola(0.12, neon(i % 2 ? NEON.amarelo : NEON.rosa, 1), XP(8.5 + i), Y + 6.55, Z(48.4));
      tubo([XP(14.5), Y + 6.7, Z(48)], [XP(14.5), Y + 6.2, Z(48)], 0.03, '#c9cdd6');
      const globo = caixa(
        1.2,
        1.2,
        1.2,
        pl.cor('#6a7088', 0.9),
        XP(14.5),
        Y + 5.4,
        Z(48),
        0.04,
        0.9,
      );
      for (let i = 0; i < 40; i++) {
        const pt = MeshBuilder.CreateDisc(
          'esb80-pontinho',
          { radius: 0.1, tessellation: 10 },
          scene,
        );
        pt.material = neon(i % 3 ? '#ffffff' : '#ffd8f0', 1);
        pt.rotation.x = Math.PI / 2;
        pt.position.set(XP(8 + hash2(i, 1, 4) * 14), Y + 1.03, Z(45 + hash2(i, 2, 4) * 10));
        pecas.push(pt);
      }
      if (globo !== FALSO) globo.rotation.set(0.6, 0.785, 0.6);
      // a dançarina e o patinador na pista
      morador('dancarina', DANCARINA, XP(12.5), Y + 1, Z(50), 0.3, {
        bracoD: [0, 0, 2.6],
        bracoE: [-0.1, 0, -0.8],
        pernaE: [-0.5, 0, -0.15],
        tronco: [0, 0.2, 0.1],
      });
      morador('patinador', PATINADOR, XP(17), Y + 1.12, Z(51), -0.4, {
        // a remada do patins: inclinado para a frente, uma perna empurra para trás e para o lado
        bracoD: [0.5, 0, 0.9],
        bracoE: [-0.6, 0, -0.9],
        pernaD: [0.55, 0, 0.25],
        pernaE: [-0.15, 0, 0],
        tronco: [0.3, 0, 0],
      });
      pontos.pista = [XP(14.5), Y + 1, Z(50)];
      // o suporte dos patins (um toque calça, outro tira; de graça, só neste mundo)
      caixa(1.6, 0.18, 0.7, '#3a3944', XP(24), Y + 1.09, Z(50), 0.05, 0.4);
      tubo([XP(23.3), Y + 1, Z(50)], [XP(23.3), Y + 2.6, Z(50)], 0.05, ferro);
      tubo([XP(24.7), Y + 1, Z(50)], [XP(24.7), Y + 2.6, Z(50)], 0.05, ferro);
      tubo([XP(23.3), Y + 2.6, Z(50)], [XP(24.7), Y + 2.6, Z(50)], 0.05, ferro);
      for (const [dx, dy, cor] of [
        [-0.35, 1.45, '#e8302a'],
        [0.35, 1.45, '#2f8cff'],
        [-0.35, 2.05, '#fff6e8'],
        [0.35, 2.05, '#ffe14a'],
      ] as const) {
        caixa(0.34, 0.36, 0.5, '#fff6e8', XP(24 + dx), Y + dy + 0.06, Z(50), 0.08, 0.4);
        caixa(0.35, 0.07, 0.51, cor, XP(24 + dx), Y + dy + 0.12, Z(50), 0.02, 0.5);
        caixa(0.24, 0.05, 0.44, '#3d3c48', XP(24 + dx), Y + dy - 0.14, Z(50), 0.02);
        for (const dz of [-0.13, 0.13]) {
          const r = cil(0.08, 0.07, 0.07, cor, XP(24 + dx), Y + dy - 0.2, Z(50 + dz), 0.6);
          r.rotation.z = Math.PI / 2;
        }
      }
      // o patins de neon em cima do suporte (o desenho diz o que é, sem palavra)
      {
        const yq = Y + 3.3;
        caixa(1.5, 1.1, 0.12, '#2b2a33', XP(24), yq, Z(50), 0.1);
        placa(
          [
            [-0.45, 0.35],
            [-0.05, 0.35],
            [-0.05, 0.0],
            [0.42, -0.05],
            [0.45, -0.2],
            [-0.45, -0.2],
          ],
          0.06,
          neon('#ff4fb4', 1),
          XP(24),
          yq,
          Z(50) + 0.1,
        );
        for (const dx of [-0.3, 0.3])
          bola(0.1, neon('#fff6e8', 1), XP(24) + dx, yq - 0.32, Z(50) + 0.12);
      }
      pontos.patins = [XP(24), Y + 1, Z(50)];
      // ladrilhos que acendem sob os pés da dançarina e do patinador
      for (const [lx, lz] of [
        [12, 50],
        [17, 51],
        [16, 52],
      ] as const) {
        const tl = MeshBuilder.CreateGround('esb80-ladrilho', { width: 1, height: 1 }, scene);
        tl.material = neon('#ffe8f6', 0.9);
        tl.position.set(XP(lx) + 0.5, Y + 1.02, Z(lz) + 0.5);
        pecas.push(tl);
      }
      // faíscas das rodinhas, atrás do patinador
      for (let i = 0; i < 7; i++) {
        const fp = placa(
          estrelaPerfil(0.07 + (i % 3) * 0.02, 0.03),
          0.01,
          neon(i % 2 ? '#ffe14a' : '#fff6e8', 1.2),
          XP(17.3) + (hash2(i, 1, 9) - 0.5) * 0.5,
          Y + 1.12 + hash2(i, 2, 9) * 0.3,
          Z(50.2) - i * 0.12,
        );
        fp.billboardMode = Mesh.BILLBOARDMODE_ALL;
      }
    }
    for (let x = 7; x <= 22; x++)
      for (let z = 45; z <= 55; z++)
        por(XP(x), Y, Z(z), (x + z) % 2 ? Bloco.CRISTAL_LUZ : Bloco.LA_PRETA);

    // ------------------------------------------------ o rádio gigante e a fita com o lápis
    if (soPecas) {
      radioGigante(X(30), Y + 1, Z(50), 0.5);
      fitaGigante(X(88), Y + 1, Z(48), -0.4);
      pontos.radio = [X(30), Y + 1, Z(50)];
      // o provador: as três fantasias do tema, vestidas na criança (corpo feminino aqui)
      morador(
        'fantasia-roqueira',
        {
          ...VOCALISTA,
          corpo: 'feminino',
          pele: 5,
          corCabelo: '#2a1a14',
          calca: '#2e2d36',
          camiseta: '#2f8cff',
        },
        X(84),
        Y + 1,
        Z(53),
        0.15,
        {
          bracoD: [-0.3, 0, 2.0],
          bracoE: [-0.3, 0, -2.0],
          cabeca: [-0.1, 0, 0],
        },
      );
      morador(
        'fantasia-dancarina',
        { ...DANCARINA, pele: 0, corCabelo: '#c9a45c' },
        X(86.6),
        Y + 1,
        Z(53.4),
        0,
        {
          bracoD: [0, 0, 2.5],
          bracoE: [-0.1, 0, -0.9],
          pernaE: [-0.45, 0, -0.1],
        },
      );
      morador(
        'fantasia-patinadora',
        {
          ...PATINADOR,
          corpo: 'feminino',
          pele: 2,
          cabelo: 0,
          corCabelo: '#1e1a22',
          juba: true,
          peito: '#ff8a2a',
          calca: '#2f8cff',
        },
        X(89.2),
        Y + 1.12,
        Z(53),
        -0.15,
        {
          bracoD: [0, 0, 1.3],
          bracoE: [0, 0, -1.3],
          pernaD: [-0.35, 0, 0],
        },
      );
      pontos.provador = [X(86.6), Y + 1, Z(53)];
      pontos.fita = [X(88), Y + 1, Z(48)];
      // o morador do rádio no ombro (o roqueiro do campo)
      const r = morador('radio', GUITARRISTA, X(36), Y + 1, Z(54), -0.6, {
        bracoD: [0, 0, 2.9],
        cabeca: [0, -0.2, 0.1],
      });
      if (r) {
        const ombro = scene.getTransformNodeByName('personagem80-radio-junta-tronco');
        if (ombro) {
          const no = new TransformNode('esb80-radio-mini', scene);
          no.parent = ombro;
          no.position.set(0.48, 0.62, 0.02);
          no.scaling.setAll(0.18);
          const antes = pecas.length;
          radioGigante(0, 0, 0, 0);
          for (let i = antes; i < pecas.length; i++) if (!pecas[i].parent) pecas[i].parent = no;
        }
      }
    }

    // ------------------------------------------------ o caminho de cascalho do portão ao palco
    for (let z = 28; z <= 79; z++)
      for (let x = 57; x <= 64; x++)
        if (!(z < 40 && (x === 57 || x === 64))) por(X(x), Y, Z(z), Bloco.CASCALHO);
    // ------------------------------------------------ as barracas (lanche e camisetas)
    if (soPecas) {
      barraca(X(36), Y + 1, Z(68), 0.5, '#e8402f', '#fff6e8', 'lanche');
      barraca(X(84), Y + 1, Z(60), -0.6, '#2f7fff', '#ffe14a', 'camisetas');
      pontos.barraca = [X(36), Y + 1, Z(68)];
    }
    // ------------------------------------------------ o portão do festival e as bandeiras
    for (const gx of [50, 70])
      for (let y = 1; y <= 9; y++)
        for (let dx = 0; dx < 2; dx++)
          for (let dz = 0; dz < 2; dz++)
            por(X(gx + dx), Y + y, Z(78 + dz), y % 3 === 0 ? Bloco.LA_LARANJA : Bloco.LA_VERDE);
    for (let x = 50; x <= 71; x++)
      for (let y = 10; y <= 11; y++)
        por(X(x), Y + y, Z(78), y === 10 ? Bloco.LA_PRETA : Bloco.LA_VERDE);
    if (soPecas) {
      placa(raioPerfil(2.6), 0.2, neon(NEON.amarelo, 1), X(61), Y + 14, Z(78.5));
      placa(raioPerfil(1.9), 0.24, neon(NEON.rosa, 0.9), X(61), Y + 14, Z(78.6));
      for (let i = 0; i < 21; i++)
        bola(0.16, neon(i % 2 ? NEON.ciano : NEON.amarelo, 1), X(50.5 + i), Y + 10.5, Z(79.1));
      for (let i = 0; i < 21; i++)
        bola(0.16, neon(i % 2 ? NEON.ciano : NEON.amarelo, 1), X(50.5 + i), Y + 10.5, Z(77.9));
      // as flâmulas penduradas no portão (estrela, raio, estrela), de duas cores cada
      (
        [
          [54, '#e8302a', 'estrela'],
          [61, '#2a5ad8', 'raio'],
          [68, '#2f8cff', 'estrela'],
        ] as const
      ).forEach(([gx, cor, sim]) => {
        placa(
          [
            [-0.9, 0],
            [0.9, 0],
            [0.9, -2.6],
            [0, -3.2],
            [-0.9, -2.6],
          ],
          0.08,
          pl.cor(cor, 0.4),
          X(gx),
          Y + 9.9,
          Z(78.55),
        );
        placa(
          sim === 'raio' ? raioPerfil(0.7) : estrelaPerfil(0.6),
          0.12,
          pl.cor('#ffe14a', 0.6),
          X(gx),
          Y + 8.5,
          Z(78.6),
        );
      });
      // as bandeirinhas do campo (triângulos rosa, turquesa, amarelo e branco)
      const corBand = ['#e8302a', '#3a9cff', '#ffe14a', '#fff6e8'];
      for (const [ax, az, bx, bz] of [
        [40, 30, 40, 76],
        [82, 30, 82, 76],
        [40, 76, 82, 76],
      ] as const) {
        tubo([X(ax), Y + 1, Z(az)], [X(ax), Y + 7, Z(az)], 0.08, '#e6e8f0');
        tubo([X(bx), Y + 1, Z(bz)], [X(bx), Y + 7, Z(bz)], 0.08, '#e6e8f0');
        const n = Math.round(Math.hypot(bx - ax, bz - az) / 1.1);
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n;
          const yy = Y + 6.8 - Math.sin(t * Math.PI) * 1.6;
          const b = placa(
            [
              [-0.35, 0],
              [0.35, 0],
              [0, -0.6],
            ],
            0.03,
            pl.cor(corBand[i % 4], 0.3),
            X(ax + (bx - ax) * t),
            yy,
            Z(az + (bz - az) * t),
            ax === bx ? Math.PI / 2 : 0,
          );
          void b;
        }
      }
      // ------------------------------------------------ a van da banda (atrás do palco)
      van(X(24), Y + 1, Z(14), 0.25);
      lhama(X(76.6), Y + 1, Z(49.6), Math.PI + 0.2, '#f4e6cf', '#2a6bff');
      lhama(X(79.2), Y + 1, Z(50.4), Math.PI - 0.15, '#e8c8a8', '#e8302a');
      for (const [nx, ny, nz, cor] of [
        [76.2, 4.6, 49.4, '#3a9cff'],
        [77.4, 5.2, 49.8, '#ffe14a'],
        [79.6, 4.8, 50.2, '#ff3a2e'],
      ] as const) {
        bola(0.13, neon(cor, 1), X(nx), Y + ny, Z(nz)).scaling.set(1.2, 0.9, 0.6);
        tubo(
          [X(nx) + 0.13, Y + ny, Z(nz)],
          [X(nx) + 0.13, Y + ny + 0.5, Z(nz)],
          0.03,
          neon(cor, 1),
        );
      }
      pontos.lhamas = [X(78), Y + 1, Z(50)];
      // o ouricinho do moicano (aparece de noite)
      ourico(X(46), Y + 1, Z(58), 0.4);
      pontos.ourico = [X(46), Y + 1, Z(58)];
    }
    // ------------------------------------------------ o bairro anos 80 em volta (rodada 3)
    construirBairro(ctxBairro);
    soBlocos = false;
  }

  // ---------------------------------------------------------------- desenhos das telas
  function telaFliperama(g: CanvasRenderingContext2D, i: number) {
    g.fillStyle = '#0a0620';
    g.fillRect(0, 0, 128, 112);
    // linhas de varredura (o toque de tubo de imagem, bem de leve)
    g.fillStyle = 'rgba(255,255,255,0.05)';
    for (let y = 0; y < 112; y += 4) g.fillRect(0, y, 128, 1);
    const cores = ['#e8302a', '#3a9cff', '#ffe14a', '#2a6bff', '#3a8bff'];
    if (i % 3 === 0) {
      // a navinha de brinquedo e as estrelas
      for (let k = 0; k < 18; k++) {
        g.fillStyle = cores[k % 5];
        g.fillRect((k * 37) % 120, (k * 23) % 70, 3, 3);
      }
      g.fillStyle = '#3a9cff';
      g.beginPath();
      g.moveTo(64, 74);
      g.lineTo(52, 98);
      g.lineTo(76, 98);
      g.fill();
      g.fillStyle = '#ffe14a';
      g.fillRect(62, 56, 4, 12);
    } else if (i % 3 === 1) {
      // o carrinho na pista que sobe a tela
      g.fillStyle = '#3a3460';
      g.fillRect(36, 0, 56, 112);
      g.fillStyle = '#fff6e8';
      for (let y = 4; y < 112; y += 22) g.fillRect(62, y, 4, 12);
      g.fillStyle = '#e8302a';
      g.fillRect(48, 70, 16, 24);
      g.fillStyle = '#3a9cff';
      g.fillRect(70, 30, 14, 20);
    } else {
      // os blocos que caem (montar a parede)
      for (let k = 0; k < 14; k++) {
        g.fillStyle = cores[k % 5];
        g.fillRect(28 + (k % 6) * 12, 100 - Math.floor(k / 6) * 12, 11, 11);
      }
      g.fillStyle = '#ffe14a';
      g.fillRect(52, 20, 11, 11);
      g.fillRect(63, 20, 11, 11);
      g.fillRect(63, 31, 11, 11);
    }
  }
  function letreiroMaquina(g: CanvasRenderingContext2D, i: number) {
    const cores = ['#e8302a', '#3a9cff', '#ffe14a', '#2a6bff', '#3a8bff'];
    g.fillStyle = '#140c2c';
    g.fillRect(0, 0, 128, 32);
    g.fillStyle = cores[i % 5];
    for (let k = 0; k < 5; k++) estrela(g, 16 + k * 24, 16, 9, 4);
  }
  function estrela(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, ri: number) {
    g.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const rr = k % 2 ? ri : r;
      g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    g.closePath();
    g.fill();
  }
  function poster(g: CanvasRenderingContext2D, k: number) {
    const fundos = ['#2b2a33', '#e8302a', '#2458d6'];
    g.fillStyle = fundos[k];
    g.fillRect(0, 0, 96, 128);
    g.fillStyle = '#fff6e8';
    g.fillRect(4, 4, 88, 4);
    g.fillRect(4, 120, 88, 4);
    if (k === 0) {
      // a logo do festival: o raio
      g.fillStyle = '#ffe14a';
      g.beginPath();
      for (const [x, y] of [
        [52, 14],
        [74, 14],
        [58, 52],
        [76, 52],
        [38, 112],
        [50, 66],
        [32, 66],
      ])
        g.lineTo(x, y);
      g.closePath();
      g.fill();
    } else if (k === 1) {
      // a guitarra-raio
      g.fillStyle = '#1d1240';
      g.beginPath();
      g.moveTo(40, 62);
      g.lineTo(66, 62);
      g.lineTo(52, 76);
      g.lineTo(70, 76);
      g.lineTo(34, 112);
      g.lineTo(44, 86);
      g.lineTo(26, 86);
      g.closePath();
      g.fill();
      g.fillStyle = '#ffe14a';
      g.fillRect(45, 16, 7, 50);
      g.fillStyle = '#1d1240';
      g.fillRect(42, 8, 13, 12);
    } else {
      // a fita cassete
      g.fillStyle = '#1d1240';
      g.fillRect(14, 40, 68, 46);
      g.fillStyle = '#fff6e8';
      g.fillRect(20, 46, 56, 14);
      g.beginPath();
      g.arc(34, 72, 6, 0, Math.PI * 2);
      g.arc(62, 72, 6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffe14a';
      g.fillRect(14, 100, 68, 6);
    }
  }
  function globoEspelho(globo: Mesh) {
    // pastilhas de espelho em volta do globo
    for (let i = 0; i < 90; i++) {
      const a = (i * 2.399) % (Math.PI * 2);
      const yN = 1 - (2 * (i + 0.5)) / 90;
      const r = Math.sqrt(1 - yN * yN);
      const p = MeshBuilder.CreatePlane('esb80-pastilha', { size: 0.24 }, scene);
      p.material = i % 7 === 0 ? neon('#ffffff', 1.2) : pl.cor(i % 3 ? '#eef2ff' : '#b8c0dc', 1);
      p.parent = globo;
      p.position.set(Math.cos(a) * r * 0.82, yN * 0.82, Math.sin(a) * r * 0.82);
      p.lookAt(p.position.scale(2));
      pecas.push(p);
    }
  }
  function radioGigante(x: number, y: number, z: number, rot: number) {
    const no = new TransformNode('esb80-radio', scene);
    no.position.set(x, y, z);
    no.rotation.y = rot;
    const antes = pecas.length;
    caixa(6, 3.2, 1.6, '#c9cdd6', 0, 1.7, 0, 0.3, 0.8);
    caixa(5.8, 0.4, 1.62, '#2e2d36', 0, 0.4, 0, 0.15, 0.4);
    for (const dx of [-1.8, 1.8]) {
      cil(0.2, 1.1, 1.1, '#3d3c48', dx, 1.7, 0.82, 0.4).rotation.x = Math.PI / 2;
      cil(0.24, 0.5, 0.5, '#2e2d36', dx, 1.7, 0.86, 0.5).rotation.x = Math.PI / 2;
      cil(0.26, 0.2, 0.2, '#e8302a', dx, 1.7, 0.9, 0.7).rotation.x = Math.PI / 2;
    }
    caixa(1.6, 1.0, 0.1, '#3d3c48', 0, 1.7, 0.82, 0.05, 0.5);
    caixa(1.3, 0.6, 0.06, '#e8302a', 0, 1.7, 0.86, 0.04, 0.4);
    caixa(5, 0.24, 0.06, '#2f8cff', 0, 2.95, 0.82, 0.04, 0.5);
    for (let i = 0; i < 5; i++) caixa(0.32, 0.18, 0.2, '#2e2d36', -1.2 + i * 0.6, 3.36, 0.3, 0.05);
    tubo([-2, 3.3, 0], [-1.6, 4.3, 0], 0.12, '#2e2d36');
    tubo([-1.6, 4.3, 0], [1.6, 4.3, 0], 0.12, '#2e2d36');
    tubo([1.6, 4.3, 0], [2, 3.3, 0], 0.12, '#2e2d36');
    tubo([2.4, 3.3, -0.3], [3.6, 6.2, -0.3], 0.04, '#e6e8f0');
    for (let i = antes; i < pecas.length; i++) if (!pecas[i].parent) pecas[i].parent = no;
  }
  function fitaGigante(x: number, y: number, z: number, rot: number) {
    const no = new TransformNode('esb80-fita', scene);
    no.position.set(x, y, z);
    no.rotation.y = rot;
    const antes = pecas.length;
    // a fita em pé (como um banco de encosto), azul com a etiqueta creme
    caixa(5.6, 3.6, 0.7, '#e8302a', 0, 1.8, 0, 0.18, 0.7);
    caixa(4.6, 1.1, 0.06, '#fff6e0', 0, 2.75, 0.36, 0.05, 0.3);
    caixa(3.6, 0.12, 0.07, '#2f7fff', 0, 2.95, 0.4, 0.02, 0.3);
    caixa(3.6, 0.12, 0.07, '#ffd23d', 0, 2.65, 0.4, 0.02, 0.3);
    for (const [dx, dy] of [
      [-2.5, 3.35],
      [2.5, 3.35],
      [-2.5, 0.25],
      [2.5, 0.25],
      [0, 0.32],
    ] as const)
      bola(0.09, '#c9cdd6', dx, dy, 0.38, 0.9);
    caixa(3.2, 1.2, 0.06, '#2e2d36', 0, 1.6, 0.36, 0.5, 0.4);
    for (const dx of [-1, 1]) {
      cil(0.1, 0.42, 0.42, '#fff6e8', dx, 1.6, 0.4, 0.5).rotation.x = Math.PI / 2;
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        caixa(
          0.1,
          0.1,
          0.12,
          '#2e2d36',
          dx + Math.cos(a) * 0.24,
          1.6 + Math.sin(a) * 0.24,
          0.44,
          0.02,
        );
      }
    }
    placa(
      [
        [-1.9, 0],
        [1.9, 0],
        [1.5, 0.75],
        [-1.5, 0.75],
      ],
      0.08,
      pl.cor('#b8241e', 0.5),
      0,
      0.05,
      0.38,
    );
    // o lápis no buraquinho (rebobinar com o lápis)
    // o lápis enfiado no carretel da direita, saindo em diagonal (a ponta fica no buraquinho)
    const lapis = cil(3.4, 0.13, 0.13, '#ffe14a', 2.09, 2.9, 0.5, 0.5);
    lapis.rotation.z = -0.7;
    tubo([2.09 + 1.09, 2.9 + 1.3, 0.5], [2.09 + 1.28, 2.9 + 1.53, 0.5], 0.14, '#ff8fb8');
    tubo([2.09 + 1.0, 2.9 + 1.19, 0.5], [2.09 + 1.1, 2.9 + 1.31, 0.5], 0.145, '#c9cdd6');
    for (let i = antes; i < pecas.length; i++) if (!pecas[i].parent) pecas[i].parent = no;
  }
  /** Barraca do festival: balcão, telhado de quatro águas e a franja de bolinhas de duas cores. */
  function barraca(
    x: number,
    y: number,
    z: number,
    rot: number,
    corA: string,
    corB: string,
    tipo: 'lanche' | 'camisetas',
  ) {
    const no = new TransformNode('esb80-barraca', scene);
    no.position.set(x, y, z);
    no.rotation.y = rot;
    const antes = pecas.length;
    for (const [dx, dz] of [
      [-2, -1.5],
      [2, -1.5],
      [-2, 1.5],
      [2, 1.5],
    ])
      tubo([dx, 0, dz], [dx, 2.6, dz], 0.08, '#e6e8f0');
    caixa(4.2, 1.1, 0.5, corB, 0, 0.55, 1.5, 0.08, 0.4);
    caixa(4.3, 0.12, 0.7, corA, 0, 1.15, 1.5, 0.04, 0.4);
    caixa(4.2, 2.6, 0.1, corA, 0, 1.3, -1.5, 0.05, 0.3);
    const teto = MeshBuilder.CreateCylinder(
      'esb80-teto',
      { height: 1.4, diameterTop: 0, diameterBottom: 6.4, tessellation: 4 },
      scene,
    );
    teto.material = pl.cor(corA, 0.4);
    teto.rotation.y = Math.PI / 4;
    teto.scaling.set(1, 1, 0.78);
    teto.position.set(0, 3.3, 0);
    pecas.push(teto);
    for (let i = 0; i < 9; i++) {
      bola(0.24, i % 2 ? corA : corB, -2.1 + i * 0.525, 2.5, 1.68, 0.3);
      bola(0.24, i % 2 ? corA : corB, -2.1 + i * 0.525, 2.5, -1.68, 0.3);
    }
    placa(estrelaPerfil(0.5), 0.1, neon(NEON.amarelo, 1), 0, 4.2, 0.1);
    if (tipo === 'lanche') {
      // pipoca no balcão (caixa listrada vermelho e branco) e copos
      for (const dx of [-1.2, -0.4]) {
        caixa(0.4, 0.55, 0.4, '#e8402f', dx, 1.5, 1.5, 0.04, 0.3);
        caixa(0.1, 0.56, 0.41, '#fff6e8', dx, 1.5, 1.5, 0.02, 0.3);
        bola(0.24, '#fff2c8', dx, 1.82, 1.5, 0.2).scaling.set(1, 0.6, 1);
      }
      for (const [dx, c] of [
        [0.7, '#2f8cff'],
        [1.2, '#e8302a'],
      ] as const)
        cil(0.4, 0.13, 0.17, c, dx, 1.42, 1.5, 0.5);
    } else {
      // as camisetas penduradas no varal (estrela, raio, coração: desenhos nossos)
      tubo([-1.9, 2.3, 1.45], [1.9, 2.3, 1.45], 0.03, '#e6e8f0');
      const camisa: Array<[number, number]> = [
        [-0.25, 0.35],
        [-0.45, 0.25],
        [-0.38, 0.08],
        [-0.22, 0.14],
        [-0.22, -0.35],
        [0.22, -0.35],
        [0.22, 0.14],
        [0.38, 0.08],
        [0.45, 0.25],
        [0.25, 0.35],
      ];
      (
        [
          ['#2e2d36', NEON.rosa],
          ['#e8302a', '#2e2d36'],
          ['#2f8cff', NEON.amarelo],
        ] as const
      ).forEach(([c, e2], i) => {
        const dx = -1.2 + i * 1.2;
        placa(camisa, 0.04, pl.cor(c, 0.3), dx, 1.95, 1.48);
        placa(estrelaPerfil(0.12), 0.05, pl.cor(e2, 0.5), dx, 1.9, 1.5);
      });
    }
    for (let i = antes; i < pecas.length; i++) if (!pecas[i].parent) pecas[i].parent = no;
    if (tipo === 'lanche')
      morador('lanche', LANCHE, x - Math.sin(rot) * 0.2, y, z - Math.cos(rot) * 0.3, rot);
  }
  function van(x: number, y: number, z: number, rot: number, corVan = '#2a5ad8') {
    const no = new TransformNode('esb80-van', scene);
    no.position.set(x, y, z);
    no.rotation.y = rot;
    const antes = pecas.length;
    caixa(3.2, 2.6, 7.6, corVan, 0, 1.75, 0, 0.45, 0.8);
    caixa(3.24, 0.5, 7.64, '#fff6e8', 0, 0.75, 0, 0.2, 0.5);
    for (const lado of [-1, 1]) {
      placa(
        raioPerfil(1.1),
        0.06,
        pl.cor('#e8302a', 0.6),
        lado * 1.62,
        1.8,
        0.4,
        (lado * Math.PI) / 2,
      );
      for (const dz of [-2.2, -0.8, 1.6])
        caixa(0.06, 0.8, 1.1, '#1d2a5a', lado * 1.61, 2.45, dz, 0.08, 1);
      for (const dz of [-2.4, 2.4]) {
        const r = cil(0.5, 0.55, 0.55, '#2e2d36', lado * 1.4, 0.55, dz, 0.2);
        r.rotation.z = Math.PI / 2;
        const c = cil(0.52, 0.25, 0.25, '#c9cdd6', lado * 1.42, 0.55, dz, 0.9);
        c.rotation.z = Math.PI / 2;
      }
    }
    caixa(2.8, 1.0, 0.06, '#1d2a5a', 0, 2.45, 3.81, 0.1, 1);
    for (const dx of [-1.1, 1.1]) bola(0.2, neon('#fff2a0', 0.8), dx, 1.2, 3.82);
    caixa(3.4, 0.3, 0.3, '#c9cdd6', 0, 0.6, 3.85, 0.1, 0.9);
    for (let i = antes; i < pecas.length; i++) if (!pecas[i].parent) pecas[i].parent = no;
  }
  function lhama(x: number, y: number, z: number, rot: number, la: string, franja: string) {
    const no = new TransformNode('esb80-lhama', scene);
    no.position.set(x, y, z);
    no.metadata = y;
    lhamasNos.push(no);
    no.rotation.y = rot;
    const antes = pecas.length;
    caixa(0.9, 0.85, 1.5, la, 0, 1.25, 0, 0.35, 0.2);
    for (const [dx, dz] of [
      [-0.28, -0.5],
      [0.28, -0.5],
      [-0.28, 0.5],
      [0.28, 0.5],
    ])
      caixa(0.24, 0.95, 0.24, la, dx, 0.48, dz, 0.1, 0.2);
    caixa(0.42, 1.1, 0.42, la, 0, 2.0, 0.66, 0.18, 0.2);
    caixa(0.56, 0.5, 0.72, la, 0, 2.62, 0.82, 0.2, 0.2);
    caixa(0.3, 0.26, 0.3, '#ffd9c4', 0, 2.52, 1.2, 0.1, 0.2);
    // a franja de cabelão (a cor de cada lhama) e as orelhas
    caixa(0.62, 0.26, 0.5, franja, 0, 2.94, 0.82, 0.12, 0.4);
    caixa(0.5, 0.22, 0.08, franja, 0, 2.78, 1.16, 0.05, 0.4);
    for (const dx of [-0.2, 0.2]) caixa(0.12, 0.36, 0.1, la, dx, 3.12, 0.62, 0.05, 0.2);
    for (const dx of [-0.22, 0.22]) {
      bola(0.075, '#231a28', dx, 2.7, 1.16, 0.8);
      bola(0.025, '#ffffff', dx + 0.02, 2.73, 1.22, 0.8);
    }
    // a mantinha listrada (duas cores) no lombo
    caixa(0.96, 0.08, 1.0, '#2f8cff', 0, 1.7, 0, 0.04, 0.3);
    caixa(0.97, 0.09, 0.2, franja, 0, 1.7, 0, 0.03, 0.3);
    caixa(0.32, 0.3, 0.3, la, 0, 1.4, -0.85, 0.14, 0.2);
    for (let i = antes; i < pecas.length; i++) if (!pecas[i].parent) pecas[i].parent = no;
  }
  const moicanos: Mesh[] = [];
  function ourico(x: number, y: number, z: number, rot: number) {
    const no = new TransformNode('esb80-ourico', scene);
    no.position.set(x, y, z);
    no.rotation.y = rot;
    no.scaling.setAll(1.2);
    const antes = pecas.length;
    const corpo = bola(0.42, '#8a6a52', 0, 0.36, 0, 0.2);
    corpo.scaling.set(1, 0.8, 1.15);
    for (let i = 0; i < 0; i++) {
      const a = (i / 16) * Math.PI * 2;
      const e2 = cil(
        0.32,
        0.07,
        0,
        '#6a4a3a',
        Math.cos(a) * 0.3,
        0.42 + Math.sin(i) * 0.08,
        Math.sin(a) * 0.3 - 0.1,
      );
      e2.rotation.set(Math.sin(a) * 1.1 - 0.4, 0, -Math.cos(a) * 1.1);
    }
    // o moicano: 5 barbatanas grossas da testa até a nuca (brilha de leve de noite)
    for (let i = 0; i < 5; i++) {
      const h = 0.34 - Math.abs(i - 1.5) * 0.06;
      const m = caixa(0.07, h, 0.13, neon('#3a9cff', 0.75), 0, 0.62 + h / 2, 0.2 - i * 0.12, 0.03);
      m.rotation.x = -0.15 - i * 0.12;
      moicanos.push(m);
    }
    // nada de espinho pontudo: carocinhos redondos e macios no contorno (lê como pelúcia)
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.12 + (0.76 * i) / 8);
      bola(0.11, '#a07c62', Math.cos(a) * 0.4, 0.34 + Math.sin(a) * 0.28, -0.16, 0.2);
    }
    for (const dx of [-0.18, 0.18]) caixa(0.12, 0.08, 0.16, '#e8b89a', dx, 0.04, 0.2, 0.04);
    bola(0.28, '#f4dcc4', 0, 0.3, 0.34, 0.2).scaling.set(1, 0.85, 0.8);
    bola(0.07, '#231a28', 0, 0.32, 0.56, 0.6);
    for (const dx of [-0.13, 0.13]) {
      bola(0.055, '#231a28', dx, 0.42, 0.5, 0.8);
      bola(0.02, '#ffffff', dx + 0.015, 0.44, 0.545, 0.8);
      bola(0.05, '#ff9db4', dx * 1.6, 0.3, 0.47, 0.2).scaling.set(1, 0.6, 0.4);
    }
    for (let i = antes; i < pecas.length; i++) if (!pecas[i].parent) pecas[i].parent = no;
  }

  // ---------------------------------------------------------------- o show, a hora e a câmera
  let showLigado = false;
  function show(f: 0 | 1 | 2 | 3) {
    fase = f;
    for (const b of bandaPecas) b.setEnabled(f >= 1);
    for (const m of estojos) m.setEnabled(f === 0);
    showLigado = f >= 2;
    // 3: o acorde final (a criança toca e vem a explosão de estrelinhas e a plateia vibra)
    tEstouro = f === 3 ? (tFixo !== null ? t - 0.75 : t) : -99;
    for (const b of bonecos)
      if (b.prefixo.startsWith('personagem80-plateia')) {
        b.pose.bracoD = f === 3 ? [-0.2, 0, 2.75] : [-0.35, 0, 2.05];
        b.pose.bracoE = f === 3 ? [-0.2, 0, -2.75] : [-0.35, 0, -2.05];
      }
    for (const h of holofotes) {
      h.luz.setEnabled(f >= 2);
      h.lente.material = f >= 2 ? neon(corDaLente(h), 1.3) : neon(corDaLente(h), 0.25);
      // no acorde final todos os feixes ficam brancos por um instante
      if (f === 3) h.luz.material = feixeDegrade('#fff6e8', 0.55);
      else if (f === 2) h.luz.material = feixeDegrade(corDaLente(h), 0.5);
    }
    for (const a of amps) a.tela.material = neon(a.cor, f >= 2 ? 1.2 : 0.25);
    for (const m of fumaca) m.setEnabled(f >= 2);
    for (const m of sigaMe) m.setEnabled(f >= 2 && sigaMeLigado);
    for (const c of confetes) c.m.setEnabled(f === 3);
    for (const fa of faiscas) fa.m.setEnabled(f >= 2);
    void showPecas;
  }
  const lenteCor = new Map<TransformNode, string>();
  function corDaLente(h: (typeof holofotes)[number]) {
    let c = lenteCor.get(h.no);
    if (!c) {
      c = (h.luz.material as StandardMaterial).emissiveColor.toHexString();
      lenteCor.set(h.no, c);
    }
    return c;
  }
  let t = 0;
  let tEstouro = -99;
  let quadros = 0;
  let noiteFunda = false;
  /** Tempo parado (as fotos saem do mesmo jeito); null deixa correr (vídeo). */
  let tFixo: number | null = 1.7;
  scene.onBeforeRenderObservable.add(() => {
    t = tFixo ?? t + scene.getEngine().getDeltaTime() / 1000;
    for (const bo of bonecos) aplicarPoseFixa(bo.prefixo, bo.pose);
    // de noite o chão escurece de verdade (a luz vem do palco, do fliperama e da pista)
    if (++quadros % 20 === 0)
      for (const n of scene.transformNodes)
        if (/^(criatura-\d+|morador-)/.test(n.name) && n.isEnabled()) n.setEnabled(false);
    if (!showLigado) {
      for (const e2 of estouro) e2.m.setEnabled(false);
      return;
    }
    // o vocalista bate cabeça no tempo (meio tempo da música, 75 por minuto), o cabelão junto
    const batida = Math.max(0, Math.sin(t * Math.PI * 2 * 1.25));
    const voc = bonecos.find((b) => b.prefixo === 'personagem80-vocalista');
    if (voc && tFixo === null) {
      voc.pose.cabeca = [-0.22 + batida * 0.5, 0.08, 0.06];
      voc.pose.tronco = [-0.12 + batida * 0.16, 0.1, 0.04];
    }
    // a plateia pula e as lhamas balançam no ritmo
    bonecos.forEach((b, i) => {
      if (!b.prefixo.startsWith('personagem80-plateia')) return;
      const pulo = Math.max(0, Math.sin(t * 7.85 + i * 1.7)) * (fase === 3 ? 0.45 : 0.18);
      b.raiz.position.y = b.base[1] + pulo;
    });
    lhamasNos.forEach((n, i) => {
      n.position.y = (n.metadata as number) + Math.abs(Math.sin(t * 3.93 + i)) * 0.14;
      n.rotation.z = Math.sin(t * 3.93 + i) * 0.05;
    });
    // a explosão de estrelinhas do acorde final
    const k = (t - tEstouro) / 1.9;
    for (const e2 of estouro) {
      const vivo = k >= 0 && k < 1;
      e2.m.setEnabled(vivo);
      if (!vivo) continue;
      const d = 1 - (1 - k) * (1 - k);
      e2.m.position.set(
        e2.c.x + e2.d.x * d * 11,
        e2.c.y + e2.d.y * d * 11 - k * k * 4,
        e2.c.z + e2.d.z * d * 11,
      );
      e2.m.scaling.setAll(1.2 - k * 0.8);
      e2.m.rotation.z = k * 6 + e2.d.x;
    }
    for (const h of holofotes) {
      h.no.rotation.z = h.base + Math.sin(t * 0.9 + h.fase * 0.7) * 0.45;
      h.no.rotation.x = -0.25 + Math.cos(t * 0.7 + h.fase) * 0.2;
    }
    for (const c of confetes) {
      const k = (c.f + t * 0.06 * c.v) % 1;
      c.m.position.y = O.y + 18 - k * 17;
      c.m.position.x = c.x0 + Math.sin(t * 1.3 + c.giro) * 0.6;
      c.m.position.z = c.z0 + Math.cos(t * 1.1 + c.giro) * 0.4;
      c.m.rotation.set(t * 2 + c.giro, t * 1.4 + c.giro, 0);
    }
    for (const fa of faiscas) {
      const k = (fa.f + t * 0.9) % 1;
      const a = fa.f * 40;
      const dist = k * 1.1;
      fa.m.position.set(
        fa.x + Math.cos(a) * dist,
        fa.y + fa.v * k - 5 * k * k,
        fa.z + Math.sin(a) * dist,
      );
      fa.m.scaling.setAll(1 - k * 0.7);
    }
  });
  let fixa: { p: Vector3; a: Vector3 } | null = null;
  scene.onBeforeCameraRenderObservable.add((cam) => {
    if (!fixa) return;
    const c = cam as TargetCamera;
    c.position.copyFrom(fixa.p);
    c.setTarget(fixa.a);
    c.maxZ = 900;
    c.getViewMatrix(true);
    scene.updateTransformMatrix(true);
  });
  const api: Esboco80 & Record<string, unknown> = {
    montar,
    pontos,
    camera(pos, alvo, fov) {
      fixa = pos && alvo ? { p: new Vector3(...pos), a: new Vector3(...alvo) } : null;
      if (fov && scene.activeCamera) scene.activeCamera.fov = (fov * Math.PI) / 180;
    },
    hora(h) {
      e.pausarDia = true;
      e.hora = h === 0 ? 0.42 : h === 1 ? 0.735 : 0.95;
      noiteFunda = h === 2;
      for (const m of moicanos) m.material = neon('#3a9cff', h === 2 ? 1.3 : 0.5);
      for (const m of ctxBairro.luzesRua ?? [])
        m.material = neon('#ffe8b0', h === 2 ? 1.4 : h === 1 ? 0.9 : 0.35);
      // a noite de verdade no chão: o piso de luz do mundo baixa (no tema, um campo do céu)
      for (const nome of ['atlas', 'atlas-plantas']) {
        const m = scene.getMaterialByName(nome) as StandardMaterial | null;
        if (m) m.emissiveColor.setAll(h === 2 ? 0.45 : h === 1 ? 0.8 : 1);
      }
    },
    show,
    sigaMe(ligado: boolean) {
      sigaMeLigado = ligado;
      for (const m of sigaMe) m.setEnabled(ligado && showLigado);
    },
    semJogador() {
      // o jogador fica escondido debaixo do cruzamento, no meio do bairro: os pedaços do mundo
      // carregam em volta do centro (nada flutua sem chão nas fotos)
      e.teleportar!(O.ox + 98, O.oz + 85, O.y - 8);
    },
    correr(sim: boolean) {
      tFixo = sim ? null : 1.7;
    },
    mostrarUi() {
      for (const el of Array.from(document.body.querySelectorAll<HTMLElement>('*')))
        el.style.visibility = '';
      document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
      window.dispatchEvent(new Event('resize'));
    },
    quadro: () => abrirQuadro80(),
    banca: () => abrirBanca80(),
    festa: () => festa80(),
    folha: () => void folhaDeDesenhos(),
  };
  (window as unknown as { __esboco: unknown }).__esboco = api;
}
