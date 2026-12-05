import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import '../../src/temas/todos';
import { obterTema } from '../../src/temas';
import {
  definirEstiloMundo,
  estiloMundo,
  gerarChunk,
  indice,
  vilaDoMundo,
  ALTURA,
} from '../../src/world/chunk';
import { Bloco } from '../../src/world/blocks';
import { criarEdicoes } from '../../src/world/edicoes';
import { criarProvedorBlocos } from '../../src/world/provedor';
import { limparPovoados } from '../../src/world/povoado';
import { criarAbrigo, REGRA_ABRIGO } from '../../src/jogo/abrigo';
import { lugaresProntos } from '../../src/jogo/abrigoProntos';
import { criarLeitorAbrigo } from '../../src/jogo/leitorAbrigo';
import { classeDoSom } from '../../src/jogo/abrigo';

/**
 * Spec 040 (T06): o leitor de blocos do abrigo na cena, com as `Edicoes` e o provedor de verdade:
 * lê o mesmo que o jogo (as edições por cima do gerado), não cria objeto por leitura (uma chamada
 * ao mapa de edições por chunk por medida), nunca chama a geração, e o pior caso cabe no tempo.
 */
const S = 1337;
let antes: ReturnType<typeof estiloMundo>;
beforeAll(() => {
  antes = estiloMundo();
  definirEstiloMundo(obterTema('vila-neon').mundo);
  limparPovoados();
});
afterAll(() => definirEstiloMundo(antes));

/** O mundo da cena: o provedor (só o que já foi guardado) e as edições. */
function cena(guardar: (cx: number, cz: number) => boolean = () => true) {
  let geracoes = 0;
  const provedor = criarProvedorBlocos(S, (cx, cz, s) => {
    geracoes++;
    return gerarChunk(cx, cz, s);
  });
  const edicoes = criarEdicoes(S);
  let pedidosMapa = 0;
  const leitor = criarLeitorAbrigo({
    tem: (cx, cz) => provedor.tem(cx, cz),
    obter: (cx, cz) => provedor.obter(cx, cz),
    mapaDoChunk: (cx, cz) => {
      pedidosMapa++;
      return edicoes.mapaDoChunk!(cx, cz);
    },
  });
  /** Guarda os chunks em volta (como o worker faz ao mandar a malha). */
  const carregar = (x: number, z: number, r = 3) => {
    const cx0 = Math.floor(x / 16);
    const cz0 = Math.floor(z / 16);
    for (let cx = cx0 - r; cx <= cx0 + r; cx++)
      for (let cz = cz0 - r; cz <= cz0 + r; cz++)
        if (guardar(cx, cz)) provedor.registrar(cx, cz, gerarChunk(cx, cz, S));
  };
  /** O bloco como a cena lê (`blocoEm`). */
  const blocoEm = (x: number, y: number, z: number) => {
    if (y < 0 || y >= ALTURA) return Bloco.AR;
    const e = edicoes.obter(x, y, z);
    if (e !== undefined) return e;
    const cx = Math.floor(x / 16);
    const cz = Math.floor(z / 16);
    return provedor.obter(cx, cz)[indice(x - cx * 16, y, z - cz * 16)];
  };
  const abrigo = (pronto?: Parameters<typeof criarAbrigo>[0]['pronto']) =>
    criarAbrigo({
      leitor: leitor.ler,
      antesDeMedir: leitor.novaMedida,
      versaoDoChunk: (cx, cz) => edicoes.versaoDoChunk(cx, cz),
      tem: (cx, cz) => provedor.tem(cx, cz),
      pronto,
    });
  return {
    provedor,
    edicoes,
    leitor,
    carregar,
    blocoEm,
    abrigo,
    geracoes: () => geracoes,
    pedidosMapa: () => pedidosMapa,
  };
}

/** Uma casinha 5 × 5 de tábuas, com teto, montada pelas edições (a porta em z0, no meio). */
function casinha(e: ReturnType<typeof criarEdicoes>, x0: number, y: number, z0: number, porta: boolean) {
  for (let x = x0; x <= x0 + 6; x++)
    for (let z = z0; z <= z0 + 6; z++) {
      const borda = x === x0 || x === x0 + 6 || z === z0 || z === z0 + 6;
      for (let h = 0; h < 4; h++) {
        const vao = porta && x === x0 + 3 && z === z0 && h < 2;
        e.definir(x, y + h, z, borda && !vao ? Bloco.TABUAS : Bloco.AR);
      }
      e.definir(x, y + 4, z, Bloco.TABUAS);
      e.definir(x, y - 1, z, Bloco.TABUAS);
    }
}

describe('spec 040 (T06): o leitor do abrigo na cena', () => {
  it('lê o mesmo que o jogo: as edições por cima do gerado', () => {
    const c = cena();
    c.carregar(40, 40);
    casinha(c.edicoes, 30, 80, 30, true);
    c.leitor.novaMedida();
    for (let x = 26; x < 44; x++)
      for (let z = 26; z < 44; z++)
        for (const y of [0, 40, 79, 80, 81, 84, 127, 128, -1])
          expect(c.leitor.ler(x, y, z), `${x},${y},${z}`).toBe(c.blocoEm(x, y, z));
  });

  it('dentro da casinha: aberto e fechado pela porta; uma chamada ao mapa por chunk por medida', () => {
    const c = cena();
    c.carregar(40, 40);
    // (a casinha atravessa a divisa de chunks em x = 32 e z = 32)
    casinha(c.edicoes, 30, 80, 30, true);
    const a = c.abrigo();
    const pes = { x: 33.5, y: 80, z: 33.5 };
    expect(a.quadro(pes, true)).toBe('aberto');
    expect(a.medidas).toBe(1);
    const caixa = a.ultima!.caixa;
    const chunks =
      (Math.floor(caixa.x1 / 16) - Math.floor(caixa.x0 / 16) + 1) *
      (Math.floor(caixa.z1 / 16) - Math.floor(caixa.z0 / 16) + 1);
    expect(chunks).toBe(4);
    expect(c.pedidosMapa()).toBeLessThanOrEqual(chunks);
    expect(c.leitor.pedidosDeMapa).toBe(c.pedidosMapa());
    // parado: nada
    a.quadro(pes, true);
    expect(a.medidas).toBe(1);
    // fecha a porta (a versão do chunk dela muda): mede de novo, fechado
    const antes = c.pedidosMapa();
    c.edicoes.definir(33, 80, 30, Bloco.TABUAS);
    c.edicoes.definir(33, 81, 30, Bloco.TABUAS);
    expect(a.quadro(pes, true)).toBe('fechado');
    expect(a.medidas).toBe(2);
    expect(c.pedidosMapa() - antes).toBeLessThanOrEqual(chunks);
    // uma edição longe da área (outro chunk) não faz medir de novo
    c.edicoes.definir(80, 70, 80, Bloco.TABUAS);
    a.quadro(pes, true);
    expect(a.medidas).toBe(2);
    expect(c.geracoes()).toBe(0);
  });

  it('com um chunk da área faltando: semMedida, sem chamar a geração; mede quando ele chega', () => {
    // (o chunk 2,1 ainda não chegou do worker)
    const falta = (cx: number, cz: number) => !(cx === 2 && cz === 1);
    const c = cena(falta);
    c.carregar(40, 40);
    casinha(c.edicoes, 26, 80, 26, true);
    const a = c.abrigo();
    const pes = { x: 29.5, y: 80, z: 29.5 };
    a.quadro(pes, true);
    expect(a.ultima?.estado).toBe('semMedida');
    expect(a.ultima?.falta).toEqual({ cx: 2, cz: 1 });
    expect(a.estado).toBe('fora');
    expect(c.geracoes()).toBe(0);
    // parado e o chunk ainda longe: não mede de novo
    a.quadro(pes, true);
    expect(a.medidas).toBe(1);
    // chegou
    c.provedor.registrar(2, 1, gerarChunk(2, 1, S));
    expect(a.quadro(pes, true)).toBe('aberto');
    expect(a.medidas).toBe(2);
    expect(c.geracoes()).toBe(0);
  });

  it('o alarme de tempo do pior caso: a Casa anos 80 inteira e a cobertura grande, abaixo de 5 ms por medida', () => {
    const casa = vilaDoMundo(S)!.pontos.casa;
    const c = cena();
    const mx = (casa.dentro.x0 + casa.dentro.x1) / 2;
    const mz = (casa.dentro.z0 + casa.dentro.z1) / 2;
    c.carregar(mx, mz, 4);
    const pronto = lugaresProntos({ casa });
    const passa = (b: number) => classeDoSom(b) === 'passa';
    // as células andáveis da casa
    const celulas: [number, number][] = [];
    for (let x = casa.dentro.x0; x <= casa.dentro.x1; x++)
      for (let z = casa.dentro.z0; z <= casa.dentro.z1; z++)
        if (passa(c.blocoEm(x, casa.y, z)) && passa(c.blocoEm(x, casa.y + 1, z))) celulas.push([x, z]);
    expect(celulas.length).toBeGreaterThan(200);
    // o pior caso: a célula de mais leituras (cada medida do zero)
    let pior: [number, number] = celulas[0];
    let mais = 0;
    for (const [x, z] of celulas) {
      const a = c.abrigo(pronto);
      a.quadro({ x: x + 0.5, y: casa.y, z: z + 0.5 }, true);
      if (a.ultima!.leituras > mais) {
        mais = a.ultima!.leituras;
        pior = [x, z];
      }
    }
    expect(mais).toBeLessThanOrEqual(REGRA_ABRIGO.maxLeituras);
    /** O menor de 7 tempos (o alarme pega o custo da conta, não um tranco do computador). */
    const tempo = (medir: () => void) => {
      let melhor = Infinity;
      for (let i = 0; i < 7; i++) {
        const t0 = performance.now();
        medir();
        melhor = Math.min(melhor, performance.now() - t0);
      }
      return melhor;
    };
    const tCasa = tempo(() => c.abrigo(pronto).quadro({ x: pior[0] + 0.5, y: casa.y, z: pior[1] + 0.5 }, true));
    // a cobertura grande que estoura o teto de leituras (o caso mais caro da regra): o prédio de
    // 10 × 10 salinhas de 4 × 4 ligadas por vãos desencontrados, com teto de laje (o mesmo de
    // tests/jogo/abrigo.test.ts), montado pelas edições
    const g = cena();
    const [ox, oy, oz] = [200, 86, 200];
    g.carregar(ox, oz, 3);
    for (let x = -26; x <= 26; x++)
      for (let z = -26; z <= 26; z++) {
        g.edicoes.definir(ox + x, oy - 1, oz + z, Bloco.TABUAS);
        g.edicoes.definir(ox + x, oy + 3, oz + z, Bloco.LAJE);
        for (let h = 0; h < 3; h++) g.edicoes.definir(ox + x, oy + h, oz + z, Bloco.AR);
      }
    for (let a = -25; a <= 25; a++)
      for (let b = -25; b <= 25; b += 5) {
        const linha = (((b / 5) % 4) + 4) % 4;
        const vao = (((a - 1 - linha) % 5) + 5) % 5 === 0;
        if (vao && b > -25 && b < 25) continue;
        for (let h = 0; h < 3; h++) {
          g.edicoes.definir(ox + a, oy + h, oz + b, Bloco.TIJOLOS);
          g.edicoes.definir(ox + b, oy + h, oz + a, Bloco.TIJOLOS);
        }
      }
    const pesG = { x: ox + 1.5, y: oy, z: oz + 1.5 };
    const ag = g.abrigo();
    ag.quadro(pesG, true);
    expect(ag.ultima!.motivo).toBe('tamanho');
    const tGrande = tempo(() => g.abrigo().quadro(pesG, true));
    console.log(
      `ABRIGO pior caso: Casa anos 80 ${mais} leituras em ${tCasa.toFixed(2)} ms; cobertura grande ${ag.ultima!.leituras} leituras em ${tGrande.toFixed(2)} ms`,
    );
    expect(tCasa).toBeLessThan(5);
    expect(tGrande).toBeLessThan(5);
  });
});
