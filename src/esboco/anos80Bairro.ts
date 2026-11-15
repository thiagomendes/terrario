/**
 * Esboço da spec 026, rodada 3 (só com `?esboco=anos80`): o bairro anos 80 em volta do Festival
 * Trovão. Cinco zonas num quarteirão de ~180 × 150 blocos: a Rua anos 80 (locadora, banca,
 * lanchonete, orelhão, bicicletas), a Casa anos 80 por dentro, o Parque de diversões (roda-gigante,
 * carrossel, carrinho bate-bate), a Pista de patins e skate (rinque, rampa em U, BMX) e o festival.
 * Chão próprio: asfalto, calçada, gramado aparado, cerca-viva, árvores de rua e postes.
 *
 * Tudo PROVISÓRIO e de brinquedo: peças de plástico do jogo e lãs repintadas. Nada de marca:
 * carros, console, cubo e orelhão são formas genéricas; nomes de loja inventados, em português.
 */
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Peca, Junta } from '../personagem/boneco';
import { Bloco } from '../world/blocks';
import { hash2 } from '../world/noise';

type V3 = [number, number, number];
type Perfil = Array<[number, number]>;
type Pose = Partial<Record<Junta, V3>>;
/** O look de um morador (o mesmo tipo do palco, visto de fora como objeto). */
type Look = Record<string, unknown>;

export interface CtxBairro {
  X(x: number): number;
  Z(z: number): number;
  Y: number;
  soPecas(): boolean;
  por(x: number, y: number, z: number, b: number): void;
  caixa(
    w: number,
    h: number,
    d: number,
    cor: string | StandardMaterial,
    x: number,
    y: number,
    z: number,
    r?: number,
    brilho?: number,
  ): Mesh;
  cil(
    h: number,
    r0: number,
    r1: number,
    cor: string | StandardMaterial,
    x: number,
    y: number,
    z: number,
    brilho?: number,
  ): Mesh;
  bola(
    r: number,
    cor: string | StandardMaterial,
    x: number,
    y: number,
    z: number,
    br?: number,
  ): Mesh;
  placa(
    perfil: Perfil,
    esp: number,
    mat: StandardMaterial,
    x: number,
    y: number,
    z: number,
    rotY?: number,
  ): Mesh;
  tubo(a: V3, b: V3, r: number, cor: string | StandardMaterial): Mesh;
  textura(w: number, h: number, pintar: (g: CanvasRenderingContext2D) => void): DynamicTexture;
  quadro(
    w: number,
    h: number,
    tex: DynamicTexture,
    x: number,
    y: number,
    z: number,
    rotY: number,
    luz?: boolean,
  ): Mesh;
  neon(hex: string, forca?: number): StandardMaterial;
  cor(hex: string, brilho?: number, alfa?: number): StandardMaterial;
  /** Barra de seção quadrada entre dois pontos (postes, grades, treliças: nada de tubo redondo). */
  barra(a: V3, b: V3, lado: number, cor: string | StandardMaterial): Mesh;
  /** Cubinho (lâmpada, flor, balão, botão): o jeito de brinquedo do jogo, sem esfera. */
  cubo(
    r: number,
    cor: string | StandardMaterial,
    x: number,
    y: number,
    z: number,
    br?: number,
  ): Mesh;
  /** Coluna de seção quadrada (lixeira, banquinho, copo). */
  coluna(
    h: number,
    r0: number,
    r1: number,
    cor: string | StandardMaterial,
    x: number,
    y: number,
    z: number,
    brilho?: number,
  ): Mesh;
  /** Material fosco com uma textura pintada (o tecido do sofá). */
  matTextura(tex: DynamicTexture): StandardMaterial;
  /** Monta peças em coordenadas locais e põe tudo num nó (posição e giro). */
  grupo(x: number, y: number, z: number, rotY: number, fazer: () => void): TransformNode | null;
  morador(
    nome: string,
    look: Look,
    x: number,
    y: number,
    z: number,
    yaw: number,
    pose?: Pose,
  ): unknown;
  pc(
    nome: string,
    junta: Junta,
    forma: Peca['forma'],
    tamanho: V3,
    pos: V3,
    cor: string,
    extra?: Partial<Peca>,
  ): Peca;
  looks: Record<string, Look>;
  estrela(r: number, ri?: number): Perfil;
  raio(k: number): Perfil;
  van(x: number, y: number, z: number, rot: number, cor?: string): void;
  lhama(x: number, y: number, z: number, rot: number, la: string, franja: string): void;
  estojo(x: number, y: number, z: number, rot: number): void;
  torre(x: number, z: number, y0: number, alt: number, lado?: number): void;
  pontos: Record<string, V3>;
  rodas: TransformNode[];
}

/** Paleta do bairro (cores fortes dos anos 80; nunca o espectro em ordem como faixas). */
const P = {
  asfalto: '#3a3a40',
  faixa: '#f4f1e6',
  amarelo: '#ffd23d',
  vermelho: '#e8302a',
  azul: '#2f8cff',
  grafite: '#2e2d36',
  creme: '#f4ecdc',
  telha: '#c8643c',
  verde: '#2f7a3a',
  folha: '#3f9a46',
  ipe: '#ffd23d',
  rosa: '#ff6fb4',
  turquesa: '#22c2b0',
  laranja: '#ff8a2a',
  cromo: '#d4d8e2',
};
const PASTEIS = ['#f6c6a0', '#a8d8e8', '#f2e08a', '#c8e6a8', '#f4b8c8', '#d8c8f0'];

export function construirBairro(c: CtxBairro): void {
  const { X, Z, Y, por } = c;
  const pecas = c.soPecas();
  /** Bloco em coordenadas do bairro; y = 1 é o primeiro bloco acima do chão. */
  const b = (x: number, y: number, z: number, id: number) => por(X(x), Y + y, Z(z), id);
  const chao = (x: number, z: number, id: number) => por(X(x), Y, Z(z), id);
  const luzes: Mesh[] = [];

  // ================================================================ o chão: ruas, calçadas e lotes
  // avenida (leste-oeste) e rua da pracinha (norte-sul), com os blocos de rua do jogo
  for (let x = -6; x < 186; x++)
    for (let z = 79; z <= 90; z++) {
      const calcada = z <= 80 || z >= 89;
      chao(x, z, calcada ? Bloco.CALCADA : z === 84 && x % 4 < 2 ? Bloco.FAIXA_RUA : Bloco.ASFALTO);
    }
  for (let z = -6; z < 156; z++)
    for (let x = 92; x <= 103; x++) {
      if (z >= 79 && z <= 90) continue;
      chao(x, z, x <= 93 || x >= 102 ? Bloco.CALCADA : Bloco.ASFALTO);
    }
  for (let x = 92; x <= 103; x++) for (let z = 81; z <= 88; z++) chao(x, z, Bloco.ASFALTO);
  // faixas de pedestre nos quatro lados do cruzamento e na frente do portão do festival
  for (let i = 0; i < 8; i++) {
    for (const z of [77, 78]) chao(94 + i, z, i % 2 ? Bloco.ASFALTO : Bloco.FAIXA_PEDESTRE);
    for (const z of [91, 92]) chao(94 + i, z, i % 2 ? Bloco.ASFALTO : Bloco.FAIXA_PEDESTRE);
    for (const x of [90, 91]) chao(x, 81 + i, i % 2 ? Bloco.ASFALTO : Bloco.FAIXA_PEDESTRE);
    for (const x of [104, 105]) chao(x, 81 + i, i % 2 ? Bloco.ASFALTO : Bloco.FAIXA_PEDESTRE);
    for (const x of [60, 61]) chao(x, 81 + i, i % 2 ? Bloco.ASFALTO : Bloco.FAIXA_PEDESTRE);
  }
  // rua de trás das casas do norte
  for (let x = 0; x < 92; x++) for (let z = 116; z <= 118; z++) chao(x, z, Bloco.ASFALTO);
  const calcadaLote = (x0: number, x1: number, z0: number, z1: number) => {
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) chao(x, z, Bloco.CALCADA);
  };
  for (let x = 0; x < 92; x++) chao(x, 91, Bloco.CALCADA);

  // ================================================================ peças de quarteirão (blocos do jogo)
  /** Poste de rua (o da Cidade Grande: grade de ferro e a luminária que acende de noite). */
  const poste = (x: number, z: number) => {
    for (let y = 1; y <= 3; y++) b(x, y, z, Bloco.GRADE_FERRO);
    b(x, 4, z, Bloco.POSTE);
  };
  /** Árvore de rua do jogo (tronco e copa de blocos; verde, ou ipê amarelo em flor). */
  const arvore = (x: number, z: number, raio = 1) => {
    const t = hash2(Math.round(x), Math.round(z), 7);
    const folha = t < 0.65 ? Bloco.FOLHAGEM : Bloco.FOLHAS_OUTONO;
    const tronco = raio === 1 ? 3 : 4;
    for (let y = 1; y <= tronco; y++) b(x, y, z, Bloco.MADEIRA_RETORCIDA);
    const cy = tronco + 1 + (raio === 1 ? 0 : 1);
    for (let dy = -raio; dy <= raio; dy++)
      for (let dz = -raio; dz <= raio; dz++)
        for (let dx = -raio; dx <= raio; dx++) {
          if (dx * dx + dy * dy + dz * dz > raio * raio + raio) continue;
          if (dx === 0 && dz === 0 && dy < 0) continue;
          b(x + dx, cy + dy, z + dz, folha);
        }
  };
  /** Cerca-viva de folhagem (um bloco de altura). */
  const cercaViva = (x0: number, z0: number, x1: number, z1: number) => {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++)
      for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) b(x, 1, z, Bloco.FOLHAGEM);
  };
  /** Canteiro de flores (flores do jogo num quadrado de terra). */
  const canteiro = (x0: number, z0: number, w: number, d: number) => {
    for (let x = x0; x < x0 + w; x++)
      for (let z = z0; z < z0 + d; z++) {
        chao(x, z, Bloco.TERRA);
        b(x, 1, z, Bloco.FLOR);
      }
  };
  /** Banco de praça (laje de madeira em cima de dois pés de grade). */
  const banco = (x: number, z: number, aoLongoX: boolean) => {
    for (let i = 0; i < 2; i++) {
      const bx = aoLongoX ? x + i : x;
      const bz = aoLongoX ? z : z + i;
      b(bx, 1, bz, Bloco.LAJE_GRADE);
    }
  };
  /** Letreiro de loja: placa com nome inventado (em português) e um desenho, pintada à mão. */
  const letreiro = (
    texto: string,
    fundo: string,
    letra: string,
    w: number,
    x: number,
    y: number,
    z: number,
    rotY: number,
    desenho?: (g: CanvasRenderingContext2D) => void,
  ) => {
    if (!pecas) return;
    const tex = c.textura(512, 96, (g) => {
      g.fillStyle = fundo;
      g.fillRect(0, 0, 512, 96);
      g.strokeStyle = letra;
      g.lineWidth = 6;
      g.strokeRect(6, 6, 500, 84);
      desenho?.(g);
      g.fillStyle = letra;
      let tam = 48;
      do {
        g.font = `bold ${tam}px system-ui, sans-serif`;
        tam -= 2;
      } while (g.measureText(texto).width > (desenho ? 380 : 470) && tam > 14);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(texto, desenho ? 300 : 256, 50, desenho ? 380 : 470);
    });
    c.caixa(w + 0.2, w * 0.1875 + 0.2, 0.15, P.grafite, x, y, z, 0.02);
    const q = c.quadro(w, w * 0.1875, tex, x, y, z, rotY, true);
    q.position.z += rotY === 0 ? -0.09 : 0.09;
  };
  /** Casa do bairro: reboco, janelas do jogo, telhado de tijolo em degraus, muro baixo e portão. */
  const casa = (
    x0: number,
    z0: number,
    w: number,
    d: number,
    k: number,
    frenteSul: boolean,
    interior = false,
  ) => {
    const H = interior ? 6 : 4;
    const zf = frenteSul ? z0 : z0 + d - 1;
    const parede = [Bloco.LA_BRANCA, Bloco.PEDRA_CREME, Bloco.LA_BRANCA, Bloco.PEDRA_CREME][k % 4];
    for (let x = x0; x < x0 + w; x++)
      for (let z = z0; z < z0 + d; z++) {
        chao(x, z, Bloco.TABUAS);
        const borda = x === x0 || x === x0 + w - 1 || z === z0 || z === z0 + d - 1;
        if (!borda) continue;
        for (let y = 1; y <= H; y++) {
          let id: number = y === 1 ? Bloco.TIJOLOS_PEDRA : parede;
          const dx = x - x0;
          if (z === zf && (y === 2 || y === 3) && dx % 4 === 2 && dx > 0 && dx < w - 1)
            id = Bloco.JANELA;
          if (
            (x === x0 || x === x0 + w - 1) &&
            (y === 2 || y === 3 || (interior && y === 4)) &&
            (z - z0) % 4 === 2
          )
            id = Bloco.JANELA;
          if (interior && z === zf && y === 4 && dx % 2 === 0 && dx > 0 && dx < w - 1)
            id = Bloco.JANELA;
          if (z === zf && y <= 2 && dx === 3) id = y === 1 ? Bloco.PORTA : Bloco.PORTA;
          if (interior && z === zf && y <= 3 && dx >= 6 && dx <= 11)
            id = y === 3 ? Bloco.JANELA : Bloco.AR;
          b(x, y, z, id);
        }
      }
    // telhado de duas águas em degraus de tijolo (o telhado de blocos do jogo), com cumeeira
    for (let k2 = 0; k2 <= Math.ceil(d / 2); k2++)
      for (let x = x0 - 1; x <= x0 + w; x++) {
        const telha = [
          Bloco.TIJOLOS,
          Bloco.PEDRA_MARROM,
          Bloco.LA_AZUL,
          Bloco.TIJOLOS,
          Bloco.LA_PRETA,
        ][k % 5];
        b(x, H + 1 + k2, z0 - 1 + k2, telha);
        b(x, H + 1 + k2, z0 + d - k2, telha);
      }
    for (let z = z0; z < z0 + d; z++)
      for (const x of [x0, x0 + w - 1]) {
        const alt = Math.min(z - z0 + 1, z0 + d - z);
        for (let y = H + 1; y <= H + alt; y++) b(x, y, z, parede);
      }
    if (interior)
      for (let x = x0 + 1; x < x0 + w - 1; x++)
        for (let z = z0 + 1; z < z0 + d - 1; z++) b(x, H + 1, z, Bloco.LA_BRANCA);
    if (interior) {
      // luz dentro da casa (abajur e luminária de teto do jogo)
      // luz quente: abajures de pé (o poste do jogo, baixinho) e lanternas nos cantos
      b(x0 + 11, 1, z0 + 7, Bloco.POSTE);
      b(x0 + 2, 1, z0 + 10, Bloco.POSTE);
      b(x0 + 19, 1, z0 + 9, Bloco.POSTE);
      b(x0 + 2, 1, z0 + 2, Bloco.LANTERNA);
      b(x0 + w - 3, 1, z0 + d - 3, Bloco.LANTERNA);
      b(x0 + 13, 1, z0 + 2, Bloco.LANTERNA);
      b(x0 + 13, 1, z0 + d - 3, Bloco.LANTERNA);
      b(x0 + 2, 1, z0 + d - 3, Bloco.LANTERNA);
      // divisória (sala e quarto de brinquedos)
      for (let z = z0 + 1; z < z0 + d - 1; z++)
        for (let y = 1; y <= H; y++)
          if (!(z >= z0 + 5 && z <= z0 + 7 && y <= 3)) b(x0 + 14, y, z, parede);
    }
    // quintal com muro baixo (pastel), portão de grade, cerca-viva e árvore
    const zm = frenteSul ? z0 - 4 : z0 + d + 3;
    for (let x = x0 - 1; x <= x0 + w; x++) {
      if (x >= x0 + 2 && x <= x0 + 4) b(x, 1, zm, Bloco.GRADE_FERRO);
      else b(x, 1, zm, Bloco.TIJOLOS_PEDRA);
    }
    calcadaLote(x0 + 3, x0 + 3, Math.min(zm, zf) + 1, Math.max(zm, zf) - 1);
    cercaViva(x0 + 6, zm + (frenteSul ? 1 : -1), x0 + w - 3, zm + (frenteSul ? 1 : -1));
    arvore(x0 + w - 1, frenteSul ? zm + 2 : zm - 2);
    // o quintal de trás: piscininha de plástico (água do jogo numa borda azul) ou casinha de cachorro
    const zq = frenteSul ? z0 + d + 2 : z0 - 3;
    if (!interior && k % 2 === 0) {
      for (let dx = 0; dx < 4; dx++)
        for (let dz = 0; dz < 3; dz++) {
          const borda = dx === 0 || dx === 3 || dz === 0 || dz === 2;
          b(x0 + 2 + dx, 1, zq + dz, borda ? Bloco.LA_AZUL : Bloco.AGUA);
        }
    } else if (!interior) {
      for (let dx = 0; dx < 2; dx++)
        for (let dz = 0; dz < 2; dz++) {
          b(x0 + 3 + dx, 1, zq + dz, Bloco.TABUAS);
          b(x0 + 3 + dx, 2, zq + dz, dx === 0 && dz === 0 ? Bloco.AR : Bloco.TABUAS);
          b(x0 + 3 + dx, 3, zq + dz, Bloco.TIJOLOS);
        }
    }
    if (!pecas) return;
    c.caixa(0.5, 0.35, 0.3, PASTEIS[k % PASTEIS.length], X(x0 + 0.5), Y + 2.2, Z(zm), 0.04, 0.4);
    // o varal no quintal com roupa colorida (cores lisas)
    if (!interior) {
      const zv = zq + (frenteSul ? 1 : 1);
      c.barra([X(x0 + 8), Y + 1, Z(zv)], [X(x0 + 8), Y + 2.8, Z(zv)], 0.04, P.cromo);
      c.barra([X(x0 + w - 2), Y + 1, Z(zv)], [X(x0 + w - 2), Y + 2.8, Z(zv)], 0.04, P.cromo);
      c.barra([X(x0 + 8), Y + 2.7, Z(zv)], [X(x0 + w - 2), Y + 2.7, Z(zv)], 0.01, '#f4f1e6');
      const cores = [P.vermelho, '#f4f1e6', P.azul, P.amarelo, '#f4f1e6'];
      for (let i = 0; i < 4; i++)
        c.caixa(
          0.7,
          0.8,
          0.04,
          cores[(i + k) % 5],
          X(x0 + 9 + i * 1.3),
          Y + 2.25,
          Z(zv),
          0.01,
          0.2,
        );
    }
  };
  /** Loja de rua com sobrado: vitrine de janelas do jogo, toldo de blocos, sacada de grade. */
  const loja = (x0: number, z0: number, w: number, d: number, faixa: number, toldo: number) => {
    const H = 9;
    for (let x = x0; x < x0 + w; x++)
      for (let z = z0; z < z0 + d; z++) {
        chao(x, z, Bloco.CALCADA);
        const borda = x === x0 || x === x0 + w - 1 || z === z0 || z === z0 + d - 1;
        if (!borda) {
          b(x, 5, z, Bloco.LA_BRANCA); // o piso do sobrado
          continue;
        }
        for (let y = 1; y <= H; y++) {
          let id: number = y === 4 || y === 5 ? faixa : Bloco.LA_BRANCA;
          const dx = x - x0;
          // a vitrine: janelas do jogo do chão ao toldo, com a porta aberta no meio
          if (z === z0 && y <= 3 && dx > 0 && dx < w - 1)
            id = Math.abs(dx - Math.floor(w / 2)) <= 1 ? Bloco.AR : Bloco.JANELA;
          // o sobrado: janelas com moldura
          if (z === z0 && (y === 7 || y === 8) && dx % 3 === 1 && dx > 0 && dx < w - 1)
            id = Bloco.JANELA;
          b(x, y, z, id);
        }
        b(x, H + 1, z, Bloco.PEDRA_CREME);
      }
    // toldo de blocos (o do jogo) por cima da vitrine e a sacada de grade no sobrado
    for (let x = x0; x < x0 + w; x++) {
      b(x, 4, z0 - 1, toldo);
      b(x, 6, z0 - 1, Bloco.LAJE_GRADE);
    }
  };

  // ================================================================ 1. a Rua anos 80 (lado norte da avenida)
  calcadaLote(18, 29, 91, 92);
  loja(30, 92, 14, 10, Bloco.LA_VERDE, Bloco.TOLDO_VERDE); // a locadora
  loja(76, 92, 15, 10, Bloco.LA_LARANJA, Bloco.TOLDO_VERMELHO); // a lanchonete
  casa(50, 96, 24, 20, 1, true, true); // a Casa anos 80 (por dentro)
  casa(4, 97, 14, 12, 0, true);
  casa(4, 122, 16, 12, 2, true);
  casa(26, 122, 16, 12, 3, true);
  casa(48, 124, 18, 12, 4, true);
  // a banca de jornal: quiosque de blocos com toldo e revistas
  for (let x = 20; x <= 25; x++)
    for (let z = 92; z <= 94; z++) {
      const borda = x === 20 || x === 25 || z === 94;
      for (let y = 1; y <= 3; y++) if (borda || y === 3) b(x, y, z, Bloco.TABUAS_PINHO);
      b(x, 4, z, Bloco.TABUAS_PINHO);
    }
  for (let x = 19; x <= 26; x++) b(x, 4, 91, Bloco.TOLDO_VERDE);
  // postes da avenida (dos dois lados, a cada 10) e árvores de calçada entre eles
  for (let x = 4; x < 180; x += 10) {
    if (x > 86 && x < 108) continue;
    poste(x, 90);
    poste(x + 5, 79);
    if (x + 5 < 86 || x + 5 > 108) arvore(x + 2, 79, 1);
  }
  for (let z = 4; z < 150; z += 10) if (z < 74 || z > 96) poste(102, z);
  for (let z = 9; z < 150; z += 10) if (z < 74 || z > 96) arvore(93, z, 1);

  if (pecas) {
    // ---- letreiros (nomes inventados) e o letreiro de neon da Vila Neon na pracinha
    letreiro(
      'LOCADORA FITA MÁGICA',
      '#1d2a5a',
      '#ffe14a',
      10,
      X(37),
      Y + 5.5,
      Z(92) - 1.2,
      0,
      (g) => {
        g.fillStyle = '#e8302a';
        g.fillRect(24, 26, 56, 44);
        g.fillStyle = '#1d2a5a';
        g.fillRect(32, 34, 40, 14);
      },
    );
    letreiro(
      'LANCHONETE DOIS CANUDOS',
      '#e8302a',
      '#f4f1e6',
      11,
      X(83.5),
      Y + 5.5,
      Z(92) - 1.2,
      0,
      (g) => {
        g.fillStyle = '#f4f1e6';
        g.fillRect(36, 30, 26, 40);
        g.fillStyle = '#ff6fb4';
        g.fillRect(36, 30, 26, 14);
        g.fillStyle = '#2f8cff';
        g.fillRect(52, 12, 4, 24);
      },
    );
    letreiro('BANCA DO BAIRRO', '#164a34', '#f4f1e6', 4.6, X(22.5), Y + 5.2, Z(91) - 0.3, 0);
    // ---- a locadora por dentro: a parede de fitas de vídeo coloridas e o balcão
    for (let fila = 0; fila < 4; fila++)
      for (let i = 0; i < 22; i++) {
        const t = hash2(i, fila, 3);
        const corF = ['#e8302a', '#2f8cff', '#ffd23d', '#2e2d36', '#22c2b0', '#ff8a2a', '#f4f1e6'][
          Math.floor(t * 7)
        ];
        c.caixa(
          0.36,
          0.62,
          0.22,
          corF,
          X(31.8 + i * 0.5),
          Y + 1.4 + fila * 0.72,
          Z(100.6),
          0.02,
          0.4,
        );
      }
    for (let fila = 0; fila < 4; fila++)
      c.caixa(11.4, 0.06, 0.4, '#8a6a4a', X(36.8), Y + 1.06 + fila * 0.72, Z(100.6), 0.01);
    c.caixa(4, 1.1, 1, '#2a5ad8', X(34), Y + 1.55, Z(96), 0.04, 0.4);
    c.quadro(
      1.4,
      2,
      c.textura(96, 128, (g) => cartaz(g, 0)),
      X(40.5),
      Y + 2.3,
      Z(92) - 0.56,
      0,
    );
    c.quadro(
      1.4,
      2,
      c.textura(96, 128, (g) => cartaz(g, 1)),
      X(32.5),
      Y + 2.3,
      Z(92) - 0.56,
      0,
    );
    c.pontos.locadora = [X(37), Y + 1, Z(92)];
    // ---- a banca: revistas e gibis inventados na frente
    for (let i = 0; i < 12; i++) {
      const q = c.quadro(
        0.6,
        0.8,
        c.textura(48, 64, (g) => revista(g, i)),
        X(20.9 + (i % 6) * 0.72),
        Y + 2.6 - Math.floor(i / 6) * 0.9,
        Z(92) - 0.05,
        0,
      );
      q.rotation.x = 0.08;
    }
    c.pontos.banca = [X(22.5), Y + 1, Z(91.5)];
    // ---- a lanchonete por dentro: balcão, banquinhos, vitaminas com canudo e a placa de preços
    c.caixa(11, 1.1, 1.1, '#f4f1e6', X(83.5), Y + 1.55, Z(97.5), 0.04, 0.4);
    c.caixa(11.2, 0.12, 1.3, P.vermelho, X(83.5), Y + 2.15, Z(97.5), 0.02, 0.6);
    for (let i = 0; i < 6; i++) {
      c.coluna(0.9, 0.06, 0.06, P.cromo, X(79 + i * 1.8), Y + 1.45, Z(95.8), 0.8);
      c.caixa(0.6, 0.16, 0.6, P.vermelho, X(79 + i * 1.8), Y + 1.95, Z(95.8), 0.05, 0.6);
    }
    for (let i = 0; i < 4; i++) {
      const xx = X(79.5 + i * 2.6);
      c.caixa(0.32, 0.45, 0.32, i % 2 ? '#ff9ac8' : '#f2d27a', xx, Y + 2.45, Z(97.4), 0.03, 0.5);
      c.barra([xx + 0.04, Y + 2.6, Z(97.4)], [xx + 0.12, Y + 3.05, Z(97.35)], 0.02, P.azul);
    }
    c.quadro(
      3.4,
      1.4,
      c.textura(192, 80, (g) => cardapio(g)),
      X(83.5),
      Y + 3.2,
      Z(100.4),
      0,
    );
    for (const [k, bx] of [
      [0, 80.8],
      [1, 86.2],
    ] as const)
      c.morador(
        `lanche-cliente${k}`,
        k ? { ...c.looks.DANCARINA } : { ...c.looks.ROADIE },
        X(bx),
        Y + 1.55,
        Z(95.8),
        0,
        {
          pernaD: [-1.3, 0, 0.1],
          pernaE: [-1.3, 0, -0.1],
          bracoD: [-1.3, 0, 0],
          bracoE: [-1.0, 0, 0],
        },
      );
    c.morador('rua-lanche', { ...c.looks.LANCHE }, X(83.5), Y + 1, Z(99.2), 0);
    c.pontos.lanchonete = [X(83.5), Y + 1, Z(92)];
    // ---- o orelhão (capô de blocos, forma genérica) na calçada
    c.grupo(X(27), Y + 1, Z(90), 0, () => {
      c.barra([0, 0, 0], [0, 2.3, 0], 0.07, P.grafite);
      c.caixa(1.2, 0.4, 1.0, P.laranja, 0, 2.6, 0.15, 0.06, 0.6);
      c.caixa(1.2, 1.0, 0.2, P.laranja, 0, 2.0, -0.25, 0.06, 0.6);
      for (const dx of [-0.55, 0.55]) c.caixa(0.12, 1.0, 0.9, P.laranja, dx, 2.0, 0.15, 0.04, 0.6);
      c.caixa(0.36, 0.5, 0.2, '#c9cdd6', 0, 1.8, -0.1, 0.03, 0.5);
      c.caixa(0.12, 0.34, 0.1, '#2e2d36', 0.12, 1.86, 0.05, 0.02, 0.4);
    });
    c.pontos.orelhao = [X(27), Y + 1, Z(90)];
    // ---- bicicletas, carros, lixeiras, hidrante, caixa de correio, ponto de ônibus e a pipa no fio
    for (let i = 0; i < 3; i++)
      bicicleta(
        c,
        X(46 + i * 1.1),
        Y + 1,
        Z(90.2),
        Math.PI / 2,
        ['#e8302a', '#2f8cff', '#ffd23d'][i],
      );
    c.barra([X(45.5), Y + 1.5, Z(90.6)], [X(48.8), Y + 1.5, Z(90.6)], 0.05, P.cromo);
    c.van(X(64), Y + 1, Z(87.2), Math.PI / 2, '#22c2b0');
    carrinho(c, X(36), Y + 1, Z(87.2), Math.PI / 2, P.azul);
    carrinho(c, X(54), Y + 1, Z(81.8), -Math.PI / 2, P.amarelo);
    carrinho(c, X(138), Y + 1, Z(81.8), -Math.PI / 2, P.vermelho);
    for (const [lx, lz] of [
      [14, 89.6],
      [56, 89.6],
      [30, 80.3],
      [88, 80.3],
      [110, 89.6],
      [140, 80.3],
    ] as const) {
      c.caixa(0.6, 0.9, 0.6, P.laranja, X(lx), Y + 1.45, Z(lz), 0.05, 0.5);
      c.caixa(0.66, 0.08, 0.66, '#2e2d36', X(lx), Y + 1.92, Z(lz), 0.02, 0.5);
    }
    c.caixa(0.4, 0.7, 0.4, P.vermelho, X(66), Y + 1.35, Z(89.7), 0.05, 0.7);
    c.caixa(0.5, 0.8, 0.4, P.amarelo, X(49.5), Y + 1.4, Z(89.7), 0.05, 0.6);
    c.grupo(X(72), Y + 1, Z(90.4), 0, () => {
      c.caixa(4, 0.12, 1.6, '#2e2d36', 0, 2.6, -0.2, 0.02, 0.5);
      for (const dx of [-1.9, 1.9]) c.barra([dx, 0, -0.9], [dx, 2.6, -0.9], 0.06, P.grafite);
      c.caixa(4, 2.4, 0.06, c.cor('#c8e0ff', 0.9, 0.3), 0, 1.3, -0.95, 0.01);
      c.quadro(
        1.2,
        1.7,
        c.textura(96, 128, (g) => cartaz(g, 2)),
        1.2,
        1.4,
        -0.9,
        0,
      );
      c.caixa(2.6, 0.12, 0.5, '#c88a3a', -0.6, 0.6, -0.55, 0.02);
    });
    for (let x = 4; x < 88; x += 10)
      c.barra([X(x), Y + 6.1, Z(90)], [X(x + 10), Y + 6.1, Z(90)], 0.02, '#222');
    pipa(c, X(40), Y + 6, Z(90));
    // cartazes colados nos postes (desenhos nossos)
    for (const [px, cart] of [
      [14, 0],
      [44, 1],
      [64, 2],
    ] as const)
      c.quadro(
        0.6,
        0.85,
        c.textura(96, 128, (g) => cartaz(g, cart)),
        X(px),
        Y + 2.4,
        Z(90) - 0.13,
        0,
      );
    // varal de lâmpadas atravessando a avenida (cubinhos acesos)
    for (const xx of [24, 46, 80]) {
      let antes: V3 | null = null;
      for (let i = 0; i < 14; i++) {
        const t = i / 13;
        const zz = 79.5 + t * 11;
        const yy = Y + 8.2 - Math.sin(t * Math.PI) * 0.8;
        luzes.push(
          c.cubo(0.09, c.neon(i % 2 ? '#ffe8a0' : '#ff9a6a', 0.8), X(xx), yy - 0.12, Z(zz)),
        );
        const aqui: V3 = [X(xx), yy, Z(zz)];
        if (antes) c.barra(antes, aqui, 0.012, '#2e2d36');
        antes = aqui;
      }
      // os postes de pendurar o varal, dos dois lados da avenida
      for (const zz of [79.5, 90.5])
        c.barra([X(xx), Y + 1, Z(zz)], [X(xx), Y + 8.3, Z(zz)], 0.05, P.grafite);
    }
    // gente na rua e o cachorro de bandana
    c.morador(
      'rua-orelhao',
      { ...c.looks.LANCHE, peito: '#2f8cff', camiseta: '#f4f1e6' },
      X(27),
      Y + 1,
      Z(89.4),
      Math.PI,
      { bracoD: [-2.3, 0, 0.6] },
    );
    c.morador(
      'rua-banca',
      { ...c.looks.ROADIE, camiseta: '#f4f1e6', peito: '#1e6a4a' },
      X(22.5),
      Y + 1,
      Z(93.2),
      Math.PI,
    );
    c.morador(
      'rua-crianca-bike',
      { ...c.looks.PATINADOR, extras: undefined, peito: '#ffd23d', camiseta: '#ffd23d' },
      X(54),
      Y + 1,
      Z(89.6),
      -Math.PI / 2,
      {
        bracoD: [-0.9, 0, 0.2],
        bracoE: [-0.9, 0, -0.2],
      },
    );
    bicicleta(c, X(54.3), Y + 1, Z(89.6), -Math.PI / 2, P.laranja);
    for (const [k, gx, gz, yaw] of [
      [0, 12, 80.0, -Math.PI / 2],
      [1, 60, 89.8, Math.PI / 2],
      [2, 74, 80.2, -Math.PI / 2],
      [3, 88, 89.8, Math.PI / 2],
    ] as const)
      c.morador(
        `rua-anda${k}`,
        [c.looks.LANCHE, c.looks.ROADIE, c.looks.PATINADOR, c.looks.GUITARRISTA][k],
        X(gx),
        Y + 1,
        Z(gz),
        yaw,
        {
          pernaD: [-0.4, 0, 0],
          pernaE: [0.4, 0, 0],
          bracoD: [0.4, 0, 0],
          bracoE: [-0.4, 0, 0],
        },
      );
    cachorro(c, X(13.5), Y + 1, Z(80.4), -Math.PI / 2);
    c.pontos.rua = [X(64), Y + 1, Z(85)];
  }

  // ================================================================ 2. a Casa anos 80 por dentro
  if (pecas) {
    const x0 = 50;
    const z0 = 96;
    c.caixa(6, 0.05, 4, '#a83a2a', X(x0 + 7), Y + 1.04, Z(z0 + 9), 0.02, 0.2);
    // a TV de tubo (madeira, tela acesa com desenho animado inventado) no rack
    c.caixa(3.6, 1, 1.2, '#7a4a2a', X(x0 + 7), Y + 1.5, Z(z0 + 17.6), 0.03, 0.4);
    c.caixa(2.4, 1.9, 1.6, '#8a5a32', X(x0 + 7), Y + 2.95, Z(z0 + 17.4), 0.08, 0.4);
    c.quadro(
      1.7,
      1.3,
      c.textura(128, 96, (g) => desenhoAnimado(g)),
      X(x0 + 7.2),
      Y + 3.0,
      Z(z0 + 16.58),
      0,
      true,
    );
    c.caixa(0.24, 0.24, 0.2, '#c9cdd6', X(x0 + 8.15), Y + 3.4, Z(z0 + 16.58), 0.03, 0.8);
    c.barra(
      [X(x0 + 6.6), Y + 3.9, Z(z0 + 17.4)],
      [X(x0 + 6.1), Y + 4.6, Z(z0 + 17.4)],
      0.02,
      P.cromo,
    );
    c.barra(
      [X(x0 + 6.8), Y + 3.9, Z(z0 + 17.4)],
      [X(x0 + 7.3), Y + 4.6, Z(z0 + 17.4)],
      0.02,
      P.cromo,
    );
    // a mesa de centro baixinha (o console fica em cima), o tapete grande e a luminária de teto
    c.caixa(2.4, 0.5, 1.4, '#a8743e', X(x0 + 7), Y + 1.25, Z(z0 + 14), 0.03, 0.3);
    c.caixa(8, 0.04, 6, '#c8643c', X(x0 + 7), Y + 1.03, Z(z0 + 11), 0.02, 0.2);
    c.caixa(7, 0.05, 5, '#e8b84a', X(x0 + 7), Y + 1.05, Z(z0 + 11), 0.02, 0.2);
    luzes.push(
      c.caixa(1.6, 0.3, 1.6, c.neon('#ffe0a0', 0.9), X(x0 + 7), Y + 6.6, Z(z0 + 10), 0.05),
    );
    // a parede de pôsteres (desenhos nossos) do lado do toca-discos
    for (let i = 0; i < 3; i++)
      c.quadro(
        1.3,
        1.8,
        c.textura(96, 128, (g) => cartaz(g, i)),
        X(x0) + 1.04,
        Y + 3.4,
        Z(z0 + 4 + i * 4) + 0.5,
        -Math.PI / 2,
      );
    // o console de cartucho (caixa genérica), o cartucho e os dois controles
    c.caixa(1, 0.22, 0.7, '#2e2d36', X(x0 + 7), Y + 1.6, Z(z0 + 14), 0.04, 0.5);
    c.caixa(0.95, 0.03, 0.06, '#c88a3a', X(x0 + 7), Y + 1.72, Z(z0 + 13.7), 0.01);
    c.caixa(0.4, 0.32, 0.12, '#e8302a', X(x0 + 7), Y + 1.82, Z(z0 + 14.15), 0.02, 0.5);
    for (const dx of [-1, 1]) {
      c.caixa(0.36, 0.1, 0.36, '#2e2d36', X(x0 + 7 + dx * 1.2), Y + 1.1, Z(z0 + 12.6), 0.03);
      c.caixa(0.06, 0.3, 0.06, '#2e2d36', X(x0 + 7 + dx * 1.2), Y + 1.3, Z(z0 + 12.6), 0.01);
      c.cubo(0.06, P.vermelho, X(x0 + 7 + dx * 1.2 + 0.1), Y + 1.18, Z(z0 + 12.5), 0.7);
    }
    // o sofá xadrez
    const xadrez = c.textura(64, 64, (g) => {
      g.fillStyle = '#8a3a2a';
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = 'rgba(240,200,120,0.55)';
      for (let i = 0; i < 64; i += 16) {
        g.fillRect(i, 0, 5, 64);
        g.fillRect(0, i, 64, 5);
      }
    });
    c.grupo(X(x0 + 7), Y + 1, Z(z0 + 9.5), 0, () => {
      const tecido = c.matTextura(xadrez);
      const corpoS = c.caixa(5, 0.8, 1.6, '#8a3a2a', 0, 0.6, 0, 0.1, 0.2);
      const enc = c.caixa(5, 1.2, 0.5, '#8a3a2a', 0, 1.2, -0.65, 0.1, 0.2);
      for (const lado of [-1, 1]) c.caixa(0.5, 1.1, 1.7, '#7a3020', lado * 2.6, 0.75, 0, 0.1, 0.2);
      for (const m of [corpoS, enc]) m.material = tecido;
    });
    // o toca-discos no aparador, disco e caixinhas; discos encostados; pôster
    c.caixa(3, 1.1, 1, '#7a4a2a', X(x0 + 1.8), Y + 1.55, Z(z0 + 14), 0.03, 0.4);
    c.caixa(1.3, 0.25, 1, '#2e2d36', X(x0 + 1.8), Y + 2.2, Z(z0 + 14), 0.03, 0.5);
    c.caixa(0.8, 0.04, 0.8, '#141418', X(x0 + 1.8), Y + 2.35, Z(z0 + 14), 0.01, 0.9);
    c.caixa(0.24, 0.05, 0.24, P.vermelho, X(x0 + 1.8), Y + 2.37, Z(z0 + 14), 0.01, 0.5);
    c.barra(
      [X(x0 + 2.35), Y + 2.4, Z(z0 + 14.35)],
      [X(x0 + 1.95), Y + 2.4, Z(z0 + 13.9)],
      0.02,
      P.cromo,
    );
    for (const dx of [-1.15, 1.15])
      c.caixa(0.5, 0.7, 0.45, '#5a3a22', X(x0 + 1.8 + dx), Y + 2.45, Z(z0 + 14), 0.03, 0.3);
    for (let i = 0; i < 3; i++)
      c.quadro(
        0.8,
        0.8,
        c.textura(48, 48, (g) => capaDisco(g, i)),
        X(x0 + 1.2 + i * 0.5),
        Y + 1.5,
        Z(z0 + 13.45 - i * 0.02),
        0,
      );
    c.quadro(
      1.6,
      2.2,
      c.textura(96, 128, (g) => cartaz(g, 2)),
      X(x0 + 12.9),
      Y + 3,
      Z(z0 + 12),
      -Math.PI / 2,
    );
    // telefone de disco, planta, estante de fitas cassete, relógio
    c.caixa(0.8, 0.8, 0.6, '#7a4a2a', X(x0 + 12.2), Y + 1.4, Z(z0 + 15), 0.03, 0.3);
    c.caixa(0.5, 0.25, 0.45, P.vermelho, X(x0 + 12.2), Y + 1.95, Z(z0 + 15), 0.06, 0.6);
    c.caixa(0.15, 0.1, 0.5, P.vermelho, X(x0 + 12.2), Y + 2.18, Z(z0 + 15), 0.03, 0.6);
    c.caixa(0.5, 0.6, 0.5, '#c8643c', X(x0 + 1.5), Y + 1.3, Z(z0 + 2), 0.04, 0.3);
    c.cubo(0.42, P.folha, X(x0 + 1.5), Y + 2, Z(z0 + 2), 0.2);
    for (let i = 0; i < 12; i++)
      c.caixa(
        0.5,
        0.1,
        0.3,
        ['#e8302a', '#2f8cff', '#ffd23d', '#2e2d36'][i % 4],
        X(x0 + 3.6),
        Y + 2.2 + i * 0.11,
        Z(z0 + 15),
        0.01,
        0.4,
      );
    c.caixa(0.8, 0.8, 0.1, '#f4f1e6', X(x0 + 7), Y + 4.2, Z(z0 + 18.45), 0.04, 0.4);
    // a criança jogando videogame no tapete
    c.morador(
      'casa-crianca',
      { ...c.looks.PATINADOR, extras: undefined, peito: '#ffd23d', camiseta: '#ffd23d' },
      X(x0 + 6.4),
      Y + 0.72,
      Z(z0 + 12.2),
      0,
      {
        pernaD: [-1.45, 0, 0.15],
        pernaE: [-1.45, 0, -0.15],
        bracoD: [-1.0, 0, 0],
        bracoE: [-1.0, 0, 0],
      },
    );
    // o quarto de brinquedos: estante, ioiô, pião, cubo de cores 2 × 2, robô de lata, tapete e bola
    c.caixa(3.2, 2.4, 0.8, '#f4f1e6', X(x0 + 19), Y + 2.2, Z(z0 + 18.2), 0.03, 0.3);
    for (let p2 = 0; p2 < 3; p2++)
      c.caixa(3.2, 0.08, 0.8, '#c88a5a', X(x0 + 19), Y + 1.4 + p2 * 0.8, Z(z0 + 17.9), 0.01);
    c.caixa(0.44, 0.18, 0.44, P.vermelho, X(x0 + 18), Y + 1.75, Z(z0 + 17.8), 0.04, 0.7);
    c.caixa(
      0.44,
      0.36,
      0.44,
      '#c88a3a',
      X(x0 + 19.2),
      Y + 1.65,
      Z(z0 + 17.8),
      0.06,
      0.5,
    ).rotation.y = 0.785;
    c.grupo(X(x0 + 20.2), Y + 1.72, Z(z0 + 17.8), 0.4, () => {
      const cores = ['#ffd23d', '#e8302a', '#2f8cff', '#f4f1e6'];
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++)
          for (let k = 0; k < 2; k++)
            c.caixa(
              0.2,
              0.2,
              0.2,
              cores[(i + j * 2 + k) % 4],
              (i - 0.5) * 0.21,
              (j - 0.5) * 0.21,
              (k - 0.5) * 0.21,
              0.02,
              0.6,
            );
    });
    c.caixa(0.4, 0.5, 0.3, P.cromo, X(x0 + 18.3), Y + 3.45, Z(z0 + 17.8), 0.03, 0.9);
    c.caixa(0.32, 0.3, 0.28, P.cromo, X(x0 + 18.3), Y + 3.85, Z(z0 + 17.8), 0.03, 0.9);
    for (let i = 0; i < 9; i++)
      c.caixa(
        1,
        0.04,
        1,
        ['#ffd23d', '#2f8cff', '#e8302a'][i % 3],
        X(x0 + 17.5 + (i % 3)),
        Y + 1.04,
        Z(z0 + 12 + Math.floor(i / 3)),
        0.01,
        0.2,
      );
    c.cubo(0.3, P.vermelho, X(x0 + 21), Y + 1.3, Z(z0 + 11), 0.5);
    c.morador(
      'casa-avo',
      { ...c.looks.LANCHE, extras: undefined, peito: '#a8743e', camiseta: '#f4f1e6' },
      X(x0 + 6),
      Y + 1.55,
      Z(z0 + 9.6),
      0,
      {
        pernaD: [-1.4, 0, 0.1],
        pernaE: [-1.4, 0, -0.1],
        bracoD: [-0.6, 0, 0],
      },
    );
    cachorro(c, X(x0 + 10), Y + 1, Z(z0 + 12.5), -2.4);
    for (let i = 0; i < 4; i++)
      c.caixa(
        0.4,
        0.4,
        0.4,
        ['#2f8cff', '#ffd23d', '#e8302a', '#22c2b0'][i],
        X(x0 + 17 + i * 0.6),
        Y + 1.25,
        Z(z0 + 10),
        0.03,
        0.4,
      );
    c.morador(
      'casa-crianca2',
      { ...c.looks.DANCARINA },
      X(x0 + 19),
      Y + 0.72,
      Z(z0 + 11),
      Math.PI,
      {
        pernaD: [-1.45, 0, 0.15],
        pernaE: [-1.45, 0, -0.15],
        bracoD: [-1.2, 0, 0],
      },
    );
    c.pontos.casa = [X(x0 + 8), Y + 1, Z(z0)];
    c.pontos.sala = [X(x0 + 7), Y + 1, Z(z0 + 12)];
  }

  // ================================================================ 3. o Parque de diversões (nordeste)
  // caminhos de calçada do parque, a bilheteria e as cercas
  for (let x = 104; x < 180; x++) for (let z = 93; z <= 97; z++) chao(x, z, Bloco.CALCADA);
  const caminho = (x0: number, z0: number, x1: number, z1: number) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0));
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / n);
      const z = Math.round(z0 + ((z1 - z0) * i) / n);
      for (const [dx, dz] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
        [-1, 0],
        [0, -1],
      ])
        chao(x + dx, z + dz, Bloco.CALCADA);
    }
  };
  caminho(116, 97, 116, 128);
  caminho(116, 106, 160, 106);
  caminho(146, 106, 156, 118);
  caminho(116, 128, 132, 128);
  caminho(160, 106, 168, 112);
  for (const [px, pz] of [
    [113, 104],
    [113, 116],
    [130, 104],
    [146, 104],
    [158, 108],
    [113, 126],
    [134, 126],
  ] as const)
    poste(px, pz);
  canteiro(110, 108, 4, 2);
  canteiro(136, 110, 4, 2);
  canteiro(142, 124, 3, 2);
  banco(120, 110, true);
  banco(148, 102, true);
  banco(134, 130, true);
  // a bilheteria (casinha de blocos com toldo)
  for (let x = 120; x <= 123; x++)
    for (let z = 94; z <= 96; z++) {
      const borda = x === 120 || x === 123 || z === 94 || z === 96;
      for (let y = 1; y <= 3; y++)
        if (borda)
          b(
            x,
            y,
            z,
            y === 2 && z === 94 && (x === 121 || x === 122) ? Bloco.JANELA : Bloco.LA_BRANCA,
          );
      b(x, 4, z, Bloco.TOLDO_VERMELHO);
    }
  // ---- a roda-gigante de blocos: dois aros grossos, raios cheios até o cubo, eixo, cavalete em A e
  // as cadeirinhas penduradas entre os aros (sempre de pé)
  const rx = 160;
  const rz = 128;
  const ryl = 15; // altura do centro (acima do chão)
  const R = 11;
  const aro = new Set<string>();
  const poe = (x: number, y: number, z: number, id: number) => {
    aro.add(`${x},${y},${z}`);
    b(x, y, z, id);
  };
  for (const dz of [-2, 2]) {
    // aro de dois blocos de grossura (branco por dentro, vermelho por fora), sem buraco
    for (let x = -R - 1; x <= R + 1; x++)
      for (let y = -R - 1; y <= R + 1; y++) {
        const d = Math.hypot(x, y);
        if (d >= R - 0.6 && d < R + 0.5) poe(rx + x, ryl + y, rz + dz, Bloco.LA_BRANCA);
        else if (d >= R + 0.5 && d < R + 1.3) poe(rx + x, ryl + y, rz + dz, Bloco.LA_LARANJA);
      }
    // 8 raios cheios do cubo até o aro
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      for (let r = 1; r < R - 0.5; r += 0.5)
        poe(
          Math.round(rx + Math.cos(a) * r),
          Math.round(ryl + Math.sin(a) * r),
          rz + dz,
          Bloco.LA_BRANCA,
        );
    }
    // o cubo no meio de cada aro
    for (let x = -1; x <= 1; x++)
      for (let y = -1; y <= 1; y++) poe(rx + x, ryl + y, rz + dz, Bloco.LA_AMARELA);
  }
  // o eixo atravessando os dois aros
  for (let dz = -3; dz <= 3; dz++) b(rx, ryl, rz + dz, Bloco.LA_LARANJA);
  // o cavalete em A de cada lado (pernas cheias até o chão, por fora dos aros)
  for (const dz of [-3, 3])
    for (let y = 1; y < ryl; y++) {
      const off = Math.round((ryl - y) * 0.5);
      for (const lado of [-1, 1]) {
        b(rx + lado * off, y, rz + dz, Bloco.LA_LARANJA);
        b(rx + lado * (off + 1), y, rz + dz, Bloco.LA_LARANJA);
      }
      if (y === 4) for (let x = -off; x <= off; x++) b(rx + x, y, rz + dz, Bloco.LA_LARANJA);
    }
  // a base de concreto e a plataforma de embarque com a escadinha
  for (let x = rx - 9; x <= rx + 9; x++)
    for (let z = rz - 5; z <= rz + 5; z++) chao(x, z, Bloco.CONCRETO);
  for (let x = rx - 2; x <= rx + 2; x++)
    for (let z = rz - 1; z <= rz + 1; z++) b(x, 1, z, Bloco.LAJE_GRADE);
  // as 8 cadeirinhas: penduradas por um gancho no aro, entre os dois aros (de pé)
  const coresCad = [Bloco.LA_LARANJA, Bloco.LA_AZUL, Bloco.LA_AMARELA, Bloco.LA_VERDE];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    const gx = Math.round(rx + Math.cos(a) * R);
    const gy = Math.round(ryl + Math.sin(a) * R);
    const topo = gy - 1;
    if (topo - 4 < 1) continue;
    for (let dz = -1; dz <= 1; dz++) b(gx, gy, rz + dz, Bloco.GRADE_FERRO);
    b(gx, topo, rz, Bloco.GRADE_FERRO);
    const cor = coresCad[k % 4];
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) {
        b(gx + dx, topo - 1, rz + dz, cor); // o teto da cadeirinha
        b(gx + dx, topo - 4, rz + dz, cor); // o piso (dois blocos de altura por dentro)
        if (Math.abs(dx) === 1 && Math.abs(dz) === 1) {
          b(gx + dx, topo - 2, rz + dz, Bloco.GRADE_FERRO);
          b(gx + dx, topo - 3, rz + dz, Bloco.GRADE_FERRO);
        }
      }
  }
  // ---- o carrossel de blocos: plataforma redonda, mastro, postes de grade e o toldo em degraus
  const kx = 128;
  const kz = 118;
  for (let dx = -7; dx <= 7; dx++)
    for (let dz = -7; dz <= 7; dz++) {
      const d2 = dx * dx + dz * dz;
      if (d2 > 6.6 * 6.6) continue;
      b(kx + dx, 1, kz + dz, d2 > 5.6 * 5.6 ? Bloco.LA_LARANJA : Bloco.LA_BRANCA);
      const ang = Math.atan2(dz, dx);
      const listra =
        Math.floor(((ang + Math.PI) / (Math.PI * 2)) * 12) % 2 ? Bloco.LA_LARANJA : Bloco.LA_BRANCA;
      if (d2 <= 7 * 7) b(kx + dx, 7, kz + dz, listra);
      if (d2 <= 5 * 5) b(kx + dx, 8, kz + dz, listra);
      if (d2 <= 3 * 3) b(kx + dx, 9, kz + dz, listra);
    }
  b(kx, 10, kz, Bloco.LA_AMARELA);
  for (let y = 2; y <= 6; y++) b(kx, y, kz, Bloco.LA_AMARELA);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    for (let y = 2; y <= 6; y++)
      b(
        Math.round(kx + Math.cos(a) * 4.5),
        y,
        Math.round(kz + Math.sin(a) * 4.5),
        Bloco.GRADE_FERRO,
      );
  }
  // ---- o carrinho bate-bate: piso, grade, pilares e o teto listrado com lâmpadas
  const bx = 116;
  const bz = 138;
  for (let x = bx - 9; x <= bx + 9; x++)
    for (let z = bz - 6; z <= bz + 6; z++) {
      chao(x, z, Bloco.LA_PRETA);
      const borda = x === bx - 9 || x === bx + 9 || z === bz - 6 || z === bz + 6;
      if (borda && !(z === bz - 6 && Math.abs(x - bx) <= 1)) b(x, 1, z, Bloco.GRADE_FERRO);
      b(x, 7, z, (x - bx + 9) % 4 < 2 ? Bloco.LA_AZUL : Bloco.LA_BRANCA);
    }
  for (const dx of [-9, 9])
    for (const dz of [-6, 6])
      for (let y = 2; y <= 6; y++) b(bx + dx, y, bz + dz, Bloco.GRADE_FERRO);
  // ---- a fazendinha (as lhamas) e as barracas de prendas de blocos com toldo
  for (let x = 166; x <= 178; x++) {
    b(x, 1, 106, Bloco.CERCA);
    b(x, 1, 120, Bloco.CERCA);
  }
  for (let z = 106; z <= 120; z++) {
    b(166, 1, z, z === 112 ? Bloco.PORTEIRA : Bloco.CERCA);
    b(178, 1, z, Bloco.CERCA);
  }
  b(175, 1, 109, Bloco.FENO);
  b(176, 1, 109, Bloco.FENO);
  const barraca = (x0: number, z0: number, toldo: number) => {
    for (let x = x0; x <= x0 + 3; x++) {
      b(x, 1, z0, Bloco.TABUAS);
      b(x, 4, z0, toldo);
      b(x, 4, z0 + 1, toldo);
      b(x, 4, z0 + 2, toldo);
      for (let y = 1; y <= 3; y++) b(x, y, z0 + 2, Bloco.TABUAS_PINHO);
    }
    for (let y = 2; y <= 3; y++) {
      b(x0, y, z0, Bloco.CERCA);
      b(x0 + 3, y, z0, Bloco.CERCA);
    }
  };
  barraca(142, 99, Bloco.TOLDO_VERDE);
  barraca(150, 99, Bloco.TOLDO_VERMELHO);
  barraca(108, 99, Bloco.TOLDO_VERMELHO); // a pipoca
  barraca(126, 99, Bloco.TOLDO_VERDE); // o algodão-doce

  if (pecas) {
    // o portão do parque (arco de barras e lâmpadas) e o letreiro
    const ax = 116;
    for (const dx of [-5, 5])
      c.barra([X(ax + dx), Y + 1, Z(92)], [X(ax + dx), Y + 7, Z(92)], 0.2, P.vermelho);
    c.barra([X(ax - 5), Y + 7, Z(92)], [X(ax + 5), Y + 7, Z(92)], 0.2, P.vermelho);
    for (let i = 0; i <= 20; i++)
      luzes.push(
        c.cubo(
          0.14,
          c.neon(i % 2 ? '#ffe8a0' : '#ff9a6a', 0.9),
          X(ax - 5 + i * 0.5),
          Y + 7.35,
          Z(92),
        ),
      );
    letreiro('PARQUE ALEGRIA', P.vermelho, '#ffe14a', 6, X(ax), Y + 8.4, Z(92) - 0.1, 0);
    c.morador(
      'parque-bilheteira',
      { ...c.looks.LANCHE, peito: '#e8302a' },
      X(121.5),
      Y + 1,
      Z(93.4),
      Math.PI,
    );
    // lâmpadas na roda-gigante e no teto do bate-bate (cubinhos acesos)
    for (const dz of [-2, 2])
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        luzes.push(
          c.cubo(
            0.16,
            c.neon(i % 2 ? '#ffe8a0' : '#ff6a5e', 1.1),
            X(rx + Math.cos(a) * (R + 1.6) + 0.5),
            Y + ryl + Math.sin(a) * (R + 1.6) + 0.5,
            Z(rz + dz) + (dz < 0 ? -0.55 : 1.55),
          ),
        );
      }
    for (let i = 0; i < 19; i++) {
      luzes.push(
        c.cubo(
          0.13,
          c.neon(i % 2 ? '#ffe8a0' : '#9ad0ff', 1),
          X(bx - 9 + i + 0.5),
          Y + 6.9,
          Z(bz - 6) - 0.05,
        ),
      );
      luzes.push(
        c.cubo(
          0.13,
          c.neon(i % 2 ? '#ffe8a0' : '#9ad0ff', 1),
          X(bx - 9 + i + 0.5),
          Y + 6.9,
          Z(bz + 7) + 0.05,
        ),
      );
    }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      luzes.push(
        c.cubo(
          0.12,
          c.neon('#ffe8a0', 0.9),
          X(kx + Math.cos(a) * 7 + 0.5),
          Y + 6.85,
          Z(kz + Math.sin(a) * 7 + 0.5),
        ),
      );
    }
    // duas crianças na cadeirinha de baixo, à direita (o passeio da roda-gigante)
    {
      const a2 = (7 / 8) * Math.PI * 2 + Math.PI / 8;
      const gx = Math.round(rx + Math.cos(a2) * R);
      const gy = Math.round(ryl + Math.sin(a2) * R);
      const piso = gy - 1 - 4; // o piso da cadeirinha
      for (const [k, dz] of [
        [0, -0.25],
        [1, 1.15],
      ] as const)
        c.morador(
          `roda-${k}`,
          k ? { ...c.looks.DANCARINA } : { ...c.looks.PATINADOR, extras: undefined },
          X(gx) + 0.6,
          Y + piso + 1,
          Z(rz) + dz,
          Math.PI / 2,
          {
            pernaD: [-1.45, 0, 0.1],
            pernaE: [-1.45, 0, -0.1],
            bracoD: [0, 0, 2.4],
            bracoE: [0, 0, -2.4],
          },
        );
      c.pontos.rodaCadeira = [X(gx) + 0.5, Y + piso + 1, Z(rz) + 0.5];
    }
    c.pontos.roda = [X(rx), Y + ryl, Z(rz)];
    // os cavalinhos do carrossel (peças de brinquedo de caixas, como os bichos do jogo) e a criança montada
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.39;
      cavalinho(
        c,
        X(kx + Math.cos(a) * 4.5 + 0.5),
        Y + 2.6 + (k % 2) * 0.4,
        Z(kz + Math.sin(a) * 4.5 + 0.5),
        -a,
        ['#f4f1e6', '#ffd23d', '#a8d8e8', '#f6c6a0'][k % 4],
      );
    }
    c.morador(
      'carrossel-1',
      { ...c.looks.GUITARRISTA, extras: undefined },
      X(kx + Math.cos(0.39) * 4.5 + 0.5),
      Y + 2.95,
      Z(kz + Math.sin(0.39) * 4.5 + 0.5),
      -0.39 + Math.PI / 2,
      {
        pernaD: [-1.2, 0, 0.5],
        pernaE: [-1.2, 0, -0.5],
        bracoD: [-1.2, 0, 0],
        bracoE: [-1.2, 0, 0],
      },
    );
    c.pontos.carrossel = [X(kx), Y + 1, Z(kz)];
    // os carrinhos do bate-bate (de caixas, como os carrinhos da cidade) e duas crianças batendo
    const coresB = [P.vermelho, P.azul, P.amarelo, P.turquesa];
    const lugaresB: [number, number, number][] = [
      [bx - 4, bz - 1, 0.6],
      [bx + 1, bz + 2, -2.2],
      [bx + 5, bz - 2, 2.8],
      [bx - 1, bz - 3.6, 1.4],
    ];
    lugaresB.forEach(([cx, cz, rot], i) => {
      c.grupo(X(cx), Y + 1.05, Z(cz), rot, () => {
        c.caixa(2.2, 0.45, 2.4, '#2e2d36', 0, 0.25, 0, 0.08, 0.6);
        c.caixa(1.9, 0.55, 2.1, coresB[i], 0, 0.6, 0, 0.1, 0.7);
        c.caixa(0.8, 0.8, 0.3, coresB[i], 0, 1.0, -0.65, 0.06, 0.7);
        c.barra([0, 0.9, -0.85], [0, 5.9, -0.85], 0.04, P.cromo);
        luzes.push(c.cubo(0.1, c.neon('#9ad0ff', 1.2), 0, 5.9, -0.85));
      });
    });
    c.morador(
      'bate-1',
      { ...c.looks.PATINADOR, extras: undefined, peito: '#e8302a' },
      X(bx - 4),
      Y + 1.1,
      Z(bz - 1) + 0.2,
      0.6,
      {
        pernaD: [-1.45, 0, 0.1],
        pernaE: [-1.45, 0, -0.1],
        bracoD: [-1.2, 0, 0],
        bracoE: [-1.2, 0, 0],
      },
    );
    c.morador('bate-2', { ...c.looks.DANCARINA }, X(bx - 1), Y + 1.1, Z(bz - 3.6) + 0.2, 1.4, {
      pernaD: [-1.45, 0, 0.1],
      pernaE: [-1.45, 0, -0.1],
      bracoD: [-1.2, 0, 0],
      bracoE: [0, 0, -2.4],
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const f = c.placa(
        c.estrela(0.18, 0.08),
        0.02,
        c.neon('#ffe14a', 1.2),
        X(bx - 2.6) + Math.cos(a) * 0.7,
        Y + 2.1 + Math.sin(a) * 0.5,
        Z(bz - 2.3),
      );
      f.billboardMode = 7;
    }
    c.pontos.bateBate = [X(bx), Y + 1, Z(bz)];
    // pipoca e algodão-doce nas barracas; o vendedor segura os balões (cubos)
    for (let i = 0; i < 12; i++)
      c.cubo(
        0.12,
        '#fff2c8',
        X(109 + (i % 4) * 0.5),
        Y + 1.25 + Math.floor(i / 4) * 0.22,
        Z(99.3),
        0.1,
      );
    for (let i = 0; i < 5; i++) {
      c.barra(
        [X(127 + i * 0.5), Y + 1.2, Z(99.3)],
        [X(127 + i * 0.5), Y + 2.2, Z(99.3)],
        0.02,
        '#f4f1e6',
      );
      c.cubo(0.26, i % 2 ? '#ffb4d8' : '#a8d8ff', X(127 + i * 0.5), Y + 2.45, Z(99.3), 0.1);
    }
    c.morador('parque-pipoca', { ...c.looks.LANCHE }, X(110), Y + 1, Z(100.6), Math.PI);
    c.morador(
      'parque-algodao',
      { ...c.looks.LANCHE, peito: '#ff9ac8' },
      X(128),
      Y + 1,
      Z(100.6),
      Math.PI,
    );
    for (let i = 0; i < 5; i++) {
      const bx2 = X(140) + (i - 2) * 0.35;
      c.barra(
        [X(140.35), Y + 2.0, Z(104.1)],
        [bx2, Y + 4.3 + (i % 2) * 0.3, Z(104)],
        0.01,
        '#f4f1e6',
      );
      c.cubo(
        0.28,
        [P.vermelho, P.amarelo, P.azul, P.turquesa, P.laranja][i],
        bx2,
        Y + 4.6 + (i % 2) * 0.3,
        Z(104),
        0.7,
      );
    }
    c.morador(
      'parque-baloes',
      { ...c.looks.LANCHE, peito: '#22c2b0' },
      X(140),
      Y + 1,
      Z(104.4),
      Math.PI,
      { bracoE: [0, 0, -2.5] },
    );
    // visitantes do parque
    for (const [k, vx, vz, yaw] of [
      [0, 120, 106, 0.4],
      [1, 140, 108, -0.6],
      [2, 152, 114, 0.6],
      [3, 154, 115.4, 0.6],
      [4, 132, 112, 2.5],
    ] as const)
      c.morador(
        `parque-visita${k}`,
        [c.looks.PATINADOR, c.looks.DANCARINA, c.looks.ROADIE, c.looks.LANCHE, c.looks.GUITARRISTA][
          k
        ],
        X(vx),
        Y + 1,
        Z(vz),
        yaw,
        {
          pernaD: k % 2 ? [-0.35, 0, 0] : [0, 0, 0],
          pernaE: k % 2 ? [0.35, 0, 0] : [0, 0, 0],
          bracoD: k === 4 ? [0, 0, 2.4] : [0, 0, 0],
        },
      );
    cachorro(c, X(121.5), Y + 1, Z(105.5), 0.8);
    c.lhama(X(171), Y + 1, Z(114), -0.6, '#f4e6cf', '#2a6bff');
    c.pontos.fazendinha = [X(172), Y + 1, Z(113)];
    c.estojo(X(134), Y + 1, Z(106.5), 0.3);
  }

  // ================================================================ 4. a Pista de patins e skate (sudeste, perto da pracinha)
  // o chão de concreto e a rampa em U de blocos (degraus de concreto, beirada de grade)
  for (let x = 146; x <= 176; x++)
    for (let z = 4; z <= 42; z++)
      chao(x, z, (x + Math.floor(z / 3)) % 6 === 0 ? Bloco.CALCADA : Bloco.CONCRETO);
  {
    const cx = 161;
    const czr = 22;
    const perfil = [0, 0, 0, 1, 1, 2, 3, 4, 4, 4];
    for (let x = cx - 6; x <= cx + 6; x++)
      for (let dz = -9; dz <= 9; dz++) {
        const h = perfil[Math.abs(dz)];
        for (let y = 1; y <= h; y++) b(x, y, czr + dz, Bloco.CONCRETO);
        if (Math.abs(dz) === 7) b(x, h + 1, czr + dz, dz < 0 ? Bloco.LA_AZUL : Bloco.LA_LARANJA);
        // as laterais da rampa pintadas (azul de um lado, vermelho do outro)
        if ((x === cx - 6 || x === cx + 6) && h > 0)
          for (let y = 1; y <= h; y++) b(x, y, czr + dz, dz < 0 ? Bloco.LA_AZUL : Bloco.LA_LARANJA);
      }
  }
  if (pecas) {
    const cx = 161;
    const czr = 22;
    // grafite de formas na lateral da rampa (sem palavra) e a placa da pista
    c.quadro(
      4,
      3,
      c.textura(128, 96, (g) => grafite(g)),
      X(cx - 6) - 0.03,
      Y + 2.5,
      Z(czr + 7),
      -Math.PI / 2,
    );
    letreiro('PISTA DE PATINS E SKATE', '#2e2d36', '#22c2b0', 8, X(136.5), Y + 9.6, Z(77) + 0.3, 0);
    // a skatista no alto da rampa e o menino da BMX (cenário)
    c.morador(
      'skate-1',
      { ...c.looks.PATINADOR, extras: undefined, peito: '#22c2b0', calca: '#2e2d36' },
      X(cx - 1),
      Y + 5,
      Z(czr + 7.5),
      Math.PI,
      {
        bracoD: [0, 0, 1.4],
        bracoE: [0, 0, -1.4],
        pernaD: [-0.3, 0, 0.2],
        pernaE: [0.3, 0, -0.2],
      },
    );
    c.grupo(X(cx - 1), Y + 4.95, Z(czr + 7.5), Math.PI / 2, () => {
      c.caixa(1.3, 0.08, 0.36, P.vermelho, 0, 0, 0, 0.02, 0.5);
      for (const dx of [-0.45, 0.45])
        for (const dz of [-0.14, 0.14]) c.caixa(0.1, 0.1, 0.08, '#f4f1e6', dx, -0.08, dz, 0.02);
    });
    c.morador(
      'bmx-1',
      { ...c.looks.ROADIE, extras: undefined, peito: '#e8302a' },
      X(cx + 2),
      Y + 2.4,
      Z(czr - 5),
      0,
      {
        bracoD: [-1.1, 0, 0.2],
        bracoE: [-1.1, 0, -0.2],
        pernaD: [-0.8, 0, 0],
        pernaE: [-0.3, 0, 0],
      },
    );
    const bmx = bicicleta(c, X(cx + 2), Y + 1.6, Z(czr - 5.2), Math.PI / 2, '#2f8cff');
    if (bmx) bmx.rotation.x = -0.5;
    c.morador('skate-2', { ...c.looks.DANCARINA }, X(cx + 4), Y + 1, Z(czr + 11), Math.PI, {
      bracoD: [0, 0, 2.6],
    });
    c.morador(
      'skate-3',
      { ...c.looks.PATINADOR, extras: undefined, peito: '#e8302a' },
      X(cx - 3),
      Y + 1.6,
      Z(czr - 3.5),
      0.3,
      {
        bracoD: [0, 0, 1.3],
        bracoE: [0, 0, -1.3],
        tronco: [0.25, 0, 0],
      },
    );
    c.grupo(X(cx - 3), Y + 1.55, Z(czr - 3.5), 0.3 + Math.PI / 2, () => {
      c.caixa(1.3, 0.08, 0.36, P.azul, 0, 0, 0, 0.02, 0.5);
    });
    c.morador('skate-4', { ...c.looks.ROADIE }, X(cx + 7.5), Y + 1, Z(czr + 3), -Math.PI / 2, {
      bracoD: [0, 0, 2.5],
      bracoE: [0, 0, -2.5],
    });
    cachorro(c, X(cx + 8), Y + 1, Z(czr + 6), -2.2);
    c.pontos.rampa = [X(cx), Y + 1, Z(czr)];
  }

  // ================================================================ 5. a pracinha (onde a criança nasce) e as casas do oeste
  for (let x = 104; x <= 124; x++)
    for (let z = 60; z <= 78; z++)
      chao(x, z, (x + z) % 3 === 0 ? Bloco.TIJOLOS_PEDRA : Bloco.CALCADA);
  canteiro(106, 61, 3, 2);
  canteiro(120, 61, 3, 2);

  arvore(124, 68, 1);
  arvore(123, 75, 1);
  casa(6, 58, 16, 12, 4, false);
  casa(6, 34, 16, 12, 0, false);
  casa(6, 10, 16, 12, 1, false);
  if (pecas) {
    // o mural de recados (o canto das missões) e o carrinho de picolé
    c.grupo(X(116), Y + 1, Z(76), Math.PI, () => {
      for (const dx of [-1.6, 1.6]) c.barra([dx, 0, 0], [dx, 2.8, 0], 0.08, '#8a6a4a');
      c.caixa(3.6, 2, 0.2, '#c88a5a', 0, 1.9, 0, 0.03, 0.3);
      c.caixa(3.2, 1.6, 0.06, '#e8d8b0', 0, 1.9, 0.1, 0.01, 0.2);
      for (let i = 0; i < 3; i++) {
        const q = c.caixa(
          0.8,
          0.9,
          0.03,
          ['#ffe14a', '#a8d8ff', '#ffb4d8'][i],
          -1 + i * 1,
          1.95,
          0.14,
          0.01,
          0.2,
        );
        q.rotation.z = (i - 1) * 0.08;
        c.cubo(0.05, P.vermelho, -1 + i * 1, 2.35, 0.16, 0.6);
      }
      c.caixa(4, 0.25, 0.6, '#a04a2a', 0, 3, 0, 0.03, 0.3);
    });
    c.pontos.mural = [X(116), Y + 1, Z(74)];
    letreiro('FLIPERAMA RAIO', '#1d1830', '#3a9cff', 9, X(136.5), Y + 6.5, Z(76.5) + 1.2, Math.PI);
    {
      const t = c.textura(512, 96, (g) => {
        g.fillStyle = '#1d1830';
        g.fillRect(0, 0, 512, 96);
        g.fillStyle = '#ff4fb4';
        g.font = 'bold 50px system-ui, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('FLIPERAMA', 256, 50, 470);
      });
      c.caixa(0.15, 2.1, 9.2, P.grafite, X(127.5) - 0.12, Y + 5, Z(70.5), 0.02);
      c.quadro(9, 1.7, t, X(127.5) - 0.22, Y + 5, Z(70.5), Math.PI / 2, true);
    }
    for (let i = 0; i < 16; i++)
      luzes.push(
        c.cubo(0.1, c.neon(i % 2 ? '#ff4fb4' : '#3a9cff', 1), X(128.5 + i), Y + 3.5, Z(77) + 0.2),
      );
    c.grupo(X(122), Y + 1, Z(63), -0.5, () => {
      c.caixa(1.6, 1.1, 1, '#f4f1e6', 0, 0.85, 0, 0.06, 0.5);
      c.caixa(1.62, 0.25, 1.02, P.azul, 0, 1.1, 0, 0.02, 0.5);
      for (const dx of [-0.6, 0.6])
        c.cil(0.12, 0.3, 0.3, '#2e2d36', dx, 0.3, 0.55, 0.3).rotation.x = Math.PI / 2;
      c.barra([0, 1.4, 0], [0, 3, 0], 0.04, P.cromo);
      c.caixa(2.2, 0.15, 2.2, P.vermelho, 0, 3.05, 0, 0.03, 0.4);
    });
    c.morador(
      'praca-sorvete',
      { ...c.looks.LANCHE, peito: '#2f8cff' },
      X(123.2),
      Y + 1,
      Z(64),
      -0.6,
    );
    // o letreiro de neon da Vila Neon na entrada da pracinha
    c.barra([X(104.2), Y + 1, Z(78.4)], [X(104.2), Y + 6.2, Z(78.4)], 0.1, P.grafite);
    c.barra([X(113.8), Y + 1, Z(78.4)], [X(113.8), Y + 6.2, Z(78.4)], 0.1, P.grafite);
    letreiro('VILA NEON', '#1d1830', '#ff4fb4', 9, X(109), Y + 6.8, Z(78.4) - 0.12, 0);
    // gente na pracinha: o avô no banco, duas crianças com a bola e o cachorro
    c.morador(
      'praca-avo',
      { ...c.looks.ROADIE, extras: undefined, peito: '#8a7a6a', camiseta: '#f4f1e6' },
      X(108.5),
      Y + 1.5,
      Z(64.6),
      Math.PI,
      {
        pernaD: [-1.4, 0, 0.1],
        pernaE: [-1.4, 0, -0.1],
      },
    );
    c.morador(
      'praca-crianca1',
      { ...c.looks.PATINADOR, extras: undefined, peito: '#ffd23d' },
      X(113.5),
      Y + 1,
      Z(68.5),
      0.6,
      { bracoD: [0, 0, 2.6], bracoE: [0, 0, -2.6] },
    );
    c.morador('praca-crianca2', { ...c.looks.DANCARINA }, X(116.5), Y + 1, Z(70.2), -2.4, {
      bracoD: [-1.4, 0, 0],
      pernaE: [-0.5, 0, 0],
    });
    c.cubo(0.28, P.vermelho, X(115), Y + 1.3, Z(69.6), 0.5);
    cachorro(c, X(110), Y + 1, Z(67), 2.2);
    c.pontos.nascer = [X(112), Y + 1, Z(72)];
    // a torre de som no meio do campo do festival (a mesa de som da época)
    c.grupo(X(61), Y + 1, Z(68), Math.PI, () => {
      c.torre(0, 0, 0, 5, 3.6);
      c.caixa(4, 0.2, 4, '#2e2d36', 0, 2.4, 0, 0.02, 0.4);
      c.caixa(4.4, 0.2, 4.4, '#2e2d36', 0, 5.1, 0, 0.02, 0.4);
      c.caixa(3, 0.9, 1.2, '#3d3c48', 0, 3, 0.8, 0.03, 0.5);
      for (let i = 0; i < 10; i++)
        c.cubo(0.06, c.neon(i % 3 ? '#3a9cff' : '#ff3a2e', 1), -1.2 + i * 0.27, 3.5, 0.3);
    });
    c.morador('festival-tecnico', { ...c.looks.ROADIE }, X(61), Y + 3.5, Z(68.6), 0, {
      bracoD: [-1.2, 0, 0],
      bracoE: [-1.2, 0, 0],
    });
    // a cerca do festival (alambrado de grade) com o portão aberto na avenida
    for (let x = 31; x < 92; x += 3) {
      if (x > 47 && x < 74) continue;
      c.barra([X(x), Y + 1, Z(78.5)], [X(x), Y + 3, Z(78.5)], 0.05, P.cromo);
      c.caixa(3, 1.8, 0.04, c.cor('#c8ccd6', 0.6, 0.35), X(x + 1.5), Y + 2, Z(78.5), 0.01);
    }
  }

  // ================================================================ mais vizinhança (rodada 3: nada de gramado vazio)
  casa(106, 44, 14, 10, 2, false);
  casa(106, 24, 14, 10, 3, false);
  casa(106, 4, 14, 10, 0, false);
  casa(76, 122, 14, 12, 5, true);
  // a rua do lado das casas do sudeste
  for (let z = 0; z <= 58; z++) for (let x = 122; x <= 124; x++) chao(x, z, Bloco.ASFALTO);
  // o campinho de futebol de terra com as traves (ao lado do rinque)
  for (let x = 150; x <= 175; x++)
    for (let z = 46; z <= 62; z++) {
      const linha = x === 150 || x === 175 || z === 46 || z === 62 || x === 162;
      chao(x, z, linha ? Bloco.LA_BRANCA : Bloco.TERRA);
    }
  for (const xg of [151, 174]) {
    for (let y = 1; y <= 2; y++) {
      b(xg, y, 52, Bloco.GRADE_FERRO);
      b(xg, y, 56, Bloco.GRADE_FERRO);
    }
    for (let z = 52; z <= 56; z++) b(xg, 3, z, Bloco.GRADE_FERRO);
  }
  // o parquinho da pracinha: escorregador, gangorra e balanço (de blocos)
  for (let y = 1; y <= 3; y++) b(119, y, 69, Bloco.ESCADA);
  b(119, 4, 70, Bloco.LAJE_GRADE);
  for (let i = 0; i < 3; i++) b(119, 3 - i, 71 + i, Bloco.LAJE);
  b(115, 1, 67, Bloco.CERCA);
  for (let y = 1; y <= 3; y++) {
    b(105, y, 61, Bloco.GRADE_FERRO);
    b(109, y, 61, Bloco.GRADE_FERRO);
  }
  for (let x = 105; x <= 109; x++) b(x, 4, 61, Bloco.GRADE_FERRO);
  // o fundo do palco: camarins (tendas de blocos), caixas de equipamento e o caminhão do som
  for (const [tx2, tz2] of [
    [46, 14],
    [70, 14],
  ] as const)
    for (let x = tx2; x <= tx2 + 5; x++)
      for (let z = tz2; z <= tz2 + 4; z++) {
        const borda = x === tx2 || x === tx2 + 5 || z === tz2 || z === tz2 + 4;
        if (borda && !(z === tz2 + 4 && (x === tx2 + 2 || x === tx2 + 3)))
          for (let y = 1; y <= 2; y++) b(x, y, z, Bloco.LA_BRANCA);
        b(x, 3, z, (x + z) % 2 ? Bloco.TOLDO_VERMELHO : Bloco.TOLDO_VERMELHO);
      }
  for (let i = 0; i < 6; i++) b(56 + i * 2, 1, 20, Bloco.LA_PRETA);
  for (let i = 0; i < 3; i++) b(57 + i * 4, 2, 20, Bloco.LA_PRETA);
  // barracas de comida dentro do festival (de blocos, com toldo)
  for (const [fx, fz] of [
    [33, 46],
    [33, 56],
    [86, 46],
  ] as const)
    for (let x = fx; x <= fx + 3; x++) {
      b(x, 1, fz, Bloco.TABUAS);
      for (let y = 1; y <= 3; y++) b(x, y, fz + 2, Bloco.TABUAS_PINHO);
      for (let dz = 0; dz <= 2; dz++) b(x, 4, fz + dz, Bloco.TOLDO_VERMELHO);
    }
  if (pecas) {
    // carros parados nas ruas de trás e na rua da pracinha, e um ponto de ônibus na rua do parque
    carrinho(c, X(97), Y + 1, Z(60), 0, P.turquesa);
    carrinho(c, X(97), Y + 1, Z(108), Math.PI, P.laranja);
    carrinho(c, X(123), Y + 1, Z(30), 0, P.azul);
    carrinho(c, X(30), Y + 1, Z(117), Math.PI / 2, P.vermelho);
    c.van(X(56), Y + 1, Z(6), Math.PI / 2, '#3d3c48');
    // gente no campinho, na rua de trás e no fundo do palco
    for (const [k, gx, gz, yaw] of [
      [0, 156, 54, 1.2],
      [1, 160, 56, -1.8],
      [2, 168, 52, 2.6],
      [3, 112, 36, 0],
      [4, 58, 18, 0.4],
    ] as const)
      c.morador(
        `vizinho${k}`,
        [c.looks.PATINADOR, c.looks.ROADIE, c.looks.DANCARINA, c.looks.LANCHE, c.looks.ROADIE][k],
        X(gx),
        Y + 1,
        Z(gz),
        yaw,
        {
          pernaD: k < 3 ? [-0.6, 0, 0] : [0, 0, 0],
          pernaE: k < 3 ? [0.5, 0, 0] : [0, 0, 0],
          bracoD: [0.4, 0, 0.3],
          bracoE: [-0.4, 0, -0.3],
        },
      );
    c.cubo(0.25, '#f4f1e6', X(158), Y + 1.25, Z(55), 0.4);
    cachorro(c, X(115), Y + 1, Z(38), 0.4);
    // crianças no parquinho
    c.morador(
      'parquinho-1',
      { ...c.looks.PATINADOR, extras: undefined, peito: '#22c2b0' },
      X(119) + 0.5,
      Y + 4.1,
      Z(70) + 0.5,
      0,
      {
        bracoD: [0, 0, 2.6],
        bracoE: [0, 0, -2.6],
      },
    );
    c.morador('parquinho-2', { ...c.looks.DANCARINA }, X(107) + 0.5, Y + 1.6, Z(61) + 0.5, 0, {
      pernaD: [-1.3, 0, 0.1],
      pernaE: [-1.3, 0, -0.1],
      bracoD: [-2.6, 0, 0.2],
      bracoE: [-2.6, 0, -0.2],
    });
    for (const dx of [-0.3, 0.3])
      c.barra(
        [X(107) + 0.5 + dx, Y + 4, Z(61) + 0.5],
        [X(107) + 0.5 + dx, Y + 1.6, Z(61) + 0.5],
        0.02,
        P.cromo,
      );
    c.caixa(1, 0.1, 0.6, '#c88a3a', X(107) + 0.5, Y + 1.55, Z(61) + 0.5, 0.02, 0.3);
    // a gangorra (prancha de madeira em cima da cerca)
    for (const [bx3, bz3, r] of [
      [108.5, 64.5, 0],
      [104.6, 71.5, Math.PI / 2],
    ] as const)
      c.grupo(X(bx3), Y + 1, Z(bz3), r, () => {
        c.caixa(2.4, 0.2, 0.8, '#c88a3a', 0, 0.6, 0, 0.03, 0.3);
        c.caixa(2.4, 0.7, 0.2, '#c88a3a', 0, 1.05, -0.32, 0.03, 0.3);
        for (const dx of [-1, 1]) c.caixa(0.2, 0.6, 0.7, '#8a6a4a', dx, 0.3, 0, 0.03, 0.3);
      });
    const g2 = c.caixa(2.6, 0.3, 0.6, P.amarelo, X(115) + 0.5, Y + 2.25, Z(67) + 0.5, 0.03, 0.4);
    g2.rotation.z = 0.2;
  }

  // ================================================================ a moldura: árvores do jogo em volta e nos lotes
  for (let x = 2; x < 182; x += 5) {
    arvore(x, -3, 2);
    arvore(x + 2, 153, 2);
  }
  for (let z = 2; z < 152; z += 5) {
    arvore(-3, z, 2);
    arvore(183, z, 2);
  }
  for (const [tx, tz] of [
    [112, 112],
    [140, 116],
    [150, 140],
    [178, 132],
    [108, 146],
    [34, 72],
    [88, 72],
    [34, 40],
    [88, 40],
    [126, 46],
    [176, 50],
    [10, 112],
    [84, 110],
    [62, 140],
    [74, 140],
    [82, 128],
    [26, 30],
    [26, 56],
    [130, 6],
    [178, 66],
  ] as const)
    arvore(tx, tz, 2);

  (c as unknown as { luzesRua?: Mesh[] }).luzesRua = luzes;
}

// ================================================================ peças soltas (desenhos e objetos)
function cachorro(c: CtxBairro, x: number, y: number, z: number, rot: number) {
  c.grupo(x, y, z, rot, () => {
    c.caixa(0.5, 0.45, 0.9, '#c8945a', 0, 0.55, 0, 0.18, 0.3);
    c.caixa(0.42, 0.42, 0.42, '#c8945a', 0, 0.95, 0.52, 0.16, 0.3);
    c.caixa(0.22, 0.18, 0.22, '#e8c8a0', 0, 0.86, 0.78, 0.07, 0.3);
    c.cubo(0.06, '#231a28', 0, 0.92, 0.9, 0.6);
    for (const dx of [-0.17, 0.17]) {
      c.cubo(0.05, '#231a28', dx * 0.8, 1.05, 0.73, 0.8);
      c.caixa(0.1, 0.24, 0.14, '#8a5a32', dx * 1.3, 1.15, 0.45, 0.04, 0.3).rotation.z = dx * 1.5;
    }
    c.caixa(0.46, 0.1, 0.46, '#e8302a', 0, 0.78, 0.5, 0.04, 0.4);
    for (const [dx, dz] of [
      [-0.16, 0.3],
      [0.16, 0.3],
      [-0.16, -0.3],
      [0.16, -0.3],
    ])
      c.caixa(0.13, 0.36, 0.13, '#c8945a', dx, 0.18, dz, 0.05, 0.3);
    const rabo = c.caixa(0.08, 0.32, 0.08, '#c8945a', 0, 0.85, -0.5, 0.03, 0.3);
    rabo.rotation.x = -0.6;
  });
}
function bicicleta(
  c: CtxBairro,
  x: number,
  y: number,
  z: number,
  rot: number,
  cor: string,
): TransformNode | null {
  return c.grupo(x, y, z, rot, () => {
    for (const dx of [-0.55, 0.55]) {
      const r = c.cil(0.06, 0.36, 0.36, '#2e2d36', dx, 0.38, 0, 0.3);
      r.rotation.x = Math.PI / 2;
      const m = c.cil(0.07, 0.1, 0.1, P.cromo, dx, 0.38, 0, 0.8);
      m.rotation.x = Math.PI / 2;
    }
    c.barra([-0.55, 0.38, 0], [0, 0.75, 0], 0.04, cor);
    c.barra([0, 0.75, 0], [0.5, 0.85, 0], 0.04, cor);
    c.barra([0.5, 0.85, 0], [0.55, 0.38, 0], 0.04, cor);
    c.barra([-0.55, 0.38, 0], [-0.1, 0.4, 0], 0.04, cor);
    c.barra([-0.1, 0.4, 0], [0, 0.75, 0], 0.04, cor);
    c.caixa(0.32, 0.07, 0.16, '#2e2d36', -0.05, 0.85, 0, 0.03);
    c.barra([0.5, 0.85, 0], [0.45, 1.05, 0], 0.03, P.cromo);
    c.barra([0.45, 1.05, -0.28], [0.45, 1.05, 0.28], 0.03, P.cromo);
  });
}
function carrinho(c: CtxBairro, x: number, y: number, z: number, rot: number, cor: string) {
  // carro redondinho de brinquedo (forma genérica: bolha com para-lamas redondos, sem marca)
  c.grupo(x, y, z, rot, () => {
    c.caixa(2.2, 0.9, 4, cor, 0, 0.75, 0, 0.42, 0.8);
    c.caixa(1.9, 0.8, 2.3, cor, 0, 1.55, -0.2, 0.18, 0.8);
    c.caixa(1.94, 0.5, 2.0, '#2a4a7a', 0, 1.55, -0.2, 0.06, 0.9);
    for (const dx of [-1.02, 1.02])
      for (const dz of [-1.25, 1.25]) {
        const r = c.cil(0.4, 0.42, 0.42, '#2e2d36', dx, 0.42, dz, 0.3);
        r.rotation.z = Math.PI / 2;
        const p = c.cil(0.42, 0.18, 0.18, P.cromo, dx * 1.01, 0.42, dz, 0.9);
        p.rotation.z = Math.PI / 2;
      }
    for (const dx of [-0.65, 0.65]) c.cubo(0.16, c.neon('#fff2c8', 0.6), dx, 0.85, 2.0);
    c.caixa(2.3, 0.2, 0.25, P.cromo, 0, 0.45, 2.05, 0.08, 0.9);
    c.caixa(2.3, 0.2, 0.25, P.cromo, 0, 0.45, -2.05, 0.08, 0.9);
  });
}
function carrinhoPipoca(c: CtxBairro, x: number, y: number, z: number, rot: number) {
  c.grupo(x, y, z, rot, () => {
    c.caixa(1.8, 1, 1.1, '#e8302a', 0, 0.8, 0, 0.08, 0.6);
    for (let i = 0; i < 4; i++)
      c.caixa(0.2, 1.02, 1.12, '#f4f1e6', -0.6 + i * 0.4, 0.8, 0, 0.02, 0.5);
    const vidro = c.caixa(1.6, 1.1, 1, c.cor('#e8f4ff', 0.9, 0.35), 0, 1.85, 0, 0.05);
    void vidro;
    for (let i = 0; i < 14; i++)
      c.cubo(
        0.13,
        '#fff2c8',
        -0.5 + (i % 5) * 0.25,
        1.45 + Math.floor(i / 5) * 0.18,
        -0.2 + (i % 3) * 0.2,
        0.1,
      );
    c.caixa(1.9, 0.2, 1.2, P.amarelo, 0, 2.5, 0, 0.06, 0.5);
    for (const dx of [-0.8, 0.8]) {
      const r = c.cil(0.12, 0.35, 0.35, '#2e2d36', dx, 0.3, 0.6, 0.3);
      r.rotation.x = Math.PI / 2;
    }
  });
}
function cavalinho(c: CtxBairro, x: number, y: number, z: number, rot: number, cor: string) {
  c.grupo(x, y, z, rot, () => {
    c.caixa(0.5, 0.55, 1.3, cor, 0, 0, 0, 0.2, 0.6);
    c.caixa(0.4, 0.8, 0.4, cor, 0, 0.45, 0.6, 0.15, 0.6);
    c.caixa(0.4, 0.35, 0.6, cor, 0, 0.75, 0.85, 0.15, 0.6);
    c.caixa(0.12, 0.6, 0.3, P.vermelho, 0, 0.55, 0.42, 0.05, 0.6);
    c.caixa(0.52, 0.08, 0.6, P.amarelo, 0, 0.3, -0.05, 0.03, 0.7);
    for (const [dx, dz] of [
      [-0.18, 0.45],
      [0.18, 0.45],
      [-0.18, -0.45],
      [0.18, -0.45],
    ])
      c.caixa(0.12, 0.6, 0.12, cor, dx, -0.5, dz, 0.05, 0.6);
  });
}
function pipa(c: CtxBairro, x: number, y: number, z: number) {
  c.grupo(x, y, z, 0.3, () => {
    const p = c.placa(
      [
        [0, 0.6],
        [0.42, 0],
        [0, -0.7],
        [-0.42, 0],
      ],
      0.02,
      c.cor('#ffd23d', 0.3),
      0,
      -0.3,
      0,
    );
    p.rotation.z = 0.5;
    c.placa(
      [
        [0, 0.6],
        [0.42, 0],
        [0, 0],
      ],
      0.025,
      c.cor('#e8302a', 0.3),
      0,
      -0.3,
      0.01,
    ).rotation.z = 0.5;
    // a rabiola de laços
    for (let i = 0; i < 7; i++)
      c.caixa(
        0.18,
        0.06,
        0.04,
        i % 2 ? '#2f8cff' : '#f4f1e6',
        -0.3 - i * 0.12,
        -1.1 - i * 0.22,
        0,
        0.02,
      ).rotation.z = 0.4;
  });
}

// ---------------------------------------------------------------- desenhos (texturas pintadas aqui)
function cartaz(g: CanvasRenderingContext2D, k: number) {
  const fundos = ['#1d2a5a', '#e8302a', '#22c2b0'];
  g.fillStyle = fundos[k % 3];
  g.fillRect(0, 0, 96, 128);
  g.fillStyle = '#ffe14a';
  if (k === 0) {
    // um foguete de filme de aventura (inventado)
    g.beginPath();
    g.moveTo(48, 14);
    g.lineTo(62, 50);
    g.lineTo(62, 90);
    g.lineTo(34, 90);
    g.lineTo(34, 50);
    g.closePath();
    g.fill();
    g.fillStyle = '#e8302a';
    g.fillRect(30, 84, 36, 12);
    g.fillStyle = '#f4f1e6';
    for (let i = 0; i < 20; i++) g.fillRect((i * 37) % 90, (i * 53) % 120, 2, 2);
  } else if (k === 1) {
    // um dinossauro de desenho (inventado)
    g.fillStyle = '#22c2b0';
    g.fillRect(18, 60, 50, 30);
    g.fillRect(56, 34, 16, 30);
    g.fillRect(60, 28, 22, 14);
    g.fillStyle = '#1d2a5a';
    g.fillRect(74, 32, 4, 4);
  } else {
    // o raio do festival e a guitarra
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
  }
  g.fillStyle = '#f4f1e6';
  g.fillRect(8, 104, 80, 6);
  g.fillRect(8, 114, 56, 4);
}
function revista(g: CanvasRenderingContext2D, i: number) {
  const fundos = ['#e8302a', '#2f8cff', '#ffd23d', '#22c2b0', '#ff8a2a', '#f4f1e6'];
  g.fillStyle = fundos[i % fundos.length];
  g.fillRect(0, 0, 48, 64);
  g.fillStyle = i % 2 ? '#1d2a5a' : '#f4f1e6';
  g.fillRect(4, 4, 40, 10);
  g.fillStyle = fundos[(i + 2) % fundos.length];
  g.beginPath();
  g.arc(24, 38, 12 + (i % 3) * 2, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#1d2a5a';
  g.fillRect(6, 54, 30, 3);
}
function capaDisco(g: CanvasRenderingContext2D, i: number) {
  const fundos = ['#2e2d36', '#e8302a', '#2f8cff'];
  g.fillStyle = fundos[i];
  g.fillRect(0, 0, 48, 48);
  g.fillStyle = '#ffe14a';
  g.beginPath();
  g.arc(24, 24, 10 + i * 3, 0, Math.PI * 2);
  g.fill();
}
function cardapio(g: CanvasRenderingContext2D) {
  g.fillStyle = '#2e2d36';
  g.fillRect(0, 0, 192, 80);
  const itens = ['#f2d27a', '#ff9ac8', '#a8d8ff'];
  for (let i = 0; i < 3; i++) {
    g.fillStyle = itens[i];
    g.fillRect(16 + i * 60, 16, 26, 40);
    g.fillStyle = '#f4f1e6';
    g.fillRect(16 + i * 60, 62, 26, 6);
  }
}
function desenhoAnimado(g: CanvasRenderingContext2D) {
  g.fillStyle = '#7ac8ff';
  g.fillRect(0, 0, 128, 96);
  g.fillStyle = '#5ab84a';
  g.fillRect(0, 70, 128, 26);
  g.fillStyle = '#ffd23d';
  g.beginPath();
  g.arc(104, 20, 10, 0, Math.PI * 2);
  g.fill();
  // um bichinho redondo de desenho (inventado) pulando
  g.fillStyle = '#ff8a2a';
  g.beginPath();
  g.arc(56, 52, 16, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ffffff';
  g.fillRect(50, 46, 5, 5);
  g.fillRect(60, 46, 5, 5);
  g.fillStyle = 'rgba(255,255,255,0.08)';
  for (let y = 0; y < 96; y += 3) g.fillRect(0, y, 128, 1);
}
function grafite(g: CanvasRenderingContext2D) {
  g.fillStyle = '#8a94a8';
  g.fillRect(0, 0, 128, 96);
  g.fillStyle = '#22c2b0';
  g.beginPath();
  g.ellipse(40, 48, 34, 22, -0.3, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ffd23d';
  g.beginPath();
  for (const [x, y] of [
    [80, 10],
    [100, 10],
    [86, 44],
    [102, 44],
    [70, 90],
    [80, 54],
    [64, 54],
  ])
    g.lineTo(x, y);
  g.closePath();
  g.fill();
  g.strokeStyle = '#e8302a';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(10, 80);
  g.quadraticCurveTo(40, 60, 60, 84);
  g.stroke();
}
