/**
 * Esboço da spec 028 (só com `?esboco=marca`): a identidade do Kubitoy renderizada no nosso motor,
 * para a marca (fora do jogo). O `main.ts` importa este arquivo sob demanda e não abre o jogo: a
 * página vira um estúdio, com uma peça por vez (`&peca=`).
 *
 * A marca é "brinquedo" e "a turma toda" (o dono, 28 nov: o toy e o que só o nosso jogo tem, e
 * não um cubo, para não lembrar o Minecraft; o símbolo é a turma, não um herói só): os bonecos de
 * verdade com as fantasias, os brinquedos de andar, o balão, a pipa, a casinha e os bichos, no
 * acabamento de plástico macio de prateleira. Nada de terreno de blocos, de cubos soltos, de chão
 * quadriculado, de pixel ou de letra (o logo entra depois, por cima).
 *
 * - `icone-2` e `icone-3`: o ícone do app, dois ou três bonecos de fantasia bem de perto, os
 *   rostos grandes enchendo o quadro, encostados, no céu chapado;
 * - `retrato-turma`: o retrato da turma (quatro bonecos) em fundo transparente, para a prancha;
 * - `capa`: a capa da loja, a turma em dois planos com o herói perto da lente, o céu limpo em cima;
 * - `abertura`: o fundo da tela de abertura, em pé, na mesma linha.
 *
 * Os materiais do jogo passam pelo "capricho" de cartaz: a mesma cor de plástico, com mais luz e
 * sombra (o jogo tem a difusa baixa e o piso de luz alto, para ler em qualquer hora), o brilho de
 * plástico, a sombra macia do sol de fim de tarde (de lado e rasante), a borda iluminada por trás,
 * a oclusão (SSAO), a névoa leve no fundo e o primeiro plano desfocado. Só aqui, as asas do
 * dragãozinho ficam de uma cor só (o degradê de três cores puxava para o arco-íris).
 */
import { Engine } from '@babylonjs/core/Engines/engine';
import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine';
import { Scene } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { ImageProcessingConfiguration } from '@babylonjs/core/Materials/imageProcessingConfiguration';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { DefaultRenderingPipeline } from '@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline';
import { SSAO2RenderingPipeline } from '@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/ssao2RenderingPipeline';
import { DepthOfFieldEffectBlurLevel } from '@babylonjs/core/PostProcesses/depthOfFieldEffect';
import '@babylonjs/core/PostProcesses/RenderPipeline/postProcessRenderPipelineManagerSceneComponent';
import '@babylonjs/core/Rendering/prePassRendererSceneComponent';
import '@babylonjs/core/Rendering/geometryBufferRendererSceneComponent';
import '@babylonjs/core/Rendering/depthRendererSceneComponent';
import { criarBoneco } from '../render/boneco';
import { caixaArredondada, cilindro, dadosPlaca, esfera } from '../render/formas';
import { aparenciaPadrao, type Aparencia, type ModeloId, type PremiumVestido } from '../personagem/aparencia';
import { calcularPose } from '../personagem/poses';
import { aplicarJuntas, type Juntas } from '../personagem/gestos';
import { montarBichoPremium, type IdBichoPremium } from '../render/bichoPremium';

declare global {
  interface Window {
    /** O estúdio da marca: a peça montada e pronta para a foto. */
    __marca?: { pronta: boolean; peca: string; erro?: string };
  }
}

type V3 = [number, number, number];

/** As cores da marca (as de apoio do orquestrador, mais as do jogo). */
export const COR = {
  mel: '#FFB423',
  ceu: '#5BB6F0',
  lilas: '#9A72DE',
  /** As asas do dragãozinho na marca: um lilás claro só, com o brilho do plástico. */
  asa: '#a68ae6',
};

// ------------------------------------------------------------------ o estúdio

export interface Estudio {
  engine: AbstractEngine;
  scene: Scene;
  camera: FreeCamera;
  sol: DirectionalLight;
  ceu: HemisphericLight;
  sombras: ShadowGenerator;
  /** Materiais da marca, por cor, brilho e piso de luz. */
  mat(hex: string, brilho?: number, luz?: number): StandardMaterial;
  /** O que só se faz com a câmera no lugar (o céu de frente para ela). */
  depois: Array<() => void>;
  /** No cenário do jogo: o teto da cor dos bonecos (o branco sem estourar), o piso de luz e o brilho. */
  tetoCor?: number;
  pisoCor?: number;
  tetoBrilho?: number;
}

function criarEstudio(canvas: HTMLCanvasElement, fundoTransparente: boolean): Estudio {
  const engine = new Engine(canvas, true, { preserveDrawingBuffer: true, premultipliedAlpha: false, alpha: true, stencil: true }, false);
  // (o dobro dos pixels por dentro: o contorno liso de um render de cartaz; na abertura, com 3,6
  // milhões de pontos, fica no tamanho dela)
  engine.setHardwareScalingLevel(innerWidth * innerHeight > 3e6 ? 1 : 0.5);
  const scene = new Scene(engine);
  scene.clearColor = fundoTransparente ? new Color4(0, 0, 0, 0) : new Color4(0.36, 0.71, 0.94, 1);
  scene.ambientColor = new Color3(0, 0, 0);
  const ip = scene.imageProcessingConfiguration;
  ip.toneMappingEnabled = true;
  // (o tom neutro do jogo: o ACES deixava a grama e o céu acinzentados)
  ip.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_KHR_PBR_NEUTRAL;
  ip.exposure = 1.0;
  ip.contrast = 1.1;
  const camera = new FreeCamera('marca-camera', new Vector3(0, 1, -6), scene);
  camera.minZ = 0.1;
  camera.maxZ = 500;
  // o céu: azul de cima, morno de baixo (a luz rebatida da grama)
  const ceu = new HemisphericLight('marca-ceu', new Vector3(0.1, 1, -0.3), scene);
  ceu.intensity = 0.5;
  ceu.diffuse = new Color3(0.72, 0.84, 1);
  ceu.groundColor = new Color3(0.46, 0.44, 0.3);
  ceu.specular = new Color3(0.1, 0.12, 0.16);
  // o sol de fim de tarde: morno, de lado e baixo (a luz rasante que desenha os morros)
  const sol = new DirectionalLight('marca-sol', new Vector3(-0.78, -0.42, 0.46), scene);
  sol.position = new Vector3(30, 20, -20);
  sol.intensity = 1.7;
  sol.diffuse = new Color3(1, 0.86, 0.66);
  sol.specular = new Color3(1, 0.9, 0.76);
  // a borda iluminada, de trás e de lado: o contorno morno que separa o boneco do fundo
  const recorte = new DirectionalLight('marca-recorte', new Vector3(0.55, -0.3, 1), scene);
  recorte.intensity = 1.35;
  recorte.diffuse = new Color3(1, 0.9, 0.72);
  recorte.specular = new Color3(1, 0.92, 0.8);
  const sombras = new ShadowGenerator(4096, sol);
  // (a sombra de contato: firme no pé e macia longe dele, como a de um estúdio)
  sombras.useContactHardeningShadow = true;
  sombras.contactHardeningLightSizeUVRatio = 0.035;
  sombras.filteringQuality = ShadowGenerator.QUALITY_HIGH;
  sombras.bias = 0.0008;
  sombras.normalBias = 0.012;
  // (sombra macia, nunca preta: o céu clareia o lado de dentro)
  sombras.darkness = 0.4;
  return { engine, scene, camera, sol, ceu, sombras, mat: materialDeMarca(scene), depois: [] };
}

/** Os materiais da marca (por cor, brilho e piso de luz), guardados por chave. */
export function materialDeMarca(scene: Scene): Estudio['mat'] {
  const cache = new Map<string, StandardMaterial>();
  return (hex: string, brilho = 0.35, luz = 0.05) => {
    const k = `${hex}|${brilho}|${luz}`;
    const ja = cache.get(k);
    if (ja) return ja;
    const m = new StandardMaterial(`marca-${k}`, scene);
    const c = Color3.FromHexString(hex);
    m.diffuseColor = c.scale(0.95);
    m.emissiveColor = c.scale(luz);
    m.specularColor = new Color3(brilho, brilho, brilho);
    m.specularPower = 56;
    cache.set(k, m);
    return m;
  };
}

/**
 * O capricho de cartaz nos materiais do jogo: o plástico tem a difusa baixa (0,2) e o piso de luz
 * alto (0,32), para ler em qualquer hora no celular; aqui a cor vira difusa (com a sombra de
 * verdade), um tico de piso e o brilho de plástico macio.
 */
function caprichar(e: Estudio, raiz: TransformNode): void {
  const feitos = new Map<StandardMaterial, StandardMaterial>();
  for (const m of raiz.getChildMeshes()) {
    const old = m.material;
    if (!(old instanceof StandardMaterial) || old.name.startsWith('marca-')) continue;
    let novo = feitos.get(old);
    if (!novo) {
      novo = new StandardMaterial(`marca-capricho-${old.name}`, e.scene);
      const em = old.emissiveColor;
      let base = em.r + em.g + em.b > 0.01 ? em.scale(1 / 0.32) : old.diffuseColor.scale(1 / 0.2);
      // (no cenário do jogo, o branco nunca chega ao branco puro: o lençol e a crina guardam o
      // volume e a sombra, sem estourar)
      const topo = Math.max(base.r, base.g, base.b);
      if (e.tetoCor && topo > e.tetoCor) base = base.scale(e.tetoCor / topo);
      novo.diffuseColor = base.scale(0.92);
      novo.emissiveColor = base.scale(e.pisoCor ?? 0.07);
      const s = Math.min(e.tetoBrilho ?? 0.55, old.specularColor.r * 0.6 + 0.14);
      novo.specularColor = new Color3(s, s, s);
      novo.specularPower = 44;
      novo.alpha = old.alpha;
      novo.backFaceCulling = old.backFaceCulling;
      novo.diffuseTexture = old.diffuseTexture;
      novo.emissiveTexture = old.emissiveTexture;
      novo.useAlphaFromDiffuseTexture = old.useAlphaFromDiffuseTexture;
      novo.transparencyMode = old.transparencyMode;
      feitos.set(old, novo);
    }
    m.material = novo;
  }
}

/**
 * Só na marca: a membrana das asas do dragãozinho de uma cor só (o lilás claro, com o brilho do
 * plástico), em vez do degradê verde-água, violeta e rosa, que puxava para o arco-íris. Os ossos
 * dourados ficam. A membrana é a malha pintada por vértice debaixo das juntas das asas.
 */
function asasDeUmaCor(e: Estudio, raiz: TransformNode): void {
  for (const no of raiz.getChildTransformNodes(false)) {
    if (!/-junta-asa[ED]$/.test(no.name)) continue;
    for (const m of no.getChildMeshes(true)) {
      if (!(m instanceof Mesh) || !m.isVerticesDataPresent(VertexBuffer.ColorKind)) continue;
      m.removeVerticesData(VertexBuffer.ColorKind);
      m.material = e.mat(COR.asa, 0.5, 0.1);
    }
  }
}

function sombrear(e: Estudio, raiz: TransformNode, recebe = true): void {
  for (const m of raiz.getChildMeshes()) {
    e.sombras.addShadowCaster(m, false);
    m.receiveShadows = recebe;
  }
}

/** O pós de cartaz: MSAA, o brilho leve, a vinheta, a oclusão e o primeiro plano desfocado. */
function posDeCartaz(e: Estudio, op: { vinheta?: boolean; ssao?: boolean; foco?: number; fStop?: number }): void {
  const p = new DefaultRenderingPipeline('marca-pos', true, e.scene, [e.camera]);
  p.samples = 4;
  p.fxaaEnabled = false;
  p.bloomEnabled = true;
  p.bloomThreshold = 0.9;
  p.bloomWeight = 0.18;
  p.bloomKernel = 64;
  p.bloomScale = 0.5;
  p.imageProcessingEnabled = true;
  p.imageProcessing.toneMappingEnabled = true;
  p.imageProcessing.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_KHR_PBR_NEUTRAL;
  p.imageProcessing.exposure = 1.0;
  p.imageProcessing.contrast = 1.1;
  if (op.vinheta) {
    p.imageProcessing.vignetteEnabled = true;
    p.imageProcessing.vignetteWeight = 1.3;
    p.imageProcessing.vignetteStretch = 0.5;
    p.imageProcessing.vignetteColor = new Color4(0.16, 0.12, 0.3, 0);
  }
  if (op.foco) {
    // (o foco no herói: as flores bem perto da lente e os morros lá no fundo, macios)
    p.depthOfFieldEnabled = true;
    p.depthOfFieldBlurLevel = DepthOfFieldEffectBlurLevel.High;
    p.depthOfField.focalLength = 150;
    p.depthOfField.fStop = op.fStop ?? 1.4;
    p.depthOfField.focusDistance = op.foco * 1000;
  }
  if (op.ssao) {
    const ssao = new SSAO2RenderingPipeline('marca-ssao', e.scene, { ssaoRatio: 1, blurRatio: 1 }, [e.camera]);
    ssao.radius = 0.6;
    ssao.totalStrength = 1.1;
    ssao.samples = 24;
    ssao.expensiveBlur = true;
    ssao.maxZ = 150;
  }
}

/** A névoa leve do fundo, na cor do horizonte (a profundidade de um cenário de prateleira). */
function nevoa(e: Estudio, cor: string, de: number, ate: number): void {
  e.scene.fogMode = Scene.FOGMODE_LINEAR;
  e.scene.fogColor = Color3.FromHexString(cor);
  e.scene.fogStart = de;
  e.scene.fogEnd = ate;
}

// ------------------------------------------------------------------ os bonecos e os brinquedos

/** Um boneco nosso, de verdade, numa pose e com o capricho. */
export function boneco(
  e: Estudio,
  ap: Aparencia,
  pos: V3,
  yaw: number,
  pose: { pulo?: boolean; corre?: number; juntas?: Juntas } = {},
): TransformNode {
  const b = criarBoneco(e.scene, ap, `marca-boneco-${pos.join('_')}`);
  let p = calcularPose({ andando: false, correndo: !!pose.corre, noAr: !!pose.pulo, minerando: false, colocando: false, tempo: pose.corre ?? 0 });
  p = { ...p, piscar: false };
  if (pose.juntas) p = aplicarJuntas(p, pose.juntas, 1);
  b.posicionar(pos[0], pos[1], pos[2], yaw);
  b.aplicarPose(p);
  caprichar(e, b.raiz);
  asasDeUmaCor(e, b.raiz);
  sombrear(e, b.raiz);
  return b.raiz;
}

function ap(modelo: ModeloId, fantasia?: string, extra: Partial<Aparencia> = {}, premium?: PremiumVestido): Aparencia {
  return {
    ...aparenciaPadrao(modelo),
    ...(fantasia ? { fantasia: { id: fantasia, cor: 0 } } : {}),
    ...(premium ? { premium } : {}),
    ...extra,
  };
}

/** Um bicho da lojinha (o unicórnio, o pinguim), com o capricho. */
export function bicho(e: Estudio, id: IdBichoPremium, pos: V3, yaw: number, escala: number): TransformNode {
  const b = montarBichoPremium(e.scene, id);
  b.raiz.position.set(pos[0], pos[1], pos[2]);
  b.raiz.rotation.y = yaw;
  b.raiz.scaling.setAll(escala);
  caprichar(e, b.raiz);
  sombrear(e, b.raiz);
  return b.raiz;
}

/** O balão de brinquedo (a bola de plástico brilhante, o brilho de cima, o nozinho e o barbante). */
export function balao(e: Estudio, pos: V3, mao: V3, cor: string, s = 1, giro = 0): void {
  const raiz = new TransformNode('marca-balao', e.scene);
  const bola = esfera('marca-balao-bola', e.scene, 0.55 * s, e.mat(cor, 0.85, 0.1), [1, 1.15, 1], 40);
  bola.parent = raiz;
  // (o reflexo da janela de luz no plástico: o volume do balão)
  const reflexo = esfera('marca-balao-reflexo', e.scene, 0.1 * s, e.mat('#ffffff', 0.2, 0.9), [0.7, 1.2, 0.3], 16);
  reflexo.position.set(-0.22 * s, 0.26 * s, -0.43 * s);
  reflexo.rotation.z = 0.5;
  reflexo.parent = raiz;
  const no = cilindro('marca-balao-no', e.scene, 0.12 * s, 0.03 * s, 0.07 * s, e.mat(cor, 0.5, 0.06));
  no.position.y = -0.66 * s;
  no.parent = raiz;
  raiz.position.set(pos[0], pos[1], pos[2]);
  // (o reflexo sempre do lado de quem olha)
  raiz.rotation.y = giro;
  const pts: Vector3[] = [];
  const de = new Vector3(pos[0], pos[1] - 0.72 * s, pos[2]);
  const ate = new Vector3(mao[0], mao[1], mao[2]);
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    const p = Vector3.Lerp(de, ate, u);
    p.x += Math.sin(u * Math.PI * 2) * 0.12 * s;
    pts.push(p);
  }
  const fio = MeshBuilder.CreateTube('marca-balao-fio', { path: pts, radius: 0.012 * s, tessellation: 6 }, e.scene);
  fio.material = e.mat('#fff8ec', 0.1, 0.3);
  sombrear(e, raiz);
}

/** A pipa no céu, com volume: o losango estofado, a faixa mel em relevo, as varetas, os laços e a linha. */
export function pipa(e: Estudio, pos: V3, mao: V3 | null, s = 1, giro = 0): void {
  const raiz = new TransformNode('marca-pipa', e.scene);
  const losango = (w: number, h: number): Array<[number, number]> => [
    [0, h],
    [w, 0.15 * h],
    [0, -h],
    [-w, 0.15 * h],
  ];
  const corpo = new Mesh('marca-pipa-corpo', e.scene);
  dadosPlaca(losango(0.55 * s, 0.78 * s), 0.12 * s).applyToMesh(corpo);
  corpo.material = e.mat('#8c62d6', 0.3, 0.02);
  corpo.parent = raiz;
  const meio = new Mesh('marca-pipa-meio', e.scene);
  dadosPlaca(losango(0.26 * s, 0.37 * s), 0.06 * s).applyToMesh(meio);
  meio.position.z = -0.08 * s;
  meio.material = e.mat(COR.mel, 0.6, 0.12);
  meio.parent = raiz;
  for (const [a, b] of [
    [new Vector3(0, 0.78 * s, -0.08 * s), new Vector3(0, -0.78 * s, -0.08 * s)],
    [new Vector3(-0.55 * s, 0.12 * s, -0.08 * s), new Vector3(0.55 * s, 0.12 * s, -0.08 * s)],
  ] as const) {
    const v = MeshBuilder.CreateTube('marca-pipa-vareta', { path: [a, b], radius: 0.022 * s, tessellation: 8, cap: Mesh.CAP_ALL }, e.scene);
    v.material = e.mat('#f6e2b8', 0.4, 0.1);
    v.parent = raiz;
  }
  for (let i = 0; i < 4; i++) {
    const laco = esfera('marca-pipa-laco', e.scene, 0.11 * s, e.mat(i % 2 ? COR.mel : '#ffffff', 0.4, 0.12), [1.6, 0.7, 0.6], 14);
    laco.position.set(0.06 * Math.sin(i * 1.7) * s, (-0.98 - i * 0.32) * s, 0);
    laco.parent = raiz;
  }
  raiz.position.set(pos[0], pos[1], pos[2]);
  raiz.rotation.set(0.15, -0.35 + giro, 0.25);
  if (mao) {
    const de = new Vector3(pos[0], pos[1] - 0.7 * s, pos[2]);
    const ate = new Vector3(mao[0], mao[1], mao[2]);
    const pts: Vector3[] = [];
    for (let i = 0; i <= 20; i++) {
      const u = i / 20;
      const p = Vector3.Lerp(de, ate, u);
      p.y -= Math.sin(u * Math.PI) * 0.6;
      pts.push(p);
    }
    const linha = MeshBuilder.CreateTube('marca-pipa-linha', { path: pts, radius: 0.01, tessellation: 5 }, e.scene);
    linha.material = e.mat('#ffffff', 0.1, 0.4);
  }
}

/**
 * A casinha de brinquedo (de prateleira: as paredes creme de cantos redondos, o telhado lilás em
 * duas abas macias, a porta mel e as janelas redondas acesas de céu).
 */
function casinha(e: Estudio, pos: V3, yaw: number, s = 1): void {
  const raiz = new TransformNode('marca-casinha', e.scene);
  const parede = caixaArredondada('marca-casinha-parede', e.scene, 3.2, 2.2, 2.6, 0.28, e.mat('#fff1dc', 0.25, 0.06), 6);
  parede.position.y = 1.1;
  parede.parent = raiz;
  for (const x of [-1, 1]) {
    const aba = caixaArredondada('marca-casinha-aba', e.scene, 3.6, 0.32, 2.0, 0.14, e.mat(COR.lilas, 0.4, 0.06), 6);
    aba.position.set(0, 2.62, x * 0.66);
    aba.rotation.x = x * 0.62;
    aba.parent = raiz;
  }
  const porta = caixaArredondada('marca-casinha-porta', e.scene, 0.8, 1.3, 0.16, 0.14, e.mat(COR.mel, 0.4, 0.06), 4);
  porta.position.set(0.55, 0.65, -1.3);
  porta.parent = raiz;
  const mac = esfera('marca-casinha-macaneta', e.scene, 0.06, e.mat('#fff4c8', 0.6, 0.2), [1, 1, 1], 10);
  mac.position.set(0.82, 0.68, -1.4);
  mac.parent = raiz;
  const janela = MeshBuilder.CreateCylinder('marca-casinha-janela', { diameter: 0.7, height: 0.1, tessellation: 32 }, e.scene);
  janela.rotation.x = Math.PI / 2;
  janela.position.set(-0.75, 1.3, -1.32);
  janela.material = e.mat('#bfe6ff', 0.8, 0.35);
  janela.parent = raiz;
  const aro = MeshBuilder.CreateTorus('marca-casinha-aro', { diameter: 0.74, thickness: 0.09, tessellation: 32 }, e.scene);
  aro.rotation.x = Math.PI / 2;
  aro.position.set(-0.75, 1.3, -1.35);
  aro.material = e.mat('#ffffff', 0.4, 0.15);
  aro.parent = raiz;
  const chamine = caixaArredondada('marca-casinha-chamine', e.scene, 0.42, 0.8, 0.42, 0.1, e.mat('#f2a65a', 0.3, 0.05), 4);
  chamine.position.set(0.9, 3.0, 0.5);
  chamine.parent = raiz;
  raiz.position.set(pos[0], pos[1], pos[2]);
  raiz.rotation.y = yaw;
  raiz.scaling.setAll(s);
  sombrear(e, raiz);
}

// ------------------------------------------------------------------ o cenário

/** O céu em degradê (do alto ao horizonte, do tamanho da vista) e o brilho do sol num lado. */
function ceuDeFundo(e: Estudio, alto: string, horizonte: string, sol: [number, number] | null, dist = 160): void {
  const t = new DynamicTexture('marca-ceu-tex', { width: 512, height: 1024 }, e.scene, true);
  const g = t.getContext() as unknown as CanvasRenderingContext2D;
  const gr = g.createLinearGradient(0, 0, 0, 1024);
  gr.addColorStop(0, alto);
  gr.addColorStop(0.7, horizonte);
  gr.addColorStop(1, horizonte);
  g.fillStyle = gr;
  g.fillRect(0, 0, 512, 1024);
  if (sol) {
    const rg = g.createRadialGradient(sol[0] * 512, sol[1] * 1024, 0, sol[0] * 512, sol[1] * 1024, 300);
    rg.addColorStop(0, 'rgba(255,240,200,0.9)');
    rg.addColorStop(0.3, 'rgba(255,214,150,0.35)');
    rg.addColorStop(1, 'rgba(255,210,150,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 512, 1024);
  }
  t.update();
  const m = new StandardMaterial('marca-ceu-mat', e.scene);
  m.diffuseColor = Color3.Black();
  m.specularColor = Color3.Black();
  m.emissiveTexture = t;
  m.disableLighting = true;
  m.fogEnabled = false;
  const p = MeshBuilder.CreatePlane('marca-ceu', { width: 1, height: 1 }, e.scene);
  p.material = m;
  p.isPickable = false;
  // (depois de a câmera estar no lugar: o céu de frente para ela, do tamanho exato da vista)
  e.depois.push(() => {
    const c = e.camera;
    const frente = c.getDirection(Vector3.Forward());
    p.position.copyFrom(c.position.add(frente.scale(dist)));
    p.rotation.copyFrom(c.rotation);
    const alt = 2 * dist * Math.tan(c.fov / 2) * 1.06;
    p.scaling.set(alt * (innerWidth / innerHeight) * 1.06, alt, 1);
  });
}

/** Uma nuvem fofa de bolinhas, com a luz do sol (o lado do sol morno, o de baixo azulado). */
function nuvem(e: Estudio, pos: V3, s: number): void {
  const raiz = new TransformNode('marca-nuvem', e.scene);
  const m = new StandardMaterial('marca-nuvem-mat', e.scene);
  m.diffuseColor = new Color3(1, 0.97, 0.92);
  m.emissiveColor = new Color3(0.42, 0.47, 0.58);
  m.specularColor = new Color3(0.05, 0.05, 0.05);
  m.fogEnabled = false;
  for (const [x, y, z, r] of [
    [0, 0, 0, 1],
    [-1.1, -0.25, 0.1, 0.72],
    [1.1, -0.2, 0, 0.8],
    [-0.5, 0.45, -0.1, 0.7],
    [0.55, 0.4, 0, 0.66],
    [1.9, -0.35, 0.1, 0.5],
    [-1.85, -0.4, 0, 0.48],
  ] as const) {
    const b = esfera('marca-nuvem-b', e.scene, r, m, [1, 0.82, 0.8], 24);
    b.position.set(x, y, z);
    b.parent = raiz;
  }
  raiz.position.set(pos[0], pos[1], pos[2]);
  raiz.scaling.setAll(s);
}

/**
 * Um morro redondo de grama de brinquedo (sem bloco): o verde varia em manchas macias, mais claro
 * no alto e mais fundo no pé; recebe as sombras.
 */
function morro(e: Estudio, pos: V3, raio: V3, cores: [string, string, string], semente = 1): Mesh {
  const m = MeshBuilder.CreateSphere('marca-morro', { diameter: 2, segments: 96, updatable: false }, e.scene);
  const p = m.getVerticesData(VertexBuffer.PositionKind)!;
  const [c0, c1, c2] = cores.map((c) => Color3.FromHexString(c));
  const cols: number[] = [];
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i];
    const y = p[i + 1];
    const z = p[i + 2];
    const n =
      0.5 +
      0.25 * Math.sin(x * 7.1 + semente) * Math.cos(z * 6.3 - semente) +
      0.25 * Math.sin((x + z) * 13.7 + semente * 2.1);
    const alto = Math.max(0, Math.min(1, (y + 0.2) / 1.2));
    let c = Color3.Lerp(c0, c1, Math.max(0, Math.min(1, n)));
    c = Color3.Lerp(c, c2, alto * 0.45);
    cols.push(c.r, c.g, c.b, 1);
  }
  m.setVerticesData(VertexBuffer.ColorKind, cols);
  m.scaling.set(raio[0], raio[1], raio[2]);
  m.position.set(pos[0], pos[1], pos[2]);
  const mt = new StandardMaterial(`marca-morro-mat-${semente}`, e.scene);
  mt.diffuseColor = new Color3(0.92, 0.92, 0.92);
  mt.emissiveColor = new Color3(0.04, 0.05, 0.03);
  mt.specularColor = new Color3(0.04, 0.05, 0.03);
  m.material = mt;
  m.receiveShadows = true;
  return m;
}

const VERDES: [string, string, string] = ['#3d9a3e', '#5cb84c', '#a6dc6a'];
const VERDES_LONGE: [string, string, string] = ['#57ad55', '#78c768', '#b8e48a'];

/** Uma arvorezinha de pirulito (a copa de bolinhas e o tronco), de brinquedo. */
function arvore(e: Estudio, pos: V3, s: number, cor = '#3fae4a'): void {
  const raiz = new TransformNode('marca-arvore', e.scene);
  const tronco = cilindro('marca-arvore-tronco', e.scene, 1.1, 0.14, 0.11, e.mat('#9a6238', 0.15, 0.04));
  tronco.position.y = 0.55;
  tronco.parent = raiz;
  for (const [x, y, z, r] of [
    [0, 1.55, 0, 0.72],
    [-0.42, 1.35, 0.1, 0.5],
    [0.44, 1.38, -0.05, 0.52],
    [0.05, 1.95, 0, 0.45],
  ] as const) {
    const b = esfera('marca-arvore-copa', e.scene, r, e.mat(cor, 0.2, 0.04), [1, 1, 1], 24);
    b.position.set(x, y, z);
    b.parent = raiz;
  }
  raiz.position.set(pos[0], pos[1], pos[2]);
  raiz.scaling.setAll(s);
  sombrear(e, raiz);
}

/** Florzinhas (o miolo mel e as pétalas creme ou lilás: nunca o arco-íris). */
function flores(e: Estudio, centro: V3, n: number, raio: number, semente: number, s = 1): void {
  let r0 = semente;
  const rnd = () => {
    r0 = (r0 * 16807) % 2147483647;
    return r0 / 2147483647;
  };
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * raio;
    const raiz = new TransformNode('marca-flor', e.scene);
    const cor = rnd() < 0.55 ? '#fff4dc' : '#c9b2f0';
    for (let k = 0; k < 5; k++) {
      const p = esfera('marca-petala', e.scene, 0.07, e.mat(cor, 0.2, 0.12), [1, 0.4, 0.6], 10);
      const b = (k / 5) * Math.PI * 2;
      p.position.set(Math.cos(b) * 0.07, 0, Math.sin(b) * 0.07);
      p.rotation.y = -b;
      p.parent = raiz;
    }
    const miolo = esfera('marca-miolo', e.scene, 0.05, e.mat(COR.mel, 0.3, 0.15), [1, 0.6, 1], 10);
    miolo.parent = raiz;
    raiz.position.set(centro[0] + Math.cos(a) * r, centro[1], centro[2] + Math.sin(a) * r);
    raiz.rotation.x = -0.25;
    raiz.scaling.setAll(s);
  }
}

/** A sombra macia de contato, no fundo transparente (um disco em degradê). */
function sombraDeContato(e: Estudio, pos: V3, raio: number, raioZ = raio): void {
  const t = new DynamicTexture('marca-sombra-tex', { width: 256, height: 256 }, e.scene, true);
  const g = t.getContext() as unknown as CanvasRenderingContext2D;
  const rg = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  rg.addColorStop(0, 'rgba(40,24,60,0.45)');
  rg.addColorStop(0.55, 'rgba(40,24,60,0.2)');
  rg.addColorStop(1, 'rgba(40,24,60,0)');
  g.clearRect(0, 0, 256, 256);
  g.fillStyle = rg;
  g.fillRect(0, 0, 256, 256);
  t.hasAlpha = true;
  t.update();
  const m = new StandardMaterial('marca-sombra-mat', e.scene);
  m.diffuseTexture = t;
  m.useAlphaFromDiffuseTexture = true;
  m.disableLighting = true;
  m.emissiveColor = Color3.White();
  m.specularColor = Color3.Black();
  const p = MeshBuilder.CreateGround('marca-sombra', { width: raio * 2, height: raioZ * 2 }, e.scene);
  p.material = m;
  p.position.set(pos[0], pos[1], pos[2]);
}

function mirar(e: Estudio, olho: V3, alvo: V3, fov: number): void {
  e.camera.position.set(olho[0], olho[1], olho[2]);
  e.camera.setTarget(new Vector3(alvo[0], alvo[1], alvo[2]));
  e.camera.fov = fov;
}

// ------------------------------------------------------------------ a turma

/**
 * A turma da marca, de cores bem diferentes entre si (a 48 px, cada um tem de se separar do outro):
 * o dragãozinho verde-água, a bruxinha de chapéu roxo, a fantasminha branca e o monstrinho
 * verde-musgo; e o boneco da moto dourada.
 */
export const TURMA = {
  dragao: () => ap('andarilho', 'dragao', { roupaCor: 2 }),
  bruxinha: () => ap('herbolaria', 'bruxinha-festa'),
  fantasminha: () => ap('tecela', 'fantasminha-festa'),
  monstrinho: () => ap('ferreiro', 'monstrinho-peludo'),
  moto: () => ap('exploradora', undefined, { montado: true }, { andar: 'motoquinha-dourada', chapeu: 'bone-helice' }),
};
export const ACENA: Juntas = { bdZ: 2.5, cabZ: 0.08, cabY: 0.15 };
export const ACENA_E: Juntas = { beZ: -2.5, cabZ: -0.08, cabY: -0.15 };

/** O ícone: o céu chapado da marca (sem morro e sem nuvem: o que mais lê a 48 px) e a sombra de baixo. */
function ceuChapado(e: Estudio): void {
  e.scene.clearColor = Color4.FromHexString('#5BB6F0FF');
}

const PECAS: Record<string, { transparente: boolean; montar(e: Estudio): void }> = {
  'icone-2': {
    transparente: false,
    montar(e) {
      // dois, bem de perto (cabeça e ombros), encostados: o dragãozinho na frente, acenando, e a
      // bruxinha um pouco atrás, encostando a cabeça na dele
      ceuChapado(e);
      boneco(e, TURMA.dragao(), [-0.36, 0, -0.18], Math.PI - 0.32, { juntas: ACENA });
      boneco(e, TURMA.bruxinha(), [0.42, 0, 0.12], Math.PI + 0.28, { juntas: { beZ: -0.5, cabZ: -0.12 } });
      mirar(e, [0.1, 1.5, -3.3], [0.04, 1.42, 0], 0.5);
      posDeCartaz(e, { ssao: true });
    },
  },
  'icone-3': {
    transparente: false,
    montar(e) {
      // três: o dragãozinho no meio, à frente; a bruxinha à esquerda e a fantasminha à direita,
      // um pouco atrás, as cabeças encostando
      ceuChapado(e);
      boneco(e, TURMA.dragao(), [0, 0, -0.25], Math.PI - 0.05, { juntas: ACENA });
      boneco(e, TURMA.bruxinha(), [-0.78, 0, 0.22], Math.PI + 0.32, { juntas: { bdZ: 0.4, cabZ: 0.1 } });
      boneco(e, TURMA.fantasminha(), [0.74, 0, 0.25], Math.PI - 0.38, { juntas: { beZ: -0.4, cabZ: -0.1 } });
      mirar(e, [0, 1.55, -4.3], [0, 1.42, 0], 0.5);
      posDeCartaz(e, { ssao: true });
    },
  },
  'retrato-turma': {
    transparente: true,
    montar(e) {
      // o retrato da turma para a prancha: quatro, juntinhos, de corpo inteiro
      // (o monstrinho pulando atrás: o rosto dele aparece por cima das cabeças)
      boneco(e, TURMA.monstrinho(), [-0.3, 0.8, 0.85], Math.PI + 0.12, { pulo: true, juntas: { beZ: -2.6, bdZ: 2.6 } });
      boneco(e, TURMA.bruxinha(), [-0.95, 0, 0.05], Math.PI + 0.35, { juntas: { bdZ: 0.45 } });
      boneco(e, TURMA.fantasminha(), [0.95, 0, 0.1], Math.PI - 0.35, { juntas: { beZ: -0.45 } });
      boneco(e, TURMA.dragao(), [0, 0, -0.45], Math.PI - 0.05, { juntas: ACENA });
      sombraDeContato(e, [0, 0.001, 0.1], 2.2, 1.5);
      mirar(e, [0, 1.6, -7.6], [0, 1.38, 0], 0.5);
    },
  },
  'turma-ceu': {
    transparente: true,
    montar(e) {
      // a turma do logotipo no céu (1º dez): os quatro lado a lado, de corpo inteiro, sem ninguém
      // escondido; o monstrinho na frente, acenando, para os olhinhos bordados e os dentinhos de
      // feltro aparecerem (no retrato de antes ele ficava atrás, só com a cabeça à vista)
      boneco(e, TURMA.bruxinha(), [-1.6, 0, 0.2], Math.PI + 0.38, { juntas: { bdZ: 0.45 } });
      boneco(e, TURMA.fantasminha(), [1.6, 0, 0.2], Math.PI - 0.38, { juntas: { beZ: -0.45 } });
      boneco(e, TURMA.dragao(), [0.58, 0, -0.2], Math.PI - 0.12, { juntas: ACENA });
      // (sem o bigode do modelo do ferreiro: na frente, ele aparecia como um risquinho branco)
      boneco(e, { ...TURMA.monstrinho(), rosto: 0 }, [-0.58, 0, -0.3], Math.PI + 0.12, { juntas: ACENA_E });
      mirar(e, [0, 1.45, -8.6], [0, 1.12, 0], 0.5);
    },
  },
  capa: {
    transparente: false,
    montar(e) {
      // a turma em dois planos: o dragãozinho grande, perto da lente, acenando e com o balão; atrás,
      // sobrepostos, a bruxinha e a fantasminha de mão dada, o monstrinho pulando, a moto chegando
      // e o unicórnio; a casinha e as árvores no fundo; a pipa no céu; o céu limpo em cima
      ceuDeFundo(e, '#2f8fe6', '#cfeaff', [0.86, 0.6]);
      nevoa(e, '#cfe6f6', 24, 110);
      nuvem(e, [-30, 18, 90], 3.0);
      nuvem(e, [26, 24, 100], 2.6);
      morro(e, [0, -11.2, 6], [22, 11.4, 12], VERDES, 1);
      morro(e, [0, -40, -12], [46, 39.8, 24], VERDES, 14);
      morro(e, [-26, -15, 34], [26, 16.5, 14], VERDES_LONGE, 2);
      morro(e, [26, -16, 40], [28, 17.8, 16], VERDES_LONGE, 4);
      morro(e, [0, -30, 80], [70, 31.5, 22], VERDES_LONGE, 5);
      casinha(e, [4.8, 0.0, 10.5], -0.5, 1.2);
      arvore(e, [-8.5, -0.4, 9], 1.3);
      arvore(e, [10.5, -0.6, 9.5], 1.2);
      arvore(e, [-3.5, 0.6, 16], 1.5);
      // o segundo plano, sobreposto
      boneco(e, TURMA.bruxinha(), [0.65, 0.2, 1.0], Math.PI - 0.45, { juntas: { beZ: -0.75, bdZ: 0.2 } });
      boneco(e, TURMA.fantasminha(), [1.5, 0.15, 1.35], Math.PI - 0.55, { juntas: { bdZ: 0.75, beZ: -0.2 } });
      boneco(e, TURMA.monstrinho(), [-0.3, 1.05, 1.9], Math.PI + 0.15, { pulo: true, juntas: { beZ: -2.6, bdZ: 2.6 } });
      boneco(e, TURMA.moto(), [3.4, 0.05, 2.4], -Math.PI / 2 - 0.65);
      bicho(e, 'unicornio', [5.6, -0.2, 3.6], -Math.PI / 2 - 0.4, 1.45);
      // o herói, perto da lente
      boneco(e, TURMA.dragao(), [-2.3, 0.18, -3.4], Math.PI - 0.35, { juntas: ACENA });
      balao(e, [-1.25, 3.3, -3.0], [-1.85, 1.55, -3.55], COR.mel, 0.75);
      pipa(e, [5.2, 6.2, 8], null, 1.3);
      flores(e, [0, 0.3, 0], 34, 7, 3);
      // (as flores bem na frente da lente, desfocadas)
      flores(e, [-0.8, 0.45, -6.4], 7, 1.2, 9, 1.6);
      flores(e, [3.4, 0.5, -6.0], 6, 1.0, 13, 1.6);
      mirar(e, [-0.6, 1.05, -9.4], [0.3, 2.3, 4], 0.6);
      // (sem a oclusão na capa: com o passe dela, o desfocado do primeiro plano não aparecia)
      posDeCartaz(e, { vinheta: true, foco: 6.7 });
    },
  },
  abertura: {
    transparente: false,
    montar(e) {
      // em pé, na mesma linha da capa: o dragãozinho grande embaixo, perto da lente; atrás, a turma
      // sobreposta no morro; a casinha; o balão e a pipa subindo no céu, que fica livre em cima
      ceuDeFundo(e, '#2a86e0', '#cfeaff', [0.82, 0.62]);
      nevoa(e, '#cfe6f6', 22, 100);
      nuvem(e, [-11, 24, 80], 2.2);
      nuvem(e, [12, 36, 90], 2.0);
      morro(e, [0, -9.2, 4], [12, 9.4, 9], VERDES, 9);
      morro(e, [0, -40, -10], [46, 39.8, 22], VERDES, 14);
      morro(e, [-14, -12.5, 28], [16, 13.2, 12], VERDES_LONGE, 10);
      morro(e, [15, -13.5, 32], [17, 14.2, 12], VERDES_LONGE, 12);
      casinha(e, [3.2, 0.0, 8.5], -0.4, 1.05);
      arvore(e, [-4.4, -0.4, 7], 1.25);
      boneco(e, TURMA.bruxinha(), [0.35, 0.18, 1.2], Math.PI - 0.4, { juntas: { beZ: -0.75, bdZ: 0.2 } });
      boneco(e, TURMA.fantasminha(), [1.2, 0.1, 1.55], Math.PI - 0.5, { juntas: { bdZ: 0.75, beZ: -0.2 } });
      boneco(e, TURMA.monstrinho(), [-1.2, 0.95, 1.9], Math.PI + 0.3, { pulo: true, juntas: { beZ: -2.6, bdZ: 2.6 } });
      boneco(e, TURMA.dragao(), [-0.55, 0.1, -3.0], Math.PI - 0.15, { juntas: ACENA_E });
      balao(e, [0.7, 4.6, -1.0], [-0.05, 1.5, -3.15], COR.mel, 0.8);
      pipa(e, [-1.6, 8.4, 6], null, 1.2);
      flores(e, [0, 0.25, 0.5], 24, 4.5, 5);
      flores(e, [0.8, 0.3, -6.6], 6, 1.0, 21, 1.5);
      // (a câmera um tico para a esquerda: a asa do dragãozinho cabe inteira na beira)
      mirar(e, [-0.75, 1.15, -8.9], [-0.15, 4.0, 4], 0.78);
      posDeCartaz(e, { vinheta: true, foco: 5.9 });
    },
  },
};

export async function prepararEsbocoMarca(app: HTMLElement): Promise<void> {
  const peca = new URLSearchParams(location.search).get('peca') ?? 'icone-3';
  window.__marca = { pronta: false, peca };
  const def = PECAS[peca];
  if (!def) {
    window.__marca.erro = `peça desconhecida: ${peca}`;
    return;
  }
  document.documentElement.style.background = 'transparent';
  document.body.style.background = def.transparente ? 'transparent' : '#5bb6f0';
  document.body.style.margin = '0';
  app.innerHTML = '';
  // (o "Carregando o mundo…" do index.html sai: aqui não há mundo)
  document.getElementById('carregando')?.remove();
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;display:block';
  document.body.appendChild(canvas);
  const e = criarEstudio(canvas, def.transparente);
  try {
    def.montar(e);
    for (const f of e.depois) f();
  } catch (err) {
    window.__marca.erro = String(err);
    throw err;
  }
  await e.scene.whenReadyAsync();
  let quadros = 0;
  e.engine.runRenderLoop(() => {
    e.scene.render();
    // (alguns quadros para a sombra, o SSAO e o brilho assentarem)
    if (++quadros === 12 && window.__marca) window.__marca.pronta = true;
  });
  window.addEventListener('resize', () => e.engine.resize());
}
