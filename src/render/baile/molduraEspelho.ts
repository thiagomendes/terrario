/**
 * Spec 027, parte 2 (t33): a moldura dourada do espelho mágico em volta da tela. Enquanto a câmera
 * do espelho passa por trás dele (o "reflexo", `dentroNaCena.ts`), o espelho de verdade e a moldura
 * dele somem; no lugar, a tela vira o espelho: a borda dourada arredondada, com o alto em arco e um
 * brilho suave, como a moldura da loja. A criança entende "estou me vendo no espelho". Sem texto.
 * Não recebe toque.
 *
 * (t34) A moldura fica na faixa da tela livre da interface: o arco começa abaixo dos botões de
 * cima e da bússola, e a base fica acima da barra e dos botões de baixo; fora dela, a cor da parede
 * da loja. Pelo que está à vista e pelas áreas seguras: nada por aparelho.
 */

/** A grossura da borda dourada (px). */
const BORDA = 16;
/** A folga entre a moldura e a interface (px). */
const FOLGA = 6;

const CSS = `
.moldura-espelho {
  position: fixed;
  left: env(safe-area-inset-left, 0px);
  right: env(safe-area-inset-right, 0px);
  top: env(safe-area-inset-top, 0px);
  bottom: env(safe-area-inset-bottom, 0px);
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.35s ease;
  border-radius: 50% 50% 26px 26px / min(16vh, 28vw) min(16vh, 28vw) 26px 26px;
  /* o lado de fora (os cantos de cima e as faixas da interface) com a cor da parede da loja, e a
     luz morna por dentro */
  box-shadow: 0 0 0 100vmax rgba(236, 214, 176, 0.92), inset 0 0 22px 6px rgba(255, 236, 170, 0.5);
}
.moldura-espelho.mostra { opacity: 1; }
.moldura-espelho::before {
  content: '';
  position: absolute;
  inset: 0;
  padding: ${BORDA}px;
  border-radius: inherit;
  background: linear-gradient(160deg, #f7df8a 0%, #e0ae38 32%, #fff2bd 50%, #d49a26 68%, #b9821c 100%);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  filter: drop-shadow(0 0 4px rgba(255, 226, 140, 0.8));
}
@media (prefers-reduced-motion: reduce) {
  .moldura-espelho { transition: none; }
}
`;

export interface MolduraEspelho {
  /**
   * Mostra (ou esconde) a moldura; `faixa` é a faixa da tela livre da interface (px, o topo e a
   * base), onde ela fica.
   */
  mostrar(sim: boolean, faixa?: { topo: number; base: number } | null): void;
  visivel(): boolean;
}

/**
 * Cria a moldura logo depois do `canvas` do jogo: tudo o que vem depois dele na página (os botões,
 * a barra, o controle de andar) fica por cima dela.
 */
export function criarMolduraEspelho(canvas: HTMLElement): MolduraEspelho {
  const st = document.createElement('style');
  st.textContent = CSS;
  document.head.appendChild(st);
  const el = document.createElement('div');
  el.className = 'moldura-espelho';
  el.setAttribute('aria-hidden', 'true');
  el.setAttribute('data-moldura-espelho', '');
  canvas.after(el);
  let agora = false;
  let onde = '';
  return {
    mostrar(sim, faixa) {
      if (sim && faixa && typeof innerHeight === 'number') {
        const topo = Math.max(0, Math.round(faixa.topo + FOLGA));
        const baixo = Math.max(0, Math.round(innerHeight - faixa.base + FOLGA));
        const k = `${topo}|${baixo}`;
        if (k !== onde) {
          onde = k;
          el.style.top = `max(${topo}px, env(safe-area-inset-top, 0px))`;
          el.style.bottom = `max(${baixo}px, env(safe-area-inset-bottom, 0px))`;
        }
      }
      if (sim === agora) return;
      agora = sim;
      el.classList.toggle('mostra', sim);
    },
    visivel: () => agora,
  };
}
