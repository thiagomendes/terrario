import { defineConfig } from '@playwright/test';

/**
 * Como o navegador de teste desenha o 3D: por padrão por software (SwiftShader, igual em
 * qualquer máquina); com E2E_GPU=1, na placa de vídeo pela ponte do WSL (scripts/e2e-gpu.sh),
 * bem mais rápido e com muito menos CPU.
 */
const LANCAR = process.env.E2E_GPU
  ? {
      ignoreDefaultArgs: ['--headless'],
      args: [
        '--headless=new',
        '--enable-gpu',
        '--ignore-gpu-blocklist',
        '--disable-software-rasterizer',
        '--use-gl=angle',
        '--use-angle=gl-egl',
      ],
    }
  : {
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
      // Claude Code na nuvem: o Chromium já instalado no ambiente (E2E_CHROMIUM=/opt/pw-browsers/chromium),
      // de outra versão que a do Playwright do projeto (igual ao playwright.config.ts)
      ...(process.env.E2E_CHROMIUM ? { executablePath: process.env.E2E_CHROMIUM } : {}),
    };

/**
 * Teste contra o site publicado e o servidor da nuvem (spec 010, critério 12): sem
 * servidor local. Uso: npx playwright test -c playwright.nuvem.config.ts
 */
export default defineConfig({
  testDir: 'e2e-nuvem',
  workers: 1,
  outputDir: 'test-results/nuvem',
  use: {
    // spec 028: o jogo mora no kubitoy.com (os endereços antigos só levam até ele)
    baseURL: process.env.SITE ?? 'https://kubitoy.com',
    launchOptions: LANCAR,
  },
});
