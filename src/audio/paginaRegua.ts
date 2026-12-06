/**
 * Spec 042 (T05): a página escondida das réguas de som (`?medir=regua&tema=<id>`), sem o mundo
 * 3D. As réguas da trilha e das vozes renderizam offline pelo Web Audio do navegador e só
 * precisam do tema ativo; abrir o mundo de cada tema (o que as suítes faziam) gastava minutos
 * por tema sem placa de vídeo. A conta é a mesma das réguas (`reguaTrilha.ts`, `reguaVozes.ts`):
 * esta página só ativa o tema e as expõe em `window.__regua`.
 *
 * Este pedaço só é carregado com o `?medir=regua`: o jogo nunca o baixa.
 */
import { ativarTema } from '../temas/ativar';
import { tirarCarregando } from '../pagina';
import { temaDoSom } from './somDoTema';
import type { ContextoNivel } from './trilha';
import type { ResultadoRegua } from './reguaTrilha';
import type { ResultadoReguaVozes } from './reguaVozes';

export interface PaginaRegua {
  /** O tema ativo (o do endereço). */
  tema: string;
  trilha: (contexto: ContextoNivel, segundos?: number, semNivel?: boolean) => Promise<ResultadoRegua>;
  vozes: (cru?: boolean) => Promise<ResultadoReguaVozes>;
}

declare global {
  interface Window {
    __regua?: PaginaRegua;
  }
}

export function abrirPaginaRegua(app: HTMLElement): void {
  const t = ativarTema(new URLSearchParams(location.search).get('tema'));
  const somDoTema = temaDoSom(t.id);
  window.__regua = {
    tema: t.id,
    trilha: async (contexto, segundos, semNivel) =>
      (await import('./reguaTrilha')).medirRegua(somDoTema, contexto, segundos, semNivel),
    vozes: async (cru) =>
      (await import('./reguaVozes')).medirReguaVozes(somDoTema, import.meta.env.BASE_URL ?? '/', cru),
  };
  app.textContent = `régua de som: ${t.id}`;
  tirarCarregando();
}
