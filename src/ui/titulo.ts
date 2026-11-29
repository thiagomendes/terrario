import { montarPartes, type NomeParte } from '../personagem/modelo';
import { PX_POR_BLOCO, gerarTexturaParte } from '../personagem/textura';
import type { Aparencia } from '../personagem/aparencia';
import { hash2 } from '../world/noise';
import { tema } from '../temas/ativo';
import type { Tema } from '../temas/tipos';

/** Letras 5x7 do logo, desenhadas como pequenos blocos. */
export const GLIFOS: Record<string, readonly string[]> = {
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
};

/** Letras acentuadas: a letra de base e os pixels do acento (linhas acima da letra). */
const ACENTOS: Record<string, { base: string; pixels: { x: number; y: number }[] }> = {
  Á: {
    base: 'A',
    pixels: [
      { x: 3, y: -2 },
      { x: 2, y: -1 },
    ],
  },
};

/** Pixels acesos do texto em grade (coluna, linha), com 1 coluna entre letras. */
export function pixelsDoTexto(texto: string): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [];
  [...texto].forEach((ch, i) => {
    const acento = ACENTOS[ch];
    if (acento) for (const p of acento.pixels) pts.push({ x: i * 6 + p.x, y: p.y });
    const g = GLIFOS[acento?.base ?? ch];
    if (!g) return;
    g.forEach((linha, y) => {
      [...linha].forEach((c, x) => {
        if (c === '#') pts.push({ x: i * 6 + x, y });
      });
    });
  });
  return pts;
}

type Rgb = [number, number, number];
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
/** A extrusão escurece para o fundo (na base vai de 122,58,18 a 70,30,10). */
const escuro = (c: Rgb): Rgb => [c[0] * 0.574, c[1] * 0.517, c[2] * 0.556];
type CoresLogo = Tema['cores']['logo'];
const css = (c: Rgb, f = 1) =>
  `rgb(${Math.round(Math.min(255, c[0] * f))}, ${Math.round(Math.min(255, c[1] * f))}, ${Math.round(Math.min(255, c[2] * f))})`;

/**
 * Logo em pixel-art: cada pixel da letra é um bloquinho com chanfro, cor de luz
 * (dourado no topo, âmbar embaixo), bruma lilás na base e extrusão 3D escura.
 */
export function desenharLogo(
  canvas: HTMLCanvasElement,
  texto = 'KUBITOY',
  cores: CoresLogo = tema().cores.logo,
): void {
  const c = 12;
  const prof = 5;
  const borda = 3;
  const pts = pixelsDoTexto(texto);
  // acentos sobem acima da linha das letras: o canvas cresce para cima
  const yMin = Math.min(0, ...pts.map((p) => p.y));
  const colunas = [...texto].length * 6 - 1;
  const pad = 8;
  canvas.width = colunas * c + pad * 2 + prof * 2 + borda * 2;
  canvas.height = (7 - yMin) * c + pad * 2 + prof * 2 + borda * 2;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  const ox = pad + borda;
  const oy = pad + borda - yMin * c;
  // contorno escuro
  ctx.fillStyle = '#160b06';
  for (const p of pts) {
    for (let d = 0; d <= prof; d += 1) {
      ctx.fillRect(
        ox + p.x * c - borda + d,
        oy + p.y * c - borda + d,
        c + borda * 2,
        c + borda * 2,
      );
    }
  }
  // extrusão (lado de baixo/direita das letras)
  for (let d = prof; d >= 1; d--) {
    const t = d / prof;
    ctx.fillStyle = css(mix(cores.extrusao as Rgb, escuro(cores.extrusao as Rgb), t));
    for (const p of pts) ctx.fillRect(ox + p.x * c + d, oy + p.y * c + d, c, c);
  }
  // face
  const topo = cores.topo as Rgb;
  const meio = cores.meio as Rgb;
  const base = cores.base as Rgb;
  for (const p of pts) {
    const t = Math.max(0, p.y) / 6;
    let cor = t < 0.5 ? mix(topo, meio, t * 2) : mix(meio, base, (t - 0.5) * 2);
    // névoa do tema na base das letras
    if (p.y >= 5) cor = mix(cor, cores.bruma as Rgb, p.y === 6 ? 0.32 : 0.14);
    const ruido = 0.94 + hash2(p.x, p.y, 77) * 0.12;
    const x = ox + p.x * c;
    const y = oy + p.y * c;
    ctx.fillStyle = css(cor, ruido);
    ctx.fillRect(x, y, c, c);
    // chanfro: luz em cima/esquerda, sombra embaixo/direita
    ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.fillRect(x, y, c, 2);
    ctx.fillRect(x, y, 2, c);
    ctx.fillStyle = 'rgba(90, 36, 6, 0.32)';
    ctx.fillRect(x, y + c - 2, c, 2);
    ctx.fillRect(x + c - 2, y, 2, c);
  }
}

const ORDEM_PREVIA: NomeParte[] = [
  'pernaEsquerda',
  'pernaDireita',
  'tronco',
  'saia',
  'bracoEsquerdo',
  'bracoDireito',
  'cabeca',
  'penteado',
  'cabelo',
  'acessorio',
];

/** Região da prévia, em blocos a partir dos pés (para miniaturas). */
export type RecortePrevia = 'corpo' | 'cabeca' | 'tronco' | 'pernas' | 'busto';
const RECORTES: Record<RecortePrevia, [number, number]> = {
  corpo: [-0.02, 2.05],
  cabeca: [1.36, 1.98],
  tronco: [0.62, 1.52],
  pernas: [-0.02, 1.0],
  busto: [0.55, 2.1],
};

/**
 * Prévia do personagem de frente, em pixel-art, desenhada com as mesmas texturas do jogo.
 * As partes são pintadas de trás para a frente (mochila atrás do tronco, óculos sobre o rosto).
 */
export function desenharPrevia(
  canvas: HTMLCanvasElement,
  aparencia: Aparencia,
  recorte: RecortePrevia = 'corpo',
): void {
  const frenteZ = (p: { posicao: number[]; tamanho: number[] }) => p.posicao[2] + p.tamanho[2] / 2;
  const partes = montarPartes(aparencia).sort(
    (a, b) =>
      frenteZ(a) - frenteZ(b) || ORDEM_PREVIA.indexOf(a.nome) - ORDEM_PREVIA.indexOf(b.nome),
  );
  const S = PX_POR_BLOCO;
  const [y0, y1] = RECORTES[recorte];
  const largura = Math.round((recorte === 'corpo' ? 1.3 : recorte === 'cabeca' ? 0.66 : 0.9) * S);
  const altura = Math.round((y1 - y0) * S);
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, largura, altura);
  const cx = largura / 2;
  // y da tela para a altura y1 (topo do recorte) = 0
  const topo = y1 * S;
  const temp = document.createElement('canvas');
  const tctx = temp.getContext('2d');
  if (!tctx) return;
  for (const parte of partes) {
    const t = gerarTexturaParte(aparencia, parte);
    temp.width = t.largura;
    temp.height = t.altura;
    tctx.putImageData(new ImageData(new Uint8ClampedArray(t.pixels), t.largura, t.altura), 0, 0);
    const f = t.faces[0];
    // de frente para quem olha: o lado direito do personagem fica à esquerda da tela
    const dx = Math.round(cx + (-parte.posicao[0] - parte.tamanho[0] / 2) * S);
    const dy = Math.round(topo - (parte.posicao[1] + parte.tamanho[1] / 2) * S);
    ctx.drawImage(temp, f.x, f.y, f.w, f.h, dx, dy, f.w, f.h);
  }
}

/**
 * 3ª revisão da 028: o fundo do título, a mesma foto da abertura do index.html. Copia a `<picture>`
 * de lá (as mesmas fontes, o mesmo `sizes`: o navegador escolhe o mesmo arquivo, que já está na
 * memória); sem a abertura (num teste que monta o título sozinho), a mesma marcação.
 */
export function fundoDaMarca(): HTMLElement {
  const daAbertura = document.querySelector<HTMLElement>('#carregando .fundo');
  let fundo: HTMLElement;
  if (daAbertura) fundo = daAbertura.cloneNode(true) as HTMLElement;
  else {
    fundo = document.createElement('picture');
    const fonte = document.createElement('source');
    fonte.media = '(min-aspect-ratio: 1/1)';
    fonte.type = 'image/webp';
    fonte.srcset = '/abertura/turma-paisagem-1024.webp 1024w, /abertura/turma-paisagem-1600.webp 1600w';
    fonte.sizes = 'max(100vw, 205vh)';
    const img = document.createElement('img');
    img.src = '/abertura/turma-retrato-720.webp';
    img.srcset = '/abertura/turma-retrato-720.webp 720w, /abertura/turma-retrato-1080.webp 1080w';
    img.sizes = 'max(100vw, 46vh)';
    img.alt = '';
    fundo.append(fonte, img);
  }
  fundo.className = 'fundo-marca';
  fundo.setAttribute('aria-hidden', 'true');
  return fundo;
}

export const CSS_TITULO = `
body.tela-titulo #app > :not(.entrada):not(canvas):not(.modal-fundo):not(.pausa-fundo) { visibility: hidden !important; }
/* o mundo atrás fica claro como no esboço: só um véu leve embaixo, para o rodapé ler bem */
/*
 * 3ª revisão da 028 (pedido do dono): o fundo do título é a arte da marca, a mesma foto da
 * abertura do index.html (em pé a do carrossel, deitado e no computador a da capa, no mesmo
 * arquivo), e o nome e o slogan ficam no mesmo lugar e no mesmo tamanho dela: da abertura para
 * o título, a foto e o nome ficam parados e só os botões aparecem. O mundo 3D continua por baixo
 * (o "Jogar" entra na hora), mas não aparece no título.
 */
.entrada {
  position: fixed; inset: 0; z-index: 5; overflow-y: auto; overflow-x: hidden; box-sizing: border-box;
  cursor: pointer; color: #fff; font-family: var(--jogo); background: #5bb6f0;
}
.entrada[hidden] { display: none; }
/* bruma e faíscas eram do visual antigo: o céu de brinquedo fica limpo */
.entrada .bruma-titulo, .entrada .faisca { display: none; }
.entrada .fundo-marca, .entrada .fundo-marca img { position: fixed; inset: 0; width: 100%; height: 100%; }
/* (defeito no ar, 29 nov: o fundo é "position: fixed" e, sem "z-index", pintava por cima de tudo
   o que não tem posição na entrada: a tela do Personagem ficava escondida atrás da foto, e só
   o que tinha posição própria aparecia. O fundo fica na camada 0, e as telas da entrada, por
   cima dele) */
.entrada .fundo-marca { overflow: hidden; pointer-events: none; z-index: 0; }
.entrada > .titulo-menu, .entrada > .tela-personagem { position: relative; z-index: 1; }
/* (em pé, na tela do Personagem, um véu creme por cima da foto: o boneco grande da prévia ficava
   em cima da turma da arte, e o fundo ficava cheio) */
@media (max-aspect-ratio: 1/1) {
  .entrada > .tela-personagem::before {
    content: ''; position: fixed; inset: 0; z-index: -1; pointer-events: none;
    background: linear-gradient(180deg, rgba(255, 248, 236, 0.55), rgba(255, 248, 236, 0.72) 60%, rgba(255, 248, 236, 0.8));
  }
}
/* (4ª revisão: o enquadramento da foto e o prévio desfocado por baixo dela ficam no index.html,
   os mesmos da abertura: a foto não mexe na passagem) */
/* um degradê macio por baixo dos botões, para eles se destacarem da foto */
.entrada .fundo-marca::after {
  content: ''; position: fixed; inset: 0;
  background: linear-gradient(180deg, rgba(30, 42, 90, 0) 22%, rgba(30, 42, 90, 0.16) 34%, rgba(30, 42, 90, 0.16) 56%, rgba(30, 42, 90, 0) 66%);
  animation: veu-titulo-aparece 0.6s ease-out 0.2s both;
}
@keyframes veu-titulo-aparece { from { opacity: 0; } to { opacity: 1; } }
@keyframes botoes-aparecem { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }

.titulo-menu {
  position: relative; min-height: 100%; box-sizing: border-box;
  display: flex; flex-direction: column; align-items: center; justify-content: flex-start;
  /* (o nome no mesmo lugar do da abertura: o alto em 7,5% da tela) */
  padding: max(7.5vh, calc(env(safe-area-inset-top) + 12px)) 16px clamp(64px, 10vh, 96px);
}
.titulo-menu[hidden] { display: none; }
.titulo-menu > .menu-titulo { margin-top: 3vh; animation: botoes-aparecem 0.5s ease-out 0.15s both; }
.titulo-menu > .vitrine-temas { margin-top: 14px; animation: botoes-aparecem 0.5s ease-out 0.3s both; }
/* em pé: o menu mais justo, para acabar acima dos rostos da turma (uns 61% da altura) */
@media (max-aspect-ratio: 1/1) {
  /* (4ª revisão: um tico mais justo ainda; o cartão encostava no capuz do monstrinho) */
  .titulo-menu > .menu-titulo { margin-top: 1.2vh; gap: 7px; }
  .titulo-menu > .menu-titulo .dupla { gap: 7px; }
  .titulo-menu > .menu-titulo .botao-jogo { min-height: 46px; padding: 5px 14px; }
  .titulo-menu > .menu-titulo .botao-jogo.primario { min-height: 56px; }
  .titulo-menu > .vitrine-temas { margin-top: 8px; grid-template-columns: 112px 1fr; gap: 10px; padding: 6px 8px; }
  .titulo-menu > .vitrine-temas .lema-tema { font-size: 0.76rem; line-height: 1.25; }
  .titulo-menu > .vitrine-temas .texto { gap: 1px; }
}
/* o logo é o próprio título em letras gordinhas; o canvas antigo fica guardado */
.logo-titulo { display: none; }
/* spec 028: o logotipo do Kubitoy, igual ao da abertura: a Baloo 2 ExtraBold, "Kubi" branco e
   "toy" em mel, com o contorno azul-noite e a sombra limpa de brinquedo (a fonte vem com o jogo,
   declarada no index.html). Parado, como na abertura */
.titulo-oculto {
  margin: 0; white-space: nowrap; position: relative;
  font: 800 min(18.5vw, 9vh)/1 'Baloo 2', var(--display), ui-rounded, system-ui, sans-serif;
  letter-spacing: -0.01em; color: #fff;
  text-shadow: 0.04em 0 0 #1e2a5a, -0.04em 0 0 #1e2a5a, 0 0.04em 0 #1e2a5a, 0 -0.04em 0 #1e2a5a,
    0.028em 0.028em 0 #1e2a5a, -0.028em 0.028em 0 #1e2a5a, 0.028em -0.028em 0 #1e2a5a, -0.028em -0.028em 0 #1e2a5a,
    0 0.1em 0 #1e2a5a;
}
.titulo-oculto span { color: #ffc23d; }
.lema {
  /* (o slogan colado no nome, como na abertura, com o mesmo contorno azul-noite firme) */
  position: relative; margin: 0.4vh 0 0; max-width: 92vw; text-align: center;
  font: 800 min(5.4vw, 2.6vh)/1.2 'Baloo 2', var(--jogo), ui-rounded, system-ui, sans-serif;
  letter-spacing: 0.01em; color: #fff;
  text-shadow: 0.06em 0 0 #1e2a5a, -0.06em 0 0 #1e2a5a, 0 0.06em 0 #1e2a5a, 0 -0.06em 0 #1e2a5a,
    0.045em 0.045em 0 #1e2a5a, -0.045em 0.045em 0 #1e2a5a, 0.045em -0.045em 0 #1e2a5a, -0.045em -0.045em 0 #1e2a5a,
    0 0.14em 0 #1e2a5a;
}
/* deitado e no computador: a foto da capa e o nome no céu do alto, menor, como na abertura; os
   botões e o cartão numa coluna à direita, com a turma à esquerda dela */
@media (min-aspect-ratio: 1/1) {
  .entrada .fundo-marca::after {
    background: linear-gradient(90deg, rgba(30, 42, 90, 0) 55%, rgba(30, 42, 90, 0.18) 72%, rgba(30, 42, 90, 0.22));
  }
  .titulo-menu { padding: 0; min-height: 100%; }
  .titulo-oculto, .lema { position: absolute; left: 0; right: 0; text-align: center; margin: 0; }
  .titulo-oculto { top: max(3vh, calc(env(safe-area-inset-top) + 8px)); font-size: min(10vh, 7vw); }
  .lema { top: calc(max(3vh, calc(env(safe-area-inset-top) + 8px)) + min(10vh, 7vw) + 0.2vh); font-size: min(3.8vh, 2.6vw); max-width: none; }
  /* (4ª revisão: a coluna mais estreita, para o unicórnio ficar inteiro à esquerda dela) */
  .titulo-menu > .menu-titulo, .titulo-menu > .vitrine-temas {
    position: absolute; right: max(16px, env(safe-area-inset-right)); width: min(300px, 26vw); margin: 0;
  }
  .titulo-menu > .menu-titulo { top: max(18vh, calc(env(safe-area-inset-top) + 12px)); gap: 12px; }
  .titulo-menu > .menu-titulo .dupla { gap: 10px; }
  .titulo-menu > .menu-titulo .botao-jogo.primario { padding: 8px 10px; }
  .titulo-menu > .menu-titulo .botao-jogo.primario .sub { font-size: 0.72rem; white-space: nowrap; }
  .titulo-menu > .menu-titulo .dupla .botao-jogo { padding: 8px 8px; font-size: 1rem; }
  /* (o cartão acima do rodapé, que agora fica na coluna) */
  .titulo-menu > .vitrine-temas { bottom: max(166px, calc(env(safe-area-inset-bottom) + 166px)); grid-template-columns: 112px 1fr; gap: 10px; }
  /* (no computador, o ícone de cada botão maior: pequeno, a massinha juntava os bracinhos do
     bonequinho e ele virava um naipe de paus) */
  .titulo-menu > .menu-titulo .botao-jogo .icone { font-size: 1.6em; }
  .titulo-menu > .menu-titulo .linha { gap: 7px; }
  /* o rodapé dos créditos e as teclas na coluna da direita, embaixo do cartão, numa faixa macia:
     espalhado no pé da tela, passava por cima dos pés do dragãozinho e sumia no chão bege; entra
     junto com os botões */
  .entrada .rodape-titulo {
    left: auto; right: max(16px, env(safe-area-inset-right)); bottom: max(10px, env(safe-area-inset-bottom));
    width: min(300px, 26vw); box-sizing: border-box; flex-direction: column; align-items: flex-end; gap: 8px;
    padding: 10px 12px; border-radius: 18px; text-align: right;
    /* (retoques da 5ª revisão: o acabamento do painel creme dos botões, arredondado e com a
       sombra macia; a faixa cinza translúcida destoava) */
    background: #fff8ec; color: var(--tinta); text-shadow: none;
    box-shadow: 0 4px 0 #e3c98f, 0 10px 22px rgba(40, 25, 10, 0.22);
    animation: botoes-aparecem 0.5s ease-out 0.15s both;
  }
  .entrada .rodape-titulo kbd { box-shadow: 0 2px 0 #e3c98f; background: #fff; }
}
/* deitado no celular (tela baixa): a coluna toda, compacta, do alto ao pé; o rodapé sai, porque
   cobria os botões */
@media (max-height: 520px) and (min-aspect-ratio: 1/1) {
  /* (4ª revisão: a foto cobre a tela inteira, como nas outras. Os botões ficam juntos no alto e o
     cartão no pé, e o unicórnio aparece no vão entre eles; o nome e o slogan, com o meio em 45%
     da tela, como na abertura, longe do "Jogar") */
  .entrada .fundo-marca::after { background: none; }
  .titulo-oculto, .lema { right: 10vw; }
  .titulo-menu > .menu-titulo, .titulo-menu > .vitrine-temas { width: min(310px, 36vw); }
  /* (retoques da 5ª revisão da 028: pelo menos 12 px da borda, além da área segura; o
     "Configurações" e o "Entrar com código" um embaixo do outro, com a mesma letra do "Mundos" e
     do "Personagem": lado a lado, a letra deles ficava menor) */
  .titulo-menu > .menu-titulo { top: calc(env(safe-area-inset-top, 0px) + 12px); gap: 6px; }
  .titulo-menu > .menu-titulo, .titulo-menu > .vitrine-temas { right: calc(env(safe-area-inset-right, 0px) + 12px); }
  .titulo-menu > .menu-titulo .dupla { gap: 6px; }
  .titulo-menu > .menu-titulo .botao-jogo { min-height: 42px; padding: 3px 8px; font-size: 0.92rem; }
  .titulo-menu > .menu-titulo .botao-jogo.primario { min-height: 56px; font-size: 1.5rem; }
  .titulo-menu > .menu-titulo .linha { gap: 6px; }
  /* o cartão de criar mundo com a altura fixa (não muda com o nome do mundo), o nome numa linha
     e a descrição inteira, sem reticências; 12 px de folga da borda de baixo */
  .titulo-menu > .vitrine-temas {
    bottom: max(12px, calc(env(safe-area-inset-bottom) + 12px)); height: 108px;
    grid-template-columns: 96px 1fr; gap: 10px; padding: 6px 8px; align-items: center;
  }
  .titulo-menu > .vitrine-temas .texto { gap: 1px; }
  .titulo-menu > .vitrine-temas .nome { font-size: 0.95rem; white-space: nowrap; }
  .titulo-menu > .vitrine-temas .lema-tema { font-size: 0.72rem; line-height: 1.25; display: block; -webkit-line-clamp: unset; overflow: visible; }
  .titulo-menu > .vitrine-temas .pontos { margin-top: 2px; }
  .entrada .rodape-titulo { display: none; }
}
.menu-titulo { display: grid; gap: 14px; width: min(400px, 88vw); }
.menu-titulo .dupla { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
/* a peça de cada botão vem de brinquedo.ts; aqui só a medida */
.botao-jogo {
  position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
  min-height: 54px; padding: 8px 18px; box-sizing: border-box; cursor: pointer;
  font-size: 1.08rem; line-height: 1.1;
}
.botao-jogo .sub { font-size: 0.76rem; font-weight: 700; color: var(--tinta); opacity: 0.75; }
.botao-jogo.primario { min-height: 76px; font: 700 1.7rem/1.05 var(--display); letter-spacing: 0.02em; }
.botao-jogo.primario .sub { font-family: var(--jogo); font-size: 0.8rem; }
/* (retoques da 5ª revisão: o ícone maior perto do texto, para a criança achar o botão pela figura) */
.botao-jogo .icone { font-size: 1.45em; }
.botao-jogo .linha { display: inline-flex; align-items: center; gap: 10px; white-space: nowrap; }
@media (max-width: 420px) { .menu-titulo .dupla .botao-jogo { font-size: 0.98rem; padding: 8px 10px; } .menu-titulo .dupla .linha { gap: 6px; } }
.rodape-titulo {
  position: fixed; left: 0; right: 0; bottom: 0; display: flex; justify-content: space-between; align-items: flex-end; gap: 12px;
  padding: 10px 14px; pointer-events: none; font-size: 0.8rem; font-weight: 700; color: #fff; text-shadow: 0 1px 2px rgba(0, 0, 0, 0.45);
}
.rodape-titulo ul { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px 12px; margin: 0; padding: 0; list-style: none; }
.rodape-titulo kbd {
  padding: 1px 7px; border-radius: 7px; background: rgba(255, 255, 255, 0.9); color: var(--tinta);
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.2); text-shadow: none; font: 800 0.72rem var(--jogo);
}
@media (max-width: 720px) { .rodape-titulo ul { display: none; } }
/* (3ª revisão da 028: o rodapé dos créditos só no computador; em pé, ele passava por cima da
   turma. Os créditos continuam em Configurações) */
@media (max-aspect-ratio: 1/1) { .entrada .rodape-titulo { display: none; } }

/* Tela do personagem */
.tela-personagem {
  min-height: 100%; box-sizing: border-box; display: grid; gap: clamp(12px, 3vw, 40px);
  grid-template-columns: minmax(0, 1fr); align-items: center; justify-items: center;
  padding: clamp(14px, 4vh, 40px) 16px 72px; max-width: 1180px; margin: 0 auto; cursor: default;
}
.tela-personagem[hidden] { display: none; }
@media (min-width: 900px) { .tela-personagem { grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr); } }
.palco-personagem { display: grid; justify-items: center; gap: 12px; }
.palco-personagem .pedestal { position: relative; display: grid; place-items: end center; width: min(300px, 62vw); aspect-ratio: 3 / 4; }
.palco-personagem .pedestal::before {
  content: ''; position: absolute; left: 6%; right: 6%; bottom: 0; height: 18%; border-radius: 50%;
  background: radial-gradient(closest-side, rgba(255, 246, 228, 0.6), rgba(255, 246, 228, 0));
}
.palco-personagem .pedestal::after {
  content: ''; position: absolute; left: 24%; right: 24%; bottom: 3%; height: 5%; border-radius: 50%; background: rgba(40, 30, 20, 0.35);
}
.palco-personagem canvas {
  position: relative; z-index: 1; height: 92%; width: auto;
  filter: drop-shadow(0 6px 10px rgba(40, 25, 10, 0.3)); animation: previa-respira 3.2s ease-in-out infinite; transform-origin: bottom center;
}
@keyframes previa-respira { 50% { transform: scaleY(1.012) translateY(-2px); } }
.palco-personagem .nome-previa {
  padding: 4px 16px; border-radius: 999px; background: rgba(255, 250, 240, 0.92); color: var(--tinta);
  font: 700 1.3rem var(--display); box-shadow: 0 3px 0 rgba(150, 110, 60, 0.35);
}
.palco-personagem .nome-previa:empty { display: none; }
.voltar-titulo { justify-self: start; }
.tela-personagem .painel-personagem { max-height: none; }
@media (min-width: 900px) { .tela-personagem .painel-personagem { max-height: min(88vh, 780px); min-height: min(470px, 88vh); } }
`;
