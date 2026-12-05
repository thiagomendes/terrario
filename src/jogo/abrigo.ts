import { Bloco } from '../world/blocks';

/**
 * Spec 040: o abrigo de quem ouve. Diz, pelos blocos, se o boneco está fora, dentro com porta ou
 * vão aberto (`aberto`) ou dentro sem nenhuma abertura (`fechado`), e guarda a região de dentro
 * (as colunas e as paredes da borda) para o som saber se uma fonte está do lado de dentro.
 *
 * Só o som usa isto: não é regra do jogo, o núcleo não importa este arquivo e cada aparelho mede
 * pelo próprio boneco, com os blocos que já tem. Puro: sem áudio, DOM nem Babylon.
 *
 * - **A coluna de dentro:** tem teto de construção a até `TETO` blocos acima da cabeça e, dos 4
 *   raios retos na altura da cabeça, pelo menos `RAIOS_MIN` batem em parede a até `RAIO` blocos.
 *   Só o teto não basta: o beiral cobre uma faixa do lado de fora, em volta da casa.
 * - **Teto natural não é teto** (D3): a caverna, o túnel e a copa da árvore dão fora.
 * - **A medida:** se espalha em 2D pela camada do boneco, de coluna de dentro em coluna de dentro.
 *   Vizinha por onde o som passa e que não é de dentro é abertura; vizinha toda parede é parede.
 */

/** Como cada bloco trata o som: deixa passar, é parede de construção, ou é terreno natural. */
export type ClasseSom = 'passa' | 'construcao' | 'natural';

const PASSA = [
  Bloco.AR,
  Bloco.GRAMA_ALTA,
  Bloco.FLOR,
  Bloco.COGUMELO_BRILHANTE,
  Bloco.ARBUSTO_SECO,
  Bloco.JUNCO,
  Bloco.TOCHA,
  Bloco.ARBUSTO_FRUTINHAS,
  Bloco.PORTA_ABERTA,
  Bloco.CERCA,
  Bloco.AGUA,
  Bloco.TRIGO_0,
  Bloco.TRIGO_1,
  Bloco.TRIGO_2,
  Bloco.TRIGO_3,
  Bloco.MILHO_0,
  Bloco.MILHO_1,
  Bloco.MILHO_2,
  Bloco.MILHO_3,
  Bloco.ABOBOREIRA_0,
  Bloco.ABOBOREIRA_1,
  Bloco.ABOBOREIRA_2,
  Bloco.ABOBOREIRA_3,
  Bloco.PORTEIRA_ABERTA,
  Bloco.GRADE_FERRO,
  Bloco.LAJE_GRADE,
  Bloco.POSTE,
  Bloco.PLACA,
  Bloco.TOLDO_VERMELHO,
  Bloco.TOLDO_VERDE,
  // (o tapume é uma cerca de tábuas da obra: forma de cerca, com frestas)
  Bloco.TAPUME,
  Bloco.ESCADA_GRADE,
  Bloco.TRELICA,
  Bloco.GRADE_PLATEIA,
  Bloco.ALAMBRADO,
  Bloco.TEIA_BARBANTE,
  Bloco.TOLDINHO,
  Bloco.TAPETE,
];

const NATURAL = [
  Bloco.TERRA_MUSGOSA,
  Bloco.PEDRA_RACHADA,
  Bloco.AREIA_BRUMA,
  Bloco.FOLHAGEM,
  Bloco.CRISTAL_LUZ,
  Bloco.TERRA,
  Bloco.CASCALHO,
  Bloco.ROCHA_MATRIZ,
  Bloco.MINERIO_CARVAO,
  Bloco.MINERIO_COBRE,
  Bloco.MINERIO_FERRO,
  Bloco.MINERIO_OURO,
  Bloco.MINERIO_LUZITA,
  Bloco.TERRA_NEVADA,
  Bloco.NEVE,
  Bloco.GELO,
  Bloco.ARENITO,
  Bloco.AREIA_DESERTO,
  Bloco.CACTO,
  Bloco.FOLHAS_BETULA,
  Bloco.FOLHAS_PINHO,
  Bloco.MUSGO_PANTANO,
  Bloco.LAMA,
  Bloco.FOLHAS_LANTERNA,
  Bloco.FOLHAS_OUTONO,
  Bloco.TERRA_ARADA,
  Bloco.FOLHAS_LARANJA,
];

/**
 * Os blocos de construir: parede e teto. Os troncos ficam aqui (a criança constrói com eles, e a
 * copa de folhas já deixa a árvore de fora), e o pedregulho também (é o bloco de quem constrói;
 * no terreno, só nas ruínas).
 */
const CONSTRUCAO = [
  Bloco.MADEIRA_RETORCIDA,
  Bloco.TABUAS,
  Bloco.PEDREGULHO,
  Bloco.TRONCO_BETULA,
  Bloco.TRONCO_PINHO,
  Bloco.TRONCO_LANTERNA,
  Bloco.VIDRO,
  Bloco.LANTERNA,
  Bloco.BLOCO_LUZITA,
  Bloco.MESA_TRABALHO,
  Bloco.FORNALHA,
  Bloco.BAU,
  Bloco.TIJOLOS,
  Bloco.TIJOLOS_PEDRA,
  Bloco.PEDRA_LISA,
  Bloco.LA_BRANCA,
  Bloco.LA_VERMELHA,
  Bloco.LA_LARANJA,
  Bloco.LA_AMARELA,
  Bloco.LA_VERDE,
  Bloco.LA_AZUL,
  Bloco.LA_ROXA,
  Bloco.LA_PRETA,
  Bloco.CAMA,
  Bloco.PORTA,
  // (a escada de degraus e a laje são de construir: seguram o som)
  Bloco.ESCADA,
  Bloco.LAJE,
  Bloco.FORNALHA_ACESA,
  Bloco.TABUAS_BETULA,
  Bloco.TABUAS_PINHO,
  Bloco.ABOBORA,
  Bloco.LAMPIAO_ABOBORA,
  Bloco.FENO,
  Bloco.PORTEIRA,
  Bloco.ASFALTO,
  Bloco.FAIXA_RUA,
  Bloco.FAIXA_PEDESTRE,
  Bloco.CALCADA,
  Bloco.CONCRETO,
  Bloco.PEDRA_MARROM,
  Bloco.ESCADINHA_PEDRA,
  Bloco.PEDRA_CREME,
  Bloco.FRISO_DOURADO,
  Bloco.JANELA,
  Bloco.JANELA_ACESA,
  Bloco.PISO_PALCO,
  Bloco.CAIXA_SOM,
  Bloco.PISTA_NEON,
  Bloco.LETREIRO_NEON,
  Bloco.PAREDE_POSTER,
  Bloco.REBOCO_ROSA,
  Bloco.REBOCO_AZUL,
  Bloco.REBOCO_AMARELO,
  Bloco.REBOCO_MENTA,
  Bloco.TELHA_COLONIAL,
  Bloco.FAIXA_NEON,
  Bloco.TELHA_ROXA,
  Bloco.TIJOLO_TORTO,
  Bloco.TABUA_MUSGO,
  Bloco.PEDRINHA_LILAS,
  Bloco.TABUA_ROXA,
  Bloco.JANELA_TORTA,
  Bloco.JANELA_TORTA_ACESA,
  Bloco.CALDEIRAO,
  // os móveis da 039 ocupam o bloco
  Bloco.SOFA,
  Bloco.CADEIRA,
  Bloco.CRIADO_MUDO,
  Bloco.ABAJUR,
  Bloco.PIA,
  Bloco.GUARDA_ROUPA,
  Bloco.ABAJUR_ACESO,
  Bloco.CRIADO_MUDO_ACESO,
  Bloco.FOGAO,
  Bloco.GELADEIRA,
  Bloco.MESA,
  Bloco.TV,
  Bloco.SOM,
];

/** A classe de cada id (0 = sem classe: o teste cai). 1 passa, 2 construção, 3 natural. */
const CLASSE = new Uint8Array(256);
for (const b of PASSA) CLASSE[b] = 1;
for (const b of CONSTRUCAO) CLASSE[b] = 2;
for (const b of NATURAL) CLASSE[b] = 3;
const NOMES: (ClasseSom | undefined)[] = [undefined, 'passa', 'construcao', 'natural'];

/** A classe do bloco (o metadado nos bits de cima é ignorado); undefined: sem classe. */
export function classeDoSom(b: number): ClasseSom | undefined {
  return NOMES[CLASSE[b & 255]];
}

/** Bloco sem classe conta como parede de construção (nunca deve acontecer: o teste confere). */
const passa = (b: number) => CLASSE[b & 255] === 1;
const ehConstrucao = (b: number) => {
  const c = CLASSE[b & 255];
  return c === 2 || c === 0;
};

/** As constantes da regra (calibradas no T02 da spec 040). */
export const REGRA_ABRIGO = {
  /** Até quantos blocos acima da cabeça o teto conta. */
  teto: 12,
  /** O alcance de cada raio reto, na altura da cabeça. */
  raio: 12,
  /** Quantos dos 4 raios precisam bater em parede. */
  raiosMin: 3,
  /** Até tantas aberturas ainda é `aberto`, mesmo acima da razão (a casinha de miolo pequeno). */
  aberturasMin: 3,
  /** Aberturas sobre a borda (aberturas mais paredes) até onde ainda é `aberto`. */
  razao: 0.2,
  /** Passou disto, é cobertura grande: `fora`. */
  maxColunas: 400,
  maxLeituras: 20000,
} as const;

export type RegraAbrigo = { [K in keyof typeof REGRA_ABRIGO]: number };

export type EstadoAbrigo = 'fora' | 'aberto' | 'fechado';

/**
 * Lê o bloco (o id no byte de baixo). Devolve -1 se o chunk daquela coluna ainda não está guardado
 * (a medida para e dá `semMedida`, sem gerar chunk no quadro).
 */
export type LeitorAbrigo = (x: number, y: number, z: number) => number;

/**
 * Um lugar pronto sem porta que fecha (D1), pelo plano: as células de dentro (inclusivas), com o
 * piso e o teto. Ver `abrigoProntos.ts`.
 */
export interface LugarPronto {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  piso: number;
  teto: number;
}

/** A região de dentro: as colunas de dentro e as paredes da borda, com o piso e o teto. */
export interface RegiaoAbrigo {
  colunas: Set<number>;
  piso: number;
  teto: number;
}

export interface MedidaAbrigo {
  estado: EstadoAbrigo | 'semMedida';
  /**
   * Por que deu `fora`: sem coluna de dentro, aberturas demais ou cobertura grande; ou `pronto`:
   * a regra dava fora, mas é um lugar pronto (D1), e ficou `aberto` pela região do plano.
   */
  motivo?: 'semTeto' | 'aberturas' | 'tamanho' | 'pronto';
  regiao: RegiaoAbrigo | null;
  leituras: number;
  colunas: number;
  aberturas: number;
  borda: number;
  /** A caixa das colunas lidas (para saber que chunks a medida olhou). */
  caixa: { x0: number; z0: number; x1: number; z1: number };
  /** O chunk que faltou (só em `semMedida`). */
  falta?: { cx: number; cz: number };
}

/** A chave numérica de uma coluna (sem string). */
export const chaveColuna = (x: number, z: number) => (x + 1048576) * 2097152 + (z + 1048576);

const DIRS: readonly (readonly [number, number])[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

class SemChunk {
  constructor(
    public x: number,
    public z: number,
  ) {}
}

/**
 * Mede o abrigo com os pés do boneco em `pes` (no chão ou no assento). Puro: lê só pelo `leitor`.
 */
export function medirAbrigo(
  leitor: LeitorAbrigo,
  pes: { x: number; y: number; z: number },
  regra: RegraAbrigo = REGRA_ABRIGO,
  pronto?: (x: number, y: number, z: number) => LugarPronto | null,
): MedidaAbrigo {
  let leituras = 0;
  let x0c = Infinity;
  let z0c = Infinity;
  let x1c = -Infinity;
  let z1c = -Infinity;
  const ler = (x: number, y: number, z: number): number => {
    leituras++;
    if (x < x0c) x0c = x;
    if (x > x1c) x1c = x;
    if (z < z0c) z0c = z;
    if (z > z1c) z1c = z;
    const b = leitor(x, y, z);
    if (b < 0) throw new SemChunk(x, z);
    return b;
  };
  const yPes = Math.floor(pes.y + 1e-3);
  const yCab = yPes + 1;
  const px = Math.floor(pes.x);
  const pz = Math.floor(pes.z);
  let tetoMax = yCab;
  /** Por coluna: 1 de dentro, 2 não é de dentro (o resultado lembrado durante a medida). */
  const dentroCol = new Map<number, number>();
  const coberta = (x: number, z: number): boolean => {
    for (let y = yCab + 1; y <= yCab + regra.teto; y++) {
      const b = ler(x, y, z);
      if (passa(b)) continue;
      if (!ehConstrucao(b)) return false;
      if (y > tetoMax) tetoMax = y;
      return true;
    }
    return false;
  };
  const deDentro = (x: number, z: number): boolean => {
    const k = chaveColuna(x, z);
    const ja = dentroCol.get(k);
    if (ja !== undefined) return ja === 1;
    let v = false;
    if (coberta(x, z)) {
      let batem = 0;
      for (let i = 0; i < 4; i++) {
        const [dx, dz] = DIRS[i];
        for (let d = 1; d <= regra.raio; d++)
          if (!passa(ler(x + dx * d, yCab, z + dz * d))) {
            batem++;
            break;
          }
        // (já não dá para chegar ao mínimo, ou já chegou: para)
        if (batem >= regra.raiosMin || batem + (3 - i) < regra.raiosMin) break;
      }
      v = batem >= regra.raiosMin;
    }
    dentroCol.set(k, v ? 1 : 2);
    return v;
  };
  const caixa = () => ({ x0: x0c, z0: z0c, x1: x1c, z1: z1c });
  const fora = (motivo: MedidaAbrigo['motivo'], colunas = 0, aberturas = 0, borda = 0): MedidaAbrigo => {
    // D1: num lugar pronto sem porta que fecha, com teto de construção em cima, é `aberto`, com a
    // região do plano (e as paredes em volta)
    const l = pronto?.(pes.x, pes.y, pes.z);
    if (l && coberta(px, pz)) {
      const colunasL = new Set<number>();
      for (let x = l.x0 - 1; x <= l.x1 + 1; x++)
        for (let z = l.z0 - 1; z <= l.z1 + 1; z++) colunasL.add(chaveColuna(x, z));
      return {
        estado: 'aberto',
        motivo: 'pronto',
        regiao: { colunas: colunasL, piso: l.piso, teto: Math.max(l.teto, tetoMax + 1) },
        leituras,
        colunas: (l.x1 - l.x0 + 1) * (l.z1 - l.z0 + 1),
        aberturas,
        borda,
        caixa: caixa(),
      };
    }
    return { estado: 'fora', motivo, regiao: null, leituras, colunas, aberturas, borda, caixa: caixa() };
  };
  try {
    if (!deDentro(px, pz)) return fora('semTeto');
    const visitadas = new Set<number>([chaveColuna(px, pz)]);
    const paredes = new Set<number>();
    const aberturas = new Set<number>();
    const fila: number[] = [px, pz];
    while (fila.length) {
      const z = fila.pop()!;
      const x = fila.pop()!;
      for (const [dx, dz] of DIRS) {
        const nx = x + dx;
        const nz = z + dz;
        const k = chaveColuna(nx, nz);
        if (visitadas.has(k) || paredes.has(k) || aberturas.has(k)) continue;
        if (!passa(ler(nx, yPes, nz)) && !passa(ler(nx, yCab, nz))) {
          paredes.add(k);
          continue;
        }
        if (!deDentro(nx, nz)) {
          aberturas.add(k);
          continue;
        }
        visitadas.add(k);
        fila.push(nx, nz);
        if (visitadas.size > regra.maxColunas || leituras > regra.maxLeituras)
          return fora('tamanho', visitadas.size, aberturas.size, aberturas.size + paredes.size);
      }
      if (leituras > regra.maxLeituras)
        return fora('tamanho', visitadas.size, aberturas.size, aberturas.size + paredes.size);
    }
    const ab = aberturas.size;
    const borda = ab + paredes.size;
    const estado: EstadoAbrigo =
      ab === 0 ? 'fechado' : ab <= regra.aberturasMin || ab / borda <= regra.razao ? 'aberto' : 'fora';
    if (estado === 'fora') return fora('aberturas', visitadas.size, ab, borda);
    for (const k of paredes) visitadas.add(k);
    const n = visitadas.size - paredes.size;
    return {
      estado,
      regiao: { colunas: visitadas, piso: yPes - 1, teto: tetoMax + 1 },
      leituras,
      colunas: n,
      aberturas: ab,
      borda,
      caixa: caixa(),
    };
  } catch (e) {
    if (!(e instanceof SemChunk)) throw e;
    return {
      estado: 'semMedida',
      regiao: null,
      leituras,
      colunas: 0,
      aberturas: 0,
      borda: 0,
      caixa: caixa(),
      falta: { cx: Math.floor(e.x / 16), cz: Math.floor(e.z / 16) },
    };
  }
}

/** A fonte em (x, y, z) está do lado de dentro? Sem altura, vale pela coluna. */
export function dentroDaRegiao(r: RegiaoAbrigo | null, x: number, y: number | undefined, z: number): boolean {
  if (!r) return false;
  if (!r.colunas.has(chaveColuna(Math.floor(x), Math.floor(z)))) return false;
  if (y === undefined) return true;
  return y >= r.piso && y <= r.teto;
}

// ------------------------------------------------------------------ quando medir

/** Depois de um `fora` por tamanho, só se espalha de novo depois de andar tantos blocos. */
export const ESPERA_TAMANHO = 4;

export interface OpcoesAbrigo {
  leitor: LeitorAbrigo;
  /** A versão das edições do chunk (abrir a porta muda a do chunk dela). */
  versaoDoChunk: (cx: number, cz: number) => number;
  /** O chunk já está guardado (para medir de novo quando o que faltou chega). */
  tem: (cx: number, cz: number) => boolean;
  regra?: RegraAbrigo;
  /** Os lugares prontos sem porta que fecha (D1), pelo plano (`lugaresProntos`). */
  pronto?: (x: number, y: number, z: number) => LugarPronto | null;
  /** Antes de cada medida (o leitor esquece os chunks guardados da medida anterior). */
  antesDeMedir?: () => void;
}

export interface Abrigo {
  /**
   * Cada quadro. `apoiado`: em pé no chão, sentado, deitado ou na água (no ar, não mede).
   * Devolve o estado de agora.
   */
  quadro(pes: { x: number; y: number; z: number }, apoiado: boolean): EstadoAbrigo;
  /** Teleporte, troca de mundo, carrinho: esquece a região e mede de novo no chão. */
  zerar(): void;
  readonly estado: EstadoAbrigo;
  readonly regiao: RegiaoAbrigo | null;
  readonly ultima: MedidaAbrigo | null;
  /** Quantas medidas já fez (testes). */
  readonly medidas: number;
  dentro(x: number, y: number | undefined, z: number): boolean;
}

export function criarAbrigo(op: OpcoesAbrigo): Abrigo {
  const regra = op.regra ?? REGRA_ABRIGO;
  let estado: EstadoAbrigo = 'fora';
  let regiao: RegiaoAbrigo | null = null;
  let ultima: MedidaAbrigo | null = null;
  let medidas = 0;
  let celula: [number, number, number] | null = null;
  /** Onde a última medida aconteceu (a espera do tamanho conta daqui). */
  let ondeMediu: [number, number] | null = null;
  let versoes: number[] = [];
  let caixaChunks: [number, number, number, number] | null = null;

  function versoesMudaram(): boolean {
    if (!caixaChunks) return false;
    const [cx0, cz0, cx1, cz1] = caixaChunks;
    let i = 0;
    for (let cx = cx0; cx <= cx1; cx++)
      for (let cz = cz0; cz <= cz1; cz++) if (op.versaoDoChunk(cx, cz) !== versoes[i++]) return true;
    return false;
  }

  function medir(x: number, y: number, z: number): void {
    medidas++;
    op.antesDeMedir?.();
    const m = medirAbrigo(op.leitor, { x, y, z }, regra, op.pronto);
    ultima = m;
    ondeMediu = [x, z];
    if (m.estado === 'semMedida') {
      caixaChunks = null;
      return;
    }
    estado = m.estado;
    regiao = m.regiao;
    const c = m.caixa;
    caixaChunks = [Math.floor(c.x0 / 16), Math.floor(c.z0 / 16), Math.floor(c.x1 / 16), Math.floor(c.z1 / 16)];
    versoes = [];
    for (let cx = caixaChunks[0]; cx <= caixaChunks[2]; cx++)
      for (let cz = caixaChunks[1]; cz <= caixaChunks[3]; cz++) versoes.push(op.versaoDoChunk(cx, cz));
  }

  return {
    quadro(pes, apoiado) {
      if (!apoiado) return estado;
      // (sem criar objeto por quadro)
      const cx = Math.floor(pes.x);
      const cy = Math.floor(pes.y + 1e-3);
      const cz = Math.floor(pes.z);
      const mudouCelula = !celula || cx !== celula[0] || cy !== celula[1] || cz !== celula[2];
      if (!celula) celula = [cx, cy, cz];
      else {
        celula[0] = cx;
        celula[1] = cy;
        celula[2] = cz;
      }
      if (ultima?.estado === 'semMedida') {
        // (mede de novo quando o chunk que faltou chega, ou quando anda)
        const f = ultima.falta!;
        if (mudouCelula || op.tem(f.cx, f.cz)) medir(pes.x, pes.y, pes.z);
        return estado;
      }
      const mundoMudou = versoesMudaram();
      if (!ultima || mundoMudou) {
        medir(pes.x, pes.y, pes.z);
        return estado;
      }
      if (!mudouCelula) return estado;
      if (ultima.motivo === 'tamanho' && ondeMediu) {
        const andou = Math.hypot(pes.x - ondeMediu[0], pes.z - ondeMediu[1]);
        if (andou < ESPERA_TAMANHO) return estado;
      }
      medir(pes.x, pes.y, pes.z);
      return estado;
    },
    zerar() {
      estado = 'fora';
      regiao = null;
      ultima = null;
      celula = null;
      ondeMediu = null;
      caixaChunks = null;
      versoes = [];
    },
    get estado() {
      return estado;
    },
    get regiao() {
      return regiao;
    },
    get ultima() {
      return ultima;
    },
    get medidas() {
      return medidas;
    },
    dentro: (x, y, z) => dentroDaRegiao(regiao, x, y, z),
  };
}
