/**
 * O desenho das missões n6 a n8 da Noite das Fantasias (spec 027, parte 2, T30). A regra e a rede
 * são do núcleo (T29); aqui só o que a criança vê, ligado pelos eventos:
 * - **n6, o caldeirão:** a fruta que cai faz o "blub" (as bolhas sobem e estouram, roxas e
 *   douradas, na paleta fixa); o copo de poção que sai faz as estrelinhas douradas (o copo vai
 *   para a mão como item de verdade, `pocao_uva`);
 * - **n8, os instrumentos:** a cópia de cada um no lugar dele (o pandeiro no banquinho da sala da
 *   Vovó, o chocalho no balcão da Loja, o xilofone no chão do Castelinho), balançando de leve, até
 *   esta criança pegar; na mão, é o modelo do item (`itensBrinquedo.ts`);
 * - **a festa no palco (n7, o desfile; n8, o show):** o confete na paleta caindo em cima do
 *   palco enquanto dura; no show, o bumbo do Bento, que pulsa no compasso.
 *
 * Nada pisca rápido, nada brilha de borrar: o confete e as bolhas são plástico de brinquedo, fora
 * do mapa do brilho.
 */
import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import '@babylonjs/core/Meshes/thinInstanceMesh';
import { caixaArredondada, cilindro, criarPlasticos, dadosPlaca, esfera } from '../formas';
import { modeloNaMao } from '../itensBrinquedo';
import type { PlanoBaile } from '../../world/noiteFantasias';
import { Bloco } from '../../world/blocks';
import { DURA_FESTA, type TipoFesta } from '../../jogo/baile';
import type { CamadaPose } from '../../personagem/poses';
import { aplicarJuntas } from '../../personagem/gestos';

/** O compasso do show (s por batida; a batida alterna as mãos). */
export const BATIDA = 0.6;
/** Quanto o bumbo é maior que o natural (de longe, no palco, ele precisa ser lido). */
const ESCALA_BUMBO = 1.3;
/** O confete mais perto da lente que isto (blocos) some: colado nela, era um borrão. */
const PERTO_DA_LENTE = 2.2;

/** O item de mão de cada instrumento (os mesmos nomes do núcleo). */
const ITEM_DO_INSTRUMENTO: Record<string, string> = { pandeiro: 'pandeiro', chocalho: 'chocalho_abobora', xilofone: 'xilofone' };
/** A cópia de cada instrumento no lugar dele: maior que na mão (de longe, a criança de 3 anos acha). */
const ESCALA_COPIA = 2.2;
/** As cores do confete e das bolhas (a paleta fixa, sempre alternada; nunca o arco-íris). */
const PALETA = ['#7a4cae', '#e8b23a', '#f08a2c', '#6b7a2e'];
const BOLHAS = 10;
const CONFETE = 48;
/** O "blub": quanto as bolhas sobem e duram (s). */
const DURA_BLUB = 1.4;

export interface OpcoesFestaNaTela {
  temMalha(cx: number, cz: number): boolean;
  /** A malha fica fora do mapa do brilho. */
  semBrilho?(m: Mesh): void;
  /** O bloco do mundo da tela (a copa da macieira, para as maçãs). */
  bloco?(x: number, y: number, z: number): number;
}

export interface FestaNaTela {
  quadro(t: number): void;
  /** n8: o instrumento `i` já está com esta criança (a cópia some só na tela dela). */
  instrumentoPego(i: number, pego: boolean): void;
  /** n6: o "blub" no caldeirão (a fruta caiu); `fim`: o copo de poção saiu (as estrelinhas). */
  caldeirao(fim?: boolean): void;
  /** A festa do palco (o desfile ou o show) desde `desde` (relógio desta tela, s). */
  festa(tipo: TipoFesta, desde: number): void;
  /**
   * O Bento tocando o bumbo no show: a camada do animador dele (os dois braços à frente, subindo e
   * descendo no compasso, um de cada vez), enquanto a festa dura. Devolve null no fim (a camada sai).
   */
  camadaDoBumbo(): CamadaPose;
  /** Testes: o que está à vista. */
  estado(): { instrumentos: boolean[]; bolhas: number; confete: number; bumbo: boolean };
  descartar(): void;
}

export function criarFestaNaTela(scene: Scene, plano: PlanoBaile, op: OpcoesFestaNaTela): FestaNaTela {
  const mats = criarPlasticos(scene, 'festa-tela');
  let relogio = 0;
  const preparar = (m: Mesh) => {
    m.isPickable = false;
    op.semBrilho?.(m);
    return m;
  };

  // ------------------------------------------------------------------ os instrumentos
  const instrumentos = (plano.dentro.instrumentos ?? []).map((p, i) => {
    const raiz = new TransformNode(`festa-instrumento-${i}`, scene);
    const item = ITEM_DO_INSTRUMENTO[p.qual] ?? p.qual;
    const modelo = modeloNaMao(scene, mats, null, item, `festa-instrumento-${i}`);
    if (modelo) {
      modelo.no.parent = raiz;
      // (o xilofone, deitado no chão, maior: pequeno, sumia no assoalho)
      // (3ª rodada do portão: o pandeiro e o chocalho também maiores, para ler como instrumento de
      // longe e o pandeiro aparecer por cima da criança na frente do banquinho)
      const k = ESCALA_COPIA * (p.qual === 'xilofone' ? 1.5 : p.qual === 'pandeiro' ? 1.4 : 1.25);
      modelo.no.scaling.set(k, k, k);
      for (const m of modelo.malhas) preparar(m);
    }
    // o pandeiro fica num banquinho de madeira com a almofadinha roxa (perto da porta da sala)
    const extras: Mesh[] = [];
    if (p.qual === 'pandeiro') {
      const assento = preparar(caixaArredondada(`festa-banquinho-${i}`, scene, 0.5, 0.08, 0.5, 0.03, mats.cor('#a0703f'), 3));
      assento.position.set(0, -0.06, 0);
      assento.parent = raiz;
      const almofada = preparar(caixaArredondada(`festa-banquinho-almofada-${i}`, scene, 0.42, 0.06, 0.42, 0.03, mats.cor('#7a4cae'), 3));
      almofada.position.set(0, 0.01, 0);
      almofada.parent = raiz;
      extras.push(assento, almofada);
      for (const [x, z] of [
        [-0.18, -0.18],
        [0.18, -0.18],
        [-0.18, 0.18],
        [0.18, 0.18],
      ]) {
        const pe = preparar(caixaArredondada(`festa-banquinho-pe-${i}`, scene, 0.06, 0.4, 0.06, 0.02, mats.cor('#7a5232'), 2));
        pe.position.set(x, -0.3, z);
        pe.parent = raiz;
        extras.push(pe);
      }
    }
    raiz.position.set(p.x, p.y, p.z);
    raiz.rotation.y = ((p.dir & 3) * Math.PI) / 2;
    raiz.setEnabled(false);
    return { p, raiz, modelo, pego: false };
  });

  // ------------------------------------------------------------------ as maçãs da macieira
  // (3ª rodada do portão da parte 2: a macieira do quintal da Vovó era só a copa verde de blocos,
  // sem nenhuma maçã. As maçãs vermelhas de cabinho e folhinha, coladas nos quatro lados da copa
  // larga e penduradas debaixo dela. A copa é procurada nos blocos do mundo da tela, na coluna ao
  // lado do tronco, quando o chão dela já está desenhado: a altura do tronco é sorteada e o pé da
  // árvore segue o terreno)
  const [mx, , mz] = plano.dentro.macieira;
  const corMaca = mats.cor('#e0352b', 0.14);
  const corCabinho = mats.cor('#6a4a2a');
  const corFolha = mats.cor('#5cbf63', 0.1);
  let macas: TransformNode | null = null;
  let procurouMacas = -1e9;
  function montarMacas(baixo: number): TransformNode {
    const raiz = new TransformNode('festa-macas', scene);
    const lugares: [number, number, number][] = [];
    // (4ª rodada do portão: só encostadas numa folha de verdade da copa, de fora, com ar onde a
    // maçã fica. A copa entra na parede da Vovó de um lado, e lá a maçã ficava solta dentro da
    // casa; as penduradas debaixo da copa, sem galho, saíram)
    const ehBloco = (x: number, y: number, z: number, b: number) =>
      !op.bloco || op.bloco(Math.floor(x), Math.floor(y), Math.floor(z)) === b;
    for (const [nx, nz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const)
      for (const [lado, alto] of [
        [-0.9, 0.55],
        [0.7, 1.35],
      ] as const) {
        const x = nx !== 0 ? nx * 2.6 : lado;
        const z = nz !== 0 ? nz * 2.6 : lado;
        const y = baixo + alto;
        const folhaAtras = ehBloco(mx + x - nx * 0.4, y, mz + z - nz * 0.4, Bloco.FOLHAGEM);
        const arNaFrente = ehBloco(mx + x + nx * 0.1, y, mz + z + nz * 0.1, Bloco.AR);
        if (folhaAtras && arNaFrente) lugares.push([x, y, z]);
      }
    lugares.forEach(([x, y, z], i) => {
      const m = preparar(esfera(`festa-maca-${i}`, scene, 0.2, corMaca, [1, 0.9, 1], 10));
      m.position.set(mx + x, y, mz + z);
      m.parent = raiz;
      const c = preparar(cilindro(`festa-maca-cabinho-${i}`, scene, 0.12, 0.022, 0.026, corCabinho));
      c.position.set(mx + x, y + 0.2, mz + z);
      c.parent = raiz;
      const f = preparar(esfera(`festa-maca-folha-${i}`, scene, 0.07, corFolha, [1.6, 0.3, 0.8], 6));
      f.position.set(mx + x + 0.08, y + 0.22, mz + z);
      f.parent = raiz;
    });
    return raiz;
  }
  /** O pé da copa larga (o y de baixo do primeiro bloco de folha na coluna ao lado do tronco). */
  function baixoDaCopa(): number | null {
    if (!op.bloco) return null;
    // (células inteiras: o bloco do mundo lê pelo índice da célula; nas quatro colunas ao lado do
    // tronco, a mais baixa, porque a parede da Vovó encosta num dos lados)
    let melhor: number | null = null;
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const x = Math.floor(mx) + dx;
      const z = Math.floor(mz) + dz;
      // (de baixo para cima: o chão, o ar do lado do tronco e, em cima, a primeira folha)
      let noAr = false;
      for (let y = Math.floor(plano.dentro.macieira[1]) - 4; y < plano.dentro.macieira[1] + 24; y++) {
        const b = op.bloco(x, y, z);
        if (b === Bloco.FOLHAGEM && noAr) {
          if (melhor === null || y < melhor) melhor = y;
          break;
        }
        if (b === Bloco.AR) noAr = true;
      }
    }
    return melhor;
  }

  // ------------------------------------------------------------------ as bolhas do caldeirão
  const [cxx, cyy, czz] = plano.dentro.caldeirao;
  const bolhas = Array.from({ length: BOLHAS }, (_, i) => {
    const m = preparar(esfera(`festa-bolha-${i}`, scene, 0.09, mats.cor(PALETA[i % 2], 0.45), [1, 1, 1], 8));
    m.setEnabled(false);
    return { m, desde: -1e9, dx: 0, dz: 0, atraso: 0 };
  });
  // (portão da parte 2: com a poção pronta, o caldo do caldeirão vira roxo de uva, com três
  // bolinhas lilás boiando devagar: antes e depois, o caldeirão era igual)
  const pocao = new TransformNode('festa-pocao', scene);
  // (3ª rodada do portão: no meio da boca do caldeirão, que fica 0,4 atrás do ponto do toque
  // (`dentro.caldeirao`, na frente da lareira); colado no tampo escuro da boca e menor que ela, com
  // a beira escura em volta. No ponto do toque, ele furava a parede da frente, uma tampa torta)
  pocao.position.set(cxx, cyy + 1.402, czz - 0.4);
  const caldo = preparar(cilindro('festa-pocao-caldo', scene, 0.02, 0.36, 0.36, mats.cor('#8a52cc', 0.45)));
  caldo.parent = pocao;
  const boiando = [0, 1, 2].map((i) => {
    const m = preparar(esfera(`festa-pocao-bolinha-${i}`, scene, 0.055, mats.cor('#c9a6ee', 0.3), [1, 0.8, 1], 8));
    m.parent = pocao;
    return m;
  });
  pocao.setEnabled(false);
  let pocaoPronta = false;
  const estrelas = Array.from({ length: 8 }, (_, i) => {
    const m = preparar(esfera(`festa-estrelinha-${i}`, scene, 0.06, mats.cor('#e8b23a', 0.6), [1, 1, 0.4], 6));
    m.setEnabled(false);
    return { m, desde: -1e9, a: (i / 8) * Math.PI * 2 };
  });

  // ------------------------------------------------------------------ a festa no palco
  const palco = plano.pontos.palco;
  // (desempenho, T31: uma malha por cor da paleta, com os papeizinhos em instâncias finas; um por
  // malha eram 48 chamadas de desenho a mais no show)
  const porCor = Math.ceil(CONFETE / PALETA.length);
  const malhasConfete = PALETA.map((cor, k) => {
    // (do tamanho de ver de longe: pequeno, virava pontinho)
    const m = preparar(caixaArredondada(`festa-confete-${k}`, scene, 0.24, 0.03, 0.16, 0.01, mats.cor(cor), 1));
    const buf = new Float32Array(porCor * 16);
    m.thinInstanceSetBuffer('matrix', buf, 16, false);
    // (as instâncias andam por cima do palco todo: a caixa da malha não diz onde elas estão)
    m.alwaysSelectAsActiveMesh = true;
    m.setEnabled(false);
    return { m, buf };
  });
  const confete = Array.from({ length: CONFETE }, (_, i) => {
    // (cada pedacinho com o seu lugar e a sua fase, sorteados de um jeito fixo)
    const h = (k: number) => {
      const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
      return s - Math.floor(s);
    };
    return {
      cor: i % PALETA.length,
      slot: Math.floor(i / PALETA.length),
      ver: false,
      x: palco.x0 + h(1) * (palco.x1 - palco.x0 + 1),
      z: palco.z0 + h(2) * (palco.z1 - palco.z0 + 1),
      fase: h(3),
      giro: h(4) * 6,
    };
  });
  const posConfete = new Vector3();
  const escalaConfete = new Vector3();
  const giroConfete = new Quaternion();
  const matrizConfete = new Matrix();
  let festaAgora: { tipo: TipoFesta; desde: number } | null = null;
  // o bumbo do Bento (no show): de pé na frente dele, roxo com a pele creme e os aros dourados
  const bento = plano.pontos.postos.bento;
  const bumbo = new TransformNode('festa-bumbo', scene);
  {
    const corpo = preparar(cilindro('festa-bumbo-corpo', scene, 0.42, 0.42, 0.42, mats.cor('#7a4cae')));
    corpo.rotation.x = Math.PI / 2;
    corpo.parent = bumbo;
    for (const s of [-1, 1]) {
      const pele = preparar(cilindro(`festa-bumbo-pele${s}`, scene, 0.02, 0.4, 0.4, mats.cor('#f4ead8')));
      pele.rotation.x = Math.PI / 2;
      pele.position.z = s * 0.22;
      pele.parent = bumbo;
      const aro = preparar(cilindro(`festa-bumbo-aro${s}`, scene, 0.05, 0.44, 0.44, mats.cor('#e8b23a', 0.4)));
      aro.rotation.x = Math.PI / 2;
      aro.position.z = s * 0.2;
      aro.parent = bumbo;
    }
    // (portão da parte 2: a estrela de cinco pontas na pele; a bolinha amarela redonda no meio
    // do creme, de frente, parecia um ovo frito)
    const perfil = Array.from({ length: 10 }, (_, k) => {
      const a = Math.PI / 2 + (k * Math.PI) / 5;
      const r = k % 2 === 0 ? 0.2 : 0.085;
      return [Math.cos(a) * r, Math.sin(a) * r] as [number, number];
    });
    const estrela = new Mesh('festa-bumbo-estrela', scene);
    dadosPlaca(perfil, 0.035).applyToMesh(estrela);
    estrela.material = mats.cor('#e8b23a', 0.5);
    preparar(estrela);
    estrela.position.z = 0.24;
    estrela.parent = bumbo;
    for (const s of [-1, 1]) {
      const pe = preparar(caixaArredondada(`festa-bumbo-pe${s}`, scene, 0.06, 0.3, 0.06, 0.02, mats.cor('#7a5232'), 2));
      pe.position.set(s * 0.3, -0.3, 0);
      pe.parent = bumbo;
    }
  }
  // (na frente do Bento, virado para a praça, ao sul; 30% maior que o natural; baixo, com pés
  // curtos: o alto dele fica abaixo do queixo do Bento, e da plateia o rosto continua à vista)
  bumbo.scaling.set(ESCALA_BUMBO, ESCALA_BUMBO, ESCALA_BUMBO);
  bumbo.position.set(bento[0], bento[1] + 0.44 * ESCALA_BUMBO, bento[2] + 1.05);
  bumbo.setEnabled(false);
  // as duas baquetas, nas mãos do Bento: o cabo de madeira e a bolinha creme; cada uma gira no
  // punho, sobe e desce no compasso, uma de cada vez, e bate no alto do bumbo
  const baquetas = [-1, 1].map((s) => {
    const punho = new TransformNode(`festa-baqueta-punho${s}`, scene);
    // (portão da parte 2: na altura da barriga, e não do rosto)
    punho.position.set(bento[0] + s * 0.3, bento[1] + 1.02, bento[2] + 0.5);
    const cabo = preparar(cilindro(`festa-baqueta${s}`, scene, 0.55, 0.025, 0.03, mats.cor('#c8a070')));
    cabo.rotation.x = Math.PI / 2;
    cabo.position.z = 0.27;
    cabo.parent = punho;
    const ponta = preparar(esfera(`festa-baqueta-ponta${s}`, scene, 0.06, mats.cor('#f4ead8'), [1, 1, 1], 8));
    ponta.position.z = 0.55;
    ponta.parent = punho;
    punho.setEnabled(false);
    return { s, punho };
  });

  return {
    quadro(t) {
      relogio = t;
      // os instrumentos: à vista com o chão deles desenhado e até esta criança pegar
      for (const q of instrumentos) {
        const ver = !q.pego && op.temMalha(Math.floor(q.p.x / 16), Math.floor(q.p.z / 16));
        if (q.raiz.isEnabled() !== ver) q.raiz.setEnabled(ver);
        if (ver && q.modelo) {
          // (balança de leve, sem piscar: chama o olho de longe)
          q.modelo.no.position.y = 0.04 * Math.sin(t * 2.1 + q.p.x);
          q.modelo.no.rotation.y = 0.25 * Math.sin(t * 0.9 + q.p.z);
        }
      }
      // as bolhas do "blub"
      for (const b of bolhas) {
        const u = (t - b.desde - b.atraso) / DURA_BLUB;
        const ver = u >= 0 && u < 1;
        if (b.m.isEnabled() !== ver) b.m.setEnabled(ver);
        if (!ver) continue;
        const k = u < 0.85 ? 0.5 + u * 0.7 : (1 - u) / 0.15;
        b.m.position.set(cxx + b.dx, cyy + 1.45 + u * 1.1, czz + b.dz);
        b.m.scaling.set(k, k, k);
      }
      // as maçãs da macieira: montadas uma vez, quando a copa aparece nos blocos (procura a cada
      // segundo até achar), e à vista com o chão dela desenhado
      const chaoMacieira = op.temMalha(Math.floor(mx / 16), Math.floor(mz / 16));
      if (!macas && chaoMacieira && t - procurouMacas > 1) {
        procurouMacas = t;
        const baixo = baixoDaCopa();
        if (baixo !== null) macas = montarMacas(baixo);
      }
      if (macas && macas.isEnabled() !== chaoMacieira) macas.setEnabled(chaoMacieira);
      // a poção pronta no caldeirão (com o chão dele desenhado)
      const verPocao = pocaoPronta && op.temMalha(Math.floor(cxx / 16), Math.floor(czz / 16));
      if (pocao.isEnabled() !== verPocao) pocao.setEnabled(verPocao);
      if (verPocao)
        boiando.forEach((m, i) => {
          const a = t * 0.5 + (i * Math.PI * 2) / 3;
          m.position.set(Math.cos(a) * 0.2, 0.03 + 0.015 * Math.sin(t * 2 + i), Math.sin(a) * 0.2);
        });
      for (const e of estrelas) {
        const u = (t - e.desde) / 1.2;
        const ver = u >= 0 && u < 1;
        if (e.m.isEnabled() !== ver) e.m.setEnabled(ver);
        if (!ver) continue;
        const r = 0.2 + u * 0.9;
        e.m.position.set(cxx + Math.cos(e.a) * r, cyy + 1.6 + Math.sin(u * Math.PI) * 0.5, czz + Math.sin(e.a) * r);
        const k = 1 - u * 0.6;
        e.m.scaling.set(k, k, 0.4 * k);
      }
      // a festa no palco: o confete caindo (em volta do palco, de cima para baixo, em ciclo) e o
      // bumbo do Bento no show
      const dura = festaAgora ? DURA_FESTA[festaAgora.tipo] : 0;
      const viva = !!festaAgora && t - festaAgora.desde < dura && t >= festaAgora.desde;
      if (!viva && festaAgora && t - festaAgora.desde >= dura) festaAgora = null;
      // (portão da parte 2: o papelzinho que passa perto da lente some, em vez de virar um borrão
      // colado na tela)
      const olho = scene.activeCamera?.globalPosition;
      for (const q of malhasConfete) if (q.m.isEnabled() !== viva) q.m.setEnabled(viva);
      if (viva) {
        for (const c of confete) {
          const u = ((t - festaAgora!.desde) * 0.32 + c.fase) % 1;
          posConfete.set(c.x + Math.sin(t * 1.3 + c.giro) * 0.3, palco.y + 5.5 - u * 5.2, c.z + Math.cos(t * 1.1 + c.giro) * 0.3);
          c.ver = !(olho && Vector3.DistanceSquared(olho, posConfete) < PERTO_DA_LENTE * PERTO_DA_LENTE);
          // (o que passa perto da lente fica do tamanho zero)
          escalaConfete.setAll(c.ver ? 1 : 0);
          Quaternion.RotationYawPitchRollToRef(t * 1.5, t * 2 + c.giro, t + c.giro, giroConfete);
          Matrix.ComposeToRef(escalaConfete, giroConfete, posConfete, matrizConfete);
          matrizConfete.copyToArray(malhasConfete[c.cor].buf, c.slot * 16);
        }
        for (const q of malhasConfete) q.m.thinInstanceBufferUpdated('matrix');
      } else for (const c of confete) c.ver = false;
      const show = viva && festaAgora!.tipo === 'show';
      if (bumbo.isEnabled() !== show) bumbo.setEnabled(show);
      for (const q of baquetas) if (q.punho.isEnabled() !== show) q.punho.setEnabled(show);
      if (show) {
        // (no compasso: a cada batida uma baqueta desce e bate, e o bumbo encolhe e volta)
        const fase = (t - festaAgora!.desde) / BATIDA;
        const b = fase % 1;
        const k = ESCALA_BUMBO * (1 + 0.08 * Math.max(0, 1 - b * 4));
        bumbo.scaling.set(k, k, k);
        const mao = Math.floor(fase) % 2 === 0 ? -1 : 1;
        for (const q of baquetas) {
          // (a da vez: no alto no meio da batida e embaixo, no bumbo, no começo dela)
          const desce = q.s === mao ? Math.max(0, 1 - b * 3) : 0;
          // (embaixo, a bolinha bate no aro de cima do bumbo, que ficou mais baixo)
          // (portão da parte 2: no alto, quase deitada na linha do punho, na altura da barriga;
          // nunca perto do rosto. Embaixo, a bolinha na mesma altura de antes, no aro)
          q.punho.rotation.x = -0.1 + 0.41 * desce;
        }
      }
    },
    camadaDoBumbo() {
      return (base) => {
        const f = festaAgora;
        if (!f || f.tipo !== 'show' || relogio - f.desde >= DURA_FESTA.show) return null;
        const fase = (relogio - f.desde) / BATIDA;
        const b = fase % 1;
        const mao = Math.floor(fase) % 2 === 0 ? -1 : 1;
        // os braços à frente; o da vez desce com a baqueta no começo da batida
        const desce = (s: number) => (s === mao ? Math.max(0, 1 - b * 3) : 0);
        return aplicarJuntas(base, { beX: -1.3 + 0.35 * desce(-1), bdX: -1.3 + 0.35 * desce(1), beZ: -0.15, bdZ: 0.15 }, 1);
      };
    },
    instrumentoPego(i, pego) {
      const q = instrumentos[i];
      if (q) q.pego = pego;
    },
    caldeirao(fim) {
      bolhas.forEach((b, i) => {
        b.desde = relogio;
        b.atraso = i * 0.08;
        b.dx = Math.sin(i * 2.4) * 0.22;
        b.dz = Math.cos(i * 2.4) * 0.22;
      });
      if (fim) {
        for (const e of estrelas) e.desde = relogio;
        pocaoPronta = true;
      }
    },
    festa(tipo, desde) {
      festaAgora = { tipo, desde };
    },
    estado: () => ({
      instrumentos: instrumentos.map((q) => q.raiz.isEnabled()),
      bolhas: bolhas.filter((b) => b.m.isEnabled()).length,
      confete: confete.filter((c) => c.ver).length,
      bumbo: bumbo.isEnabled(),
    }),
    descartar() {
      for (const q of instrumentos) q.raiz.dispose();
      for (const b of bolhas) b.m.dispose();
      pocao.dispose();
      macas?.dispose();
      for (const e of estrelas) e.m.dispose();
      for (const q of malhasConfete) q.m.dispose();
      bumbo.dispose();
      for (const q of baquetas) q.punho.dispose();
      mats.descartar();
    },
  };
}
