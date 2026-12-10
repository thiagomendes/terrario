import { test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { criarMundo, TAMANHOS } from './guia-palco';

/**
 * Spec 027 (T13): as fantasias do tema para a criança (a Bruxinha com a varinha, a Vampirinha, a
 * Fantasminha e o Monstrinho Peludo), vestidas por amigos de mentirinha na menina e no menino, na
 * praça da festa (semente 1337): a fila inteira (as quatro, nas três cores) e cada par de frente e
 * de 3/4, no entardecer e de noite. Só com FANTASIAS_027=1, na placa de vídeo; as fotos vão para
 * `capturas-027/parte1/fantasias-crianca/`.
 */
declare const process: { env: Record<string, string | undefined> };
test.skip(!process.env.FANTASIAS_027 && !process.env.GOLA_ANDANDO, 'só com FANTASIAS_027=1 ou GOLA_ANDANDO=1');
test.setTimeout(600_000);

type V3 = [number, number, number];
const PASTA = process.env.FANTASIAS_PASTA ?? 'capturas-027/parte1/fantasias-crianca';
const TODAS = ['bruxinha-festa', 'vampirinho-festa', 'fantasminha-festa', 'monstrinho-peludo'];
/**
 * FANTASIAS_SO=<id>: só essa fantasia, na primeira cor, com as tomadas de perto, de perfil e de
 * costas (sem vizinho nem fila de trás no meio).
 */
const SO = process.env.FANTASIAS_SO;
const IDS = SO ? TODAS.filter((id) => id === SO) : TODAS;

test('as fantasias da festa na criança, de dia e de noite', async ({ browser }) => {
  test.skip(!process.env.FANTASIAS_027, 'só com FANTASIAS_027=1');
  const page = await (await browser.newContext(TAMANHOS.pc)).newPage();
  page.on('pageerror', (e) => console.log(`erro na página: ${String(e)}`));
  await page.addInitScript(() => {
    try {
      localStorage.setItem(
        'terrario:config',
        JSON.stringify({ distancia: 4, mostrarFps: false, mostrarAtalhos: false, qualidade: 'alta' }),
      );
    } catch {
      // sem armazenamento
    }
  });
  await criarMundo(page, 'fotos-fantasias', 'noite-das-fantasias', {}, 1337);
  await page.goto('/?mundo=fotos-fantasias&escala=1');
  await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 240_000 });
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
    const e = window.__brumaluz!;
    e.pausarDia = true;
    e.hora = 0.7;
    e.definirClima?.('limpo');
    const w = window as unknown as { __camFixa: { p: V3; a: V3 } | null };
    w.__camFixa = null;
    e.cenaBabylon!().onBeforeCameraRenderObservable.add((c) => {
      const f = w.__camFixa;
      if (!f) return;
      const cam = c as unknown as {
        position: { set(...a: number[]): void; clone(): { set(...a: number[]): unknown } };
        setTarget(v: unknown): void;
      };
      cam.position.set(...f.p);
      const alvo = cam.position.clone();
      alvo.set(...f.a);
      cam.setTarget(alvo);
      (c.getScene() as unknown as { setTransformMatrix(a: unknown, b: unknown): void }).setTransformMatrix(
        (c as unknown as { getViewMatrix(f: boolean): unknown }).getViewMatrix(true),
        (c as unknown as { getProjectionMatrix(f: boolean): unknown }).getProjectionMatrix(true),
      );
    });
  });
  await page.addStyleTag({ content: '.toast-area, .dica-mira { display: none !important; }' });
  await page.waitForTimeout(10_000);
  mkdirSync(PASTA, { recursive: true });
  const base = await page.evaluate(() => {
    const b = window.__brumaluz!.baile!()!;
    return { x: b.nascimento.x, z: b.nascimento.z, y: b.h + 1 };
  });
  const z = base.z + 6;
  await page.evaluate(({ x, z }) => window.__brumaluz!.teleportar!(x, z), { x: base.x - 16, z });
  await page.waitForTimeout(8000);
  // as quatro na menina e no menino (a primeira cor), e a fila de trás com a segunda e a terceira
  const lista = IDS.flatMap((id, i) =>
    (['feminino', 'masculino'] as const).flatMap((corpo, k) =>
      (SO ? [0] : [0, 1, 2]).map((cor) => ({
        id: `${id}-${corpo[0]}-${cor}`,
        aparencia: { corpo, cabeloEstilo: k ? 0 : 5, pele: (i + k + cor) % 4, fantasia: { id, cor } },
        x: base.x - 5.1 + i * 3.4 + (k ? 0.6 : -0.6) + (cor ? (cor === 1 ? -0.3 : 0.3) : 0),
        y: base.y,
        z: z + (k ? 0.9 : 0) + cor * 2.2,
        yaw: Math.PI,
      })),
    ),
  );
  await page.evaluate((l) => window.__brumaluz!.amigosDeTeste!(l), lista);
  await page.waitForTimeout(3000);
  await page.evaluate(() => {
    for (const el of Array.from(document.querySelectorAll<HTMLElement>('.rotulo-amigo'))) el.style.display = 'none';
    const cena = document.getElementById('cena')!;
    for (const el of Array.from(document.body.querySelectorAll<HTMLElement>('*')))
      if (el !== cena && !el.contains(cena)) el.style.visibility = 'hidden';
  });
  const y = base.y;
  for (const [hora, nome] of [
    [0.7, 'entardecer'],
    [0.85, 'noite'],
  ] as const) {
    await page.evaluate((h) => {
      window.__brumaluz!.hora = h;
    }, hora);
    await page.waitForTimeout(2500);
    const tomadas: Array<[string, V3, V3]> = [['fila', [base.x, y + 2.4, z - 9.5], [base.x, y + 1.0, z + 2]]];
    IDS.forEach((id, i) => {
      const x = base.x - 5.1 + i * 3.4;
      tomadas.push([`${id}-frente`, [x, y + 1.6, z - 3.2], [x, y + 1.05, z + 0.4]]);
      tomadas.push([`${id}-lado`, [x - 2.4, y + 1.7, z - 2.0], [x, y + 1.05, z + 0.4]]);
      if (SO) {
        // (a menina na frente, x − 0,6; o menino atrás, x + 0,6 e z + 0,9)
        tomadas.push([`${id}-perto`, [x - 0.6, y + 1.45, z - 1.7], [x - 0.6, y + 1.3, z]]);
        tomadas.push([`${id}-perfil`, [x - 3.0, y + 1.4, z], [x - 0.6, y + 1.25, z]]);
        tomadas.push([`${id}-costas`, [x, y + 1.9, z + 4.0], [x, y + 1.1, z + 0.4]]);
      }
    });
    for (const [t, p, a] of tomadas) {
      await page.evaluate(({ p, a }) => {
        (window as unknown as { __camFixa: { p: V3; a: V3 } }).__camFixa = { p, a };
      }, { p, a });
      await page.waitForTimeout(700);
      await page.screenshot({ path: `${PASTA}/${t}-${nome}-pc.jpg`, type: 'jpeg', quality: 86 });
    }
  }
  await page.context().close();
});

/**
 * Acabamento de 9 dez: a gola da Vampirinha pela câmera do jogo de verdade (a de trás da criança,
 * mais alta que a das rajadas), andando para a frente na praça, numa rajada de quadros, no
 * computador e em pé. Só com GOLA_ANDANDO=1 e GOLA_JOGO=1; as fotos vão para `GOLA_PASTA`, com o
 * nome `jogo-vampirinha-andando-<quadro>-<tela>.jpg`.
 */
test('a gola pela câmera do jogo, andando', async ({ browser }) => {
  test.skip(!process.env.GOLA_ANDANDO || !process.env.GOLA_JOGO, 'só com GOLA_ANDANDO=1 e GOLA_JOGO=1');
  const pasta = process.env.GOLA_PASTA ?? 'capturas-027/acabamentos/depois/gola';
  const telas = (process.env.GOLA_TELAS ?? 'pc,empe').split(',') as Array<keyof typeof TAMANHOS>;
  for (const tela of telas) {
    const page = await (await browser.newContext(TAMANHOS[tela])).newPage();
    page.on('pageerror', (e) => console.log(`erro na página: ${String(e)}`));
    await page.addInitScript(() => {
      try {
        localStorage.setItem('terrario:config', JSON.stringify({ distancia: 4, mostrarFps: false, mostrarAtalhos: false, qualidade: 'alta' }));
      } catch {
        // sem armazenamento
      }
    });
    await criarMundo(page, 'fotos-gola-jogo', 'noite-das-fantasias', {}, 1337);
    await page.goto('/?mundo=fotos-gola-jogo&escala=1');
    await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 240_000 });
    await page.evaluate(() => {
      document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
      const e = window.__brumaluz!;
      e.pausarDia = true;
      e.hora = 0.7;
      e.definirClima?.('limpo');
      e.personagem!.definir({ corpo: 'feminino', cabeloEstilo: 5, pele: 1, fantasia: { id: 'vampirinho-festa', cor: 0 } } as never);
    });
    await page.addStyleTag({ content: '.toast-area, .dica-mira { display: none !important; }' });
    const base = await page.evaluate(() => {
      const b = window.__brumaluz!.baile!()!;
      return { x: b.nascimento.x, z: b.nascimento.z };
    });
    // (na praça aberta, como as rajadas dos amigos; o rumo é o de quem nasce)
    await page.evaluate(({ x, z }) => window.__brumaluz!.teleportar!(x, z), { x: base.x - 16, z: base.z + 6 });
    await page.waitForTimeout(8000);
    mkdirSync(pasta, { recursive: true });
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(700);
    for (let n = 1; n <= 5; n++) {
      await page.screenshot({ path: `${pasta}/jogo-vampirinha-andando-${n}-${tela}.jpg`, type: 'jpeg', quality: 86 });
      await page.waitForTimeout(110);
    }
    await page.keyboard.up('KeyW');
    await page.context().close();
  }
});

/**
 * Acerto do dono (9 dez): a gola da Vampirinha andando. Amigos de mentirinha parados no lugar,
 * mas andando e correndo (a passada roda como a de quem anda): a Vampirinha de cabelo comprido
 * andando, o Vampirinho correndo e o Herói Relâmpago correndo (a golinha da capa). De lado, de três
 * quartos pela frente e de três quartos por trás, cada tomada numa rajada de quadros (o meio do
 * passo cai em alguns deles). Só com GOLA_ANDANDO=1; `GOLA_TELAS` escolhe as telas (pc,empe), e
 * as fotos vão para `GOLA_PASTA` (`capturas-027/acabamentos/depois/gola`).
 */
test('a gola andando e correndo, em rajadas de quadros', async ({ browser }) => {
  test.skip(!process.env.GOLA_ANDANDO, 'só com GOLA_ANDANDO=1');
  const pasta = process.env.GOLA_PASTA ?? 'capturas-027/acabamentos/depois/gola';
  const telas = (process.env.GOLA_TELAS ?? 'pc,empe').split(',') as Array<keyof typeof TAMANHOS>;
  for (const tela of telas) {
    const page = await (await browser.newContext(TAMANHOS[tela])).newPage();
    page.on('pageerror', (e) => console.log(`erro na página: ${String(e)}`));
    await page.addInitScript(() => {
      try {
        localStorage.setItem('terrario:config', JSON.stringify({ distancia: 4, mostrarFps: false, mostrarAtalhos: false, qualidade: 'alta' }));
      } catch {
        // sem armazenamento
      }
    });
    await criarMundo(page, 'fotos-gola', 'noite-das-fantasias', {}, 1337);
    await page.goto('/?mundo=fotos-gola&escala=1');
    await page.waitForFunction(() => window.__brumaluz?.ready === true, undefined, { timeout: 240_000 });
    await page.evaluate(() => {
      document.querySelector<HTMLElement>('.entrada')?.setAttribute('hidden', '');
      const e = window.__brumaluz!;
      e.pausarDia = true;
      e.hora = 0.7;
      e.definirClima?.('limpo');
      const w = window as unknown as { __camFixa: { p: V3; a: V3 } | null };
      w.__camFixa = null;
      e.cenaBabylon!().onBeforeCameraRenderObservable.add((c) => {
        const f = w.__camFixa;
        if (!f) return;
        const cam = c as unknown as {
          position: { set(...a: number[]): void; clone(): { set(...a: number[]): unknown } };
          setTarget(v: unknown): void;
        };
        cam.position.set(...f.p);
        // (lista de depois da 027, 10 dez: as luzes dos premium, como as estrelas da capa, apagam
        // nos amigos a mais de 9,5 blocos da câmera do jogo, e a câmera do jogo fica com a criança,
        // longe da praça; a câmera da foto está perto: acesas, como no jogo)
        for (const m of c.getScene().meshes) if (m.material?.name.startsWith('premium-luz-')) m.isVisible = true;
        const alvo = cam.position.clone();
        alvo.set(...f.a);
        cam.setTarget(alvo);
        (c.getScene() as unknown as { setTransformMatrix(a: unknown, b: unknown): void }).setTransformMatrix(
          (c as unknown as { getViewMatrix(f: boolean): unknown }).getViewMatrix(true),
          (c as unknown as { getProjectionMatrix(f: boolean): unknown }).getProjectionMatrix(true),
        );
      });
    });
    await page.addStyleTag({ content: '.toast-area, .dica-mira { display: none !important; }' });
    await page.waitForTimeout(10_000);
    mkdirSync(pasta, { recursive: true });
    const base = await page.evaluate(() => {
      const b = window.__brumaluz!.baile!()!;
      return { x: b.nascimento.x, z: b.nascimento.z, y: b.h + 1 };
    });
    const z = base.z + 6;
    await page.evaluate(({ x, z }) => window.__brumaluz!.teleportar!(x, z), { x: base.x - 16, z });
    await page.waitForTimeout(8000);
    // (`GOLA_QUEM=capas`: as três capas que ficaram de fora, andando: a capa de estrelas da
    // lojinha, a capa curta da bruxinha e a da realeza, que só o príncipe usa)
    const capas = [
      { id: 'capa-estrelas-andando', aparencia: { corpo: 'feminino', cabeloEstilo: 5, pele: 0, premium: { costas: 'capa-estrelas' } }, vel: 3.2, correndo: false },
      { id: 'bruxinha-andando', aparencia: { corpo: 'feminino', cabeloEstilo: 5, pele: 2, fantasia: { id: 'bruxinha-festa', cor: 0 } }, vel: 3.2, correndo: false },
      { id: 'principe-andando', aparencia: { corpo: 'masculino', cabeloEstilo: 3, pele: 1, fantasia: { id: 'realeza-estrelas', cor: 0 } }, vel: 3.2, correndo: false },
      // (lista de depois da 027: o cachecol por cima da capa de estrelas, como se veste de verdade)
      { id: 'cachecol-e-capa-andando', aparencia: { corpo: 'masculino', cabeloEstilo: 0, pele: 2, acessorio: 'cachecol', premium: { costas: 'capa-estrelas' } }, vel: 3.2, correndo: false },
    ];
    const quem = process.env.GOLA_QUEM === 'capas' ? capas : [
      { id: 'vampirinha-andando', aparencia: { corpo: 'feminino', cabeloEstilo: 5, pele: 1, fantasia: { id: 'vampirinho-festa', cor: 0 } }, vel: 3.2, correndo: false },
      { id: 'vampirinho-correndo', aparencia: { corpo: 'masculino', cabeloEstilo: 0, pele: 2, fantasia: { id: 'vampirinho-festa', cor: 0 } }, vel: 6, correndo: true },
      { id: 'heroi-correndo', aparencia: { corpo: 'masculino', cabeloEstilo: 0, pele: 0, fantasia: { id: 'heroi-relampago', cor: 0 } }, vel: 6, correndo: true },
    ];
    // (cada um longe dos outros, andando para o −z de verdade: o boneco de amigo só anda quando
    // ele muda de lugar. A cada quadro, o lugar vem do relógio desde a última volta ao começo, e
    // a câmera vai junto com quem está na foto: `__golaCam`, o desvio da câmera e do alvo)
    // (lista de depois da 027, 10 dez: cada um numa raia sem peça do chão. Na do príncipe havia uma
    // abóbora, e o amigo de mentirinha, posto pelo teste sem física, passava por dentro dela; no
    // jogo a abóbora é sólida. A raia anda de meio em meio bloco até ficar a 1,3 de toda abóbora
    // do chão no trecho que ele anda nas tomadas, uns 16 blocos, e longe da abóbora gigante, que
    // tapava a câmera. Na 2ª olhada (revisor de 10 dez): de três quartos, a abóbora logo atrás dele
    // parecia atravessada, e a câmera de lado entrava num banco; agora a abóbora fica a 2 blocos, e
    // as raias das câmeras, ao lado dele, também desviam das peças do chão)
    const pecas = await page.evaluate(() =>
      window
        .__brumaluz!.baile!()!
        .pecas.filter((p) => !p.ate)
        .map((p) => [p.x, p.z, p.tipo === 'abobora' ? 2 : p.tipo === 'abobora-gigante' ? (p.n ?? 6) / 2 + 1 : 0.9, p.tipo === 'abobora-gigante'] as [number, number, number, boolean]),
    );
    // (3ª olhada, 10 dez: de costas, a abóbora gigante lá longe, no rumo da câmera, ficava em volta
    // da cabeça dele, como se ele estivesse dentro dela; e de três quartos, a câmera olha para trás
    // dele. A gigante conta pela linha de cada câmera, que passa por ele e segue adiante: o centro
    // dela fica a mais do raio e 1,5 bloco dessa linha, até 40 blocos. As outras abóboras contam
    // também até 6 blocos atrás)
    const naConta = ([, pz, r, gig]: [number, number, number, boolean], z0: number, vel: number) =>
      gig || (pz <= z0 + 6 + r && pz >= z0 - vel * 2.2 - 2 * kRaia - r - 1);
    const kRaia = tela === 'empe' ? 1.5 : 1;
    // (as câmeras de lado e de três quartos andam do lado −x dele: `tomadas`, abaixo)
    const cameras = [2.6 * kRaia, 1.9 * kRaia];
    // (o lugar de cada câmera, em x e z, em volta dele, como nas `tomadas`)
    const olhos: Array<[number, number]> = [[-2.6 * kRaia, 0], [-1.9 * kRaia, -1.9 * kRaia], [-1.7 * kRaia, 2.0 * kRaia]];
    const longeDaLinha = (px: number, pz: number, r: number, x: number, z0: number, vel: number) => {
      let pior = 99;
      // (as fotos saem de 0,7 a uns 2,2 s depois da volta ao começo)
      for (let s = 0.6; s <= 2.4; s += 0.3)
        for (const [cx, cz] of olhos) {
          const bz = z0 - vel * s;
          const n = Math.hypot(cx, cz);
          const ux = -cx / n;
          const uz = -cz / n;
          const t = (px - x) * ux + (pz - bz) * uz;
          if (t > 40) continue;
          const d = t > 0 ? Math.abs((px - x) * uz - (pz - bz) * ux) : Math.hypot(px - x, pz - bz);
          pior = Math.min(pior, d - r - 1.5);
        }
      return pior;
    };
    // (a folga da raia: o quanto a peça mais perto passa da conta dela, no trecho que ele anda
    // durante uma tomada (uns 2,2 s); a primeira raia com folga em toda peça, a mais perto da de
    // antes, e cada um pode também começar uns blocos antes ou depois; se nenhuma tiver, a de mais
    // folga)
    const folga = (x: number, z0: number, vel: number) =>
      Math.min(
        ...pecas
          .filter((p) => naConta(p, z0, vel))
          // (o banco tem 2 blocos de comprido: 1,2 de folga nas raias das câmeras)
          .map(([px, pz, r, gig]) =>
            gig
              ? longeDaLinha(px, pz, r, x, z0, vel)
              : Math.min(Math.abs(px - x) - r, ...cameras.map((c) => Math.abs(px - (x - c)) - Math.max(r, 1.2))),
          ),
        9,
      );
    // (e longe das raias dos que já escolheram, 4 blocos: na 3ª olhada, dois caíram na mesma raia e
    // as fotos saíram com os dois bonecos um dentro do outro)
    const raiasTomadas: number[] = [];
    const raiaLivre = (x0: number, vel: number) => {
      let melhor = { x: x0, z };
      const livre = (x: number) => raiasTomadas.every((t) => Math.abs(t - x) >= 4);
      for (const z0 of [z, z - 4, z + 4, z - 8, z + 8, z - 12, z + 12])
        for (let d = 0; d <= 12; d += 0.5)
          for (const x of d === 0 ? [x0] : [x0 + d, x0 - d]) {
            if (!livre(x)) continue;
            if (folga(x, z0, vel) > 0) return { x, z: z0 };
            if (!livre(melhor.x) || folga(x, z0, vel) > folga(melhor.x, melhor.z, vel)) melhor = { x, z: z0 };
          }
      return melhor;
    };
    const lista = quem.map((q, i) => {
      const r = raiaLivre(base.x - 6 + i * 6, q.vel);
      raiasTomadas.push(r.x);
      return { ...q, ...r, y: base.y, yaw: Math.PI };
    });
    // (as abóboras mais perto de cada um, para conferir a conta no registro)
    for (const l of lista)
      console.log(
        `PERTO ${l.id}: ${pecas
          .filter(([px, pz]) => Math.abs(px - l.x) < 4 && pz < l.z + 8 && pz > l.z - 16)
          .map(([px, pz, r]) => `(${(px - l.x).toFixed(1)}, ${(pz - l.z).toFixed(1)}, r ${r})`)
          .join(' ')}`,
      );
    console.log(
      `RAIAS ${tela}: ${lista.map((l, i) => `${l.id} ${(l.x - (base.x - 6 + i * 6)).toFixed(1)}/${(l.z - z).toFixed(0)} (folga ${folga(l.x, l.z, l.vel).toFixed(2)})`).join(', ')}`,
    );
    await page.evaluate((l) => {
      const w = window as unknown as {
        __golaT0: number;
        __golaCam: { i: number; p: V3; a: V3 } | null;
        __camFixa: { p: V3; a: V3 } | null;
      };
      w.__golaT0 = performance.now();
      w.__golaCam = null;
      const e = window.__brumaluz!;
      e.cenaBabylon!().onBeforeRenderObservable.add(() => {
        const s = (performance.now() - w.__golaT0) / 1000;
        const agora = l.map((a) => ({ ...a, z: a.z - a.vel * s }));
        e.amigosDeTeste!(agora);
        const c = w.__golaCam;
        if (c) {
          const q = agora[c.i];
          w.__camFixa = { p: [q.x + c.p[0], q.y + c.p[1], q.z + c.p[2]], a: [q.x + c.a[0], q.y + c.a[1], q.z + c.a[2]] };
        }
      });
    }, lista);
    await page.waitForTimeout(3000);
    await page.evaluate(() => {
      for (const el of Array.from(document.querySelectorAll<HTMLElement>('.rotulo-amigo'))) el.style.display = 'none';
      const cena = document.getElementById('cena')!;
      for (const el of Array.from(document.body.querySelectorAll<HTMLElement>('*')))
        if (el !== cena && !el.contains(cena)) el.style.visibility = 'hidden';
    });
    // (em pé, a tela é estreita: a câmera um tico mais longe; os desvios são de quem está na foto)
    const k = tela === 'empe' ? 1.5 : 1;
    for (const i of lista.keys()) {
      const tomadas: Array<[string, V3, V3]> = [
        ['lado', [-2.6 * k, 1.3, 0], [0, 1.2, 0]],
        ['tres-quartos', [-1.9 * k, 1.5, -1.9 * k], [0, 1.2, 0]],
        ['costas', [-1.7 * k, 1.7, 2.0 * k], [0, 1.25, 0]],
      ];
      for (const [t, p, a] of tomadas) {
        // (volta ao começo da praça a cada tomada, e espera o passo pegar o ritmo)
        await page.evaluate(({ i, p, a }) => {
          const w = window as unknown as { __golaT0: number; __golaCam: { i: number; p: V3; a: V3 } | null };
          w.__golaT0 = performance.now();
          w.__golaCam = { i, p, a };
        }, { i, p, a });
        await page.waitForTimeout(700);
        // (uma rajada: a passada leva perto de meio segundo, e os quadros caem em pontos dela)
        for (let n = 1; n <= 5; n++) {
          await page.screenshot({ path: `${pasta}/${quem[i].id}-${t}-${n}-${tela}.jpg`, type: 'jpeg', quality: 86 });
          await page.waitForTimeout(90);
        }
      }
    }
    await page.context().close();
  }
});
