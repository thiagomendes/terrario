/**
 * Spec 041 (T06): a bandeirinha com o brasão do mundo, num mastro de gomos perto do ponto de
 * chegada, trazida do esboço aprovado. É só enfeite do navegador: sem bloco, sem colisão (nada
 * mira nela), fora da geração e do núcleo. Aparece nos mundos da nuvem (os que estão na lista do
 * "Brincar junto") e troca de brasão ao vivo (o brasão emprestado, quando outro igual está na
 * lista).
 */
import type { Scene } from '@babylonjs/core/scene';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { Bloco, obterBloco } from '../world/blocks';
import { alturaTerreno, olharDoNascimento, pontoDeNascer } from '../world/chunk';
import { chaveDoBrasao, type Brasao } from '../rede/brasao';
import { COR_DO_BRASAO, CREME, MEL, svgBrasaoComoImagem } from '../ui/brincar/brasao';

export interface CenaDaBandeirinha {
  scene: Scene;
  blocoEm(x: number, y: number, z: number): number;
  estado: { ready?: boolean };
}

/**
 * Onde o mastro fica: uns 5 blocos à frente de quem chega e 1 para o lado, no chão (em pé no
 * celular, a bandeira cabe inteira na tela, ao lado do boneco).
 */
export function lugarDoMastro(semente: number): { x: number; z: number; giro: number } {
  const n = pontoDeNascer(semente);
  const giro = olharDoNascimento(semente) ?? 0;
  const x = n.x + Math.sin(giro) * 5 - Math.cos(giro) * 1.2;
  const z = n.z + Math.cos(giro) * 5 + Math.sin(giro) * 1.2;
  return { x: Math.floor(x) + 0.5, z: Math.floor(z) + 0.5, giro };
}

export function colocarBandeirinha(cena: CenaDaBandeirinha, semente: number) {
  const scene = cena.scene;
  let raiz: TransformNode | null = null;
  let tex: DynamicTexture | null = null;
  let brasao: Brasao | null = null;
  let desenhado = '';
  let tentativas = 0;

  const solido = (x: number, y: number, z: number) => {
    const b = cena.blocoEm(Math.floor(x), Math.floor(y), Math.floor(z));
    return b !== Bloco.AR && b !== Bloco.AGUA && !!obterBloco(b)?.solido;
  };

  function montar(): void {
    if (raiz || !brasao) return;
    const { x, z, giro } = lugarDoMastro(semente);
    // o chão: de um tico acima do terreno para baixo (o terreno da cena precisa ter chegado)
    let y = alturaTerreno(Math.floor(x), Math.floor(z), semente) + 6;
    const fundo = y - 14;
    while (y > fundo && !solido(x, y - 1, z)) y--;
    if (y <= fundo || !cena.estado.ready) {
      if (++tentativas < 40) setTimeout(montar, 500);
      return;
    }
    // (com algo construído bem em cima, o mastro sobe junto: nunca fica dentro de um bloco)
    while (solido(x, y, z) && y < fundo + 40) y++;
    const r = new TransformNode('bandeirinha-041', scene);
    raiz = r;
    r.position.set(x, y, z);
    // a bandeira de frente para quem chega, um tico virada
    r.rotation.y = giro + Math.PI + 0.35;
    const mat = (nome: string, hex: string) => {
      const m = new StandardMaterial(nome, scene);
      m.diffuseColor = Color3.FromHexString(hex);
      m.specularColor = new Color3(0.15, 0.15, 0.15);
      return m;
    };
    const creme = mat('bandeirinha-creme', '#f4ead6');
    const mel = mat('bandeirinha-mel', MEL);
    const malhas: AbstractMesh[] = [];
    // o pé, o mastro em gomos e a bola no alto
    const pe = MeshBuilder.CreateBox('bandeirinha-pe', { width: 0.7, height: 0.2, depth: 0.7 }, scene);
    pe.material = mel;
    pe.position.y = 0.1;
    malhas.push(pe);
    for (let k = 0; k < 6; k++) {
      const g = MeshBuilder.CreateBox(`bandeirinha-gomo${k}`, { width: 0.16, height: 0.5, depth: 0.16 }, scene);
      g.material = k % 2 ? mel : creme;
      g.position.y = 0.45 + k * 0.5;
      malhas.push(g);
    }
    const bola = MeshBuilder.CreateSphere('bandeirinha-bola', { diameter: 0.32, segments: 10 }, scene);
    bola.material = mel;
    bola.position.y = 3.35;
    malhas.push(bola);
    tex = new DynamicTexture('bandeirinha-pano', { width: 512, height: 384 }, scene, true);
    const pano = MeshBuilder.CreatePlane('bandeirinha-pano', { width: 1.6, height: 1.2, sideOrientation: 2 }, scene);
    const mp = new StandardMaterial('bandeirinha-pano-mat', scene);
    mp.diffuseTexture = tex;
    // (mais acesa: com a luz do dia de lado, o creme do pano virava cinza)
    // (a luz própria vem do desenho, não de um branco por cima: à noite, o branco lavava o
    // brasão; assim ele fica aceso com as cores dele, como as placas da vila)
    mp.emissiveTexture = tex;
    mp.emissiveColor = Color3.Black();
    mp.diffuseColor = new Color3(0.3, 0.3, 0.3);
    mp.specularColor = Color3.Black();
    mp.backFaceCulling = false;
    pano.material = mp;
    pano.position.set(0.88, 2.65, 0);
    malhas.push(pano);
    for (const m of malhas) {
      m.parent = r;
      // só enfeite: a mira, o toque e a câmera passam direto
      m.isPickable = false;
      m.checkCollisions = false;
    }
    // o pano balança de leve com o vento
    let t = 0;
    scene.onBeforeRenderObservable.add(() => {
      t += scene.getEngine().getDeltaTime() / 1000;
      pano.rotation.y = Math.sin(t * 1.6) * 0.12;
    });
    desenhado = '';
    pintar();
  }

  /** Pinta o pano com o brasão de agora (a faixa de baixo na cor dele). */
  function pintar(): void {
    if (!tex || !brasao) return;
    const chave = chaveDoBrasao(brasao);
    if (chave === desenhado) return;
    desenhado = chave;
    const g = tex.getContext() as unknown as CanvasRenderingContext2D;
    g.fillStyle = CREME;
    g.fillRect(0, 0, 512, 384);
    g.fillStyle = COR_DO_BRASAO[brasao.cor].hex;
    g.fillRect(0, 344, 512, 40);
    tex.update();
    const img = new Image();
    const alvo = tex;
    img.onload = () => {
      if (tex !== alvo || desenhado !== chave) return;
      g.drawImage(img, 106, 22, 300, 300);
      alvo.update();
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgBrasaoComoImagem(brasao, 300))}`;
  }

  return {
    /** O brasão da sala (o do `sala` que chega ao vivo). */
    definir(b: Brasao) {
      brasao = b;
      if (raiz) pintar();
      else montar();
    },
    /** Onde o mastro ficou (para os testes e as fotos), ou null antes de montar. */
    onde(): [number, number, number] | null {
      return raiz ? [raiz.position.x, raiz.position.y, raiz.position.z] : null;
    },
    get brasao() {
      return brasao;
    },
  };
}
