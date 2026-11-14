/** Esboço da 030, rodada 3: a conta pura do voo do vaga-lume pela trilha (sem cena). */
/** O ponto a uma distância u ao longo da linha (puro). */
export function pontoNaLinha(
  pts: readonly (readonly number[])[],
  u: number,
): [number, number, number] {
  if (!pts.length) return [0, 0, 0];
  let resto = Math.max(0, u);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (resto <= d && d > 1e-6) {
      const k = resto / d;
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    }
    resto -= d;
  }
  const u2 = pts[pts.length - 1];
  return [u2[0], u2[1], u2[2]];
}
/** O comprimento da linha e a distância ao longo dela do ponto mais perto de p (puro). */
export function medirLinha(
  pts: readonly (readonly number[])[],
  p: readonly number[],
): { total: number; perto: number } {
  let total = 0;
  let perto = 0;
  let melhor = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const d2 = v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
    const d = Math.sqrt(d2);
    const k =
      d2 > 1e-9
        ? Math.max(0, Math.min(1, ((p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1] + (p[2] - a[2]) * v[2]) / d2))
        : 0;
    const q = [a[0] + v[0] * k, a[1] + v[1] * k, a[2] + v[2] * k];
    const dd = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    if (dd < melhor) {
      melhor = dd;
      perto = total + d * k;
    }
    total += d;
  }
  return { total, perto };
}
