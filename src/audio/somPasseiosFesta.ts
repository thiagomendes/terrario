/**
 * Os sons dos passeios da Noite das Fantasias (spec 027, parte 3, T37), feitos em código
 * (`./passeiosFesta`): o pacote de sons não cresce nada. Só existe na Noite das Fantasias (a cena
 * cria este tocador só lá). O jeito é o do parque da Vila (`./somParque`), com o que é da festa:
 *
 * - **Acorda perto:** as amostras são feitas na primeira vez que a criança chega a
 *   `ACORDA_PASSEIOS` blocos do carrossel (nunca ao abrir o mundo), aos poucos, uns ms por quadro.
 * - **O realejo do carrossel de morcegos:** a valsinha da festa em laço, no relógio do núcleo
 *   (todo mundo ouve o mesmo compasso). Cheio até 5 blocos do meio do carrossel, some até 20
 *   (mais perto que o da Vila: a praça, a 7,5 blocos, fica com a trilha quase toda); segue a
 *   "Música"; cheio em -9 dB na régua, como o da Vila. Uma música por vez (019): tocando acima de
 *   0,15, cala a trilha na mesma medida (`aoCalarTrilha`).
 * - **O rangido do balanço de teia:** a cada volta do vai e vem (a cada 2,2 s, no relógio do
 *   núcleo: `voltaDoBalanco`), o "nhec" da ida ou o da volta, em -12 dB, no grupo dos efeitos
 *   (em -16 ficava só uns 7 dB acima da trilha, ao lado do balanço; revisão de 8 dez). Cheio até 3
 *   blocos do meio do balanço, some até 14: só quem está nele ou do lado ouve.
 * - **O apito do trem:** quando o trem sai da estação (a partida que o núcleo guarda), uma vez por
 *   partida, só para quem está no mundo naquela hora (quem chega depois não ouve um apito velho).
 *   O som é o do pacote (`festa.apito`): este tocador só diz a hora (`apitar`).
 * - Nada vai para o console; sem o som ligado (sem gesto ainda), tudo é um "não faz nada".
 */
import type { ContextoAudio, FonteAudio, MotorAudio, NoAudio } from './motor';
import { REALEJO_FESTA, rangido } from './passeiosFesta';
import { TAXA_PARQUE, renderizarRealejoAosPoucos } from './realejo';
import { RelogioVila, posicaoNoLaco, volumeNaDistancia } from './somVila';
import { PERIODO_BALANCO } from '../jogo/brinquedosBaile';

/** O realejo cheio (no grupo do ambiente, como o da Vila). */
export const GANHO_REALEJO_FESTA_DB = -9;
export const REALEJO_FESTA_CHEIO = 5;
export const REALEJO_FESTA_SOME = 20;
/** Acima disso (0 a 1) o realejo cala a trilha. */
export const REALEJO_FESTA_CALA_TRILHA = 0.15;
/** O rangido do balanço (grupo dos efeitos). */
export const GANHO_RANGIDO_DB = -12;
export const RANGIDO_CHEIO = 3;
export const RANGIDO_SOME = 14;
/** As amostras começam a ser feitas com a criança a tantos blocos do carrossel. */
export const ACORDA_PASSEIOS = 60;
/** O apito sai de `APITO_ANTES` s antes da partida até `APITO_DEPOIS` s depois (nunca um velho). */
export const APITO_ANTES = 0.3;
export const APITO_DEPOIS = 0.6;
/** Um rangido que passou da hora há mais que isso (s) fica de fora (a aba voltou de segundo plano). */
const RANGIDO_ATRASO = 0.25;

const TAU_REALEJO = 0.15;
const PARA_DEPOIS = 2.5;
const ORCAMENTO_MS = 3;

const dbLin = (db: number) => Math.pow(10, db / 20);

/** Qual volta do vai e vem do balanço é a de agora (muda em cada ponta, a cada meio período). */
export function voltaDoBalanco(t: number): number {
  return Math.floor((t - PERIODO_BALANCO / 4) / (PERIODO_BALANCO / 2));
}
/** Quando (relógio do núcleo) o balanço chegou à ponta da volta `k`. */
export const pontaDoBalanco = (k: number): number => PERIODO_BALANCO / 4 + (k * PERIODO_BALANCO) / 2;

/** É hora do apito da partida `partida`, que ainda não apitou (`ultima`)? */
export function horaDoApito(partida: number | undefined, t: number | null, ultima: number | null): boolean {
  if (partida === undefined || t === null || !Number.isFinite(partida) || partida === ultima) return false;
  return t >= partida - APITO_ANTES && t <= partida + APITO_DEPOIS;
}

interface Param {
  value: number;
  setValueAtTime?(v: number, t: number): void;
  setTargetAtTime?(v: number, t: number, tau: number): void;
  cancelScheduledValues?(t: number): void;
  linearRampToValueAtTime?(v: number, t: number): void;
}
interface Ganho extends NoAudio {
  gain: Param;
}
interface Fonte extends FonteAudio {
  buffer: unknown;
  loop: boolean;
  start(quando?: number, offset?: number): void;
}
interface Buffer {
  copyToChannel?(dados: Float32Array, canal: number): void;
  getChannelData?(canal: number): Float32Array;
}
interface Ctx extends ContextoAudio {
  createBuffer(canais: number, tamanho: number, taxa: number): Buffer;
  createBufferSource(): Fonte;
  createGain(): Ganho;
}

interface Tocando {
  id: string;
  fonte: Fonte;
  ganho: Ganho;
  parado: boolean;
}

export interface OpcoesSomPasseios {
  motor: MotorAudio;
  /** O meio do carrossel de morcegos e o do balanço de teia. */
  carrossel: { x: number; z: number };
  balanco: { x: number; z: number };
  /** O volume da "Música" agora (0 a 1). */
  musica?: () => number;
  /** 0..1: quanto a trilha cala (uma música por vez, regra da 019). */
  aoCalarTrilha?: (f: number) => void;
  /** Toca o apito do pacote (a cena sabe onde está a locomotiva e quem ouve). */
  apitar?: () => void;
  /** Testes: o que tocou. */
  aoTocar?: (id: string) => void;
}

const RECEITAS: [string, () => Generator<void, Float32Array, void>][] = [
  ['rangido0', () => uma(() => rangido(0))],
  ['rangido1', () => uma(() => rangido(1))],
  ['realejo', () => renderizarRealejoAosPoucos(TAXA_PARQUE, 6, REALEJO_FESTA)],
];
function* uma(f: () => Float32Array): Generator<void, Float32Array, void> {
  return f();
}

export type SomPasseiosFesta = ReturnType<typeof criarSomPasseiosFesta>;

export function criarSomPasseiosFesta(op: OpcoesSomPasseios) {
  const { motor, carrossel, balanco } = op;
  const relogio = new RelogioVila();
  const agoraMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  let acordado = false;
  let fila: { id: string; gen: Generator<void, Float32Array, void> }[] = [];
  const buffers = new Map<string, unknown>();
  let agAntes: number | null = null;

  let laco: Tocando | null = null;
  let nivel = 0;
  let ganhoLaco = -1;
  let caladoDesde: number | null = null;
  let calar = 0;

  let voltaVista: number | null = null;
  let rangidos = 0;
  let ultimoApito: number | null = null;
  let apitos = 0;

  const podeTocar = () => motor.estado === 'ativo' && !motor.mudo && !!motor.contexto;

  function fazerUmPouco(ctx: Ctx): void {
    const t0 = agoraMs();
    let passos = 0;
    while (fila.length && (passos === 0 || agoraMs() - t0 < ORCAMENTO_MS)) {
      passos++;
      const job = fila[0];
      let r: IteratorResult<void, Float32Array>;
      try {
        r = job.gen.next();
      } catch {
        fila.shift();
        continue;
      }
      if (!r.done) continue;
      fila.shift();
      try {
        if (typeof ctx.createBuffer !== 'function') continue;
        const b = ctx.createBuffer(1, r.value.length, TAXA_PARQUE);
        if (b.copyToChannel) b.copyToChannel(r.value, 0);
        else b.getChannelData?.(0).set(r.value);
        buffers.set(job.id, b);
      } catch {
        // sem buffer: esse som fica mudo
      }
    }
  }

  function iniciar(
    id: string,
    b: unknown,
    o: { grupo: 'ambiente' | 'efeitos'; ganho: number; t: number; laco?: boolean; offset?: number; entrada?: number; lugar: { x: number; z: number } },
  ): Tocando | null {
    let res: Tocando | null = null;
    const ok = motor.tocar(
      (ctxBase, destino) => {
        const ctx = ctxBase as Ctx;
        const f = ctx.createBufferSource();
        f.buffer = b;
        const g = ctx.createGain();
        f.connect(g);
        g.connect(destino);
        if (o.laco) f.loop = true;
        if (o.entrada) {
          g.gain.value = 0;
          g.gain.setValueAtTime?.(0, o.t);
          if (g.gain.setTargetAtTime) g.gain.setTargetAtTime(o.ganho, o.t, o.entrada);
          else g.gain.value = o.ganho;
        } else g.gain.value = o.ganho;
        f.start(o.t, o.offset ?? 0);
        res = { id, fonte: f, ganho: g, parado: false };
        return f;
      },
      { grupo: o.grupo, prioridade: o.laco ? 'alta' : 'normal', lugar: o.lugar },
    );
    if (!ok || !res) return null;
    const x = res as Tocando;
    const doMotor = x.fonte.onended;
    x.fonte.onended = () => {
      doMotor?.();
      x.parado = true;
      try {
        x.ganho.disconnect();
      } catch {
        // já desligado
      }
    };
    op.aoTocar?.(id);
    return x;
  }

  function parar(x: Tocando | null, t: number, desce = 0.08): void {
    if (!x || x.parado) return;
    const g = x.ganho.gain;
    g.cancelScheduledValues?.(t);
    g.setValueAtTime?.(g.value, t);
    if (g.linearRampToValueAtTime) g.linearRampToValueAtTime(0, t + desce);
    else g.value = 0;
    x.parado = true;
    try {
      x.fonte.stop(t + desce + 0.02);
    } catch {
      // já parada
    }
  }

  function quadroRealejo(d: number, dt: number, ag: number): void {
    const alvoNivel = volumeNaDistancia(d, REALEJO_FESTA_CHEIO, REALEJO_FESTA_SOME);
    nivel += (alvoNivel - nivel) * (1 - Math.exp(-dt / TAU_REALEJO));
    if (Math.abs(nivel - alvoNivel) < 1e-3) nivel = alvoNivel;
    if (laco?.parado) laco = null;
    const b = buffers.get('realejo');
    if (!b || !podeTocar()) return;
    const alvo = dbLin(GANHO_REALEJO_FESTA_DB) * (op.musica?.() ?? 1) * alvoNivel;
    if (!laco && alvoNivel > 0.001) {
      // entra na fase do relógio do núcleo: todo mundo ouve o mesmo compasso
      const t = ag + 0.05;
      laco = iniciar('realejo', b, {
        grupo: 'ambiente',
        ganho: alvo,
        t,
        laco: true,
        offset: posicaoNoLaco(relogio.nucleo(t), 0, REALEJO_FESTA.duracao),
        entrada: TAU_REALEJO,
        lugar: carrossel,
      });
      ganhoLaco = alvo;
      caladoDesde = null;
      return;
    }
    if (!laco) return;
    if (Math.abs(alvo - ganhoLaco) > 0.01 * Math.max(alvo, ganhoLaco, 1e-4)) {
      ganhoLaco = alvo;
      const g = laco.ganho.gain;
      if (g.setTargetAtTime) {
        g.cancelScheduledValues?.(ag);
        g.setTargetAtTime(alvo, ag, TAU_REALEJO);
      } else g.value = alvo;
    }
    if (alvoNivel === 0 && nivel === 0) {
      caladoDesde ??= ag;
      if (ag - caladoDesde > PARA_DEPOIS) {
        parar(laco, ag, 0.05);
        laco = null;
      }
    } else caladoDesde = null;
  }

  function quadroRangido(ouv: { x: number; z: number }, tn: number, ag: number): void {
    const k = voltaDoBalanco(tn);
    const antes = voltaVista;
    voltaVista = k;
    if (antes === null || k === antes || tn - pontaDoBalanco(k) > RANGIDO_ATRASO) return;
    const v = volumeNaDistancia(Math.hypot(ouv.x - balanco.x, ouv.z - balanco.z), RANGIDO_CHEIO, RANGIDO_SOME);
    const id = `rangido${k & 1}`;
    const b = buffers.get(id);
    if (v <= 0.001 || !b || !podeTocar()) return;
    if (iniciar(id, b, { grupo: 'efeitos', ganho: dbLin(GANHO_RANGIDO_DB) * v, t: ag + 0.01, lugar: balanco }))
      rangidos++;
  }

  /**
   * Uma vez por quadro: quem ouve, o relógio do núcleo (null: ainda sem) e a partida do trem
   * (a vista; sem ela, o trem nunca saiu).
   */
  function quadro(ouv: { x: number; z: number }, tNucleo: number | null, partida?: number): void {
    // o apito vale mesmo sem o som pronto: quem decide se toca é o pacote
    if (horaDoApito(partida, tNucleo, ultimoApito)) {
      ultimoApito = partida as number;
      apitos++;
      op.apitar?.();
    } else if (partida !== undefined && tNucleo !== null && tNucleo > partida + APITO_DEPOIS) ultimoApito = partida;
    const ctx = motor.contexto as Ctx | null;
    if (!ctx || tNucleo === null) return;
    const ag = ctx.currentTime;
    relogio.medir(ag, tNucleo);
    const dt = agAntes === null ? 0 : Math.max(0, Math.min(0.5, ag - agAntes));
    agAntes = ag;
    const d = Math.hypot(ouv.x - carrossel.x, ouv.z - carrossel.z);
    if (!acordado && d <= ACORDA_PASSEIOS) {
      acordado = true;
      fila = RECEITAS.filter(([id]) => !buffers.has(id)).map(([id, f]) => ({ id, gen: f() }));
    }
    if (fila.length) fazerUmPouco(ctx);
    quadroRealejo(d, dt, ag);
    quadroRangido(ouv, tNucleo, ag);
    const f = laco && !laco.parado && nivel >= REALEJO_FESTA_CALA_TRILHA ? nivel : 0;
    if (Math.abs(f - calar) > 0.02 || (f !== calar && (f === 0 || f === 1))) {
      calar = f;
      op.aoCalarTrilha?.(f);
    }
  }

  return {
    quadro,
    /** Testes e depuração. */
    info() {
      return {
        pronto: acordado && fila.length === 0 && buffers.size === RECEITAS.length,
        /** O nível do realejo agora (0 a 1, pela distância do carrossel). */
        realejo: Math.round(nivel * 1000) / 1000,
        tocando: !!laco && !laco.parado,
        calar,
        rangidos,
        apitos,
      };
    },
    /** Sai do mundo: para tudo, solta a trilha e as amostras. */
    liberar(): void {
      const ag = motor.contexto?.currentTime ?? 0;
      parar(laco, ag, 0.05);
      laco = null;
      if (calar !== 0) op.aoCalarTrilha?.(0);
      calar = 0;
      nivel = 0;
      fila = [];
      buffers.clear();
      acordado = false;
      agAntes = null;
      voltaVista = null;
    },
  };
}
