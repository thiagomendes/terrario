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

  /**
   * B1: o chão do mastro. A coluna do lugar de sempre ou, se ela não serve, a mais perto num raio
   * de 1 a 4 colunas: o bloco de cima é chão firme (não água) na altura do terreno natural (um
   * telhado fica bem acima dele), e as 4 células de cima são de ar (nem folha, nem parede).
   */
  function acharChao(): { x: number; y: number; z: number; giro: number } | null {
    const base = lugarDoMastro(semente);
    // a altura do chão de quem chega (o nascimento é sempre chão livre): a referência
    const n = pontoDeNascer(semente);
    const nx = Math.floor(n.x);
    const nz = Math.floor(n.z);
    let ref = alturaTerreno(nx, nz, semente) + 12;
    while (ref > 1 && !solido(nx, ref - 1, nz)) ref--;
    const coluna = (cx: number, cz: number): number | null => {
      let y = ref + 3;
      while (y > ref - 4 && !solido(cx, y - 1, cz)) y--;
      if (y <= ref - 4 || y > ref + 2) return null;
      const embaixo = cena.blocoEm(cx, y - 1, cz);
      if (embaixo === Bloco.AGUA) return null;
      for (let k = 0; k < 4; k++) if (cena.blocoEm(cx, y + k, cz) !== Bloco.AR) return null;
      return y;
    };
    const bx = Math.floor(base.x);
    const bz = Math.floor(base.z);
    for (let raio = 0; raio <= 4; raio++)
      for (let dz = -raio; dz <= raio; dz++)
        for (let dx = -raio; dx <= raio; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== raio) continue;
          const y = coluna(bx + dx, bz + dz);
          if (y !== null) return { x: bx + dx + 0.5, y, z: bz + dz + 0.5, giro: base.giro };
        }
    return null;
  }

  function montar(): void {
    if (raiz || !brasao) return;
    // (o terreno da cena precisa ter chegado)
    if (!cena.estado.ready) {
      if (++tentativas < 40) setTimeout(montar, 500);
      return;
    }
    const lugar = acharChao();
    // B1: sem chão seco e livre por perto (telhado, água, árvore), a bandeirinha não entra
    if (!lugar) return;
    const { x, y, z, giro } = lugar;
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
    // (a bandeira recebe a luz do mundo: à noite ela escurece junto; só um tico de luz própria,
    // para o creme não ficar cinza de dia com o sol de lado. Acesa de tudo, parecia um adesivo)
    mp.emissiveColor = new Color3(0.3, 0.3, 0.3);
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
