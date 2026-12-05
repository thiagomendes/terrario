import { ALTURA, TAM_X, TAM_Z, indice } from '../world/chunk';
import { blocoDe } from '../world/edicoes';
import { Bloco } from '../world/blocks';
import type { LeitorAbrigo } from './abrigo';

/**
 * Spec 040 (T06): o leitor de blocos do abrigo, sem criar objeto por leitura. Só lê chunk já
 * guardado (`tem`): um chunk que falta devolve -1 (a medida dá `semMedida` e nunca chama a geração).
 *
 * Guarda, durante uma medida, o vetor de blocos e o mapa de edições de cada chunk que já leu (até
 * `VAGAS` chunks, em vetores feitos uma vez): uma chamada ao mapa de edições por chunk por medida.
 * `novaMedida` esquece o que guardou (as edições podem ter mudado entre uma medida e outra).
 */
export interface FontesLeitorAbrigo {
  /** O chunk já está guardado (o provedor do cliente). */
  tem(cx: number, cz: number): boolean;
  /** Os blocos gerados do chunk (só chamado quando `tem`). */
  obter(cx: number, cz: number): Uint8Array;
  /** As edições do chunk (índice → valor empacotado), ou nada. */
  mapaDoChunk(cx: number, cz: number): ReadonlyMap<number, number> | undefined;
}

export interface LeitorAbrigoGuardado {
  ler: LeitorAbrigo;
  novaMedida(): void;
  /** Quantas vezes pediu o mapa de edições de um chunk (teste). */
  readonly pedidosDeMapa: number;
}

/** Quantos chunks uma medida guarda (a caixa de 400 colunas cabe em até uns 26). */
export const VAGAS_LEITOR = 32;

export function criarLeitorAbrigo(f: FontesLeitorAbrigo): LeitorAbrigoGuardado {
  const vagasCx = new Int32Array(VAGAS_LEITOR);
  const vagasCz = new Int32Array(VAGAS_LEITOR);
  const vagasBlocos: (Uint8Array | null)[] = new Array(VAGAS_LEITOR).fill(null);
  const vagasMapa: (ReadonlyMap<number, number> | undefined)[] = new Array(VAGAS_LEITOR).fill(undefined);
  let usadas = 0;
  let proxima = 0;
  /** A última vaga lida (o caso comum: a mesma coluna, o mesmo chunk). */
  let ultima = -1;
  let pedidos = 0;

  function vaga(cx: number, cz: number): number {
    if (ultima >= 0 && vagasCx[ultima] === cx && vagasCz[ultima] === cz) return ultima;
    for (let i = 0; i < usadas; i++)
      if (vagasCx[i] === cx && vagasCz[i] === cz) {
        ultima = i;
        return i;
      }
    if (!f.tem(cx, cz)) return -1;
    let i: number;
    if (usadas < VAGAS_LEITOR) i = usadas++;
    else {
      i = proxima;
      proxima = (proxima + 1) % VAGAS_LEITOR;
    }
    vagasCx[i] = cx;
    vagasCz[i] = cz;
    vagasBlocos[i] = f.obter(cx, cz);
    vagasMapa[i] = f.mapaDoChunk(cx, cz);
    pedidos++;
    ultima = i;
    return i;
  }

  return {
    ler(x, y, z) {
      if (y < 0 || y >= ALTURA) return Bloco.AR;
      const cx = Math.floor(x / TAM_X);
      const cz = Math.floor(z / TAM_Z);
      const i = vaga(cx, cz);
      if (i < 0) return -1;
      const k = indice(x - cx * TAM_X, y, z - cz * TAM_Z);
      const editado = vagasMapa[i]?.get(k);
      if (editado !== undefined) return blocoDe(editado);
      return vagasBlocos[i]![k];
    },
    novaMedida() {
      usadas = 0;
      proxima = 0;
      ultima = -1;
      vagasBlocos.fill(null);
      vagasMapa.fill(undefined);
    },
    get pedidosDeMapa() {
      return pedidos;
    },
  };
}
