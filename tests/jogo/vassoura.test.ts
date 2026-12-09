import { describe, expect, it } from 'vitest';
import {
  DESLIZE_PATINS,
  VEL_ANDAR,
  VEL_CORRER,
  criarJogador,
  passoFisica,
  type ComandoMovimento,
  type Solido,
} from '../../src/player/fisica';
import { Bloco } from '../../src/world/blocks';
import {
  FUNDO_DA_PISTA,
  modoDaVassoura,
  naPedrinhaLilas,
  pertoDoPortaVassouras,
} from '../../src/jogo/vassoura';
import {
  manterMontado,
  normalizarAparencia,
  semDesbloqueios,
  type Aparencia,
} from '../../src/personagem/aparencia';
import { carregarAparencia, salvarAparencia, CHAVE_APARENCIA } from '../../src/personagem/persistencia';
import { chaveSemMontado, motivoSemMontar, precisaDescer, type SituacaoMontar } from '../../src/personagem/montar';
import { temVarinha } from '../../src/personagem/fantasias';
import { sanearAparencia } from '../../src/nucleo/saneamento';

/**
 * Spec 027, parte 3 (T32): a vassoura-patinete (experiência medida). Na pedrinha lilás, a
 * velocidade máxima é a de andar (mesmo correndo, mesmo pulando) e, ao soltar, desliza
 * 0,5 ± 0,1 s; fora dela, nada muda (anda, corre e para na hora); nunca cai. A aparência passa a
 * limpo: só o sim, um de cada vez (patins, skate e montado), nunca guardada.
 */

// ------------------------------------------------------------------ o mundo de mentirinha
/** Um chão plano em y 9 (os pés em y 10): a pedrinha lilás em x < 20, a terra musgosa dali em diante. */
const Y = 10;
const bloco = (x: number, y: number) =>
  y === Y - 1 ? (x < 20 ? Bloco.PEDRINHA_LILAS : Bloco.TERRA_MUSGOSA) : y < Y - 1 ? Bloco.PEDRA_RACHADA : Bloco.AR;
const chao: Solido = (x, y, z) => bloco(x, y) !== Bloco.AR && z > -1e9;
const naVassoura: ComandoMovimento['deslize'] = { pista: (x, z, y) => naPedrinhaLilas((bx, by) => bloco(bx, by), x, z, y) };
const parado: ComandoMovimento = { frente: 0, direita: 0, pular: false, correr: false, yaw: Math.PI / 2 };
const DT = 1 / 60;

/** Anda 1 s para +x a partir de `x0` e solta: quanto andou, quanto tempo ainda se mexe, o boneco. */
function soltar(x0: number, deslize?: ComandoMovimento['deslize'], correr = false) {
  const j = criarJogador(x0, Y, 0.5);
  j.noChao = true;
  let yMin = Infinity;
  let yMax = -Infinity;
  let sempreNoChao = true;
  const conferir = () => {
    yMin = Math.min(yMin, j.y);
    yMax = Math.max(yMax, j.y);
    sempreNoChao &&= j.noChao;
  };
  for (let i = 0; i < 60; i++) {
    passoFisica(j, { ...parado, frente: 1, correr, deslize }, DT, chao);
    conferir();
  }
  const andou = j.x - x0;
  let mexendo = 0;
  for (let i = 0; i < 120; i++) {
    const antes = j.x;
    passoFisica(j, { ...parado, deslize }, DT, chao);
    conferir();
    if (j.x - antes > 1e-6) mexendo += DT;
  }
  return { andou, mexendo, j, yMin, yMax, sempreNoChao };
}

describe('a vassoura na física (T32)', () => {
  it('o mundo de mentirinha: a pedrinha lilás vale até o fundo da pista, no ar também', () => {
    const b = (x: number, y: number) => bloco(x, y);
    expect(naPedrinhaLilas(b, 5.5, 0.5, Y)).toBe(true);
    expect(naPedrinhaLilas(b, 25.5, 0.5, Y)).toBe(false);
    // num pulo (os pés no ar), o chão de baixo continua contando
    expect(naPedrinhaLilas(b, 5.5, 0.5, Y + 1.2)).toBe(true);
    expect(naPedrinhaLilas(b, 5.5, 0.5, Y + FUNDO_DA_PISTA - 1)).toBe(true);
    // alto demais (voando por cima), não
    expect(naPedrinhaLilas(b, 5.5, 0.5, Y + FUNDO_DA_PISTA + 0.5)).toBe(false);
  });

  it('na pedrinha, a velocidade máxima é a de andar, mesmo correndo', () => {
    expect(soltar(0.5, naVassoura, true).andou).toBeCloseTo(VEL_ANDAR, 1);
    expect(soltar(0.5, naVassoura, false).andou).toBeCloseTo(VEL_ANDAR, 1);
  });

  it('na pedrinha, desliza 0,5 ± 0,1 s ao soltar', () => {
    const { mexendo } = soltar(0.5, naVassoura);
    expect(DESLIZE_PATINS).toBe(0.5);
    expect(mexendo).toBeGreaterThanOrEqual(0.4);
    expect(mexendo).toBeLessThanOrEqual(0.6);
  });

  it('fora da pedrinha, nada muda: anda e corre como a pé e para na hora', () => {
    const fora = soltar(25.5, naVassoura);
    const aPe = soltar(25.5, undefined);
    expect(fora.mexendo).toBe(0);
    expect(fora.andou).toBeCloseTo(aPe.andou, 6);
    expect(soltar(25.5, naVassoura, true).andou).toBeCloseTo(soltar(25.5, undefined, true).andou, 6);
    expect(soltar(25.5, naVassoura, true).andou).toBeCloseTo(VEL_CORRER, 1);
  });

  it('nunca cai: no chão o tempo todo, na mesma altura (na pedrinha e fora dela)', () => {
    for (const x0 of [0.5, 14.5, 25.5])
      for (const correr of [false, true]) {
        const r = soltar(x0, naVassoura, correr);
        expect(r.sempreNoChao, `${x0} ${correr}`).toBe(true);
        expect(r.yMin).toBe(Y);
        expect(r.yMax).toBe(Y);
      }
  });

  it('pular correndo em cima da pedrinha não passa da velocidade de andar', () => {
    const j = criarJogador(0.5, Y, 0.5);
    j.noChao = true;
    let maior = 0;
    for (let i = 0; i < 90; i++) {
      const antes = j.x;
      passoFisica(j, { ...parado, frente: 1, correr: true, pular: true, deslize: naVassoura }, DT, chao);
      maior = Math.max(maior, (j.x - antes) / DT);
    }
    expect(maior).toBeLessThanOrEqual(VEL_ANDAR + 1e-9);
  });

  it('nadando e voando, o deslize não vale (anda como sempre)', () => {
    const j = criarJogador(0.5, Y + 2, 0.5);
    j.voando = true;
    passoFisica(j, { ...parado, frente: 1, correr: true, deslize: naVassoura }, DT, chao);
    expect(j.embalo).toBeUndefined();
  });
});

describe('onde a vassoura vai no desenho (T32)', () => {
  const a = { dentroDeCasa: false, voando: false, nadando: false, sentada: false };
  it('nos pés andando; na mão dentro das casas, voando, nadando e sentada', () => {
    expect(modoDaVassoura(a)).toBe('pes');
    for (const k of ['dentroDeCasa', 'voando', 'nadando', 'sentada'] as const)
      expect(modoDaVassoura({ ...a, [k]: true }), k).toBe('mao');
  });

  it('o porta-vassouras pega e devolve de perto, no chão', () => {
    const p: [number, number, number] = [10.5, 20, 4.5];
    expect(pertoDoPortaVassouras(p, 10.5, 20, 6.5)).toBe(true);
    expect(pertoDoPortaVassouras(p, 10.5, 20, 8)).toBe(false);
    expect(pertoDoPortaVassouras(p, 10.5, 23, 5)).toBe(false);
  });
});

// ------------------------------------------------------------------ a aparência
const ANDAR: Aparencia['premium'] = { andar: 'patinete-luz' };
function memoria() {
  const m = new Map<string, string>();
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
}
const situacao = (aparencia: SituacaoMontar['aparencia']): SituacaoMontar => ({
  aparencia,
  brinquedos: [],
  dentroDeCasa: false,
  nadando: false,
  voando: false,
  desmaiada: false,
  provador: false,
  modoFoto: false,
});

describe('a vassoura na aparência (T32)', () => {
  it('passa a limpo: só o sim; qualquer outra coisa some', () => {
    expect(normalizarAparencia({ vassoura: true }).vassoura).toBe(true);
    for (const v of [false, 1, 'sim', {}, null]) expect('vassoura' in normalizarAparencia({ vassoura: v }), String(v)).toBe(false);
    expect('vassoura' in normalizarAparencia({})).toBe(false);
  });

  it('um de cada vez: patins e skate ganham da vassoura, e a vassoura ganha do montado', () => {
    expect(normalizarAparencia({ vassoura: true, patins: true })).toMatchObject({ patins: true });
    expect('vassoura' in normalizarAparencia({ vassoura: true, patins: true })).toBe(false);
    expect('vassoura' in normalizarAparencia({ vassoura: true, skate: true })).toBe(false);
    const montadaNaVassoura = normalizarAparencia({ vassoura: true, premium: ANDAR, montado: true });
    expect(montadaNaVassoura.vassoura).toBe(true);
    expect('montado' in montadaNaVassoura).toBe(false);
    // quem estava montada e pega a vassoura desce (o editor não a põe de volta no brinquedo)
    expect('montado' in manterMontado(true, normalizarAparencia({ premium: ANDAR, vassoura: true }))).toBe(false);
    expect(manterMontado(true, normalizarAparencia({ premium: ANDAR })).montado).toBe(true);
  });

  it('de vassoura, a roda não oferece montar (e quem estava montada desce)', () => {
    expect(motivoSemMontar(situacao({ premium: ANDAR, vassoura: true }))).toBe('vassoura');
    expect(motivoSemMontar(situacao({ premium: ANDAR }))).toBeNull();
    expect(precisaDescer(situacao({ premium: ANDAR, vassoura: true, montado: true }))).toBe(true);
  });

  it('nunca vai salva: guardar e carregar tiram a vassoura', () => {
    const loja = memoria();
    salvarAparencia(loja, normalizarAparencia({ nome: 'Lia', vassoura: true }));
    expect(JSON.parse(loja.m.get(CHAVE_APARENCIA)!).aparencia.vassoura).toBeUndefined();
    // (uma aparência guardada com ela, à mão, também volta sem)
    loja.m.set(CHAVE_APARENCIA, JSON.stringify({ versao: 1, aparencia: { nome: 'Lia', vassoura: true } }));
    expect('vassoura' in carregarAparencia(loja)).toBe(false);
  });

  it('vai pela rede: o servidor passa a vassoura adiante', () => {
    const s = sanearAparencia(semDesbloqueios(normalizarAparencia({ nome: 'Lia', vassoura: true })));
    expect(s?.vassoura).toBe(true);
    expect('vassoura' in sanearAparencia({ vassoura: 'sim' })!).toBe(false);
  });

  it('pegar e guardar não mudam a chave do boneco do amigo (só acende a vassoura)', () => {
    const aPe = normalizarAparencia({ nome: 'Lia', premium: ANDAR });
    const naVassoura = normalizarAparencia({ ...aPe, vassoura: true });
    expect(chaveSemMontado(naVassoura)).toEqual({ chave: chaveSemMontado(aPe).chave, montado: false, vassoura: true });
    expect(chaveSemMontado(aPe)).toEqual({ chave: JSON.stringify(aPe), montado: false });
  });

  it('na vassoura, a varinha da fantasia se guarda e não age (volta ao guardar)', () => {
    const bruxa = { fantasia: { id: 'bruxinha-festa', cor: 0 } };
    expect(temVarinha(bruxa)).toBe(true);
    expect(temVarinha({ ...bruxa, vassoura: true })).toBe(false);
  });
});
