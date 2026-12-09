/**
 * O toque nas peças da Noite das Fantasias (spec 027, parte 1): a abóbora gigante pisca os olhos
 * e dá uma risadinha; a porta fechada da Loja, do Castelinho, da Casa da Vovó e das casinhas
 * balança e brilha, sem abrir (a regra da Vila: nada de placa de "em breve"). É desenho só da tela
 * de quem tocou: nenhum estado novo no núcleo.
 *
 * O dedo vale perto da peça (o toque generoso da Vila Neon): a abóbora a até 16 blocos e as
 * portas a até 6, e o dedo a até 60 px do ponto da peça na tela (80 px de alvo, a regra da 031).
 */
import type { EstadoDepuracao } from '../../render/cena';
import { tocarSomInterface } from '../../audio/somInterface';
import { balcoesDoBaile, MAX_POR_LANCHE } from '../../jogo/compra';
import { DESENHOS } from '../../art/itens';
import { boaParaDica, carinhaNaTela, criarDicaToque, maoBoaParaDica } from './dicaToque';
import type { AlmaUi } from './index';
import {
  MISSOES_BAILE,
  M_ABOBORA,
  M_LULU,
  M_TUFINHO,
  USOS_ABOBORA,
  passoDaLulu,
  passoEmOrdem,
  pontosDasMissoes,
  ALCANCE_CABIDE,
  ALCANCE_ORGAO,
  ALCANCE_PARTE2,
  M_BANDA,
  M_DESFILE,
  M_POCAO,
  USOS_BANDA,
  USOS_POCAO,
} from '../../jogo/baile';
import { caminhoDaTorre, lugarNaTorre, pertoDoPeDaTorre, SUBIDA_TORRE } from '../../jogo/torreBaile';
import { ALCANCE_PORTA_VASSOURAS } from '../../jogo/vassoura';
import { M_TCHAU } from '../../jogo/arcosBaile';
import { ALCANCE_ESTACAO, PORTAL_TREM, distanciaDaEstacao } from '../../jogo/tremBaile';
import { BALANCO_BAILE, CARROSSEL_BAILE, PASSEIOS_BAILE, brinquedoDoBaile } from '../../jogo/passeiosBaile';

/**
 * T34: o toque na estação do trem vale até este tanto antes do alcance do núcleo (a criança anda
 * enquanto o pedido viaja: na beira, o núcleo recusaria).
 */
const FOLGA_ESTACAO = 0.3;

const RAIO_TOQUE = 60;
/**
 * Parte 2: o cartão da n6 espera o "blub" e as estrelinhas da poção (ms); o da n7 e o da n8, a
 * festa do palco acabar, no máximo `MAX_ESPERA_FESTA` (a missão já foi dada pelo núcleo: só a
 * tela espera); se a festa não aparece em `FESTA_APARECE`, o cartão vem logo.
 */
export const ESPERA_POCAO = 1500;
export const MAX_ESPERA_FESTA = 15_000;
const FESTA_APARECE = 4000;

/** Resolve quando a festa do palco desta tela acaba (ou não vem, ou passa do máximo). */
function esperarFestaDoPalco(e: EstadoDepuracao): Promise<void> {
  const t0 = performance.now();
  let viu = false;
  return new Promise((ok) => {
    const olhar = () => {
      const agora = performance.now() - t0;
      const f = e.festaDoPalco?.() ?? null;
      if (f) viu = true;
      if ((viu && !f) || (!viu && agora > FESTA_APARECE) || agora > MAX_ESPERA_FESTA) ok();
      else setTimeout(olhar, 150);
    };
    olhar();
  });
}
/** Até onde (blocos) a dica de comprar aparece, e quanto a criança se afasta para ela voltar. */
const PERTO_DA_DICA = 3.6;
const LONGE_DA_DICA = 6;
/**
 * T36 (n10): por quanto tempo (ms) a mãozinha do tchau espera onde estava com o fantasminha tapado
 * ou fora da tela (um quadro tapado por um poste não a faz piscar); depois disso ela some.
 */
const ESPERA_DA_MAO = 400;
/** Portão visual da parte 3 (a n10): por quanto tempo (ms) ele fica à vista antes de a mão chegar. */
const FIRME_PARA_MAO = 450;

/** O desenho do item (o mesmo da barrinha, 16 × 16) como figura da dica. */
function figuraDoItem(id: string): string {
  const d = DESENHOS[id];
  if (!d) return '';
  let r = '';
  d.linhas.forEach((linha, y) =>
    [...linha].forEach((ch, x) => {
      const cor = d.paleta[ch];
      if (cor) r += `<rect x="${x}" y="${y}" width="1.04" height="1.04" fill="${cor}"/>`;
    }),
  );
  return `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
}

export function ligarBaile(e: EstadoDepuracao, ui?: AlmaUi): void {
  const plano = e.baile?.();
  if (!plano) return;
  // parte 2: a festa do palco é a recompensa e o cartão vem depois, como fechamento (o caldeirão
  // espera o "blub"; o desfile e o show, a festa acabar)
  ui?.festas.definirEsperaDaMissao((id) => {
    if (id === M_POCAO) return new Promise<void>((ok) => setTimeout(ok, ESPERA_POCAO));
    if (id === M_DESFILE || id === M_BANDA) return esperarFestaDoPalco(e);
    return null;
  });
  // T18: as missões abertas e os lugares já vistos de cada uma (a vista da alma)
  const pontos = pontosDasMissoes(plano);
  const aberta = (id: string) => !!ui?.vista()?.abertas.some((a) => a.id === id);
  const usosDe = (id: string) => ui?.vista()?.abertas.find((a) => a.id === id)?.usos ?? [];
  const tela = (x: number, y: number, z: number) => e.telaDoPonto?.(x, y, z) ?? null;
  // parte 2 (portão visual): com a n6 aberta, a dica de comer cala; perto do caldeirão, com as três
  // frutas, ela vira a de pôr no caldeirão (o mesmo ponto do toque dele)
  // (t32: e continua calada depois que a poção sai, até a criança se afastar do caldeirão: a n6
  // fechava no "blub" e a dica de comer a uva voltava em cima dela, no blub e na poção)
  let n6Perto = false;
  e.dicaCaldeirao = () => {
    const pes = e.jogadorPes?.();
    const [kx, ky, kz] = plano.dentro.caldeirao;
    const perto = !!pes && Math.hypot(pes[0] - kx, pes[2] - kz) <= ALCANCE_PARTE2.caldeirao + 1;
    if (!perto) n6Perto = false;
    if (!aberta(M_POCAO)) return n6Perto ? 'calar' : null;
    // (t33, decisão do orquestrador: com a n6 aberta, a dica de comer cala a missão inteira, na
    // parreira, na hortelã e na macieira também: ela tapava a criança colhendo; volta quando a n6
    // fecha)
    if (!perto) return 'calar';
    n6Perto = true;
    const usos = usosDe(M_POCAO);
    if (!USOS_POCAO.slice(0, 3).every((u) => usos.includes(u)) || usos.includes(USOS_POCAO[3])) return 'calar';
    // (a mãozinha no caldeirão; o balão sobe acima da beira dele, para não tapar o caldeirão)
    // (t36: na beira do caldeirão do lado de fora, longe da criança na tela: a mãozinha, que fica
    // embaixo da ponta do dedo, caía em cima do boneco)
    // (t38: na barriga do panelão, que fica dentro da boca da lareira, uns 0,7 para o fundo do
    // ponto do toque: ali, a ponta do dedo caía no chão da frente, nas pernas da criança)
    const [px, pz] = [kx, kz - 0.7];
    const meio = tela(px, ky + 0.8, pz);
    const crianca = pes ? tela(pes[0], pes[1] + 1, pes[2]) : null;
    const lados = [
      [0.4, 0],
      [-0.4, 0],
      [0, 0.4],
      [0, -0.4],
    ].map(([dx, dz]) => tela(px + dx, ky + 0.75, pz + dz));
    const t =
      crianca && meio
        ? lados.reduce<{ x: number; y: number } | null>(
            // (só os pontos bem dentro da tela: na beira, a dica não aparece)
            (m, q) =>
              q && q.x > 80 && q.x < innerWidth - 80 && (!m || Math.abs(q.x - crianca.x) > Math.abs(m.x - crianca.x)) ? q : m,
            meio,
          )
        : meio;
    if (!t) return 'calar';
    const beira = tela(px, ky + 1.5, pz);
    return { x: t.x, y: t.y, balaoEm: beira ? beira.y - 6 : undefined };
  };
  // (t34: perto do caldeirão com as três frutas, a câmera vira de lado e o caldeirão aparece ao lado
  // da criança: de trás dela, ele ficava atrás da cabeça)
  // (t36: e continua no blub e na poção, até a criança sair de perto: a n6 fecha no blub, e a câmera
  // virava para o outro lado bem na hora da festa do caldeirão)
  let focoPerto = false;
  e.focoCaldeirao = () => {
    const pes = e.jogadorPes?.();
    const [kx, , kz] = plano.dentro.caldeirao;
    if (!pes || Math.hypot(pes[0] - kx, pes[2] - kz) > ALCANCE_PARTE2.caldeirao + 1) {
      focoPerto = false;
      return false;
    }
    if (focoPerto) return true;
    if (!aberta(M_POCAO)) return false;
    const usos = usosDe(M_POCAO);
    focoPerto = USOS_POCAO.slice(0, 3).every((u) => usos.includes(u)) && !usos.includes(USOS_POCAO[3]);
    return focoPerto;
  };
  // (t35: perto da macieira, com a n6 aberta e a maçã ainda por colher, a câmera olha a copa de fora)
  e.focoMacieira = () => {
    if (!aberta(M_POCAO) || usosDe(M_POCAO).includes(USOS_POCAO[2])) return false;
    const pes = e.jogadorPes?.();
    const [mx, , mz] = plano.dentro.macieira;
    return !!pes && Math.hypot(pes[0] - mx, pes[2] - mz) <= ALCANCE_PARTE2.fruta;
  };
  // T14: os lugares de comprar (a mesma lista do núcleo, na mesma ordem)
  const balcoes = balcoesDoBaile(plano);
  let tocouParaComprar = -Infinity;
  const tem = (item: string): number => {
    const inv = e.inventario;
    if (!inv) return 0;
    let n = 0;
    for (let i = 0; i < 36; i++) {
      const s = inv.obter(i);
      if (s?.item === item) n += s.qtd;
    }
    return n;
  };
  const noJogo = () => {
    const b = document.body;
    return !b.dataset.overlay && !b.classList.contains('modo-foto') && !b.classList.contains('tela-titulo');
  };

  // T14: a dica de comprar (a da 032): perto do balcão, a mãozinha toca no docinho e o
  // balãozinho mostra o desenho dele e "Toque para comprar". Some no meio da entrega e só volta
  // quando a criança se afasta.
  const dica = criarDicaToque();
  const comprando = () => !!e.baileCompras?.estado().some((q) => q.quem === e.voce);
  let usada: { i: number } | null = null;
  let pertoDe: { i: number; desde: number } | null = null;
  /** T36 (n10): onde a mãozinha do tchau ficou nesta passagem (a volta `vez`). */
  let maoDoTchau: { vez: number; t: { x: number; y: number }; em: number } | null = null;
  /** Desde quando ele está à vista, sem parar, num lugar bom para a mão (ms). */
  let vistoDesde: number | null = null;
  const dicaDeComprar = () => {
    // T36 (n10): sentada no trem, na passagem do túnel, com a n10 aberta e o tchau desta volta
    // ainda por dar: a mãozinha toca no fantasminha (sem palavras; qualquer toque na tela vale).
    // Ela aparece quando o fantasminha mais perto está na tela e fica até a passagem acabar: o
    // fantasminha mais perto troca e sai da tela com o trem andando, e a mãozinha piscava 5 ou 6
    // vezes numa passagem; agora ela segue o fantasminha na tela e, fora dela, espera onde estava
    // (portão visual da parte 3: e nunca em cima do controle de andar, dos botões ou da barra; o
    // fantasminha é o da janelinha de dentro, que a câmera a bordo segue no meio da tela)
    // (portão visual da parte 3, a n10: e só com ele à vista. Chegando no túnel, ele ainda está
    // atrás da parede e do morro, e a mãozinha apontava para o nada; tapado ou fora da tela por
    // mais que `ESPERA_DA_MAO`, ela some, e volta quando ele aparece de novo)
    const tchau = aberta(M_TCHAU) && noJogo() ? e.baileTchau?.() : null;
    if (tchau && !tchau.contou) {
      const t = tela(tchau.ponto[0], tchau.ponto[1], tchau.ponto[2]);
      const agora = performance.now();
      // (e ela só chega com ele à vista por `FIRME_PARA_MAO` seguidos: deitado, entrando no túnel,
      // ele aparecia um instante pela boca do túnel e sumia atrás da parede, e a mão piscava)
      // (portão visual da parte 3, 2ª rodada: e só com a carinha grande na tela, `CARINHA_NA_TELA`:
      // longe, a mão apontava para um fantasminha de 16 px e o aceno de volta não se via. O tempo à
      // vista conta desde que ele aparece inteiro na tela, ainda pequeno: deitado, a passagem acaba
      // logo depois de a carinha ficar grande, e a mão só piscava no fim)
      const visto = !!t && tchau.aVista;
      // (3ª revisão: na tela grande, maior, `carinhaNaTela`)
      const boa = visto && tchau.largura >= carinhaNaTela(innerWidth, innerHeight) && maoBoaParaDica(t, innerWidth, innerHeight);
      const mostrando = maoDoTchau?.vez === tchau.vez && agora - maoDoTchau.em <= ESPERA_DA_MAO;
      vistoDesde = visto ? (vistoDesde ?? agora) : null;
      if (t && boa && (mostrando || agora - (vistoDesde ?? agora) >= FIRME_PARA_MAO)) maoDoTchau = { vez: tchau.vez, t, em: agora };
      if (maoDoTchau?.vez === tchau.vez && agora - maoDoTchau.em <= ESPERA_DA_MAO)
        return dica.mostrar({ chave: 'tchau', t: maoDoTchau.t, figura: '', texto: '', semBalao: true });
    } else {
      maoDoTchau = null;
      vistoDesde = null;
    }
    const pes = e.jogadorPes?.();
    if (!pes || !noJogo() || comprando()) {
      pertoDe = null;
      return dica.mostrar(null);
    }
    const dist = (i: number) => Math.hypot(pes[0] - balcoes[i].p[0], pes[2] - balcoes[i].p[2]);
    if (usada && dist(usada.i) > LONGE_DA_DICA) usada = null;
    let i = -1;
    // (portão da T24: com a n4 aberta, a horta é da missão; o "Toque para comprar" da uva na
    // bancada aparecia junto da mãozinha das carinhas, na mesma mesa. Comprar ali continua
    // valendo no toque; só a dica espera a n4 acabar)
    balcoes.forEach((b, k) => {
      if (k === usada?.i || tem(b.item) >= MAX_POR_LANCHE || dist(k) > PERTO_DA_DICA) return;
      if (b.barraca === 'horta' && aberta('n4')) return;
      if (i < 0 || dist(k) < dist(i)) i = k;
    });
    const agora = performance.now() / 1000;
    if (i < 0) {
      pertoDe = null;
      return dica.mostrar(null);
    }
    if (pertoDe?.i !== i) pertoDe = { i, desde: agora };
    const b = balcoes[i];
    const t = tela(b.p[0], b.p[1], b.p[2]);
    if (!t || agora - pertoDe.desde < 0.5 || !boaParaDica(t, innerWidth, innerHeight)) return dica.mostrar(null);
    dica.mostrar({ chave: b.chave, t, figura: figuraDoItem(b.item), texto: 'Toque para comprar' });
  };
  e.cenaBabylon?.().onBeforeRenderObservable.add(dicaDeComprar);

  // ---------------------------------------------------------------- a torre do castelinho
  // Conserto da torre (decisão do dono, 29 nov): a escada e o escorregador são só desenho, sem
  // colisão, e a criança que andava até a escada atravessava os degraus.
  // - **O toque:** vale nos pontos da escada inteira e do vão (a subida do trilho, de meio em meio
  //   segundo, um pouco acima dos pés), com o alcance do núcleo.
  // - **Entrou no vão, sobe:** andando para dentro do vão ou do poço, o mesmo comando do toque,
  //   uma vez por entrada (de novo só depois de sair), nunca no passeio nem logo ao acabar.
  const caminhoTorre = caminhoDaTorre(plano);
  const pontosDaEscada: [number, number, number][] = [];
  for (let f = 0; f <= SUBIDA_TORRE; f += 0.5) {
    const l = lugarNaTorre(caminhoTorre, f);
    pontosDaEscada.push([l.x, l.y + 0.6, l.z]);
  }
  const torre = plano.dentro.torre;
  const poco = plano.dentro.torreDentro;
  /** O vão da sala para a escada e o poço (as células, mundo). */
  const noVao = (x: number, y: number, z: number) => {
    const fx = Math.floor(x);
    const fz = Math.floor(z);
    return (
      fx >= Math.min(poco.porta[0], poco.x0) &&
      fx <= poco.x1 &&
      fz >= poco.z0 &&
      fz <= poco.z1 &&
      y >= torre.pe[1] - 0.5 &&
      y <= torre.piso + 1.5
    );
  };
  /** Pode subir ao entrar (sai do vão para valer de novo). */
  let armada = true;
  /** Quando o último passeio acabou (s da tela): logo depois, nada de subir de novo. */
  let passeioAcabouEm = -Infinity;
  let noPasseio = false;
  e.cenaBabylon?.().onBeforeRenderObservable.add(() => {
    const pes = e.jogadorPes?.();
    if (!pes) return;
    const agora = performance.now() / 1000;
    const passeio = !!e.baileDentro?.passeio();
    if (noPasseio && !passeio) passeioAcabouEm = agora;
    noPasseio = passeio;
    const dentroDoVao = noVao(pes[0], pes[1], pes[2]);
    if (!dentroDoVao) {
      armada = true;
      return;
    }
    if (!armada || passeio || agora - passeioAcabouEm < 2 || !noJogo()) return;
    if (!pertoDoPeDaTorre(plano, pes[0], pes[1], pes[2])) return;
    armada = false;
    e.baileDentro?.torre();
  });
  e.dicaBaile = () => dica.estado();

  window.addEventListener(
    'pointerdown',
    (ev) => {
      const alvo = ev.target as HTMLElement | null;
      if (alvo?.closest?.('button, .alma-fundo, .roleta, .barra, .joystick, .menu-hud, .controle-toque'))
        return;
      if (!noJogo()) return;
      const preso = !!document.pointerLockElement;
      const x = preso ? innerWidth / 2 : ev.clientX;
      const y = preso ? innerHeight / 2 : ev.clientY;
      const pes = e.jogadorPes?.();
      if (!pes) return;
      const perto = (px: number, pz: number, r: number) => Math.hypot(pes[0] - px, pes[2] - pz) <= r;
      let melhor: { d: number; f: () => void } | null = null;
      const conferir = (px: number, py: number, pz: number, r: number, f: () => void) => {
        if (!perto(px, pz, r)) return;
        const t = tela(px, py, pz);
        if (!t) return;
        const d = Math.hypot(t.x - x, t.y - y);
        if (d <= RAIO_TOQUE && (!melhor || d < melhor.d)) melhor = { d, f };
      };
      const a = plano.pontos.abobora;
      // o rosto da abóbora (o meio da cara, na frente da casca) e o meio do corpo
      conferir(a.x, a.y + 0.45 * a.lado, a.z + 0.5 * a.lado, 16, () => e.baileToque?.({ a: 'abobora' }));
      conferir(a.x, a.y + 0.3 * a.lado, a.z + 0.45 * a.lado, 16, () => e.baileToque?.({ a: 'abobora' }));
      const portasDaTela = e.bailePortas?.() ?? [];
      /** A porta da tela que é a da rua `i` (a de campainha), ou -1. */
      const daRua = (q: { x: number; z: number }) =>
        pontos.portas.findIndex(([px, , pz]) => Math.hypot(q.x - px, q.z - pz) < 1.6);
      // (as portas da loja e do castelinho só balançam; as da rua tocam a campainha, abaixo)
      portasDaTela.forEach((p, i) => {
        if (daRua(p) < 0) conferir(p.x, p.y, p.z, 6, () => e.baileToque?.({ a: 'porta', i }));
      });
      // T18: as missões. A campainha de cada porta da rua (a porta balança na tela, e o núcleo
      // abre e dá o doce), as lanternas do bosque, a Lulu escondida no passo da criança, o
      // canteiro marcado, as carinhas da bancada, a porta da Vovó, o Tufinho e a parreirinha
      const pm = pontos;
      // (no passo do lampião, o toque na porta da Vovó é o lampião, não a campainha)
      const passoLampiao = aberta(M_ABOBORA) && passoEmOrdem(USOS_ABOBORA, usosDe(M_ABOBORA)) === 2;
      pm.portas.forEach(([px, py, pz], i) => {
        if (passoLampiao && plano.pontos.portas[i].vovo) return;
        // (a porta abre na hora, pela previsão; o núcleo confirma e o doce vem)
        conferir(px, py, pz, MISSOES_BAILE.campainha - 0.5, () => e.baileMissao?.({ a: 'campainha', i }));
      });
      pm.lanternas.forEach(([lx, ly, lz], i) =>
        conferir(lx, ly, lz, MISSOES_BAILE.lanterna - 0.5, () => e.baileMissao?.({ a: 'lanterna', i })),
      );
      if (aberta(M_LULU)) {
        const l = pm.lulu[passoDaLulu(usosDe(M_LULU))];
        if (l) conferir(l[0], l[1], l[2], MISSOES_BAILE.lulu - 0.5, () => e.baileMissao?.({ a: 'lulu' }));
      }
      if (aberta(M_ABOBORA)) {
        const passo = passoEmOrdem(USOS_ABOBORA, usosDe(M_ABOBORA));
        if (passo === 0) conferir(...pm.canteiro, MISSOES_BAILE.canteiro - 0.5, () => e.baileMissao?.({ a: 'horta' }));
        if (passo === 1)
          pm.carinhas.forEach(([cx, cy, cz], c) =>
            conferir(cx, cy, cz, MISSOES_BAILE.bancada - 0.5, () => e.baileMissao?.({ a: 'carinha', c })),
          );
        if (passo === 2) conferir(...pm.porta, MISSOES_BAILE.porta - 0.5, () => e.baileMissao?.({ a: 'lampiao' }));
      }
      // T21: na tela, o dedo vai no Tufinho desenhado (na horta ele passeia em volta do lugar dele);
      // o perto continua medido do lugar dele, como no núcleo
      const gato = e.tufinhoOnde?.();
      const v = aberta(M_TUFINHO) ? e.baileEstado?.() : null;
      const naHorta = !!v && (v.tc ? v.tc === 'horta' : v.tf.o === 'horta');
      if (naHorta && perto(pm.tufinho[0], pm.tufinho[2], MISSOES_BAILE.tufinho - 0.5)) {
        const t = gato ? tela(gato.x, gato.y + 0.3, gato.z) : tela(...pm.tufinho);
        const d = t ? Math.hypot(t.x - x, t.y - y) : Infinity;
        const m0 = melhor as { d: number } | null;
        if (d <= RAIO_TOQUE && (!m0 || d < m0.d)) melhor = { d, f: () => e.baileMissao?.({ a: 'tufinho' }) };
      }
      // e o carinho: tocado em qualquer outra hora (no banquinho, ou atrás de quem ele segue), ele
      // inclina a cabecinha e ronrona (desenho e som só desta tela)
      if (!naHorta && gato) conferir(gato.x, gato.y + 0.3, gato.z, 5, () => e.baileToque?.({ a: 'tufinho' }));
      conferir(...pm.parreira, MISSOES_BAILE.parreira - 0.5, () => e.baileMissao?.({ a: 'uva' }));
      // parte 3 (T32): o porta-vassouras da varanda da Vovó: um toque pega a vassoura-patinete,
      // outro devolve (só do aparelho, como o skate da Vila; o núcleo recebe a aparência)
      const [vx, vy, vz] = plano.pontos.portaVassouras;
      const vassoura = () => e.baileVassoura?.(!e.personagem?.aparencia().vassoura);
      conferir(vx, vy + 1.1, vz, ALCANCE_PORTA_VASSOURAS, vassoura);
      conferir(vx, vy + 0.45, vz, ALCANCE_PORTA_VASSOURAS, vassoura);
      // parte 2 (T27): o cabide de cada arara da loja veste a fantasia inteira (o núcleo confere e
      // responde; tocar de novo volta a de antes); o espelho mágico vira a câmera (só desenho)
      const dentro = plano.dentro;
      dentro.araras.forEach((a, i) =>
        conferir(a.x, a.y + 1.3, a.z, ALCANCE_CABIDE - 0.5, () => e.baileDentro?.cabide(i)),
      );
      const es = dentro.espelho;
      // (T29: o espelho também é o passo da n7: o núcleo confere)
      conferir(es.x, es.y + 1.9, es.z, 4, () => {
        e.baileToque?.({ a: 'espelho' });
        e.baileDentro?.tocar('espelho');
      });
      // (T29) a n6: a hortelã do canteiro, a maçã da macieira e o caldeirão da sala (mexer
      // sempre faz as bolhas; com as três frutas, sai o copo); a n8: os instrumentos (a cópia de
      // cada criança: some quando ela pega)
      const [hx, hy, hz] = plano.pontos.hortela;
      conferir(hx, hy + 0.4, hz, ALCANCE_PARTE2.fruta - 0.5, () => e.baileDentro?.tocar('hortela'));
      const [mx, my, mz] = dentro.macieira;
      conferir(mx, my + 3.2, mz, ALCANCE_PARTE2.fruta + 1, () => e.baileDentro?.tocar('maca'));
      const [kx, ky, kz] = dentro.caldeirao;
      conferir(kx, ky + 0.8, kz, ALCANCE_PARTE2.caldeirao - 0.5, () => e.baileDentro?.tocar('caldeirao'));
      const pegos = new Set(usosDe(M_BANDA));
      dentro.instrumentos.forEach((q, i) => {
        if (!pegos.has(USOS_BANDA[i]))
          conferir(q.x, q.y + 0.3, q.z, ALCANCE_PARTE2.instrumento - 0.5, () => e.baileDentro?.instrumento(i));
      });
      // (T28) o órgão: cada toque, a nota seguinte da musiquinha (todos na sala ouvem); os quadros
      // dos moradores: o pulinho e o brilho, só nesta tela (o rosto não segue a criança)
      const og = dentro.orgao;
      conferir(og.x, og.y + 1.1, og.z, ALCANCE_ORGAO - 0.5, () => e.baileDentro?.orgao());
      dentro.quadros.forEach((q, i) => conferir(q.x, q.y, q.z, 4, () => e.baileToque?.({ a: 'quadro', i })));
      // (T28) a escada no vão da sala do castelinho: um toque leva lá em cima e desce no
      // escorregador. (Conserto da torre, decisão do dono: o dedo vale em qualquer ponto da escada
      // e do vão, e o alcance é o mesmo do núcleo, 3 blocos do pé dela e até 1,5 de altura; antes,
      // um ponto só de 60 px, e de dentro do poço nenhum)
      if (!e.baileDentro?.passeio() && pertoDoPeDaTorre(plano, pes[0], pes[1], pes[2]))
        for (const [qx, qy, qz] of pontosDaEscada) conferir(qx, qy, qz, Infinity, () => e.baileDentro?.torre());
      // parte 3 (T34): na plataforma da estação, um toque no trem (em qualquer carro, onde ele
      // estiver) ou no arco da estação senta; com o trem fora, a criança espera na fila e entra
      // quando ele volta (o núcleo escolhe o lugar e confere o alcance)
      const trem = plano.passeios.trem;
      if (
        e.bailePasseios &&
        !e.bailePasseios.sentado() &&
        !e.baileDentro?.passeio() &&
        distanciaDaEstacao(trem, pes[0], pes[2]) <= ALCANCE_ESTACAO - FOLGA_ESTACAO
      ) {
        const sentar = () => e.bailePasseios?.sentar(PASSEIOS_BAILE.indexOf('trem'));
        const Y = trem.trilho.y;
        conferir(trem.portal.x, Y + 1.3, trem.portal.z, Infinity, sentar);
        conferir(trem.portal.x, Y + PORTAL_TREM.alto - 0.6, trem.portal.z, Infinity, sentar);
        const naTela = e.baileTrem?.();
        if (naTela?.visivel) for (const c of naTela.carros) conferir(c.x, c.y + 0.85, c.z, Infinity, sentar);
      }
      // T35: perto do carrossel de morcegos, um toque num morceguinho (onde ele estiver) ou no
      // mastro senta; perto do balanço de teia, um toque no balanço ou na viga (o núcleo escolhe
      // o lugar, do lado do amigo, e confere o alcance)
      const naTelaB = e.baileBrinquedos?.();
      if (e.bailePasseios && !e.bailePasseios.sentado() && !e.baileDentro?.passeio() && naTelaB) {
        const { carrossel, balanco } = plano.passeios;
        const alcance = (b: number) => {
          const br = brinquedoDoBaile(plano, b);
          return !!br && br.distancia(pes[0], pes[2]) <= br.alcance - FOLGA_ESTACAO;
        };
        if (naTelaB.carrossel.visivel && alcance(CARROSSEL_BAILE)) {
          const sentar = () => e.bailePasseios?.sentar(CARROSSEL_BAILE);
          for (const [x, y, z] of naTelaB.carrossel.morcegos) conferir(x, y + 0.05, z, Infinity, sentar);
          conferir(carrossel.x, carrossel.y + 1.4, carrossel.z, Infinity, sentar);
        }
        if (naTelaB.balanco.visivel && alcance(BALANCO_BAILE)) {
          const sentar = () => e.bailePasseios?.sentar(BALANCO_BAILE);
          const [ax, ay, az] = naTelaB.balanco.assento;
          conferir(ax, ay, az, Infinity, sentar);
          for (const [x, y, z] of naTelaB.balanco.lugares) conferir(x, y, z, Infinity, sentar);
          conferir(balanco.x, balanco.y + balanco.alto, balanco.z, Infinity, sentar);
        }
      }
      // T14: o docinho, a caneca ou a surpresa de uva no balcão: um toque e a entrega acontece
      // (com 3 do mesmo, ou no meio da entrega, quem vende só acena)
      balcoes.forEach((b, i) =>
        conferir(b.p[0], b.p[1], b.p[2], b.alcance, () => {
          const agora = performance.now();
          if (tem(b.item) >= MAX_POR_LANCHE || agora - tocouParaComprar < 2300) {
            e.baileCompras?.acenar(b.vendedora);
            return;
          }
          tocouParaComprar = agora;
          usada = { i };
          e.baileCompras?.comprar(i);
        }),
      );
      const m = melhor as { d: number; f: () => void } | null;
      if (!m) return;
      m.f();
      tocarSomInterface('plim');
      ev.stopImmediatePropagation();
      ev.preventDefault();
    },
    { capture: true },
  );
}
