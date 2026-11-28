/**
 * O lado de dentro dos três lugares da Noite das Fantasias na câmera (spec 027, parte 2): a
 * generalização do que a Casa anos 80 faz (`render/vila/casaNaCena.ts`), com a sala onde a
 * criança está (`dentroDoBaile`, puro, do plano):
 * - **o telhado some e a câmera sobe**: com a criança lá dentro, os blocos de cima do forro (o
 *   telhado e o beiral) e as paredes entre a câmera e a criança somem aos pedacinhos no desenho
 *   dos blocos, deixam de segurar a câmera e o dedo, e a câmera olha a sala de cima, como uma
 *   casinha de bonecas; na saída, tudo volta;
 * - **a câmera nunca dentro de parede**: com a criança lá dentro, a câmera fica dentro da sala
 *   (por cima, sem o telhado); o lado de fora das paredes segura;
 * - **a luz de dentro**: a luz do dia entra como lá fora (sem o telhado), e de noite a sala fica
 *   morna (a mesma conta do abajur da Casa anos 80).
 *
 * Só uma sala por vez usa os uniformes do desenho dos blocos (a criança está em uma só).
 */
import { dentroDoBaile, type PlanoBaile, type SalaBaile } from '../../world/noiteFantasias';
import type { PluginMundo } from '../materialMundo';
import { ABERTURA_NA_CASA } from '../vila/casaNaCena';
import { tapaACamera } from '../vila/casa';

/** A distância da câmera à criança lá dentro (blocos). */
const ZOOM_NA_SALA = 4.6;

/**
 * A inclinação da câmera lá dentro, mais de cima que na Casa anos 80: as salas daqui são
 * estreitas (a da Vovó tem 5 de fundo), e de lado a câmera saía da sala; de cima, ela fica em
 * cima da sala, como uma casinha de bonecas.
 */
const PITCH_NA_SALA = 0.95;
const PITCH_MINIMO_NA_SALA = 0.8;

/**
 * O telhado e as paredes somem (e voltam) de uma vez, num quadro: aos pedacinhos (o corte da Casa
 * anos 80), no meio do caminho eles viravam cacos e manchas com buracos para o céu.
 */
const DURA_CORTE = 0;
const VIRA = 2.4;
/** Até onde o corte do telhado vai além das paredes (o beiral). */
const BEIRAL = 2;
/** A parede do lado da câmera também sai quando a câmera chega a esta distância dela. */
const PERTO = 2.6;

export interface DepsDentroNaCena {
  plano: PlanoBaile;
  plugins: PluginMundo[];
  jogador: { x: number; y: number; z: number };
  camera: {
    yaw(): number;
    pitch(): number;
    apontar(yaw: number, pitch: number): void;
    mexeuEm(): number;
    zoom(): number;
    definirZoom(d: number): void;
    /** Onde o olho da câmera está agora (mundo). */
    olho?(): { x: number; y: number; z: number };
  };
  /** O corte nas malhas da sala (o forro e as paredes de `render/baile/dentro.ts`). */
  corte?(lugar: string | null, teto: number, paredes: readonly number[]): void;
  /** O passeio da torre agora (a criança subindo ou descendo), ou null. */
  naTorre?(): unknown;
  /** A 1ª pessoa da 037 (o espelho passa para a 3ª enquanto está virado e volta depois). */
  primeiraPessoa?: { ligada(): boolean; ligar(sim: boolean): void };
}

/** O espelho mágico: quanto tempo a câmera fica virada para a criança (s). */
export const DURA_ESPELHO = 3.5;
/** A inclinação da câmera no espelho: baixa, de frente para o rosto. */
const PITCH_ESPELHO = 0.1;
/** O passeio da torre: a câmera de fora, mais longe e mais baixa (3/4). */
const ZOOM_TORRE = 8;
const PITCH_TORRE = 0.45;
/** Na subida, por dentro do poço (com o corte): mais perto, a criança grande e a escada em volta. */
const ZOOM_SUBIDA = 4.2;
const PITCH_SUBIDA = 0.4;
/** A distância da câmera à criança no espelho (blocos). */
const ZOOM_ESPELHO = 2.3;
/** A festa do palco: a câmera de frente para o palco, longe o bastante para ele caber inteiro. */
const ZOOM_FESTA = 7;
const PITCH_FESTA = 0.3;

export function ligarDentroDoBaile(d: DepsDentroNaCena) {
  /** A sala de agora (a de dentro, ou a última, enquanto o corte volta). */
  let sala: SalaBaile | null = null;
  let lugar: string | null = null;
  let k = 0;
  const kParede = [0, 0, 0, 0];
  let naSala = false;
  let antes: { zoom: number; pitch: number } | null = null;
  let entrouEm = -Infinity;
  /**
   * O espelho: a câmera vira para a criança (o "reflexo"), passa da 1ª para a 3ª pessoa e volta
   * depois de `DURA_ESPELHO` (ou quando ela anda).
   */
  let espelho: { yaw: number; zoom: number; rosto: number; desde: number; volta: { yaw: number; pitch: number; zoom: number }; pes: [number, number]; primeira: boolean } | null = null;
  let agora = 0;
  let naTorreAntes = false;
  let subindo = false;
  let noPasseio = false;
  let voltaTorre: { yaw: number; pitch: number; zoom: number } | null = null;
  /** A festa do palco desta criança: o rumo da câmera (de frente para o palco), ou null. */
  let festa: number | null = null;
  /** A câmera de antes da festa (volta no fim dela, se a criança não mexeu). */
  let voltaFesta: { yaw: number; pitch: number; zoom: number; em: number } | null = null;
  /** A opacidade de cada morador lá dentro (some devagar e volta devagar). */
  const vultos = new Map<number, { a: number; em: number }>();

  /**
   * As quatro paredes da sala (sul, norte, oeste, leste): a fileira de blocos da parede e mais
   * uma do lado de fora (o toldinho da vitrine da loja, colado na parede, virava uma caixa na
   * frente da câmera).
   */
  const paredesDe = (s: SalaBaile) => [
    { x0: s.x0 - 2, z0: s.z0 - 2, x1: s.x1 + 2, z1: s.z0 - 1 },
    { x0: s.x0 - 2, z0: s.z1 + 1, x1: s.x1 + 2, z1: s.z1 + 2 },
    { x0: s.x0 - 2, z0: s.z0 - 2, x1: s.x0 - 1, z1: s.z1 + 2 },
    { x0: s.x1 + 1, z0: s.z0 - 2, x1: s.x1 + 2, z1: s.z1 + 2 },
  ];

  /** Os uniformes do desenho dos blocos para a sala `s` (uma vez, quando ela muda). */
  function usar(s: SalaBaile): void {
    for (const p of d.plugins) {
      p.casaDentro.set([s.x0 - 0.02, s.z0 - 0.02, s.x1 + 1.02, s.z1 + 1.02]);
      p.casaCorte.set([s.x0 - BEIRAL, s.z0 - BEIRAL, s.x1 + 1 + BEIRAL, s.z1 + 1 + BEIRAL]);
      // (a parede sai inteira, desde a primeira fileira: a vitrine de vidro da loja, embaixo, virava
      // uma caixa acesa na frente da câmera; a planta da sala fica desenhada pela meia-parede, que
      // é peça da sala)
      p.casaY[0] = s.y - 1 - 0.02;
      p.casaY[1] = s.teto;
      paredesDe(s).forEach((r, i) => p.casaParede.set([r.x0, r.z0, r.x1 + 1, r.z1 + 1], i * 4));
      // (a quinta parede, a do meio da Casa anos 80, não existe aqui)
      p.casaParede.set([1e9, 1e9, -1e9, -1e9], 16);
      p.casaParedeK[7] = 0;
    }
  }

  /** A célula é do telhado cortado ou de uma parede que sumiu (não segura a câmera nem o dedo)? */
  function cortado(x: number, y: number, z: number): boolean {
    const s = sala;
    if (!s || k <= 0.5) return false;
    if (y >= s.teto && x >= s.x0 - BEIRAL && x <= s.x1 + BEIRAL && z >= s.z0 - BEIRAL && z <= s.z1 + BEIRAL) return true;
    if (y < s.y || y >= s.teto) return false;
    const ps = paredesDe(s);
    for (let i = 0; i < 4; i++) {
      const r = ps[i];
      if (kParede[i] > 0.5 && x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return true;
    }
    return false;
  }

  /**
   * O que segura a câmera com a criança lá dentro: a câmera fica dentro da sala (por cima dela,
   * sem telhado), nunca do lado de fora das paredes. true segura, false não segura (o que sumiu),
   * undefined a conta de sempre.
   */
  function seguraCamera(x: number, y: number, z: number): boolean | undefined {
    // (no passeio da torre, a câmera fica de fora, solta: a parede da torre não a puxa para o poço)
    // (no espelho também: ela passa pelo espelho e pela parede dele, que somem)
    if (naTorreAntes || espelho) return false;
    const s = sala;
    if (!s || k <= 0.5) return undefined;
    // (até um bloco além do beiral: mais longe, a câmera via o avesso do telhado da varanda)
    const L = BEIRAL + 1;
    const naCaixa = x >= s.x0 - L && x <= s.x1 + L && z >= s.z0 - L && z <= s.z1 + L;
    if (!naCaixa || y < s.y) return undefined;
    const noMiolo = x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1;
    // (fora do miolo, segura só embaixo, até 2 blocos do chão: a câmera não sai da sala pelo pé da
    // parede; mais alto, por cima da parede que sumiu, ela pode ir, e olha a sala de cima, como uma
    // casinha de bonecas: nas salas estreitas, presa na parede, ela ficava colada na criança)
    // (portão da parte 2: a parede que sumiu não segura nem embaixo: na porta, o raio da câmera
    // passava baixo por ela e prendia a câmera nas costas da criança, que tomava a tela)
    if (!noMiolo) return cortado(x, y, z) ? false : y < s.y + 2;
    return cortado(x, y, z) ? false : undefined;
  }

  /** Quais paredes ficam entre a câmera e a criança (somem). */
  function paredesNaFrente(s: SalaBaile): boolean[] {
    const j = d.jogador;
    const yaw = d.camera.yaw();
    const atras = Math.cos(d.camera.pitch()) * d.camera.zoom() + 1.2;
    const cx = j.x - Math.sin(yaw) * atras;
    const cz = j.z - Math.cos(yaw) * atras;
    return [cz < s.z0 + PERTO, cz > s.z1 + 1 - PERTO, cx < s.x0 + PERTO, cx > s.x1 + 1 - PERTO];
  }

  return {
    cortado,
    seguraCamera,
    /** Está dentro de um dos três lugares agora? (o nome, ou null) */
    dentro: (): SalaBaile | null => (naSala ? sala : null),
    /** O campo de visão abre lá dentro (a sala inteira na tela). */
    // (portão da parte 2: só com a tela em pé; deitada, a lente aberta entortava as paredes em
    // funil e os quadros, e a sala já cabe na largura. Pelo formato da área visível)
    abertura: () => {
      const forma = typeof innerWidth === 'number' && innerHeight > 0 ? innerWidth / innerHeight : 0.5;
      const emPe = Math.max(0, Math.min(1, (1.25 - forma) / 0.6));
      return 1 + (ABERTURA_NA_CASA - 1) * k * emPe;
    },
    /** Testes: quanto o telhado e cada parede já sumiram, e o espelho. */
    estado: () => ({ k, paredes: [...kParede], dentro: naSala, yaw: d.camera.yaw(), pitch: d.camera.pitch(), espelho: espelho ? { yaw: espelho.yaw, desde: espelho.desde } : null }),
    /**
     * A opacidade de um morador (a Vovó na sala, o Dudu no castelinho): lá dentro, quem fica
     * colado na câmera ou entre ela e a criança vira um vulto (o chapéu da Vovó tomava um quarto
     * da tela do celular); fora, sempre inteiro. Vai e volta devagar.
     */
    opacidadeDeMorador(id: number, x: number, y: number, z: number): number {
      const v = vultos.get(id) ?? { a: 1, em: agora };
      const dt = Math.min(0.1, Math.max(0, agora - v.em));
      v.em = agora;
      vultos.set(id, v);
      const olho = d.camera.olho?.();
      const j = d.jogador;
      const caixa = { x0: x - 0.4, y0: y, z0: z - 0.4, x1: x + 0.4, y1: y + 1.9, z1: z + 0.4 };
      // (nas salas pequenas, a câmera de cima fica a uns 2 blocos de quem está do lado da criança:
      // até 2,6 blocos da lente, também vira vulto)
      const perto = olho
        ? Math.hypot(Math.max(caixa.x0 - olho.x, 0, olho.x - caixa.x1), Math.max(caixa.y0 - olho.y, 0, olho.y - caixa.y1), Math.max(caixa.z0 - olho.z, 0, olho.z - caixa.z1)) < 2.6
        : false;
      const some = naSala && k > 0.5 && !!olho && (perto || tapaACamera(caixa, olho, { x: j.x, y: j.y + 0.95, z: j.z }));
      // (some de vez, num fade rápido: o vulto meio transparente, com o contorno, lia como sujeira
      // na tela do celular)
      const alvo = some ? 0 : 1;
      v.a = Math.abs(alvo - v.a) < 0.02 ? alvo : v.a + (alvo - v.a) * Math.min(1, dt * 12);
      return v.a;
    },
    /** No espelho, o rumo do corpo (de frente para ele); null fora dele. */
    rostoNoEspelho: (): number | null => (espelho ? espelho.rosto : null),
    /**
     * Portão da parte 2: a festa do palco desta criança (`yaw`: o rumo da câmera, de frente para
     * o palco), ou null quando ela acaba ou a criança sai de perto. A câmera vira para o palco,
     * um pouco mais longe e mais baixa; no fim, volta a de antes.
     */
    festaNoPalco(yaw: number | null): void {
      festa = yaw;
    },
    /** Na festa do palco, o rumo do corpo parado (de frente para a câmera), ou null. */
    rostoNaFesta: (): number | null => (festa !== null && !espelho && !noPasseio ? festa + Math.PI : null),
    /**
     * O toque no espelho mágico em (ex, ez), que olha para `dir`: a câmera vira para a criança,
     * de frente (ou de lado, se ela está colada no espelho). Devolve se virou.
     */
    espelho(ex: number, ez: number): boolean {
      const j = d.jogador;
      const dx = j.x - ex;
      const dz = j.z - ez;
      const dist = Math.hypot(dx, dz);
      if (dist > 6) return false;
      // (a câmera fica do lado do espelho, de frente para a criança: o "reflexo". Portão da parte
      // 2: colada no espelho, de lado, a criança saía de três quartos e cortada; agora a câmera
      // passa pelo espelho (que some) e pela parede dele (cortada, como a parede da frente),
      // sempre na mesma distância: a criança de frente, inteira e no meio, nas três telas)
      const yaw = Math.atan2(dx, dz);
      const zoom = ZOOM_ESPELHO;
      const primeira = !!d.primeiraPessoa?.ligada();
      if (primeira) d.primeiraPessoa!.ligar(false);
      espelho = {
        yaw,
        zoom,
        rosto: Math.atan2(ex - j.x, ez - j.z),
        desde: agora,
        volta: espelho?.volta ?? { yaw: d.camera.yaw(), pitch: d.camera.pitch(), zoom: d.camera.zoom() },
        pes: [j.x, j.z],
        primeira: espelho?.primeira ?? primeira,
      };
      return true;
    },
    /** Depois da física: dentro ou fora (o telhado, as paredes e a câmera). */
    depois(q: { t: number; dt: number; noite: number }): void {
      agora = q.t;
      const j = d.jogador;
      // o passeio da torre: a câmera de fora, em 3/4, do lado do escorregador (sem o corte de
      // dentro: o poço da torre conta como castelinho, e a câmera de cima ficava colada nela)
      // (na subida, por dentro do poço, vale o corte de dentro: a parede da torre some e a escada
      // em caracol aparece; na descida, pelo escorregador, a câmera de fora)
      const fase = (d.naTorre?.() as { fase?: string } | null)?.fase;
      const torre = fase === 'desce';
      naTorreAntes = torre;
      subindo = fase === 'sobe';
      // (a câmera de antes do passeio volta no fim dele)
      const passeio = !!fase;
      if (passeio !== noPasseio) {
        noPasseio = passeio;
        if (passeio) voltaTorre = { yaw: d.camera.yaw(), pitch: d.camera.pitch(), zoom: d.camera.zoom() };
        else if (voltaTorre) {
          d.camera.definirZoom(voltaTorre.zoom);
          d.camera.apontar(d.camera.yaw(), voltaTorre.pitch);
          voltaTorre = null;
        }
      }
      if (passeio) {
        // do sul, um tico para o leste, em 3/4: a torre no meio e o escorregador do lado (do lado
        // do escorregador, a calha ficava entre a câmera e a criança). Na subida, mais perto, com o
        // corte de dentro (a parede da torre da frente some, e a escada fica em volta dela); na
        // descida, de fora, mais longe
        const yaw = Math.atan2(-0.35, -1);
        const y = d.camera.yaw();
        let gira = Math.atan2(Math.sin(yaw - y), Math.cos(yaw - y));
        const kk = Math.min(1, q.dt * 3);
        gira *= kk;
        const p = d.camera.pitch();
        const [alvoP, alvoZ] = subindo ? [PITCH_SUBIDA, ZOOM_SUBIDA] : [PITCH_TORRE, ZOOM_TORRE];
        d.camera.apontar(y + gira, p + (alvoP - p) * kk);
        if (Math.abs(d.camera.zoom() - alvoZ) > 0.05) d.camera.definirZoom(alvoZ);
      }
      // a festa do palco (portão da parte 2): a câmera vira para o palco de frente, mais longe e
      // mais baixa (a criança, o Bento no bumbo e o palco inteiro), até a criança mexer na câmera;
      // no fim, a de antes volta (se ela não mexeu)
      const naFesta = festa !== null && !passeio && !espelho && !naSala;
      if (naFesta && !voltaFesta) voltaFesta = { yaw: d.camera.yaw(), pitch: d.camera.pitch(), zoom: d.camera.zoom(), em: q.t };
      if (naFesta && voltaFesta && d.camera.mexeuEm() < voltaFesta.em) {
        const y = d.camera.yaw();
        const gira = Math.atan2(Math.sin(festa! - y), Math.cos(festa! - y));
        const kk = Math.min(1, q.dt * 2.5);
        const p = d.camera.pitch();
        d.camera.apontar(y + gira * kk, p + (PITCH_FESTA - p) * kk);
        if (Math.abs(d.camera.zoom() - ZOOM_FESTA) > 0.05) d.camera.definirZoom(ZOOM_FESTA);
      } else if (!naFesta && voltaFesta) {
        if (d.camera.mexeuEm() < voltaFesta.em) {
          d.camera.apontar(voltaFesta.yaw, voltaFesta.pitch);
          d.camera.definirZoom(voltaFesta.zoom);
        }
        voltaFesta = null;
      }
      // o espelho: vira devagar (meio segundo) e volta quando o tempo acaba ou a criança anda
      if (espelho) {
        const andou = Math.hypot(j.x - espelho.pes[0], j.z - espelho.pes[1]) > 0.6;
        if (andou || q.t - espelho.desde > DURA_ESPELHO) {
          if (!andou) d.camera.apontar(espelho.volta.yaw, espelho.volta.pitch);
          d.camera.definirZoom(espelho.volta.zoom);
          if (espelho.primeira) d.primeiraPessoa?.ligar(true);
          espelho = null;
        } else {
          const y = d.camera.yaw();
          let gira = espelho.yaw - y;
          gira = Math.atan2(Math.sin(gira), Math.cos(gira));
          const k = Math.min(1, q.dt * 9);
          const p = d.camera.pitch();
          d.camera.apontar(y + gira * k, p + (PITCH_ESPELHO - p) * k);
          // (mais perto da criança: encostada no espelho, a câmera via o tablado dourado enorme)
          if (Math.abs(d.camera.zoom() - espelho.zoom) > 0.05) d.camera.definirZoom(espelho.zoom);
        }
      }
      // (na subida da torre, o corte do poço fica até a criança sair pela janela para o
      // escorregador: lá no alto ela passava do teto do poço, e o corte voltava no meio da subida)
      const onde = torre
        ? null
        : subindo
          ? { lugar: 'castelo' as const, sala: d.plano.dentro.torreDentro }
          : dentroDoBaile(d.plano, j.x, j.y, j.z);
      const dentroAgora = !!onde;
      // (o corte é de uma vez: a sala troca na hora, sem um quadro com o telhado de volta)
      if (onde && onde.sala !== sala) {
        sala = onde.sala;
        lugar = onde.lugar;
        usar(sala);
      }
      if (dentroAgora !== naSala) {
        naSala = dentroAgora;
        if (naSala) {
          antes = { zoom: d.camera.zoom(), pitch: d.camera.pitch() };
          entrouEm = q.t;
          // (mais perto que na Casa anos 80: de longe, na loja grande, a criança ficava pequenina
          // no fundo e as peças grandes do caminho, cortadas, tomavam a frente da tela)
          d.camera.definirZoom(ZOOM_NA_SALA);
        } else if (antes) {
          d.camera.definirZoom(antes.zoom);
          d.camera.apontar(d.camera.yaw(), Math.min(d.camera.pitch(), Math.max(0.2, antes.pitch)));
          antes = null;
        }
      }
      const alvo = naSala && onde?.sala === sala ? 1 : 0;
      const anda = (de: number, para: number) =>
        DURA_CORTE <= 0 ? para : de + Math.sign(para - de) * Math.min(Math.abs(para - de), q.dt / DURA_CORTE);
      k = anda(k, alvo);
      const frente = naSala && sala ? paredesNaFrente(sala) : [false, false, false, false];
      for (let i = 0; i < 4; i++) kParede[i] = anda(kParede[i], frente[i] ? 1 : 0);
      if (!sala) return;
      // o forro e o que fica nas paredes (as malhas da sala) somem junto com os blocos
      d.corte?.(lugar, k, kParede);
      for (const p of d.plugins) {
        p.casaY[2] = k;
        // (de noite, a sala morna dos lampiões: nunca escura, mas de noite, não clara como de dia)
        p.casaY[3] = k > 0 ? q.noite : 0;
        p.casaNoite = 0.45 * q.noite;
        p.casaParedeK.set(kParede, 0);
        p.casaParedeK[4] = 0;
      }
      if (naSala && !espelho && !subindo) {
        const p = d.camera.pitch();
        if (q.t - entrouEm < 1.6 && d.camera.mexeuEm() < entrouEm)
          d.camera.apontar(d.camera.yaw(), p + (PITCH_NA_SALA - p) * Math.min(1, q.dt * VIRA));
        else if (p < PITCH_MINIMO_NA_SALA) d.camera.apontar(d.camera.yaw(), p + (PITCH_MINIMO_NA_SALA - p) * Math.min(1, q.dt * 4));
      }
    },
  };
}

export type DentroNaCena = ReturnType<typeof ligarDentroDoBaile>;
