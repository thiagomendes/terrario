/**
 * Os passeios da Noite das Fantasias no núcleo (spec 027, parte 3): o núcleo é dono dos lugares,
 * igual no aparelho e na nuvem. Puro (sem tela): `criarBaile` passa o que este módulo precisa.
 *
 * - **Os brinquedos de sentar** usam as cadeiras de `src/nucleo/cadeiras.ts`, as mesmas do parque
 *   da Vila Neon: o Trem das Risadas (o brinquedo 0), o carrossel de morcegos (1) e o balanço de
 *   teia (2), da T35. O carrossel e o balanço não param nem acabam: a vez é 0, sem fila, e a
 *   criança desce quando escolhe (`sair`), na saída do brinquedo; quem vai para longe também.
 * - **O trem** (dono, 7 dez, D4): espera na estação e sai `ESPERA_TREM` depois da primeira criança
 *   sentar; quem senta antes vai junto. Quem chega com ele fora fica na fila da estação e embarca
 *   na volta dele (sair de perto da estação tira da fila). O núcleo guarda só a hora da partida
 *   (`atual`, e a `proxima` marcada por quem espera) e o lugar de cada criança; onde o trem está
 *   é conta do relógio (`src/jogo/tremBaile.ts`). No fim da volta, todos descem na estação.
 * - **Ninguém fica preso dentro da cerca:** quem perde o lugar (vai para longe, sai pelo menu)
 *   desce na estação, com a posição seguinte solta; quem sai do mundo no meio volta à estação
 *   (`volta`). A queda logo depois de descer não machuca.
 * - **Um lugar por vez** (conferido aqui e no núcleo): sentar num brinquedo levanta do móvel (039)
 *   e desce do brinquedo de andar (`sentou` do contexto); sentar no móvel solta o brinquedo
 *   (`largar`). Quem está no passeio da torre não senta.
 * - **Nada é salvo:** ao abrir o mundo o trem está na estação e todo mundo em pé.
 */
import type { PlanoBaile } from '../world/noiteFantasias';
import {
  ALCANCE_ESTACAO,
  VOLTA_TREM,
  distanciaDaEstacao,
  embarqueNaVolta,
  vezDoEmbarque,
} from '../jogo/tremBaile';
import { FOLGA_TUNEL, lugarNaJanela } from '../jogo/arcosBaile';
import { TREM, brinquedoDoBaile, chaoDoPasseio, type PasseiosVista } from '../jogo/passeiosBaile';
import { criarCadeiras, type Assento, type JogadorCadeira } from './cadeiras';
import type { P3 } from '../jogo/cadeiras';

/** Depois de descer de um passeio, a queda não machuca por tanto tempo (s). */
export const FOLGA_QUEDA_PASSEIO = 2;
/** Na fila da estação, quem se afasta mais que isto (blocos, além do alcance) sai da fila. */
export const SAI_DA_FILA = 2;
/**
 * A posição que chega de quem está no passeio vale se passou perto do lugar dela nestes últimos
 * segundos (as de um soluço de rede chegam atrasadas, de uma vez). Ver `CtxCadeiras.atraso`.
 */
export const ATRASO_NO_PASSEIO = 10;
/**
 * Revisão de 7 dez: quem desce de um passeio da festa pode chegar à saída de uma vez por tanto
 * tempo (s), contado da descida (a aba em segundo plano no fim da volta do trem volta depois). Só
 * a saída vale, e só até ela chegar lá: a folga de 80 blocos do salto não abre.
 */
export const ESPERA_SAIDA_PASSEIO = 60;

export type EventoPasseio =
  /** Alguém sentou (o "puf" para todos); `vez`: no trem, a partida da volta dele. */
  | { e: 'baileSentou'; quem: string; b: number; i: number; vez: number }
  /** Alguém desceu: onde pisa (o próprio vai para lá) e se foi o fim do passeio. */
  | { e: 'baileDesceu'; quem: string; b: number; i: number; x: number; y: number; z: number; fim?: true };

export type ComandoPasseio = { a: 'sentar'; b: number } | { a: 'sair' };

export interface CtxPasseios {
  plano: PlanoBaile;
  agora(): number;
  jogador(id: string): JogadorCadeira | undefined;
  /** Desceu do passeio: a saída (`onde`) vale mesmo longe da posição de antes. */
  soltar(id: string, onde: P3): void;
  /** Sentou num passeio: levanta do móvel e desce do brinquedo de andar (um lugar por vez). */
  sentou?(id: string): void;
  /** Pode sentar agora? (No passeio da torre, não.) */
  pode?(id: string): boolean;
  espalhar(e: EventoPasseio): void;
  sujar(): void;
}

const r2 = (v: number) => Math.round(v * 100) / 100;
const ms = (v: number) => Math.round(v * 1000) / 1000;

export function criarPasseiosBaile(ctx: CtxPasseios) {
  const plano = ctx.plano.passeios.trem;
  const brinquedo = (b: number) => brinquedoDoBaile(ctx.plano, b);
  const chao = (b: number) => chaoDoPasseio(ctx.plano, b);
  /** A partida da volta de agora (-Infinity: o trem nunca saiu) e a marcada por quem espera. */
  let atual = -Infinity;
  let proxima: number | null = null;
  /** Quando cada criança desceu (a queda logo depois não machuca). */
  const desceu = new Map<string, number>();
  /** Na fila da estação, esperando o trem voltar (só no trem: os outros brinquedos não param). */
  const naFila = (s: Assento, t: number) => s.b === TREM && t < embarqueNaVolta(s.vez, s.desde);

  const cadeiras = criarCadeiras({
    brinquedo,
    chao,
    agora: ctx.agora,
    jogador: ctx.jogador,
    // (ninguém fica preso dentro da cerca do laço, nem no carrossel ou no balanço: quem vai para
    // longe desce na saída do brinquedo)
    longe: 'descer',
    // (o lugar é do núcleo: calada, ela segue no passeio; só a posição recebida longe tira)
    atraso: ATRASO_NO_PASSEIO,
    // (no trem, a partida da volta; o carrossel e o balanço não param: 0)
    vez: (b, t) => (b === TREM ? vezDoEmbarque(atual, proxima, t) : 0),
    // (quem espera a volta do trem está na estação, não no lugar: a fila é conferida no passo)
    naCadeira: (s, t) => !naFila(s, t),
    // (quem esperou na fila entra quando o trem volta: a folga de sentar conta daí)
    chegou: (s) => (s.b === TREM ? embarqueNaVolta(s.vez, s.desde) : s.desde),
    sentou(id, s) {
      const t = ctx.agora();
      if (s.b === TREM && s.vez !== atual && s.vez !== proxima) {
        // a volta de quem sentou: a que vem depois da de agora (o trem está fora) ou uma nova
        if (t < atual + VOLTA_TREM) proxima = s.vez;
        else atual = s.vez;
      }
      ctx.sentou?.(id);
      ctx.espalhar({ e: 'baileSentou', quem: id, b: s.b, i: s.i, vez: s.vez });
    },
    desceu(id, s, [x, y, z], fim) {
      desceu.set(id, ctx.agora());
      if (desceu.size > 256) desceu.delete(desceu.keys().next().value as string);
      ctx.espalhar({
        e: 'baileDesceu',
        quem: id,
        b: s.b,
        i: s.i,
        x: r2(x),
        y,
        z: r2(z),
        ...(fim ? { fim: true as const } : {}),
      });
    },
    soltar: ctx.soltar,
    sujar: ctx.sujar,
  });

  /** Há alguém sentado (ou na fila) para a volta `vez`? */
  const temGente = (vez: number) => {
    for (const [, s] of cadeiras.lista()) if (s.b === TREM && s.vez === vez) return true;
    return false;
  };

  /** A volta que chegou ao fim passa a vez à marcada; volta sem ninguém não sai. */
  function cuidarDoHorario(t: number): void {
    if (proxima !== null && t >= atual + VOLTA_TREM) {
      atual = proxima;
      proxima = null;
      ctx.sujar();
    }
    // todos desistiram antes da partida (ou da volta marcada): o trem fica na estação
    if (t < atual && !temGente(atual)) {
      atual = -Infinity;
      ctx.sujar();
    }
    if (proxima !== null && !temGente(proxima)) {
      proxima = null;
      ctx.sujar();
    }
  }

  return {
    comando(id: string, c: ComandoPasseio): void {
      const j = ctx.jogador(id);
      if (!j || j.morto) return;
      if (c.a === 'sentar') {
        if (ctx.pode && !ctx.pode(id)) return;
        cadeiras.sentar(j, c.b);
      } else if (c.a === 'sair') {
        const s = cadeiras.de(id);
        if (!s) return;
        // (na fila, ainda na estação: só sai da fila)
        if (naFila(s, ctx.agora())) cadeiras.largar(id);
        else cadeiras.descer(id);
      }
    },
    /** A cada passo do núcleo. */
    passo(): void {
      if (!cadeiras.tamanho && proxima === null && !(ctx.agora() < atual)) return;
      const t = ctx.agora();
      cuidarDoHorario(t);
      cadeiras.passo((id, s, tt) => {
        // (o carrossel e o balanço não acabam sozinhos: ela desce quando escolhe)
        if (s.b !== TREM) return;
        const j = ctx.jogador(id)!;
        if (naFila(s, tt)) {
          // na fila da estação: quem se afasta dela sai da fila (ainda do lado de fora)
          if (distanciaDaEstacao(plano, j.x, j.z) > ALCANCE_ESTACAO + SAI_DA_FILA) cadeiras.largar(id);
          return;
        }
        // a volta inteira: o trem parou na estação e todos descem
        if (tt >= s.vez + VOLTA_TREM) cadeiras.descer(id, true);
      });
      cuidarDoHorario(t);
    },
    vista(): PasseiosVista | null {
      if (!cadeiras.tamanho && !Number.isFinite(atual)) return null;
      const s: PasseiosVista['s'] = {};
      for (const [id, q] of cadeiras.lista()) s[id] = [q.b, q.i, ms(q.desde), q.vez];
      return { ...(Number.isFinite(atual) ? { tr: atual } : {}), s };
    },
    /** Sentou no móvel (ou foi para outro lugar de uma vez): solta o passeio, sem descer. */
    largar(id: string): void {
      if (cadeiras.de(id)) cadeiras.largar(id);
    },
    /**
     * A posição que chega agora é a do lugar dela no passeio? (Vale mesmo longe da última: a aba
     * voltou do segundo plano, a rede soluçou.)
     */
    noLugar: (id: string, x: number, y: number, z: number): boolean => cadeiras.noLugar(id, x, y, z),
    /** Sentado (ou na fila) em algum passeio? */
    sentado: (id: string): boolean => !!cadeiras.de(id),
    /**
     * T36 (a n10): a volta do trem (a hora da partida) em que ela vai sentada, se o lugar dela está
     * na janela do túnel agora pelo relógio do núcleo (com a folga do pedido que viaja:
     * `FOLGA_TUNEL`), com o trem andando; senão (em pé, na fila, em outro passeio, fora da
     * janela), null. A posição que o aparelho manda não conta.
     */
    noTunel(id: string): number | null {
      const s = cadeiras.de(id);
      if (!s || s.b !== TREM) return null;
      const t = ctx.agora();
      if (naFila(s, t)) return null;
      for (const tt of [t, t - FOLGA_TUNEL.atraso, t - FOLGA_TUNEL.atraso / 2, t + FOLGA_TUNEL.adianto])
        if (lugarNaJanela(plano, s.i, s.vez, tt)) return s.vez;
      return null;
    },
    /** No passeio, ou acabou de descer: a queda não machuca. */
    levado(id: string): boolean {
      if (cadeiras.de(id)) return true;
      const d = desceu.get(id);
      return d !== undefined && ctx.agora() - d < FOLGA_QUEDA_PASSEIO;
    },
    /** Onde fica quem sai do mundo no meio do passeio (a saída do brinquedo dele), ou null. */
    volta(id: string): [number, number, number] | null {
      const s = cadeiras.de(id);
      return (s && brinquedo(s.b)?.saida(s.i, ctx.agora(), chao(s.b), s.vez)) ?? null;
    },
    /** Quem sai do mundo deixa o lugar. */
    saiu(id: string): void {
      if (cadeiras.de(id)) cadeiras.largar(id);
      desceu.delete(id);
    },
    /** Testes: o horário do trem e os lugares. */
    horario: () => ({ atual, proxima }),
    lugares: (): Map<string, Assento> => new Map(cadeiras.lista()),
  };
}

export type PasseiosBaileNucleo = ReturnType<typeof criarPasseiosBaile>;
