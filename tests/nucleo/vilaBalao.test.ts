import { afterAll, describe, expect, it } from 'vitest';
import '../../src/temas/todos';
import { obterTema } from '../../src/temas';
import { criarNucleo, type Nucleo } from '../../src/nucleo/nucleo';
import { definirEstiloMundo, ESTILO_PADRAO, vilaDoMundo } from '../../src/world/chunk';
import { limparPovoados } from '../../src/world/povoado';
import { sanear } from '../../src/nucleo/saneamento';
import type { Comando, EventoNucleo } from '../../src/nucleo/protocolo';
import { almaMundoVazia } from '../../src/jogo/alma';
import { F_BALOES } from '../../src/jogo/missoesParque';
import { PERTO_DA_FLOR, POVOADO_VILA, VENDEDORA_DE_BALOES } from '../../src/nucleo/vila';

/**
 * O balão de presente da Dona Flor (f6 da Vila Neon) que ficava na mão para sempre (achado pelo
 * filho do dono, 28 nov 2026; o dono: "solta e pega outro"). Soltar (a roda) tira o balão de quem
 * leva, também do que vai salvo com o mundo, e todos veem ele subir; tocar na Dona Flor com a f6
 * já feita e sem balão dá outro, de graça, quantas vezes quiser, sem moedinha nem XP. No aparelho
 * e na nuvem (`confiar: false`).
 */
const VILA = obterTema('vila-neon').mundo;
const SEMENTE = 1337;
afterAll(() => {
  definirEstiloMundo(ESTILO_PADRAO);
  limparPovoados();
});

function tel(x: number, y: number, z: number): Comando {
  return {
    t: 'jogador',
    x,
    y,
    z,
    yaw: 0,
    pitch: 0,
    olhos: y + 1.62,
    noChao: true,
    voando: false,
    vel: 0,
    correndo: false,
    submerso: false,
    quedas: [],
    pulos: 0,
    golpes: 0,
    slot: 0,
  };
}
function abrir(confiar: boolean, quem: string[], extras?: Record<string, unknown>): Nucleo {
  definirEstiloMundo(VILA);
  limparPovoados();
  const n = criarNucleo({
    semente: SEMENTE,
    modo: 'criativo',
    versaoMundo: 2,
    confiarNoCliente: confiar,
    depuracao: true,
    dono: quem[0],
    ...(extras ? { dados: { extras } as never } : {}),
  });
  for (const q of quem) n.conectar(q, { perfil: { apelido: q, aparencia: {} } });
  return n;
}
type Ev = EventoNucleo;
function passos(n: Nucleo, k = 1): Map<string, Ev[]> {
  const r = new Map<string, Ev[]>();
  for (let i = 0; i < k; i++) {
    n.passo();
    for (const [q, f] of n.quadros()) r.set(q, [...(r.get(q) ?? []), ...(f.eventos ?? [])]);
  }
  return r;
}
function ir(n: Nucleo, quem: string, x: number, y: number, z: number): void {
  n.estado.jogadores.get(quem)!.saltoPermitido = true;
  n.comando(quem, tel(x, y, z));
}
const alma = (n: Nucleo, quem: string) => {
  let e = n.estado.almas.get(quem);
  if (!e) n.estado.almas.set(quem, (e = almaMundoVazia()));
  return e;
};
const de = (evs: Map<string, Ev[]>, q: string) => evs.get(q) ?? [];
const moedas = (evs: Ev[]) => evs.reduce((s, e) => s + (e.e === 'alma' ? e.ganho.moedas + e.ganho.xp : 0), 0);
const soltar = { t: 'vila', a: 'soltarBalao' } as unknown as Comando;

describe('o balão de presente da Dona Flor: solta e pega outro', () => {
  it('o comando passa a limpo, sem nada junto', () => {
    expect(sanear({ t: 'vila', a: 'soltarBalao', quem: 'bia', i: 3 })).toEqual({ t: 'vila', a: 'soltarBalao' });
  });

  for (const confiar of [true, false])
    it(`a Ana solta o dela e a Bia continua com o seu; recarregado, continua solto (${confiar ? 'aparelho' : 'nuvem'})`, () => {
      const n = abrir(confiar, ['ana', 'bia'], { vila: { balao: ['ana', 'bia'] } });
      const [x, y, z] = vilaDoMundo(SEMENTE)!.pontos.postos.vocalista;
      ir(n, 'ana', x, y, z - 2);
      ir(n, 'bia', x + 1, y, z - 2);
      passos(n, 2);
      expect(n.estado.vila!.vista().balao?.sort()).toEqual(['ana', 'bia']);
      n.comando('ana', soltar);
      const evs = passos(n, 2);
      // as duas veem o balão da Ana subir (de onde ela estava)
      for (const q of ['ana', 'bia'])
        expect(de(evs, q).find((e) => e.e === 'vilaBalaoSolto')).toMatchObject({ quem: 'ana', x, z: z - 2 });
      expect(n.estado.vila!.vista().balao).toEqual(['bia']);
      // soltar de novo, sem balão, não faz nada
      n.comando('ana', soltar);
      expect(de(passos(n, 22), 'ana').some((e) => e.e === 'vilaBalaoSolto')).toBe(false);
      // o que vai salvo: só a Bia; recarregado, a Ana continua sem
      const salvo = n.salvar().extras as { vila: { balao: string[] } };
      expect(salvo.vila.balao).toEqual(['bia']);
      const n2 = abrir(confiar, ['ana', 'bia'], salvo as unknown as Record<string, unknown>);
      passos(n2, 2);
      expect(n2.estado.vila!.vista().balao).toEqual(['bia']);
    });

  for (const confiar of [true, false])
    it(`a Dona Flor dá outro, de graça, a quem já fez a f6 e está sem (${confiar ? 'aparelho' : 'nuvem'})`, () => {
      const n = abrir(confiar, ['ana', 'cris']);
      alma(n, 'ana').feitas.push('f1', 'f2', 'f4', 'f5', F_BALOES);
      alma(n, 'cris').feitas.push('f1', 'f2', 'f4', 'f5');
      const [x, y, z] = vilaDoMundo(SEMENTE)!.pontos.postos.baloes;
      ir(n, 'ana', x, y, z - 2);
      ir(n, 'cris', x + 1, y, z - 2);
      passos(n, 60);
      const flor = n.estado.populacao.lista.find(
        (c) => c.morador?.povoado === POVOADO_VILA && c.morador.n === VENDEDORA_DE_BALOES,
      )!;
      expect(flor).toBeDefined();
      const falar = (q: string) => {
        n.comando(q, { t: 'falar', criatura: flor.id } as Comando);
        return passos(n, 22);
      };
      // de longe da Dona Flor, o toque não dá balão (a tela não pede de longe)
      ir(n, 'ana', flor.x + PERTO_DA_FLOR + 3, y, flor.z);
      passos(n, 2);
      const ana = n.estado.jogadores.get('ana')!.tel;
      expect(Math.hypot(ana.x - flor.x, ana.z - flor.z)).toBeGreaterThan(PERTO_DA_FLOR);
      let evs = falar('ana');
      expect(de(evs, 'ana').some((e) => e.e === 'vilaBalaoNovo')).toBe(false);
      expect(n.estado.vila!.vista().balao ?? []).toEqual([]);
      ir(n, 'ana', x, y, z - 2);
      passos(n, 2);
      // a Ana (f6 feita, sem balão) ganha um; a Cris (sem a f6) não
      evs = falar('ana');
      expect(de(evs, 'ana').find((e) => e.e === 'vilaBalaoNovo')).toEqual({ e: 'vilaBalaoNovo', quem: 'ana' });
      expect(moedas(de(evs, 'ana'))).toBe(0);
      evs = falar('cris');
      expect(de(evs, 'cris').some((e) => e.e === 'vilaBalaoNovo')).toBe(false);
      expect(n.estado.vila!.vista().balao).toEqual(['ana']);
      // com o balão na mão, a Dona Flor não dá outro
      evs = falar('ana');
      expect(de(evs, 'ana').some((e) => e.e === 'vilaBalaoNovo')).toBe(false);
      // solta e pega outro, quantas vezes quiser, sem moedinha
      let ganho = 0;
      for (let k = 0; k < 3; k++) {
        n.comando('ana', soltar);
        ganho += moedas(de(passos(n, 2), 'ana'));
        expect(n.estado.vila!.vista().balao ?? []).toEqual([]);
        evs = falar('ana');
        ganho += moedas(de(evs, 'ana'));
        expect(n.estado.vila!.vista().balao).toEqual(['ana']);
      }
      expect(ganho).toBe(0);
      // (e não é a missão de novo: a f6 continua feita uma vez só)
      expect(alma(n, 'ana').feitas.filter((f) => f === F_BALOES)).toHaveLength(1);
    });
});
