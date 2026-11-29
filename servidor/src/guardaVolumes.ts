/**
 * Spec 028 (T07): o guarda-volumes da mudança de endereço. O endereço antigo deixa aqui o pacote
 * com os dados do aparelho (comprimido, sem que o servidor o abra) e recebe um código; o
 * `kubitoy.com` busca pelo código e confirma depois de gravar. Só na memória, com prazo curto.
 *
 * Puro: relógio e sorteio injetados, nada de rede (a rota HTTP fica em `rotaMudanca.ts`). Os
 * números moram em `PADRAO_GUARDA` para a prova no iPhone (T00) poder pedir outros sem mexer
 * na lógica.
 */
import { randomBytes } from 'node:crypto';

export interface OpcoesGuarda {
  /** Quanto tempo um pacote fica guardado (ms). */
  prazoMs: number;
  /** Quantas vezes o mesmo pacote pode ser entregue antes de sair (a busca que cai tenta de novo). */
  entregas: number;
  /** Teto de um pacote (bytes). */
  maxPacote: number;
  /** Teto da soma de tudo o que está guardado e chegando (bytes). */
  maxTotal: number;
  /** Envios por endereço dentro da janela. */
  enviosPorEndereco: number;
  janelaEnderecoMs: number;
}

export const PADRAO_GUARDA: OpcoesGuarda = {
  prazoMs: 10 * 60_000,
  entregas: 3,
  maxPacote: 8 * 1024 * 1024,
  maxTotal: 64 * 1024 * 1024,
  enviosPorEndereco: 10,
  janelaEnderecoMs: 10 * 60_000,
};

/** 16 bytes em base64url: 22 caracteres. */
export const CODIGO_VALIDO = /^[A-Za-z0-9_-]{22}$/;

export type RecusaGuardar = 'grande' | 'cheio';

interface Pacote {
  dados: Uint8Array;
  ate: number;
  entregues: number;
}

export interface GuardaVolumes {
  /** Conta um envio do endereço; falso se ele já passou do limite da janela. */
  entrar(endereco: string): boolean;
  /**
   * Reserva espaço para os bytes que estão chegando (antes de terem chegado todos). Recusa se o
   * pacote passaria do teto dele ou a soma passaria do teto total; nada fica reservado nesse caso.
   */
  reservar(bytes: number): RecusaGuardar | true;
  /** Devolve uma reserva (o envio acabou, deu certo ou não). */
  liberar(bytes: number): void;
  /**
   * Guarda o pacote e devolve o código. Quem reservou o espaço dele libera a reserva antes de
   * chamar (na mesma volta, sem espera no meio), para os mesmos bytes não contarem duas vezes.
   */
  guardar(dados: Uint8Array): { codigo: string } | { recusa: RecusaGuardar };
  /** O pacote, se existe, está no prazo e ainda tem entregas; conta uma entrega. */
  buscar(codigo: string): Uint8Array | null;
  /** O novo gravou: o pacote sai. Verdadeiro se ele ainda estava aqui. */
  confirmar(codigo: string): boolean;
  /** Tira o que passou do prazo (e as contas de endereço velhas). */
  varrer(): void;
  readonly resumo: { pacotes: number; bytes: number; reservado: number };
  readonly opcoes: Readonly<OpcoesGuarda>;
}

export function criarGuardaVolumes(
  opcoes: Partial<OpcoesGuarda> = {},
  agora: () => number = Date.now,
  sortear: (n: number) => Uint8Array = (n) => randomBytes(n),
): GuardaVolumes {
  const op: OpcoesGuarda = { ...PADRAO_GUARDA, ...opcoes };
  const pacotes = new Map<string, Pacote>();
  const envios = new Map<string, number[]>();
  let guardados = 0;
  let reservado = 0;

  function tirar(codigo: string): boolean {
    const p = pacotes.get(codigo);
    if (!p) return false;
    pacotes.delete(codigo);
    guardados -= p.dados.byteLength;
    return true;
  }

  function varrer(): void {
    const t = agora();
    for (const [c, p] of pacotes) if (t >= p.ate) tirar(c);
    for (const [e, lista] of envios) {
      const vivos = lista.filter((x) => t - x < op.janelaEnderecoMs);
      if (vivos.length) envios.set(e, vivos);
      else envios.delete(e);
    }
  }

  function novoCodigo(): string {
    for (;;) {
      const c = Buffer.from(sortear(16)).toString('base64url');
      if (CODIGO_VALIDO.test(c) && !pacotes.has(c)) return c;
    }
  }

  return {
    entrar(endereco) {
      varrer();
      const lista = envios.get(endereco) ?? [];
      if (lista.length >= op.enviosPorEndereco) return false;
      lista.push(agora());
      envios.set(endereco, lista);
      return true;
    },
    reservar(bytes) {
      varrer();
      if (bytes > op.maxPacote) return 'grande';
      if (guardados + reservado + bytes > op.maxTotal) return 'cheio';
      reservado += bytes;
      return true;
    },
    liberar(bytes) {
      reservado = Math.max(0, reservado - bytes);
    },
    guardar(dados) {
      varrer();
      const n = dados.byteLength;
      if (n > op.maxPacote) return { recusa: 'grande' };
      if (guardados + reservado + n > op.maxTotal) return { recusa: 'cheio' };
      const codigo = novoCodigo();
      pacotes.set(codigo, { dados, ate: agora() + op.prazoMs, entregues: 0 });
      guardados += n;
      return { codigo };
    },
    buscar(codigo) {
      varrer();
      if (!CODIGO_VALIDO.test(codigo)) return null;
      const p = pacotes.get(codigo);
      if (!p || p.entregues >= op.entregas) return null;
      p.entregues++;
      const dados = p.dados;
      // a última entrega permitida libera a memória (ninguém mais pode buscar)
      if (p.entregues >= op.entregas) tirar(codigo);
      return dados;
    },
    confirmar(codigo) {
      varrer();
      return CODIGO_VALIDO.test(codigo) && tirar(codigo);
    },
    varrer,
    get resumo() {
      return { pacotes: pacotes.size, bytes: guardados, reservado };
    },
    opcoes: op,
  };
}
