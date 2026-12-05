import { describe, expect, it, beforeEach } from 'vitest';
import { ABRIGO, criarMotorAudio } from '../../src/audio/motor';
import { GRUPOS_MATERIAL } from '../../src/audio/materiais';
import {
  EVENTOS_SOM,
  AMPLITUDE_TOM,
  AMPLITUDE_VOLUME,
  DURACAO_MAXIMA_SOM,
  GANHO_MAXIMO_AMBIENTE,
  CALAR_NATUREZA_DB,
  ganhoCalar,
  ganhoCalarNatureza,
  iniciarAmbiente,
  perfilDoSom,
  reiniciarVariacao,
  tocarSom,
  comecarEParar,
} from '../../src/audio/sons';
import { GANHO_TRILHA_GRAVADA } from '../../src/audio/trilha';
import { ContextoFalso, FonteFalsa, NoFalso } from './falso';

class ContextoSom extends ContextoFalso {
  sampleRate = 8000;
  fontes: FonteFalsa[] = [];
  filtros: (NoFalso & { type: string; frequency: { value: number } })[] = [];
  createOscillator() {
    const o = Object.assign(new FonteFalsa(), { type: '', frequency: { value: 0 } });
    this.fontes.push(o);
    return o;
  }
  createBiquadFilter() {
    const f = Object.assign(new NoFalso(), { type: '', frequency: { value: 0 }, Q: { value: 0 } });
    this.filtros.push(f);
    return f;
  }
  createBuffer(_c: number, n: number) {
    const d = new Float32Array(n);
    return { getChannelData: () => d };
  }
  createBufferSource() {
    const f = Object.assign(new FonteFalsa(), { buffer: null as unknown, loop: false });
    this.fontes.push(f);
    return f;
  }
}

async function motorAtivo() {
  const ctx = new ContextoSom();
  const motor = criarMotorAudio(() => ctx as never);
  await motor.ativar();
  return { ctx, motor };
}

beforeEach(() => reiniciarVariacao(42));

describe('tocarSom', () => {
  it('cria ao menos uma voz para cada evento', async () => {
    for (const ev of EVENTOS_SOM) {
      const { motor } = await motorAtivo();
      const antes = motor.vozes;
      const par = tocarSom(motor, ev, 'madeira');
      expect(par, ev).not.toBeNull();
      expect(motor.vozes, ev).toBe(antes + 1);
    }
  });

  it('não cria voz nem lança com motor inativo', () => {
    const motor = criarMotorAudio(() => new ContextoSom() as never);
    expect(tocarSom(motor, 'golpe')).toBeNull();
    expect(motor.vozes).toBe(0);
  });
});

describe('perfilDoSom', () => {
  it('é distinto entre os 6 grupos nos eventos de material', () => {
    for (const ev of ['golpe', 'quebra', 'colocar', 'passo', 'pulo', 'aterrissagem'] as const) {
      const chaves = GRUPOS_MATERIAL.map((g) => {
        const p = perfilDoSom(ev, g);
        return `${p.frequencia}|${p.filtroHz}`;
      });
      expect(new Set(chaves).size, ev).toBe(6);
    }
  });

  it('cristal ressoa mais agudo que a pedra', () => {
    for (const ev of ['golpe', 'quebra', 'colocar'] as const) {
      expect(perfilDoSom(ev, 'cristal').frequencia).toBeGreaterThan(
        perfilDoSom(ev, 'pedra').frequencia * 3,
      );
    }
  });
});

describe('variação e mistura', () => {
  it('chamadas seguidas variam e ficam nos limites do perfil', async () => {
    const { motor } = await motorAtivo();
    const perfil = perfilDoSom('golpe', 'pedra');
    let anterior = -1;
    const vistas = new Set<number>();
    for (let i = 0; i < 20; i++) {
      const p = tocarSom(motor, 'golpe', 'pedra')!;
      expect(p.variacao).not.toBe(anterior);
      anterior = p.variacao;
      vistas.add(p.variacao);
      expect(p.ganho).toBeGreaterThanOrEqual(perfil.ganho * (1 - AMPLITUDE_VOLUME) - 1e-9);
      expect(p.ganho).toBeLessThanOrEqual(perfil.ganho * (1 + AMPLITUDE_VOLUME) + 1e-9);
      expect(p.frequencia).toBeGreaterThan(perfil.frequencia * (1 - AMPLITUDE_TOM * 2));
      expect(p.frequencia).toBeLessThan(perfil.frequencia * (1 + AMPLITUDE_TOM * 2));
    }
    expect(vistas.size).toBeGreaterThan(1);
  });

  it('passo é mais baixo que golpe e todo ganho e duração são válidos', async () => {
    const { motor } = await motorAtivo();
    for (const g of GRUPOS_MATERIAL) {
      expect(perfilDoSom('passo', g).ganho).toBeLessThan(perfilDoSom('golpe', g).ganho);
    }
    for (const ev of EVENTOS_SOM) {
      for (const g of GRUPOS_MATERIAL) {
        const p = tocarSom(motor, ev, g)!;
        expect(p.ganho).toBeGreaterThan(0);
        expect(p.ganho).toBeLessThanOrEqual(1);
        expect(p.duracao).toBeGreaterThan(0);
        expect(p.duracao).toBeLessThan(DURACAO_MAXIMA_SOM);
      }
    }
  });
});

describe('iniciarAmbiente', () => {
  it('cria uma voz persistente com ganho mestre limitado e para tudo', async () => {
    const { ctx, motor } = await motorAtivo();
    const antes = ctx.gains.length;
    let agendar: (() => void) | null = null;
    const relogio = {
      setInterval: (f: () => void) => {
        agendar = f;
        return 1;
      },
      clearInterval: () => {
        agendar = null;
      },
    };
    const amb = iniciarAmbiente(motor, relogio);
    expect(motor.vozes).toBe(1);
    const mestre = ctx.gains[antes];
    expect(mestre.gain.value).toBeLessThanOrEqual(GANHO_MAXIMO_AMBIENTE);
    expect(mestre.gain.value).toBeGreaterThan(0);
    // o agendador cria notas e bichos sem novas vozes no motor
    ctx.currentTime = 10;
    agendar!();
    expect(motor.vozes).toBe(1);
    amb.definirNoite(1);
    ctx.currentTime = 20;
    agendar!();
    amb.parar();
    expect(agendar).toBeNull();
    expect(motor.vozes).toBe(0);
    expect(ctx.fontes.every((f) => f.parada)).toBe(true);
  });

  it('o show da Vila Neon cala a trilha e baixa a natureza (vento e bichos), sem tocar no "Natureza"', async () => {
    const { ctx, motor } = await motorAtivo();
    const antes = ctx.gains.length;
    const amb = iniciarAmbiente(motor, { setInterval: () => 1, clearInterval: () => {} });
    const mestre = ctx.gains[antes];
    const busNatureza = ctx.gains[antes + 1];
    // a natureza passa pelo abafador de dentro de casa (spec 040: passa-baixa e ganho, abertos
    // fora de casa) e por um nó só dela antes do mestre (o eco dela também)
    const filtro = busNatureza.conectados[0] as NoFalso & { frequency: { value: number } };
    expect(filtro.frequency.value).toBe(20000);
    const abaf = filtro.conectados[0] as NoFalso;
    expect(abaf.gain.value).toBe(1);
    expect(abaf.conectados).toHaveLength(1);
    const nat = abaf.conectados[0] as NoFalso;
    expect(nat).not.toBe(mestre);
    expect(nat.conectados).toContain(mestre);
    expect(nat.gain.value).toBe(1);
    amb.definirCalarNatureza(1);
    expect(nat.gain.value).toBeCloseTo(ganhoCalarNatureza(1), 9);
    expect(20 * Math.log10(nat.gain.value)).toBeCloseTo(-CALAR_NATUREZA_DB, 9);
    // o volume da natureza (Configurações) segue valendo por cima
    amb.definirVolumes(0.6, 0.5);
    expect(busNatureza.gain.value).toBeCloseTo(0.8 * 0.5, 9);
    amb.definirCalarNatureza(0);
    expect(nat.gain.value).toBe(1);
    // a trilha: o calar de sempre (e a natureza não junto)
    amb.definirCalar(1);
    expect(ctx.gains.some((g) => Math.abs(g.gain.value - ganhoCalar(1)) < 1e-9)).toBe(true);
    expect(nat.gain.value).toBe(1);
    amb.parar();
  });

  it('dentro de casa a natureza e a chuva abafam pelos números delas, e a trilha não (spec 040)', async () => {
    const { ctx, motor } = await motorAtivo();
    const antes = ctx.gains.length;
    const filtrosAntes = ctx.filtros.length;
    const amb = iniciarAmbiente(motor, { setInterval: () => 1, clearInterval: () => {} });
    const busNatureza = ctx.gains[antes + 1];
    const passaBaixas = ctx.filtros.slice(filtrosAntes).filter((f) => f.type === 'lowpass');
    // o da natureza (logo depois do bus) e o da chuva
    const fNat = busNatureza.conectados[0] as (typeof passaBaixas)[number];
    expect(passaBaixas).toContain(fNat);
    const gNat = fNat.conectados[0] as NoFalso;
    const fChuva = passaBaixas.find((f) => f !== fNat)!;
    expect(fChuva).toBeDefined();
    const gChuva = fChuva.conectados[0] as NoFalso;
    // a chuva vai pelo bus próprio até o mesmo calar da natureza (e o eco dela)
    const busChuva = gChuva.conectados[0] as NoFalso;
    const calarNat = gNat.conectados[0];
    expect(busChuva.conectados).toContain(calarNat);
    const db = (g: NoFalso) => 20 * Math.log10(g.gain.value);
    // fora: transparente
    expect(fNat.frequency.value).toBe(20000);
    expect(fChuva.frequency.value).toBe(20000);
    expect(gNat.gain.value).toBeCloseTo(1, 9);
    expect(gChuva.gain.value).toBeCloseTo(1, 9);
    const outros = ctx.gains.slice(antes).filter((g) => g !== gNat && g !== gChuva);
    const valores = outros.map((g) => g.gain.value);
    motor.definirAbrigo('aberto');
    expect(fNat.frequency.value).toBe(1800);
    expect(db(gNat)).toBeCloseTo(-6, 6);
    expect(fChuva.frequency.value).toBe(4000);
    expect(db(gChuva)).toBeCloseTo(ABRIGO.aberto.chuvaDb, 6);
    motor.definirAbrigo('fechado');
    expect(fNat.frequency.value).toBe(1000);
    expect(db(gNat)).toBeCloseTo(-9, 6);
    expect(fChuva.frequency.value).toBe(2500);
    expect(db(gChuva)).toBeCloseTo(ABRIGO.fechado.chuvaDb, 6);
    // a trilha (e todo o resto do ambiente) não mudou (D2)
    expect(outros.map((g) => g.gain.value)).toEqual(valores);
    // o volume da natureza vale também para a chuva
    amb.definirVolumes(0.6, 0.5);
    expect(busChuva.gain.value).toBeCloseTo(0.8 * 0.5, 9);
    motor.definirAbrigo('fora');
    expect(fNat.frequency.value).toBe(20000);
    expect(gChuva.gain.value).toBeCloseTo(1, 9);
    // depois de parar, o abrigo não mexe mais nos nós dele
    amb.parar();
    motor.definirAbrigo('fechado');
    expect(fNat.frequency.value).toBe(20000);
  });

  it('o ambiente que começa já dentro de casa nasce abafado (spec 040)', async () => {
    const { ctx, motor } = await motorAtivo();
    motor.definirAbrigo('fechado');
    const antes = ctx.gains.length;
    const filtrosAntes = ctx.filtros.length;
    const amb = iniciarAmbiente(motor, { setInterval: () => 1, clearInterval: () => {} });
    const busNatureza = ctx.gains[antes + 1];
    const fNat = busNatureza.conectados[0] as (typeof ctx.filtros)[number];
    expect(ctx.filtros.slice(filtrosAntes)).toContain(fNat);
    expect(fNat.frequency.value).toBe(1000);
    amb.parar();
  });

  it('sobrevive ao estouro do limite de vozes (prioridade alta)', async () => {
    const { ctx, motor } = await motorAtivo();
    const antes = ctx.fontes.length;
    const amb = iniciarAmbiente(motor);
    const fontesAmbiente = ctx.fontes.slice(antes);
    expect(fontesAmbiente.length).toBeGreaterThan(0);
    for (let i = 0; i < 15; i++) tocarSom(motor, 'golpe', 'pedra');
    expect(motor.vozes).toBeLessThanOrEqual(12);
    expect(fontesAmbiente.every((f) => !f.parada)).toBe(true);
    amb.parar();
  });

  it('com motor inativo não cria nada nem lança', () => {
    const motor = criarMotorAudio(() => new ContextoSom() as never);
    const amb = iniciarAmbiente(motor);
    expect(motor.vozes).toBe(0);
    expect(() => amb.parar()).not.toThrow();
  });
});

describe('trilha adaptativa', () => {
  it('troca de paleta por contexto e agenda pulso no perigo e gotas na caverna', async () => {
    const { ctx, motor } = await motorAtivo();
    let agendar: (() => void) | null = null;
    const amb = iniciarAmbiente(motor, {
      setInterval: (f: () => void) => {
        agendar = f;
        return 1;
      },
      clearInterval: () => undefined,
    });
    expect(amb.contexto).toBe('dia');
    amb.definirContexto('perigo');
    expect(amb.contexto).toBe('perigo');
    const antes = ctx.fontes.length;
    ctx.currentTime = 5;
    agendar!();
    expect(ctx.fontes.length).toBeGreaterThan(antes);
    amb.definirContexto('caverna');
    ctx.currentTime = 9;
    agendar!();
    amb.parar();
    expect(ctx.fontes.every((f) => f.parada)).toBe(true);
  });
});

describe('nenhum som fica preso (grilo contínuo)', () => {
  it('hora inválida: a fonte nem começa', () => {
    const f = new FonteFalsa();
    comecarEParar(f, Number.NaN, 1);
    expect(f.iniciada).toBe(false);
    comecarEParar(f, 1, Number.NaN);
    expect(f.iniciada).toBe(false);
  });
  it('se o parar agendado falhar, a fonte para e desliga na hora', () => {
    const f = new FonteFalsa();
    let tentativas = 0;
    f.stop = (t?: number) => {
      tentativas++;
      if (t !== undefined) throw new Error('recusado');
      f.parada = true;
    };
    comecarEParar(f, 0, 0.5);
    expect(f.iniciada).toBe(true);
    expect(f.parada).toBe(true);
    expect(tentativas).toBe(2);
  });
});

describe('sons do campo (Rancho Alegre)', () => {
  it('galo, mugido, cigarra e sapo: curtos, na hora certa, nunca em laço e parados no fim', async () => {
    const { definirTemaAtivo } = await import('../../src/temas/ativo');
    const { obterTema, TEMA_PADRAO } = await import('../../src/temas');
    await import('../../src/temas/todos');
    definirTemaAtivo(obterTema('rancho-alegre'));
    try {
      const { ctx, motor } = await motorAtivo();
      let agendar: (() => void) | null = null;
      const amb = iniciarAmbiente(motor, {
        setInterval: (f: () => void) => {
          agendar = f;
          return 1;
        },
        clearInterval: () => undefined,
      });
      const lacos = ctx.fontes.filter((f) => (f as { loop?: boolean }).loop).length;
      const tipos = new Set<string>();
      // um dia inteiro, de 0,2 em 0,2 s, passando pela madrugada, manhã, tarde e noite
      for (let i = 0; i < 6000; i++) {
        const h = (i / 6000 + 0.2) % 1;
        amb.definirHora(h);
        amb.definirNoite(h < 0.24 || h > 0.78 ? 1 : 0);
        ctx.currentTime = i * 0.2;
        agendar!();
      }
      for (const f of ctx.fontes) tipos.add((f as { type?: string }).type ?? '');
      // só o vento e a chuva são contínuos: nenhum som do campo fica em laço
      expect(ctx.fontes.filter((f) => (f as { loop?: boolean }).loop).length).toBe(lacos);
      // cigarra e sapo usam onda quadrada, galo e mugido dente de serra
      expect(tipos.has('square')).toBe(true);
      expect(tipos.has('sawtooth')).toBe(true);
      amb.parar();
      expect(ctx.fontes.every((f) => f.parada)).toBe(true);
    } finally {
      definirTemaAtivo(obterTema(TEMA_PADRAO));
    }
  });

  it('nos outros temas nada muda (sem sons do campo)', async () => {
    const { obterTema, temasDisponiveis } = await import('../../src/temas');
    await import('../../src/temas/todos');
    for (const id of temasDisponiveis())
      if (id !== 'rancho-alegre') expect(obterTema(id).natureza.roca, id).toBeUndefined();
  });
});

describe('troca em cruz com a trilha gravada (spec 019)', () => {
  it('dá a saída da gravada e, com a sintetizada em 0, para de agendar notas', async () => {
    const { ctx, motor } = await motorAtivo();
    let agendar: (() => void) | null = null;
    const amb = iniciarAmbiente(motor, {
      setInterval: (f: () => void) => {
        agendar = f;
        return 1;
      },
      clearInterval: () => undefined,
    });
    const saida = amb.saidaTrilha();
    expect(saida).not.toBeNull();
    amb.definirVolumes(0.6, 1);
    // a gravada leva o mesmo volume de "Música" (0,6 × 0,6 × ganho único)
    expect((saida!.destino as NoFalso).gain.value).toBeCloseTo(0.36 * GANHO_TRILHA_GRAVADA, 6);
    amb.definirVolumes(0.3, 1);
    expect((saida!.destino as NoFalso).gain.value).toBeCloseTo(0.18 * GANHO_TRILHA_GRAVADA, 6);
    amb.definirContexto('perigo');
    ctx.currentTime = 1;
    agendar!();
    const comNotas = ctx.fontes.length;
    amb.definirSintetizada(0, 2);
    // durante a rampa ainda toca
    ctx.currentTime = 2;
    agendar!();
    expect(ctx.fontes.length).toBeGreaterThan(comNotas);
    // depois dela, nenhuma nota nova da trilha (os bichos seguem no barramento da natureza)
    ctx.currentTime = 4;
    agendar!();
    const depois = ctx.fontes.filter((f) => !('loop' in f)).length;
    for (let t = 4; t < 30; t += 0.2) {
      ctx.currentTime = t;
      amb.definirNoite(0);
      agendar!();
    }
    const osc = ctx.fontes.filter((f) => !('loop' in f));
    // só pássaros (2 a 5 tons cada) entraram: nada de acordes de 2 osciladores por nota
    expect(osc.length - depois).toBeLessThan(80);
    // e volta se a gravada falhar
    amb.definirSintetizada(1, 1);
    const antesVolta = ctx.fontes.length;
    ctx.currentTime = 31;
    agendar!();
    expect(ctx.fontes.length).toBeGreaterThan(antesVolta);
    amb.parar();
  });

  it('com a gravada no lugar, as gotas da caverna seguem pingando (são ambiente)', async () => {
    const { ctx, motor } = await motorAtivo();
    let agendar: (() => void) | null = null;
    const amb = iniciarAmbiente(motor, {
      setInterval: (f: () => void) => {
        agendar = f;
        return 1;
      },
      clearInterval: () => undefined,
    });
    amb.definirContexto('caverna');
    amb.definirSintetizada(0, 0.1);
    ctx.currentTime = 1;
    agendar!();
    const antes = ctx.fontes.length;
    // só as gotas são senoides de 1400 a 1760 Hz (pássaros, bipes e grilos ficam acima)
    const gota = (f: FonteFalsa) => {
      const o = f as FonteFalsa & { type?: string; frequency?: { value: number } };
      return o.type === 'sine' && o.frequency!.value >= 1400 && o.frequency!.value < 1760;
    };
    for (let t = 1; t < 60; t += 0.2) {
      ctx.currentTime = t;
      agendar!();
    }
    expect(ctx.fontes.slice(antes).filter(gota).length).toBeGreaterThan(0);
    amb.parar();
  });
});
