/**
 * Esboço da spec 026 (só com `?esboco=anos80`): o quadro de missões, a banca e a festa do mundo do
 * festival, montados com as peças de verdade da 023 e da 031 (`figuraMissao`, `progressoEl`,
 * `premioEl`, `celebrar`, o CSS do quadro e da banca). As missões e os itens são só do esboço:
 * nada disso entra no núcleo nem na rede.
 */
import type { Missao } from '../jogo/alma';
import type { AlmaUi } from '../ui/alma';
import { ARTE } from '../ui/alma/arte';
import { figura, figuraMissao } from '../ui/alma/figuras';
import { botaoFechar, pilhaDeMoedas, premioEl, progressoEl, svgEl } from '../ui/alma/hud';
import { celebrar } from '../ui/alma/festa';
import { ARTE_ANOS80 } from './anos80Arte';

/** As 3 missões do festival (15 moedinhas no mundo, só no fim de cada uma). */
export const MISSOES_80: Missao[] = [
  {
    id: 'f1',
    mundo: 'cidade-grande',
    nome: 'Os instrumentos da banda',
    desenho: {
      tipo: 'arte',
      principal: 'a80Guitarra',
      selo: 'a80Lupa',
      resultado: 'a80BandaPronta',
      bolinha: 'a80Guitarra',
      bolinhas: ['a80Guitarra', 'a80Teclado', 'a80Baquetas'],
      placa: 'a80Estojo',
    },
    conta: { tipo: 'evento', chave: 'achou:instrumento', meta: 3 },
    moedas: 4,
    habilidade: 'explorador',
    minutos: [1, 2],
  },
  {
    id: 'f2',
    mundo: 'cidade-grande',
    nome: 'Levar as lhamas para o show',
    desenho: {
      tipo: 'arte',
      principal: 'a80Lhama',
      selo: 'a80Feno',
      resultado: 'a80LhamaShow',
      bolinha: 'a80Lhama',
      placa: 'a80Lhama',
    },
    conta: { tipo: 'evento', chave: 'criou:cervo', meta: 2 },
    moedas: 5,
    habilidade: 'bichos',
    minutos: [1, 2],
  },
  {
    id: 'f3',
    mundo: 'cidade-grande',
    nome: 'O grande show',
    desenho: {
      tipo: 'arte',
      principal: 'a80CaixaSom',
      selo: 'a80Pegar',
      resultado: 'a80Show',
      bolinha: 'a80CaixaSomAcesa',
      placa: 'a80Palco',
    },
    conta: { tipo: 'evento', chave: 'show:caixa', meta: 3 },
    moedas: 6,
    habilidade: 'construtor',
    minutos: [1, 2],
  },
];

/** A banca do festival (só do tema, preço fixo, sempre à venda). */
const BANCA_80 = [
  { id: 'globo', desenho: 'a80Globo', qtd: 1, preco: 5, nome: 'Globo de espelhos' },
  { id: 'xadrez', desenho: 'a80Xadrez', qtd: 12, preco: 3, nome: 'Piso de pista que acende' },
  { id: 'letreiro', desenho: 'a80Letreiro', qtd: 4, preco: 4, nome: 'Letreiro de neon' },
  { id: 'holofote', desenho: 'a80Holofote', qtd: 4, preco: 4, nome: 'Holofote' },
  { id: 'cassete', desenho: 'a80Cassete', qtd: 2, preco: 3, nome: 'Banco de fita cassete' },
  { id: 'radio', desenho: 'a80Radio', qtd: 1, preco: 5, nome: 'Rádio gigante' },
];

let ligado = false;
export function ligarUi80(): void {
  if (ligado) return;
  ligado = true;
  Object.assign(ARTE, ARTE_ANOS80);
}

const almaUi = () => (window as unknown as { __almaUi?: AlmaUi }).__almaUi;

/** O quadro (como o da 031): 2 abertas inteiras e a próxima aparecendo cortada. */
export function abrirQuadro80(progresso: Record<string, number> = { f1: 1 }): void {
  ligarUi80();
  const ui = almaUi();
  if (!ui) return;
  const caixa = document.createElement('div');
  caixa.className = 'alma-cartao';
  caixa.setAttribute('data-alma-quadro', '');
  caixa.appendChild(botaoFechar(() => ui.hud.fechar()));
  const grade = document.createElement('div');
  const empe0 = innerWidth <= 560;
  grade.className = empe0 ? 'alma-quadro' : 'alma-quadro com-proxima';
  grade.style.setProperty('--n', '2');
  MISSOES_80.forEach((m, i) => {
    const c = document.createElement('div');
    c.className = `alma-oferta${i === 0 ? ' fixada' : ''}${i === 2 ? ' espera' : ''}`;
    c.dataset.missao = m.id;
    const linha = document.createElement('div');
    linha.className = 'linha';
    const t = document.createElement('div');
    t.className = 'tarefa';
    t.appendChild(figuraMissao(m));
    linha.append(t, svgEl('seta', 'seta'), premioEl(m));
    const meta = m.conta.tipo === 'evento' ? m.conta.meta : 1;
    c.append(linha, progressoEl(m, progresso[m.id] ?? 0, meta));
    if (i < 2) {
      const jogar = document.createElement('button');
      jogar.type = 'button';
      jogar.className = `alma-botao${i === 0 ? '' : ' chama'}`;
      jogar.setAttribute('aria-label', 'Brincar');
      jogar.appendChild(svgEl('play'));
      c.appendChild(jogar);
    } else {
      const vaga = document.createElement('div');
      vaga.className = 'vaga';
      c.appendChild(vaga);
    }
    grade.appendChild(c);
  });
  caixa.appendChild(grade);
  ui.hud.abrirFundo(caixa);
  // o pedacinho da próxima (a mesma conta do quadro de verdade, simplificada)
  requestAnimationFrame(() => {
    const cartoes = [...grade.querySelectorAll<HTMLElement>('.alma-oferta')];
    const empe = innerWidth <= 560;
    const gap = parseFloat(getComputedStyle(grade).columnGap) || 18;
    if (empe) {
      // em pé as três cabem inteiras; se a tela for menor, a grade rola (sem cortar nada)
      grade.style.maxHeight = '';
    } else {
      const w = Math.max(cartoes[0].offsetWidth, cartoes[1].offsetWidth);
      grade.style.setProperty('--larg-cartao', `${w}px`);
      grade.style.maxWidth = `${Math.round(2 * (w + gap) + 12 + 64 + 34 + 22)}px`;
    }
  });
}

/** A aba da banca do baú, com os itens do festival. */
export function abrirBanca80(moedas = 9): void {
  ligarUi80();
  const ui = almaUi();
  if (!ui) return;
  const painel = document.createElement('div');
  painel.className = 'alma-painel';
  painel.setAttribute('data-alma-painel', 'banca');
  const cab = document.createElement('div');
  cab.className = 'alma-cabeca';
  for (const [id, d] of [
    ['album', 'album'],
    ['nivel', 'nivel'],
    ['habilidades', 'medalha'],
    ['banca', 'a80Letreiro'],
  ] as const) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'alma-aba';
    b.setAttribute('aria-selected', String(id === 'banca'));
    b.appendChild(svgEl(d));
    cab.appendChild(b);
  }
  const esp = document.createElement('span');
  esp.className = 'espaco';
  cab.append(
    esp,
    pilhaDeMoedas(moedas, 'alma-saldo'),
    botaoFechar(() => ui.hud.fechar()),
  );
  const corpo = document.createElement('div');
  corpo.className = 'alma-corpo';
  const caixa = document.createElement('div');
  caixa.className = 'alma-banca';
  // o toldo do festival: roxo e branco (duas cores, como os outros mundos)
  caixa.style.setProperty('--toldo', '#7a3cd8');
  const toldo = document.createElement('div');
  toldo.className = 'toldo';
  const grade = document.createElement('div');
  grade.className = 'grade';
  for (const it of BANCA_80) {
    const b = document.createElement('button');
    b.type = 'button';
    const pode = moedas >= it.preco;
    b.className = `alma-item${pode ? ' pode' : ''}`;
    b.setAttribute('aria-label', `${it.nome}: ${it.preco} moedinhas`);
    b.appendChild(figura(it.desenho));
    const q = document.createElement('span');
    q.className = 'qtd';
    q.textContent = `×${it.qtd}`;
    b.appendChild(q);
    const pe = document.createElement('span');
    pe.className = 'pe';
    const preco = document.createElement('span');
    preco.className = 'preco';
    preco.appendChild(svgEl('moeda', 'moeda'));
    preco.append(String(it.preco));
    pe.appendChild(preco);
    b.appendChild(pe);
    grade.appendChild(b);
  }
  caixa.append(toldo, grade);
  corpo.appendChild(caixa);
  painel.append(cab, corpo);
  ui.hud.abrirFundo(painel);
}

/** A festa do fim do show (a da 023: o resultado no meio e as 6 moedinhas). */
export function festa80(): void {
  ligarUi80();
  const ui = almaUi();
  if (!ui) return;
  const m = MISSOES_80[2];
  void celebrar({
    tipo: 'missao',
    missao: m.id,
    premio: figura('a80Show'),
    moedas: m.moedas,
    origem: { x: innerWidth / 2, y: innerHeight * 0.4 },
    destino: () => ui.hud.carteira.getBoundingClientRect(),
    voar: ui.hud.voar,
    svg: svgEl,
    depois: async () => undefined,
  });
}

/** A folha de leitura dos desenhos: cada um a 128, 64 e 28 px (o tamanho da bolinha). */
export function folhaDeDesenhos(): HTMLElement {
  ligarUi80();
  const el = document.createElement('div');
  el.style.cssText =
    'position:fixed;inset:0;z-index:999;background:#fdf6e6;display:grid;grid-template-columns:repeat(6,1fr);gap:10px;padding:16px;overflow:auto;font:600 12px system-ui;color:#5a3a22';
  for (const nome of Object.keys(ARTE_ANOS80)) {
    const c = document.createElement('div');
    c.style.cssText =
      'display:grid;justify-items:center;gap:4px;background:#fff;border-radius:14px;padding:8px';
    for (const t of [96, 48, 28]) {
      const f = figura(nome);
      f.style.width = f.style.height = `${t}px`;
      c.appendChild(f);
    }
    const n = document.createElement('span');
    n.textContent = nome.replace('a80', '');
    c.appendChild(n);
    el.appendChild(c);
  }
  document.body.appendChild(el);
  return el;
}
