import { afterAll, describe, expect, it } from 'vitest';
import '../../src/temas/todos';
import { obterTema } from '../../src/temas';
import { criarNucleo, type Nucleo } from '../../src/nucleo/nucleo';
import { baileDoMundo, definirEstiloMundo, ESTILO_PADRAO } from '../../src/world/chunk';
import { limparPovoados } from '../../src/world/povoado';
import { Bloco } from '../../src/world/blocks';
import { sanear } from '../../src/nucleo/saneamento';
import type { Comando, EventoNucleo } from '../../src/nucleo/protocolo';
import { VERSAO_REDE } from '../../src/rede/protocolo';
import { ESPERA_TREM, VOLTA_TREM, lugarNoTrem, saidaDoTrem } from '../../src/jogo/tremBaile';
import { PASSEIOS_BAILE, brinquedoDoBaile, lugarNoPasseio, noPasseioDaVista } from '../../src/jogo/passeiosBaile';
import {
  MORCEGOS_CARROSSEL,
  PERIODO_BALANCO,
  VOLTA_CARROSSEL_BAILE,
  foraDosBrinquedos,
  saidaDoBalanco,
  saidaDoCarrossel,
  vaiEVem,
} from '../../src/jogo/brinquedosBaile';
import { LONGE_DA_CADEIRA } from '../../src/nucleo/cadeiras';
import { indiceDoBaile } from '../../src/world/vilaSolidos';
import { ALTURA_JOGADOR, MEIA_LARGURA } from '../../src/player/fisica';

/**
 * Spec 027, parte 3 (T33) no núcleo: o sentar no brinquedo generalizado, com o Trem das Risadas.
 * O núcleo guarda os lugares e a hora da partida; onde está cada vagão é conta do relógio. Sozinha,
 * dois no mesmo vagão, três (um que chega com o trem fora), um que cai no meio, quem vai para longe
 * desce na estação, um lugar por vez com o móvel e o brinquedo de andar. No aparelho e na nuvem
 * (`confiar: false`), com a tela de cada um seguindo o lugar dela como o aparelho faz.
 */
const BAILE = obterTema('noite-das-fantasias').mundo;
const SEMENTE = 1337;
afterAll(() => {
  definirEstiloMundo(ESTILO_PADRAO);
  limparPovoados();
});

function tel(x: number, y: number, z: number, quedas: number[] = []): Comando {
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
    quedas,
    pulos: 0,
    golpes: 0,
    slot: 0,
  };
}
interface Abrir {
  confiar?: boolean;
  quem?: string[];
  modo?: 'criativo' | 'sobrevivencia';
  /** Sem os atalhos de depuração: na nuvem, a posição passa pela conferência de "não saltar". */
  depuracao?: boolean;
  /**
   * Revisão de 7 dez (o apontamento 6): as posições que a tela manda no `andar` chegam tantos
   * passos (de 50 ms) atrasadas, como na rede; as que estavam a caminho chegam depois de descer.
   */
  atraso?: number;
}
/** As posições a caminho de cada núcleo (as do `andar`, com o atraso da rede). */
const aCaminho = new WeakMap<Nucleo, { atraso: number; fila: { falta: number; q: string; c: Comando }[] }>();
function abrir({ confiar = true, quem = ['ana', 'bia'], modo = 'criativo', depuracao = true, atraso = 0 }: Abrir = {}): Nucleo {
  definirEstiloMundo(BAILE);
  limparPovoados();
  const n = criarNucleo({ semente: SEMENTE, modo, versaoMundo: 2, confiarNoCliente: confiar, depuracao, dono: 'ana' });
  for (const q of quem) n.conectar(q, { perfil: { apelido: q, aparencia: {} } });
  aCaminho.set(n, { atraso, fila: [] });
  return n;
}
/**
 * Na nuvem (os testes de cima que dizem "na nuvem"): sem os atalhos de depuração e com as posições
 * chegando 150 ms atrasadas.
 */
const naNuvem = (confiar: boolean): Abrir => (confiar ? { confiar } : { confiar, depuracao: false, atraso: 3 });
type Ev = EventoNucleo;
const plano = () => baileDoMundo(SEMENTE)!;
const trem = () => plano().passeios.trem;
const cmd = (a: string, extra: Record<string, unknown> = {}) => ({ t: 'baile', a, ...extra }) as unknown as Comando;
const tempo = (n: Nucleo) => n.estado.baile!.vistaDe('ana').t;
const vista = (n: Nucleo) => n.estado.baile!.vistaDe('ana').pa;
const lugar = (n: Nucleo, q: string) => noPasseioDaVista(vista(n), q);

/** Vai para (x, z) no chão da festa (de uma vez, como depois de um pulo). */
function ir(n: Nucleo, quem: string, x: number, z: number, y = plano().h + 1): void {
  // (as posições dela que ainda estavam a caminho chegam antes: a rede não troca a ordem)
  const rede = aCaminho.get(n);
  if (rede) {
    for (const p of rede.fila.filter((p) => p.q === quem)) n.comando(quem, p.c);
    rede.fila = rede.fila.filter((p) => p.q !== quem);
  }
  n.estado.jogadores.get(quem)!.saltoPermitido = true;
  n.comando(quem, tel(x, y, z));
}
/** Na plataforma da estação, um do lado do outro. */
function naEstacao(n: Nucleo, quem: string, k = 0): void {
  const [x, y, z] = trem().saida;
  ir(n, quem, x - 2 + k, z, y);
}

/**
 * Os passos do núcleo, com a tela de cada um fazendo o que o aparelho faz: quem está no lugar vai
 * com ele; quem desceu vai para onde o núcleo mandou. Devolve os eventos de cada um.
 */
function andar(n: Nucleo, k: number, quem: string[] = ['ana', 'bia', 'caio']): Map<string, Ev[]> {
  const r = new Map<string, Ev[]>();
  const rede = aCaminho.get(n) ?? { atraso: 0, fila: [] };
  const mandar = (q: string, c: Comando) => {
    if (rede.atraso > 0) rede.fila.push({ falta: rede.atraso, q, c });
    else n.comando(q, c);
  };
  for (let i = 0; i < k; i++) {
    // (chegam as posições que estavam a caminho, na ordem em que saíram)
    for (const p of rede.fila) p.falta--;
    while (rede.fila.length && rede.fila[0].falta <= 0) {
      const p = rede.fila.shift()!;
      if (n.estado.jogadores.has(p.q)) n.comando(p.q, p.c);
    }
    const t = tempo(n);
    for (const q of quem) {
      if (!n.estado.jogadores.has(q)) continue;
      const s = lugar(n, q);
      const l = s ? lugarNoPasseio(plano(), s, t) : null;
      if (l) mandar(q, tel(l.x, l.y, l.z));
    }
    n.passo();
    for (const [q, f] of n.quadros()) {
      const evs = f.eventos ?? [];
      r.set(q, [...(r.get(q) ?? []), ...evs]);
      for (const e of evs)
        if (e.e === 'baileDesceu' && e.quem === q) mandar(q, tel(e.x, e.y, e.z));
    }
  }
  return r;
}
const de = (evs: Map<string, Ev[]>, q: string) => evs.get(q) ?? [];
const segundos = (s: number) => Math.ceil(s / 0.05);

describe('spec 027 (parte 3, T33): o protocolo', () => {
  it('a rede é a 23, e o sentar e o sair passam a limpo (o passeio 0 a 2)', () => {
    expect(VERSAO_REDE).toBe(23);
    expect(sanear({ t: 'baile', a: 'sentar', b: 0, x: 3 })).toEqual({ t: 'baile', a: 'sentar', b: 0 });
    expect(sanear({ t: 'baile', a: 'sentar', b: 2 })).toEqual({ t: 'baile', a: 'sentar', b: 2 });
    expect(sanear({ t: 'baile', a: 'sentar', b: 3 })).toBeNull();
    expect(sanear({ t: 'baile', a: 'sentar', b: -1 })).toBeNull();
    expect(sanear({ t: 'baile', a: 'sentar', b: 0.5 })).toBeNull();
    expect(sanear({ t: 'baile', a: 'sentar' })).toBeNull();
    expect(sanear({ t: 'baile', a: 'sair', i: 9 })).toEqual({ t: 'baile', a: 'sair' });
  });
});

for (const confiar of [true, false])
  describe(`spec 027 (parte 3, T33): o trem no núcleo (${confiar ? 'no aparelho' : 'na nuvem'})`, () => {
    it('sozinha: da estação o trem sai em até 3 s, dá a volta inteira e ela desce na estação', () => {
      const n = abrir({ ...naNuvem(confiar), quem: ['ana'] });
      naEstacao(n, 'ana');
      andar(n, 2);
      expect(vista(n)).toBeUndefined();
      const t0 = tempo(n);
      n.comando('ana', cmd('sentar', { b: 0 }));
      const evs = andar(n, 1);
      const s = lugar(n, 'ana')!;
      expect(s).toMatchObject({ b: 'trem', i: 0 });
      expect(s.vez - t0).toBeLessThanOrEqual(ESPERA_TREM + 0.05);
      expect(vista(n)!.tr).toBe(s.vez);
      expect(de(evs, 'ana')).toContainEqual(expect.objectContaining({ e: 'baileSentou', quem: 'ana', b: 0, i: 0, vez: s.vez }));
      // a volta inteira, com a tela seguindo o lugar: nenhum "teleporte" de volta na nuvem (nem
      // com as posições do vagão ainda a caminho depois de descer; a da estação chega 150 ms depois)
      const volta = andar(n, segundos(s.vez + VOLTA_TREM - tempo(n)) + 5);
      expect(de(volta, 'ana').filter((e) => e.e === 'teleporte')).toEqual([]);
      const desceu = de(volta, 'ana').find((e) => e.e === 'baileDesceu');
      const [sx, sy, sz] = saidaDoTrem(trem(), 0);
      expect(desceu).toMatchObject({ quem: 'ana', b: 0, i: 0, y: sy, fim: true });
      expect((desceu as { x: number }).x).toBeCloseTo(sx, 1);
      expect((desceu as { z: number }).z).toBeCloseTo(sz, 1);
      expect(lugar(n, 'ana')).toBeNull();
      // de volta à estação, ela pisa lá (o lugar seguinte vale)
      const j = n.estado.jogadores.get('ana')!;
      expect(Math.hypot(j.tel.x - sx, j.tel.z - sz)).toBeLessThan(0.1);
    });

    it('dois amigos no mesmo vagão: quem senta nos 3 s vai junto', () => {
      const n = abrir(naNuvem(confiar));
      naEstacao(n, 'ana', 0);
      naEstacao(n, 'bia', 1);
      andar(n, 2);
      n.comando('ana', cmd('sentar', { b: 0 }));
      andar(n, segundos(1));
      n.comando('bia', cmd('sentar', { b: 0 }));
      andar(n, 1);
      const a = lugar(n, 'ana')!;
      const b = lugar(n, 'bia')!;
      expect(b.vez).toBe(a.vez);
      expect(Math.floor(b.i / 3)).toBe(Math.floor(a.i / 3));
      expect(b.i).not.toBe(a.i);
      // andam juntos e descem juntos na estação
      const evs = andar(n, segundos(a.vez + VOLTA_TREM - tempo(n)) + 2);
      expect(de(evs, 'ana').filter((e) => e.e === 'baileDesceu' && e.fim).length).toBe(2);
      expect(lugar(n, 'ana')).toBeNull();
      expect(lugar(n, 'bia')).toBeNull();
    });

    it('três: quem chega com o trem fora espera na estação, embarca na volta dele e sai 3 s depois', () => {
      const n = abrir({ ...naNuvem(confiar), quem: ['ana', 'bia', 'caio'] });
      naEstacao(n, 'ana', 0);
      naEstacao(n, 'bia', 1);
      naEstacao(n, 'caio', 2);
      andar(n, 2);
      n.comando('ana', cmd('sentar', { b: 0 }));
      andar(n, 1);
      const a = lugar(n, 'ana')!;
      andar(n, segundos(a.vez + 5 - tempo(n)));
      // o trem está fora: Bia e Caio entram na fila da próxima volta
      n.comando('bia', cmd('sentar', { b: 0 }));
      n.comando('caio', cmd('sentar', { b: 0 }));
      andar(n, 1);
      const b = lugar(n, 'bia')!;
      const c = lugar(n, 'caio')!;
      expect(b.vez).toBe(a.vez + VOLTA_TREM + ESPERA_TREM);
      expect(c.vez).toBe(b.vez);
      expect(Math.floor(c.i / 3)).toBe(Math.floor(b.i / 3));
      // na fila, ainda na estação (a tela não a põe no trem)
      expect(lugarNoPasseio(plano(), b, tempo(n))).toBeNull();
      // a Bia se afasta da estação: sai da fila (sem descer: ela já está do lado de fora)
      const p = plano();
      ir(n, 'bia', p.nascimento.x, p.nascimento.z);
      const fila = andar(n, segundos(1), ['ana', 'caio']);
      expect(lugar(n, 'bia')).toBeNull();
      expect(de(fila, 'bia').filter((e) => e.e === 'baileDesceu')).toEqual([]);
      // a Ana desce no fim da volta dela; o Caio embarca quando o trem volta
      andar(n, segundos(a.vez + VOLTA_TREM - tempo(n)) + 2, ['ana', 'caio']);
      expect(lugar(n, 'ana')).toBeNull();
      expect(lugar(n, 'caio')).not.toBeNull();
      expect(vista(n)!.tr).toBe(c.vez);
      expect(lugarNoPasseio(plano(), c, tempo(n))).not.toBeNull();
      // e o trem sai de novo 3 s depois de voltar, e o Caio desce no fim da volta dele
      const evs = andar(n, segundos(c.vez + VOLTA_TREM - tempo(n)) + 2, ['ana', 'caio']);
      expect(de(evs, 'caio')).toContainEqual(expect.objectContaining({ e: 'baileDesceu', quem: 'caio', fim: true }));
      expect(vista(n)!.s).toEqual({});
    });

    it('quem cai da rede no meio volta à estação, e o amigo segue a volta dele', () => {
      const n = abrir(naNuvem(confiar));
      naEstacao(n, 'ana', 0);
      naEstacao(n, 'bia', 1);
      andar(n, 2);
      n.comando('ana', cmd('sentar', { b: 0 }));
      n.comando('bia', cmd('sentar', { b: 0 }));
      andar(n, 1);
      const a = lugar(n, 'ana')!;
      andar(n, segundos(a.vez + 12 - tempo(n)));
      const d = n.desconectar('bia')!;
      const [sx, sy, sz] = saidaDoTrem(trem(), lugar(n, 'bia')?.i ?? 1);
      expect([d.pos!.x, d.pos!.y, d.pos!.z]).toEqual([sx, sy, sz]);
      andar(n, 2, ['ana']);
      expect(lugar(n, 'bia')).toBeNull();
      expect(lugar(n, 'ana')).toMatchObject({ vez: a.vez });
      const evs = andar(n, segundos(a.vez + VOLTA_TREM - tempo(n)) + 2, ['ana']);
      expect(de(evs, 'ana')).toContainEqual(expect.objectContaining({ e: 'baileDesceu', quem: 'ana', fim: true }));
    });

    it('quem vai para longe por outro caminho, ou pede para sair, desce na estação (nunca preso no laço)', () => {
      const n = abrir(naNuvem(confiar));
      naEstacao(n, 'ana', 0);
      naEstacao(n, 'bia', 1);
      andar(n, 2);
      n.comando('ana', cmd('sentar', { b: 0 }));
      n.comando('bia', cmd('sentar', { b: 0 }));
      andar(n, 1);
      const a = lugar(n, 'ana')!;
      andar(n, segundos(a.vez + 10 - tempo(n)));
      // a Ana pulou para longe (para perto de um amigo, para casa)
      const p = plano();
      ir(n, 'ana', p.nascimento.x, p.nascimento.z);
      const longe = andar(n, 8, ['bia']);
      const ev = de(longe, 'ana').find((e) => e.e === 'baileDesceu' && e.quem === 'ana');
      expect(ev).toBeDefined();
      expect((ev as { fim?: true }).fim).toBeUndefined();
      expect(lugar(n, 'ana')).toBeNull();
      // a Bia pede para sair no meio da volta: desce na estação, longe dela
      const l = lugarNoTrem(trem(), lugar(n, 'bia')!.i, tempo(n), a.vez);
      n.comando('bia', cmd('sair'));
      const sai = andar(n, 1, ['bia']);
      const ev2 = de(sai, 'bia').find((e) => e.e === 'baileDesceu' && e.quem === 'bia') as { x: number; z: number };
      expect(ev2).toBeDefined();
      expect(Math.hypot(ev2.x - l.x, ev2.z - l.z)).toBeGreaterThan(LONGE_DA_CADEIRA);
      const [sx, , sz] = trem().saida;
      expect(Math.hypot(ev2.x - sx, ev2.z - sz)).toBeLessThan(3);
      // (na nuvem, a posição da estação chega 150 ms depois, atrás das do vagão)
      const chega = andar(n, 5, ['bia']);
      expect(de(chega, 'bia').filter((e) => e.e === 'teleporte')).toEqual([]);
      const j = n.estado.jogadores.get('bia')!;
      expect(Math.hypot(j.tel.x - ev2.x, j.tel.z - ev2.z)).toBeLessThan(0.1);
      // o trem segue a volta vazio e volta para a estação
      expect(vista(n)!.tr).toBe(a.vez);
    });

    // Sentada no passeio, o lugar é do núcleo: a falta de posição (um soluço de rede, a aba em
    // segundo plano, o desenho parado) não tira ninguém do trem. Só desce quem manda uma posição
    // longe do lugar (pulou para longe, foi para casa; o teste de cima) ou pede para sair.
    describe('a falta de posição não tira ninguém do trem', () => {
      /** Ana sentada sozinha, com o trem já andando. */
      function aBordo() {
        // (sem depuração: na nuvem, cada posição passa pela conferência de "não saltar", que na
        // sobrevivência é de 14 b/s)
        const n = abrir({ confiar, quem: ['ana'], depuracao: false, modo: 'sobrevivencia' });
        naEstacao(n, 'ana');
        andar(n, 2);
        n.comando('ana', cmd('sentar', { b: 0 }));
        andar(n, 1);
        const a = lugar(n, 'ana')!;
        andar(n, segundos(a.vez + 4 - tempo(n)));
        return { n, a };
      }

      it('10 s sem mandar posição: continua sentada; a posição seguinte, no lugar, vale (sem "teleporte")', () => {
        const { n, a } = aBordo();
        const calada = andar(n, segundos(10), []);
        expect(lugar(n, 'ana')).toMatchObject({ vez: a.vez });
        expect(de(calada, 'ana').filter((e) => e.e === 'baileDesceu')).toEqual([]);
        // (e calada mais um pouco, até o trem ficar mais longe da última posição do que um salto
        // de 1,3 s a 14 b/s: na nuvem, a conferência de "não saltar" recusaria a posição seguinte)
        const j = n.estado.jogadores.get('ana')!;
        const dist = () => {
          const l = lugarNoPasseio(plano(), lugar(n, 'ana')!, tempo(n))!;
          return Math.hypot(l.x - j.tel.x, l.z - j.tel.z);
        };
        while (dist() < 14 * 1.3 + 3 && tempo(n) < a.vez + VOLTA_TREM - 4) andar(n, 1, []);
        expect(dist()).toBeGreaterThan(14 * 1.3 + 3);
        expect(lugar(n, 'ana')).toMatchObject({ vez: a.vez });
        // de volta (a aba voltou): a tela põe a criança no lugar de agora, longe da última posição
        const volta = andar(n, segundos(2), ['ana']);
        expect(de(volta, 'ana').filter((e) => e.e === 'teleporte' || e.e === 'baileDesceu')).toEqual([]);
        expect(lugar(n, 'ana')).toMatchObject({ vez: a.vez });
        const l2 = lugarNoPasseio(plano(), lugar(n, 'ana')!, tempo(n) - 0.05)!;
        expect(Math.hypot(l2.x - j.tel.x, l2.z - j.tel.z)).toBeLessThan(0.5);
        // e desce na estação no fim da volta, como sempre
        const fim = andar(n, segundos(a.vez + VOLTA_TREM - tempo(n)) + 2, ['ana']);
        expect(de(fim, 'ana')).toContainEqual(expect.objectContaining({ e: 'baileDesceu', quem: 'ana', fim: true }));
      });

      it('calada até depois do fim da volta: desce na estação no fim, e a posição de lá vale', () => {
        const { n, a } = aBordo();
        const evs = andar(n, segundos(a.vez + VOLTA_TREM - tempo(n)) + 2, []);
        const desceu = de(evs, 'ana').filter((e) => e.e === 'baileDesceu');
        expect(desceu).toEqual([expect.objectContaining({ quem: 'ana', fim: true })]);
        const [sx, , sz] = saidaDoTrem(trem(), a.i);
        expect((desceu[0] as { x: number }).x).toBeCloseTo(sx, 1);
        expect((desceu[0] as { z: number }).z).toBeCloseTo(sz, 1);
        // a aba volta: a tela vai para onde o núcleo mandou
        const e = desceu[0] as { x: number; y: number; z: number };
        n.comando('ana', tel(e.x, e.y, e.z));
        const depois = andar(n, 2, []);
        expect(de(depois, 'ana').filter((ev) => ev.e === 'teleporte')).toEqual([]);
        const j = n.estado.jogadores.get('ana')!;
        expect(Math.hypot(j.tel.x - sx, j.tel.z - sz)).toBeLessThan(0.1);
      });

      it('as posições de um soluço de rede chegam 3 s atrasadas, uma a cada passo: continua sentada', () => {
        const { n, a } = aBordo();
        const s = lugar(n, 'ana')!;
        // 3 s sem chegar nada; depois, por 5 s, cada passo recebe o lugar de 3 s antes
        andar(n, segundos(3), []);
        let longe = 0;
        const evs: Ev[] = [];
        for (let k = 0; k < segundos(5); k++) {
          const l = lugarNoPasseio(plano(), s, tempo(n) - 3)!;
          n.comando('ana', tel(l.x, l.y, l.z));
          const j = n.estado.jogadores.get('ana')!;
          const agora = lugarNoPasseio(plano(), s, tempo(n))!;
          if (Math.hypot(agora.x - j.tel.x, agora.y - j.tel.y, agora.z - j.tel.z) > LONGE_DA_CADEIRA) longe++;
          n.passo();
          for (const [q, f] of n.quadros()) if (q === 'ana') evs.push(...(f.eventos ?? []));
        }
        // (a posição que o núcleo tinha ficou longe do lugar de agora na maior parte do tempo)
        expect(longe).toBeGreaterThan(segundos(3));
        expect(evs.filter((e) => e.e === 'teleporte' || e.e === 'baileDesceu')).toEqual([]);
        andar(n, segundos(1), ['ana']);
        expect(lugar(n, 'ana')).toMatchObject({ vez: a.vez });
      });
    });

    it('de longe da estação não senta; quem desiste antes da partida deixa o trem na estação', () => {
      const n = abrir({ ...naNuvem(confiar), quem: ['ana'] });
      const p = plano();
      ir(n, 'ana', p.nascimento.x, p.nascimento.z);
      andar(n, 2);
      n.comando('ana', cmd('sentar', { b: 0 }));
      andar(n, 2);
      expect(lugar(n, 'ana')).toBeNull();
      naEstacao(n, 'ana');
      andar(n, 2);
      n.comando('ana', cmd('sentar', { b: 0 }));
      andar(n, segundos(1));
      expect(lugar(n, 'ana')).not.toBeNull();
      n.comando('ana', cmd('sair'));
      andar(n, segundos(4));
      expect(lugar(n, 'ana')).toBeNull();
      expect(vista(n)?.tr).toBeUndefined();
    });
  });

describe('spec 027 (parte 3, T33): um lugar por vez, e a queda não machuca', () => {
  it('sentar no trem levanta do móvel e desce do brinquedo de andar; sentar no móvel solta o trem', () => {
    const n = abrir({ confiar: false, quem: ['ana'] });
    const e = trem().estacao;
    // uma cadeira na beira da plataforma
    const cx = e.x0 + 1;
    const cz = e.z1 - 1;
    const y = plano().h + 1;
    n.estado.edicoes.definir(cx, y, cz, Bloco.CADEIRA);
    naEstacao(n, 'ana');
    andar(n, 2);
    n.comando('ana', { t: 'usar', id: 7, x: cx, y, z: cz } as unknown as Comando);
    andar(n, 1);
    const j = n.estado.jogadores.get('ana')!;
    expect(j.sentado).not.toBeNull();
    j.perfil = { ...j.perfil, aparencia: { ...j.perfil.aparencia, montado: true } };
    n.comando('ana', cmd('sentar', { b: 0 }));
    const evs = andar(n, 1, []);
    expect(lugar(n, 'ana')).not.toBeNull();
    expect(j.sentado).toBeNull();
    expect(de(evs, 'ana')).toContainEqual({ e: 'levantou' });
    expect(j.perfil.aparencia.montado).toBeUndefined();
    // e, ainda na estação, a cadeira de novo: solta o trem
    n.comando('ana', { t: 'usar', id: 8, x: cx, y, z: cz } as unknown as Comando);
    andar(n, 1, []);
    expect(j.sentado).not.toBeNull();
    expect(lugar(n, 'ana')).toBeNull();
  });

  it('na fila da torre não senta no trem; no trem não sobe na torre', () => {
    const n = abrir({ confiar: false, quem: ['ana', 'bia'] });
    naEstacao(n, 'ana');
    andar(n, 2);
    n.comando('ana', cmd('sentar', { b: 0 }));
    andar(n, 1);
    expect(lugar(n, 'ana')).not.toBeNull();
    // (a torre é longe da estação; o teste é o do núcleo: sentada, o pedido da torre não vale)
    n.estado.baile!.comando('ana', { a: 'torre' });
    expect(n.estado.baile!.torre().has('ana')).toBe(false);
  });

  it('na sobrevivência, a queda no passeio e logo depois de descer não machuca', () => {
    const n = abrir({ confiar: false, modo: 'sobrevivencia', quem: ['ana'] });
    const vida = () => n.estado.jogadores.get('ana')!.sobrevivencia.estado.vida;
    naEstacao(n, 'ana');
    andar(n, 2);
    n.comando('ana', cmd('sentar', { b: 0 }));
    andar(n, 1);
    const antes = vida();
    const s = lugar(n, 'ana')!;
    const l = lugarNoPasseio(plano(), s, tempo(n))!;
    n.comando('ana', tel(l.x, l.y, l.z, [12]));
    andar(n, 1, []);
    expect(vida()).toBe(antes);
    // desce (pede para sair) e cai logo depois: não machuca
    n.comando('ana', cmd('sair'));
    const evs = andar(n, 1, []);
    const d = de(evs, 'ana').find((e) => e.e === 'baileDesceu') as { x: number; y: number; z: number };
    n.comando('ana', tel(d.x, d.y, d.z, [12]));
    andar(n, 1, []);
    expect(vida()).toBe(antes);
    // passada a folga, a mesma queda machuca
    andar(n, segundos(2.5), []);
    n.comando('ana', tel(d.x, d.y, d.z, [12]));
    andar(n, 1, []);
    expect(vida()).toBeLessThan(antes);
  });
});

describe('spec 027 (parte 3, T35): cada brinquedo com o alcance dele', () => {
  it('na nuvem, da estação o carrossel e o balanço ficam longe: sentar neles não faz nada; o trem vale', () => {
    const n = abrir({ confiar: false, quem: ['ana'] });
    naEstacao(n, 'ana');
    andar(n, 2);
    for (const b of [1, 2]) {
      expect(() => n.comando('ana', sanear({ t: 'baile', a: 'sentar', b }) as Comando)).not.toThrow();
      const evs = andar(n, 2);
      expect(lugar(n, 'ana')).toBeNull();
      expect(de(evs, 'ana').filter((e) => e.e === 'baileSentou')).toEqual([]);
    }
    // e o trem continua valendo
    n.comando('ana', cmd('sentar', { b: 0 }));
    andar(n, 1);
    expect(lugar(n, 'ana')).toMatchObject({ b: 'trem' });
  });
});

/** Na grama em volta do carrossel (k: a volta, em oitavos) ou na frente e atrás do balanço. */
const carrossel = () => plano().passeios.carrossel;
const balanco = () => plano().passeios.balanco;
function pertoDoCarrossel(n: Nucleo, quem: string, k = 0): void {
  const c = carrossel();
  const a = (k * Math.PI) / 4;
  ir(n, quem, c.x + Math.sin(a) * (c.beira + 1.2), c.z + Math.cos(a) * (c.beira + 1.2), c.y);
}
function pertoDoBalanco(n: Nucleo, quem: string, frente = true, dx = 0): void {
  const b = balanco();
  ir(n, quem, b.x + dx, b.z + (frente ? 1 : -1) * (vaiEVem(b) + b.raio + 1.2), b.y);
}
const CARROSSEL = PASSEIOS_BAILE.indexOf('carrossel');
const BALANCO = PASSEIOS_BAILE.indexOf('balanco');
const TREM_I = PASSEIOS_BAILE.indexOf('trem');

for (const confiar of [true, false])
  describe(`spec 027 (parte 3, T35): o carrossel de morcegos e o balanço de teia (${confiar ? 'no aparelho' : 'na nuvem'})`, () => {
    it('o carrossel: senta, gira junto (sem "teleporte"), não acaba sozinho e desce para fora quando pede', () => {
      const n = abrir({ ...naNuvem(confiar), quem: ['ana'] });
      pertoDoCarrossel(n, 'ana', 1);
      andar(n, 2);
      n.comando('ana', cmd('sentar', { b: CARROSSEL }));
      const evs = andar(n, 1);
      const s = lugar(n, 'ana')!;
      expect(s).toMatchObject({ b: 'carrossel', vez: 0 });
      expect(de(evs, 'ana')).toContainEqual(expect.objectContaining({ e: 'baileSentou', quem: 'ana', b: CARROSSEL, i: s.i, vez: 0 }));
      // (o trem não se mexe por isso)
      expect(n.estado.baile!.passeios.horario()).toEqual({ atual: -Infinity, proxima: null });
      expect(vista(n)!.tr).toBeUndefined();
      // duas voltas inteiras com a tela seguindo o morceguinho: nada a tira dele
      const voltas = andar(n, segundos(2 * VOLTA_CARROSSEL_BAILE));
      expect(de(voltas, 'ana').filter((e) => e.e === 'teleporte' || e.e === 'baileDesceu')).toEqual([]);
      expect(lugar(n, 'ana')).toMatchObject({ b: 'carrossel', i: s.i });
      // pede para sair: desce para fora, no rumo do morceguinho, e a posição de lá vale
      const t = tempo(n);
      n.comando('ana', cmd('sair'));
      const sai = andar(n, 1, ['ana']);
      const d = de(sai, 'ana').find((e) => e.e === 'baileDesceu') as { x: number; y: number; z: number; fim?: true };
      expect(d).toBeDefined();
      expect(d.fim).toBeUndefined();
      const [sx, sy, sz] = saidaDoCarrossel(carrossel(), s.i, t);
      expect(Math.hypot(d.x - sx, d.z - sz)).toBeLessThan(0.3);
      expect(d.y).toBe(sy);
      // (na nuvem, a posição da saída chega 150 ms depois, atrás das do morceguinho)
      const depois = andar(n, 5, ['ana']);
      expect(de(depois, 'ana').filter((e) => e.e === 'teleporte')).toEqual([]);
      expect(lugar(n, 'ana')).toBeNull();
      const j = n.estado.jogadores.get('ana')!;
      expect(Math.hypot(j.tel.x - d.x, j.tel.z - d.z)).toBeLessThan(0.1);
    });

    it('amigos juntos no carrossel: quem chega do outro lado monta do lado de quem já está; com o trem andando, ninguém divide o morceguinho', () => {
      const n = abrir({ ...naNuvem(confiar), quem: ['ana', 'bia', 'caio', 'duda'] });
      pertoDoCarrossel(n, 'ana', 0);
      pertoDoCarrossel(n, 'bia', 4);
      naEstacao(n, 'caio');
      andar(n, 2);
      n.comando('ana', cmd('sentar', { b: CARROSSEL }));
      andar(n, 1);
      const a = lugar(n, 'ana')!;
      n.comando('bia', cmd('sentar', { b: CARROSSEL }));
      andar(n, 1);
      const b = lugar(n, 'bia')!;
      expect(b.b).toBe('carrossel');
      expect([(a.i + 1) % MORCEGOS_CARROSSEL, (a.i + MORCEGOS_CARROSSEL - 1) % MORCEGOS_CARROSSEL]).toContain(b.i);
      // o Caio pega o trem e ele sai; a Duda chega depois ao carrossel: um morceguinho só dela
      n.comando('caio', cmd('sentar', { b: 0 }));
      andar(n, segundos(ESPERA_TREM + 1));
      expect(Number.isFinite(n.estado.baile!.passeios.horario().atual)).toBe(true);
      pertoDoCarrossel(n, 'duda', 2);
      andar(n, 2);
      n.comando('duda', cmd('sentar', { b: CARROSSEL }));
      andar(n, 1);
      const d = lugar(n, 'duda')!;
      expect(d).toMatchObject({ b: 'carrossel', vez: 0 });
      expect(new Set([a.i, b.i, d.i]).size).toBe(3);
    });

    it('o balanço: cabem três, o quarto não senta; vai e vem sem acabar; cada um desce do lado dele', () => {
      const n = abrir({ ...naNuvem(confiar), quem: ['ana', 'bia', 'caio', 'duda'] });
      pertoDoBalanco(n, 'ana', true, -1);
      pertoDoBalanco(n, 'bia', true, 1);
      pertoDoBalanco(n, 'caio', false, 0);
      pertoDoBalanco(n, 'duda', false, 1);
      andar(n, 2);
      for (const q of ['ana', 'bia', 'caio']) {
        n.comando(q, cmd('sentar', { b: BALANCO }));
        andar(n, 1);
      }
      const lugares = ['ana', 'bia', 'caio'].map((q) => lugar(n, q)!);
      expect(lugares.map((s) => s.b)).toEqual(['balanco', 'balanco', 'balanco']);
      expect(new Set(lugares.map((s) => s.i)).size).toBe(3);
      n.comando('duda', cmd('sentar', { b: BALANCO }));
      andar(n, 1);
      expect(lugar(n, 'duda')).toBeNull();
      // três vai e vens inteiros, com a tela de cada um seguindo o lugar dele
      const evs = andar(n, segundos(3 * PERIODO_BALANCO));
      for (const q of ['ana', 'bia', 'caio']) {
        expect(de(evs, q).filter((e) => e.e === 'teleporte' || e.e === 'baileDesceu')).toEqual([]);
        expect(lugar(n, q)).toMatchObject({ b: 'balanco' });
      }
      // cada um pede para sair: pela frente ou por trás, o lado do lugar dele, fora do vai e vem
      for (const [k, q] of ['ana', 'bia', 'caio'].entries()) {
        n.comando(q, cmd('sair'));
        const sai = andar(n, 1);
        const d = de(sai, q).find((e) => e.e === 'baileDesceu') as { x: number; y: number; z: number };
        expect(d).toBeDefined();
        const [sx, , sz] = saidaDoBalanco(balanco(), lugares[k].i);
        expect(Math.hypot(d.x - sx, d.z - sz)).toBeLessThan(0.02);
        expect(lugar(n, q)).toBeNull();
      }
      // e agora a Duda senta
      n.comando('duda', cmd('sentar', { b: BALANCO }));
      andar(n, 1);
      expect(lugar(n, 'duda')).toMatchObject({ b: 'balanco' });
    });

    it('logo ao abrir o mundo, pedir para sair desce (não há fila no carrossel nem no balanço)', () => {
      for (const b of [CARROSSEL, BALANCO]) {
        const n = abrir({ ...naNuvem(confiar), quem: ['ana'] });
        if (b === CARROSSEL) pertoDoCarrossel(n, 'ana');
        else pertoDoBalanco(n, 'ana');
        n.comando('ana', cmd('sentar', { b }));
        andar(n, 1, []);
        expect(lugar(n, 'ana')).toMatchObject({ b: PASSEIOS_BAILE[b] });
        expect(tempo(n)).toBeLessThan(1);
        n.comando('ana', cmd('sair'));
        const evs = andar(n, 1, []);
        expect(de(evs, 'ana').filter((e) => e.e === 'baileDesceu')).toHaveLength(1);
        expect(lugar(n, 'ana')).toBeNull();
      }
    });

    it('quem cai da rede no meio fica salva na saída do brinquedo; quem vai para longe desce nela', () => {
      for (const b of [CARROSSEL, BALANCO]) {
        const n = abrir({ ...naNuvem(confiar), quem: ['ana', 'bia'] });
        for (const q of ['ana', 'bia']) {
          if (b === CARROSSEL) pertoDoCarrossel(n, q, q === 'ana' ? 0 : 3);
          else pertoDoBalanco(n, q, q === 'ana');
        }
        andar(n, 2);
        n.comando('ana', cmd('sentar', { b }));
        n.comando('bia', cmd('sentar', { b }));
        andar(n, segundos(5));
        const sb = lugar(n, 'bia')!;
        const t = tempo(n);
        const d = n.desconectar('bia')!;
        const br = brinquedoDoBaile(plano(), b)!;
        const [sx, sy, sz] = br.saida(sb.i, t, plano().h + 1);
        expect(Math.hypot(d.pos!.x - sx, d.pos!.z - sz)).toBeLessThan(0.1);
        expect(d.pos!.y).toBe(sy);
        // a Ana pulou para longe (para casa): desce na saída do brinquedo dela
        const sa = lugar(n, 'ana')!;
        const p = plano();
        ir(n, 'ana', p.nascimento.x, p.nascimento.z);
        const longe = andar(n, 8, []);
        const ev = de(longe, 'ana').find((e) => e.e === 'baileDesceu') as { b: number; i: number } | undefined;
        expect(ev).toMatchObject({ b, i: sa.i });
        expect(lugar(n, 'ana')).toBeNull();
      }
    });

    it('um lugar por vez: montada no carrossel não senta no balanço nem no trem; nada disso mexe no trem', () => {
      const n = abrir({ ...naNuvem(confiar), quem: ['ana'] });
      pertoDoCarrossel(n, 'ana', 2);
      andar(n, 2);
      n.comando('ana', cmd('sentar', { b: CARROSSEL }));
      andar(n, 1);
      const s = lugar(n, 'ana')!;
      for (const b of [BALANCO, 0]) {
        n.comando('ana', cmd('sentar', { b }));
        andar(n, 1);
        expect(lugar(n, 'ana')).toMatchObject({ b: 'carrossel', i: s.i });
      }
      expect(n.estado.baile!.passeios.horario()).toEqual({ atual: -Infinity, proxima: null });
    });

    describe('a falta de posição não tira ninguém do carrossel nem do balanço', () => {
      for (const b of [CARROSSEL, BALANCO])
        it(`${PASSEIOS_BAILE[b]}: 10 s calada, continua; a posição do lugar de agora vale; desce sem machucar`, () => {
          const n = abrir({ confiar, quem: ['ana'], depuracao: false, modo: 'sobrevivencia' });
          const vida = () => n.estado.jogadores.get('ana')!.sobrevivencia.estado.vida;
          if (b === CARROSSEL) pertoDoCarrossel(n, 'ana');
          else pertoDoBalanco(n, 'ana');
          andar(n, 2);
          n.comando('ana', cmd('sentar', { b }));
          andar(n, segundos(3));
          const s = lugar(n, 'ana')!;
          expect(s).toMatchObject({ b: PASSEIOS_BAILE[b] });
          const calada = andar(n, segundos(10), []);
          expect(de(calada, 'ana').filter((e) => e.e === 'baileDesceu')).toEqual([]);
          expect(lugar(n, 'ana')).toMatchObject({ b: PASSEIOS_BAILE[b], i: s.i });
          // de volta: a tela põe a criança no lugar de agora (longe da última, no carrossel)
          const volta = andar(n, segundos(2), ['ana']);
          expect(de(volta, 'ana').filter((e) => e.e === 'teleporte' || e.e === 'baileDesceu')).toEqual([]);
          const j = n.estado.jogadores.get('ana')!;
          const l = lugarNoPasseio(plano(), lugar(n, 'ana')!, tempo(n) - 0.05)!;
          expect(Math.hypot(l.x - j.tel.x, l.y - j.tel.y, l.z - j.tel.z)).toBeLessThan(0.5);
          // a queda sentada não machuca; pede para sair e cai logo depois: também não
          const antes = vida();
          n.comando('ana', tel(l.x, l.y, l.z, [12]));
          andar(n, 1, []);
          expect(vida()).toBe(antes);
          n.comando('ana', cmd('sair'));
          const sai = andar(n, 1, []);
          const d = de(sai, 'ana').find((e) => e.e === 'baileDesceu') as { x: number; y: number; z: number };
          expect(d).toBeDefined();
          n.comando('ana', tel(d.x, d.y, d.z, [12]));
          const depois = andar(n, 1, []);
          expect(de(depois, 'ana').filter((e) => e.e === 'teleporte')).toEqual([]);
          expect(vida()).toBe(antes);
        });
    });
  });

describe('spec 027 (parte 3, T35): ninguém fica preso dentro do carrossel ou do balanço', () => {
  it('quem entra salva dentro deles (de antes de eles existirem) fica do lado de fora, na saída', () => {
    definirEstiloMundo(BAILE);
    limparPovoados();
    const c = carrossel();
    const b = balanco();
    for (const [x, z] of [
      [c.x + 0.7, c.z + 0.4],
      [b.x - 0.5, b.z - 0.3],
    ]) {
      const n = criarNucleo({ semente: SEMENTE, modo: 'criativo', versaoMundo: 2, confiarNoCliente: false, dono: 'ana' });
      n.conectar('ana', { perfil: { apelido: 'ana', aparencia: {} }, salvo: { pos: { x, y: c.y, z, yaw: 0, pitch: 0 } } as never });
      const j = n.estado.jogadores.get('ana')!;
      const f = foraDosBrinquedos(c, b, x, c.y, z)!;
      expect(f).not.toBeNull();
      expect([j.tel.x, j.tel.y, j.tel.z]).toEqual(f);
      expect(foraDosBrinquedos(c, b, j.tel.x, j.tel.y, j.tel.z)).toBeNull();
    }
  });

  /**
   * Revisão de 7 dez (o apontamento 2): o pulo para perto de quem está no balanço caía dentro da
   * caixa sólida do pórtico (o mundo do pulo da festa só tirava as colunas do laço). Agora as
   * caixas das peças da festa, do trem, do carrossel, do balanço e dos arcos ficam de fora, para o
   * pulo e para a visita que entra perto de alguém.
   */
  it('revisão (7 dez): o pulo para perto, e a visita que chega perto, de quem está no carrossel ou no balanço caem fora das caixas', () => {
    const corpo = (x: number, y: number, z: number) => [x - MEIA_LARGURA, y, z - MEIA_LARGURA, x + MEIA_LARGURA, y + ALTURA_JOGADOR, z + MEIA_LARGURA];
    const cruza = (a: number[], c: readonly number[]) =>
      a[0] < c[3] - 1e-6 && a[3] > c[0] + 1e-6 && a[1] < c[4] - 1e-6 && a[4] > c[1] + 1e-6 && a[2] < c[5] - 1e-6 && a[5] > c[2] + 1e-6;
    let pulos = 0;
    const dentro: string[] = [];
    for (const b of [CARROSSEL, BALANCO])
      for (const confiar of [true, false]) {
        const n = abrir({ ...naNuvem(confiar), quem: ['ana', 'bia'] });
        const caixas = indiceDoBaile(plano()).caixas;
        if (b === CARROSSEL) pertoDoCarrossel(n, 'ana');
        else pertoDoBalanco(n, 'ana');
        andar(n, 2, []);
        n.comando('ana', cmd('sentar', { b }));
        andar(n, 1, ['ana']);
        expect(lugar(n, 'ana')).toMatchObject({ b: PASSEIOS_BAILE[b] });
        // de vários lados (Bia longe, em volta) e em vários momentos do giro e do vai e vem
        for (let k = 0; k < 8; k++) {
          andar(n, segundos(1.3), ['ana']);
          const a = n.estado.jogadores.get('ana')!.tel;
          const ang = (k * Math.PI) / 4;
          ir(n, 'bia', a.x + Math.sin(ang) * 20, a.z + Math.cos(ang) * 20, plano().h + 1);
          andar(n, 1, ['ana']);
          n.estado.jogadores.get('bia')!.passoPulo = -1e9;
          n.comando('bia', { t: 'pularPerto', alvo: 'ana' });
          const evs = andar(n, 1, ['ana']);
          const e = de(evs, 'bia').find((x) => x.e === 'teleporte') as { x: number; y: number; z: number } | undefined;
          if (!e) continue;
          pulos++;
          const c = caixas.find((cx) => cruza(corpo(e.x, e.y, e.z), cx));
          if (c) dentro.push(`${PASSEIOS_BAILE[b]} ${k}: ${e.x},${e.y},${e.z} na caixa ${c.map((v) => v.toFixed(2)).join(',')}`);
        }
        // a visita que entra perto da Ana
        n.conectar('caio', { perfil: { apelido: 'caio', aparencia: {} }, perto: 'ana' });
        const v = n.estado.jogadores.get('caio')!.tel;
        const cv = caixas.find((cx) => cruza(corpo(v.x, v.y, v.z), cx));
        if (cv) dentro.push(`${PASSEIOS_BAILE[b]} visita: ${v.x},${v.y},${v.z}`);
      }
    console.log(`PULO perto dos brinquedos: ${pulos} pulos, ${dentro.length} dentro de uma caixa`);
    expect(pulos).toBeGreaterThan(20);
    expect(dentro).toEqual([]);
  });
});

describe('spec 027 (parte 3, T33): a roda de gestos com a criança sentada no trem', () => {
  it('na nuvem, o tchau de quem vai no trem andando chega ao amigo do vagão e ao da estação', () => {
    const n = abrir({ confiar: false, quem: ['ana', 'bia', 'caio'] });
    naEstacao(n, 'ana', 0);
    naEstacao(n, 'bia', 1);
    naEstacao(n, 'caio', 2);
    andar(n, 2);
    n.comando('ana', cmd('sentar', { b: 0 }));
    n.comando('bia', cmd('sentar', { b: 0 }));
    andar(n, 1);
    const s = lugar(n, 'ana')!;
    // o trem já saiu da estação e anda (2 s depois da partida)
    andar(n, segundos(s.vez + 2 - tempo(n)));
    const l = lugarNoPasseio(plano(), s, tempo(n))!;
    const [sx, , sz] = trem().saida;
    expect(Math.hypot(l.x - sx, l.z - sz)).toBeGreaterThan(1);
    n.comando('ana', { t: 'gesto', id: 501, gesto: 'acenar' } as Comando);
    const evs = andar(n, 1);
    const tchau = { e: 'gesto', gesto: 'acenar', jogador: 'ana' };
    expect(de(evs, 'bia')).toContainEqual(tchau);
    expect(de(evs, 'caio')).toContainEqual(tchau);
    // e o gesto não tira ninguém do lugar
    expect(lugar(n, 'ana')).toMatchObject({ b: 'trem', vez: s.vez });
  });
});

/**
 * Revisão de 7 dez (o apontamento 4): na nuvem, descer de um passeio da festa não abre a folga de
 * 80 blocos do salto. Só a saída que o núcleo deu vale de uma vez (até ela chegar lá); a posição
 * longe de tudo é recusada. Sem a tela responder sozinha (o `andar` manda a saída no mesmo passo e
 * gastaria a folga): cada passo aqui é cru.
 */
describe('revisão (7 dez): na nuvem, descer de um passeio da festa só solta a saída', () => {
  type Modo = 'criativo' | 'sobrevivencia';
  /** Ana sentada no passeio `b` (no trem, já andando), na nuvem e sem depuração. */
  function sentada(b: number, modo: Modo, quem = ['ana']) {
    const n = abrir({ confiar: false, depuracao: false, modo, quem });
    if (b === CARROSSEL) pertoDoCarrossel(n, 'ana');
    else if (b === BALANCO) pertoDoBalanco(n, 'ana');
    else naEstacao(n, 'ana');
    andar(n, 2, ['ana']);
    n.comando('ana', cmd('sentar', { b }));
    andar(n, 1, ['ana']);
    const s = lugar(n, 'ana')!;
    expect(s).toMatchObject({ b: PASSEIOS_BAILE[b] });
    andar(n, segundos((b === 0 ? s.vez : tempo(n)) + 4 - tempo(n)), ['ana']);
    return { n, s };
  }
  /** Um passo cru (a tela não responde nada): os eventos de `quem`. */
  function passo(n: Nucleo, quem = 'ana'): Ev[] {
    n.passo();
    const evs: Ev[] = [];
    for (const [q, f] of n.quadros()) if (q === quem) evs.push(...(f.eventos ?? []));
    return evs;
  }
  const saltos = (evs: Ev[]) => evs.filter((e) => e.e === 'teleporte');
  type Desceu = { x: number; y: number; z: number; fim?: true };
  const desceuDe = (evs: Ev[]) => evs.find((e) => e.e === 'baileDesceu' && e.quem === 'ana') as Desceu | undefined;
  /** A 70 blocos da última posição dela, longe da saída e do lugar de nascer (a folga velha deixava). */
  function longeDeTudo(n: Nucleo, d: Desceu): [number, number, number] {
    const j = n.estado.jogadores.get('ana')!;
    for (const a of [0, 1, 2, 3, 4, 5, 6, 7].map((k) => (k * Math.PI) / 4)) {
      const x = j.tel.x + Math.cos(a) * 70;
      const z = j.tel.z + Math.sin(a) * 70;
      if (Math.hypot(x - d.x, z - d.z) > 20 && Math.hypot(x - j.spawn.x, z - j.spawn.z) > 20) return [x, plano().h + 1, z];
    }
    throw new Error('sem lugar longe de tudo');
  }
  /** A posição longe é recusada (volta para onde estava); a da saída vale, sem "teleporte". */
  function conferirDescida(n: Nucleo, d: Desceu, rotulo: string): void {
    const j = n.estado.jogadores.get('ana')!;
    const antes = { x: j.tel.x, z: j.tel.z };
    const [lx, ly, lz] = longeDeTudo(n, d);
    n.comando('ana', tel(lx, ly, lz));
    const recusa = saltos(passo(n));
    expect(recusa, `${rotulo}: a posição a 70 blocos`).toEqual([expect.objectContaining({ x: antes.x, z: antes.z })]);
    expect(Math.hypot(j.tel.x - antes.x, j.tel.z - antes.z), rotulo).toBeLessThan(0.01);
    n.comando('ana', tel(d.x, d.y, d.z));
    expect(saltos(passo(n)), `${rotulo}: a saída`).toEqual([]);
    expect(Math.hypot(j.tel.x - d.x, j.tel.z - d.z), rotulo).toBeLessThan(0.01);
    // e, chegando lá, a janela fecha: a posição longe continua recusada
    n.comando('ana', tel(lx, ly, lz));
    expect(saltos(passo(n)), `${rotulo}: longe, depois da saída`).toHaveLength(1);
  }

  for (const modo of ['sobrevivencia', 'criativo'] as const)
    for (const b of [TREM_I, CARROSSEL, BALANCO])
      it(`${PASSEIOS_BAILE[b]} (${modo}): pede para sair; a posição a 70 blocos é recusada e a da saída vale`, () => {
        const { n } = sentada(b, modo);
        n.comando('ana', cmd('sair'));
        const d = desceuDe(passo(n));
        expect(d).toBeDefined();
        conferirDescida(n, d!, `${PASSEIOS_BAILE[b]} ${modo}`);
      });

  for (const modo of ['sobrevivencia', 'criativo'] as const)
    it(`trem (${modo}): desce no fim da volta; a posição a 70 blocos é recusada e a da estação vale`, () => {
      const { n, s } = sentada(TREM_I, modo);
      let d: Desceu | undefined;
      for (let k = 0; k < segundos(VOLTA_TREM + 2) && !d; k++) {
        const l = lugarNoPasseio(plano(), s, tempo(n));
        if (l) n.comando('ana', tel(l.x, l.y, l.z));
        d = desceuDe(passo(n));
      }
      expect(d).toMatchObject({ fim: true });
      conferirDescida(n, d!, `trem ${modo} no fim`);
    });

  it('calada do meio da volta até depois do fim (a aba em segundo plano): a estação vale quando ela volta, 10 s ou 50 s depois', () => {
    for (const depois of [10, 50]) {
      const { n, s } = sentada(TREM_I, 'sobrevivencia');
      const j = n.estado.jogadores.get('ana')!;
      const [sx, , sz] = saidaDoTrem(trem(), s.i);
      // a tela segue o vagão até ele ficar longe da estação (o laço é pequeno: o ponto mais longe
      // fica a uns 18 blocos dela, bem fora do disco de 8 blocos da saída)
      while (Math.hypot(j.tel.x - sx, j.tel.z - sz) < 15 && tempo(n) < s.vez + VOLTA_TREM - 4) {
        const l = lugarNoPasseio(plano(), s, tempo(n))!;
        n.comando('ana', tel(l.x, l.y, l.z));
        passo(n);
      }
      expect(Math.hypot(j.tel.x - sx, j.tel.z - sz)).toBeGreaterThan(15);
      // calada: o trem acaba a volta e ela desce na estação sem saber
      let d: Desceu | undefined;
      const evs: Ev[] = [];
      const ate = segundos(s.vez + VOLTA_TREM - tempo(n) + 1);
      for (let k = 0; k < ate && !d; k++) {
        const e = passo(n);
        evs.push(...e);
        d = desceuDe(e);
      }
      expect(d).toMatchObject({ fim: true });
      for (let k = 0; k < segundos(depois); k++) evs.push(...passo(n));
      expect(saltos(evs)).toEqual([]);
      // a aba volta: a tela vai para onde o núcleo mandou
      n.comando('ana', tel(d!.x, d!.y, d!.z));
      expect(saltos(passo(n)), `${depois} s depois`).toEqual([]);
      expect(Math.hypot(j.tel.x - d!.x, j.tel.z - d!.z)).toBeLessThan(0.01);
    }
  });

  for (const b of [TREM_I, CARROSSEL, BALANCO])
    it(`${PASSEIOS_BAILE[b]}: as posições do lugar, atrasadas 1,5 s pela rede, ainda chegam depois de descer; a saída vale sem "teleporte"`, () => {
      const { n, s } = sentada(b, 'sobrevivencia');
      const j = n.estado.jogadores.get('ana')!;
      n.comando('ana', cmd('sair'));
      const evs = passo(n);
      const d = desceuDe(evs);
      expect(d).toBeDefined();
      // (cada passo recebe o lugar de 1,5 s antes, e a tela já pulou para a saída lá na frente)
      for (let k = 0; k < segundos(1.5); k++) {
        const l = lugarNoPasseio(plano(), s, tempo(n) - 1.5)!;
        n.comando('ana', tel(l.x, l.y, l.z));
        evs.push(...passo(n));
      }
      for (let k = 0; k < segundos(1); k++) {
        n.comando('ana', tel(d!.x, d!.y, d!.z));
        evs.push(...passo(n));
      }
      expect(saltos(evs)).toEqual([]);
      expect(lugar(n, 'ana')).toBeNull();
      expect(Math.hypot(j.tel.x - d!.x, j.tel.z - d!.z)).toBeLessThan(0.01);
    });

  it('um pulo para perto de um amigo ainda a caminho não se perde quando ela desce logo depois', () => {
    const { n } = sentada(CARROSSEL, 'sobrevivencia', ['ana', 'bia']);
    // (a Bia longe da Ana e do lugar de nascer: só a janela do pulo deixa a Ana chegar lá)
    const a = n.estado.jogadores.get('ana')!;
    const [bx, bz] = [a.tel.x + 100, a.tel.z];
    expect(Math.hypot(bx - a.spawn.x, bz - a.spawn.z)).toBeGreaterThan(80);
    ir(n, 'bia', bx, bz);
    passo(n);
    n.comando('ana', { t: 'pularPerto', alvo: 'bia' } as Comando);
    const pulo = passo(n).find((e) => e.e === 'teleporte') as { x: number; y: number; z: number } | undefined;
    expect(pulo).toBeDefined();
    // pede para sair antes de a posição de perto da Bia chegar
    n.comando('ana', cmd('sair'));
    passo(n);
    n.comando('ana', tel(pulo!.x, pulo!.y, pulo!.z));
    expect(saltos(passo(n))).toEqual([]);
    const j = n.estado.jogadores.get('ana')!;
    expect(Math.hypot(j.tel.x - pulo!.x, j.tel.z - pulo!.z)).toBeLessThan(0.01);
  });

  // Revisão de 7 dez (o apontamento 5): montar no brinquedo de andar sentada num passeio desce dele
  // (um lugar por vez), na saída, como quem pede para sair. Também a montaria que esperava a janela
  // da aparência (`aparenciaPendente`).
  const MONTADA = { nome: 'Ana', modelo: 'herbolaria', premium: { andar: 'motoquinha-dourada' }, montado: true };
  for (const b of [TREM_I, CARROSSEL, BALANCO])
    for (const pendente of [false, true])
      it(`${PASSEIOS_BAILE[b]}: montar no brinquedo de andar desce do passeio, na saída${pendente ? ' (a montaria que esperava a janela)' : ''}`, () => {
        const { n } = sentada(b, 'sobrevivencia');
        const j = n.estado.jogadores.get('ana')!;
        const evs: Ev[] = [];
        if (pendente) {
          // uma troca de roupa agora; a montaria logo depois espera a janela e entra quando ela fecha
          n.comando('ana', { t: 'aparencia', aparencia: { nome: 'Ana', modelo: 'herbolaria' } } as Comando);
          evs.push(...passo(n));
          n.comando('ana', { t: 'aparencia', aparencia: MONTADA } as Comando);
          evs.push(...passo(n));
          expect(lugar(n, 'ana')).not.toBeNull();
          expect(j.aparenciaPendente).toMatchObject({ montado: true });
          for (let k = 0; k < segundos(1); k++) evs.push(...passo(n));
        } else {
          n.comando('ana', { t: 'aparencia', aparencia: MONTADA } as Comando);
          evs.push(...passo(n));
        }
        expect(j.perfil.aparencia.montado).toBe(true);
        expect(lugar(n, 'ana')).toBeNull();
        const d = desceuDe(evs);
        expect(d).toBeDefined();
        // a saída do brinquedo dela (no trem, a estação), e a posição de lá vale
        if (b === TREM_I) expect(Math.hypot(d!.x - trem().saida[0], d!.z - trem().saida[2])).toBeLessThan(3);
        n.comando('ana', tel(d!.x, d!.y, d!.z));
        expect(saltos(passo(n))).toEqual([]);
        expect(Math.hypot(j.tel.x - d!.x, j.tel.z - d!.z)).toBeLessThan(0.01);
      });

  it('na fila da estação (o trem fora), montar só tira da fila: continua em pé onde está', () => {
    const n = abrir({ confiar: false, depuracao: false, modo: 'sobrevivencia', quem: ['ana', 'bia'] });
    naEstacao(n, 'ana', 0);
    naEstacao(n, 'bia', 1);
    andar(n, 2, ['ana', 'bia']);
    n.comando('bia', cmd('sentar', { b: TREM_I }));
    andar(n, 1, ['ana', 'bia']);
    const sb = lugar(n, 'bia')!;
    // o trem sai com a Bia; a Ana senta com ele fora: fica na fila
    andar(n, segundos(sb.vez + 4 - tempo(n)), ['ana', 'bia']);
    n.comando('ana', cmd('sentar', { b: TREM_I }));
    andar(n, 1, ['ana', 'bia']);
    expect(lugar(n, 'ana')).toMatchObject({ b: 'trem' });
    expect(lugar(n, 'ana')!.vez).toBeGreaterThan(sb.vez);
    n.comando('ana', { t: 'aparencia', aparencia: MONTADA } as Comando);
    const evs = passo(n);
    expect(lugar(n, 'ana')).toBeNull();
    expect(desceuDe(evs)).toBeUndefined();
    expect(saltos(evs)).toEqual([]);
    expect(n.estado.jogadores.get('ana')!.perfil.aparencia.montado).toBe(true);
  });
});
