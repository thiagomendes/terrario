/**
 * Esboço da 030, rodada 2: três jeitos de mostrar a missão sem lotar a tela do celular
 * (`?esboco=guia&ux=1|2|3`). Os três usam a mesma trilha de pegadinhas, a mesma placa do alvo
 * e o mesmo convite; muda só o que fica na tela:
 *
 * - **UX1 "canto vivo"**: uma peça só no canto (a estrela do nível, as moedinhas e o desenho da
 *   missão) que muda com o momento. Parada: só a estrela (e o selinho da missão). Moedinhas
 *   chegando: abre de lado e conta. Missão escolhida: o desenho desce num balãozinho por uns
 *   segundos e vira selinho. Tocar: abre o balãozinho e acende a trilha.
 * - **UX2 "o mundo mostra"**: quase nada na tela. A missão é um balão com o desenho amarrado na
 *   mochila do boneco; o alvo brilha com o desenho flutuando; o carimbo sai do lugar e voa para
 *   o balão; as moedinhas vão para um contador pequenininho no canto.
 * - **UX3 "ajudante"**: um vaga-lume (desenho nosso) fica perto da criança. Com missão, ele leva
 *   o desenho e voa na frente, pelas pegadinhas; sem missão, descansa perto dela.
 *
 * O convite (sem missão escolhida, depois de ~2 min brincando): o baú com "?" aparece, brilha
 * uma vez e fica quieto; tocar abre o quadro. Em cada jeito ele mora num lugar (o selinho do
 * canto, o balão, o vaga-lume).
 *
 * Rodada 3 (`ux=4`), a mistura que o dono escolheu: o **vaga-lume novo** guia (corpinho escuro,
 * lanterninha verde-amarela que pulsa, aro claro, maior; voa pela trilha e nunca atravessa
 * parede; junta as moedinhas a cada ✓ e entrega todas no fim; mostra o toque na obra) e o
 * **canto** do UX1 fica só com a estrela e as moedinhas. Sem a bolinha de lado.
 */
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import type { Scene } from '@babylonjs/core/scene';
import { missaoPorId, type Missao, type VistaAlmaMundo } from '../jogo/alma';
import { arte } from '../ui/alma/arte';
import { desenhoDaFigurinha, figura, figuraMissao } from '../ui/alma/figuras';
import { progressoEl } from '../ui/alma/hud';
import { tocarSomInterface } from '../audio/somInterface';
import { medirLinha, pontoNaLinha } from './vooVagalume';
import { renderizarSons, sonsTocados, tocarVagalume, type SomVagalume } from './somVagalume';

const MENTA = '#5fe3c4';
const MENTA_ESCURA = '#1fa889';
const CREME = '#fffaf0';
const CONTORNO = '#5a3a22';

/** O "?" do convite (desenhado, não letra). */
const PERGUNTA = `<path d="M24 25 Q24 15 32 15 Q40 15 40 23 Q40 28 34 31 Q32 32.5 32 36 V38" fill="none" stroke="#fff" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="47" r="4" fill="#fff"/>`;
/** O convite: o baú com a bolinha do "?" em cima. */
export const CONVITE_SVG = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <g transform="translate(4 14) scale(0.78)">${arte('bau').replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</g>
  <g transform="translate(30 -2) scale(0.5)"><circle cx="32" cy="34" r="27" fill="${MENTA_ESCURA}"/><circle cx="32" cy="31" r="27" fill="${MENTA}" stroke="${CONTORNO}" stroke-width="3.5"/>${PERGUNTA}</g>
</svg>`;

const svgParaUrl = (s: string) => {
  const x = s.includes('xmlns') ? s : s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(x)}`;
};

// ------------------------------------------------------------------ o contexto que o guia passa
export interface GuiaParaUx {
  /** A trilha está acesa (pegadinhas no chão, a caminho)? */
  acesa(): boolean;
  /** O alvo da trilha acesa. */
  alvo(): { chave: string; x: number; y: number; z: number; figura: string } | null;
  /** O próximo alvo da missão escolhida (sem acender): o desenho e onde. */
  proximo(): { chave: string; x: number; y: number; z: number; figura: string } | null;
  /** As pegadas ([x, y, z, yaw, lado]) e a mais perto da criança agora. */
  marcas(): readonly number[][];
  perto(): number;
  acender(): void;
  /** O fantasma que a mãozinha mostra agora (e a fase do toque, 0..1), ou null. */
  dica(): { x: number; y: number; z: number; fase: number } | null;
  /** Bloco sólido nesse ponto? (o vaga-lume não atravessa parede) */
  solido(x: number, y: number, z: number): boolean;
  /** A imagem do desenho (o mesmo do cartão). */
  imagem(nome: string): Promise<HTMLImageElement>;
}

type AlmaUiJanela = {
  vista(): VistaAlmaMundo | null;
  hud: { quadro(): boolean; carteira: HTMLElement; aberto(): boolean };
  bau: { abrir(): void };
};

export interface Ux {
  /** Para onde o carimbo do lugar voa (null: some no meio). */
  destinoCarimbo(uso: string): DOMRect | null;
  /** Chegou ao alvo (o carimbo nasce aqui na tela). */
  aoChegar(tipo: 'lugar' | 'obra', tela: { x: number; y: number }): void;
  /** O estado para os testes. */
  estado(): Record<string, unknown>;
  /** Testes: o relógio do convite volta a zero. */
  zerar(): void;
  /** Pontos da tela que a mãozinha não pode apontar (o ajudante em cima do bloco). */
  evitar(): { x: number; y: number }[];
  /** Medida: a caixa do que está no mundo e não é HTML (o ajudante e a bolha), na tela. */
  caixaNoMundo(): { x: number; y: number; w: number; h: number }[];
  /** A trilha acendeu (o som de quem guia; sem isso, o "plim"). */
  aoAcender?(): void;
  /** Coisas a mais para os testes (o retrato do vaga-lume, o som do vídeo). */
  extras?: Record<string, unknown>;
}

export interface ContextoUx {
  n: 1 | 2 | 3 | 4;
  scene: Scene;
  camada: HTMLElement;
  guia: GuiaParaUx;
  /** Segundos brincando sem missão até o convite aparecer. */
  convite: number;
}

const CSS_COMUM = `
body.guia-ux .alma-missao { display: none !important; }
/* o contador pequenininho (UX2 e UX3): a estrela e as moedinhas, menores */
body.guia-ux2 .alma-carteira, body.guia-ux3 .alma-carteira { height: 34px; padding: 0 9px 0 2px; gap: 3px; font-size: 0.95rem; border-radius: 17px; }
body.guia-ux2 .alma-nivel, body.guia-ux3 .alma-nivel { width: 30px; height: 30px; }
body.guia-ux2 .alma-nivel::before, body.guia-ux3 .alma-nivel::before { inset: 3px; }
body.guia-ux2 .alma-nivel .alma-svg, body.guia-ux3 .alma-nivel .alma-svg { inset: 4px; }
body.guia-ux2 .alma-nivel b, body.guia-ux3 .alma-nivel b { font-size: 0.7rem; }
body.guia-ux2 .alma-carteira .moeda, body.guia-ux3 .alma-carteira .moeda { width: 19px; height: 19px; }
body.guia-ux2 .alma-carteira kbd, body.guia-ux3 .alma-carteira kbd { display: none; }
.guia-brilho { position: absolute; width: 12px; height: 12px; margin: -6px; pointer-events: none;
  background: radial-gradient(circle, #fffbe0 0 30%, rgba(255, 226, 122, 0.9) 45%, rgba(255, 226, 122, 0) 72%);
  animation: guia-brilho 0.9s ease-out forwards; }
@keyframes guia-brilho { 0% { transform: translate(0, 0) scale(0.4); opacity: 1; } 100% { transform: translate(var(--dx), var(--dy)) scale(1.4); opacity: 0; } }
@keyframes guia-pisca { 0% { transform: scale(0.2); } 45% { transform: scale(1.3); } 65% { transform: scale(0.92); } 100% { transform: scale(1); } }
@keyframes guia-pulinho { 0%, 100% { transform: translateY(0) scale(1); } 40% { transform: translateY(-6px) scale(1.12); } }
`;

/** Estrelinhas que saem de um ponto da tela (o "brilha uma vez"). */
function brilhar(camada: HTMLElement, x: number, y: number, n = 10, raio = 46): void {
  for (let i = 0; i < n; i++) {
    const f = document.createElement('span');
    f.className = 'guia-brilho';
    const a = (i / n) * Math.PI * 2 + 0.3;
    const r = raio * (0.75 + (i % 3) * 0.18);
    f.style.left = `${x}px`;
    f.style.top = `${y}px`;
    f.style.setProperty('--dx', `${Math.cos(a) * r}px`);
    f.style.setProperty('--dy', `${Math.sin(a) * r}px`);
    camada.appendChild(f);
    setTimeout(() => f.remove(), 950);
  }
}

// ------------------------------------------------------------------ o que é comum aos três
export function criarUx(c: ContextoUx): Ux {
  const e = window.__brumaluz!;
  const ui = (window as unknown as { __almaUi: AlmaUiJanela }).__almaUi;
  const st = document.createElement('style');
  st.textContent =
    CSS_COMUM + (c.n === 1 ? CSS_UX1 : c.n === 2 ? CSS_UX2 : c.n === 4 ? CSS_UX4 : '');
  document.head.appendChild(st);
  document.body.classList.add('guia-ux', `guia-ux${c.n}`);

  /** Segundos brincando (no mundo, sem painel) desde a última missão. */
  let brincando = 0;
  let conviteVisto = false;
  const fixada = (): Missao | null => {
    const id = ui.vista()?.fixada;
    const m = id ? missaoPorId(id) : null;
    // só as abertas (a que acabou não fica "escolhida")
    return m && ui.vista()?.abertas.some((a) => a.id === m.id) ? m : null;
  };
  const noJogo = () =>
    !document.body.dataset.overlay &&
    !document.querySelector('.entrada:not([hidden])') &&
    !document.body.classList.contains('tela-titulo');
  const temConvite = () => !fixada() && !!ui.vista() && brincando >= c.convite;
  let antes = 0;
  const marcar = () => {
    const t = performance.now() / 1000;
    const dt = antes ? Math.min(0.25, t - antes) : 0;
    antes = t;
    if (fixada()) brincando = 0;
    else if (noJogo()) brincando += dt;
    return dt;
  };
  const abrirQuadro = () => {
    tocarSomInterface('toc');
    ui.hud.quadro();
  };

  const comum = { e, ui, fixada, noJogo, temConvite, marcar, abrirQuadro, brilhar };
  const ux =
    c.n === 1 ? ux1(c, comum) : c.n === 2 ? ux2(c, comum) : c.n === 4 ? ux4(c, comum) : ux3(c, comum);
  return {
    caixaNoMundo: () => [],
    evitar: () => [],
    ...ux,
    zerar: () => {
      brincando = 0;
    },
    estado: () => ({
      ...ux.estado(),
      brincando: Math.round(brincando * 10) / 10,
      convite: temConvite(),
      fixada: fixada()?.id ?? null,
      conviteVisto: (conviteVisto ||= temConvite()),
    }),
  };
}

type Comum = {
  e: NonNullable<Window['__brumaluz']>;
  ui: AlmaUiJanela;
  fixada(): Missao | null;
  noJogo(): boolean;
  temConvite(): boolean;
  /** Conta o tempo brincando (uma vez por quadro); devolve o dt. */
  marcar(): number;
  abrirQuadro(): void;
  brilhar: typeof brilhar;
};

/** Um botão que mora dentro da camada do guia (que não pega toque) e pega toque. */
function botaoGuia(classe: string, rotulo: string): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = classe;
  b.setAttribute('aria-label', rotulo);
  b.style.pointerEvents = 'auto';
  return b;
}

// =================================================================== UX1: canto vivo
const CSS_UX1 = `
body.guia-ux1 .alma-carteira { height: 46px; min-width: 46px; padding: 0 3px; gap: 0; border-radius: 23px; overflow: visible;
  transition: padding 0.35s; }
body.guia-ux1 .alma-carteira kbd { display: none; }
.ux1-gaveta { display: flex; align-items: center; gap: 3px; max-width: 0; overflow: hidden; opacity: 0;
  transition: max-width 0.45s cubic-bezier(.3,1.25,.5,1), opacity 0.25s, padding 0.35s; white-space: nowrap; }
.alma-carteira.ux1-moedas .ux1-gaveta { max-width: 140px; opacity: 1; padding: 0 8px 0 4px; }
.ux1-gaveta .moeda { width: 26px; height: 26px; }
.ux1-selo { position: absolute; left: 27px; top: 25px; width: 30px; height: 30px; border-radius: 50%; background: ${CREME}; padding: 3px; box-sizing: border-box;
  box-shadow: 0 0 0 2.5px ${MENTA_ESCURA}, 0 2px 0 rgba(0,0,0,0.18); display: none; place-items: center; pointer-events: none; }
.ux1-selo.mostra { display: grid; }
.ux1-selo.pisca { animation: guia-pisca 0.7s cubic-bezier(.3,1.5,.5,1); }
.ux1-selo .alma-fig, .ux1-selo img { width: 100%; height: 100%; }
.ux1-selo.convite { width: 34px; height: 34px; left: 25px; top: 23px; padding: 1px; box-shadow: 0 0 0 2.5px #e0a83a, 0 2px 0 rgba(0,0,0,0.18); }
.alma-carteira.ux1-moedas .ux1-selo { display: none; }
/* o balãozinho da missão, pendurado embaixo da peça */
.ux1-balao { position: absolute; left: -2px; top: 56px; display: flex; align-items: center; gap: 6px; padding: 5px 9px 5px 5px; border-radius: 18px;
  background: rgba(255, 250, 240, 0.97); box-shadow: 0 0 0 3px ${MENTA}, 0 3px 0 3px rgba(31, 168, 137, 0.35), 0 8px 14px rgba(40,25,10,0.22);
  transform-origin: 22px -8px; transform: scale(0.3); opacity: 0; pointer-events: none; transition: transform 0.4s cubic-bezier(.3,1.4,.5,1), opacity 0.25s; }
.ux1-balao::before { content: ''; position: absolute; left: 14px; top: -11px; border-left: 9px solid transparent; border-right: 9px solid transparent; border-bottom: 11px solid ${MENTA}; }
.alma-carteira.ux1-aberta .ux1-balao { transform: scale(1); opacity: 1; }
.ux1-balao .tarefa { width: 50px; height: 50px; border-radius: 14px; background: var(--poco); box-shadow: var(--sombra-poco); display: grid; place-items: center; }
.ux1-balao .tarefa .alma-fig-missao { width: 44px; height: 44px; }
.ux1-balao .alma-barra { min-width: 76px; }
.ux1-balao .alma-bolinhas { gap: 5px; padding: 2px 0 2px 4px; }
.ux1-balao .alma-bolinhas .b { width: 40px; height: 40px; padding: 4px; }
body.hud-compacto.guia-ux1 .ux1-balao { transform-origin: 22px -8px; }
`;

function ux1(c: ContextoUx, k: Comum): Omit<Ux, 'estado' | 'zerar' | 'caixaNoMundo' | 'evitar'> & { estado(): Record<string, unknown>; caixaNoMundo?(): { x: number; y: number; w: number; h: number }[]; evitar?(): { x: number; y: number }[] } {
  const cart = k.ui.hud.carteira;
  const moeda = cart.querySelector('.moeda');
  const n = cart.querySelector('[data-alma-moedas]');
  const gaveta = document.createElement('span');
  gaveta.className = 'ux1-gaveta';
  if (moeda) gaveta.appendChild(moeda);
  if (n) gaveta.appendChild(n);
  const nivel = cart.querySelector('.alma-nivel');
  nivel?.after(gaveta);
  const selo = document.createElement('span');
  selo.className = 'ux1-selo';
  selo.setAttribute('data-guia-selo', '');
  const balao = document.createElement('span');
  balao.className = 'ux1-balao';
  balao.setAttribute('data-guia-balao', '');
  cart.append(selo, balao);

  let abertaAte = 0;
  let moedasAte = 0;
  let seloDe = '';
  let balaoDe = '';
  let ultimaMissao: string | null = null;
  let conviteAntes = false;

  function pintarBalao(m: Missao): void {
    const v = k.ui.vista();
    const a = v?.abertas.find((x) => x.id === m.id);
    const chave = `${m.id}:${a?.feito}:${a?.usos?.join()}`;
    if (chave === balaoDe) return;
    balaoDe = chave;
    const prog = progressoEl(m, a?.feito ?? 0, a?.meta ?? 1, a?.usos);
    // no passeio as bolinhas já são os desenhos dos lugares; nas outras, o desenho e a barra
    if (m.conta.tipo === 'lugares') return void balao.replaceChildren(prog);
    const t = document.createElement('span');
    t.className = 'tarefa';
    t.appendChild(figuraMissao(m));
    balao.replaceChildren(t, prog);
  }
  function abrir(seg: number): void {
    const m = k.fixada();
    if (!m) return;
    pintarBalao(m);
    abertaAte = Math.max(abertaAte, performance.now() / 1000 + seg);
  }

  // o toque na peça: com missão, abre o balãozinho e acende a trilha; com o convite, o quadro;
  // sem nada, o baú (como hoje)
  cart.addEventListener(
    'click',
    (ev) => {
      if (k.fixada()) {
        ev.stopImmediatePropagation();
        tocarSomInterface('toc');
        abrir(4.5);
        c.guia.acender();
      } else if (k.temConvite()) {
        ev.stopImmediatePropagation();
        k.abrirQuadro();
      }
    },
    true,
  );

  // as moedinhas mudaram (a festa contando): a gaveta abre e fica aberta mais um pouco
  let moedasVistas = n?.textContent ?? '';
  const obsMoedas = new MutationObserver(() => {
    if ((n?.textContent ?? '') !== moedasVistas) {
      moedasVistas = n?.textContent ?? '';
      moedasAte = performance.now() / 1000 + 2.6;
    }
  });
  if (n) obsMoedas.observe(n, { childList: true, characterData: true, subtree: true });

  // missão escolhida no quadro: o desenho voa do quadro para a peça e desce no balãozinho
  window.addEventListener(
    'click',
    (ev) => {
      const j = (ev.target as HTMLElement | null)?.closest?.('[data-alma-jogar]');
      const of = j?.closest('.alma-oferta')?.querySelector<HTMLElement>('.tarefa');
      if (!of) return;
      const de = of.getBoundingClientRect();
      const v = of.cloneNode(true) as HTMLElement;
      Object.assign(v.style, {
        position: 'fixed',
        left: `${de.left}px`,
        top: `${de.top}px`,
        width: `${de.width}px`,
        height: `${de.height}px`,
        zIndex: '90',
        pointerEvents: 'none',
        transition: 'transform 0.7s cubic-bezier(.5,-0.2,.6,1), opacity 0.7s',
      });
      document.body.appendChild(v);
      setTimeout(() => {
        const r = cart.getBoundingClientRect();
        const dx = r.left + 60 - (de.left + de.width / 2);
        const dy = r.bottom + 34 - (de.top + de.height / 2);
        v.style.transform = `translate(${dx}px, ${dy}px) scale(${50 / de.width})`;
        v.style.opacity = '0.6';
      }, 60);
      setTimeout(() => v.remove(), 800);
      setTimeout(() => abrir(4), 700);
    },
    true,
  );

  c.scene.onBeforeRenderObservable.add(() => {
    k.marcar();
    const agora = performance.now() / 1000;
    const m = k.fixada();
    if (m?.id !== ultimaMissao) {
      ultimaMissao = m?.id ?? null;
      balaoDe = '';
    }
    const festa = !!document.querySelector('[data-alma-festa]');
    // na festa a gaveta das moedinhas já espera aberta (elas voam para ela)
    const moedas = festa || agora < moedasAte;
    cart.classList.toggle('ux1-moedas', moedas);
    const aberta = !moedas && !!m && agora < abertaAte;
    if (aberta) pintarBalao(m!);
    cart.classList.toggle('ux1-aberta', aberta);
    // o selinho: o desenho da missão, ou o convite
    const convite = k.temConvite();
    const de = m ? `m:${desenhoDaFigurinha(m)}` : convite ? 'convite' : '';
    if (de !== seloDe) {
      seloDe = de;
      selo.replaceChildren();
      selo.classList.toggle('convite', de === 'convite');
      if (de === 'convite') selo.innerHTML = CONVITE_SVG;
      else if (m) selo.appendChild(figura(desenhoDaFigurinha(m)));
    }
    selo.classList.toggle('mostra', !!de && !aberta);
    if (convite && !conviteAntes) {
      // brilha uma vez e fica quieto
      selo.classList.remove('pisca');
      void selo.offsetWidth;
      selo.classList.add('pisca');
      const r = selo.getBoundingClientRect();
      k.brilhar(c.camada, r.left + r.width / 2, r.top + r.height / 2);
      tocarSomInterface('plim');
    }
    conviteAntes = convite;
  });

  return {
    destinoCarimbo(uso) {
      abrir(3.5);
      const m = k.fixada();
      const i = m && m.conta.tipo === 'lugares' ? m.conta.usos.indexOf(uso) : -1;
      const b = balao.querySelectorAll<HTMLElement>('.alma-bolinhas .b')[i];
      return b?.getBoundingClientRect() ?? balao.getBoundingClientRect();
    },
    aoChegar() {
      abrir(3.5);
    },
    estado: () => ({
      aberta: cart.classList.contains('ux1-aberta'),
      moedas: cart.classList.contains('ux1-moedas'),
      selo: seloDe,
    }),
  };
}

// =================================================================== UX2: o mundo mostra
const CSS_UX2 = `
.ux2-fio { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
.ux2-balao { position: absolute; left: 0; top: 0; width: 62px; height: 92px; margin: 0; padding: 0; border: 0; background: none; cursor: pointer;
  touch-action: manipulation; -webkit-tap-highlight-color: transparent; display: none; will-change: transform; }
.ux2-balao.mostra { display: block; }
.ux2-balao .corpo { position: absolute; left: 0; top: 0; width: 62px; height: 74px; transform-origin: 31px 74px; }
.ux2-balao .corpo.nasce { animation: guia-pisca 0.6s cubic-bezier(.3,1.5,.5,1); }
.ux2-balao .corpo.pula { animation: guia-pulinho 0.5s ease-out; }
.ux2-balao svg.forma { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 4px 5px rgba(20, 40, 30, 0.3)); }
.ux2-balao .fig { position: absolute; left: 12px; top: 7px; width: 38px; height: 38px; border-radius: 50%; background: ${CREME}; display: grid; place-items: center;
  box-shadow: inset 0 0 0 2px rgba(31,168,137,0.5); }
.ux2-balao .fig > * { width: 32px; height: 32px; }
.ux2-balao .fig.convite > * { width: 38px; height: 38px; }
.ux2-balao .pontos { position: absolute; left: 0; width: 62px; top: 52px; display: flex; justify-content: center; gap: 3px; pointer-events: none; }
.ux2-balao .pontos i { width: 8px; height: 8px; border-radius: 50%; background: rgba(255,250,240,0.95); box-shadow: 0 0 0 1.5px #178c72; }
.ux2-balao .pontos i.cheia { background: ${MENTA}; }
`;

const FORMA_BALAO = `<svg class="forma" viewBox="0 0 62 74" aria-hidden="true">
  <defs><radialGradient id="ux2-g" cx="0.36" cy="0.3" r="0.8"><stop offset="0" stop-color="#d9fff3"/><stop offset="0.55" stop-color="${MENTA}"/><stop offset="1" stop-color="#27b694"/></radialGradient></defs>
  <path d="M31 2 C50 2 60 16 60 31 C60 48 44 60 33 64 L31 64 C18 60 2 48 2 31 C2 16 12 2 31 2 Z" fill="url(#ux2-g)" stroke="#178c72" stroke-width="2.5"/>
  <path d="M27 63 L35 63 L37 70 L25 70 Z" fill="#27b694" stroke="#178c72" stroke-width="2" stroke-linejoin="round"/>
  <path d="M13 22 Q16 11 27 8" fill="none" stroke="#f2fffb" stroke-width="4" stroke-linecap="round" opacity="0.85"/>
</svg>`;

function ux2(c: ContextoUx, k: Comum): Omit<Ux, 'estado' | 'zerar' | 'caixaNoMundo' | 'evitar'> & { estado(): Record<string, unknown>; caixaNoMundo?(): { x: number; y: number; w: number; h: number }[]; evitar?(): { x: number; y: number }[] } {
  const NS = 'http://www.w3.org/2000/svg';
  const fioSvg = document.createElementNS(NS, 'svg');
  fioSvg.setAttribute('class', 'ux2-fio');
  const fio = document.createElementNS(NS, 'path');
  fio.setAttribute('fill', 'none');
  fio.setAttribute('stroke', '#f6f1e4');
  fio.setAttribute('stroke-width', '2.2');
  fio.setAttribute('stroke-linecap', 'round');
  const fioSombra = fio.cloneNode() as SVGPathElement;
  fioSombra.setAttribute('stroke', 'rgba(60,40,20,0.45)');
  fioSombra.setAttribute('stroke-width', '3.6');
  fioSvg.append(fioSombra, fio);
  const balao = botaoGuia('ux2-balao', 'Missão');
  balao.setAttribute('data-guia-balao', '');
  const corpo = document.createElement('span');
  corpo.className = 'corpo';
  corpo.innerHTML = FORMA_BALAO;
  const fig = document.createElement('span');
  fig.className = 'fig';
  const pontos = document.createElement('span');
  pontos.className = 'pontos';
  corpo.append(fig, pontos);
  balao.append(corpo);
  c.camada.append(fioSvg, balao);

  // a mola do balão (ele vem atrás da mochila, balançando)
  let px = -1;
  let py = -1;
  let vx = 0;
  let vy = 0;
  let incl = 0;
  let figDe = '';
  let visivel = false;
  let conviteAntes = false;

  balao.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (k.fixada()) {
      tocarSomInterface('toc');
      pular();
      c.guia.acender();
    } else if (k.temConvite()) k.abrirQuadro();
  });
  function pular(): void {
    corpo.classList.remove('pula', 'nasce');
    void corpo.offsetWidth;
    corpo.classList.add('pula');
  }

  /** O desenho do balão: o próximo lugar (aonde ir); sem trilha, o da missão; ou o convite. */
  function desenho(m: Missao | null, convite: boolean): string {
    if (!m) return convite ? 'convite' : '';
    const a = c.guia.alvo() ?? c.guia.proximo();
    return a?.figura ?? desenhoDaFigurinha(m);
  }
  function pintarFig(d: string): void {
    if (d === figDe) return;
    figDe = d;
    fig.replaceChildren();
    fig.classList.toggle('convite', d === 'convite');
    if (d === 'convite') fig.innerHTML = CONVITE_SVG;
    else if (d) fig.appendChild(figura(d));
  }
  function pintarPontos(m: Missao | null): void {
    const a = m ? k.ui.vista()?.abertas.find((x) => x.id === m.id) : null;
    if (!m || m.conta.tipo !== 'lugares' || !a) {
      if (pontos.childElementCount) pontos.replaceChildren();
      return;
    }
    const usos = new Set(a.usos ?? []);
    const chave = m.conta.usos.map((u) => (usos.has(u) ? 1 : 0)).join('');
    if (pontos.dataset.chave === chave) return;
    pontos.dataset.chave = chave;
    pontos.replaceChildren(
      ...m.conta.usos.map((u) => {
        const i = document.createElement('i');
        if (usos.has(u)) i.className = 'cheia';
        return i;
      }),
    );
  }

  c.scene.onBeforeRenderObservable.add(() => {
    const dt = Math.max(1 / 120, k.marcar());
    const m = k.fixada();
    const convite = k.temConvite();
    const p = k.e.jogadorPes?.();
    const yaw = k.e.camera?.yawCorpo?.() ?? 0;
    // a mochila: nas costas do boneco, na altura dos ombros
    const ancora = p
      ? k.e.telaDoPonto?.(p[0] - Math.sin(yaw) * 0.24, p[1] + 0.85, p[2] - Math.cos(yaw) * 0.24)
      : null;
    const quer = (!!m || convite) && k.noJogo() && !!ancora;
    if (!quer) {
      if (visivel) {
        balao.classList.remove('mostra');
        fio.setAttribute('d', '');
        fioSombra.setAttribute('d', '');
        visivel = false;
      }
      conviteAntes = convite && !m && conviteAntes;
      return;
    }
    // o alvo do balão: em cima e um pouco para trás do ombro esquerdo (não tapa o boneco)
    const tx = ancora!.x - 96;
    const ty = ancora!.y - 108;
    if (!visivel) {
      px = ancora!.x - 31;
      py = ancora!.y - 40;
      vx = vy = 0;
      balao.classList.add('mostra');
      corpo.classList.remove('pula', 'nasce');
      void corpo.offsetWidth;
      corpo.classList.add('nasce');
      visivel = true;
    }
    // mola amortecida: segue a mochila com um atrasinho e balança
    const kM = 38;
    const am = 7.5;
    vx += ((tx - px) * kM - vx * am) * dt;
    vy += ((ty - py) * kM - vy * am) * dt;
    px += vx * dt;
    py += vy * dt;
    const t = performance.now() / 1000;
    const bx = px + Math.sin(t * 1.3) * 3;
    const by = py + Math.sin(t * 1.9) * 2.5;
    incl += (Math.max(-0.35, Math.min(0.35, -vx * 0.0016 + Math.sin(t * 1.3) * 0.05)) - incl) * 0.15;
    balao.style.transform = `translate(${bx}px, ${by}px) rotate(${incl}rad)`;
    // o fio: do nó do balão até a mochila, caído
    const nx = bx + 31 - Math.sin(incl) * 40;
    const ny = by + 70;
    const mx = (nx + ancora!.x) / 2 + 6;
    const my = Math.max(ny, ancora!.y) + 16;
    const d = `M${nx.toFixed(1)} ${ny.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ancora!.x.toFixed(1)} ${ancora!.y.toFixed(1)}`;
    fio.setAttribute('d', d);
    fioSombra.setAttribute('d', d);
    pintarFig(desenho(m, convite));
    pintarPontos(m);
    if (convite && !m && !conviteAntes) {
      setTimeout(() => {
        const r = corpo.getBoundingClientRect();
        k.brilhar(c.camada, r.left + r.width / 2, r.top + r.height * 0.42, 12, 54);
        tocarSomInterface('plim');
      }, 350);
    }
    conviteAntes = convite && !m;
  });

  return {
    destinoCarimbo() {
      setTimeout(pular, 760);
      const r = corpo.getBoundingClientRect();
      return r.width ? r : null;
    },
    aoChegar() {
      /* o alvo já brilha (a placa); o carimbo sai do lugar e voa para o balão */
    },
    estado: () => ({ balao: visivel, desenho: figDe }),
  };
}

// =================================================================== UX3: o ajudante
/** O vaga-lume em 4 quadros (as asinhas batendo), desenhado aqui, no canvas. */
function desenharVagalume(ctx: CanvasRenderingContext2D, ox: number, quadro: number): void {
  const S = 128;
  const cx = ox + S / 2;
  const cy = S / 2 + 6;
  // o brilho em volta
  const g = ctx.createRadialGradient(cx, cy, 6, cx, cy, 62);
  g.addColorStop(0, 'rgba(255, 246, 190, 0.85)');
  g.addColorStop(0.45, 'rgba(255, 228, 120, 0.32)');
  g.addColorStop(1, 'rgba(255, 228, 120, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(ox, 0, S, S);
  // as asinhas (batendo)
  const bate = [0.1, 0.5, 0.9, 0.5][quadro];
  for (const lado of [-1, 1]) {
    ctx.save();
    ctx.translate(cx + lado * 13, cy - 14);
    ctx.rotate(lado * (0.5 + bate * 0.7));
    ctx.beginPath();
    ctx.ellipse(lado * 15, -8, 17, 11 - bate * 4, lado * -0.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(236, 250, 255, 0.82)';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = 'rgba(120, 165, 190, 0.85)';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lado * 4, -4);
    ctx.quadraticCurveTo(lado * 14, -10, lado * 26, -10);
    ctx.strokeStyle = 'rgba(160, 200, 220, 0.7)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }
  // as anteninhas
  ctx.strokeStyle = CONTORNO;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (const lado of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + lado * 7, cy - 20);
    ctx.quadraticCurveTo(cx + lado * 10, cy - 34, cx + lado * 17, cy - 36);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + lado * 17, cy - 36, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe27a';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.lineWidth = 2.6;
  }
  // o corpinho redondo, brilhando
  const c2 = ctx.createRadialGradient(cx - 6, cy - 8, 3, cx, cy, 26);
  c2.addColorStop(0, '#fffbe2');
  c2.addColorStop(0.6, '#ffeaa0');
  c2.addColorStop(1, '#f7cf5a');
  ctx.beginPath();
  ctx.arc(cx, cy, 23, 0, Math.PI * 2);
  ctx.fillStyle = c2;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#b07a1c';
  ctx.stroke();
  // a barriguinha de luz (o que faz dele um vaga-lume, e não uma abelha)
  const lz = ctx.createRadialGradient(cx, cy + 14, 2, cx, cy + 14, 20);
  lz.addColorStop(0, '#ffffff');
  lz.addColorStop(0.5, 'rgba(255, 252, 220, 0.95)');
  lz.addColorStop(1, 'rgba(255, 240, 170, 0)');
  ctx.beginPath();
  ctx.ellipse(cx, cy + 13, 17, 11, 0, 0, Math.PI * 2);
  ctx.fillStyle = lz;
  ctx.fill();
  // o rostinho
  ctx.fillStyle = '#3b2a1e';
  for (const lado of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + lado * 8, cy - 3, 3.6, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  for (const lado of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(cx + lado * 8 + 1.2, cy - 4.6, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 140, 140, 0.55)';
  for (const lado of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + lado * 14, cy + 4, 4, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(cx, cy + 3, 5, 0.25 * Math.PI, 0.75 * Math.PI);
  ctx.strokeStyle = '#3b2a1e';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  // o brilhinho no alto
  ctx.beginPath();
  ctx.ellipse(cx - 9, cy - 13, 5, 3, -0.6, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fill();
}

function ux3(c: ContextoUx, k: Comum): Omit<Ux, 'estado' | 'zerar' | 'caixaNoMundo' | 'evitar'> & { estado(): Record<string, unknown>; caixaNoMundo?(): { x: number; y: number; w: number; h: number }[]; evitar?(): { x: number; y: number }[] } {
  const scene = c.scene;
  // ---- o vaga-lume (um quadro de 4 desenhos, sempre virado para a câmera)
  const tex = new DynamicTexture('ux3-vagalume', { width: 512, height: 128 }, scene, true);
  tex.hasAlpha = true;
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.clearRect(0, 0, 512, 128);
  for (let q = 0; q < 4; q++) desenharVagalume(ctx, q * 128, q);
  tex.update();
  tex.uScale = 0.25;
  const mat = new StandardMaterial('ux3-vagalume', scene);
  mat.diffuseTexture = tex;
  mat.emissiveTexture = tex;
  mat.useAlphaFromDiffuseTexture = true;
  mat.disableLighting = true;
  mat.backFaceCulling = false;
  mat.fogEnabled = false;
  const bicho = MeshBuilder.CreatePlane('ux3-vagalume', { size: 1 }, scene);
  bicho.material = mat;
  bicho.billboardMode = Mesh.BILLBOARDMODE_ALL;
  bicho.isPickable = false;
  bicho.renderingGroupId = 1;

  // ---- a bolha com o desenho que ele leva
  const texB = new DynamicTexture('ux3-bolha', { width: 192, height: 192 }, scene, true);
  texB.hasAlpha = true;
  const matB = new StandardMaterial('ux3-bolha', scene);
  matB.diffuseTexture = texB;
  matB.emissiveTexture = texB;
  matB.useAlphaFromDiffuseTexture = true;
  matB.disableLighting = true;
  matB.backFaceCulling = false;
  matB.fogEnabled = false;
  const bolha = MeshBuilder.CreatePlane('ux3-bolha', { size: 1 }, scene);
  bolha.material = matB;
  bolha.billboardMode = Mesh.BILLBOARDMODE_ALL;
  bolha.isPickable = false;
  bolha.renderingGroupId = 1;
  bolha.setEnabled(false);

  // ---- o rastrinho de luz (6 pontinhos que ficam para trás)
  const texP = new DynamicTexture('ux3-ponto', { width: 64, height: 64 }, scene, true);
  texP.hasAlpha = true;
  {
    const c2 = texP.getContext() as CanvasRenderingContext2D;
    const g = c2.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255, 250, 210, 1)');
    g.addColorStop(0.4, 'rgba(255, 228, 120, 0.6)');
    g.addColorStop(1, 'rgba(255, 228, 120, 0)');
    c2.fillStyle = g;
    c2.fillRect(0, 0, 64, 64);
    texP.update();
  }
  const matP = new StandardMaterial('ux3-ponto', scene);
  matP.diffuseTexture = texP;
  matP.emissiveTexture = texP;
  matP.useAlphaFromDiffuseTexture = true;
  matP.disableLighting = true;
  matP.fogEnabled = false;
  matP.emissiveColor = Color3.White();
  const rastro: { m: Mesh; x: number; y: number; z: number; t: number }[] = [];
  for (let i = 0; i < 7; i++) {
    const m = MeshBuilder.CreatePlane(`ux3-rastro-${i}`, { size: 1 }, scene);
    m.material = matP;
    m.billboardMode = Mesh.BILLBOARDMODE_ALL;
    m.isPickable = false;
    m.renderingGroupId = 1;
    m.setEnabled(false);
    rastro.push({ m, x: 0, y: -999, z: 0, t: 0 });
  }

  // ---- o toque (um botão invisível em cima dele)
  const toque = botaoGuia('ux3-toque', 'Ajudante');
  toque.setAttribute('data-guia-ajudante', '');
  Object.assign(toque.style, {
    position: 'absolute',
    left: '0',
    top: '0',
    width: '64px',
    height: '80px',
    margin: '-32px 0 0 -32px',
    border: '0',
    padding: '0',
    background: 'none',
    borderRadius: '38px',
    display: 'none',
    touchAction: 'manipulation',
    webkitTapHighlightColor: 'transparent',
  } as Partial<CSSStyleDeclaration>);
  c.camada.appendChild(toque);
  toque.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (k.fixada()) {
      tocarSomInterface('toc');
      alegria = performance.now() / 1000;
      c.guia.acender();
    } else if (k.temConvite()) k.abrirQuadro();
    else alegria = performance.now() / 1000;
  });

  let bolhaDe = '';
  async function pintarBolha(d: string): Promise<void> {
    if (d === bolhaDe) return;
    bolhaDe = d;
    if (!d) return;
    const img = await c.guia.imagem(d === 'convite' ? '__convite' : d);
    if (bolhaDe !== d) return;
    const g = texB.getContext() as CanvasRenderingContext2D;
    g.clearRect(0, 0, 192, 192);
    // o fiozinho que ele segura
    g.strokeStyle = 'rgba(255, 236, 170, 0.95)';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(96, 0);
    g.lineTo(96, 24);
    g.stroke();
    g.beginPath();
    g.arc(96, 104, 80, 0, Math.PI * 2);
    g.fillStyle = d === 'convite' ? '#e0a83a' : MENTA_ESCURA;
    g.fill();
    g.beginPath();
    g.arc(96, 104, 70, 0, Math.PI * 2);
    g.fillStyle = CREME;
    g.fill();
    const lado = d === 'convite' ? 124 : 104;
    const r = Math.min(lado / (img.width || 1), lado / (img.height || 1));
    try {
      g.drawImage(img, 96 - (img.width * r) / 2, 104 - (img.height * r) / 2, img.width * r, img.height * r);
    } catch {
      // desenho estragado: só a bolha
    }
    texB.update();
  }

  // ---- o voo
  const pos = new Vector3(0, -999, 0);
  const vel = new Vector3();
  let iniciado = false;
  let alegria = -10;
  let festaLugar: { x: number; y: number; z: number; ate: number } | null = null;
  let conviteAntes = false;
  let quadroAsa = 0;
  let pausa = 0;
  let conviteBrilho = 0;

  const pertoDaObra = (p: readonly number[]) => {
    const a = c.guia.proximo();
    return !!a && Math.hypot(a.x - p[0], a.z - p[2]) < 9;
  };
  scene.onBeforeRenderObservable.add(() => {
    const dt = Math.max(1 / 120, k.marcar());
    const agora = performance.now() / 1000;
    const p = k.e.jogadorPes?.();
    const camPos = k.e.camera?.posicao?.();
    const piv = k.e.camera?.pivo?.();
    if (!p || !camPos || !piv) return;
    const m = k.fixada();
    const convite = k.temConvite();
    const visivel = k.noJogo() || document.body.dataset.overlay === 'alma-festa';
    // a direita da câmera (no chão), para descansar ao lado do ombro
    const fx = piv[0] - camPos[0];
    const fz = piv[2] - camPos[2];
    const fl = Math.hypot(fx, fz) || 1;
    const dirX = fz / fl;
    const dirZ = -fx / fl;
    let alvo: [number, number, number];
    let rapido = 1;
    const marcas = c.guia.marcas();
    if (festaLugar && agora < festaLugar.ate) {
      // a voltinha de alegria em cima do lugar
      const a = agora * 5;
      alvo = [festaLugar.x + Math.cos(a) * 1.1, festaLugar.y + 2.6 + Math.sin(a * 0.5) * 0.3, festaLugar.z + Math.sin(a) * 1.1];
      rapido = 2;
    } else if (m && c.guia.acesa() && marcas.length > 6) {
      // na frente, pelas pegadinhas (uns 5 blocos), esperando se a criança parar
      const perto = Math.max(0, c.guia.perto());
      const ate = Math.min(marcas.length - 1, perto + 11);
      const q = marcas[ate];
      const dCrianca = Math.hypot(pos.x - p[0], pos.z - p[2]);
      if (dCrianca > 10) pausa = agora;
      const w = Math.sin(agora * 1.7) * 0.6;
      alvo = agora - pausa < 0.6 && iniciado ? [pos.x, q[1] + 1.7, pos.z] : [q[0] + w * Math.cos(q[3]), q[1] + 2.3 + Math.sin(agora * 3) * 0.15, q[2] - w * Math.sin(q[3])];
      rapido = 1.4;
    } else if (m && m.conta.tipo === 'obra' && pertoDaObra(p)) {
      // na obra: sobe para cima da cabeça (a mãozinha e os blocos azuis ficam livres)
      alvo = [
        p[0] - (fx / fl) * 0.6,
        p[1] + 2.75 + Math.sin(agora * 2.1) * 0.1,
        p[2] - (fz / fl) * 0.6,
      ];
    } else {
      // descansa perto dela: ao lado do ombro, flutuando
      const w = agora * 0.9;
      alvo = [
        p[0] + dirX * 0.9 - (fx / fl) * 0.35 + Math.cos(w) * 0.16,
        p[1] + 1.95 + Math.sin(agora * 2.1) * 0.12,
        p[2] + dirZ * 0.9 - (fz / fl) * 0.35 + Math.sin(w) * 0.16,
      ];
    }
    if (!iniciado || Math.hypot(pos.x - p[0], pos.z - p[2]) > 40) {
      pos.set(alvo[0], alvo[1], alvo[2]);
      vel.set(0, 0, 0);
      iniciado = true;
    }
    // mola com teto de velocidade (voa macio, nunca teleporta)
    const kM = 9 * rapido;
    const am = 5.5 * Math.sqrt(rapido);
    vel.x += ((alvo[0] - pos.x) * kM - vel.x * am) * dt;
    vel.y += ((alvo[1] - pos.y) * kM - vel.y * am) * dt;
    vel.z += ((alvo[2] - pos.z) * kM - vel.z * am) * dt;
    const vmax = 9;
    const v = vel.length();
    if (v > vmax) vel.scaleInPlace(vmax / v);
    pos.addInPlace(vel.scale(dt));
    const dCam = Math.hypot(pos.x - camPos[0], pos.y - camPos[1], pos.z - camPos[2]);
    const pulo = agora - alegria < 0.6 ? 1 + Math.sin(((agora - alegria) / 0.6) * Math.PI) * 0.35 : 1;
    const twinkle = conviteBrilho > agora ? 1 + Math.sin(((conviteBrilho - agora) / 0.9) * Math.PI) * 0.8 : 1;
    const s = Math.max(0.6, Math.min(3.4, dCam * 0.18)) * pulo * twinkle;
    bicho.setEnabled(visivel);
    bicho.position.copyFrom(pos);
    bicho.scaling.set(s, s, s);
    quadroAsa += dt * (v > 1 ? 22 : 13);
    tex.uOffset = (Math.floor(quadroAsa) % 4) * 0.25;
    // a bolha com o desenho, logo embaixo
    const d = m ? ((c.guia.alvo() ?? c.guia.proximo())?.figura ?? desenhoDaFigurinha(m)) : convite ? 'convite' : '';
    void pintarBolha(d);
    bolha.setEnabled(visivel && !!d && bolhaDe === d);
    const sb = s * 0.78;
    bolha.scaling.set(sb, sb, sb);
    bolha.position.set(pos.x, pos.y - s * 0.62, pos.z);
    // o rastrinho
    if (v > 0.8) {
      const r = rastro.reduce((a, b) => (a.t < b.t ? a : b));
      if (agora - Math.max(...rastro.map((q) => q.t)) > 0.07) {
        r.x = pos.x;
        r.y = pos.y;
        r.z = pos.z;
        r.t = agora;
      }
    }
    for (const r of rastro) {
      const idade = agora - r.t;
      const vivo = visivel && idade < 0.5;
      r.m.setEnabled(vivo);
      if (!vivo) continue;
      const e2 = s * 0.4 * (1 - idade / 0.5);
      r.m.scaling.set(e2, e2, e2);
      r.m.position.set(r.x, r.y - 0.05, r.z);
    }
    // o toque
    const t = k.e.telaDoPonto?.(pos.x, pos.y - s * 0.25, pos.z);
    if (t && visivel && k.noJogo()) {
      toque.style.display = 'block';
      toque.style.transform = `translate(${t.x}px, ${t.y}px)`;
    } else toque.style.display = 'none';
    if (convite && !m && !conviteAntes && t) {
      conviteBrilho = agora + 0.9;
      k.brilhar(c.camada, t.x, t.y, 12, 60);
      tocarSomInterface('plim');
    }
    conviteAntes = convite && !m;
  });

  return {
    destinoCarimbo() {
      const t = k.e.telaDoPonto?.(pos.x, pos.y, pos.z);
      setTimeout(() => (alegria = performance.now() / 1000), 760);
      return t ? new DOMRect(t.x - 20, t.y - 20, 40, 40) : null;
    },
    aoChegar(_tipo) {
      const a = c.guia.alvo();
      if (a) festaLugar = { x: a.x, y: a.y, z: a.z, ate: performance.now() / 1000 + 1.6 };
    },
    evitar() {
      const t = k.e.telaDoPonto?.(pos.x, pos.y, pos.z);
      const b = k.e.telaDoPonto?.(pos.x, bolha.position.y, pos.z);
      return [t, b].filter((q): q is { x: number; y: number } => !!q);
    },
    caixaNoMundo() {
      // o corpinho com as asas (~70% do quadro) e a bolha embaixo, projetados na tela
      if (!bicho.isEnabled()) return [];
      const s = bicho.scaling.x;
      const out: { x: number; y: number; w: number; h: number }[] = [];
      const caixa = (cy: number, lado: number) => {
        const a = k.e.telaDoPonto?.(pos.x, cy + lado / 2, pos.z);
        const b = k.e.telaDoPonto?.(pos.x, cy - lado / 2, pos.z);
        if (!a || !b) return;
        const h = Math.abs(b.y - a.y);
        out.push({ x: a.x - h / 2, y: Math.min(a.y, b.y), w: h, h });
      };
      caixa(pos.y + s * 0.05, s * 0.7);
      if (bolha.isEnabled()) caixa(bolha.position.y - s * 0.04, bolha.scaling.x * 0.85);
      return out;
    },
    estado: () => ({ ajudante: [pos.x, pos.y, pos.z].map((x) => Math.round(x * 10) / 10), bolha: bolhaDe }),
  };
}

// =================================================================== UX4: rodada 3 (a mistura)
/** O canto do UX1, só com a estrela e as moedinhas (sem selinho, sem balãozinho). */
const CSS_UX4 =
  CSS_UX1.replaceAll('guia-ux1', 'guia-ux4') +
  `
.ux4-moeda { position: fixed; left: 0; top: 0; width: 28px; height: 28px; margin: -14px 0 0 -14px; z-index: 300; pointer-events: none;
  will-change: transform, opacity; filter: drop-shadow(0 0 5px rgba(240, 255, 150, 0.95)); }
.ux4-moeda svg { width: 100%; height: 100%; display: block; }
`;

/** As cores do vaga-lume (luz verde-amarela de vaga-lume; corpo escuro; nada de abelha). */
const VL = {
  aro: 'rgba(255, 253, 240, 0.97)',
  contorno: '#1a1424',
  cabeca: ['#55507a', '#2a2438'],
  colar: ['#ffab6e', '#f06a3c'],
  costas: ['#3d3756', '#1f1a2e'],
  luz: ['#fdffe8', '#ecff86', '#b8ef3e'],
  asa: 'rgba(226, 242, 255, 0.5)',
};

/**
 * O vaga-lume da rodada 3, num quadro de 256 (escalado para S): cabecinha escura com olhos
 * grandes, o "colarinho" laranja (como o dos vaga-lumes de verdade), as costas escuras e a
 * lanterninha verde-amarela embaixo; asinhas transparentes batendo; anteninhas finas sem
 * bolinha. Tudo com um aro claro por fora (lê em qualquer fundo) e o contorno escuro.
 */
export function desenharVagalumeR3(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  S: number,
  quadro: number,
  brilhoFundo = 1,
): void {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(S / 256, S / 256);
  const cx = 128;
  // a luz fraquinha em volta da lanterna (o halo que pulsa é outra peça, no mundo)
  if (brilhoFundo > 0) {
    const g = ctx.createRadialGradient(cx, 188, 8, cx, 188, 118);
    g.addColorStop(0, `rgba(232, 255, 150, ${0.6 * brilhoFundo})`);
    g.addColorStop(0.45, `rgba(200, 250, 100, ${0.22 * brilhoFundo})`);
    g.addColorStop(1, 'rgba(200, 250, 100, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // as asinhas (atrás de tudo), batendo
  const bate = [0.05, 0.45, 0.9, 0.45][quadro % 4];
  for (const lado of [-1, 1]) {
    ctx.save();
    ctx.translate(cx + lado * 16, 140);
    ctx.rotate(lado * (0.3 + bate * 0.7));
    for (const [dx, dy, rx, ry, a] of [
      [24, -30, 36, 18, -0.55],
      [30, -6, 28, 13, -0.15],
    ] as const) {
      ctx.beginPath();
      ctx.ellipse(lado * dx, dy, rx, ry - bate * 4, lado * a, 0, Math.PI * 2);
      ctx.fillStyle = VL.asa;
      ctx.fill();
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(lado * 4, dy * 0.4);
      ctx.quadraticCurveTo(lado * (dx * 0.8), dy - 4, lado * (dx + rx * 0.7), dy - 2);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = 'rgba(150, 190, 225, 0.75)';
      ctx.stroke();
    }
    ctx.restore();
  }
  // as anteninhas: finas, curvas, com uma voltinha na ponta (sem bolinha de abelha)
  for (const passo of [0, 1]) {
    for (const lado of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + lado * 10, 70);
      ctx.quadraticCurveTo(cx + lado * 14, 36, cx + lado * 38, 28);
      ctx.quadraticCurveTo(cx + lado * 48, 26, cx + lado * 46, 36);
      ctx.lineWidth = passo === 0 ? 10 : 4.5;
      ctx.strokeStyle = passo === 0 ? VL.aro : VL.contorno;
      ctx.stroke();
    }
  }
  // as formas do corpo: [x, y, rx, ry]
  const cabeca = [cx, 96, 34, 32] as const;
  const colar = [cx, 128, 33, 14] as const;
  const costas = [cx, 152, 22, 25] as const;
  const luz = [cx, 190, 25, 28] as const;
  const formas = [luz, costas, colar, cabeca];
  const caminho = (f: readonly number[]) => {
    ctx.beginPath();
    ctx.ellipse(f[0], f[1], f[2], f[3], 0, 0, Math.PI * 2);
  };
  // 1) o aro claro por fora de tudo; 2) o contorno escuro; 3) o recheio (cobre os de dentro)
  for (const f of formas) {
    caminho(f);
    ctx.lineWidth = 15;
    ctx.strokeStyle = VL.aro;
    ctx.stroke();
  }
  for (const f of formas) {
    caminho(f);
    ctx.lineWidth = 5;
    ctx.strokeStyle = VL.contorno;
    ctx.stroke();
  }
  // a lanterninha
  caminho(luz);
  const gl = ctx.createRadialGradient(cx, 194, 3, cx, 190, 30);
  gl.addColorStop(0, VL.luz[0]);
  gl.addColorStop(0.5, VL.luz[1]);
  gl.addColorStop(1, VL.luz[2]);
  ctx.fillStyle = gl;
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 175, 40, 0.65)';
  ctx.lineWidth = 3;
  for (const y of [176, 198]) {
    ctx.beginPath();
    ctx.ellipse(cx, y - 8, 21, 8, 0, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  // as costas (as asinhas duras, fechadas), com a costura no meio e um brilhinho
  caminho(costas);
  const gc = ctx.createLinearGradient(cx - 20, 130, cx + 20, 176);
  gc.addColorStop(0, VL.costas[0]);
  gc.addColorStop(1, VL.costas[1]);
  ctx.fillStyle = gc;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx, 134);
  ctx.lineTo(cx, 174);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx - 10, 146, 4, 9, 0.2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fill();
  // o colarinho laranja
  caminho(colar);
  const gk = ctx.createLinearGradient(cx, 114, cx, 142);
  gk.addColorStop(0, VL.colar[0]);
  gk.addColorStop(1, VL.colar[1]);
  ctx.fillStyle = gk;
  ctx.fill();
  // a cabecinha
  caminho(cabeca);
  const gh = ctx.createRadialGradient(cx - 10, 80, 4, cx, 96, 36);
  gh.addColorStop(0, VL.cabeca[0]);
  gh.addColorStop(1, VL.cabeca[1]);
  ctx.fillStyle = gh;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx - 14, 74, 10, 5, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fill();
  // o rostinho: olhos grandes e claros (lê no corpo escuro), bochechas, sorriso creme
  for (const lado of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + lado * 13, 97, 11, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + lado * 12, 99, 7.5, 9.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#1b1626';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + lado * 12 - 2.5, 94.5, 3.2, 0, Math.PI * 2);
    ctx.arc(cx + lado * 12 + 2.8, 103, 1.4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + lado * 25, 113, 6, 3.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 140, 150, 0.6)';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(cx, 110, 7, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.strokeStyle = '#ffe7c9';
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.restore();
}

/** Uma luz redonda (o halo e o brilho da lanterna): verde-amarela, some na borda. */
function texturaLuz(scene: Scene, nome: string, forte: boolean): DynamicTexture {
  const t = new DynamicTexture(nome, { width: 128, height: 128 }, scene, true);
  t.hasAlpha = true;
  const g2 = t.getContext() as CanvasRenderingContext2D;
  const g = g2.createRadialGradient(64, 64, 2, 64, 64, 62);
  if (forte) {
    g.addColorStop(0, 'rgba(255, 255, 235, 1)');
    g.addColorStop(0.3, 'rgba(236, 255, 140, 0.85)');
    g.addColorStop(1, 'rgba(190, 245, 80, 0)');
  } else {
    g.addColorStop(0, 'rgba(236, 255, 160, 0.7)');
    g.addColorStop(0.4, 'rgba(205, 250, 110, 0.32)');
    g.addColorStop(1, 'rgba(190, 245, 80, 0)');
  }
  g2.fillStyle = g;
  g2.fillRect(0, 0, 128, 128);
  t.update();
  return t;
}

function materialDeQuadro(scene: Scene, nome: string, tex: DynamicTexture): StandardMaterial {
  const m = new StandardMaterial(nome, scene);
  m.diffuseTexture = tex;
  m.emissiveTexture = tex;
  m.useAlphaFromDiffuseTexture = true;
  m.disableLighting = true;
  m.backFaceCulling = false;
  m.fogEnabled = false;
  return m;
}

function quadroNoMundo(scene: Scene, nome: string, mat: StandardMaterial, ordem: number): Mesh {
  const q = MeshBuilder.CreatePlane(nome, { size: 1 }, scene);
  q.material = mat;
  q.billboardMode = Mesh.BILLBOARDMODE_ALL;
  q.isPickable = false;
  q.renderingGroupId = 1;
  q.alphaIndex = ordem;
  q.setEnabled(false);
  return q;
}

function ux4(c: ContextoUx, k: Comum): Omit<Ux, 'estado' | 'zerar' | 'caixaNoMundo' | 'evitar'> & { estado(): Record<string, unknown>; caixaNoMundo?(): { x: number; y: number; w: number; h: number }[]; evitar?(): { x: number; y: number }[] } {
  const scene = c.scene;
  // ---------------------------------------------------------------- o canto: estrela e moedinhas
  const cart = k.ui.hud.carteira;
  const nMoedas = cart.querySelector('[data-alma-moedas]');
  {
    const moeda = cart.querySelector('.moeda');
    const gaveta = document.createElement('span');
    gaveta.className = 'ux1-gaveta';
    if (moeda) gaveta.appendChild(moeda);
    if (nMoedas) gaveta.appendChild(nMoedas);
    cart.querySelector('.alma-nivel')?.after(gaveta);
  }
  let moedasAte = 0;
  let moedasVistas = nMoedas?.textContent ?? '';
  if (nMoedas)
    new MutationObserver(() => {
      if ((nMoedas.textContent ?? '') !== moedasVistas) {
        moedasVistas = nMoedas.textContent ?? '';
        moedasAte = performance.now() / 1000 + 2.6;
      }
    }).observe(nMoedas, { childList: true, characterData: true, subtree: true });

  // ---------------------------------------------------------------- o vaga-lume no mundo
  const Q = 256;
  const tex = new DynamicTexture('ux4-vagalume', { width: Q * 4, height: Q }, scene, true);
  tex.hasAlpha = true;
  {
    const g = tex.getContext() as CanvasRenderingContext2D;
    g.clearRect(0, 0, Q * 4, Q);
    for (let q = 0; q < 4; q++) desenharVagalumeR3(g, q * Q, 0, Q, q);
    tex.update();
  }
  tex.uScale = 0.25;
  const halo = quadroNoMundo(scene, 'ux4-halo', materialDeQuadro(scene, 'ux4-halo', texturaLuz(scene, 'ux4-halo', false)), 1000);
  const bicho = quadroNoMundo(scene, 'ux4-vagalume', materialDeQuadro(scene, 'ux4-vagalume', tex), 1001);
  const matLuz = materialDeQuadro(scene, 'ux4-lanterna', texturaLuz(scene, 'ux4-lanterna', true));
  const lanterna = quadroNoMundo(scene, 'ux4-lanterna', matLuz, 1002);
  const matHalo = halo.material as StandardMaterial;

  // as moedinhas que ele junta (giram em volta da lanterna)
  const texM = new DynamicTexture('ux4-moeda', { width: 64, height: 64 }, scene, true);
  texM.hasAlpha = true;
  {
    const img = new Image();
    img.onload = () => {
      const g = texM.getContext() as CanvasRenderingContext2D;
      g.clearRect(0, 0, 64, 64);
      g.drawImage(img, 2, 2, 60, 60);
      texM.update();
    };
    img.src = svgParaUrl(arte('moeda'));
  }
  const matM = materialDeQuadro(scene, 'ux4-moeda', texM);
  const moedasNoMundo: Mesh[] = [];
  for (let i = 0; i < 6; i++) moedasNoMundo.push(quadroNoMundo(scene, `ux4-moeda-${i}`, matM, 1003));

  // a bolha com o desenho que ele leva
  const texB = new DynamicTexture('ux4-bolha', { width: 192, height: 192 }, scene, true);
  texB.hasAlpha = true;
  const bolha = quadroNoMundo(scene, 'ux4-bolha', materialDeQuadro(scene, 'ux4-bolha', texB), 1004);

  // o rastrinho de luz verde-amarela
  const rastroLuz = materialDeQuadro(scene, 'ux4-rastro', texturaLuz(scene, 'ux4-rastro', true));
  const rastro: { m: Mesh; x: number; y: number; z: number; t: number }[] = [];
  for (let i = 0; i < 7; i++)
    rastro.push({ m: quadroNoMundo(scene, `ux4-rastro-${i}`, rastroLuz, 999), x: 0, y: -999, z: 0, t: 0 });

  // ---------------------------------------------------------------- o toque
  const toque = botaoGuia('ux3-toque', 'Ajudante');
  toque.setAttribute('data-guia-ajudante', '');
  Object.assign(toque.style, {
    position: 'absolute',
    left: '0',
    top: '0',
    border: '0',
    padding: '0',
    background: 'none',
    borderRadius: '40px',
    display: 'none',
    touchAction: 'manipulation',
    webkitTapHighlightColor: 'transparent',
  } as Partial<CSSStyleDeclaration>);
  c.camada.appendChild(toque);

  let alegria = -10;
  let flash = -10;
  let modo: 'ombro' | 'guia' | 'volta' = 'ombro';
  toque.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (k.fixada()) {
      tocarSomInterface('toc');
      alegria = performance.now() / 1000;
      modo = 'guia';
      c.guia.acender();
    } else if (k.temConvite()) k.abrirQuadro();
    else alegria = performance.now() / 1000;
  });

  let bolhaDe = '';
  async function pintarBolha(d: string): Promise<void> {
    if (d === bolhaDe) return;
    bolhaDe = d;
    if (!d) return;
    const img = await c.guia.imagem(d === 'convite' ? '__convite' : d);
    if (bolhaDe !== d) return;
    const g = texB.getContext() as CanvasRenderingContext2D;
    g.clearRect(0, 0, 192, 192);
    g.strokeStyle = 'rgba(236, 255, 160, 0.95)';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(96, 0);
    g.lineTo(96, 24);
    g.stroke();
    g.beginPath();
    g.arc(96, 104, 84, 0, Math.PI * 2);
    g.fillStyle = VL.aro;
    g.fill();
    g.beginPath();
    g.arc(96, 104, 78, 0, Math.PI * 2);
    g.fillStyle = d === 'convite' ? '#e0a83a' : MENTA_ESCURA;
    g.fill();
    g.beginPath();
    g.arc(96, 104, 68, 0, Math.PI * 2);
    g.fillStyle = CREME;
    g.fill();
    const lado = d === 'convite' ? 124 : 104;
    const r = Math.min(lado / (img.width || 1), lado / (img.height || 1));
    try {
      g.drawImage(img, 96 - (img.width * r) / 2, 104 - (img.height * r) / 2, img.width * r, img.height * r);
    } catch {
      // desenho estragado: só a bolha
    }
    texB.update();
  }

  // ---------------------------------------------------------------- o voo
  const pos = new Vector3(0, -999, 0);
  const vel = new Vector3();
  let iniciado = false;
  let u = 0;
  let marcasDe: readonly number[][] | null = null;
  let contra = 0;
  let aFavor = 0;
  let antesP: number[] | null = null;
  const velC = { x: 0, z: 0 };
  let festaLugar: { x: number; y: number; z: number; ate: number } | null = null;
  let conviteAntes = false;
  let conviteBrilho = 0;
  let quadroAsa = 0;
  let moedasNele = 0;
  /** Moedinhas voando do lugar para ele (ainda não chegaram). */
  let pendentes = 0;
  let tamTela = 90;
  let demo = false;
  let telaChegada: { x: number; y: number } | null = null;
  const camera = () => scene.getCameraByName('camera-visao') ?? scene.activeCamera;
  const livre = (x: number, y: number, z: number) => !c.guia.solido(x, y, z);

  /** O lugar de descanso: ao lado do ombro (direita; esquerda ou em cima, se tiver parede). */
  function ombro(p: readonly number[], dir: Vector3, fr: Vector3, agora: number): [number, number, number] {
    const w = agora * 0.9;
    const y = p[1] + 1.95 + Math.sin(agora * 2.1) * 0.1;
    for (const lado of [1, -1]) {
      const x = p[0] + dir.x * 0.95 * lado - fr.x * 0.3 + Math.cos(w) * 0.12;
      const z = p[2] + dir.z * 0.95 * lado - fr.z * 0.3 + Math.sin(w) * 0.12;
      if (livre(x, y, z) && livre(x, y - 0.6, z)) return [x, y, z];
    }
    return [p[0] - fr.x * 0.4, p[1] + 2.5, p[2] - fr.z * 0.4];
  }

  /** As moedinhas que ele juntou voam todas de uma vez para a festa (o meio da tela). */
  function entregar(): void {
    if (!moedasNele) return;
    const n = moedasNele;
    moedasNele = 0;
    tocarVagalume('entrega');
    const t = k.e.telaDoPonto?.(pos.x, pos.y, pos.z);
    const de =
      t && t.x > 0 && t.x < innerWidth && t.y > 0 && t.y < innerHeight
        ? t
        : { x: innerWidth / 2, y: innerHeight * 0.4 };
    for (let i = 0; i < n + 2; i++) {
      const el = document.createElement('span');
      el.className = 'ux4-moeda';
      el.innerHTML = arte('moeda');
      const a = (i / (n + 2)) * Math.PI * 2;
      el.style.transform = `translate(${de.x + Math.cos(a) * 18}px, ${de.y + Math.sin(a) * 10}px)`;
      document.body.appendChild(el);
      el.animate(
        [
          { transform: el.style.transform, opacity: 1 },
          { transform: `translate(${de.x + Math.cos(a) * 46}px, ${de.y - 30 + Math.sin(a) * 26}px) scale(1.25)`, opacity: 1, offset: 0.35 },
          { transform: `translate(${innerWidth / 2}px, ${innerHeight * 0.55}px) scale(1.6)`, opacity: 0 },
        ],
        { duration: 900, delay: i * 70, easing: 'ease-in-out', fill: 'forwards' },
      );
      setTimeout(() => el.remove(), 1100 + i * 70);
    }
  }

  /** Uma moedinha que voa do lugar para ele junto com o ✓. */
  function moedaVoando(de: { x: number; y: number }): void {
    const el = document.createElement('span');
    el.className = 'ux4-moeda';
    el.innerHTML = arte('moeda');
    el.style.zIndex = '9';
    document.body.appendChild(el);
    const para = () => k.e.telaDoPonto?.(pos.x, pos.y - tamPorMundo * 0.24, pos.z) ?? de;
    const t0 = performance.now();
    const passo = () => {
      const q = Math.min(1, (performance.now() - t0) / 760);
      const p = para();
      const e2 = q * q * (3 - 2 * q);
      const x = de.x + (p.x - de.x) * e2;
      const y = de.y + (p.y - de.y) * e2 - Math.sin(q * Math.PI) * 50;
      el.style.transform = `translate(${x}px, ${y}px) scale(${1.2 - q * 0.6})`;
      if (q < 1) requestAnimationFrame(passo);
      else el.remove();
    };
    passo();
  }
  let tamPorMundo = 1;
  /** Quadros com ele dentro de um bloco (a medida do "nunca atravessa parede"). */
  let naParede = 0;

  scene.onBeforeRenderObservable.add(() => {
    const dt = Math.max(1 / 120, k.marcar());
    const agora = performance.now() / 1000;
    const p = k.e.jogadorPes?.();
    const cam = camera();
    if (!p || !cam) return;
    const m = k.fixada();
    const convite = k.temConvite();
    const festa = !!document.querySelector('[data-alma-festa]');
    // o canto: abre de lado só para contar as moedinhas
    cart.classList.toggle('ux1-moedas', festa || agora < moedasAte);
    // na festa, as que ele juntou vão todas de uma vez (depois que a última do ✓ chegou nele)
    if (festa && pendentes === 0 && moedasNele > 0) entregar();

    const visivel = k.noJogo() || document.body.dataset.overlay === 'alma-festa';
    const up = cam.getDirection(Vector3.Up());
    const dir = cam.getDirection(Vector3.Right());
    const fr = cam.getDirection(Vector3.Forward());
    // o andar da criança (para saber se ela vai a favor ou contra a trilha)
    if (antesP) {
      const vx = (p[0] - antesP[0]) / dt;
      const vz = (p[2] - antesP[2]) / dt;
      velC.x += (vx - velC.x) * 0.15;
      velC.z += (vz - velC.z) * 0.15;
    }
    antesP = [p[0], p[1], p[2]];

    let alvo: [number, number, number];
    let mola = 12;
    const marcas = c.guia.marcas();
    const dica = m?.conta.tipo === 'obra' ? c.guia.dica() : null;
    demo = false;
    if (festaLugar && agora < festaLugar.ate) {
      // a voltinha de alegria em cima do lugar (pequena: não entra na parede)
      const a = agora * 6;
      alvo = [
        festaLugar.x + Math.cos(a) * 0.45,
        festaLugar.y + 2.3 + Math.abs(Math.sin(agora * 7)) * 0.35,
        festaLugar.z + Math.sin(a) * 0.45,
      ];
      mola = 20;
    } else if (dica) {
      // na obra: ele mostra o bloco (fica em cima dele e dá um "toquinho" junto com a mão)
      demo = true;
      const bc = new Vector3(dica.x + 0.5, dica.y + 0.5, dica.z + 0.5);
      const tb = k.e.telaDoPonto?.(bc.x, bc.y, bc.z);
      const tu = k.e.telaDoPonto?.(bc.x + up.x, bc.y + up.y, bc.z + up.z);
      const ppu = tb && tu ? Math.max(8, Math.hypot(tu.x - tb.x, tu.y - tb.y)) : 60;
      const toquinho = dica.fase > 0.36 && dica.fase < 0.56 ? Math.sin(((dica.fase - 0.36) / 0.2) * Math.PI) : 0;
      // o corpo inteiro acima do bloco (a lanterna logo em cima, sem tapar o lugar do dedo)
      const acima = (tamTela * 0.62 + 10 - toquinho * 16) / ppu;
      alvo = [bc.x + up.x * acima, bc.y + up.y * acima, bc.z + up.z * acima];
      mola = 16;
    } else if (m && c.guia.acesa() && marcas.length > 6) {
      // pela trilha: a linha vai do ombro, pelas pegadinhas, até uns 6 blocos na frente
      const perto = Math.max(0, c.guia.perto());
      const ate = Math.min(marcas.length - 1, perto + 9);
      const linha: number[][] = [ombro(p, dir, fr, agora)];
      for (let i = perto + 1; i <= ate; i++) linha.push([marcas[i][0], marcas[i][1] + 2.15, marcas[i][2]]);
      // a direção da trilha aqui e o andar dela: contra (mais de meio segundo) ele volta ao ombro
      const t1 = marcas[Math.min(marcas.length - 1, perto + 4)];
      const t0 = marcas[perto];
      const tl = Math.hypot(t1[0] - t0[0], t1[2] - t0[2]) || 1;
      const vel2 = Math.hypot(velC.x, velC.z);
      const cos = vel2 > 1e-3 ? (velC.x * (t1[0] - t0[0]) + velC.z * (t1[2] - t0[2])) / (vel2 * tl) : 0;
      contra = vel2 > 0.8 && cos < -0.25 ? contra + dt : 0;
      aFavor = vel2 > 0.5 && cos > 0.35 ? aFavor + dt : 0;
      if (contra > 0.5) modo = 'volta';
      if (aFavor > 0.3 || modo === 'ombro') modo = 'guia';
      const med = medirLinha(linha, [pos.x, pos.y, pos.z]);
      if (marcas !== marcasDe) {
        // trilha nova: ele continua de onde está (sem pular)
        marcasDe = marcas;
        u = iniciado ? med.perto : 0;
      }
      // nunca some da tela: se a trilha vai para trás da câmera (a câmera não vira mais quando
      // ela pula para o próximo lugar), ele para na beirada, do lado da trilha, e espera ela virar
      let uAlvo = modo === 'guia' ? med.total : 0;
      for (; uAlvo > 0.5; uAlvo -= 0.5) {
        const q = pontoNaLinha(linha, uAlvo);
        const tq = k.e.telaDoPonto?.(q[0], q[1], q[2]);
        if (tq && tq.x > 50 && tq.x < innerWidth - 50 && tq.y > 70 && tq.y < innerHeight - 90) break;
      }
      const vmax = modo === 'guia' ? 6 : 4;
      u = Math.min(med.total, u + Math.max(-vmax * dt, Math.min(vmax * dt, uAlvo - u)));
      const q = pontoNaLinha(linha, u);
      alvo = [q[0], q[1] + Math.sin(agora * 3) * 0.12, q[2]];
      mola = 26;
    } else if (m && m.conta.tipo === 'obra' && c.guia.proximo() && Math.hypot(c.guia.proximo()!.x - p[0], c.guia.proximo()!.z - p[2]) < 9) {
      // na obra, sem dica: em cima da cabeça (os blocos azuis ficam livres)
      alvo = [p[0] - fr.x * 0.5, p[1] + 2.75 + Math.sin(agora * 2.1) * 0.1, p[2] - fr.z * 0.5];
    } else {
      alvo = ombro(p, dir, fr, agora);
      if (!m) modo = 'ombro';
    }
    if (!(m && c.guia.acesa())) marcasDe = null;
    if (!iniciado || Math.hypot(pos.x - p[0], pos.z - p[2]) > 40) {
      pos.set(alvo[0], alvo[1], alvo[2]);
      vel.set(0, 0, 0);
      iniciado = true;
    }
    // mola com teto de velocidade; nunca entra num bloco (escorrega pelos eixos livres)
    const am = 2 * Math.sqrt(mola) * 0.9;
    vel.x += ((alvo[0] - pos.x) * mola - vel.x * am) * dt;
    vel.y += ((alvo[1] - pos.y) * mola - vel.y * am) * dt;
    vel.z += ((alvo[2] - pos.z) * mola - vel.z * am) * dt;
    const v = vel.length();
    if (v > 10) vel.scaleInPlace(10 / v);
    const nx = pos.x + vel.x * dt;
    const ny = pos.y + vel.y * dt;
    const nz = pos.z + vel.z * dt;
    if (!livre(pos.x, pos.y, pos.z)) naParede++;
    if (!livre(pos.x, pos.y, pos.z) || livre(nx, ny, nz)) pos.set(nx, ny, nz);
    else {
      if (livre(nx, pos.y, pos.z)) pos.x = nx;
      else vel.x = 0;
      if (livre(pos.x, ny, pos.z)) pos.y = ny;
      else vel.y = 0;
      if (livre(pos.x, pos.y, nz)) pos.z = nz;
      else vel.z = 0;
    }

    // o tamanho na tela: fixo em pixels (lê no celular de perto e de longe)
    const t = k.e.telaDoPonto?.(pos.x, pos.y, pos.z);
    const tu = k.e.telaDoPonto?.(pos.x + up.x, pos.y + up.y, pos.z + up.z);
    if (t && tu) tamPorMundo = Math.max(4, Math.hypot(tu.x - t.x, tu.y - t.y));
    const pulo = agora - alegria < 0.6 ? 1 + Math.sin(((agora - alegria) / 0.6) * Math.PI) * 0.3 : 1;
    const twinkle = conviteBrilho > agora ? 1 + Math.sin(((conviteBrilho - agora) / 0.9) * Math.PI) * 0.6 : 1;
    tamTela = Math.max(86, Math.min(128, Math.min(innerWidth, innerHeight) * 0.25));
    const s = ((tamTela * pulo * twinkle) / tamPorMundo);
    bicho.setEnabled(visivel);
    bicho.position.copyFrom(pos);
    bicho.scaling.set(s, s, s);
    quadroAsa += dt * (v > 1 ? 24 : 14);
    tex.uOffset = (Math.floor(quadroAsa) % 4) * 0.25;
    // a lanterna pulsa devagar (e acende forte no ✓)
    const fl = agora - flash < 0.5 ? 1 - (agora - flash) / 0.5 : 0;
    const l = Math.max(fl, 0.5 + 0.5 * Math.sin((agora * Math.PI * 2) / 1.7));
    const lx = pos.x - up.x * s * 0.242;
    const ly = pos.y - up.y * s * 0.242;
    const lz = pos.z - up.z * s * 0.242;
    halo.setEnabled(visivel);
    halo.position.set(lx + fr.x * 0.03, ly + fr.y * 0.03, lz + fr.z * 0.03);
    halo.scaling.setAll(s * (1.25 + 0.15 * l));
    matHalo.alpha = 0.35 + 0.45 * l;
    lanterna.setEnabled(visivel);
    lanterna.position.set(lx - fr.x * 0.03, ly - fr.y * 0.03, lz - fr.z * 0.03);
    lanterna.scaling.setAll(s * (0.5 + 0.14 * l));
    matLuz.alpha = 0.2 + 0.6 * l;
    // as moedinhas que ele já juntou
    moedasNoMundo.forEach((q, i) => {
      const vivo = visivel && i < moedasNele;
      q.setEnabled(vivo);
      if (!vivo) return;
      const a = agora * 2.4 + (i / Math.max(1, moedasNele)) * Math.PI * 2;
      const ox = Math.cos(a) * 0.46 * s;
      const oy = -0.2 * s + Math.sin(a) * 0.1 * s;
      q.position.set(pos.x + dir.x * ox + up.x * oy, pos.y + dir.y * ox + up.y * oy, pos.z + dir.z * ox + up.z * oy);
      q.scaling.setAll(s * 0.2);
    });
    // a bolha com o desenho, embaixo (some quando ele mostra o bloco na obra)
    const d = m ? ((c.guia.alvo() ?? c.guia.proximo())?.figura ?? desenhoDaFigurinha(m)) : convite ? 'convite' : '';
    void pintarBolha(d);
    const sb = s * 0.55;
    bolha.setEnabled(visivel && !demo && !!d && bolhaDe === d);
    bolha.scaling.setAll(sb);
    const yb = s * 0.5 + sb * 0.42;
    bolha.position.set(pos.x - up.x * yb, pos.y - up.y * yb, pos.z - up.z * yb);
    // o rastrinho
    if (v > 0.8 && agora - Math.max(...rastro.map((q) => q.t)) > 0.07) {
      const r = rastro.reduce((a, b) => (a.t < b.t ? a : b));
      r.x = lx;
      r.y = ly;
      r.z = lz;
      r.t = agora;
    }
    for (const r of rastro) {
      const idade = agora - r.t;
      const vivo = visivel && idade < 0.5;
      r.m.setEnabled(vivo);
      if (!vivo) continue;
      r.m.scaling.setAll(s * 0.22 * (1 - idade / 0.5));
      r.m.position.set(r.x, r.y, r.z);
    }
    // o toque: o corpinho e a bolha (na obra, ele não pega o toque: o dedo é do bloco)
    if (t && visivel && k.noJogo() && !demo) {
      const w = tamTela * 0.8;
      const h = tamTela * (d ? 1.25 : 0.85);
      toque.style.display = 'block';
      toque.style.width = `${w}px`;
      toque.style.height = `${h}px`;
      toque.style.transform = `translate(${t.x - w / 2}px, ${t.y - tamTela * 0.42}px)`;
    } else toque.style.display = 'none';
    if (convite && !m && !conviteAntes && t) {
      conviteBrilho = agora + 0.9;
      k.brilhar(c.camada, t.x, t.y, 12, 60);
      tocarVagalume('chama');
    }
    conviteAntes = convite && !m;
  });

  /** Retrato de estúdio (para o relatório): o grande, os 4 quadros e o tamanho do celular. */
  function retrato(): string {
    const W = 1600;
    const H = 900;
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const g = cv.getContext('2d')!;
    const fundo = g.createLinearGradient(0, 0, 0, H);
    fundo.addColorStop(0, '#f4efe6');
    fundo.addColorStop(1, '#d9d2c4');
    g.fillStyle = fundo;
    g.fillRect(0, 0, W, H);
    const spot = g.createRadialGradient(470, 430, 20, 470, 430, 520);
    spot.addColorStop(0, 'rgba(255,255,255,0.85)');
    spot.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = spot;
    g.fillRect(0, 0, W, H);
    // sombrinha no chão
    g.fillStyle = 'rgba(60, 50, 40, 0.16)';
    g.beginPath();
    g.ellipse(470, 840, 170, 26, 0, 0, Math.PI * 2);
    g.fill();
    desenharVagalumeR3(g, 470 - 400, 30, 800, 1);
    // os quatro quadros das asinhas
    for (let q = 0; q < 4; q++) desenharVagalumeR3(g, 960 + q * 160, 40, 160, q, 0.8);
    // o tamanho de verdade no celular, contra o amarelo das árvores e o verde da grama
    const cores = [
      ['#e9c93a', '#c9a623'],
      ['#7cc35a', '#5aa13f'],
      ['#9aa3ad', '#7d8691'],
    ];
    cores.forEach(([a, b], i) => {
      const x = 960 + i * 214;
      const y = 300;
      const gg = g.createLinearGradient(x, y, x + 200, y + 200);
      gg.addColorStop(0, a);
      gg.addColorStop(1, b);
      g.fillStyle = gg;
      g.fillRect(x, y, 200, 200);
      // quadradinhos de bloco
      g.strokeStyle = 'rgba(0,0,0,0.08)';
      g.lineWidth = 2;
      for (let k2 = 0; k2 <= 200; k2 += 50) {
        g.beginPath();
        g.moveTo(x + k2, y);
        g.lineTo(x + k2, y + 200);
        g.moveTo(x, y + k2);
        g.lineTo(x + 200, y + k2);
        g.stroke();
      }
      // 94 px de tela num celular de 2x: 188 px de imagem
      const lado = 188;
      const hg = g.createRadialGradient(x + 100, y + 100 + lado * 0.24, 2, x + 100, y + 100 + lado * 0.24, lado * 0.7);
      hg.addColorStop(0, 'rgba(236, 255, 160, 0.6)');
      hg.addColorStop(1, 'rgba(190, 245, 80, 0)');
      g.fillStyle = hg;
      g.fillRect(x, y, 200, 200);
      desenharVagalumeR3(g, x + 100 - lado / 2, y + 100 - lado / 2, lado, 1);
    });
    // a comparação: o vaga-lume da rodada 2, do mesmo tamanho de tela
    const velho = document.createElement('canvas');
    velho.width = 128;
    velho.height = 128;
    desenharVagalume(velho.getContext('2d')!, 0, 1);
    const x = 960;
    const y = 560;
    g.fillStyle = '#e9c93a';
    g.fillRect(x, y, 200, 200);
    g.drawImage(velho, x + 100 - 88, y + 100 - 88, 176, 176);
    g.fillStyle = '#e9c93a';
    g.fillRect(x + 214, y, 200, 200);
    desenharVagalumeR3(g, x + 214 + 6, y + 6, 188, 1);
    return cv.toDataURL('image/png');
  }

  return {
    aoAcender() {
      modo = 'guia';
      flash = performance.now() / 1000;
      tocarVagalume('chama');
    },
    destinoCarimbo() {
      const t = k.e.telaDoPonto?.(pos.x, pos.y, pos.z);
      if (telaChegada) moedaVoando({ x: telaChegada.x + 26, y: telaChegada.y + 8 });
      pendentes++;
      setTimeout(() => {
        pendentes--;
        alegria = performance.now() / 1000;
        flash = alegria;
        moedasNele++;
        tocarVagalume('certo');
        const q = k.e.telaDoPonto?.(pos.x, pos.y, pos.z);
        if (q) k.brilhar(c.camada, q.x, q.y, 8, 40);
      }, 760);
      return t ? new DOMRect(t.x - 20, t.y - 20, 40, 40) : null;
    },
    aoChegar(tipo, tela) {
      telaChegada = tela;
      tocarVagalume('chegou');
      flash = performance.now() / 1000;
      if (tipo !== 'lugar') return;
      // a voltinha em cima do fim da trilha (o lugar), não dentro da loja
      const ms = c.guia.marcas();
      const fim = ms[ms.length - 1];
      const a = c.guia.alvo();
      const ponto = fim ?? (a ? [a.x, a.y, a.z] : null);
      if (ponto) festaLugar = { x: ponto[0], y: ponto[1], z: ponto[2], ate: performance.now() / 1000 + 1.6 };
    },
    evitar: () => [],
    caixaNoMundo() {
      if (!bicho.isEnabled()) return [];
      const t = k.e.telaDoPonto?.(pos.x, pos.y, pos.z);
      if (!t) return [];
      const out = [{ x: t.x - tamTela * 0.38, y: t.y - tamTela * 0.42, w: tamTela * 0.76, h: tamTela * 0.86 }];
      if (bolha.isEnabled()) out.push({ x: t.x - tamTela * 0.26, y: t.y + tamTela * 0.44, w: tamTela * 0.52, h: tamTela * 0.52 });
      return out;
    },
    estado: () => ({
      ajudante: [pos.x, pos.y, pos.z].map((x) => Math.round(x * 10) / 10),
      bolha: bolhaDe,
      modo,
      demo,
      moedasNele,
      naParede,
      tamTela: Math.round(tamTela),
      moedasAbertas: cart.classList.contains('ux1-moedas'),
      noBloco: (() => {
        // na obra: o vaga-lume está em cima do bloco que a mãozinha mostra? (distância na tela)
        const dc = c.guia.dica();
        if (!dc) return null;
        const a = k.e.telaDoPonto?.(dc.x + 0.5, dc.y + 0.5, dc.z + 0.5);
        const b = k.e.telaDoPonto?.(pos.x, pos.y, pos.z);
        return a && b ? Math.round(Math.hypot(a.x - b.x, a.y - b.y)) : null;
      })(),
    }),
    extras: {
      retratoVagalume: retrato,
      /** Os sons que tocaram desde t0 (performance.now), num WAV em base64. */
      somDoVideo: (t0: number, duracao: number) =>
        renderizarSons(
          sonsTocados.map((x) => ({ som: x.som, s: (x.t - t0) / 1000 })),
          duracao,
        ),
      sonsTocados: () => sonsTocados.map((x) => ({ som: x.som, t: x.t })),
      amostraDeSom: () =>
        renderizarSons(
          (['chama', 'chegou', 'certo', 'certo', 'entrega'] as SomVagalume[]).map((som, i) => ({ som, s: 0.3 + i * 1.1 })),
          6.4,
        ),
    },
  };
}

export { svgParaUrl };
