/**
 * Spec 027, parte 3 (T34): o passageiro mais alto possível do Trem das Risadas, medido no plano do
 * boneco (a mesma conta do teste de encaixe), sentado no banco do vagão.
 *
 * - **Quem:** todas as aparências do catálogo: cada modelo, corpo, cabelo e enfeite; cada fantasia
 *   (as dos temas, as dos moradores e a premium) em cada corpo e cabelo; cada premium vestível
 *   (roupa, costas, chapéu, mão e o bichinho do ombro) por cima delas; e a vassoura na mão.
 * - **Como:** sentado (as juntas do banco, `JUNTAS_PASSEIO.trem`), parado, e com cada gesto da roda
 *   do começo ao fim (os braços são do gesto; o banco segura as pernas e o corpo). O tesouro da mão
 *   levanta o braço esquerdo (como no desenho), menos durante um gesto.
 * - **As asas** (nó próprio que bate sozinho): as do dragão em cada giro da batida de quem vai
 *   sentado no trem, recolhidas; as de borboleta, de abertas a fechadas. **As outras peças de nó
 *   próprio** (a hélice, o passarinho): pela bola que as contém em qualquer giro do nó.
 *
 * Devolve o alto (blocos, acima dos pés do boneco) e de quem.
 */
import {
  ACESSORIOS,
  CORPOS,
  ESTILOS_CABELO,
  IDS_MODELOS,
  aparenciaPadrao,
  aplicarCorpo,
  type Aparencia,
} from '../../src/personagem/aparencia';
import {
  PANO_DO_TRONCO,
  planoBoneco,
  rotacoesDaPose,
  temSaiaLarga,
  type Peca,
  type PlanoBoneco,
} from '../../src/personagem/boneco';
import { FANTASIAS, FANTASIAS_DE_MORADOR, FANTASIAS_PREMIUM } from '../../src/personagem/fantasias';
import { GESTOS, aplicarGesto, aplicarJuntas } from '../../src/personagem/gestos';
import { calcularPose, type Pose } from '../../src/personagem/poses';
import { pecasDaVassoura, VASSOURA, VASSOURA_NA_MAO } from '../../src/personagem/vassouraBoneco';
import { PREMIUM } from '../../src/jogo/alma';
import { JUNTAS_PASSEIO, semOsBracos } from '../../src/render/baile/passeios';
import { bracoDoTesouro, giroDaAsa } from '../../src/render/boneco';
import { medirPeca, pontosLocais, type EscalasJuntas, type GirosJuntas } from '../personagem/encaixe';

type V3 = [number, number, number];

/** As poses de quem vai sentado no trem: parado e com cada gesto, quadro a quadro. */
export function posesSentado(): { nome: string; pose: Pose; gesto: boolean }[] {
  const lista: { nome: string; pose: Pose; gesto: boolean }[] = [];
  const base = (tempo: number) =>
    calcularPose({ andando: false, correndo: false, noAr: false, minerando: false, colocando: false, tempo });
  for (let t = 0; t < 2; t += 0.5)
    lista.push({ nome: `sentado ${t}`, pose: aplicarJuntas(base(t), JUNTAS_PASSEIO.trem, 1), gesto: false });
  for (const g of GESTOS) {
    const dur = Number.isFinite(g.duracao) ? g.duracao : 1.5;
    for (let f = 0.1; f <= dur; f += 0.1)
      lista.push({
        nome: `${g.id} ${f.toFixed(1)}`,
        pose: aplicarJuntas(aplicarGesto(base(f), g.id, f), semOsBracos(JUNTAS_PASSEIO.trem), 1),
        gesto: true,
      });
  }
  return lista;
}

/**
 * As cabeças do catálogo: cada modelo, corpo e cabelo com cada enfeite, cada fantasia (dos temas,
 * dos moradores e a premium) e o chapéu premium (que esconde o enfeite de baixo).
 */
export function cabecas(): { rotulo: string; a: Aparencia }[] {
  const lista: { rotulo: string; a: Aparencia }[] = [];
  const chapeus = PREMIUM.filter((p) => p.categoria === 'chapeu');
  for (const modelo of IDS_MODELOS)
    for (const corpo of CORPOS)
      for (let cabeloEstilo = 0; cabeloEstilo < ESTILOS_CABELO; cabeloEstilo++) {
        const base = { ...aplicarCorpo(aparenciaPadrao(modelo), corpo), cabeloEstilo };
        const rot = `${modelo} ${corpo} cabelo ${cabeloEstilo}`;
        for (const acessorio of ACESSORIOS) lista.push({ rotulo: `${rot} ${acessorio}`, a: { ...base, acessorio } });
        for (const f of [...FANTASIAS, ...FANTASIAS_DE_MORADOR])
          lista.push({ rotulo: `${rot} fantasia ${f.id}`, a: { ...base, fantasia: { id: f.id, cor: 0 } } });
        for (const f of FANTASIAS_PREMIUM)
          lista.push({ rotulo: `${rot} premium ${f.id}`, a: { ...base, premium: { fantasia: f.id } } });
        for (const c of chapeus) lista.push({ rotulo: `${rot} ${c.id}`, a: { ...base, premium: { chapeu: c.id } } });
      }
  return lista;
}

/**
 * O que vai no corpo e nas mãos: cada premium vestível que não é chapéu (a roupa, as costas, o
 * tesouro da mão e o bichinho do ombro), sozinho e todos juntos, em cada modelo e corpo. (O alto do
 * boneco é o da peça mais alta: a cabeça e o corpo se medem à parte, e o mais alto dos dois vale
 * para a criança que vestir os dois.)
 */
export function corpos(): { rotulo: string; a: Aparencia }[] {
  const lista: { rotulo: string; a: Aparencia }[] = [];
  const vestiveis = PREMIUM.filter((p) => !['andar', 'fantasia', 'chapeu'].includes(p.categoria));
  const juntos: Record<string, string> = {};
  for (const p of vestiveis) juntos[p.categoria] ??= p.id;
  for (const modelo of IDS_MODELOS)
    for (const corpo of CORPOS) {
      const base = aplicarCorpo(aparenciaPadrao(modelo), corpo);
      const rot = `${modelo} ${corpo}`;
      for (const p of vestiveis) lista.push({ rotulo: `${rot} ${p.id}`, a: { ...base, premium: { [p.categoria]: p.id } } });
      for (const mao of vestiveis.filter((p) => p.categoria === 'mao'))
        lista.push({ rotulo: `${rot} todos (${mao.id})`, a: { ...base, premium: { ...juntos, mao: mao.id } } });
    }
  return lista;
}

/** A vassoura na mão esquerda, como peças da mão (a escala e o lugar do nó já aplicados). */
function vassouraNaMao(): Peca[] {
  const [, yBar, zBar] = VASSOURA.guidao.D;
  const k = VASSOURA_NA_MAO.escala;
  const [ox, oy, oz] = VASSOURA_NA_MAO.pos;
  return pecasDaVassoura().map((p) => ({
    ...p,
    junta: 'maoE',
    pos: [ox + k * p.pos[0], oy + k * (p.pos[1] - yBar), oz + k * (p.pos[2] - zBar)] as V3,
    tamanho: p.tamanho.map((v) => v * k) as V3,
    raio: p.raio !== undefined ? p.raio * k : undefined,
  }));
}

/** A bola de uma peça de nó próprio (o meio no boneco e o raio), em qualquer giro do nó. */
function bolaDaSubjunta(plano: PlanoBoneco, p: Peca, giros: GirosJuntas, escalas: EscalasJuntas): { c: V3; r: number } {
  const sj = p.subjunta!;
  let pivo: V3 = [...sj.pivo];
  // (o nó dentro de outro nó: o pivô do pai soma, e a bola do pai cobre o giro dele)
  let raioPai = 0;
  if (sj.pai) {
    const pai = plano.pecas.find((q) => q.subjunta?.nome === sj.pai);
    if (pai?.subjunta) {
      raioPai = Math.hypot(...sj.pivo);
      pivo = [...pai.subjunta.pivo];
    }
  }
  const meio = Math.hypot(...(p.tamanho.map((v) => v / 2) as V3));
  const r = raioPai + Math.hypot(...p.pos) + meio;
  const no: Peca = { ...p, subjunta: undefined, pos: pivo, forma: 'caixa', tamanho: [0.001, 0.001, 0.001], rot: undefined };
  return { c: medirPeca(plano, no, giros, 1, escalas).centro, r };
}

/** Rotação como no Babylon (z, depois x, depois y). */
function girar(v: V3, r: V3 | undefined): V3 {
  if (!r) return v;
  const [rx, ry, rz] = r;
  let [x, y, z] = v;
  [x, y] = [x * Math.cos(rz) - y * Math.sin(rz), x * Math.sin(rz) + y * Math.cos(rz)];
  [y, z] = [y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)];
  [x, z] = [x * Math.cos(ry) + z * Math.sin(ry), -x * Math.sin(ry) + z * Math.cos(ry)];
  return [x, y, z];
}

/**
 * Os giros das asas do dragão na batida (`giroDaAsa`, de `src/render/boneco.ts`), a volta inteira
 * da batida em 24 passos. Sentado no trem a batida é a de parado (`forte` 0: levado pelo
 * brinquedo, a criança e o amigo não andam nem estão no ar; `tremFolga.test.ts` confere) e as
 * asas vão recolhidas (`recolhe` 1).
 */
export function girosDaAsa(s: number, recolhe = 1): V3[] {
  const lista: V3[] = [];
  for (let k = 0; k < 24; k++) lista.push(giroDaAsa(s, (k / 24) * Math.PI * 2, 0, recolhe));
  return lista;
}

/**
 * Os giros das asas de borboleta (as costas premium, `animarTesouros` de `src/render/boneco.ts`):
 * abertas para os lados e fechando devagar para trás, de 0,1 a 0,6.
 */
function girosDaBorboleta(s: number): V3[] {
  const lista: V3[] = [];
  for (let k = 0; k <= 10; k++) {
    const a = 0.1 + (0.5 * k) / 10;
    lista.push([0, s * a, s * 0.08]);
  }
  return lista;
}

/** Os nós próprios medidos giro a giro (os outros, pela bola). */
const NOS_GIRADOS: Partial<Record<string, number>> = { asaE: -1, asaD: 1, borbE: -1, borbD: 1 };

/**
 * Os pontos de uma peça de nó próprio que bate sozinho (as asas do dragão e as de borboleta; na
 * junta, sem pai) em cada giro dele, no boneco: a peça no nó, o nó girado no pivô, e a junta como
 * as outras.
 */
function pontosDaAsa(
  plano: PlanoBoneco,
  p: Peca,
  giros: GirosJuntas,
  escalas: EscalasJuntas,
  nos: Map<string, ((q: V3) => V3)[]>,
  asas: (s: number) => V3[] = girosDaAsa,
): V3[] {
  const sj = p.subjunta!;
  const s = NOS_GIRADOS[sj.nome] ?? 1;
  const lista = sj.nome.startsWith('borb') ? girosDaBorboleta : asas;
  // (o nó girado é o mesmo para todas as peças da asa: a conta dele uma vez por giro)
  const chave = `${sj.nome} ${p.junta} ${sj.pivo.join(',')}`;
  let foras = nos.get(chave);
  if (!foras) {
    foras = lista(s).map((rot) => {
      const no: Peca = { ...p, subjunta: undefined, pos: sj.pivo, rot, forma: 'caixa', tamanho: [0.001, 0.001, 0.001] };
      return medirPeca(plano, no, giros, 1, escalas).paraFora;
    });
    nos.set(chave, foras);
  }
  const locais = pontosLocais(p, 3).map((q) => {
    const g = girar(q, p.rot);
    return [g[0] + p.pos[0], g[1] + p.pos[1], g[2] + p.pos[2]] as V3;
  });
  const out: V3[] = [];
  for (const fora of foras) for (const q of locais) out.push(fora(q));
  return out;
}

/** As peças dos tesouros da mão (a varinha, o guarda-chuva, a pipa; a lanterninha do Dudu). */
export const EH_TESOURO = /^(varinha|cetro|lanterninha|guardachuva|pipa)-/;

export interface MedidaSentado {
  /** O ponto mais alto (blocos, acima dos pés do boneco). */
  alto: number;
  /**
   * Os pontos do boneco (blocos; x para a direita dele, y para cima dos pés, z para a frente),
   * com as bolas das peças de nó próprio como seis pontos cada.
   */
  pontos: V3[];
  /**
   * Revisão de 7 dez: a distância (blocos, no mesmo espaço dos pontos) de `q` até o boneco,
   * negativa dentro de uma peça. Para uma coisa fina que atravessa uma peça larga (a corda pela
   * aba do chapéu), os pontos da superfície podem ficar todos longe dela: esta conta não.
   */
  distancia(q: V3): number;
}

/**
 * A folga (no espaço do boneco) entre a caixa dos pontos de uma peça e a peça de verdade: a
 * curva entre um ponto e outro sai um pouco da caixa. Só serve para pular as peças longe.
 */
const FOLGA_DA_CAIXA = 0.05;

/** A malha do pano estreitada em x e z (a mesma cópia para o mesmo fator: os triângulos guardados). */
const ESTREITAS = new WeakMap<object, Map<number, NonNullable<Peca['malha']>>>();
function malhaEstreita(m: NonNullable<Peca['malha']>, f: number): NonNullable<Peca['malha']> {
  let porFator = ESTREITAS.get(m);
  if (!porFator) ESTREITAS.set(m, (porFator = new Map()));
  let e = porFator.get(f);
  if (!e) porFator.set(f, (e = { ...m, pos: m.pos.map((v, i) => (i % 3 === 1 ? v : v * f)) }));
  return e;
}

/**
 * O boneco sentado numa pose (blocos, a partir dos pés), com a vassoura na mão se `vassoura`. No
 * trem o tesouro da mão fica guardado (como na vassoura): `tesouro` mede com ele na mão. `so`
 * escolhe as peças medidas (as cordas do balanço medem sem os braços, que seguram nelas). `volta`:
 * quantos pontos por volta nas peças redondas (3 dá 6 giros num cilindro; a aba larga do chapéu
 * pede mais para os pontos chegarem na beirada dela).
 */
export function medirSentado(
  a: Aparencia,
  pose: Pose,
  gesto: boolean,
  {
    vassoura = false,
    tesouro = false,
    asas = girosDaAsa,
    so,
    volta = 3,
  }: { vassoura?: boolean; tesouro?: boolean; asas?: (s: number) => V3[]; so?: (p: Peca) => boolean; volta?: number } = {},
): MedidaSentado {
  const plano = planoBoneco(a);
  const r = rotacoesDaPose(pose, 0, false);
  const giros: GirosJuntas = {
    corpo: r.corpo,
    tronco: r.tronco,
    cabeca: r.cabeca,
    topete: r.topete,
    bracoD: r.bracoD,
    bracoE: r.bracoE,
    pernaD: r.pernaD,
    pernaE: r.pernaE,
    capa: r.capa,
    saia: r.saia,
    rabo: r.rabo,
  };
  // o tesouro da mão segura o braço esquerdo no alto (menos num gesto, e guardado na vassoura)
  const mao = a.premium?.mao;
  const comTesouro = tesouro && !vassoura;
  if (mao && comTesouro && !gesto) {
    const b = bracoDoTesouro(mao, pose.tempo ?? 0);
    if (b) giros.bracoE = b;
  }
  // (revisão de 8 dez: o vestido de baile estreita em x e z com o pano, como no desenho)
  const largo = temSaiaLarga(plano) ? r.pano : 1;
  const escalas: EscalasJuntas = {
    saia: [r.saiaEscala[0] * largo, r.saiaEscala[1], r.saiaEscala[2] * largo],
    corpo: [1 / Math.sqrt(r.escala), r.escala, 1 / Math.sqrt(r.escala)],
  };
  // (revisão de 8 dez: o pano comprido do tronco estreita em x e z junto com a saia, em volta do
  // meio do tronco, como a malha dele no desenho)
  const estreitar = (p: Peca): Peca =>
    r.pano !== 1 && PANO_DO_TRONCO.has(p.nome) && !p.subjunta && p.malha
      ? { ...p, pos: [p.pos[0] * r.pano, p.pos[1], p.pos[2] * r.pano], malha: malhaEstreita(p.malha, r.pano) }
      : p;
  const pecas = [
    ...plano.pecas.filter((p) => comTesouro || !EH_TESOURO.test(p.nome)).map(estreitar),
    ...(vassoura ? vassouraNaMao() : []),
  ].filter((p) => !so || so(p));
  // o corpo desce `corpoY` (sentado), e o boneco inteiro tem a escala do plano
  const k = plano.escala;
  const no = (q: V3): V3 => [q[0] * k, (q[1] + r.corpoY) * k, q[2] * k];
  const pontos: V3[] = [];
  const nos = new Map<string, ((q: V3) => V3)[]>();
  // (a distância: cada peça na conta dela, no espaço do boneco, com a caixa dela para pular as
  // que estão longe; as asas, pelos pontos delas)
  const deVolta = (q: V3): V3 => [q[0] / k, q[1] / k - r.corpoY, q[2] / k];
  const distancias: { min: V3; max: V3; f: (b: V3) => number }[] = [];
  const daAsa: V3[] = [];
  for (const p of pecas) {
    if (p.subjunta && NOS_GIRADOS[p.subjunta.nome] !== undefined && !p.subjunta.pai) {
      for (const q of pontosDaAsa(plano, p, giros, escalas, nos, asas)) {
        pontos.push(no(q));
        daAsa.push(no(q));
      }
      continue;
    }
    if (p.subjunta) {
      const { c, r: raio } = bolaDaSubjunta(plano, p, giros, escalas);
      distancias.push({
        min: [c[0] - raio, c[1] - raio, c[2] - raio],
        max: [c[0] + raio, c[1] + raio, c[2] + raio],
        f: (b) => Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2]) - raio,
      });
      for (const [dx, dy, dz] of [
        [raio, 0, 0],
        [-raio, 0, 0],
        [0, raio, 0],
        [0, -raio, 0],
        [0, 0, raio],
        [0, 0, -raio],
      ])
        pontos.push(no([c[0] + dx, c[1] + dy, c[2] + dz]));
      continue;
    }
    const m = medirPeca(plano, p, giros, volta, escalas);
    for (const q of m.pontos) pontos.push(no(q));
    distancias.push({ min: m.min, max: m.max, f: m.distancia });
  }
  let alto = -Infinity;
  for (const q of pontos) alto = Math.max(alto, q[1]);
  const distancia = (q: V3): number => {
    const b = deVolta(q);
    // (a caixa é a dos pontos da superfície: a folga cobre a curva entre um ponto e outro. Das
    // mais perto para as mais longe: a primeira peça medida já pula quase todas as outras)
    const ordem = distancias.map((p) => {
      let fora = 0;
      for (let e = 0; e < 3; e++) {
        const v = Math.max(p.min[e] - b[e], b[e] - p.max[e], 0);
        fora += v * v;
      }
      // (dentro da caixa, a peça pode estar mais funda que qualquer outra: mede sempre)
      return { p, longe: fora > 0 ? Math.sqrt(fora) - FOLGA_DA_CAIXA : -Infinity };
    });
    ordem.sort((x, y) => x.longe - y.longe);
    let d = Infinity;
    for (const { p, longe } of ordem) {
      if (longe >= d) break;
      d = Math.min(d, p.f(b));
    }
    d *= k;
    for (const a of daAsa) d = Math.min(d, Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]));
    return d;
  };
  return { alto, pontos, distancia };
}
