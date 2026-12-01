/**
 * Salas do servidor da nuvem: cada uma é um mundo carregado na memória, rodando o mesmo
 * núcleo do jogo. Recebe quem entra pelo código, aplica os comandos em ordem, avança 20
 * vezes por segundo, manda a cada jogador o que está perto dele, grava o que mudou a
 * cada 5 s e dorme (salva e sai da memória) quando fica vazia.
 */
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { criarNucleo, type Nucleo } from '../../src/nucleo/nucleo';
import { JOGADOR_LOCAL } from '../../src/nucleo/anfitriao';
import { definirEscolhaDoCanto, definirEstiloMundo } from '../../src/world/chunk';
import { estiloSeguro } from '../../src/world/estiloSeguro';
import { sanearAparencia, sanearDadosMundo } from '../../src/nucleo/saneamento';
import { definirRegioesSemPovoado } from '../../src/world/povoado';
import { definirObrasFeitas } from '../../src/world/obras';
import { gerarCodigo, normalizarCodigo } from '../../src/jogo/codigos';
import type { DadosMundo } from '../../src/jogo/mundos';
import { PASSO, type Comando, type DadosJogador, type Quadro } from '../../src/nucleo/protocolo';
import {
  MAX_JOGADORES,
  MAX_NA_LISTA,
  POR_PAGINA,
  VERSAO_REDE,
  VISITADOS_MAX,
  type EstadoPorta,
  type FiltroLista,
  type EstadoSala,
  type EstadoSalaRecebido,
  type EstadoSalaVisita,
  type Identidade,
  type MotivoRecusa,
  type MundoAberto,
  type MundoNuvem,
  type PedidoCliente,
  type RespostaServidor,
} from '../../src/rede/protocolo';
import { limparApelido } from '../../src/jogo/apelido';
import { apelidoAceito } from './apelidoCartao';
import {
  BICHOS,
  CORES,
  TOTAL_BRASOES,
  chaveDoBrasao,
  limparBrasao,
  sortearBrasao,
  type Brasao,
} from '../../src/rede/brasao';
import {
  FORMATO_MUNDO,
  regiaoDe,
  type Armazem,
  type MundoGuardado,
  type ReservaBrasao,
  type Sala,
} from './armazem';
import { IDS_TEMAS, TEMAS_QUE_SAIRAM } from '../../src/temas/tipos';

/**
 * Spec 034: o mundo guardado é de um dos quatro temas que saíram. Só o `mundo.tema` gravado
 * exatamente igual a um deles, e só no formato de agora: tema ausente, desconhecido ou de outro
 * tipo, ou um mundo de formato antigo, não é tocado.
 */
export function mundoDeTemaQueSaiu(g: MundoGuardado): boolean {
  const tema: unknown = g.mundo?.tema;
  return g.formato === FORMATO_MUNDO && typeof tema === 'string' && TEMAS_QUE_SAIRAM.includes(tema);
}

/** O que o gerenciador precisa de uma conexão (WebSocket de verdade ou de teste). */
export interface Canal {
  enviar(texto: string): void;
  fechar(): void;
  readonly ip: string;
}

/** Raio (blocos) do que cada jogador recebe: criaturas e itens longe não vão. */
const RAIO_CRIATURAS = 64;
const RAIO_ITENS = 48;
/** Quem cai da internet tem este tempo para voltar ao mesmo lugar. */
const TOLERANCIA_QUEDA = 30_000;
/** Sala vazia dorme depois disto (salva e sai da memória). */
const ESPERA_VAZIA = 60_000;
/** Gravação do que mudou. */
const INTERVALO_GRAVAR = 5_000;
/** Tentativas de código errado por endereço a cada 10 minutos. */
const TENTATIVAS = 20;
/** Prévias de mundo por endereço a cada 10 minutos (acertos também contam). */
const PREVIAS = 60;
/** Mundos novos por endereço a cada 10 minutos, e salas na memória ao mesmo tempo. */
const CRIACOES = 10;
const MAX_SALAS = 300;
/** Identidade do aparelho: só letras, números, - e _ (vira nome de arquivo no Storage). */
const ID_VALIDO = /^[A-Za-z0-9_-]{2,64}$/;
const JANELA = 600_000;
/** Spec 041: a porta de cada sala, 9 bytes sorteados em base64url (12 caracteres). */
export const PORTA_VALIDA = /^[A-Za-z0-9_-]{12}$/;
/**
 * Spec 041 (B6 da revisão): a porta derivada do id do mundo e do resumo da chave do dono (os 12
 * primeiros caracteres do sha256 em base64url): a mesma em qualquer réplica e para sempre.
 */
export const portaDaSala = (s: Pick<Sala, 'mundoId' | 'chaveDono'>) =>
  createHash('sha256').update(`${s.mundoId}${s.chaveDono}`).digest('base64url').slice(0, 12);
/** M5 e M6 da revisão: a reserva do brasão devolvido e a idade das salas no índice. */
export const RESERVA_BRASAO_MS = 30 * 24 * 60 * 60_000;
export const INDICE_BRASOES_MS = 30 * 24 * 60 * 60_000;
/** Spec 041: conexões de saguão por endereço e no total, e quanto tempo uma fica só olhando. */
const SAGUAO_POR_ENDERECO = 6;
const SAGUAO_MAX = 500;
const SAGUAO_PRAZO = 10 * 60_000;
/** A lista volta a chegar a quem olha quando muda, no máximo uma vez por segundo. */
const LISTA_INTERVALO = 1000;
/** Spec 041 (2b): trocas de página, filtro ou aba por conexão a cada 10 s. */
export const OLHARES_POR_CONEXAO = 20;
/**
 * Spec 041 (T03c): os limites da batida. Por identidade (id com o resumo da chave): uma por vez
 * e 6 por minuto. Por endereço: 3 ao mesmo tempo e 30 em 10 min. No total: 200 pendentes. O ✗
 * do dono bloqueia aquele mundo por 3 min.
 */
export const BATIDAS_POR_MINUTO = 6;
export const BATIDAS_JUNTAS_POR_ENDERECO = 3;
export const BATIDAS_POR_ENDERECO = 30;
export const BATIDAS_PENDENTES_MAX = 200;
/** M4 da revisão: batidas pendentes de um mesmo endereço num mesmo mundo. */
export const BATIDAS_POR_ENDERECO_E_MUNDO = 1;
export const BLOQUEIO_DO_X = 3 * 60_000;
/**
 * Spec 041 (T03a): a batida. Em cada mundo, um cartão por vez e no máximo 3 batidas pendentes
 * (o cartão e até 2 atrás dele); 30 s de prazo contados de quando o cartão chega ao dono; 60 s de
 * espera total para a visita; 3 s entre um cartão e o próximo; 10 s para quem bateu e caiu
 * voltar ao mesmo lugar.
 */
export const BATIDAS_POR_MUNDO = 3;
export const PRAZO_CARTAO = 30_000;
export const ESPERA_MAXIMA = 60_000;
export const ENTRE_CARTOES = 3000;
export const VOLTA_DA_VISITA = 10_000;
/**
 * Spec 041 (T03b): o verde do dono vale enquanto a visita está no mundo e por até 15 min depois
 * que ela sai (uma queda ou uma recarga); depois, ela bate de novo. O prazo fica sempre gravado
 * como um instante (renovado enquanto ela está conectada), para valer também depois de o
 * servidor reiniciar.
 */
export const PRAZO_CONVITE = 15 * 60_000;

/**
 * Spec 034: só o tipo do erro vai para o log (a mensagem de um erro da Azure pode trazer o
 * endereço e o conteúdo do pedido).
 */
const nomeDoErro = (e: unknown) =>
  e instanceof Error && /^[A-Za-z]{1,40}$/.test(e.name) ? e.name : 'erro';
const resumo = (chave: string) => createHash('sha256').update(chave).digest('hex');
/** Números com 2 casas: metade dos bytes, sem diferença que se veja. */
const compacto = (_k: string, v: unknown) =>
  typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v;

interface Presente {
  id: string;
  /** Resumo da chave do aparelho (gravado com os dados do jogador). */
  chave: string;
  canal: Canal | null;
  desligadoEm: number | null;
  /** Ordem dos comandos desta conexão (pelo seq). */
  esperado: number | undefined;
  adiantados: Map<number, Comando>;
  ultimoSalvo: string;
}

interface SalaAtiva {
  sala: Sala;
  mundo: MundoNuvem;
  nucleo: Nucleo;
  presentes: Map<string, Presente>;
  regioesSujas: Set<string>;
  vaziaDesde: number | null;
  ultimaGravacao: number;
  expulsos: Set<string>;
  /** Spec 041: o resumo da chave de cada expulso (de quem estava na sala), só na memória. */
  expulsoChave?: Map<string, string>;
  /** Muda cada vez que a sala é aberta (o navegador percebe que o servidor recomeçou). */
  instancia: string;
  /** Último erro registrado no passo (para não encher o log). */
  erroEm: number;
  /** O dono parou de jogar com amigos: nada mais grava nem reabre esta sala. */
  encerrada?: boolean;
  /** Spec 041: o brasão que foi no último estado da sala (o da bandeirinha), pela chave. */
  brasaoEnviado?: string;
}

/** O que a tela "Entrar no mundo de…" mostra antes de entrar. */
export interface PreviaMundo {
  codigo: string;
  nome: string;
  tema: string;
  modo: string;
  dono: string;
  presentes: string[];
  fechado: boolean;
  cheio: boolean;
}

export interface OpcoesGerenciador {
  armazem: Armazem;
  agora?: () => number;
  sorteio?: () => number;
  /** Atalhos de teste no núcleo (só em ambiente de testes). */
  depuracao?: boolean;
  log?: (msg: string) => void;
}

export function criarGerenciador(op: OpcoesGerenciador) {
  const { armazem } = op;
  const agora = op.agora ?? Date.now;
  const sorteio = op.sorteio ?? Math.random;
  const log = op.log ?? (() => undefined);
  const ativas = new Map<string, SalaAtiva>();
  /** Salas sendo carregadas (dois entrando ao mesmo tempo esperam a mesma carga). */
  const carregando = new Map<string, Promise<SalaAtiva | null>>();
  const deCanal = new Map<Canal, { sala: SalaAtiva; id: string }>();
  const erros = new Map<string, { n: number; desde: number }>();
  const criacoes = new Map<string, { n: number; desde: number }>();
  /** Conexões com um "entrar" em andamento (um por vez). */
  const entrando = new Set<Canal>();
  /** Códigos trocados pelo dono: só quem estava na sala volta por eles. */
  const antigos = new Map<string, SalaAtiva>();
  /**
   * Mundos que voltaram para o aparelho do dono, por código: os dados ficam aqui uns minutos
   * para o dono que caiu no meio receber de novo quando voltar (só ele, com a chave dele).
   */
  const devolvidos = new Map<
    string,
    { dono: string; chave: string; dados: DadosMundo; ate: number; brasao?: Brasao }
  >();
  /** Prévias por endereço (acertos também contam: cada uma lê o armazém). */
  const previas = new Map<string, { n: number; desde: number }>();
  /** Diário e mapa de cada jogador em cada mundo (vão junto dos dados dele). */
  const guardados = new Map<string, unknown>();
  /**
   * Spec 041 (T01): os brasões em uso, pelo id do mundo de cada sala conhecida (ativa ou dormindo
   * no armazém). O id do mundo não muda com o `trocarCodigo`, então a troca de código não mexe
   * aqui. Montado na subida pela leitura das salas da varredura da 034 (ou na primeira vez que
   * precisar, se ela ainda não passou), e mantido em `criar`, `devolver` e na varredura.
   */
  const brasaoDoMundo = new Map<string, string>();
  /** Quantas salas usam cada brasão (pela chave): o sorteio só escolhe os que dão zero. */
  const usoDoBrasao = new Map<string, number>();
  let indiceDosBrasoes: Promise<void> | null = null;

  function marcarBrasao(mundoId: string, b: Brasao): void {
    desmarcarBrasao(mundoId);
    const k = chaveDoBrasao(b);
    brasaoDoMundo.set(mundoId, k);
    usoDoBrasao.set(k, (usoDoBrasao.get(k) ?? 0) + 1);
  }
  function desmarcarBrasao(mundoId: string): void {
    const k = brasaoDoMundo.get(mundoId);
    if (k === undefined) return;
    brasaoDoMundo.delete(mundoId);
    const n = (usoDoBrasao.get(k) ?? 1) - 1;
    if (n > 0) usoDoBrasao.set(k, n);
    else usoDoBrasao.delete(k);
  }
  /**
   * Spec 041 (T03b): o código de cada porta, das salas conhecidas (ativas ou dormindo), pela
   * mesma leitura do índice dos brasões. Quem entrou pela porta volta por ela mesmo com a sala
   * dormindo (depois de um reinício, antes de o dono voltar). Mantido ao vestir a sala, no
   * `trocarCodigo`, no `devolver` e na varredura.
   */
  const codigoDaPorta = new Map<string, string>();
  /**
   * B7 da revisão: os mundos que saíram por aqui (devolvidos ou de tema que saiu). Uma leitura
   * de salas velha (de antes de saírem) não os põe de volta no índice.
   */
  const mundosSoltos = new Set<string>();
  /**
   * M5 da revisão: os brasões reservados (pela chave) para o dono de um mundo que voltou para o
   * aparelho, por 30 dias: ninguém mais os ganha, e o mesmo dono os pede de volta no `criar`.
   */
  const reservas = new Map<string, { chaveDono: string; ate: number }>();
  /** B1 da revisão: os brasões que a lista mostra agora (os emprestados inclusive). */
  const mostradosNaLista = new Set<string>();
  const reservaViva = (k: string) => (reservas.get(k)?.ate ?? 0) > agora();
  /** O brasão não pode ir para um mundo novo: em uso, na lista ou reservado. */
  const brasaoEmUso = (k: string) =>
    (usoDoBrasao.get(k) ?? 0) > 0 || mostradosNaLista.has(k) || reservaViva(k);

  /**
   * As salas lidas do armazém entram no índice (junta: nada do que já estava sai daqui). M6 da
   * revisão: só as acessadas nos últimos 30 dias contam (as esquecidas não seguram o brasão).
   */
  function lembrarBrasoes(lista: readonly Sala[]): void {
    for (const s of lista) {
      if (mundosSoltos.has(s.mundoId)) continue;
      const b = limparBrasao(s.brasao);
      const recente = agora() - (Number(s.acessadoEm) || 0) <= INDICE_BRASOES_MS;
      if (b && recente && !brasaoDoMundo.has(s.mundoId)) marcarBrasao(s.mundoId, b);
      const porta = portaDaSala(s);
      if (!codigoDaPorta.has(porta)) codigoDaPorta.set(porta, s.codigo);
    }
  }
  function lembrarReservas(lista: readonly ReservaBrasao[]): void {
    for (const r of lista)
      if (r && typeof r.brasao === 'string' && r.ate > agora() && !reservas.has(r.brasao))
        reservas.set(r.brasao, { chaveDono: r.chaveDono, ate: r.ate });
  }
  /**
   * O índice pronto: lê as salas e as reservas uma vez; se a leitura falha, tenta de novo na
   * próxima.
   */
  function garantirIndice(): Promise<void> {
    if (!indiceDosBrasoes)
      indiceDosBrasoes = Promise.all([armazem.listarSalas(), armazem.listarReservas()]).then(
        ([salas, rs]) => {
          lembrarBrasoes(salas);
          lembrarReservas(rs);
        },
        (e) => {
          log(`índice dos brasões: a lista das salas falhou (${nomeDoErro(e)})`);
          indiceDosBrasoes = null;
        },
      );
    return indiceDosBrasoes;
  }
  const sortearBrasaoLivre = () => sortearBrasao(brasaoEmUso, sorteio);
  /**
   * A porta e o brasão da sala: a sala de antes (sem eles) ganha os dois aqui, e eles vão na
   * gravação seguinte. O brasão guardado entra no índice como está (mesmo repetido). A porta
   * (B6 da revisão) é derivada do mundo e do dono: estável entre duas réplicas e para a sala de
   * antes gravada por um servidor que não a conhecia.
   */
  function vestirSala(sala: Sala): void {
    sala.porta = portaDaSala(sala);
    const b = limparBrasao(sala.brasao) ?? sortearBrasaoLivre();
    sala.brasao = b;
    marcarBrasao(sala.mundoId, b);
    codigoDaPorta.set(sala.porta, sala.codigo);
  }

  // ---------------------------------------------------------------- spec 041 (T02): o saguão
  /** Quem está só olhando a lista (antes de entrar numa sala), por conexão. */
  interface NoSaguao {
    id: string;
    /** Resumo da chave do aparelho (a volta de quem caiu confere a mesma criança). */
    chave: string;
    ip: string;
    /** O apelido saneado e o boneco sem o nome livre (só o dono vê, no cartão da batida). */
    apelido: string;
    aparencia: Record<string, unknown>;
    desde: number;
    enviadaEm: number;
    /** A batida desta conexão (uma por vez). */
    batida?: string;
    /** Spec 041 (2b): o filtro, a página aberta e as portas visitadas que o aparelho mandou. */
    filtro: FiltroLista;
    pagina: number;
    visitados: string[];
    /**
     * A ordem desta conexão (até MAX_NA_LISTA salas): feita ao abrir e ao trocar o filtro, com
     * os de menos gente primeiro; depois, quem chega entra no fim e quem sai some (a contagem
     * que muda não reordena).
     */
    ordem: SalaAtiva[];
    /** A última lista mandada (o "ao vivo" manda de novo só quando ela muda). */
    assinatura: string;
    /** Os olhares desta conexão nos últimos 10 s (trocar página ou filtro tem limite). */
    olhares: number[];
  }
  const saguao = new Map<Canal, NoSaguao>();
  /**
   * As batidas pendentes, pelo id da batida (nunca o id do jogador), na ordem em que chegaram:
   * a fila de cada mundo é a ordem deste mapa.
   */
  interface Batida {
    id: string;
    sala: SalaAtiva;
    /** A conexão de quem bateu (null: caiu, e tem até 10 s para voltar ao mesmo lugar). */
    canal: Canal | null;
    no: NoSaguao | null;
    jogId: string;
    chave: string;
    /** O endereço de quem bateu (os limites por endereço). */
    ip: string;
    apelido: string;
    aparencia: Record<string, unknown>;
    pedidaEm: number;
    caiuEm: number | null;
    /** Quando o cartão chegou ao dono (o prazo de 30 s conta daqui); null: ainda na fila. */
    mostradaEm: number | null;
    /** A conexão do dono que recebeu o cartão (outra: ele voltou e recebe de novo). */
    mostradaPara: Canal | null;
  }
  const batidas = new Map<string, Batida>();
  /** Quando acabou o último cartão de cada mundo (o próximo espera 3 s). */
  const fimDoCartao = new Map<SalaAtiva, number>();
  /**
   * Spec 041 (T03c): o ✗ do dono bloqueia aquele mundo para aquela criança por 3 min (só o ✗:
   * prazo, fila cheia, sala cheia ou fechada e os limites não bloqueiam). Pelo id com o resumo
   * da chave e pelo id do mundo (não pela porta nem pelo código), só na memória.
   */
  const bloqueios = new Map<string, number>();
  // (o id como veio e a chave já resumida: nada de sha256 por quem olha, a cada segundo)
  const chaveDoBloqueio = (id: string, chave: string, mundoId: string) =>
    `${id}|${chave}|${mundoId}`;
  const bloqueado = (id: string, chave: string, mundoId: string) =>
    (bloqueios.get(chaveDoBloqueio(id, chave, mundoId)) ?? 0) > agora();
  /** M4 da revisão: o ✗ bloqueia também o endereço naquele mundo (a identidade se inventa). */
  const chaveDoBloqueioDoEndereco = (ip: string, mundoId: string) => `ip|${ip}|${mundoId}`;
  /** Esta conexão está bloqueada naquele mundo (pela criança ou pelo endereço). */
  function bloqueadoNo(no: NoSaguao, s: SalaAtiva): boolean {
    if (bloqueado(no.id, no.chave, s.mundo.id)) return true;
    return (bloqueios.get(chaveDoBloqueioDoEndereco(no.ip, s.mundo.id)) ?? 0) > agora();
  }
  /** Batidas novas por identidade (id com o resumo da chave) no último minuto. */
  const batidasPorIdentidade = new Map<string, number[]>();
  /** Batidas novas por endereço nos últimos 10 min. */
  const batidasPorEndereco = new Map<string, { n: number; desde: number }>();
  /**
   * As salas na lista agora, com o brasão que mostram (o próprio ou, se outra da lista já o
   * mostra, um livre por esta vez) e a ordem de chegada à lista.
   */
  const naLista = new Map<SalaAtiva, { brasao: Brasao; ordem: number }>();
  let ordemDaLista = 0;
  /** A sala da lista de cada porta, e quantos mundos abertos há de cada tema (as abas). */
  const salaDaPorta = new Map<string, SalaAtiva>();
  /** As salas da lista pelo id do dono (achar o mundo de quem olha sem varrer a lista). */
  const salasDoDono = new Map<string, SalaAtiva[]>();
  const abertosPorTema = new Map<string, number>();

  /**
   * O mundo é desta criança: o id e o resumo da chave do dono (B5 da revisão: só o id, que a
   * visita sabe, entregaria qual mundo da lista é de uma criança).
   */
  const ehDoNo = (s: SalaAtiva, no: NoSaguao) =>
    s.sala.dono === no.id && s.sala.chaveDono === no.chave;
  /** A expulsão desta criança (pelo id e pela chave de quando foi expulsa). */
  const expulsoNo = (s: SalaAtiva, no: NoSaguao) =>
    s.expulsos.has(no.id) && s.expulsoChave?.get(no.id) === no.chave;

  /**
   * A sala aparece na lista: aberta, com o dono nela e conectado e com um tema conhecido. A
   * lotada (8 de 8) também aparece (dono, 1 dez): o cliente a marca pelo `gente`.
   */
  function abertaNaLista(s: SalaAtiva): boolean {
    if (s.encerrada || s.sala.fechado || ativas.get(s.sala.codigo) !== s) return false;
    // (M3 da revisão: o mundo que está sendo devolvido já não abre a porta)
    if (devolvidos.has(s.sala.codigo)) return false;
    if (!s.presentes.get(s.sala.dono)?.canal) return false;
    if (typeof s.sala.porta !== 'string' || !PORTA_VALIDA.test(s.sala.porta)) return false;
    if (!limparBrasao(s.sala.brasao)) return false;
    // o tema vem do aparelho de quem criou: só um dos temas do jogo vai para a lista
    return (IDS_TEMAS as readonly string[]).includes(s.mundo.tema);
  }

  /**
   * Monta a lista de todos (sem o filtro de quem olha). Quem já estava na lista fica com o
   * brasão que mostrava (o próprio volta assim que fica livre); quem chega com um brasão que
   * outra já mostra usa um livre por esta vez. Com mais de 512 na lista não há livre: o brasão
   * fica o que era (sem sortear de novo a cada volta), e a página é que não repete (`paginar`).
   */
  function avaliarLista(): void {
    const abertas = [...ativas.values()].filter(abertaNaLista);
    for (const s of [...naLista.keys()]) if (!abertas.includes(s)) naLista.delete(s);
    const jaEstavam = [...naLista.entries()].sort((a, b) => a[1].ordem - b[1].ordem);
    const chegam = abertas.filter((s) => !naLista.has(s));
    const mostrados = new Set<string>();
    const faltam: SalaAtiva[] = [];
    for (const [s, n] of jaEstavam) {
      const proprio = limparBrasao(s.sala.brasao)!;
      if (!mostrados.has(chaveDoBrasao(proprio))) n.brasao = proprio;
      else if (mostrados.has(chaveDoBrasao(n.brasao))) {
        faltam.push(s);
        continue;
      }
      mostrados.add(chaveDoBrasao(n.brasao));
    }
    for (const s of chegam) {
      const proprio = limparBrasao(s.sala.brasao)!;
      naLista.set(s, { brasao: proprio, ordem: ++ordemDaLista });
      if (mostrados.has(chaveDoBrasao(proprio))) faltam.push(s);
      else mostrados.add(chaveDoBrasao(proprio));
    }
    for (const s of faltam) {
      // todos os 512 já na lista: fica com o que mostrava (estável), repetido na lista inteira
      if (mostrados.size >= TOTAL_BRASOES) continue;
      // um livre na lista, de preferência um que nenhuma sala conhecida usa
      const livre = sortearBrasao((k) => mostrados.has(k) || brasaoEmUso(k), sorteio);
      const b = mostrados.has(chaveDoBrasao(livre))
        ? sortearBrasao((k) => mostrados.has(k), sorteio)
        : livre;
      naLista.get(s)!.brasao = b;
      mostrados.add(chaveDoBrasao(b));
    }
    salaDaPorta.clear();
    abertosPorTema.clear();
    salasDoDono.clear();
    mostradosNaLista.clear();
    for (const [s, n] of naLista) {
      mostradosNaLista.add(chaveDoBrasao(n.brasao));
      salaDaPorta.set(s.sala.porta!, s);
      abertosPorTema.set(s.mundo.tema, (abertosPorTema.get(s.mundo.tema) ?? 0) + 1);
      const doDono = salasDoDono.get(s.sala.dono);
      if (doDono) doDono.push(s);
      else salasDoDono.set(s.sala.dono, [s]);
    }
    // a bandeirinha acompanha: o mundo cujo brasão mostrado mudou (emprestou, devolveu, saiu da
    // lista) avisa quem está nele com o estado da sala
    for (const s of ativas.values()) {
      if (s.encerrada || s.brasaoEnviado === undefined) continue;
      const b = brasaoMostrado(s);
      if ((b ? chaveDoBrasao(b) : '') === s.brasaoEnviado) continue;
      for (const pr of s.presentes.values())
        enviar(pr.canal, { t: 'sala', sala: estadoSalaPara(s, pr.id) });
      s.brasaoEnviado = b ? chaveDoBrasao(b) : '';
    }
  }

  /** Spec 041: o brasão que o mundo mostra agora (o emprestado na lista, ou o dele). */
  function brasaoMostrado(s: SalaAtiva): Brasao | null {
    return naLista.get(s)?.brasao ?? limparBrasao(s.sala.brasao);
  }

  /** O item da lista (exatamente as chaves de `MundoAberto`). */
  function itemDe(s: SalaAtiva): MundoAberto {
    const n = naLista.get(s)!;
    return {
      porta: s.sala.porta!,
      bicho: n.brasao.bicho,
      cor: n.brasao.cor,
      enfeite: n.brasao.enfeite,
      tema: s.mundo.tema,
      gente: s.presentes.size,
    };
  }
  const lotada = (s: SalaAtiva) => (s.presentes.size >= MAX_JOGADORES ? 1 : 0);
  function casaFiltro(s: SalaAtiva, f: FiltroLista): boolean {
    const n = naLista.get(s);
    if (!n) return false;
    return (
      (!f.tema || s.mundo.tema === f.tema) &&
      (!f.bicho || n.brasao.bicho === f.bicho) &&
      (!f.cor || n.brasao.cor === f.cor)
    );
  }

  /**
   * A ordem desta conexão. `refazer` (ao abrir e ao trocar o filtro): sem o mundo dela, com o
   * filtro, os de menos gente primeiro (no empate, quem chegou antes), até MAX_NA_LISTA. Ao
   * vivo: quem saiu da lista (ou do filtro) some e quem chegou entra no fim, até o teto.
   */
  function atualizarOrdem(no: NoSaguao, refazer: boolean): void {
    if (refazer) {
      no.ordem = [...naLista.entries()]
        .filter(([s]) => !ehDoNo(s, no) && casaFiltro(s, no.filtro))
        .sort((a, b) => a[0].presentes.size - b[0].presentes.size || a[1].ordem - b[1].ordem)
        .slice(0, MAX_NA_LISTA)
        .map(([s]) => s);
      return;
    }
    const ficam = no.ordem.filter((s) => casaFiltro(s, no.filtro));
    if (ficam.length < MAX_NA_LISTA) {
      const tem = new Set(ficam);
      // (o mapa da lista está na ordem de chegada: quem chega entra no fim)
      for (const s of naLista.keys()) {
        if (ficam.length >= MAX_NA_LISTA) break;
        if (!tem.has(s) && !ehDoNo(s, no) && casaFiltro(s, no.filtro)) ficam.push(s);
      }
    }
    no.ordem = ficam;
  }

  /**
   * As páginas de POR_PAGINA na ordem desta conexão, sem brasão repetido dentro de uma página:
   * o mundo cujo brasão (só repetido com mais de 512 na lista) já está na página vai para a
   * próxima que não o tem.
   */
  function paginar(no: NoSaguao): SalaAtiva[][] {
    const paginas: { itens: SalaAtiva[]; usados: Set<string> }[] = [];
    let aberta = 0;
    for (const s of no.ordem) {
      const k = chaveDoBrasao(naLista.get(s)!.brasao);
      let p = aberta;
      while (paginas[p] && (paginas[p].itens.length >= POR_PAGINA || paginas[p].usados.has(k))) p++;
      paginas[p] ??= { itens: [], usados: new Set() };
      paginas[p].itens.push(s);
      paginas[p].usados.add(k);
      while (paginas[aberta] && paginas[aberta].itens.length >= POR_PAGINA) aberta++;
    }
    return paginas.map((p) => p.itens);
  }

  /** A lista para esta conexão: a página aberta, os "já brinquei aqui", as abas e os esmaecidos. */
  function listaPara(no: NoSaguao): Extract<RespostaServidor, { t: 'lista' }> {
    const paginas = paginar(no);
    const total = Math.max(1, paginas.length);
    const pagina = Math.min(no.pagina, total - 1);
    // na página, os lotados vão para o fim (a ordem entre as páginas não muda pela contagem)
    const itens = [...(paginas[pagina] ?? [])].sort((a, b) => lotada(a) - lotada(b));
    // os "já brinquei aqui" abertos agora, sem o mundo dela e sem brasão repetido
    const ja: SalaAtiva[] = [];
    const vistos = new Set<string>();
    for (const porta of no.visitados) {
      const s = salaDaPorta.get(porta);
      if (!s || ehDoNo(s, no) || ja.includes(s)) continue;
      const k = chaveDoBrasao(naLista.get(s)!.brasao);
      if (vistos.has(k)) continue;
      vistos.add(k);
      ja.push(s);
    }
    // as abas: os temas com algum mundo aberto (sem contar o mundo dela)
    const proprio = salasDoDono.get(no.id)?.find((s) => ehDoNo(s, no));
    const temas = IDS_TEMAS.filter(
      (t) => (abertosPorTema.get(t) ?? 0) - (proprio?.mundo.tema === t ? 1 : 0) > 0,
    );
    // os esmaecidos só desta resposta (o ✗ de menos de 3 min ou a expulsão)
    const esmaecidos = [...new Set([...itens, ...ja])]
      .filter((s) => expulsoNo(s, no) || bloqueadoNo(no, s))
      .map((s) => s.sala.porta!)
      .sort();
    return {
      t: 'lista',
      mundos: itens.map(itemDe),
      pagina,
      paginas: total,
      jaBrinquei: ja.map(itemDe),
      temas: [...temas],
      ...(esmaecidos.length ? { esmaecidos } : {}),
    };
  }

  /** Manda a lista (na hora) e guarda o que foi, para o "ao vivo" saber se mudou. */
  function enviarLista(canal: Canal, no: NoSaguao, lista = listaPara(no)): void {
    no.enviadaEm = agora();
    no.assinatura = JSON.stringify(lista);
    enviar(canal, lista);
  }

  function lerFiltro(f: unknown): FiltroLista {
    if (!f || typeof f !== 'object' || Array.isArray(f)) return {};
    const o = f as Record<string, unknown>;
    const out: FiltroLista = {};
    if (typeof o.tema === 'string' && (IDS_TEMAS as readonly string[]).includes(o.tema))
      out.tema = o.tema;
    if (typeof o.bicho === 'string' && (BICHOS as readonly string[]).includes(o.bicho))
      out.bicho = o.bicho as FiltroLista['bicho'];
    if (typeof o.cor === 'string' && (CORES as readonly string[]).includes(o.cor))
      out.cor = o.cor as FiltroLista['cor'];
    return out;
  }
  const lerPagina = (p: unknown) =>
    typeof p === 'number' && Number.isInteger(p) && p >= 0 && p < 1000 ? p : 0;
  function lerVisitados(v: unknown): string[] {
    if (!Array.isArray(v)) return [];
    const out: string[] = [];
    for (const x of v.slice(0, VISITADOS_MAX))
      if (typeof x === 'string' && PORTA_VALIDA.test(x) && !out.includes(x)) out.push(x);
    return out;
  }
  const chaveDoFiltro = (f: FiltroLista) => `${f.tema ?? ''}|${f.bicho ?? ''}|${f.cor ?? ''}`;

  /**
   * `olhar`: a conexão entra no saguão e recebe a lista (o olhar conta como as prévias). Um
   * olhar de novo na mesma conexão é a troca de página, de filtro ou de aba: responde na hora,
   * com no máximo OLHARES_POR_CONEXAO a cada 10 s, e a identidade é sempre a do primeiro.
   */
  function olhar(canal: Canal, p: Extract<PedidoCliente, { t: 'olhar' }>): void {
    const recusar = (motivo: MotivoRecusa) => {
      enviar(canal, { t: 'recusado', motivo });
      canal.fechar();
    };
    const ja = saguao.get(canal);
    if (ja) {
      ja.olhares = ja.olhares.filter((t) => agora() - t < 10_000);
      if (ja.olhares.length >= OLHARES_POR_CONEXAO) return;
      ja.olhares.push(agora());
      const filtro = lerFiltro(p.filtro);
      const trocou = chaveDoFiltro(filtro) !== chaveDoFiltro(ja.filtro);
      ja.filtro = filtro;
      ja.pagina = lerPagina(p.pagina);
      if (p.visitados !== undefined) ja.visitados = lerVisitados(p.visitados);
      atualizarOrdem(ja, trocou);
      return enviarLista(canal, ja);
    }
    if (p.versao !== VERSAO_REDE) return recusar('versao');
    const jog = p.jogador;
    if (
      !jog ||
      typeof jog.id !== 'string' ||
      !ID_VALIDO.test(jog.id) ||
      typeof jog.chave !== 'string' ||
      jog.chave.length < 16 ||
      jog.chave.length > 200
    )
      return recusar('identidade');
    if (excedeu(previas, canal.ip, PREVIAS)) return recusar('limite');
    let doEndereco = 0;
    for (const n of saguao.values()) if (n.ip === canal.ip) doEndereco++;
    if (saguao.size >= SAGUAO_MAX || doEndereco >= SAGUAO_POR_ENDERECO) return recusar('limite');
    contar(previas, canal.ip);
    // o boneco para o cartão do dono: saneado, sem o nome livre do personagem (só o apelido)
    const aparencia = { ...(sanearAparencia(jog.aparencia) ?? {}) };
    delete aparencia.nome;
    const no: NoSaguao = {
      id: jog.id,
      chave: resumo(jog.chave),
      ip: canal.ip,
      // (spec 041: filtrado; o sugerido, se sobrar vazio, sai com o tema do mundo na batida)
      apelido: limparApelido(String(jog.apelido ?? '')),
      aparencia,
      desde: agora(),
      enviadaEm: 0,
      filtro: lerFiltro(p.filtro),
      pagina: lerPagina(p.pagina),
      visitados: lerVisitados(p.visitados),
      ordem: [],
      assinatura: '',
      olhares: [agora()],
    };
    saguao.set(canal, no);
    avaliarLista();
    atualizarOrdem(no, true);
    enviarLista(canal, no);
  }

  function enviarAoDono(s: SalaAtiva, m: RespostaServidor): void {
    enviar(s.presentes.get(s.sala.dono)?.canal ?? null, m);
  }

  const batidasDe = (s: SalaAtiva) => [...batidas.values()].filter((b) => b.sala === s);

  /**
   * `bater`: quem olha bate na porta de um mundo da lista. A visita fica esperando e a batida
   * entra na fila do mundo; o dono recebe o cartão (o apelido e o boneco de quem bateu) quando
   * é a vez dela. Porta que não está na lista, o mundo da própria criança, quem foi expulso de
   * lá, o ✗ de menos de 3 min, a fila cheia ou um limite: "agora não" na hora, sem cartão e sem
   * bloqueio (só o ✗ bloqueia).
   */
  function bater(canal: Canal, p: Extract<PedidoCliente, { t: 'bater' }>): void {
    const no = saguao.get(canal);
    if (!no || no.batida) return;
    const porta = typeof p.porta === 'string' && PORTA_VALIDA.test(p.porta) ? p.porta : '';
    // quem caiu e voltou em até 10 s (a mesma criança, na mesma porta) fica no mesmo lugar
    const volta = porta
      ? [...batidas.values()].find(
          (b) =>
            b.canal === null &&
            b.sala.sala.porta === porta &&
            b.jogId === no.id &&
            b.chave === no.chave,
        )
      : undefined;
    if (volta) {
      volta.canal = canal;
      volta.no = no;
      volta.caiuEm = null;
      no.batida = volta.id;
      enviar(canal, { t: 'porta', estado: 'esperando' });
      return;
    }
    const alvo = porta
      ? [...naLista.keys()].find((s) => s.sala.porta === porta && abertaNaLista(s))
      : undefined;
    const agoraNao = () => enviar(canal, { t: 'porta', estado: 'agoraNao' });
    if (
      !alvo ||
      ehDoNo(alvo, no) ||
      alvo.expulsos.has(no.id) ||
      bloqueadoNo(no, alvo) ||
      // lotado (8 de 8): a porta não aceita pedido agora, nem de quem já foi convidada
      alvo.presentes.size >= MAX_JOGADORES
    )
      return agoraNao();
    // já convidada (o verde chegou com ela caída, ou ela voltou dentro dos 15 min): a porta
    // abre de novo na hora, sem outro cartão
    if (conviteDe(alvo.sala, no.id, no.chave)) {
      enviar(canal, { t: 'porta', estado: 'aceito' });
      return;
    }
    if (batidasDe(alvo).length >= BATIDAS_POR_MUNDO) return agoraNao();
    // spec 041 (T03c): os limites (a volta de quem caiu, acima, não conta como batida nova)
    const quem = `${no.id}|${no.chave}`;
    const doMinuto = (batidasPorIdentidade.get(quem) ?? []).filter((t) => agora() - t < 60_000);
    let juntasDaCrianca = 0;
    let juntasDoEndereco = 0;
    let doEnderecoNesteMundo = 0;
    for (const b of batidas.values()) {
      if (b.jogId === no.id && b.chave === no.chave) juntasDaCrianca++;
      if (b.ip === no.ip) juntasDoEndereco++;
      if (b.ip === no.ip && b.sala === alvo) doEnderecoNesteMundo++;
    }
    if (
      juntasDaCrianca >= 1 ||
      doMinuto.length >= BATIDAS_POR_MINUTO ||
      juntasDoEndereco >= BATIDAS_JUNTAS_POR_ENDERECO ||
      // M4 da revisão: um endereço não ocupa a fila inteira de um mundo (a identidade se inventa)
      doEnderecoNesteMundo >= BATIDAS_POR_ENDERECO_E_MUNDO ||
      excedeu(batidasPorEndereco, no.ip, BATIDAS_POR_ENDERECO) ||
      batidas.size >= BATIDAS_PENDENTES_MAX
    ) {
      log(`batida: limite (${batidas.size} pendentes)`);
      return agoraNao();
    }
    doMinuto.push(agora());
    batidasPorIdentidade.set(quem, doMinuto);
    contar(batidasPorEndereco, no.ip);
    const id = randomBytes(9).toString('base64url');
    batidas.set(id, {
      id,
      sala: alvo,
      canal,
      no,
      jogId: no.id,
      chave: no.chave,
      ip: no.ip,
      // spec 041 (A1): sem números nem palavras proibidas (ou o sugerido, se não sobrar nada)
      apelido: apelidoAceito(no.apelido, no.aparencia, alvo.mundo.tema),
      aparencia: no.aparencia,
      pedidaEm: agora(),
      caiuEm: null,
      mostradaEm: null,
      mostradaPara: null,
    });
    no.batida = id;
    enviar(canal, { t: 'porta', estado: 'esperando' });
    mostrarProximo(alvo);
  }

  /**
   * O cartão da vez: um por mundo, 3 s depois do anterior, só com o dono conectado. O que já
   * está com o dono vai de novo se ele voltou por outra conexão (o prazo não recomeça).
   */
  function mostrarProximo(s: SalaAtiva): void {
    const dono = s.presentes.get(s.sala.dono)?.canal ?? null;
    const fila = batidasDe(s);
    const naTela = fila.find((b) => b.mostradaEm !== null);
    if (naTela) {
      if (dono && naTela.mostradaPara !== dono) {
        naTela.mostradaPara = dono;
        enviar(dono, cartao(naTela));
      }
      return;
    }
    if (!dono || !fila.length) return;
    if (agora() - (fimDoCartao.get(s) ?? -Infinity) < ENTRE_CARTOES) return;
    const b = fila[0];
    b.mostradaEm = agora();
    b.mostradaPara = dono;
    enviar(dono, cartao(b));
  }
  const cartao = (b: Batida): RespostaServidor => ({
    t: 'batida',
    id: b.id,
    apelido: b.apelido,
    aparencia: b.aparencia,
  });

  /**
   * A batida sai: o cartão do dono some (se ele chegou a ver) e, se for o caso, a visita recebe
   * a resposta. O próximo cartão espera 3 s.
   */
  function tirarBatida(id: string, paraVisita?: EstadoPorta, avisarDono = true): void {
    const b = batidas.get(id);
    if (!b) return;
    batidas.delete(id);
    if (b.no?.batida === id) b.no.batida = undefined;
    if (b.mostradaEm !== null) {
      fimDoCartao.set(b.sala, agora());
      if (avisarDono) enviarAoDono(b.sala, { t: 'batidaSaiu', id });
    }
    if (paraVisita) enviar(b.canal, { t: 'porta', estado: paraVisita });
  }

  /**
   * Spec 041 (T03b): a resposta do dono ao cartão. Vale o que o servidor recebeu primeiro: a
   * batida que já saiu (prazo, queda) não tem resposta, e o dono já recebeu `batidaSaiu`.
   * - ✗: "agora não" para a visita (o bloqueio de 3 min é da T03c);
   * - verde: quem bateu entra nos `convidados` (gravados com a sala) e recebe "aceito"; com a
   *   sala cheia, fechada ou devolvida nesse meio tempo, "agora não", sem bloqueio.
   */
  async function responderPorta(
    s: SalaAtiva,
    p: Extract<PedidoCliente, { t: 'dono'; acao: 'porta' }>,
  ): Promise<void> {
    const b = typeof p.id === 'string' ? batidas.get(p.id) : undefined;
    if (!b || b.sala !== s || b.mostradaEm === null) return;
    // B4 da revisão: a resposta que chega depois do prazo (a manutenção ainda não passou) não
    // vale: "agora não" e o cartão some do dono
    if (agora() - b.mostradaEm >= PRAZO_CARTAO || agora() - b.pedidaEm >= ESPERA_MAXIMA)
      return tirarBatida(b.id, 'agoraNao');
    if (p.abrir !== true) {
      // spec 041 (T03c): o ✗ bloqueia este mundo para esta criança por 3 min, e também para
      // aquele endereço (M4 da revisão: a identidade se inventa)
      bloqueios.set(chaveDoBloqueio(b.jogId, b.chave, s.mundo.id), agora() + BLOQUEIO_DO_X);
      bloqueios.set(chaveDoBloqueioDoEndereco(b.ip, s.mundo.id), agora() + BLOQUEIO_DO_X);
      return tirarBatida(b.id, 'agoraNao', false);
    }
    // (M3 da revisão: o mundo que está sendo devolvido não grava convite nem ressuscita a sala)
    if (
      s.encerrada ||
      devolvidos.has(s.sala.codigo) ||
      s.sala.fechado ||
      s.presentes.size >= MAX_JOGADORES
    )
      return tirarBatida(b.id, 'agoraNao', false);
    const id = resumo(b.jogId);
    // (sai também o convite antigo desta criança: ela fica com um só, o de agora)
    const convidados = (s.sala.convidados ?? []).filter((c) => c.ate > agora() && c.id !== id);
    convidados.push({ id, chave: b.chave, ate: agora() + PRAZO_CONVITE });
    s.sala.convidados = convidados;
    tirarBatida(b.id, 'aceito', false);
    await armazem.gravarSala(s.sala);
  }

  /** A conexão entrou numa sala: sai do saguão, e a batida dela sai na hora. */
  function sairDoSaguao(canal: Canal): void {
    const no = saguao.get(canal);
    if (no?.batida) tirarBatida(no.batida);
    saguao.delete(canal);
  }

  /** A conexão do saguão caiu: a batida espera até 10 s pela volta, no mesmo lugar da fila. */
  function caiuDoSaguao(canal: Canal): void {
    const no = saguao.get(canal);
    saguao.delete(canal);
    const b = no?.batida ? batidas.get(no.batida) : undefined;
    if (!b) return;
    b.canal = null;
    b.no = null;
    b.caiuEm = agora();
  }

  /** Os prazos das batidas e o cartão da vez de cada mundo (na manutenção). */
  function manterBatidas(): void {
    for (const b of [...batidas.values()]) {
      const s = b.sala;
      // a sala fechou, encheu, acabou ou o dono saiu dela: "agora não", sem bloqueio
      // (com o dono só caído, a batida continua e o prazo corre)
      const fora =
        s.encerrada ||
        s.sala.fechado ||
        ativas.get(s.sala.codigo) !== s ||
        s.presentes.size >= MAX_JOGADORES ||
        !s.presentes.has(s.sala.dono);
      if (fora) tirarBatida(b.id, 'agoraNao');
      // quem bateu caiu e não voltou em 10 s: a batida sai (ninguém para avisar)
      else if (b.caiuEm !== null && agora() - b.caiuEm > VOLTA_DA_VISITA) tirarBatida(b.id);
      // o prazo do cartão (30 s desde que chegou ao dono) ou a espera total (60 s)
      else if (b.mostradaEm !== null && agora() - b.mostradaEm >= PRAZO_CARTAO)
        tirarBatida(b.id, 'agoraNao');
      else if (agora() - b.pedidaEm >= ESPERA_MAXIMA) tirarBatida(b.id, 'agoraNao');
    }
    for (const s of new Set([...batidas.values()].map((b) => b.sala))) mostrarProximo(s);
    for (const s of [...fimDoCartao.keys()]) if (ativas.get(s.sala.codigo) !== s) fimDoCartao.delete(s);
    for (const s of ativas.values()) manterConvites(s);
  }

  /** O convite desta criança na sala, se ainda vale (o resumo do id e o da chave). */
  function conviteDe(s: Sala, id: string, chave: string) {
    const rid = resumo(id);
    return s.convidados?.find((c) => c.id === rid && c.chave === chave && c.ate > agora());
  }

  /**
   * Spec 041 (T03b): o convite de quem está no mundo e conectado é renovado (vale mais 15 min a
   * partir de agora); o de quem saiu fica parado e vence 15 min depois. O vencido sai (menos o
   * de quem ainda está em `presentes`, dentro da tolerância da queda).
   */
  function manterConvites(s: SalaAtiva): void {
    const c = s.sala.convidados;
    if (!c?.length) return;
    const aqui = new Map<string, Presente>();
    for (const pr of s.presentes.values()) aqui.set(resumo(pr.id), pr);
    const vale = c.filter((x) => {
      const pr = aqui.get(x.id);
      if (pr && pr.chave === x.chave && pr.canal) x.ate = agora() + PRAZO_CONVITE;
      return x.ate > agora() || (pr !== undefined && pr.chave === x.chave);
    });
    if (vale.length === c.length) return;
    if (vale.length) s.sala.convidados = vale;
    else delete s.sala.convidados;
  }

  /** Quem caiu: o convite para (vale 15 min a partir da queda). */
  function pararConvite(s: SalaAtiva, pr: Presente): void {
    const rid = resumo(pr.id);
    const c = s.sala.convidados?.find((x) => x.id === rid && x.chave === pr.chave);
    if (c) c.ate = agora() + PRAZO_CONVITE;
  }

  /** Na manutenção: a lista que mudou volta a quem olha (até 1 por s) e o saguão velho fecha. */
  function manterSaguao(): void {
    avaliarLista();
    manterBatidas();
    // spec 041 (T03c): bloqueios e contagens vencidos saem da memória
    for (const [k, ate] of bloqueios) if (ate <= agora()) bloqueios.delete(k);
    for (const [k, ts] of batidasPorIdentidade) {
      const vivos = ts.filter((t) => agora() - t < 60_000);
      if (vivos.length) batidasPorIdentidade.set(k, vivos);
      else batidasPorIdentidade.delete(k);
    }
    for (const [ip, e] of batidasPorEndereco)
      if (agora() - e.desde > JANELA) batidasPorEndereco.delete(ip);
    for (const [canal, no] of [...saguao]) {
      // uma conexão que só olha (sem batida) fecha em 10 min
      if (!no.batida && agora() - no.desde > SAGUAO_PRAZO) {
        saguao.delete(canal);
        canal.fechar();
        continue;
      }
      // o "ao vivo": só a página aberta, os "já brinquei aqui", as abas e os esmaecidos desta
      // criança (o ✗ começa ou vence sem a lista mudar); de novo só se mudou, até 1 por s
      if (agora() - no.enviadaEm < LISTA_INTERVALO) continue;
      atualizarOrdem(no, false);
      const lista = listaPara(no);
      if (JSON.stringify(lista) !== no.assinatura) enviarLista(canal, no, lista);
    }
  }

  function enviar(c: Canal | null, m: RespostaServidor): void {
    if (!c) return;
    try {
      c.enviar(JSON.stringify(m, compacto));
    } catch {
      // conexão já fechada: a queda é tratada no fechamento
    }
  }

  /** O terreno do tema e as regiões sem povoado são do mundo desta sala. */
  function contexto(s: SalaAtiva): void {
    definirEstiloMundo(s.mundo.estilo);
    definirRegioesSemPovoado(s.nucleo.semPovoado);
    // spec 014: as obras feitas mudam a geração da cidade (cada sala tem as suas)
    definirObrasFeitas(s.nucleo.obrasFeitas);
    // spec 031: o lugar do canto das missões (cada sala tem o seu)
    definirEscolhaDoCanto(s.nucleo.escolhaCanto);
  }

  /**
   * O estado da sala para quem recebe. Spec 041: só o dono recebe o código (para levar o mundo e
   * voltar a ele); qualquer outro, que entrou pela porta, recebe o estado sem código, também no
   * aviso de cada mudança (trocar o código, fechar, construir).
   */
  function estadoSalaPara(s: SalaAtiva, quem: string): EstadoSalaRecebido {
    // a bandeirinha: o brasão que o mundo mostra agora (o emprestado, se for o caso)
    const brasao = brasaoMostrado(s);
    s.brasaoEnviado = brasao ? chaveDoBrasao(brasao) : '';
    const visita: EstadoSalaVisita = {
      fechado: s.sala.fechado,
      constroem: s.sala.constroem,
      dono: s.sala.dono,
      ...(brasao ? { brasao } : {}),
    };
    if (quem !== s.sala.dono) return visita;
    const doDono: EstadoSala = { codigo: s.sala.codigo, ...visita };
    return doDono;
  }

  function excedeu(m: Map<string, { n: number; desde: number }>, ip: string, max: number) {
    const e = m.get(ip);
    if (!e || agora() - e.desde > JANELA) return false;
    return e.n >= max;
  }
  function contar(m: Map<string, { n: number; desde: number }>, ip: string, d = 1): void {
    const e = m.get(ip);
    if (!e || agora() - e.desde > JANELA) {
      if (d > 0) m.set(ip, { n: d, desde: agora() });
    } else e.n = Math.max(0, e.n + d);
  }

  /**
   * O mundo guardado, só se for do formato de agora (spec 016: os de antes foram apagados; um
   * que sobrou é como se não existisse, e o código dá a recusa de sempre).
   */
  async function lerMundoAtual(id: string): Promise<MundoGuardado | null> {
    const g = await armazem.lerMundo(id);
    // spec 034: um mundo de tema que saiu (a réplica antiga regravou depois da varredura, ou a
    // varredura ainda não passou) sai na hora e não abre
    if (g && mundoDeTemaQueSaiu(g)) {
      await apagarMundoQueSaiu(id, g.mundo.tema).catch((e) =>
        log(`apagar o mundo ${id} na leitura: falhou (${nomeDoErro(e)})`),
      );
      return null;
    }
    return g && g.formato === FORMATO_MUNDO ? g : null;
  }

  /**
   * Spec 034: apaga um mundo de tema que saiu: as salas dele (o código deixa de valer) e depois
   * a pasta inteira. O log diz o código, o id e o tema, nunca o nome (quem digita é a criança).
   */
  async function apagarMundoQueSaiu(id: string, tema: string, dasSalas?: Sala[]): Promise<void> {
    const lista = dasSalas ?? (await armazem.listarSalas()).filter((s) => s.mundoId === id);
    const apagadas: string[] = [];
    for (const sala of lista) {
      // a lista pode ser velha (a varredura lê todas as salas antes de começar): a sala é
      // relida e só sai se ainda for deste mundo
      const atual = await armazem.lerSala(sala.codigo);
      if (atual?.mundoId !== id) continue;
      // (no servidor novo nenhuma abre: criar é recusado e a leitura apaga antes de abrir)
      const ativa = ativas.get(sala.codigo);
      if (ativa?.mundo.id === id) {
        ativa.encerrada = true;
        ativas.delete(sala.codigo);
        for (const pr of ativa.presentes.values()) {
          enviar(pr.canal, { t: 'encerrada' });
          pr.canal?.fechar();
        }
      }
      await armazem.apagarSala(sala.codigo);
      if (atual.porta) codigoDaPorta.delete(atual.porta);
      apagadas.push(sala.codigo);
    }
    // spec 041: o brasão do mundo que saiu fica livre (e uma leitura velha não o põe de volta)
    desmarcarBrasao(id);
    mundosSoltos.add(id);
    await armazem.apagarMundo(id);
    const codigos = apagadas.join(', ') || 'nenhuma';
    log(`mundo de tema que saiu apagado: sala ${codigos}, id ${id}, tema ${tema}`);
  }

  /**
   * Spec 034: a varredura dos mundos guardados (não das salas: um mundo sem sala também sai).
   * Só o tema gravado exatamente igual a um dos quatro; os erros vão só para o log. Rodar de
   * novo não muda nada. Devolve quantos saíram.
   */
  async function varrerTemasQueSairam(): Promise<number> {
    let ids: string[];
    let todas: Sala[];
    try {
      ids = await armazem.listarMundos();
      todas = await armazem.listarSalas();
    } catch (e) {
      log(`varredura dos temas que saíram: a lista falhou (${nomeDoErro(e)})`);
      return 0;
    }
    // spec 041: a mesma leitura monta o índice dos brasões (os que saírem abaixo são tirados)
    lembrarBrasoes(todas);
    indiceDosBrasoes ??= armazem.listarReservas().then(lembrarReservas, (e) => {
      log(`índice dos brasões: a lista das reservas falhou (${nomeDoErro(e)})`);
      indiceDosBrasoes = null;
    });
    let n = 0;
    for (const id of ids) {
      try {
        const g = await armazem.lerMundo(id);
        if (!g || !mundoDeTemaQueSaiu(g)) continue;
        await apagarMundoQueSaiu(
          id,
          g.mundo.tema,
          todas.filter((s) => s.mundoId === id),
        );
        n++;
      } catch (e) {
        log(`varredura dos temas que saíram, mundo ${id}: falhou (${nomeDoErro(e)})`);
      }
    }
    log(`varredura dos temas que saíram: ${n} de ${ids.length} mundos apagados`);
    return n;
  }

  async function carregar(codigo: string): Promise<SalaAtiva | null> {
    // código de um mundo que voltou para o aparelho do dono: não reabre (nem por corrida)
    if (devolvidos.has(codigo)) return null;
    const ja = ativas.get(codigo);
    if (ja) return ja;
    const pendente = carregando.get(codigo);
    if (pendente) return pendente;
    const p = (async () => {
      const sala = await armazem.lerSala(codigo);
      if (!sala) return null;
      const g = await lerMundoAtual(sala.mundoId);
      if (!g) return null;
      // spec 041: a sala de antes ganha a porta e um brasão livre (o índice antes, para o
      // sorteio conhecer as salas que dormem); vão gravados na gravação seguinte
      if (!limparBrasao(sala.brasao)) await garantirIndice();
      vestirSala(sala);
      const regioes = await armazem.lerRegioes(sala.mundoId);
      const edicoes: DadosMundo['edicoes'] = {};
      for (const r of Object.values(regioes)) Object.assign(edicoes, r);
      return abrir(sala, g.mundo, {
        versao: 1,
        edicoes,
        jogador: null,
        hora: g.hora,
        extras: g.extras,
      });
    })();
    carregando.set(codigo, p);
    try {
      return await p;
    } finally {
      carregando.delete(codigo);
    }
  }

  function abrir(sala: Sala, salvoMundo: MundoNuvem, dados: DadosMundo | undefined): SalaAtiva {
    // estilo guardado de antes desta conferência também passa pelo saneamento
    const mundo = { ...salvoMundo, estilo: estiloSeguro(salvoMundo.estilo) };
    definirEstiloMundo(mundo.estilo);
    const nucleo = criarNucleo({
      semente: mundo.semente,
      modo: mundo.modo,
      versaoMundo: mundo.versaoMundo,
      dados,
      confiarNoCliente: false,
      depuracao: op.depuracao ?? false,
      // spec 013: a criatura da noite deste mundo (cada sala guarda a sua)
      noite: mundo.estilo.noite,
      // spec 016: o que o dono coloca (e o que veio do aparelho dele) é do dono; com ele
      // fora, os avisos dizem o nome dele (o núcleo passa a limpo)
      dono: sala.dono,
      apelidoDono: sala.apelidoDono,
    });
    const s: SalaAtiva = {
      sala,
      mundo,
      nucleo,
      presentes: new Map(),
      regioesSujas: new Set(),
      vaziaDesde: agora(),
      ultimaGravacao: agora(),
      expulsos: new Set(sala.expulsos ?? []),
      instancia: randomUUID(),
      erroEm: 0,
    };
    ativas.set(sala.codigo, s);
    log(`sala ${sala.codigo} aberta (${mundo.tema}, ${mundo.modo})`);
    return s;
  }

  async function criar(
    canal: Canal,
    jog: Identidade,
    c: NonNullable<Extract<PedidoCliente, { t: 'entrar' }>['criar']>,
  ): Promise<SalaAtiva> {
    let codigo = gerarCodigo(sorteio);
    for (let i = 0; i < 20 && (ativas.has(codigo) || (await armazem.lerSala(codigo))); i++)
      codigo = gerarCodigo(sorteio);
    const mundo: MundoNuvem = {
      id: randomUUID(),
      nome: String(c.nome ?? 'Mundo').slice(0, 40),
      semente: Number(c.semente) | 0,
      tema: String(c.tema),
      modo: c.modo === 'sobrevivencia' ? 'sobrevivencia' : 'criativo',
      versaoMundo: Number(c.versaoMundo) || 2,
      estilo: estiloSeguro(c.estilo),
    };
    const sala: Sala = {
      codigo,
      mundoId: mundo.id,
      dono: jog.id,
      apelidoDono: jog.apelido,
      chaveDono: resumo(jog.chave),
      fechado: false,
      constroem: true,
      criadoEm: agora(),
      acessadoEm: agora(),
    };
    // spec 041: a porta e um brasão que nenhuma sala conhecida usa (o índice antes do sorteio);
    // o mundo que já teve um (guardado no aparelho) volta com ele, se ninguém o pegou
    await garantirIndice();
    const pedido = limparBrasao(c.brasao);
    if (pedido) {
      const k = chaveDoBrasao(pedido);
      const reserva = reservaViva(k) ? reservas.get(k) : undefined;
      // livre (fora do índice e da lista), e a reserva, se há, é deste dono (M5 e B1)
      const livre = (usoDoBrasao.get(k) ?? 0) === 0 && !mostradosNaLista.has(k);
      if (livre && (!reserva || reserva.chaveDono === sala.chaveDono)) {
        sala.brasao = pedido;
        if (reserva) {
          reservas.delete(k);
          await armazem.apagarReserva(k).catch(() => undefined);
        }
      }
    }
    vestirSala(sala);
    // levar para a nuvem: o mundo vai inteiro; o que era do jogador fica com o dono
    // o mundo do aparelho vem como o cliente mandou: o que tem posição fora do mundo (um
    // bicho em x = 1e300 travava a sala) sai antes de a sala existir
    const d = c.dados ? sanearDadosMundo(c.dados) : undefined;
    let doDono: DadosJogador | undefined;
    if (d) {
      const { inventario, sobrevivencia, spawn, diario, marcadores, ...doMundo } = d.extras;
      d.extras = doMundo;
      // spec 023: a alma do jogador local (missões, progresso) passa a ser do dono na nuvem
      d.extras.alma = trocarDonoDaAlma(d.extras.alma, JOGADOR_LOCAL, jog.id);
      if (d.extras.alma === undefined) delete d.extras.alma;
      if (inventario || sobrevivencia)
        doDono = {
          inventario,
          sobrevivencia: sobrevivencia as DadosJogador['sobrevivencia'],
          spawn: (spawn as DadosJogador['spawn']) ?? { x: d.jogador?.x ?? 0, z: d.jogador?.z ?? 0 },
          pos: d.jogador ?? undefined,
        };
      guardados.set(`${mundo.id}/${jog.id}`, { diario, marcadores });
    }
    await armazem.gravarSala(sala);
    const s = abrir(sala, mundo, d);
    // o que veio do aparelho é novo para o Storage: todas as regiões com edição vão gravadas
    for (const k of Object.keys(d?.edicoes ?? {})) s.regioesSujas.add(regiaoDe(k));
    if (doDono)
      await armazem.gravarJogador(mundo.id, jog.id, {
        chave: resumo(jog.chave),
        perfil: { apelido: jog.apelido, aparencia: sanearAparencia(jog.aparencia) ?? {} },
        dados: doDono,
      });
    await gravarMundo(s);
    log(`sala ${codigo} criada`);
    return s;
  }

  /** A sala do código: ativa, dormindo no Storage ou (para quem estava nela) o código antigo. */
  async function salaDoCodigo(codigo: string, id: string): Promise<SalaAtiva | null> {
    const velha = antigos.get(codigo);
    if (velha)
      return velha.presentes.has(id) && ativas.get(velha.sala.codigo) === velha ? velha : null;
    return carregar(codigo);
  }

  async function entrar(canal: Canal, p: Extract<PedidoCliente, { t: 'entrar' }>): Promise<void> {
    const recusar = (motivo: MotivoRecusa) => {
      enviar(canal, { t: 'recusado', motivo });
      canal.fechar();
    };
    if (p.versao !== VERSAO_REDE) return recusar('versao');
    const jog = p.jogador;
    if (
      !jog ||
      typeof jog.id !== 'string' ||
      !ID_VALIDO.test(jog.id) ||
      typeof jog.chave !== 'string' ||
      jog.chave.length < 16 ||
      jog.chave.length > 200
    )
      return recusar('identidade');
    // o apelido vai para os avisos dos outros e para o Storage: passa a limpo como no aparelho
    // (spec 041: sem números nem palavra proibida; vazio, vira o sugerido)
    jog.apelido = apelidoAceito(jog.apelido, jog.aparencia, p.criar?.tema);
    const chave = resumo(jog.chave);
    let s: SalaAtiva | null;
    let guardado: Awaited<ReturnType<Armazem['lerJogador']>> = null;
    /** Spec 041: entrou pela porta (na primeira vez neste mundo, chega ao lado do dono). */
    let pelaPorta = false;
    if (p.criar) {
      // spec 034: só os cinco temas (um cliente antigo com um tema que saiu precisa recarregar)
      if (!(IDS_TEMAS as readonly string[]).includes(String(p.criar.tema)))
        return recusar('versao');
      if (excedeu(criacoes, canal.ip, CRIACOES) || ativas.size >= MAX_SALAS)
        return recusar('limite');
      contar(criacoes, canal.ip);
      s = await criar(canal, jog, p.criar);
    } else if (p.porta !== undefined) {
      // spec 041 (T03b): pela porta, só quem o dono deixou entrar (os convidados, com a mesma
      // chave). Conta como as tentativas de código (acerto devolve).
      if (excedeu(erros, canal.ip, TENTATIVAS)) return recusar('limite');
      contar(erros, canal.ip);
      const porta = typeof p.porta === 'string' && PORTA_VALIDA.test(p.porta) ? p.porta : '';
      if (porta && !codigoDaPorta.has(porta)) await garantirIndice();
      const codigo = porta ? codigoDaPorta.get(porta) : undefined;
      // o convite antes de tudo: quem não foi convidado nem faz ler o mundo
      const ativa = codigo ? ativas.get(codigo) : undefined;
      const guardada = ativa?.sala ?? (codigo ? await armazem.lerSala(codigo) : null);
      if (!guardada || guardada.porta !== porta || !conviteDe(guardada, jog.id, chave))
        return recusar('codigo');
      // é a convidada de verdade: a tentativa não conta
      contar(erros, canal.ip, -1);
      // a porta só abre com o dono no mundo e conectado (a sala que dorme não acorda por ela);
      // quem já estava dentro e caiu volta mesmo com o dono caído junto
      const aqui = ativa && codigo && ativas.get(codigo) === ativa ? ativa : null;
      const jaDentro = aqui?.presentes.get(jog.id)?.chave === chave;
      if (!aqui || (!jaDentro && !aqui.presentes.get(aqui.sala.dono)?.canal))
        return recusar('semDono');
      guardado = await armazem.lerJogador(aqui.mundo.id, jog.id);
      // (a sala pode ter dormido ou mudado enquanto esperávamos, e o dono pode ter caído: B3)
      const aindaDentro = aqui.presentes.get(jog.id)?.chave === chave;
      if (
        ativas.get(aqui.sala.codigo) !== aqui ||
        devolvidos.has(aqui.sala.codigo) ||
        !conviteDe(aqui.sala, jog.id, chave) ||
        (!aindaDentro && !aqui.presentes.get(aqui.sala.dono)?.canal)
      )
        return recusar('semDono');
      s = aqui;
      pelaPorta = true;
    } else {
      if (excedeu(erros, canal.ip, TENTATIVAS)) return recusar('limite');
      // conta antes de esperar o Storage (rajadas de palpites contam todas); acerto devolve
      contar(erros, canal.ip);
      const codigo = normalizarCodigo(String(p.codigo ?? ''));
      // o dono que caiu enquanto levava o mundo para o aparelho recebe o mundo agora
      const dev = codigo ? devolvidos.get(codigo) : undefined;
      if (dev && dev.dados && dev.dono === jog.id && dev.chave === chave) {
        contar(erros, canal.ip, -1);
        enviar(canal, {
          t: 'devolvido',
          dados: dev.dados,
          ...(dev.brasao ? { brasao: dev.brasao } : {}),
        });
        canal.fechar();
        return;
      }
      s = null;
      // a sala pode dormir enquanto esperamos: confere de novo e, se for o caso, recarrega
      for (let tentativa = 0; codigo && tentativa < 3; tentativa++) {
        s = await salaDoCodigo(codigo, jog.id);
        if (!s) break;
        guardado = await armazem.lerJogador(s.mundo.id, jog.id);
        if (ativas.get(s.sala.codigo) === s) break;
        s = null;
      }
      if (!s) return recusar('codigo');
      contar(erros, canal.ip, -1);
    }
    const ehDono = s.sala.dono === jog.id && s.sala.chaveDono === resumo(jog.chave);
    // o nome do dono para quando ele sair (gravado com a sala na próxima gravação)
    if (ehDono) s.sala.apelidoDono = jog.apelido;
    if (s.expulsos.has(jog.id)) return recusar('expulso');
    // spec 035: quem já estava na sala e caiu volta mesmo com ela fechada (dentro da
    // tolerância da queda; depois dela, saiu de `presentes` e é barrado como quem chega)
    const ja = s.presentes.get(jog.id);
    if (s.sala.fechado && !ehDono && !ja) return recusar('fechado');
    if (!ja && s.presentes.size >= MAX_JOGADORES) return recusar('cheio');
    // ninguém entra no lugar de outro (nem de quem ainda não foi gravado)
    if (guardado && guardado.chave !== chave) return recusar('identidade');
    if (ja && ja.chave !== chave) return recusar('identidade');
    contexto(s);
    if (ja) {
      // voltou da queda: o mesmo jogador, no mesmo lugar
      if (ja.canal && ja.canal !== canal) {
        // a aba (ou aparelho) antiga para de tentar: sem isso as duas se derrubam sem fim
        enviar(ja.canal, { t: 'substituido' });
        ja.canal.fechar();
      }
      ja.canal = canal;
      ja.desligadoEm = null;
      ja.esperado = undefined;
      ja.adiantados.clear();
      s.nucleo.reiniciarQuadros(jog.id);
    } else {
      s.nucleo.conectar(jog.id, {
        salvo: guardado?.dados,
        perfil: {
          apelido: jog.apelido,
          aparencia: sanearAparencia(jog.aparencia) ?? {},
        },
        constroi: ehDono || s.sala.constroem,
        // spec 041: quem entra pela porta pela primeira vez neste mundo chega ao lado do dono
        ...(pelaPorta && !guardado?.dados?.pos ? { perto: s.sala.dono } : {}),
      });
      if (guardado?.guardado !== undefined && !guardados.has(`${s.mundo.id}/${jog.id}`))
        guardados.set(`${s.mundo.id}/${jog.id}`, guardado.guardado);
      const novo: Presente = {
        id: jog.id,
        chave,
        canal,
        desligadoEm: null,
        esperado: undefined,
        adiantados: new Map(),
        ultimoSalvo: '',
      };
      s.presentes.set(jog.id, novo);
      // a chave fica registrada já na entrada (ninguém toma o lugar antes da 1ª gravação)
      if (!guardado) {
        const sala = s;
        void gravarJogador(sala, novo, true).catch((e) => log(`gravar jogador: ${String(e)}`));
      }
    }
    s.vaziaDesde = null;
    s.sala.acessadoEm = agora();
    deCanal.set(canal, { sala: s, id: jog.id });
    const edicoes = s.nucleo.estado.edicoes;
    // a tabela de donos vai no "bem-vindo": o primeiro quadro não repete (quem volta de uma
    // queda recebe de novo no quadro: a aba que ficou aberta não relê o "bem-vindo")
    if (!ja) s.nucleo.donosEnviados(jog.id);
    enviar(canal, {
      t: 'bemvindo',
      mundo: s.mundo,
      sala: estadoSalaPara(s, jog.id),
      voce: jog.id,
      instancia: s.instancia,
      guardado: guardados.get(`${s.mundo.id}/${jog.id}`),
      edicoes: edicoes.exportar(),
      donos: edicoes.donos.exportar(),
      semPovoado: [...s.nucleo.semPovoado],
      // spec 031: o lugar do canto das missões (o navegador gera o mesmo)
      canto: s.nucleo.escolhaCanto,
      // spec 014: as obras do canteiro (o navegador gera a cidade com as feitas)
      ...(Object.keys(s.nucleo.obras()).length ? { obras: s.nucleo.obras() } : {}),
      pos: (() => {
        const t = s.nucleo.estado.jogadores.get(jog.id)!.tel;
        return { x: t.x, y: t.y, z: t.z, yaw: t.yaw, pitch: t.pitch };
      })(),
    });
    log(`${jog.apelido} entrou em ${s.sala.codigo} (${s.presentes.size})`);
  }

  function aplicar(s: SalaAtiva, pr: Presente, c: Comando): void {
    contexto(s);
    if (c.t === 'salvar' || c.t === 'pausar') return; // só o servidor local faz isto
    s.nucleo.comando(pr.id, c);
  }

  async function dono(
    s: SalaAtiva,
    pr: Presente,
    p: Extract<PedidoCliente, { t: 'dono' }>,
  ): Promise<void> {
    const id = pr.id;
    if (s.sala.dono !== id || s.sala.chaveDono !== pr.chave) return;
    if (p.acao === 'devolver') return devolver(s, pr);
    // spec 041: a resposta ao cartão não grava nem avisa todos (só o verde grava os convidados)
    if (p.acao === 'porta') return responderPorta(s, p);
    if (p.acao === 'expulsar' && p.id !== id) {
      s.expulsos.add(p.id);
      s.sala.expulsos = [...s.expulsos];
      // spec 041: quem é expulso perde o convite da porta
      if (s.sala.convidados && typeof p.id === 'string') {
        const rid = resumo(p.id);
        s.sala.convidados = s.sala.convidados.filter((c) => c.id !== rid);
        if (!s.sala.convidados.length) delete s.sala.convidados;
      }
      const alvo = s.presentes.get(p.id);
      // spec 041 (B5 da revisão): a chave de quem saiu expulso, para o esmaecido da lista só
      // aparecer para ela (e não para quem só sabe o id)
      if (alvo) (s.expulsoChave ??= new Map()).set(p.id, alvo.chave);
      if (alvo) {
        enviar(alvo.canal, { t: 'expulso' });
        alvo.canal?.fechar();
        await despedir(s, alvo, false);
      }
    } else if (p.acao === 'trocarCodigo') {
      const antigo = s.sala.codigo;
      let novo = gerarCodigo(sorteio);
      for (let i = 0; i < 20 && (ativas.has(novo) || (await armazem.lerSala(novo))); i++)
        novo = gerarCodigo(sorteio);
      // spec 041: só o código muda; a porta, o brasão e o id do mundo (a chave do índice) ficam,
      // e a porta passa a levar ao código novo
      s.sala.codigo = novo;
      if (s.sala.porta) codigoDaPorta.set(s.sala.porta, novo);
      ativas.delete(antigo);
      ativas.set(novo, s);
      antigos.set(antigo, s);
      await armazem.gravarSala(s.sala);
      await armazem.apagarSala(antigo);
    } else if (p.acao === 'fechar') s.sala.fechado = !!p.fechado;
    else if (p.acao === 'construir') {
      s.sala.constroem = !!p.pode;
      for (const pr of s.presentes.values())
        if (pr.id !== s.sala.dono) s.nucleo.definirConstrucao(pr.id, s.sala.constroem);
    }
    await armazem.gravarSala(s.sala);
    for (const pr of s.presentes.values())
      enviar(pr.canal, { t: 'sala', sala: estadoSalaPara(s, pr.id) });
  }

  /**
   * Parar de jogar com amigos (spec 011): grava, monta o mundo como ele fica no aparelho
   * (blocos, baús, criaturas e o inventário, a vida e o diário do dono), manda para o dono,
   * avisa os outros com carinho e apaga o código (ele deixa de valer).
   */
  async function devolver(s: SalaAtiva, pr: Presente): Promise<void> {
    if (s.encerrada) return;
    contexto(s);
    // ninguém mais entra por este código, nem pelos antigos, a partir de agora
    devolvidos.set(s.sala.codigo, { dono: pr.id, chave: pr.chave, dados: null as never, ate: 0 });
    for (const [c, a] of antigos) if (a === s) devolvidos.set(c, devolvidos.get(s.sala.codigo)!);
    await gravarMundo(s);
    s.encerrada = true;
    const salvo = s.nucleo.salvar();
    const dj = s.nucleo.dadosJogador(pr.id);
    const guardado = (guardados.get(`${s.mundo.id}/${pr.id}`) ?? {}) as Record<string, unknown>;
    const dados: DadosMundo = {
      versao: 1,
      edicoes: salvo.edicoes,
      jogador: dj?.pos ?? null,
      hora: salvo.hora,
      extras: {
        ...salvo.extras,
        // spec 023: no aparelho o dono volta a ser o jogador local
        ...(salvo.extras.alma
          ? { alma: trocarDonoDaAlma(salvo.extras.alma, pr.id, JOGADOR_LOCAL) }
          : {}),
        ...(dj
          ? { inventario: dj.inventario, sobrevivencia: dj.sobrevivencia, spawn: dj.spawn }
          : {}),
        ...(guardado.diario ? { diario: guardado.diario } : {}),
        ...(guardado.marcadores ? { marcadores: guardado.marcadores } : {}),
      },
    };
    // guardado uns minutos: se o dono caiu no meio, recebe quando voltar com a chave dele
    // spec 041: o brasão do mundo (o dele, não o emprestado) vai junto: o aparelho guarda e
    // pede de volta na próxima vez que levar o mundo para a nuvem
    const brasao = limparBrasao(s.sala.brasao) ?? undefined;
    const pendente = { dono: pr.id, chave: pr.chave, dados, ate: agora() + 15 * 60_000, brasao };
    devolvidos.set(s.sala.codigo, pendente);
    for (const [c, a] of antigos) if (a === s) devolvidos.set(c, pendente);
    enviar(pr.canal, { t: 'devolvido', dados, ...(brasao ? { brasao } : {}) });
    for (const outro of s.presentes.values()) {
      if (outro.id === pr.id) continue;
      enviar(outro.canal, { t: 'encerrada' });
      outro.canal?.fechar();
    }
    // o código e os antigos deixam de valer; o mundo guardado fica (some com a manutenção)
    ativas.delete(s.sala.codigo);
    for (const [c, a] of antigos) if (a === s) antigos.delete(c);
    await armazem.apagarSala(s.sala.codigo);
    // spec 041: a porta deixa de levar a algum lugar, e o brasão sai do índice, mas fica
    // reservado para este dono por 30 dias (M5 da revisão: um estranho não o pega para si; o
    // aparelho guarda o brasão e o pede de volta no próximo criar)
    desmarcarBrasao(s.sala.mundoId);
    mundosSoltos.add(s.sala.mundoId);
    if (s.sala.porta) codigoDaPorta.delete(s.sala.porta);
    if (brasao) {
      const reserva: ReservaBrasao = {
        brasao: chaveDoBrasao(brasao),
        chaveDono: s.sala.chaveDono,
        ate: agora() + RESERVA_BRASAO_MS,
      };
      reservas.set(reserva.brasao, { chaveDono: reserva.chaveDono, ate: reserva.ate });
      await armazem
        .gravarReserva(reserva)
        .catch((e) => log(`reserva do brasão: falhou (${nomeDoErro(e)})`));
    }
    log(`${s.sala.codigo}: o dono levou o mundo de volta para o aparelho`);
    s.presentes.clear();
    pr.canal?.fechar();
  }

  async function receber(canal: Canal, texto: string): Promise<void> {
    let p: PedidoCliente;
    try {
      p = JSON.parse(texto) as PedidoCliente;
    } catch {
      return;
    }
    if (!p || typeof p !== 'object') return;
    const quem = deCanal.get(canal);
    if (!quem) {
      // spec 041: o saguão (olhar a lista e bater na porta); com um entrar desta conexão em
      // andamento, nada (B2 da revisão: ela ficaria no saguão e numa sala ao mesmo tempo)
      if (p.t === 'olhar' || p.t === 'bater') {
        if (entrando.has(canal)) return;
        return p.t === 'olhar' ? olhar(canal, p) : bater(canal, p);
      }
      // um "entrar" por vez em cada conexão (rajadas não criam salas nem fantasmas)
      if (p.t !== 'entrar' || entrando.has(canal)) return;
      // entrar encerra o saguão e a batida desta conexão
      sairDoSaguao(canal);
      entrando.add(canal);
      try {
        await entrar(canal, p);
      } finally {
        entrando.delete(canal);
      }
      // spec 041: o dono que voltou recebe de novo o cartão pendente (o prazo segue correndo)
      const dentro = deCanal.get(canal);
      if (dentro && dentro.sala.sala.dono === dentro.id) mostrarProximo(dentro.sala);
      return;
    }
    const { sala: s, id } = quem;
    const pr = s.presentes.get(id);
    if (!pr || pr.canal !== canal) return;
    if (p.t === 'dono') return dono(s, pr, p);
    if (p.t === 'entrar') return;
    if (p.t === 'guardar') {
      // diário e mapa do jogador (opaco, com limite de tamanho)
      const g = JSON.stringify(p.dados ?? null);
      if (g.length < 64_000) guardados.set(`${s.mundo.id}/${id}`, p.dados);
      return;
    }
    const c = p as Comando;
    if (c.seq === undefined) return aplicar(s, pr, c);
    if (typeof c.seq !== 'number' || !Number.isInteger(c.seq)) return;
    // em ordem de seq: cada conexão numera do 1 (o cliente renumera ao reconectar)
    if (pr.esperado === undefined) pr.esperado = 1;
    if (c.seq < pr.esperado) return;
    pr.adiantados.set(c.seq, c);
    while (pr.adiantados.has(pr.esperado)) {
      const atual = pr.adiantados.get(pr.esperado)!;
      pr.adiantados.delete(pr.esperado);
      pr.esperado++;
      aplicar(s, pr, atual);
    }
    if (pr.adiantados.size > 200) {
      // um buraco que não vai se fechar (mensagem perdida): pula para o que chegou
      pr.esperado = Math.min(...pr.adiantados.keys());
      while (pr.adiantados.has(pr.esperado)) {
        const atual = pr.adiantados.get(pr.esperado)!;
        pr.adiantados.delete(pr.esperado);
        pr.esperado++;
        aplicar(s, pr, atual);
      }
      pr.adiantados.clear();
    }
  }

  /** A conexão caiu: o jogador fica no mundo um tempo, esperando voltar. */
  function caiu(canal: Canal): void {
    entrando.delete(canal);
    // spec 041: a batida de quem caiu espera 10 s pela volta
    caiuDoSaguao(canal);
    const quem = deCanal.get(canal);
    deCanal.delete(canal);
    if (!quem) return;
    const pr = quem.sala.presentes.get(quem.id);
    if (pr && pr.canal === canal) {
      pr.canal = null;
      pr.desligadoEm = agora();
      // spec 041: a visita que entrou pela porta tem 15 min a partir daqui para voltar
      pararConvite(quem.sala, pr);
    }
  }

  async function gravarJogador(s: SalaAtiva, pr: Presente, forcar = false): Promise<void> {
    const d = s.nucleo.dadosJogador(pr.id);
    if (!d) return;
    const g = guardados.get(`${s.mundo.id}/${pr.id}`);
    const texto = JSON.stringify([d, g]);
    if (!forcar && texto === pr.ultimoSalvo) return;
    pr.ultimoSalvo = texto;
    const perfil = s.nucleo.estado.jogadores.get(pr.id)?.perfil ?? {
      apelido: 'Jogador',
      aparencia: {},
    };
    await armazem.gravarJogador(s.mundo.id, pr.id, {
      chave: pr.chave,
      perfil,
      dados: d,
      guardado: g,
    });
  }

  async function despedir(s: SalaAtiva, pr: Presente, porQueda: boolean): Promise<void> {
    await gravarJogador(s, pr, true);
    // voltou enquanto gravávamos: fica
    if (porQueda && pr.desligadoEm === null) return;
    if (s.presentes.get(pr.id) !== pr) return;
    if (pr.canal) {
      deCanal.delete(pr.canal);
      pr.canal.fechar();
      pr.canal = null;
    }
    contexto(s);
    const apelido = s.nucleo.estado.jogadores.get(pr.id)?.perfil.apelido ?? pr.id;
    s.nucleo.desconectar(pr.id);
    s.presentes.delete(pr.id);
    log(
      `${apelido} saiu de ${s.sala.codigo}${porQueda ? ' (não voltou em 30 s)' : ''} (${s.presentes.size})`,
    );
    if (s.presentes.size === 0) s.vaziaDesde = agora();
  }

  async function gravarMundo(s: SalaAtiva): Promise<void> {
    contexto(s);
    const salvo = s.nucleo.salvar();
    // o que muda durante a gravação fica para a próxima (a lista é tirada antes de esperar)
    const sujas = [...s.regioesSujas];
    s.regioesSujas.clear();
    try {
      // spec 016: o mundo (com a tabela de donos, que só cresce) vai antes das regiões: uma
      // queda no meio deixa a tabela com gente a mais, nunca bloco com dono que não existe
      // (que viraria do dono do mundo)
      await armazem.gravarMundo(s.mundo.id, {
        formato: FORMATO_MUNDO,
        mundo: s.mundo,
        hora: salvo.hora,
        extras: salvo.extras,
      });
      await gravarRegioes(s, sujas, salvo.edicoes);
    } catch (e) {
      for (const r of sujas) s.regioesSujas.add(r);
      throw e;
    }
    // o dono levou o mundo para o aparelho enquanto gravávamos: a sala não volta a existir
    if (s.encerrada) return;
    // spec 041: os convites vão com o prazo de agora (num reinício, valem no máximo 15 min)
    manterConvites(s);
    await armazem.gravarSala(s.sala);
    s.ultimaGravacao = agora();
  }

  async function gravarRegioes(
    s: SalaAtiva,
    sujas: string[],
    edicoes: DadosMundo['edicoes'],
  ): Promise<void> {
    // regiões que mudaram: as edições dos 64 chunks de cada uma
    for (const r of sujas) {
      const [rx, rz] = r.split(',').map(Number);
      const parte: Record<string, Array<[number, number]>> = {};
      for (let cx = rx * 8; cx < rx * 8 + 8; cx++)
        for (let cz = rz * 8; cz < rz * 8 + 8; cz++) {
          const k = `${cx},${cz}`;
          if (edicoes[k]) parte[k] = edicoes[k];
        }
      await armazem.gravarRegiao(s.mundo.id, r, parte);
    }
  }

  // ritmo: quanto tempo cada passo leva (médio e o pior do último minuto)
  let passoMedioMs = 0;
  let passoMaxMs = 0;
  let passos = 0;
  /** Um passo de todas as salas (chamado a cada 50 ms). */
  function passo(): void {
    const t0 = performance.now();
    passo2();
    const ms = performance.now() - t0;
    passoMedioMs += (ms - passoMedioMs) * 0.02;
    passoMaxMs = Math.max(passoMaxMs, ms);
    passos++;
  }
  function passo2(): void {
    for (const s of ativas.values()) {
      if (s.presentes.size === 0) continue;
      // um mundo com problema não para os outros
      try {
        contexto(s);
        s.nucleo.passo(PASSO);
        const quadros = s.nucleo.quadros();
        for (const pr of s.presentes.values()) {
          const q = quadros.get(pr.id);
          if (!q) continue;
          for (const b of q.blocos ?? [])
            s.regioesSujas.add(regiaoDe(`${Math.floor(b.x / 16)},${Math.floor(b.z / 16)}`));
          if (pr.canal) enviar(pr.canal, filtrar(s, pr.id, q));
        }
      } catch (e) {
        if (agora() - s.erroEm > 60_000) {
          s.erroEm = agora();
          log(`erro na sala ${s.sala.codigo}: ${e instanceof Error ? e.stack : String(e)}`);
        }
      }
    }
  }

  /** Cada jogador recebe as criaturas e os itens perto dele. */
  function filtrar(s: SalaAtiva, id: string, q: Quadro): Quadro {
    const j = s.nucleo.estado.jogadores.get(id);
    if (!j) return q;
    const { x, z } = j.tel;
    const perto = (o: { x: number; z: number }, r: number) =>
      Math.abs(o.x - x) < r && Math.abs(o.z - z) < r;
    return {
      ...q,
      criaturas: q.criaturas?.filter((c) => perto(c, RAIO_CRIATURAS)),
      itens: q.itens?.filter((i) => perto(i, RAIO_ITENS)),
    };
  }

  /** Tarefas lentas: quedas vencidas, gravação a cada 5 s, salas vazias dormindo. */
  async function manutencao(): Promise<void> {
    for (const [codigo, s] of [...ativas]) {
      try {
        await manter(codigo, s);
      } catch (e) {
        log(`manutenção da sala ${codigo}: ${String(e)}`);
      }
    }
    // limites vencidos e mundos devolvidos antigos saem da memória
    for (const [c, d] of devolvidos) if (agora() > d.ate) devolvidos.delete(c);
    for (const m of [erros, criacoes, previas])
      for (const [ip, e] of m) if (agora() - e.desde > JANELA) m.delete(ip);
    for (const [c, s] of antigos) if (ativas.get(s.sala.codigo) !== s) antigos.delete(c);
    // (spec 041: o saguão tem o relógio próprio de 1 s, `manterSaguao`, fora daqui: esta volta
    // espera o Storage de cada sala, e os prazos da batida não podem andar no ritmo dele)
  }

  async function manter(codigo: string, s: SalaAtiva): Promise<void> {
    if (s.encerrada) return;
    for (const pr of [...s.presentes.values()])
      if (pr.desligadoEm !== null && agora() - pr.desligadoEm > TOLERANCIA_QUEDA)
        await despedir(s, pr, true);
    if (agora() - s.ultimaGravacao >= INTERVALO_GRAVAR) {
      await gravarMundo(s);
      for (const pr of [...s.presentes.values()]) await gravarJogador(s, pr);
    }
    if (s.presentes.size === 0 && s.vaziaDesde !== null && agora() - s.vaziaDesde > ESPERA_VAZIA) {
      await gravarMundo(s);
      // alguém entrou enquanto gravávamos: a sala continua acordada
      if (s.presentes.size > 0 || ativas.get(codigo) !== s) return;
      ativas.delete(codigo);
      log(`sala ${codigo} dormiu`);
    }
  }

  /** Antes de desligar (nova versão do servidor): grava tudo. */
  async function gravarTudo(): Promise<void> {
    for (const s of ativas.values()) {
      try {
        contexto(s);
        for (const pr of s.presentes.values()) await gravarJogador(s, pr, true);
        await gravarMundo(s);
      } catch (e) {
        log(`gravar ${s.sala.codigo}: ${String(e)}`);
      }
    }
  }

  /**
   * Prévia do mundo para a tela "Entrar no mundo de…" (spec 011): nome, tema, o dono e quem
   * está lá. Nada de id nem chave. Conta como tentativa de código (mesmo limite do entrar).
   */
  async function previa(codigoBruto: string, ip: string): Promise<PreviaMundo | 'limite' | null> {
    if (excedeu(erros, ip, TENTATIVAS) || excedeu(previas, ip, PREVIAS)) return 'limite';
    contar(erros, ip);
    contar(previas, ip);
    const codigo = normalizarCodigo(codigoBruto);
    if (!codigo || devolvidos.has(codigo)) return null;
    const ativa = ativas.get(codigo);
    const sala = ativa?.sala ?? (await armazem.lerSala(codigo));
    if (!sala) return null;
    contar(erros, ip, -1);
    const mundo = ativa?.mundo ?? (await lerMundoAtual(sala.mundoId))?.mundo;
    if (!mundo) return null;
    const apelidoDe = (id: string) => ativa?.nucleo.estado.jogadores.get(id)?.perfil.apelido;
    const dono =
      apelidoDe(sala.dono) ??
      sala.apelidoDono ??
      (await armazem.lerJogador(sala.mundoId, sala.dono))?.perfil.apelido ??
      '';
    const presentes = ativa
      ? [...ativa.presentes.values()]
          .filter((p) => p.canal)
          .map((p) => apelidoDe(p.id) ?? '')
          .filter(Boolean)
      : [];
    // "cheio" conta como o entrar: todos os presentes (inclusive quem caiu e pode voltar)
    const ocupados = ativa?.presentes.size ?? 0;
    return {
      codigo: sala.codigo,
      nome: mundo.nome,
      tema: mundo.tema,
      modo: mundo.modo,
      dono,
      presentes,
      fechado: sala.fechado,
      cheio: ocupados >= MAX_JOGADORES,
    };
  }

  return {
    receber,
    caiu,
    previa,
    passo,
    manutencao,
    gravarTudo,
    varrerTemasQueSairam,
    /**
     * Spec 041: a lista ao vivo, a fila e os prazos das batidas, os convites e os bloqueios. Não
     * lê nem grava o armazém (é síncrona): roda no relógio próprio de 1 s do servidor.
     */
    manterSaguao,
    get resumo() {
      let jogadores = 0;
      for (const s of ativas.values()) jogadores += s.presentes.size;
      return {
        salas: ativas.size,
        jogadores,
        passoMs: Math.round(passoMedioMs * 100) / 100,
        passoMaxMs: Math.round(passoMaxMs * 10) / 10,
        passos,
      };
    },
    /** Zera o pior passo (a cada minuto, junto com a linha de métricas). */
    zerarPior() {
      passoMaxMs = 0;
    },
    /** Para testes. */
    ativas,
    /** Para testes (spec 041): quantas conexões estão no saguão. */
    get noSaguao(): number {
      return saguao.size;
    },
    /** Para testes (spec 041): o índice dos brasões em uso, pelo id do mundo. */
    get brasoesEmUso(): ReadonlyMap<string, string> {
      return new Map(brasaoDoMundo);
    },
  };
}

/**
 * Spec 023: `extras.alma` com a alma de `de` passada para `para` (levar o mundo para a nuvem
 * e devolver ao aparelho). A de `para` que já existia dá lugar à de `de`.
 */
export function trocarDonoDaAlma(alma: unknown, de: string, para: string): unknown {
  if (!alma || typeof alma !== 'object' || Array.isArray(alma)) return alma;
  const a = { ...(alma as Record<string, unknown>) };
  if (!(de in a)) return a;
  a[para] = a[de];
  if (de !== para) delete a[de];
  return a;
}
