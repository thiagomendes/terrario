/**
 * Esboço 033 (só com `?esboco=033`): a roleta no lugar da roda do menu, em todos os mundos.
 * Pedaço à parte (o jogo sem o parâmetro nunca o carrega). Ajustes para comparar nas fotos:
 * `&roletaLugar=baixo|acima|meio`, `&roletaTam=96`, `&roletaVizinho=rolar|escolher`,
 * `&nivel3=1` (os gestos de festa num terceiro nível) e `&menu=roda` (a roda de hoje, para
 * comparar a câmera sem a roleta).
 */
import { arte as arteAlma } from '../ui/alma/arte';
import { ESBOCO_RODA } from '../ui/menuRoda';
import { ajusteDaBusca, criarRoleta } from '../ui/roleta';

export function prepararEsbocoRoleta(busca: string = location.search): void {
  const p = new URLSearchParams(busca);
  if (p.get('menu') === 'roda') return;
  const ajuste = ajusteDaBusca(busca);
  ESBOCO_RODA.criar = (op) => criarRoleta(op, ajuste);
  ESBOCO_RODA.nivel3 = p.get('nivel3') === '1';
  // o balão de estrelinhas do jogo (o desenho da festa da alma), não o de um gesto de dentro
  ESBOCO_RODA.iconeFesta = arteAlma('balao');
}
