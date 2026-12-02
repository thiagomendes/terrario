import { describe, expect, it, vi } from 'vitest';
import { criarMotorAudio } from '../../src/audio/motor';
import { perfilDoSom, SONS_NOVOS_019, tocarSom } from '../../src/audio/sons';
import {
  EVENTO_SOM_INTERFACE,
  SONS_INTERFACE,
  ehSomInterface,
  tocarSomInterface,
} from '../../src/audio/somInterface';
import { ContextoFalso, FonteFalsa, NoFalso } from '../audio/falso';

/**
 * Spec 041 (B7 da revisão): a campainha da porta do "Brincar junto", o "dim-dom" feito em código.
 * Ela é um som de interface (a tela pede pela janela, a cena toca), curta, macia e nunca mais
 * alta que o golpe de um bloco.
 */
class Osc extends FonteFalsa {
  type = '';
  frequency = { value: 0 };
}
class Ctx extends ContextoFalso {
  sampleRate = 8000;
  createOscillator() {
    return new Osc();
  }
  createBiquadFilter() {
    return Object.assign(new NoFalso(), { type: '', frequency: { value: 0 }, Q: { value: 0 } });
  }
  createBuffer(_c: number, n: number) {
    const d = new Float32Array(n);
    return { getChannelData: () => d };
  }
  createBufferSource() {
    return Object.assign(new FonteFalsa(), { buffer: null, loop: false, playbackRate: { value: 1 } });
  }
}

describe('a campainha da porta (spec 041)', () => {
  it('é um som de interface, da família dos sons novos', () => {
    expect(SONS_INTERFACE).toContain('dimDom');
    expect(ehSomInterface('dimDom')).toBe(true);
    expect(SONS_NOVOS_019).toContain('dimDom');
  });

  it('toca curta e macia, abaixo do golpe de bloco', async () => {
    const m = criarMotorAudio(() => new Ctx() as never);
    await m.ativar();
    const p = tocarSom(m, 'dimDom');
    expect(p).not.toBeNull();
    expect(p!.duracao).toBeLessThan(2);
    expect(perfilDoSom('dimDom', 'pedra').ganho).toBeLessThanOrEqual(perfilDoSom('golpe', 'pedra').ganho);
  });

  it('a tela pede a campainha pela janela (a cena é quem toca)', () => {
    const alvo = new EventTarget();
    const pedidos: unknown[] = [];
    alvo.addEventListener(EVENTO_SOM_INTERFACE, (e) => pedidos.push((e as CustomEvent).detail));
    vi.stubGlobal('window', alvo);
    vi.stubGlobal('CustomEvent', class extends Event {
      detail: unknown;
      constructor(t: string, o?: { detail?: unknown }) {
        super(t);
        this.detail = o?.detail;
      }
    });
    tocarSomInterface('dimDom');
    vi.unstubAllGlobals();
    expect(pedidos).toEqual(['dimDom']);
  });
});
