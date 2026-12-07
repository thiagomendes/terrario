import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Scene } from '@babylonjs/core/scene';
import type { JogadorVisto, PerfilJogador } from '../../src/nucleo/protocolo';

/**
 * Auditoria 017: os perfis chegam todos juntos sempre que alguém muda de visual. Só o boneco
 * de quem mudou é refeito; apelido novo só troca o texto da plaquinha.
 */
const aplicar = vi.fn();
const montar = vi.fn();
const vassoura = vi.fn();
const aplicarPose = vi.fn();
// (o balão do gesto é desenho do Babylon: aqui, só de mentirinha)
vi.mock('../../src/render/balaoGesto', () => ({
  criarBalao: () => ({ gesto: null, mostrar() {}, atualizar() {}, descartar() {} }),
}));
vi.mock('../../src/render/personagem', () => ({
  criarPersonagem: () => ({
    aplicarAparencia: aplicar,
    definirMontado: montar,
    definirVassoura: vassoura,
    aplicarPose,
    posicionar: () => {},
    definirLuz: () => {},
    descartar: () => {},
    raiz: { rotation: { x: 0 } },
  }),
}));

/** Página de mentirinha: as plaquinhas são só objetos com texto. */
beforeAll(() => {
  const el = () => ({ className: '', textContent: '', hidden: true, remove() {}, style: {} });
  vi.stubGlobal('document', {
    createElement: el,
    head: { append() {} },
    body: { append() {} },
  });
});

const visto = (id: string): JogadorVisto => ({
  id,
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  pitch: 0,
  vel: 0,
  voando: false,
  noChao: true,
  correndo: false,
  mao: null,
});

describe('outros jogadores: perfis', () => {
  it('só refaz o boneco de quem mudou de visual; apelido novo não refaz nada', async () => {
    const { criarOutrosJogadores } = await import('../../src/render/outrosJogadores');
    const o = criarOutrosJogadores({} as Scene);
    const perfis: Record<string, PerfilJogador> = {
      ana: { apelido: 'Ana', aparencia: { modelo: 'andarilho', pele: 2 } },
      bia: { apelido: 'Bia', aparencia: { modelo: 'andarilho', pele: 3 } },
    };
    o.definirPerfis(perfis);
    o.receber([visto('ana'), visto('bia')]);
    aplicar.mockClear();

    // os mesmos perfis de novo (alguém de fora mudou): ninguém é refeito
    o.definirPerfis(structuredClone(perfis));
    expect(aplicar).not.toHaveBeenCalled();

    // a mesma aparência com as chaves em outra ordem também não
    o.definirPerfis({
      ...perfis,
      ana: { apelido: 'Ana', aparencia: { pele: 2, modelo: 'andarilho' } },
    });
    expect(aplicar).not.toHaveBeenCalled();

    // só o apelido: troca a plaquinha, sem refazer o boneco
    o.definirPerfis({ ...perfis, ana: { ...perfis.ana, apelido: 'Aninha' } });
    expect(aplicar).not.toHaveBeenCalled();
    expect(o.lista.find((j) => j.id === 'ana')?.apelido).toBe('Aninha');

    // a Bia trocou a pele: só ela é refeita, uma vez
    o.definirPerfis({
      ana: { ...perfis.ana, apelido: 'Aninha' },
      bia: { apelido: 'Bia', aparencia: { modelo: 'andarilho', pele: 4 } },
    });
    expect(aplicar).toHaveBeenCalledTimes(1);
    expect(aplicar.mock.calls[0][0]).toMatchObject({ pele: 4 });
  });

  it('spec 036 (T04): o amigo que monta e desce não tem o boneco refeito (só o brinquedo acende)', async () => {
    const { criarOutrosJogadores } = await import('../../src/render/outrosJogadores');
    const o = criarOutrosJogadores({} as Scene);
    const pufs: boolean[] = [];
    o.definirAoMontar((_x, _y, _z, montou) => pufs.push(montou));
    const aPe = { modelo: 'andarilho', pele: 2, premium: { andar: 'patinete-luz' } };
    o.definirPerfis({ ana: { apelido: 'Ana', aparencia: aPe } });
    o.receber([visto('ana')]);
    aplicar.mockClear();
    montar.mockClear();
    o.definirPerfis({ ana: { apelido: 'Ana', aparencia: { ...aPe, montado: true } } });
    o.definirPerfis({ ana: { apelido: 'Ana', aparencia: { ...aPe, montado: true } } });
    expect(aplicar).not.toHaveBeenCalled();
    expect(montar.mock.calls).toEqual([[true]]);
    const ana = () => o.lista.find((j) => j.id === 'ana')!;
    expect(ana().montado).toBe(true);
    expect(ana().refeitos).toBe(0);
    // quem lê a aparência do amigo (o abraço) vê o montado
    expect(o.amigo('ana')?.aparencia.montado).toBe(true);
    o.definirPerfis({ ana: { apelido: 'Ana', aparencia: aPe } });
    expect(aplicar).not.toHaveBeenCalled();
    expect(montar.mock.calls).toEqual([[true], [false]]);
    expect(pufs).toEqual([true, false]);
    // trocar de brinquedo é outra aparência: aí sim o boneco é refeito
    o.definirPerfis({ ana: { apelido: 'Ana', aparencia: { ...aPe, premium: { andar: 'nuvem-fofa' } } } });
    expect(aplicar).toHaveBeenCalledTimes(1);
    expect(ana().refeitos).toBe(1);
  });

  it('spec 027 (T32): pegar e guardar a vassoura não refazem o boneco do amigo (nem pegar montada)', async () => {
    const { criarOutrosJogadores } = await import('../../src/render/outrosJogadores');
    // (a cena de mentirinha: sem câmera, o apelido não aparece)
    const motor = { getRenderingCanvas: () => null, getRenderWidth: () => 1, getRenderHeight: () => 1 };
    const o = criarOutrosJogadores({ activeCamera: null, getEngine: () => motor, getTransformMatrix: () => null } as unknown as Scene);
    const pufs: boolean[] = [];
    o.definirAoMontar((_x, _y, _z, montou) => pufs.push(montou));
    const aPe = { modelo: 'andarilho', pele: 2, premium: { andar: 'patinete-luz' }, fantasia: { id: 'bruxinha-festa', cor: 0 } };
    o.definirPerfis({ ana: { apelido: 'Ana', aparencia: { ...aPe, montado: true } } });
    o.receber([visto('ana')]);
    aplicar.mockClear();
    montar.mockClear();
    vassoura.mockClear();
    const ana = () => o.lista.find((j) => j.id === 'ana')!;
    // montada, pegou a vassoura: desce e pega na mesma mudança (o puf de descer, a vassoura acende)
    o.definirPerfis({ ana: { apelido: 'Ana', aparencia: { ...aPe, vassoura: true } } });
    expect(aplicar).not.toHaveBeenCalled();
    expect(montar.mock.calls).toEqual([[false]]);
    expect(pufs).toEqual([false]);
    expect(vassoura.mock.calls).toEqual([['pes']]);
    expect(o.amigo('ana')?.aparencia).toMatchObject({ vassoura: true });
    expect(o.amigo('ana')?.aparencia.montado).toBeUndefined();
    // dentro de casa (o quadro pergunta onde ela está), a vassoura vai para a mão; fora, volta
    let dentro = true;
    o.definirOndeVassoura(() => ({ dentroDeCasa: dentro, nadando: false }));
    const quadro = () => o.atualizar(1 / 60, 1);
    quadro();
    expect(vassoura.mock.calls.at(-1)).toEqual(['mao']);
    quadro();
    expect(vassoura).toHaveBeenCalledTimes(2);
    dentro = false;
    quadro();
    expect(vassoura.mock.calls.at(-1)).toEqual(['pes']);
    // guardou: apaga
    o.definirPerfis({ ana: { apelido: 'Ana', aparencia: aPe } });
    expect(vassoura.mock.calls.at(-1)).toEqual([null]);
    expect(aplicar).not.toHaveBeenCalled();
    expect(ana().refeitos).toBe(0);
    // quem entra no meio, de vassoura, já a vê nos pés (o boneco nasce com ela)
    o.definirPerfis({ ana: { apelido: 'Ana', aparencia: aPe }, bia: { apelido: 'Bia', aparencia: { ...aPe, vassoura: true } } });
    o.receber([visto('ana'), visto('bia')]);
    const bia = o.lista.find((j) => j.id === 'bia')!;
    expect(bia.vassoura).toBe(true);
    expect(bia.modoVassoura).toBe('pes');
  });

  it('spec 027 (T33): o amigo sentado no trem acena e quem olha vê o braço do tchau (no parque da Vila, como antes)', async () => {
    const { criarOutrosJogadores } = await import('../../src/render/outrosJogadores');
    const { amigoNoPasseio, JUNTAS_PASSEIO } = await import('../../src/render/baile/passeios');
    const { planoDoBaile } = await import('../../src/world/noiteFantasias');
    const motor = { getRenderingCanvas: () => null, getRenderWidth: () => 1, getRenderHeight: () => 1 };
    const o = criarOutrosJogadores({ activeCamera: null, getEngine: () => motor, getTransformMatrix: () => null } as unknown as Scene);
    o.definirPerfis({ ana: { apelido: 'Ana', aparencia: { modelo: 'andarilho', pele: 2 } } });
    o.receber([visto('ana')]);
    const plano = planoDoBaile(1337, { altura: () => 70, nivelMar: 62 });
    const tn = 800;
    const noTrem = amigoNoPasseio(plano, { tr: tn - 5, s: { ana: [0, 4, tn - 6, tn - 5] } }, 'ana', tn)!;
    // (o parque da Vila: as juntas de sempre, sem as do gesto)
    const naVila = { ...noTrem, juntas: noTrem.juntas, juntasComGesto: undefined };
    const braco = (assento: typeof noTrem | typeof naVila, gesto: boolean) => {
      o.definirAssento(() => assento);
      if (gesto) o.gesto('ana', 'acenar');
      aplicarPose.mockClear();
      // (meio segundo de tchau: o braço já está no alto)
      for (let k = 0; k < 30; k++) o.atualizar(1 / 60, 1);
      return (aplicarPose.mock.calls.at(-1)![0] as { bracoDireito: number }).bracoDireito;
    };
    const t = JUNTAS_PASSEIO.trem;
    // sentada, sem gesto: o braço é o do banco
    expect(braco(noTrem, false)).toBeCloseTo(t.bdX!, 6);
    // com o tchau tocando: o braço é o do gesto, e as pernas continuam no banco
    const comGesto = braco(noTrem, true);
    expect(Math.abs(comGesto - t.bdX!)).toBeGreaterThan(0.5);
    expect((aplicarPose.mock.calls.at(-1)![0] as { pernaDireita: number }).pernaDireita).toBeCloseTo(t.pernaD!, 6);
    // no parque da Vila nada muda: as juntas de sentado valem mesmo com o gesto
    expect(braco(naVila, true)).toBeCloseTo(t.bdX!, 6);
  });
});
