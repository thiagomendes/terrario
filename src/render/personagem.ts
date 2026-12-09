import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import type { Aparencia } from '../personagem/aparencia';
import type { Pose } from '../personagem/poses';
import type { Vista } from '../player/animacao';
import { criarBoneco } from './boneco';
import { efeitosPremium, type RegistroPremium } from './premiumMundo';

/** Dados extras para suavizar a pose do corpo. */
export interface ExtrasPose {
  dt: number;
  /** Pitch do olhar: a cabeça acompanha (e o braço mira no golpe). */
  olhar: number;
  vista: Vista;
}

/**
 * Spec 027 (parte 3, acerto do dono): um trecho onde a mão segura (a barra do guidão, uma corda,
 * a beirada), de `[0]` a `[1]`, no espaço da raiz do boneco (os pés, olhando para +z). A mão fecha
 * no ponto do trecho que o braço alcança; se os dois alcançam, no mais perto de `[1]`.
 */
export type Pegada = readonly [readonly [number, number, number], readonly [number, number, number]];
/** Onde cada mão segura (null: a mão fica na pose). */
export interface PegadasDasMaos {
  E: Pegada | null;
  D: Pegada | null;
}

/** Limite de peças do personagem de caixas (plano de modelo.ts, usado nos retratos). */
export const MAXIMO_MALHAS_PERSONAGEM = 12;

export interface Personagem {
  raiz: TransformNode;
  aplicarAparencia(aparencia: Aparencia): void;
  /**
   * Spec 036 (T04): monta ou desce do brinquedo de andar já vestido, sem refazer o boneco (só
   * acende o brinquedo e troca a pose). Sem brinquedo vestido, não faz nada.
   */
  definirMontado?(montado: boolean): void;
  /** Spec 036 (T04): a criança está montada agora (no desenho)? */
  montado?(): boolean;
  /**
   * Spec 027 (T32): a vassoura-patinete nos pés, na mão ou guardada (null), sem refazer o boneco
   * (a aparência com `vassoura` já a põe nos pés; a cena troca para a mão e de volta).
   */
  definirVassoura?(modo: import('../jogo/vassoura').ModoVassoura | null): void;
  /** Spec 027 (T32): onde a vassoura está agora (no desenho), ou null. */
  vassoura?(): import('../jogo/vassoura').ModoVassoura | null;
  /**
   * Spec 027 (T34): sentada no trem, o tesouro da mão se guarda e as asas do dragão se recolhem
   * (o túnel); false devolve os dois.
   */
  definirGuardado?(sim: boolean): void;
  /** Spec 027 (T34): está guardado agora (no desenho)? */
  guardado?(): boolean;
  /**
   * Spec 027 (parte 3, acerto do dono): sentada num passeio da festa, onde as mãos seguram (a
   * cada quadro, antes de `aplicarPose`); null solta (devagar) e os braços voltam à pose. A
   * cena manda null enquanto um gesto da roda toca (o gesto manda nos braços).
   */
  definirMaos?(m: PegadasDasMaos | null): void;
  aplicarPose(pose: Pose, extras?: ExtrasPose): void;
  posicionar(x: number, y: number, z: number, yaw: number): void;
  definirVisivel(visivel: boolean): void;
  /**
   * Spec 027 (T22): o boneco de longe (menos gomos, as mesmas peças e os mesmos ossos), só nos
   * bonecos com esqueleto (os moradores). Devolve false quando não há boneco de longe.
   */
  definirLonge?(sim: boolean): boolean;
  /** Spec 027 (T22): é o boneco de longe que aparece agora? */
  deLonge?(): boolean;
  /**
   * Meio transparente quando a câmera chega perto demais (spec 015). Só mexe nas malhas
   * quando o valor muda; 1 volta ao desenho normal, sem custo de transparência.
   */
  definirOpacidade(a: number): void;
  opacidade(): number;
  definirLuz(f: number): void;
  /** O que a mão direita segura (`qtd`: a pilha; a sacola de doces mostra quantos restam). */
  definirNaMao(bloco: number | null, item: string | null, qtd?: number): void;
  /** Spec 032: o nó da mão direita (a comida mordida e o lanche da entrega vão nele). */
  noDaMao(): TransformNode;
  /** Spec 032: a cabeça e a boca nela (+z é a frente do rosto): a comida para na frente da boca. */
  boca(): { no: TransformNode; pos: [number, number, number] };
  /** Spec 032: a mão segura outra coisa por um tempo (o item de sempre some até soltar). */
  ocuparMao(ocupada: boolean): void;
  /** Spec 032: os plásticos do boneco (a comida mordida acende com a mesma luz). */
  plasticos(): import('./formas').Plasticos;
  contarMalhas(): number;
  /** Peças do item na mão (0 com a mão vazia). */
  contarMalhasMao(): number;
  descartar(): void;
  /** Spec 023: o puf de brilho ao vestir um premium (só no personagem do jogo). */
  festaPremium?(): void;
  /** Spec 023: o bichinho premium que segue (testes). */
  bichoPremium?(): ReturnType<RegistroPremium['bicho']>;
  /** Spec 037: de dentro, a mão da frente (as bolhas da varinha saem do aro dela). */
  maoDeDentro?(f: (() => TransformNode | null) | null): void;
}

/**
 * O personagem do jogo: o boneco de brinquedo (spec 012). Desde a spec 015 ele aparece o
 * tempo todo (só terceira pessoa): as peças da mesma junta e do mesmo material são fundidas
 * numa malha só, como nos moradores (menos desenhos por quadro; trocar a aparência remonta).
 */
export function criarPersonagem(scene: Scene, aparencia: Aparencia): Personagem {
  const p = criarBoneco(scene, aparencia, 'personagem', undefined, true, true);
  // spec 023: o que os premium fazem no mundo (pegadas, brilhos, o bichinho que segue)
  const efeitos = efeitosPremium(scene).registrar(p.raiz, aparencia.premium);
  // spec 027 (T32): o rastro de estrelinhas da vassoura (só nos pés)
  efeitos.vassoura(p.vassoura?.() ?? null);
  return {
    ...p,
    aplicarAparencia(a) {
      p.aplicarAparencia(a);
      efeitos.vestir(a.premium);
      efeitos.vassoura(p.vassoura?.() ?? null);
    },
    definirVassoura(modo) {
      p.definirVassoura?.(modo);
      efeitos.vassoura(p.vassoura?.() ?? null);
    },
    definirLuz(f) {
      p.definirLuz(f);
      efeitos.definirLuz(f);
    },
    definirVisivel(v) {
      p.definirVisivel(v);
      efeitos.definirVisivel(v);
    },
    festaPremium: () => efeitos.festa(),
    maoDeDentro: (f) => efeitos.maoDeDentro(f),
    bichoPremium: () => efeitos.bicho(),
    descartar() {
      efeitos.soltar();
      p.descartar();
    },
  };
}
