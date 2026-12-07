/**
 * As missões dos passeios da Noite das Fantasias no núcleo (spec 027, parte 3, T36): a n9 e a n10.
 * Puro (sem tela): `criarBaile` passa o que este módulo precisa, e ele vale igual no aparelho e na
 * nuvem. As contas de onde (os arcos, a janela do túnel) são de `src/jogo/arcosBaile.ts` e de
 * `src/jogo/tremBaile.ts`.
 *
 * - **n9 Volta de vassoura:** a regra das lanternas da n2. Os arcos acesos são do mundo: quem
 *   passa de vassoura por dentro de um arco (a aparência diz a vassoura, como a f4 lê os patins; o
 *   arco é conferido pela posição) acende ele para todos. Com a n9 aberta, o arco conta para ela
 *   uma vez em cada rodada, e o arco já aceso (por um amigo) conta igual e pisca. A rodada recomeça
 *   quando a n9 volta (o bis), e os arcos só se apagam quando alguém escolhe a n9 de novo e mais
 *   ninguém na sala tem a n9 aberta. A vassoura sozinha não dá nada, e ficar parada no vão não
 *   conta de novo (só a entrada no vão conta).
 * - **n10 Tchau, fantasminhas!** (dono, 7 dez, D3 e D4): sentada no trem, na janela do túnel
 *   (pelo relógio, com a folga de `FOLGA_TUNEL`), o tchau (um toque na tela ou o "acenar" da roda)
 *   faz o fantasminha acenar de volta para todos e, com a n10 aberta, conta uma vez por embarque
 *   (cada criança tem as voltas dela, no mesmo trem). Três embarques.
 *
 * Nenhuma moedinha por ação (as moedinhas vêm no fim da missão, pela alma); a chave do evento só
 * vai quando conta (passar e repassar pelos arcos não junta XP).
 */
import type { PlanoBaile } from '../world/noiteFantasias';
import { CHAVE_ARCO_BAILE, CHAVE_TCHAU, M_TCHAU, M_VASSOURA } from '../jogo/arcosBaile';
import { dentroDoArco } from '../jogo/rinque';

/** Quantas crianças cada lista salva guarda (as mais recentes). */
const MAX_SALVOS = 64;

/** Uma criança, como estas missões a veem. */
export interface JogadorVoltas {
  id: string;
  x: number;
  y: number;
  z: number;
  morto: boolean;
  aberta(missao: string): boolean;
}

export type EventoVoltas =
  /** n9: `quem` passou de vassoura no arco `i`: acendeu (`acendeu`) ou piscou; `conta`: contou. */
  | { e: 'baileArco'; i: number; quem: string; acendeu?: true; conta?: true }
  /** n10: `quem` deu tchau no túnel e o fantasminha acenou de volta; `conta`: contou o embarque. */
  | { e: 'baileTchau'; quem: string; conta?: true };

export interface CtxVoltas {
  plano: PlanoBaile;
  /** O que veio salvo com o mundo (`extras.baile`). */
  salvo: unknown;
  agora(): number;
  jogadores(): JogadorVoltas[];
  jogador(id: string): JogadorVoltas | undefined;
  /** A criança está na vassoura (a aparência)? */
  vassoura(id: string): boolean;
  /** Sentada num passeio (o trem, o carrossel, o balanço)? Então não passa por arco. */
  sentado(id: string): boolean;
  /** n10: a volta do trem (a hora da partida) em que ela está na janela do túnel agora, ou null. */
  noTunel(id: string): number | null;
  /** O ganho de uma ação (a chave das missões de ação). */
  evento(id: string, chave: string): void;
  espalhar(e: EventoVoltas): void;
  sujar(): void;
}

/** O que as missões dos passeios mostram à tela desta criança (vai na `BaileVista`). */
export interface VistaVoltas {
  /** n9: os três arcos, acesos ou não (do mundo); ausente: todos apagados. */
  ar?: boolean[];
  /** n9: os arcos que já contaram para esta criança nesta rodada. */
  am?: number[];
  /** n10: a volta do trem (a hora da partida) em que o tchau desta criança já contou. */
  tv?: number;
}

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const idOk = (k: string) => k.length > 0 && k.length <= 64;
/** Põe no mapa limitado (a mais antiga sai). */
function guardar<V>(m: Map<string, V>, k: string, v: V): void {
  m.delete(k);
  m.set(k, v);
  if (m.size > MAX_SALVOS) m.delete(m.keys().next().value as string);
}

export function criarVoltasDoBaile(ctx: CtxVoltas) {
  const arcos = ctx.plano.passeios.arcos;
  const N = arcos.length;
  const s = obj(obj(ctx.salvo).n9);

  // ------------------------------------------------------------------ o estado
  /** n9: os arcos acesos (do mundo, salvos). */
  const acesos: boolean[] = Array.from({ length: N }, (_, i) => (Array.isArray(s.a) ? s.a[i] === true : false));
  /** n9: os arcos que já contaram para cada criança nesta rodada (salvos). */
  const contados = new Map<string, number[]>();
  for (const [k, l] of Object.entries(obj(s.c)).slice(-MAX_SALVOS)) {
    if (!idOk(k) || !Array.isArray(l)) continue;
    const ok = [...new Set(l.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < N))];
    contados.set(k, ok);
  }
  /** n9: quem está dentro de cada arco agora (só a entrada conta; `id:i`). */
  const dentroAgora = new Set<string>();
  /** n10: a volta em que o tchau de cada criança já contou (não vai salvo: o trem também não). */
  const tchauDe = new Map<string, number>();

  // ------------------------------------------------------------------ n9: os arcos
  function passou(j: JogadorVoltas, i: number): void {
    const acendeu = !acesos[i];
    acesos[i] = true;
    const aberta = j.aberta(M_VASSOURA);
    let meus = contados.get(j.id) ?? [];
    // a rodada de antes já acabou (a n9 voltou no bis): conta de novo
    if (aberta && meus.length >= N) meus = [];
    const conta = aberta && !meus.includes(i);
    if (conta) guardar(contados, j.id, [...meus, i]);
    ctx.espalhar({
      e: 'baileArco',
      i,
      quem: j.id,
      ...(acendeu ? { acendeu: true as const } : {}),
      ...(conta ? { conta: true as const } : {}),
    });
    if (conta) ctx.evento(j.id, CHAVE_ARCO_BAILE);
    if (conta || acendeu) ctx.sujar();
  }

  function cuidarDosArcos(): void {
    const ids = new Set<string>();
    for (const j of ctx.jogadores()) {
      ids.add(j.id);
      const pode = !j.morto && ctx.vassoura(j.id) && !ctx.sentado(j.id);
      for (let i = 0; i < N; i++) {
        const k = `${j.id}:${i}`;
        if (!pode || !dentroDoArco(arcos[i], j.x, j.y, j.z)) {
          dentroAgora.delete(k);
          continue;
        }
        if (dentroAgora.has(k)) continue;
        dentroAgora.add(k);
        passou(j, i);
      }
    }
    // (quem saiu da sala sai da conta de dentro)
    if (dentroAgora.size)
      for (const k of [...dentroAgora]) if (!ids.has(k.slice(0, k.lastIndexOf(':')))) dentroAgora.delete(k);
  }

  /** A n9 escolhida de novo: a rodada dela recomeça; sem mais ninguém com a n9, tudo se apaga. */
  function prepararArcos(id: string): void {
    const j = ctx.jogador(id);
    if (!j || !j.aberta(M_VASSOURA)) return;
    const meus = contados.get(id) ?? [];
    // (no meio da rodada, escolher de novo não apaga o que ela já fez)
    if (meus.length > 0 && meus.length < N) return;
    contados.delete(id);
    const outros = ctx.jogadores().some((q) => q.id !== id && q.aberta(M_VASSOURA));
    if (!outros && acesos.some(Boolean)) acesos.fill(false);
    ctx.sujar();
  }

  // ------------------------------------------------------------------ n10: o tchau no túnel
  function tchau(id: string): void {
    const j = ctx.jogador(id);
    if (!j || j.morto) return;
    const vez = ctx.noTunel(id);
    if (vez === null) return;
    const conta = j.aberta(M_TCHAU) && tchauDe.get(id) !== vez;
    if (conta) guardar(tchauDe, id, vez);
    ctx.espalhar({ e: 'baileTchau', quem: id, ...(conta ? { conta: true as const } : {}) });
    if (conta) {
      ctx.evento(id, CHAVE_TCHAU);
      ctx.sujar();
    }
  }

  return {
    /** A cada passo do núcleo. */
    passo(): void {
      cuidarDosArcos();
    },
    /** O tchau (o comando `tchau` ou o "acenar" da roda). */
    tchau,
    /** A missão foi escolhida (ou escolhida de novo) por `id`. */
    preparar(id: string, missao: string | null): void {
      if (missao === M_VASSOURA) prepararArcos(id);
    },
    vistaDe(id: string): VistaVoltas {
      const am = contados.get(id);
      const tv = tchauDe.get(id);
      return {
        ...(acesos.some(Boolean) ? { ar: [...acesos] } : {}),
        ...(am && am.length ? { am: [...am] } : {}),
        ...(tv !== undefined ? { tv } : {}),
      };
    },
    /** Quem saiu do mundo: sai da conta de dentro dos arcos (os arcos e o tchau ficam). */
    saiu(id: string): void {
      for (let i = 0; i < N; i++) dentroAgora.delete(`${id}:${i}`);
    },
    /** O que vai salvo (`extras.baile.n9`); vazio, nada. */
    salvar(): Record<string, unknown> {
      const out: Record<string, unknown> = {};
      if (acesos.some(Boolean)) out.a = [...acesos];
      if (contados.size) out.c = Object.fromEntries(contados);
      return out;
    },
    /** Testes: os arcos acesos e os de cada criança. */
    acesos: (): boolean[] => [...acesos],
    contados: (id: string): number[] => [...(contados.get(id) ?? [])],
  };
}

export type VoltasDoBaile = ReturnType<typeof criarVoltasDoBaile>;
