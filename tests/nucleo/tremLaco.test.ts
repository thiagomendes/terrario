import { afterAll, describe, expect, it } from 'vitest';
import '../../src/temas/todos';
import { obterTema } from '../../src/temas';
import { criarNucleo, type Nucleo } from '../../src/nucleo/nucleo';
import { baileDoMundo, definirEstiloMundo, ESTILO_PADRAO, indice, TAM_X, TAM_Z } from '../../src/world/chunk';
import { limparPovoados } from '../../src/world/povoado';
import { Bloco } from '../../src/world/blocks';
import { empacotar } from '../../src/world/edicoes';
import { Protecao, naoColoca, protecaoDoMundo } from '../../src/world/protecao';
import { comPecasDaVila } from '../../src/world/vilaSolidos';
import {
  ALTURA_JOGADOR,
  MEIA_LARGURA,
  colideCorpo,
  criarJogador,
  passoFisica,
  type Solido,
} from '../../src/player/fisica';
import type { Comando, EventoNucleo } from '../../src/nucleo/protocolo';
import { idDoBloco } from '../../src/jogo/itens';
import { FORMA_CAMA, celulasDaForma, metaDoMovel } from '../../src/jogo/moveis';
import { celulasDoTubo } from '../../src/jogo/torreBaile';
import { celulasDosBrinquedos } from '../../src/jogo/brinquedosBaile';
import { celulasDosArcos } from '../../src/jogo/arcosBaile';
import {
  CERCA_TREM,
  ESPERA_TREM,
  VOLTA_TREM,
  celulasDoMiolo,
  celulasDoTrem,
  colunaDoLaco,
  comprimentoDoTrilho,
  distanciaAoTrilho,
  pontoDoTrilho,
  noLaco,
  presoNoLaco,
  zonaSemBichosDoTrem,
} from '../../src/jogo/tremBaile';
import { lugarNoPasseio, noPasseioDaVista } from '../../src/jogo/passeiosBaile';
import { VERSAO_DENTRO_BAILE } from '../../src/nucleo/baileDentro';
import { ESPERA_LACO } from '../../src/nucleo/baile';

/**
 * Spec 027, parte 3 (T34) no núcleo: o laço do Trem das Risadas é do trem. O volume é `PASSAGEM`
 * (ninguém constrói no caminho), os mundos salvos passam pela conversão 3 (o bloco volta à mochila
 * do dono, o móvel sai inteiro; o mundo da parte 2 passa só pelo laço), a cerca segura quem anda e
 * quem pula, e ninguém fica preso dentro dela: quem entra, salva ou pisa no laço fora do trem vai
 * para a estação, e o pulo para perto do amigo sentado cai do lado de fora. Sem bichos soltos no
 * laço. No aparelho e na nuvem (`confiar: false`).
 */
const BAILE = obterTema('noite-das-fantasias').mundo;
const SEMENTE = 1337;
afterAll(() => {
  definirEstiloMundo(ESTILO_PADRAO);
  limparPovoados();
});

interface Tel {
  voando?: boolean;
  noChao?: boolean;
}
function tel(x: number, y: number, z: number, o: Tel = {}): Comando {
  return {
    t: 'jogador',
    x,
    y,
    z,
    yaw: 0,
    pitch: 0,
    olhos: y + 1.62,
    noChao: o.noChao ?? !o.voando,
    voando: !!o.voando,
    vel: 0,
    correndo: false,
    submerso: false,
    quedas: [],
    pulos: 0,
    golpes: 0,
    slot: 0,
  };
}
interface Abrir {
  confiar?: boolean;
  quem?: string[];
  modo?: 'criativo' | 'sobrevivencia';
  dados?: Record<string, unknown>;
  salvos?: Record<string, { x: number; y: number; z: number }>;
  /** Sem ela, na nuvem, cada posição passa pela conferência de "não saltar" (a de verdade). */
  depuracao?: boolean;
}
function abrir({
  confiar = true,
  quem = ['ana', 'bia'],
  modo = 'criativo',
  dados,
  salvos,
  depuracao = true,
}: Abrir = {}): Nucleo {
  definirEstiloMundo(BAILE);
  limparPovoados();
  const n = criarNucleo({
    semente: SEMENTE,
    modo,
    versaoMundo: 2,
    confiarNoCliente: confiar,
    depuracao,
    dono: 'ana',
    ...(dados ? { dados: dados as never } : {}),
  });
  for (const q of quem) {
    const s = salvos?.[q];
    n.conectar(q, {
      perfil: { apelido: q, aparencia: {} },
      ...(s ? { salvo: { pos: { ...s, yaw: 0, pitch: 0 } } as never } : {}),
    });
  }
  return n;
}
type Ev = EventoNucleo;
const plano = () => baileDoMundo(SEMENTE)!;
const trem = () => plano().passeios.trem;
const Y = () => trem().trilho.y;
const cmd = (a: string, extra: Record<string, unknown> = {}) => ({ t: 'baile', a, ...extra }) as unknown as Comando;
const tempo = (n: Nucleo) => n.estado.baile!.vistaDe('ana').t;
const lugar = (n: Nucleo, q: string) => noPasseioDaVista(n.estado.baile!.vistaDe('ana').pa, q);
/** Um ponto no meio do trilho, na reta de baixo (a do túnel não: logo antes dele). */
const noTrilho = (): [number, number] => {
  const t = trem().trilho;
  return [t.cx + t.meio - 1, t.cz + t.raio];
};

function eventos(n: Nucleo, quem: string): Ev[] {
  n.passo();
  return n.quadros().get(quem)?.eventos ?? [];
}
const teleporte = (evs: Ev[]) => evs.find((e) => e.e === 'teleporte');
/** Vai de uma vez (como depois de um pulo) para (x, y, z). */
function ir(n: Nucleo, quem: string, x: number, y: number, z: number, o: Tel = {}): void {
  n.estado.jogadores.get(quem)!.saltoPermitido = true;
  n.comando(quem, tel(x, y, z, o));
}
/** Os passos do núcleo, com a tela de quem está sentado seguindo o lugar dela. */
function andar(n: Nucleo, k: number, quem: string[]): void {
  for (let i = 0; i < k; i++) {
    const t = tempo(n);
    for (const q of quem) {
      const s = lugar(n, q);
      const l = s ? lugarNoPasseio(plano(), s, t) : null;
      if (l) n.comando(q, tel(l.x, l.y, l.z));
    }
    n.passo();
    n.quadros();
  }
}
const segundos = (s: number) => Math.ceil(s / 0.05);

/** Uma edição no formato salvo (o chunk e o índice da célula). */
function edicoesCom(celulas: [number, number, number, number][]): Record<string, [number, number][]> {
  const out: Record<string, [number, number][]> = {};
  for (const [x, y, z, v] of celulas) {
    const cx = Math.floor(x / TAM_X);
    const cz = Math.floor(z / TAM_Z);
    (out[`${cx},${cz}`] ??= []).push([indice(x - cx * TAM_X, y, z - cz * TAM_Z), v]);
  }
  return out;
}

describe('spec 027 (T34): o volume do laço é PASSAGEM', () => {
  it('o trilho, o túnel, a estação e a cerca: ninguém constrói; fora do laço, o gramado de sempre', () => {
    definirEstiloMundo(BAILE);
    limparPovoados();
    const t = trem();
    const cels = celulasDoTrem(t);
    expect(cels.length).toBeGreaterThan(500);
    for (const [x, y, z] of cels) expect(protecaoDoMundo(x, y, z, SEMENTE), `${x},${y},${z}`).toBe(Protecao.PASSAGEM);
    // o gramado do lado de fora da cerca (longe dela) continua livre para construir
    const { cx, cz, raio } = t.trilho;
    const [fx, fz] = [Math.floor(cx) + 2, Math.floor(cz + raio + CERCA_TREM.afastada + 2.5)];
    expect(Number.isFinite(fx + fz)).toBe(true);
    expect(noLaco(t, fx + 0.5, fz + 0.5, 0.8)).toBe(false);
    expect(protecaoDoMundo(fx, Y(), fz, SEMENTE)).toBe(Protecao.LIVRE);
  });

  it('pôr um bloco no trilho é recusado (e do lado de fora da cerca, não), no aparelho e na nuvem', () => {
    let id = 1;
    for (const confiar of [true, false]) {
      const n = abrir({ confiar, quem: ['ana'] });
      const t = trem();
      const [x, z] = noTrilho();
      // de pé do lado de fora da cerca, ao alcance dos dois lugares
      const pe = t.trilho.cz + t.trilho.raio + CERCA_TREM.afastada + 1.2;
      ir(n, 'ana', x, Y(), pe);
      n.passo();
      n.quadros();
      n.estado.jogadores.get('ana')!.inventario.definir(0, { item: idDoBloco(Bloco.PEDREGULHO), qtd: 8 });
      const por = (cx: number, cz: number) => {
        n.comando('ana', { t: 'colocar', id: id++, x: cx, y: Y(), z: cz, bloco: Bloco.PEDREGULHO, meta: 0, slot: 0 } as Comando);
        n.passo();
        n.quadros();
      };
      const fora: [number, number] = [Math.floor(x) + 2, Math.floor(pe) + 1];
      expect(noLaco(t, fora[0] + 0.5, fora[1] + 0.5, 0.8)).toBe(false);
      por(...fora);
      expect(n.estado.edicoes.obter(fora[0], Y(), fora[1]), `fora, confiar ${confiar}`).toBe(Bloco.PEDREGULHO);
      por(Math.floor(x), Math.floor(z));
      expect(n.estado.edicoes.obter(Math.floor(x), Y(), Math.floor(z)), `no trilho, confiar ${confiar}`).toBeUndefined();
    }
  });
});

describe('spec 027 (T34): a conversão 3 dos mundos salvos', () => {
  const t = () => trem();
  /**
   * Uma célula do trilho, no chão, e uma do tubo da torre (parte 2), no chão do gramado. E (revisão
   * de 7 dez, o apontamento 6) uma do carrossel, uma do balanço e uma de um arco, no chão: a parte
   * 3 é mais que o laço.
   */
  const celulas = () => {
    const laco = celulasDoTrem(t()).find(([x, y, z]) => y === Y() && distanciaAoTrilho(t(), x + 0.5, z + 0.5) < 0.5)!;
    const tubo = celulasDoTubo(plano()).filter(([, y]) => y === plano().h + 1);
    const { carrossel: c, balanco: b, arcos } = plano().passeios;
    const brinquedos = celulasDosBrinquedos(c, b);
    // (o carrossel na beira, onde a criança sobe; o balanço na frente, onde o assento passa)
    const carrossel = brinquedos.find(([x, y, z]) => y === c.y && Math.abs(Math.hypot(x + 0.5 - c.x, z + 0.5 - c.z) - c.beira) < 0.8)!;
    const balanco = brinquedos.find(([x, y, z]) => y === b.y && Math.floor(b.x) === x && z === Math.floor(b.z + b.raio))!;
    const arco = celulasDosArcos(arcos).find(([, y]) => y === arcos[0].y)!;
    const festa: [number, number, number][] = [carrossel, balanco, arco];
    return { laco, tubo: tubo[tubo.length - 1], festa };
  };
  const dadosCom = (baile: Record<string, unknown> | undefined) => {
    const { laco, tubo, festa } = celulas();
    return {
      versao: 1,
      hora: 0.3,
      edicoes: edicoesCom([
        [...laco, empacotar(Bloco.PEDREGULHO, 0, 1)],
        [...tubo, empacotar(Bloco.TIJOLOS, 0, 1)],
        ...festa.map((c): [number, number, number, number] => [...c, empacotar(Bloco.PEDREGULHO, 0, 1)]),
      ]),
      extras: { donos: [['bia', 'bia']], camas: 2, ...(baile ? { baile } : {}) },
    };
  };
  const pedra = idDoBloco(Bloco.PEDREGULHO);
  const tijolo = idDoBloco(Bloco.TIJOLOS);

  it('o mundo da parte 1 (sem a marca) passa pelas duas: o tubo e o laço voltam para a dona', () => {
    const { laco, tubo, festa } = celulas();
    const n = abrir({ confiar: false, quem: ['bia'], dados: dadosCom(undefined) });
    expect(n.estado.edicoes.obter(...laco)).toBeUndefined();
    expect(n.estado.edicoes.obter(...tubo)).toBeUndefined();
    for (const c of festa) expect(n.estado.edicoes.obter(...c), c.join()).toBeUndefined();
    const inv = n.estado.jogadores.get('bia')!.inventario;
    expect(inv.contar(pedra)).toBe(1 + festa.length);
    expect(inv.contar(tijolo)).toBe(1);
    expect(n.salvar().extras['baile']).toEqual({ v: 3 });
  });

  it('o mundo da parte 2 (a marca 2) passa só pelo laço: o tubo, construído depois, fica', () => {
    const { laco, tubo, festa } = celulas();
    const n = abrir({ confiar: false, quem: ['bia'], dados: dadosCom({ v: 2 }) });
    expect(n.estado.edicoes.obter(...laco)).toBeUndefined();
    expect(n.estado.edicoes.obter(...tubo)).toBe(Bloco.TIJOLOS);
    for (const c of festa) expect(n.estado.edicoes.obter(...c), c.join()).toBeUndefined();
    const inv = n.estado.jogadores.get('bia')!.inventario;
    expect(inv.contar(pedra)).toBe(1 + festa.length);
    expect(inv.contar(tijolo)).toBe(0);
    expect(n.salvar().extras['baile']).toEqual({ v: 3 });
  });

  it('o mundo já na 3 não passa de novo; uma marca mexida conta como nenhuma', () => {
    const { laco, tubo, festa } = celulas();
    expect(VERSAO_DENTRO_BAILE).toBe(3);
    const n = abrir({ confiar: false, quem: ['bia'], dados: dadosCom({ v: 3 }) });
    expect(n.estado.edicoes.obter(...laco)).toBe(Bloco.PEDREGULHO);
    expect(n.estado.edicoes.obter(...tubo)).toBe(Bloco.TIJOLOS);
    for (const c of festa) expect(n.estado.edicoes.obter(...c), c.join()).toBe(Bloco.PEDREGULHO);
    expect(n.estado.jogadores.get('bia')!.inventario.contar(pedra)).toBe(0);
    for (const v of ['2', 2.5, -1, null]) {
      const m = abrir({ confiar: false, quem: ['bia'], dados: dadosCom({ v }) });
      expect(m.estado.edicoes.obter(...laco), `v ${String(v)}`).toBeUndefined();
      expect(m.estado.edicoes.obter(...tubo), `v ${String(v)}`).toBeUndefined();
      for (const c of festa) expect(m.estado.edicoes.obter(...c), `v ${String(v)} ${c.join()}`).toBeUndefined();
    }
    // a marca de um núcleo mais novo fica como está
    const k = abrir({ confiar: false, quem: ['bia'], dados: dadosCom({ v: 4 }) });
    expect(k.estado.edicoes.obter(...laco)).toBe(Bloco.PEDREGULHO);
    expect(k.salvar().extras['baile']).toEqual({ v: 4 });
  });

  it('o sofá da Bia cruzando a beira do laço sai inteiro e volta uma vez, quando ela entrar', () => {
    const cels = new Set(celulasDoTrem(t()).map((c) => c.join()));
    // uma célula do chão do laço com a da esquerda (-x) fora dele: a âncora fora, a segunda parte
    // (à direita, +x, olhando para +z) dentro
    const [x, y, z] = celulasDoTrem(t()).find(([cx, cy, cz]) => cy === Y() && !cels.has([cx - 1, cy, cz].join()))!;
    const dados = {
      versao: 1,
      hora: 0.3,
      edicoes: edicoesCom([
        [x - 1, y, z, empacotar(Bloco.SOFA, metaDoMovel(0, 0), 1)],
        [x, y, z, empacotar(Bloco.SOFA, metaDoMovel(0, 1), 1)],
      ]),
      extras: { donos: [['bia', 'bia']], camas: 2, baile: { v: 2 } },
    };
    // só a Ana (a dona do mundo) está: o sofá espera a Bia, salvo com o mundo
    const n = abrir({ confiar: false, quem: ['ana'], dados });
    expect(n.estado.edicoes.obter(x - 1, y, z)).toBeUndefined();
    expect(n.estado.edicoes.obter(x, y, z)).toBeUndefined();
    expect(n.estado.jogadores.get('ana')!.inventario.contar(idDoBloco(Bloco.SOFA))).toBe(0);
    const salvo = n.salvar();
    expect(salvo.extras['baile']).toEqual({ v: 3, dv: { bia: [[idDoBloco(Bloco.SOFA), 1]] } });
    // a sala da nuvem trocou antes de ela entrar: a espera reabre noutro núcleo, sem converter de novo
    const m = abrir({ confiar: false, quem: ['ana'], dados: { ...dados, edicoes: {}, extras: salvo.extras } });
    m.conectar('bia', { perfil: { apelido: 'bia', aparencia: {} } });
    expect(m.estado.jogadores.get('bia')!.inventario.contar(idDoBloco(Bloco.SOFA))).toBe(1);
    expect(m.salvar().extras['baile']).toEqual({ v: 3 });
  });

  /**
   * Revisão de 7 dez (o apontamento 3, decisão do dono): o que foi construído no miolo do laço
   * volta à mochila, como no trilho: o bloco inteiro, a cama e o baú com o que tinha dentro. As
   * flores do plano ficam. Quem tinha o lugar de nascer ao lado da cama, no miolo, nasce na estação.
   */
  it('revisão (7 dez): a casinha, o baú cheio e a cama no miolo do laço voltam para a dona; as flores do plano ficam', () => {
    definirEstiloMundo(BAILE);
    limparPovoados();
    const miolo = celulasDoMiolo(t());
    const tem = new Set(miolo.map((c) => c.join()));
    expect(miolo.length).toBeGreaterThan(100);
    // um canto do miolo com espaço para a casinha (2 x 3 de altura), o baú e a cama
    const chao = miolo.filter(([, y]) => y === Y());
    const livre = (x: number, y: number, z: number) => tem.has([x, y, z].join());
    const [x, , z] = chao.find(([cx, , cz]) =>
      [0, 1, 2, 3, 4].every((dx) => [0, 1, 2].every((dz) => livre(cx + dx, Y(), cz + dz) && livre(cx + dx, Y() + 2, cz + dz))),
    )!;
    const casinha: [number, number, number][] = [
      [x, Y(), z],
      [x + 1, Y(), z],
      [x, Y() + 1, z],
      [x + 1, Y() + 1, z],
      [x, Y() + 2, z],
    ];
    const bau: [number, number, number] = [x + 3, Y(), z];
    const cama = celulasDaForma(FORMA_CAMA, x, Y(), z + 2, 0);
    for (const c of cama) expect(livre(c.x, c.y, c.z), 'a cama cabe no miolo').toBe(true);
    const cheio = [
      { item: 'picareta_ferro', qtd: 1, dur: 21 },
      ...Array.from({ length: 3 }, () => ({ item: idDoBloco(Bloco.TIJOLOS), qtd: 64 })),
    ];
    const dados = {
      versao: 1,
      hora: 0.3,
      edicoes: edicoesCom([
        ...casinha.map(([a, b, c]): [number, number, number, number] => [a, b, c, empacotar(Bloco.PEDREGULHO, 0, 1)]),
        [...bau, empacotar(Bloco.BAU, 0, 1)],
        ...cama.map((c): [number, number, number, number] => [c.x, c.y, c.z, empacotar(Bloco.CAMA, metaDoMovel(0, c.parte), 1)]),
      ]),
      extras: { donos: [['bia', 'bia']], camas: 2, baile: { v: 2 }, conteineres: { baus: { [bau.join(',')]: cheio } } },
    };
    // as flores do plano no miolo (blocos que a geração pôs, não edições)
    const n = abrir({ confiar: false, quem: ['ana'], dados });
    const flores = miolo.filter(([a, b, c]) => {
      const v = n.estado.mundo.bloco(a, b, c);
      return v !== Bloco.AR && n.estado.edicoes.obter(a, b, c) === undefined;
    });
    for (const c of [...casinha, bau, ...cama.map((k): [number, number, number] => [k.x, k.y, k.z])])
      expect(n.estado.edicoes.obter(...c), c.join()).toBeUndefined();
    // a Bia entra (com o lugar de nascer ao lado da cama, no miolo): recebe tudo de volta
    n.conectar('bia', {
      perfil: { apelido: 'bia', aparencia: {} },
      salvo: { pos: { x: t().saida[0], y: t().saida[1], z: t().saida[2], yaw: 0, pitch: 0 }, spawn: { x: x + 1.5, z: z + 2.5 } } as never,
    });
    const inv = n.estado.jogadores.get('bia')!.inventario;
    expect(inv.contar(idDoBloco(Bloco.PEDREGULHO))).toBe(5);
    expect(inv.contar(idDoBloco(Bloco.BAU))).toBe(1);
    expect(inv.contar(idDoBloco(Bloco.CAMA))).toBe(1);
    expect(inv.contar(idDoBloco(Bloco.TIJOLOS))).toBe(3 * 64);
    expect(inv.slots.filter((s) => s?.item === 'picareta_ferro')).toEqual([{ item: 'picareta_ferro', qtd: 1, dur: 21 }]);
    // as flores do plano continuam onde estavam
    for (const [a, b, c] of flores) expect(n.estado.mundo.bloco(a, b, c)).not.toBe(Bloco.AR);
    console.log(`MIOLO: ${miolo.length} células, ${flores.length} blocos do plano que ficam`);
    // o lugar de nascer dela não fica dentro da cerca: na estação
    const s = n.estado.jogadores.get('bia')!.spawn;
    expect(noLaco(t(), s.x, s.z)).toBe(false);
    expect([s.x, s.z]).toEqual([t().saida[0], t().saida[2]]);
    // e ninguém põe bloco no miolo (a PASSAGEM, como no trilho; as flores do plano são da estrutura)
    for (const [a, b, c] of miolo) {
      const p = protecaoDoMundo(a, b, c, SEMENTE);
      expect(naoColoca(p), `${a},${b},${c}`).toBe(true);
      if (n.estado.mundo.bloco(a, b, c) === Bloco.AR) expect(p, `${a},${b},${c}`).toBe(Protecao.PASSAGEM);
    }
  });
});

describe('spec 027 (T34): a cerca segura, e só se entra pela estação', () => {
  /** O mundo sólido da tela (os blocos e as peças, com a cerca), na festa. */
  function solido(): Solido {
    definirEstiloMundo(BAILE);
    limparPovoados();
    const h = plano().h;
    return comPecasDaVila(((_x: number, y: number) => y <= h) as Solido, SEMENTE);
  }

  it('andando, correndo e pulando contra a cerca, de fora, ninguém passa (em volta do laço todo)', () => {
    const s = solido();
    const t = trem();
    const L = comprimentoDoTrilho(t);
    let testados = 0;
    // de 40 pontos do trilho, para fora, a 1 bloco da cerca: de frente para o trilho
    for (let k = 0; k < 40; k++) {
      const q = pontoDoTrilho(t, (k / 40) * L);
      let [nx, nz] = [q.dz, -q.dx];
      if (noLaco(t, q.x + nx * 4, q.z + nz * 4)) [nx, nz] = [-nx, -nz];
      const d = CERCA_TREM.afastada + 1;
      const [px, pz] = [q.x + nx * d, q.z + nz * d];
      // (quem começaria dentro de uma peça, a mesinha do piquenique, fica de fora)
      if (noLaco(t, px, pz, 0.35) || colideCorpo(s, px, Y(), pz, MEIA_LARGURA, ALTURA_JOGADOR)) continue;
      testados++;
      const j = criarJogador(px, Y(), pz);
      const yaw = Math.atan2(-nx, -nz);
      let perto = d;
      for (let i = 0; i < 4 * 60; i++) {
        passoFisica(j, { frente: 1, direita: 0, pular: true, correr: true, yaw }, 1 / 60, s);
        expect(presoNoLaco(t, j.x, j.y, j.z), `de ${px.toFixed(1)},${pz.toFixed(1)}`).toBe(false);
        perto = Math.min(perto, Math.hypot(j.x - q.x, j.z - q.z));
      }
      // (e chegou a encostar na cerca: a conta não passa por ficar longe; nas curvas a caixa de
      // cada pedaço da cerca é a do pedaço inteiro, um pouco para fora)
      expect(perto).toBeLessThan(d - 0.3);
    }
    expect(testados).toBeGreaterThan(30);
  });

  it('o pulo do chão não passa da altura que a cerca segura', () => {
    // a conta da física: v²/2g
    expect((8.5 * 8.5) / (2 * 25)).toBeLessThan(CERCA_TREM.solida);
  });
});

describe('spec 027 (T34): ninguém fica preso dentro da cerca', () => {
  for (const confiar of [true, false]) {
    const onde = confiar ? 'no aparelho' : 'na nuvem';
    // (revisão de 7 dez, o apontamento 6: na nuvem, sem os atalhos de depuração, e as posições que
    // estavam a caminho, 150 ms de rede, chegam depois do salto ou da descida)
    const velhas = confiar ? 1 : 3;

    it(`quem pisa no laço fora do trem volta à estação (voando, não; uma vez por ${ESPERA_LACO} s) ${onde}`, () => {
      const n = abrir({ confiar, depuracao: confiar, quem: ['ana', 'bia'] });
      const t = trem();
      const [x, z] = noTrilho();
      // voando por cima do trilho: nada
      ir(n, 'bia', x, Y() + 1, z, { voando: true });
      expect(teleporte(eventos(n, 'bia'))).toBeUndefined();
      // pousou no trilho: vai para a estação
      ir(n, 'bia', x, Y(), z);
      const e = teleporte(eventos(n, 'bia'));
      expect(e).toMatchObject({ e: 'teleporte', x: t.saida[0], y: t.saida[1], z: t.saida[2] });
      const j = n.estado.jogadores.get('bia')!;
      expect([j.tel.x, j.tel.y, j.tel.z]).toEqual([...t.saida]);
      // a tela ainda manda a posição de antes do salto: não vira outro salto
      for (let k = 0; k < velhas; k++) {
        n.comando('bia', tel(x, Y(), z));
        expect(teleporte(eventos(n, 'bia'))).toBeUndefined();
      }
      // chegou na estação: fica (nada de puxar de volta)
      n.comando('bia', tel(t.saida[0], t.saida[1], t.saida[2]));
      expect(teleporte(eventos(n, 'bia'))).toBeUndefined();
      expect(n.estado.jogadores.get('bia')!.tel.x).toBeCloseTo(t.saida[0]);
      // depois da espera, pisar de novo no laço leva de novo
      for (let i = 0; i < segundos(ESPERA_LACO); i++) n.passo();
      n.quadros();
      ir(n, 'bia', x, Y(), z);
      expect(teleporte(eventos(n, 'bia'))).toBeTruthy();
    });

    it(`quem vai sentado no trem, a volta inteira, não é tirado do laço; desce na estação e fica ${onde}`, () => {
      const n = abrir({ confiar, depuracao: confiar, quem: ['ana'] });
      const [sx, sy, sz] = trem().saida;
      ir(n, 'ana', sx, sy, sz);
      n.passo();
      n.quadros();
      n.comando('ana', cmd('sentar', { b: 0 }));
      let saltos = 0;
      // (as posições da tela, a caminho: cada uma chega `velhas - 1` passos depois de sair)
      const aCaminho: Comando[] = [];
      let saida: [number, number, number] | null = null;
      const passos = segundos(ESPERA_TREM + VOLTA_TREM - 1);
      for (let i = 0; i < passos + segundos(2); i++) {
        const s = lugar(n, 'ana');
        const l = s ? lugarNoPasseio(plano(), s, tempo(n)) : null;
        if (l) aCaminho.push(tel(l.x, l.y, l.z));
        else if (saida) aCaminho.push(tel(...saida));
        while (aCaminho.length >= velhas) n.comando('ana', aCaminho.shift()!);
        n.passo();
        const evs = n.quadros().get('ana')?.eventos ?? [];
        saltos += evs.filter((e) => e.e === 'teleporte').length;
        const d = evs.find((e) => e.e === 'baileDesceu');
        if (d?.e === 'baileDesceu') saida = [d.x, d.y, d.z];
        if (i === passos - 1) expect(lugar(n, 'ana')).toBeTruthy();
      }
      expect(saltos).toBe(0);
      // desceu no fim da volta e ficou na estação (as posições do vagão que chegaram depois não a
      // tiraram de lá)
      expect(saida).not.toBeNull();
      expect(lugar(n, 'ana')).toBeNull();
      const j = n.estado.jogadores.get('ana')!.tel;
      expect(Math.hypot(j.x - saida![0], j.z - saida![2])).toBeLessThan(0.01);
    });

    it(`quem entra salva no laço (ou sai dele) fica na estação ${onde}`, () => {
      const t = trem();
      const [x, z] = noTrilho();
      const n = abrir({ confiar, depuracao: confiar, quem: ['ana', 'bia'], salvos: { bia: { x, y: Y(), z } } });
      const j = n.estado.jogadores.get('bia')!;
      expect([j.tel.x, j.tel.z]).toEqual([t.saida[0], t.saida[2]]);
      expect(teleporte(eventos(n, 'bia'))).toMatchObject({ x: t.saida[0], z: t.saida[2] });
      // voando dentro da cerca e saiu do mundo: fica salva na estação
      ir(n, 'ana', x, Y() + 0.5, z, { voando: true });
      n.passo();
      n.quadros();
      expect(n.estado.jogadores.get('ana')!.tel.x).toBeCloseTo(x);
      const d = n.desconectar('ana')!;
      expect([d.pos!.x, d.pos!.y, d.pos!.z]).toEqual([...t.saida]);
    });

    it(`o pulo para perto do amigo sentado no trem, e a visita que chega perto dele, caem fora da cerca ${onde}`, () => {
      const n = abrir({ confiar, depuracao: confiar, quem: ['ana', 'bia'] });
      const t = trem();
      const [sx, sy, sz] = t.saida;
      ir(n, 'ana', sx, sy, sz);
      ir(n, 'bia', sx - 6, sy, sz - 3);
      n.passo();
      n.quadros();
      n.comando('ana', cmd('sentar', { b: 0 }));
      const t0 = tempo(n);
      // em vários pontos da volta (a reta da estação, a curva, o túnel, a outra curva)
      let pulos = 0;
      for (const ate of [ESPERA_TREM + 1, 8, 12, 15, 19, 24]) {
        while (tempo(n) - t0 < ate) andar(n, 1, ['ana']);
        expect(lugar(n, 'ana')).toBeTruthy();
        const a = n.estado.jogadores.get('ana')!.tel;
        expect(noLaco(t, a.x, a.z), `a Ana no laço aos ${ate} s`).toBe(true);
        n.estado.jogadores.get('bia')!.passoPulo = -1e9;
        const antes = { ...n.estado.jogadores.get('bia')!.tel };
        n.comando('bia', { t: 'pularPerto', alvo: 'ana' });
        n.passo();
        const e = teleporte(n.quadros().get('bia')?.eventos ?? []);
        if (e?.e !== 'teleporte') continue;
        pulos++;
        expect(colunaDoLaco(t, Math.floor(e.x), Math.floor(e.z)), `aos ${ate} s: ${e.x},${e.z}`).toBe(false);
        expect(presoNoLaco(t, e.x, e.y ?? Y(), e.z)).toBe(false);
        // as posições de antes do pulo, ainda a caminho, e a de perto da Ana: nenhuma vira salto,
        // e ela não é tirada do laço ao chegar (já está fora)
        for (let k = 0; k < velhas; k++) {
          n.comando('bia', tel(antes.x, antes.y, antes.z));
          expect(teleporte(eventos(n, 'bia')), `aos ${ate} s, a velha ${k}`).toBeUndefined();
        }
        n.comando('bia', tel(e.x, e.y ?? Y(), e.z));
        expect(teleporte(eventos(n, 'bia')), `aos ${ate} s, a de perto da Ana`).toBeUndefined();
        expect(n.estado.jogadores.get('bia')!.tel.x).toBeCloseTo(e.x);
      }
      expect(pulos).toBeGreaterThanOrEqual(4);
      // a visita que entra perto da Ana (no túnel)
      n.conectar('caio', { perfil: { apelido: 'caio', aparencia: {} }, perto: 'ana' });
      const c = n.estado.jogadores.get('caio')!.tel;
      expect(colunaDoLaco(t, Math.floor(c.x), Math.floor(c.z))).toBe(false);
    });
  }
});

/**
 * Revisão de código da parte 3 (7 dez), o apontamento 1: na nuvem (sem depuração, com a
 * conferência de "não saltar" de verdade), quem caía dentro do laço e era levado à estação ficava
 * indo e voltando: a posição velha de dentro do laço, ainda a caminho (a rede atrasa 50 a 150 ms),
 * passava pela folga de 80 blocos do salto, e a posição da estação, logo depois, era recusada como
 * salto. Aqui a tela de Bia manda as posições velhas que estavam a caminho e depois fica na estação.
 */
describe('revisão (7 dez): na nuvem, com a rede atrasada, quem cai no laço vai para a estação e fica', () => {
  /** O ponto do trilho, preso no laço, mais perto de estar a `d` blocos (em linha reta) da estação. */
  function pontoA(d: number): [number, number] {
    const t = trem();
    const [sx, , sz] = t.saida;
    const L = comprimentoDoTrilho(t);
    let melhor: [number, number] = [0, 0];
    let erro = Infinity;
    for (let s = 0; s < L; s += 0.1) {
      const q = pontoDoTrilho(t, s);
      if (!presoNoLaco(t, q.x, Y(), q.z)) continue;
      const e = Math.abs(Math.hypot(q.x - sx, q.z - sz) - d);
      if (e < erro) [erro, melhor] = [e, [q.x, q.z]];
    }
    return melhor;
  }
  const saltos = (evs: Ev[]) => evs.filter((e) => e.e === 'teleporte').length;

  function cair(d: number, atraso: number, modo: 'criativo' | 'sobrevivencia') {
    const n = abrir({ confiar: false, depuracao: false, modo, quem: ['ana', 'bia'] });
    const [sx, sy, sz] = trem().saida;
    ir(n, 'bia', sx, sy, sz);
    eventos(n, 'bia');
    // pousou no trilho (de cima de um bloco): vai para a estação
    const [x, z] = pontoA(d);
    ir(n, 'bia', x, Y(), z);
    const primeiro = teleporte(eventos(n, 'bia'));
    // as posições de antes do salto, que já estavam a caminho
    let extras = 0;
    for (let k = 0; k < atraso; k++) {
      n.comando('bia', tel(x, Y(), z));
      extras += saltos(eventos(n, 'bia'));
    }
    // a tela já na estação, parada 2 s
    for (let k = 0; k < segundos(2); k++) {
      n.comando('bia', tel(sx, sy, sz));
      extras += saltos(eventos(n, 'bia'));
    }
    const j = n.estado.jogadores.get('bia')!.tel;
    return {
      n,
      primeiro,
      extras,
      saida: [sx, sz],
      naEstacao: Math.hypot(j.x - sx, j.z - sz) < 0.5 && !presoNoLaco(trem(), j.x, j.y, j.z),
    };
  }

  it('de 2 a 20 blocos da estação, com 1 a 3 posições velhas a caminho, na sobrevivência e no criativo', () => {
    const presas: string[] = [];
    let casos = 0;
    for (const modo of ['sobrevivencia', 'criativo'] as const)
      for (const d of [2, 4, 6, 7, 8, 10, 14, 20])
        for (const atraso of [1, 2, 3]) {
          const r = cair(d, atraso, modo);
          casos++;
          expect(r.primeiro, `${modo} ${d} ${atraso}`).toMatchObject({ e: 'teleporte', x: r.saida[0], z: r.saida[1] });
          if (r.extras > 0 || !r.naEstacao) presas.push(`${modo} a ${d} blocos, ${atraso} velhas: ${r.extras} saltos`);
        }
    console.log(`LAÇO na nuvem: ${presas.length} de ${casos} presas${presas.length ? ` (${presas.slice(0, 4).join('; ')})` : ''}`);
    expect(presas).toEqual([]);
  });

  it('logo depois de ir para a estação, a folga do salto não abre: uma posição a 70 blocos é recusada', () => {
    const n = abrir({ confiar: false, depuracao: false, modo: 'sobrevivencia', quem: ['ana', 'bia'] });
    const [sx, sy, sz] = trem().saida;
    ir(n, 'bia', sx, sy, sz);
    eventos(n, 'bia');
    const [x, z] = pontoA(10);
    ir(n, 'bia', x, Y(), z);
    expect(teleporte(eventos(n, 'bia'))).toMatchObject({ x: sx, z: sz });
    n.comando('bia', tel(sx + 70, sy, sz));
    expect(teleporte(eventos(n, 'bia'))).toMatchObject({ x: sx, z: sz });
    expect(n.estado.jogadores.get('bia')!.tel.x).toBeCloseTo(sx);
  });
});

describe('spec 027 (T34): o laço sem bichos soltos', () => {
  it('ninguém nasce no laço, e quem vem de fora não entra', () => {
    const n = abrir({ quem: ['ana'] });
    const t = trem();
    const zona = zonaSemBichosDoTrem(t);
    // a criança na estação: os bichos nascem em volta dela; e um bando querendo atravessar o laço
    const [sx, sy, sz] = t.saida;
    ir(n, 'ana', sx, sy, sz);
    for (let i = 0; i < 20; i++) n.passo();
    const R = t.trilho.raio + CERCA_TREM.afastada;
    for (let i = 0; i < 6; i++) {
      const c = n.estado.populacao.adicionar(i % 2 ? 'coelho' : 'cervo', t.trilho.cx - 4 + i * 1.5, Y(), t.trilho.cz + R + 1.5);
      c.estado = 'vagar';
      c.alvoX = t.trilho.cx;
      c.alvoZ = t.trilho.cz;
      c.tempoEstado = 30;
    }
    let entrou = 0;
    for (let k = 0; k < 120 * 20; k++) {
      n.passo();
      if (k % 10) continue;
      n.quadros();
      for (const c of n.estado.populacao.lista)
        if (c.tipo !== 'morador' && !c.casa && zona.dentro(c.x, c.z) && noLaco(t, c.x, c.z)) entrou++;
    }
    expect(entrou).toBe(0);
  });
});
