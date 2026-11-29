/**
 * Esboço da spec 041 "Brincar junto" (só com `?esboco=041`). O `main.ts` importa este arquivo sob
 * demanda: vira um pedaço à parte que o jogo nunca baixa. Sem servidor: os mundos abertos e o
 * "bater na porta" são de mentirinha, mas tudo roda por cima do jogo de verdade (a tela de
 * título, o mundo e os bonecos de verdade, fotografados pelo `fotografarBoneco`).
 *
 * O fluxo, sem uma palavra para a criança ler:
 * 1. **Achar:** na tela de título, o botão "Brincar junto" (dois bonecos de verdade e a luzinha
 *    verde de online) abre "quem está jogando agora": um
 *    cartão grande por mundo aberto, com o brasão do mundo (um bicho e uma cor, como a girafa
 *    laranja), a miniatura do tema e bolinhas sem rosto para quantos brincam lá. Nada que diga
 *    quem é o dono ou quem está lá (decisão do dono); embaixo, o nome pequeno para os adultos.
 * 2. **Pedir:** tocar no cartão faz o boneco da criança bater na porta (a porta com o brasão do
 *    mundo, balançando de leve, e a campainha).
 * 3. **Aceitar:** no mundo do dono, um cartão por cima do jogo com a carinha de quem chegou e
 *    dois botões enormes, só ícone e cor: o verde (a porta se abrindo) e o coral (o ✗).
 * 4. **Respostas:** aceito, a porta se abre e a criança entra; recusado (ou sem resposta), a
 *    porta fechada com um coraçãozinho, gentil, e de volta à lista.
 *
 * O brasão aparece também na bandeirinha do título e num mastro perto do ponto de chegada.
 */
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import { fotografarBoneco } from '../render/fotoBoneco';
import { normalizarAparencia } from '../personagem/aparencia';
import { Bloco, obterBloco } from '../world/blocks';

// ------------------------------------------------------------------ as cores da marca
const NOITE = '#1e2a5a';
const CREME = '#fff8ec';
const MEL = '#f29a0e';
const LILAS = '#9a72de';
const CEU = '#5bb6f0';
/** O verde-água da peça do brincar junto (e o degrau dela). */
const VERDE_AGUA = '#34c4a7';
const VERDE_AGUA_FUNDO = '#1d8f78';

// ------------------------------------------------------------------ os brasões
/**
 * Os 16 bichos, as 8 cores e os 4 enfeites (spec 041: 16 × 8 × 4 = 512 brasões). Os ids seguem
 * os de `src/rede/brasao.ts` (o arquivo puro que o servidor importa).
 */
const IDS_BICHOS = [
  'girafa',
  'peixe',
  'dragao',
  'tartaruga',
  'coelho',
  'passarinho',
  'elefante',
  'caracol',
  'urso',
  'gato',
  'cachorro',
  'leao',
  'pinguim',
  'joaninha',
  'polvo',
  'coruja',
] as const;
type Bicho = (typeof IDS_BICHOS)[number];
const IDS_ENFEITES = ['nenhum', 'chapeu', 'laco', 'estrelinha'] as const;
type Enfeite = (typeof IDS_ENFEITES)[number];
interface Cor {
  id: string;
  hex: string;
  escuro: string;
  /** O nome da cor no masculino e no feminino (para o nome do mundo, para os adultos). */
  m: string;
  f: string;
}
/** Oito cores da marca, sem arco-íris (cada brasão tem uma só). */
const CORES: Cor[] = [
  { id: 'vermelho', hex: '#e8574f', escuro: '#b3332d', m: 'Vermelho', f: 'Vermelha' },
  // (o turquesa fundo, de mar: mais escuro que o verde e o azul, para não se confundir com eles)
  { id: 'turquesa', hex: '#0d8f8f', escuro: '#086262', m: 'Turquesa', f: 'Turquesa' },
  { id: 'laranja', hex: '#f29a0e', escuro: '#c06f00', m: 'Laranja', f: 'Laranja' },
  { id: 'azul', hex: '#3e9be0', escuro: '#2068a8', m: 'Azul', f: 'Azul' },
  { id: 'verde', hex: '#3dbe6b', escuro: '#22894a', m: 'Verde', f: 'Verde' },
  { id: 'lilas', hex: '#9a72de', escuro: '#6a48ae', m: 'Lilás', f: 'Lilás' },
  { id: 'rosa', hex: '#f27a99', escuro: '#c44d6e', m: 'Rosa', f: 'Rosa' },
  { id: 'amarelo', hex: '#f3b51c', escuro: '#b98200', m: 'Amarelo', f: 'Amarela' },
];
const BICHOS: Record<Bicho, { nome: string; f: boolean }> = {
  girafa: { nome: 'Girafa', f: true },
  peixe: { nome: 'Peixe', f: false },
  dragao: { nome: 'Dragão', f: false },
  tartaruga: { nome: 'Tartaruga', f: true },
  coelho: { nome: 'Coelho', f: false },
  passarinho: { nome: 'Passarinho', f: false },
  elefante: { nome: 'Elefante', f: false },
  caracol: { nome: 'Caracol', f: false },
  urso: { nome: 'Urso', f: false },
  gato: { nome: 'Gato', f: false },
  cachorro: { nome: 'Cachorro', f: false },
  leao: { nome: 'Leão', f: false },
  pinguim: { nome: 'Pinguim', f: false },
  joaninha: { nome: 'Joaninha', f: true },
  polvo: { nome: 'Polvo', f: false },
  coruja: { nome: 'Coruja', f: true },
};
/**
 * Onde o chapeuzinho senta em cada bicho (no alto da cabeça, na caixa de 100 × 100 do desenho) e
 * quanto ele inclina.
 */
const TOPO_DA_CABECA: Record<Bicho, [number, number, number]> = {
  coelho: [50, 40, 0],
  elefante: [50, 27, -8],
  girafa: [72, 17, 10],
  peixe: [28, 35, -14],
  dragao: [70, 27, 10],
  tartaruga: [83, 43, 8],
  passarinho: [50, 30, -6],
  caracol: [60, 27, 6],
  urso: [50, 30, -6],
  gato: [50, 32, -6],
  cachorro: [50, 30, -6],
  leao: [50, 22, -6],
  pinguim: [50, 26, -6],
  joaninha: [50, 22, -6],
  polvo: [50, 23, -6],
  coruja: [50, 30, 0],
};

/** O desenho do bicho (em creme, com os detalhes em azul-noite), numa caixa de 100 × 100. */
function desenhoDoBicho(b: Bicho, cor: Cor): string {
  const C = CREME;
  const N = NOITE;
  const olho = (x: number, y: number, r = 4) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${N}"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.4}" r="${r * 0.35}" fill="#fff"/>`;
  const bochecha = (x: number, y: number) => `<ellipse cx="${x}" cy="${y}" rx="4.5" ry="3" fill="#f7849e" opacity=".75"/>`;
  switch (b) {
    case 'coelho':
      return `<ellipse cx="38" cy="30" rx="8.5" ry="21" fill="${C}" transform="rotate(-8 38 30)"/>
        <ellipse cx="62" cy="30" rx="8.5" ry="21" fill="${C}" transform="rotate(8 62 30)"/>
        <ellipse cx="38" cy="32" rx="4" ry="13" fill="#f7849e" transform="rotate(-8 38 32)"/>
        <ellipse cx="62" cy="32" rx="4" ry="13" fill="#f7849e" transform="rotate(8 62 32)"/>
        <circle cx="50" cy="62" r="24" fill="${C}"/>
        ${olho(41, 58)}${olho(59, 58)}${bochecha(36, 67)}${bochecha(64, 67)}
        <ellipse cx="50" cy="66" rx="3.5" ry="2.6" fill="${N}"/>
        <path d="M45 71 Q50 75 55 71" stroke="${N}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    case 'elefante':
      return `<circle cx="25" cy="50" r="18" fill="${C}"/><circle cx="75" cy="50" r="18" fill="${C}"/>
        <circle cx="25" cy="50" r="11" fill="${cor.escuro}" opacity=".35"/><circle cx="75" cy="50" r="11" fill="${cor.escuro}" opacity=".35"/>
        <circle cx="50" cy="48" r="23" fill="${C}"/>
        <path d="M43 58 Q42 84 57 85 Q65 85 64 78 Q55 79 57 58 Z" fill="${C}"/>
        ${olho(41, 44)}${olho(59, 44)}${bochecha(36, 54)}${bochecha(64, 54)}`;
    case 'girafa':
      // de lado: o pescoção comprido, a cabeça com os dois chifrinhos de bolinha e as manchas
      return `<path d="M30 92 L30 70 Q30 60 40 60 L46 60 L46 34 Q46 28 52 28 L58 28 Q62 28 62 34 L62 66 Q72 66 72 76 L72 92 Z" fill="${C}"/>
        <path d="M50 22 L48 10 M58 22 L60 10" stroke="${C}" stroke-width="4.5" stroke-linecap="round"/>
        <circle cx="48" cy="9" r="4.5" fill="${cor.escuro}"/><circle cx="60" cy="9" r="4.5" fill="${cor.escuro}"/>
        <ellipse cx="44" cy="25" rx="7" ry="4" fill="${C}" transform="rotate(-20 44 25)"/>
        <rect x="46" y="16" width="34" height="22" rx="11" fill="${C}"/>
        <circle cx="52" cy="44" r="3.5" fill="${cor.hex}"/><circle cx="57" cy="54" r="3" fill="${cor.hex}"/><circle cx="51" cy="62" r="3.5" fill="${cor.hex}"/>
        <circle cx="40" cy="74" r="4" fill="${cor.hex}"/><circle cx="58" cy="78" r="4" fill="${cor.hex}"/>
        ${olho(60, 25, 3.6)}
        <circle cx="76" cy="27" r="1.6" fill="${N}"/>
        <path d="M68 33 Q73 36 77 33" stroke="${N}" stroke-width="2" fill="none" stroke-linecap="round"/>
        ${bochecha(66, 31)}`;
    case 'peixe':
      return `<path d="M66 50 Q78 34 89 32 Q85 50 89 68 Q78 66 66 50 Z" fill="${C}"/>
        <path d="M40 33 Q48 20 60 30 Z" fill="${C}"/>
        <ellipse cx="44" cy="51" rx="28" ry="19" fill="${C}"/>
        <path d="M50 38 Q56 51 50 64" stroke="${cor.hex}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>
        <path d="M58 40 Q63 51 58 62" stroke="${cor.hex}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>
        ${olho(31, 47, 4.5)}${bochecha(29, 57)}
        <path d="M18 54 Q22 58 26 55" stroke="${N}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    case 'dragao':
      // de lado, sentadinho: a cabeça de focinho comprido, os chifrinhos, os espinhos redondos
      // nas costas, a asinha e o rabo enrolado
      return `<path d="M22 84 Q8 84 10 72 Q12 64 20 68" stroke="${C}" stroke-width="7" fill="none" stroke-linecap="round"/>
        <circle cx="30" cy="52" r="4" fill="${cor.escuro}"/><circle cx="26" cy="62" r="4" fill="${cor.escuro}"/><circle cx="25" cy="73" r="4" fill="${cor.escuro}"/>
        <ellipse cx="42" cy="70" rx="18" ry="18" fill="${C}"/>
        <path d="M38 56 Q30 40 44 42 Q40 50 48 54 Z" fill="${cor.hex}" opacity=".6"/>
        <path d="M44 34 L38 20 M52 32 L50 18" stroke="${cor.escuro}" stroke-width="5" stroke-linecap="round"/>
        <rect x="38" y="26" width="46" height="28" rx="14" fill="${C}"/>
        <ellipse cx="74" cy="44" rx="11" ry="7" fill="${cor.hex}" opacity=".35"/>
        ${olho(56, 37, 4)}
        <circle cx="79" cy="38" r="1.8" fill="${N}"/>
        <path d="M66 47 Q72 51 79 47" stroke="${N}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
        <rect x="34" y="84" width="9" height="7" rx="3" fill="${C}"/><rect x="47" y="84" width="9" height="7" rx="3" fill="${C}"/>`;
    case 'tartaruga':
      return `<circle cx="83" cy="52" r="10" fill="${C}"/>${olho(86, 49, 3)}
        <path d="M86 56 Q89 58 91 55" stroke="${N}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        <rect x="24" y="58" width="12" height="16" rx="5" fill="${C}"/><rect x="58" y="58" width="12" height="16" rx="5" fill="${C}"/>
        <path d="M14 64 Q14 28 47 28 Q80 28 80 64 Z" fill="${C}"/>
        <path d="M47 36 L58 43 L58 55 L47 61 L36 55 L36 43 Z" fill="${cor.hex}" opacity=".55"/>
        <path d="M22 52 L30 46 M72 52 L64 46" stroke="${cor.hex}" stroke-width="3" stroke-linecap="round" opacity=".55"/>
        <rect x="12" y="62" width="70" height="6" rx="3" fill="${C}"/>`;
    case 'passarinho':
      return `<circle cx="44" cy="27" r="4" fill="${C}"/><circle cx="50" cy="24" r="4.5" fill="${C}"/><circle cx="56" cy="27" r="4" fill="${C}"/>
        <circle cx="48" cy="54" r="26" fill="${C}"/>
        <ellipse cx="40" cy="60" rx="14" ry="10" fill="${cor.hex}" opacity=".45" transform="rotate(-15 40 60)"/>
        <path d="M71 48 L85 53 L71 58 Z" fill="${MEL}"/>
        ${olho(60, 47)}${bochecha(62, 57)}
        <path d="M42 80 L40 88 M54 80 L56 88" stroke="${N}" stroke-width="2.5" stroke-linecap="round"/>`;
    case 'caracol':
      return `<path d="M22 40 L18 24 M30 38 L32 22" stroke="${C}" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="18" cy="22" r="4" fill="${C}"/><circle cx="32" cy="20" r="4" fill="${C}"/>
        <circle cx="18" cy="22" r="1.8" fill="${N}"/><circle cx="32" cy="20" r="1.8" fill="${N}"/>
        <path d="M14 72 Q14 40 30 42 Q38 44 40 60 L84 66 Q90 70 84 74 L20 76 Q14 76 14 72 Z" fill="${C}"/>
        <circle cx="58" cy="48" r="22" fill="${C}"/>
        <path d="M58 48 m-3 0 a3 3 0 1 1 6 0 a7 7 0 1 1 -14 0 a11 11 0 1 1 22 0 a15 15 0 1 1 -30 0" stroke="${cor.hex}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
        ${olho(26, 54, 3)}
        <path d="M22 62 Q26 65 30 62" stroke="${N}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    case 'urso':
      // a cabeça redonda, as orelhas de bolinha e o focinho
      return `<circle cx="27" cy="32" r="12" fill="${C}"/><circle cx="73" cy="32" r="12" fill="${C}"/>
        <circle cx="27" cy="32" r="6" fill="${cor.escuro}" opacity=".4"/><circle cx="73" cy="32" r="6" fill="${cor.escuro}" opacity=".4"/>
        <circle cx="50" cy="56" r="29" fill="${C}"/>
        <ellipse cx="50" cy="67" rx="13" ry="10" fill="${cor.hex}" opacity=".3"/>
        ${olho(39, 52)}${olho(61, 52)}${bochecha(31, 64)}${bochecha(69, 64)}
        <ellipse cx="50" cy="63" rx="5" ry="3.6" fill="${N}"/>
        <path d="M45 70 Q50 74 55 70" stroke="${N}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    case 'pinguim':
      // o corpo de ovo em azul-noite, a cara e a barriga creme, o bico e os pés em mel
      return `<ellipse cx="22" cy="62" rx="6" ry="15" fill="${N}" transform="rotate(18 22 62)"/>
        <ellipse cx="78" cy="62" rx="6" ry="15" fill="${N}" transform="rotate(-18 78 62)"/>
        <ellipse cx="50" cy="58" rx="27" ry="32" fill="${N}"/>
        <path d="M50 38 Q66 36 68 52 Q72 80 50 86 Q28 80 32 52 Q34 36 50 38 Z" fill="${C}"/>
        <ellipse cx="41" cy="88" rx="7" ry="3.5" fill="${MEL}"/><ellipse cx="59" cy="88" rx="7" ry="3.5" fill="${MEL}"/>
        ${olho(42, 50, 3.8)}${olho(58, 50, 3.8)}${bochecha(37, 59)}${bochecha(63, 59)}
        <path d="M44 55 L56 55 L50 63 Z" fill="${MEL}" stroke-linejoin="round"/>`;
    case 'coruja':
      // o corpo de ovo, sem orelha nenhuma (com tufinhos, virava gato): os olhões redondos de
      // óculos (os aros na cor escura, com a pontezinha), o bico, as asinhas abertas dos lados e
      // os pezinhos
      return `<path d="M27 50 Q8 54 10 76 Q20 74 30 64 Z M73 50 Q92 54 90 76 Q80 74 70 64 Z" fill="${C}" stroke-linejoin="round"/>
        <path d="M24 56 Q14 60 14 70 M76 56 Q86 60 86 70" stroke="${cor.hex}" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".6"/>
        <ellipse cx="50" cy="58" rx="27" ry="31" fill="${C}"/>
        <ellipse cx="42" cy="88" rx="5" ry="3" fill="${MEL}"/><ellipse cx="58" cy="88" rx="5" ry="3" fill="${MEL}"/>
        <circle cx="38" cy="47" r="12" fill="#fff" stroke="${cor.escuro}" stroke-width="3.4"/>
        <circle cx="62" cy="47" r="12" fill="#fff" stroke="${cor.escuro}" stroke-width="3.4"/>
        <path d="M47 45 Q50 42 53 45" stroke="${cor.escuro}" stroke-width="3" fill="none" stroke-linecap="round"/>
        ${olho(38, 47, 5.6)}${olho(62, 47, 5.6)}
        <path d="M45 58 L55 58 L50 66 Z" fill="${MEL}"/>
        <path d="M42 74 Q46 71 50 74 Q54 71 58 74 M44 81 Q47 78 50 81 Q53 78 56 81" stroke="${cor.hex}" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".7"/>`;
    case 'polvo':
      // a cabeça de cúpula e quatro bracinhos com a pontinha enrolada
      return `<path d="M30 62 Q24 78 14 80 Q10 74 16 72 M42 66 Q40 82 32 90 M58 66 Q60 82 68 90 M70 62 Q76 78 86 80 Q90 74 84 72" stroke="${C}" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M22 64 Q22 24 50 24 Q78 24 78 64 Q78 70 70 70 L30 70 Q22 70 22 64 Z" fill="${C}"/>
        <circle cx="38" cy="36" r="4" fill="${cor.hex}" opacity=".4"/><circle cx="64" cy="33" r="3" fill="${cor.hex}" opacity=".4"/>
        ${olho(40, 50)}${olho(60, 50)}${bochecha(34, 60)}${bochecha(66, 60)}
        <path d="M45 58 Q50 62 55 58" stroke="${N}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    case 'gato':
      // o gato rajado: as orelhas pontudas, as listrinhas na testa e na bochecha, o narizinho,
      // a boca de "w" e os bigodes (com boca e listras, e o laço fica no selo, nunca na orelha)
      return `<path d="M20 44 L24 12 L46 30 Z M80 44 L76 12 L54 30 Z" fill="${C}" stroke-linejoin="round"/>
        <path d="M25 36 L27 21 L38 30 Z M75 36 L73 21 L62 30 Z" fill="#f7849e" opacity=".7"/>
        <ellipse cx="50" cy="56" rx="31" ry="27" fill="${C}"/>
        <path d="M44 31 L45 40 M50 30 L50 40 M56 31 L55 40" stroke="${cor.hex}" stroke-width="3.4" stroke-linecap="round" opacity=".75"/>
        <path d="M20 54 L28 55 M21 62 L28 61 M80 54 L72 55 M79 62 L72 61" stroke="${cor.hex}" stroke-width="3" stroke-linecap="round" opacity=".75"/>
        ${olho(38, 52, 4.4)}${olho(62, 52, 4.4)}${bochecha(34, 63)}${bochecha(66, 63)}
        <path d="M46.5 60 L53.5 60 L50 64 Z" fill="#f7849e" stroke="${N}" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M44 67 Q47 70 50 66 Q53 70 56 67" stroke="${N}" stroke-width="2" fill="none" stroke-linecap="round"/>
        <path d="M30 66 L16 64 M30 70 L17 73 M70 66 L84 64 M70 70 L83 73" stroke="${N}" stroke-width="1.4" stroke-linecap="round" opacity=".45"/>`;
    case 'cachorro':
      // as orelhonas caídas em caramelo, a manchinha no olho, o focinho e a linguinha
      return `<rect x="24" y="28" width="52" height="52" rx="24" fill="${C}"/>
        <ellipse cx="22" cy="52" rx="9" ry="20" fill="#b07a4f" transform="rotate(14 22 52)"/>
        <ellipse cx="78" cy="52" rx="9" ry="20" fill="#b07a4f" transform="rotate(-14 78 52)"/>
        <ellipse cx="61" cy="48" rx="9" ry="8" fill="${cor.hex}" opacity=".4"/>
        <ellipse cx="50" cy="66" rx="14" ry="10" fill="#fff" opacity=".55"/>
        ${olho(39, 48, 4.2)}${olho(61, 48, 4.2)}${bochecha(33, 60)}${bochecha(67, 60)}
        <ellipse cx="50" cy="61" rx="5.5" ry="4" fill="${N}"/>
        <path d="M44 67 Q47 70 50 66 Q53 70 56 67" stroke="${N}" stroke-width="2" fill="none" stroke-linecap="round"/>
        <path d="M47 69 L53 69 Q53 76 50 76 Q47 76 47 69 Z" fill="#f7849e"/>`;
    case 'leao':
      // a juba de gomos redondos (no tom escuro da cor), a cara creme e as orelhinhas
      return `${Array.from({ length: 12 }, (_, k) => {
        const a = (k / 12) * Math.PI * 2;
        return `<circle cx="${(50 + Math.cos(a) * 28).toFixed(1)}" cy="${(54 + Math.sin(a) * 28).toFixed(1)}" r="11" fill="${cor.escuro}"/>`;
      }).join('')}
        <circle cx="50" cy="54" r="30" fill="${cor.escuro}"/>
        <circle cx="33" cy="34" r="7" fill="${C}"/><circle cx="67" cy="34" r="7" fill="${C}"/>
        <circle cx="50" cy="56" r="23" fill="${C}"/>
        <ellipse cx="50" cy="66" rx="11" ry="8" fill="${cor.hex}" opacity=".3"/>
        ${olho(41, 52)}${olho(59, 52)}${bochecha(35, 62)}${bochecha(65, 62)}
        <path d="M46 61 L54 61 L50 65.5 Z" fill="${N}" stroke="${N}" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M44 69 Q47 72 50 68 Q53 72 56 69" stroke="${N}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    case 'joaninha':
      // vista de cima: a casca vermelha de bolinhas (com o aro creme, para ler em qualquer cor),
      // a cabecinha azul-noite com os olhinhos e as anteninhas
      return `<path d="M43 22 Q38 12 32 12 M57 22 Q62 12 68 12" stroke="${N}" stroke-width="3" fill="none" stroke-linecap="round"/>
        <circle cx="31" cy="12" r="3.6" fill="${N}"/><circle cx="69" cy="12" r="3.6" fill="${N}"/>
        <circle cx="50" cy="33" r="14" fill="${N}" stroke="${C}" stroke-width="3"/>
        <circle cx="50" cy="61" r="28" fill="#ef5a50" stroke="${C}" stroke-width="3.5"/>
        <path d="M50 35 L50 88" stroke="${N}" stroke-width="3"/>
        <circle cx="37" cy="52" r="5" fill="${N}"/><circle cx="63" cy="52" r="5" fill="${N}"/>
        <circle cx="34" cy="70" r="4.5" fill="${N}"/><circle cx="66" cy="70" r="4.5" fill="${N}"/>
        <circle cx="43" cy="80" r="3.5" fill="${N}"/><circle cx="57" cy="80" r="3.5" fill="${N}"/>
        <circle cx="44" cy="30" r="3.6" fill="#fff"/><circle cx="56" cy="30" r="3.6" fill="#fff"/>
        <circle cx="44.6" cy="30.6" r="2" fill="${N}"/><circle cx="56.6" cy="30.6" r="2" fill="${N}"/>
        <path d="M46 37 Q50 40 54 37" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
  }
}

/** O chapeuzinho de festa: o cone azul-noite com bolinhas e o pompom em mel. */
function desenhoChapeu(x: number, y: number, giro: number, escala: number): string {
  const N = NOITE;
  return `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${escala})">
    <path d="M-10 0 L0 -23 L10 0 Z" fill="${N}" stroke="${CREME}" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="-3" cy="-6" r="2" fill="${MEL}"/><circle cx="3" cy="-12" r="1.8" fill="${MEL}"/><circle cx="4" cy="-3" r="1.6" fill="${MEL}"/>
    <rect x="-12" y="-2.5" width="24" height="5" rx="2.5" fill="${MEL}" stroke="${N}" stroke-width="1.5"/>
    <circle cx="0" cy="-24" r="4.2" fill="${MEL}" stroke="${N}" stroke-width="1.5"/>
  </g>`;
}
/**
 * O enfeite do brasão, na caixa de 120 × 120 do selo. `pequeno` (a bandeirinha de 42 px e o
 * mastro visto de longe): o chapéu e a estrelinha bem maiores, para lerem do tamanho de uma unha.
 */
function desenhoEnfeite(e: Enfeite, b: Bicho, pequeno: boolean): string {
  const N = NOITE;
  switch (e) {
    case 'nenhum':
      return '';
    case 'chapeu': {
      // em cima da cabeça do bicho (a caixa do bicho começa em 10, 10); pequeno, o chapéu desce
      // um tico para assentar na cabeça
      const [x, y, giro] = TOPO_DA_CABECA[b];
      return desenhoChapeu(x + 10, y + 10 + (pequeno ? 3 : 0), giro, pequeno ? 1.75 : 1.2);
    }
    case 'laco':
      // o laço de fita creme embaixo do selo, como numa medalha
      // (grande e cheio, com as pontas de fita: pequeno, o contorno virava um nó de pretzel)
      return `<g transform="translate(60 ${pequeno ? 101 : 103}) scale(${pequeno ? 1.3 : 1})">
        <path d="M-4 4 L-13 16 L-7 16 L-2 8 Z M4 4 L13 16 L7 16 L2 8 Z" fill="${CREME}" stroke="${N}" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M0 0 Q-24 -20 -29 -4 Q-31 12 0 0 Z M0 0 Q24 -20 29 -4 Q31 12 0 0 Z" fill="${CREME}" stroke="${N}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M-6 -3 Q-16 -8 -21 -3 M6 -3 Q16 -8 21 -3" stroke="#e3cfa8" stroke-width="3" fill="none" stroke-linecap="round"/>
        <rect x="-6" y="-6" width="12" height="12" rx="4" fill="${CREME}" stroke="${N}" stroke-width="3"/>
      </g>`;
    case 'estrelinha':
      // a estrelinha dourada presa na borda, no alto à direita
      return `<g transform="translate(${pequeno ? '98 22' : '101 19'}) rotate(12) scale(${pequeno ? 1.6 : 1})">
        <path d="M0 -15 L4.4 -5.4 L14.3 -4.6 L6.8 2.2 L8.8 12.1 L0 7 L-8.8 12.1 L-6.8 2.2 L-14.3 -4.6 L-4.4 -5.4 Z" fill="#ffd34d" stroke="${N}" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M-2 -6 L0 -10" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>
      </g>`;
  }
}

/** O brasão: o selo redondo de brinquedo, na cor, com o bicho no meio. */
export function svgBrasao(b: Bicho, cor: Cor, enfeite: Enfeite = 'nenhum', pequeno = false): string {
  // (overflow visível: o pompom do chapéu da girafa passa um tico do alto do selo)
  return `<svg class="brasao" viewBox="0 0 120 120" overflow="visible" aria-hidden="true">
    <circle cx="60" cy="64" r="54" fill="${cor.escuro}"/>
    <circle cx="60" cy="60" r="54" fill="${cor.hex}"/>
    <circle cx="60" cy="60" r="46" fill="none" stroke="${CREME}" stroke-width="3.5" stroke-dasharray="1 7.6" stroke-linecap="round" opacity=".9"/>
    <path d="M24 40 Q40 14 70 12" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".35"/>
    <g transform="translate(10 10)">${desenhoDoBicho(b, cor)}</g>
    ${desenhoEnfeite(enfeite, b, pequeno)}
  </svg>`;
}

const nomeDoMundo = (b: Bicho, cor: Cor) => {
  const x = BICHOS[b];
  return `Mundo ${x.f ? 'da' : 'do'} ${x.nome} ${x.f ? cor.f : cor.m}`;
};
const cor = (id: string) => CORES.find((c) => c.id === id)!;

// ------------------------------------------------------------------ os mundos de mentirinha
interface MundoAberto {
  bicho: Bicho;
  cor: Cor;
  tema: string;
  /** Quantos brincam lá agora (bolinhas sem rosto). */
  gente: number;
}
/** Os mundos abertos agora (nenhum brasão repete). */
const MUNDOS: MundoAberto[] = [
  { bicho: 'girafa', cor: cor('laranja'), tema: 'rancho-alegre', gente: 2 },
  { bicho: 'peixe', cor: cor('azul'), tema: 'vila-neon', gente: 1 },
  { bicho: 'dragao', cor: cor('verde'), tema: 'noite-das-fantasias', gente: 3 },
  { bicho: 'coelho', cor: cor('rosa'), tema: 'doce-reino', gente: 1 },
  { bicho: 'tartaruga', cor: cor('lilas'), tema: 'exploracao-lunar', gente: 2 },
  { bicho: 'passarinho', cor: cor('amarelo'), tema: 'cidade-grande', gente: 4 },
];
/** O mundo de quem está jogando aqui (a bandeirinha do título e o mastro). */
// (o mesmo da lista: quem bate na porta do Peixe Azul chega neste mundo, com a bandeira dele)
const MEU_MUNDO: MundoAberto = MUNDOS[1];

/** A criança que bate na porta (boneco de verdade). */
const VISITANTE = normalizarAparencia({ corpo: 'feminino', cabeloEstilo: 5, cabeloCor: 1, pele: 1, fantasia: { id: 'patinadora', cor: 0 } });

const miniaturaDoTema = (id: string) => `${import.meta.env.BASE_URL ?? '/'}temas/${id}.jpg`;

// ------------------------------------------------------------------ os ícones (sem texto)
const ICONE_DUAS_CARINHAS = `<svg viewBox="0 0 120 64" aria-hidden="true">
  <rect x="8" y="10" width="50" height="48" rx="16" fill="#f1c39a"/><path d="M8 26 Q8 8 33 8 Q58 8 58 26 L58 22 Q46 18 33 20 Q18 22 8 30 Z" fill="#6b4226"/>
  <circle cx="24" cy="36" r="5" fill="${NOITE}"/><circle cx="42" cy="36" r="5" fill="${NOITE}"/><circle cx="26" cy="34" r="1.8" fill="#fff"/><circle cx="44" cy="34" r="1.8" fill="#fff"/>
  <ellipse cx="18" cy="46" rx="5" ry="3" fill="#f7849e" opacity=".8"/><ellipse cx="48" cy="46" rx="5" ry="3" fill="#f7849e" opacity=".8"/>
  <path d="M28 47 Q33 51 38 47" stroke="${NOITE}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  <rect x="62" y="8" width="50" height="50" rx="16" fill="#9c6b45"/><path d="M60 22 Q62 4 87 4 Q114 4 114 24 Q100 14 87 16 Q72 16 60 26 Z" fill="#2c1e18"/>
  <circle cx="78" cy="34" r="5" fill="${NOITE}"/><circle cx="96" cy="34" r="5" fill="${NOITE}"/><circle cx="80" cy="32" r="1.8" fill="#fff"/><circle cx="98" cy="32" r="1.8" fill="#fff"/>
  <ellipse cx="72" cy="44" rx="5" ry="3" fill="#f7849e" opacity=".8"/><ellipse cx="102" cy="44" rx="5" ry="3" fill="#f7849e" opacity=".8"/>
  <path d="M82 45 Q87 49 92 45" stroke="${NOITE}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
</svg>`;
/**
 * A marca do "brincar junto" (o botão do título e o selo da lista): dois bonecos de verdade, de
 * perto e virados um para o outro, fotografados pelo `fotografarBoneco` como as cabeças da turma,
 * com a luzinha verde de "online" acesa (de brinquedo) e o nome, para os adultos, na Baloo 2.
 */
const AMIGO_A = normalizarAparencia({ corpo: 'feminino', pele: 0, cabeloEstilo: 5, cabeloCor: 2, roupaCor: 1 });
const AMIGO_B = normalizarAparencia({ corpo: 'masculino', pele: 3, cabeloEstilo: 0, cabeloCor: 1, roupaCor: 2 });
function marcaBrincarJunto(): HTMLElement {
  const m = document.createElement('span');
  m.className = 'bj-marca';
  const amigos = document.createElement('span');
  amigos.className = 'bj-amigos';
  for (const [ap, giro] of [
    [AMIGO_A, 0.32],
    [AMIGO_B, -0.32],
  ] as const) {
    const c = document.createElement('canvas');
    fotografarBoneco(c, ap, 'retrato', 220, { giro });
    amigos.append(c);
  }
  amigos.insertAdjacentHTML('beforeend', `<span class="bj-online"><i class="o1"></i><i class="o2"></i><b></b></span>`);
  m.append(amigos);
  m.insertAdjacentHTML('beforeend', `<span class="bj-texto">Brincar junto</span>`);
  return m;
}
const ICONE_CAMPAINHA = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M32 8 Q50 8 50 30 L50 42 L56 48 L8 48 L14 42 L14 30 Q14 8 32 8 Z" fill="${MEL}" stroke="${NOITE}" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="32" cy="53" r="6" fill="${MEL}" stroke="${NOITE}" stroke-width="3"/>
  <path d="M22 20 Q24 14 30 13" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>
</svg>`;
const ICONE_PORTA_ABRINDO = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <rect x="12" y="8" width="34" height="50" rx="5" fill="none" stroke="#fff" stroke-width="5"/>
  <path d="M30 12 L52 6 L52 60 L30 54 Z" fill="#fff"/>
  <circle cx="35" cy="34" r="3" fill="#2f9a55"/>
</svg>`;
const ICONE_X = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M18 18 L46 46 M46 18 L18 46" stroke="#fff" stroke-width="9" stroke-linecap="round"/>
</svg>`;
const ICONE_VOLTAR = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M38 14 L20 32 L38 50" stroke="${NOITE}" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
const CORACAO = `<svg viewBox="0 0 64 60" aria-hidden="true">
  <path d="M32 56 Q4 36 6 18 Q8 4 22 4 Q30 4 32 14 Q34 4 42 4 Q56 4 58 18 Q60 36 32 56 Z" fill="#f7849e" stroke="${NOITE}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M16 16 Q18 10 24 10" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".7"/>
</svg>`;

/** A porta de brinquedo, com o brasão do mundo na plaquinha. `aberta`: a folha girada. */
function htmlPorta(m: MundoAberto): string {
  return `<div class="porta">
    <div class="batente"></div>
    <div class="vao" style="background-image:url('${miniaturaDoTema(m.tema)}')"></div>
    <div class="folha">
      <div class="almofada a1"></div><div class="almofada a2"></div>
      <div class="plaquinha">${svgBrasao(m.bicho, m.cor)}</div>
      <div class="macaneta"></div>
      <div class="coracao-porta">${CORACAO}</div>
    </div>
    <div class="degrau"></div>
  </div>`;
}

// ------------------------------------------------------------------ o visual
const CSS = `
.esb041 { position: fixed; inset: 0; z-index: 60; display: none; font-family: 'Baloo 2', var(--jogo), ui-rounded, system-ui, sans-serif; color: ${NOITE}; }
.esb041.ativo { display: block; }
.esb041 .fundo-ceu { position: absolute; inset: 0; background: radial-gradient(120% 90% at 50% 0%, #8fd0fb, ${CEU} 55%, #4aa3e0); }
.esb041 .fundo-ceu::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 22%;
  background: linear-gradient(#7fd36a, #5bbd52); border-top: 6px solid #9be07f; }
.esb041 .botao-redondo { position: absolute; z-index: 3; top: max(14px, env(safe-area-inset-top)); left: max(14px, env(safe-area-inset-left));
  width: 60px; height: 60px; border: 0; border-radius: 50%; background: ${CREME}; box-shadow: 0 5px 0 #e3cfa8, 0 8px 16px rgba(30,42,90,.25);
  display: grid; place-items: center; cursor: pointer; padding: 0; }
.esb041 .botao-redondo svg { width: 34px; height: 34px; }
/* o selo do alto da lista: a mesma marca do botão do título, na mesma peça verde-água (o centro
   no espaço à direita do voltar, para nunca encostar nele) */
.esb041 .topo { position: absolute; z-index: 2; left: 0; right: 0; top: max(14px, env(safe-area-inset-top)); display: flex; justify-content: center; pointer-events: none;
  padding: 0 max(16px, env(safe-area-inset-right)) 0 calc(max(14px, env(safe-area-inset-left)) + 72px); }
.esb041 .topo .selo-topo { --bj-h: 46px; display: inline-flex; align-items: center; min-height: 60px; box-sizing: border-box; padding: 4px 22px 4px 14px; border-radius: 22px; color: #fff;
  text-shadow: 0 1px 0 rgba(12,90,74,.55);
  background: linear-gradient(to bottom, color-mix(in srgb, ${VERDE_AGUA}, white 35%) 0%, ${VERDE_AGUA} 45%, color-mix(in srgb, ${VERDE_AGUA}, black 6%) 100%);
  box-shadow: 0 5px 0 ${VERDE_AGUA_FUNDO}, 0 9px 14px rgba(30,42,90,.25), inset 0 2px 0 rgba(255,255,255,.75); }
.esb041 .topo .selo-topo .bj-texto { font-size: 1.36rem; }
@media (min-width: 700px) { .esb041 .topo .selo-topo { --bj-h: 54px; } .esb041 .topo .selo-topo .bj-texto { font-size: 1.6rem; } }

/* 1. a lista: um cartão grande por mundo */
.esb041 .grade { position: absolute; z-index: 1; inset: calc(max(14px, env(safe-area-inset-top)) + 84px) max(16px, env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left));
  display: grid; gap: 14px; grid-template-columns: repeat(2, minmax(0, 1fr)); align-content: start; overflow-y: auto; }
@media (min-aspect-ratio: 1/1) { .esb041 .grade { grid-template-columns: repeat(3, minmax(0, 1fr)); max-width: 1100px; margin: 0 auto; } }
@media (min-aspect-ratio: 1/1) and (max-height: 520px) {
  .esb041 .grade { inset: max(10px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) max(10px, env(safe-area-inset-bottom)) calc(max(16px, env(safe-area-inset-left)) + 76px); gap: 10px; }
  /* (deitado no celular não cabe no alto: o selo vai para a coluna do voltar, embaixo dele, em pé,
     com o nome em duas linhas e só a bolinha acesa) */
  .esb041 .topo { left: max(14px, env(safe-area-inset-left)); right: auto; top: calc(max(14px, env(safe-area-inset-top)) + 78px); padding: 0; width: 64px; }
  .esb041 .topo .selo-topo { --bj-h: 30px; min-height: 0; width: 64px; padding: 8px 4px 6px; border-radius: 18px; justify-content: center; }
  .esb041 .topo .selo-topo .bj-marca { flex-direction: column; gap: 4px; white-space: normal; }
  .esb041 .topo .selo-topo .bj-texto { font-size: .8rem; line-height: .95; text-align: center; padding-top: 0; }
  .esb041 .topo .selo-topo .bj-online { right: -2px; top: 10%; }
  .esb041 .topo .selo-topo .bj-online i { display: none; }
}
.esb041 .cartao-mundo { position: relative; border: 0; padding: 8px 8px 6px; border-radius: 24px; background: ${CREME}; cursor: pointer; text-align: center;
  box-shadow: 0 6px 0 #e3cfa8, 0 12px 20px rgba(30,42,90,.22); display: grid; grid-template-rows: auto auto; gap: 4px; font: inherit; color: inherit; }
.esb041 .cartao-mundo:active { transform: translateY(4px); box-shadow: 0 2px 0 #e3cfa8; }
.esb041 .cartao-mundo .miniatura { position: relative; aspect-ratio: 16 / 10; border-radius: 18px; background: center / cover no-repeat; }
.esb041 .cartao-mundo .brasao { position: absolute; left: 50%; bottom: -14%; width: 52%; transform: translateX(-50%); filter: drop-shadow(0 4px 0 rgba(30,42,90,.18)); }
.esb041 .cartao-mundo .gente { position: absolute; top: 8px; right: 8px; display: flex; gap: 4px; padding: 5px 7px; border-radius: 999px; background: rgba(255,248,236,.92); }
.esb041 .cartao-mundo .gente i { width: 11px; height: 11px; border-radius: 50%; background: ${MEL}; box-shadow: inset 0 -2px 0 rgba(0,0,0,.12); }
.esb041 .cartao-mundo .nome-mundo { margin-top: clamp(16px, 9%, 34px); font: 700 0.72rem/1.2 var(--jogo, system-ui); color: #6a6a80; letter-spacing: .01em; }
@media (min-aspect-ratio: 1/1) and (max-height: 520px) { .esb041 .cartao-mundo .miniatura { aspect-ratio: 16 / 8; } .esb041 .cartao-mundo .brasao { width: 40%; bottom: -12%; } }

/* 2. a espera: a criança diante da porta do mundo, que balança de leve */
.esb041 .palco-porta { position: absolute; z-index: 1; inset: 0; display: flex; align-items: flex-end; justify-content: center; gap: 3vmin; padding-bottom: 19vh; }
.esb041 .porta { position: relative; width: min(54vw, 40vh, 300px); aspect-ratio: 3 / 4.4; perspective: 900px; }
/* nuvenzinhas de brinquedo no céu */
.esb041 .nuvem { position: absolute; z-index: 0; height: 9vmin; border-radius: 999px; background: #fff; opacity: .85; box-shadow: 0 5px 0 rgba(30,42,90,.08); }
.esb041 .nuvem::before, .esb041 .nuvem::after { content: ''; position: absolute; bottom: 40%; border-radius: 50%; background: #fff; }
.esb041 .nuvem::before { left: 18%; width: 40%; aspect-ratio: 1; }
.esb041 .nuvem::after { left: 46%; width: 30%; aspect-ratio: 1; }
.esb041 .porta .batente { position: absolute; inset: -6% -9% 0; border-radius: 48% 48% 12px 12px / 30% 30% 12px 12px; background: ${LILAS}; box-shadow: inset 0 -10px 0 rgba(0,0,0,.12), 0 10px 0 #6a48ae; }
.esb041 .porta .vao { position: absolute; inset: 0; border-radius: 44% 44% 8px 8px / 28% 28% 8px 8px; background: center / cover no-repeat #fff8; overflow: hidden; }
.esb041 .porta .folha { position: absolute; inset: 0; border-radius: 44% 44% 8px 8px / 28% 28% 8px 8px; background: linear-gradient(#ffb84a, ${MEL});
  box-shadow: inset 0 -12px 0 rgba(0,0,0,.12), inset 0 6px 0 rgba(255,255,255,.35); transform-origin: 6% 50%; animation: porta-balanca 2.2s ease-in-out infinite; }
.esb041 .porta .almofada { position: absolute; left: 16%; right: 16%; border-radius: 14px; background: rgba(255,255,255,.18); box-shadow: inset 0 -4px 0 rgba(0,0,0,.08); }
.esb041 .porta .a1 { top: 44%; height: 20%; } .esb041 .porta .a2 { top: 70%; height: 20%; }
.esb041 .porta .plaquinha { position: absolute; left: 50%; top: 9%; width: 46%; transform: translateX(-50%); }
.esb041 .porta .plaquinha .brasao { display: block; width: 100%; height: auto; filter: drop-shadow(0 3px 0 rgba(0,0,0,.15)); }
.esb041 .porta .macaneta { position: absolute; right: 10%; top: 58%; width: 9%; aspect-ratio: 1; border-radius: 50%; background: #ffe08a; box-shadow: inset 0 -3px 0 #c9922a, 0 2px 0 rgba(0,0,0,.2); }
.esb041 .porta .coracao-porta { position: absolute; left: 50%; top: 44%; width: 36%; transform: translateX(-50%) scale(0); transition: transform .5s cubic-bezier(.3,1.6,.5,1); }
.esb041 .porta .degrau { position: absolute; left: -14%; right: -14%; bottom: -5%; height: 6%; border-radius: 10px; background: #d8c3a0; box-shadow: 0 5px 0 #b59c74; }
@keyframes porta-balanca { 0%, 100% { transform: rotateY(0deg); } 40% { transform: rotateY(-7deg); } 60% { transform: rotateY(-3deg); } }
.esb041 .crianca { position: relative; z-index: 2; width: min(34vw, 26vh, 200px); height: auto; filter: drop-shadow(0 8px 6px rgba(30,42,90,.25)); transition: transform 1.1s ease-in-out; }
.esb041 .campainha { position: absolute; z-index: 2; width: 13vmin; max-width: 86px; animation: campainha-toca .9s ease-in-out infinite; }
.esb041 .campainha::after { content: ''; }
@keyframes campainha-toca { 0%, 100% { transform: rotate(0); } 20% { transform: rotate(-16deg); } 40% { transform: rotate(14deg); } 60% { transform: rotate(-8deg); } 80% { transform: rotate(5deg); } }
.esb041 .ondas { position: absolute; inset: -30%; border-radius: 50%; border: 4px solid rgba(255,255,255,.7); animation: onda 1.6s ease-out infinite; }
@keyframes onda { from { transform: scale(.6); opacity: .9; } to { transform: scale(1.3); opacity: 0; } }

/* 4. aceito: a porta se abre, aparece o mundo lá dentro e a criança entra */
.esb041.aceito .porta .folha { animation: none; transform: rotateY(-108deg); transition: transform 1s cubic-bezier(.4,.1,.3,1); }
.esb041.aceito .crianca { transform: translateX(var(--ate-a-porta, 24vmin)) scale(.78); transform-origin: 50% 100%; }
.esb041.aceito .campainha { display: none; }
.esb041 .brilhos { position: absolute; inset: 0; pointer-events: none; display: none; }
.esb041.aceito .brilhos { display: block; }
.esb041 .brilhos i { position: absolute; width: 14px; height: 14px; border-radius: 4px; transform: rotate(45deg); animation: brilho 1.4s ease-out infinite; }
@keyframes brilho { from { opacity: 0; transform: translateY(10px) rotate(45deg) scale(.4); } 30% { opacity: 1; } to { opacity: 0; transform: translateY(-40px) rotate(45deg) scale(1); } }

/* recusado: a porta fechada com o coraçãozinho, sem tristeza, e a volta à lista */
.esb041.recusado .porta .folha { animation: none; }
.esb041.recusado .porta .coracao-porta { transform: translateX(-50%) scale(1); }
.esb041.recusado .campainha { display: none; }
.esb041.recusado .crianca { animation: acena 1.2s ease-in-out infinite; transform-origin: 50% 100%; }
@keyframes acena { 0%, 100% { transform: rotate(0); } 50% { transform: rotate(-3deg); } }
.esb041 .voltar-lista { display: none; position: absolute; z-index: 3; left: 50%; bottom: max(4vh, calc(env(safe-area-inset-bottom) + 12px)); transform: translateX(-50%);
  width: 84px; height: 84px; border: 0; border-radius: 50%; background: ${CREME}; box-shadow: 0 6px 0 #e3cfa8, 0 10px 18px rgba(30,42,90,.25); cursor: pointer; padding: 0; }
.esb041 .voltar-lista .mini-selo { position: absolute; inset: 10px; }
.esb041 .voltar-lista .mini-selo svg { width: 100%; height: 100%; }
.esb041.recusado .voltar-lista { display: block; }

/* 3. o cartão do dono, por cima do jogo: quem bateu, e o sim e o não */
.esb041-dono { position: fixed; inset: 0; z-index: 61; display: none; place-items: center; background: rgba(30,42,90,.35); }
.esb041-dono.ativo { display: grid; }
.esb041-dono .cartao { position: relative; width: min(86vw, 520px); box-sizing: border-box; padding: clamp(14px, 3vmin, 26px); border-radius: 34px; background: ${CREME};
  box-shadow: 0 10px 0 #e3cfa8, 0 20px 40px rgba(30,42,90,.35); display: grid; gap: clamp(10px, 2.4vmin, 20px); justify-items: center; animation: cartao-chega .5s cubic-bezier(.3,1.5,.5,1); }
@keyframes cartao-chega { from { transform: translateY(30px) scale(.85); opacity: 0; } to { transform: none; opacity: 1; } }
.esb041-dono .quem { position: relative; width: clamp(110px, 30vmin, 190px); aspect-ratio: 1; border-radius: 50%; background: radial-gradient(#fff, #e9f5ff); box-shadow: inset 0 -8px 0 rgba(30,42,90,.08), 0 0 0 6px ${CEU}; overflow: visible; display: grid; place-items: center; }
.esb041-dono .quem canvas { width: 92%; height: auto; border-radius: 50%; }
.esb041-dono .quem .campainha-dono { position: absolute; right: -12%; top: -8%; width: 38%; animation: campainha-toca .9s ease-in-out infinite; }
.esb041-dono .botoes { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(12px, 3vmin, 24px); width: 100%; }
.esb041-dono .sim, .esb041-dono .nao { border: 0; border-radius: 28px; min-height: clamp(84px, 18vmin, 130px); cursor: pointer; display: grid; place-items: center; padding: 0; }
.esb041-dono .sim { background: linear-gradient(#5ad37c, #3dbe6b); box-shadow: 0 8px 0 #2a8f4c, 0 12px 18px rgba(30,42,90,.2); }
.esb041-dono .nao { background: linear-gradient(#f79a9a, #ef7f7f); box-shadow: 0 8px 0 #c95a5a, 0 12px 18px rgba(30,42,90,.2); }
.esb041-dono .sim svg, .esb041-dono .nao svg { width: clamp(48px, 11vmin, 76px); height: auto; }
@media (min-aspect-ratio: 1/1) and (max-height: 520px) {
  .esb041-dono .cartao { grid-template-columns: auto 1fr; width: min(80vw, 620px); align-items: center; }
  .esb041-dono .botoes { grid-template-columns: 1fr; }
}

/* a marca do brincar junto: os dois amigos de verdade, a luzinha de online e o nome */
.bj-marca { display: inline-flex; align-items: center; gap: calc(var(--bj-h, 46px) * .68); white-space: nowrap; }
.bj-amigos { position: relative; display: inline-flex; align-items: flex-end; flex: none; }
.bj-amigos canvas { display: block; height: var(--bj-h, 46px); width: auto; filter: drop-shadow(0 2px 0 rgba(12,90,74,.3)); }
.bj-amigos canvas + canvas { margin-left: calc(var(--bj-h, 46px) * -0.1); }
/* a luzinha de online: a bolinha verde acesa, de plástico, com duas ondinhas saindo dela */
/* (no ombro do amigo da direita, com as ondinhas subindo para o lado do nome: dentro da peça) */
.bj-online { position: absolute; right: -4px; top: 70%; width: 0; height: 0; }
.bj-online b { position: absolute; left: -7px; top: -7px; width: 14px; height: 14px; box-sizing: border-box; border-radius: 50%; border: 2.5px solid ${CREME};
  background: radial-gradient(circle at 35% 30%, #d8ffe2 0 18%, #46e07a 45%, #1fa64e 100%);
  box-shadow: 0 0 0 3px rgba(120,255,160,.35), 0 2px 0 rgba(12,90,74,.4); }
.bj-online i { position: absolute; border-radius: 50%; border: 3px solid transparent; border-top-color: ${CREME}; transform: rotate(45deg);
  filter: drop-shadow(0 1px 0 rgba(12,90,74,.4)); }
.bj-online i.o1 { width: calc(var(--bj-h, 46px) * .48); height: calc(var(--bj-h, 46px) * .48); left: calc(var(--bj-h, 46px) * -.24 - 3px); top: calc(var(--bj-h, 46px) * -.24 - 3px); }
.bj-online i.o2 { width: calc(var(--bj-h, 46px) * .76); height: calc(var(--bj-h, 46px) * .76); left: calc(var(--bj-h, 46px) * -.38 - 3px); top: calc(var(--bj-h, 46px) * -.38 - 3px); opacity: .85; }
.bj-texto { font: 800 1.3rem/1 'Baloo 2', var(--display), ui-rounded, system-ui, sans-serif; letter-spacing: .01em; padding-top: .14em; }

/* o botão do título: a peça verde-água dos botões, com a marca */
.menu-titulo .botao-brincar-junto { --c: ${VERDE_AGUA}; --f: ${VERDE_AGUA_FUNDO}; --bj-h: 50px; color: #fff; text-shadow: 0 1px 0 rgba(12,90,74,.55); padding-top: 4px; padding-bottom: 4px; }
/* deitado e no computador: a marca menor (a coluna não passa do cartão de criar mundo), de ponta
   a ponta da coluna, e a bandeirinha no alto à esquerda (à direita, ela caía em cima do "Jogar") */
@media (min-aspect-ratio: 1/1) {
  .menu-titulo .botao-brincar-junto { --bj-h: 42px; grid-column: 1 / -1; }
  .menu-titulo .botao-brincar-junto .bj-texto { font-size: 1.22rem; }
  .bandeirinha-mundo { right: auto; left: max(12px, env(safe-area-inset-left)); }
}
/* no computador, a coluna sobe um tico e fica mais justa: com o botão novo, o "Entrar com código"
   descia para baixo do cartão de criar mundo */
@media (min-aspect-ratio: 1/1) and (min-height: 521px) {
  body .titulo-menu > .menu-titulo { top: max(13vh, calc(env(safe-area-inset-top) + 12px)); gap: 9px; }
  body .titulo-menu > .menu-titulo .dupla { gap: 9px; }
  body .titulo-menu > .menu-titulo .botao-jogo:not(.primario) { min-height: 48px; }
}
@media (min-aspect-ratio: 1/1) and (max-height: 520px) {
  .menu-titulo .botao-brincar-junto { --bj-h: 36px; min-height: 42px; padding-top: 2px; padding-bottom: 2px; }
  .menu-titulo .botao-brincar-junto .bj-texto { font-size: 1.08rem; }
}
/* a bandeirinha do mundo, na tela de título */
/* (no alto, à direita: à esquerda, tapava o "K" do nome) */
.bandeirinha-mundo { position: fixed; z-index: 6; right: max(10px, env(safe-area-inset-right)); top: max(8px, env(safe-area-inset-top)); width: 74px; height: 92px; pointer-events: none; }
.bandeirinha-mundo .mastro { position: absolute; left: 6px; top: 0; width: 7px; height: 100%; border-radius: 4px; background: linear-gradient(90deg, #fff, #d7c8ac); box-shadow: 1px 0 0 rgba(0,0,0,.15); }
.bandeirinha-mundo .bola { position: absolute; left: 2px; top: -4px; width: 15px; height: 15px; border-radius: 50%; background: ${MEL}; box-shadow: inset 0 -3px 0 #c06f00; }
.bandeirinha-mundo .pano { position: absolute; left: 13px; top: 7px; width: 58px; height: 50px; border-radius: 4px 12px 12px 4px; background: ${CREME};
  box-shadow: 0 4px 0 #e3cfa8; display: grid; place-items: center; transform-origin: 0 50%; animation: pano 2.4s ease-in-out infinite; }
.bandeirinha-mundo .pano svg { width: 42px; height: 42px; }
@keyframes pano { 0%, 100% { transform: skewY(0deg); } 50% { transform: skewY(-4deg) scaleX(.97); } }
/* a prancha dos brasões (só para as fotos) */
.esb041-prancha { position: fixed; z-index: 70; left: 0; top: 0; width: 1240px; box-sizing: border-box; padding: 22px 36px 30px; background: ${CREME}; color: ${NOITE};
  font-family: 'Baloo 2', var(--jogo), ui-rounded, system-ui, sans-serif; }
.esb041-prancha h2 { margin: 8px 0 6px; font-size: 1.5rem; font-weight: 800; }
.esb041-prancha h2 small { font-size: .9rem; opacity: .6; }
.esb041-prancha figure { margin: 0; display: grid; justify-items: center; gap: 2px; }
.esb041-prancha figcaption { font: 700 .95rem var(--jogo); opacity: .75; }
.esb041-prancha .brasao { display: block; width: 100%; height: 100%; }
.esb041-prancha .grade-b { display: grid; grid-template-columns: repeat(8, 1fr); gap: 8px 10px; margin-bottom: 8px; }
.esb041-prancha .grade-e { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 10px; }
.esb041-prancha .tres { display: flex; align-items: flex-end; gap: 10px; }
.esb041-prancha .cartao-mini { padding: 6px; border-radius: 14px; background: #fff; box-shadow: 0 4px 0 #e3cfa8; }
.esb041-prancha .bandeira-mini { position: relative; width: 64px; height: 82px; }
.esb041-prancha .bandeira-mini .pau { position: absolute; left: 4px; top: 0; width: 6px; height: 100%; border-radius: 3px; background: linear-gradient(90deg, #fff, #d7c8ac); }
.esb041-prancha .pano-mini { position: absolute; left: 10px; top: 6px; width: 52px; height: 48px; border-radius: 3px 10px 10px 3px; background: ${CREME}; box-shadow: 0 3px 0 #e3cfa8, 0 0 0 1px #eadbc0; display: grid; place-items: center; }
/* o puf de quem chega no mundo do dono e o dedinho do toque (só para a prancha do fluxo) */
.esb041-puf { position: fixed; z-index: 62; left: 50%; top: 52%; width: 0; height: 0; pointer-events: none; }
.esb041-puf i { position: absolute; width: 14px; height: 14px; border-radius: 4px; transform: translate(var(--dx), var(--dy)) rotate(45deg); opacity: .95; }
.esb041-dedo { position: fixed; z-index: 63; width: 46px; height: 46px; border-radius: 50%; background: rgba(255,255,255,.85);
  box-shadow: 0 0 0 6px rgba(255,255,255,.45), 0 4px 10px rgba(30,42,90,.35); transform: translate(-50%, -50%); pointer-events: none; }
`;

// ------------------------------------------------------------------ a API dos testes
interface Esboco041 {
  /** Abre a lista "quem está jogando agora". */
  lista(): void;
  /** Bate na porta do mundo `i` da lista. */
  espera(i: number): void;
  aceito(): void;
  recusado(): void;
  /** No mundo do dono (já jogando): o cartão de quem bateu, por cima do jogo. */
  dono(): void;
  /** O mastro com a bandeirinha do mundo perto do ponto de chegada. Devolve onde ficou. */
  mastro(): number[] | null;
  /** No mundo do dono: o amigo que bateu aparece perto, com um puf de brilhinhos. */
  chegou(): void;
  /** No cartão do dono: o dedo tocando no verde (`sim`) ou no ✗. */
  tocar(qual: number): void;
  fechar(): void;
  /** A prancha dos brasões: os 16 bichos, as 8 cores e os 4 enfeites (grande, no cartão e na bandeirinha). */
  brasoes(): void;
}
declare global {
  interface Window {
    __esboco041?: Esboco041;
  }
}

export function prepararEsboco041(): void {
  const st = document.createElement('style');
  st.textContent = CSS;
  document.head.append(st);

  // a camada da criança que procura (a lista, a espera e as respostas)
  const camada = document.createElement('div');
  camada.className = 'esb041';
  camada.innerHTML = `<div class="fundo-ceu"></div>`;
  document.body.append(camada);
  const camadaDono = document.createElement('div');
  camadaDono.className = 'esb041-dono';
  document.body.append(camadaDono);

  const limpar = () => {
    camada.className = 'esb041';
    camada.replaceChildren();
    camada.insertAdjacentHTML('beforeend', `<div class="fundo-ceu"></div>`);
  };
  const botaoFechar = (aoTocar: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'botao-redondo';
    b.setAttribute('aria-label', 'Voltar');
    b.innerHTML = ICONE_VOLTAR;
    b.addEventListener('click', aoTocar);
    return b;
  };

  // ---------------------------------------------------------------- 1. a lista
  let indiceEspera = 0;
  function lista(): void {
    limpar();
    camada.classList.add('ativo');
    camada.append(botaoFechar(() => fechar()));
    const topo = document.createElement('div');
    topo.className = 'topo';
    const selo = document.createElement('div');
    selo.className = 'selo-topo';
    selo.append(marcaBrincarJunto());
    topo.append(selo);
    camada.append(topo);
    const grade = document.createElement('div');
    grade.className = 'grade';
    MUNDOS.forEach((m, i) => {
      const c = document.createElement('button');
      c.type = 'button';
      c.className = 'cartao-mundo';
      c.setAttribute('aria-label', nomeDoMundo(m.bicho, m.cor));
      c.innerHTML = `<div class="miniatura" style="background-image:url('${miniaturaDoTema(m.tema)}')">
          <div class="gente">${'<i></i>'.repeat(m.gente)}</div>
          ${svgBrasao(m.bicho, m.cor)}
        </div>
        <div class="nome-mundo">${nomeDoMundo(m.bicho, m.cor)}</div>`;
      c.addEventListener('click', () => espera(i));
      grade.append(c);
    });
    camada.append(grade);
  }

  // ---------------------------------------------------------------- 2. a espera na porta
  function espera(i: number): void {
    indiceEspera = i;
    const m = MUNDOS[i];
    limpar();
    camada.classList.add('ativo');
    camada.append(botaoFechar(() => lista()));
    const palco = document.createElement('div');
    palco.className = 'palco-porta';
    palco.innerHTML = htmlPorta(m);
    const crianca = document.createElement('canvas');
    crianca.className = 'crianca';
    fotografarBoneco(crianca, VISITANTE, 'corpo', 420, { giro: -0.5 });
    palco.prepend(crianca);
    for (const [x, y, w] of [
      [8, 14, 26],
      [62, 8, 30],
      [40, 30, 20],
    ])
      camada.insertAdjacentHTML('beforeend', `<div class="nuvem" style="left:${x}%;top:${y}%;width:${w}vmin"></div>`);
    camada.append(palco);
    // a campainha tocando, ao lado da porta
    const sino = document.createElement('div');
    sino.className = 'campainha';
    sino.innerHTML = `<div class="ondas"></div>${ICONE_CAMPAINHA}`;
    camada.append(sino);
    requestAnimationFrame(() => {
      // a campainha no alto do batente, à direita (sempre dentro da tela)
      const p = palco.querySelector<HTMLElement>('.porta')!.getBoundingClientRect();
      const s = sino.getBoundingClientRect();
      sino.style.left = `${Math.min(window.innerWidth - s.width - 8, p.right - s.width * 0.35)}px`;
      sino.style.top = `${p.top - s.height * 0.75}px`;
    });
    // os brilhos de quando a porta se abre
    const brilhos = document.createElement('div');
    brilhos.className = 'brilhos';
    const cores = [MEL, LILAS, '#fff', m.cor.hex];
    for (let k = 0; k < 14; k++) {
      const b = document.createElement('i');
      b.style.left = `${38 + Math.random() * 30}%`;
      b.style.top = `${30 + Math.random() * 40}%`;
      b.style.background = cores[k % cores.length];
      b.style.animationDelay = `${(k % 7) * 0.18}s`;
      brilhos.append(b);
    }
    camada.append(brilhos);
    tocarCampainha();
  }
  function aceito(): void {
    // a criança anda até o vão da porta (a conta é na tela: a porta fica ao lado dela)
    const c = camada.querySelector<HTMLElement>('.crianca');
    const p = camada.querySelector<HTMLElement>('.porta');
    if (c && p) {
      const rc = c.getBoundingClientRect();
      const rp = p.getBoundingClientRect();
      camada.style.setProperty('--ate-a-porta', `${rp.left + rp.width / 2 - (rc.left + rc.width / 2)}px`);
    }
    camada.classList.add('aceito');
    camada.classList.remove('recusado');
  }
  function recusado(): void {
    camada.classList.add('recusado');
    camada.classList.remove('aceito');
    const m = MUNDOS[indiceEspera];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'voltar-lista';
    b.setAttribute('aria-label', 'Voltar para os mundos');
    b.innerHTML = `<div class="mini-selo">${ICONE_DUAS_CARINHAS}</div>`;
    b.addEventListener('click', () => lista());
    camada.append(b);
    void m;
    // (sem resposta em uns 30 s, o mesmo: e, sozinho, de volta à lista depois de uns segundos)
  }

  // ---------------------------------------------------------------- 3. o cartão do dono
  function dono(): void {
    camadaDono.replaceChildren();
    const cartao = document.createElement('div');
    cartao.className = 'cartao';
    const quem = document.createElement('div');
    quem.className = 'quem';
    const cara = document.createElement('canvas');
    fotografarBoneco(cara, VISITANTE, 'cabeca', 360);
    quem.append(cara);
    quem.insertAdjacentHTML('beforeend', `<div class="campainha-dono">${ICONE_CAMPAINHA}</div>`);
    const botoes = document.createElement('div');
    botoes.className = 'botoes';
    const sim = document.createElement('button');
    sim.type = 'button';
    sim.className = 'sim';
    sim.setAttribute('aria-label', 'Deixar entrar');
    sim.innerHTML = ICONE_PORTA_ABRINDO;
    const nao = document.createElement('button');
    nao.type = 'button';
    nao.className = 'nao';
    nao.setAttribute('aria-label', 'Agora não');
    nao.innerHTML = ICONE_X;
    sim.addEventListener('click', () => camadaDono.classList.remove('ativo'));
    nao.addEventListener('click', () => camadaDono.classList.remove('ativo'));
    botoes.append(sim, nao);
    cartao.append(quem, botoes);
    camadaDono.append(cartao);
    camadaDono.classList.add('ativo');
    tocarCampainha();
  }

  function fechar(): void {
    limpar();
    camadaDono.classList.remove('ativo');
  }

  // ---------------------------------------------------------------- a campainha (som de código)
  function tocarCampainha(): void {
    try {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const t = ctx.currentTime;
      // "dim-dom": duas notas macias de sininho
      for (const [f, d] of [
        [880, 0],
        [660, 0.32],
      ] as const) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + d);
        g.gain.exponentialRampToValueAtTime(0.22, t + d + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.9);
        o.connect(g).connect(ctx.destination);
        o.start(t + d);
        o.stop(t + d + 1);
      }
    } catch {
      // sem som: o esboço segue
    }
  }

  // ---------------------------------------------------------------- o botão e a bandeirinha do título
  const prepararTitulo = () => {
    const menu = document.querySelector<HTMLElement>('.menu-titulo');
    if (!menu) {
      setTimeout(prepararTitulo, 200);
      return;
    }
    if (!menu.querySelector('.botao-brincar-junto')) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'botao-jogo botao-brincar-junto';
      b.setAttribute('aria-label', 'Brincar junto');
      b.setAttribute('data-brincar-junto', '');
      b.append(marcaBrincarJunto());
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        lista();
      });
      const jogar = menu.querySelector('[data-jogar-titulo]');
      if (jogar) jogar.after(b);
      else menu.prepend(b);
    }
    const entrada = document.querySelector<HTMLElement>('.entrada');
    if (entrada && !entrada.querySelector('.bandeirinha-mundo')) {
      const f = document.createElement('div');
      f.className = 'bandeirinha-mundo';
      f.setAttribute('aria-hidden', 'true');
      f.innerHTML = `<div class="mastro"></div><div class="bola"></div><div class="pano">${svgBrasao(MEU_MUNDO.bicho, MEU_MUNDO.cor)}</div>`;
      entrada.append(f);
    }
  };
  prepararTitulo();

  // ---------------------------------------------------------------- o mastro no mundo
  function mastro(): number[] | null {
    const e = window.__brumaluz;
    if (!e?.cenaBabylon || !e.bloco || !e.jogadorPes) return null;
    const scene = e.cenaBabylon() as Scene;
    const [px, py, pz] = e.jogadorPes();
    const cam = scene.activeCamera as unknown as { rotation?: { y: number } } | null;
    const yaw = cam?.rotation?.y ?? 0;
    const solido = (x: number, y: number, z: number) => {
      const b = e.bloco!(Math.floor(x), Math.floor(y), Math.floor(z));
      return b !== Bloco.AR && b !== Bloco.AGUA && !!obterBloco(b)?.solido;
    };
    // uns 4 blocos à frente e 1,5 para a esquerda, no chão (a bandeira abre para o meio da tela)
    const x = px + Math.sin(yaw) * 4 - Math.cos(yaw) * 1.5;
    const z = pz + Math.cos(yaw) * 4 + Math.sin(yaw) * 1.5;
    let y = Math.floor(py) + 4;
    while (y > py - 6 && !solido(x, y - 1, z)) y--;
    const raiz = new TransformNode('esb041-mastro', scene);
    raiz.position.set(Math.floor(x) + 0.5, y, Math.floor(z) + 0.5);
    // (a bandeira de frente para quem chega, um tico virada)
    raiz.rotation.y = yaw + 0.25;
    const mat = (nome: string, hex: string) => {
      const m = new StandardMaterial(nome, scene);
      m.diffuseColor = Color3.FromHexString(hex);
      m.specularColor = new Color3(0.15, 0.15, 0.15);
      return m;
    };
    const creme = mat('esb041-creme', '#f4ead6');
    const mel = mat('esb041-mel', MEL);
    // o pé, o mastro em gomos e a bola no alto
    const pe = MeshBuilder.CreateBox('esb041-pe', { width: 0.7, height: 0.2, depth: 0.7 }, scene);
    pe.material = mel;
    pe.position.y = 0.1;
    pe.parent = raiz;
    for (let k = 0; k < 6; k++) {
      const g = MeshBuilder.CreateBox(`esb041-gomo${k}`, { width: 0.16, height: 0.5, depth: 0.16 }, scene);
      g.material = k % 2 ? mel : creme;
      g.position.y = 0.2 + 0.25 + k * 0.5;
      g.parent = raiz;
    }
    const bola = MeshBuilder.CreateSphere('esb041-bola', { diameter: 0.32, segments: 10 }, scene);
    bola.material = mel;
    bola.position.y = 3.35;
    bola.parent = raiz;
    // a bandeira com o brasão
    const tex = new DynamicTexture('esb041-bandeira', { width: 512, height: 384 }, scene, true);
    const g = tex.getContext() as unknown as CanvasRenderingContext2D;
    g.fillStyle = CREME;
    g.fillRect(0, 0, 512, 384);
    g.fillStyle = MEU_MUNDO.cor.hex;
    g.fillRect(0, 344, 512, 40);
    tex.update();
    const img = new Image();
    img.onload = () => {
      g.drawImage(img, 106, 22, 300, 300);
      tex.update();
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgBrasao(MEU_MUNDO.bicho, MEU_MUNDO.cor).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" '))}`;
    const pano = MeshBuilder.CreatePlane('esb041-pano', { width: 1.6, height: 1.2, sideOrientation: 2 }, scene);
    const mp = new StandardMaterial('esb041-pano-mat', scene);
    mp.diffuseTexture = tex;
    // (mais acesa: com a luz do dia de lado, o creme do pano virava cinza)
    mp.emissiveColor = new Color3(0.7, 0.7, 0.7);
    mp.specularColor = Color3.Black();
    mp.backFaceCulling = false;
    pano.material = mp;
    pano.position.set(0.88, 2.65, 0);
    pano.parent = raiz;
    return [raiz.position.x, raiz.position.y, raiz.position.z];
  }

  // ---------------------------------------------------------------- o amigo chegando no mundo do dono
  function chegou(): void {
    camadaDono.classList.remove('ativo');
    const e = window.__brumaluz;
    if (!e?.amigosDeTeste || !e.jogadorPes || !e.cenaBabylon) return;
    const [px, py, pz] = e.jogadorPes();
    const cam = (e.cenaBabylon() as Scene).activeCamera as unknown as { rotation?: { y: number } } | null;
    const yaw = cam?.rotation?.y ?? 0;
    // uns 3 blocos à frente, um tico para a direita, virado para o dono
    const x = px + Math.sin(yaw) * 3 + Math.cos(yaw) * 0.8;
    const z = pz + Math.cos(yaw) * 3 - Math.sin(yaw) * 0.8;
    e.amigosDeTeste([{ id: 'esb041-amigo', aparencia: VISITANTE as unknown as Record<string, unknown>, x, y: py, z, yaw: yaw + Math.PI }]);
    // o puf de brilhinhos em volta de quem chegou (na tela, por cima)
    const puf = document.createElement('div');
    puf.className = 'esb041-puf';
    for (let k = 0; k < 12; k++) {
      const b = document.createElement('i');
      const a = (k / 12) * Math.PI * 2;
      b.style.setProperty('--dx', `${Math.cos(a) * 90}px`);
      b.style.setProperty('--dy', `${Math.sin(a) * 90}px`);
      b.style.background = [MEL, LILAS, '#fff', '#3dbe6b'][k % 4];
      puf.append(b);
    }
    document.body.append(puf);
    setTimeout(() => puf.remove(), 4000);
  }
  function tocar(qual: number): void {
    const alvo = camadaDono.querySelector<HTMLElement>(qual ? '.sim' : '.nao');
    if (!alvo) return;
    const r = alvo.getBoundingClientRect();
    const dedo = document.createElement('div');
    dedo.className = 'esb041-dedo';
    dedo.style.left = `${r.left + r.width * 0.62}px`;
    dedo.style.top = `${r.top + r.height * 0.55}px`;
    document.body.append(dedo);
    alvo.style.transform = 'translateY(5px)';
    alvo.style.boxShadow = 'none';
  }

  // ---------------------------------------------------------------- a prancha dos brasões
  function brasoes(): void {
    document.querySelector('.esb041-prancha')?.remove();
    const p = document.createElement('div');
    p.className = 'esb041-prancha';
    const azul = cor('azul');
    const celula = (svg: string, nome: string, tam = 104) =>
      `<figure><div style="width:${tam}px;height:${tam}px">${svg}</div><figcaption>${nome}</figcaption></figure>`;
    const bichos = IDS_BICHOS.map((b) => celula(svgBrasao(b, azul), BICHOS[b].nome)).join('');
    // (as cores na ordem da roda, mas cada brasão com uma só: nada de faixa colorida)
    const ordemCores = ['vermelho', 'laranja', 'amarelo', 'verde', 'turquesa', 'azul', 'lilas', 'rosa'];
    const cores = ordemCores.map((id) => celula(svgBrasao('urso', cor(id)), cor(id).m)).join('');
    const NOMES_ENFEITE: Record<Enfeite, string> = { nenhum: 'Nenhum', chapeu: 'Chapéu', laco: 'Laço', estrelinha: 'Estrelinha' };
    const linhaEnfeites = (b: Bicho, c: Cor) =>
      IDS_ENFEITES.map(
        (e) => `<figure class="enfeite"><div class="tres">
            <div style="width:104px;height:104px">${svgBrasao(b, c, e)}</div>
            <div class="cartao-mini"><div style="width:66px;height:66px">${svgBrasao(b, c, e)}</div></div>
            <div class="bandeira-mini"><div class="pau"></div><div class="pano-mini"><div style="width:42px;height:42px">${svgBrasao(b, c, e, true)}</div></div></div>
          </div><figcaption>${NOMES_ENFEITE[e]}</figcaption></figure>`,
      ).join('');
    p.innerHTML = `
      <h2>Os 16 bichos <small>(em azul)</small></h2><div class="grade-b">${bichos}</div>
      <h2>As 8 cores <small>(no urso)</small></h2><div class="grade-b">${cores}</div>
      <h2>Os 4 enfeites <small>(grande, no cartão de 66 px e na bandeirinha de 42 px)</small></h2>
      <div class="grade-e">${linhaEnfeites('girafa', cor('laranja'))}</div>
      <div class="grade-e">${linhaEnfeites('pinguim', cor('rosa'))}</div>`;
    document.body.append(p);
  }

  window.__esboco041 = { lista, espera, aceito, recusado, dono, mastro, chegou, tocar, fechar, brasoes };
}
