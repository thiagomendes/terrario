/**
 * Esboço da spec 031 (só com `?esboco=missoes`): os desenhos novos das missões da Era dos
 * Dinos e do Doce Reino, feitos aqui à mão no mesmo jeito dos da 023 (quadro de 64 × 64,
 * contorno marrom macio, sombra embaixo, nada de arco-íris). Entram no `ARTE` da alma só
 * quando o esboço liga, para o quadro, o selinho e a placa usarem o mesmo caminho de sempre.
 */
const C = '#5a3a22';
const L = 'stroke-linejoin="round" stroke-linecap="round"';
const s = (w = 3) => `stroke="${C}" stroke-width="${w}" ${L}`;
const svg = (corpo: string) =>
  `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${corpo}</svg>`;

/** Um ovinho de dino (creme com pintinhas verdes), em pé. */
const ovo = (cx: number, cy: number, k = 1, inc = 0) => `
  <g transform="translate(${cx} ${cy}) rotate(${inc}) scale(${k})">
    <ellipse cx="0" cy="2" rx="11" ry="13.5" fill="#d8c79a"/>
    <ellipse cx="0" cy="0" rx="11" ry="13.5" fill="#fff6e0" ${s(2.6)}/>
    <circle cx="-4" cy="-5" r="2.4" fill="#8fd06a"/><circle cx="4.5" cy="1" r="2.8" fill="#8fd06a"/>
    <circle cx="-3" cy="6" r="2" fill="#8fd06a"/><circle cx="5" cy="-7" r="1.6" fill="#8fd06a"/>
    <path d="M-6 -8 Q-4 -11 -1 -12" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
  </g>`;

/** A cabecinha do pescoçudo (o filhote verde de placas laranja do tema). */
const pescocudo = `
  <path d="M8 60 Q10 40 22 34 Q30 30 30 20" fill="none" stroke="${C}" stroke-width="15" stroke-linecap="round"/>
  <path d="M8 60 Q10 40 22 34 Q30 30 30 20" fill="none" stroke="#7cc35a" stroke-width="10" stroke-linecap="round"/>
  <path d="M15 44 l-6 -4 l1 7 Z M21 36 l-5 -6 l-1 8 Z" fill="#ff9a30" ${s(2)}/>
  <ellipse cx="38" cy="18" rx="17" ry="13" fill="#86cc64" ${s()}/>
  <ellipse cx="47" cy="22" rx="9" ry="6.5" fill="#9ad874"/>
  <circle cx="35" cy="14" r="4.2" fill="${C}"/><circle cx="36.4" cy="12.6" r="1.4" fill="#fff"/>
  <ellipse cx="34" cy="22" rx="3.6" ry="2.2" fill="#ff9db4"/>
  <path d="M44 25 Q49 27 53 24" fill="none" stroke="${C}" stroke-width="2.2" stroke-linecap="round"/>
  <circle cx="51" cy="18" r="1.1" fill="#3e7a2e"/>
  <path d="M32 5 l3 -4 l3 4 Z" fill="#ff9a30" ${s(1.8)}/>`;

/** A ovelha de marshmallow (corpinho de travesseiro, carinha de morango). */
const ovelha = `
  <path d="M12 40 Q4 38 6 30 Q4 22 12 20 Q14 12 22 14 Q28 8 36 12 Q44 8 50 14 Q58 14 58 22 Q62 30 56 36 Q58 46 48 46 L16 46 Q8 46 12 40 Z" fill="#fffaf4" ${s()}/>
  <path d="M14 22 Q24 16 36 18 Q46 16 54 22" fill="none" stroke="#f0c48a" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
  <rect x="17" y="44" width="7" height="12" rx="3.5" fill="#7a4a2a" ${s(2.4)}/>
  <rect x="40" y="44" width="7" height="12" rx="3.5" fill="#7a4a2a" ${s(2.4)}/>
  <ellipse cx="22" cy="33" rx="11" ry="10" fill="#ff8fa8" ${s()}/>
  <circle cx="18" cy="31" r="2.6" fill="${C}"/><circle cx="26" cy="31" r="2.6" fill="${C}"/>
  <circle cx="18.8" cy="30.2" r="0.9" fill="#fff"/><circle cx="26.8" cy="30.2" r="0.9" fill="#fff"/>
  <path d="M19 37 Q22 39.5 25 37" fill="none" stroke="${C}" stroke-width="2" stroke-linecap="round"/>
  <path d="M15 26 l-1 -2 M22 24 v-2.4 M29 26 l1 -2" stroke="#ffe0e8" stroke-width="2" stroke-linecap="round"/>`;

export const ARTE_ESBOCO: Record<string, string> = {
  // ------------------------------------------------------------ Era dos Dinos
  esbOvoDino: svg(ovo(32, 32, 1.75)),
  esbNinho: svg(`
    <path d="M6 40 Q8 58 32 58 Q56 58 58 40 Z" fill="#a8742c" ${s()}/>
    <path d="M10 44 Q20 50 30 46 M34 50 Q44 52 54 44 M14 52 Q26 56 40 54" fill="none" stroke="#7a4a1a" stroke-width="2.4" stroke-linecap="round"/>
    ${ovo(20, 34, 0.9, -12)}${ovo(44, 34, 0.9, 12)}${ovo(32, 30, 1, 0)}
    <path d="M4 40 Q32 48 60 40" fill="none" stroke="#d9a440" stroke-width="5" stroke-linecap="round"/>
    <path d="M4 40 Q32 48 60 40" fill="none" ${s(2.2)}/>`),
  esbPescocudo: svg(pescocudo),
  esbFossil: svg(`
    <rect x="6" y="14" width="52" height="42" rx="7" fill="#5c5a62"/>
    <rect x="6" y="10" width="52" height="42" rx="7" fill="#8a8890" ${s()}/>
    <path d="M12 18 l6 4 M44 44 l6 -3 M48 16 l4 4" stroke="#6c6a72" stroke-width="2.6" stroke-linecap="round"/>
    <g transform="rotate(-24 32 31)">
      <rect x="17" y="27" width="30" height="9" rx="4" fill="#fff6e0" ${s(2.4)}/>
      <circle cx="16" cy="26.5" r="5.4" fill="#fff6e0" ${s(2.4)}/><circle cx="16" cy="36.5" r="5.4" fill="#fff6e0" ${s(2.4)}/>
      <circle cx="48" cy="26.5" r="5.4" fill="#fff6e0" ${s(2.4)}/><circle cx="48" cy="36.5" r="5.4" fill="#fff6e0" ${s(2.4)}/>
      <rect x="18" y="28.2" width="28" height="6.6" fill="#fff6e0"/>
    </g>`),
  esbOsso: svg(`
    <g transform="rotate(-30 32 32)">
    <rect x="14" y="26" width="36" height="12" rx="5" fill="#fff6e0" ${s()}/>
    <circle cx="13" cy="25" r="7" fill="#fff6e0" ${s()}/><circle cx="13" cy="39" r="7" fill="#fff6e0" ${s()}/>
    <circle cx="51" cy="25" r="7" fill="#fff6e0" ${s()}/><circle cx="51" cy="39" r="7" fill="#fff6e0" ${s()}/>
    <rect x="15" y="27" width="34" height="10" fill="#fff6e0"/>
    <path d="M20 30 Q30 28 42 30" fill="none" stroke="#e8d6a8" stroke-width="2.4" stroke-linecap="round"/></g>`),
  esbPincel: svg(`
    <path d="M40 8 L52 20 L28 44 L20 36 Z" fill="#c98a4a" ${s()}/>
    <path d="M20 36 L28 44 L18 56 Q10 58 8 54 Q6 50 10 46 Z" fill="#f2d27a" ${s()}/>
    <path d="M12 50 L16 46 M14 54 L20 48" stroke="#c9a43a" stroke-width="2" stroke-linecap="round"/>`),
  esbRaptor: svg(`
    <path d="M14 50 Q6 40 14 30 Q20 22 32 24 L44 28 Q52 30 52 40 Q52 50 40 52 Z" fill="#6aa8e8" ${s()}/>
    <path d="M6 48 Q2 40 8 34" fill="none" stroke="#ffb15c" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="44" cy="22" rx="14" ry="12" fill="#7ab8f0" ${s()}/>
    <path d="M38 10 Q40 2 46 6 Q48 0 52 6" fill="#ffb15c" ${s(2.2)}/>
    <circle cx="46" cy="19" r="3.6" fill="${C}"/><circle cx="47.2" cy="17.8" r="1.2" fill="#fff"/>
    <ellipse cx="40" cy="26" rx="3" ry="1.8" fill="#ff9db4"/>
    <path d="M50 27 Q55 28 57 25" fill="none" stroke="${C}" stroke-width="2" stroke-linecap="round"/>
    <path d="M22 52 v8 M36 52 v8" stroke="#3f7fc0" stroke-width="5" stroke-linecap="round"/>`),
  esbCapuzDino: svg(`
    <path d="M10 56 Q8 24 32 14 Q56 24 54 56 Z" fill="#7cc35a" ${s()}/>
    <path d="M20 56 Q20 34 32 30 Q44 34 44 56 Z" fill="#ffd9b5" ${s(2.6)}/>
    <path d="M24 16 l-3 -8 l7 4 Z M32 13 l0 -10 l5 8 Z M40 16 l3 -8 l-7 4 Z" fill="#ff9a30" ${s(2)}/>
    <circle cx="27" cy="42" r="2" fill="${C}"/><circle cx="37" cy="42" r="2" fill="${C}"/>
    <path d="M28 48 Q32 51 36 48" fill="none" stroke="${C}" stroke-width="2" stroke-linecap="round"/>
    <path d="M14 30 Q16 26 20 25" fill="none" stroke="#a6e88a" stroke-width="3" stroke-linecap="round"/>`),
  esbEsqueleto: svg(`
    <path d="M8 44 Q20 30 34 32 Q48 34 56 22" fill="none" stroke="#fff6e0" stroke-width="7" stroke-linecap="round"/>
    <path d="M8 44 Q20 30 34 32 Q48 34 56 22" fill="none" ${s(2.4)}/>
    <path d="M22 34 v14 M30 32 v16 M38 33 v14" stroke="#fff6e0" stroke-width="4" stroke-linecap="round"/>
    <circle cx="56" cy="18" r="6" fill="#fff6e0" ${s(2.4)}/>
    <path d="M20 58 v-10 M40 58 v-10" stroke="#fff6e0" stroke-width="5" stroke-linecap="round"/>`),
  esbTenda: svg(`
    <path d="M6 54 L32 10 L58 54 Z" fill="#d9a86a" ${s()}/>
    <path d="M32 10 L24 54 L40 54 Z" fill="#5a3a22"/>
    <path d="M32 10 L18 54 M32 10 L46 54" stroke="#b8803e" stroke-width="2.4"/>`),

  // ------------------------------------------------------------ Doce Reino
  esbBolo: svg(`
    <ellipse cx="32" cy="57" rx="26" ry="4" fill="#e2c99b"/>
    <rect x="10" y="36" width="44" height="20" rx="4" fill="#8a4a2a" ${s()}/>
    <path d="M10 40 H54" stroke="#6a3418" stroke-width="2.4"/>
    <rect x="14" y="20" width="36" height="17" rx="4" fill="#fff4f0" ${s()}/>
    <path d="M14 26 Q18 31 22 26 Q26 31 30 26 Q34 31 38 26 Q42 31 46 26 Q48 29 50 27" fill="none" stroke="#ff9db4" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="20" cy="48" r="1.8" fill="#ffd9e2"/><circle cx="32" cy="46" r="1.8" fill="#ffd9e2"/><circle cx="44" cy="49" r="1.8" fill="#ffd9e2"/>
    <rect x="29" y="8" width="6" height="13" rx="2" fill="#ff8fa8" ${s(2.2)}/>
    <path d="M32 2 Q36 6 32 9 Q28 6 32 2 Z" fill="#ffc93d" stroke="#e8902a" stroke-width="1.6"/>`),
  esbOvelha: svg(ovelha),
  esbFonte: svg(`
    <ellipse cx="32" cy="54" rx="26" ry="7" fill="#7a4a2a" ${s()}/>
    <ellipse cx="32" cy="52" rx="20" ry="4" fill="#a8622e"/>
    <rect x="28" y="22" width="8" height="30" rx="3" fill="#c98a4a" ${s(2.4)}/>
    <ellipse cx="32" cy="24" rx="14" ry="5" fill="#7a4a2a" ${s(2.6)}/>
    <path d="M20 26 Q16 36 18 46 M44 26 Q48 36 46 46" fill="none" stroke="#8a4a2a" stroke-width="4" stroke-linecap="round"/>
    <path d="M32 6 Q38 12 32 20 Q26 12 32 6 Z" fill="#8a4a2a" ${s(2.2)}/>`),
  esbForno: svg(`
    <path d="M8 54 Q8 16 32 14 Q56 16 56 54 Z" fill="#f5c9a0" ${s()}/>
    <path d="M10 30 Q32 22 54 30" fill="none" stroke="#ff9db4" stroke-width="4" stroke-linecap="round"/>
    <path d="M22 54 Q22 36 32 36 Q42 36 42 54 Z" fill="#5a3a22"/>
    <path d="M26 54 Q26 42 32 42 Q38 42 38 54" fill="#ffb02e"/>
    <rect x="28" y="6" width="8" height="9" rx="2" fill="#c98a4a" ${s(2.2)}/>`),
  esbPote: svg(`
    <rect x="12" y="20" width="40" height="38" rx="14" fill="#cfeaf2" ${s()}/>
    <rect x="16" y="10" width="32" height="10" rx="4" fill="#ff9db4" ${s(2.6)}/>
    <circle cx="24" cy="40" r="6" fill="#d9a05a" ${s(2.2)}/><circle cx="38" cy="44" r="6" fill="#d9a05a" ${s(2.2)}/>
    <circle cx="31" cy="32" r="5.4" fill="#d9a05a" ${s(2.2)}/>
    <circle cx="23" cy="39" r="1" fill="#6a3418"/><circle cx="39" cy="43" r="1" fill="#6a3418"/><circle cx="31" cy="31" r="1" fill="#6a3418"/>`),
  esbPaoDeLo: svg(`
    <ellipse cx="32" cy="52" rx="24" ry="6" fill="#d9a05a"/>
    <path d="M8 36 Q8 22 32 20 Q56 22 56 36 L56 48 Q32 56 8 48 Z" fill="#ffd27a" ${s()}/>
    <path d="M8 36 Q32 44 56 36" fill="none" stroke="#e8a83a" stroke-width="3"/>
    <path d="M18 28 Q26 24 34 26" fill="none" stroke="#fff3c4" stroke-width="3" stroke-linecap="round"/>`),
  esbAvental: svg(`
    <path d="M22 6 Q32 2 42 6 L42 20 L52 22 L48 58 L16 58 L12 22 L22 20 Z" fill="#fff6f0" ${s()}/>
    <path d="M22 6 L22 20 M42 6 L42 20" stroke="#ff8fa8" stroke-width="3"/>
    <rect x="22" y="34" width="20" height="14" rx="3" fill="#ffd9e2" ${s(2.4)}/>
    <path d="M32 26 Q38 26 38 31 Q36 37 32 39 Q28 37 26 31 Q26 26 32 26 Z" fill="#e8402f" ${s(2)}/>
    <path d="M29 26 l3 -3 l3 3" fill="#5cbf4f" stroke="#3f9a3a" stroke-width="1.6"/>`),
  esbConfeiteiro: svg(`
    <circle cx="32" cy="36" r="14" fill="#ffd9b5" ${s()}/>
    <path d="M16 26 Q12 12 22 12 Q24 4 32 6 Q40 4 42 12 Q52 12 48 26 Z" fill="#fff" ${s()}/>
    <circle cx="27" cy="35" r="2" fill="${C}"/><circle cx="37" cy="35" r="2" fill="${C}"/>
    <path d="M27 42 Q32 45 37 42" fill="none" stroke="${C}" stroke-width="2" stroke-linecap="round"/>
    <path d="M14 62 Q14 50 32 50 Q50 50 50 62" fill="#fff" ${s()}/>`),
};
