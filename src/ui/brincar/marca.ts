/**
 * Spec 041 (T06): a marca do "Brincar junto" e os ícones das telas dele, trazidos do esboço
 * aprovado (`esboco/041-brincar-junto`). A marca é a mesma no botão do título e no selo do alto
 * da lista: dois bonecos de verdade do jogo (fotografados pelo `fotografarBoneco`, como as
 * cabeças da turma), a luzinha verde de online e o nome, para os adultos, na Baloo 2.
 */
import { fotografarBoneco } from '../../render/fotoBoneco';
import { normalizarAparencia } from '../../personagem/aparencia';
import { CEU, CREME, LILAS, MEL, NOITE } from './brasao';

/** O verde-água da peça do brincar junto (e o degrau dela). */
export const VERDE_AGUA = '#34c4a7';
export const VERDE_AGUA_FUNDO = '#1d8f78';

const AMIGO_A = normalizarAparencia({
  corpo: 'feminino',
  pele: 0,
  cabeloEstilo: 5,
  cabeloCor: 2,
  roupaCor: 1,
});
const AMIGO_B = normalizarAparencia({
  corpo: 'masculino',
  pele: 3,
  cabeloEstilo: 0,
  cabeloCor: 1,
  roupaCor: 2,
});

/**
 * A reserva dos dois amigos, desenhada leve em vetor com os mesmos bonecos (a cabeçona
 * quadradinha, o cabelo e a roupa de cada um), enquanto a foto do estúdio não chega: o botão e o
 * selo nunca ficam só com o texto.
 */
function reservaDoAmigo(pele: string, cabelo: string, roupa: string, menina: boolean): string {
  const N = NOITE;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 100" width="176" height="220">
    <rect x="16" y="74" width="48" height="30" rx="9" fill="${roupa}"/>
    <rect x="10" y="12" width="60" height="58" rx="13" fill="${pele}"/>
    <path d="M10 34 Q10 8 40 8 Q70 8 70 34 L70 26 Q56 18 40 20 Q22 20 10 30 Z" fill="${cabelo}"/>
    ${menina ? `<rect x="6" y="22" width="11" height="40" rx="5" fill="${cabelo}"/><rect x="63" y="22" width="11" height="40" rx="5" fill="${cabelo}"/>` : ''}
    <rect x="25" y="38" width="7" height="9" rx="2.5" fill="${N}"/><rect x="48" y="38" width="7" height="9" rx="2.5" fill="${N}"/>
    <rect x="26.5" y="39" width="2.6" height="3" rx="1" fill="#fff"/><rect x="49.5" y="39" width="2.6" height="3" rx="1" fill="#fff"/>
    <ellipse cx="22" cy="54" rx="5" ry="3" fill="#f7849e" opacity=".75"/><ellipse cx="58" cy="54" rx="5" ry="3" fill="#f7849e" opacity=".75"/>
    <path d="M35 56 Q40 60 45 56" stroke="${N}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
const RESERVAS: readonly [string, string] = [
  reservaDoAmigo('#f3cfae', '#7a4a2a', '#5b8fe0', true),
  reservaDoAmigo('#9c6b45', '#2c1e18', '#3dbe6b', false),
];

/**
 * A foto dos dois amigos é tirada uma vez só, guardada como imagem e usada em todo lugar (o botão
 * do título, o selo da lista, o voltar do "agora não"). Até ela chegar, a reserva.
 */
let fotosDosAmigos: [string, string] | null = null;
let pedindoFotos = false;
const esperandoFotos = new Set<HTMLImageElement[]>();

/** A foto chegou de verdade? (o canvas tem tinta: o estúdio pode demorar com o mundo carregando) */
function temTinta(c: HTMLCanvasElement): boolean {
  try {
    const t = document.createElement('canvas');
    t.width = 22;
    t.height = 28;
    const g = t.getContext('2d');
    if (!g) return false;
    g.drawImage(c, 0, 0, t.width, t.height);
    const px = g.getImageData(0, 0, t.width, t.height).data;
    let n = 0;
    for (let i = 3; i < px.length; i += 4) if (px[i] > 40) n++;
    return n > 60;
  } catch {
    return false;
  }
}

export function pedirFotosDosAmigos(): void {
  if (fotosDosAmigos || pedindoFotos) return;
  pedindoFotos = true;
  let rodada = 0;
  const fotografar = () => {
    // (cada rodada num tamanho um tico diferente: uma foto em branco guardada não volta)
    const canvases = ([AMIGO_A, AMIGO_B] as const).map((ap, i) => {
      const c = document.createElement('canvas');
      fotografarBoneco(c, ap, 'retrato', 220 + rodada, { giro: i ? -0.32 : 0.32 });
      return c;
    });
    let olhadas = 0;
    const conferir = () => {
      if (canvases.every(temTinta)) {
        fotosDosAmigos = [canvases[0].toDataURL('image/png'), canvases[1].toDataURL('image/png')];
        for (const imgs of esperandoFotos) imgs.forEach((img, k) => {
          img.src = fotosDosAmigos![k];
          img.dataset.bjFoto = 'estudio';
        });
        esperandoFotos.clear();
        return;
      }
      if (++olhadas < 20) setTimeout(conferir, 250);
      else if (++rodada < 8) fotografar();
      else pedindoFotos = false;
    };
    setTimeout(conferir, 150);
  };
  fotografar();
}

/** Os dois amigos de verdade, de perto e virados um para o outro, com a luzinha de online. */
export function amigosDaMarca(): HTMLElement {
  const amigos = document.createElement('span');
  amigos.className = 'bj-amigos';
  const imgs = [0, 1].map((k) => {
    const img = document.createElement('img');
    img.alt = '';
    img.className = 'bj-amigo';
    img.src = fotosDosAmigos ? fotosDosAmigos[k] : RESERVAS[k];
    img.dataset.bjFoto = fotosDosAmigos ? 'estudio' : 'reserva';
    amigos.append(img);
    return img;
  });
  // (a foto é pedida pela tela do "Brincar junto", montada no título: dentro de um mundo, o
  // botão escondido do título fica com a reserva e não abre o estúdio)
  if (!fotosDosAmigos) esperandoFotos.add(imgs);
  amigos.insertAdjacentHTML(
    'beforeend',
    `<span class="bj-online"><i class="o1"></i><i class="o2"></i><b></b></span>`,
  );
  return amigos;
}

/** A marca inteira: os amigos e o nome. */
export function marcaBrincarJunto(): HTMLElement {
  const m = document.createElement('span');
  m.className = 'bj-marca';
  m.append(amigosDaMarca());
  m.insertAdjacentHTML('beforeend', `<span class="bj-texto">Brincar junto</span>`);
  return m;
}

// ------------------------------------------------------------------ os ícones (sem texto)
export const ICONE_CAMPAINHA = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M32 8 Q50 8 50 30 L50 42 L56 48 L8 48 L14 42 L14 30 Q14 8 32 8 Z" fill="${MEL}" stroke="${NOITE}" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="32" cy="53" r="6" fill="${MEL}" stroke="${NOITE}" stroke-width="3"/>
  <path d="M22 20 Q24 14 30 13" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>
</svg>`;
/**
 * 4º portão: um desenho só de porta nos três lugares (o botão do mundo do aparelho, o verde do
 * cartão do dono e a porta grande da espera): o arco lilás, a folha mel aberta e a luz do mundo
 * no vão, com o aro creme para ler em cima de qualquer fundo.
 */
export const ICONE_PORTA_ABERTA = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M11 59 L11 27 Q11 5 32 5 Q53 5 53 27 L53 59 Z" fill="${LILAS}" stroke="${CREME}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M17 57 L17 28 Q17 11 32 11 Q47 11 47 28 L47 57 Z" fill="#ffe6a6"/>
  <path d="M17 57 L17 28 Q17 11 32 11 Q47 11 47 28 L47 57 Z" fill="#fff5d6" opacity=".6"/>
  <path d="M38 22 l1.4 3 3 .4 -2.2 2 .6 3 -2.8 -1.6 -2.8 1.6 .6 -3 -2.2 -2 3 -.4 z" fill="#fff"/>
  <path d="M17 28 Q17 13 27 11.5 L29 14 L29 60 L17 57 Z" fill="${MEL}" stroke="${NOITE}" stroke-width="2.5" stroke-linejoin="round"/>
  <circle cx="25.5" cy="38" r="2.4" fill="#ffe08a" stroke="${NOITE}" stroke-width="1.5"/>
  <path d="M7 60 L57 60" stroke="${NOITE}" stroke-width="4" stroke-linecap="round"/>
</svg>`;
export const ICONE_PORTA_ABRINDO = ICONE_PORTA_ABERTA;
export const ICONE_X = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M18 18 L46 46 M46 18 L18 46" stroke="#fff" stroke-width="9" stroke-linecap="round"/>
</svg>`;
export const ICONE_VOLTAR = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M38 14 L20 32 L38 50" stroke="${NOITE}" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
export const CORACAO = `<svg viewBox="0 0 64 60" aria-hidden="true">
  <path d="M32 56 Q4 36 6 18 Q8 4 22 4 Q30 4 32 14 Q34 4 42 4 Q56 4 58 18 Q60 36 32 56 Z" fill="#f7849e" stroke="${NOITE}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M16 16 Q18 10 24 10" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".7"/>
</svg>`;
/** A lupa de brinquedo (achar pelo brasão). */
export const ICONE_LUPA = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M40 40 L54 54" stroke="${MEL}" stroke-width="10" stroke-linecap="round"/>
  <path d="M40 40 L54 54" stroke="${NOITE}" stroke-width="3" stroke-linecap="round" opacity=".25"/>
  <circle cx="27" cy="27" r="17" fill="#d8f0ff" stroke="${NOITE}" stroke-width="5"/>
  <path d="M18 22 Q21 16 28 15" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>
</svg>`;
/** O "x" pequeno de tirar o filtro (azul-noite no creme). */
export const ICONE_X_NOITE = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M20 20 L44 44 M44 20 L20 44" stroke="${NOITE}" stroke-width="8" stroke-linecap="round"/>
</svg>`;
/** O cadeado do mundo lotado: escuro, com o aro creme, para ler em cima de qualquer foto. */
export const ICONE_CADEADO = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M20 30 L20 22 Q20 10 32 10 Q44 10 44 22 L44 30" stroke="${CREME}" stroke-width="11" fill="none" stroke-linecap="round"/>
  <path d="M20 30 L20 22 Q20 10 32 10 Q44 10 44 22 L44 30" stroke="${NOITE}" stroke-width="6" fill="none" stroke-linecap="round"/>
  <rect x="10" y="26" width="44" height="34" rx="10" fill="${NOITE}" stroke="${CREME}" stroke-width="3.5"/>
  <circle cx="32" cy="40" r="5" fill="${CREME}"/><path d="M32 43 L32 51" stroke="${CREME}" stroke-width="5" stroke-linecap="round"/>
</svg>`;
/**
 * "Todos": três mundinhos redondos de brinquedo (um de céu, um de grama, um lilás), com o
 * contorno azul-noite: lê em cima do creme e do mel da aba escolhida.
 */
export const ICONE_TODOS = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <circle cx="21" cy="24" r="13" fill="${CEU}" stroke="${NOITE}" stroke-width="3"/>
  <path d="M10 28 Q16 22 22 27 Q28 31 33 26" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>
  <circle cx="44" cy="22" r="11" fill="${LILAS}" stroke="${NOITE}" stroke-width="3"/>
  <path d="M38 17 L41 15 M47 26 L50 24" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>
  <circle cx="32" cy="44" r="14" fill="#3dbe6b" stroke="${NOITE}" stroke-width="3"/>
  <path d="M22 44 Q26 38 32 40 Q38 42 42 38" stroke="#9be07f" stroke-width="3.5" fill="none" stroke-linecap="round"/>
  <path d="M30 31 L28 27 M34 31 L36 27" stroke="${NOITE}" stroke-width="2.4" stroke-linecap="round"/>
</svg>`;
/**
 * "Já brinquei aqui": as pegadinhas, como as do guia das missões (por onde a criança já andou).
 * O coração fica só para a recusa (a porta e o esmaecido).
 */
// (4º portão: maiores, e com cara de pé: a planta larga na frente, o calcanhar menor atrás e
// os cinco dedinhos, do maior para o menor)
const PEGADA = (x: number, y: number, giro: number) => `<g transform="translate(${x} ${y}) rotate(${giro}) scale(1.22)">
    <path d="M-6.5 -1 Q-7.5 -9 0 -9 Q7.5 -9 6.5 -1 Q5.5 6 4.2 9 Q4.5 15 0 15 Q-4.5 15 -4.2 9 Q-6 5 -6.5 -1 Z" fill="${MEL}" stroke="${NOITE}" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="-4.6" cy="-12.4" r="2.5" fill="${MEL}" stroke="${NOITE}" stroke-width="1.8"/>
    <circle cx="-0.6" cy="-14" r="2.2" fill="${MEL}" stroke="${NOITE}" stroke-width="1.8"/>
    <circle cx="3" cy="-13.2" r="1.9" fill="${MEL}" stroke="${NOITE}" stroke-width="1.8"/>
    <circle cx="5.9" cy="-11.2" r="1.6" fill="${MEL}" stroke="${NOITE}" stroke-width="1.6"/>
    <circle cx="7.6" cy="-8.4" r="1.3" fill="${MEL}" stroke="${NOITE}" stroke-width="1.5"/>
  </g>`;
export const ICONE_JA_BRINQUEI = `<svg viewBox="0 0 64 64" aria-hidden="true">
  ${PEGADA(20, 40, -12)}${PEGADA(44, 25, 12)}
</svg>`;
/** A lista vazia: a nuvenzinha dormindo em cima do morrinho, com as estrelinhas (sem texto). */
export const DESENHO_VAZIO = `<svg viewBox="0 0 220 160" aria-hidden="true">
  <path d="M40 98 Q40 70 66 72 Q72 46 102 50 Q118 30 142 46 Q172 44 172 74 Q194 78 190 100 Q188 114 170 114 L58 114 Q40 114 40 98 Z" fill="#fff" stroke="${NOITE}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M88 88 Q95 94 102 88 M124 88 Q131 94 138 88" stroke="${NOITE}" stroke-width="4" fill="none" stroke-linecap="round"/>
  <ellipse cx="82" cy="100" rx="7" ry="4.5" fill="#f7849e" opacity=".8"/><ellipse cx="144" cy="100" rx="7" ry="4.5" fill="#f7849e" opacity=".8"/>
  <path d="M107 102 Q113 106 119 102" stroke="${NOITE}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
  <path d="M30 34 l4 9 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1 z" fill="#ffd34d" stroke="${NOITE}" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M186 22 l3 6 6 .6 -4.6 4 1.4 6 -5.4 -3.2 -5.4 3.2 1.4 -6 -4.6 -4 6 -.6 z" fill="#ffd34d" stroke="${NOITE}" stroke-width="2.2" stroke-linejoin="round"/>
</svg>`;

/**
 * A porta de brinquedo, com o brasão do mundo na plaquinha. No vão, a luz do mundo na cor do
 * brasão, com brilhinhos (sem foto: a foto do tema trazia gente pequena, e ninguém do mundo
 * aparece antes de entrar).
 */
export function htmlPorta(brasaoSvg: string, cor: string): string {
  return `<div class="porta">
    <div class="batente"></div>
    <div class="vao" style="--luz:${cor}"><i></i><i></i><i></i><i></i><i></i></div>
    <div class="folha">
      <div class="almofada a1"></div><div class="almofada a2"></div>
      <div class="plaquinha">${brasaoSvg}</div>
      <div class="macaneta"></div>
      <div class="coracao-porta">${CORACAO}</div>
    </div>
    <div class="degrau"></div>
  </div>`;
}

/** A miniatura do tema (a mesma do cartão de criar mundo). */
export const miniaturaDoTema = (id: string): string =>
  `${import.meta.env.BASE_URL ?? '/'}temas/${encodeURIComponent(id)}.jpg`;

// ------------------------------------------------------------------ o visual
const SEGURO_T = 'max(14px, env(safe-area-inset-top))';
const SEGURO_L = 'max(16px, env(safe-area-inset-left))';
const SEGURO_R = 'max(16px, env(safe-area-inset-right))';
const SEGURO_B = 'max(12px, env(safe-area-inset-bottom))';

export const CSS_BRINCAR = `
/* a marca do brincar junto: os dois amigos de verdade, a luzinha de online e o nome */
.bj-marca { display: inline-flex; align-items: center; gap: calc(var(--bj-h, 46px) * .8); white-space: nowrap; }
.bj-amigos { position: relative; display: inline-flex; align-items: flex-end; flex: none; }
.bj-amigos img { display: block; height: var(--bj-h, 46px); width: calc(var(--bj-h, 46px) * .8); filter: drop-shadow(0 2px 0 rgba(12,90,74,.3)); }
.bj-amigos img + img { margin-left: calc(var(--bj-h, 46px) * -0.1); }
/* (4º portão: a luzinha e os arcos no vão entre o amigo e o nome, sem passar por cima do
   segundo amigo nem da borda) */
.bj-online { position: absolute; right: calc(var(--bj-h, 46px) * -.24); top: 72%; width: 0; height: 0; }
.bj-online b { position: absolute; left: -7px; top: -7px; width: 14px; height: 14px; box-sizing: border-box; border-radius: 50%; border: 2.5px solid ${CREME};
  background: radial-gradient(circle at 35% 30%, #d8ffe2 0 18%, #46e07a 45%, #1fa64e 100%);
  box-shadow: 0 0 0 3px rgba(120,255,160,.35), 0 2px 0 rgba(12,90,74,.4); }
.bj-online i { position: absolute; border-radius: 50%; border: 3px solid transparent; border-top-color: ${CREME}; transform: rotate(45deg);
  filter: drop-shadow(0 1px 0 rgba(12,90,74,.4)); }
.bj-online i.o1 { width: calc(var(--bj-h, 46px) * .48); height: calc(var(--bj-h, 46px) * .48); left: calc(var(--bj-h, 46px) * -.24 - 3px); top: calc(var(--bj-h, 46px) * -.24 - 3px); }
.bj-online i.o2 { width: calc(var(--bj-h, 46px) * .76); height: calc(var(--bj-h, 46px) * .76); left: calc(var(--bj-h, 46px) * -.38 - 3px); top: calc(var(--bj-h, 46px) * -.38 - 3px); opacity: .85; }
.bj-texto { font: 800 1.3rem/1 'Baloo 2', var(--display), ui-rounded, system-ui, sans-serif; letter-spacing: .01em; padding-top: .14em;
  text-transform: none; font-variant: normal; }
/* (o "junto" sempre com j minúsculo: quebrado em duas linhas, a primeira letra da linha não vira
   maiúscula) */
.bj-texto::first-letter, .bj-texto::first-line { text-transform: none; }

/* o botão do título: a peça verde-água dos botões, com a marca */
.menu-titulo .botao-brincar-junto { --c: ${VERDE_AGUA}; --f: ${VERDE_AGUA_FUNDO}; --bj-h: 50px; color: #fff; text-shadow: 0 1px 0 rgba(12,90,74,.55); padding-top: 4px; padding-bottom: 4px; }
@media (max-aspect-ratio: 1/1) { .titulo-menu > .menu-titulo .botao-brincar-junto { --bj-h: 46px; min-height: 56px; } }
@media (min-aspect-ratio: 1/1) {
  .menu-titulo .botao-brincar-junto { --bj-h: 42px; grid-column: 1 / -1; }
  .menu-titulo .botao-brincar-junto .bj-texto { font-size: 1.22rem; }
}
/* no computador, a coluna sobe um tico e fica mais justa (o botão novo ocupa uma linha) */
@media (min-aspect-ratio: 1/1) and (min-height: 521px) {
  body .titulo-menu > .menu-titulo { top: max(13vh, calc(env(safe-area-inset-top) + 12px)); gap: 9px; }
  body .titulo-menu > .menu-titulo .dupla { gap: 9px; }
  body .titulo-menu > .menu-titulo .botao-jogo:not(.primario) { min-height: 48px; }
}
@media (min-aspect-ratio: 1/1) and (max-height: 520px) {
  /* (a coluna um tico mais alta, para fechar o vão entre o "Configurações" e o cartão de criar
     mundo, preso no pé) */
  body .titulo-menu > .menu-titulo { gap: 9px; }
  body .titulo-menu > .menu-titulo .dupla { gap: 9px; }
  body .titulo-menu > .menu-titulo .botao-jogo:not(.primario) { min-height: 48px; }
  .menu-titulo .botao-brincar-junto { --bj-h: 36px; padding-top: 2px; padding-bottom: 2px; }
  .menu-titulo .botao-brincar-junto .bj-texto { font-size: 1.08rem; }
}

/* ---------------------------------------------------------------- a tela de quem procura */
.bj-tela { position: fixed; inset: 0; z-index: 70; overflow: hidden; font-family: 'Baloo 2', var(--jogo), ui-rounded, system-ui, sans-serif; color: ${NOITE};
  -webkit-user-select: none; user-select: none; touch-action: pan-y; }
.bj-tela[hidden], .bj-tela [hidden] { display: none !important; }
.bj-tela .fundo-ceu { position: absolute; inset: 0; background: radial-gradient(120% 90% at 50% 0%, #8fd0fb, ${CEU} 55%, #4aa3e0); }
.bj-tela .fundo-ceu::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 22%;
  background: linear-gradient(#7fd36a, #5bbd52); border-top: 6px solid #9be07f; }
.bj-tela .redondo { position: absolute; z-index: 4; width: 60px; height: 60px; border: 0; border-radius: 50%; background: ${CREME}; padding: 0;
  box-shadow: 0 5px 0 #e3cfa8, 0 8px 16px rgba(30,42,90,.25); display: grid; place-items: center; cursor: pointer; }
.bj-tela .redondo:active { transform: translateY(4px); box-shadow: 0 1px 0 #e3cfa8; }
.bj-tela .redondo svg { width: 34px; height: 34px; }
.bj-tela .voltar { top: ${SEGURO_T}; left: max(14px, env(safe-area-inset-left)); }
.bj-tela .lupa { top: ${SEGURO_T}; right: max(14px, env(safe-area-inset-right)); }
.bj-tela .lupa .brasao { width: 46px; height: 46px; }
/* o "x" do filtro (44 px: dedo de criança) numa casa própria no fim da linha das abas: ao
   lado delas, nunca por cima (4º portão) */
.bj-tela .linha-abas { display: flex; align-items: center; gap: 8px; min-width: 0; }
/* (5º portão: uma linha só, que rola de lado; o ".abas" das Configurações é global e trazia o
   quebrar linha e a margem de baixo) */
.bj-tela .linha-abas .abas { flex: 1; min-width: 0; flex-wrap: nowrap; margin-bottom: 0; }
.bj-tela .linha-abas:not(:has(> :not([hidden]))) { display: none; }
.bj-tela .tirar-filtro { position: static; inset: auto; flex: none; width: 44px; height: 44px; margin-bottom: 4px; box-shadow: 0 4px 0 #e3cfa8, 0 6px 12px rgba(30,42,90,.2); }
.bj-tela .tirar-filtro svg { width: 24px; height: 24px; }
.bj-tela .tirar-filtro[hidden] { display: none; }
.bj-tela .topo { position: absolute; z-index: 2; left: 0; right: 0; top: ${SEGURO_T}; display: flex; justify-content: center; pointer-events: none;
  padding: 0 calc(max(14px, env(safe-area-inset-right)) + 72px) 0 calc(max(14px, env(safe-area-inset-left)) + 72px); }
.bj-tela .selo-topo { --bj-h: 46px; display: inline-flex; align-items: center; min-height: 60px; box-sizing: border-box; padding: 4px 18px 4px 12px; border-radius: 22px; color: #fff;
  text-shadow: 0 1px 0 rgba(12,90,74,.55);
  background: linear-gradient(to bottom, color-mix(in srgb, ${VERDE_AGUA}, white 35%) 0%, ${VERDE_AGUA} 45%, color-mix(in srgb, ${VERDE_AGUA}, black 6%) 100%);
  box-shadow: 0 5px 0 ${VERDE_AGUA_FUNDO}, 0 9px 14px rgba(30,42,90,.25), inset 0 2px 0 rgba(255,255,255,.75); }
.bj-tela .selo-topo .bj-texto { font-size: 1.2rem; }
@media (max-width: 380px) { .bj-tela .selo-topo .bj-texto { display: none; } }

/* o corpo da lista: as faixas (já brinquei e as abas), a grade e as bolinhas das páginas */
/* (embaixo, longe da barra do celular: as bolinhas das páginas ficam acima da área segura) */
.bj-tela .corpo { position: absolute; z-index: 1; inset: calc(${SEGURO_T} + 76px) ${SEGURO_R} max(26px, calc(env(safe-area-inset-bottom) + 18px)) ${SEGURO_L};
  display: flex; flex-direction: column; gap: 10px; max-width: 1100px; margin: 0 auto; }
.bj-tela .faixas { display: flex; flex-direction: column; gap: 8px; flex: none; }
.bj-tela .faixa { display: flex; align-items: center; gap: 8px; overflow-x: auto; overflow-y: hidden; scrollbar-width: none; padding: 2px 2px 6px; min-height: 52px; }
.bj-tela .faixa::-webkit-scrollbar { display: none; }
.bj-tela .faixa[hidden] { display: none; }
/* a fileira "já brinquei aqui": um trilho próprio (lilás claro, de borda tracejada), com as
   pegadinhas num selo creme no começo; separada das abas e da lista */
.bj-tela .ja { padding: 4px 10px 6px 4px; border-radius: 26px; background: rgba(154,114,222,.28);
  border: 2.5px dashed rgba(255,255,255,.85); box-shadow: inset 0 -3px 0 rgba(30,42,90,.08); }
.bj-tela .ja .icone-ja { flex: none; width: 42px; height: 42px; display: grid; place-items: center; border-radius: 50%;
  background: ${CREME}; box-shadow: 0 3px 0 #e3cfa8; margin-right: 4px; }
.bj-tela .ja .icone-ja svg { width: 40px; height: 40px; }
.bj-tela .ja button { flex: none; width: 46px; height: 46px; border: 0; padding: 0; background: none; cursor: pointer; border-radius: 50%; }
.bj-tela .ja button .brasao { width: 100%; height: 100%; filter: drop-shadow(0 3px 0 rgba(30,42,90,.18)); }
.bj-tela .ja button:active { transform: translateY(3px); }
.bj-tela .abas button { flex: none; height: 44px; min-width: 60px; border: 0; padding: 3px; border-radius: 14px; background: ${CREME}; cursor: pointer;
  box-shadow: 0 4px 0 #e3cfa8; display: grid; place-items: center; }
.bj-tela .abas button img, .bj-tela .abas button .mini-tema { width: 56px; height: 36px; border-radius: 11px; object-fit: cover; display: block; background: center / cover no-repeat; }
.bj-tela .abas button svg { width: 34px; height: 34px; }
.bj-tela .abas button[aria-pressed="true"] { background: ${MEL}; box-shadow: 0 4px 0 #c06f00, 0 0 0 3px #fff; }
.bj-tela .abas button:active { transform: translateY(3px); box-shadow: 0 1px 0 #e3cfa8; }
.bj-tela .grade-vista { position: relative; flex: 1; min-height: 0; }
.bj-tela .grade { position: absolute; inset: 0; display: grid; gap: 12px; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: repeat(3, minmax(0, 1fr));
  transition: transform .28s cubic-bezier(.3,.8,.4,1), opacity .28s; }
.bj-tela .grade.sai-esq { transform: translateX(-30%); opacity: 0; }
.bj-tela .grade.sai-dir { transform: translateX(30%); opacity: 0; }
@media (min-aspect-ratio: 1/1) { .bj-tela .grade { grid-template-columns: repeat(3, minmax(0, 1fr)); grid-template-rows: repeat(2, minmax(0, 1fr)); } }
/* as bolinhas das páginas: a bolinha pequena, a área do dedo grande (44 px) */
.bj-tela .pontos { flex: none; display: flex; justify-content: center; gap: 4px; min-height: 22px; }
.bj-tela .pontos button { position: relative; width: 44px; height: 30px; margin: -4px 0; border: 0; padding: 0; background: none; cursor: pointer; }
.bj-tela .pontos button::before { content: ''; position: absolute; left: 50%; top: 50%; width: 22px; height: 22px; transform: translate(-50%, -50%); border-radius: 50%;
  background: rgba(255,248,236,.55); box-shadow: inset 0 -3px 0 rgba(30,42,90,.12); }
.bj-tela .pontos button[aria-current="true"]::before { background: ${CREME}; box-shadow: 0 0 0 3px ${MEL}; }
.bj-tela .vazio { position: absolute; inset: 0; display: grid; place-items: center; }
.bj-tela .vazio[hidden] { display: none; }
.bj-tela .vazio svg { width: min(70%, 320px); height: auto; animation: bj-flutua 3.2s ease-in-out infinite; }
@keyframes bj-flutua { 50% { transform: translateY(-8px); } }

/* o cartão de cada mundo */
.bj-tela .cartao-mundo { position: relative; min-height: 0; min-width: 0; width: 100%; border: 0; padding: 8px 8px 6px; border-radius: 24px; background: ${CREME}; cursor: pointer; text-align: center;
  box-shadow: 0 6px 0 #e3cfa8, 0 12px 20px rgba(30,42,90,.22); display: grid; grid-template-rows: minmax(0, 1fr) auto; gap: 4px; font: inherit; color: inherit;
  transition: opacity .4s, transform .4s, filter .4s; }
.bj-tela .cartao-mundo:active { transform: translateY(4px); box-shadow: 0 2px 0 #e3cfa8; }
.bj-tela .cartao-mundo .miniatura { position: relative; width: 100%; height: 100%; min-height: 0; border-radius: 18px; background: center / cover no-repeat #cfe9fb; }
/* o brasão inteiro dentro da miniatura (o laço e o chapéu também), longe do nome */
.bj-tela .cartao-mundo .selo-cartao { position: absolute; z-index: 2; left: 50%; bottom: 6%; height: 74%; max-width: 64%; aspect-ratio: 1; transform: translateX(-50%); }
.bj-tela .cartao-mundo .selo-cartao .brasao { display: block; width: 100%; height: 100%; filter: drop-shadow(0 4px 0 rgba(30,42,90,.18)); }
.bj-tela .cartao-mundo .gente { position: absolute; z-index: 2; top: 6px; right: 6px; display: flex; align-items: center; gap: 3px; padding: 4px 7px; border-radius: 999px; background: rgba(255,248,236,.94); }
.bj-tela .cartao-mundo .gente i { width: 8px; height: 8px; border-radius: 50%; background: rgba(30,42,90,.14); }
.bj-tela .cartao-mundo .gente i.acesa { background: ${MEL}; box-shadow: inset 0 -2px 0 rgba(0,0,0,.12); }
.bj-tela .cartao-mundo .gente b { margin-left: 3px; font: 800 .66rem/1 var(--jogo, system-ui); color: #6a6a80; }
/* o nome em até duas linhas, pequeno, inteiro (para os adultos) */
.bj-tela .cartao-mundo .nome-mundo { flex: none; margin-top: 2px; font: 700 0.68rem/1.15 var(--jogo, system-ui); color: #6a6a80; letter-spacing: .01em;
  white-space: normal; overflow-wrap: anywhere; min-height: 2.3em; display: grid; place-items: center; }
/* o véu de cada estado: por cima da foto e do brasão, sem mudar a cor de nada (o cartão segue
   inteiro e opaco: não some na grama) */
.bj-tela .cartao-mundo .veu { position: absolute; inset: 0; z-index: 1; border-radius: inherit; display: none; pointer-events: none; }
/* lotado: o véu azul-noite (fechado) e o cadeado escuro grande, no canto, sem cobrir o bicho */
/* (5º portão: preso ao brasão, no canto de baixo à direita dele, do mesmo tamanho relativo
   nas três telas) */
.bj-tela .cartao-mundo .cadeado { position: absolute; right: -14%; bottom: -6%; width: 42%; aspect-ratio: 1; display: none; z-index: 3;
  filter: drop-shadow(0 3px 0 rgba(255,248,236,.7)) drop-shadow(0 4px 8px rgba(30,42,90,.35)); }
/* (o véu escurece só a foto: o brasão fica por cima dele, com as cores e o contraste dele) */
.bj-tela .cartao-mundo.lotado .veu { display: block; background: rgba(30,42,90,.42); }
.bj-tela .cartao-mundo.lotado .cadeado { display: block; }
.bj-tela .cartao-mundo .cadeado svg, .bj-tela .cartao-mundo .coracao svg { display: block; width: 100%; height: 100%; }
.bj-tela .cartao-mundo.lotado .nome-mundo { opacity: .7; }
/* esmaecido (o "agora não" de há pouco): um véu creme leve, as cores de verdade, e o coração da
   porta da recusa no canto */
.bj-tela .cartao-mundo .coracao { position: absolute; left: 5%; bottom: 6%; width: 36px; height: 34px; display: none; z-index: 2;
  filter: drop-shadow(0 3px 6px rgba(30,42,90,.3)); }
.bj-tela .cartao-mundo.esmaecido .veu { display: block; background: rgba(255,248,236,.42); }
.bj-tela .cartao-mundo.esmaecido .coracao { display: block; }
.bj-tela .cartao-mundo.esmaecido { cursor: default; }
.bj-tela .ja button.esmaecido { opacity: .55; cursor: default; }
.bj-tela .cartao-mundo.balanca { animation: bj-balanca .5s ease-in-out; }
@keyframes bj-balanca { 20% { transform: rotate(-3deg); } 45% { transform: rotate(3deg); } 70% { transform: rotate(-1.5deg); } 100% { transform: none; } }
.bj-tela .cartao-mundo.esmaecido:active { transform: none; box-shadow: 0 6px 0 #e3cfa8, 0 12px 20px rgba(30,42,90,.22); }
.bj-tela .cartao-mundo.saindo { opacity: 0; transform: scale(.9); pointer-events: none; }
.bj-tela .cartao-mundo.chegando { animation: bj-chega .45s cubic-bezier(.3,1.5,.5,1); }
@keyframes bj-chega { from { opacity: 0; transform: scale(.85); } }

/* a lupa: os 16 bichos e, depois, as 8 cores do bicho escolhido */
.bj-tela .painel-lupa { position: absolute; z-index: 6; inset: 0; display: grid; place-items: center; background: rgba(30,42,90,.35); padding: 16px; }
.bj-tela .painel-lupa[hidden] { display: none; }
/* (5º portão: com a lupa aberta, a lista de trás se apaga; nada de cartão nem bolinha
   aparecendo pelas bordas da janela) */
.bj-tela:has(.painel-lupa:not([hidden])) .corpo,
.bj-tela:has(.painel-lupa:not([hidden])) .lupa,
.bj-tela:has(.painel-lupa:not([hidden])) .voltar { visibility: hidden; }
.bj-tela .painel-lupa .caixa { position: relative; width: min(92vw, 560px); max-height: calc(100% - 8px); box-sizing: border-box; padding: 16px 14px 14px; border-radius: 30px; background: ${CREME};
  box-shadow: 0 8px 0 #e3cfa8, 0 18px 36px rgba(30,42,90,.3); display: grid; gap: 10px; overflow: auto; }
.bj-tela .painel-lupa .bichos { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.bj-tela .painel-lupa .cores { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
@media (min-aspect-ratio: 1/1) and (max-height: 520px) {
  .bj-tela .painel-lupa .caixa { width: min(92vw, 760px); }
  .bj-tela .painel-lupa .bichos { grid-template-columns: repeat(8, minmax(0, 1fr)); }
  .bj-tela .painel-lupa .cores { grid-template-columns: repeat(8, minmax(0, 1fr)); }
}
.bj-tela .painel-lupa button.escolha { border: 0; padding: 0; background: none; cursor: pointer; aspect-ratio: 1; border-radius: 50%; }
.bj-tela .painel-lupa button.escolha .brasao { width: 100%; height: 100%; filter: drop-shadow(0 3px 0 rgba(30,42,90,.18)); }
.bj-tela .painel-lupa button.escolha:active { transform: translateY(3px); }
.bj-tela .painel-lupa .fechar-lupa { position: static; justify-self: end; width: 48px; height: 48px; }
.bj-tela .painel-lupa .linha-lupa { display: flex; justify-content: space-between; align-items: center; }
.bj-tela .painel-lupa .linha-lupa .redondo { position: static; width: 48px; height: 48px; }
.bj-tela .painel-lupa .linha-lupa .redondo[hidden] { visibility: hidden; display: grid; }
.bj-tela .painel-lupa .icone-lupa { width: 44px; height: 44px; }

/* deitado no celular: a coluna dos botões à esquerda, as faixas numa linha só */
@media (min-aspect-ratio: 1/1) and (max-height: 520px) {
  .bj-tela .corpo { inset: max(10px, env(safe-area-inset-top)) ${SEGURO_R} max(8px, env(safe-area-inset-bottom)) calc(max(16px, env(safe-area-inset-left)) + 76px); gap: 8px; }
  .bj-tela .faixas { flex-direction: row; gap: 10px; }
  .bj-tela .faixa { min-height: 46px; padding-bottom: 4px; }
  .bj-tela .ja { flex: none; max-width: 48%; padding: 2px 8px 4px; }
  .bj-tela .linha-abas { flex: 1; }
  .bj-tela .abas button { height: 40px; }
  .bj-tela .abas button img, .bj-tela .abas button .mini-tema { width: 50px; height: 32px; }
  .bj-tela .ja button { width: 40px; height: 40px; }
  .bj-tela .grade { gap: 10px; }
  .bj-tela .lupa { top: auto; right: auto; left: max(14px, env(safe-area-inset-left)); top: calc(max(14px, env(safe-area-inset-top)) + 72px); }
  /* (4º portão: a mesma faixa de em pé e do computador, só menor, no começo da linha das
     faixas; as faixas abrem espaço para ela) */
  .bj-tela .topo { left: calc(max(16px, env(safe-area-inset-left)) + 76px); right: auto; top: max(10px, env(safe-area-inset-top)); padding: 0; justify-content: flex-start; }
  .bj-tela .selo-topo { --bj-h: 34px; min-height: 48px; padding: 2px 14px 2px 10px; border-radius: 18px; }
  .bj-tela .selo-topo .bj-texto { display: block; font-size: 1rem; }
  .bj-tela .faixas { padding-left: 222px; }
  .bj-tela .cartao-mundo { padding: 6px 6px 4px 100px; border-radius: 20px; }
  .bj-tela .cartao-mundo .nome-mundo { margin-top: 4px; font-size: .66rem; }
  /* (5º portão: deitado, a miniatura fica baixa; o brasão sai dela e vai para o lado, na
     altura do cartão inteiro, com o enfeite inteiro e longe das bolinhas de gente) */
  .bj-tela .cartao-mundo .selo-cartao { left: -94px; top: -1px; bottom: auto; transform: none; height: min(92px, calc(100% + 30px)); max-width: none; }
  .bj-tela .cartao-mundo .gente { top: 4px; right: 4px; gap: 2px; padding: 3px 6px; }
  .bj-tela .cartao-mundo .gente i { width: 7px; height: 7px; }
  /* (as bolinhas menores, a área do dedo continua de 44 px, e um respiro dos cartões) */
  .bj-tela .pontos { min-height: 22px; margin-top: 2px; }
  .bj-tela .pontos button { height: 26px; margin: -2px 0; }
  .bj-tela .pontos button::before { width: 16px; height: 16px; }
}

/* a espera: a criança diante da porta do mundo, que balança de leve */
.bj-tela .palco-porta { position: absolute; z-index: 1; inset: 0; display: flex; align-items: flex-end; justify-content: center; gap: 3vmin; padding-bottom: 19vh; }
.bj-tela .palco-porta[hidden] { display: none; }
.bj-tela .porta { position: relative; width: min(54vw, 40vh, 300px); aspect-ratio: 3 / 4.4; perspective: 900px; }
/* em pé: a porta inteira na tela, com o batente, a soleira e o sininho */
@media (max-aspect-ratio: 1/1) {
  .bj-tela .palco-porta { padding-left: 16px; padding-right: 16px; gap: 2vmin; }
  .bj-tela .porta { width: min(44vw, 36vh, 280px); }
  .bj-tela .crianca { width: min(27vw, 24vh, 180px); }
}
.bj-tela .nuvem { position: absolute; z-index: 0; height: 9vmin; border-radius: 999px; background: #fff; opacity: .85; box-shadow: 0 5px 0 rgba(30,42,90,.08); }
.bj-tela .nuvem::before, .bj-tela .nuvem::after { content: ''; position: absolute; bottom: 40%; border-radius: 50%; background: #fff; }
.bj-tela .nuvem::before { left: 18%; width: 40%; aspect-ratio: 1; }
.bj-tela .nuvem::after { left: 46%; width: 30%; aspect-ratio: 1; }
.bj-tela .porta .batente { position: absolute; inset: -6% -9% 0; border-radius: 48% 48% 12px 12px / 30% 30% 12px 12px; background: ${LILAS}; box-shadow: inset 0 -10px 0 rgba(0,0,0,.12), 0 10px 0 #6a48ae; }
.bj-tela .porta .vao { position: absolute; inset: 0; border-radius: 44% 44% 8px 8px / 28% 28% 8px 8px; overflow: hidden;
  background: radial-gradient(90% 70% at 50% 60%, #fffbe8 0%, color-mix(in srgb, var(--luz, ${MEL}), white 45%) 45%, var(--luz, ${MEL}) 100%); }
.bj-tela .porta .vao i { position: absolute; width: 9%; aspect-ratio: 1; border-radius: 3px; background: #fff; transform: rotate(45deg); opacity: .85; }
.bj-tela .porta .vao i:nth-child(1) { left: 22%; top: 30%; } .bj-tela .porta .vao i:nth-child(2) { left: 64%; top: 22%; width: 7%; }
.bj-tela .porta .vao i:nth-child(3) { left: 40%; top: 52%; width: 6%; } .bj-tela .porta .vao i:nth-child(4) { left: 70%; top: 62%; }
.bj-tela .porta .vao i:nth-child(5) { left: 18%; top: 72%; width: 6%; }
.bj-tela .porta .folha { position: absolute; inset: 0; border-radius: 44% 44% 8px 8px / 28% 28% 8px 8px; background: linear-gradient(#ffb84a, ${MEL});
  box-shadow: inset 0 -12px 0 rgba(0,0,0,.12), inset 0 6px 0 rgba(255,255,255,.35); transform-origin: 6% 50%; animation: bj-porta-balanca 2.2s ease-in-out infinite; }
.bj-tela .porta .almofada { position: absolute; left: 16%; right: 16%; border-radius: 14px; background: rgba(255,255,255,.18); box-shadow: inset 0 -4px 0 rgba(0,0,0,.08); }
.bj-tela .porta .a1 { top: 44%; height: 20%; } .bj-tela .porta .a2 { top: 70%; height: 20%; }
.bj-tela .porta .plaquinha { position: absolute; left: 50%; top: 9%; width: 46%; transform: translateX(-50%); }
.bj-tela .porta .plaquinha .brasao { display: block; width: 100%; height: auto; filter: drop-shadow(0 3px 0 rgba(0,0,0,.15)); }
.bj-tela .porta .macaneta { position: absolute; right: 10%; top: 58%; width: 9%; aspect-ratio: 1; border-radius: 50%; background: #ffe08a; box-shadow: inset 0 -3px 0 #c9922a, 0 2px 0 rgba(0,0,0,.2); }
.bj-tela .porta .coracao-porta { position: absolute; left: 50%; top: 44%; width: 36%; transform: translateX(-50%) scale(0); transition: transform .5s cubic-bezier(.3,1.6,.5,1); }
.bj-tela .porta .degrau { position: absolute; left: -14%; right: -14%; bottom: -5%; height: 6%; border-radius: 10px; background: #d8c3a0; box-shadow: 0 5px 0 #b59c74; }
@keyframes bj-porta-balanca { 0%, 100% { transform: rotateY(0deg); } 40% { transform: rotateY(-7deg); } 60% { transform: rotateY(-3deg); } }
.bj-tela .crianca { position: relative; z-index: 2; width: min(34vw, 26vh, 200px); height: auto; filter: drop-shadow(0 8px 6px rgba(30,42,90,.25)); transition: transform 1.1s ease-in-out; }
.bj-tela .campainha { position: absolute; z-index: 2; width: 13vmin; max-width: 86px; animation: bj-campainha .9s ease-in-out infinite; }
@keyframes bj-campainha { 0%, 100% { transform: rotate(0); } 20% { transform: rotate(-16deg); } 40% { transform: rotate(14deg); } 60% { transform: rotate(-8deg); } 80% { transform: rotate(5deg); } }
.bj-tela .ondas { position: absolute; inset: -30%; border-radius: 50%; border: 4px solid rgba(255,255,255,.7); animation: bj-onda 1.6s ease-out infinite; }
@keyframes bj-onda { from { transform: scale(.6); opacity: .9; } to { transform: scale(1.3); opacity: 0; } }
/* (a porta abre e a criança entra em 1 s; depois a página vai para o mundo) */
/* (a folha abre para dentro: ela encolhe no vão e nunca passa da soleira) */
.bj-tela.aceito .porta .folha { animation: none; transform: rotateY(72deg); transition: transform .75s cubic-bezier(.4,.1,.3,1); }
.bj-tela.aceito .crianca { transition-duration: .9s; }
.bj-tela.aceito .crianca { transform: translateX(var(--ate-a-porta, 24vmin)) scale(.78); transform-origin: 50% 100%; }
.bj-tela.aceito .campainha, .bj-tela.recusado .campainha { display: none; }
.bj-tela .brilhos { position: absolute; inset: 0; pointer-events: none; display: none; }
.bj-tela.aceito .brilhos { display: block; }
.bj-tela .brilhos i { position: absolute; width: 14px; height: 14px; border-radius: 4px; transform: rotate(45deg); animation: bj-brilho 1.4s ease-out infinite; }
@keyframes bj-brilho { from { opacity: 0; transform: translateY(10px) rotate(45deg) scale(.4); } 30% { opacity: 1; } to { opacity: 0; transform: translateY(-40px) rotate(45deg) scale(1); } }
.bj-tela.recusado .porta .folha { animation: none; }
.bj-tela.recusado .porta .coracao-porta { transform: translateX(-50%) scale(1); }
.bj-tela.recusado .crianca { animation: bj-acena 1.2s ease-in-out infinite; transform-origin: 50% 100%; }
@keyframes bj-acena { 0%, 100% { transform: rotate(0); } 50% { transform: rotate(-3deg); } }
.bj-tela .voltar-lista { display: none; position: absolute; z-index: 3; left: 50%; bottom: max(3vh, calc(env(safe-area-inset-bottom) + 10px)); transform: translateX(-50%);
  min-width: 84px; height: 70px; padding: 6px 18px 6px 12px; box-sizing: border-box; border: 0; border-radius: 26px; cursor: pointer; --bj-h: 46px;
  color: #fff; text-shadow: 0 1px 0 rgba(12,90,74,.55); white-space: nowrap;
  background: linear-gradient(to bottom, color-mix(in srgb, ${VERDE_AGUA}, white 35%) 0%, ${VERDE_AGUA} 45%, color-mix(in srgb, ${VERDE_AGUA}, black 6%) 100%);
  box-shadow: 0 5px 0 ${VERDE_AGUA_FUNDO}, 0 9px 14px rgba(30,42,90,.25), inset 0 2px 0 rgba(255,255,255,.75); }
.bj-tela.recusado .voltar-lista { display: grid; place-items: center; }
@media (min-aspect-ratio: 1/1) and (max-height: 520px) {
  .bj-tela .palco-porta { padding-bottom: 16vh; }
  .bj-tela .voltar-lista { left: auto; right: ${SEGURO_R}; transform: none; bottom: ${SEGURO_B}; }
}
@media (prefers-reduced-motion: reduce) {
  .bj-tela .porta .folha, .bj-tela .campainha, .bj-tela .ondas, .bj-tela .vazio svg, .bj-tela.recusado .crianca { animation: none; }
}

/* ---------------------------------------------------------------- o cartão do dono */
.bj-dono { position: fixed; inset: 0; z-index: 75; display: grid; place-items: center; background: rgba(30,42,90,.35); padding: 16px; }
.bj-dono[hidden] { display: none; }
.bj-dono .cartao { position: relative; width: min(86vw, 520px); box-sizing: border-box; padding: clamp(14px, 3vmin, 26px); border-radius: 34px; background: ${CREME};
  box-shadow: 0 10px 0 #e3cfa8, 0 20px 40px rgba(30,42,90,.35); display: grid; gap: clamp(8px, 2vmin, 16px); justify-items: center; animation: bj-cartao-chega .5s cubic-bezier(.3,1.5,.5,1); }
@keyframes bj-cartao-chega { from { transform: translateY(30px) scale(.85); opacity: 0; } to { transform: none; opacity: 1; } }
.bj-dono .quem { position: relative; width: clamp(104px, 28vmin, 180px); aspect-ratio: 1; border-radius: 50%; background: radial-gradient(#fff, #e9f5ff);
  box-shadow: inset 0 -8px 0 rgba(30,42,90,.08), 0 0 0 6px ${CEU}; display: grid; place-items: center; }
.bj-dono .quem canvas { width: 92%; height: auto; border-radius: 50%; }
.bj-dono .quem .campainha-dono { position: absolute; right: -12%; top: -8%; width: 38%; animation: bj-campainha .9s ease-in-out infinite; }
.bj-dono .apelido { max-width: 100%; padding: 2px 16px; border-radius: 999px; background: #fff; box-shadow: 0 3px 0 #e3cfa8; font: 800 1.15rem/1.3 'Baloo 2', var(--jogo), system-ui; color: ${NOITE};
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bj-dono .botoes { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(12px, 3vmin, 24px); width: 100%; }
.bj-dono .sim, .bj-dono .nao { border: 0; border-radius: 28px; min-height: clamp(80px, 17vmin, 124px); cursor: pointer; display: grid; place-items: center; padding: 0; }
.bj-dono .sim { background: linear-gradient(#5ad37c, #3dbe6b); box-shadow: 0 8px 0 #2a8f4c, 0 12px 18px rgba(30,42,90,.2); }
.bj-dono .nao { background: linear-gradient(#f79a9a, #ef7f7f); box-shadow: 0 8px 0 #c95a5a, 0 12px 18px rgba(30,42,90,.2); }
.bj-dono .sim:active, .bj-dono .nao:active { transform: translateY(6px); box-shadow: none; }
.bj-dono .sim svg, .bj-dono .nao svg { width: clamp(46px, 10vmin, 72px); height: auto; }
/* (a porta, o mesmo desenho das três: maior que o "x", para se ler no verde) */
.bj-dono .sim svg { width: clamp(58px, 13vmin, 88px); filter: drop-shadow(0 2px 0 rgba(20,90,50,.35)); }
@media (min-aspect-ratio: 1/1) and (max-height: 520px) {
  /* (5º portão: deitado, o cartão no meio livre, entre o minimapa e os botões da esquerda e os
     da direita, e acima da barra de baixo: estreito e baixo, sem encostar no HUD) */
  .bj-dono { padding: 12px 16px 84px; }
  .bj-dono .cartao { grid-template-columns: auto 1fr; width: min(50vw, 420px); align-items: center; padding: 12px 14px; gap: 14px; }
  .bj-dono .quem-col { display: grid; gap: 6px; justify-items: center; }
  .bj-dono .quem { width: clamp(84px, 24vmin, 120px); }
  .bj-dono .botoes { grid-template-columns: 1fr; gap: 12px; }
  .bj-dono .sim, .bj-dono .nao { min-height: 62px; }
  .bj-dono .sim svg { width: 50px; }
  .bj-dono .nao svg { width: 40px; }
}
.bj-dono .quem-col { display: grid; gap: 10px; justify-items: center; }
/* o sininho na borda: o cartão escondido, esperando (toca para abrir de novo) */
/* (no alto, no meio, embaixo da bússola: o único lugar livre do HUD nas três telas; nos cantos
   ficam os botões, o minimapa, a mochila e os amigos) */
.bj-sininho { position: fixed; z-index: 74; left: 50%; transform: translateX(-50%); top: calc(env(safe-area-inset-top, 0px) + 46px); width: 62px; height: 62px; border: 0; border-radius: 50%; padding: 8px;
  background: ${CREME}; box-shadow: 0 5px 0 #e3cfa8, 0 8px 16px rgba(30,42,90,.28), 0 0 0 4px rgba(255,211,77,.7); cursor: pointer; display: grid; place-items: center; }
.bj-sininho[hidden] { display: none; }
.bj-sininho svg { width: 100%; height: 100%; animation: bj-campainha 1.8s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .bj-sininho svg, .bj-dono .quem .campainha-dono { animation: none; } }

/* ---------------------------------------------------------------- o botão de porta (mundo do aparelho) */
/* (o lugar é o do botão de amigos dos mundos da nuvem: ele leva também a classe dele, logo
   abaixo da mochila; aqui só o desenho) */
.botao-amigos.botao-porta { padding: 3px; }
.botao-amigos.botao-porta svg { width: 32px; height: 32px; }
.botao-porta:disabled { opacity: .6; }
.botao-porta.levando svg { animation: bj-porta-leva .9s ease-in-out infinite; }
@keyframes bj-porta-leva { 50% { transform: scale(.88) rotate(-6deg); } }
`;

let estiloPronto = false;
export function estiloBrincar(): void {
  if (estiloPronto) return;
  estiloPronto = true;
  const e = document.createElement('style');
  e.textContent = CSS_BRINCAR;
  document.head.appendChild(e);
}
