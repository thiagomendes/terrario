import { describe, expect, it } from 'vitest';
import {
  LUGAR_DOS_SONS,
  ladoDoLugar,
  lugarDaRuaGravada,
  lugarDoAmbienteDaFesta,
  lugarDoAmbienteVila,
  lugarDoAmigo,
  lugarDoBicho,
  lugarDoBloco,
  lugarDoPonto,
  lugarDoTrovao,
  lugarDoVeiculo,
} from '../../src/audio/lugarDosSons';
import { criarMotorAudio, type MotorAudio } from '../../src/audio/motor';
import { tocarSom, observarSons } from '../../src/audio/sons';
import { tocarSomDoBloco } from '../../src/audio/ligador';
import { Bloco } from '../../src/world/blocks';
import { ContextoFalsoComFiltro, FonteFalsa, espiarLugares, type GanhoComRampa } from './falso';

/**
 * Spec 040 (T05): a auditoria de onde vem cada som. A tabela fica no código, e cada família dela
 * tem a sua função pequena (a `cena.ts` só a chama).
 */
describe('a tabela da auditoria', () => {
  it('cada família da seção 3 da spec, com o lado dela', () => {
    const lado = (pedaco: string) => LUGAR_DOS_SONS.find((f) => f.familia.includes(pedaco))?.lado;
    expect(lado('vento, chuva')).toBe('fora');
    expect(lado('rua gravada')).toBe('fora');
    expect(lado('zonas da Noite das Fantasias')).toBe('fora');
    expect(lado('salas da Vovó')).toBe('normal');
    expect(lado('trovão')).toBe('fora');
    expect(lado('bichos e os moradores')).toBe('ponto');
    expect(lado('amigos')).toBe('ponto');
    expect(lado('show, o público')).toBe('ponto');
    expect(lado('festa da Noite')).toBe('ponto');
    expect(lado('rua e o parque')).toBe('ponto');
    expect(lado('veículos e a obra')).toBe('ponto');
    expect(lado('TV, o disco')).toBe('ponto');
    expect(lado('aparelho de som')).toBe('ponto');
    expect(lado('água da própria criança')).toBe('normal');
    expect(lado('passos, as ações')).toBe('normal');
    // nenhuma família repetida
    expect(new Set(LUGAR_DOS_SONS.map((f) => f.familia)).size).toBe(LUGAR_DOS_SONS.length);
  });

  it('as funções de cada família dão o lado da tabela', () => {
    expect(ladoDoLugar(lugarDoTrovao())).toBe('fora');
    expect(ladoDoLugar(lugarDaRuaGravada())).toBe('fora');
    expect(ladoDoLugar(lugarDoAmbienteDaFesta(false))).toBe('fora');
    expect(ladoDoLugar(lugarDoAmbienteDaFesta(true))).toBe('normal');
    expect(ladoDoLugar(lugarDoAmbienteVila('neon'))).toBe('fora');
    expect(ladoDoLugar(lugarDoAmbienteVila('batida'))).toBe('normal');
    // (o veículo anda na rua: de fora, sem custo por quadro)
    expect(ladoDoLugar(lugarDoVeiculo())).toBe('fora');
    const bicho = { x: 3.2, y: 10, z: -4.7 };
    expect(lugarDoBicho(bicho)).toEqual({ x: 3.2, y: 10.5, z: -4.7 });
    expect(lugarDoBicho(bicho, true)).toBeUndefined();
    expect(lugarDoBicho(undefined)).toBeUndefined();
    expect(lugarDoAmigo(bicho)).toEqual({ x: 3.2, y: 10.5, z: -4.7 });
    expect(lugarDoAmigo(bicho, true)).toBeUndefined();
    expect(lugarDoBloco({ x: 1, y: 2, z: 3 })).toEqual({ x: 1.5, y: 2.5, z: 3.5 });
    expect(lugarDoPonto({ x: 1, z: 2 })).toEqual({ x: 1, z: 2 });
    expect(lugarDoPonto(null)).toBeUndefined();
    expect(ladoDoLugar(undefined)).toBe('normal');
    expect(ladoDoLugar({ x: 0, z: 0 })).toBe('ponto');
  });
});

describe('o lugar passa por todos os caminhos de tocar', () => {
  async function motorAtivo(): Promise<{ motor: MotorAudio; ctx: ContextoFalsoComFiltro }> {
    const ctx = new ContextoFalsoComFiltro();
    const fontes = () => new FonteFalsa();
    Object.assign(ctx, {
      sampleRate: 8000,
      createOscillator: () => Object.assign(fontes(), { type: '', frequency: { value: 0 } }),
      createBuffer: (_c: number, n: number) => {
        const d = new Float32Array(n);
        return { getChannelData: () => d };
      },
      createBufferSource: () => Object.assign(fontes(), { buffer: null, loop: false }),
    });
    const motor = criarMotorAudio(() => ctx as never);
    await motor.ativar();
    return { motor, ctx };
  }

  it('tocarSom e tocarSomDoBloco levam o lugar; o observador dos testes de tela o recebe', async () => {
    const { motor } = await motorAtivo();
    const lugares = espiarLugares(motor as never);
    const vistos: unknown[] = [];
    observarSons((_ev, lugar) => vistos.push(lugar));
    try {
      tocarSom(motor, 'trovao', 'pedra', 'fora');
      tocarSom(motor, 'coleta');
      tocarSomDoBloco(motor, 'colocar', Bloco.TABUAS, 'terra', { x: 1.5, y: 2.5, z: 3.5 });
    } finally {
      observarSons(null);
    }
    expect(lugares).toEqual(['fora', undefined, { x: 1.5, y: 2.5, z: 3.5 }]);
    expect(vistos).toEqual(lugares);
  });

  it('o lado no registro: de fora só com a criança dentro de casa (e o ponto de fora dela)', async () => {
    const { motor } = await motorAtivo();
    const casa = (x: number, _y: number | undefined, z: number) => x >= 0 && x < 5 && z >= 0 && z < 5;
    expect(motor.ladoDe('fora')).toBe('normal');
    expect(motor.ladoDe({ x: 20, z: 0 })).toBe('normal');
    motor.definirAbrigo('aberto', casa);
    expect(motor.ladoDe('fora')).toBe('fora');
    expect(motor.ladoDe({ x: 20, z: 0 })).toBe('fora');
    expect(motor.ladoDe({ x: 2, z: 2 })).toBe('dentro');
    expect(motor.ladoDe(undefined)).toBe('normal');
  });
});

describe('a saída com lugar que dura (o barramento do show)', () => {
  it('cruza com o abrigo como uma voz, não morre com as vozes, e solta quando pedido', async () => {
    const ctx = new ContextoFalsoComFiltro();
    const motor = criarMotorAudio(() => ctx);
    await motor.ativar();
    expect(motor.saidaComLugar('ambiente', 'fora')).not.toBeNull();
    let palco = { x: 50, z: 50 };
    const saida = motor.saidaComLugar('ambiente', () => palco)!;
    const entrada = saida.no as unknown as GanhoComRampa;
    const [perto, fora] = entrada.conectados as GanhoComRampa[];
    // fora de casa: tudo pelo caminho normal
    expect(perto.gain.value).toBe(1);
    expect(fora.gain.value).toBe(0);
    // dentro de casa, o palco longe: pelo caminho de fora (pela rampa)
    const casa = (x: number, _y: number | undefined, z: number) => x < 5 && z < 5;
    motor.definirAbrigo('fechado', casa);
    expect(perto.gain.value).toBe(0);
    expect(fora.gain.value).toBe(1);
    expect(fora.rampa.rampas.at(-1)?.tau).toBeCloseTo(0.17, 9);
    // uma voz que passa pelo barramento acaba: a saída segue de pé
    const f = new FonteFalsa();
    motor.tocar((_c, destino) => {
      f.connect(destino);
      return f;
    });
    f.terminar();
    expect(entrada.desconectado).toBe(false);
    // o ponto que anda é revisto pelo `atualizar`
    palco = { x: 1, z: 1 };
    motor.atualizar(10);
    expect(perto.gain.value).toBe(1);
    expect(fora.gain.value).toBe(0);
    saida.soltar();
    expect(entrada.desconectado).toBe(true);
    // solta, não é mais revista
    palco = { x: 50, z: 50 };
    motor.atualizar(20);
    expect(perto.gain.value).toBe(1);
  });
});
