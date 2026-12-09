import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

declare const process: { env: Record<string, string | undefined> };
import type { TextosTema } from '../../src/temas/tipos';
import type { RetanguloVila } from '../../src/world/vilaNeon';
import { CELULA } from '../../src/art/atlas';

/**
 * Spec 027: o hash da Noite das Fantasias ao fechar a parte 2 (T32a, gravado da `main` de 7 dez,
 * f3028d58), para a parte 3 não mudar as partes 1 e 2 sem querer (a seção "Hash do mundo novo
 * entre as partes" da spec e "Parte 3: o que mudou desde a aprovação").
 *
 * Ele vale **fora do lote que a parte 3 mexe**: o gramado da festa (o laço do trem com o túnel, a
 * estação, o carrossel e o balanço), a zona `plano.zonas.gramado` (em blocos do mundo, com as
 * bordas). A Casa da Vovó, a Loja e o Castelinho, com o lado de dentro da parte 2, entram inteiros.
 *
 * O que entra, em 3 sementes, com os povoados ligados e o tema carregado do zero (como uma página):
 * - **terreno:** o nascimento e o olhar; os blocos de todos os chunks da área plana da vila e
 *   dos 7 × 7 em volta do nascer, com as colunas do gramado apagadas; os metadados da geração
 *   (degraus, portas, bancos) fora do gramado;
 * - **plano:** a área plana, as zonas, as entradas, o nascer, o laguinho e o canto do mapa; o lado
 *   de dentro das casas (`dentro`: as salas, o sofá, as araras, o espelho, o órgão, os quadros e a
 *   torre), inteiro; os pontos (moradores, portas, lanternas, esconderijos, horta...) e as peças
 *   fora do gramado. O campo que a parte 3 vai trazer (`passeios`) fica de fora;
 * - **povoado:** os dados do povoado do tema (nomes, profissões, os moradores de posto com as
 *   roupas) e o nome e o gênero de cada morador de posto e de cada vizinho da rua;
 * - **tema:** as 142 células do atlas de hoje (as 128 de antes e os 14 tiles dos blocos 117 a
 *   127; a parte 2 não trouxe tile) e o mapa emissivo delas, os tiles que brilham, o céu, os
 *   quadros do céu, as criaturas, o movimento, as vozes dos bichos, o estilo do mundo, os textos
 *   de hoje (só as chaves que já existem, em `paridade-festa-chaves-parte-2.json`), os exclusivos
 *   e o resto do tema (sem os textos e sem os exclusivos, que têm o hash deles).
 *
 * Os sons do mundo (o pacote de vozes, o índice e a trilha, em `src/audio/`) não entram em nenhum
 * hash deste teste, como na parte 2.
 */

/**
 * Histórico: o que mudou **de propósito** na parte 2 (T25 a T31), e por isso ficou fora do hash da
 * parte 1 (`ESPERADO_PARTE_1`).
 */
export const MUDA_NA_PARTE_2: readonly { o_que: string; motivo: string }[] = [
  {
    o_que: 'os blocos, os metadados, as peças e os pontos dentro do lote da Casa da Vovó',
    motivo:
      'T26: a sala de ar (PASSAGEM), o forro de pinho e a fresta do telhado fechada, a parede oeste por onde a copa da macieira entrava, o `Bloco.SOFA` da 039, os lampiões, a lareira e o cenário; a porta aberta sem colisão; o posto da Vovó na sala (era a varanda) e o Tufinho no sofá',
  },
  {
    o_que: 'os blocos, os metadados, as peças e os pontos dentro do lote da Loja de Fantasias',
    motivo: 'T27: a sala de ar, o forro e a fresta, os lampiões dos cantos (as duas lanternas penduradas da parte 1 saíram: de cima, a câmera as via tapando a sala), as seis araras (uma fantasia inteira cada), o espelho, o provador e o cenário; a porta aberta sem colisão',
  },
  {
    o_que: 'os blocos, os metadados, as peças e os pontos dentro do lote do Castelinho',
    motivo:
      'T28: a sala de ar, os lampiões, o órgão, os quadros e o cenário; o vão da sala para a torre (u 19 e 20, v 92 e 93), o poço inteiro (a parede do corpo que passava por dentro dele saiu) e a boca do escorregador na face sul do alto; o escorregador na faixa livre a leste do corpo (dentro do lote: o lote não cresceu); a porta aberta sem colisão',
  },
  {
    o_que: 'o campo novo `dentro` do plano (as salas, o sofá, as araras, o espelho, o órgão, os quadros e a torre)',
    motivo: 'T26 a T28: a leitura do plano o deixa de fora; o teste confere que todos os pontos e as quinas dele caem nos lotes',
  },
  {
    o_que: 'a n5 (o Tufinho), que é da parte 1 e não entra em nenhum hash',
    motivo: 'T26: a entrega passa a ser perto da Vovó na sala (era a varanda), o guia leva até ela e a cópia segue a criança porta adentro',
  },
  {
    o_que: 'os blocos, os metadados, as peças e os pontos dentro do lote do gramado da festa',
    motivo: 'parte 3 (T33 a T35): o laço do trem, a estação, o carrossel e o balanço (a parte 2 não mexe, mas o lote fica livre desde já)',
  },
  {
    o_que: 'os sons do mundo (o pacote de vozes, o índice e a trilha)',
    motivo:
      'T31: os sons de dentro no pacote de vozes e no índice (festa: o "blub" do caldeirão, as oito notas do órgão em Dó maior, o "uiii" do escorregador, o "plim" da arara e o brilho do espelho; lugar: a chaleira e o fogo manso da Vovó e o eco do castelinho; a loja fica em silêncio). Só entra o que é novo: os 96 sons da parte 1 saem iguais, byte a byte (as receitas novas sorteiam de geradores próprios), a música não muda, e a banda da n8 vem depois',
  },
  {
    o_que: 'as chaves novas dos textos (os itens, os blocos e as missões que a parte 2 traz)',
    motivo: 'T29: as frutas do caldeirão, o copo de poção, os instrumentos e as missões n6 a n8; as chaves de hoje continuam no hash',
  },
  {
    o_que: 'os exclusivos do mundo (`EXCLUSIVOS_BAILE`)',
    motivo: 'T26 a T29: os itens e os blocos novos que só este mundo tem',
  },
  {
    o_que: 'as células do atlas depois da 141',
    motivo: 'um bloco novo de dentro das casas ganharia tile depois dos 14 de hoje; as 142 de hoje continuam no hash',
  },
  {
    o_que: 'a alma (as missões n6 a n8, as moedinhas e as contas) e a `VERSAO_REDE` 21',
    motivo: 'T29: as missões novas e o protocolo da parte 2 (não entram em nenhum hash do tema)',
  },
];

/**
 * O que muda **de propósito** na parte 3 (T32 a T37, "Os passeios"). Fica fora do hash, ou, onde o
 * item diz, é regravado de propósito, com o motivo no comentário do valor. Quem mexer em algo que
 * não está aqui e mudar o hash, mudou as partes 1 e 2 sem querer.
 */
export const MUDA_NA_PARTE_3: readonly { o_que: string; motivo: string }[] = [
  {
    o_que: 'os blocos, os metadados, as peças e os pontos dentro do lote do gramado da festa',
    motivo:
      'T33 a T35: o laço do trem com o túnel e os fantasminhas, a estação, o carrossel de morcegos e o balanço de teia; as colunas do gramado ficam apagadas no terreno e o que cai nele sai dos pontos e das peças',
  },
  {
    o_que: 'o campo novo `passeios` do plano (o trilho, a estação, o túnel, o carrossel, o balanço e os três arcos)',
    motivo:
      'T32 a T35: a leitura do plano o deixa de fora pelo nome (`CAMPOS_DA_PARTE_3`); quem criar o campo escreve o teste de que tudo dele cai no gramado, menos os três arcos, que são só peças, nunca blocos',
  },
  {
    o_que: 'os três arcos de lanternas da n9 na rua e na praça (os pontos, as peças e os sólidos)',
    motivo:
      'T36: os únicos passeios fora do gramado; ficam no campo `passeios`, e não nos `pontos` nem nas `pecas` de hoje (se forem para lá, o plano muda e é regravado de propósito); o vão vira `PASSAGEM` na proteção, fora da geração do terreno',
  },
  {
    o_que: 'a `PASSAGEM` dos volumes dos passeios e a conversão de uma vez dos mundos salvos (`VERSAO_DENTRO_BAILE` 3)',
    motivo:
      'T33 a T35: o volume de quem vai sentado no laço e no túnel, a estação, o carrossel e o balanço ficam livres em `src/world/protecao.ts`; a conversão devolve à mochila o bloco que a criança pôs ali no criativo (nada disso é gerado: não mexe no terreno lido aqui)',
  },
  {
    o_que: 'as chaves novas dos textos (a n9, a n10, "Guardar vassoura" e o que os passeios trouxerem)',
    motivo: 'T32 e T36: as chaves de hoje continuam no hash (`paridade-festa-chaves-parte-2.json`) e não podem mudar nem sumir',
  },
  {
    o_que: 'os sons novos dos passeios (o realejo do carrossel, o balanço, a vassoura no caminho e o tchau do fantasminha)',
    motivo:
      'T32 a T36: vão para o pacote de vozes, o índice e a trilha (`src/audio/`), que não entram neste hash, como os da T31; as vozes dos bichos do tema (`vozes`) continuam no hash',
  },
  {
    o_que: 'as criaturas: o desenho do morceguinho bicho (as orelhonas e a asa de dedos)',
    motivo:
      'portão da parte 3 (o dono escolheu a alternativa A do morceguinho de montar em 8 dez; o orquestrador decidiu levar a mesma orelha e a mesma asa ao bicho, para os dois morceguinhos do mundo serem o mesmo bicho): só o desenho do papel `coelho`; as caixas de colisão, o movimento e as vozes não mudam. Os hashes `criaturas` e `resto` (que lê o tema inteiro) são regravados de propósito',
  },
  {
    o_que: 'o morceguinho bicho voando mais alto, e as perninhas da abóbora andante escuras',
    motivo:
      'portão da parte 3 (8 dez, itens pequenos): o morceguinho bicho parecia pousado no chão, longe do carrossel, e ganhou `voa` no movimento (a altura do voo, de 0,5 a 1,1 bloco do chão); as perninhas da abóbora, da cor do gramado, sumiam e ela parecia flutuar (`PERNAS_ABOBORA`). Os hashes `movimento`, `criaturas` e `resto` são regravados de propósito; as caixas de colisão e as vozes não mudam',
  },
  {
    o_que: 'as copas das árvores em volta do laço do trem: a faixa sem árvore e as duas árvores da beira do lado das curvas',
    motivo:
      'portão da parte 3 (8 dez, autorizado pelo orquestrador): na ponta das curvas, a câmera a bordo abria para fora e as folhas de uma bétula a 2 blocos do trilho a puxavam para perto da criança (meio transparente). A reserva do laço passou de raio + 1,7 para raio + 3 (só no gramado); as árvores da beira das curvas subiram 2 e 4 células, com as mesmas folhas, e uma árvore de folhas laranja do arvoredo, atrás da boca leste do túnel, deixou de nascer. Mudam só blocos de tronco e de folha; as copas passam da beira do gramado, e o hash `terreno` é regravado de propósito',
  },
  {
    o_que: 'o `resto` do tema, se a parte 3 der um campo novo ao tema',
    motivo:
      'nenhum campo novo é esperado (a vassoura é um campo da aparência, e não do tema); se vier, o `resto` é regravado de propósito, dizendo o campo',
  },
  {
    o_que: 'a alma (as missões n9 e n10, as moedinhas e as contas), a vassoura na aparência e a `VERSAO_REDE` 23',
    motivo:
      'T32 e T36: as missões novas, o campo `vassoura` (nunca guardado), o comando `baile` de sentar e o protocolo da parte 3 inteira, numa publicação só [D2] (não entram em nenhum hash do tema)',
  },
];

const SEMENTES = [1337, 42, 7] as const;
/** Raio (em chunks) da área em volta do nascer. */
const RAIO = 3;
/**
 * As células do atlas de hoje: as 128 de antes e os 14 tiles da festa (128 a 141). A parte 2 não
 * trouxe tile, e a parte 3 não traz bloco novo (o trilho, a estação e os brinquedos são peças).
 */
const CELULAS_PARTE_1 = 142;
const TILES_027_PARTE_1 = 14;
/** O lote que a parte 3 mexe (antes, na parte 1, eram também `vovo`, `loja` e `castelo`). */
const LOTES = ['gramado'] as const;
/**
 * Os campos do plano que a parte 3 vai criar e que a leitura deixa de fora pelo nome (sem existir
 * hoje no tipo `PlanoBaile`: se não houver, nada sai).
 */
const CAMPOS_DA_PARTE_3 = ['passeios'] as const;

interface Hashes {
  terreno: [string, string, string];
  plano: [string, string, string];
  povoado: string;
  atlas: string;
  mapaEmissivo: string;
  emissivos: string;
  ceu: string;
  quadrosCeu: string;
  criaturas: string;
  movimento: string;
  vozes: string;
  mundo: string;
  textos: string;
  exclusivos: string;
  resto: string;
}

/**
 * Histórico: o hash gravado no fim da parte 1 (22 nov 2026, commit da T23), que valeu até a T32a.
 * Era lido fora dos quatro lotes (`vovo`, `loja`, `castelo` e `gramado`), sem o `dentro`, com as
 * 264 chaves de `paridade-festa-chaves.json` e sem os exclusivos. Não é mais conferido: o da
 * parte 2 (`ESPERADO`) lê tudo o que ele lia e mais.
 */
export const ESPERADO_PARTE_1: Omit<Hashes, 'exclusivos'> = {
  terreno: ['98983f687e233d45', '364f50455e26feb5', '682b256e126cfc06'],
  // (o plano regravado na 5ª rodada do portão da parte 2, 29 nov: a teia de barbante das casinhas
  // aberta para dentro da parede, e não pendurada no ar fora da quina (91cff357); conferido que,
  // com só essa linha voltada, o hash antigo volta igual)
  plano: ['34e5955968b2cc3c', '2d40c2003d4c6ad7', '833d5c255c3fe65f'],
  // (regravado no portão da T24: a roupa da vizinha Celeste, de gatinha, de grafite para cinza
  // claro; nada mais do povoado mudou. Regravado de novo na rodada do revisor visual: o rosto
  // fixo, sem cílios, sardas nem barba, da Celeste, da Dalva, da Lulu e do Nestor, e a fantasia
  // do Nestor sem a faixa nos olhos, de orelhas pontudas e capinha de asa. E na 2ª rodada do
  // portão da parte 2: o Conde Dudu de cabelo roxo de topete e rosto fixo, e o Bento de rosto fixo;
  // na 3ª, a Vovó de rosto fixo, de sorriso; e na 4ª, o Bento no verde vivo do monstrinho
  // redesenhado, decisão do dono)
  povoado: 'e81ce7cea0cd6eb0',
  atlas: '6ed5a6453b4cacde',
  mapaEmissivo: '06cd38bd102431a9',
  emissivos: '98a32cdc9f6a5e29',
  ceu: '79fc1f280d7d24ab',
  quadrosCeu: 'cbf44b22558945de',
  // (regravado na rodada do revisor visual da T24: o sapinho de olhos de frente, com o brilho,
  // e a boca em curva de sorriso; e na 3ª rodada do portão da parte 2, a abóbora saltitante mais
  // clara, com um tico de luz própria)
  criaturas: '40e3c16383efb8eb',
  movimento: 'dacd063760735de4',
  vozes: 'c3f0935da623a647',
  mundo: '7aee8a78a6d0dbfb',
  textos: '6e1454340067bc28',
  // (regravado no portão da T24, pela mesma roupa da Celeste, que o tema inteiro também leva; e
  // de novo na rodada do revisor visual, pelas mesmas mudanças do povoado e do sapinho; e na 2ª
  // rodada do portão da parte 2, pelo Dudu e pelo Bento; na 3ª, pela Vovó e pela abóbora saltitante;
  // na 4ª, pelo monstrinho redesenhado)
  resto: 'a7cc134c78dca6d4',
};

/**
 * O hash da parte 2 (T32a, 7 dez 2026, gravado da `main` f3028d58). Contra o da parte 1, só mudam
 * o terreno e o plano (a Vovó, a Loja e o Castelinho passaram a ser lidos, com o `dentro`), os
 * textos (as 17 chaves novas desde a parte 1, dos móveis da 039 e dos instrumentos, passaram a ser
 * lidas) e os exclusivos (antes fora do hash); os outros 11 saem iguais.
 */
const ESPERADO: Hashes = {
  // (regravado de propósito na parte 3: as copas em volta do laço do trem, `MUDA_NA_PARTE_3`; era
  // ac3e06c9edf6870c, 62c31e70a0fb011b e 95b7d082bb99b35a)
  terreno: ['1a0100f62e9ecdb8', 'c35cdca349769211', 'd9dd7cae76fa2585'],
  plano: ['543dcfb8cfe88fb6', 'e0985baf55aca391', '195dd6b38b62343d'],
  povoado: 'e81ce7cea0cd6eb0',
  atlas: '6ed5a6453b4cacde',
  mapaEmissivo: '06cd38bd102431a9',
  emissivos: '98a32cdc9f6a5e29',
  ceu: '79fc1f280d7d24ab',
  quadrosCeu: 'cbf44b22558945de',
  // (regravado de propósito na parte 3: o morceguinho bicho com a orelha e a asa do de montar, e
  // as perninhas escuras da abóbora, `MUDA_NA_PARTE_3`; era 40e3c16383efb8eb, e c6d483b1f06e2204
  // só com o morceguinho)
  criaturas: 'cb5dd2faa6791494',
  // (regravado de propósito na parte 3: o `voa` do morceguinho bicho, `MUDA_NA_PARTE_3`; era
  // dacd063760735de4)
  movimento: '81880267701713ec',
  vozes: 'c3f0935da623a647',
  mundo: '7aee8a78a6d0dbfb',
  textos: '6d8113e6a588dd2b',
  exclusivos: '8925f85086a0780c',
  // (o `resto` lê o tema inteiro, com as criaturas dentro: regravado junto, pelos mesmos motivos;
  // era a7cc134c78dca6d4, e 2d2e829ae723270e só com o morceguinho)
  resto: 'fa13e12e478781f2',
};

async function sha(partes: (Uint8Array | Uint8ClampedArray | string)[]): Promise<string> {
  const pedacos = partes.map((p) =>
    typeof p === 'string'
      ? new TextEncoder().encode(p)
      : new Uint8Array(p.buffer, p.byteOffset, p.byteLength),
  );
  const total = new Uint8Array(pedacos.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of pedacos) {
    total.set(p, o);
    o += p.length;
  }
  const d = await crypto.subtle.digest('SHA-256', total);
  return [...new Uint8Array(d)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 16);
}

/** JSON com as chaves em ordem (a ordem de escrita no código não conta; a dos arrays conta). */
function jsonEstavel(v: unknown): string {
  return JSON.stringify(v, (_k, x) => {
    if (x instanceof Map) return [...x.entries()];
    if (ArrayBuffer.isView(x)) return Array.from(x as Uint8Array);
    if (x && typeof x === 'object' && !Array.isArray(x)) {
      const o: Record<string, unknown> = {};
      for (const k of Object.keys(x).sort()) o[k] = (x as Record<string, unknown>)[k];
      return o;
    }
    return x;
  });
}

const dentro = (r: RetanguloVila, x: number, z: number) =>
  x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
const nosLotes = (lotes: RetanguloVila[], x: number, z: number) =>
  lotes.some((r) => dentro(r, Math.floor(x), Math.floor(z)));

const FORA = Symbol('no lote');

/**
 * Os pontos e as peças sem o que cai nos lotes: um ponto é `[x, y, z]`, `[x, z]` ou um objeto com
 * `x` e `z`; o que cai num lote sai da lista (ou do objeto), o resto fica como está.
 */
function semOsLotes(v: unknown, lotes: RetanguloVila[]): unknown {
  if (Array.isArray(v)) {
    if (v.length >= 2 && v.length <= 3 && v.every((n) => typeof n === 'number')) {
      const [x, z] = v.length === 3 ? [v[0], v[2]] : [v[0], v[1]];
      return nosLotes(lotes, x, z) ? FORA : v;
    }
    return v.map((e) => semOsLotes(e, lotes)).filter((e) => e !== FORA);
  }
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    if (typeof o.x === 'number' && typeof o.z === 'number' && nosLotes(lotes, o.x, o.z)) return FORA;
    const r: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(o)) {
      const y = semOsLotes(x, lotes);
      if (y !== FORA) r[k] = y;
    }
    return r;
  }
  return v;
}

/**
 * Todos os pontos de um valor, numa lista de `[x, z]`: os pontos (`[x, y, z]`, `[x, z]`, objetos
 * com `x` e `z`) e as quinas dos retângulos (`x0, z0, x1, z1`).
 */
function pontosDe(v: unknown): [number, number][] {
  const out: [number, number][] = [];
  const andar = (w: unknown) => {
    if (Array.isArray(w)) {
      if (w.length >= 2 && w.length <= 3 && w.every((n) => typeof n === 'number'))
        out.push(w.length === 3 ? [w[0], w[2]] : [w[0], w[1]]);
      else w.forEach(andar);
      return;
    }
    if (!w || typeof w !== 'object') return;
    const o = w as Record<string, unknown>;
    if (typeof o.x === 'number' && typeof o.z === 'number') out.push([o.x, o.z]);
    if ([o.x0, o.z0, o.x1, o.z1].every((n) => typeof n === 'number'))
      out.push([o.x0 as number, o.z0 as number], [o.x1 as number, o.z1 as number]);
    // (o `fundo` de uma sala é um eixo, e não um ponto)
    for (const [k, x] of Object.entries(o)) if (k !== 'fundo') andar(x);
  };
  andar(v);
  return out;
}

/** O jogo do zero com a Noite das Fantasias ativa (como uma página nova). */
async function carregar() {
  vi.resetModules();
  const chunk = await import('../../src/world/chunk');
  await import('../../src/temas/todos');
  const { obterTema } = await import('../../src/temas');
  const { ativarTemaPuro } = await import('../../src/temas/ativarPuro');
  const { gerarAtlas } = await import('../../src/art/atlas');
  const { TILES_027, indiceDoTile } = await import('../../src/art/tiles');
  const { construirMapaEmissivo } = await import('../../src/render/emissivo');
  const { Bloco } = await import('../../src/world/blocks');
  const { estiloSeguro } = await import('../../src/world/estiloSeguro');
  const nomes = await import('../../src/temas/nomes');
  const { textosOriginais } = await import('../../src/temas/originais');
  const { MORADORES_BAILE, PROFISSOES_DA_RUA, POVOADO_BAILE } = await import('../../src/nucleo/baile');
  const { N_BAILE } = await import('../../src/jogo/baile');
  const t = obterTema('noite-das-fantasias');
  expect(t.id).toBe('noite-das-fantasias');
  ativarTemaPuro(t);
  chunk.definirPovoados(true);
  return {
    chunk,
    t,
    gerarAtlas,
    TILES_027,
    indiceDoTile,
    construirMapaEmissivo,
    Bloco,
    estiloSeguro,
    nomes,
    textosOriginais,
    MORADORES_BAILE,
    PROFISSOES_DA_RUA,
    POVOADO_BAILE,
    N_BAILE,
  };
}
type Jogo = Awaited<ReturnType<typeof carregar>>;

function emOrdem(chaves: Set<string>): [number, number][] {
  return [...chaves]
    .map((k) => k.split(',').map(Number) as [number, number])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

/** O terreno e o plano de uma semente, sem o gramado. */
async function hashSemente(j: Jogo, semente: number): Promise<[string, string]> {
  const { chunk } = j;
  const plano = chunk.baileDoMundo(semente);
  expect(plano, 'sem a vila da festa').not.toBeNull();
  const p = plano!;
  const lotes = LOTES.map((k) => p.zonas[k]);
  // o nascer fica fora dos lotes, e cada lote tem chão de verdade
  expect(nosLotes(lotes, p.nascimento.x, p.nascimento.z)).toBe(false);
  for (const r of lotes) expect(r.x1 - r.x0).toBeGreaterThan(5);

  const n = chunk.encontrarNascimento(semente);
  const terreno: (Uint8Array | string)[] = [
    jsonEstavel({ n, olhar: chunk.olharDoNascimento(semente) ?? null }),
  ];
  const chaves = new Set<string>();
  const ncx = Math.floor(n.x / 16);
  const ncz = Math.floor(n.z / 16);
  for (let cx = ncx - RAIO; cx <= ncx + RAIO; cx++)
    for (let cz = ncz - RAIO; cz <= ncz + RAIO; cz++) chaves.add(`${cx},${cz}`);
  for (let cx = Math.floor(p.plana.x0 / 16); cx <= Math.floor(p.plana.x1 / 16); cx++)
    for (let cz = Math.floor(p.plana.z0 / 16); cz <= Math.floor(p.plana.z1 / 16); cz++)
      chaves.add(`${cx},${cz}`);
  let apagadas = 0;
  for (const [cx, cz] of emOrdem(chaves)) {
    const blocos = new Uint8Array(chunk.gerarChunk(cx, cz, semente));
    // as colunas dos lotes apagadas (todas as alturas)
    const noLote: boolean[] = [];
    for (let z = 0; z < 16; z++)
      for (let x = 0; x < 16; x++) {
        const l = nosLotes(lotes, cx * 16 + x, cz * 16 + z);
        noLote[z * 16 + x] = l;
        if (!l) continue;
        apagadas++;
        for (let y = 0; y < chunk.ALTURA; y++) blocos[chunk.indice(x, y, z)] = 255;
      }
    terreno.push(`${cx},${cz};`, blocos);
    const metas = [...chunk.metasGeradasDoChunk(cx, cz, semente)]
      .filter(([i]) => !noLote[(Math.floor(i / 16) % 16) * 16 + (i % 16)])
      .sort((a, b) => a[0] - b[0]);
    if (metas.length) terreno.push(JSON.stringify(metas));
  }
  // o gramado cai dentro da área medida
  expect(apagadas).toBe(
    lotes.reduce((s, r) => s + (r.x1 - r.x0 + 1) * (r.z1 - r.z0 + 1), 0),
  );

  // o lado de dentro das casas (`dentro`, da parte 2) entra inteiro: nada dele cai no gramado (os
  // pontos, as quinas das salas e o caminho da torre). Por isso não passa pelo `semOsLotes`, que
  // leria como ponto qualquer lista de 2 ou 3 números.
  const { pontos, pecas, dentro } = p;
  expect(pontosDe(dentro).length).toBeGreaterThan(20);
  expect(semOsLotes(pontosDe(dentro), lotes)).toEqual(pontosDe(dentro));
  // os campos da parte 3 (`passeios`) saem pelo nome, sem precisar existir no tipo
  const fora = new Set<string>(['pontos', 'pecas', ...CAMPOS_DA_PARTE_3]);
  const resto = Object.fromEntries(Object.entries(p).filter(([k]) => !fora.has(k)));
  expect(Object.keys(resto)).toContain('dentro');
  const pecasFora = semOsLotes(pecas, lotes) as unknown[];
  expect(pecasFora.length).toBeLessThan(pecas.length);
  expect(pecasFora.length).toBeGreaterThan(pecas.length / 2);
  const planoFora = sha([
    jsonEstavel({ ...resto, pontos: semOsLotes(pontos, lotes), pecas: pecasFora }),
  ]);
  return [await sha(terreno), await planoFora];
}

/** Os textos do tema por cima dos de base, como `aplicarTextos` aplica (e o jogo lê). */
function textosAplicados(t: TextosTema, o: TextosTema): Record<string, string> {
  const r: Record<string, string> = {};
  for (const sec of [
    'blocos',
    'itens',
    'criaturas',
    'biomas',
    'estacoes',
    'climas',
    'missoes',
    'capitulos',
    'legendas',
  ] as const) {
    const base = o[sec] as Record<string, unknown>;
    const doTema = t[sec] as Record<string, unknown>;
    for (const k of new Set([...Object.keys(base), ...Object.keys(doTema)]))
      r[`${sec}.${k}`] = jsonEstavel(doTema[k] ?? base[k]);
  }
  for (const k of ['diario', 'boasVindas', 'morte'] as const) r[k] = t[k] ?? o[k];
  return r;
}

/**
 * As chaves dos textos aplicados no fim da parte 2, guardadas em
 * `paridade-festa-chaves-parte-2.json` (`GRAVAR_FESTA_027=1 npx vitest run
 * tests/temas/paridade-festa.test.ts`, só ao fechar uma parte). O hash dos textos lê só estas: as
 * chaves que a parte 3 trouxer ficam de fora, e as de hoje não podem mudar nem sumir. (As 264 do
 * fim da parte 1 ficam em `paridade-festa-chaves.json`, como histórico do `ESPERADO_PARTE_1`.)
 */
const ARQ_CHAVES = 'tests/temas/paridade-festa-chaves-parte-2.json';
const GRAVAR = !!process.env.GRAVAR_FESTA_027;
/**
 * As 264 do fim da parte 1 e as 17 que vieram depois: os 14 móveis da 039 (blocos 128 a 141) e os
 * três instrumentos da parte 2. (As missões do mundo não moram nos textos do tema.)
 */
const CHAVES_TEXTOS_PARTE_2 = 281;

async function calcular(): Promise<{ h: Hashes; chavesTextos: string[] }> {
  const j = await carregar();
  const { t } = j;
  // a nuvem gera o terreno com o estilo passado a limpo: tem que ser o mesmo do tema
  expect(jsonEstavel(j.estiloSeguro(t.mundo))).toBe(jsonEstavel(t.mundo));
  const terreno: string[] = [];
  const plano: string[] = [];
  for (const s of SEMENTES) {
    const [a, b] = await hashSemente(j, s);
    terreno.push(a);
    plano.push(b);
  }

  // o atlas: as 142 células de hoje, uma a uma (16 colunas)
  const atlas = j.gerarAtlas(j.chunk.SEMENTE_PADRAO);
  expect(atlas.altura).toBe(16 * CELULA);
  const colunas = atlas.largura / CELULA;
  expect(j.TILES_027.length).toBeGreaterThanOrEqual(TILES_027_PARTE_1);
  expect(j.indiceDoTile(j.TILES_027[TILES_027_PARTE_1 - 1])).toBe(CELULAS_PARTE_1 - 1);
  const mapa = j.construirMapaEmissivo(atlas, [j.Bloco.CRISTAL_LUZ, j.Bloco.COGUMELO_BRILHANTE]);
  const celulas = (px: Uint8Array | Uint8ClampedArray) => {
    const partes: Uint8Array[] = [];
    for (let c = 0; c < CELULAS_PARTE_1; c++) {
      const ox = (c % colunas) * CELULA;
      const oy = Math.floor(c / colunas) * CELULA;
      for (let y = 0; y < CELULA; y++) {
        const i = ((oy + y) * atlas.largura + ox) * 4;
        partes.push(new Uint8Array(px.buffer, px.byteOffset + i, CELULA * 4));
      }
    }
    return partes;
  };
  // (um tile depois dos 14 de hoje fica de fora: a parte 2 não trouxe nenhum, a 3 não traz)
  const novos = new Set(j.TILES_027.slice(TILES_027_PARTE_1));
  const emissivos = atlas.tiles
    .filter((x) => x.emissivo && !novos.has(x.nome))
    .map((x) => x.nome)
    .join(',');

  // o povoado: os dados do tema e o nome e o gênero de cada morador de posto e de cada vizinho
  const moradores: [number, string][] = [
    ...j.MORADORES_BAILE.map((m) => [m.n, m.profissao] as [number, string]),
    ...j.PROFISSOES_DA_RUA.map((prof, i) => [j.N_BAILE.rua + i, prof] as [number, string]),
  ];
  const quem = moradores.map(([n, prof]) => [
    n,
    prof,
    j.nomes.nomeDoMorador(j.POVOADO_BAILE, n, prof as never),
    j.nomes.generoDoMorador(j.POVOADO_BAILE, n, prof as never),
  ]);
  expect(quem.length).toBe(12);
  for (const [n, , nome] of quem) expect(Number.isInteger(n) && String(nome).length > 1, `${n}`).toBe(true);
  expect(quem.map((q) => q[2])).toContain('Vovó Zuleica');

  // os textos: só as chaves do fim da parte 2 (todas têm que continuar existindo)
  const todos = textosAplicados(t.textos, j.textosOriginais());
  if (GRAVAR) writeFileSync(ARQ_CHAVES, `${JSON.stringify(Object.keys(todos).sort(), null, 1)}\n`);
  const chavesTextos = JSON.parse(readFileSync(ARQ_CHAVES, 'utf8')) as string[];
  expect(chavesTextos.filter((k) => !(k in todos)), 'chaves da parte 2 que sumiram').toEqual([]);
  const textos: Record<string, string> = {};
  for (const k of chavesTextos) textos[k] = todos[k];

  return {
    chavesTextos,
    h: {
      terreno: terreno as [string, string, string],
      plano: plano as [string, string, string],
      povoado: await sha([jsonEstavel({ povoado: t.povoado ?? null, quem })]),
      atlas: await sha(celulas(atlas.pixels)),
      mapaEmissivo: await sha(celulas(mapa)),
      emissivos: await sha([emissivos]),
      ceu: await sha([jsonEstavel(t.ceu)]),
      quadrosCeu: await sha([jsonEstavel(t.quadrosCeu)]),
      criaturas: await sha([jsonEstavel(t.criaturas)]),
      movimento: await sha([jsonEstavel(t.movimento)]),
      vozes: await sha([jsonEstavel(t.vozes)]),
      mundo: await sha([jsonEstavel(t.mundo)]),
      textos: await sha([jsonEstavel(textos)]),
      exclusivos: await sha([jsonEstavel(t.exclusivos ?? null)]),
      resto: await sha([jsonEstavel({ ...t, textos: undefined, exclusivos: undefined })]),
    },
  };
}

describe('spec 027: a Noite das Fantasias das partes 1 e 2, fora do gramado da parte 3', () => {
  it('terreno e plano em 3 sementes, povoado, atlas e dados do tema', async () => {
    const { h, chavesTextos } = await calcular();
    expect(chavesTextos.length).toBe(CHAVES_TEXTOS_PARTE_2);
    expect(h).toEqual(ESPERADO);
  }, 180_000);

  it('a lista do que muda de propósito na parte 3 tem o gramado, os passeios e os arcos', () => {
    for (const item of ['gramado', '`passeios`', 'arcos'])
      expect(MUDA_NA_PARTE_3.some((m) => m.o_que.includes(item)), item).toBe(true);
    for (const campo of CAMPOS_DA_PARTE_3)
      expect(MUDA_NA_PARTE_3.some((m) => m.o_que.includes(`\`${campo}\``)), campo).toBe(true);
  });

  it('o histórico da parte 2 tem os quatro lotes', () => {
    for (const lote of ['Casa da Vovó', 'Loja', 'Castelinho', 'gramado'])
      expect(MUDA_NA_PARTE_2.some((m) => m.o_que.includes(lote)), lote).toBe(true);
  });
});
