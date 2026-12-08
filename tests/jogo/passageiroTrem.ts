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
  /**
   * Revisão de 8 dez: a caixa do boneco inteiro (a das peças, com a folga): fora dela, a
   * distância é maior que a folga. A dos pontos é menor que a peça larga (a aba do chapéu).
   */
  caixa: { min: V3; max: V3 };
}

/**
 * A folga (no espaço do boneco) entre a caixa dos pontos de uma peça e a peça de verdade: a
 * curva entre um ponto e outro sai um pouco da caixa. Só serve para pular as peças longe.
 */
const FOLGA_DA_CAIXA = 0.05;
/**
 * Revisão de 8 dez: a caixa de cada peça sai de uma volta mais fina que a dos pontos (24 giros
 * num cilindro, e não 6). Com 6, a aba larga de um chapéu (meia largura 0,74) ficava 10 cm
 * maior que a caixa, mais que a folga, e a distância pulava a aba onde ela estava.
 */
const VOLTA_DA_CAIXA = 12;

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
    ajustar,
  }: {
    vassoura?: boolean;
    tesouro?: boolean;
    asas?: (s: number) => V3[];
    so?: (p: Peca) => boolean;
    volta?: number;
    /**
     * Parte 3 (M1): muda os giros depois da pose, como o desenho faz (montada na vassoura, a pose
     * da vassoura escreve os giros direto: `poseNaVassoura`). Recebe o plano (o alto do quadril).
     */
    ajustar?: (r: ReturnType<typeof rotacoesDaPose>, plano: PlanoBoneco) => void;
  } = {},
): MedidaSentado {
  const plano = planoBoneco(a);
  const r = rotacoesDaPose(pose, 0, false);
  ajustar?.(r, plano);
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
  // (os pontos das asas, por peça, com a caixa de cada uma: parte 3, 8 dez, as asas de borboleta
  // têm milhares de pontos, e cada conta de distância passava por todos)
  const daAsa: { min: V3; max: V3; pts: V3[] }[] = [];
  for (const p of pecas) {
    if (p.subjunta && NOS_GIRADOS[p.subjunta.nome] !== undefined && !p.subjunta.pai) {
      // (de 32 em 32 pontos seguidos, que ficam perto uns dos outros)
      let g = { min: [Infinity, Infinity, Infinity] as V3, max: [-Infinity, -Infinity, -Infinity] as V3, pts: [] as V3[] };
      for (const q of pontosDaAsa(plano, p, giros, escalas, nos, asas)) {
        const a = no(q);
        pontos.push(a);
        g.pts.push(a);
        for (let e = 0; e < 3; e++) {
          g.min[e] = Math.min(g.min[e], a[e]);
          g.max[e] = Math.max(g.max[e], a[e]);
        }
        if (g.pts.length === 32) {
          daAsa.push(g);
          g = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], pts: [] };
        }
      }
      if (g.pts.length) daAsa.push(g);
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
    const caixa = p.forma === 'caixa' || p.forma === 'malha' ? m : medirPeca(plano, p, giros, VOLTA_DA_CAIXA, escalas);
    distancias.push({ min: caixa.min, max: caixa.max, f: m.distancia });
  }
  let alto = -Infinity;
  for (const q of pontos) alto = Math.max(alto, q[1]);
  // (a caixa do boneco inteiro: a das peças, com a folga, e os pontos)
  const caixa = { min: [Infinity, Infinity, Infinity] as V3, max: [-Infinity, -Infinity, -Infinity] as V3 };
  const naCaixa = (q: V3) => {
    for (let e = 0; e < 3; e++) {
      caixa.min[e] = Math.min(caixa.min[e], q[e]);
      caixa.max[e] = Math.max(caixa.max[e], q[e]);
    }
  };
  for (const q of pontos) naCaixa(q);
  for (const p of distancias) {
    naCaixa(no(p.min.map((v) => v - FOLGA_DA_CAIXA) as V3));
    naCaixa(no(p.max.map((v) => v + FOLGA_DA_CAIXA) as V3));
  }
  let longes = new Float64Array(distancias.length);
  const distancia = (q: V3): number => {
    const b = deVolta(q);
    // (a caixa é a dos pontos da superfície: a folga cobre a curva entre um ponto e outro. A peça
    // mais perto primeiro: ela já pula quase todas as outras. Parte 3, 8 dez: sem ordenar todas a
    // cada ponto, que era o grosso do tempo nas peças de muitos pedaços, como as asas de
    // borboleta; a conta dá o mesmo, porque a peça pulada fica a pelo menos `longe` do ponto)
    const n = distancias.length;
    if (longes.length < n) longes = new Float64Array(n);
    let primeira = -1;
    for (let i = 0; i < n; i++) {
      const p = distancias[i];
      let fora = 0;
      for (let e = 0; e < 3; e++) {
        const v = Math.max(p.min[e] - b[e], b[e] - p.max[e], 0);
        fora += v * v;
      }
      // (dentro da caixa, a peça pode estar mais funda que qualquer outra: mede sempre)
      longes[i] = fora > 0 ? Math.sqrt(fora) - FOLGA_DA_CAIXA : -Infinity;
      if (primeira < 0 || longes[i] < longes[primeira]) primeira = i;
    }
    let d = primeira < 0 ? Infinity : distancias[primeira].f(b);
    for (let i = 0; i < n; i++) if (i !== primeira && longes[i] < d) d = Math.min(d, distancias[i].f(b));
    d *= k;
    for (const g of daAsa) {
      let fora = 0;
      for (let e = 0; e < 3; e++) {
        const v = Math.max(g.min[e] - q[e], q[e] - g.max[e], 0);
        fora += v * v;
      }
      // (a caixa toda mais longe que a menor distância: nenhum ponto dela muda a conta)
      if (fora >= d * d) continue;
      for (const a of g.pts) d = Math.min(d, Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]));
    }
    return d;
  };
  return { alto, pontos, distancia, caixa };
}

/** O quanto a folga positiva medida em `atravessado` pode passar da verdadeira (blocos). */
export const MENOR_ATE = 0.005;

/**
 * Revisão de 8 dez: a folga (blocos) de uma coisa fina e reta (uma corda, o varão, a haste do
 * guidão: o eixo de `a` a `c`, com `raio`) até o boneco. Fora do boneco, a menor distância do eixo
 * menos o raio (negativa: a casca dela encosta). Quando o eixo entra numa peça, a peça é
 * atravessada: conta o raio mais o trecho inteiro do eixo dentro dela (o mais comprido), e não só
 * até o meio da peça. Antes, a corda que furava a aba fina de um chapéu dava só a meia espessura
 * dela (e nunca passava do teto).
 *
 * O passo: 2 mm dentro do boneco; fora, o quanto a distância deixa sem pular nenhuma entrada (com
 * 20% de sobra, porque a conta de umas formas arredonda a distância para cima) e sem errar a menor
 * folga em mais de `MENOR_ATE`. Fora da caixa do boneco, de 1 em 1 cm.
 */
export function atravessado(med: MedidaSentado, a: V3, c: V3, raio: number): number {
  const { min, max } = med.caixa;
  const comp = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  let menor = Infinity;
  let dentro = 0;
  let maisComprido = 0;
  let antes = 0;
  for (let s = 0; ; ) {
    const u = comp > 0 ? s / comp : 0;
    const q: V3 = [a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u, a[2] + (c[2] - a[2]) * u];
    let passo = 0.01;
    if (q[0] > min[0] && q[0] < max[0] && q[1] > min[1] && q[1] < max[1] && q[2] > min[2] && q[2] < max[2]) {
      const d = med.distancia(q);
      menor = Math.min(menor, d);
      if (d <= 0) {
        // (o trecho desde o ponto de antes, dentro)
        dentro += s - antes;
        maisComprido = Math.max(maisComprido, dentro);
        passo = 0.002;
      } else {
        dentro = 0;
        // (um ponto a menos de `passo` daqui fica a mais de 0,2·d do boneco, fora dele, e a no
        // máximo `MENOR_ATE` abaixo da menor distância já vista: a medida não pula uma entrada e
        // erra a folga positiva em no máximo meio centímetro; sem isso, a corda que corre ao lado
        // do corpo ia de 2 em 2 mm)
        passo = Math.max(0.002, Math.min(0.8 * d, 0.8 * (menor > 0 ? d - menor : d) + MENOR_ATE));
      }
    } else dentro = 0;
    if (s >= comp) break;
    antes = s;
    s = Math.min(comp, s + passo);
  }
  return maisComprido > 0 ? -(raio + maisComprido) : menor - raio;
}
