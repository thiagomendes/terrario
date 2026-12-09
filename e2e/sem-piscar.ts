import type { Page } from '@playwright/test';

/**
 * Spec 027, parte 3 (portão visual, 3ª rodada: a criança saiu piscando em fotos do trem e do
 * balanço): a foto com os olhos abertos, sem mudar a hora da foto (o trem e o balanço andam). Os
 * olhos dos bonecos (`personagem-…olho` e `…brilho`) são vigiados a cada quadro desde um pouco antes
 * da foto até ela sair; se algum fechou (a piscada leva 0,12 s a cada 3,3 s), a foto sai de novo
 * logo depois, até 4 vezes.
 */
export async function fotoSemPiscar(page: Page, path: string): Promise<void> {
  for (let vez = 0; vez < 4; vez++) {
    await page.evaluate(
      () =>
        new Promise<void>((ok) => {
          const w = window as unknown as { __olhos?: { fechou: boolean; parar: boolean } };
          const s = window.__brumaluz!.cenaBabylon!() as unknown as {
            meshes: { name: string; scaling: { y: number } }[];
            transformNodes: { name: string; scaling: { y: number } }[];
          };
          const olhos = [...s.meshes, ...s.transformNodes].filter((n) => /^personagem-.*(olho|brilho)/.test(n.name));
          const vigia = { fechou: false, parar: false };
          w.__olhos = vigia;
          const maior = new Map(olhos.map((n) => [n, n.scaling.y]));
          const t0 = performance.now();
          let pronto = false;
          const olhar = () => {
            if (vigia.parar) return;
            let fechado = false;
            for (const n of olhos) {
              const m = Math.max(maior.get(n)!, n.scaling.y);
              maior.set(n, m);
              if (n.scaling.y < m * 0.6) fechado = true;
            }
            // (antes da foto, uns 0,25 s para saber o tamanho do olho aberto; uma piscada nesse
            // tempo não conta, e a foto espera os olhos abrirem)
            if (!pronto) {
              if (!fechado && performance.now() - t0 > 250) {
                pronto = true;
                ok();
              }
            } else if (fechado) vigia.fechou = true;
            requestAnimationFrame(olhar);
          };
          olhar();
        }),
    );
    await page.screenshot({ path, type: 'jpeg', quality: 88 });
    const fechou = await page.evaluate(() => {
      const w = window as unknown as { __olhos?: { fechou: boolean; parar: boolean } };
      const v = w.__olhos;
      if (v) v.parar = true;
      return !!v?.fechou;
    });
    if (!fechou) return;
    console.log(`(piscou na foto ${path}: de novo)`);
  }
}
