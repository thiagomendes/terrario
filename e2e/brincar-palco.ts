import { expect, type Browser, type Page } from '@playwright/test';
import WsNode from 'ws';
import { nomeDoMundo, type Brasao } from '../src/rede/brasao';
import { VERSAO_REDE } from '../src/rede/protocolo';

/**
 * Spec 041: o caminho de quem entra no mundo de outra pessoa, para os e2e de amigos. Entrar é só
 * pelo "Brincar junto" (achar o mundo na lista, bater na porta e o dono tocar no verde): nenhum
 * teste entra mais pelo código de outra pessoa.
 */

/**
 * O relógio das medidas: o monótono do Node (o relógio do sistema pode pular no WSL e já deu
 * uma medida negativa).
 */
export const agoraMs = (): number => performance.now();

export interface OpcoesJogador {
  /** O tamanho da tela (padrão: o computador). */
  viewport?: { width: number; height: number };
  toque?: boolean;
  /**
   * O endereço que o servidor vê (`x-forwarded-for`, que vai também no aperto de mão do
   * WebSocket): os limites e o bloqueio do ✗ são por endereço, e todo teste sai do mesmo
   * 127.0.0.1. Sem ele, cada jogador ganha um próprio.
   */
  ip?: string;
}

/** Um navegador com a identidade de teste (o apelido já guardado no aparelho). */
export async function jogadorBJ(
  browser: Browser,
  id: string,
  apelido: string,
  op: OpcoesJogador = {},
): Promise<Page> {
  const ip = op.ip ?? `10.41.${1 + Math.floor(Math.random() * 250)}.${1 + Math.floor(Math.random() * 250)}`;
  const ctx = await browser.newContext({
    viewport: op.viewport ?? { width: 1280, height: 720 },
    ...(op.toque ? { hasTouch: true, isMobile: true } : {}),
    extraHTTPHeaders: { 'x-forwarded-for': ip },
  });
  await ctx.addInitScript(
    ([i, a]) => {
      if (localStorage.getItem('terrario:identidade')) return;
      localStorage.setItem(
        'terrario:identidade',
        JSON.stringify({ id: i, chave: `chave-de-teste-${i}-0123456789abcdef`, apelido: a }),
      );
    },
    [id, apelido],
  );
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log(`[${id}] erro: ${String(e)}`));
  return p;
}

/**
 * Uma criança de mentira, sem navegador (para encher um mundo até 8 no teste do lotado): olha
 * a lista pelo brasão, bate na porta e, com o verde do dono (`aceitar`, na página dele), entra
 * pela porta e fica no mundo até `sair()`. Cada uma com um endereço próprio (os limites são por
 * endereço).
 */
export async function criancaDeMentira(
  id: string,
  brasao: Brasao,
  aceitar: () => Promise<void>,
): Promise<{ sair(): void }> {
  const ws = new WsNode('ws://127.0.0.1:8080/jogo', {
    headers: { origin: 'http://127.0.0.1:4173', 'x-forwarded-for': `10.41.${id.length}.${Math.floor(Math.random() * 250) + 1}` },
  });
  const chegou: Record<string, unknown>[] = [];
  ws.on('message', (d) => chegou.push(JSON.parse(String(d)) as Record<string, unknown>));
  await new Promise<void>((res, rej) => {
    ws.once('open', () => res());
    ws.once('error', rej);
  });
  const esperar = async (f: (m: Record<string, unknown>) => boolean, ms = 20_000) => {
    const t0 = agoraMs();
    for (;;) {
      const m = chegou.find(f);
      if (m) return m;
      if (agoraMs() - t0 > ms) throw new Error(`a criança ${id} não recebeu o esperado`);
      await new Promise((r) => setTimeout(r, 50));
    }
  };
  const jogador = { id, chave: `chave-de-teste-${id}-0123456789abcdef`, apelido: 'Amigo', aparencia: {} };
  ws.send(JSON.stringify({ t: 'olhar', versao: VERSAO_REDE, jogador, filtro: { bicho: brasao.bicho, cor: brasao.cor }, pagina: 0 }));
  const lista = (await esperar((m) => m.t === 'lista')) as { mundos: Array<Record<string, string>> };
  const item = lista.mundos.find((m) => m.enfeite === brasao.enfeite);
  if (!item) throw new Error(`a criança ${id} não achou o mundo na lista`);
  ws.send(JSON.stringify({ t: 'bater', porta: item.porta }));
  await esperar((m) => m.t === 'porta' && m.estado === 'esperando');
  await aceitar();
  await esperar((m) => m.t === 'porta' && m.estado === 'aceito');
  ws.send(JSON.stringify({ t: 'entrar', versao: VERSAO_REDE, jogador, porta: item.porta }));
  await esperar((m) => m.t === 'bemvindo', 30_000);
  return { sair: () => ws.close() };
}

/**
 * A rede que o teste corta e devolve (como na `entrada-nuvem`): o WebSocket aberto cai, e os
 * novos não chegam até `voltar()`. Vai num `addInitScript` antes de abrir a página.
 */
export function redeCortavel() {
  const Original = window.WebSocket;
  let semRede = false;
  const abertas: WebSocket[] = [];
  class ComRede extends Original {
    constructor(url: string | URL, protocolos?: string | string[]) {
      super(semRede ? 'ws://127.0.0.1:9/' : url, protocolos);
      abertas.push(this);
    }
  }
  window.WebSocket = ComRede;
  (window as unknown as { __e2eRede: { cortar(): void; voltar(): void } }).__e2eRede = {
    cortar() {
      semRede = true;
      for (const s of abertas.splice(0)) if (s.readyState <= Original.OPEN) s.close();
    },
    voltar() {
      semRede = false;
    },
  };
}

export const prontoBJ =(p: Page, timeout = 180_000) =>
  p.waitForFunction(() => window.__brumaluz?.ready === true, null, { timeout });

/** O brasão do mundo da nuvem aberto nesta página (o do dono), quando a bandeirinha chegar. */
export async function brasaoDoMundo(p: Page): Promise<Brasao> {
  await p.waitForFunction(() => !!window.__brincarJunto?.brasao(), null, { timeout: 60_000 });
  return (await p.evaluate(() => window.__brincarJunto!.brasao()))!;
}

/**
 * O dono abre um mundo do aparelho e leva para a nuvem pelo botão de porta (um toque). Devolve
 * quando o mundo da nuvem está pronto. `tema`: cria antes um mundo novo daquele tema.
 */
export async function abrirMundoNaNuvem(dono: Page, tema?: string): Promise<void> {
  await dono.goto('/');
  await prontoBJ(dono);
  if (tema) {
    await dono.locator('[data-abrir-mundos]').click();
    await dono.locator(`.form-novo [data-tema="${tema}"], .cartao-tema[data-tema="${tema}"]`).first().click();
    await dono.locator('[data-criar-mundo]').click();
    await dono.waitForURL(/mundo=/);
    await prontoBJ(dono);
  }
  // (o botão de porta é do celular: no computador, o "Jogar" prende o mouse na mira, e o
  // caminho é a pausa, "Convidar amigos" e "Abrir para amigos")
  const toque = await dono.evaluate(() => matchMedia('(pointer: coarse)').matches);
  if (!toque) throw new Error('abrirMundoNaNuvem: o dono precisa de uma tela de toque');
  await dono.locator('[data-jogar-titulo]').tap({ timeout: 30_000 });
  await dono.locator('[data-botao-porta]').tap({ timeout: 30_000 });
  await dono.waitForURL(/sala=/, { timeout: 60_000 });
  await prontoBJ(dono);
}

/** A visita abre a lista do "Brincar junto" na tela de título (já pronta). */
export async function abrirLista(visita: Page): Promise<void> {
  await visita.locator('[data-brincar-junto]').click();
  await expect(visita.locator('[data-brincar-junto-tela][data-bj-pronta]')).toBeVisible({
    timeout: 30_000,
  });
}

/** Acha o cartão do mundo na lista pela lupa (o bicho e a cor) e o nome com o enfeite. */
export async function acharCartao(visita: Page, b: Brasao) {
  await visita.locator('[data-bj-lupa]').click();
  await visita.locator(`[data-bj-bicho="${b.bicho}"]`).click();
  await visita.locator(`[data-bj-cor="${b.cor}"]`).click();
  const cartao = visita.locator(`[data-bj-grade] .cartao-mundo[aria-label="${nomeDoMundo(b)}"]`);
  await expect(cartao).toBeVisible({ timeout: 20_000 });
  return cartao;
}

/**
 * Convidar e entrar: a visita (no título) abre a lista, acha o mundo do dono pelo brasão, bate
 * na porta; o dono toca no verde; a visita entra pela porta e fica pronta. Devolve as medidas.
 */
export async function convidarEEntrar(
  dono: Page,
  visita: Page,
): Promise<{ ateCartao: number; ateAceito: number; ateJogando: number; ateEndereco: number }> {
  const b = await brasaoDoMundo(dono);
  if (!(await visita.locator('[data-brincar-junto-tela]:not([hidden])').count())) {
    if (!/[?&](brincar=1)/.test(visita.url())) {
      await visita.goto('/');
      await prontoBJ(visita);
    }
    await abrirLista(visita);
  }
  const cartao = await acharCartao(visita, b);
  // (as medidas esperam a cada quadro, sem o intervalo crescente do `expect`)
  const t0 = agoraMs();
  await cartao.click();
  await dono.waitForFunction(
    () => !document.querySelector<HTMLElement>('[data-bj-cartao-dono]')?.hidden,
    null,
    { timeout: 15_000, polling: 'raf' },
  );
  const ateCartao = agoraMs() - t0;
  // (o verde tocado na própria página: a medida é do jogo, sem a espera de ação do Playwright)
  await expect(dono.locator('[data-bj-sim]')).toBeVisible();
  const t1 = agoraMs();
  await dono.locator('[data-bj-sim]').evaluate((b) => (b as HTMLElement).click());
  await visita.waitForFunction(
    () => document.querySelector('[data-brincar-junto-tela]')?.getAttribute('data-bj-estado') === 'aceito',
    null,
    { timeout: 15_000, polling: 'raf' },
  );
  const ateAceito = agoraMs() - t1;
  const quantos = () => dono.evaluate(() => (window.__brumaluz!.outrosJogadores?.() ?? []).length);
  const antes = await quantos();
  const t2 = agoraMs();
  // (a saída da página: o endereço novo assumido, sem esperar a página nova carregar)
  await visita.waitForURL(/porta=/, { timeout: 30_000, waitUntil: 'commit' });
  const ateEndereco = agoraMs() - t2;
  await prontoBJ(visita);
  const atePronta = agoraMs() - t2;
  // jogando: a visita pronta e o dono vendo a amiga chegar
  await expect.poll(quantos, { timeout: 30_000, intervals: [100] }).toBeGreaterThan(antes);
  const ateJogando = agoraMs() - t2;
  console.log(`PORTA do aceito: endereço ${ateEndereco} ms, pronta ${atePronta} ms, o dono vê ${ateJogando} ms`);
  return { ateCartao, ateAceito, ateJogando, ateEndereco };
}
