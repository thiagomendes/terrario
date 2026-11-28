import {
  ALGODAO_DOCE,
  BEIJINHO,
  BRIGADEIRO,
  CAJUZINHO,
  CHOCOLATE_QUENTE,
  POCAO_UVA,
  SURPRESA_UVA,
  SACOLA_VAZIA,
  SACOLA_DOCES,
  LAMPIOES_CARINHA,
  INSTRUMENTOS_BANDA,
  CACHORRO_QUENTE,
  COLHER_PEDREIRO,
  CUBO_CORES,
  FATIA_BOLO,
  FENO,
  FITA_VIDEO,
  IOIO,
  PELUCIA,
  PIAO,
  SUCO,
  VITAMINA,
  itemNoMundo,
} from './exclusivos';
import type { EstiloMundo } from '../temas/tipos';
import { registrarItem, todosItens, type DefItem, type TipoFerramenta } from './itens';
import { Bloco } from '../world/blocks';
import { registrarDesenho } from '../art/itens';

/** Níveis de material das ferramentas. */
export const NIVEIS = [
  {
    id: 'madeira',
    nome: 'de madeira',
    nivel: 1,
    dur: 60,
    vel: 2,
    dano: 4,
    cor: '#a07a4c',
    cor2: '#7a5432',
  },
  {
    id: 'pedra',
    nome: 'de pedra',
    nivel: 2,
    dur: 130,
    vel: 4,
    dano: 5,
    cor: '#8a8a90',
    cor2: '#626268',
  },
  {
    id: 'cobre',
    nome: 'de cobre',
    nivel: 3,
    dur: 200,
    vel: 5,
    dano: 5,
    cor: '#e08a55',
    cor2: '#b0602e',
  },
  {
    id: 'ferro',
    nome: 'de ferro',
    nivel: 4,
    dur: 250,
    vel: 6,
    dano: 6,
    cor: '#dcdce2',
    cor2: '#a8a8b0',
  },
  {
    id: 'cristal',
    nome: 'de cristal',
    nivel: 5,
    dur: 1500,
    vel: 8,
    dano: 8,
    cor: '#55e6d6',
    cor2: '#1fa8a0',
  },
] as const;

const TIPOS: Record<TipoFerramenta, string> = {
  picareta: 'Picareta',
  machado: 'Machado',
  pa: 'Pá',
  espada: 'Espada',
  enxada: 'Enxada',
};

const CABO = '#6b4423';

/** Formas das ferramentas (16x16): * = material, c = cabo, k = contorno. */
const FORMAS: Record<TipoFerramenta, string[]> = {
  enxada: [
    '................',
    '....kkkkkk......',
    '...k******k.....',
    '...k***kkck.....',
    '....kkk.kck.....',
    '.......kck......',
    '......kck.......',
    '......kck.......',
    '.....kck........',
    '.....kck........',
    '....kck.........',
    '....kck.........',
    '...kck..........',
    '...kck..........',
    '..kk............',
    '................',
  ],
  picareta: [
    '................',
    '...kkkkkkkk.....',
    '..k********k....',
    '.k***kkkk***k...',
    '.k**k.kck.k**k..',
    '.kkk..kck..kkk..',
    '......kck.......',
    '.....kck........',
    '.....kck........',
    '....kck.........',
    '....kck.........',
    '...kck..........',
    '...kck..........',
    '..kck...........',
    '..kk............',
    '................',
  ],
  machado: [
    '................',
    '.......kkk......',
    '......k***k.....',
    '.....k****kk....',
    '.....k***kck....',
    '......k*kck.....',
    '.......kck......',
    '......kck.......',
    '......kck.......',
    '.....kck........',
    '.....kck........',
    '....kck.........',
    '....kck.........',
    '...kck..........',
    '...kk...........',
    '................',
  ],
  pa: [
    '................',
    '..........kkk...',
    '.........k***k..',
    '........k****k..',
    '........k***k...',
    '.........kckk...',
    '........kck.....',
    '.......kck......',
    '......kck.......',
    '.....kck........',
    '....kck.........',
    '...kck..........',
    '..kck...........',
    '.kck............',
    '.kk.............',
    '................',
  ],
  espada: [
    '............kkk.',
    '...........k**k.',
    '..........k**k..',
    '.........k**k...',
    '........k**k....',
    '.......k**k.....',
    '......k**k......',
    '.kk..k**k.......',
    '.k*kk**k........',
    '..k***k.........',
    '...kck..........',
    '..kckk*k........',
    '.kck..kk........',
    'kck.............',
    'kk..............',
    '................',
  ],
};

function desenhoFerramenta(tipo: TipoFerramenta, cor: string, cor2: string) {
  return {
    paleta: { k: '#1d1610', c: CABO, '*': cor, '#': cor2 },
    linhas: FORMAS[tipo].map((l, y) =>
      [...l].map((ch, x) => (ch === '*' && (x + y) % 3 === 0 ? '#' : ch)).join(''),
    ),
  };
}

/** Desenhos de itens simples (16x16). */
const SIMPLES: Record<
  string,
  {
    nome: string;
    tipo: 'material' | 'comida';
    paleta: Record<string, string>;
    linhas: string[];
    comida?: [number, number];
    /** Bloco que o item planta ao ser usado (sementes). */
    bloco?: number;
  }
> = {
  graveto: {
    nome: 'Graveto',
    tipo: 'material',
    paleta: { k: '#2a1c10', c: '#8a5c32', C: '#a87442' },
    linhas: [
      '................',
      '...........kk...',
      '..........kCk...',
      '.........kCck...',
      '........kCck....',
      '.......kCck.....',
      '......kCck......',
      '.....kCck.......',
      '....kCck........',
      '...kCck.........',
      '..kCck..........',
      '..kck...........',
      '..kk............',
      '................',
      '................',
      '................',
    ],
  },
  carvao: {
    nome: 'Carvão',
    tipo: 'material',
    paleta: { k: '#0c0c0e', a: '#26262c', b: '#3a3a42', w: '#6a6a74' },
    linhas: [
      '................',
      '................',
      '.....kkkkk......',
      '....kaabwak.....',
      '...kabbaaaak....',
      '..kaabbaaabak...',
      '..kabaaaabbak...',
      '..kaaaabbaaak...',
      '..kabbaaaaak....',
      '...kaaabbaak....',
      '....kaaaaak.....',
      '.....kkkkk......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  luzita: {
    nome: 'Luzita',
    tipo: 'material',
    paleta: { k: '#0b3a36', a: '#1fa8a0', b: '#2cc8bd', w: '#9ff6ea' },
    linhas: [
      '................',
      '.......kk.......',
      '......kwbk......',
      '.....kwbbak.....',
      '....kwbbbaak....',
      '...kwbbbbaaak...',
      '..kbbbbbbaaaak..',
      '...kbbbbaaaak...',
      '....kbbbaaak....',
      '.....kbbaak.....',
      '......kbak......',
      '.......kk.......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  maca: {
    nome: 'Maçã',
    tipo: 'comida',
    comida: [4, 2.4],
    paleta: { k: '#3a0a0a', r: '#c8202a', R: '#e84a4a', w: '#ffb0b0', g: '#3d7a2c', c: '#5a3a1a' },
    linhas: [
      '................',
      '.......c........',
      '.......cgg......',
      '....kkkcgkk.....',
      '...kRRrrrrrk....',
      '..kRwRrrrrrrk...',
      '..kRRrrrrrrrk...',
      '..krrrrrrrrrk...',
      '..krrrrrrrrrk...',
      '..krrrrrrrrrk...',
      '...krrrrrrrk....',
      '....krrkrrk.....',
      '.....kk.kk......',
      '................',
      '................',
      '................',
    ],
  },
  frutinhas: {
    nome: 'Frutinhas',
    tipo: 'comida',
    comida: [2, 0.4],
    paleta: { k: '#3a0a14', r: '#c2183a', R: '#ff5a7a', g: '#3d7a2c' },
    linhas: [
      '................',
      '................',
      '......gg..gg....',
      '.......g.g......',
      '....kk..g..kk...',
      '...kRrk.g.kRrk..',
      '...krrk.g.krrk..',
      '....kk..g..kk...',
      '......kkgkk.....',
      '.....kRrrrk.....',
      '.....krrrrk.....',
      '......kkkk......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  carne_crua: {
    nome: 'Carne crua',
    tipo: 'comida',
    comida: [3, 1.8],
    paleta: { k: '#3a0a0a', r: '#d0504a', R: '#e8807a', w: '#f4e0d0' },
    linhas: [
      '................',
      '................',
      '....kkkkkk......',
      '...kRRrrrrk.....',
      '..kRrrrrrrrk....',
      '..krrrwwrrrrk...',
      '..krrwwwwrrrk...',
      '..krrrwwrrrrk...',
      '...krrrrrrrk....',
      '....kkrrrrk.....',
      '......kwwk......',
      '......kwwk......',
      '.......kk.......',
      '................',
      '................',
      '................',
    ],
  },
  carne_assada: {
    nome: 'Carne assada',
    tipo: 'comida',
    comida: [8, 12.8],
    paleta: { k: '#2a1206', r: '#8a4a22', R: '#b06a32', w: '#f4e0d0' },
    linhas: [
      '................',
      '................',
      '....kkkkkk......',
      '...kRRrrrrk.....',
      '..kRrrrrrrrk....',
      '..krrrRRrrrrk...',
      '..krrRRRRrrrk...',
      '..krrrRRrrrrk...',
      '...krrrrrrrk....',
      '....kkrrrrk.....',
      '......kwwk......',
      '......kwwk......',
      '.......kk.......',
      '................',
      '................',
      '................',
    ],
  },
  peixe_cru: {
    nome: 'Peixe cru',
    tipo: 'comida',
    comida: [2, 0.4],
    paleta: { k: '#0a1a2a', a: '#5a9ac8', b: '#8ac0e0', w: '#ffffff' },
    linhas: [
      '................',
      '................',
      '................',
      '......kkkk......',
      '....kkbbbbkk..kk',
      '...kbbbbbbbbkkak',
      '..kwkbbbbbbbbaak',
      '..kbbbbbbbbbbaak',
      '...kaaaaaaaakkak',
      '....kkaaaakk..kk',
      '......kkkk......',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  peixe_assado: {
    nome: 'Peixe assado',
    tipo: 'comida',
    comida: [6, 9.6],
    paleta: { k: '#2a1206', a: '#a0602a', b: '#c88a4a', w: '#ffffff' },
    linhas: [
      '................',
      '................',
      '................',
      '......kkkk......',
      '....kkbbbbkk..kk',
      '...kbbbbbbbbkkak',
      '..kwkbbbbbbbbaak',
      '..kbbbbbbbbbbaak',
      '...kaaaaaaaakkak',
      '....kkaaaakk..kk',
      '......kkkk......',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  ensopado: {
    nome: 'Ensopado de cogumelo',
    tipo: 'comida',
    comida: [6, 7.2],
    paleta: { k: '#2a1a10', t: '#8a5c32', T: '#a87442', s: '#c88a5a', c: '#45d0bc' },
    linhas: [
      '................',
      '................',
      '................',
      '................',
      '..kkkkkkkkkkkk..',
      '.ksscsssscssssk.',
      '.kTsssscssssTTk.',
      '..kTTTTTTTTTTk..',
      '..ktTTTTTTTTtk..',
      '...ktttttttk....',
      '....kkkkkkkk....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  // spec 013: plantio
  semente_trigo: {
    nome: 'Semente de trigo',
    tipo: 'material',
    bloco: Bloco.TRIGO_0,
    paleta: { k: '#4a3410', a: '#d8b45a', b: '#f0d488', g: '#7fae4a' },
    linhas: [
      '................',
      '................',
      '................',
      '.......kk.......',
      '......kbak......',
      '...kk.kaak......',
      '..kbak.kk..kk...',
      '..kaak....kbak..',
      '...kk.kk..kaak..',
      '.....kbak..kk...',
      '.....kaak.......',
      '......kk..kk....',
      '.........kbak...',
      '.........kaak...',
      '..........kk....',
      '................',
    ],
  },
  semente_milho: {
    nome: 'Semente de milho',
    tipo: 'material',
    bloco: Bloco.MILHO_0,
    paleta: { k: '#5a3a08', a: '#f0b428', b: '#ffd860' },
    linhas: [
      '................',
      '................',
      '................',
      '....kkk.........',
      '...kbaak..kkk...',
      '...kaaak.kbaak..',
      '....kkk..kaaak..',
      '..........kkk...',
      '.....kkk........',
      '....kbaak..kkk..',
      '....kaaak.kbaak.',
      '.....kkk..kaaak.',
      '...........kkk..',
      '................',
      '................',
      '................',
    ],
  },
  semente_abobora: {
    nome: 'Semente de abóbora',
    tipo: 'material',
    bloco: Bloco.ABOBOREIRA_0,
    paleta: { k: '#5a4a28', a: '#efe2b8', b: '#fff8e0' },
    linhas: [
      '................',
      '................',
      '................',
      '......kk........',
      '.....kbak.......',
      '.....kaak...kk..',
      '.....kaak..kbak.',
      '......kk...kaak.',
      '...kk......kaak.',
      '..kbak......kk..',
      '..kaak..kk......',
      '..kaak.kbak.....',
      '...kk..kaak.....',
      '.......kaak.....',
      '........kk......',
      '................',
    ],
  },
  trigo: {
    nome: 'Trigo',
    tipo: 'material',
    paleta: { k: '#5a3e10', a: '#d9a83a', b: '#f2cf6a', c: '#b8892a' },
    linhas: [
      '................',
      '.....k...k......',
      '....kbk.kbk.k...',
      '....kak.kak.kbk.',
      '....kbk.kbk.kak.',
      '....kak.kak.kbk.',
      '.....kc.kc..kak.',
      '.....kc.kc.kc...',
      '......kckckc....',
      '.......kcck.....',
      '........kc......',
      '.......kcck.....',
      '......kc..ck....',
      '......kc..ck....',
      '.....kk....kk...',
      '................',
    ],
  },
  milho: {
    nome: 'Milho',
    tipo: 'material',
    paleta: { k: '#4a3608', a: '#f0b428', b: '#ffd860', g: '#6aa83a', G: '#8cc85a' },
    linhas: [
      '................',
      '.........kk.....',
      '........kbak....',
      '.......kbabak...',
      '.......kababkk..',
      '......kbabak....',
      '......kababkk...',
      '.....kbabak.....',
      '....kGababkk....',
      '...kGgbak.......',
      '..kGgGgk........',
      '..kgGgk.........',
      '.kGgk...........',
      '.kgk............',
      '.kk.............',
      '................',
    ],
  },
  pao: {
    nome: 'Pão',
    tipo: 'comida',
    comida: [5, 6],
    paleta: { k: '#4a2a0a', a: '#c8843a', b: '#e0a454', w: '#f6d49a' },
    linhas: [
      '................',
      '................',
      '................',
      '................',
      '....kkkkkkkk....',
      '..kkbwbbwbbwkk..',
      '.kbbwbbwbbwbbbk.',
      '.kaabbbbbbbbaak.',
      '.kaaaaaaaaaaaak.',
      '..kkaaaaaaaakk..',
      '....kkkkkkkk....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  pipoca: {
    nome: 'Pipoca',
    tipo: 'comida',
    comida: [3, 1.8],
    paleta: { k: '#3a2a20', w: '#fffaf0', W: '#f6e8c4', r: '#e8463c', R: '#ffffff' },
    linhas: [
      '................',
      '.....kk.kk......',
      '....kwWkwWk.....',
      '...kwWwkWwWk....',
      '..kWwWwWwWwk....',
      '..kwWwWwWwWwk...',
      '...krRrRrRrk....',
      '...kRrRrRrRk....',
      '...krRrRrRrk....',
      '....kRrRrRk.....',
      '....krRrRrk.....',
      '....kRrRrRk.....',
      '.....kkkkk......',
      '................',
      '................',
      '................',
    ],
  },
  ovo: {
    nome: 'Ovo',
    tipo: 'material',
    paleta: { k: '#5a4a38', a: '#f2e6d0', b: '#fffaf0', c: '#d8c8aa' },
    linhas: [
      '................',
      '................',
      '................',
      '.......kk.......',
      '......kbak......',
      '.....kbbaak.....',
      '....kbbaaaak....',
      '....kbaaaaak....',
      '....kaaaaaak....',
      '....kaaaaack....',
      '.....kaaackk....',
      '......kkkk......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  ovo_cozido: {
    nome: 'Ovo cozido',
    tipo: 'comida',
    comida: [4, 4],
    paleta: { k: '#5a4a38', w: '#fffaf0', W: '#ece4d4', y: '#ffc23a', Y: '#ffdc70' },
    linhas: [
      '................',
      '................',
      '................',
      '................',
      '.....kkkkkk.....',
      '...kkwwwwwwkk...',
      '..kwwwkkkkwwwk..',
      '..kwwkYyyykwwk..',
      '..kwwkyyyykwWk..',
      '..kwwwkkkkwwWk..',
      '...kkwwwwWWkk...',
      '.....kkkkkk.....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  torta_abobora: {
    nome: 'Torta de abóbora',
    tipo: 'comida',
    comida: [8, 4.8],
    paleta: { k: '#3a1a08', a: '#e48828', b: '#f0a040', c: '#d9b06a', C: '#c09050' },
    linhas: [
      '................',
      '................',
      '................',
      '....kkkkkkkk....',
      '..kkaabaaabakk..',
      '.kabaaaabaaaabk.',
      '.kcCcCcCcCcCcCk.',
      '.kCcCcCcCcCcCck.',
      '..kkkkkkkkkkkk..',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  fibra: {
    nome: 'Fibra vegetal',
    tipo: 'material',
    paleta: { k: '#1a2a10', g: '#6a9a3a', G: '#8aba4a' },
    linhas: [
      '................',
      '................',
      '...k......k.....',
      '...gk....kG.....',
      '....gk..kG......',
      '....gGkkGg......',
      '.....gGGg.......',
      '.....GgGg.......',
      '....gG..gG......',
      '...gG....gG.....',
      '..kk......kk....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  tijolo: {
    nome: 'Tijolo',
    tipo: 'material',
    paleta: { k: '#3a140c', a: '#a85444', b: '#c46a56' },
    linhas: [
      '................',
      '................',
      '................',
      '................',
      '....kkkkkkkkk...',
      '...kbbbbbbbbak..',
      '..kbbbbbbbbaak..',
      '..kaaaaaaaaaak..',
      '..kaaaaaaaaak...',
      '..kkkkkkkkkk....',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
};

function bruto(cor: string, cor2: string) {
  return {
    paleta: { k: '#1d1a18', a: cor, b: cor2, s: '#7a7a80' },
    linhas: [
      '................',
      '................',
      '......kkkk......',
      '....kksaabkk....',
      '...ksaabbaask...',
      '..ksabbaasabbk..',
      '..kaabssabbaak..',
      '..ksaabbaassak..',
      '...kabbaasaak...',
      '....kksaabkk....',
      '......kkkk......',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  };
}
function lingote(cor: string, cor2: string, cor3: string) {
  return {
    paleta: { k: '#1d1a18', a: cor, b: cor2, w: cor3 },
    linhas: [
      '................',
      '................',
      '................',
      '................',
      '.....kkkkkkk....',
      '....kwwwwwwbk...',
      '...kwaaaaaabk...',
      '..kaaaaaaabk....',
      '..kbbbbbbbk.....',
      '..kkkkkkkk......',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  };
}

/**
 * Spec 027 (T14): o docinho na forminha de papel pregueada (o ícone; na mão vão os três). `topo`:
 * o cravo do beijinho, o amendoim do cajuzinho ou a uva roxa da surpresa de uva.
 */
function docinho(
  cores: { k: string; b: string; B: string; d: string; t: string },
  topo?: 'cravo' | 'amendoim' | 'uva',
) {
  const linhas = [
    '................',
    '................',
    '......kkkk......',
    '....kkBBbbkk....',
    '...kBBtbbtbbk...',
    '..kBbbbbbbbtdk..',
    '..kbtbbbbtbbdk..',
    '..kbbbbtbbbbdk..',
    '..kdbbbbbbbddk..',
    '.kkkddddddddkkk.',
    '.kfFfFfFfFfFfFk.',
    '..kfFfFfFfFfFk..',
    '..kfFfFfFfFfFk..',
    '...kFfFfFfFfk...',
    '....kkkkkkkk....',
    '................',
  ];
  if (topo === 'cravo') linhas[1] = '.......cc.......';
  if (topo === 'amendoim') linhas[1] = '......ccc.......';
  if (topo === 'uva') {
    linhas[0] = '........g.......';
    linhas[1] = '......cccc......';
  }
  const c = topo === 'cravo' ? '#4a2a18' : topo === 'amendoim' ? '#c88a4a' : '#7a3ea8';
  return { paleta: { ...cores, f: '#f6ecdc', F: '#e0cfb4', c, g: '#5f8a34' }, linhas };
}

/** Spec 027 (T14): as comidas das barracas da festa (só da Noite das Fantasias). */
function registrarComidasDaFesta(): void {
  const doces: [string, string, Parameters<typeof docinho>[0], Parameters<typeof docinho>[1]][] = [
    [BRIGADEIRO, 'Brigadeiro', { k: '#2a160e', b: '#5a3424', B: '#7e5038', d: '#3e2216', t: '#ff9a3a' }, undefined],
    [BEIJINHO, 'Beijinho', { k: '#7a6a52', b: '#fbf3e6', B: '#ffffff', d: '#e0d4bf', t: '#e8dcc6' }, 'cravo'],
    [CAJUZINHO, 'Cajuzinho', { k: '#6a3a16', b: '#e0904a', B: '#f0b070', d: '#b86a30', t: '#c07838' }, 'amendoim'],
    [SURPRESA_UVA, 'Surpresa de uva', { k: '#7a6a52', b: '#fbf3e6', B: '#ffffff', d: '#e0d4bf', t: '#efe6d4' }, 'uva'],
  ];
  for (const [id, nome, cores, topo] of doces) {
    registrarItem({ id, nome, tipo: 'comida', pilha: 16, comida: { fome: 3, saturacao: 2 } });
    registrarDesenho(id, docinho(cores, topo));
  }
  registrarItem({ id: CHOCOLATE_QUENTE, nome: 'Chocolate quente', tipo: 'comida', pilha: 16, comida: { fome: 4, saturacao: 3 } });
  registrarDesenho(CHOCOLATE_QUENTE, {
    paleta: { k: '#5a3420', c: '#5a3020', C: '#7a4a30', m: '#f2a24a', M: '#ffc27a', d: '#c87a2a', w: '#ffffff' },
    linhas: [
      '................',
      '....w...w.......',
      '.....w...w......',
      '....w...w.......',
      '..kkkkkkkkkk....',
      '..kccCccccck....',
      '..kmmmmmmmmkkk..',
      '..kMmmmmmmmk.k..',
      '..kMmmmmmmmk.k..',
      '..kMmmmmmmmkkk..',
      '..kMmmmmmmmk....',
      '..kMmmmmmmdk....',
      '...kddddddk.....',
      '....kkkkkk......',
      '................',
      '................',
    ],
  });
  registrarItem({ id: POCAO_UVA, nome: 'Poção de uva', tipo: 'comida', pilha: 16, comida: { fome: 3, saturacao: 2 } });
  // (portão da parte 2: o vidrinho redondo de rolha, igual ao da mão; o copinho de canudo lia
  // como picolé ou vela)
  registrarDesenho(POCAO_UVA, {
    paleta: { k: '#4a2a6e', g: '#e8eef8', p: '#8a4ec8', P: '#c49af0', q: '#6a32a0', b: '#b07a48', B: '#7a4e2a', d: '#e8b23a' },
    linhas: [
      '......bbbb......',
      '......bBBb......',
      '.....kkkkkk.....',
      '......kggk......',
      '.....kddddk.....',
      '......kggk......',
      '....kkggggkk....',
      '...kggggggggk...',
      '..kppppppppppk..',
      '..kpPPpppppppk..',
      '..kpPpppppppqk..',
      '..kpppppppppqk..',
      '...kppppppppk...',
      '....kqqqqqqk....',
      '.....kkkkkk.....',
      '................',
    ],
  });
}

/**
 * Spec 027 (T18): as coisas das missões da festa. A sacola de doces da n1 (lilás, com a abóbora
 * sorridente estampada; a cheia com o brigadeiro, o beijinho e o cajuzinho espiando pela boca) e
 * os três lampiões de carinha da n4 (todos de olhos redondos e acesos: o sorriso, a língua de
 * fora e a piscadinha).
 */
function registrarCoisasDasMissoesDaFesta(): void {
  const corpo = [
    '..kkkkkkkkkkkk..',
    '..kPpppppppppk..',
    '..kPppppgppppk..',
    '..kPppoooopppk..',
    '..kPpofoofoppk..',
    '..kPpoooooopqk..',
    '..kPpofoofopqk..',
    '..kPpooffoopqk..',
    '..kPppppppppqk..',
    '..kqqqqqqqqqqk..',
    '..kkkkkkkkkkkk..',
    '................',
  ];
  const cores = {
    k: '#4a2a6e',
    p: '#9a6ad8',
    P: '#b892ea',
    q: '#7a4ab8',
    h: '#ff9a3a',
    o: '#ff9a3a',
    f: '#4a2a18',
    g: '#5f8a34',
    b: '#5a3424',
    t: '#ff9a3a',
    w: '#fbf3e6',
    c: '#e0904a',
  };
  registrarItem({ id: SACOLA_VAZIA, nome: 'Sacola vazia', tipo: 'material', pilha: 1 });
  registrarDesenho(SACOLA_VAZIA, {
    paleta: cores,
    linhas: ['................', '.....hhhhhh.....', '....h......h....', '....h......h....', ...corpo],
  });
  registrarItem({ id: SACOLA_DOCES, nome: 'Sacola de doces', tipo: 'comida', pilha: 8, comida: { fome: 2, saturacao: 1 } });
  registrarDesenho(SACOLA_DOCES, {
    paleta: cores,
    linhas: ['................', '...bb..ww..cc...', '..btbbwwwwcccc..', '..bbbbwwwwcccc..', ...corpo],
  });
  // os lampiões de carinha: a abóbora redonda com o rosto aceso
  const lampiao = (olhos: [string, string], boca: [string, string]) => [
    '................',
    '.......gk.......',
    '.......gk.......',
    '....kkkkkkkk....',
    '...koOoodoOok...',
    '..koOooodooOok..',
    `..k${olhos[0]}k..`,
    `..k${olhos[1]}k..`,
    `..k${'o'.repeat(10)}k..`,
    `..k${boca[0]}k..`,
    `..k${boca[1]}k..`,
    '..kdoooooooodk..',
    '...kdoooooodk...',
    '....kkkkkkkk....',
    '................',
    '................',
  ];
  const paleta = { k: '#7a3a10', o: '#ff9a3a', O: '#ffb86a', d: '#e07a20', y: '#ffd84a', g: '#5f8a34', r: '#ff7aa8' };
  const rostos: [string, [string, string], [string, string]][] = [
    ['Lampião sorridente', ['ooyyooyyoo', 'ooyyooyyoo'], ['oyooooooyo', 'ooyyyyyyoo']],
    ['Lampião de língua de fora', ['ooyyooyyoo', 'ooyyooyyoo'], ['oyyyyyyyyo', 'oooorroooo']],
    ['Lampião piscando', ['ooooooyyoo', 'ooyyooyyoo'], ['oyooooooyo', 'ooyyyyyyoo']],
  ];
  rostos.forEach(([nome, olhos, boca], i) => {
    registrarItem({ id: LAMPIOES_CARINHA[i], nome, tipo: 'material', pilha: 1 });
    registrarDesenho(LAMPIOES_CARINHA[i], { paleta, linhas: lampiao(olhos, boca) });
  });
  // parte 2 (T29): os instrumentos da banda da n8 (a paleta do mundo: roxo, laranja, musgo e
  // dourado; nunca na ordem do arco-íris)
  const [PANDEIRO, CHOCALHO, XILOFONE] = INSTRUMENTOS_BANDA;
  registrarItem({ id: PANDEIRO, nome: 'Pandeiro', tipo: 'material', pilha: 1 });
  registrarDesenho(PANDEIRO, {
    paleta: { k: '#4a2a14', m: '#c8863a', p: '#f4ead8', d: '#ffd45a', r: '#8a4fc8' },
    linhas: [
      '................',
      '.....kkkkkk.....',
      '...kkmmmmmmkk...',
      '..kmdppppppdmk..',
      '..kmppppppppmk..',
      '.kmdpppppppppmk.',
      '.kmppprrrppppmk.',
      '.kmppprrrppppmk.',
      '.kmdpppppppppmk.',
      '..kmppppppppmk..',
      '..kmdppppppdmk..',
      '...kkmmmmmmkk...',
      '.....kkkkkk.....',
      '................',
      '................',
      '................',
    ],
  });
  registrarItem({ id: CHOCALHO, nome: 'Chocalho de abóbora', tipo: 'material', pilha: 1 });
  registrarDesenho(CHOCALHO, {
    paleta: { k: '#7a3a10', o: '#ff9a3a', O: '#ffb86a', y: '#ffd84a', g: '#5f8a34', m: '#8a5a2a' },
    linhas: [
      '.......g........',
      '......gg........',
      '....kkkkkk......',
      '...kOooooOk.....',
      '..kOoyoyooOk....',
      '..koooooooook...',
      '..kooyyyyoook...',
      '..kOoooooooOk...',
      '...kOooooOkk....',
      '....kkkkkkm.....',
      '..........mm....',
      '...........mm...',
      '............mm..',
      '.............m..',
      '................',
      '................',
    ],
  });
  registrarItem({ id: XILOFONE, nome: 'Xilofone', tipo: 'material', pilha: 1 });
  registrarDesenho(XILOFONE, {
    paleta: { k: '#3a2416', r: '#8a4fc8', o: '#ff9a3a', g: '#6b7444', d: '#e8b83a', m: '#8a5a2a', w: '#f4ead8' },
    linhas: [
      '................',
      '................',
      '..rr............',
      '..rr.oo.........',
      '..rr.oo.gg......',
      '..rr.oo.gg.dd...',
      '..rr.oo.gg.dd.rr',
      '..rr.oo.gg.dd.rr',
      '..rr.oo.gg.dd.rr',
      '.mmmmmmmmmmmmmmm',
      '.m.............m',
      '.m.....w.......m',
      '......w.........',
      '.....w..........',
      '................',
      '................',
    ],
  });
}

let registrado = false;

/** Registra materiais, ferramentas e comidas (idempotente). */
export function registrarCatalogo(): void {
  if (registrado) return;
  registrado = true;
  for (const [id, d] of Object.entries(SIMPLES)) {
    registrarItem({
      id,
      nome: d.nome,
      tipo: d.tipo,
      pilha: 64,
      ...(d.comida ? { comida: { fome: d.comida[0], saturacao: d.comida[1] } } : {}),
      ...(d.bloco !== undefined ? { bloco: d.bloco } : {}),
    });
    registrarDesenho(id, { paleta: d.paleta, linhas: d.linhas });
  }
  // spec 014: a colher de pedreiro da Cidade Grande (enche a obra sem gastar material)
  registrarItem({ id: COLHER_PEDREIRO, nome: 'Colher de pedreiro', tipo: 'ferramenta', pilha: 1 });
  registrarDesenho(COLHER_PEDREIRO, {
    paleta: { k: '#22242a', w: '#cfd3da', W: '#eef1f5', b: '#6a6e76', c: '#b07a4f', C: '#d09a68' },
    linhas: [
      '................',
      '.........kk.....',
      '........kWwk....',
      '.......kWwwwk...',
      '......kWwwwwwk..',
      '.....kWwwwwwwwk.',
      '......kwwwwwwk..',
      '.......kwwwwk...',
      '........kwwk....',
      '.......kbkk.....',
      '......kbk.......',
      '.....kCck.......',
      '....kCck........',
      '...kCck.........',
      '...kck..........',
      '....k...........',
    ],
  });
  // spec 026: o cachorro-quente e o suco da barraca do lanche da Vila Neon (só de lá)
  registrarItem({
    id: CACHORRO_QUENTE,
    nome: 'Cachorro-quente',
    tipo: 'comida',
    pilha: 16,
    comida: { fome: 6, saturacao: 4 },
  });
  registrarDesenho(CACHORRO_QUENTE, {
    paleta: { k: '#3a2416', p: '#e8b067', P: '#f6cf8c', s: '#c8452c', S: '#e46a46', m: '#ffd23d' },
    linhas: [
      '................',
      '................',
      '................',
      '................',
      '..kkkkkkkkkkkk..',
      '.kPPPPPPPPPPPPk.',
      'kSsSsSsSsSsSsSsk',
      'ksmsmsmsmsmsmssk',
      'kSsSsSsSsSsSsSsk',
      '.kpppppppppppk..',
      '..kpppppppppk...',
      '...kkkkkkkkk....',
      '................',
      '................',
      '................',
      '................',
    ],
  });
  registrarItem({
    id: SUCO,
    nome: 'Suco',
    tipo: 'comida',
    pilha: 16,
    comida: { fome: 3, saturacao: 2 },
  });
  registrarDesenho(SUCO, {
    paleta: { k: '#2a2a34', c: '#ff8a2a', C: '#ffb05a', w: '#f4f8ff', r: '#e8302a', y: '#ffe14a' },
    linhas: [
      '..........r.....',
      '.........r......',
      '........r.......',
      '.....kkkrkkk....',
      '.....kwwrwwk....',
      '.....kCCrCCk....',
      '.....kCcrccy....',
      '.....kCcccck....',
      '.....kCcccck....',
      '.....kCcccck....',
      '.....kCcccck....',
      '.....kCcccck....',
      '.....kccccck....',
      '......kkkkk.....',
      '................',
      '................',
    ],
  });
  // spec 026 (parte 2, etapa B): a vitamina da lanchonete, a fita de vídeo da locadora e a
  // lhama de pelúcia das barracas do parque (só da Vila Neon)
  registrarItem({
    id: VITAMINA,
    nome: 'Vitamina',
    tipo: 'comida',
    pilha: 16,
    comida: { fome: 4, saturacao: 3 },
  });
  registrarDesenho(VITAMINA, {
    paleta: { k: '#2a2a34', P: '#ffb0cc', p: '#ff8fb4', w: '#fff6ee', r: '#e8302a', b: '#2f8cff' },
    linhas: [
      '.....r....b.....',
      '.....r...b......',
      '......r..b......',
      '....kkkrkbkk....',
      '....kwwrwbwk....',
      '....kPPPPPPk....',
      '....kPpPPpPk....',
      '.....kPpppk.....',
      '.....kPpppk.....',
      '.....kPpppk.....',
      '......kppk......',
      '......kkkk......',
      '.......kk.......',
      '.....kkkkkk.....',
      '................',
      '................',
    ],
  });
  registrarItem({ id: FITA_VIDEO, nome: 'Fita de vídeo', tipo: 'material', pilha: 16 });
  registrarDesenho(FITA_VIDEO, {
    paleta: { k: '#1c1c24', g: '#3a3944', w: '#f4ecdc', r: '#e8302a', b: '#2f8cff' },
    linhas: [
      '................',
      '................',
      '................',
      '.kkkkkkkkkkkkkk.',
      '.kggggggggggggk.',
      '.kgwwwwwwwwwwgk.',
      '.kgwrrrrbbbbwgk.',
      '.kgwwwwwwwwwwgk.',
      '.kggggggggggggk.',
      '.kgkkkggggkkkgk.',
      '.kgkwkggggkwkgk.',
      '.kgkkkggggkkkgk.',
      '.kggggggggggggk.',
      '.kkkkkkkkkkkkkk.',
      '................',
      '................',
    ],
  });
  registrarItem({ id: PELUCIA, nome: 'Lhama de pelúcia', tipo: 'material', pilha: 1 });
  registrarDesenho(PELUCIA, {
    paleta: { k: '#4a3626', c: '#fff0d2', w: '#ffffff', r: '#e8302a', b: '#2f8cff' },
    linhas: [
      '..k...k.........',
      '.kck.kck........',
      '.kcckcck........',
      '.kcccccck.......',
      '.kckccwwk.......',
      '.kcccccck.......',
      '..krrrrk........',
      '..kcccckkkkkk...',
      '..kcccbbbbbccck.',
      '..kcccbbbbbccck.',
      '..kccccccccccck.',
      '...kcckkkkkcck..',
      '...kck.....kck..',
      '...kck.....kck..',
      '...kkk.....kkk..',
      '................',
    ],
  });
  // spec 026 (parte 3): os brinquedos do baú da Casa anos 80 (o ioiô, o pião e o cubo de cores
  // 2 × 2: três cores, nunca o cubo de marca)
  registrarItem({ id: IOIO, nome: 'Ioiô', tipo: 'material', pilha: 1 });
  registrarDesenho(IOIO, {
    paleta: { k: '#3a1a1a', r: '#e8302a', R: '#ff6a5a', w: '#f6f4ee', b: '#c9a24a' },
    linhas: [
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.....kkkkk......',
      '....kRRrrrk.....',
      '...kRrrrrrrk....',
      '...kwwwwwwwk....',
      '...kwwwkwwwk....',
      '...kwwwwwwwk....',
      '...krrrrrrrk....',
      '....krrrrrk.....',
      '.....kkkkk......',
      '................',
      '................',
      '................',
    ],
  });
  registrarItem({ id: PIAO, nome: 'Pião', tipo: 'material', pilha: 1 });
  registrarDesenho(PIAO, {
    paleta: { k: '#3a2416', r: '#e8302a', c: '#f4ecdc', m: '#a8703c', w: '#ffffff' },
    linhas: [
      '.......kk.......',
      '.......mm.......',
      '....kkkkkkkk....',
      '...krrrrrrrrk...',
      '..kccccccccccck.',
      '..kwrrrrrrrrrrk.',
      '..krrrrrrrrrrrk.',
      '...kccccccccck..',
      '....krrrrrrrk...',
      '.....kccccck....',
      '......krrrk.....',
      '.......kmk......',
      '.......kmk......',
      '........k.......',
      '................',
      '................',
    ],
  });
  registrarItem({ id: CUBO_CORES, nome: 'Cubo de cores', tipo: 'material', pilha: 1 });
  registrarDesenho(CUBO_CORES, {
    paleta: { k: '#1c1c24', r: '#e8302a', y: '#ffd23a', b: '#2f6fd8', R: '#c41e1a', B: '#2456b0' },
    linhas: [
      '................',
      '.....kkkkkk.....',
      '...kkyyykyykk...',
      '..kyyyykyyyyyk..',
      '..kkkkkkkkkkkk..',
      '..krrrkbbkbbBk..',
      '..krrrkbbkbbBk..',
      '..kRRRkbbkbbBk..',
      '..kkkkkkkkkkkk..',
      '..kbbbkrrkrrRk..',
      '..kbbbkrrkrrRk..',
      '..kBBBkrrkrrRk..',
      '..kkkkkkkkkkkk..',
      '................',
      '................',
      '................',
    ],
  });
  // parte 3, etapa B: o feno das lhamas (o fardinho dourado com as duas cintas vermelhas, o mesmo
  // do cartão) e a fatia de bolo de fubá da vovó (comida)
  registrarItem({ id: FENO, nome: 'Feno', tipo: 'material', pilha: 16 });
  registrarDesenho(FENO, {
    paleta: {
      k: '#5a3a22',
      Y: '#f8dc78',
      y: '#f2c94a',
      d: '#c9952a',
      r: '#e8302a',
      R: '#b8241e',
    },
    linhas: [
      '................',
      '....y.....y..y..',
      '..kkkkkkkkkkkk..',
      '.kYYYYrYYYYrYYk.',
      '.kYYYYrYYYYrYYk.',
      '.kyyyyRyyyyRyyk.',
      '.kyddyryyddryyk.',
      '.kyyyyryyyyrdyk.',
      '.kydyyrydyyryyk.',
      '.kyyyyryyyyryyk.',
      '.kyyddryyyyrddk.',
      '.kdyyyryydyryyk.',
      '.kddddRddddRddk.',
      '..kkkkkkkkkkkk..',
      '................',
      '................',
    ],
  });
  registrarItem({
    id: FATIA_BOLO,
    nome: 'Fatia de bolo de fubá',
    tipo: 'comida',
    pilha: 16,
    comida: { fome: 4, saturacao: 3 },
  });
  registrarDesenho(FATIA_BOLO, {
    paleta: {
      k: '#5a3a22',
      c: '#d9902e',
      s: '#fff6e6',
      b: '#b8701e',
      f: '#ffd866',
      h: '#eeb440',
      w: '#f4f8ff',
    },
    linhas: [
      '................',
      '................',
      '...........kk...',
      '........kkkcck..',
      '.....kkkcccccck.',
      '..kkkccscccsccck',
      '.kccccccccccccbk',
      '.kffffffffffffbk',
      '.kfhffffhfffffbk',
      '.kffffhffffhffbk',
      '.kfhfffffhffffbk',
      '.kffffffffffffbk',
      '.kkkkkkkkkkkkkkk',
      'kwwwwwwwwwwwwwwk',
      '.kkkkkkkkkkkkkk.',
      '................',
    ],
  });
  // spec 032: o algodão-doce do parque (comida): a nuvem cor-de-rosa no palito de madeira
  registrarItem({
    id: ALGODAO_DOCE,
    nome: 'Algodão-doce',
    tipo: 'comida',
    pilha: 16,
    comida: { fome: 2, saturacao: 1 },
  });
  registrarDesenho(ALGODAO_DOCE, {
    paleta: {
      k: '#8a3a5e',
      p: '#ffb0d2',
      P: '#ffd2e6',
      q: '#ff8fbf',
      w: '#fff4fa',
      m: '#c8925a',
      M: '#9a6638',
    },
    linhas: [
      '................',
      '.....kkkkk......',
      '...kkPPwPPkk....',
      '..kPPwwPPppPk...',
      '.kPwwPPppPPppk..',
      '.kPPPppPPppqpk..',
      '.kpPPppPpppqqk..',
      '..kppqppppqqk...',
      '...kqqpqqqqk....',
      '....kkqqqkk.....',
      '......kmk.......',
      '......kmk.......',
      '......kMk.......',
      '......kMk.......',
      '......kkk.......',
      '................',
    ],
  });
  registrarComidasDaFesta();
  registrarCoisasDasMissoesDaFesta();
  const metais: [string, string, string, string, string][] = [
    ['cobre', 'Cobre', '#c46e3a', '#e08a55', '#ffc49a'],
    ['ferro', 'Ferro', '#cfab90', '#e2c4a8', '#ffffff'],
    ['ouro', 'Ouro', '#efc33a', '#ffe070', '#fff6c8'],
  ];
  for (const [id, nome, a, b, w] of metais) {
    registrarItem({ id: `${id}_bruto`, nome: `${nome} bruto`, tipo: 'material', pilha: 64 });
    registrarDesenho(`${id}_bruto`, bruto(a, b));
    registrarItem({
      id: `lingote_${id}`,
      nome: `Lingote de ${nome.toLowerCase()}`,
      tipo: 'material',
      pilha: 64,
    });
    registrarDesenho(`lingote_${id}`, lingote(a, b, w));
  }
  for (const n of NIVEIS) {
    for (const tipo of Object.keys(TIPOS) as TipoFerramenta[]) {
      const id = `${tipo}_${n.id}`;
      registrarItem({
        id,
        nome: `${TIPOS[tipo]} ${n.nome}`,
        tipo: 'ferramenta',
        pilha: 1,
        durabilidade: n.dur,
        ferramenta: {
          tipo,
          nivel: n.nivel,
          velocidade: n.vel,
          dano: tipo === 'espada' ? n.dano : Math.ceil(n.dano / 2),
        },
      });
      registrarDesenho(id, desenhoFerramenta(tipo, n.cor, n.cor2));
    }
  }
}

/**
 * Spec 014: os itens do catálogo do criativo neste mundo (o que é só de outro tema não
 * aparece: a Cidade Grande mostra os blocos da cidade; os outros temas, não).
 */
export function itensDoCatalogo(estilo: EstiloMundo): DefItem[] {
  registrarCatalogo();
  return todosItens().filter((d) => itemNoMundo(d.id, estilo));
}
