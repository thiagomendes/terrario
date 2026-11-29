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
 * - **O móvel** (a 039) com qualquer parte no caminho sai inteiro, também a parte de fora, e volta
 *   uma vez só, para o dono.
 * - **O que estava dentro** do baú, da fornalha, da geladeira e do fogão volta junto, para o dono
 *   do contêiner (a ferramenta com o desgaste que tinha).
 * - **O que não volta:** o ar (quebrar não põe nada na mochila), a peça solta de móvel (a 039 já
 *   a tira sem item) e o que não vira item (a metade de cima da porta).
 */
import { obterBloco } from '../world/blocks';
import { blocoDe, indiceDonoDe, type Edicoes } from '../world/edicoes';
import type { PlanoBaile } from '../world/noiteFantasias';
import { ehMovel, movelEm, type LeitorMoveis } from '../jogo/moveis';
import { idDoBloco } from '../jogo/itens';
import type { Pilha } from '../jogo/inventario';
import { ehConteiner } from '../jogo/permissao';
import { celulasDoTubo } from '../jogo/torreBaile';

/** A versão da conversão gravada em `extras.baile.v` (2: o lado de dentro da parte 2). */
export const VERSAO_DENTRO_BAILE = 2;

export interface MundoDaConversaoBaile {
  edicoes: Edicoes;
  /** O id do dono de um índice da tabela (o 0 é o dono do mundo: ''). */
  dono(indice: number): string;
  /** Tira a edição da célula (volta o que a geração pôs) e avisa quem está na sala. */
  remover(x: number, y: number, z: number): void;
  /**
   * Esvazia o contêiner guardado em (x, y, z) (o baú, a fornalha; a geladeira e o fogão pela
   * âncora) e devolve o que estava dentro.
   */
  esvaziar(x: number, y: number, z: number): readonly Pilha[];
}

export interface TiradoDaConversao {
  dono: string;
  item: string;
  qtd: number;
  /** O desgaste da ferramenta que estava num baú (volta como estava). */
  dur?: number;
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

/**
 * Tira as edições do caminho da parte 2 e diz o que volta para quem. O móvel com **qualquer
 * parte** no caminho sai inteiro (todas as partes, também as de fora), pela conta das partes da
 * 039 (`movelEm`), e volta uma vez só, para o dono dele. A peça solta (sem o móvel inteiro) só sai:
 * ela não vira item (a regra da 039).
 */
export function converterDentroDoBaile(p: PlanoBaile, m: MundoDaConversaoBaile): TiradoDaConversao[] {
  const juntos = new Map<string, TiradoDaConversao>();
  const ed = m.edicoes;
  // (os móveis que a criança pôs são edições: a geração da festa não põe móvel fora do sofá da
  // Vovó, que nunca é edição)
  const leitor: LeitorMoveis = {
    bloco: (x, y, z) => ed.obter(x, y, z) ?? 0,
    meta: (x, y, z) => (ed.obterValor(x, y, z) === undefined ? 0 : ed.obterMeta(x, y, z)),
    dono: (x, y, z) => ed.indiceDono(x, y, z),
  };
  const devolver = (dono: string, b: number) => {
    const item = idDoBloco(b);
    const k = `${dono}\n${item}`;
    const t = juntos.get(k);
    if (t) t.qtd++;
    else juntos.set(k, { dono, item, qtd: 1 });
  };
  const tirados: TiradoDaConversao[] = [];
  /** O que estava dentro do contêiner volta para o dono dele, com o desgaste de cada ferramenta. */
  const esvaziar = (dono: string, x: number, y: number, z: number) => {
    for (const s of m.esvaziar(x, y, z))
      if (s.qtd > 0) tirados.push({ dono, item: s.item, qtd: s.qtd, ...(s.dur !== undefined ? { dur: s.dur } : {}) });
  };
  for (const [x, y, z] of celulasDaParte2(p)) {
    const v = ed.obterValor(x, y, z);
    if (v === undefined) continue;
    const b = blocoDe(v);
    const dono = m.dono(indiceDonoDe(v));
    if (ehMovel(b)) {
      const mv = movelEm(leitor, x, y, z);
      // a geladeira e o fogão guardam o que têm na âncora: sai antes do móvel
      if (mv && ehConteiner(b)) esvaziar(dono, mv.ancora.x, mv.ancora.y, mv.ancora.z);
      // o móvel inteiro sai (e volta uma vez); a peça solta só sai
      for (const c of mv?.celulas ?? [{ x, y, z }]) m.remover(c.x, c.y, c.z);
      if (mv && !obterBloco(b)?.semItem) devolver(dono, b);
      continue;
    }
    // o baú e a fornalha: o que estava dentro volta junto
    if (ehConteiner(b)) esvaziar(dono, x, y, z);
    m.remover(x, y, z);
    const def = obterBloco(b);
    if (!def || def.semItem) continue;
    devolver(dono, b);
  }
  return [...juntos.values(), ...tirados];
}
