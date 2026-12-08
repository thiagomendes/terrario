import { describe, expect, it } from 'vitest';
import '../../src/temas/todos';
import { CORPOS, IDS_MODELOS, aparenciaPadrao, aplicarCorpo, type Aparencia } from '../../src/personagem/aparencia';
import { CARROS_TREM, ESPERA_TREM, TUNEL_TREM, folgaNoTunel } from '../../src/jogo/tremBaile';
import { criarAnimador } from '../../src/player/animacao';
import { cabecas, corpos, girosDaAsa, medirSentado, posesSentado } from './passageiroTrem';
import { COMPLETO, posesDaRegua } from '../render/posesDoCarrossel';
import { COSTELA_TUNEL, silhuetaDaSaida } from '../../src/render/baile/trem';

/**
 * O boneco e corpo mais alto com os enfeites da cabeça (a varredura inteira de 8 dez: o mais alto
 * de todos, a bruxinha da festa nele; a varredura confere que o mais alto parado é da régua).
 */
const MAIS_ALTO = 'musgueira feminino';

/**
 * Spec 027, parte 3 (T34): a prova "FOLGA" do Trem das Risadas. O passageiro mais alto possível,
 * sentado no banco do vagão, passa no túnel com pelo menos 0,5 bloco até o teto em arco, e nenhum
 * pedaço dele chega na parede (o corte do túnel é o mesmo do começo ao fim, e o trem vai reto
 * dentro dele, no meio).
 *
 * - **Quem:** todo o catálogo (`passageiroTrem.ts`): cada modelo, corpo, cabelo e enfeite; as
 *   fantasias dos temas, dos moradores e a premium (o unicórnio, o capuz), os chapéus da 036; a
 *   roupa, as costas e o bichinho do ombro premium. O tesouro da mão fica guardado no trem (como
 *   na vassoura): a pipa e o guarda-chuva no alto passariam do teto. As asas do dragão vão
 *   recolhidas: abertas, as pontas passavam da parede de tábua.
 * - **Como:** sentado parado, e com cada gesto da roda quadro a quadro (os braços para cima), com e
 *   sem a vassoura na mão.
 * - **A conta:** primeiro todo o catálogo parado; depois os mais altos e os mais largos com todas as
 *   poses, e cada modelo e corpo sem enfeite com todas as poses (os braços do gesto são do corpo,
 *   não do enfeite).
 * - **A régua** (8 dez: o teste entra no Vitest de toda conferência, e a varredura inteira levava
 *   uns 3 min): as poses de `posesDaRegua` (parado e os quadros-chave de cada gesto) e, parado, os
 *   enfeites da cabeça só no boneco mais alto (`MAIS_ALTO`), mais cada boneco sem enfeite e todas as
 *   roupas. A varredura inteira roda à parte com `CARROSSEL_COMPLETO=1`, e confere que o mais alto
 *   e o mais largo do catálogo são da régua.
 * - **O fantasminha da saída** (portão visual da parte 3, n10): flutuando logo depois da boca de
 *   saída, de frente para o trem; a silhueta dele (o lençol, o flutuar, o pulinho do tchau e o
 *   bracinho em todo o aceno) fica a mais de 0,02 de todo passageiro, na altura de cada pedaço.
 * - **As costelas do teto** descem um tico do arco: as folgas valem também embaixo delas.
 */

type Ponto = [number, number, number];

/** A folga até o teto (vertical, acima do ponto) e até a casca (a menor distância). */
function folgas(pontos: Ponto[]): { teto: number; casca: number } {
  const R = TUNEL_TREM.raio - TUNEL_TREM.espessura / 2;
  let teto = Infinity;
  let casca = Infinity;
  for (const [x, y, z] of pontos) {
    void z;
    const dy = CARROS_TREM.assento + y;
    const dz = Math.abs(x);
    // (o teto conta o que fica embaixo do arco; o que passa da largura dele é da parede)
    if (dz < R) teto = Math.min(teto, TUNEL_TREM.parede + Math.sqrt(R * R - dz * dz) - dy);
    casca = Math.min(casca, folgaNoTunel(dz, dy));
  }
  return { teto, casca };
}

interface Caso {
  rotulo: string;
  a: Aparencia;
}

describe('spec 027 (T34): FOLGA, o passageiro mais alto possível no túnel do trem', () => {
  it(
    'pelo menos 0,5 bloco até o teto e nada encosta na parede, com todo o catálogo e todos os gestos',
    () => {
      // (a régua de `posesDoCarrossel.ts`: parado e no fundo do respirar, e os quadros-chave de
      // cada gesto; a varredura inteira, quadro a quadro, com `CARROSSEL_COMPLETO=1`)
      const poses = posesDaRegua({ passeio: 'trem', rotulo: 'sentado', olhando: false, soDoMundo: false });
      const parado = poses.filter((p) => !p.gesto);
      // 1) o catálogo, sentado parado (a régua: cada enfeite da cabeça, em cada corte, no boneco
      // mais alto com ele, cada boneco, corpo e corte sem enfeite, e todas as roupas, costas e
      // ombros premium; todo o catálogo na varredura inteira)
      const regua = (c: Caso) => c.rotulo.startsWith(`${MAIS_ALTO} `) || / nenhum$/.test(c.rotulo);
      const roupas = corpos();
      const medidos: { c: Caso; teto: number; casca: number }[] = [];
      for (const c of [...(COMPLETO ? cabecas() : cabecas().filter(regua)), ...roupas]) {
        let teto = Infinity;
        let casca = Infinity;
        for (const p of parado) {
          const f = folgas(medirSentado(c.a, p.pose, false).pontos as Ponto[]);
          teto = Math.min(teto, f.teto);
          casca = Math.min(casca, f.casca);
        }
        medidos.push({ c, teto, casca });
      }
      // (na varredura inteira, a régua confere: o mais alto e o mais largo parados são dela)
      if (COMPLETO) {
        const daRegua = (c: Caso) => regua(c) || roupas.some((r) => r.rotulo === c.rotulo);
        const maisAlto = [...medidos].sort((a, b) => a.teto - b.teto)[0].c;
        const maisLargo = [...medidos].sort((a, b) => a.casca - b.casca)[0].c;
        expect(daRegua(maisAlto), `a régua, o mais alto: ${maisAlto.rotulo}`).toBe(true);
        expect(daRegua(maisLargo), `a régua, o mais largo: ${maisLargo.rotulo}`).toBe(true);
      }
      // 2) os mais altos, os mais largos e cada modelo e corpo sem enfeite, com todas as poses e
      // com e sem a vassoura
      const piores = new Map<string, Caso>();
      for (const m of [...medidos].sort((a, b) => a.teto - b.teto).slice(0, 12)) piores.set(m.c.rotulo, m.c);
      for (const m of [...medidos].sort((a, b) => a.casca - b.casca).slice(0, 12)) piores.set(m.c.rotulo, m.c);
      for (const modelo of IDS_MODELOS)
        for (const corpo of CORPOS)
          piores.set(`${modelo} ${corpo} sem enfeite`, {
            rotulo: `${modelo} ${corpo} sem enfeite`,
            a: aplicarCorpo(aparenciaPadrao(modelo), corpo),
          });
      let pior = { teto: Infinity, casca: Infinity, quemTeto: '', quemCasca: '' };
      const anota = (rotulo: string, f: { teto: number; casca: number }) => {
        if (f.teto < pior.teto) pior = { ...pior, teto: f.teto, quemTeto: rotulo };
        if (f.casca < pior.casca) pior = { ...pior, casca: f.casca, quemCasca: rotulo };
      };
      // (e o fantasminha da saída do túnel, espiando pela beirada da boca: a menor folga de quem
      // passa até ele, de lado, na altura de cada ponto dele)
      // (o lado mais para dentro dele em cada fatia de 1 cm de altura)
      const FATIA = 0.01;
      const fatias = new Map<number, number>();
      for (const g of silhuetaDaSaida())
        for (let k = Math.floor(g.dy0 / FATIA); k <= Math.floor(g.dy1 / FATIA); k++) fatias.set(k, Math.min(fatias.get(k) ?? Infinity, g.dz));
      let folgaFantasma = { d: Infinity, quem: '' };
      const anotaFantasma = (rotulo: string, pontos: Ponto[]) => {
        for (const [x, y] of pontos) {
          const dz = fatias.get(Math.floor((CARROS_TREM.assento + y) / FATIA));
          if (dz !== undefined && dz - Math.abs(x) < folgaFantasma.d)
            folgaFantasma = { d: dz - Math.abs(x), quem: `${rotulo}, a ${(CARROS_TREM.assento + y).toFixed(2)} do trilho` };
        }
      };
      for (const m of medidos) anota(`${m.c.rotulo} (sentado)`, m);
      for (const c of piores.values())
        for (const p of poses)
          for (const vassoura of [false, true]) {
            const rotulo = `${c.rotulo} (${p.nome}${vassoura ? ', vassoura' : ''})`;
            const pontos = medirSentado(c.a, p.pose, p.gesto, { vassoura }).pontos as Ponto[];
            anota(rotulo, folgas(pontos));
            anotaFantasma(rotulo, pontos);
          }
      // as linhas "FOLGA" (a prova do esboço, agora com o catálogo inteiro)
      console.log(
        `FOLGA teto ${pior.teto.toFixed(3)} (${pior.quemTeto}); o teto no meio a ${(TUNEL_TREM.parede + TUNEL_TREM.raio).toFixed(2)}, o assento a ${CARROS_TREM.assento}`,
      );
      console.log(`FOLGA parede ${pior.casca.toFixed(3)} (${pior.quemCasca})`);
      console.log(`FOLGA medidos ${medidos.length} aparências paradas e ${piores.size} com ${poses.length} poses`);
      console.log(`FOLGA fantasminha da saída ${folgaFantasma.d.toFixed(3)} (${folgaFantasma.quem})`);
      // (as costelas do teto descem `fundo` do arco: a folga vale também embaixo delas)
      expect(pior.teto - COSTELA_TUNEL.fundo).toBeGreaterThanOrEqual(0.5);
      expect(pior.casca - COSTELA_TUNEL.fundo).toBeGreaterThan(0.1);
      // (o bracinho e o lençol dele nunca chegam em quem passa)
      expect(folgaFantasma.d).toBeGreaterThan(0.02);
    },
    COMPLETO ? 1_200_000 : 60_000,
  );

  it('sentada no trem, a batida das asas é a de parado (a medida acima usa só ela)', () => {
    // a criança e o amigo levados pelo brinquedo vão "parados no chão" para o animador (a tela
    // manda velocidade 0 e no chão: `cena.ts`, `atualizarSomMovimento`, e `outrosJogadores.ts`,
    // com a cadeira): a passada e o "no ar", que fazem a asa bater forte, vão a zero antes da
    // partida (o trem sai 3 s depois de sentar)
    const a = criarAnimador(0);
    for (let k = 0; k < 60; k++) a.atualizar(1 / 60, { velocidadeHoriz: 5.6, correndo: true, noChao: false });
    for (let t = 0; t < ESPERA_TREM; t += 1 / 60) a.atualizar(1 / 60, { velocidadeHoriz: 0, correndo: false, noChao: true });
    const v = a.vista();
    expect(Math.max(v.noAr, Math.min(1, v.passada / 1.5))).toBeLessThan(0.01);
  });

  it('as asas do dragão abertas passam da parede: por isso se recolhem no trem', () => {
    const dragao = cabecas().find((c) => c.a.premium?.fantasia === 'dragao');
    expect(dragao).toBeDefined();
    const pose = posesSentado()[0].pose;
    const abertas = folgas(medirSentado(dragao!.a, pose, false, { asas: (s) => girosDaAsa(s, 0) }).pontos as Ponto[]);
    const recolhidas = folgas(medirSentado(dragao!.a, pose, false).pontos as Ponto[]);
    expect(abertas.casca).toBeLessThan(0);
    expect(recolhidas.casca).toBeGreaterThan(0.1);
  });

  it('o tesouro da mão no alto não cabe no túnel: por isso fica guardado no trem', () => {
    // (a prova de que guardar é preciso: a pipa no alto, sentado parado)
    const pipa = corpos().find((c) => c.a.premium?.mao?.startsWith('pipa'));
    expect(pipa).toBeDefined();
    const pose = posesSentado()[0].pose;
    const com = folgas(medirSentado(pipa!.a, pose, false, { tesouro: true }).pontos as Ponto[]);
    const sem = folgas(medirSentado(pipa!.a, pose, false).pontos as Ponto[]);
    expect(com.teto).toBeLessThan(0.5);
    expect(sem.teto).toBeGreaterThanOrEqual(0.5);
  });
});
