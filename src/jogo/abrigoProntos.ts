import { dentroDoBaile, type PlanoBaile } from '../world/noiteFantasias';
import type { PontosCasa } from '../world/vilaCasa';
import { TAM_LOTE, type Lote } from '../world/povoado';
import { dentroDaCasa } from './casa';
import type { LugarPronto } from './abrigo';

/**
 * Spec 040: os lugares prontos sem porta que fecha, pelo plano (D1: abafam sempre no nível "porta
 * aberta"). A regra dos blocos (`medirAbrigo`) acerta a maioria; onde ela dá `fora` num desses
 * lugares (o vão da porta, a cúpula com janelinhas, o canto de uma sala comprida), o abrigo soma a
 * região do plano. Só lê os planos: nada aqui muda o mundo.
 *
 * - a Casa da Vovó, a Loja e o Castelinho da Noite das Fantasias (`dentroDoBaile`);
 * - a Casa anos 80 da Vila Neon (`dentroDaCasa`);
 * - as casas, oficinas e depósitos dos povoados (o miolo do lote).
 */
export interface FontesProntos {
  baile?: PlanoBaile | null;
  casa?: PontosCasa | null;
  /** Os lotes dos povoados perto de (x, z). */
  lotes?: (x: number, z: number) => readonly Lote[];
}

const TIPOS_COM_CASA = new Set(['casa', 'oficina', 'deposito']);

export function lugaresProntos(f: FontesProntos): (x: number, y: number, z: number) => LugarPronto | null {
  return (x, y, z) => {
    if (f.baile) {
      const d = dentroDoBaile(f.baile, x, y, z);
      if (d) return { x0: d.sala.x0, z0: d.sala.z0, x1: d.sala.x1, z1: d.sala.z1, piso: d.sala.y - 1, teto: d.sala.teto + 1 };
    }
    const c = f.casa;
    if (c && dentroDaCasa(c, x, z) && y >= c.y - 0.5 && y < c.y + 4) {
      return { x0: c.dentro.x0, z0: c.dentro.z0, x1: c.dentro.x1, z1: c.dentro.z1, piso: c.y - 1, teto: c.corte.y + 1 };
    }
    if (f.lotes) {
      const fx = Math.floor(x);
      const fz = Math.floor(z);
      for (const l of f.lotes(x, z)) {
        if (!TIPOS_COM_CASA.has(l.tipo)) continue;
        if (fx < l.x0 + 1 || fx > l.x0 + TAM_LOTE - 2 || fz < l.z0 + 1 || fz > l.z0 + TAM_LOTE - 2) continue;
        if (Math.abs(y - (l.h + 1)) > 1.5) continue;
        return { x0: l.x0 + 1, z0: l.z0 + 1, x1: l.x0 + TAM_LOTE - 2, z1: l.z0 + TAM_LOTE - 2, piso: l.h, teto: l.h + 9 };
      }
    }
    return null;
  };
}
