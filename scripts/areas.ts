/**
 * O mapa das áreas da conferência (e2e/areas.json) e a escolha do que rodar pelo que mudou
 * no ramo. Lógica pura sobre o disco, sem rodar nada: quem roda é o scripts/conferir.ts;
 * quem confere o mapa é o tests/e2e-areas.test.ts.
 *
 * Sem dependências além do Node (o conferir.ts roda com `node`, que tira os tipos sozinho).
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

export interface Area {
  nome: string;
  gatilhos: string[];
  suites: string[];
  /** Spec 042: suítes de outras áreas que esta área roda junto, sem puxar a área delas. */
  tambem?: string[];
}

export interface ItemDeTeste {
  suite: string;
  /** Pedaço do título (literal); sem ele, a suíte inteira. */
  titulo?: string;
  porque?: string;
  motivo?: string;
  nota?: string;
  /** Só no aparelho: o que o dono confere jogando, em linguagem simples. */
  conferirNoJogo?: string;
}

export interface Mapa {
  areas: Record<string, Area>;
  comuns: string[];
  tudo: string[];
  paridade: { suite: string; gatilhos: string[]; fechoDoNucleo: boolean };
  fumaca: ItemDeTeste[];
  quarentena: ItemDeTeste[];
  /**
   * Os testes que só valem com placa de vídeo (dono, 4 e 5 dez 2026): sem placa (a nuvem, que
   * desenha por software a ~1 quadro por segundo) ficam fora da conferência inteira, e o dono
   * confere jogando. Na placa, rodam como os outros.
   */
  soNoAparelho: ItemDeTeste[];
  /**
   * Spec 042: as suítes que rodam com o jogo como a criança vê (leem pixels, medem desempenho ou
   * conferem a resolução), fora do modo de teste sem placa (projeto `jogo` do playwright.config.ts).
   */
  modoNormal: { suite: string; porque: string }[];
  /**
   * Spec 042: as suítes de duas janelas que desenham mais espaçado no modo de teste
   * (`desenhoDuasPaginas(ms)` de e2e/modo-teste.ts), com o mesmo ms declarado na suíte.
   */
  duasPaginas: { suite: string; desenhoMs: number; porque: string }[];
}

/**
 * Spec 042: a suíte tem de ficar no modo normal? Só quando o modo de teste muda o que ela confere:
 * mede o desempenho, a medida ou a nitidez (pelo nome) ou lê os pixels da tela (pelo conteúdo).
 * Fotos, vídeos e leiaute rodam no modo de teste, que não muda as caixas nem o que a foto prova.
 */
export function pedeModoNormal(suite: string, texto: string): boolean {
  if (/^desempenho-|medida|nitidez/.test(suite)) return true;
  return /getImageData|readPixels/.test(texto);
}

/** Há placa de vídeo (a ponte do WSL, /dev/dxg)? Sem ela, os testes de `soNoAparelho` saem. */
export const temPlaca = (): boolean => existsSync('/dev/dxg');

/**
 * Os itens de `itens` que um item de `fora` tira inteiros (a mesma suíte, e o título de fora
 * contido no de dentro, ou fora sem título). Para contar o que a fumaça roda sem a placa.
 */
export function cobertos(itens: ItemDeTeste[], fora: ItemDeTeste[]): ItemDeTeste[] {
  return itens.filter((i) => fora.some((f) => f.suite === i.suite && (!f.titulo || (i.titulo ?? '').includes(f.titulo))));
}

export function lerMapa(raiz: string): Mapa {
  return JSON.parse(readFileSync(join(raiz, 'e2e/areas.json'), 'utf8')) as Mapa;
}

/** O gatilho pega o arquivo: pasta (termina em /) pelo começo, arquivo pelo nome inteiro. */
export function casa(gatilho: string, arquivo: string): boolean {
  return gatilho.endsWith('/') ? arquivo.startsWith(gatilho) : arquivo === gatilho;
}

/** Todos os arquivos de uma pasta (caminhos relativos à raiz, com /). */
export function arquivosDe(raiz: string, pasta: string): string[] {
  const fora: string[] = [];
  const andar = (p: string) => {
    for (const nome of readdirSync(join(raiz, p))) {
      const r = `${p}/${nome}`;
      if (statSync(join(raiz, r)).isDirectory()) andar(r);
      else fora.push(r);
    }
  };
  if (existsSync(join(raiz, pasta))) andar(pasta);
  return fora.sort();
}

const IMPORT = /(?:import|export)\s[^'"`;]*?from\s+['"](\.{1,2}\/[^'"]+)['"]|import\(\s*['"](\.{1,2}\/[^'"]+)['"]|import\s+['"](\.{1,2}\/[^'"]+)['"]|new URL\(\s*['"](\.{1,2}\/[^'"]+)['"]/g;

/** Os arquivos que `arquivo` importa (só os relativos, já resolvidos para o .ts). */
export function importsDe(raiz: string, arquivo: string): string[] {
  const texto = readFileSync(join(raiz, arquivo), 'utf8');
  const fora: string[] = [];
  for (const m of texto.matchAll(IMPORT)) {
    const alvo = resolve(raiz, dirname(arquivo), m[1] ?? m[2] ?? m[3] ?? m[4]);
    for (const c of [alvo, `${alvo}.ts`, alvo.replace(/\.(m?js)$/, '.ts'), join(alvo, 'index.ts')])
      if (existsSync(c) && statSync(c).isFile()) {
        fora.push(relative(raiz, c).split('\\').join('/'));
        break;
      }
  }
  return fora;
}

/** O fecho dos imports: os arquivos de `inicio` e tudo o que eles importam, direto ou não. */
export function fechoDeImports(raiz: string, inicio: string[]): Set<string> {
  const vistos = new Set<string>();
  const fila = [...inicio];
  while (fila.length) {
    const f = fila.pop()!;
    if (vistos.has(f)) continue;
    vistos.add(f);
    fila.push(...importsDe(raiz, f));
  }
  return vistos;
}

/** O que o núcleo roda: src/nucleo/ e servidor/src/, com tudo o que importam. */
export function fechoDoNucleo(raiz: string): Set<string> {
  const ts = (p: string) => arquivosDe(raiz, p).filter((f) => f.endsWith('.ts'));
  return fechoDeImports(raiz, [...ts('src/nucleo'), ...ts('servidor/src')]);
}

export const ehSuite = (f: string) => /^e2e\/[^/]+\.spec\.ts$/.test(f);
const nomeDaSuite = (f: string) => f.slice('e2e/'.length);

/** A área de cada suíte (a paridade fica fora). */
export function areaDaSuite(mapa: Mapa): Map<string, string> {
  const fora = new Map<string, string>();
  for (const [id, a] of Object.entries(mapa.areas)) for (const s of a.suites) fora.set(s, id);
  return fora;
}

export interface Plano {
  tudo: boolean;
  /** Por que o regime antigo (o arquivo que pediu), se for o caso. */
  porqueTudo: string | null;
  areas: string[];
  /** Para cada área escolhida, os arquivos que a dispararam. */
  porque: Record<string, string[]>;
  /** Suítes de fora das áreas escolhidas que rodam porque o teste delas mudou. */
  suitesAvulsas: string[];
  porqueAvulsas: Record<string, string[]>;
  paridade: boolean;
  porqueParidade: string[];
  /** Arquivos mudados que não disparam nada além da fumaça. */
  soFumaca: string[];
  /** Spec 042: as fotos regravadas (capturas-*), que não contam como mudança. */
  ignorados: string[];
}

/** Spec 042: as fotos de prova regravadas por um teste não são mudança do ramo. */
export const ehFotoRegravada = (f: string) => /^capturas-[^/]*\//.test(f);

/**
 * O que rodar para estes arquivos mudados. `forcadas` entram sempre (--areas); `tudo` liga o
 * regime antigo (--tudo).
 */
export function planejar(
  raiz: string,
  mapa: Mapa,
  mudados: string[],
  op: { forcadas?: string[]; tudo?: boolean } = {},
): Plano {
  const porque: Record<string, string[]> = {};
  const marcar = (area: string, por: string) => {
    const l = (porque[area] ??= []);
    if (!l.includes(por)) l.push(por);
  };
  const daSuite = areaDaSuite(mapa);
  const fecho = mapa.paridade.fechoDoNucleo ? fechoDoNucleo(raiz) : new Set<string>();
  const porqueParidade: string[] = [];
  const soFumaca: string[] = [];
  let porqueTudo: string | null = op.tudo ? '--tudo' : null;

  // as suítes que importam cada ajudante do e2e (direto ou não)
  const suites = arquivosDe(raiz, 'e2e').filter(ehSuite);
  const fechoDaSuite = new Map(suites.map((s) => [s, fechoDeImports(raiz, [s])]));

  // o teste mudado roda ele mesmo (a suíte, ou as suítes que usam o ajudante mudado), sem
  // puxar a área inteira: quem escolhe as áreas é o código do jogo
  const avulsas = new Map<string, string[]>();
  const avulsa = (suite: string, por: string) => {
    const l = avulsas.get(suite) ?? [];
    if (!l.includes(por)) l.push(por);
    avulsas.set(suite, l);
  };
  const ignorados: string[] = [];
  for (const f of mudados) {
    if (ehFotoRegravada(f)) {
      ignorados.push(f);
      continue;
    }
    let algum = false;
    if (!porqueTudo && mapa.tudo.some((g) => casa(g, f))) porqueTudo = f;
    if (mapa.paridade.gatilhos.some((g) => casa(g, f)) || fecho.has(f)) porqueParidade.push(f);
    if (ehSuite(f) && existsSync(join(raiz, f))) {
      const nome = nomeDaSuite(f);
      if (nome === mapa.paridade.suite) porqueParidade.push(f);
      else {
        avulsa(nome, f);
        algum = true;
      }
    } else if (f.startsWith('e2e/') && f.endsWith('.ts')) {
      for (const [s, fs] of fechoDaSuite)
        if (s !== f && fs.has(f) && nomeDaSuite(s) !== mapa.paridade.suite) {
          avulsa(nomeDaSuite(s), f);
          algum = true;
        }
    }
    for (const [id, a] of Object.entries(mapa.areas))
      if (a.gatilhos.some((g) => casa(g, f))) {
        marcar(id, f);
        algum = true;
      }
    if (!algum) soFumaca.push(f);
  }
  for (const a of op.forcadas ?? []) {
    if (!mapa.areas[a]) throw new Error(`área desconhecida: ${a} (as áreas: ${Object.keys(mapa.areas).join(', ')})`);
    marcar(a, '--areas');
  }
  const tudo = !!porqueTudo;
  const areas = tudo ? Object.keys(mapa.areas) : Object.keys(mapa.areas).filter((a) => porque[a]);
  // as suítes de fora que a área escolhida roda junto (o som: as que leem sonsTocados)
  for (const a of areas) for (const s of mapa.areas[a].tambem ?? []) avulsa(s, `área ${a}`);
  return {
    tudo,
    porqueTudo,
    areas,
    porque,
    // as que a área escolhida já roda não entram de novo
    suitesAvulsas: [...avulsas.keys()].filter((s) => !areas.includes(daSuite.get(s) ?? '')).sort(),
    porqueAvulsas: Object.fromEntries(avulsas),
    paridade: tudo || porqueParidade.length > 0,
    porqueParidade: [...new Set(porqueParidade)],
    soFumaca: [...new Set(soFumaca)],
    ignorados,
  };
}

/**
 * Os itens da quarentena que este plano roda (à parte) e tira das outras rodadas: os das áreas
 * escolhidas e, spec 042, os das suítes avulsas (o teste mudado e o "também" das áreas), que
 * senão rodariam junto e segurariam a entrega.
 */
export function quarentenaDoPlano(mapa: Mapa, plano: Plano): ItemDeTeste[] {
  const daSuite = areaDaSuite(mapa);
  return mapa.quarentena.filter(
    (q) => plano.tudo || plano.areas.includes(daSuite.get(q.suite) ?? '') || plano.suitesAvulsas.includes(q.suite),
  );
}

/** Escapa o texto para uma expressão regular (o grep do Playwright). */
export const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * A expressão do grep do Playwright para estes itens. O Playwright confere o grep contra
 * "arquivo título-do-describe título-do-teste", separados por espaço.
 */
export function grepDosItens(itens: ItemDeTeste[]): string {
  return itens
    .map((i) => `(^|[ /])${escapar(i.suite)}${i.titulo ? ` .*${escapar(i.titulo)}` : ''}`)
    .join('|');
}

/** O título do teste como grep (literal; a aspa simples vira "qualquer letra", por causa do sh). */
export const grepDoTitulo = (t: string) => escapar(t).replace(/'/g, '.');

/** Tira as cores do terminal de um texto do Playwright. */
export const semCor = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, '');

/** Onde um teste caiu: a primeira linha do erro e o ponto (ver `pontoDaPilha`). */
export interface Caida {
  erro?: string;
  ponto?: string;
}

/**
 * Spec 042: onde o teste caiu, pela pilha do erro: as linhas dos arquivos de e2e/ (de dentro
 * para fora), cada uma pelo arquivo e pelo texto da linha (no ramo ou na base, por `linhaDe`).
 * Pelo texto, e não pelo número, para o ramo e a base baterem mesmo com linhas a mais no meio.
 */
export function pontoDaPilha(pilha: string, linhaDe: (arquivo: string, linha: number) => string): string {
  const pontos: string[] = [];
  for (const m of semCor(pilha).matchAll(/[(\s](?:\/work\/)?(e2e\/[^():\s]+):(\d+):\d+\)?$/gm))
    pontos.push(`${m[1]}: ${linhaDe(m[1], Number(m[2])).trim()}`);
  return pontos.join(' < ');
}

/** Um erro do relatório JSON do Playwright. */
export interface Erro {
  message?: string;
  stack?: string;
}

/**
 * Spec 042: onde caiu um resultado do Playwright, pelos erros dele. O primeiro erro com pilha
 * nos e2e manda (o "Test timeout" vem sem pilha, e o erro de verdade vem logo depois).
 */
export function caidaDoResultado(erros: Erro[], linhaDe: (arquivo: string, linha: number) => string): Caida {
  const primeiraLinha = (e?: Erro) => semCor(e?.message ?? '').split('\n').find((l) => l.trim())?.trim();
  for (const e of erros) {
    // (na lista `errors` do relatório, a pilha vem dentro da mensagem)
    const ponto = pontoDaPilha(e.stack ?? e.message ?? '', linhaDe);
    if (ponto) return { erro: primeiraLinha(e), ponto };
  }
  return { erro: primeiraLinha(erros[0]) };
}

/**
 * Spec 042: a base caiu no mesmo ponto que o ramo? Com a pilha dos dois, pelo ponto; sem ela,
 * pela primeira linha do erro, sem os números (os tempos mudam de uma rodada para outra).
 * Cair noutro ponto (ex.: a main, sem o modo de teste, cai de lentidão antes de chegar à
 * asserção em que o ramo caiu) não prova que a queda do ramo é antiga.
 */
export function mesmoPonto(ramo: Caida | undefined, base: Caida): boolean {
  if (!ramo) return false;
  if (ramo.ponto && base.ponto) return ramo.ponto === base.ponto;
  const sem = (e?: string) => (e ?? '').replace(/\d+(?:[.,]\d+)?/g, '#');
  return !!ramo.erro && sem(ramo.erro) === sem(base.erro);
}
