/**
 * A dica de toque (pedido do dono, 16 nov 2026: no suporte dos patins "tem que adivinhar"): perto
 * de uma coisa que se toca, a mãozinha do jogo toca nela (a mesma da obra e do canto das
 * missões) e um balãozinho mostra o que o toque faz, com um desenho que uma criança de 3 anos
 * entende sem ler (os patins com a setinha de calçar ou de tirar; a cadeirinha do brinquedo) e
 * duas ou três palavras para quem já lê.
 *
 * A tela continua limpa: uma dica por vez, só perto e com a coisa à vista, longe dos botões das
 * bordas; some quando a criança usa ou vai embora, e nunca pega o dedo (não é botão).
 */
import { CSS_MAO, MAO_SVG } from './maoObra';

const CSS = `
.dica-toque { position: fixed; left: 0; top: 0; z-index: 8; pointer-events: none; opacity: 0;
  display: flex; align-items: center; gap: 8px; padding: 6px 14px 6px 8px; border-radius: 999px;
  background: rgba(255, 250, 240, 0.95); color: #3b2a1e; white-space: nowrap;
  font: 800 15px var(--jogo, system-ui), sans-serif;
  box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.9), 0 3px 0 rgba(150, 110, 60, 0.35), 0 6px 14px rgba(40, 25, 10, 0.25);
  transform: translate(var(--x), var(--y)) translate(-50%, -100%) scale(0.6); transition: opacity 0.18s, transform 0.22s cubic-bezier(.2,1.5,.4,1); }
.dica-toque.mostra { opacity: 1; transform: translate(var(--x), var(--y)) translate(-50%, -100%) scale(1); }
.dica-toque .dica-figura { width: 40px; height: 40px; flex: none; }
.dica-toque .dica-figura svg { width: 100%; height: 100%; display: block; }
body[data-overlay] .dica-toque, body.modo-foto .dica-toque, body.tela-titulo .dica-toque,
body[data-overlay] [data-dica-toque], body.modo-foto [data-dica-toque], body.tela-titulo [data-dica-toque] { display: none; }
@media (prefers-reduced-motion: reduce) { .dica-toque { transition: opacity 0.18s; } }
.guia-mao.no-lugar.mostra { animation-name: guia-mao-no-lugar; }
@keyframes guia-mao-no-lugar { 0% { opacity: 0; transform: translate(var(--x), var(--y)); }
  18%, 70% { opacity: 1; transform: translate(var(--x), var(--y)); }
  100% { opacity: 0; transform: translate(var(--x), var(--y)); } }
`;

export interface Dica {
  /** O nome da dica (muda quando muda o que o toque faz: calçar ou tirar). */
  chave: string;
  /** Onde a coisa está na tela (a ponta do dedo da mãozinha). */
  t: { x: number; y: number };
  /** O desenho (SVG) e as palavras. */
  figura: string;
  texto: string;
  /** Só o balãozinho, sem a mãozinha que toca (a dica não é de tocar: guiar, parar no tapete). */
  semMao?: boolean;
  /**
   * Spec 027, parte 3 (T36): só a mãozinha tocando na coisa, sem balãozinho nem palavras (o tchau
   * aos fantasminhas: a mãozinha toca no fantasminha, e isso já diz tudo).
   */
  semBalao?: boolean;
  /**
   * Spec 027, parte 2: onde fica o pé do balão (o y da tela), quando ele não pode ficar logo acima
   * do dedo: o do caldeirão sobe acima da beira dele, para não tapar o caldeirão.
   */
  balaoEm?: number;
  /**
   * Spec 027, parte 2 (t34): o balão ao lado da coisa (do lado com mais tela), na altura dela, e
   * não em cima: em cima do caldeirão, ele tapava o caldeirão.
   */
  balaoAoLado?: boolean;
}

export interface DicaToque {
  /** A dica de agora (null: nenhuma). */
  mostrar(d: Dica | null): void;
  /** Testes: a dica à vista. */
  estado(): { chave: string; texto: string; t: { x: number; y: number } } | null;
}

/** Os controles de toque à vista (o joystick e os botões de pular e correr), lidos de vez em quando. */
let controles: {
  ate: number;
  larg: number;
  alt: number;
  caixas: DOMRect[];
  barra: DOMRect[];
  seguras: Seguras;
} | null = null;
const LONGE_DOS_CONTROLES = 48;
/** As áreas seguras dos lados (o recorte da câmera do celular deitado), em px. */
type Seguras = { esq: number; dir: number };
const SEM_SEGURAS: Seguras = { esq: 0, dir: 0 };
function lerBordasSeguras(): Seguras {
  if (typeof document === 'undefined' || typeof getComputedStyle !== 'function') return SEM_SEGURAS;
  const p = document.createElement('div');
  p.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px)';
  document.body.appendChild(p);
  const s = getComputedStyle(p);
  const r = { esq: parseFloat(s.paddingLeft) || 0, dir: parseFloat(s.paddingRight) || 0 };
  p.remove();
  return r;
}
function lerControles(larg: number, alt: number): { caixas: DOMRect[]; barra: DOMRect[]; seguras: Seguras } {
  const agora = performance.now();
  if (controles && controles.ate > agora && controles.larg === larg && controles.alt === alt) return controles;
  const caixas: DOMRect[] = [];
  const barra: DOMRect[] = [];
  if (typeof document === 'undefined') return { caixas, barra, seguras: SEM_SEGURAS };
  const toque = document.querySelector<HTMLElement>('[data-toque]');
  if (toque && !toque.hidden)
    for (const el of toque.querySelectorAll<HTMLElement>('.joystick, .botoes > *')) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) caixas.push(r);
    }
  for (const el of document.querySelectorAll<HTMLElement>('.barra')) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && !el.closest('[hidden]')) barra.push(r);
  }
  controles = { ate: agora + 1000, larg, alt, caixas, barra, seguras: lerBordasSeguras() };
  return controles;
}
function caixasDosControles(larg: number, alt: number): DOMRect[] {
  return lerControles(larg, alt).caixas;
}

/**
 * A caixa da mãozinha parada na tela, a partir da ponta do dedo (o `.guia-mao` do `maoObra`:
 * 74 x 89 px, com a margem de -4 px em cima e -26 px à esquerda).
 */
export const CAIXA_DA_MAO = { esq: 26, dir: 48, cima: 4, baixo: 85 } as const;
const FOLGA_DA_MAO = 8;

/**
 * A coisa está num lugar bom da tela para a dica (longe dos botões das bordas e dos controles de
 * toque: a mãozinha em cima do joystick confunde, e o dedo da criança ali pega o joystick)?
 */
export function boaParaDica(t: { x: number; y: number }, larg: number, alt: number): boolean {
  if (!(t.x > 70 && t.x < larg - 70 && t.y > 120 && t.y < alt - 150)) return false;
  const m = LONGE_DOS_CONTROLES;
  for (const r of caixasDosControles(larg, alt))
    if (t.x > r.left - m && t.x < r.right + m && t.y > r.top - m && t.y < r.bottom + m) return false;
  return true;
}

/**
 * Spec 027, parte 3 (portão visual): a mãozinha sozinha, sem balão (o tchau do túnel), num lugar
 * bom: o dedo como em `boaParaDica` e a mão inteira, parada, fora dos controles de toque e da
 * barra (o dedo longe bastava para o balão, mas a mão desce 85 px abaixo do dedo e, deitado,
 * ficava em cima dos botões de pular e correr). Dos lados, sem balão, basta a mão inteira caber
 * na tela, dentro da área segura (`MARGEM_DA_MAO`): os 70 px do balão deixavam a mão de fora com o
 * fantasminha da janelinha na beira esquerda da tela em pé, onde ele fica à vista. Embaixo, até
 * `BAIXO_DA_MAO` da altura, com a mão inteira fora da barra e dos controles: os 150 px do balão,
 * deitado, deixavam só uma faixa de 120 px para o dedo.
 */
export function maoBoaParaDica(t: { x: number; y: number }, larg: number, alt: number): boolean {
  if (!(t.y > 120 && t.y < alt * BAIXO_DA_MAO)) return false;
  const f = FOLGA_DA_MAO;
  const l = t.x - CAIXA_DA_MAO.esq - f;
  const r = t.x + CAIXA_DA_MAO.dir + f;
  const c = t.y - CAIXA_DA_MAO.cima - f;
  const b = t.y + CAIXA_DA_MAO.baixo + f;
  const { caixas, barra, seguras } = lerControles(larg, alt);
  if (l < seguras.esq + MARGEM_DA_MAO || r > larg - seguras.dir - MARGEM_DA_MAO) return false;
  // (o dedo longe dos controles de toque, como em `boaParaDica`, e a mão inteira fora deles)
  const m = LONGE_DOS_CONTROLES;
  for (const k of caixas) if (t.x > k.left - m && t.x < k.right + m && t.y > k.top - m && t.y < k.bottom + m) return false;
  for (const k of [...caixas, ...barra]) if (l < k.right && r > k.left && c < k.bottom && b > k.top) return false;
  return true;
}
/** A mãozinha sozinha fica a pelo menos isto da beirada da tela (além da área segura), em px. */
export const MARGEM_DA_MAO = 10;
/** E o dedo dela, no máximo a esta fração da altura da tela (o resto é dos controles e da barra). */
export const BAIXO_DA_MAO = 0.8;
/**
 * A n10 (portão visual da parte 3, 2ª rodada): a largura mínima da carinha do fantasminha da saída
 * na tela (px da página, de uma bochecha à outra) para a mãozinha da dica aparecer. Com 40 (uns
 * 28 px de lado na conta da área, o tchau da foto deitada que o portão aprovou), os olhos e a
 * boca se veem no celular em pé; antes a mão chegava com a carinha de uns 16 px, longe.
 */
export const CARINHA_NA_TELA = 40;
/**
 * E na tela grande, na proporção do lado menor dela (3ª revisão: no computador, com 40 px, o
 * fantasminha ficava com uns 70 px numa tela de 1280 e a mão chegava com ele ainda longe). No
 * celular, em pé e deitado (390 de lado menor), fica nos 40; no computador de 1280 por 720, 47.
 */
export const CARINHA_NA_TELA_FRACAO = 0.065;
export function carinhaNaTela(largura: number, altura: number): number {
  return Math.max(CARINHA_NA_TELA, CARINHA_NA_TELA_FRACAO * Math.min(largura, altura));
}

export function criarDicaToque(): DicaToque {
  const st = document.createElement('style');
  st.textContent = CSS_MAO + CSS;
  document.head.appendChild(st);
  const mao = document.createElement('div');
  mao.className = 'guia-mao';
  mao.setAttribute('data-dica-toque', 'mao');
  mao.innerHTML = MAO_SVG;
  const onda = document.createElement('div');
  onda.className = 'guia-onda';
  onda.setAttribute('data-dica-toque', 'onda');
  const balao = document.createElement('div');
  balao.className = 'dica-toque';
  const figura = document.createElement('span');
  figura.className = 'dica-figura';
  const texto = document.createElement('span');
  balao.append(figura, texto);
  document.body.append(onda, mao, balao);
  let atual: Dica | null = null;
  return {
    mostrar(d) {
      if (!d) {
        if (atual) for (const el of [mao, onda, balao]) el.classList.remove('mostra');
        atual = null;
        return;
      }
      if (atual?.chave !== d.chave) {
        figura.innerHTML = d.figura;
        texto.textContent = d.texto;
      }
      for (const el of [mao, onda]) {
        el.style.setProperty('--x', `${d.t.x.toFixed(1)}px`);
        el.style.setProperty('--y', `${d.t.y.toFixed(1)}px`);
        el.classList.toggle('mostra', !d.semMao);
      }
      // (parte 3, portão visual: a mãozinha sozinha aparece e some no lugar; vindo de baixo e da
      // direita, como a da obra, ela passava por cima dos botões de pular e correr, deitado)
      mao.classList.toggle('no-lugar', !!d.semBalao);
      if (d.semBalao) {
        balao.classList.remove('mostra');
        atual = d;
        return;
      }
      // o balãozinho fica em cima da coisa (a mãozinha vem por baixo), inteiro na tela (parte 3B:
      // a TV no canto da sala cortava o "Toque para pôr a fita" na beira)
      const meia = (balao.offsetWidth || 220) / 2 + 8;
      const larg = typeof innerWidth === 'number' ? innerWidth : 1e4;
      // (t34: ao lado, do lado de fora, na beira da tela, se o balão couber inteiro ali, e na altura
      // da coisa; senão, acima da beira dela: do lado de dentro, ele tapava a criança)
      const fora = d.t.x < larg / 2 ? -1 : 1;
      const cabeFora = fora < 0 ? d.t.x - 34 - 2 * meia >= 0 : d.t.x + 34 + 2 * meia <= larg;
      const aoLado = !!d.balaoAoLado && cabeFora;
      const bx = Math.max(meia, Math.min(larg - meia, d.t.x + (aoLado ? fora * (meia + 34) : 0)));
      const by = aoLado ? d.t.y + 24 : Math.min(d.t.y - 34, d.balaoEm ?? Infinity);
      balao.style.setProperty('--x', `${bx.toFixed(1)}px`);
      balao.style.setProperty('--y', `${by.toFixed(1)}px`);
      balao.classList.add('mostra');
      atual = d;
    },
    estado: () => (atual ? { chave: atual.chave, texto: atual.texto, t: atual.t } : null),
  };
}
