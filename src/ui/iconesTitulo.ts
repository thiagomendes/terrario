/**
 * Os ícones dos botões da tela de título (pedido do dono, 1º dez): no lugar dos quadriculadinhos
 * (os pixicones, que lembravam pixel), uma família só, de brinquedo de plástico macio, como a
 * marca e os brasões: silhuetas cheias e gordinhas, cantos redondos, um detalhe vazado no máximo
 * e o mesmo arredondado em todos. Tudo numa caixa de 24 × 24, na cor do texto do botão
 * (`currentColor`: a tinta no amarelo e no creme, branco no azul); o vazado leva a cor da peça
 * (`--c`, a mesma do fundo do botão). Sem filtro, degradê nem `id`.
 *
 * Só no título, por enquanto: o resto do jogo segue com os pixicones.
 */

/** Os cinco ícones do título (os nomes são os dos pixicones que eles substituem ali). */
export type NomeIconeTitulo = 'jogar' | 'ilha' | 'pessoa' | 'engrenagem' | 'chave';

/** O vazado: a cor da peça do botão, para parecer um furo no plástico. */
const FURO = 'var(--c, #fff8ec)';
/** O contorno da mesma cor do corpo, que arredonda toda quina (o "plástico macio"). */
const MACIO = 'stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';

const DESENHOS: Record<NomeIconeTitulo, string> = {
  // o play: o triângulo gordinho, de pontas redondas
  jogar: `<path d="M8 5.2 L19.2 12 L8 18.8 Z" fill="currentColor" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round"/>`,
  // a ilhazinha: o morrinho, a casinha com a porta vazada e a ondinha embaixo
  // (a casinha leva um aro da cor da peça em volta: grudada no morro, o todo virava uma pirâmide)
  ilha: `<path d="M2.6 17.6 Q4.8 11.8 12 11.8 Q19.2 11.8 21.4 17.6 Z" fill="currentColor" ${MACIO}/>
    <path d="M7.4 8.6 L12 4.2 L16.6 8.6 L15.4 8.6 L15.4 13 L8.6 13 L8.6 8.6 Z" fill="${FURO}" stroke="${FURO}" stroke-width="4.4" stroke-linejoin="round"/>
    <path d="M7.4 8.6 L12 4.2 L16.6 8.6 Z" fill="currentColor" ${MACIO}/>
    <rect x="8.6" y="8" width="6.8" height="5" rx="1" fill="currentColor" ${MACIO}/>
    <rect x="11" y="9.6" width="2" height="3" rx=".9" fill="${FURO}"/>
    <path d="M2.8 21.2 Q5 19.4 7.3 21.2 T11.8 21.2 T16.3 21.2 T20.8 21.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
  // o bonequinho do jogo: a cabeçona redonda e quadradinha, com o rostinho vazado, e o corpinho
  // pequeno com os bracinhos e as perninhas (as medidas do nosso boneco, cabeça maior que o corpo)
  pessoa: `<rect x="4.6" y="1.8" width="14.8" height="11.6" rx="4.6" fill="currentColor" ${MACIO}/>
    <circle cx="9.7" cy="7.9" r="1.45" fill="${FURO}"/><circle cx="14.3" cy="7.9" r="1.45" fill="${FURO}"/>
    <path d="M10.4 10.6 Q12 11.8 13.6 10.6" fill="none" stroke="${FURO}" stroke-width="1.3" stroke-linecap="round"/>
    <rect x="8.6" y="15" width="6.8" height="4.6" rx="1.8" fill="currentColor" ${MACIO}/>
    <path d="M7.2 15.8 L5.6 18.2 M16.8 15.8 L18.4 18.2" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M10.2 20.4 L10.2 22 M13.8 20.4 L13.8 22" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>`,
  // a engrenagem: oito dentes retos e iguais, de ponta redonda, e o furo no meio
  engrenagem: `${Array.from(
    { length: 8 },
    (_, k) =>
      `<rect x="10.1" y="1.6" width="3.8" height="5" rx="1.2" fill="currentColor" transform="rotate(${k * 45} 12 12)"/>`,
  ).join('')}
    <circle cx="12" cy="12" r="7.2" fill="currentColor"/>
    <circle cx="12" cy="12" r="2.9" fill="${FURO}"/>`,
  // a chave: a argola gorda com o furo, a haste e os dois dentes, de esguelha
  chave: `<g transform="rotate(-32 12 12)">
    <rect x="10.4" y="10.4" width="11.4" height="3.2" rx="1.6" fill="currentColor"/>
    <rect x="15.6" y="12" width="2.6" height="4.6" rx="1.1" fill="currentColor"/>
    <rect x="19.2" y="12" width="2.6" height="3.6" rx="1.1" fill="currentColor"/>
    <circle cx="6.6" cy="12" r="5.2" fill="currentColor"/>
    <circle cx="6" cy="12" r="2.1" fill="${FURO}"/>
  </g>`,
};

/** O SVG do ícone (string). */
export function svgIconeTitulo(nome: NomeIconeTitulo): string {
  return `<svg class="icone-titulo-svg" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false">${DESENHOS[nome]}</svg>`;
}

/** O elemento do ícone, na mesma caixa dos pixicones (o leiaute dos botões não muda). */
export function iconeTitulo(nome: NomeIconeTitulo): HTMLElement {
  const s = document.createElement('span');
  s.className = 'pixicone-caixa icone-titulo';
  s.innerHTML = svgIconeTitulo(nome);
  return s;
}

export const ehIconeTitulo = (nome: string): nome is NomeIconeTitulo => nome in DESENHOS;

/** O tamanho: um tico maior que o pixicone, que tinha a borda de massinha ocupando a caixa. */
export const CSS_ICONES_TITULO = `
.icone-titulo-svg { width: 1.2em; height: 1.2em; overflow: visible; }
/* no computador, o título aumentava o pixicone para 1,4 (pequeno, a massinha embolava); o vetor
   não embola, e grande assim o "Personagem" quebrava a linha */
@media (min-aspect-ratio: 1/1) and (min-height: 521px) {
  .titulo-menu > .menu-titulo .botao-jogo .icone.icone-titulo { font-size: 1.12em; }
}
`;
