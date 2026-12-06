import { defineConfig } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Spec 042 (conferência mais rápida): o modo de teste. Sem placa de vídeo (a nuvem desenha por
 * software), o desenho caro deixava o jogo em câmera lenta (2 quadros por segundo, o passo com
 * teto) e os testes de andar caíam por tempo. Os testes de estado e de fluxo (projeto `teste`)
 * abrem o jogo com a chave `terrario:teste` no armazenamento (ver src/render/modoTeste.ts); os
 * do jogo como a criança vê (projeto `jogo`: fotos, vídeos, leiaute, pixels e desempenho, a
 * lista `modoNormal` de e2e/areas.json) ficam sem ela.
 * - E2E_MODO_TESTE: o modo em JSON (ex.: {"escala":2.5,"leve":true}); `0` desliga (as rodadas de
 *   fotos para o dono, que tiram fotos também nos testes de fluxo, rodam com E2E_MODO_TESTE=0).
 *   Sem a variável: o padrão abaixo sem placa; com a placa (E2E_GPU), desligado.
 */
// (medida da 042 na nuvem: de 2 para 60 voltas por segundo, o jogo em tempo real, com as fotos
// mostrando o mundo; ver e2e/medida-quadro-042.spec.ts)
const MODO_PADRAO_SEM_PLACA = '{"escala":2.5,"leve":true,"desenhoMs":1000}';
const MODO_TESTE = (() => {
  const v = process.env.E2E_MODO_TESTE ?? (process.env.E2E_GPU ? '0' : MODO_PADRAO_SEM_PLACA);
  return v && v !== '0' ? v : '';
})();
const SUITES_NORMAIS: RegExp[] = (
  JSON.parse(readFileSync(join(process.cwd(), 'e2e/areas.json'), 'utf8')) as {
    modoNormal?: { suite: string }[];
  }
).modoNormal?.map((x) => new RegExp(`(^|[\\\\/])${x.suite.replace(/[.]/g, '\\.')}$`)) ?? [];
function estadoComModoTeste(valor: string) {
  return {
    cookies: [],
    origins: [{ origin: 'http://127.0.0.1:4173', localStorage: [{ name: 'terrario:teste', value: valor }] }],
  };
}

/**
 * Spec 029 (página de medida): E2E_WEBGPU=1 tenta o WebGPU do Chromium pelo Vulkan da máquina
 * (no contêiner não há driver Vulkan: não entrega placa); E2E_WEBGPU=gles usa o WebGPU sobre o
 * OpenGL ES (modo de compatibilidade, com a página em `&compat=1`), que chega à placa pela
 * ponte do WSL; E2E_WEBGPU=swiftshader usa o Vulkan por software que vem com o Chromium (lento,
 * só para provar que o caminho funciona, nunca para medir).
 */
const WEBGPU = !process.env.E2E_WEBGPU
  ? []
  : [
      '--enable-unsafe-webgpu',
      '--enable-features=Vulkan',
      ...(process.env.E2E_WEBGPU === 'swiftshader'
        ? [
            '--use-vulkan=swiftshader',
            '--use-webgpu-adapter=swiftshader',
            '--disable-vulkan-surface',
          ]
        : []),
      ...(process.env.E2E_WEBGPU === 'gles' ? ['--use-webgpu-adapter=opengles'] : []),
    ];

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
        // medição de desempenho: sem o teto de 60 quadros do monitor
        ...(process.env.E2E_SEM_VSYNC ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []),
        ...WEBGPU,
      ],
    }
  : {
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', ...WEBGPU],
      // Claude Code na nuvem: o Chromium já instalado no ambiente (E2E_CHROMIUM=/opt/pw-browsers/chromium),
      // de outra versão que a do Playwright do projeto
      ...(process.env.E2E_CHROMIUM ? { executablePath: process.env.E2E_CHROMIUM } : {}),
    };

export default defineConfig({
  testDir: 'e2e',
  // cada navegador desenha o 3D por software (SwiftShader), com muita CPU e mais de 1 GB:
  // com 8 de uma vez a máquina virtual do WSL (8 GB) estoura e os testes perdem o prazo
  workers: 3,
  outputDir: 'test-results',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    launchOptions: LANCAR,
  },
  projects: [
    // o jogo como a criança vê: fotos, vídeos, leiaute, pixels e desempenho
    { name: 'jogo', testMatch: SUITES_NORMAIS.length ? SUITES_NORMAIS : /^$/ },
    // os testes de estado e de fluxo, no modo de teste (spec 042)
    {
      name: 'teste',
      testIgnore: SUITES_NORMAIS,
      use: MODO_TESTE ? { storageState: estadoComModoTeste(MODO_TESTE) } : {},
    },
  ],
  webServer: [
    {
      command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
      url: 'http://127.0.0.1:4173',
      reuseExistingServer: false,
      timeout: 180_000,
    },
    {
      // servidor de salas (spec 010) com armazém em memória e atalhos de teste
      command: 'node servidor/construir.mjs && node servidor/dist/index.mjs',
      url: 'http://127.0.0.1:8080/saude',
      reuseExistingServer: false,
      timeout: 120_000,
      env: { PORT: '8080', TERRARIO_DEPURACAO: '1' },
    },
  ],
});

// Pasta das capturas de tela gravadas pelos testes e2e.
export const PASTA_CAPTURAS = 'test-results/screens';
