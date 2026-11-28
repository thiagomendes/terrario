/**
 * Esboço da spec 028 (só com `?esboco=marca&mundo=<id>`): a capa e a abertura da marca no
 * cenário de verdade do jogo. O jogo abre normal (um mundo gravado da Vila Neon), e quando o
 * chão em volta está pronto este pedaço toma conta do quadro: para o laço do jogo, esconde o
 * boneco da criança e a interface, põe a turma de fantasia da marca no lugar, a câmera de capa,
 * a luz de fim de tarde e o pós limpo (o brilho baixo, sem véu), e desenha no dobro dos pixels.
 *
 * O chão, as casas, as árvores, as flores e as peças da praça são os que o jogo gera para a
 * semente (nada copiado à mão); a turma, o balão e a pipa vêm do estúdio (`marca.ts`).
 *
 * Cada peça se monta num "palco" (a âncora no mapa da vila, u e v, e o rumo da câmera em graus):
 * as posições são de quem olha pela câmera (x para a direita, z para o fundo, y acima do chão).
 * `&ancora=u,v,graus` troca a âncora sem mexer no código (para escolher o lugar).
 */
import type { Scene } from '@babylonjs/core/scene';
import type { TargetCamera } from '@babylonjs/core/Cameras/targetCamera';
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import type { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import type { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import type { DefaultRenderingPipeline } from '@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline';
import type { GlowLayer } from '@babylonjs/core/Layers/glowLayer';
import type { PlanoVila } from '../world/vilaNeon';
import { ACENA, ACENA_E, COR, TURMA, balao, bicho, boneco, materialDeMarca, pipa, type Estudio } from './marca';

type V3 = [number, number, number];

declare global {
  interface Window {
    /** A capa no jogo: o que o teste de fotos usa para explorar e conferir. */
    __marcaCena?: {
      pronta: boolean;
      erro?: string;
      plano?: Pick<PlanoVila, 'ox' | 'oz' | 'h' | 'zonas' | 'nascimento'>;
      olhar(olho: V3, alvo: V3, fov: number): void;
      /** Teleporta a criança (e o chão carregado) para outro lugar, com o laço do jogo de volta. */
      irPara(x: number, z: number): Promise<void>;
    };
  }
}

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** O palco de uma peça: a âncora no mapa (u, v) e o rumo da câmera (graus; 0 = para o sul, 90 = para o leste). */
interface Palco {
  u: number;
  v: number;
  graus: number;
}

/** As posições de quem olha pela câmera, levadas para o mundo. */
interface Quadro {
  /** x para a direita, y acima do chão (os pés), z para o fundo. */
  p(x: number, y: number, z: number): V3;
  /** O giro de quem olha para a câmera somado ao rumo. */
  giro(yaw: number): number;
  rumo: number;
}

function quadro(plano: PlanoVila, palco: Palco): Quadro {
  const a = (palco.graus * Math.PI) / 180;
  const fx = Math.sin(a);
  const fz = Math.cos(a);
  const ox = plano.ox + palco.u + 0.5;
  const oz = plano.oz + palco.v + 0.5;
  const oy = plano.h + 1;
  return {
    p: (x, y, z) => [ox + fx * z + fz * x, oy + y, oz + fz * z - fx * x],
    giro: (yaw) => yaw + a,
    rumo: a,
  };
}

interface Montagem {
  e: Estudio;
  q: Quadro;
  pipeline?: DefaultRenderingPipeline;
  glow?: GlowLayer;
}

interface Peca {
  palco: Palco;
  /** A hora do jogo (o céu e a cor da luz do tema). */
  hora: number;
  /** MSAA por cima do dobro dos pixels (a abertura, enorme, fica com menos). */
  amostras: number;
  montar(m: Montagem): { olho: V3; alvo: V3; fov: number };
}

/**
 * A luz de capa por cima da do jogo: o sol morno de fim de tarde, de lado e por trás do ombro
 * esquerdo de quem olha (o rosto da turma no claro, a sombra macia para a direita), o céu azul
 * de preenchimento um pouco mais alto (as sombras nunca pretas) e o pós limpo: a exposição um
 * tico abaixo, o brilho só no que é luz de verdade, sem o FXAA (o dobro dos pixels faz as bordas).
 */
function luzDeCapa(m: Montagem): void {
  const { e, q, pipeline, glow } = m;
  // (de onde vem o sol, no quadro da câmera: da esquerda, de trás de quem olha e alto o
  // bastante; a sombra da roda e das árvores da direita cai para longe da turma)
  const de = new Vector3(-0.55, 0.6, -0.58).normalize();
  const dx = Math.sin(q.rumo);
  const dz = Math.cos(q.rumo);
  const mundo = new Vector3(dx * de.z + dz * de.x, de.y, dz * de.z - dx * de.x);
  e.sol.direction.copyFrom(mundo.scale(-1));
  e.sol.diffuse = new Color3(1, 0.88, 0.72);
  e.sol.specular = new Color3(0.5, 0.46, 0.4);
  e.sol.intensity = 1.45;
  e.ceu.diffuse = new Color3(0.78, 0.86, 1);
  e.ceu.groundColor = new Color3(0.5, 0.46, 0.38);
  e.ceu.intensity = 0.62;
  const sg = e.sombras as ShadowGenerator & { setDarkness?(d: number): ShadowGenerator };
  sg.setDarkness?.(0.32);
  e.scene.fogDensity = Math.min(e.scene.fogDensity, 0.0042);
  if (glow) glow.intensity = 0.25;
  if (pipeline) {
    pipeline.fxaaEnabled = false;
    pipeline.bloomEnabled = true;
    pipeline.bloomThreshold = 1.15;
    pipeline.bloomWeight = 0.08;
    pipeline.bloomKernel = 32;
    const ip = pipeline.imageProcessing;
    ip.exposure = 0.94;
    ip.contrast = 1.14;
    ip.vignetteEnabled = true;
    ip.vignetteWeight = 0.9;
    ip.vignetteStretch = 0.6;
    ip.vignetteColor = new Color4(0.12, 0.1, 0.22, 0);
    pipeline.depthOfFieldEnabled = false;
  }
}

const PECAS: Record<string, Peca> = {
  explorar: {
    palco: { u: 115, v: 76, graus: 0 },
    hora: 0.62,
    amostras: 1,
    montar: () => ({ olho: [0, 2, -6], alvo: [0, 2, 10], fov: 0.8 }),
  },
  capa: {
    // o passeio do parque da Vila Neon, olhando para o leste: a roda-gigante à direita, a
    // barraca de argolas à esquerda, as árvores do parque em volta
    palco: { u: 148, v: 33, graus: 80 },
    hora: 0.62,
    amostras: 4,
    montar({ e, q }) {
      // a turma em dois planos: o dragãozinho grande, perto da lente, acenando e com o balão;
      // atrás, sobrepostos, a bruxinha e a fantasminha de mão dada, o monstrinho pulando, a moto
      // chegando e o unicórnio; a pipa no céu; o céu limpo em cima
      // (os dois bancos do passeio ficam atrás do dragãozinho e do unicórnio)
      boneco(e, TURMA.bruxinha(), q.p(0.45, 0, 1.0), q.giro(Math.PI - 0.45), { juntas: { beZ: -0.75, bdZ: 0.2 } });
      boneco(e, TURMA.fantasminha(), q.p(1.3, 0, 1.35), q.giro(Math.PI - 0.55), { juntas: { bdZ: 0.75, beZ: -0.2 } });
      boneco(e, TURMA.monstrinho(), q.p(-0.45, 0.85, 2.1), q.giro(Math.PI + 0.15), { pulo: true, juntas: { beZ: -2.6, bdZ: 2.6 } });
      boneco(e, TURMA.moto(), q.p(2.5, 0, 1.9), q.giro(-Math.PI / 2 - 0.65));
      bicho(e, 'unicornio', q.p(4.0, 0, -0.1), q.giro(-Math.PI / 2 - 0.55), 1.45);
      // (o balão ao lado da cabeça dele, abaixo da faixa do logo)
      boneco(e, TURMA.dragao(), q.p(-1.3, 0, -4.5), q.giro(Math.PI - 0.3), { juntas: ACENA });
      balao(e, q.p(-0.2, 2.35, -4.0), q.p(-0.85, 1.37, -4.65), COR.mel, 0.7, q.rumo);
      pipa(e, q.p(-7, 8.0, 12), null, 1.4, q.rumo);
      return { olho: q.p(-0.6, 1.05, -9.4), alvo: q.p(0.3, 2.7, 4), fov: 0.7 };
    },
  },
  abertura: {
    // o mesmo passeio do parque, olhando para o sul: o carrossel atrás da turma (baixo e
    // redondo: o terço de cima fica só de céu, para o logo; a roda-gigante é alta demais)
    // (um tico para o leste: o letreiro da entrada do parque e o carrinho de pipoca ficam fora)
    palco: { u: 141.5, v: 31, graus: 9 },
    hora: 0.62,
    amostras: 2,
    montar({ e, q }) {
      // em pé, na mesma linha da capa: o dragãozinho grande embaixo, perto da lente; atrás, a
      // turma sobreposta; o balão e a pipa subindo no céu, que fica livre em cima
      // (a câmera um pouco acima das cabeças, como numa foto de turma: cada fileira aparece por
      // cima da da frente, e todos os rostos ficam à vista; o terço de cima fica só de céu)
      boneco(e, TURMA.bruxinha(), q.p(1.1, 0, 0.6), q.giro(Math.PI - 0.4), { juntas: { beZ: -0.75, bdZ: 0.2 } });
      boneco(e, TURMA.fantasminha(), q.p(2.0, 0, 1.3), q.giro(Math.PI - 0.5), { juntas: { bdZ: 0.75, beZ: -0.2 } });
      boneco(e, TURMA.monstrinho(), q.p(-1.8, 0.8, 1.6), q.giro(Math.PI + 0.3), { pulo: true, juntas: { beZ: -2.6, bdZ: 2.6 } });
      boneco(e, TURMA.moto(), q.p(0.4, 0, 4.0), q.giro(-Math.PI / 2 - 0.9));
      // (o unicórnio na última fileira, no meio: a cabeça e o chifre por cima de todos)
      bicho(e, 'unicornio', q.p(-0.25, 0, 7.4), q.giro(-Math.PI / 2 - 0.5), 1.45);
      boneco(e, TURMA.dragao(), q.p(-0.5, 0, -2.6), q.giro(Math.PI - 0.15), { juntas: ACENA_E });
      balao(e, q.p(0.75, 3.9, -1.4), q.p(0.0, 1.4, -2.75), COR.mel, 0.8, q.rumo);
      // (a pipa no céu, à esquerda, acima do carrossel: a beirada do terço de cima, como na
      // abertura de antes; o meio fica para o logo)
      pipa(e, q.p(-3.9, 9.8, 14.4), null, 1.4, q.rumo);
      return { olho: q.p(-0.35, 3.0, -10.6), alvo: q.p(0.15, 3.5, 4), fov: 0.95 };
    },
  },
};

async function assentar(): Promise<void> {
  const dep = window.__brumaluz!;
  let antes = -1;
  for (let i = 0; i < 40; i++) {
    await espera(1000);
    const n = dep.chunksCarregados ?? 0;
    if (n === antes && n >= 12) break;
    antes = n;
  }
  await espera(1500);
}

export async function prepararCapaNoJogo(): Promise<void> {
  const busca = new URLSearchParams(location.search);
  const peca = busca.get('peca') ?? 'capa';
  const def = PECAS[peca];
  const api: NonNullable<Window['__marcaCena']> = {
    pronta: false,
    olhar: () => {},
    irPara: async () => {},
  };
  window.__marcaCena = api;
  window.__marca = { pronta: false, peca };
  console.log(`MARCA começou: ${peca}`);
  try {
    if (!def) throw new Error(`peça desconhecida no jogo: ${peca}`);
    const ancora = busca.get('ancora')?.split(',').map(Number);
    const palco: Palco = ancora?.length === 3 ? { u: ancora[0], v: ancora[1], graus: ancora[2] } : def.palco;
    while (!window.__brumaluz?.ready) await espera(200);
    const dep = window.__brumaluz;
    dep.pausarDia = true;
    dep.hora = Number(busca.get('hora') ?? def.hora);
    dep.definirClima?.('limpo');
    const plano = dep.vila?.() ?? null;
    if (!plano) throw new Error('a capa precisa de um mundo da Vila Neon');
    api.plano = { ox: plano.ox, oz: plano.oz, h: plano.h, zonas: plano.zonas, nascimento: plano.nascimento };
    const q = quadro(plano, palco);
    // (as peças do jogo em volta do palco, no quadro da câmera: para arrumar a turma entre elas)
    {
      const a = (palco.graus * Math.PI) / 180;
      const [ox, , oz] = q.p(0, 0, 0);
      const perto = plano.pecas
        .map((pc) => {
          const dx = pc.x - ox;
          const dz = pc.z - oz;
          return { t: pc.tipo, x: +(dx * Math.cos(a) - dz * Math.sin(a)).toFixed(1), z: +(dx * Math.sin(a) + dz * Math.cos(a)).toFixed(1) };
        })
        .filter((pc) => Math.abs(pc.x) < 12 && pc.z > -11 && pc.z < 14);
      console.log(`MARCA peças perto: ${JSON.stringify(perto)}`);
    }
    // a criança vai para trás da câmera (o chão em volta carrega) e some depois
    const [fx, , fz] = q.p(0, 0, -6);
    console.log(`MARCA jogo pronto, indo para ${fx} ${fz}`);
    dep.teleportar?.(fx, fz, plano.h + 1);
    await assentar();
    console.log(`MARCA chão assentado: ${dep.chunksCarregados}`);
    const scene = dep.cenaBabylon!() as Scene;
    const engine = scene.getEngine();
    // o laço do jogo guardado: o quadro fica parado na hora e no lugar certos
    const lacos = [...(engine as unknown as { _activeRenderLoops: Array<() => void> })._activeRenderLoops];
    engine.stopRenderLoop();
    // a interface some (do canvas para cima, tudo o que está ao lado dele)
    for (let n: Element | null = document.getElementById('cena'); n?.parentElement; n = n.parentElement)
      for (const irmao of Array.from(n.parentElement.children))
        if (irmao !== n && irmao instanceof HTMLElement) irmao.style.setProperty('display', 'none', 'important');
    // e o boneco da criança também
    // (e os moradores do parque: o pipoqueiro e a vendedora de balões ficavam na frente da turma)
    const esconderCrianca = () => {
      for (const m of scene.meshes)
        if (m.name.startsWith('personagem') || m.name.startsWith('morador-')) m.setEnabled(false);
    };
    esconderCrianca();
    const camera = scene.activeCamera as TargetCamera;
    const sol = scene.getLightByName('sol') as DirectionalLight;
    const ceu = scene.getLightByName('luz') as HemisphericLight;
    const sombras = sol.getShadowGenerator() as ShadowGenerator;
    const pipeline = scene.postProcessRenderPipelineManager.supportedPipelines.find((p) => p.name === 'pos') as
      | DefaultRenderingPipeline
      | undefined;
    const glow = scene.effectLayers.find((l) => l.name === 'glow') as GlowLayer | undefined;
    const e: Estudio = {
      engine,
      scene,
      camera: camera as FreeCamera,
      sol,
      ceu,
      sombras,
      mat: materialDeMarca(scene),
      depois: [],
      // (os bonecos com o capricho de cartaz, sob a luz do jogo: o branco a 86%)
      tetoCor: 0.86,
      pisoCor: 0.06,
      tetoBrilho: 0.42,
    };
    api.olhar = (olho, alvo, fov) => {
      camera.position.set(olho[0], olho[1], olho[2]);
      camera.setTarget(new Vector3(alvo[0], alvo[1], alvo[2]));
      camera.fov = fov;
    };
    let quadros = 0;
    const desenhar = () => {
      scene.render();
      if (++quadros === 24) {
        api.pronta = true;
        if (window.__marca) window.__marca.pronta = true;
      }
    };
    api.irPara = async (x, z) => {
      api.pronta = false;
      engine.stopRenderLoop();
      for (const l of lacos) engine.runRenderLoop(l);
      dep.teleportar?.(x, z, plano.h + 1);
      await assentar();
      engine.stopRenderLoop();
      esconderCrianca();
      engine.runRenderLoop(desenhar);
      await espera(500);
      api.pronta = true;
    };
    const m: Montagem = { e, q, pipeline, glow };
    let cam = def.montar(m);
    // (`&cam=x,y,z,x,y,z,fov`: o olho e o alvo no quadro da câmera, para afinar o enquadramento)
    const c = busca.get('cam')?.split(',').map(Number);
    if (c?.length === 7) cam = { olho: q.p(c[0], c[1], c[2]), alvo: q.p(c[3], c[4], c[5]), fov: c[6] };
    for (const f of e.depois) f();
    api.olhar(cam.olho, cam.alvo, cam.fov);
    luzDeCapa(m);
    if (pipeline) pipeline.samples = def.amostras;
    // no dobro dos pixels por dentro (o navegador reduz na foto: as bordas saem limpas)
    engine.setHardwareScalingLevel(0.5);
    engine.resize();
    console.log('MARCA montada');
    // (sem esperar o scene.whenReady: com o laço do jogo parado, algum alvo de render do jogo
    // nunca se dá por pronto; alguns quadros bastam para as sombras e o pós assentarem)
    engine.runRenderLoop(desenhar);
  } catch (err) {
    api.erro = String(err);
    if (window.__marca) window.__marca.erro = String(err);
    throw err;
  }
}
