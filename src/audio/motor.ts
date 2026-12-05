export type EstadoAudio = 'inativo' | 'ativo' | 'bloqueado';
/** Spec 019: as vozes dos bichos e dos moradores têm grupo próprio (antes iam nos efeitos). */
export type GrupoAudio = 'efeitos' | 'passos' | 'ambiente' | 'vozes';

export const MAX_VOZES = 12;

export interface NoAudio {
  connect(destino: unknown): unknown;
  disconnect(): void;
}

export interface FonteAudio extends NoAudio {
  onended: (() => void) | null;
  start(quando?: number): void;
  stop(quando?: number): void;
}

export interface ParametroAudio {
  value: number;
}

export interface ContextoAudio {
  readonly destination: unknown;
  readonly currentTime: number;
  /** 'running', 'suspended' ou 'interrupted' (iOS). */
  readonly state?: string;
  resume(): Promise<void>;
  createBuffer?(canais: number, tamanho: number, taxa: number): unknown;
  createBufferSource?(): FonteAudio & { buffer: unknown };
  createGain(): NoAudio & { gain: ParametroAudio };
  createDynamicsCompressor(): NoAudio;
}

export type FabricaContexto = () => ContextoAudio;

export interface OpcoesMotor {
  maxVozes?: number;
  ganhos?: Partial<Record<GrupoAudio, number>>;
  /** Relógio em ms (testes); padrão performance.now. */
  agora?: () => number;
}

/**
 * Nenhum efeito do jogo dura mais que uns 3 s: uma voz comum mais velha que isto ficou presa
 * (no iPhone o aviso de fim não chega quando o áudio é interrompido) e é encerrada na marra.
 * Sem isso as vagas presas se acumulavam e, depois de um tempo jogando, o som sumia.
 */
export const VIDA_MAXIMA_VOZ_MS = 5000;

/** Spec 040: um ponto no mundo (sem altura, vale pela coluna). */
export interface PontoSom {
  x: number;
  y?: number;
  z: number;
}

/**
 * Spec 040: de onde vem o som. `'fora'`: sempre pelo caminho de fora (a natureza, o trovão); um
 * ponto, ou uma função que devolve o ponto (o que anda ou dura): abafa se o ponto está fora da
 * região de dentro de quem ouve. Sem lugar: como sempre (a própria criança e a interface).
 */
export type LugarSom = 'fora' | PontoSom | (() => PontoSom | null);

export interface OpcoesTocar {
  grupo?: GrupoAudio;
  prioridade?: 'normal' | 'alta';
  lugar?: LugarSom;
}

export type Desenho = (ctx: ContextoAudio, destino: NoAudio) => FonteAudio;

/** Spec 040: o abrigo de quem ouve. */
export type EstadoAbrigoSom = 'fora' | 'aberto' | 'fechado';

/**
 * Spec 040: quanto o som de fora abafa em cada estado (o corte do passa-baixa em Hz e o ganho em
 * dB), no caminho de fora e no ramo próprio da chuva (que já passa por um passa-alta de 900 Hz: o
 * corte do resto a apagaria). A conta e as faixas estão em `tests/audio/abrigo.test.ts`.
 */
export const ABRIGO: Readonly<
  Record<EstadoAbrigoSom, { corte: number; db: number; chuvaCorte: number; chuvaDb: number }>
> = {
  fora: { corte: 20000, db: 0, chuvaCorte: 20000, chuvaDb: 0 },
  // (a chuva: o ganho de −4 e −6 dB foi para −6 e −9 na régua do navegador, T08, quando a conta
  // passou a ler o Q como o Web Audio: dá uns −13 e −18 dB, os da spec)
  aberto: { corte: 1800, db: -6, chuvaCorte: 4000, chuvaDb: -6 },
  fechado: { corte: 1000, db: -9, chuvaCorte: 2500, chuvaDb: -9 },
};

/**
 * O Q do passa-baixa do abafador, em dB (como o Web Audio lê o Q do passa-baixa e do passa-alta):
 * 20·log10(0,707), o Q 0,707 da conta (`respostaBiquad`, que usa o Q comum).
 */
export const Q_ABAFADOR_DB = 20 * Math.log10(Math.SQRT1_2);

/** A rampa (constante de tempo, s): 95% do caminho em ~0,5 s. */
export const TAU_ABRIGO = 0.17;
/** De quanto em quanto tempo (s) as vozes com lugar que anda são revistas. */
export const REVER_LUGAR_S = 0.25;

/** Um parâmetro do Web Audio com as rampas (os falsos dos testes podem não ter). */
export interface ParametroRampa extends ParametroAudio {
  setTargetAtTime?(v: number, t: number, tau: number): unknown;
  cancelScheduledValues?(t: number): unknown;
  setValueAtTime?(v: number, t: number): unknown;
}

/** Vai até `v` pela rampa do abrigo (ou de uma vez: sem rampa no parâmetro, ou com `agora`). */
export function rampaAbrigo(p: ParametroRampa, v: number, t: number, agora = false): void {
  p.cancelScheduledValues?.(t);
  if (agora || !p.setTargetAtTime) {
    p.value = v;
    p.setValueAtTime?.(v, t);
    return;
  }
  p.setTargetAtTime(v, t, TAU_ABRIGO);
}

export const dbParaLinear = (db: number) => Math.pow(10, db / 20);

/** Um passa-baixa e um ganho (o abafador), ou null sem filtro no contexto. */
export interface Abafador {
  entrada: NoAudio;
  ganho: NoAudio & { gain: ParametroRampa };
  filtro: (NoAudio & { type: string; frequency: ParametroRampa; Q?: ParametroAudio }) | null;
}

/** Monta um abafador (entrada → passa-baixa → ganho → `destino`), transparente de início. */
export function montarAbafador(c: ContextoAudio, destino: unknown): Abafador {
  const ganho = c.createGain() as NoAudio & { gain: ParametroRampa };
  ganho.gain.value = 1;
  ganho.connect(destino);
  const cf = c as unknown as {
    createBiquadFilter?: () => NoAudio & { type: string; frequency: ParametroRampa; Q?: ParametroAudio };
  };
  if (!cf.createBiquadFilter) return { entrada: ganho, ganho, filtro: null };
  const filtro = cf.createBiquadFilter();
  filtro.type = 'lowpass';
  filtro.frequency.value = ABRIGO.fora.corte;
  // o Web Audio lê o Q do passa-baixa em dB: −3,01 dB é o Q 0,707 da conta (sem pico no corte).
  // Com 0,707 "em dB" o filtro ficava com pico e abafava uns 4 dB menos que a conta (régua T08)
  if (filtro.Q) filtro.Q.value = Q_ABAFADOR_DB;
  filtro.connect(ganho);
  return { entrada: filtro, ganho, filtro };
}

/** Leva o abafador ao estado (o caminho de fora, ou o ramo da chuva), pela rampa. */
export function abafarPara(a: Abafador, estado: EstadoAbrigoSom, t: number, chuva = false, agora = false): void {
  const alvo = ABRIGO[estado];
  rampaAbrigo(a.ganho.gain, dbParaLinear(chuva ? alvo.chuvaDb : alvo.db), t, agora);
  if (a.filtro) rampaAbrigo(a.filtro.frequency, chuva ? alvo.chuvaCorte : alvo.corte, t, agora);
}

export interface MotorAudio {
  readonly estado: EstadoAudio;
  readonly mudo: boolean;
  readonly vozes: number;
  readonly contexto: ContextoAudio | null;
  /** O último nó antes da saída (o compressor): testes de tela gravam o som do jogo dele. */
  readonly saidaFinal: NoAudio | null;
  ativar(): Promise<void>;
  /** Retoma o contexto suspenso (celular): chamar dentro de um gesto do usuário. */
  retomar(): void;
  tocar(desenho: Desenho, opcoes?: OpcoesTocar): boolean;
  alternarMudo(): boolean;
  /** Volume de 0 a 1 do mestre ou de um grupo. */
  definirVolume(alvo: GrupoAudio | 'geral', v: number): void;
  /** Som abafado (debaixo d'água). */
  definirAbafado(abafado: boolean): void;
  /**
   * Spec 040: o abrigo de quem ouve e quem está do lado de dentro. Muda o caminho de fora de
   * todos os grupos pela rampa e revê as vozes com lugar. Vale também sem som ativo (fica guardado).
   */
  definirAbrigo(estado: EstadoAbrigoSom, dentro?: (x: number, y: number | undefined, z: number) => boolean): void;
  readonly abrigo: EstadoAbrigoSom;
  /** Os alvos de agora (o gancho do teste). */
  alvoAbrigo(): { corteHz: number; ganhoDb: number; chuvaCorteHz: number; chuvaGanhoDb: number };
  /** Avisa quando o abrigo muda (a natureza tem o abafador próprio). Devolve quem desliga. */
  ouvirAbrigo(f: (estado: EstadoAbrigoSom) => void): () => void;
  /** Cada quadro: revê as vozes com lugar que anda (a cada `REVER_LUGAR_S` do tempo dado). */
  atualizar(agoraS: number): void;
  /** De que lado o som soaria agora: pelo caminho de fora, de dentro, ou normal (sem lugar). */
  ladoDe(lugar: LugarSom | undefined): 'fora' | 'dentro' | 'normal';
  /**
   * Uma saída com lugar que dura mais que uma voz (o barramento do show, onde várias vozes
   * tocam): o par perto e fora fica de pé até `soltar`. Null sem som ativo.
   */
  saidaComLugar(grupo: GrupoAudio, lugar: LugarSom): { no: NoAudio; soltar(): void } | null;
}

export const GANHOS_PADRAO: Record<GrupoAudio, number> = {
  efeitos: 1,
  passos: 0.6,
  ambiente: 0.7,
  // o mesmo ganho dos efeitos, onde as vozes iam até a spec 019: soam como antes
  vozes: 1,
};

interface Voz {
  fonte: FonteAudio;
  alta: boolean;
  /** Quando começou (ms do relógio do motor). */
  inicio: number;
  /** Spec 040: a voz com lugar sai por dois ganhos (perto e fora) que se cruzam. */
  lugar?: Exclude<LugarSom, 'fora'>;
  perto?: NoAudio & { gain: ParametroRampa };
  fora?: NoAudio & { gain: ParametroRampa };
  entrada?: NoAudio;
  /** 1: pelo caminho de fora; 0: normal. */
  lado?: number;
}

const GRUPOS: GrupoAudio[] = ['efeitos', 'passos', 'ambiente', 'vozes'];

export function criarMotorAudio(fabrica: FabricaContexto, opcoes: OpcoesMotor = {}): MotorAudio {
  const maxVozes = opcoes.maxVozes ?? MAX_VOZES;
  const agora =
    opcoes.agora ?? (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
  const ganhosGrupo = { ...GANHOS_PADRAO, ...opcoes.ganhos };
  let estado: EstadoAudio = 'inativo';
  let mudo = false;
  let ctx: ContextoAudio | null = null;
  let ativando: Promise<void> | null = null;
  let mestre: (NoAudio & { gain: ParametroAudio }) | null = null;
  let grupos: Record<GrupoAudio, NoAudio & { gain: ParametroAudio }> | null = null;
  /** Spec 040: o caminho de fora de cada grupo. */
  let foras: Record<GrupoAudio, Abafador> | null = null;
  let volumeGeral = 1;
  let filtroAbafado: { frequency: ParametroAudio } | null = null;
  let saidaFinal: NoAudio | null = null;
  const volumes: Record<GrupoAudio, number> = { efeitos: 1, passos: 1, ambiente: 1, vozes: 1 };
  const vozes: Voz[] = [];
  /** As saídas com lugar que duram (`saidaComLugar`): revistas como as vozes. */
  const fixas: Voz[] = [];
  let abrigo: EstadoAbrigoSom = 'fora';
  let dentro: ((x: number, y: number | undefined, z: number) => boolean) | null = null;
  const ouvintes = new Set<(e: EstadoAbrigoSom) => void>();
  let revistoEm = -Infinity;

  function montarBus(c: ContextoAudio) {
    const m = c.createGain();
    const compressor = c.createDynamicsCompressor();
    const cf = c as unknown as {
      createBiquadFilter?: () => NoAudio & { type: string; frequency: ParametroAudio };
    };
    if (cf.createBiquadFilter) {
      const f = cf.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 20000;
      m.connect(f);
      f.connect(compressor);
      filtroAbafado = f;
    } else {
      m.connect(compressor);
    }
    compressor.connect(c.destination);
    saidaFinal = compressor;
    const criar = (g: GrupoAudio) => {
      const no = c.createGain();
      no.gain.value = ganhosGrupo[g] * volumes[g];
      no.connect(m);
      return no;
    };
    m.gain.value = volumeGeral;
    mestre = m;
    grupos = {
      efeitos: criar('efeitos'),
      passos: criar('passos'),
      ambiente: criar('ambiente'),
      vozes: criar('vozes'),
    };
    const fs = {} as Record<GrupoAudio, Abafador>;
    for (const g of GRUPOS) {
      fs[g] = montarAbafador(c, grupos[g]);
      abafarPara(fs[g], abrigo, c.currentTime, false, true);
    }
    foras = fs;
  }

  function pontoDe(l: Exclude<LugarSom, 'fora'>): PontoSom | null {
    return typeof l === 'function' ? l() : l;
  }

  /** 1 se o ponto soa pelo caminho de fora agora; 0 se normal. */
  function ladoDoPonto(p: PontoSom | null): number {
    if (!p || abrigo === 'fora') return 0;
    return dentro?.(p.x, p.y, p.z) ? 0 : 1;
  }

  function cruzar(v: Voz, agoraJa: boolean): void {
    if (!v.lugar || !v.perto || !v.fora || !ctx) return;
    const lado = ladoDoPonto(pontoDe(v.lugar));
    if (lado === v.lado && !agoraJa) return;
    v.lado = lado;
    const t = ctx.currentTime;
    rampaAbrigo(v.perto.gain, 1 - lado, t, agoraJa);
    rampaAbrigo(v.fora.gain, lado, t, agoraJa);
  }

  /** Spec 040: dois ganhos (perto e fora) que se cruzam conforme o ponto está dentro ou fora. */
  function montarPar(g: GrupoAudio, l: Exclude<LugarSom, 'fora'>): Partial<Voz> | null {
    if (!ctx || !grupos || !foras) return null;
    const entrada = ctx.createGain();
    const perto = ctx.createGain() as NoAudio & { gain: ParametroRampa };
    const fora = ctx.createGain() as NoAudio & { gain: ParametroRampa };
    entrada.gain.value = 1;
    entrada.connect(perto);
    entrada.connect(fora);
    perto.connect(grupos[g]);
    fora.connect(foras[g].entrada);
    return { lugar: l, perto, fora, entrada, lado: -1 };
  }

  function encerrar(voz: Voz) {
    const i = vozes.indexOf(voz);
    if (i >= 0) vozes.splice(i, 1);
    try {
      voz.fonte.disconnect();
    } catch {
      // nó já desconectado
    }
    for (const n of [voz.entrada, voz.perto, voz.fora])
      try {
        n?.disconnect();
      } catch {
        // já desligado
      }
  }

  /** Safari só libera o som depois de tocar algo dentro do gesto: um buffer mudo basta. */
  function destravar(c: ContextoAudio) {
    try {
      const b = c.createBuffer?.(1, 1, 22050);
      const f = c.createBufferSource?.();
      if (b && f) {
        f.buffer = b;
        f.connect(c.destination);
        f.start(0);
        f.stop(c.currentTime + 0.02);
      }
    } catch {
      // sem suporte: segue
    }
  }

  async function iniciar() {
    try {
      // iOS: som de mídia (não segue a chave de silencioso)
      const sessao = (globalThis.navigator as { audioSession?: { type: string } } | undefined)
        ?.audioSession;
      if (sessao) sessao.type = 'playback';
      ctx = fabrica();
      montarBus(ctx);
      const pronto = ctx.resume();
      destravar(ctx);
      await pronto;
      estado = 'ativo';
    } catch {
      estado = 'bloqueado';
    }
  }

  const motor: MotorAudio = {
    get estado() {
      return estado;
    },
    get mudo() {
      return mudo;
    },
    get vozes() {
      return vozes.length;
    },
    get contexto() {
      return ctx;
    },
    get saidaFinal() {
      return saidaFinal;
    },
    get abrigo() {
      return abrigo;
    },
    retomar() {
      if (!ctx) return;
      if (ctx.state && ctx.state !== 'running') void ctx.resume().catch(() => undefined);
      destravar(ctx);
    },
    ativar() {
      if (estado !== 'inativo') return ativando ?? Promise.resolve();
      if (!ativando) ativando = iniciar();
      return ativando;
    },
    tocar(desenho, op = {}) {
      if (estado !== 'ativo' || mudo || !ctx || !grupos) return false;
      const alta = op.prioridade === 'alta';
      // vozes presas (o aviso de fim não chegou): libera as vagas
      const t = agora();
      for (let i = vozes.length - 1; i >= 0; i--) {
        const v = vozes[i];
        if (v.alta || t - v.inicio < VIDA_MAXIMA_VOZ_MS) continue;
        encerrar(v);
        try {
          v.fonte.stop();
        } catch {
          // já parada
        }
      }
      // o sistema suspendeu o áudio (iPhone): retoma junto com o som novo
      if (ctx.state && ctx.state !== 'running') void ctx.resume().catch(() => undefined);
      if (vozes.length >= maxVozes) {
        const antiga = vozes.findIndex((v) => !v.alta);
        if (antiga < 0) return false;
        const voz = vozes[antiga];
        encerrar(voz);
        try {
          voz.fonte.stop();
        } catch {
          // já parada
        }
      }
      const g = op.grupo ?? 'efeitos';
      const l = op.lugar;
      let destino: NoAudio = grupos[g];
      let extra: Partial<Voz> = {};
      if (l === 'fora') {
        if (foras) destino = foras[g].entrada;
      } else if (l) {
        const par = montarPar(g, l);
        if (par) {
          destino = par.entrada!;
          extra = par;
        }
      }
      const fonte = desenho(ctx, destino);
      const voz: Voz = { fonte, alta, inicio: t, ...extra };
      if (voz.lugar) cruzar(voz, true);
      fonte.onended = () => encerrar(voz);
      vozes.push(voz);
      return true;
    },
    alternarMudo() {
      mudo = !mudo;
      if (mestre) mestre.gain.value = mudo ? 0 : volumeGeral;
      return mudo;
    },
    definirAbafado(abafado) {
      if (filtroAbafado) filtroAbafado.frequency.value = abafado ? 600 : 20000;
    },
    definirAbrigo(e, d) {
      dentro = d ?? null;
      const mudou = e !== abrigo;
      abrigo = e;
      if (ctx && foras && mudou) for (const g of GRUPOS) abafarPara(foras[g], e, ctx.currentTime);
      // a região pode ter mudado mesmo com o estado igual: revê as vozes com lugar
      for (const v of vozes) cruzar(v, false);
      for (const v of fixas) cruzar(v, false);
      if (mudou) for (const f of ouvintes) f(e);
    },
    saidaComLugar(g, l) {
      if (!ctx || !grupos || !foras) return null;
      if (l === 'fora') return { no: foras[g].entrada, soltar: () => {} };
      const par = montarPar(g, l);
      if (!par) return null;
      const fixa = { fonte: null as unknown as FonteAudio, alta: true, inicio: agora(), ...par } as Voz;
      cruzar(fixa, true);
      fixas.push(fixa);
      return {
        no: fixa.entrada!,
        soltar() {
          const i = fixas.indexOf(fixa);
          if (i < 0) return;
          fixas.splice(i, 1);
          for (const n of [fixa.entrada, fixa.perto, fixa.fora])
            try {
              n?.disconnect();
            } catch {
              // já desligado
            }
        },
      };
    },
    alvoAbrigo() {
      const a = ABRIGO[abrigo];
      return { corteHz: a.corte, ganhoDb: a.db, chuvaCorteHz: a.chuvaCorte, chuvaGanhoDb: a.chuvaDb };
    },
    ouvirAbrigo(f) {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    atualizar(agoraS) {
      if (agoraS - revistoEm < REVER_LUGAR_S) return;
      revistoEm = agoraS;
      for (const v of vozes) if (typeof v.lugar === 'function') cruzar(v, false);
      for (const v of fixas) if (typeof v.lugar === 'function') cruzar(v, false);
    },
    ladoDe(l) {
      if (!l) return 'normal';
      if (l === 'fora') return abrigo === 'fora' ? 'normal' : 'fora';
      if (abrigo === 'fora') return 'normal';
      return ladoDoPonto(pontoDe(l)) ? 'fora' : 'dentro';
    },
    definirVolume(alvo, v) {
      const x = Math.max(0, Math.min(1, Number.isFinite(v) ? v : 1));
      if (alvo === 'geral') {
        volumeGeral = x;
        if (mestre) mestre.gain.value = mudo ? 0 : x;
        return;
      }
      volumes[alvo] = x;
      if (grupos) grupos[alvo].gain.value = ganhosGrupo[alvo] * x;
    },
  };
  return motor;
}
