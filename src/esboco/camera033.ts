/**
 * Esboço 033 (só com `?esboco=033`): no celular a câmera começa mais afastada, mais ou menos
 * onde o dono deixa com a pinça. A pinça continua (2,5 a 7 blocos) e o computador não muda.
 *
 * A distância de começo vem de `&zoomDeitado=` e `&zoomEmPe=` (para medir várias); sem eles,
 * vale a recomendada do esboço. Em pé a tela é mais estreita e pede um pouco mais.
 */
import { ZOOM_MAXIMO, ZOOM_MINIMO, ZOOM_PADRAO_TOQUE } from '../player/camera';

/**
 * A recomendada do esboço (blocos): deitado +8 % (4,75) e em pé +15 % (5,06). A criança
 * simulada no campo aberto perde acerto de primeira deitado já a partir de +15 % (50 % → 44 %);
 * em pé fica igual até +15 % (60 % → 61 %) e cai a partir de +25 %.
 */
export const ZOOM_ESBOCO_DEITADO = 4.75;
export const ZOOM_ESBOCO_EM_PE = 5.06;

export function esboco033(busca: string = typeof location === 'undefined' ? '' : location.search) {
  return new URLSearchParams(busca).get('esboco') === '033';
}

/** A distância de começo no toque para esta tela (com o esboço; sem ele, a de hoje). */
export function zoomInicialToque(
  largura: number,
  altura: number,
  busca: string = typeof location === 'undefined' ? '' : location.search,
): number {
  if (!esboco033(busca)) return ZOOM_PADRAO_TOQUE;
  const p = new URLSearchParams(busca);
  const emPe = altura > largura;
  const pedido = Number(p.get(emPe ? 'zoomEmPe' : 'zoomDeitado'));
  const d = Number.isFinite(pedido) && pedido > 0 ? pedido : emPe ? ZOOM_ESBOCO_EM_PE : ZOOM_ESBOCO_DEITADO;
  return Math.max(ZOOM_MINIMO, Math.min(ZOOM_MAXIMO, d));
}
