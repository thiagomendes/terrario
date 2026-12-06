import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  areaDaSuite,
  arquivosDe,
  caidaDoResultado,
  casa,
  cobertos,
  ehSuite,
  fechoDoNucleo,
  grepDosItens,
  lerMapa,
  mesmoPonto,
  pedeModoNormal,
  planejar,
  quarentenaDoPlano,
} from '../scripts/areas';
import { desenhoDuasPaginas, MODO_PADRAO_SEM_PLACA } from '../e2e/modo-teste';
import { CHAVE_MODO_TESTE, lerModoTeste } from '../src/render/modoTeste';

/**
 * O mapa das áreas da conferência (e2e/areas.json, dono 22 nov 2026) não pode ficar para trás:
 * toda suíte e2e cai numa área, todo arquivo de src/ dispara alguma área (ou é comum), os
 * gatilhos e as suítes existem, e a fumaça e a quarentena apontam para testes de verdade.
 */
const RAIZ = join(__dirname, '..');
const mapa = lerMapa(RAIZ);
const suites = arquivosDe(RAIZ, 'e2e')
  .filter(ehSuite)
  .map((f) => f.slice('e2e/'.length));

describe('o mapa das áreas (e2e/areas.json)', () => {
  it('toda suíte e2e está em uma área só (a paridade fica fora)', () => {
    const contagem = new Map<string, number>();
    for (const a of Object.values(mapa.areas)) for (const s of a.suites) contagem.set(s, (contagem.get(s) ?? 0) + 1);
    const semArea = suites.filter((s) => s !== mapa.paridade.suite && !contagem.has(s));
    expect(semArea, 'suítes sem área: ponha cada uma numa área do e2e/areas.json').toEqual([]);
    expect([...contagem].filter(([, n]) => n > 1).map(([s]) => s), 'suítes em duas áreas').toEqual([]);
    expect(contagem.has(mapa.paridade.suite), 'a paridade tem gatilhos próprios, fora das áreas').toBe(false);
  });

  it('as suítes, os gatilhos, os comuns e o "tudo" existem', () => {
    const todas = [...Object.values(mapa.areas).flatMap((a) => a.suites), mapa.paridade.suite];
    expect(todas.filter((s) => !suites.includes(s)), 'suítes que não existem mais').toEqual([]);
    const caminhos = [
      ...Object.values(mapa.areas).flatMap((a) => a.gatilhos),
      ...mapa.comuns,
      ...mapa.tudo,
      ...mapa.paridade.gatilhos,
    ];
    expect(caminhos.filter((g) => !existsSync(join(RAIZ, g))), 'gatilhos que não existem mais').toEqual([]);
    for (const [id, a] of Object.entries(mapa.areas)) {
      expect(a.suites.length, `${id}: área sem suíte`).toBeGreaterThan(0);
      expect(a.gatilhos.length, `${id}: área sem gatilho`).toBeGreaterThan(0);
    }
  });

  it('todo arquivo de src/ dispara alguma área ou é comum', () => {
    const gatilhos = [...Object.values(mapa.areas).flatMap((a) => a.gatilhos), ...mapa.comuns];
    const soltos = arquivosDe(RAIZ, 'src').filter((f) => !gatilhos.some((g) => casa(g, f)));
    expect(soltos, 'arquivos de src/ sem área: ponha nos gatilhos de uma área do e2e/areas.json').toEqual([]);
  });

  it('a fumaça e a quarentena apontam para suítes do mapa, sem aspas simples no grep', () => {
    const daSuite = areaDaSuite(mapa);
    for (const it of [...mapa.fumaca, ...mapa.quarentena]) {
      expect(daSuite.has(it.suite), `${it.suite} não está em área nenhuma`).toBe(true);
      expect(`${it.suite} ${it.titulo ?? ''}`).not.toContain("'");
    }
    for (const q of mapa.quarentena) {
      expect(q.titulo, `${q.suite}: a quarentena é por teste, com o pedaço do título`).toBeTruthy();
      expect(q.motivo, `${q.suite}: a quarentena diz o motivo`).toBeTruthy();
    }
  });

  it('os testes só do aparelho dizem o motivo e o que o dono confere jogando', () => {
    const daSuite = areaDaSuite(mapa);
    expect(Array.isArray(mapa.soNoAparelho)).toBe(true);
    for (const a of mapa.soNoAparelho) {
      expect(daSuite.has(a.suite), `${a.suite} não está em área nenhuma`).toBe(true);
      expect(`${a.suite} ${a.titulo ?? ''}`).not.toContain("'");
      expect(a.motivo, `${a.suite}: diz por que só vale no aparelho`).toBeTruthy();
      expect(a.conferirNoJogo, `${a.suite}: diz o que conferir jogando`).toBeTruthy();
    }
  });

  it('spec 042: só pixels, desempenho e resolução ficam no modo normal, cada uma com o porquê', () => {
    const normais = new Set(mapa.modoNormal.map((m) => m.suite));
    for (const m of mapa.modoNormal) {
      expect(suites, `${m.suite}: suíte do modo normal que não existe`).toContain(m.suite);
      expect(m.porque, `${m.suite}: diz por que fica no modo normal`).toBeTruthy();
      // fica só quem o modo de teste atrapalha: lê pixels, mede desempenho ou confere a resolução
      const texto = readFileSync(join(RAIZ, 'e2e', m.suite), 'utf8');
      expect(
        pedeModoNormal(m.suite, texto) || /desempenho|mede|medida|resolução|quadros|pixels/.test(m.porque),
        `${m.suite}: no modo normal sem ler pixels, medir desempenho ou conferir a resolução`,
      ).toBe(true);
    }
    const faltam = suites.filter(
      (s) => pedeModoNormal(s, readFileSync(join(RAIZ, 'e2e', s), 'utf8')) && !normais.has(s),
    );
    expect(faltam, 'suítes que leem pixels, medem desempenho ou conferem a resolução fora do modoNormal').toEqual([]);
    // toda a área de desempenho mede o jogo como a criança vê
    expect(
      mapa.areas['desempenho'].suites.filter((s) => !normais.has(s)),
      'suítes da área desempenho fora do modoNormal',
    ).toEqual([]);
    // a regra de verdade: nome e conteúdo
    expect(pedeModoNormal('vila-neon-fotos.spec.ts', '')).toBe(false);
    expect(pedeModoNormal('alma.spec.ts', "import { caixasDoHud } from './leiaute';")).toBe(false);
    expect(pedeModoNormal('capturas-temas.spec.ts', 'await page.screenshot()')).toBe(false);
    expect(pedeModoNormal('desempenho-038.spec.ts', '')).toBe(true);
    expect(pedeModoNormal('selo-nitidez.spec.ts', '')).toBe(true);
    expect(pedeModoNormal('x.spec.ts', 'g.getImageData(0, 0, 1, 1)')).toBe(true);
    expect(pedeModoNormal('vila-colisao.spec.ts', 'andarAte(page)')).toBe(false);
  });

  it('spec 042: as suítes de duas janelas com o desenho espaçado estão no mapa, com o mesmo ms da suíte', () => {
    const normais = new Set(mapa.modoNormal.map((m) => m.suite));
    const listadas = new Map(mapa.duasPaginas.map((d) => [d.suite, d]));
    expect(listadas.size, 'suíte repetida em duasPaginas').toBe(mapa.duasPaginas.length);
    for (const d of mapa.duasPaginas) {
      expect(suites, `${d.suite}: não existe`).toContain(d.suite);
      expect(d.porque, `${d.suite}: diz o porquê`).toBeTruthy();
      expect(normais.has(d.suite), `${d.suite}: o modo normal não tem modo de teste`).toBe(false);
      const texto = readFileSync(join(RAIZ, 'e2e', d.suite), 'utf8');
      expect(texto, `${d.suite}: abre duas janelas (duas crianças)`).toMatch(/convidarEEntrar/);
      // declarado na suíte, com o mesmo ms do mapa
      const declarados = [...texto.matchAll(/desenhoDuasPaginas\((\d+)\)/g)].map((m) => Number(m[1]));
      expect(declarados, `${d.suite}: desenhoDuasPaginas(${d.desenhoMs}) na suíte`).toEqual([d.desenhoMs]);
    }
    // e toda suíte que declara está no mapa
    const declaram = suites.filter((s) => /desenhoDuasPaginas\(/.test(readFileSync(join(RAIZ, 'e2e', s), 'utf8')));
    expect(declaram.filter((s) => !listadas.has(s)), 'suítes com desenhoDuasPaginas fora de duasPaginas').toEqual([]);
    // o ajuste muda só o desenho do modo da rodada (sem placa e sem a variável: o padrão)
    if (!process.env.E2E_MODO_TESTE && !process.env.E2E_GPU) {
      const valor = desenhoDuasPaginas(3000).storageState!.origins[0].localStorage[0];
      expect(valor.name).toBe(CHAVE_MODO_TESTE);
      expect(lerModoTeste(valor.value)).toEqual({ ...lerModoTeste(MODO_PADRAO_SEM_PLACA), desenhoMs: 3000 });
    }
  });

  it('cada item da fumaça, da quarentena e do só no aparelho pega pelo menos um teste (a lista do Playwright)', () => {
    // com todas as telas: a quarentena pode ter um teste que só roda no --tudo (o deitado)
    const r = spawnSync('npx', ['playwright', 'test', '--list', '--reporter=json'], {
      cwd: RAIZ,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      env: { ...process.env, E2E_TELAS: 'todas' },
    });
    expect(r.status, r.stderr).toBe(0);
    type Suite = {
      title: string;
      specs?: { title: string; file: string; tests: { projectName: string }[] }[];
      suites?: Suite[];
    };
    const titulos: string[] = [];
    /** Spec 042: em que projeto cada suíte roda (`jogo`, o modo normal, ou `teste`). */
    const projetos = new Map<string, Set<string>>();
    const andar = (s: Suite, pre: string[]) => {
      const caminho = s.title ? [...pre, s.title] : pre;
      for (const sp of s.specs ?? []) {
        // (a lista repete o teste em cada projeto em que ele roda: o título conta uma vez)
        const t = ` ${[...caminho, sp.title].join(' ')}`;
        if (!titulos.includes(t)) titulos.push(t);
        const nome = sp.file.replace(/^.*[\\/]/, '');
        for (const x of sp.tests) projetos.set(nome, (projetos.get(nome) ?? new Set()).add(x.projectName));
      }
      for (const f of s.suites ?? []) andar(f, caminho);
    };
    for (const s of (JSON.parse(r.stdout) as { suites: Suite[] }).suites) andar(s, []);
    expect(titulos.length).toBeGreaterThan(400);
    // spec 042: cada suíte roda num projeto só, o do modo normal só nas suítes do modoNormal
    const normais = new Set(mapa.modoNormal.map((m) => m.suite));
    for (const [suite, ps] of projetos)
      expect([...ps], suite).toEqual([normais.has(suite) ? 'jogo' : 'teste']);
    for (const it of [...mapa.fumaca, ...mapa.quarentena, ...mapa.soNoAparelho]) {
      const re = new RegExp(grepDosItens([it]));
      expect(titulos.filter((t) => re.test(t)).length, `${it.suite} ${it.titulo ?? ''}`).toBeGreaterThan(0);
    }
  }, 120_000);

  it('a escolha: só a lojinha mudou, roda a área dela, sem paridade', () => {
    const p = planejar(RAIZ, mapa, ['src/ui/alma/loja.ts']);
    expect(p.tudo).toBe(false);
    expect(p.areas).toEqual(['alma-lojinha']);
    expect(p.paridade).toBe(false);
  });

  it('a escolha: o núcleo e o que ele importa chamam a paridade; o package.json chama tudo', () => {
    expect(planejar(RAIZ, mapa, ['src/nucleo/nucleo.ts']).paridade).toBe(true);
    // o inventário é regra do núcleo: entra no fecho dos imports
    expect(fechoDoNucleo(RAIZ).has('src/jogo/inventario.ts')).toBe(true);
    expect(planejar(RAIZ, mapa, ['src/jogo/inventario.ts']).paridade).toBe(true);
    expect(planejar(RAIZ, mapa, ['src/ui/roleta.ts']).paridade).toBe(false);
    const t = planejar(RAIZ, mapa, ['package.json']);
    expect(t.tudo).toBe(true);
    expect(t.areas).toEqual(Object.keys(mapa.areas));
  });

  it('a escolha: a cena sozinha é comum (só a fumaça); o teste mudado roda ele mesmo, sem a área', () => {
    const c = planejar(RAIZ, mapa, ['src/render/cena.ts', '.sdd/backlog.md']);
    expect(c.areas).toEqual([]);
    expect(c.suitesAvulsas).toEqual([]);
    expect(c.soFumaca).toEqual(['src/render/cena.ts', '.sdd/backlog.md']);
    // o ajudante: as suítes que o importam (direto ou não)
    const g = planejar(RAIZ, mapa, ['e2e/achar-amigo-palco.ts']);
    expect(g.areas).toEqual([]);
    expect(g.suitesAvulsas).toEqual(expect.arrayContaining(['achar-amigo.spec.ts', 'achar-amigo-nuvem.spec.ts']));
    expect(g.suitesAvulsas).not.toContain('vila-neon.spec.ts');
    // a suíte mudada de uma área que já roda não entra duas vezes
    const s = planejar(RAIZ, mapa, ['src/ui/alma/loja.ts', 'e2e/lojinha.spec.ts', 'e2e/vozes.spec.ts']);
    expect(s.areas).toEqual(['alma-lojinha']);
    expect(s.suitesAvulsas).toEqual(['vozes.spec.ts']);
  });

  it('spec 042: o arquivo de som dispara a área som e as suítes que leem sonsTocados, não o mundo', () => {
    const daSuite = areaDaSuite(mapa);
    // todo src/audio/som*.ts fica na área som, e só nela
    const deSom = arquivosDe(RAIZ, 'src/audio').filter((f) => /^src\/audio\/som[A-Z][^/]*\.ts$/.test(f));
    expect(deSom.length).toBeGreaterThan(10);
    for (const f of deSom)
      expect(
        Object.entries(mapa.areas).filter(([, a]) => a.gatilhos.some((g) => casa(g, f))).map(([id]) => id),
        f,
      ).toEqual(['som']);
    // o "também" aponta para suítes de outras áreas
    for (const [id, a] of Object.entries(mapa.areas))
      for (const s of a.tambem ?? []) {
        expect(daSuite.has(s), `${id}: ${s} não está em área nenhuma`).toBe(true);
        expect(daSuite.get(s), `${id}: ${s} já é da área`).not.toBe(id);
      }
    const lerSons = suites.filter((s) => /sonsTocados/.test(readFileSync(join(RAIZ, 'e2e', s), 'utf8')));
    const p = planejar(RAIZ, mapa, ['src/audio/somVila.ts']);
    expect(p.areas).toEqual(['som']);
    expect(p.paridade).toBe(false);
    expect([...p.suitesAvulsas, ...mapa.areas['som'].suites]).toEqual(expect.arrayContaining(lerSons));
    expect(p.suitesAvulsas).toEqual(['moto-038.spec.ts', 'noite-fantasias-som.spec.ts', 'som-veiculos.spec.ts']);
    // a quarentena das suítes avulsas também roda à parte (não segura a entrega)
    const q = quarentenaDoPlano(mapa, p);
    for (const s of p.suitesAvulsas)
      for (const item of mapa.quarentena.filter((x) => x.suite === s)) expect(q, s).toContainEqual(item);
    expect(q.some((x) => x.suite === 'som-veiculos.spec.ts')).toBe(true);
  });

  it('spec 042: as fotos regravadas (capturas-*) não contam como mudança', () => {
    const p = planejar(RAIZ, mapa, ['capturas-027/parte1/varinha/flor.jpg', 'capturas-041/a.png']);
    expect(p.ignorados).toEqual(['capturas-027/parte1/varinha/flor.jpg', 'capturas-041/a.png']);
    expect(p.soFumaca).toEqual([]);
    expect(p.areas).toEqual([]);
    expect(p.tudo).toBe(false);
  });

  it('o grep do Playwright: o nome da suíte inteiro e o título como texto', () => {
    const re = new RegExp(grepDosItens([{ suite: 'lojinha.spec.ts', titulo: 'lojinha premium (empe)' }]));
    expect(re.test(' lojinha.spec.ts empe lojinha premium (empe)')).toBe(true);
    expect(re.test(' lojinha.spec.ts pc lojinha premium (pc)')).toBe(false);
    expect(new RegExp(grepDosItens([{ suite: 'audio.spec.ts' }])).test(' vila-audio.spec.ts x')).toBe(false);
    expect(readFileSync(join(RAIZ, 'e2e/areas.json'), 'utf8')).toContain('"fumaca"');
  });

  it('sem placa: o item só do aparelho tira da fumaça o que ele cobre inteiro', () => {
    const fum = [
      { suite: 'lojinha.spec.ts', titulo: 'lojinha premium (empe)' },
      { suite: 'achar-amigo-nuvem.spec.ts' },
      { suite: 'temas.spec.ts', titulo: 'cria, joga' },
    ];
    const fora = cobertos(fum, [
      { suite: 'lojinha.spec.ts', titulo: 'lojinha premium (' },
      { suite: 'achar-amigo-nuvem.spec.ts' },
      { suite: 'temas.spec.ts', titulo: 'outro título' },
    ]);
    expect(fora.map((f) => f.suite)).toEqual(['lojinha.spec.ts', 'achar-amigo-nuvem.spec.ts']);
  });

  it('spec 042: a repetição compara onde o ramo e a base caíram, pelo texto das linhas da pilha', () => {
    // os erros como o relatório JSON do Playwright traz (a pilha dentro da mensagem, com cor)
    const ramoArq: Record<string, string[]> = {
      'e2e/vila-patins.spec.ts': ['', 'expect(r.encostos).toEqual([]);', 'await conferirRodas(page);', 'await abrirRoda();'],
      'e2e/roleta-palco.ts': ['', 'await page.waitForSelector(ROLETA_ABERTA);'],
    };
    // na base, as mesmas linhas com números diferentes (uma linha a mais no começo)
    const baseArq: Record<string, string[]> = Object.fromEntries(Object.entries(ramoArq).map(([f, ls]) => [f, ['', ...ls]]));
    const de = (arqs: Record<string, string[]>) => (f: string, n: number) => arqs[f]?.[n - 1] ?? '';
    const assercao = (l: number, raiz: Record<string, string[]>) =>
      caidaDoResultado(
        [
          {
            message:
              '\x1b[2mexpect(\x1b[22mreceived).toEqual(expected) // deep equality\n\n' +
              `    at conferirRodas (/work/e2e/vila-patins.spec.ts:${l}:22)\n    at /work/e2e/vila-patins.spec.ts:${l + 1}:39`,
          },
        ],
        de(raiz),
      );
    const ramo = assercao(2, ramoArq);
    expect(ramo.erro).toBe('expect(received).toEqual(expected) // deep equality');
    expect(ramo.ponto).toBe('e2e/vila-patins.spec.ts: expect(r.encostos).toEqual([]); < e2e/vila-patins.spec.ts: await conferirRodas(page);');
    // a mesma asserção na base, com outras linhas: é antiga
    expect(mesmoPonto(ramo, assercao(3, baseArq))).toBe(true);
    // a base deu tempo esgotado noutro lugar (o "Test timeout" vem sem pilha; manda o erro de depois)
    const lenta = caidaDoResultado(
      [
        { message: '\x1b[31mTest timeout of 600000ms exceeded.\x1b[39m' },
        {
          message:
            'TimeoutError: page.waitForSelector: Timeout 10000ms exceeded.\nCall log:\n  - waiting\n\n' +
            '    at /work/e2e/roleta-palco.ts:3:14\n    at /work/e2e/vila-patins.spec.ts:5:3',
        },
      ],
      de(baseArq),
    );
    expect(lenta.erro).toBe('TimeoutError: page.waitForSelector: Timeout 10000ms exceeded.');
    expect(lenta.ponto).toBe('e2e/roleta-palco.ts: await page.waitForSelector(ROLETA_ABERTA); < e2e/vila-patins.spec.ts: await abrirRoda();');
    expect(mesmoPonto(ramo, lenta)).toBe(false);
    // sem pilha nenhuma: pela primeira linha do erro, sem os números
    const semPilha = (ms: number) => caidaDoResultado([{ message: `Test timeout of ${ms}ms exceeded.` }], de({}));
    expect(semPilha(600000).ponto).toBeUndefined();
    expect(mesmoPonto(semPilha(600000), semPilha(420000))).toBe(true);
    expect(mesmoPonto(semPilha(600000), lenta)).toBe(false);
    // a repetição sem relatório do ramo: não dá para dizer que é antigo
    expect(mesmoPonto(undefined, lenta)).toBe(false);
  });

  it('spec 042: o e2e-gpu.sh para na hora (código 3) quando o node_modules não aparece no contêiner', () => {
    const sh = readFileSync(join(RAIZ, 'scripts/e2e-gpu.sh'), 'utf8');
    expect(sh).toMatch(/test -x node_modules\/\.bin\/playwright \|\| \{[^}]*exit 3; \}; npx playwright test/);
    const conferir = readFileSync(join(RAIZ, 'scripts/conferir.ts'), 'utf8');
    expect(conferir).toContain('const SEM_MODULOS = 3;');
  });
});
