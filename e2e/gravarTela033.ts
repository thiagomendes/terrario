import type { Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

/**
 * Esboço 033: grava a tela inteira (o jogo e a interface por cima), quadro a quadro, com a hora
 * de cada um. O vídeo da página do Playwright e o screencast do Chromium, no contêiner, perdiam
 * 88 px de baixo da tela (onde fica a roleta); aqui cada quadro é uma foto de verdade da página
 * (Page.captureScreenshot, o mais rápido que a placa der). O mp4 de 30 quadros constantes sai
 * depois pelo ffmpeg, com a `lista.txt` (cada quadro dura até o seguinte).
 */
export async function gravarTela(page: Page, dir: string, _largura: number, _altura: number) {
  mkdirSync(dir, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  const tempos: { arquivo: string; t: number }[] = [];
  let n = 0;
  let vivo = true;
  const laco = (async () => {
    while (vivo) {
      try {
        const r = await cdp.send('Page.captureScreenshot', {
          format: 'jpeg',
          quality: 85,
          optimizeForSpeed: true,
        });
        const arquivo = `${String(n++).padStart(5, '0')}.jpg`;
        writeFileSync(`${dir}/${arquivo}`, Buffer.from(r.data, 'base64') as unknown as string);
        tempos.push({ arquivo, t: Date.now() / 1000 });
      } catch {
        break;
      }
    }
  })();
  return async () => {
    vivo = false;
    await laco;
    const linhas: string[] = [];
    for (let i = 0; i < tempos.length; i++) {
      const d = i + 1 < tempos.length ? tempos[i + 1].t - tempos[i].t : 1 / 30;
      linhas.push(`file '${tempos[i].arquivo}'`, `duration ${Math.max(0.001, d).toFixed(4)}`);
    }
    if (tempos.length) linhas.push(`file '${tempos[tempos.length - 1].arquivo}'`);
    writeFileSync(`${dir}/lista.txt`, linhas.join('\n'));
    const dur = tempos.length > 1 ? tempos[tempos.length - 1].t - tempos[0].t : 0;
    console.log(
      `GRAVOU ${dir} ${tempos.length} quadros em ${dur.toFixed(1)} s (${(tempos.length / Math.max(0.1, dur)).toFixed(1)} por segundo)`,
    );
  };
}
