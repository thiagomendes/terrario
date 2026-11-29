/**
 * As missões n6 a n8 da Noite das Fantasias no núcleo (spec 027, parte 2, T29). Puro (sem tela):
 * `criarBaile` passa o que este módulo precisa, e ele vale igual no aparelho e na nuvem. Cada
 * criança tem o progresso dela (os "lugares" e a conta da alma); o núcleo confere a missão
 * aberta, o passo e o alcance de cada toque. Nenhuma moedinha por ação: elas vêm no fim (alma).
 *
 * - **n6 A poção da Vovó** (de lugares): com a n6 aberta, o toque na parreirinha, no canteiro de
 *   hortelã e na macieira do quintal acende a bolinha daquela fruta (em qualquer ordem; a uva
 *   continua indo para a mão, como sempre). Com as três, o caldeirão da sala aceita (com ou sem
 *   fruta na mochila, como a bancada da n4): as bolhas, e o copo de poção vai para a mão.
 * - **n7 O desfile** (de ação, volta no bis; a conta é `desfile:passo`, três vezes): vestir no
 *   cabide (só pelo cabide: vestir pela aparência não conta); o espelho (quem já está fantasiada
 *   faz os dois passos de uma vez); e a ponta do palco, fantasiada. O palco conta para todos os
 *   fantasiados no palco com a n7 no último passo (quem está num passo antes vê a festa e segue o
 *   dele). "Fantasiada": qualquer fantasia vestida, deste tema ou de outro, também a premium.
 * - **n8 A banda da festa** (de lugares): o toque em cada instrumento (uma cópia na tela de cada
 *   criança, num lugar de dentro) acende a bolinha dele e põe ele na mão (como a f10: o que se
 *   solta não conta para outra criança). Com os três, no palco: o show. Conta para todos no palco
 *   com os três.
 * - **Uma festa por vez no palco** (o desfile ou o show): quem termina durante a outra entra nela
 *   sem recomeçar. Os moradores do desfile são cópias na tela de quem desfila; no show, dançam
 *   os que estão à vista do palco, no lugar deles (desenho; nenhum morador sai do posto).
 */
import type { PlanoBaile } from '../world/noiteFantasias';
import { INSTRUMENTOS_BANDA, POCAO_UVA } from '../jogo/exclusivos';
import {
  ALCANCE_PARTE2 as A,
  CHAVE_DESFILE,
  DURA_FESTA,
  FRUTAS_POCAO,
  MISSOES_BAILE,
  M_BANDA,
  M_DESFILE,
  M_POCAO,
  USOS_BANDA,
  USOS_POCAO,
  naPontaDoPalco,
  noPalco,
  pertoNoChao,
  type FrutaPocao,
  type TipoFesta,
} from '../jogo/baile';
import type { JogadorMissoesBaile } from './baileMissoes';

/** Um jogador, como estas missões o veem: o das missões da festa e a conta da alma dele. */
export interface JogadorFesta extends JogadorMissoesBaile {
  /** Quanto a missão de ação já andou nesta rodada (a conta da alma; 0 se não começou). */
  progresso(missao: string): number;
}

export type EventoFesta =
  /** n6: `quem` pegou a fruta `f` (a bolinha acendeu: a fruta sobe na tela dela). */
  | { e: 'baileFruta'; quem: string; f: FrutaPocao }
  /** n6: as frutas de `quem` no caldeirão (as bolhas); `fim`: saiu o copo de poção. */
  | { e: 'baileCaldeirao'; quem: string; fim?: true }
  /** n8: `quem` pegou o instrumento `i` (a cópia dele some só na tela dela). */
  | { e: 'baileInstrumento'; quem: string; i: number }
  /**
   * n7 e n8: a festa do palco (`junta`: entraram na que já estava; a festa continua a mesma).
   * `quem`: quem fez a missão nela agora.
   */
  | { e: 'baileFesta'; tipo: TipoFesta; quem: string[]; desde: number; junta?: true };

export type ComandoFesta =
  | { a: 'hortela' | 'maca' | 'caldeirao' | 'espelho' }
  | { a: 'instrumento'; i: number };

export interface CtxFesta {
  plano: PlanoBaile;
  agora(): number;
  jogadores(): JogadorFesta[];
  jogador(id: string): JogadorFesta | undefined;
  /** A aparência da criança (o perfil), para saber se está fantasiada. */
  aparencia(id: string): unknown;
  /** O ganho de uma ação (a chave da alma). */
  evento(id: string, chave: string): void;
  espalhar(e: EventoFesta): void;
  sujar(): void;
}

/** Fantasiada: qualquer fantasia vestida, deste tema ou de outro, também a premium de fantasia. */
export function fantasiada(a: unknown): boolean {
  const o = a as { fantasia?: { id?: unknown }; premium?: { fantasia?: unknown } } | null | undefined;
  return typeof o?.fantasia?.id === 'string' || typeof o?.premium?.fantasia === 'string';
}

export function criarFestaDoBaile(ctx: CtxFesta) {
  const p = ctx.plano;
  const d = p.dentro;
  /** A festa do palco de agora (uma por vez), ou null. */
  let festa: { tipo: TipoFesta; quem: string[]; desde: number } | null = null;

  const visitouTodos = (j: JogadorFesta, usos: readonly string[]) => usos.every((u) => j.visitou(u));

  // ------------------------------------------------------------------ n6: a poção da Vovó
  const ondeDaFruta = (f: FrutaPocao): readonly [number, number, number] =>
    f === 'uva' ? p.pontos.parreira : f === 'hortela' ? p.pontos.hortela : d.macieira;
  function fruta(j: JogadorFesta, f: FrutaPocao): void {
    if (!j.aberta(M_POCAO)) return;
    const k = FRUTAS_POCAO.indexOf(f);
    const uso = USOS_POCAO[k];
    if (j.visitou(uso)) return;
    // (a uva, do meio da latada: o mesmo alcance da parreirinha)
    const alcance = f === 'uva' ? MISSOES_BAILE.parreira : A.fruta;
    if (!pertoNoChao(ondeDaFruta(f), j.x, j.y, j.z, alcance)) return;
    j.visitar(uso);
    ctx.espalhar({ e: 'baileFruta', quem: j.id, f });
  }
  function caldeirao(j: JogadorFesta): void {
    if (!pertoNoChao(d.caldeirao, j.x, j.y, j.z, A.caldeirao)) return;
    const n6 = j.aberta(M_POCAO) && !j.visitou(USOS_POCAO[3]) && visitouTodos(j, USOS_POCAO.slice(0, 3));
    if (!n6) {
      // (fora da missão, mexer o caldeirão só faz as bolhas, para todos)
      ctx.espalhar({ e: 'baileCaldeirao', quem: j.id });
      return;
    }
    j.visitar(USOS_POCAO[3]);
    if (j.contar(POCAO_UVA) < 3) j.darNaMao(POCAO_UVA, 1);
    ctx.espalhar({ e: 'baileCaldeirao', quem: j.id, fim: true });
  }

  // ------------------------------------------------------------------ n7: o desfile
  /** O passo da n7 desta criança nesta rodada (0 vestir, 1 espelho, 2 palco), ou -1 sem a n7. */
  const passoDesfile = (j: JogadorFesta) => (j.aberta(M_DESFILE) ? Math.min(3, j.progresso(M_DESFILE)) : -1);
  /** O cabide vestiu: o primeiro passo (o núcleo chama depois de responder ao cabide). */
  function vestiu(j: JogadorFesta): void {
    if (passoDesfile(j) === 0) ctx.evento(j.id, CHAVE_DESFILE);
  }
  function espelho(j: JogadorFesta): void {
    if (!pertoNoChao(d.espelho, j.x, j.y, j.z, A.espelho)) return;
    const passo = passoDesfile(j);
    // (quem já chegou fantasiada só se vê no espelho: o vestir conta junto)
    if (passo === 0 && fantasiada(ctx.aparencia(j.id))) {
      ctx.evento(j.id, CHAVE_DESFILE);
      ctx.evento(j.id, CHAVE_DESFILE);
    } else if (passo === 1) ctx.evento(j.id, CHAVE_DESFILE);
  }
  /** Quem desfila agora: no palco, fantasiada, com a n7 no último passo (o palco). */
  const desfila = (j: JogadorFesta) =>
    !j.morto && passoDesfile(j) === 2 && fantasiada(ctx.aparencia(j.id)) && noPalco(p, j.x, j.y, j.z);

  // ------------------------------------------------------------------ n8: a banda
  function instrumento(j: JogadorFesta, i: number): void {
    const q = d.instrumentos[i];
    if (!q || !j.aberta(M_BANDA) || j.visitou(USOS_BANDA[i])) return;
    if (!pertoNoChao(q, j.x, j.y, j.z, A.instrumento, 4)) return;
    j.visitar(USOS_BANDA[i]);
    if (j.contar(INSTRUMENTOS_BANDA[i]) < 1) j.darNaMao(INSTRUMENTOS_BANDA[i], 1);
    ctx.espalhar({ e: 'baileInstrumento', quem: j.id, i });
  }
  /** Quem toca no show agora: no palco, com a n8 aberta e os três instrumentos pegos. */
  const tocaNaBanda = (j: JogadorFesta) =>
    !j.morto &&
    j.aberta(M_BANDA) &&
    !j.visitou(USOS_BANDA[3]) &&
    visitouTodos(j, USOS_BANDA.slice(0, 3)) &&
    noPalco(p, j.x, j.y, j.z);

  // ------------------------------------------------------------------ a festa do palco
  function cuidarDoPalco(): void {
    const t = ctx.agora();
    if (festa && t - festa.desde >= DURA_FESTA[festa.tipo]) {
      festa = null;
      ctx.sujar();
    }
    const todos = ctx.jogadores();
    // o desfile: começa quando alguém chega à ponta do palco; conta para todos os que desfilam
    const naPonta = todos.some((j) => desfila(j) && naPontaDoPalco(p, j.x, j.y, j.z));
    const desfilam = naPonta || festa ? todos.filter(desfila) : [];
    // o show: quem está no palco com os três instrumentos
    const tocam = todos.filter(tocaNaBanda);
    const fazem = (tipo: TipoFesta, js: JogadorFesta[]) => {
      if (!js.length) return;
      const junta = !!festa;
      if (!festa) festa = { tipo, quem: [], desde: t };
      for (const j of js) {
        if (tipo === 'desfile') ctx.evento(j.id, CHAVE_DESFILE);
        else {
          j.visitar(USOS_BANDA[3]);
          // (a banda leva os instrumentos: nada se perde, eles eram da missão)
          for (const item of INSTRUMENTOS_BANDA) j.tirar(item, 1);
        }
        if (!festa.quem.includes(j.id)) festa.quem.push(j.id);
      }
      ctx.espalhar({
        e: 'baileFesta',
        tipo: festa.tipo,
        quem: js.map((j) => j.id),
        desde: festa.desde,
        ...(junta ? { junta: true as const } : {}),
      });
      ctx.sujar();
    };
    // (o desfile só começa na ponta; numa festa que já está, quem desfila no palco entra nela)
    if (naPonta || festa) fazem('desfile', desfilam);
    fazem('show', tocam);
  }

  return {
    comando(id: string, c: ComandoFesta): void {
      const j = ctx.jogador(id);
      if (!j || j.morto) return;
      if (c.a === 'hortela' || c.a === 'maca') fruta(j, c.a);
      else if (c.a === 'caldeirao') caldeirao(j);
      else if (c.a === 'espelho') espelho(j);
      else if (c.a === 'instrumento') instrumento(j, c.i);
    },
    /** A uva da parreirinha (o toque de sempre): com a n6 aberta, acende a bolinha da uva. */
    uva(id: string): void {
      const j = ctx.jogador(id);
      if (j && !j.morto) fruta(j, 'uva');
    },
    /** O cabide vestiu `id` (o primeiro passo da n7). */
    vestiu(id: string): void {
      const j = ctx.jogador(id);
      if (j && !j.morto) vestiu(j);
    },
    /** A cada passo do núcleo (umas 4 vezes por segundo basta). */
    passo(n: number): void {
      if (n % 5 === 3) cuidarDoPalco();
    },
    /** A festa do palco de agora (a vista de todos), ou null. */
    vista(): { tipo: TipoFesta; quem: string[]; desde: number } | null {
      return festa ? { tipo: festa.tipo, quem: [...festa.quem], desde: Math.round(festa.desde * 1000) / 1000 } : null;
    },
  };
}

export type FestaDoBaile = ReturnType<typeof criarFestaDoBaile>;
