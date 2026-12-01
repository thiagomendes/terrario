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

/** Onde o mastro fica e para que lado o pano pende (1: para a esquerda de quem olha). */
interface Lugar {
  x: number;
  y: number;
  z: number;
  giro: number;
  ladoPano: 1 | -1;
}

/** O rumo (no chão) em que o pano sai do mastro, conforme o lado. */
const rumoDoPano = (giro: number, lado: 1 | -1): number =>
  lado === 1 ? giro + Math.PI + 0.35 : giro - 0.35;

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
  function acharChao(): Lugar | null {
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
      if ((embaixo & 255) === Bloco.AGUA) return null;
      for (let k = 0; k < 4; k++) if ((cena.blocoEm(cx, y + k, cz) & 255) !== Bloco.AR) return null;
      return y;
    };
    // (2º portão: e à vista da câmera de quem chega, sem árvore, bloco nem andaime no caminho;
    // a câmera é a de agora, logo depois da chegada, ou uma atrás do nascimento)
    const cam = scene.activeCamera?.globalPosition;
    const olho = cam
      ? { x: cam.x, y: cam.y, z: cam.z }
      : { x: n.x - Math.sin(base.giro) * 4, y: ref + 2.4, z: n.z - Math.cos(base.giro) * 4 };
    /** Quantos dos pontos da bandeira a câmera vê (7: todos). */
    const aVista = (x: number, y: number, z: number, rot: number): number => {
      let vistos = 0;
      // o pano: o meio dele, o alto e o pé do mastro; 4º portão: e o chão do mastro e o meio do
      // pano, que sai uns 1,1 bloco para o lado (nada de poste de obra nem muro na frente)
      const mx = x + Math.cos(rot) * 1.1;
      const mz = z - Math.sin(rot) * 1.1;
      for (const [ax, ay, az] of [
        [x, y + 2.8, z],
        [x, y + 3.3, z],
        [x, y + 1.6, z],
        [x, y + 0.5, z],
        [mx, y + 2.5, mz],
        [mx, y + 3.1, mz],
        [mx, y + 1.9, mz],
      ]) {
        const dx = ax - olho.x;
        const dy = ay - olho.y;
        const dz = az - olho.z;
        const d = Math.hypot(dx, dy, dz);
        // (os 0,6 do fim são o próprio mastro; o começo é o ar em volta da câmera)
        let livre = true;
        for (let t = 0.5; t < d - 0.6 && livre; t += 0.25) {
          const f = t / d;
          // (qualquer coisa que não seja ar tapa: folha, vidro, andaime, água)
          const b =
            cena.blocoEm(Math.floor(olho.x + dx * f), Math.floor(olho.y + dy * f), Math.floor(olho.z + dz * f)) & 255;
          if (b !== Bloco.AR) livre = false;
        }
        if (livre) vistos++;
      }
      return vistos;
    };
    // para onde a câmera de chegada olha (no chão): a de verdade, se já está de pé; senão, o
    // olhar do nascimento
    let giroCam = base.giro;
    let px = n.x;
    let pz = n.z;
    const camera = scene.activeCamera;
    if (camera) {
      const f = camera.getForwardRay(1).direction;
      if (Math.hypot(f.x, f.z) > 0.2) {
        giroCam = Math.atan2(f.x, f.z);
        // (quem chega fica uns 4 blocos à frente da câmera de terceira pessoa)
        px = olho.x + Math.sin(giroCam) * 4;
        pz = olho.z + Math.cos(giroCam) * 4;
      }
    }
    const s = Math.sin(giroCam);
    const c = Math.cos(giroCam);
    let melhor: Lugar | null = null;
    let vistosDoMelhor = -1;
    // à frente de quem chega, um tico para o lado (o boneco fica no meio da tela), do mais perto
    // do lugar de sempre para o mais longe
    for (const frente of [5, 6, 4, 7, 3, 8])
      for (const lado of [-1.2, 1.2, -2.4, 2.4, 0, -3.6, 3.6]) {
        const cx = Math.floor(px + s * frente - c * lado);
        const cz = Math.floor(pz + c * frente + s * lado);
        const y = coluna(cx, cz);
        if (y === null) continue;
        // (4º portão: o pano pende sempre para o meio da tela; com o mastro à esquerda, ele
        // sai para a direita, e não para fora da foto)
        const ladoPano: 1 | -1 = lado > 0 ? -1 : 1;
        // o pano sai do mastro para o lado (até uns 2,2 blocos): o ar também ali
        const rot = rumoDoPano(giroCam, ladoPano);
        let panoLivre = true;
        for (const dist of [0.8, 1.5, 2.2])
          for (const alt of [2, 3])
            if (
              (cena.blocoEm(
                Math.floor(cx + 0.5 + Math.cos(rot) * dist),
                y + alt,
                Math.floor(cz + 0.5 - Math.sin(rot) * dist),
              ) &
                255) !==
              Bloco.AR
            )
              panoLivre = false;
        if (!panoLivre) continue;
        // (a bandeira de frente para a câmera de chegada)
        const lugar: Lugar = { x: cx + 0.5, y, z: cz + 0.5, giro: giroCam, ladoPano };
        const vistos = aVista(lugar.x, y, lugar.z, rot);
        if (vistos === 7) return lugar;
        if (vistos > vistosDoMelhor) {
          melhor = lugar;
          vistosDoMelhor = vistos;
        }
      }
    // (a câmera de chegada fechada por algum lado: o chão livre de onde mais se vê a bandeira)
    return melhor;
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
    const { x, y, z, giro, ladoPano } = lugar;
    const r = new TransformNode('bandeirinha-041', scene);
    raiz = r;
    r.position.set(x, y, z);
    // a bandeira de frente para quem chega, um tico virada
    r.rotation.y = giro + Math.PI + 0.35 * ladoPano;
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
    // (2º portão: o pano maior, para o bicho se ler deitado e de longe)
    const pano = MeshBuilder.CreatePlane('bandeirinha-pano', { width: 2.1, height: 1.58, sideOrientation: 2 }, scene);
    const mp = new StandardMaterial('bandeirinha-pano-mat', scene);
    // (4º portão: a luz própria do pano é a das cores dele, como a de um letreiro: de dia quase
    // cheia, à noite mais baixa, mas sem virar cinza. A luz cinza somada lavava o brasão.
    // Sem a luz do mundo, a cor vem só da textura de brilho, na força do `level`)
    const texPano = tex;
    mp.disableLighting = true;
    mp.emissiveTexture = texPano;
    mp.diffuseColor = Color3.Black();
    mp.emissiveColor = Color3.Black();
    mp.specularColor = Color3.Black();
    const sol = scene.getLightByName('sol');
    mp.backFaceCulling = false;
    pano.material = mp;
    pano.position.set(1.13 * ladoPano, 2.5, 0);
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
      const motor = scene.getEngine();
      t += motor.getDeltaTime() / 1000;
      pano.rotation.y = Math.sin(t * 1.6) * 0.12;
      const claro = sol ? Math.min(1, Math.max(0, sol.intensity / 1.1)) : 1;
      const brilho = 0.62 + 0.3 * claro;
      texPano.level = brilho;
      // (4º portão: deitado, a tela é baixa e a bandeira virava um ponto: maior ali)
      const deitada = motor.getRenderWidth() > motor.getRenderHeight() * 1.25;
      r.scaling.setAll(deitada ? 1.35 : 1);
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
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgBrasaoComoImagem(brasao, 300, true, true))}`;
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
