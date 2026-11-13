/**
 * A câmera de terceira pessoa (spec 015, como no esboço aprovado
 * `.sdd/specs/015-terceira-pessoa/referencia/camera-e-gestos.html`): solta do corpo, segue o
 * boneco com um leve atraso, volta devagar para trás dele quando a criança anda sem mexer
 * nela, desvia de paredes, árvores e tetos chegando perto (nunca entra num bloco), deixa o
 * boneco meio transparente quando chega perto demais e aproxima de 2,5 a 7 blocos.
 *
 * Convenção do jogo: pitch positivo olha para baixo; frente = (sen yaw · cos pitch,
 * −sen pitch, cos yaw · cos pitch). Tudo aqui é puro e determinístico (testes em
 * tests/player/camera.test.ts); a cena só lê o resultado.
 */

import { distanciaAtravessando, fechamento } from './recorte';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Célula que a câmera não atravessa (inteiros). */
export type BloqueiaCamera = (x: number, y: number, z: number) => boolean;

/** Aproximar e afastar (roda do mouse e pinça), em blocos. */
export const ZOOM_MINIMO = 2.5;
export const ZOOM_MAXIMO = 7;
/** Distância de começo: o boneco inteiro na tela e o bloco da frente perto da mira. */
export const ZOOM_PADRAO = 3.8;
/** Um dente da roda do mouse. */
export const PASSO_ZOOM = 0.5;

/**
 * Quanto aproximar (negativo) ou afastar num evento da roda: proporcional ao giro (um dente,
 * ~100 px, vale PASSO_ZOOM), para o touchpad, que manda muitos eventos pequenos, não pular de
 * 2,5 a 7 de uma vez; nunca mais que um dente por evento. `modo` é o deltaMode do evento
 * (1: linhas, 2: páginas).
 */
export function passoDaRoda(deltaY: number, modo = 0): number {
  if (!Number.isFinite(deltaY) || deltaY === 0) return 0;
  const px = modo === 1 ? deltaY * 33 : modo === 2 ? deltaY * 400 : deltaY;
  return Math.max(-PASSO_ZOOM, Math.min(PASSO_ZOOM, (px / 100) * PASSO_ZOOM));
}

/** Limites do olhar: para baixo quase em pé sobre o boneco; para cima até ver o céu. */
export const PITCH_BAIXO = 1.45;
export const PITCH_CIMA = -1.2;

/**
 * O ponto que a câmera olha fica um pouco acima dos olhos e à direita do boneco: a mira
 * do centro passa ao lado da cabeça (nunca aponta um bloco escondido atrás do boneco).
 */
export const ALTURA_PIVO = 0.2;
/**
 * No toque não há mira no meio da tela (a criança toca no bloco): o pivô desce até o
 * pescoço e o boneco fica no meio da tela, acima da barra de itens (celular deitado).
 */
export const ALTURA_PIVO_TOQUE = -0.35;
export const ZOOM_PADRAO_TOQUE = 4.4;
export const LADO_OMBRO = 0.45;
/** Olhando quase reto para baixo, o lado some (a mira volta para o pé do boneco). */
export const PITCH_SEM_LADO = 1.4;
export const PITCH_LADO_INTEIRO = 1.1;

/** Seguir com leve atraso (taxas por segundo, como no esboço). */
export const SEGUIR_HORIZONTAL = 8;
export const SEGUIR_VERTICAL = 6;
/**
 * Teleporte (renascer, porta da nuvem): o boneco andou num quadro mais que isto além do que a
 * queda mais rápida andaria. Aí a câmera vai direto. Antes valia a distância até o ponto
 * seguido, e voando rápido ou caindo o atraso passava disso: a câmera reiniciava a cada
 * poucos quadros e o boneco pulava na tela.
 */
export const SALTO_DIRETO = 3;
const VELOCIDADE_MAIS_RAPIDA = 45;
/** O atraso nunca passa disto (blocos): voando rápido ou caindo, a câmera vem junto. */
export const ATRASO_MAXIMO = 1.5;

/** Andando sem mexer na câmera por este tempo, ela volta para trás do boneco. */
export const ESPERA_RECENTRAR = 1.4;
export const TAXA_RECENTRAR = 1.2;
/** Só volta andando de verdade (blocos/s). */
export const VELOCIDADE_RECENTRAR = 1;
/**
 * Só volta com o corpo quase na direção da câmera: de lado (andando de lado, na diagonal) ou
 * de frente para ela, não gira sozinha (o andar é relativo à câmera, então ela correria atrás
 * do corpo sem parar). Inteira até ANGULO_RECENTRAR_INTEIRO, some até ANGULO_MAXIMO_RECENTRAR.
 */
export const ANGULO_RECENTRAR_INTEIRO = (20 * Math.PI) / 180;
export const ANGULO_MAXIMO_RECENTRAR = Math.PI / 4;

/** Desvio de blocos: passos da marcha e folga até a parede. */
export const PASSO_COLISAO = 0.1;
export const INICIO_COLISAO = 0.3;
export const FOLGA_COLISAO = 0.3;
export const DISTANCIA_MINIMA = 0.2;
/** Raio da "bolinha" da câmera (sonda dos lados, de cima e de baixo). */
export const RAIO_CAMERA = 0.2;
/** Afastar de volta depois de desviar (por segundo): chega rápido, volta devagar. */
export const TAXA_AFASTAR = 3;

/**
 * Perto demais: o boneco fica meio transparente (nunca menos que isto). Bem perto (casinha,
 * corredor), quase some: a cabeça a um palmo da câmera não tapa a vista.
 */
export const OPACIDADE_MINIMA = 0.15;
export const FADE_INICIO = 0.8;
export const FADE_LARGURA = 1.5;

/**
 * Bem perto (casinha, corredor): o pivô sobe até ALTURA_PERTO acima dos olhos, se houver
 * espaço até o teto, e a câmera olha por cima da cabeça em vez de ficar atrás dela (o boneco
 * não enche a tela). No toque, com o pivô no pescoço, sobe mais. Começa a subir abaixo de
 * PERTO_INICIO blocos e chega lá a PERTO_FIM.
 */
export const ALTURA_PERTO = 0.75;
export const PERTO_INICIO = 1.8;
export const PERTO_FIM = 0.9;
/** Sobe e desce sem tranco (por segundo). */
export const TAXA_SUBIR_PERTO = 5;
/**
 * Olhando para baixo numa casinha, o pivô alto empurra a câmera para o teto e ela cola na
 * cabeça: se sem subir ela fica mais longe do que isto (blocos), o pivô não sobe.
 */
export const GANHO_SEM_SUBIR = 0.15;

/**
 * Quanto o pivô quer subir nesta distância da câmera (0 longe; bem perto, até ALTURA_PERTO
 * acima dos olhos, a partir da altura normal do pivô).
 */
export function subidaPerto(distancia: number, alturaPivo = ALTURA_PIVO): number {
  if (!Number.isFinite(distancia) || distancia >= PERTO_INICIO) return 0;
  const t = Math.min(1, (PERTO_INICIO - distancia) / (PERTO_INICIO - PERTO_FIM));
  return Math.max(0, ALTURA_PERTO - alturaPivo) * t * t * (3 - 2 * t);
}

/** Até quanto o pivô pode subir a partir de y sem a bolinha da câmera tocar o teto. */
export function subidaLivre(base: Vec3, quer: number, bloqueia: BloqueiaCamera): number {
  if (quer <= 0) return 0;
  let livre = 0;
  for (let d = 0.05; d <= quer + 1e-9; d += 0.05) {
    if (bloqueia(Math.floor(base.x), Math.floor(base.y + d + RAIO_CAMERA), Math.floor(base.z)))
      break;
    livre = d;
  }
  return livre;
}

export const limitarZoom = (d: number): number =>
  Number.isFinite(d) ? Math.min(ZOOM_MAXIMO, Math.max(ZOOM_MINIMO, d)) : ZOOM_PADRAO;

export const limitarPitch = (p: number): number =>
  Number.isFinite(p) ? Math.min(PITCH_BAIXO, Math.max(PITCH_CIMA, p)) : 0;

/** Diferença de ângulo b − a no caminho mais curto (−π..π). */
export function difAngulo(a: number, b: number): number {
  const d = (((b - a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  return d - Math.PI;
}

/** Aproxima o ângulo a de b pela fração t (0..1), pelo caminho mais curto. */
export function angAlvo(a: number, b: number, t: number): number {
  return a + difAngulo(a, b) * Math.min(1, Math.max(0, t));
}

/** Fração de aproximação suave por quadro, independente do FPS. */
export const fracao = (taxa: number, dt: number): number => 1 - Math.exp(-taxa * Math.max(0, dt));

export function direcaoOlhar(yaw: number, pitch: number): Vec3 {
  const cp = Math.cos(pitch);
  return { x: Math.sin(yaw) * cp, y: -Math.sin(pitch), z: Math.cos(yaw) * cp };
}

/** Quanto do deslocamento de lado vale neste pitch (1 normal, 0 olhando reto para baixo). */
export function fatorLado(pitch: number): number {
  if (pitch <= PITCH_LADO_INTEIRO) return 1;
  if (pitch >= PITCH_SEM_LADO) return 0;
  const t = (pitch - PITCH_LADO_INTEIRO) / (PITCH_SEM_LADO - PITCH_LADO_INTEIRO);
  return 1 - t * t * (3 - 2 * t);
}

const celula = (b: BloqueiaCamera, p: Vec3) => b(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z));

/**
 * O ponto que a câmera olha: acima dos olhos seguidos e à direita, encolhendo o lado se
 * houver parede ali (nunca dentro de um bloco).
 */
export function pivoCamera(
  seguido: Vec3,
  yaw: number,
  pitch: number,
  bloqueia: BloqueiaCamera,
  lado = LADO_OMBRO,
  altura = ALTURA_PIVO,
): Vec3 {
  let base = { x: seguido.x, y: seguido.y + altura, z: seguido.z };
  // teto baixo logo acima da cabeça (a bolinha da câmera tocaria nele): o pivô fica nos olhos
  if (celula(bloqueia, base) || celula(bloqueia, { ...base, y: base.y + RAIO_CAMERA }))
    base = { x: seguido.x, y: seguido.y, z: seguido.z };
  const quer = lado * fatorLado(pitch);
  if (quer <= 0) return base;
  const rx = Math.cos(yaw);
  const rz = -Math.sin(yaw);
  // marcha para o lado; para a uma folga antes da parede
  let livre = 0;
  for (let d = 0.05; d <= quer + RAIO_CAMERA + 1e-9; d += 0.05) {
    if (celula(bloqueia, { x: base.x + rx * d, y: base.y, z: base.z + rz * d })) break;
    livre = d;
  }
  const l = Math.max(0, Math.min(quer, livre - RAIO_CAMERA));
  return { x: base.x + rx * l, y: base.y, z: base.z + rz * l };
}

/**
 * Até onde a câmera pode recuar do pivô sem entrar em bloco: marcha de 0,1 em 0,1 com uma
 * bolinha de raio 0,2 (centro, lados, cima e baixo) e para uma folga antes da parede.
 */
export function distanciaLivre(
  pivo: Vec3,
  yaw: number,
  pitch: number,
  desejada: number,
  bloqueia: BloqueiaCamera,
): number {
  const f = direcaoOlhar(yaw, pitch);
  const passos = Math.ceil((desejada - INICIO_COLISAO) / PASSO_COLISAO);
  for (let i = 0; i <= passos; i++) {
    const d = Math.min(desejada, INICIO_COLISAO + i * PASSO_COLISAO);
    const c = { x: pivo.x - f.x * d, y: pivo.y - f.y * d, z: pivo.z - f.z * d };
    if (bolinhaBate(c, yaw, pitch, bloqueia)) return Math.max(DISTANCIA_MINIMA, d - FOLGA_COLISAO);
  }
  return desejada;
}

/** A bolinha da câmera em `c` toca um bloco (centro, lados, cima e baixo)? */
export function bolinhaBate(
  c: Vec3,
  yaw: number,
  pitch: number,
  bloqueia: BloqueiaCamera,
): boolean {
  const rx = Math.cos(yaw);
  const rz = -Math.sin(yaw);
  // "cima" da câmera: perpendicular à frente, no plano vertical
  const ux = Math.sin(yaw) * Math.sin(pitch);
  const uy = Math.cos(pitch);
  const uz = Math.cos(yaw) * Math.sin(pitch);
  const r = RAIO_CAMERA;
  const { x: cx, y: cy, z: cz } = c;
  return (
    bloqueia(Math.floor(cx), Math.floor(cy), Math.floor(cz)) ||
    bloqueia(Math.floor(cx + rx * r), Math.floor(cy), Math.floor(cz + rz * r)) ||
    bloqueia(Math.floor(cx - rx * r), Math.floor(cy), Math.floor(cz - rz * r)) ||
    bloqueia(Math.floor(cx + ux * r), Math.floor(cy + uy * r), Math.floor(cz + uz * r)) ||
    bloqueia(Math.floor(cx - ux * r), Math.floor(cy - uy * r), Math.floor(cz - uz * r))
  );
}

/** Perto da parede chega na hora; longe dela volta devagar (sem tranco). */
export function suavizarDistancia(atual: number, livre: number, dt: number): number {
  if (!Number.isFinite(atual) || livre <= atual) return livre;
  return atual + (livre - atual) * fracao(TAXA_AFASTAR, dt);
}

/**
 * Opacidade do boneco do jogador pela distância da câmera (1 = normal): uma curva suave, que
 * some mais depressa bem perto e chega inteira a FADE_INICIO + FADE_LARGURA.
 */
export function opacidadeBoneco(distancia: number): number {
  if (!Number.isFinite(distancia)) return 1;
  const t = Math.min(1, Math.max(0, (distancia - FADE_INICIO) / FADE_LARGURA));
  return Math.max(OPACIDADE_MINIMA, t * t * (3 - 2 * t));
}

/**
 * Olhando quase reto para baixo, o lado some e a mira do centro passa pelo boneco até o bloco
 * debaixo dos pés: o boneco fica meio transparente para esse bloco aparecer.
 */
export const OPACIDADE_OLHANDO_BAIXO = 0.35;

/** Opacidade do boneco pelo pitch (1 até PITCH_LADO_INTEIRO; com o lado sumindo, desce). */
export function opacidadePitch(pitch: number): number {
  return OPACIDADE_OLHANDO_BAIXO + (1 - OPACIDADE_OLHANDO_BAIXO) * fatorLado(pitch);
}

/** Opacidade em degraus (só mexe nos materiais quando o degrau muda). */
export function degrauOpacidade(a: number): number {
  return a >= 0.99 ? 1 : Math.round(a * 20) / 20;
}

export interface EntradaRecentrar {
  dt: number;
  tempo: number;
  /** Quando a criança mexeu na câmera pela última vez (s). */
  mexeuEm: number;
  arrastando: boolean;
  velocidade: number;
  yaw: number;
  yawCorpo: number;
  /** Desligado nas configurações, movimento reduzido, minerando ou construindo. */
  permitido: boolean;
}

/** Yaw da câmera depois de voltar (ou não) para trás do boneco neste quadro. */
export function recentrar(e: EntradaRecentrar): number {
  if (!e.permitido || e.arrastando) return e.yaw;
  if (e.velocidade <= VELOCIDADE_RECENTRAR) return e.yaw;
  if (e.tempo - e.mexeuEm <= ESPERA_RECENTRAR) return e.yaw;
  const dif = Math.abs(difAngulo(e.yaw, e.yawCorpo));
  if (dif >= ANGULO_MAXIMO_RECENTRAR) return e.yaw;
  const t = Math.min(
    1,
    Math.max(
      0,
      (ANGULO_MAXIMO_RECENTRAR - dif) / (ANGULO_MAXIMO_RECENTRAR - ANGULO_RECENTRAR_INTEIRO),
    ),
  );
  return angAlvo(e.yaw, e.yawCorpo, e.dt * TAXA_RECENTRAR * t * t * (3 - 2 * t));
}

export interface QuadroCamera {
  dt: number;
  olhos: Vec3;
  yaw: number;
  pitch: number;
  bloqueia: BloqueiaCamera;
  /** Esboço 022: células de folhas (a câmera atravessa a copa). */
  folhas?: BloqueiaCamera;
  /**
   * Esboço 022: a criança está mirando (mexeu na câmera agora há pouco). A inclinação do lugar
   * e a grua ficam paradas: se mudassem, a mira do centro fugiria do bloco que ela apontou.
   */
  segurar?: boolean;
}

export interface ResultadoCamera {
  posicao: Vec3;
  pivo: Vec3;
  distancia: number;
  opacidade: number;
  /** Chegou perto por causa de uma parede (diagnóstico e testes). */
  desviando: boolean;
  /** Pitch do desenho e da mira (o da criança mais a inclinação do lugar fechado). */
  pitchVisual: number;
  /** Esboço 022: quanto o lugar é fechado (0..1), o recorte (0..1) e se atravessa parede. */
  fechado: number;
  recorte: number;
  atravessando: boolean;
}

/**
 * Esboço 022 (`?esboco=camera`): em lugar fechado a câmera sobe um pouco e olha para baixo,
 * fica a uma distância confortável (atravessando paredes finas) e o recorte abre a vista.
 */
/**
 * 'esboco-ima': o esboço sem a inclinação automática do lugar fechado (a cena liga o ímã do
 * toque para blocos). 'sem-afastar': a câmera de hoje (mesma distância e mesmo desvio de parede), só com o recorte
 * e a silhueta do boneco acesos quando ela chega perto por causa de um bloco.
 */
export type ModoCamera = 'hoje' | 'esboco' | 'sem-afastar' | 'esboco-ima';
/** Lugar fechado: quanto inclina para baixo (rad) e quanto o pivô sobe (blocos), no máximo. */
export const INCLINAR_FECHADO = 0.3;
export const SUBIR_FECHADO = 0.45;
/** Distância confortável dentro de casa (blocos; o zoom manda se for menor). */
export const DISTANCIA_CONFORTO = 3.2;
const TAXA_FECHADO = 2.5;
/** Grua: abaixo desta distância procura subir; para no primeiro pitch com esta folga. */
export const GRUA_PERTO = 1.6;
export const GRUA_BOA = 2.2;
const TAXA_GRUA = 4;
const TAXA_RECORTE = 6;
const TAXA_ATRAVESSAR = 5;
/** Lugar fechado: o boneco fica meio transparente até isto (nunca esconde a mira). */
export const OPACIDADE_FECHADO = 0.6;

/** O estado da câmera que segue o boneco: ponto seguido, distância atual e zoom. */
export function criarCameraOrbita(
  zoom = ZOOM_PADRAO,
  alturaPivo = ALTURA_PIVO,
  modoInicial: ModoCamera = 'hoje',
) {
  let modo = modoInicial;
  /** Esboço: fechamento suave, inclinação e subida dele, força do recorte. */
  let fechado = 0;
  let extra = 0;
  let forcaRecorte = 0;
  /** Esboço: quanto a câmera subiu por cima de uma parede grossa nas costas (rad). */
  let grua = 0;
  /** Esboço: a distância confortável no lugar fechado (dá para provar outras). */
  let conforto = DISTANCIA_CONFORTO;
  let seguido: Vec3 | null = null;
  /** Os olhos no quadro anterior (para reconhecer teleporte). */
  let anterior: Vec3 | null = null;
  let distancia = Number.NaN;
  let alvoDistancia = limitarZoom(zoom);
  let ultimo: ResultadoCamera | null = null;
  /** Quanto o pivô subiu por estar perto (blocos). */
  let subida = 0;
  const ehEsboco = () => modo === 'esboco' || modo === 'esboco-ima';
  /** Quanto o lugar fechado inclina (o modo do ímã não inclina sozinho). */
  const inclinarFechado = () => (modo === 'esboco-ima' ? 0 : INCLINAR_FECHADO);
  function quadroEsboco(q: QuadroCamera, s: Vec3): ResultadoCamera {
    if (!q.segurar) fechado += (fechamento(s, q.bloqueia) - fechado) * fracao(TAXA_FECHADO, q.dt);
    // sobe um pouco no lugar fechado, se o teto deixar (o pivô nunca entra num bloco)
    const quer = SUBIR_FECHADO * fechado;
    const cabe = subidaLivre({ x: s.x, y: s.y + alturaPivo, z: s.z }, quer, q.bloqueia);
    extra = Math.min(cabe, extra + (Math.min(quer, cabe) - extra) * fracao(TAXA_SUBIR_PERTO, q.dt));
    subida = 0;
    const desejada = alvoDistancia + (Math.min(alvoDistancia, conforto) - alvoDistancia) * fechado;
    /** Onde a câmera fica olhando com este pitch: livre de sempre ou atravessando parede fina. */
    const avaliar = (pitch: number) => {
      const pivo = pivoCamera(s, q.yaw, pitch, q.bloqueia, LADO_OMBRO, alturaPivo + extra);
      const livre = distanciaLivre(pivo, q.yaw, pitch, desejada, q.bloqueia);
      const alem =
        livre < desejada - 0.05
          ? distanciaAtravessando(
              pivo,
              direcaoOlhar(q.yaw, pitch),
              desejada,
              // do outro lado da parede basta a célula livre: o recorte e o avesso apagado
              // cuidam do que encosta na câmera
              // (ou numa célula de folhas: dentro da copa a câmera vê por entre elas)
              (c) => {
                const x = Math.floor(c.x);
                const y = Math.floor(c.y);
                const z = Math.floor(c.z);
                return !q.bloqueia(x, y, z) || !!q.folhas?.(x, y, z);
              },
              q.bloqueia,
              q.folhas,
            )
          : 0;
      return { pivo, livre, alem, d: Math.max(livre, alem) };
    };
    const base = q.pitch + inclinarFechado() * fechado;
    // grua: sem lugar atrás (parede grossa colada nas costas), a câmera sobe por cima dela
    let querGrua = 0;
    if (q.segurar) querGrua = grua;
    else if (avaliar(limitarPitch(base + grua)).d < GRUA_PERTO) {
      for (const k of [0, 0.2, 0.4, 0.6, 0.8]) {
        if (avaliar(limitarPitch(base + k)).d >= GRUA_BOA) {
          querGrua = k;
          break;
        }
        querGrua = k;
      }
    } else if (grua > 0 && avaliar(limitarPitch(base)).d >= GRUA_BOA) querGrua = 0;
    else querGrua = grua;
    grua += (querGrua - grua) * fracao(TAXA_GRUA, q.dt);
    if (grua < 0.005) grua = 0;
    const pitch = limitarPitch(base + grua);
    const f = direcaoOlhar(q.yaw, pitch);
    const { pivo, livre, alem } = avaliar(pitch);
    const atravessando = alem > livre;
    const alvo = atravessando ? alem : livre;
    if (!Number.isFinite(distancia)) distancia = alvo;
    else if (atravessando || distancia > livre + 0.05)
      // atravessando (ou saindo de lá): suave nos dois sentidos, o recorte abre a vista
      distancia +=
        (alvo - distancia) * fracao(alvo < distancia ? TAXA_ATRAVESSAR * 2 : TAXA_ATRAVESSAR, q.dt);
    else distancia = suavizarDistancia(distancia, alvo, q.dt);
    // recorte aceso quando há bloco entre a câmera e o pivô
    const tapa = distanciaLivre(pivo, q.yaw, pitch, distancia, q.bloqueia) < distancia - 0.05;
    forcaRecorte += ((tapa ? 1 : 0) - forcaRecorte) * fracao(TAXA_RECORTE, q.dt);
    if (forcaRecorte < 0.01) forcaRecorte = 0;
    const opFechado = 1 - (1 - OPACIDADE_FECHADO) * Math.min(1, fechado / 0.8);
    ultimo = {
      posicao: {
        x: pivo.x - f.x * distancia,
        y: pivo.y - f.y * distancia,
        z: pivo.z - f.z * distancia,
      },
      pivo,
      distancia,
      opacidade: Math.min(opacidadeBoneco(distancia), opacidadePitch(pitch), opFechado),
      desviando: livre < alvoDistancia - 0.4,
      pitchVisual: pitch,
      fechado,
      recorte: forcaRecorte,
      atravessando,
    };
    return ultimo;
  }
  return {
    quadro(q: QuadroCamera): ResultadoCamera {
      const o = q.olhos;
      const salto = anterior
        ? Math.hypot(o.x - anterior.x, o.y - anterior.y, o.z - anterior.z)
        : Infinity;
      anterior = { ...o };
      if (!seguido || salto > SALTO_DIRETO + VELOCIDADE_MAIS_RAPIDA * Math.max(0, q.dt)) {
        seguido = { ...o };
        distancia = Number.NaN;
        subida = 0;
      } else {
        const kh = fracao(SEGUIR_HORIZONTAL, q.dt);
        const kv = fracao(SEGUIR_VERTICAL, q.dt);
        seguido.x += (o.x - seguido.x) * kh;
        seguido.y += (o.y - seguido.y) * kv;
        seguido.z += (o.z - seguido.z) * kh;
        // atraso limitado: em vez de reiniciar, a câmera é puxada junto
        const ah = Math.hypot(o.x - seguido.x, o.z - seguido.z);
        if (ah > ATRASO_MAXIMO) {
          const k = 1 - ATRASO_MAXIMO / ah;
          seguido.x += (o.x - seguido.x) * k;
          seguido.z += (o.z - seguido.z) * k;
        }
        const av = o.y - seguido.y;
        if (Math.abs(av) > ATRASO_MAXIMO) seguido.y = o.y - Math.sign(av) * ATRASO_MAXIMO;
      }
      if (modo === 'esboco' || modo === 'esboco-ima') return quadroEsboco(q, seguido);
      // bem perto (pela distância do quadro anterior), o pivô sobe se o teto deixar
      const quer = subidaPerto(distancia, alturaPivo);
      const cabe = subidaLivre(
        { x: seguido.x, y: seguido.y + alturaPivo, z: seguido.z },
        quer,
        q.bloqueia,
      );
      let alvoSubida = Math.min(quer, cabe);
      if (alvoSubida > 0) {
        // subir só vale se não encostar a câmera na cabeça (teto baixo olhando para baixo)
        const alto = pivoCamera(
          seguido,
          q.yaw,
          q.pitch,
          q.bloqueia,
          LADO_OMBRO,
          alturaPivo + alvoSubida,
        );
        const baixo = pivoCamera(seguido, q.yaw, q.pitch, q.bloqueia, LADO_OMBRO, alturaPivo);
        const dAlto = distanciaLivre(alto, q.yaw, q.pitch, alvoDistancia, q.bloqueia);
        const dBaixo = distanciaLivre(baixo, q.yaw, q.pitch, alvoDistancia, q.bloqueia);
        if (dBaixo > dAlto + GANHO_SEM_SUBIR) alvoSubida = 0;
      }
      // descer para caber no teto é na hora; subir e voltar, suave
      subida =
        cabe < subida ? cabe : subida + (alvoSubida - subida) * fracao(TAXA_SUBIR_PERTO, q.dt);
      const pivo = pivoCamera(seguido, q.yaw, q.pitch, q.bloqueia, LADO_OMBRO, alturaPivo + subida);
      const livre = distanciaLivre(pivo, q.yaw, q.pitch, alvoDistancia, q.bloqueia);
      distancia = suavizarDistancia(distancia, livre, q.dt);
      const f = direcaoOlhar(q.yaw, q.pitch);
      // sem afastar: o recorte acende quando a parede trouxe a câmera para perto
      if (modo === 'sem-afastar') {
        const perto = livre < alvoDistancia - 0.05;
        forcaRecorte += ((perto ? 1 : 0) - forcaRecorte) * fracao(TAXA_RECORTE, q.dt);
        if (forcaRecorte < 0.01) forcaRecorte = 0;
      }
      ultimo = {
        posicao: {
          x: pivo.x - f.x * distancia,
          y: pivo.y - f.y * distancia,
          z: pivo.z - f.z * distancia,
        },
        pivo,
        distancia,
        opacidade: Math.min(opacidadeBoneco(distancia), opacidadePitch(q.pitch)),
        desviando: livre < alvoDistancia - 0.4,
        pitchVisual: q.pitch,
        fechado: 0,
        recorte: modo === 'sem-afastar' ? forcaRecorte : 0,
        atravessando: false,
      };
      return ultimo;
    },
    modo: () => modo,
    definirModo(m: ModoCamera): void {
      if (m === modo) return;
      modo = m;
      fechado = extra = forcaRecorte = grua = 0;
      subida = 0;
      distancia = Number.NaN;
    },
    /** Pitch do desenho e da mira para o pitch da criança (com a inclinação do lugar). */
    /** Esboço: muda a distância confortável do lugar fechado (blocos). */
    definirConforto(d: number): void {
      if (Number.isFinite(d) && d > 0) conforto = d;
    },
    /** Quanto o lugar fechado inclina o olhar para baixo agora (rad; 0 na câmera de hoje). */
    inclinacao: (): number => (ehEsboco() ? inclinarFechado() * fechado + grua : 0),
    pitchVisual: (pitch: number): number =>
      ehEsboco() ? limitarPitch(pitch + inclinarFechado() * fechado + grua) : pitch,
    /** Aproxima (negativo) ou afasta (positivo) em blocos. */
    aproximar(delta: number): number {
      alvoDistancia = limitarZoom(alvoDistancia + delta);
      return alvoDistancia;
    },
    definirZoom(d: number): number {
      alvoDistancia = limitarZoom(d);
      return alvoDistancia;
    },
    zoom: () => alvoDistancia,
    /**
     * Altura do pivô acima dos olhos (negativa no toque), com a subida de quando a câmera
     * está bem perto: a mira usa a mesma.
     */
    alturaPivo: () => alturaPivo + subida + extra,
    /** Ponto seguido (olhos com atraso); null antes do primeiro quadro. */
    seguido: (): Vec3 | null => (seguido ? { ...seguido } : null),
    ultimo: () => ultimo,
    /** Vai direto para o boneco no próximo quadro (teleporte, sair do modo foto). */
    encaixar(): void {
      seguido = null;
    },
  };
}

export type CameraOrbita = ReturnType<typeof criarCameraOrbita>;
