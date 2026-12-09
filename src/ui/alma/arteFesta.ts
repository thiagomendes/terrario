/**
 * Spec 027 (T17): os desenhos das missões n1 a n5 da Noite das Fantasias, no jeito da 023, da
 * 031 e da Vila: quadro de 64 × 64, contorno marrom macio, a sombra embaixo e o risquinho de
 * brilho. Nada de susto: olhos redondos, carinhas sorrindo. A T19 confere a leitura a 28 px.
 */
const C = '#5a3a22';
const L = 'stroke-linejoin="round" stroke-linecap="round"';
const s = (w = 3) => `stroke="${C}" stroke-width="${w}" ${L}`;
const svg = (corpo: string) =>
  `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${corpo}</svg>`;
/** Um desenho dentro de outro (o coração no colo, o lampião na porta). */
const dentro = (corpo: string, x: number, y: number, t: number) =>
  `<svg x="${x}" y="${y}" width="${t}" height="${t}" viewBox="0 0 64 64">${corpo}</svg>`;
const sombra = (cx = 32, cy = 58, rx = 20) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="3.5" fill="#000" opacity="0.14"/>`;

const ROXO = '#8a4fc8';
const ROXO_ESCURO = '#6a3aa0';
const LARANJA = '#ff9a2e';

// ------------------------------------------------------------------ peças
/** A sacola com o que vai dentro dela (os docinhos aparecem saindo pela boca, atrás da beira). */
const sacolaCom = (dentroDela: string) => `
  ${sombra()}
  <path d="M22 22 Q22 10 32 10 Q42 10 42 22" fill="none" stroke="${C}" stroke-width="4" stroke-linecap="round"/>
  <path d="M13 22 H51 L47 56 Q32 59 17 56 Z" fill="${ROXO}" ${s()}/>
  ${dentroDela}
  <rect x="13" y="21" width="38" height="7" rx="3" fill="${LARANJA}" ${s(2.5)}/>
  <circle cx="26" cy="40" r="2.6" fill="${C}"/><circle cx="38" cy="40" r="2.6" fill="${C}"/>
  <path d="M26 47 Q32 51 38 47" fill="none" stroke="${C}" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M18 33 Q19 44 21 52" fill="none" stroke="#b58ae6" stroke-width="3" stroke-linecap="round"/>`;

const docinhos = `
  <circle cx="21" cy="18" r="7.5" fill="#f4a0c0" ${s(2.5)}/>
  <circle cx="43" cy="18" r="7.5" fill="${LARANJA}" ${s(2.5)}/>
  <circle cx="32" cy="14" r="7.5" fill="#7a4a2a" ${s(2.5)}/>
  <path d="M29 11 l1.5 1 M34 10.5 l-1 1.6 M31 15.5 l1.6 -.4 M35.5 14.5 l-.6 1.6" stroke="${LARANJA}" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M18 15 Q21 13 24 15" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
  <path d="M40 15 Q43 13 46 15" fill="none" stroke="#ffd08a" stroke-width="2" stroke-linecap="round"/>`;
const sacola = sacolaCom('');

const lanterna = (acesa: boolean) => `
  ${sombra(32, 59, 14)}
  ${acesa ? `<circle cx="32" cy="36" r="24" fill="#ffd96a" opacity="0.35"/>` : ''}
  <path d="M25 12 Q32 4 39 12" fill="none" stroke="${C}" stroke-width="3.5" stroke-linecap="round"/>
  <rect x="21" y="12" width="22" height="7" rx="3" fill="${ROXO_ESCURO}" ${s(2.5)}/>
  <path d="M19 19 H45 L43 49 H21 Z" fill="${acesa ? '#ffe27a' : '#8b8796'}" ${s()}/>
  ${acesa ? `<ellipse cx="32" cy="35" rx="6" ry="9" fill="#fff6c8"/>` : ''}
  <path d="M32 19 V49 M19.7 34 H44.3" stroke="${ROXO_ESCURO}" stroke-width="2.5"/>
  <rect x="18" y="49" width="28" height="7" rx="3" fill="${ROXO_ESCURO}" ${s(2.5)}/>
  <path d="M24 23 L23.4 31" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity="${acesa ? 0.8 : 0.4}"/>`;

/** A Lulu: o lençol de capuz (a cúpula com a abertura oval) e a carinha tímida. */
const lulu = (rindo: boolean) => `
  ${sombra(32, 59, 18)}
  ${
    rindo
      ? `<path d="M16 32 Q8 22 11 12" fill="none" stroke="#f4f0fa" stroke-width="7" stroke-linecap="round"/>
  <path d="M16 32 Q8 22 11 12" fill="none" ${s(2.5)}/>
  <path d="M48 32 Q56 22 53 12" fill="none" stroke="#f4f0fa" stroke-width="7" stroke-linecap="round"/>
  <path d="M48 32 Q56 22 53 12" fill="none" ${s(2.5)}/>`
      : ''
  }
  <path d="M14 56 Q12 30 18 20 Q24 9 32 9 Q40 9 46 20 Q52 30 50 56 Q46 52 42 56 Q37 52 32 56 Q27 52 22 56 Q18 52 14 56 Z" fill="#f4f0fa" ${s()}/>
  <ellipse cx="32" cy="29" rx="11" ry="10" fill="#f6c8a4" ${s(2.5)}/>
  <circle cx="28" cy="28" r="2.2" fill="${C}"/><circle cx="36" cy="28" r="2.2" fill="${C}"/>
  ${
    rindo
      ? `<path d="M27 32 Q32 38 37 32 Z" fill="#c8506a" ${s(2)}/>`
      : `<path d="M29 33 Q32 35 35 33" fill="none" stroke="${C}" stroke-width="2" stroke-linecap="round"/>`
  }
  <circle cx="25" cy="32" r="2" fill="#ff9aa8" opacity="0.7"/><circle cx="39" cy="32" r="2" fill="#ff9aa8" opacity="0.7"/>
  <path d="M19 26 Q20 18 26 14" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;

/**
 * O Conde Dudu (T19, no cartão da n2): o vampirinho de brinquedo, a carinha redonda e corada, o
 * cabelo roxo-escuro com o topete, a gola alta roxa de forro laranja aberta em leque atrás da
 * cabeça e a gravatinha. Sem presas e sem nada de bravo: `sorrindo` abre o sorriso (o bosque aceso);
 * sem ele, a boquinha preocupada e as sobrancelhas para cima (o medo do escuro, fofo).
 */
const dudu = (sorrindo: boolean) => `
  ${sombra(32, 59, 18)}
  <path d="M8 40 Q6 18 18 10 L26 26 Z" fill="${LARANJA}" ${s(2.5)}/>
  <path d="M56 40 Q58 18 46 10 L38 26 Z" fill="${LARANJA}" ${s(2.5)}/>
  <path d="M11 40 Q10 22 19 14 L25 28 Z" fill="${ROXO}"/>
  <path d="M53 40 Q54 22 45 14 L39 28 Z" fill="${ROXO}"/>
  <path d="M16 56 Q16 44 32 42 Q48 44 48 56 Z" fill="${ROXO_ESCURO}" ${s()}/>
  <path d="M27 44 L32 50 L37 44 Z" fill="#fff6e8" ${s(2)}/>
  <path d="M29 50 L32 47 L35 50 L32 53 Z" fill="${LARANJA}" ${s(1.6)}/>
  <circle cx="32" cy="29" r="15" fill="#f6d2b4" ${s()}/>
  <path d="M17 26 Q18 12 32 12 Q46 12 47 26 Q40 19 34 22 L32 26 L30 22 Q24 19 17 26 Z" fill="#3e2a52" ${s(2.5)}/>
  <circle cx="26" cy="30" r="2.8" fill="${C}"/><circle cx="38" cy="30" r="2.8" fill="${C}"/>
  <circle cx="27" cy="29" r="1" fill="#fff"/><circle cx="39" cy="29" r="1" fill="#fff"/>
  <circle cx="22" cy="35" r="2.6" fill="#ff9aa8" opacity="0.7"/><circle cx="42" cy="35" r="2.6" fill="#ff9aa8" opacity="0.7"/>
  ${
    sorrindo
      ? `<path d="M26 35 Q32 42 38 35 Q32 38 26 35 Z" fill="#c8506a" ${s(2)}/>`
      : `<path d="M28 38 Q32 35 36 38" fill="none" stroke="${C}" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M22 24 L28 22.5 M42 24 L36 22.5" stroke="${C}" stroke-width="2" stroke-linecap="round"/>`
  }`;

/** A abóbora de carinha (olhos redondos e o sorriso), o lampião que vai na porta da Vovó. */
const aboboraCarinha = `
  ${sombra(32, 58, 22)}
  <path d="M32 16 Q31 8 36 6" fill="none" stroke="#4f8a3a" stroke-width="4" stroke-linecap="round"/>
  <ellipse cx="20" cy="37" rx="12" ry="19" fill="${LARANJA}" ${s()}/>
  <ellipse cx="44" cy="37" rx="12" ry="19" fill="${LARANJA}" ${s()}/>
  <ellipse cx="32" cy="37" rx="13" ry="20" fill="#ffb04a" ${s()}/>
  <circle cx="25" cy="33" r="4" fill="#ffd94a" ${s(2)}/><circle cx="39" cy="33" r="4" fill="#ffd94a" ${s(2)}/>
  <path d="M22 42 Q32 52 42 42 Q32 46 22 42 Z" fill="#ffd94a" ${s(2)}/>
  <path d="M14 28 Q15 22 19 19" fill="none" stroke="#ffd08a" stroke-width="3" stroke-linecap="round"/>`;

/** O Tufinho: cor de carvão, o focinho clarinho, olhos redondos e o laço roxo. */
const tufinho = `
  ${sombra(32, 58, 18)}
  <path d="M50 46 Q60 40 56 28" fill="none" stroke="#4a4752" stroke-width="6" stroke-linecap="round"/>
  <path d="M14 26 L16 7 L29 18 Z" fill="#4a4752" ${s()}/><path d="M50 26 L48 7 L35 18 Z" fill="#4a4752" ${s()}/>
  <path d="M18 20 L18.5 12 L24 17 Z M46 20 L45.5 12 L40 17 Z" fill="#c98aa0"/>
  <ellipse cx="32" cy="34" rx="20" ry="18" fill="#4a4752" ${s()}/>
  <ellipse cx="32" cy="41" rx="9" ry="6.5" fill="#d9d4de"/>
  <circle cx="24.5" cy="32" r="4.6" fill="#ffe27a"/><circle cx="39.5" cy="32" r="4.6" fill="#ffe27a"/>
  <circle cx="25" cy="32.5" r="2.6" fill="${C}"/><circle cx="40" cy="32.5" r="2.6" fill="${C}"/>
  <circle cx="26" cy="31" r="1.1" fill="#fff"/><circle cx="41" cy="31" r="1.1" fill="#fff"/>
  <path d="M30 38.5 L34 38.5 L32 41 Z" fill="#ff8aa0"/>
  <path d="M32 41 Q30 44 28 43 M32 41 Q34 44 36 43" fill="none" stroke="${C}" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M24 52 L32 49 L40 52 L32 55 Z" fill="${ROXO}" ${s(2)}/>
  <path d="M19 26 Q21 20 26 18" fill="none" stroke="#77737f" stroke-width="2.5" stroke-linecap="round"/>`;

const patinha = (cx: number, cy: number, k: number, cor = '#4a4752') => `
  <ellipse cx="${cx}" cy="${cy + 3 * k}" rx="${5 * k}" ry="${4.2 * k}" fill="${cor}"/>
  <circle cx="${cx - 5 * k}" cy="${cy - 3 * k}" r="${2 * k}" fill="${cor}"/>
  <circle cx="${cx - 1.8 * k}" cy="${cy - 5.8 * k}" r="${2 * k}" fill="${cor}"/>
  <circle cx="${cx + 1.8 * k}" cy="${cy - 5.8 * k}" r="${2 * k}" fill="${cor}"/>
  <circle cx="${cx + 5 * k}" cy="${cy - 3 * k}" r="${2 * k}" fill="${cor}"/>`;

const coracao = `<path d="M32 54 Q8 38 12 22 Q16 10 28 14 Q32 16 32 20 Q32 16 36 14 Q48 10 52 22 Q56 38 32 54 Z" fill="#ff6a8a" ${s()}/>`;

const porta = `
  ${sombra(32, 59, 22)}
  <path d="M14 58 V24 Q14 8 32 8 Q50 8 50 24 V58 Z" fill="#7a4a8a" ${s()}/>
  <path d="M20 58 V26 Q20 14 32 14 Q44 14 44 26 V58" fill="none" stroke="#5e3670" stroke-width="2.5"/>
  <circle cx="42" cy="38" r="2.4" fill="#ffc93d" ${s(1.8)}/>`;

// ------------------------------------------------------------------ parte 3 (T36): n9 e n10
/** A estrelinha de cinco pontas (o rastro da vassoura, o brilho dos arcos acesos), de raio `r`. */
const estrela = (cx: number, cy: number, r: number, cor: string) => {
  const p: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const k = i % 2 ? r * 0.45 : r;
    p.push(`${(cx + Math.cos(a) * k).toFixed(1)} ${(cy + Math.sin(a) * k).toFixed(1)}`);
  }
  return `<path d="M${p.join(' L')} Z" fill="${cor}" ${s(1.3)}/>`;
};

/**
 * A vassoura da n9, voando em diagonal (portão visual da parte 3, 3ª revisão: a vassoura-patinete
 * de lado, no tamanho do celular, parecia um patinete ou um carrinho de mão). O que diz "vassoura"
 * é a palha: grande e aberta em leque embaixo, com os fios e as pontas soltas, amarrada pela fita
 * laranja; o cabo sobe até a bolinha roxa, e as estrelinhas do rastro ficam no alto.
 */
const vassoura = (() => {
  // (o eixo da vassoura, da fita para a ponta do cabo, e o lado dele)
  const [tx, ty] = [27, 35];
  const [dx, dy] = [0.753, -0.659];
  const [nx, ny] = [0.659, 0.753];
  const p = (a: number, b: number) => `${(tx + dx * a + nx * b).toFixed(1)} ${(ty + dy * a + ny * b).toFixed(1)}`;
  // a palha, da fita (meia largura 5) ao leque (meia largura 12, a 21 para trás), com a beira
  // de baixo em dentes
  const dentes: string[] = [];
  for (let i = 0; i <= 8; i++) {
    const b = 12 - (24 * i) / 8;
    dentes.push(p(i % 2 ? -23 : -20.5, b));
  }
  const palha = `M${p(0, -5)} L${p(0, 5)} L${dentes.join(' L')} Z`;
  const fios = [-0.75, -0.25, 0.25, 0.75].map((k) => `M${p(-2, k * 4)} L${p(-21, k * 10)}`).join(' ');
  return `
  ${sombra(30, 60, 22)}
  ${estrela(10, 14, 5, '#ffd45a')}${estrela(21, 7, 3.4, '#c9a6f0')}${estrela(5, 27, 3, '#ffd45a')}
  <path d="M${p(0, 0)} L${p(36, 0)}" stroke="#9a6a3a" stroke-width="5.5" stroke-linecap="round"/>
  <circle cx="${p(37, 0).split(' ')[0]}" cy="${p(37, 0).split(' ')[1]}" r="4" fill="${ROXO}" ${s(1.6)}/>
  <path d="${palha}" fill="#f0c95a" stroke="${C}" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="${fios}" stroke="#c99a32" stroke-width="2" stroke-linecap="round"/>
  <path d="M${p(0, -6.5)} L${p(0, 6.5)}" stroke="${LARANJA}" stroke-width="5" stroke-linecap="round"/>
  <path d="M${p(0, -6.5)} L${p(0, 6.5)}" stroke="${C}" stroke-width="1.2" stroke-linecap="round" opacity="0.5"/>`;
})();

/**
 * O arco de lanternas (o da rua e da praça), como ele é no mundo (portão visual da parte 3, M3: o
 * desenho era um arco curvo, e o do mundo é reto): os dois postes roxos quadrados com as duas
 * argolas laranja e o pé largo escuro, a trave reta roxa escura por cima com a faixa laranja
 * embaixo, a abóbora no meio dela e três lanterninhas penduradas; acesas, o vidro amarelo e o
 * brilho em volta.
 */
const arcoLanternas = (acesas: boolean) => {
  const TRAVE = 21;
  const lanterninha = (x: number) => {
    const y = TRAVE + 4;
    return `
    <path d="M${x} ${TRAVE} V${y}" stroke="${C}" stroke-width="2"/>
    ${acesas ? `<circle cx="${x}" cy="${y + 8}" r="9.5" fill="#ffd96a" opacity="0.4"/>` : ''}
    <rect x="${x - 4.5}" y="${y}" width="9" height="3.5" rx="1.5" fill="${ROXO_ESCURO}" ${s(1.8)}/>
    <rect x="${x - 4}" y="${y + 3.5}" width="8" height="10" rx="2" fill="${acesas ? '#ffe27a' : '#8b8796'}" ${s(2)}/>
    ${acesas ? `<ellipse cx="${x}" cy="${y + 8.5}" rx="2.2" ry="3.4" fill="#fff6c8"/>` : ''}
    <rect x="${x - 3}" y="${y + 13.5}" width="6" height="2.5" rx="1" fill="${ROXO_ESCURO}" ${s(1.5)}/>`;
  };
  return `
  ${sombra(32, 58, 27)}
  <rect x="4.5" y="51" width="13" height="7" rx="2" fill="#4a2a6a" ${s(2.2)}/>
  <rect x="46.5" y="51" width="13" height="7" rx="2" fill="#4a2a6a" ${s(2.2)}/>
  <rect x="7.5" y="18" width="7" height="34" rx="1.5" fill="${ROXO}" ${s(2.5)}/>
  <rect x="49.5" y="18" width="7" height="34" rx="1.5" fill="${ROXO}" ${s(2.5)}/>
  <path d="M10.5 24 V48 M52.5 24 V48" stroke="#b58ae6" stroke-width="1.8" stroke-linecap="round"/>
  <rect x="6.5" y="30" width="9" height="3" rx="1" fill="${LARANJA}" ${s(1.5)}/>
  <rect x="48.5" y="30" width="9" height="3" rx="1" fill="${LARANJA}" ${s(1.5)}/>
  <rect x="6.5" y="42" width="9" height="3" rx="1" fill="${LARANJA}" ${s(1.5)}/>
  <rect x="48.5" y="42" width="9" height="3" rx="1" fill="${LARANJA}" ${s(1.5)}/>
  <rect x="3" y="11" width="58" height="9" rx="2.5" fill="${ROXO_ESCURO}" ${s(2.5)}/>
  <path d="M5.5 ${TRAVE - 1.2} H58.5" stroke="${LARANJA}" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M7 14 H22" stroke="#9a72d0" stroke-width="1.8" stroke-linecap="round"/>
  ${lanterninha(20)}${lanterninha(32)}${lanterninha(44)}
  <path d="M32 6 Q33 3.5 35 3" fill="none" stroke="#4a8a3a" stroke-width="2" stroke-linecap="round"/>
  <ellipse cx="32" cy="8.5" rx="5.5" ry="3.6" fill="${LARANJA}" ${s(1.6)}/>
  <path d="M32 5.5 V11.5" stroke="#e07a1a" stroke-width="1.2" stroke-linecap="round"/>`;
};

/**
 * O vagãozinho do Trem das Risadas, como o primeiro do mundo (portão visual da parte 3, M3: o
 * desenho era laranja, e o vagão onde a criança senta é roxo): a banheira roxa aberta com a
 * beirada creme, as bolinhas de abóbora do lado, o encosto de madeira do banco aparecendo e as
 * rodas escuras de miolo laranja.
 */
const vagaozinho = `
  ${sombra(32, 58, 25)}
  <rect x="13" y="16" width="38" height="12" rx="2" fill="#9a6a3a" ${s(2.5)}/>
  <path d="M17 21 H47" stroke="#c8925a" stroke-width="2" stroke-linecap="round"/>
  <path d="M7 27 H57 V45 Q57 50 52 50 H12 Q7 50 7 45 Z" fill="${ROXO}" ${s()}/>
  <rect x="5" y="23" width="54" height="7" rx="3" fill="#fff3dc" ${s(2.5)}/>
  <path d="M12 34 Q11.5 40 13 45" fill="none" stroke="#b58ae6" stroke-width="2.5" stroke-linecap="round"/>
  <ellipse cx="22" cy="39" rx="3.4" ry="4" fill="${LARANJA}" ${s(1.8)}/>
  <ellipse cx="42" cy="39" rx="3.4" ry="4" fill="${LARANJA}" ${s(1.8)}/>
  <path d="M22 35 V33.5 M42 35 V33.5" stroke="#4a8a3a" stroke-width="1.8" stroke-linecap="round"/>
  <rect x="8" y="49" width="48" height="4" rx="1.5" fill="#4a2a6a" ${s(2)}/>
  <circle cx="18" cy="53" r="5.5" fill="#4a3a5a" ${s(2.5)}/><circle cx="46" cy="53" r="5.5" fill="#4a3a5a" ${s(2.5)}/>
  <circle cx="18" cy="53" r="2" fill="${LARANJA}"/><circle cx="46" cy="53" r="2" fill="${LARANJA}"/>`;

/** A mãozinha acenando (a palma aberta, os dedinhos para cima) com os risquinhos do aceno. */
const maozinha = `
  ${sombra(34, 60, 14)}
  <path d="M8 14 Q4 20 7 27 M13 10 Q9 15 11 21" fill="none" stroke="${C}" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M57 14 Q61 20 58 27 M52 8 Q56 13 54 19" fill="none" stroke="${C}" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M25 58 L21 45 L14 35 Q11 31 14.5 29 Q17.5 27.5 20 31 L23 35 L23 17 Q23 13 26.5 13 Q30 13 30 17 L30 31 L30 13 Q30 9 33.5 9 Q37 9 37 13 L37 31 L37 15 Q37 11 40.5 11 Q44 11 44 15 L44 32 L44 21 Q44 17 47.5 17 Q51 17 51 21 L51 42 Q51 53 45 58 Z" fill="#f6d2b4" ${s()}/>
  <path d="M25 22 Q25.5 18 27.5 16.5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.8"/>`;

/** O fantasminha de lençol acenando (a carinha sorrindo, o bracinho para cima). */
const fantasminha = `
  ${sombra(32, 59, 17)}
  <path d="M45 33 Q54 25 52 13" fill="none" stroke="${C}" stroke-width="10.5" stroke-linecap="round"/>
  <path d="M45 33 Q54 25 52 13" fill="none" stroke="#f4f0fa" stroke-width="6" stroke-linecap="round"/>
  <path d="M57 7 Q61 11 59 16 M47 6 Q50 4 53 5" fill="none" stroke="${C}" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M14 56 Q12 30 18 20 Q24 9 32 9 Q40 9 46 20 Q52 30 50 56 Q46 52 42 56 Q37 52 32 56 Q27 52 22 56 Q18 52 14 56 Z" fill="#f4f0fa" ${s()}/>
  <ellipse cx="26" cy="29" rx="2.8" ry="3.6" fill="${C}"/><ellipse cx="38" cy="29" rx="2.8" ry="3.6" fill="${C}"/>
  <circle cx="27" cy="27.6" r="1.1" fill="#fff"/><circle cx="39" cy="27.6" r="1.1" fill="#fff"/>
  <circle cx="22" cy="35" r="2.4" fill="#ff9aa8" opacity="0.7"/><circle cx="42" cy="35" r="2.4" fill="#ff9aa8" opacity="0.7"/>
  <path d="M27 36 Q32 42 37 36 Z" fill="#c8506a" ${s(2)}/>
  <path d="M19 27 Q20 19 26 15" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;

// ------------------------------------------------------------------ os nomes das missões
export const ARTE_FESTA: Record<string, string> = {
  /** n1: a sacola vazia (o que fazer), a sacola cheia de doces (como fica). */
  sacolaVazia: svg(sacola),
  sacolaCheia: svg(sacolaCom(docinhos)),
  /** n1: a campainha da porta (o botão dourado na plaquinha roxa) com a mãozinha tocando. */
  campainha: svg(`
    ${sombra(32, 59, 16)}
    <rect x="14" y="8" width="36" height="48" rx="10" fill="${ROXO}" ${s()}/>
    <circle cx="32" cy="27" r="11" fill="#ffc93d" ${s()}/>
    <circle cx="32" cy="27" r="5.5" fill="#ffe27a"/>
    <path d="M22 42 Q32 47 42 42" fill="none" stroke="#c9a2f0" stroke-width="3" stroke-linecap="round"/>
    <path d="M50 16 Q55 20 55 26 M53 10 Q60 16 60 26" fill="none" stroke="${LARANJA}" stroke-width="3" stroke-linecap="round"/>`),
  /** n2: a lanterna apagada, a acesa e o caminho do bosque aceso (três lanternas). */
  lanternaApagada: svg(lanterna(false)),
  lanternaAcesa: svg(lanterna(true)),
  /** n2 (T19): o Conde Dudu no cartão (com medo do escuro), e sorrindo no bosque aceso. */
  dudu: svg(dudu(false)),
  bosqueAceso: svg(`
    <path d="M4 60 Q32 44 60 60 Z" fill="#b89ad8"/>
    ${dentro(lanterna(true), -4, 2, 30)}
    ${dentro(lanterna(true), 38, 2, 30)}
    ${dentro(dudu(true), 14, 18, 38)}`),
  /** n3: a Lulu tímida (o que achar) e a Lulu achada, rindo de braços para cima. */
  lulu: svg(lulu(false)),
  luluAchada: svg(lulu(true)),
  /** n4: a abóbora de carinha, e o lampião na porta da Vovó. */
  aboboraCarinha: svg(aboboraCarinha),
  portaLampiao: svg(`${porta}${dentro(aboboraCarinha, 2, 34, 28)}`),
  /** n5: o Tufinho, as patinhas dele e o Tufinho com o coração (no colo da Vovó). */
  tufinho: svg(tufinho),
  patinhas: svg(`${patinha(20, 46, 1.4)}${patinha(44, 22, 1.4)}`),
  tufinhoColo: svg(`${tufinho}${dentro(coracao, 40, 0, 24)}`),
  // ---------------------------------------------------------------- parte 2 (T29): n6 a n8
  // (os desenhos do cartão no jeito da parte 1; o acabamento fino é da T30)
  /** n6: o caldeirão da Vovó borbulhando (as bolhas roxas e laranja, nunca em arco-íris). */
  // (T30: o caldeirão do jeito do da lareira: o bojo roxo, a borda escura, a poção lilás, as
  // bolhas roxas e douradas, e o fogo manso de brinquedo embaixo)
  caldeiraoVovo: svg(`
    ${sombra(32, 60, 20)}
    <path d="M22 58 Q20 52 25 50 Q24 55 28 56 Q28 50 32 48 Q34 53 37 55 Q40 51 39 50 Q44 52 42 58 Z" fill="#ffb02e" ${s(2)}/>
    <circle cx="24" cy="14" r="4.5" fill="${ROXO}" ${s(2)}/>
    <circle cx="35" cy="8" r="3.5" fill="#ffc93d" ${s(2)}/>
    <circle cx="42" cy="17" r="3" fill="#ffc93d" ${s(2)}/>
    <path d="M10 25 H54 Q57 50 32 52 Q7 50 10 25 Z" fill="#6a46a4" ${s()}/>
    <ellipse cx="32" cy="25" rx="22" ry="6" fill="#4a2f78" ${s()}/>
    <ellipse cx="32" cy="25" rx="16" ry="3.4" fill="#c9a2f0"/>
    <path d="M16 32 Q17 42 22 47" fill="none" stroke="#a585dc" stroke-width="3" stroke-linecap="round"/>`),
  /**
   * n6: a poção pronta (3ª rodada do portão da parte 2: desenhada, limpa como os cartões da n7 e
   * da n8; a miniatura do item, ampliada no cartão, saía serrilhada e com halo): o vidrinho
   * redondo de suco de uva, o anel dourado no gargalo, a rolha e as bolhinhas.
   */
  pocaoUva: svg(`
    ${sombra(32, 60, 16)}
    <rect x="26" y="8" width="12" height="9" rx="3" fill="#a9743f" ${s(2.5)}/>
    <rect x="25" y="16" width="14" height="6" rx="2.5" fill="#ffc93d" ${s(2.5)}/>
    <circle cx="32" cy="40" r="18" fill="#8a52cc" ${s()}/>
    <path d="M16 42 Q32 50 48 42 Q46 55 32 57 Q18 55 16 42 Z" fill="#6a3aa8"/>
    <path d="M22 32 Q24 26 30 25" fill="none" stroke="#e6d4ff" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="38" cy="36" r="2.6" fill="#c9a2f0"/>
    <circle cx="27" cy="45" r="2" fill="#c9a2f0"/>
    <circle cx="35" cy="49" r="1.6" fill="#c9a2f0"/>`),
  /** n6: a hortelã (o raminho de folhas verdes do canteiro). */
  hortela: svg(`
    ${sombra(32, 59, 12)}
    <path d="M32 58 V20" stroke="#4a6a2a" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M32 44 Q14 44 12 30 Q28 28 32 42 Z" fill="#6bbf5a" ${s(2.5)}/>
    <path d="M32 36 Q50 36 52 22 Q36 20 32 34 Z" fill="#6bbf5a" ${s(2.5)}/>
    <path d="M32 24 Q22 18 24 8 Q36 10 32 22 Z" fill="#8ad46e" ${s(2.5)}/>
    <path d="M16 31 Q22 36 30 41 M48 23 Q42 28 34 33" fill="none" stroke="#3f8a34" stroke-width="1.8" stroke-linecap="round"/>`),
  /** n6: as três frutas da poção juntas (a uva, a folha de hortelã e a maçã). */
  frutasPocao: svg(`
    ${sombra(32, 59, 22)}
    <circle cx="16" cy="40" r="5" fill="${ROXO}" ${s(2)}/><circle cx="24" cy="40" r="5" fill="${ROXO}" ${s(2)}/>
    <circle cx="20" cy="48" r="5" fill="${ROXO}" ${s(2)}/><circle cx="20" cy="32" r="5" fill="${ROXO}" ${s(2)}/>
    <path d="M44 22 Q30 22 28 10 Q42 8 44 22 Z" fill="#6bbf5a" ${s(2.5)}/>
    <circle cx="44" cy="44" r="12" fill="#e8303a" ${s()}/>
    <path d="M44 32 V27" stroke="#6a4a2a" stroke-width="3" stroke-linecap="round"/>
    <path d="M38 40 Q39 36 42 35" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`),
  /** n7: o espelho mágico (a moldura dourada em arco com a lua em cima). */
  // (T30: do jeito do da Loja: o arco dourado, o vidro lilás-prata com o risco de brilho e a lua
  // crescente em cima, com as duas estrelinhas)
  espelhoMagico: svg(`
    ${sombra(32, 60, 16)}
    <path d="M14 58 V28 Q14 12 32 12 Q50 12 50 28 V58 Z" fill="#ffc93d" ${s()}/>
    <path d="M19 54 V29 Q19 17 32 17 Q45 17 45 29 V54 Z" fill="#e4dbf6" ${s(2)}/>
    <path d="M25 28 L33 42 M30 25 L37 37" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.95"/>
    <path d="M30 2 A6 6 0 1 0 36 9 A4.5 4.5 0 1 1 30 2 Z" fill="#ffc93d" ${s(1.8)}/>
    <path d="M10 10 l1.4 2.8 l3 .5 l-2.2 2 l.5 3 l-2.7 -1.4 l-2.7 1.4 l.5 -3 l-2.2 -2 l3 -.5 Z" fill="#ffc93d" ${s(1.2)}/>
    <path d="M54 10 l1.4 2.8 l3 .5 l-2.2 2 l.5 3 l-2.7 -1.4 l-2.7 1.4 l.5 -3 l-2.2 -2 l3 -.5 Z" fill="#ffc93d" ${s(1.2)}/>`),
  /** n7: o cabide com a capa (vestir na arara da Loja). */
  cabideFantasia: svg(`
    ${sombra(32, 59, 16)}
    <path d="M32 14 Q32 6 38 8 Q42 10 38 14" fill="none" stroke="${C}" stroke-width="3" stroke-linecap="round"/>
    <path d="M10 26 L32 14 L54 26 Z" fill="#c8863a" ${s()}/>
    <path d="M16 26 Q14 46 20 56 H44 Q50 46 48 26 Z" fill="${ROXO}" ${s()}/>
    <path d="M24 26 Q32 34 40 26" fill="${LARANJA}" ${s(2.5)}/>
    <path d="M22 32 Q21 44 24 52" fill="none" stroke="#b58ae6" stroke-width="3" stroke-linecap="round"/>`),
  /**
   * n7: o desfile no palco: a criança vestida de bruxinha com a cara dos nossos bonecos (a cabeça
   * quadrada de cantos redondos, os olhões com o brilho, as bochechas e a franja), o chapéu de
   * bruxa da fantasia (a fita verde e a bolinha laranja na ponta caída) e as estrelinhas.
   */
  desfile: svg(`
    <rect x="4" y="50" width="56" height="10" rx="3" fill="#7a4fa8" ${s()}/>
    <path d="M4 50 H60" stroke="${LARANJA}" stroke-width="3"/>
    <rect x="23" y="38" width="18" height="13" rx="4" fill="${ROXO}" ${s(2.5)}/>
    <rect x="18" y="39" width="6" height="9" rx="3" fill="${ROXO}" ${s(2)}/>
    <rect x="40" y="39" width="6" height="9" rx="3" fill="${ROXO}" ${s(2)}/>
    <rect x="18" y="17" width="28" height="23" rx="7" fill="#f6d2b4" ${s()}/>
    <path d="M18 25 Q18 17 26 17 H38 Q46 17 46 25 Q40 21 32 23 Q24 21 18 25 Z" fill="#6a4028" ${s(2)}/>
    <ellipse cx="26.5" cy="29" rx="2.8" ry="3.6" fill="${C}"/><ellipse cx="37.5" cy="29" rx="2.8" ry="3.6" fill="${C}"/>
    <circle cx="27.4" cy="27.6" r="1.1" fill="#fff"/><circle cx="38.4" cy="27.6" r="1.1" fill="#fff"/>
    <circle cx="22.5" cy="34" r="2.4" fill="#ff9aa8" opacity="0.75"/><circle cx="41.5" cy="34" r="2.4" fill="#ff9aa8" opacity="0.75"/>
    <path d="M29 35 Q32 38 35 35" fill="none" stroke="${C}" stroke-width="2" stroke-linecap="round"/>
    <ellipse cx="32" cy="17" rx="18" ry="3.6" fill="${ROXO_ESCURO}" ${s(2.5)}/>
    <path d="M23 16 Q26 6 32 3 Q38 2 44 7 Q39 7 38 11 L41 16 Z" fill="${ROXO}" ${s(2.5)}/>
    <path d="M24 14 Q32 11.5 40.6 14" fill="none" stroke="#5f7d34" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="45" cy="8" r="2.8" fill="#ef8a2c" ${s(1.6)}/>
    <path d="M8 24 l2 4 l4 1 l-3 3 l1 4 l-4 -2 l-4 2 l1 -4 l-3 -3 l4 -1 Z" fill="#ffd45a" ${s(1.5)}/>
    <path d="M53 22 l2 4 l4 1 l-3 3 l1 4 l-4 -2 l-4 2 l1 -4 l-3 -3 l4 -1 Z" fill="#ffd45a" ${s(1.5)}/>`),
  /** n8: o bumbo do Bento (o tambor grande de lado, com a baqueta). */
  // (T30: do jeito do do palco: o aro dourado, o corpo roxo, a pele creme com a estrela)
  bumbo: svg(`
    ${sombra(32, 59, 20)}
    <ellipse cx="32" cy="34" rx="23" ry="21" fill="#ffc93d" ${s()}/>
    <ellipse cx="32" cy="34" rx="19" ry="17" fill="${ROXO}" ${s(2)}/>
    <ellipse cx="32" cy="34" rx="14" ry="12.5" fill="#f4ead8" ${s(2.5)}/>
    <path d="M32 26 l2.4 4.8 l5.2 .8 l-3.8 3.6 l.9 5.2 l-4.7 -2.5 l-4.7 2.5 l.9 -5.2 l-3.8 -3.6 l5.2 -.8 Z" fill="#ffc93d" ${s(1.5)}/>
    <path d="M48 6 L40 18" stroke="#8a5a2a" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="39" cy="19" r="4" fill="#f4ead8" ${s(2)}/>`),
  /** n8: a banda tocando no palco (o bumbo, as notinhas e as estrelinhas). */
  bandaShow: svg(`
    <rect x="4" y="48" width="56" height="10" rx="3" fill="#7a4fa8" ${s()}/>
    <ellipse cx="22" cy="34" rx="13" ry="12" fill="#ffc93d" ${s(2.5)}/>
    <ellipse cx="22" cy="34" rx="10.5" ry="9.5" fill="${ROXO}" ${s(1.5)}/>
    <ellipse cx="22" cy="34" rx="7" ry="6" fill="#f4ead8" ${s(2)}/>
    <path d="M40 30 V14 L54 10 V26" fill="none" stroke="${ROXO_ESCURO}" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="37" cy="31" rx="4" ry="3" fill="${ROXO_ESCURO}"/><ellipse cx="51" cy="27" rx="4" ry="3" fill="${ROXO_ESCURO}"/>
    <path d="M44 44 l2 4 l4 1 l-3 3 l1 4 l-4 -2 l-4 2 l1 -4 l-3 -3 l4 -1 Z" fill="#ffd45a" ${s(1.5)}/>
    <path d="M8 12 l1.5 3 l3 .8 l-2.2 2.2 l.6 3 l-2.9 -1.5 l-2.9 1.5 l.6 -3 l-2.2 -2.2 l3 -.8 Z" fill="${LARANJA}" ${s(1.2)}/>`),
  /** O mundo no baú (as habilidades que a festa alimenta): a abóbora de carinha no roxo. */
  mundoFesta: svg(`
    <rect x="6" y="6" width="52" height="52" rx="12" fill="${ROXO_ESCURO}" ${s()}/>
    ${dentro(aboboraCarinha, 10, 10, 44)}
    <circle cx="48" cy="15" r="4" fill="#fff6c8"/>`),
  /**
   * Parte 3 (T32): "Guardar vassoura" na roda: a vassoura-patinete de lado (a palha deitada, o
   * cabo em pé com os pegadores roxos e o lacinho laranja) e a setinha laranja que desce.
   */
  guardarVassoura: svg(`
    ${sombra(30, 50, 22)}
    <path d="M8 36 L10 46 H46 Q48 41 46 36 Z" fill="#e6bd52" ${s(2.6)}/>
    <path d="M13 41 H43" stroke="#cf9f38" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M6 37 L2 33 M6 45 L1 46" stroke="#cf9f38" stroke-width="2.6" stroke-linecap="round"/>
    <rect x="17" y="34" width="4" height="14" rx="1.5" fill="${ROXO}" ${s(1.6)}/>
    <rect x="37" y="34" width="4" height="14" rx="1.5" fill="${ROXO}" ${s(1.6)}/>
    <path d="M47 41 L52 10" stroke="#9a6a3a" stroke-width="5" stroke-linecap="round"/>
    <path d="M44 9 H60" stroke="${ROXO_ESCURO}" stroke-width="6" stroke-linecap="round"/>
    <path d="M47 24 l-5 -3 v6 Z M51 25 l5 -3 v6 Z" fill="${LARANJA}" ${s(1.4)}/>
    <path d="M26 6 V22" stroke="${LARANJA}" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M19 16 L26 24 L33 16" fill="none" stroke="${LARANJA}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`),
  // ---- parte 3 (T36)
  /**
   * n9, o principal do cartão: a vassoura-patinete, com o arco de lanternas apagado no selo do
   * canto (portão visual da parte 3: só a vassoura, de lado, parecia um trenó).
   */
  // (portão visual da parte 3, 2ª rodada: em metade do cartão, a vassoura ficava miudinha; agora
  // em três quartos, passando na frente das lanterninhas)
  // (3ª rodada: atrás dos postes e das lanterninhas, a vassoura virava um cabo solto; agora ela é
  // o desenho, grande e na frente, e o arco fica pequeno lá atrás, no canto de cima)
  // (4ª rodada: o selo do canto, que já é o arco, tampava o pé do cabo e a ponta da palha, e o
  // guidão cobria o arco pequeno. Agora a vassoura sobe para o canto de cima, um tico menor, toda
  // fora do selo, e o arco fica só no selo: um arco, e não dois)
  // (3ª revisão: no celular, ainda parecia um patinete; agora a vassoura em diagonal, com a palha
  // grande e aberta embaixo à esquerda e o cabo subindo, longe do selo do canto de baixo)
  vassoura: svg(dentro(vassoura, -2, -2, 60)),
  /** n9: o arco de lanternas apagado (o selo) e aceso (a bolinha e a placa do guia). */
  arcoLanternas: svg(arcoLanternas(false)),
  arcoAceso: svg(arcoLanternas(true)),
  /** n9: os três arcos acesos, com as estrelinhas (o resultado). */
  arcosAcesos: svg(`
    ${dentro(arcoLanternas(true), 0, 4, 30)}
    ${dentro(arcoLanternas(true), 34, 4, 30)}
    ${dentro(arcoLanternas(true), 12, 20, 42)}
    ${estrela(32, 7, 4, '#ffd45a')}${estrela(5, 44, 3, '#ffd45a')}${estrela(59, 44, 3, '#c9a6f0')}`),
  /** n10: o vagãozinho do trem (o principal e a placa do guia). */
  vagaozinho: svg(vagaozinho),
  /** n10: a mãozinha acenando (o selo). */
  maozinha: svg(maozinha),
  /** n10: o fantasminha acenando (a bolinha de cada embarque). */
  fantasminhaAcenando: svg(fantasminha),
  /**
   * n10: a parede de tábuas do túnel com as duas janelinhas redondas de moldura creme, um
   * fantasminha acenando em cada, e o da saída na frente (o resultado). (Portão visual da parte 3,
   * 2ª rodada: era a boca do túnel em arco, e a janela do jogo é redonda.)
   */
  fantasminhasAcenando: svg(`
    ${sombra(32, 61, 28)}
    <rect x="3" y="6" width="58" height="50" rx="3" fill="#a07a52" ${s()}/>
    <path d="M5 16 H59 M5 46 H59 M5 51 H59" stroke="#86603c" stroke-width="2" stroke-linecap="round"/>
    <circle cx="18" cy="26" r="12" fill="#c9b6e6" stroke="${C}" stroke-width="8"/>
    <circle cx="18" cy="26" r="12" fill="none" stroke="#fff3dc" stroke-width="4"/>
    <circle cx="46" cy="26" r="12" fill="#c9b6e6" stroke="${C}" stroke-width="8"/>
    <circle cx="46" cy="26" r="12" fill="none" stroke="#fff3dc" stroke-width="4"/>
    ${dentro(fantasminha, 7, 15, 22)}
    ${dentro(fantasminha, 35, 15, 22)}
    ${dentro(fantasminha, 18, 33, 29)}`),
};
