/**
 * Esboço da spec 028 (só com `?esboco=marca`): a identidade do Kubitoy renderizada no nosso motor,
 * para a marca (fora do jogo). O `main.ts` importa este arquivo sob demanda e não abre o jogo: a
 * página vira um estúdio, com uma peça por vez (`&peca=`).
 *
 * A marca é "brinquedo" (pedido do dono, 28 nov: o toy e o que só o nosso jogo tem, e não um cubo,
 * para não lembrar o Minecraft): os bonecos de verdade com as fantasias, os brinquedos de andar,
 * o balão, a pipa, a casinha e os bichos, no acabamento de plástico macio de prateleira de loja de
 * brinquedo. Nada de terreno de blocos, de cubos soltos, de chão quadriculado, de pixel ou de letra
 * (o logo entra depois, por cima).
 *
 * - `simbolo-dragao`, `simbolo-caixa`, `simbolo-moto`: as opções do símbolo, fundo transparente
 *   (o boneco de dragãozinho colecionável na base redonda; a caixa de brinquedo aberta com a
 *   bruxinha saindo dela; o boneco na moto dourada);
 * - `icone` e `icone-chapado`: o ícone do app, o símbolo grande no quadro (o céu em degradê com o
 *   morrinho, e o céu chapado);
 * - `capa` e `capa-2`: a capa da loja, a brincadeira de playset com o céu limpo em cima;
 * - `abertura`: o fundo da tela de abertura, em pé.
 *
 * Os materiais do jogo passam pelo "capricho" de cartaz: a mesma cor de plástico, com mais luz e
 * sombra (o jogo tem a difusa baixa e o piso de luz alto, para ler em qualquer hora), o brilho de
 * plástico, a sombra macia do sol de fim de tarde (de lado e rasante), a luz de recorte por trás,
 * a oclusão (SSAO), a névoa leve no fundo e o primeiro plano desfocado.
 */
import { Engine } from '@babylonjs/core/Engines/engine';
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
const COR = {
  mel: '#FFB423',
  ouro: '#E8A21C',
  ceu: '#5BB6F0',
  grama: '#4DBA4A',
  lilas: '#9A72DE',
  creme: '#fff4dc',
};

// ------------------------------------------------------------------ o estúdio

interface Estudio {
  engine: Engine;
  scene: Scene;
  camera: FreeCamera;
  sol: DirectionalLight;
  ceu: HemisphericLight;
  sombras: ShadowGenerator;
  /** Materiais da marca, por cor, brilho e piso de luz. */
  mat(hex: string, brilho?: number, luz?: number): StandardMaterial;
  /** O que só se faz com a câmera no lugar (o céu de frente para ela). */
  depois: Array<() => void>;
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
  // a luz de recorte, de trás: a borda iluminada que separa o boneco do fundo
  const recorte = new DirectionalLight('marca-recorte', new Vector3(0.3, -0.35, 1), scene);
  recorte.intensity = 0.85;
  recorte.diffuse = new Color3(1, 0.93, 0.8);
  recorte.specular = new Color3(0.9, 0.85, 0.75);
  const sombras = new ShadowGenerator(4096, sol);
  // (a sombra de contato: firme no pé e macia longe dele, como a de um estúdio)
  sombras.useContactHardeningShadow = true;
  sombras.contactHardeningLightSizeUVRatio = 0.035;
  sombras.filteringQuality = ShadowGenerator.QUALITY_HIGH;
  sombras.bias = 0.0008;
  sombras.normalBias = 0.012;
  // (sombra macia, nunca preta: o céu clareia o lado de dentro)
  sombras.darkness = 0.4;
  const cache = new Map<string, StandardMaterial>();
  const mat = (hex: string, brilho = 0.35, luz = 0.05) => {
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
  return { engine, scene, camera, sol, ceu, sombras, mat, depois: [] };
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
      const base = em.r + em.g + em.b > 0.01 ? em.scale(1 / 0.32) : old.diffuseColor.scale(1 / 0.2);
      novo.diffuseColor = base.scale(0.92);
      novo.emissiveColor = base.scale(0.07);
      const s = Math.min(0.55, old.specularColor.r * 0.6 + 0.14);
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

function sombrear(e: Estudio, raiz: TransformNode, recebe = true): void {
  for (const m of raiz.getChildMeshes()) {
    e.sombras.addShadowCaster(m, false);
    m.receiveShadows = recebe;
  }
}

/** O pós de cartaz: MSAA, o brilho leve, a vinheta, a oclusão e o primeiro plano desfocado. */
function posDeCartaz(e: Estudio, op: { vinheta?: boolean; ssao?: boolean; foco?: number }): void {
  const p = new DefaultRenderingPipeline('marca-pos', true, e.scene, [e.camera]);
  p.samples = 4;
  p.fxaaEnabled = false;
  p.bloomEnabled = true;
  p.bloomThreshold = 0.92;
  p.bloomWeight = 0.15;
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
    // (o foco no boneco do meio: as flores bem perto da lente e os morros lá no fundo, macios)
    p.depthOfFieldEnabled = true;
    p.depthOfFieldBlurLevel = DepthOfFieldEffectBlurLevel.High;
    p.depthOfField.focalLength = 60;
    p.depthOfField.fStop = 2.2;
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
function boneco(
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
function bicho(e: Estudio, id: IdBichoPremium, pos: V3, yaw: number, escala: number): TransformNode {
  const b = montarBichoPremium(e.scene, id);
  b.raiz.position.set(pos[0], pos[1], pos[2]);
  b.raiz.rotation.y = yaw;
  b.raiz.scaling.setAll(escala);
  caprichar(e, b.raiz);
  sombrear(e, b.raiz);
  return b.raiz;
}

/** O balão de brinquedo (a bola de plástico brilhante, o nozinho e o barbante até `mao`). */
function balao(e: Estudio, pos: V3, mao: V3, cor: string, s = 1): void {
  const raiz = new TransformNode('marca-balao', e.scene);
  const bola = esfera('marca-balao-bola', e.scene, 0.55 * s, e.mat(cor, 0.75, 0.08), [1, 1.15, 1], 32);
  bola.parent = raiz;
  const no = cilindro('marca-balao-no', e.scene, 0.12 * s, 0.03 * s, 0.07 * s, e.mat(cor, 0.5, 0.06));
  no.position.y = -0.66 * s;
  no.parent = raiz;
  raiz.position.set(pos[0], pos[1], pos[2]);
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

/** A pipa no céu (o losango de lacinhos, a rabiola de laços e a linha). */
function pipa(e: Estudio, pos: V3, mao: V3 | null, s = 1): void {
  const raiz = new TransformNode('marca-pipa', e.scene);
  const corpo = MeshBuilder.CreateDisc('marca-pipa-corpo', { radius: 0.7 * s, tessellation: 4, sideOrientation: Mesh.DOUBLESIDE }, e.scene);
  corpo.scaling.set(0.78, 1.1, 1);
  corpo.material = e.mat(COR.lilas, 0.4, 0.12);
  corpo.parent = raiz;
  const faixa = MeshBuilder.CreateDisc('marca-pipa-meio', { radius: 0.32 * s, tessellation: 4, sideOrientation: Mesh.DOUBLESIDE }, e.scene);
  faixa.scaling.set(0.78, 1.1, 1);
  faixa.position.z = -0.01;
  faixa.material = e.mat(COR.mel, 0.4, 0.15);
  faixa.parent = raiz;
  for (let i = 0; i < 4; i++) {
    const laco = esfera('marca-pipa-laco', e.scene, 0.1 * s, e.mat(i % 2 ? COR.mel : '#ffffff', 0.3, 0.15), [1.6, 0.6, 0.4], 12);
    laco.position.set(0.05 * Math.sin(i * 1.7) * s, (-0.95 - i * 0.32) * s, 0);
    laco.parent = raiz;
  }
  raiz.position.set(pos[0], pos[1], pos[2]);
  raiz.rotation.z = 0.25;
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

/** A base redonda de boneco colecionável (o disco mel com a beirada dourada). */
function baseColecionavel(e: Estudio, raio: number): TransformNode {
  const raiz = new TransformNode('marca-base', e.scene);
  const disco = MeshBuilder.CreateCylinder('marca-base-disco', { diameter: raio * 2, height: 0.22, tessellation: 64 }, e.scene);
  disco.position.y = 0.11;
  disco.material = e.mat(COR.lilas, 0.45, 0.06);
  disco.parent = raiz;
  const aro = MeshBuilder.CreateTorus('marca-base-aro', { diameter: raio * 2, thickness: 0.09, tessellation: 64 }, e.scene);
  aro.position.y = 0.22;
  aro.material = e.mat(COR.mel, 0.7, 0.1);
  aro.parent = raiz;
  const topo = MeshBuilder.CreateCylinder('marca-base-topo', { diameter: raio * 1.9, height: 0.02, tessellation: 64 }, e.scene);
  topo.position.y = 0.225;
  topo.material = e.mat('#b493ee', 0.35, 0.06);
  topo.parent = raiz;
  sombrear(e, raiz);
  return raiz;
}

/** A caixa de brinquedo aberta (o baú lilás de cantos redondos, a tampa erguida e a estrela). */
function caixaDeBrinquedo(e: Estudio): TransformNode {
  const raiz = new TransformNode('marca-caixa', e.scene);
  const corpo = caixaArredondada('marca-caixa-corpo', e.scene, 1.7, 0.95, 1.2, 0.2, e.mat(COR.lilas, 0.45, 0.06), 6);
  corpo.position.y = 0.475;
  corpo.parent = raiz;
  // (a boca aberta: o fundo escuro em cima, para a caixa ler oca)
  const boca = caixaArredondada('marca-caixa-boca', e.scene, 1.42, 0.04, 0.92, 0.02, e.mat('#4a2e7a', 0.1, 0.02), 3);
  boca.position.y = 0.955;
  boca.parent = raiz;
  const faixa = caixaArredondada('marca-caixa-faixa', e.scene, 1.74, 0.14, 1.24, 0.06, e.mat(COR.mel, 0.6, 0.08), 4);
  faixa.position.y = 0.82;
  faixa.parent = raiz;
  const dobradica = new TransformNode('marca-caixa-dobra', e.scene);
  dobradica.position.set(0, 0.95, 0.6);
  dobradica.parent = raiz;
  const tampa = caixaArredondada('marca-caixa-tampa', e.scene, 1.76, 0.22, 1.26, 0.1, e.mat(COR.lilas, 0.45, 0.06), 6);
  tampa.position.set(0, 0.11, -0.63);
  tampa.parent = dobradica;
  dobradica.rotation.x = -1.95;
  // a estrela de adesivo na frente
  const perfil: Array<[number, number]> = [];
  for (let k = 0; k < 10; k++) {
    const a = Math.PI / 2 + (k * Math.PI) / 5;
    const r = k % 2 === 0 ? 0.26 : 0.11;
    perfil.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  const est = new Mesh('marca-caixa-estrela', e.scene);
  dadosPlaca(perfil, 0.04).applyToMesh(est);
  est.position.set(0, 0.42, -0.62);
  est.material = e.mat(COR.mel, 0.6, 0.12);
  est.parent = raiz;
  sombrear(e, raiz);
  return raiz;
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
function sombraDeContato(e: Estudio, pos: V3, raio: number): void {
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
  const p = MeshBuilder.CreateGround('marca-sombra', { width: raio * 2, height: raio * 2 }, e.scene);
  p.material = m;
  p.position.set(pos[0], pos[1], pos[2]);
}

function mirar(e: Estudio, olho: V3, alvo: V3, fov: number): void {
  e.camera.position.set(olho[0], olho[1], olho[2]);
  e.camera.setTarget(new Vector3(alvo[0], alvo[1], alvo[2]));
  e.camera.fov = fov;
}

// ------------------------------------------------------------------ as peças

/** O boneco de dragãozinho acenando (a figura do símbolo e do ícone). */
const DRAGAO = () => ap('andarilho', 'dragao', { roupaCor: 2 });
const ACENA: Juntas = { bdZ: 2.5, cabZ: 0.08, cabY: 0.15 };

const PECAS: Record<string, { transparente: boolean; montar(e: Estudio): void }> = {
  'simbolo-dragao': {
    transparente: true,
    montar(e) {
      // o boneco de dragãozinho de pé na base redonda, como um colecionável de prateleira
      baseColecionavel(e, 0.95);
      boneco(e, DRAGAO(), [0, 0.24, 0], Math.PI - 0.35, { juntas: ACENA });
      sombraDeContato(e, [0, 0.001, 0], 1.4);
      mirar(e, [1.1, 1.55, -4.6], [0.05, 1.05, 0], 0.52);
    },
  },
  'simbolo-caixa': {
    transparente: true,
    montar(e) {
      // a caixa de brinquedo aberta e a bruxinha saindo dela, os braços para o alto
      const c = caixaDeBrinquedo(e);
      c.rotation.y = 0.25;
      boneco(e, ap('herbolaria', 'bruxinha-festa'), [0, 0.35, -0.05], Math.PI - 0.25, { juntas: { beZ: -2.6, bdZ: 2.6, cabZ: 0.06 } });
      sombraDeContato(e, [0, 0.001, 0], 1.6);
      mirar(e, [1.2, 1.9, -4.9], [0.05, 1.1, 0], 0.55);
    },
  },
  'simbolo-moto': {
    transparente: true,
    montar(e) {
      // o boneco na moto dourada, de três quartos, acenando
      boneco(e, ap('exploradora', undefined, { montado: true }, { andar: 'motoquinha-dourada', chapeu: 'bone-helice' }), [0, 0, 0], Math.PI + 0.55, {
        juntas: { bdZ: 2.4 },
      });
      sombraDeContato(e, [0, 0.001, 0], 1.6);
      mirar(e, [0.5, 1.7, -7.4], [0, 1.15, 0], 0.5);
    },
  },
  icone: {
    transparente: false,
    montar(e) {
      // o dragãozinho bem grande no quadro (uns 75%), o morrinho e o céu em degradê simples
      ceuDeFundo(e, '#2f93e6', '#bfe6ff', [0.85, 0.3], 60);
      morro(e, [0, -7.2, 1], [8, 7.3, 6], VERDES, 3);
      boneco(e, DRAGAO(), [0, 0.06, 0], Math.PI - 0.3, { juntas: ACENA });
      mirar(e, [0.9, 1.45, -4.7], [0.05, 1.12, 0], 0.6);
      posDeCartaz(e, { ssao: true });
    },
  },
  'icone-chapado': {
    transparente: false,
    montar(e) {
      // o mesmo, no céu chapado (sem morro e sem nuvem: o que mais lê a 48 px)
      e.scene.clearColor = Color4.FromHexString('#5BB6F0FF');
      boneco(e, DRAGAO(), [0, 0.06, 0], Math.PI - 0.3, { juntas: ACENA });
      sombraDeContato(e, [0, 0.07, 0], 0.7);
      mirar(e, [0.9, 1.45, -4.7], [0.05, 1.12, 0], 0.6);
      posDeCartaz(e, { ssao: true });
    },
  },
  capa: {
    transparente: false,
    montar(e) {
      // o playset: o dragãozinho na frente, no meio, recebendo a turma; a bruxinha e a
      // fantasminha de mão dada; o monstrinho pulando; o boneco na moto dourada chegando; o
      // unicórnio; a casinha lá atrás; o balão e a pipa no céu; o céu limpo em cima para o logo
      ceuDeFundo(e, '#2f8fe6', '#cfeaff', [0.86, 0.62]);
      nevoa(e, '#cfe6f6', 30, 120);
      nuvem(e, [-34, 20, 90], 3.2);
      nuvem(e, [28, 26, 100], 2.6);
      morro(e, [0, -11.2, 6], [20, 11.4, 11], VERDES, 1);
      morro(e, [-26, -15, 34], [26, 16.5, 14], VERDES_LONGE, 2);
      morro(e, [26, -16, 40], [28, 17.8, 16], VERDES_LONGE, 4);
      morro(e, [0, -30, 80], [70, 31.5, 22], VERDES_LONGE, 5);
      casinha(e, [-6.5, 0.0, 12], 0.45, 1.25);
      arvore(e, [-11, -0.6, 10], 1.2);
      arvore(e, [9.5, -0.2, 9], 1.3);
      arvore(e, [13, -1.0, 13], 1.05);
      arvore(e, [4, 0.6, 18], 1.5);
      // o dragãozinho, um pouco à frente, acenando para quem chega
      boneco(e, DRAGAO(), [0, 0.2, -1.2], Math.PI - 0.1, { juntas: ACENA });
      // de mão dada: a bruxinha e a fantasminha
      boneco(e, ap('herbolaria', 'bruxinha-festa'), [2.3, 0.15, 0.6], Math.PI - 0.55, { juntas: { beZ: -0.75, bdZ: 0.2 } });
      boneco(e, ap('tecela', 'fantasminha-festa'), [3.15, 0.05, 1.0], Math.PI - 0.6, { juntas: { bdZ: 0.75, beZ: -0.2 } });
      // o monstrinho pulando de alegria
      boneco(e, ap('ferreiro', 'monstrinho-peludo'), [-2.6, 0.95, 0.4], Math.PI + 0.35, { pulo: true, juntas: { beZ: -2.6, bdZ: 2.6 } });
      // o boneco na moto dourada chegando pela esquerda
      boneco(e, ap('exploradora', undefined, { montado: true }, { andar: 'motoquinha-dourada', chapeu: 'bone-helice' }), [-5.0, 0.0, 2.2], Math.PI / 2 + 0.5);
      // o unicórnio, na direita, olhando para a turma
      bicho(e, 'unicornio', [5.4, -0.25, 2.6], -Math.PI / 2 - 0.4, 1.5);
      // o balão do dragãozinho e a pipa lá no alto
      balao(e, [0.9, 3.6, -1.0], [0.42, 1.55, -1.15], COR.mel, 0.8);
      pipa(e, [-6.2, 6.6, 8], null, 1.4);
      flores(e, [0, 0.3, -1], 30, 7, 3);
      // (as flores bem na frente da lente, desfocadas)
      flores(e, [-3.2, 0.7, -6.6], 6, 1.2, 9, 1.6);
      flores(e, [4.0, 0.6, -6.2], 5, 1.0, 13, 1.6);
      mirar(e, [0.2, 1.15, -9.2], [0.3, 2.6, 4], 0.62);
      posDeCartaz(e, { vinheta: true, ssao: true, foco: 8.2 });
    },
  },
  'capa-2': {
    transparente: false,
    montar(e) {
      // a outra composição: a corrida para a casinha. O boneco na moto na frente, a turma
      // correndo atrás, o dragãozinho segurando o balão, a pipa da fantasminha no alto
      ceuDeFundo(e, '#3c98e8', '#ffe4b8', [0.12, 0.6]);
      e.sol.direction = new Vector3(0.75, -0.42, 0.5);
      nevoa(e, '#f4e2c8', 30, 120);
      nuvem(e, [-26, 20, 90], 3);
      nuvem(e, [30, 24, 100], 2.6);
      morro(e, [2, -11.5, 7], [22, 11.8, 12], VERDES, 6);
      morro(e, [-26, -15, 36], [26, 16.5, 15], VERDES_LONGE, 7);
      morro(e, [24, -16, 40], [28, 17.8, 16], VERDES_LONGE, 8);
      casinha(e, [6.5, 0.1, 13], -0.5, 1.25);
      arvore(e, [-9, -0.2, 11], 1.4);
      arvore(e, [12, -0.6, 10], 1.2);
      boneco(e, ap('exploradora', undefined, { montado: true }, { andar: 'motoquinha-dourada', chapeu: 'bone-helice' }), [-1.6, 0.25, -1.4], Math.PI - 0.45);
      boneco(e, DRAGAO(), [1.4, 0.2, -0.2], Math.PI - 0.6, { corre: 0.12 });
      boneco(e, ap('herbolaria', 'bruxinha-festa'), [3.2, 0.1, 1.2], Math.PI - 0.7, { pulo: true, juntas: { beZ: -2.5, bdZ: 2.5 } });
      boneco(e, ap('tecela', 'fantasminha-festa', {}, { mao: 'pipa-lacinhos' }), [-3.4, 0.1, 1.6], Math.PI + 0.3, { juntas: { beX: -2.4 } });
      bicho(e, 'unicornio', [-5.8, -0.1, 3.0], Math.PI / 2 + 0.3, 1.4);
      balao(e, [2.0, 3.5, -0.4], [1.75, 1.5, -0.45], COR.lilas, 0.8);
      pipa(e, [-5.4, 6.9, 9], [-3.6, 1.6, 1.4], 1.3);
      flores(e, [0, 0.3, 0], 30, 7, 11);
      flores(e, [3.6, 0.7, -6.2], 6, 1.1, 17, 1.6);
      mirar(e, [-0.4, 1.1, -9.0], [0.4, 2.5, 4], 0.62);
      posDeCartaz(e, { vinheta: true, ssao: true, foco: 7.6 });
    },
  },
  abertura: {
    transparente: false,
    montar(e) {
      // em pé: muito céu em cima para o logo (o balão e a pipa subindo nele), a casinha atrás e
      // a turma no morro: o dragãozinho acenando, a bruxinha de mão dada com a fantasminha
      ceuDeFundo(e, '#2a86e0', '#cfeaff', [0.82, 0.6]);
      nevoa(e, '#cfe6f6', 25, 110);
      nuvem(e, [-12, 26, 80], 2.2);
      nuvem(e, [14, 40, 90], 2.0);
      morro(e, [0, -9.2, 4], [11, 9.4, 9], VERDES, 9);
      // (o gramado da frente, até a câmera, que ficou mais longe para a turma caber inteira)
      morro(e, [0, -40, -10], [46, 39.8, 22], VERDES, 14);
      morro(e, [-14, -12.5, 28], [16, 13.2, 12], VERDES_LONGE, 10);
      morro(e, [15, -13.5, 32], [17, 14.2, 12], VERDES_LONGE, 12);
      casinha(e, [3.4, 0.0, 9], -0.4, 1.1);
      arvore(e, [-4.8, -0.4, 7], 1.3);
      boneco(e, DRAGAO(), [-0.3, 0.2, -0.8], Math.PI - 0.2, { juntas: ACENA });
      boneco(e, ap('herbolaria', 'bruxinha-festa'), [1.4, 0.1, 0.4], Math.PI - 0.5, { juntas: { beZ: -0.75, bdZ: 0.2 } });
      boneco(e, ap('tecela', 'fantasminha-festa'), [2.25, 0.0, 0.8], Math.PI - 0.55, { juntas: { bdZ: 0.75, beZ: -0.2 } });
      boneco(e, ap('ferreiro', 'monstrinho-peludo'), [-2.1, 0.7, 0.6], Math.PI + 0.4, { pulo: true, juntas: { beZ: -2.6, bdZ: 2.6 } });
      balao(e, [0.6, 4.4, -0.6], [0.12, 1.55, -0.75], COR.mel, 0.85);
      pipa(e, [-3.5, 11, 6], null, 1.2);
      flores(e, [0, 0.25, 0], 22, 4, 5);
      flores(e, [-1.5, -0.1, -12], 8, 2.2, 21, 1.8);
      mirar(e, [0, 2.0, -18.5], [0.2, 5.0, 4], 0.78);
      posDeCartaz(e, { vinheta: true, ssao: true, foco: 18.6 });
    },
  },
};

export async function prepararEsbocoMarca(app: HTMLElement): Promise<void> {
  const peca = new URLSearchParams(location.search).get('peca') ?? 'simbolo-dragao';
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
