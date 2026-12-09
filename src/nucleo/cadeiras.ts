/**
 * As cadeiras dos brinquedos no núcleo (spec 027, parte 3: "sentar no brinquedo generalizado").
 * Puro (sem tela): o núcleo é dono de quem senta em qual cadeira, em qualquer mundo. Serve ao
 * parque da Vila Neon (`src/nucleo/parque.ts`) e aos passeios da Noite das Fantasias
 * (`src/nucleo/passeiosBaile.ts`); a conta de onde está cada cadeira é do brinquedo
 * (`src/jogo/cadeiras.ts`).
 *
 * - **Sentar:** a criança alcança o brinquedo (a mesma conta da tela), está no chão dele, e pega
 *   a cadeira livre que o brinquedo escolhe. Cada cadeira tem um dono só em cada vez (no trem, a
 *   mesma cadeira serve a uma criança por volta).
 * - **Descer:** o núcleo diz onde ela pisa (`saida`), solta a posição seguinte (`soltar`: ela vai
 *   longe de uma vez) e conta a todos.
 * - **Largar:** quem sai do mundo ou desmaia solta a cadeira. Quem vai para longe por outro
 *   caminho (pulou para um amigo, voltou para casa), passada a folga de sentar, também: na Vila
 *   ela só solta (`longe: 'largar'`); nos passeios ela desce, para ninguém ficar preso dentro de
 *   uma cerca (`longe: 'descer'`).
 */
import { alcanca, type BrinquedoDeCadeiras, type Lugar, type P3 } from '../jogo/cadeiras';

/** Longe da cadeira por mais que isto (blocos), depois da folga, a criança soltou a cadeira. */
export const LONGE_DA_CADEIRA = 6;
export const FOLGA_AO_SENTAR = 2;
/** Mais longe que isto (blocos, na altura) do chão do brinquedo, não senta. */
export const ALTURA_SENTAR = 4;

/** Quem está sentado: o brinquedo (o número), a cadeira, desde quando e a vez (s do núcleo). */
export interface Assento {
  b: number;
  i: number;
  desde: number;
  /** O passeio em que a cadeira está (no trem, a hora da partida; nos outros, 0). */
  vez: number;
  /** Na roda-gigante: o ângulo da cadeirinha em que o passeio acaba. */
  fim?: number;
}

export interface JogadorCadeira {
  id: string;
  x: number;
  y: number;
  z: number;
  morto: boolean;
  /** Quando a posição chegou (s do núcleo). Os passeios (`CtxCadeiras.atraso`) contam com ela. */
  em?: number;
}

/** De quanto em quanto (s) se confere o caminho da cadeira para trás (`CtxCadeiras.atraso`). */
const PASSO_DO_CAMINHO = 0.25;

export interface CtxCadeiras {
  /** O brinquedo `b` agora (com o estado de agora: o empurrão da roda, os carrinhos). */
  brinquedo(b: number): BrinquedoDeCadeiras | undefined;
  /** O chão do brinquedo `b` (os pés de quem pede para sentar). */
  chao(b: number): number;
  agora(): number;
  jogador(id: string): JogadorCadeira | undefined;
  /** Quem vai para longe da cadeira (passada a folga) só solta, ou desce no lugar de descer. */
  longe: 'largar' | 'descer';
  /**
   * Os passeios (o lugar é do núcleo): a falta de posição não tira ninguém. Só conta a posição
   * recebida (`JogadorCadeira.em`) depois de chegar à cadeira e da folga, e ela vale se passou
   * perto do caminho da cadeira em algum instante dos `atraso` s antes de chegar (a tela manda o
   * lugar de quando saiu; um soluço de rede entrega as de antes de uma vez). Sem isto (o parque da
   * Vila), a posição de agora contra o lugar de agora.
   */
  atraso?: number;
  /** A vez de quem senta agora no brinquedo `b` (sem isto, 0). */
  vez?(b: number, t: number): number;
  /** O fim do passeio de quem senta agora (a roda-gigante: o ângulo). */
  fim?(b: number, i: number, t: number): number | undefined;
  /**
   * Quem está sentado já está na cadeira? (No trem, quem espera a volta dele fica na estação: a
   * conferência de longe é de quem cuida da fila.) Sem isto, todos.
   */
  naCadeira?(s: Assento, t: number): boolean;
  /** Quando ela chegou à cadeira (a folga de sentar conta daí; sem isto, `desde`). */
  chegou?(s: Assento): number;
  /** Sentou (já na lista): o "puf" para todos, o que é do brinquedo. */
  sentou(id: string, s: Assento): void;
  /** Saiu da lista (desceu ou largou). */
  largou?(id: string, s: Assento): void;
  /** Desceu: onde pisa (já fora da lista, com a posição seguinte solta) e se foi o fim do passeio. */
  desceu(id: string, s: Assento, onde: P3, fim: boolean): void;
  /**
   * Desceu: a posição seguinte vale mesmo longe da de antes. `onde` é onde ela pisa (o parque da
   * Vila solta qualquer lugar perto; os passeios da festa, só a saída).
   */
  soltar(id: string, onde: P3): void;
  sujar(): void;
}

export function criarCadeiras(ctx: CtxCadeiras) {
  const sentados = new Map<string, Assento>();

  const ocupada = (b: number, vez: number) => (i: number) => {
    for (const s of sentados.values()) if (s.b === b && s.i === i && s.vez === vez) return true;
    return false;
  };

  /** Onde está a cadeira de quem está sentado agora. */
  function lugar(s: Assento, t: number): Lugar | null {
    return ctx.brinquedo(s.b)?.lugar(s.i, t, s.vez) ?? null;
  }

  /** Quando ela chegou à cadeira (a folga de sentar conta daí). */
  const chegou = (s: Assento) => ctx.chegou?.(s) ?? s.desde;

  /**
   * Os passeios (`atraso`): a posição (x, y, z) que chegou em `em` passou perto do caminho da
   * cadeira (o lugar de `em` e, para trás, até `atraso` s antes, nunca antes de ela chegar)?
   */
  function pertoDoCaminho(s: Assento, x: number, y: number, z: number, em: number): boolean {
    const desde = chegou(s);
    const perto = (t: number) => {
      const l = lugar(s, t);
      return !!l && Math.hypot(x - l.x, y - l.y, z - l.z) <= LONGE_DA_CADEIRA;
    };
    if (perto(em)) return true;
    const ate = Math.max(desde, em - (ctx.atraso ?? 0));
    for (let t = em - PASSO_DO_CAMINHO; t > ate; t -= PASSO_DO_CAMINHO) if (perto(t)) return true;
    return perto(ate);
  }

  /** Foi para longe da cadeira por outro caminho (pulou para um amigo, voltou para casa)? */
  function foiParaLonge(j: JogadorCadeira, s: Assento, t: number): boolean {
    if (ctx.atraso === undefined) {
      const l = ctx.naCadeira && !ctx.naCadeira(s, t) ? null : lugar(s, t);
      return !!l && t - chegou(s) > FOLGA_AO_SENTAR && Math.hypot(j.x - l.x, j.y - l.y, j.z - l.z) > LONGE_DA_CADEIRA;
    }
    // os passeios: só a posição recebida depois da folga conta (calada, ela segue no lugar)
    const em = j.em ?? t;
    if (ctx.naCadeira && !ctx.naCadeira(s, em)) return false;
    if (!(em - chegou(s) > FOLGA_AO_SENTAR)) return false;
    return !pertoDoCaminho(s, j.x, j.y, j.z, em);
  }

  /** Senta a criança no brinquedo `b`, se ela alcança e há cadeira livre. Devolve o assento. */
  function sentar(j: JogadorCadeira, b: number): Assento | null {
    const br = ctx.brinquedo(b);
    if (!br || sentados.has(j.id)) return null;
    if (!alcanca(br, j.x, j.z) || Math.abs(j.y - ctx.chao(b)) > ALTURA_SENTAR) return null;
    const t = ctx.agora();
    const vez = ctx.vez?.(b, t) ?? 0;
    const i = br.escolher(j.x, j.z, t, ocupada(b, vez), vez);
    if (i < 0) return null;
    const s: Assento = { b, i, desde: t, vez };
    const fim = ctx.fim?.(b, i, t);
    if (fim !== undefined) s.fim = fim;
    sentados.set(j.id, s);
    ctx.sentou(j.id, s);
    ctx.sujar();
    return s;
  }

  function largar(id: string): void {
    const s = sentados.get(id);
    sentados.delete(id);
    if (s) ctx.largou?.(id, s);
    ctx.sujar();
  }

  function descer(id: string, fim = false): void {
    const s = sentados.get(id);
    if (!s) return;
    const br = ctx.brinquedo(s.b);
    const onde: P3 = br ? br.saida(s.i, ctx.agora(), ctx.chao(s.b), s.vez) : [0, ctx.chao(s.b), 0];
    largar(id);
    ctx.soltar(id, onde);
    ctx.desceu(id, s, onde, fim);
  }

  return {
    sentar,
    largar,
    descer,
    lugar,
    ocupada,
    /**
     * Os passeios: a posição que chega agora é a do lugar dela (sentada na cadeira, perto do
     * caminho)? A tela pode mandá-la longe da última (a aba voltou do segundo plano), e vale.
     */
    noLugar(id: string, x: number, y: number, z: number): boolean {
      const s = sentados.get(id);
      if (!s || ctx.atraso === undefined) return false;
      const t = ctx.agora();
      if (ctx.naCadeira && !ctx.naCadeira(s, t)) return false;
      return pertoDoCaminho(s, x, y, z, t);
    },
    /** O assento da criança (ou undefined: em pé). */
    de: (id: string): Assento | undefined => sentados.get(id),
    lista: () => sentados.entries(),
    get tamanho() {
      return sentados.size;
    },
    /**
     * A conferência de sempre (umas 4 vezes por segundo basta): quem sumiu ou desmaiou solta;
     * quem foi para longe da cadeira, passada a folga, solta ou desce. Depois, `cuidar` com quem
     * continua sentado (o fim do passeio de cada brinquedo).
     */
    passo(cuidar?: (id: string, s: Assento, t: number) => void): void {
      if (!sentados.size) return;
      const t = ctx.agora();
      for (const [id, s] of [...sentados]) {
        const j = ctx.jogador(id);
        // saiu do mundo ou desmaiou: a cadeira fica livre (ele não está mais lá para descer)
        if (!j || j.morto) {
          largar(id);
          continue;
        }
        // foi para longe por outro caminho (pulou para um amigo, voltou para casa)
        if (foiParaLonge(j, s, t)) {
          if (ctx.longe === 'descer') descer(id);
          else largar(id);
          continue;
        }
        cuidar?.(id, s, t);
      }
    },
  };
}

export type Cadeiras = ReturnType<typeof criarCadeiras>;
