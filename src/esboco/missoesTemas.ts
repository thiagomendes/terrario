/**
 * Esboço da spec 031 "Missões da Era dos Dinos e do Doce Reino" (só com `?esboco=missoes`).
 * O `main.ts` importa este arquivo sob demanda: vira um pedaço à parte que o jogo nunca baixa.
 *
 * Por cima do jogo de verdade (motor, mundo, núcleo, bichos, itens e blocos de verdade), num
 * mundo da Era dos Dinos ou do Doce Reino:
 *
 * - "Missões" na roda do menu abre o quadro (o mesmo jeito da 023/030: duas missões abertas,
 *   o desenho, a seta, o prêmio e o "brincar"); nada abre sozinho ao entrar.
 * - O "brincar" acende o guia da 030 de verdade (`criarGuiaMissao`: trilha de pegadinhas, luzinhas,
 *   placa, virada macia, brilho e som de chegar), com um resolvedor de alvo do esboço.
 * - No lugar, a ação: pegar os ovinhos (andar até eles: o item no chão de verdade), dar capim
 *   ao pescoçudo e broto-doce à ovelha (segurar a comida e tocar no bicho: a criação de verdade
 *   da 013), escavar o fóssil e montar o bolo (tocar no fantasma, como na obra da 014).
 * - O ✓ (o carimbo verde) a cada passo, e no fim a festa da 023 com as moedinhas voando do
 *   lugar para o canto.
 *
 * O que é de mentirinha: a conta das missões e as moedinhas ficam só nesta página (o núcleo
 * não sabe destas missões e nada vai para a carteira de verdade da criança); o ninho, os
 * ovinhos, os bichos, a bancada do fóssil e a mesa do bolo são postos perto de onde a criança
 * nasce (na spec, eles moram no acampamento e no vilarejo).
 */
import type { Scene } from '@babylonjs/core/scene';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Missao } from '../jogo/alma';
import type { AlvoGuia, MundoDoGuia } from '../jogo/guia';
import { ehSolido } from '../jogo/caminho';
import { criarGuiaMissao, type GuiaMissao } from '../render/guiaMissao';
import type { EstadoDepuracao } from '../render/cena';
import { Bloco } from '../world/blocks';
import { ARTE } from '../ui/alma/arte';
import { figura } from '../ui/alma/figuras';
import { botaoFechar, pilhaDeMoedas, svgEl } from '../ui/alma/hud';
import { celebrar } from '../ui/alma/festa';
import type { AlmaUi } from '../ui/alma';
import { QUADRO_SVG } from '../ui/alma/guia';
import { EXTRAS_RODA } from '../ui/menuRoda';
import { medirHud } from '../ui/carinhasAmigos';
import { pedirSomGuia } from '../audio/somGuia';
import { tocarSomInterface } from '../audio/somInterface';
import { ARTE_ESBOCO } from './missoesArte';

type Mundo = 'era-dos-dinos' | 'doce-reino';
type Acao = 'ovos' | 'dar' | 'fossil' | 'bolo' | 'so-spec';

/** Uma missão do esboço (o desenho e o prêmio; a conta é daqui). */
export interface MissaoEsboco {
  id: string;
  mundo: Mundo;
  nome: string;
  /** O desenho grande do cartão e o selinho de ação (canto). */
  principal: string;
  selo?: string;
  /** Lugares (três desenhos lado a lado), no lugar do principal. */
  trio?: string[];
  /** O desenho de cada bolinha do progresso. */
  bolinha: string;
  meta: number;
  moedas: number;
  /** A fantasia de prêmio (desenho; o modelo 3D é da spec de verdade). */
  fantasia?: string;
  /** A placa em cima do lugar (e o selinho do canto). */
  placa: string;
  acao: Acao;
}

export const MISSOES_ESBOCO: readonly MissaoEsboco[] = [
  // ------------------------------------------------------------ Era dos Dinos (15 moedinhas)
  {
    id: 'd1',
    mundo: 'era-dos-dinos',
    nome: 'Ovinhos do ninho',
    principal: 'esbNinho',
    selo: 'pegar',
    bolinha: 'esbOvoDino',
    meta: 3,
    moedas: 3,
    placa: 'esbOvoDino',
    acao: 'ovos',
  },
  {
    id: 'd2',
    mundo: 'era-dos-dinos',
    nome: 'Capim para 2 pescoçudos',
    principal: 'esbPescocudo',
    selo: 'item:trigo',
    bolinha: 'esbPescocudo',
    meta: 2,
    moedas: 3,
    placa: 'esbPescocudo',
    acao: 'dar',
  },
  {
    id: 'd3',
    mundo: 'era-dos-dinos',
    nome: 'Fósseis na areia',
    principal: 'esbFossil',
    selo: 'esbPincel',
    bolinha: 'esbOsso',
    meta: 3,
    moedas: 4,
    placa: 'esbFossil',
    acao: 'fossil',
  },
  {
    id: 'd4',
    mundo: 'era-dos-dinos',
    nome: 'Amigo de penas (bagas ao raptorzinho)',
    principal: 'esbRaptor',
    selo: 'item:frutinhas',
    bolinha: 'esbRaptor',
    meta: 1,
    moedas: 5,
    fantasia: 'esbCapuzDino',
    placa: 'esbRaptor',
    acao: 'so-spec',
  },
  // ------------------------------------------------------------ Doce Reino (15 moedinhas)
  {
    id: 'e1',
    mundo: 'doce-reino',
    nome: 'Bolo de aniversário',
    principal: 'esbBolo',
    selo: 'construtor',
    bolinha: 'esbBolo',
    meta: 1,
    moedas: 4,
    placa: 'esbBolo',
    acao: 'bolo',
  },
  {
    id: 'e2',
    mundo: 'doce-reino',
    nome: 'Broto-doce para 2 ovelhas',
    principal: 'esbOvelha',
    selo: 'item:trigo',
    bolinha: 'esbOvelha',
    meta: 2,
    moedas: 3,
    placa: 'esbOvelha',
    acao: 'dar',
  },
  {
    id: 'e3',
    mundo: 'doce-reino',
    nome: 'Passeio doce: fonte, forno e pote',
    principal: 'esbFonte',
    trio: ['esbFonte', 'esbForno', 'esbPote'],
    bolinha: 'esbFonte',
    meta: 3,
    moedas: 3,
    placa: 'esbFonte',
    acao: 'so-spec',
  },
  {
    id: 'e4',
    mundo: 'doce-reino',
    nome: 'Pão de ló do confeiteiro',
    principal: 'esbPaoDeLo',
    selo: 'pegar',
    bolinha: 'esbPaoDeLo',
    meta: 1,
    moedas: 5,
    fantasia: 'esbAvental',
    placa: 'esbConfeiteiro',
    acao: 'so-spec',
  },
];

/** O que a banca de cada mundo vende (só do tema, preço fixo; os blocos são do jogo). */
export const BANCA_ESBOCO: readonly {
  mundo: Mundo;
  nome: string;
  preco: number;
  qtd: number;
  desenho: string;
}[] = [
  { mundo: 'era-dos-dinos', nome: 'Magnólias', preco: 3, qtd: 6, desenho: 'item:bloco:9' },
  { mundo: 'era-dos-dinos', nome: 'Tochas de resina', preco: 3, qtd: 6, desenho: 'item:bloco:37' },
  { mundo: 'era-dos-dinos', nome: 'Leque de ginkgo', preco: 4, qtd: 8, desenho: 'item:bloco:55' },
  { mundo: 'era-dos-dinos', nome: 'Ninho de folhas', preco: 4, qtd: 1, desenho: 'item:bloco:56' },
  { mundo: 'era-dos-dinos', nome: 'Âmbar que brilha', preco: 5, qtd: 4, desenho: 'item:bloco:39' },
  { mundo: 'doce-reino', nome: 'Flor de confeito', preco: 3, qtd: 6, desenho: 'item:bloco:9' },
  { mundo: 'doce-reino', nome: 'Velas de aniversário', preco: 3, qtd: 4, desenho: 'item:bloco:37' },
  { mundo: 'doce-reino', nome: 'Bolo com chantilly', preco: 4, qtd: 8, desenho: 'item:bloco:20' },
  { mundo: 'doce-reino', nome: 'Arbusto de balinhas', preco: 4, qtd: 4, desenho: 'item:bloco:54' },
  {
    mundo: 'doce-reino',
    nome: 'Pote de geleia que brilha',
    preco: 5,
    qtd: 4,
    desenho: 'item:bloco:38',
  },
];

// ------------------------------------------------------------------ o carimbo e a mãozinha
const CERTO_SVG = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <circle cx="32" cy="34" r="27" fill="#3a9a3a"/>
  <circle cx="32" cy="31" r="27" fill="#6fd35a" stroke="#5a3a22" stroke-width="3"/>
  <path d="M18 32 L28 42 L46 22" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
const MAO_SVG = `<svg viewBox="0 0 80 96" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <g stroke="#5a3a22" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">
    <path d="M30 8 Q30 2 36 2 Q42 2 42 8 L42 44 L46 42 Q52 38 56 42 L58 44 Q64 40 68 45 L70 48 Q76 46 78 52 L78 70 Q78 92 54 94 L44 94 Q26 92 20 76 L10 60 Q6 52 12 50 Q18 48 22 54 L30 64 Z" fill="#ffd9b5"/>
    <path d="M46 44 L46 58 M58 46 L58 60 M70 50 L70 62" fill="none" stroke-width="2.6"/>
    <path d="M33 10 Q36 7 39 10" fill="none" stroke="#fff3e2" stroke-width="2.4"/>
  </g>
</svg>`;
const CORACAO = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><path d="M16 28 C4 20 2 12 6 8 C10 4 14 6 16 10 C18 6 22 4 26 8 C30 12 28 20 16 28 Z" fill="#ff6f91" stroke="#5a3a22" stroke-width="2"/></svg>`;

const CSS = `
.esb-certo { position: fixed; z-index: 8; width: 64px; height: 64px; margin: -32px 0 0 -32px; pointer-events: none;
  filter: drop-shadow(0 6px 10px rgba(20, 40, 10, 0.35)); animation: esb-certo 1.5s ease-out forwards; }
.esb-certo svg { width: 100%; height: 100%; display: block; }
@keyframes esb-certo { 0% { transform: scale(0) rotate(-25deg); } 25% { transform: scale(1.15) rotate(0); }
  35% { transform: scale(1); } 75% { opacity: 1; transform: scale(1) translateY(-10px); } 100% { opacity: 0; transform: scale(0.8) translateY(-30px); } }
.esb-coracao { position: fixed; z-index: 8; width: 30px; height: 30px; margin: -15px; pointer-events: none; animation: esb-coracao 1.4s ease-out forwards; }
@keyframes esb-coracao { 0% { opacity: 0; transform: translate(0, 0) scale(0.4); } 20% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--dx), -70px) scale(1.2); } }
.esb-voa { position: fixed; z-index: 8; width: 46px; height: 46px; margin: -23px; pointer-events: none; transition: transform 0.7s cubic-bezier(.4,-0.3,.6,1), opacity 0.7s; }
.esb-voa svg, .esb-voa img { width: 100%; height: 100%; display: block; }
.esb-pinga { position: fixed; z-index: 7; width: 16px; height: 16px; margin: -8px; border-radius: 50%; pointer-events: none;
  background: radial-gradient(circle, #fffbe0 0 30%, rgba(255, 226, 122, 0.9) 45%, rgba(255, 226, 122, 0) 72%); animation: esb-pinga 0.7s ease-out forwards; }
@keyframes esb-pinga { to { transform: translate(var(--dx), var(--dy)) scale(1.6); opacity: 0; } }
body[data-overlay] .esb-selo, body.modo-foto .esb-selo, body.esb-missoes .missao-hud { display: none !important; }
.esb-selo { top: calc(60px + env(safe-area-inset-top)); }
.alma-oferta .tarefa .alma-fig-missao .selo img { padding: 2px; }
/* a folha de contato (só para o relatório): todas as missões dos dois mundos */
.esb-folha { position: fixed; inset: 0; z-index: 95; overflow: auto; background: #f3e4c4; padding: 18px 22px; box-sizing: border-box; font: 700 15px var(--jogo, system-ui), sans-serif; color: #5a3a22; }
.esb-folha h2 { font: 900 22px var(--display, system-ui); margin: 6px 0 10px; }
.esb-folha .grade { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 18px; }
.esb-folha .alma-oferta { gap: 6px; }
.esb-folha .nome { font-size: 13px; text-align: center; min-height: 32px; }
.esb-folha .banca { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 20px; }
.esb-folha .banca .it { display: grid; justify-items: center; gap: 4px; width: 112px; padding: 8px; border-radius: 16px; background: #fffaf0; box-shadow: 0 0 0 3px #f0d9b0; font-size: 12px; text-align: center; }
.esb-folha .banca .alma-fig { width: 52px; height: 52px; }
.esb-folha .so { font-size: 11px; color: #9a6a3a; }
`;

declare global {
  interface Window {
    /** Esboço 031 (testes e vídeos). */
    __esbMissoes?: {
      mundo: Mundo;
      ativa(): string | null;
      feitas(): string[];
      progresso(id: string): number;
      lugares(): Record<string, [number, number, number]>;
      bichos(): number[];
      fosseis(): [number, number, number][];
      fantasmas(): { x: number; y: number; z: number; tela: { x: number; y: number } | null }[];
      mao(): { x: number; y: number } | null;
      folha(): void;
      festando(): boolean;
      moedas(): number;
    };
  }
}

export function prepararEsbocoMissoes(): void {
  Object.assign(ARTE, ARTE_ESBOCO);
  // "Missões" mora na roda do menu (nesses mundos o jogo ainda não põe)
  if (!EXTRAS_RODA.some((x) => x.id === 'missoes'))
    EXTRAS_RODA.push({
      id: 'missoes',
      nome: 'Missões',
      icone: QUADRO_SVG,
      aoEscolher: () => window.dispatchEvent(new CustomEvent('esboco:missoes')),
    });
  const esperar = () => {
    const e = window.__brumaluz;
    const ui = (window as unknown as { __almaUi?: AlmaUi }).__almaUi;
    const tema = e?.tema;
    if (
      e?.ready &&
      e.cenaBabylon &&
      ui &&
      e.jogadorPes &&
      (tema === 'era-dos-dinos' || tema === 'doce-reino')
    )
      setTimeout(() => ligar(e, ui, tema), 600);
    else if (e?.ready && tema && tema !== 'era-dos-dinos' && tema !== 'doce-reino') return;
    else setTimeout(esperar, 300);
  };
  esperar();
}

// ------------------------------------------------------------------ leitura do chão
const NAO_CHAO: ReadonlySet<number> = new Set([
  Bloco.FOLHAGEM,
  Bloco.FOLHAS_BETULA,
  Bloco.FOLHAS_PINHO,
  Bloco.FOLHAS_LANTERNA,
  Bloco.FOLHAS_OUTONO,
  Bloco.MADEIRA_RETORCIDA,
  Bloco.TRONCO_BETULA,
  Bloco.TRONCO_PINHO,
  Bloco.TRONCO_LANTERNA,
  Bloco.CACTO,
]);

function ligar(e: EstadoDepuracao, ui: AlmaUi, mundo: Mundo): void {
  const scene = e.cenaBabylon!() as Scene;
  const st = document.createElement('style');
  st.textContent = CSS;
  document.head.appendChild(st);
  // o cartão antigo do diário sai do canto (como nos mundos com missão)
  document.body.classList.add('alma-missoes', 'esb-missoes');
  const AR = Bloco.AR;
  const temColuna = (x: number, z: number) =>
    (e.bloco?.(Math.floor(x), 0, Math.floor(z)) ?? AR) !== AR;
  const bloco = (x: number, y: number, z: number) =>
    temColuna(x, z) ? e.bloco!(x, y, z) : (e.blocoGerado?.(x, y, z) ?? AR);

  /** A altura do chão (o bloco de cima cheio) e se serve para pôr coisa (não é água nem árvore). */
  function chao(x: number, z: number): { h: number; ok: boolean } {
    for (let y = 110; y > 1; y--) {
      const b = bloco(x, y, z);
      if (b === AR) continue;
      if (b === Bloco.AGUA) return { h: y, ok: false };
      if (!ehSolido(b)) continue;
      return { h: y, ok: !NAO_CHAO.has(b) };
    }
    return { h: 0, ok: false };
  }
  /** Um lugar plano perto do ponto pedido (raio r livre), procurando em volta. */
  function lugarPlano(x0: number, z0: number, r: number): { x: number; z: number; h: number } {
    let melhor: { x: number; z: number; h: number; nota: number } | null = null;
    for (let d = 0; d <= 7; d++)
      for (let dx = -d; dx <= d; dx++)
        for (let dz = -d; dz <= d; dz++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== d) continue;
          const x = Math.floor(x0) + dx;
          const z = Math.floor(z0) + dz;
          const c = chao(x, z);
          if (!c.ok) continue;
          let nota = d * 0.4;
          for (let i = -r; i <= r; i++)
            for (let k = -r; k <= r; k++) {
              const q = chao(x + i, z + k);
              nota += q.ok ? Math.abs(q.h - c.h) * 2 : 6;
            }
          if (!melhor || nota < melhor.nota) melhor = { x, z, h: c.h, nota };
        }
    return melhor ?? { x: Math.floor(x0), z: Math.floor(z0), h: chao(x0, z0).h };
  }
  /** Aplaina o lugar (raio r): o chão na altura h, ar por cima (tira mato, flor e galho). */
  function aplainar(x0: number, z0: number, h: number, r: number, piso?: number): void {
    const lote: { x: number; y: number; z: number; v: number }[] = [];
    const topo = chao(x0, z0);
    const solo = piso ?? bloco(x0, topo.h, z0);
    for (let i = -r; i <= r; i++)
      for (let k = -r; k <= r; k++) {
        const x = x0 + i;
        const z = z0 + k;
        const c = chao(x, z);
        for (let y = Math.min(c.h, h) - 2; y <= h; y++)
          if (bloco(x, y, z) === AR || y === h || !ehSolido(bloco(x, y, z)))
            lote.push({ x, y, z, v: y === h ? solo : Bloco.TERRA });
        for (let y = h + 1; y <= Math.max(h + 5, c.h + 1); y++)
          if (bloco(x, y, z) !== AR) lote.push({ x, y, z, v: AR });
      }
    e.editarLote?.(lote);
  }

  // ---------------------------------------------------------------- o cenário (perto do nascer)
  const p0 = e.jogadorPes!();
  const yaw0 = e.rotacao?.[1] ?? 0;
  /** Um ponto à frente do olhar de agora (frente, lado em blocos; lado + é a direita). */
  const aFrente = (frente: number, lado: number): [number, number] => [
    p0[0] + Math.sin(yaw0) * frente + Math.cos(yaw0) * lado,
    p0[2] + Math.cos(yaw0) * frente - Math.sin(yaw0) * lado,
  ];
  const lugares: Record<string, [number, number, number]> = {};
  const ovos: { pos: [number, number, number]; pego: boolean }[] = [];
  const bichos: number[] = [];
  const fosseis: [number, number, number][] = [];
  const fantasmas: {
    x: number;
    y: number;
    z: number;
    b: number;
    camada: number;
    posto: boolean;
    malha: Mesh;
  }[] = [];
  const tipoBicho = 'cervo';

  function montarDinos(): void {
    // o ninho: anel de basalto com o fundo de capim-dourado; os 3 ovinhos em volta, na grama
    {
      const [x, z] = aFrente(10, -4);
      const l = lugarPlano(x, z, 3);
      aplainar(l.x, l.z, l.h, 3);
      const lote: { x: number; y: number; z: number; v: number }[] = [];
      for (let i = -2; i <= 2; i++)
        for (let k = -2; k <= 2; k++) {
          const d = Math.hypot(i, k);
          // o ninho: um anel de fardos de capim-dourado, o fundo de folhas de ginkgo
          if (d <= 1.2) lote.push({ x: l.x + i, y: l.h, z: l.z + k, v: Bloco.FOLHAS_OUTONO });
          else if (d <= 2.3) lote.push({ x: l.x + i, y: l.h + 1, z: l.z + k, v: Bloco.FENO });
        }
      e.editarLote?.(lote);
      lugares.ninho = [l.x + 0.5, l.h + 1, l.z + 0.5];
      const pontos: [number, number][] = [
        [-3, 1],
        [3, 2],
        [1, 4],
      ];
      for (const [i, k] of pontos) {
        const c = chao(l.x + i, l.z + k);
        ovos.push({ pos: [l.x + i + 0.5, c.h + 1, l.z + k + 0.5], pego: false });
      }
    }
    // os dois pescoçudos-filhotes (bichos de verdade, sem dono) num campinho
    {
      const [x, z] = aFrente(7, 9);
      const l = lugarPlano(x, z, 3);
      aplainar(l.x, l.z, l.h, 3);
      lugares.pescocudos = [l.x + 0.5, l.h + 1, l.z + 0.5];
    }
    // a bancada de escavação: um quadrado de areia de conchinhas com 3 rochas de osso fóssil
    {
      const [x, z] = aFrente(17, 3);
      const l = lugarPlano(x, z, 2);
      aplainar(l.x, l.z, l.h, 2, Bloco.AREIA_BRUMA);
      const lote: { x: number; y: number; z: number; v: number }[] = [];
      for (const [i, k] of [
        [-1, -1],
        [1, 0],
        [-1, 1],
      ] as [number, number][]) {
        lote.push({ x: l.x + i, y: l.h + 1, z: l.z + k, v: Bloco.MINERIO_FERRO });
        fosseis.push([l.x + i, l.h + 1, l.z + k]);
      }
      // a cerquinha de gravetos nos cantos
      for (const [i, k] of [
        [-3, -3],
        [3, -3],
        [-3, 3],
        [3, 3],
      ] as [number, number][])
        lote.push({ x: l.x + i, y: l.h + 1, z: l.z + k, v: Bloco.CERCA });
      e.editarLote?.(lote);
      lugares.fossil = [l.x + 0.5, l.h + 1, l.z + 0.5];
    }
  }

  function montarDoce(): void {
    // a mesa do bolo: um tablete de caramelo 4 × 4 e o bolo em fantasmas (2 × 2 × 2 e a vela)
    {
      const [x, z] = aFrente(10, -3);
      const l = lugarPlano(x, z, 3);
      aplainar(l.x, l.z, l.h, 3);
      const lote: { x: number; y: number; z: number; v: number }[] = [];
      for (let i = -2; i <= 1; i++)
        for (let k = -2; k <= 1; k++)
          lote.push({ x: l.x + i, y: l.h + 1, z: l.z + k, v: Bloco.PEDRA_LISA });
      e.editarLote?.(lote);
      lugares.bolo = [l.x, l.h + 2, l.z];
      for (const [i, k] of [
        [-1, -1],
        [0, -1],
        [-1, 0],
        [0, 0],
      ] as [number, number][])
        fantasmas.push(fantasma(l.x + i, l.h + 2, l.z + k, Bloco.LA_PRETA, 0));
      for (const [i, k] of [
        [-1, -1],
        [0, -1],
        [-1, 0],
        [0, 0],
      ] as [number, number][])
        fantasmas.push(fantasma(l.x + i, l.h + 3, l.z + k, Bloco.TERRA_NEVADA, 1));
      fantasmas.push(fantasma(l.x, l.h + 4, l.z, Bloco.TOCHA, 2));
    }
    {
      const [x, z] = aFrente(7, 9);
      const l = lugarPlano(x, z, 3);
      aplainar(l.x, l.z, l.h, 3);
      lugares.pescocudos = [l.x + 0.5, l.h + 1, l.z + 0.5];
    }
  }

  // ---------------------------------------------------------------- fantasmas do bolo
  const corDoFantasma: Record<number, string> = {
    [Bloco.LA_PRETA]: '#8a4a2a',
    [Bloco.TERRA_NEVADA]: '#fff0f0',
    [Bloco.TOCHA]: '#ff8fa8',
  };
  const mats = new Map<number, StandardMaterial>();
  function fantasma(x: number, y: number, z: number, b: number, camada: number) {
    let m = mats.get(b);
    if (!m) {
      m = new StandardMaterial(`esb-fantasma-${b}`, scene);
      m.diffuseColor = Color3.FromHexString(corDoFantasma[b] ?? '#ffffff');
      m.emissiveColor = Color3.FromHexString(corDoFantasma[b] ?? '#ffffff').scale(0.55);
      m.specularColor = Color3.Black();
      m.alpha = 0.42;
      mats.set(b, m);
    }
    const vela = b === Bloco.TOCHA;
    const malha = MeshBuilder.CreateBox(
      `esb-fantasma`,
      vela ? { width: 0.22, height: 0.62, depth: 0.22 } : { size: 0.98 },
      scene,
    );
    malha.position.set(x + 0.5, y + (vela ? 0.31 : 0.5), z + 0.5);
    malha.material = m;
    malha.isPickable = false;
    malha.setEnabled(false);
    return { x, y, z, b, camada, posto: false, malha };
  }

  if (mundo === 'era-dos-dinos') montarDinos();
  else montarDoce();
  // os ovinhos e os bichos vêm depois que o chão novo chegou ao núcleo
  setTimeout(() => {
    for (const o of ovos) e.soltarItem?.('ovo', 1, o.pos[0], o.pos[1] + 0.2, o.pos[2]);
  }, 1200);
  /** Os dois bichos (de verdade, sem dono) aparecem no campinho quando a missão começa. */
  function chamarBichos(): void {
    const lp = lugares.pescocudos;
    if (lp && !bichos.length) {
      const antes = new Set((e.criaturas?.() ?? []).map((c) => c.id));
      e.invocar?.(tipoBicho, lp[0] - 1.5, lp[1], lp[2]);
      e.invocar?.(tipoBicho, lp[0] + 1.5, lp[1], lp[2] + 1);
      const achar = (n: number) => {
        for (const c of e.criaturas?.() ?? [])
          if (
            !antes.has(c.id) &&
            c.tipo === tipoBicho &&
            Math.hypot(c.x - lp[0], c.z - lp[2]) < 4 &&
            !bichos.includes(c.id)
          )
            bichos.push(c.id);
        if (bichos.length < 2 && n < 30) setTimeout(() => achar(n + 1), 150);
      };
      achar(0);
    }
  }

  // ---------------------------------------------------------------- o guia da 030 de verdade
  const criaturas = () => e.criaturas?.() ?? [];
  const mundoGuia: MundoDoGuia = {
    cidade: null,
    sitios: [],
    bloco,
    moradores: () => criaturas().filter((c) => c.profissao || bichos.includes(c.id)),
  };
  const noJogo = () => {
    const b = document.body;
    return (
      !b.dataset.overlay &&
      !b.classList.contains('modo-foto') &&
      !b.classList.contains('tela-titulo') &&
      !document.querySelector('.entrada:not([hidden])')
    );
  };
  let ativa: MissaoEsboco | null = null;
  const progresso = new Map<string, number>();
  // os testes começam com algumas já feitas (`&feitas=d1,d2`)
  const feitas = new Set<string>(
    (new URLSearchParams(location.search).get('feitas') ?? '').split(',').filter(Boolean),
  );
  /** O que já foi feito dentro da missão de agora (o ovo pego, o bicho que comeu). */
  const vistos = new Set<string>();

  function alvo(m: Missao, de: { x: number; z: number }, atual: string | null): AlvoGuia | null {
    const me = MISSOES_ESBOCO.find((x) => x.id === m.id);
    if (!me) return null;
    if (me.acao === 'ovos') {
      let melhor: AlvoGuia | null = null;
      let dm = Infinity;
      ovos.forEach((o, i) => {
        if (o.pego) return;
        const chave = `ovo:${i}`;
        const d = chave === atual ? -1 : Math.hypot(o.pos[0] - de.x, o.pos[2] - de.z);
        if (d < dm) {
          dm = d;
          melhor = {
            chave,
            tipo: 'sitio',
            x: o.pos[0],
            y: o.pos[1],
            z: o.pos[2],
            placa: [o.pos[0], o.pos[1] - 1, o.pos[2]],
            figura: 'esbOvoDino',
            raio: 1.3,
          };
        }
      });
      return melhor;
    }
    if (me.acao === 'dar') {
      let melhor: AlvoGuia | null = null;
      let dm = Infinity;
      for (const id of bichos) {
        if (vistos.has(`bicho:${id}`)) continue;
        const c = criaturas().find((q) => q.id === id);
        if (!c) continue;
        const chave = `bicho:${id}`;
        const d = chave === atual ? -1 : Math.hypot(c.x - de.x, c.z - de.z);
        if (d < dm) {
          dm = d;
          melhor = {
            chave,
            tipo: 'morador',
            x: c.x,
            y: c.y,
            z: c.z,
            placa: [c.x, c.y + 1.6, c.z],
            figura: me.placa,
            raio: 3,
            morador: id,
          };
        }
      }
      return melhor;
    }
    const l = me.acao === 'fossil' ? lugares.fossil : me.acao === 'bolo' ? lugares.bolo : null;
    if (!l) return null;
    // na frente do lugar (do lado de quem vem), a 2,5 blocos do meio
    const dx = de.x - l[0];
    const dz = de.z - l[2];
    const n = Math.hypot(dx, dz) || 1;
    const fx = l[0] + (dx / n) * 3;
    const fz = l[2] + (dz / n) * 3;
    const c = chao(Math.floor(fx), Math.floor(fz));
    return {
      chave: me.acao,
      tipo: 'sitio',
      x: Math.floor(fx) + 0.5,
      y: c.h + 1,
      z: Math.floor(fz) + 0.5,
      placa: [l[0], l[1] + (me.acao === 'bolo' ? 1.5 : 0), l[2]],
      figura: me.placa,
      raio: 2.4,
      caixa: { x0: l[0] - 3, z0: l[2] - 3, x1: l[0] + 3, z1: l[2] + 3 },
    };
  }

  const guia: GuiaMissao = criarGuiaMissao({
    scene,
    pes: () => {
      const p = e.jogadorPes!();
      return [p[0], p[1], p[2]];
    },
    bloco,
    conhecido: () => true,
    mundo: () => mundoGuia,
    tela: (x, y, z) => e.telaDoPonto?.(x, y, z) ?? null,
    caixasHud: () => medirHud(),
    camera: {
      olhar: () => (e.rotacao ? { pitch: e.rotacao[0], yaw: e.rotacao[1] } : null),
      apontar: (yaw, pitch) => (e.camera?.virar ?? e.apontar)?.(yaw, pitch),
      mexendo: () => e.camera?.mexendo?.() ?? false,
    },
    pode: noJogo,
    alvo,
  });
  /** A comida do bicho vem para a mão quando a criança chega nele (antes, ele viria atrás). */
  let comidaDada = false;
  /**
   * Na mesa do bolo e na escavação, a câmera vira devagar (1 s) para o lugar ficar à direita
   * do boneco e um pouco de cima (senão a cabeça dele tapa os fantasmas), só se a criança não
   * estiver mexendo na câmera.
   */
  let virada: { de: [number, number]; para: [number, number]; t0: number } | null = null;
  function olharPara(l: [number, number, number]): void {
    const r = e.rotacao;
    if (!r || e.camera?.mexendo?.()) return;
    const p = e.jogadorPes!();
    let yaw = Math.atan2(l[0] - p[0], l[2] - p[2]) - 0.42;
    yaw = r[1] + Math.atan2(Math.sin(yaw - r[1]), Math.cos(yaw - r[1]));
    virada = { de: [r[0], r[1]], para: [0.5, yaw], t0: performance.now() };
  }
  scene.onBeforeRenderObservable.add(() => {
    if (!virada) return;
    if (e.camera?.mexendo?.()) return void (virada = null);
    const k = Math.min(1, (performance.now() - virada.t0) / 1000);
    const q = k * k * (3 - 2 * k);
    const pitch = virada.de[0] + (virada.para[0] - virada.de[0]) * q;
    const yaw = virada.de[1] + (virada.para[1] - virada.de[1]) * q;
    (e.camera?.virar ?? e.apontar)?.(yaw, pitch);
    if (k >= 1) virada = null;
  });
  guia.aoChegar((a) => {
    guia.brilhar(a);
    pedirSomGuia('chegou');
    if (ativa?.acao === 'bolo' && lugares.bolo) olharPara(lugares.bolo);
    if (ativa?.acao === 'fossil' && lugares.fossil) olharPara(lugares.fossil);
    if (ativa?.acao === 'dar' && !comidaDada) {
      // o capim-dourado na Era dos Dinos, o broto-doce no Doce Reino (o mesmo item do jogo,
      // o trigo, com o nome e o desenho do tema), como os blocos que a obra dá
      comidaDada = true;
      e.inventario?.definir(0, { item: 'trigo', qtd: 4 });
      e.selecionarSlot?.(0);
      void e.sincronizar?.();
      tocarSomInterface('mochila');
    }
  });
  guia.aoTrocarFigura((fig) => pintarSelo(fig));
  // os testes andam pela trilha com o mesmo andador da 030
  window.__guia = Object.assign(guia.api, {
    conviteEm: () => undefined,
    convite: () => ({ mostra: false, segundos: 0 }),
    certos: () => certos,
    mao: () => maoTela,
    fantasmaDaMao: () => null,
  });

  /** A missão do esboço no formato que o guia lê (o id é o que vale). */
  const comoMissao = (m: MissaoEsboco): Missao =>
    ({
      id: m.id,
      mundo: 'rancho-alegre',
      nome: m.nome,
      desenho: { tipo: 'item', item: 'ovo' },
      conta: { tipo: 'evento', chave: `esboco:${m.id}`, meta: m.meta },
      moedas: m.moedas,
      habilidade: 'bichos',
      minutos: [2, 3],
    }) as Missao;

  // ---------------------------------------------------------------- o selinho do canto
  const selo = document.createElement('button');
  selo.type = 'button';
  selo.className = 'alma-missao esb-selo';
  selo.setAttribute('data-esb-selo', '');
  selo.setAttribute('aria-label', 'Missão');
  selo.hidden = true;
  selo.addEventListener('click', () => {
    tocarSomInterface('toc');
    guia.chamar();
    pedirSomGuia('trilha');
  });
  document.body.appendChild(selo);
  function pintarSelo(fig: string | null): void {
    selo.hidden = !ativa;
    if (!ativa) return;
    selo.replaceChildren(figura(fig ?? ativa.placa));
    selo.classList.remove('chama');
    void selo.offsetWidth;
    selo.classList.add('chama');
  }

  // ---------------------------------------------------------------- o quadro
  const desenhoMissao = (m: MissaoEsboco): HTMLElement => {
    const caixa = document.createElement('span');
    caixa.className = 'alma-fig-missao';
    if (m.trio) {
      const trio = document.createElement('span');
      trio.className = 'alma-trio';
      for (const u of m.trio) trio.appendChild(figura(u));
      caixa.appendChild(trio);
    } else {
      caixa.appendChild(figura(m.principal, 'principal'));
      if (m.selo) caixa.appendChild(figura(m.selo, 'selo'));
    }
    return caixa;
  };
  const premioEl = (m: MissaoEsboco): HTMLElement => {
    const p = document.createElement('div');
    p.className = 'premio';
    p.appendChild(figura(m.fantasia ?? m.principal));
    p.appendChild(pilhaDeMoedas(m.moedas));
    return p;
  };
  const bolinhasEl = (m: MissaoEsboco, feito: number): HTMLElement => {
    const b = document.createElement('div');
    b.className = 'alma-bolinhas';
    for (let i = 0; i < m.meta; i++) {
      const q = document.createElement('span');
      q.className = `b${i < feito ? ' cheia' : ''}`;
      q.appendChild(figura(m.trio?.[i] ?? m.bolinha));
      b.appendChild(q);
    }
    return b;
  };
  function cartao(m: MissaoEsboco, comBotao: boolean): HTMLElement {
    const c = document.createElement('div');
    c.className = `alma-oferta${ativa?.id === m.id ? ' fixada' : ''}`;
    c.dataset.missao = m.id;
    c.setAttribute('aria-label', m.nome);
    const linha = document.createElement('div');
    linha.className = 'linha';
    const t = document.createElement('div');
    t.className = 'tarefa';
    t.appendChild(desenhoMissao(m));
    linha.append(t, svgEl('seta', 'seta'), premioEl(m));
    c.append(linha, bolinhasEl(m, progresso.get(m.id) ?? 0));
    if (comBotao) {
      const jogar = document.createElement('button');
      jogar.type = 'button';
      jogar.className = `alma-botao${ativa?.id === m.id ? '' : ' chama'}`;
      jogar.setAttribute('aria-label', 'Brincar');
      jogar.dataset.esbJogar = m.id;
      jogar.appendChild(svgEl('play'));
      jogar.addEventListener('click', () => {
        tocarSomInterface('criar');
        const de = linha.getBoundingClientRect();
        ui.hud.fechar();
        brincar(m);
        requestAnimationFrame(() => ui.hud.voar(linha, de, selo.getBoundingClientRect()));
      });
      c.appendChild(jogar);
    }
    return c;
  }
  const doMundo = () => MISSOES_ESBOCO.filter((m) => m.mundo === mundo);
  function abrirQuadro(): void {
    if (document.querySelector('.entrada:not([hidden])')) return;
    // duas abertas por vez (as do esboço que dá para brincar primeiro)
    const lista = doMundo()
      .filter((m) => !feitas.has(m.id) && m.acao !== 'so-spec')
      .slice(0, 2);
    const caixa = document.createElement('div');
    caixa.className = 'alma-cartao';
    caixa.setAttribute('data-alma-quadro', '');
    caixa.setAttribute('data-esb-quadro', '');
    caixa.appendChild(botaoFechar(() => ui.hud.fechar()));
    const grade = document.createElement('div');
    grade.className = 'alma-quadro';
    grade.style.setProperty('--n', String(Math.max(1, lista.length)));
    for (const m of lista) grade.appendChild(cartao(m, true));
    caixa.appendChild(grade);
    ui.hud.abrirFundo(caixa);
  }
  window.addEventListener('esboco:missoes', abrirQuadro);

  // ---------------------------------------------------------------- brincar
  function brincar(m: MissaoEsboco): void {
    ativa = m;
    vistos.clear();
    comidaDada = false;
    if (m.acao === 'dar') chamarBichos();
    if (m.acao === 'bolo') for (const f of fantasmas) f.malha.setEnabled(!f.posto);
    // os bichos chegam ao núcleo num tiquinho: a trilha nasce depois
    setTimeout(() => guia.definir(comoMissao(m), new Set(vistos)), m.acao === 'dar' ? 700 : 0);
    pintarSelo(m.placa);
    setTimeout(
      () => {
        guia.chamar();
        pedirSomGuia('trilha');
      },
      m.acao === 'dar' ? 1000 : 350,
    );
  }

  // ---------------------------------------------------------------- o ✓, os corações, o voo
  let certos = 0;
  function carimbar(t: { x: number; y: number } | null): void {
    const el = document.createElement('div');
    el.className = 'esb-certo';
    el.setAttribute('data-esb-certo', '');
    el.innerHTML = CERTO_SVG;
    el.style.left = `${t?.x ?? innerWidth / 2}px`;
    el.style.top = `${t?.y ?? innerHeight * 0.4}px`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1500);
    certos++;
    setTimeout(() => pedirSomGuia('certo'), 250);
  }
  function coracoes(t: { x: number; y: number } | null): void {
    if (!t) return;
    for (let i = 0; i < 5; i++) {
      const el = document.createElement('div');
      el.className = 'esb-coracao';
      el.innerHTML = CORACAO;
      el.style.left = `${t.x + (i - 2) * 10}px`;
      el.style.top = `${t.y}px`;
      el.style.setProperty('--dx', `${(i - 2) * 14}px`);
      el.style.animationDelay = `${i * 0.12}s`;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 2200);
    }
  }
  /** Um desenho voa do lugar para o selinho (o osso achado, o ovinho pego). */
  function voarAoSelo(desenho: string, de: { x: number; y: number } | null): void {
    if (!de) return;
    const el = document.createElement('div');
    el.className = 'esb-voa';
    el.appendChild(figura(desenho));
    el.style.left = `${de.x}px`;
    el.style.top = `${de.y}px`;
    document.body.appendChild(el);
    const r = selo.getBoundingClientRect();
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        el.style.transform = `translate(${r.left + r.width / 2 - de.x}px, ${r.top + r.height / 2 - de.y}px) scale(0.6)`;
        el.style.opacity = '0.3';
      }),
    );
    setTimeout(() => el.remove(), 800);
  }
  function pingos(t: { x: number; y: number } | null): void {
    if (!t) return;
    for (let i = 0; i < 6; i++) {
      const el = document.createElement('div');
      el.className = 'esb-pinga';
      const a = (i / 6) * Math.PI * 2;
      el.style.left = `${t.x}px`;
      el.style.top = `${t.y}px`;
      el.style.setProperty('--dx', `${Math.cos(a) * 34}px`);
      el.style.setProperty('--dy', `${Math.sin(a) * 34}px`);
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 800);
    }
  }

  // ---------------------------------------------------------------- a mãozinha
  const maoEl = document.createElement('div');
  maoEl.className = 'guia-mao';
  maoEl.innerHTML = MAO_SVG;
  const ondaEl = document.createElement('div');
  ondaEl.className = 'guia-onda';
  document.body.append(ondaEl, maoEl);
  let maoTela: { x: number; y: number } | null = null;
  function mostrarMao(t: { x: number; y: number } | null): void {
    // longe das bordas (os botões) e nunca fora da tela
    const ok =
      t && t.x > 70 && t.x < innerWidth - 90 && t.y > 60 && t.y < innerHeight - 110 && noJogo();
    maoTela = ok ? t : null;
    maoEl.classList.toggle('mostra', !!ok);
    ondaEl.classList.toggle('mostra', !!ok);
    if (!ok) return;
    for (const el of [maoEl, ondaEl]) {
      el.style.setProperty('--x', `${Math.round(t!.x)}px`);
      el.style.setProperty('--y', `${Math.round(t!.y)}px`);
    }
  }

  // ---------------------------------------------------------------- tocar no fantasma e no fóssil
  /** O que dá para tocar agora (centro do bloco na tela) e o que acontece. */
  function tocaveis(): { t: { x: number; y: number }; fazer: () => void }[] {
    if (!ativa || !guia.chegou() || !noJogo()) return [];
    if (ativa.acao === 'bolo') {
      const camada = Math.min(...fantasmas.filter((f) => !f.posto).map((f) => f.camada));
      return fantasmas
        .filter((f) => !f.posto && f.camada === camada)
        .map((f) => ({
          t: e.telaDoPonto?.(f.x + 0.5, f.y + 0.5, f.z + 0.5) ?? { x: -999, y: -999 },
          fazer: () => porNoBolo(f),
        }));
    }
    if (ativa.acao === 'fossil')
      return fosseis
        .filter((q) => bloco(q[0], q[1], q[2]) === Bloco.MINERIO_FERRO)
        .map((q) => ({
          t: e.telaDoPonto?.(q[0] + 0.5, q[1] + 0.6, q[2] + 0.5) ?? { x: -999, y: -999 },
          fazer: () => escavar(q),
        }));
    return [];
  }
  function tocou(x: number, y: number): boolean {
    let melhor: { d: number; fazer: () => void } | null = null;
    for (const q of tocaveis()) {
      const d = Math.hypot(q.t.x - x, q.t.y - y);
      if (d < 56 && (!melhor || d < melhor.d)) melhor = { d, fazer: q.fazer };
    }
    if (!melhor) return false;
    melhor.fazer();
    return true;
  }
  let engoliuAte = 0;
  const pegarToque = (ev: PointerEvent) => {
    if ((ev.target as HTMLElement)?.closest?.('button, .alma-fundo, .roda')) return;
    const preso = !!document.pointerLockElement;
    const x = preso ? innerWidth / 2 : ev.clientX;
    const y = preso ? innerHeight / 2 : ev.clientY;
    if (!tocou(x, y)) return;
    engoliuAte = performance.now() + 400;
    ev.stopImmediatePropagation();
    ev.preventDefault();
  };
  window.addEventListener('pointerdown', pegarToque, true);
  for (const tipo of ['pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click'])
    window.addEventListener(
      tipo,
      (ev) => {
        if (performance.now() < engoliuAte) {
          ev.stopImmediatePropagation();
          if (ev.cancelable) ev.preventDefault();
        }
      },
      { capture: true, passive: false },
    );

  function porNoBolo(f: (typeof fantasmas)[number]): void {
    f.posto = true;
    f.malha.setEnabled(false);
    e.definirBloco?.(f.x, f.y, f.z, f.b);
    tocarSomInterface('plim');
    pingos(e.telaDoPonto?.(f.x + 0.5, f.y + 0.5, f.z + 0.5) ?? null);
    if (fantasmas.every((q) => q.posto)) {
      progresso.set('e1', 1);
      carimbar(e.telaDoPonto?.(f.x + 0.5, f.y + 1.2, f.z + 0.5) ?? null);
      concluir();
    }
  }
  function escavar(q: [number, number, number]): void {
    e.definirBloco?.(q[0], q[1], q[2], AR);
    const t = e.telaDoPonto?.(q[0] + 0.5, q[1] + 0.5, q[2] + 0.5) ?? null;
    e.respingo?.(q[0] + 0.5, q[1] + 0.5, q[2] + 0.5, 0.6);
    tocarSomInterface('plim');
    pingos(t);
  }

  // ---------------------------------------------------------------- o que andou (a cada quadro)
  let ultimo = 0;
  scene.onBeforeRenderObservable.add(() => {
    const agora = performance.now();
    // a mãozinha: no bicho (quem a criança ainda não alimentou), no fantasma e no fóssil
    let mao: { x: number; y: number } | null = null;
    if (ativa && guia.chegou()) {
      if (ativa.acao === 'dar') {
        const a = guia.alvo();
        const c = a?.morador !== undefined ? criaturas().find((q) => q.id === a.morador) : null;
        if (c) mao = e.telaDoPonto?.(c.x, c.y + 0.9, c.z) ?? null;
      } else {
        const lista = tocaveis();
        mao = lista[0]?.t ?? null;
      }
    }
    mostrarMao(mao);
    if (agora - ultimo < 200 || !ativa) return;
    ultimo = agora;
    const m = ativa;
    if (m.acao === 'ovos') {
      const noChao = (e.itensNoChao?.() ?? []).filter((i) => i.item === 'ovo');
      ovos.forEach((o, i) => {
        if (o.pego) return;
        const ainda = noChao.some((q) => Math.hypot(q.x - o.pos[0], q.z - o.pos[2]) < 1.6);
        if (ainda) return;
        o.pego = true;
        const t = e.telaDoPonto?.(o.pos[0], o.pos[1] + 0.4, o.pos[2]) ?? null;
        carimbar(t);
        vistos.add(`ovo:${i}`);
        andou(m, t);
      });
    } else if (m.acao === 'dar') {
      for (const id of bichos) {
        if (vistos.has(`bicho:${id}`)) continue;
        const c = criaturas().find((q) => q.id === id);
        if (!c?.criado) continue;
        const t = e.telaDoPonto?.(c.x, c.y + 1.4, c.z) ?? null;
        vistos.add(`bicho:${id}`);
        coracoes(t);
        carimbar(t);
        andou(m, t);
      }
    } else if (m.acao === 'fossil') {
      fosseis.forEach((q, i) => {
        if (vistos.has(`fossil:${i}`) || bloco(q[0], q[1], q[2]) === Bloco.MINERIO_FERRO) return;
        const t = e.telaDoPonto?.(q[0] + 0.5, q[1] + 0.8, q[2] + 0.5) ?? null;
        vistos.add(`fossil:${i}`);
        carimbar(t);
        voarAoSelo('esbOsso', t);
        andou(m, t);
      });
    }
  });
  let origem: { x: number; y: number } | null = null;
  function andou(m: MissaoEsboco, t: { x: number; y: number } | null): void {
    const n = (progresso.get(m.id) ?? 0) + 1;
    progresso.set(m.id, n);
    origem = t;
    if (n >= m.meta) concluir();
    // o próximo ovo, o outro bicho: a trilha pula (sem virar a câmera)
    else guia.definir(comoMissao(m), new Set(vistos));
  }

  // ---------------------------------------------------------------- a festa (a da 023)
  let moedas = 0;
  let festando = false;
  function concluir(): void {
    const m = ativa;
    if (!m) return;
    feitas.add(m.id);
    const de = origem ?? guia.telaDoAlvo();
    setTimeout(() => {
      ativa = null;
      guia.definir(null, new Set());
      pintarSelo(null);
      mostrarMao(null);
      festando = true;
      document.body.dataset.overlay = 'alma-festa';
      void celebrar({
        tipo: 'missao',
        missao: m.id,
        premio: figura(m.fantasia ?? m.principal),
        figurinha: m.fantasia ? figura(m.principal) : undefined,
        moedas: m.moedas,
        origem: de,
        destino: () => ui.hud.carteira.getBoundingClientRect(),
        voar: ui.hud.voar,
        svg: svgEl,
        depois: async () => {
          ui.hud.abrirGaveta(60);
          const n = ui.hud.carteira.querySelector('[data-alma-moedas]');
          for (let i = 0; i < m.moedas; i++) {
            moedas++;
            if (n) n.textContent = String(moedas);
            tocarSomInterface('moeda');
            await new Promise((r) => setTimeout(r, 160));
          }
          ui.hud.abrirGaveta(2.5);
        },
      }).then(() => {
        festando = false;
        if (document.body.dataset.overlay === 'alma-festa') delete document.body.dataset.overlay;
      });
    }, 1300);
  }

  // ---------------------------------------------------------------- a folha de contato
  function folha(): void {
    const f = document.createElement('div');
    f.className = 'esb-folha';
    f.setAttribute('data-esb-folha', '');
    for (const w of ['era-dos-dinos', 'doce-reino'] as Mundo[]) {
      const h = document.createElement('h2');
      h.textContent = w === 'era-dos-dinos' ? 'Era dos Dinos' : 'Doce Reino';
      const g = document.createElement('div');
      g.className = 'grade';
      for (const m of MISSOES_ESBOCO.filter((x) => x.mundo === w)) {
        const c = cartao(m, false);
        const nome = document.createElement('div');
        nome.className = 'nome';
        nome.textContent = `${m.id} · ${m.nome}`;
        if (m.acao === 'so-spec') {
          const so = document.createElement('div');
          so.className = 'so';
          so.textContent = 'só na spec (não está no esboço)';
          nome.appendChild(so);
        }
        c.prepend(nome);
        g.appendChild(c);
      }
      const bh = document.createElement('div');
      bh.className = 'nome';
      bh.style.textAlign = 'left';
      bh.textContent = 'Banca do mundo';
      const b = document.createElement('div');
      b.className = 'banca';
      for (const it of BANCA_ESBOCO.filter((x) => x.mundo === w)) {
        const d = document.createElement('div');
        d.className = 'it';
        d.append(
          figura(it.desenho),
          document.createTextNode(`${it.nome} ×${it.qtd}`),
          pilhaDeMoedas(it.preco),
        );
        b.appendChild(d);
      }
      f.append(h, g, bh, b);
    }
    document.body.appendChild(f);
  }

  window.__esbMissoes = {
    mundo,
    ativa: () => ativa?.id ?? null,
    feitas: () => [...feitas],
    progresso: (id) => progresso.get(id) ?? 0,
    lugares: () => ({ ...lugares }),
    bichos: () => [...bichos],
    fosseis: () => fosseis.map((q) => [...q] as [number, number, number]),
    fantasmas: () =>
      fantasmas
        .filter((f) => !f.posto)
        .map((f) => ({
          x: f.x,
          y: f.y,
          z: f.z,
          tela: e.telaDoPonto?.(f.x + 0.5, f.y + 0.5, f.z + 0.5) ?? null,
        })),
    mao: () => maoTela,
    folha,
    festando: () => festando,
    moedas: () => moedas,
  };
}
