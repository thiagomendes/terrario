/**
 * Os passeios de sentar da Noite das Fantasias na tela (spec 027, parte 3): o "sentar e ser
 * levado", como o parque da Vila Neon (`src/render/vila/passeio.ts`). O núcleo é dono do lugar
 * (quem senta, em qual, a hora da partida, quando desce); aqui fica o que a criança vê e sente:
 *
 * - **sentar:** um pulinho do chão até o lugar (o mesmo do parque), e daí em diante o boneco fica
 *   onde o lugar está (a conta do relógio do mundo, a mesma dos amigos). No trem, quem chegou com
 *   ele fora espera na estação, em pé e livre, e o pulinho é quando ele volta;
 * - **a pose:** sentada no banco do vagão, montada no morceguinho do carrossel ou na beirada do
 *   balanço. Com um gesto da roda tocando (o tchau), os braços são do gesto: o lugar só segura as
 *   pernas e o corpo;
 * - **descer:** um pulinho do lugar até a saída (o lugar que o núcleo deu);
 * - **sair andando** (T35, como o carrossel da Vila): no carrossel e no balanço, empurrar o
 *   controle por meio segundo (solto depois de sentar) também desce. No trem, não: ele dá a volta.
 *
 * A câmera continua da criança (a câmera a bordo, sem raspar no túnel, é da T34).
 */
import { DURA_DESCER, DURA_SENTAR, SEGURAR_PARA_SAIR } from '../vila/passeio';
import {
  PASSEIOS_BAILE,
  brinquedoDoBaile,
  jaEmbarcou,
  lugarNoPasseio,
  noPasseioDaVista,
  type NoPasseio,
  type PasseioBaile,
  type PasseiosVista,
} from '../../jogo/passeiosBaile';
import type { Lugar } from '../../jogo/cadeiras';
import type { PlanoBaile } from '../../world/noiteFantasias';
import { aplicarJuntas, type Juntas } from '../../personagem/gestos';
import type { Pose } from '../../personagem/poses';

/** As juntas de quem está sentado em cada passeio (o referencial dos gestos). */
export const JUNTAS_PASSEIO: Readonly<Record<PasseioBaile, Juntas>> = {
  // no banco do vagão: as pernas para a frente, as mãos na beirada
  trem: {
    pernaD: -1.45,
    pernaE: -1.45,
    corpoY: -0.24,
    bdX: -0.75,
    beX: -0.75,
    bdZ: 0.2,
    beZ: -0.2,
  },
  // montada no morceguinho (T35): as pernas abertas para baixo, as duas mãos nas orelhas dele
  // (as mesmas do cavalinho da Vila)
  carrossel: {
    pernaD: -0.5,
    pernaE: -0.5,
    corpoY: -0.3,
    bdX: -1.3,
    beX: -1.3,
    bdZ: 0,
    beZ: 0,
  },
  // sentada na beirada do balanço, olhando para fora (T35): as pernas penduradas para a frente,
  // as mãos na beirada, do lado
  balanco: {
    pernaD: -1.2,
    pernaE: -1.2,
    corpoY: -0.24,
    bdX: -0.6,
    beX: -0.6,
    bdZ: 0.3,
    beZ: -0.3,
  },
};

/** Só as pernas e o corpo de umas juntas de sentado (os braços ficam para o gesto). */
export function semOsBracos(j: Juntas): Juntas {
  const { pernaD, pernaE, corpoY } = j;
  return { pernaD, pernaE, corpoY };
}

export interface DepsPasseios {
  plano: PlanoBaile;
  voce: string;
  vista(): PasseiosVista | null | undefined;
  /** O relógio do núcleo agora (null: sem quadro da festa ainda). */
  tempoNucleo(): number | null;
  jogador: { x: number; y: number; z: number };
  aoSentar?(s: NoPasseio): void;
  aoDescer?(s: NoPasseio): void;
  /** O controle está empurrado (para sair andando do carrossel e do balanço)? */
  andando?(): boolean;
  /** Pede ao núcleo para descer. */
  sair?(): void;
}

const suave = (k: number) => {
  const c = Math.max(0, Math.min(1, k));
  return c * c * (3 - 2 * c);
};

export function criarPasseiosNaTela(d: DepsPasseios) {
  /** O lugar desta criança (no trem, também na fila da estação). */
  let atual: NoPasseio | null = null;
  /** Já está no lugar (o pulinho de sentar já começou)? */
  let embarcou = false;
  let de: [number, number, number] = [0, 0, 0];
  let sentouEm = 0;
  let descendo: { de: Lugar; ate: [number, number, number]; em: number } | null = null;
  let saidaDada: [number, number, number] | null = null;
  let ultimo: Lugar | null = null;
  let largou = false;
  let agora = 0;
  /** Sair andando: o controle foi solto depois de sentar, e há quanto tempo está empurrado. */
  let soltou = false;
  let empurrando = 0;

  const lugarDaVez = (): Lugar | null => {
    if (atual && embarcou) {
      const tn = d.tempoNucleo();
      const l = tn === null ? null : lugarNoPasseio(d.plano, atual, tn);
      if (!l) return ultimo;
      const k = suave((agora - sentouEm) / DURA_SENTAR);
      if (k >= 1) return l;
      return {
        x: de[0] + (l.x - de[0]) * k,
        y: de[1] + (l.y - de[1]) * k + Math.sin(k * Math.PI) * 0.7,
        z: de[2] + (l.z - de[2]) * k,
        yaw: l.yaw,
      };
    }
    if (descendo) {
      const k = suave((agora - descendo.em) / DURA_DESCER);
      const a = descendo.de;
      const b = descendo.ate;
      return {
        x: a.x + (b[0] - a.x) * k,
        y: a.y + (b[1] - a.y) * k + Math.sin(k * Math.PI) * 0.6,
        z: a.z + (b[2] - a.z) * k,
        yaw: a.yaw,
      };
    }
    return null;
  };

  return {
    /** Uma vez por quadro, antes da física: `t` é o relógio da tela (s). */
    quadro(t: number): void {
      const dt = Math.max(0, Math.min(0.1, t - agora));
      agora = t;
      let s = noPasseioDaVista(d.vista(), d.voce);
      // largou o lugar por outro caminho (pulou para um amigo, foi para casa): não vale mais,
      // mesmo antes de o núcleo confirmar
      if (largou) {
        if (!s) largou = false;
        s = null;
      }
      if (s && (!atual || atual.b !== s.b || atual.i !== s.i || atual.vez !== s.vez)) {
        atual = s;
        embarcou = false;
        descendo = null;
        saidaDada = null;
      } else if (!s && atual) {
        const fim = atual;
        if (embarcou) {
          // desceu: o pulinho até a estação (o lugar do núcleo; sem ele, a mesma conta)
          const tn = d.tempoNucleo() ?? 0;
          const ate =
            saidaDada ??
            brinquedoDoBaile(d.plano, PASSEIOS_BAILE.indexOf(fim.b))?.saida(fim.i, tn, d.jogador.y, fim.vez) ??
            null;
          if (ate)
            descendo = {
              de: ultimo ?? { x: d.jogador.x, y: d.jogador.y, z: d.jogador.z, yaw: 0 },
              ate,
              em: t,
            };
          d.aoDescer?.(fim);
        }
        // (quem estava só na fila da estação continua onde está, em pé)
        atual = null;
        embarcou = false;
        saidaDada = null;
      }
      // o trem voltou (ou ela sentou com ele na estação): o pulinho até o lugar
      const tn = d.tempoNucleo();
      if (atual && !embarcou && tn !== null && jaEmbarcou(atual, tn)) {
        embarcou = true;
        de = [d.jogador.x, d.jogador.y, d.jogador.z];
        sentouEm = t;
        soltou = false;
        empurrando = 0;
        d.aoSentar?.(atual);
      }
      // sair andando (o carrossel e o balanço): o controle solto depois de sentar e empurrado de
      // novo por meio segundo pede para descer (uma vez)
      if (atual && embarcou && atual.b !== 'trem' && t - sentouEm > DURA_SENTAR && d.andando) {
        if (!d.andando()) {
          soltou = true;
          empurrando = 0;
        } else if (soltou) {
          empurrando += dt;
          if (empurrando >= SEGURAR_PARA_SAIR) {
            soltou = false;
            empurrando = 0;
            d.sair?.();
          }
        }
      }
      if (descendo && t - descendo.em >= DURA_DESCER) {
        // chegou ao chão: a física volta a valer daqui
        d.jogador.x = descendo.ate[0];
        d.jogador.y = descendo.ate[1];
        d.jogador.z = descendo.ate[2];
        descendo = null;
      }
      ultimo = lugarDaVez();
    },
    /** Onde o boneco fica agora (null: em pé, a física vale). */
    lugar: (): Lugar | null => ultimo,
    /** Em qual lugar está (null: em pé, ou descendo); no trem, também na fila da estação. */
    sentado: (): NoPasseio | null => atual,
    /** Já no lugar (sentada, sendo levada)? */
    noLugar: (): boolean => !!atual && embarcou,
    /**
     * A criança vai para outro lugar de uma vez (para casa, para perto de um amigo): larga o
     * lugar já, sem o pulinho de descer. Devolve se estava num passeio (para avisar o núcleo).
     */
    largar(): boolean {
      const estava = !!atual;
      if (atual || descendo) {
        largou = !!atual;
        atual = null;
        embarcou = false;
        descendo = null;
        saidaDada = null;
        ultimo = null;
      }
      return estava;
    },
    /** O núcleo disse onde pisar ao descer. */
    desceu(x: number, y: number, z: number): void {
      saidaDada = [x, y, z];
      if (descendo) descendo.ate = [x, y, z];
    },
    /**
     * A pose de sentado por cima da pose do boneco (entra com o pulinho). Com um gesto da roda
     * tocando, os braços são do gesto (o tchau aparece sentado).
     */
    pose(pose: Pose, gesto = false): Pose {
      if (!atual || !embarcou) return pose;
      const j = JUNTAS_PASSEIO[atual.b];
      return aplicarJuntas(pose, gesto ? semOsBracos(j) : j, suave((agora - sentouEm) / 0.3));
    },
  };
}

export type PasseiosNaTela = ReturnType<typeof criarPasseiosNaTela>;

/** O lugar e a pose de um amigo sentado num passeio (os outros jogadores, na tela de quem olha). */
export function amigoNoPasseio(
  plano: PlanoBaile,
  vista: PasseiosVista | null | undefined,
  id: string,
  tNucleo: number,
): (Lugar & { juntas: Juntas; juntasComGesto: Juntas; guardar: boolean }) | null {
  const s = noPasseioDaVista(vista, id);
  if (!s) return null;
  const l = lugarNoPasseio(plano, s, tNucleo);
  // (com um gesto da roda tocando, o amigo também vê os braços do gesto; T34: no banco, o tesouro
  // fica guardado e as asas, dobradas)
  const j = JUNTAS_PASSEIO[s.b];
  return l ? { ...l, juntas: j, juntasComGesto: semOsBracos(j), guardar: true } : null;
}
