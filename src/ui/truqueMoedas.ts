/**
 * TEMPORÁRIO: sai antes das lojas (spec 020). O truque escondido das moedinhas (pedido do dono,
 * 29 nov): na tela de título, 7 toques seguidos no "toy" do logotipo Kubitoy, com no máximo 1 s
 * entre um e outro, dão 500 moedinhas, para o filho dele testar a lojinha sem refazer as missões.
 *
 * - **Escondido:** nada na tela ensina; os toques no "toy" não chegam aos outros botões nem
 *   começam o jogo; menos de 7, ou devagar, não faz nada.
 * - **O ganho:** pelo caminho de sempre do perfil da criança (`aplicarGanho`), com a festa de
 *   sempre na carteira. As moedinhas moram no aparelho (a carteira é do aparelho até a 024) e o
 *   núcleo só confere o saldo que a tela manda na compra: valem no aparelho e na nuvem, sem mudar
 *   o protocolo.
 * - **Uma vez por dia por aparelho, 1000 moedinhas** (dono, 1 dez; era uma vez só, com 500): a
 *   marca guarda o dia local em que foi usado (`CHAVE_TRUQUE_MOEDAS`), e recarregar não a apaga.
 *   A marca antiga ('1', do "uma vez só") conta como dia anterior: vale de novo hoje.
 */
import { tocarSomInterface } from '../audio/somInterface';
import type { PerfilCrianca } from '../personagem/almaCrianca';
import type { Armazenamento } from '../personagem/persistencia';
import { arte } from './alma/arte';

/** TEMPORÁRIO (sai antes da 020): quantas moedinhas o truque dá. */
export const MOEDAS_DO_TRUQUE = 1000;
/** Quantos toques seguidos, e o maior intervalo entre um e outro (s). */
export const TOQUES_DO_TRUQUE = 7;
export const INTERVALO_DO_TRUQUE = 1;
/** A marca de "já usado neste aparelho", ao lado de `terrario:alma-crianca`. */
export const CHAVE_TRUQUE_MOEDAS = 'terrario:alma-crianca-truque';

/** A sequência de toques (puro): o novo toque em `agora` (s) e se completou os 7. */
export function contarToque(seq: readonly number[], agora: number): { seq: number[]; completo: boolean } {
  const ultimo = seq[seq.length - 1];
  const nova = ultimo !== undefined && agora - ultimo <= INTERVALO_DO_TRUQUE ? [...seq, agora] : [agora];
  if (nova.length >= TOQUES_DO_TRUQUE) return { seq: [], completo: true };
  return { seq: nova, completo: false };
}

/** O dia local (AAAA-MM-DD) de um instante: o truque vale uma vez por dia do aparelho. */
export function diaLocal(ms = Date.now()): string {
  const d = new Date(ms);
  const dois = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

/** Já usado hoje neste aparelho? (a marca antiga '1' é de um dia anterior) */
export function truqueJaUsado(armazenamento: Armazenamento | null, hoje = diaLocal()): boolean {
  try {
    return armazenamento?.getItem(CHAVE_TRUQUE_MOEDAS) === hoje;
  } catch {
    return false;
  }
}

/**
 * Dá as moedinhas uma vez por dia neste aparelho: soma no perfil pelo ganho de sempre e grava o
 * dia na marca. Devolve se deu (false: já usado hoje).
 */
export function usarTruqueMoedas(
  armazenamento: Armazenamento | null,
  perfil: PerfilCrianca,
  hoje = diaLocal(),
): boolean {
  if (truqueJaUsado(armazenamento, hoje)) return false;
  // (a marca antes do ganho: se a gravação falhar no meio, o truque não dá duas vezes no dia)
  try {
    armazenamento?.setItem(CHAVE_TRUQUE_MOEDAS, hoje);
  } catch {
    // sem armazenamento: vale só nesta página
  }
  perfil.aplicarGanho({ moedas: MOEDAS_DO_TRUQUE, xp: 0, pontos: {} });
  return true;
}

const CSS = `
.chuva-moedas { position: fixed; inset: 0; pointer-events: none; z-index: 30; overflow: hidden; }
.chuva-moedas i { position: absolute; top: 0; width: 34px; height: 34px; animation: chuva-moeda 1.4s ease-in forwards; }
.chuva-moedas i svg { width: 100%; height: 100%; display: block; }
@keyframes chuva-moeda {
  0% { transform: translate(0, -20px) rotate(0deg) scale(0.6); opacity: 0; }
  12% { opacity: 1; transform: translate(0, 0) rotate(20deg) scale(1); }
  100% { transform: translate(var(--dx), var(--dy)) rotate(260deg) scale(0.9); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) { .chuva-moedas i { animation-duration: 0.6s; } }
`;

/** A chuva curta de moedinhas saindo do logotipo, sem texto. */
function chuvaDeMoedas(sobre: HTMLElement): void {
  if (!document.querySelector('style[data-chuva-moedas]')) {
    const st = document.createElement('style');
    st.setAttribute('data-chuva-moedas', '');
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  const r = sobre.getBoundingClientRect();
  const chuva = document.createElement('div');
  chuva.className = 'chuva-moedas';
  chuva.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 18; i++) {
    const m = document.createElement('i');
    m.innerHTML = arte('moeda');
    m.style.left = `${r.left + Math.random() * r.width}px`;
    m.style.top = `${r.top + r.height * 0.3}px`;
    m.style.animationDelay = `${(i % 6) * 0.07}s`;
    m.style.setProperty('--dx', `${(Math.random() - 0.5) * 120}px`);
    m.style.setProperty('--dy', `${160 + Math.random() * 220}px`);
    chuva.appendChild(m);
  }
  document.body.appendChild(chuva);
  window.setTimeout(() => chuva.remove(), 2200);
}

/**
 * TEMPORÁRIO (sai antes da 020): liga o truque no "toy" do logotipo. Os toques ali não chegam a
 * mais nada (nem ao "tocar no fundo entra no jogo" do computador).
 */
export function ligarTruqueMoedas(
  toy: HTMLElement,
  armazenamento: () => Armazenamento | null,
  perfil: () => PerfilCrianca,
): void {
  let seq: number[] = [];
  // (o clique não chega ao fundo do título, que no computador entra no jogo; a conta é no
  // pointerdown, que o toque sempre manda: o clique do toque nem sempre vem)
  toy.addEventListener('click', (e) => e.stopPropagation());
  toy.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    const r = contarToque(seq, performance.now() / 1000);
    seq = r.seq;
    if (!r.completo) return;
    const logo = toy.closest<HTMLElement>('.titulo-oculto') ?? toy;
    if (!usarTruqueMoedas(armazenamento(), perfil())) return;
    tocarSomInterface('moeda');
    chuvaDeMoedas(logo);
  });
}
