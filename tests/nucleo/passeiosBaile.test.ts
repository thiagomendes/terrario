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
import { lugarNoPasseio, noPasseioDaVista } from '../../src/jogo/passeiosBaile';
import { LONGE_DA_CADEIRA } from '../../src/nucleo/cadeiras';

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
}
function abrir({ confiar = true, quem = ['ana', 'bia'], modo = 'criativo', depuracao = true }: Abrir = {}): Nucleo {
  definirEstiloMundo(BAILE);
  limparPovoados();
  const n = criarNucleo({ semente: SEMENTE, modo, versaoMundo: 2, confiarNoCliente: confiar, depuracao, dono: 'ana' });
  for (const q of quem) n.conectar(q, { perfil: { apelido: q, aparencia: {} } });
  return n;
}
type Ev = EventoNucleo;
const plano = () => baileDoMundo(SEMENTE)!;
const trem = () => plano().passeios.trem;
const cmd = (a: string, extra: Record<string, unknown> = {}) => ({ t: 'baile', a, ...extra }) as unknown as Comando;
const tempo = (n: Nucleo) => n.estado.baile!.vistaDe('ana').t;
const vista = (n: Nucleo) => n.estado.baile!.vistaDe('ana').pa;
const lugar = (n: Nucleo, q: string) => noPasseioDaVista(vista(n), q);

/** Vai para (x, z) no chão da festa (de uma vez, como depois de um pulo). */
function ir(n: Nucleo, quem: string, x: number, z: number, y = plano().h + 1): void {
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
  for (let i = 0; i < k; i++) {
    const t = tempo(n);
    for (const q of quem) {
      if (!n.estado.jogadores.has(q)) continue;
      const s = lugar(n, q);
      const l = s ? lugarNoPasseio(plano(), s, t) : null;
      if (l) n.comando(q, tel(l.x, l.y, l.z));
    }
    n.passo();
    for (const [q, f] of n.quadros()) {
      const evs = f.eventos ?? [];
      r.set(q, [...(r.get(q) ?? []), ...evs]);
      for (const e of evs)
        if (e.e === 'baileDesceu' && e.quem === q) n.comando(q, tel(e.x, e.y, e.z));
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
      const n = abrir({ confiar, quem: ['ana'] });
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
      // a volta inteira, com a tela seguindo o lugar: nenhum "teleporte" de volta na nuvem
      const volta = andar(n, segundos(s.vez + VOLTA_TREM - tempo(n)) + 2);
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
      const n = abrir({ confiar });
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
      const n = abrir({ confiar, quem: ['ana', 'bia', 'caio'] });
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
      const n = abrir({ confiar });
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
      const n = abrir({ confiar });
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
      andar(n, 2, ['bia']);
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
      const n = abrir({ confiar, quem: ['ana'] });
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

describe('spec 027 (parte 3, T33): os passeios que ainda não existem', () => {
  it('na nuvem, sentar no passeio 1 ou 2 (o carrossel e o balanço são da T35) não faz nada nem derruba a sala', () => {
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
