import { describe, expect, it } from 'vitest';
import {
  ALTO_DO_LACO,
  andadoNoTrilho,
  CARROS_TREM,
  CERCA_TREM,
  JANELA_TUNEL,
  LUGARES_TREM,
  TUNEL_TREM,
  VOLTA_TREM,
  caixasDoTrem,
  celulasDoTrem,
  cercaDoTrem,
  comprimentoDoTrilho,
  distanciaAoTrilho,
  folgaNoTunel,
  lugarNoTrem,
  naJanelaDoTunel,
  noLaco,
  pontoDoTrilho,
  saidaDoTrem,
  seguraCameraNoTunel,
  trechoDaJanela,
  tunelDoTrem,
} from '../../src/jogo/tremBaile';
import {
  ALTURA_PIVO,
  ALTURA_PIVO_TOQUE,
  PITCH_BAIXO,
  PITCH_CIMA,
  RAIO_CAMERA,
  ZOOM_MAXIMO,
  ZOOM_MINIMO,
  ZOOM_PADRAO,
  ZOOM_PADRAO_TOQUE,
  criarCameraOrbita,
} from '../../src/player/camera';
import { ALTURA_OLHOS, type CaixaSolida } from '../../src/player/fisica';
import { Bloco } from '../../src/world/blocks';
import { caixasDaPecaBaile } from '../../src/world/baileSolidos';
import { construirBaile, planoDoBaile, type PlanoBaile } from '../../src/world/noiteFantasias';

/**
 * Spec 027, parte 3 (T34): o laço cercado do Trem das Risadas, o túnel e a estação, em conta pura.
 * O lugar do laço no plano vale para qualquer semente (as árvores sorteadas do arvoredo também
 * caem no gramado), e o túnel é medido contra a câmera a bordo e a janela do tchau (a n10).
 */
const RELEVO = { altura: () => 70, nivelMar: 62 };
const SEMENTES = [1337, 42, 7, 1, 2, 99, 2024, 31337, 123456, 987654321];
const baile = planoDoBaile(1337, RELEVO);
const trem = baile.passeios.trem;

const dentroDe = (c: CaixaSolida, x: number, y: number, z: number, m = 0) =>
  x > c[0] - m && x < c[3] + m && y > c[1] - m && y < c[4] + m && z > c[2] - m && z < c[5] + m;
const cruzam = (a: CaixaSolida, b: CaixaSolida) =>
  a[0] < b[3] && b[0] < a[3] && a[1] < b[4] && b[1] < a[4] && a[2] < b[5] && b[2] < a[5];

/** Os blocos (acima do chão) que o plano põe no gramado e em volta: "x,y,z" → id. */
function blocosPerto(p: PlanoBaile): Map<string, number> {
  const g = p.zonas.gramado;
  const m = new Map<string, number>();
  for (let cx = Math.floor((g.x0 - 4) / 16); cx <= Math.floor((g.x1 + 4) / 16); cx++)
    for (let cz = Math.floor((g.z0 - 4) / 16); cz <= Math.floor((g.z1 + 4) / 16); cz++)
      construirBaile(p, cx, cz, (x, y, z, id) => {
        m.set(`${x},${y},${z}`, id);
      });
  return m;
}

describe('spec 027 (T34): o laço do trem no gramado, em qualquer semente', () => {
  it('o trilho, a cerca, o túnel, a estação e o volume livre caem no gramado; nada do plano no caminho', () => {
    for (const semente of SEMENTES) {
      const p = planoDoBaile(semente, RELEVO);
      const t = p.passeios.trem;
      const g = p.zonas.gramado;
      const no = (x: number, z: number) => x >= g.x0 && x <= g.x1 && z >= g.z0 && z <= g.z1;
      // o trilho com a largura dos braços de quem vai sentado, a cerca e o túnel
      const L = comprimentoDoTrilho(t);
      for (let s = 0; s < L; s += 0.25) {
        const q = pontoDoTrilho(t, s);
        for (const d of [-CERCA_TREM.afastada - 0.1, CERCA_TREM.afastada + 0.1])
          expect(no(q.x + q.dz * d, q.z - q.dx * d), `${semente} s ${s}`).toBe(true);
      }
      for (const c of caixasDoTrem(t)) {
        expect(no(c[0], c[2]) && no(c[3], c[5]), `${semente} caixa`).toBe(true);
        expect(c[1]).toBe(t.trilho.y);
      }
      const e = t.estacao;
      expect(no(e.x0, e.z0) && no(e.x1, e.z1)).toBe(true);
      for (const [x, y, z] of celulasDoTrem(t)) {
        expect(no(x, z) && no(x + 1, z + 1), `${semente} célula ${x},${y},${z}`).toBe(true);
        expect(y).toBeGreaterThanOrEqual(t.trilho.y);
      }
      // nenhum bloco do plano (as árvores sorteadas, as copas, os canteiros) no volume livre
      const blocos = blocosPerto(p);
      for (const [x, y, z] of celulasDoTrem(t)) {
        const id = blocos.get(`${x},${y},${z}`);
        expect(id === undefined || id === Bloco.AR, `${semente} bloco ${id} em ${x},${y},${z}`).toBe(true);
      }
      // nem dentro da cerca, na altura de quem anda (o miolo do laço é só enfeite de peça e flor,
      // longe do trilho)
      for (const k of blocos.keys()) {
        const [x, y, z] = k.split(',').map(Number);
        if (y >= t.trilho.y + ALTO_DO_LACO || blocos.get(k) === Bloco.AR) continue;
        if (distanciaAoTrilho(t, x + 0.5, z + 0.5) < CERCA_TREM.afastada + 0.9)
          expect.fail(`${semente}: bloco ${blocos.get(k)} em ${k}, perto do trilho`);
      }
      // nenhuma peça do plano no laço perto do trilho, na cerca, no túnel ou na plataforma
      const doTrem = caixasDoTrem(t);
      for (const pc of p.pecas) {
        for (const c of caixasDaPecaBaile(pc)) {
          for (const d of doTrem) expect(cruzam(c, d), `${semente} ${pc.tipo} na cerca/túnel`).toBe(false);
          const mx = (c[0] + c[3]) / 2;
          const mz = (c[2] + c[5]) / 2;
          expect(distanciaAoTrilho(t, mx, mz), `${semente} ${pc.tipo} no trilho`).toBeGreaterThan(CERCA_TREM.afastada);
        }
        if (noLaco(t, pc.x, pc.z))
          expect(distanciaAoTrilho(t, pc.x, pc.z), `${semente} ${pc.tipo}`).toBeGreaterThan(CERCA_TREM.afastada + 0.5);
      }
      // quem desce fica na plataforma, fora da cerca, sem nada no caminho
      for (let i = 0; i < LUGARES_TREM; i++) {
        const [x, y, z] = saidaDoTrem(t, i);
        expect(x >= e.x0 && x <= e.x1 && z >= e.z0 && z <= e.z1).toBe(true);
        expect(noLaco(t, x, z)).toBe(false);
        for (const pc of p.pecas)
          for (const c of caixasDaPecaBaile(pc)) expect(dentroDe(c, x, y + 0.5, z, 0.35)).toBe(false);
        for (const c of doTrem) expect(dentroDe(c, x, y + 0.5, z, 0.35)).toBe(false);
        for (let dy = 0; dy < 2; dy++)
          expect(blocos.get(`${Math.floor(x)},${y + dy},${Math.floor(z)}`) ?? Bloco.AR).toBe(Bloco.AR);
      }
    }
  });

  it('nenhum tronco nem folha a menos de 3 blocos do trilho, em qualquer altura (fora da sombra do túnel)', () => {
    // (revisão do núcleo, 9 dez: a faixa sem árvore em volta do laço. A câmera a bordo abre para
    // fora nas curvas, e uma copa perto a puxava para a criança. A árvore fixa do meio da beira de
    // baixo fica a 3,5, atrás do túnel: dali a câmera não a vê, a parede fica no meio. A sombra:
    // o comprimento do túnel, do lado de fora do laço, além da parede)
    const ARVORE = new Set<number>([Bloco.FOLHAS_LARANJA, Bloco.FOLHAS_BETULA, Bloco.FOLHAS_OUTONO, Bloco.FOLHAGEM, Bloco.MADEIRA_RETORCIDA]);
    const FAIXA = 3;
    let menor = Infinity;
    for (const semente of SEMENTES) {
      const p = planoDoBaile(semente, RELEVO);
      const t = p.passeios.trem;
      const tun = tunelDoTrem(t);
      const naSombra = (x: number, z: number) =>
        x + 1 > tun.x0 && x < tun.x1 && z - tun.z > TUNEL_TREM.raio + TUNEL_TREM.espessura;
      for (const [k, id] of blocosPerto(p)) {
        if (!ARVORE.has(id)) continue;
        const [x, , z] = k.split(',').map(Number);
        if (naSombra(x, z)) continue;
        // (a beira da célula mais perto do trilho)
        const d = distanciaAoTrilho(t, x + 0.5, z + 0.5) - Math.SQRT1_2;
        menor = Math.min(menor, d);
        if (d < FAIXA) expect.fail(`${semente}: árvore (${id}) em ${k}, a ${d.toFixed(2)} do trilho`);
      }
    }
    console.log(`ÁRVORES: a mais perto do trilho, fora da sombra do túnel, a ${menor.toFixed(2)}`);
  });

  it('a cerca é fechada: os pedaços emendam, e nas bocas do túnel o poste da moldura fecha o vão', () => {
    const pedacos = cercaDoTrem(trem);
    const caixas = caixasDoTrem(trem);
    const t = tunelDoTrem(trem);
    for (const fora of [true, false]) {
      const lista = pedacos.filter((p) => p.fora === fora);
      // cada ponta encontra outra (ou um poste da boca do túnel)
      const pontas = lista.flatMap((p) => [p.a, p.b]);
      for (const [x, z] of pontas) {
        const iguais = pontas.filter(([a, b]) => Math.hypot(a - x, b - z) < 1e-6).length;
        if (iguais >= 2) continue;
        // (a ponta solta só na boca do túnel, dentro do poste da moldura)
        expect(Math.min(Math.abs(x - t.x0), Math.abs(x - t.x1)), `ponta solta ${x},${z}`).toBeLessThan(1e-9);
        const poste = caixas.filter((c) => c[3] - c[0] < 0.5 && dentroDe(c, x, trem.trilho.y + 0.4, z));
        expect(poste.length, `ponta ${x},${z} sem poste`).toBeGreaterThan(0);
      }
      for (const p of lista) {
        expect(Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1])).toBeLessThanOrEqual(1.0001);
        const mx = (p.a[0] + p.b[0]) / 2;
        const mz = (p.a[1] + p.b[1]) / 2;
        expect(distanciaAoTrilho(trem, mx, mz)).toBeGreaterThan(CERCA_TREM.afastada - 0.05);
      }
    }
  });

  it('o volume de quem vai sentado: a faixa do trilho até a cerca, a casca do túnel e a plataforma', () => {
    const cel = new Set(celulasDoTrem(trem).map((c) => c.join(',')));
    expect(cel.size).toBe(celulasDoTrem(trem).length);
    const Y = trem.trilho.y;
    for (let s = 0; s < comprimentoDoTrilho(trem); s += 0.5) {
      const q = pontoDoTrilho(trem, s);
      for (let y = Y; y < Y + ALTO_DO_LACO; y++)
        expect(cel.has(`${Math.floor(q.x)},${y},${Math.floor(q.z)}`)).toBe(true);
    }
    const t = tunelDoTrem(trem);
    // a casca do túnel e o ar de cima dele
    for (let x = Math.floor(t.x0); x < Math.ceil(t.x1); x++) {
      expect(cel.has(`${x},${Y + 4},${t.z}`)).toBe(true);
      expect(cel.has(`${x},${Y + 1},${Math.floor(t.z - TUNEL_TREM.raio)}`)).toBe(true);
      expect(cel.has(`${x},${Y + 1},${Math.floor(t.z + TUNEL_TREM.raio)}`)).toBe(true);
    }
    const e = trem.estacao;
    expect(cel.has(`${Math.floor(e.x0) + 1},${Y},${Math.floor(e.z0) + 1}`)).toBe(true);
    // o miolo do laço, longe do trilho, fica de fora (canteiros e lanternas de enfeite)
    expect(cel.has(`${Math.floor(trem.trilho.cx)},${Y},${Math.floor(trem.trilho.cz)}`)).toBe(false);
    // quem está dentro da cerca (pulou) está "no laço"; quem está na plataforma, não
    expect(noLaco(trem, trem.trilho.cx, trem.trilho.cz)).toBe(true);
    expect(noLaco(trem, (e.x0 + e.x1) / 2, (e.z0 + e.z1) / 2)).toBe(false);
  });
});

describe('spec 027 (T34): o túnel', () => {
  const t = tunelDoTrem(trem);
  const Y = trem.trilho.y;

  it('fica na reta de baixo, no meio do trilho, com o vão de dentro de duas células por três', () => {
    expect(t.x1 - t.x0).toBe(TUNEL_TREM.comprimento);
    expect(Number.isInteger(t.z)).toBe(true);
    // a reta de baixo cobre o túnel e a janela dele antes da entrada
    const { cx, meio } = trem.trilho;
    expect(t.x0).toBeGreaterThanOrEqual(cx - meio - 1e-9);
    expect(t.x1 + JANELA_TUNEL.antes).toBeLessThanOrEqual(cx + meio + 1e-9);
    for (let x = Math.floor(t.x0); x < Math.ceil(t.x1); x++) {
      for (const z of [t.z - 1, t.z])
        for (let y = Y; y < Y + 3; y++) expect(seguraCameraNoTunel(trem, x, y, z), `${x},${y},${z}`).toBe(false);
      // as paredes, o arco e o chão seguram
      for (let y = Y; y < Y + 3; y++) {
        expect(seguraCameraNoTunel(trem, x, y, t.z - 2)).toBe(true);
        expect(seguraCameraNoTunel(trem, x, y, t.z + 1)).toBe(true);
      }
      for (const z of [t.z - 1, t.z]) expect(seguraCameraNoTunel(trem, x, Y + 3, z)).toBe(true);
    }
    // fora do túnel, nada segura
    expect(seguraCameraNoTunel(trem, Math.floor(t.x0) - 2, Y + 1, t.z - 2)).toBe(false);
    expect(seguraCameraNoTunel(trem, Math.floor(t.x1) + 2, Y + 3, t.z)).toBe(false);
    // as células livres ficam inteiras dentro do vão (a câmera nunca atravessa a parede)
    expect(folgaNoTunel(1, 3)).toBeGreaterThan(RAIO_CAMERA);
    expect(folgaNoTunel(1, 0)).toBeGreaterThan(RAIO_CAMERA);
  });

  it('a janela do túnel: cada lugar passa nela pelo menos 4 s em cada volta', () => {
    const vez = 40;
    const dt = 0.01;
    let menor = Infinity;
    for (let i = 0; i < LUGARES_TREM; i++) {
      let dentro = 0;
      let entradas = 0;
      let antes = false;
      for (let tt = vez; tt <= vez + VOLTA_TREM; tt += dt) {
        const l = lugarNoTrem(trem, i, tt, vez);
        const agora = naJanelaDoTunel(trem, l.x, l.z);
        if (agora) dentro += dt;
        if (agora && !antes) entradas++;
        antes = agora;
      }
      // (uma passada só, inteira)
      expect(entradas).toBe(1);
      menor = Math.min(menor, dentro);
    }
    console.log(`JANELA do túnel: ${menor.toFixed(2)} s (o lugar que menos fica)`);
    expect(menor).toBeGreaterThanOrEqual(4);
  });

  it('a janela do túnel segue pelo trilho depois da saída (a reta de baixo e o começo da curva): cada lugar fica nela pelo menos 3,5 s depois da boca de saída', () => {
    const t = tunelDoTrem(trem);
    const vez = 40;
    const dt = 0.01;
    // (a conta da distância no trilho é a volta da de `pontoDoTrilho`)
    for (let s = 0; s < comprimentoDoTrilho(trem); s += 0.37) {
      const q = pontoDoTrilho(trem, s);
      expect(andadoNoTrilho(trem, q.x, q.z)).toBeCloseTo(s, 6);
    }
    let menor = Infinity;
    for (let i = 0; i < LUGARES_TREM; i++) {
      let saiu = -1;
      let fim = -1;
      for (let tt = vez; tt <= vez + VOLTA_TREM; tt += dt) {
        const l = lugarNoTrem(trem, i, tt, vez);
        const na = naJanelaDoTunel(trem, l.x, l.z);
        if (saiu < 0 && na && l.x < t.x0 && Math.abs(l.z - t.z) < 0.01) saiu = tt;
        if (saiu >= 0 && !na && fim < 0) fim = tt;
        // (nunca volta depois de sair dela)
        if (fim >= 0) expect(na).toBe(false);
      }
      expect(saiu).toBeGreaterThan(0);
      menor = Math.min(menor, fim - saiu);
    }
    console.log(`JANELA depois da saída: ${menor.toFixed(2)} s (o lugar que menos fica)`);
    expect(menor).toBeGreaterThanOrEqual(3.5);
    // e longe do trilho (a plataforma, o miolo, o outro lado do laço) nunca está na janela
    const { cx, cz, meio, raio } = trem.trilho;
    expect(naJanelaDoTunel(trem, (t.x0 + t.x1) / 2, t.z - 1.5)).toBe(false);
    expect(naJanelaDoTunel(trem, (t.x0 + t.x1) / 2, cz - raio)).toBe(false);
    expect(naJanelaDoTunel(trem, cx - meio - raio, cz - 1)).toBe(false);
  });

  it('a janela do túnel acaba antes da emenda do laço (a distância no trilho volta a 0 lá)', () => {
    // (revisão do núcleo, 9 dez: um `depois` maior no futuro, passando da emenda, faria o fim da
    // janela sumir sem aviso, porque `andadoNoTrilho` volta a 0 no começo da reta de cima)
    for (const semente of SEMENTES) {
      const t = planoDoBaile(semente, RELEVO).passeios.trem;
      const [a, b] = trechoDaJanela(t);
      const L = comprimentoDoTrilho(t);
      expect(a, `${semente}`).toBeGreaterThan(0);
      expect(b, `${semente}`).toBeLessThan(L - 1);
      // (e o fim fica onde o `depois` manda, depois da boca de saída)
      const tun = tunelDoTrem(t);
      const saida = andadoNoTrilho(t, tun.x0, tun.z);
      expect(b - saida, `${semente}`).toBeCloseTo(JANELA_TUNEL.depois, 6);
    }
  });

  it('a câmera a bordo fica dentro do vão do túnel, em qualquer rumo, inclinação e distância', () => {
    // a câmera vê só o túnel e o chão (o resto do mundo, aqui, é ar)
    const bloqueia = (x: number, y: number, z: number) => y < Y || seguraCameraNoTunel(trem, x, y, z);
    const paredes = caixasDoTrem(trem).filter((c) => c[4] - c[1] > TUNEL_TREM.parede - 0.01);
    const vez = 40;
    let pior = Infinity;
    let quadros = 0;
    // (de 1,5 s antes da janela do túnel até sair dela)
    const trecho = (i: number): [number, number] => {
      let a = Infinity;
      let b = -Infinity;
      for (let tt = vez; tt <= vez + VOLTA_TREM; tt += 0.05) {
        const l = lugarNoTrem(trem, i, tt, vez);
        if (!naJanelaDoTunel(trem, l.x, l.z)) continue;
        a = Math.min(a, tt);
        b = Math.max(b, tt);
      }
      return [a - 1.5, b];
    };
    for (const [alturaPivo, zoom] of [
      [ALTURA_PIVO, ZOOM_PADRAO],
      [ALTURA_PIVO, ZOOM_MAXIMO],
      [ALTURA_PIVO, ZOOM_MINIMO],
      [ALTURA_PIVO_TOQUE, ZOOM_PADRAO_TOQUE],
      [ALTURA_PIVO_TOQUE, ZOOM_MAXIMO],
    ])
      for (let k = 0; k < 16; k++) {
        const yawMundo = (k / 16) * Math.PI * 2;
        for (const pitch of [PITCH_CIMA, -0.6, 0, 0.35, 0.8, PITCH_BAIXO])
          for (const i of [0, 4, 8]) {
            const orbita = criarCameraOrbita(zoom, alturaPivo);
            const [a, b] = trecho(i);
            for (let tt = a; tt <= b; tt += 1 / 30) {
              const l = lugarNoTrem(trem, i, tt, vez);
              const r = orbita.quadro({
                dt: 1 / 30,
                olhos: { x: l.x, y: l.y + ALTURA_OLHOS, z: l.z },
                yaw: yawMundo,
                pitch,
                bloqueia,
              });
              const c = r.posicao;
              // (só conta com o lugar dentro do túnel)
              if (l.x < t.x0 || l.x > t.x1 || Math.abs(l.z - t.z) > 0.01) continue;
              quadros++;
              const rot = `yaw ${yawMundo.toFixed(2)} pitch ${pitch} lugar ${i}`;
              // a câmera dentro do comprimento do túnel: dentro do vão, acima do chão
              if (c.x >= t.x0 && c.x <= t.x1) {
                const f = folgaNoTunel(c.z - t.z, c.y - Y);
                pior = Math.min(pior, f);
                expect(f, rot).toBeGreaterThan(0);
                expect(c.y, rot).toBeGreaterThan(Y);
              }
              // e nunca dentro das paredes nem dos postes das bocas (com a bolinha dela)
              for (const p of paredes) expect(dentroDe(p, c.x, c.y, c.z, 0.1), rot).toBe(false);
            }
          }
      }
    console.log(`CÂMERA no túnel: ${quadros} quadros, a menor folga até a casca ${pior.toFixed(3)}`);
    expect(quadros).toBeGreaterThan(1000);
    expect(pior).toBeGreaterThan(0);
  });

  it('o passageiro vai no meio do túnel: o banco e o vagão passam longe das paredes', () => {
    const vez = 40;
    for (let i = 0; i < LUGARES_TREM; i++)
      for (let tt = vez; tt <= vez + VOLTA_TREM; tt += 0.05) {
        const l = lugarNoTrem(trem, i, tt, vez);
        if (l.x < t.x0 - 1 || l.x > t.x1 + 1) continue;
        if (Math.abs(l.z - t.z) > 0.01) continue;
        expect(folgaNoTunel(CARROS_TREM.meiaLargura, l.y - Y)).toBeGreaterThan(0.5);
      }
  });
});
