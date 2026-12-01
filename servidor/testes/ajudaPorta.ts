/**
 * Spec 041 (M2 da revisão): a visita nova entra só pela porta, depois do verde do dono (o código
 * é só do dono e de quem volta de uma queda). Para os testes do servidor: o caminho inteiro, em
 * vez do "entrar pelo código" de antes. Não é um teste.
 */
import type { Canal, criarGerenciador } from '../src/salas';
import { VERSAO_REDE, type RespostaServidor } from '../../src/rede/protocolo';

type Gerenciador = ReturnType<typeof criarGerenciador>;
export type CanalComRecebidas = Canal & { recebidas: RespostaServidor[] };

export interface OpcoesConvite {
  /** A conexão do dono (o cartão chega nela, e o verde sai dela). */
  dono: CanalComRecebidas;
  /** O código de agora da sala (só para achar a porta). */
  codigo: string;
  /** A identidade da visita (como no `entrar`). */
  jogador: object;
  /** A conexão da visita (entra pela porta nela). */
  canal: Canal;
  /** Anda o relógio quando o cartão espera a vez (3 s entre cartões). */
  avancar?: (ms: number) => Promise<void>;
  /** Só o verde, sem entrar (padrão: entra). */
  entrar?: boolean;
}

/**
 * Olhar e bater numa conexão do saguão (no endereço da visita), o dono responder verde ao
 * cartão e a visita entrar pela porta. Devolve a porta.
 */
export async function convidarEEntrar(g: Gerenciador, op: OpcoesConvite): Promise<string> {
  const sala = g.ativas.get(op.codigo);
  if (!sala?.sala.porta) throw new Error(`a sala ${op.codigo} não está aberta`);
  const porta = sala.sala.porta;
  const doSaguao: RespostaServidor[] = [];
  const saguao: Canal = {
    ip: op.canal.ip,
    enviar: (t) => doSaguao.push(JSON.parse(t) as RespostaServidor),
    fechar: () => undefined,
  };
  const batidas = () => op.dono.recebidas.filter((m) => m.t === 'batida') as Extract<RespostaServidor, { t: 'batida' }>[];
  const antes = batidas().length;
  const estado = () =>
    (doSaguao.filter((m) => m.t === 'porta') as Extract<RespostaServidor, { t: 'porta' }>[]).at(-1)?.estado;
  await g.receber(saguao, JSON.stringify({ t: 'olhar', versao: VERSAO_REDE, jogador: op.jogador }));
  await g.receber(saguao, JSON.stringify({ t: 'bater', porta }));
  // já convidada (dentro do prazo): a porta abre sem cartão
  if (estado() !== 'aceito') {
    for (let i = 0; i < 6 && batidas().length === antes && op.avancar; i++) await op.avancar(1000);
    const cartao = batidas().slice(antes).at(-1);
    if (!cartao) throw new Error(`o cartão não chegou ao dono: ${JSON.stringify(doSaguao)}`);
    await g.receber(op.dono, JSON.stringify({ t: 'dono', acao: 'porta', id: cartao.id, abrir: true }));
  }
  if (estado() !== 'aceito') throw new Error(`a porta não abriu: ${JSON.stringify(doSaguao)}`);
  g.caiu(saguao);
  if (op.entrar !== false)
    await g.receber(op.canal, JSON.stringify({ t: 'entrar', versao: VERSAO_REDE, jogador: op.jogador, porta }));
  return porta;
}
