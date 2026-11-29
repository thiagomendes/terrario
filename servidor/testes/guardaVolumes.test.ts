import { describe, expect, it } from 'vitest';
import { CODIGO_VALIDO, PADRAO_GUARDA, criarGuardaVolumes } from '../src/guardaVolumes';

/** Spec 028 (T07): o guarda-volumes da mudança, com relógio de mentira. */
function relogio(t0 = 1_000_000) {
  let t = t0;
  return { agora: () => t, andar: (ms: number) => (t += ms) };
}
const bytes = (n: number, v = 7) => new Uint8Array(n).fill(v);

/** Guarda como a rota faz: reserva, libera na mesma volta e guarda. */
function deixar(g: ReturnType<typeof criarGuardaVolumes>, dados: Uint8Array): string {
  expect(g.reservar(dados.byteLength)).toBe(true);
  g.liberar(dados.byteLength);
  const r = g.guardar(dados);
  if (!('codigo' in r)) throw new Error(`recusado: ${r.recusa}`);
  return r.codigo;
}

describe('o guarda-volumes da mudança', () => {
  it('os números padrão são os da spec', () => {
    expect(PADRAO_GUARDA).toEqual({
      prazoMs: 10 * 60_000,
      entregas: 3,
      maxPacote: 8 * 1024 * 1024,
      maxTotal: 64 * 1024 * 1024,
      enviosPorEndereco: 10,
      janelaEnderecoMs: 10 * 60_000,
    });
  });

  it('o código tem 22 caracteres de 16 bytes sorteados, e cada pacote tem o seu', () => {
    const g = criarGuardaVolumes();
    const codigos = new Set<string>();
    for (let i = 0; i < 50; i++) codigos.add(deixar(g, bytes(10, i)));
    expect(codigos.size).toBe(50);
    for (const c of codigos) expect(c).toMatch(CODIGO_VALIDO);
    // o sorteio injetado vai direto para o código (base64url de 16 bytes)
    const fixo = criarGuardaVolumes({}, Date.now, () => new Uint8Array(16).fill(0xfb));
    expect(deixar(fixo, bytes(1))).toBe(Buffer.from(new Uint8Array(16).fill(0xfb)).toString('base64url'));
  });

  it('sorteia de novo quando o código já existe', () => {
    let n = 0;
    const sorteios = [1, 1, 2].map((v) => new Uint8Array(16).fill(v));
    const g = criarGuardaVolumes({}, Date.now, () => sorteios[n++]);
    const a = deixar(g, bytes(1));
    const b = deixar(g, bytes(1));
    expect(a).not.toBe(b);
    expect(n).toBe(3);
  });

  it('entrega os mesmos bytes até 3 vezes e depois some', () => {
    const g = criarGuardaVolumes();
    const dados = Uint8Array.from([1, 2, 3, 4]);
    const c = deixar(g, dados);
    for (let i = 0; i < 3; i++) expect(Array.from(g.buscar(c) ?? [])).toEqual([1, 2, 3, 4]);
    expect(g.buscar(c)).toBeNull();
    // a última entrega já libera a memória
    expect(g.resumo).toEqual({ pacotes: 0, bytes: 0, reservado: 0 });
  });

  it('o número de entregas e o prazo mudam pelas opções (a prova no iPhone pode pedir)', () => {
    const r = relogio();
    const g = criarGuardaVolumes({ entregas: 5, prazoMs: 30 * 60_000 }, r.agora);
    const c = deixar(g, bytes(3));
    r.andar(29 * 60_000);
    for (let i = 0; i < 5; i++) expect(g.buscar(c)).not.toBeNull();
    expect(g.buscar(c)).toBeNull();
  });

  it('confirmar tira o pacote na hora; confirmar de novo diz que não estava', () => {
    const g = criarGuardaVolumes();
    const c = deixar(g, bytes(100));
    expect(g.buscar(c)).not.toBeNull();
    expect(g.confirmar(c)).toBe(true);
    expect(g.buscar(c)).toBeNull();
    expect(g.confirmar(c)).toBe(false);
    expect(g.resumo.bytes).toBe(0);
  });

  it('passou de 10 min, sai (mesmo sem ninguém buscar), e a memória volta', () => {
    const r = relogio();
    const g = criarGuardaVolumes({}, r.agora);
    const c = deixar(g, bytes(1000));
    r.andar(10 * 60_000 - 1);
    expect(g.resumo.bytes).toBe(1000);
    expect(g.buscar(c)).not.toBeNull();
    r.andar(1);
    expect(g.buscar(c)).toBeNull();
    const outro = deixar(g, bytes(10));
    r.andar(10 * 60_000);
    g.varrer();
    expect(g.resumo).toEqual({ pacotes: 0, bytes: 0, reservado: 0 });
    expect(g.confirmar(outro)).toBe(false);
  });

  it('código mal formado nunca acha nada', () => {
    const g = criarGuardaVolumes();
    const c = deixar(g, bytes(5));
    for (const ruim of ['', c.slice(1), `${c}x`, c.replace(/./, '/'), `../${c}`])
      expect(g.buscar(ruim), ruim).toBeNull();
    expect(g.confirmar(c.slice(2))).toBe(false);
    expect(g.buscar(c)).not.toBeNull();
  });

  it('pacote acima do teto é recusado, na reserva e ao guardar', () => {
    const g = criarGuardaVolumes({ maxPacote: 100 });
    expect(g.reservar(101)).toBe('grande');
    expect(g.resumo.reservado).toBe(0);
    expect(g.guardar(bytes(101))).toEqual({ recusa: 'grande' });
    expect(g.reservar(100)).toBe(true);
  });

  it('a soma guardada e a que está chegando não passam do teto total', () => {
    const g = criarGuardaVolumes({ maxPacote: 100, maxTotal: 250 });
    deixar(g, bytes(100));
    deixar(g, bytes(100));
    // 200 guardados: chegando mais 60 passaria
    expect(g.reservar(60)).toBe('cheio');
    expect(g.reservar(50)).toBe(true);
    // com 50 reservados (outro envio chegando), nem 1 byte a mais cabe
    expect(g.guardar(bytes(1))).toEqual({ recusa: 'cheio' });
    g.liberar(50);
    expect(g.resumo.reservado).toBe(0);
    deixar(g, bytes(50));
    expect(g.resumo).toEqual({ pacotes: 3, bytes: 250, reservado: 0 });
    expect(g.reservar(1)).toBe('cheio');
  });

  it('o que sai (confirmado, entregue ou vencido) devolve o espaço', () => {
    const r = relogio();
    const g = criarGuardaVolumes({ maxPacote: 100, maxTotal: 200, entregas: 1 }, r.agora);
    const a = deixar(g, bytes(100));
    const b = deixar(g, bytes(100));
    expect(g.reservar(1)).toBe('cheio');
    g.confirmar(a);
    expect(g.reservar(100)).toBe(true);
    g.liberar(100);
    g.buscar(b);
    expect(g.resumo.bytes).toBe(0);
    deixar(g, bytes(100));
    deixar(g, bytes(100));
    expect(g.reservar(1)).toBe('cheio');
    // os dois vencem: cabem de novo dois pacotes inteiros chegando
    r.andar(PADRAO_GUARDA.prazoMs);
    expect(g.reservar(100)).toBe(true);
    expect(g.reservar(100)).toBe(true);
    expect(g.resumo).toEqual({ pacotes: 0, bytes: 0, reservado: 200 });
  });

  it('liberar demais não deixa a reserva negativa', () => {
    const g = criarGuardaVolumes();
    g.liberar(10);
    expect(g.resumo.reservado).toBe(0);
  });

  it('10 envios por endereço em 10 min; o 11º espera a janela andar', () => {
    const r = relogio();
    const g = criarGuardaVolumes({}, r.agora);
    for (let i = 0; i < 10; i++) {
      expect(g.entrar('1.2.3.4'), `envio ${i + 1}`).toBe(true);
      r.andar(1000);
    }
    expect(g.entrar('1.2.3.4')).toBe(false);
    // outro endereço não paga pelo primeiro
    expect(g.entrar('5.6.7.8')).toBe(true);
    // o primeiro envio sai da janela 10 min depois dele: abre uma vaga, só uma
    r.andar(10 * 60_000 - 10_000);
    expect(g.entrar('1.2.3.4')).toBe(true);
    expect(g.entrar('1.2.3.4')).toBe(false);
  });
});
