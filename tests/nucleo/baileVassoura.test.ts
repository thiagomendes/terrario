import { afterAll, describe, expect, it } from 'vitest';
import '../../src/temas/todos';
import { obterTema } from '../../src/temas';
import { criarNucleo, INTERVALO_APARENCIA, type Nucleo } from '../../src/nucleo/nucleo';
import { definirEstiloMundo, ESTILO_PADRAO } from '../../src/world/chunk';
import { limparPovoados } from '../../src/world/povoado';
import { PASSO, type Comando, type EventoNucleo } from '../../src/nucleo/protocolo';
import { VERSAO_REDE } from '../../src/rede/protocolo';
import { sanear } from '../../src/nucleo/saneamento';
import { criarJogador, passoFisica, VEL_ANDAR, type ComandoMovimento, type Solido } from '../../src/player/fisica';

/**
 * Spec 027, parte 3 (T32): a vassoura-patinete no núcleo. Pegar e guardar são do aparelho (como o
 * skate da Vila: a aparência com `vassoura`, sem comando novo); o núcleo só passa a vassoura
 * adiante na Noite das Fantasias e a tira nos outros mundos, e a varinha não age com ela. O
 * deslize é só do aparelho: na pedrinha, correndo, a posição que vai ao núcleo nunca fica mais de
 * 0,3 bloco à frente da que ele já tem (nada de teletransporte). No aparelho e na nuvem.
 */
const BAILE = obterTema('noite-das-fantasias').mundo;
const SEMENTE = 1337;
afterAll(() => {
  definirEstiloMundo(ESTILO_PADRAO);
  limparPovoados();
});

function abrir(baile: boolean, confiar: boolean): Nucleo {
  definirEstiloMundo(baile ? BAILE : ESTILO_PADRAO);
  limparPovoados();
  const n = criarNucleo({ semente: SEMENTE, modo: 'criativo', versaoMundo: 2, confiarNoCliente: confiar, dono: 'ana' });
  n.conectar('ana', { perfil: { apelido: 'ana', aparencia: {} } });
  n.conectar('bia', { perfil: { apelido: 'bia', aparencia: {} } });
  return n;
}
/** A aparência de cada um como a Bia recebeu por último (os perfis do quadro dela). */
let vistosPelaBia: Record<string, Record<string, unknown>> = {};
function passos(n: Nucleo, k = 1): Map<string, EventoNucleo[]> {
  const r = new Map<string, EventoNucleo[]>();
  for (let i = 0; i < k; i++) {
    n.passo();
    for (const [q, f] of n.quadros()) {
      r.set(q, [...(r.get(q) ?? []), ...(f.eventos ?? [])]);
      if (q === 'bia' && f.perfis)
        vistosPelaBia = Object.fromEntries(Object.entries(f.perfis).map(([id, p]) => [id, p.aparencia]));
    }
  }
  return r;
}
/** A aparência como o aparelho manda (saneada, como o servidor faz), e a janela de 0,5 s passa. */
function mandar(n: Nucleo, quem: string, aparencia: Record<string, unknown>): void {
  const c = sanear({ t: 'aparencia', aparencia });
  expect(c).not.toBeNull();
  n.comando(quem, c as Comando);
  passos(n, Math.ceil(INTERVALO_APARENCIA / PASSO) + 2);
}
const aparenciaDe = (n: Nucleo, quem: string) => n.estado.jogadores.get(quem)!.perfil.aparencia;

describe('spec 027 (parte 3, T32): a vassoura no núcleo', () => {
  it('a rede é a 23 (a parte 3 inteira, numa publicação só)', () => {
    expect(VERSAO_REDE).toBe(23);
  });

  for (const confiar of [true, false]) {
    const onde = confiar ? 'aparelho' : 'nuvem';
    it(`na Noite das Fantasias, a vassoura chega aos amigos; guardar também (${onde})`, () => {
      const n = abrir(true, confiar);
      passos(n, 2);
      mandar(n, 'ana', { nome: 'Ana', vassoura: true });
      expect(aparenciaDe(n, 'ana').vassoura).toBe(true);
      expect(vistosPelaBia.ana?.vassoura).toBe(true);
      mandar(n, 'ana', { nome: 'Ana' });
      expect('vassoura' in aparenciaDe(n, 'ana')).toBe(false);
      expect(vistosPelaBia.ana).toMatchObject({ nome: 'Ana' });
      expect('vassoura' in vistosPelaBia.ana).toBe(false);
    });

    it(`nos outros mundos, a vassoura sai (no comando e na entrada) (${onde})`, () => {
      const n = abrir(false, confiar);
      passos(n, 2);
      mandar(n, 'ana', { nome: 'Ana', vassoura: true });
      expect(aparenciaDe(n, 'ana')).toMatchObject({ nome: 'Ana' });
      expect('vassoura' in aparenciaDe(n, 'ana')).toBe(false);
      n.conectar('caio', { perfil: { apelido: 'caio', aparencia: { nome: 'Caio', vassoura: true } } });
      expect('vassoura' in aparenciaDe(n, 'caio')).toBe(false);
      expect(aparenciaDe(n, 'caio')).toMatchObject({ nome: 'Caio' });
    });

    it(`pegar e devolver na hora (dois toques seguidos, ou descer e pegar): vale o último (${onde})`, () => {
      const n = abrir(true, confiar);
      passos(n, 2);
      mandar(n, 'ana', { nome: 'Ana', vassoura: true });
      // devolveu e pegou de novo antes da janela de 0,5 s: o núcleo e os amigos ficam com a vassoura
      for (const a of [{ nome: 'Ana' }, { nome: 'Ana', vassoura: true }]) n.comando('ana', sanear({ t: 'aparencia', aparencia: a }) as Comando);
      passos(n, Math.ceil(INTERVALO_APARENCIA / PASSO) + 2);
      expect(aparenciaDe(n, 'ana').vassoura).toBe(true);
      expect(vistosPelaBia.ana?.vassoura).toBe(true);
      // devolveu: fica sem
      n.comando('ana', sanear({ t: 'aparencia', aparencia: { nome: 'Ana' } }) as Comando);
      passos(n, Math.ceil(INTERVALO_APARENCIA / PASSO) + 2);
      expect('vassoura' in aparenciaDe(n, 'ana')).toBe(false);
      // pegou, devolveu e pegou e devolveu de novo, tudo na hora: fica sem
      n.comando('ana', sanear({ t: 'aparencia', aparencia: { nome: 'Ana', vassoura: true } }) as Comando);
      n.comando('ana', sanear({ t: 'aparencia', aparencia: { nome: 'Ana' } }) as Comando);
      n.comando('ana', sanear({ t: 'aparencia', aparencia: { nome: 'Ana', vassoura: true } }) as Comando);
      n.comando('ana', sanear({ t: 'aparencia', aparencia: { nome: 'Ana' } }) as Comando);
      passos(n, Math.ceil(INTERVALO_APARENCIA / PASSO) + 2);
      expect('vassoura' in aparenciaDe(n, 'ana')).toBe(false);
      expect('vassoura' in vistosPelaBia.ana).toBe(false);
    });

    it(`de Bruxinha na vassoura, a varinha não faz florzinha; guardada, faz (${onde})`, () => {
      const n = abrir(true, confiar);
      passos(n, 2);
      const bruxa = { fantasia: { id: 'bruxinha-festa', cor: 0 } };
      const j = n.estado.jogadores.get('ana')!;
      const toque = () => {
        n.comando('ana', { t: 'baile', a: 'varinha', x: j.tel.x + 1, y: j.tel.y, z: j.tel.z } as unknown as Comando);
        const evs = passos(n, 14);
        return (evs.get('ana') ?? []).some((e) => e.e === 'baileFlor');
      };
      mandar(n, 'ana', { ...bruxa, vassoura: true });
      expect(toque()).toBe(false);
      mandar(n, 'ana', bruxa);
      expect(toque()).toBe(true);
    });
  }
});

describe('spec 027 (parte 3, T32): o deslize e a distância até o núcleo', () => {
  /**
   * A criança anda (e corre) com a vassoura, a física do aparelho a 60 quadros por segundo, e a
   * posição vai ao núcleo da nuvem a cada passo dele (20 por segundo), como a tela manda. Mede o
   * quanto o aparelho fica à frente da posição que o núcleo já aceitou, logo antes de cada envio.
   */
  function passear(naPista: boolean, correr: boolean) {
    const n = abrir(true, false);
    passos(n, 2);
    const ana = n.estado.jogadores.get('ana')!;
    const y0 = Math.floor(ana.tel.y);
    const chao: Solido = (_x, y) => y < y0;
    const deslize: ComandoMovimento['deslize'] = { pista: () => naPista };
    const j = criarJogador(ana.tel.x, y0, ana.tel.z);
    j.noChao = true;
    let maior = 0;
    let teleportes = 0;
    const cmd: ComandoMovimento = { frente: 1, direita: 0, pular: false, correr, yaw: 0.4, deslize };
    for (let q = 0; q < 60 * 4; q++) {
      // 2,5 s andando e o resto solto (o embalo desliza)
      passoFisica(j, { ...cmd, frente: q < 150 ? 1 : 0 }, 1 / 60, chao);
      if (q % 3 !== 2) continue;
      maior = Math.max(maior, Math.hypot(j.x - ana.tel.x, j.z - ana.tel.z));
      n.comando('ana', {
        t: 'jogador',
        x: j.x,
        y: j.y,
        z: j.z,
        yaw: 0,
        pitch: 0,
        olhos: j.y + 1.62,
        noChao: j.noChao,
        voando: false,
        vel: VEL_ANDAR,
        correndo: correr,
        submerso: false,
        quedas: [],
        pulos: 0,
        golpes: 0,
        slot: 0,
      } as Comando);
      const evs = passos(n, 1);
      teleportes += (evs.get('ana') ?? []).filter((e) => e.e === 'teleporte').length;
      // o núcleo aceitou exatamente a posição do aparelho
      expect(Math.hypot(ana.tel.x - j.x, ana.tel.z - j.z)).toBeLessThan(1e-9);
    }
    return { maior, teleportes };
  }

  it('na pedrinha, correndo e deslizando: no máximo 0,3 bloco à frente do núcleo, sem teletransporte', () => {
    const r = passear(true, true);
    expect(r.teleportes).toBe(0);
    expect(r.maior).toBeLessThanOrEqual(0.3);
    expect(r.maior).toBeGreaterThan(0.15);
  });

  it('a medida separa: correndo fora da pedrinha, o aparelho passa dos 0,3 (a pé, sem vassoura, também)', () => {
    expect(passear(false, true).maior).toBeGreaterThan(0.3);
  });
});
