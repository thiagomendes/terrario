/**
 * Spec 041 (T05/T06): o desenho dos 512 brasões do "Brincar junto" (16 bichos, 8 cores e 4
 * enfeites), trazido do esboço aprovado (`esboco/041-brincar-junto`). Os ids vêm de
 * `src/rede/brasao.ts` (o arquivo puro que o servidor importa); aqui fica só o desenho, em SVG.
 *
 * O selo redondo de brinquedo, na cor do brasão, com o bicho em creme e os detalhes em
 * azul-noite. Nada de arco-íris (uma cor por brasão) nem de personagem conhecido.
 */
import type { Brasao, IdBicho, IdCor, IdEnfeite } from '../../rede/brasao';

export const NOITE = '#1e2a5a';
export const CREME = '#fff8ec';
export const MEL = '#f29a0e';
export const LILAS = '#9a72de';
export const CEU = '#5bb6f0';

/** A cor do selo e o tom escuro dela (a sombra e os detalhes). */
export const COR_DO_BRASAO: Readonly<Record<IdCor, { hex: string; escuro: string }>> = {
  vermelho: { hex: '#e8574f', escuro: '#b3332d' },
  // (o turquesa fundo, de mar: mais escuro que o verde e o azul, para não se confundir com eles)
  turquesa: { hex: '#0d8f8f', escuro: '#086262' },
  laranja: { hex: '#f29a0e', escuro: '#c06f00' },
  azul: { hex: '#3e9be0', escuro: '#2068a8' },
  verde: { hex: '#3dbe6b', escuro: '#22894a' },
  lilas: { hex: '#9a72de', escuro: '#6a48ae' },
  rosa: { hex: '#f27a99', escuro: '#c44d6e' },
  amarelo: { hex: '#f3b51c', escuro: '#b98200' },
};

/**
 * As cores na lupa, numa ordem fixa embaralhada (fora da ordem do espectro: em fila, as 8 cores
 * viravam um arco-íris).
 */
export const CORES_DA_LUPA: readonly IdCor[] = [
  'azul',
  'rosa',
  'verde',
  'laranja',
  'lilas',
  'amarelo',
  'turquesa',
  'vermelho',
];

/**
 * Onde o chapeuzinho senta em cada bicho (no alto da cabeça, na caixa de 100 × 100 do desenho) e
 * quanto ele inclina.
 */
const TOPO_DA_CABECA: Readonly<Record<IdBicho, [number, number, number]>> = {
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

type Cor = { hex: string; escuro: string };

/** O desenho do bicho (em creme, com os detalhes em azul-noite), numa caixa de 100 × 100. */
function desenhoDoBicho(b: IdBicho, cor: Cor): string {
  const C = CREME;
  const N = NOITE;
  const olho = (x: number, y: number, r = 4) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${N}"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.4}" r="${r * 0.35}" fill="#fff"/>`;
  const bochecha = (x: number, y: number) =>
    `<ellipse cx="${x}" cy="${y}" rx="4.5" ry="3" fill="#f7849e" opacity=".75"/>`;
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
      // óculos, o bico, as asinhas abertas dos lados e os pezinhos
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
      // a boca de "w" e os bigodes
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
      // as orelhonas caídas em caramelo, o focinho e a linguinha (sem mancha no olho: na cor do
      // selo, ela parecia um olho roxo)
      return `<rect x="24" y="28" width="52" height="52" rx="24" fill="${C}"/>
        <ellipse cx="22" cy="52" rx="9" ry="20" fill="#b07a4f" transform="rotate(14 22 52)"/>
        <ellipse cx="78" cy="52" rx="9" ry="20" fill="#b07a4f" transform="rotate(-14 78 52)"/>
        <ellipse cx="50" cy="66" rx="14" ry="10" fill="#fff" opacity=".55"/>
        ${olho(39, 48, 4.2)}${olho(61, 48, 4.2)}${bochecha(33, 60)}${bochecha(67, 60)}
        <ellipse cx="50" cy="61" rx="5.5" ry="4" fill="${N}"/>
        <path d="M44 67 Q47 70 50 66 Q53 70 56 67" stroke="${N}" stroke-width="2" fill="none" stroke-linecap="round"/>
        <path d="M47 69 L53 69 Q53 76 50 76 Q47 76 47 69 Z" fill="#f7849e"/>`;
    case 'leao':
      // a juba de pontas, num caramelo escuro fixo (outro tom que o do selo: pequena, a juba
      // redonda na cor do selo virava orelha de urso), a cara creme e as orelhinhas
      return `<path d="${Array.from({ length: 14 }, (_, k) => {
        const p = (a: number, r: number) =>
          `${(50 + Math.cos(a) * r).toFixed(1)} ${(54 + Math.sin(a) * r).toFixed(1)}`;
        return `${k ? 'L' : 'M'}${p((k / 14) * Math.PI * 2, 29)} L${p(((k + 0.5) / 14) * Math.PI * 2, 42)}`;
      }).join(' ')} Z" fill="#7a3f14" stroke="${N}" stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx="50" cy="54" r="30" fill="#7a3f14"/>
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
 * O enfeite do brasão, na caixa de 120 × 120 do selo. `pequeno` (a bandeirinha e o mastro vistos
 * de longe): o chapéu e a estrelinha bem maiores, para lerem do tamanho de uma unha.
 */
function desenhoEnfeite(e: IdEnfeite, b: IdBicho, pequeno: boolean): string {
  const N = NOITE;
  switch (e) {
    case 'nenhum':
      return '';
    case 'chapeu': {
      const [x, y, giro] = TOPO_DA_CABECA[b];
      return desenhoChapeu(x + 10, y + 10 + (pequeno ? 3 : 0), giro, pequeno ? 1.75 : 1.2);
    }
    case 'laco':
      // o laço de fita creme embaixo do selo, como numa medalha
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

/** O brasão: o selo redondo de brinquedo, na cor, com o bicho no meio (SVG em texto). */
export function svgBrasao(b: Brasao, pequeno = false, contorno = false): string {
  const cor = COR_DO_BRASAO[b.cor];
  // (4º portão: na bandeirinha, de longe e ao sol, o bicho claro some no fundo claro; um
  // contorno escuro em volta dele o separa do fundo. Só na imagem do pano: o id é um só)
  const filtro = contorno
    ? `<defs><filter id="bj-contorno" x="-10%" y="-10%" width="120%" height="120%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="2.6" result="g"/>
        <feFlood flood-color="#3a2a1c"/><feComposite in2="g" operator="in" result="c"/>
        <feMerge><feMergeNode in="c"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter></defs>`
    : '';
  // (overflow visível: o pompom do chapéu da girafa passa um tico do alto do selo; 4º portão:
  // a moldura sem o pontilhado dourado)
  return `<svg class="brasao" viewBox="0 0 120 120" overflow="visible" aria-hidden="true">${filtro}
    <circle cx="60" cy="64" r="54" fill="${cor.escuro}"/>
    <circle cx="60" cy="60" r="54" fill="${cor.hex}"/>
    <path d="M24 40 Q40 14 70 12" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".35"/>
    <g${contorno ? ' filter="url(#bj-contorno)"' : ''}><g transform="translate(10 10)">${desenhoDoBicho(b.bicho, cor)}</g>
    ${desenhoEnfeite(b.enfeite, b.bicho, pequeno)}</g>
  </svg>`;
}

/** Só o bicho (na lupa: os 16 bichos, sem o enfeite), num selo creme. */
export function svgBichoDaLupa(bicho: IdBicho): string {
  return svgBrasao({ bicho, cor: 'azul', enfeite: 'nenhum' });
}

/** O SVG com o xmlns e o tamanho, para virar imagem (a textura da bandeirinha no mundo). */
export function svgBrasaoComoImagem(b: Brasao, tamanho: number, pequeno = true, contorno = false): string {
  return svgBrasao(b, pequeno, contorno).replace(
    '<svg ',
    `<svg xmlns="http://www.w3.org/2000/svg" width="${tamanho}" height="${tamanho}" `,
  );
}
