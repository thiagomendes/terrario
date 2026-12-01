/**
 * Spec 041 (A1, dono, 1 dez): as palavras que não entram num apelido (nem no nome do boneco que
 * viaja pela rede). A lista do "Brincar junto" é pública: qualquer pessoa pode tocar a campainha
 * de um mundo e mostrar o apelido no cartão para a criança dona dele.
 *
 * Como crescer: ponha a palavra na lista certa, em minúsculas e sem acento. A comparação ignora
 * acento, maiúscula e letra repetida ("Zaaap" casa com "zap"), e os números já saíram antes.
 * - `INTEIRAS`: saem só quando são a palavra inteira (as curtas, que aparecem dentro de nomes:
 *   "tel" em "Estela", "puta" em "Computador");
 * - `DENTRO`: saem também quando aparecem dentro de outra palavra ("meuzap", "chamanoinsta").
 */

/** Jogos de pedir contato (fora da criança: telefone, rede social, e-mail). */
const CONTATO_INTEIRAS = ['tel', 'cel', 'fone', 'face', 'snap', 'site', 'link', 'wpp', 'zapzap', 'dm', 'pv'];
const CONTATO_DENTRO = [
  'zap',
  'whats',
  'whatsapp',
  'insta',
  'instagram',
  'tiktok',
  'facebook',
  'telegram',
  'discord',
  'email',
  'gmail',
  'hotmail',
  'outlook',
  'arroba',
  'telefone',
  'celular',
  'numero',
  'snapchat',
  'youtube',
  'twitter',
  'kwai',
  'roblox',
  'contato',
  'endereco',
];

/** Palavrão e palavra feia. */
const PALAVRAO_INTEIRAS = ['cu', 'puta', 'puto', 'pica', 'rola', 'foda', 'fdp', 'pqp', 'vsf', 'tnc', 'merda', 'bosta', 'nude', 'nudes', 'sexo'];
const PALAVRAO_DENTRO = [
  'porra',
  'caralho',
  'buceta',
  'xoxota',
  'piroca',
  'cacete',
  'arrombad',
  'fodase',
  'filhodaputa',
  'putinha',
  'gostosa',
  'gostoso',
  'pelad',
  'safad',
  'otari',
  'imbecil',
  'babaca',
  'idiota',
];

/** Termos racistas, preconceituosos e de ódio. */
const PRECONCEITO_INTEIRAS = ['macaco', 'macaca', 'bicha', 'veado', 'viado', 'mongol', 'nazi'];
const PRECONCEITO_DENTRO = [
  'crioul',
  'ticao',
  'sapatao',
  'traveco',
  'boiola',
  'baitola',
  'retardad',
  'mongoloide',
  'aleijad',
  'nazista',
  'hitler',
  'favelad',
  'escrav',
];

export const INTEIRAS: readonly string[] = [
  ...CONTATO_INTEIRAS,
  ...PALAVRAO_INTEIRAS,
  ...PRECONCEITO_INTEIRAS,
];
export const DENTRO: readonly string[] = [...CONTATO_DENTRO, ...PALAVRAO_DENTRO, ...PRECONCEITO_DENTRO];
