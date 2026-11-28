/**
 * Spec 027, parte 2 (T26): os mundos da Noite das Fantasias salvos na parte 1 abrem com o lado de
 * dentro. Roda só no núcleo, uma vez por mundo, ao abrir (o salvamento guarda `extras.baile.v`),
 * no caminho da conversão das camas da 039 (`camas.ts`). Nada some:
 *
 * - **Onde:** as três salas (do chão ao forro), o poço da torre e o tubo da torre num toque (a
 *   subida e o escorregador, `jogo/torreBaile.ts`). Na parte 1 as salas estavam fechadas, mas o
 *   quintal do castelinho, por onde o escorregador desce, era livre: quem brincava no criativo
 *   pode ter construído ali.
 * - **O quê:** toda edição nessas células sai (a geração da parte 2 volta: o sofá, o forro, o ar
 *   do caminho). O bloco que a criança tinha posto volta para a mochila do dono dele; quem não
 *   está na sala recebe quando entrar (a espera vai salva com o mundo).
 * - **O que não volta:** o ar (quebrar não põe nada na mochila), a peça de móvel que não é a
 *   âncora (o móvel inteiro volta uma vez só) e o que não vira item (a metade de cima da porta).
 */
import { obterBloco } from '../world/blocks';
import { blocoDe, indiceDonoDe, metaDe, type Edicoes } from '../world/edicoes';
import type { PlanoBaile } from '../world/noiteFantasias';
import { ehAncora, ehMovel } from '../jogo/moveis';
import { idDoBloco } from '../jogo/itens';
import { celulasDoTubo } from '../jogo/torreBaile';

/** A versão da conversão gravada em `extras.baile.v` (2: o lado de dentro da parte 2). */
export const VERSAO_DENTRO_BAILE = 2;

export interface MundoDaConversaoBaile {
  edicoes: Edicoes;
  /** O id do dono de um índice da tabela (o 0 é o dono do mundo: ''). */
  dono(indice: number): string;
  /** Tira a edição da célula (volta o que a geração pôs) e avisa quem está na sala. */
  remover(x: number, y: number, z: number): void;
}

export interface TiradoDaConversao {
  dono: string;
  item: string;
  qtd: number;
}

/** As células da parte 2 que a conversão limpa (mundo), sem repetir. */
export function celulasDaParte2(p: PlanoBaile): [number, number, number][] {
  const vistos = new Set<string>();
  const out: [number, number, number][] = [];
  const por = (x: number, y: number, z: number) => {
    const k = `${x},${y},${z}`;
    if (vistos.has(k)) return;
    vistos.add(k);
    out.push([x, y, z]);
  };
  const d = p.dentro;
  for (const s of [d.salas.vovo, d.salas.loja, d.salas.castelo, d.torreDentro])
    for (let x = s.x0; x <= s.x1; x++)
      for (let z = s.z0; z <= s.z1; z++) for (let y = Math.floor(s.y); y <= s.teto; y++) por(x, y, z);
  for (const [x, y, z] of celulasDoTubo(p)) por(x, y, z);
  return out;
}

/** Tira as edições do caminho da parte 2 e diz o que volta para quem. */
export function converterDentroDoBaile(p: PlanoBaile, m: MundoDaConversaoBaile): TiradoDaConversao[] {
  const juntos = new Map<string, TiradoDaConversao>();
  for (const [x, y, z] of celulasDaParte2(p)) {
    const v = m.edicoes.obterValor(x, y, z);
    if (v === undefined) continue;
    const b = blocoDe(v);
    m.remover(x, y, z);
    const def = obterBloco(b);
    if (!def || def.semItem) continue;
    if (ehMovel(b) && !ehAncora(b, metaDe(v))) continue;
    const dono = m.dono(indiceDonoDe(v));
    const item = idDoBloco(b);
    const k = `${dono}\n${item}`;
    const t = juntos.get(k);
    if (t) t.qtd++;
    else juntos.set(k, { dono, item, qtd: 1 });
  }
  return [...juntos.values()];
}
