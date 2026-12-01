/**
 * Spec 041: a conexão do saguão do "Brincar junto", na tela de título, antes de entrar num mundo.
 * Olha a lista dos mundos abertos (ela volta a chegar quando muda, só da página aberta), troca de
 * página, de filtro e de aba, e bate na porta de um mundo. Nada de quem está lá dentro chega
 * aqui: só o brasão, o tema e quantos são.
 *
 * - Um servidor antigo ignora o `olhar`: depois de 5 s sem lista, a página mostra a lista vazia.
 * - A conexão que cai volta sozinha (com as esperas de sempre) e olha de novo; com uma batida
 *   esperando, bate de novo na mesma porta (o servidor guarda o lugar na fila por 10 s).
 * - A espera tem teto: sem resposta em 65 s (o servidor responde em até 60 s), é "agora não".
 */
import {
  VERSAO_REDE,
  type EstadoPorta,
  type FiltroLista,
  type Identidade,
  type MotivoRecusa,
  type PedidoCliente,
  type RespostaServidor,
} from '../rede/protocolo';

export type ListaSaguao = Omit<Extract<RespostaServidor, { t: 'lista' }>, 't'>;

export const LISTA_VAZIA: ListaSaguao = {
  mundos: [],
  pagina: 0,
  paginas: 1,
  jaBrinquei: [],
  temas: [],
};

/** Sem lista em 5 s (servidor antigo, rede ruim): a lista vazia, gentil. */
export const PRAZO_LISTA = 5000;
/** A espera da batida, com folga sobre os 60 s do servidor. */
export const PRAZO_ESPERA = 65_000;
const ESPERAS = [500, 1000, 2000, 4000, 8000];

export interface OpcoesSaguao {
  url: string;
  jogador: Identidade;
  visitados: string[];
  filtro?: FiltroLista;
  pagina?: number;
  /** Para testes: cria o WebSocket. */
  abrir?: (url: string) => WebSocket;
}

export interface ConexaoSaguao {
  /** Troca a página ou o filtro (a resposta chega no `aoLista`). */
  olhar(filtro: FiltroLista, pagina: number): void;
  /** Bate na porta (a resposta chega no `aoPorta`). */
  bater(porta: string): void;
  /** Desiste da batida de agora (volta da espera para a lista). */
  desistir(): void;
  aoLista(f: (l: ListaSaguao) => void): void;
  aoPorta(f: (e: EstadoPorta) => void): void;
  /** O servidor recusou o saguão (versão nova, limite): a página mostra a lista vazia. */
  aoRecusa(f: (m: MotivoRecusa) => void): void;
  fechar(): void;
}

export function conexaoSaguao(op: OpcoesSaguao): ConexaoSaguao {
  const ouvLista: ((l: ListaSaguao) => void)[] = [];
  const ouvPorta: ((e: EstadoPorta) => void)[] = [];
  const ouvRecusa: ((m: MotivoRecusa) => void)[] = [];
  let filtro: FiltroLista = op.filtro ?? {};
  let pagina = op.pagina ?? 0;
  let ws: WebSocket | null = null;
  let fechada = false;
  let tentativa = 0;
  /** A batida esperando resposta (a porta), para bater de novo se a conexão cair. */
  let batendo: string | null = null;
  let prazoLista: ReturnType<typeof setTimeout> | undefined;
  let prazoEspera: ReturnType<typeof setTimeout> | undefined;
  let chegouLista = false;

  const aberta = () => !!ws && ws.readyState === WebSocket.OPEN;
  const mandar = (p: PedidoCliente) => {
    if (aberta()) ws!.send(JSON.stringify(p));
  };
  const pedidoOlhar = (): PedidoCliente => ({
    t: 'olhar',
    versao: VERSAO_REDE,
    jogador: op.jogador,
    filtro,
    pagina,
    visitados: op.visitados,
  });
  const lista = (l: ListaSaguao) => {
    chegouLista = true;
    clearTimeout(prazoLista);
    for (const f of ouvLista) f(l);
  };
  const porta = (e: EstadoPorta) => {
    if (e !== 'esperando') {
      batendo = null;
      clearTimeout(prazoEspera);
    }
    for (const f of ouvPorta) f(e);
  };

  function abrir(): void {
    if (fechada) return;
    const s = op.abrir ? op.abrir(op.url) : new WebSocket(op.url);
    ws = s;
    s.onopen = () => {
      if (ws !== s) return;
      tentativa = 0;
      s.send(JSON.stringify(pedidoOlhar()));
      // a batida que esperava quando a conexão caiu volta ao mesmo lugar da fila
      if (batendo) s.send(JSON.stringify({ t: 'bater', porta: batendo } satisfies PedidoCliente));
    };
    s.onmessage = (ev: MessageEvent<string>) => {
      if (ws !== s) return;
      let m: RespostaServidor;
      try {
        m = JSON.parse(ev.data) as RespostaServidor;
      } catch {
        return;
      }
      if (m.t === 'lista') {
        const { t: _t, ...l } = m;
        void _t;
        lista(l);
      } else if (m.t === 'porta') {
        // (M1: a resposta ecoa a porta; a de outra porta, ou vazia, é de uma batida que já
        // passou: não vale para a de agora)
        if (batendo && m.porta === batendo) porta(m.estado);
      } else if (m.t === 'recusado') {
        fechada = true;
        clearTimeout(prazoLista);
        for (const f of ouvRecusa) f(m.motivo);
        if (!chegouLista) lista(LISTA_VAZIA);
        if (batendo) porta('agoraNao');
      }
    };
    s.onclose = () => {
      if (ws !== s) return;
      ws = null;
      if (fechada) return;
      const espera = ESPERAS[Math.min(tentativa++, ESPERAS.length - 1)];
      setTimeout(abrir, espera);
    };
  }
  prazoLista = setTimeout(() => {
    if (!chegouLista) lista(LISTA_VAZIA);
  }, PRAZO_LISTA);
  abrir();

  return {
    olhar(f, p) {
      filtro = { ...f };
      pagina = Math.max(0, Math.floor(p));
      mandar(pedidoOlhar());
    },
    bater(p) {
      if (batendo) return;
      batendo = p;
      // (M2: o saguão já recusado, por versão ou limite, não espera nada: "agora não" na hora)
      if (fechada) return porta('agoraNao');
      clearTimeout(prazoEspera);
      prazoEspera = setTimeout(() => {
        if (batendo === p) porta('agoraNao');
      }, PRAZO_ESPERA);
      mandar({ t: 'bater', porta: p });
    },
    desistir() {
      if (!batendo) return;
      batendo = null;
      clearTimeout(prazoEspera);
      // a batida sai na hora (o cartão do dono some), e a conexão segue olhando a lista
      mandar({ t: 'desistir' });
    },
    aoLista: (f) => void ouvLista.push(f),
    aoPorta: (f) => void ouvPorta.push(f),
    aoRecusa: (f) => void ouvRecusa.push(f),
    fechar() {
      fechada = true;
      clearTimeout(prazoLista);
      clearTimeout(prazoEspera);
      ws?.close(1000);
      ws = null;
    },
  };
}
