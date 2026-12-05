import type { ContextoAudio, FonteAudio } from '../../src/audio/motor';

export class NoFalso {
  gain = { value: 1 };
  conectados: unknown[] = [];
  desconectado = false;
  connect(destino: unknown) {
    this.conectados.push(destino);
    return destino;
  }
  disconnect() {
    this.desconectado = true;
  }
}

export class FonteFalsa extends NoFalso implements FonteAudio {
  onended: (() => void) | null = null;
  iniciada = false;
  parada = false;
  start() {
    this.iniciada = true;
  }
  stop() {
    this.parada = true;
  }
  terminar() {
    this.onended?.();
  }
}

export class ContextoFalso implements ContextoAudio {
  destination = { nome: 'destino' };
  currentTime = 0;
  resumeChamadas = 0;
  gains: NoFalso[] = [];
  compressores: NoFalso[] = [];
  constructor(private rejeitarResume = false) {}
  resume() {
    this.resumeChamadas++;
    return this.rejeitarResume ? Promise.reject(new Error('bloqueado')) : Promise.resolve();
  }
  createGain() {
    const g = new NoFalso();
    this.gains.push(g);
    return g;
  }
  createDynamicsCompressor() {
    const c = new NoFalso();
    this.compressores.push(c);
    return c;
  }
}

/**
 * Spec 040: um parâmetro que registra as rampas e cada vez que o valor é posto de uma vez
 * (`value =`), para conferir que a passagem é só por rampa.
 */
export class ParametroFalso {
  private v: number;
  diretos = 0;
  rampas: { alvo: number; t: number; tau: number }[] = [];
  constructor(v: number) {
    this.v = v;
  }
  get value() {
    return this.v;
  }
  set value(x: number) {
    this.diretos++;
    this.v = x;
  }
  setTargetAtTime(alvo: number, t: number, tau: number) {
    this.rampas.push({ alvo, t, tau });
    // (o falso já guarda o alvo como o valor, para os testes lerem onde a rampa vai dar)
    this.v = alvo;
  }
  cancelScheduledValues() {}
  setValueAtTime() {}
}

export class GanhoComRampa extends NoFalso {
  override gain = new ParametroFalso(1) as unknown as { value: number };
  get rampa() {
    return this.gain as unknown as ParametroFalso;
  }
}

export class FiltroFalso extends NoFalso {
  type = 'lowpass';
  frequency = new ParametroFalso(350);
  Q = { value: 1 };
}

/**
 * Spec 040: anota o `lugar` de cada voz que o motor aceitou (o teste de cada módulo de som
 * confere que ele manda o lugar). `undefined`: sem lugar (o da própria criança).
 */
export function espiarLugares(motor: {
  tocar: (d: never, op?: { lugar?: unknown }) => boolean;
}): unknown[] {
  const lugares: unknown[] = [];
  const tocar = motor.tocar.bind(motor);
  motor.tocar = (d, op) => {
    const ok = tocar(d, op);
    if (ok) lugares.push(op?.lugar);
    return ok;
  };
  return lugares;
}

/** O contexto falso com passa-baixa e rampas (spec 040). */
export class ContextoFalsoComFiltro extends ContextoFalso {
  filtros: FiltroFalso[] = [];
  override createGain() {
    const g = new GanhoComRampa();
    this.gains.push(g);
    return g;
  }
  createBiquadFilter() {
    const f = new FiltroFalso();
    this.filtros.push(f);
    return f;
  }
}
