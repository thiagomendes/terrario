import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  LISTA_VAZIA,
  PRAZO_ESPERA,
  PRAZO_LISTA,
  conexaoSaguao,
  type ListaSaguao,
} from '../../src/cliente/saguao';
import { conexaoNuvem } from '../../src/cliente/conexaoNuvem';
import { CHAVE_VISITADOS, guardarVisitado, lerVisitados } from '../../src/cliente/visitados';
import { VERSAO_REDE, VISITADOS_MAX, type EstadoPorta } from '../../src/rede/protocolo';

/** WebSocket de mentira: o teste abre, manda mensagens e fecha. */
class FalsoWS {
  static OPEN = 1;
  readyState = 0;
  enviadas: string[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((ev: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  send(t: string) {
    this.enviadas.push(t);
  }
  close() {
    this.readyState = 3;
    this.onclose?.();
  }
  abriu() {
    this.readyState = 1;
    this.onopen?.();
  }
  chega(m: unknown) {
    this.onmessage?.({ data: JSON.stringify(m) });
  }
  pedidos() {
    return this.enviadas.map((t) => JSON.parse(t) as Record<string, unknown>);
  }
}

const jogador = { id: 'ana', chave: 'k'.repeat(32), apelido: 'Ana', aparencia: {} };
const PORTA = 'abcdefghijkl';
const item = { porta: PORTA, bicho: 'girafa', cor: 'laranja', enfeite: 'nenhum', tema: 'vila-neon', gente: 2 };

function montar(visitados: string[] = []) {
  vi.useFakeTimers();
  vi.stubGlobal('WebSocket', FalsoWS);
  const abertos: FalsoWS[] = [];
  const listas: ListaSaguao[] = [];
  const portas: EstadoPorta[] = [];
  const s = conexaoSaguao({
    url: 'wss://x',
    jogador,
    visitados,
    abrir: () => {
      const w = new FalsoWS();
      abertos.push(w);
      return w as unknown as WebSocket;
    },
  });
  s.aoLista((l) => listas.push(l));
  s.aoPorta((e) => portas.push(e));
  return { s, abertos, listas, portas };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('o saguão do "Brincar junto" (spec 041)', () => {
  it('olha ao abrir, com a versão, o filtro, a página e as portas visitadas', () => {
    const { abertos } = montar([PORTA]);
    abertos[0].abriu();
    expect(abertos[0].pedidos()).toEqual([
      { t: 'olhar', versao: VERSAO_REDE, jogador, filtro: {}, pagina: 0, visitados: [PORTA] },
    ]);
  });

  it('a troca de página ou de filtro manda os dois juntos (o servidor não guarda o que faltou)', () => {
    const { s, abertos } = montar();
    abertos[0].abriu();
    s.olhar({ tema: 'doce-reino', bicho: 'gato', cor: 'rosa' }, 2);
    const ultimo = abertos[0].pedidos().at(-1)!;
    expect(ultimo.filtro).toEqual({ tema: 'doce-reino', bicho: 'gato', cor: 'rosa' });
    expect(ultimo.pagina).toBe(2);
  });

  it('servidor antigo (sem lista em 5 s): a lista vazia, gentil, uma vez só', () => {
    const { abertos, listas } = montar();
    abertos[0].abriu();
    vi.advanceTimersByTime(PRAZO_LISTA - 1);
    expect(listas).toHaveLength(0);
    vi.advanceTimersByTime(1);
    expect(listas).toEqual([LISTA_VAZIA]);
    vi.advanceTimersByTime(60_000);
    expect(listas).toHaveLength(1);
  });

  it('a lista que chega (e volta a chegar quando muda) vai a quem ouve, sem o "t"', () => {
    const { abertos, listas } = montar();
    abertos[0].abriu();
    abertos[0].chega({ t: 'lista', mundos: [item], pagina: 0, paginas: 1, jaBrinquei: [], temas: ['vila-neon'] });
    abertos[0].chega({ t: 'lista', mundos: [], pagina: 0, paginas: 1, jaBrinquei: [], temas: [] });
    expect(listas.map((l) => l.mundos.length)).toEqual([1, 0]);
    expect(listas[0]).not.toHaveProperty('t');
    vi.advanceTimersByTime(PRAZO_LISTA * 2);
    expect(listas).toHaveLength(2);
  });

  it('a conexão que cai com a batida esperando volta, olha e bate de novo na mesma porta', () => {
    const { s, abertos, portas } = montar();
    abertos[0].abriu();
    s.bater(PORTA);
    abertos[0].chega({ t: 'porta', estado: 'esperando', porta: PORTA });
    abertos[0].close();
    vi.advanceTimersByTime(600);
    expect(abertos).toHaveLength(2);
    abertos[1].abriu();
    expect(abertos[1].pedidos().map((p) => p.t)).toEqual(['olhar', 'bater']);
    expect(abertos[1].pedidos()[1].porta).toBe(PORTA);
    abertos[1].chega({ t: 'porta', estado: 'aceito', porta: PORTA });
    expect(portas).toEqual(['esperando', 'aceito']);
  });

  it('M1: a resposta de outra porta (ou vazia) não vale para a batida de agora', () => {
    const { s, abertos, portas } = montar();
    abertos[0].abriu();
    s.bater(PORTA);
    abertos[0].chega({ t: 'porta', estado: 'aceito', porta: 'outraportaxx' });
    abertos[0].chega({ t: 'porta', estado: 'agoraNao', porta: '' });
    expect(portas).toEqual([]);
    abertos[0].chega({ t: 'porta', estado: 'agoraNao', porta: PORTA });
    expect(portas).toEqual(['agoraNao']);
    // sem batida, nenhuma resposta vale
    abertos[0].chega({ t: 'porta', estado: 'aceito', porta: PORTA });
    expect(portas).toEqual(['agoraNao']);
  });

  it('M2: com a lista já aberta, a recusa avisa quem ouve, e bater depois é "agora não" na hora', () => {
    const { s, abertos, portas, listas } = montar();
    const recusas: string[] = [];
    s.aoRecusa((m) => recusas.push(m));
    abertos[0].abriu();
    abertos[0].chega({ t: 'lista', mundos: [item], pagina: 0, paginas: 1, jaBrinquei: [], temas: [] });
    abertos[0].chega({ t: 'recusado', motivo: 'limite' });
    abertos[0].close();
    expect(recusas).toEqual(['limite']);
    // (a lista que já chegou fica: a tela decide o que mostrar com o motivo)
    expect(listas).toHaveLength(1);
    s.bater(PORTA);
    expect(portas).toEqual(['agoraNao']);
    expect(abertos[0].pedidos().filter((p) => p.t === 'bater')).toHaveLength(0);
  });

  it('uma batida por vez; sem resposta em 65 s, é "agora não" (o servidor responde em 60 s)', () => {
    const { s, abertos, portas } = montar();
    abertos[0].abriu();
    s.bater(PORTA);
    s.bater('outraportaxx');
    expect(abertos[0].pedidos().filter((p) => p.t === 'bater')).toHaveLength(1);
    vi.advanceTimersByTime(PRAZO_ESPERA);
    expect(portas).toEqual(['agoraNao']);
    // depois da resposta, pode bater de novo
    s.bater('outraportaxx');
    expect(abertos[0].pedidos().filter((p) => p.t === 'bater')).toHaveLength(2);
  });

  it('desistir manda o "desistir" na mesma conexão, e uma queda depois não bate de novo', () => {
    const { s, abertos, portas } = montar();
    abertos[0].abriu();
    s.bater(PORTA);
    s.desistir();
    expect(abertos).toHaveLength(1);
    expect(abertos[0].pedidos().map((p) => p.t)).toEqual(['olhar', 'bater', 'desistir']);
    abertos[0].close();
    vi.advanceTimersByTime(600);
    abertos[1].abriu();
    expect(abertos[1].pedidos().map((p) => p.t)).toEqual(['olhar']);
    vi.advanceTimersByTime(PRAZO_ESPERA * 2);
    expect(portas).toEqual([]);
  });

  it('a recusa (versão nova) para de vez e mostra a lista vazia', () => {
    const { abertos, listas } = montar();
    abertos[0].abriu();
    abertos[0].chega({ t: 'recusado', motivo: 'versao' });
    abertos[0].close();
    vi.advanceTimersByTime(30_000);
    expect(abertos).toHaveLength(1);
    expect(listas).toEqual([LISTA_VAZIA]);
  });

  it('fechar não reconecta', () => {
    const { s, abertos } = montar();
    abertos[0].abriu();
    s.fechar();
    vi.advanceTimersByTime(30_000);
    expect(abertos).toHaveLength(1);
  });
});

describe('as portas visitadas no aparelho (spec 041, 2b)', () => {
  const armazem = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
  };

  it('a mais nova primeiro, sem repetir, e só as 20 mais recentes', () => {
    const a = armazem();
    for (let i = 0; i < 25; i++) guardarVisitado(a, `porta${String(i).padStart(7, '0')}`);
    guardarVisitado(a, 'porta0000020');
    const lista = lerVisitados(a);
    expect(lista).toHaveLength(VISITADOS_MAX);
    expect(lista[0]).toBe('porta0000020');
    expect(lista[1]).toBe('porta0000024');
    expect(new Set(lista).size).toBe(lista.length);
    expect(lista).not.toContain('porta0000000');
  });

  it('lixo no armazém e portas fora do formato não entram', () => {
    const a = armazem();
    a.m.set(CHAVE_VISITADOS, JSON.stringify(['curta', 42, PORTA, PORTA, '<script>xxxxx']));
    expect(lerVisitados(a)).toEqual([PORTA]);
    a.m.set(CHAVE_VISITADOS, '{quebrado');
    expect(lerVisitados(a)).toEqual([]);
    expect(lerVisitados(null)).toEqual([]);
    expect(guardarVisitado(a, 'nao é porta')).toEqual([]);
  });
});

describe('o cartão do aceite chega pela conexão do dono (spec 041)', () => {
  it('a batida e o batidaSaiu chegam a quem ouve; o apelido vai como texto', () => {
    vi.useFakeTimers();
    vi.stubGlobal('WebSocket', FalsoWS);
    const abertos: FalsoWS[] = [];
    const c = conexaoNuvem({
      url: 'wss://x',
      jogador,
      codigo: 'LUA-SOL-01',
      abrir: () => {
        const w = new FalsoWS();
        abertos.push(w);
        return w as unknown as WebSocket;
      },
    });
    const batidas: unknown[] = [];
    const saidas: string[] = [];
    c.aoBatida((b) => batidas.push(b));
    c.aoBatidaSaiu((id) => saidas.push(id));
    abertos[0].abriu();
    abertos[0].chega({ t: 'batida', id: 'b1', apelido: 'Bia', aparencia: { pele: 2 } });
    abertos[0].chega({ t: 'batida', id: 'b2', apelido: 3, aparencia: [1] });
    abertos[0].chega({ t: 'batida', apelido: 'sem id' });
    abertos[0].chega({ t: 'batidaSaiu', id: 'b1' });
    expect(batidas).toEqual([
      { id: 'b1', apelido: 'Bia', aparencia: { pele: 2 } },
      { id: 'b2', apelido: '', aparencia: {} },
    ]);
    expect(saidas).toEqual(['b1']);
  });
});
