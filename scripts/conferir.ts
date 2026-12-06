/**
 * A conferência de "nada voltou para trás" por área (dono, 22 nov 2026).
 *
 *   node scripts/conferir.ts                 # pelo que mudou no ramo (git diff origin/main...HEAD)
 *   node scripts/conferir.ts --areas som,personagem   # e mais estas áreas
 *   node scripts/conferir.ts --tudo          # o regime antigo: tudo, nas três telas
 *   node scripts/conferir.ts --seco          # só mostra o plano, não roda nada
 *
 * Outras opções: --base <ref> (padrão origin/main), --lote <n> (arquivos por rodada do e2e,
 * padrão 12), --workers 1 (um trabalhador por rodada, com a placa dividida; padrão 2),
 * --sem-quarentena, --sem-vitest, --so-fumaca, --sem-repeticao, --mudados a,b (no lugar do diff,
 * para simular uma mudança), --plano-de <ini>..<fim> (só para medir: as áreas pelo diff deste
 * intervalo, como o de outra spec, sem o --tudo que as mudanças do ramo ligariam; com
 * --areas-de <ref>, as áreas do mapa daquele ref, como a conferência de então), --sem-placa /
 * --com-placa (no lugar de olhar o /dev/dxg).
 *
 * Sem placa de vídeo (a nuvem), os testes de `soNoAparelho` do mapa ficam fora de tudo (fumaça,
 * áreas, quarentena e --tudo): o dono confere jogando (dono, 4 e 5 dez 2026).
 *
 * Roda, nesta ordem: o Vitest inteiro e o build (sempre); a fumaça (sempre); as áreas que o
 * ramo tocou (o mapa é o e2e/areas.json); a paridade, se mexeu no núcleo, na rede, no
 * servidor ou no que o núcleo importa; a repetição do que caiu (spec 042: as quedas de novo,
 * numa rodada só com 1 trabalhador, e as que caem de novo na base, num worktree à parte, também
 * numa rodada só; segura a entrega o que cai só no ramo e o que cai na base em outro ponto da
 * pilha); e, à parte, a quarentena, que não bloqueia. Antes de tudo, confere que o contêiner
 * enxerga o node_modules (um atalho relativo para fora do worktree some lá dentro). O e2e vai
 * na placa de vídeo pelo scripts/e2e-gpu.sh, no máximo 2 trabalhadores por rodada. No fim, o
 * tempo de cada parte e o resultado, para o registro de qualidade da spec.
 *
 * E2E_ENV vale como no e2e-gpu.sh (padrão "-u 1000:1000 -e HOME=/tmp").
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  caidaDoResultado,
  cobertos,
  grepDosItens,
  lerMapa,
  mesmoPonto,
  planejar,
  quarentenaDoPlano,
  temPlaca,
  type Caida,
  type Erro,
} from './areas.ts';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(RAIZ);

// ------------------------------------------------------------------------------- argumentos
const args = process.argv.slice(2);
const valor = (nome: string) => {
  const i = args.indexOf(nome);
  return i >= 0 ? args[i + 1] : undefined;
};
const tem = (nome: string) => args.includes(nome);
if (tem('--ajuda') || tem('-h')) {
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0]);
  process.exit(0);
}
const BASE = valor('--base') ?? 'origin/main';
const LOTE = Number(valor('--lote') ?? 12);
/** Trabalhadores por rodada do e2e (no máximo 2; 1 quando outro agente também usa a placa). */
const TRABALHADORES = String(Math.min(2, Math.max(1, Number(valor('--workers') ?? 2) || 2)));
const TUDO = tem('--tudo');
const SECO = tem('--seco');
/** Spec 042: o que cai fora da quarentena roda de novo sozinho e, se cair de novo, na base. */
const REPETIR = !tem('--sem-repeticao');
const forcadas = (valor('--areas') ?? '').split(',').filter(Boolean);

// ------------------------------------------------------------------------------- o que mudou
const git = (...a: string[]) => {
  const r = spawnSync('git', a, { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${a.join(' ')}: ${r.stderr}`);
  return r.stdout.split('\n').filter(Boolean);
};
// --mudados a,b: no lugar do diff, estes arquivos (para simular uma mudança e medir)
const simulados = valor('--mudados');
// --plano-de <ini>..<fim> (spec 042, só para medir): as áreas pelo diff deste intervalo (ex.: os
// commits de outra spec), no lugar do diff do ramo. O que o ramo mudou (o package.json, a
// configuração) não liga o --tudo; roda o código do ramo, e a repetição compara com a --base.
const planoDe = valor('--plano-de');
if (planoDe !== undefined && !/^[^.\s]+\.\.[^.\s]+$/.test(planoDe)) {
  console.error(`--plano-de quer <ini>..<fim> (ex.: 74938e30^..a0576e25), veio: ${planoDe}`);
  process.exit(2);
}
const mudados = simulados
  ? simulados.split(',').filter(Boolean)
  : planoDe
    ? git('diff', '--name-only', ...planoDe.split('..')).sort()
    : [
      ...new Set([
        ...git('diff', '--name-only', `${BASE}...HEAD`),
        // e o que ainda não foi para commit (mudado ou novo)
        ...git('diff', '--name-only', 'HEAD'),
        ...git('ls-files', '--others', '--exclude-standard'),
      ]),
    ].sort();

const mapa = lerMapa(RAIZ);
// --areas-de <ref> (spec 042, só para medir, com o --plano-de): as áreas (gatilhos e suítes) do
// mapa deste ref, como a conferência de então escolheria; a fumaça, a quarentena e o só no
// aparelho continuam os do ramo. As suítes que não existem mais saem.
const areasDe = valor('--areas-de');
if (areasDe) {
  const antigo = JSON.parse(spawnSync('git', ['show', `${areasDe}:e2e/areas.json`], { encoding: 'utf8' }).stdout || 'null');
  if (!antigo?.areas) {
    console.error(`--areas-de: sem e2e/areas.json em ${areasDe}`);
    process.exit(2);
  }
  for (const a of Object.values(antigo.areas as typeof mapa.areas))
    a.suites = a.suites.filter((s) => existsSync(join(RAIZ, 'e2e', s)));
  mapa.areas = antigo.areas;
}
const plano = planejar(RAIZ, mapa, mudados, { forcadas, tudo: TUDO });

// o que roda em cada parte
const quarentena = quarentenaDoPlano(mapa, plano);
const suitesDasAreas = [...plano.areas.flatMap((a) => mapa.areas[a].suites), ...plano.suitesAvulsas].sort();
const suitesTudo = Object.values(mapa.areas)
  .flatMap((a) => a.suites)
  .sort();
// sem placa de vídeo, os testes que só valem no aparelho saem de tudo
const PLACA = tem('--com-placa') || (!tem('--sem-placa') && temPlaca());
const soAparelho = PLACA ? [] : mapa.soNoAparelho;
const semAparelho = soAparelho.length ? grepDosItens(soAparelho) : undefined;
const fumacaFora = cobertos(mapa.fumaca, soAparelho);
const fumaca = mapa.fumaca.filter((f) => !fumacaFora.includes(f));
const juntar = (...gs: (string | undefined)[]) => gs.filter(Boolean).join('|') || undefined;

console.log(`\n== conferência (${plano.tudo ? 'regime antigo, tudo' : 'por área'}) ==`);
console.log(
  planoDe
    ? `plano de ${planoDe} (só para medir; a repetição compara com ${BASE}); ${mudados.length} arquivo(s) mudado(s)`
    : `base: ${BASE}; ${mudados.length} arquivo(s) mudado(s)`,
);
if (plano.tudo) console.log(`tudo por causa de: ${plano.porqueTudo}`);
for (const a of plano.areas)
  console.log(`  área ${a} (${mapa.areas[a].suites.length} suítes): ${(plano.porque[a] ?? ['--tudo']).slice(0, 4).join(', ')}${(plano.porque[a]?.length ?? 0) > 4 ? ', ...' : ''}`);
if (plano.suitesAvulsas.length)
  console.log(`  e mais ${plano.suitesAvulsas.length} suítes (o teste mudado, ou o "também" da área): ${plano.suitesAvulsas.slice(0, 6).join(', ')}${plano.suitesAvulsas.length > 6 ? ', ...' : ''}`);
console.log(`  suítes das áreas e avulsas: ${new Set(plano.tudo ? suitesTudo : suitesDasAreas).size}`);
console.log(`  paridade: ${plano.paridade ? `sim (${plano.porqueParidade.slice(0, 4).join(', ') || '--tudo'})` : 'não'}`);
if (plano.ignorados.length) console.log(`  fotos regravadas (não contam): ${plano.ignorados.length}`);
if (plano.soFumaca.length) console.log(`  só a fumaça: ${plano.soFumaca.slice(0, 8).join(', ')}${plano.soFumaca.length > 8 ? ', ...' : ''}`);
console.log(`  fumaça: ${fumaca.length} itens; quarentena: ${quarentena.length} itens`);
console.log(
  REPETIR
    ? `  repetição do que caiu: sim (numa rodada só, 1 trabalhador; o que cai de novo, na base ${BASE} num worktree à parte, comparando onde caiu)`
    : '  repetição do que caiu: não (--sem-repeticao)',
);
if (PLACA) console.log('  placa de vídeo: sim (os testes só do aparelho rodam como os outros)');
else {
  console.log(`  placa de vídeo: não; ${soAparelho.length} testes só do aparelho ficam fora (o dono confere jogando):`);
  for (const a of soAparelho) console.log(`    - ${a.suite}${a.titulo ? ` "${a.titulo}"` : ''}`);
  if (fumacaFora.length) console.log(`  a fumaça sem eles: ${fumaca.map((f) => f.suite + (f.titulo ? ` "${f.titulo}"` : '')).join('; ')}`);
}
if (SECO) process.exit(0);

// ------------------------------------------------------------------------------- rodar
const PASTA = join(tmpdir(), `terrario-conferir-${new Date().toISOString().replace(/[:.]/g, '-')}`);
/**
 * Spec 042: as fotos de prova (capturas-*) que já estavam mexidas antes da conferência; as que
 * os testes regravarem são desfeitas no fim (as mexidas, de volta ao commit; as novas, apagadas).
 */
const fotosMexidas = () =>
  new Map(
    git('status', '--porcelain', '--untracked-files=all', '--', ':(glob)capturas-*/**')
      .map((l) => [l.slice(3), l.slice(0, 2)] as const),
  );
const fotosAntes = fotosMexidas();
mkdirSync(PASTA, { recursive: true });
// o contêiner escreve como o dono da pasta (1000 no computador do dono; root na sessão na nuvem)
const ENV_BASE = process.env.E2E_ENV ?? `-u ${process.getuid?.() ?? 1000}:${process.getgid?.() ?? 1000} -e HOME=/tmp`;

interface Parte {
  nome: string;
  s: number;
  ok: boolean;
  bloqueia: boolean;
  resumo: string;
}
const partes: Parte[] = [];

function rodar(cmd: string, a: string[], env: NodeJS.ProcessEnv, log: string, cwd = RAIZ): Promise<number> {
  return new Promise((ok) => {
    const filho = spawn(cmd, a, { cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    const saida: Buffer[] = [];
    const guardar = (b: Buffer) => {
      saida.push(b);
      process.stdout.write(b);
    };
    filho.stdout.on('data', guardar);
    filho.stderr.on('data', guardar);
    filho.on('close', (c) => {
      writeFileSync(log, Buffer.concat(saida));
      ok(c ?? 1);
    });
  });
}

let parteAtual = '';
async function passo(nome: string, bloqueia: boolean, f: () => Promise<{ ok: boolean; resumo: string }>) {
  const t0 = Date.now();
  parteAtual = nome;
  console.log(`\n== ${nome} ==`);
  const r = await f();
  partes.push({ nome, s: (Date.now() - t0) / 1000, ok: r.ok, bloqueia, resumo: r.resumo });
}

/** Um teste que caiu: a suíte (o nome em e2e/), a linha e o título dele. */
interface Queda {
  suite: string;
  linha: number;
  titulo: string;
}
/** Spec 042: um teste que rodou; se caiu, onde (ver `pontoDaPilha` em scripts/areas.ts). */
interface Resultado extends Queda, Caida {
  ok: boolean;
}
interface Contagem {
  passou: number;
  falhou: number;
  instavel: number;
  pulou: number;
  falhas: string[];
  quedas: Queda[];
  resultados: Resultado[];
}
const somar = (a: Contagem, b: Contagem): Contagem => ({
  passou: a.passou + b.passou,
  falhou: a.falhou + b.falhou,
  instavel: a.instavel + b.instavel,
  pulou: a.pulou + b.pulou,
  falhas: [...a.falhas, ...b.falhas],
  quedas: [...a.quedas, ...b.quedas],
  resultados: [...a.resultados, ...b.resultados],
});
const ZERO: Contagem = { passou: 0, falhou: 0, instavel: 0, pulou: 0, falhas: [], quedas: [], resultados: [] };

/**
 * Spec 042: o que caiu fora da quarentena, para a repetição no fim (todos numa rodada só, com
 * 1 trabalhador; o que cai de novo, na base, num worktree à parte, também numa rodada só).
 * Guarda o `env` da rodada e onde o teste caiu na repetição e na base.
 */
const paraRepetir: { parte: string; q: Queda; env: string[]; veredito?: Veredito; ramo?: Resultado; base?: Resultado }[] = [];
/**
 * "Cai na base em outro ponto": a base também cai, mas noutro lugar da pilha (ou noutro erro).
 * Não prova que é antigo (a main, sem o modo de teste, cai de lentidão antes de chegar à
 * asserção do ramo): segura a entrega como o que cai só no ramo, e o registro mostra os dois.
 */
type Veredito = 'passou sozinha' | 'cai também na base' | 'cai na base em outro ponto' | 'cai só no ramo';
const SEGURA: Veredito[] = ['cai na base em outro ponto', 'cai só no ramo'];
/** As partes com uma rodada que caiu sem relatório (nada para repetir: não se explica sozinha). */
const semRelatorio = new Set<string>();
const guardarQuedas = (c: Contagem, env: string[] = []) => {
  for (const q of c.quedas) paraRepetir.push({ parte: parteAtual, q, env });
  if (c.falhou > c.quedas.length) semRelatorio.add(parteAtual);
};
/**
 * A parte que falhou tem tudo explicado pela repetição: cada queda passou sozinha ou cai também
 * na base (o mesmo critério de antes, sem agente).
 */
const explicada = (parte: string) =>
  !semRelatorio.has(parte) &&
  paraRepetir.some((r) => r.parte === parte) &&
  paraRepetir.filter((r) => r.parte === parte).every((r) => r.veredito && !SEGURA.includes(r.veredito));

/**
 * Lê o relatório JSON do Playwright (as suítes aninhadas, cada teste com o seu resultado). O
 * ponto de cada queda lê o texto das linhas na `raiz` da rodada (o ramo ou a base).
 */
function contar(arquivo: string, raiz = RAIZ): Contagem | null {
  if (!existsSync(arquivo)) return null;
  const c: Contagem = { ...ZERO, falhas: [], quedas: [], resultados: [] };
  const textos = new Map<string, string[]>();
  const linhaDe = (f: string, n: number) => {
    if (!textos.has(f)) textos.set(f, existsSync(join(raiz, f)) ? readFileSync(join(raiz, f), 'utf8').split('\n') : []);
    return textos.get(f)![n - 1] ?? `linha ${n}`;
  };
  type Teste = { status: string; results?: { error?: Erro; errors?: Erro[] }[] };
  type Suite = { title: string; file?: string; specs?: { title: string; line: number; file: string; tests: Teste[] }[]; suites?: Suite[] };
  const andar = (s: Suite) => {
    for (const sp of s.specs ?? [])
      for (const t of sp.tests) {
        const q: Queda = { suite: sp.file.replace(/^.*[\\/]/, ''), linha: sp.line, titulo: sp.title };
        if (t.status === 'expected') c.passou++;
        else if (t.status === 'skipped') c.pulou++;
        else if (t.status === 'flaky') c.instavel++;
        else {
          c.falhou++;
          c.falhas.push(`${sp.file}:${sp.line} ${sp.title}`);
          c.quedas.push(q);
        }
        if (t.status === 'skipped') continue;
        const ok = t.status === 'expected' || t.status === 'flaky';
        const ultimo = t.results?.at(-1);
        c.resultados.push({ ...q, ok, ...(ok ? {} : caidaDoResultado(ultimo?.errors ?? (ultimo?.error ? [ultimo.error] : []), linhaDe)) });
      }
    for (const f of s.suites ?? []) andar(f);
  };
  for (const s of (JSON.parse(readFileSync(arquivo, 'utf8')) as { suites: Suite[] }).suites) andar(s);
  return c;
}

/** Uma rodada do e2e na placa: estes arquivos, com grep e grep-invert, 2 trabalhadores. */
async function e2e(
  rotulo: string,
  arquivos: string[],
  op: { grep?: string; inverso?: string; env?: string[]; trabalhadores?: string; raiz?: string } = {},
): Promise<Contagem> {
  const json = `${rotulo}.json`;
  const env = [
    ENV_BASE,
    `-v ${PASTA}:/conferir`,
    `-e PLAYWRIGHT_JSON_OUTPUT_NAME=/conferir/${json}`,
    ...(op.env ?? []).map((e) => `-e ${e}`),
  ].join(' ');
  // o e2e-gpu.sh junta os argumentos num `sh -lc`: o grep vai entre aspas simples
  const a = [
    ...arquivos.map((f) => `e2e/${f}`),
    '--workers',
    op.trabalhadores ?? TRABALHADORES,
    '--trace',
    'off',
    '--reporter=list,json',
    '--pass-with-no-tests',
    ...(op.grep ? [`--grep='${op.grep}'`] : []),
    ...(op.inverso ? [`--grep-invert='${op.inverso}'`] : []),
  ];
  const raiz = op.raiz ?? RAIZ;
  const codigo = await rodar(join(raiz, 'scripts/e2e-gpu.sh'), a, { E2E_ENV: env }, join(PASTA, `${rotulo}.log`), raiz);
  if (codigo === SEM_MODULOS) pararSemModulos(raiz);
  const c = contar(join(PASTA, json), raiz);
  if (!c) return { ...ZERO, falhou: 1, falhas: [`${rotulo}: a rodada não terminou (código ${codigo}); log em ${PASTA}/${rotulo}.log`] };
  return c;
}

const lotes = <T>(xs: T[], n: number) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));
const texto = (c: Contagem) =>
  `${c.passou} passaram, ${c.falhou} falharam${c.instavel ? `, ${c.instavel} instáveis` : ''}${c.pulou ? `, ${c.pulou} pulados` : ''}`;

async function lotesE2e(nome: string, suites: string[], op: { inverso?: string; env?: string[] }): Promise<{ ok: boolean; resumo: string }> {
  let c = ZERO;
  const ls = lotes(suites, LOTE);
  for (const [i, l] of ls.entries()) {
    console.log(`-- ${nome}: rodada ${i + 1} de ${ls.length} (${l.length} arquivos)`);
    c = somar(c, await e2e(`${nome}-${i + 1}`, l, op));
  }
  guardarQuedas(c, op.env);
  return { ok: c.falhou === 0, resumo: texto(c) + (c.falhas.length ? `\n      ${c.falhas.join('\n      ')}` : '') };
}

/** Os itens como grep para o sh (a aspa simples vira "qualquer letra"). */
const grepDasQuedas = (qs: Queda[]) => grepDosItens(qs.map((q) => ({ suite: q.suite, titulo: q.titulo }))).replace(/'/g, '.');

/** Agrupa pela chave (as quedas da repetição, pelo `env` da rodada em que caíram). */
const agrupar = <T>(xs: T[], chave: (x: T) => string) => {
  const m = new Map<string, T[]>();
  for (const x of xs) m.set(chave(x), [...(m.get(chave(x)) ?? []), x]);
  return [...m.values()];
};
const mesmoTeste = (a: Queda, b: Queda, comLinha: boolean) =>
  a.suite === b.suite && a.titulo === b.titulo && (!comLinha || a.linha === b.linha);

/**
 * Spec 042: a repetição do que caiu, sem agente. As quedas rodam de novo numa rodada só do
 * Playwright, com 1 trabalhador (um teste de cada vez, sem nada ao lado; um contêiner, um build
 * e um servidor para todas, e não um para cada); as que caem de novo rodam na base (`--base`,
 * a main), num worktree à parte, também numa rodada só. Uma rodada por `env` diferente (a da
 * paridade, por exemplo). O veredito: passou sozinha (carga); cai também na base (no mesmo
 * ponto da pilha); cai na base em outro ponto (não prova que é antigo); ou cai só no ramo
 * (inclusive o teste que a base não tem). Uma rodada sem relatório deixa os dela sem veredito
 * (na repetição, eles nem vão para a base).
 */
async function repetir(): Promise<{ ok: boolean; resumo: string }> {
  const gruposRamo = agrupar(paraRepetir, (r) => r.env.join(' '));
  for (const [i, rs] of gruposRamo.entries()) {
    console.log(`-- de novo, um de cada vez (rodada ${i + 1} de ${gruposRamo.length}): ${rs.length} teste(s)`);
    for (const r of rs) console.log(`     ${r.q.suite}:${r.q.linha} ${r.q.titulo}`);
    const c = await e2e(`repetir-${i + 1}`, [...new Set(rs.map((r) => `${r.q.suite}:${r.q.linha}`))], {
      grep: grepDasQuedas(rs.map((r) => r.q)),
      env: rs[0].env,
      trabalhadores: '1',
    });
    for (const r of rs) {
      const meus = c.resultados.filter((x) => mesmoTeste(x, r.q, true));
      if (meus.length && meus.every((x) => x.ok)) r.veredito = 'passou sozinha';
      else r.ramo = meus.find((x) => !x.ok);
    }
  }
  // na base, só o que caiu de novo com relatório (o que ficou sem relatório na repetição, por
  // um build ou um servidor que não subiu, fica sem veredito e segura a entrega)
  const deNovo = paraRepetir.filter((r) => !r.veredito && r.ramo);
  if (deNovo.length) {
    const wt = join(PASTA, 'base');
    git('worktree', 'add', '--detach', wt, BASE);
    try {
      symlinkSync(realpathSync(join(RAIZ, 'node_modules')), join(wt, 'node_modules'));
      // a suíte que a base não tem: cai só no ramo, sem rodar
      for (const r of deNovo) if (!existsSync(join(wt, 'e2e', r.q.suite))) r.veredito = 'cai só no ramo';
      const gruposBase = agrupar(
        deNovo.filter((r) => !r.veredito),
        (r) => r.env.join(' '),
      );
      for (const [i, rs] of gruposBase.entries()) {
        console.log(`-- na base (${BASE}), rodada ${i + 1} de ${gruposBase.length}: ${rs.length} teste(s)`);
        // na base as linhas podem ser outras: a suíte inteira, com o título no grep
        const c = await e2e(`base-${i + 1}`, [...new Set(rs.map((r) => r.q.suite))], {
          grep: grepDasQuedas(rs.map((r) => r.q)),
          env: rs[0].env,
          trabalhadores: '1',
          raiz: wt,
        });
        const terminou = c.resultados.length > 0 || c.falhou === 0;
        for (const r of rs) {
          const meus = c.resultados.filter((x) => mesmoTeste(x, r.q, false));
          const caiu = meus.find((x) => !x.ok);
          if (caiu) {
            r.base = caiu;
            r.veredito = mesmoPonto(r.ramo, caiu) ? 'cai também na base' : 'cai na base em outro ponto';
          } else if (terminou) r.veredito = 'cai só no ramo'; // passou na base, ou a base não tem o teste
        }
      }
    } finally {
      git('worktree', 'remove', '--force', wt);
    }
  }
  const n = (v: Veredito) => paraRepetir.filter((r) => r.veredito === v).length;
  const sem = paraRepetir.filter((r) => !r.veredito).length;
  return {
    ok: SEGURA.every((v) => n(v) === 0) && sem === 0,
    resumo: `${paraRepetir.length} repetidos: ${n('passou sozinha')} passaram sozinhos, ${n('cai também na base')} caem também na base (no mesmo ponto), ${n('cai na base em outro ponto')} caem na base em outro ponto, ${n('cai só no ramo')} caem só no ramo${sem ? `, ${sem} sem veredito` : ''}`,
  };
}

/** O código com que o e2e-gpu.sh sai quando o node_modules não aparece no contêiner. */
const SEM_MODULOS = 3;
function pararSemModulos(raiz: string): never {
  console.error(
    `\nconferir.ts: parou: o node_modules de ${raiz} não aparece no contêiner (um atalho relativo para fora da pasta, como ../terrario/node_modules, some lá dentro).` +
      `\n  Troque por um atalho absoluto: ln -sfn ${(() => {
        try {
          return realpathSync(join(raiz, 'node_modules'));
        } catch {
          return '<o node_modules de verdade>';
        }
      })()} ${join(raiz, 'node_modules')}` +
      `\n  (nada foi conferido; logs em ${PASTA})`,
  );
  process.exit(SEM_MODULOS);
}

const T0 = Date.now();
// spec 042: antes de tudo, o contêiner enxerga o node_modules? (sem isso, cada rodada do e2e
// cairia sem relatório, e o operador só descobria horas depois)
{
  const c = await rodar(join(RAIZ, 'scripts/e2e-gpu.sh'), ['--version'], { E2E_ENV: ENV_BASE }, join(PASTA, 'sonda.log'));
  if (c === SEM_MODULOS) pararSemModulos(RAIZ);
  if (c !== 0) {
    console.error(`\nconferir.ts: parou: o contêiner do e2e não abriu (código ${c}); veja ${PASTA}/sonda.log`);
    process.exit(c);
  }
}
if (!tem('--sem-vitest'))
  await passo('Vitest', true, async () => {
    const c = await rodar('npx', ['vitest', 'run'], {}, join(PASTA, 'vitest.log'));
    const log = readFileSync(join(PASTA, 'vitest.log'), 'utf8');
    return { ok: c === 0, resumo: (log.match(/Tests\s+[^\n]+/)?.[0] ?? `código ${c}`).replace(/\s+/g, ' ') };
  });
let buildOk = true;
await passo('build', true, async () => {
  const c = await rodar('npm', ['run', 'build'], {}, join(PASTA, 'build.log'));
  buildOk = c === 0;
  return { ok: buildOk, resumo: buildOk ? 'ok' : `código ${c}` };
});

if (buildOk) {
  const semQuarentena = quarentena.length ? grepDosItens(quarentena) : undefined;
  const telas = plano.tudo ? ['E2E_TELAS=todas'] : [];
  if (!plano.tudo) {
    if (fumaca.length)
      await passo('fumaça', true, async () => {
        const c = await e2e('fumaca', [...new Set(fumaca.map((f) => f.suite))], {
          grep: grepDosItens(fumaca),
          inverso: juntar(semQuarentena, semAparelho),
        });
        guardarQuedas(c);
        return { ok: c.falhou === 0, resumo: texto(c) + (c.falhas.length ? `\n      ${c.falhas.join('\n      ')}` : '') };
      });
    if (!tem('--so-fumaca') && suitesDasAreas.length)
      await passo(`áreas (${[...plano.areas, ...(plano.suitesAvulsas.length ? [`+${plano.suitesAvulsas.length} suítes`] : [])].join(', ')})`, true, () =>
        // o que a fumaça já rodou não roda de novo
        lotesE2e('areas', suitesDasAreas, { inverso: juntar(grepDosItens(mapa.fumaca), semQuarentena, semAparelho) }),
      );
  } else {
    await passo('e2e inteiro (três telas)', true, () => lotesE2e('tudo', suitesTudo, { inverso: juntar(semQuarentena, semAparelho), env: telas }));
  }
  if (plano.paridade && !tem('--so-fumaca'))
    await passo('paridade', true, async () => {
      const c = await e2e('paridade', [mapa.paridade.suite], { env: ['PARIDADE=conferir'] });
      guardarQuedas(c, ['PARIDADE=conferir']);
      return { ok: c.falhou === 0 && c.passou > 0, resumo: texto(c) + (c.falhas.length ? `\n      ${c.falhas.join('\n      ')}` : '') };
    });
  if (paraRepetir.length && REPETIR)
    await passo('repetição do que caiu', false, async () => {
      // (um erro na repetição não derruba o registro: o que ficou sem veredito segura a entrega)
      try {
        return await repetir();
      } catch (e) {
        return { ok: false, resumo: `a repetição parou: ${String(e).split('\n')[0]}` };
      }
    });
  if (quarentena.length && !tem('--sem-quarentena') && !tem('--so-fumaca'))
    await passo('quarentena (não bloqueia)', false, async () => {
      const c = await e2e('quarentena', [...new Set(quarentena.map((q) => q.suite))], {
        grep: grepDosItens(quarentena),
        inverso: semAparelho,
        env: telas,
      });
      return { ok: c.falhou === 0, resumo: `${c.passou} de ${c.passou + c.falhou + c.instavel} passaram` + (c.falhas.length ? `\n      ${c.falhas.join('\n      ')}` : '') };
    });
}

// ------------------------------------------------------------------------------- as fotos
let regravadas: [string, string][] = [];
let voltar: string[] = [];
let apagar: string[] = [];
let fotosErro = '';
try {
  regravadas = [...fotosMexidas()].filter(([f]) => !fotosAntes.has(f));
  voltar = regravadas.filter(([, s]) => s !== '??').map(([f]) => f);
  apagar = regravadas.filter(([, s]) => s === '??').map(([f]) => f);
  if (voltar.length) git('checkout', '--', ...voltar);
  for (const f of apagar) rmSync(join(RAIZ, f), { force: true });
} catch (e) {
  // (o registro sai assim mesmo)
  fotosErro = String(e).split('\n')[0];
}

// ------------------------------------------------------------------------------- o registro
const min = (s: number) => `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, '0')} s`;
// (a parte que caiu e ficou toda explicada na repetição não segura a entrega)
const bloqueou = partes.filter((p) => p.bloqueia && !p.ok && !explicada(p.nome));
/** Onde caiu, para o registro: o erro e o ponto (o de dentro primeiro), cortados. */
const ondeCaiu = (c?: Caida) => (c ? `${(c.erro ?? '?').slice(0, 110)}${c.ponto ? ` | em ${c.ponto.slice(0, 160)}` : ''}` : 'sem relatório');
const porVeredito = (v: Veredito) =>
  paraRepetir
    .filter((r) => r.veredito === v)
    .map(
      (r) =>
        `${r.q.suite}:${r.q.linha} ${r.q.titulo}` +
        (v === 'cai na base em outro ponto' ? `\n        ramo: ${ondeCaiu(r.ramo)}\n        base: ${ondeCaiu(r.base)}` : ''),
    );
const linhas = [
  '',
  `== registro da conferência (${plano.tudo ? 'tudo' : 'por área'}) ==`,
  `ramo: ${git('rev-parse', '--abbrev-ref', 'HEAD')[0]} @ ${git('rev-parse', '--short', 'HEAD')[0]}; base ${BASE}`,
  `áreas: ${plano.tudo ? 'todas' : plano.areas.join(', ') || 'nenhuma (só a fumaça)'}; paridade: ${plano.paridade ? 'sim' : 'não'}`,
  `placa de vídeo: ${PLACA ? 'sim' : `não (${soAparelho.length} testes só do aparelho ficaram fora; o dono confere jogando)`}`,
  ...partes.map(
    (p) =>
      `  ${p.ok ? 'ok   ' : p.bloqueia && !explicada(p.nome) ? 'FALHA' : 'aviso'}  ${p.nome.padEnd(34)} ${min(p.s).padStart(12)}   ${p.resumo}`,
  ),
  ...(paraRepetir.length
    ? (['passou sozinha', 'cai também na base', 'cai na base em outro ponto', 'cai só no ramo'] as Veredito[]).map(
        (v) =>
          `  ${v === 'cai também na base' ? `cai também na base, no mesmo ponto (${BASE})` : v === 'cai na base em outro ponto' ? `cai na base (${BASE}) em outro ponto, segura a entrega` : v}: ${porVeredito(v).length}${porVeredito(v).map((t) => `\n      ${t}`).join('')}`,
      )
    : []),
  ...(paraRepetir.some((r) => !r.veredito) ? [`  sem repetir: ${paraRepetir.filter((r) => !r.veredito).length}`] : []),
  `  total ${min((Date.now() - T0) / 1000)}; ${bloqueou.length ? `FALHOU: ${bloqueou.map((p) => p.nome).join(', ')}` : 'nada voltou para trás'}`,
  ...(regravadas.length ? [`  fotos de prova regravadas pelos testes, desfeitas: ${voltar.length} de volta ao commit, ${apagar.length} novas apagadas`] : []),
  ...(fotosErro ? [`  as fotos regravadas não foram desfeitas: ${fotosErro}`] : []),
  `  logs em ${PASTA}`,
];
console.log(linhas.join('\n'));
writeFileSync(join(PASTA, 'registro.txt'), linhas.join('\n') + '\n');
process.exit(bloqueou.length ? 1 : 0);
