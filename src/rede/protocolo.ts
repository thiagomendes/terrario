/**
 * Mensagens entre o navegador e o servidor da nuvem (spec 010), por fora das do núcleo:
 * entrar num mundo pelo código, criar um mundo na nuvem, o painel do dono e as recusas.
 * Depois do "bem-vindo", o que passa são os comandos e quadros do núcleo de sempre.
 */
import type { DadosMundo, ModoJogo } from '../jogo/mundos';
import type { EstiloMundo } from '../temas/tipos';
import type { Comando, Mensagem } from '../nucleo/protocolo';
import type { DonosExportados } from '../world/edicoes';
import type { ObraSalva } from '../nucleo/saneamento';
import type { Brasao, IdBicho, IdCor, IdEnfeite } from './brasao';

/**
 * Sobe quando estas mensagens mudam de formato. 3: spec 016 (dono nos blocos e tabela de
 * donos; o navegador de antes recebe "versão nova, recarregue"). 4: spec 014 (o canteiro de
 * obras: o evento `obra`, a colher e as obras no "bem-vindo"; os carrinhos e ônibus da
 * cidade: o campo `veiculos` do quadro e o evento `veiculo`, que vêm na mesma versão porque a
 * 014 ainda não foi publicada). 5: spec 021 (os comandos `pularPerto` e `chamarAmigos`, o
 * evento `chamado` e o `pulo` do teleporte). 6: spec 023 (os comandos `almaFixar` e
 * `comprarBanca`, os eventos `alma`, `almaCompra` e `almaCompraRecusada`; o campo `premium` da
 * aparência chega na mesma versão, porque a 023 ainda não foi publicada). 7: spec 031 (o canto
 * das missões muda a geração da Era dos Dinos e do Doce Reino em volta do nascer: o navegador
 * de antes veria outro chão que o servidor; e o campo `canto` do "bem-vindo"). 8: spec 026 (a
 * Vila Neon: o planejador do bairro e os blocos 103 a 116 mudam a geração; o comando `vila`, o
 * campo `vila` do quadro e os eventos do show; os patins na aparência). 9: spec 026, o show de
 * verdade (o formato das mensagens é o mesmo, mas o sentido mudou: o show de 6 min com a abertura,
 * a entrada e três músicas, a banda que anda pela coreografia, o acorde do toque com a música no
 * número e o atalho de teste `pularShow`; o navegador de antes desenharia e tocaria o show de 40 s
 * em cima do relógio do novo, então recebe "versão nova, recarregue"). 10: spec 026, o show
 * separado das missões (o comando `vila` só aceita a caixa: o toque no palco saiu; o evento
 * `vilaAcorde` saiu e o `vilaArco` entrou; o quadro `vila` ganhou os `arcos` de cada jogador; a
 * banda ganhou a tecladista e mudou de número; o público dobrou; os arcos do rinque entram nas
 * peças sólidas do bairro; a f3 do show virou a f4 da volta no rinque). 11: spec 026, parte 2 (o
 * Parque de diversões: o lote do nordeste muda a geração do bairro, e as peças sólidas dele; o
 * comando `vila` ganhou `sentar`, `sair`, `tum` e `roda`; o quadro `vila` ganhou o `parque` (quem
 * está sentado em qual cadeira e o empurrão da roda-gigante); os eventos `parqueSentou`,
 * `parqueDesceu`, `parqueTum` e `parqueRoda`; três moradores novos e as lhamas da fazendinha).
 * 12: spec 026, o bate-bate de guiar (a pista maior muda a geração do lote do parque; o comando
 * `vila` perdeu o `tum` e ganhou o `guiar`; o quadro ganhou o `bate`, os carrinhos que o núcleo
 * simula; o evento `parqueTum` agora é a batida de verdade, com o lugar e a força; quatro
 * moradores novos guiam carrinhos).
 * 13: spec 026, as missões do parque e os toques da Rua anos 80 (o comando `vila` ganhou o
 * `balao`, a `prenda`, o `feno`, o `cocho`, a `fita` e a `vitamina`; os eventos `vilaBalao`,
 * `vilaPrenda`, `vilaVovo` e `vilaLanche`; o quadro da vila ganhou o `bal` e o `balao`; as
 * missões f5 a f8; a vovó; os itens `vitamina`, `fita_video` e `pelucia`).
 * 14: spec 026, parte 3 (a Casa anos 80 por dentro e a pista de skate: o lote da casa e o do
 * sudeste mudam a geração do bairro e as peças sólidas dele; o comando `vila` ganhou a `tv`, o
 * `videocassete`, o `disco`, o `bau` e a `rampa`; o quadro da vila ganhou a `casa` (o canal, o
 * filme e o disco da sala) e a `rampa` (quem está no trilho); o `skate` na aparência; a vovó no
 * sofá; a menina do skate e o menino da BMX; os itens `ioio`, `piao` e `cubo_cores`).
 * 15: spec 026, parte 3, etapa B (as missões f9 a f12 da casa e da rampa: o comando `vila` ganhou
 * o `brinquedo` e o `bau` guarda com a f10 aberta; o quadro da vila ganhou o `qto`; os eventos
 * `vilaGuardou` e `vilaBolo`; a mesinha do bolo nas peças sólidas da casa; os itens `feno` (no
 * lugar do trigo da f2 e da f7) e `fatia_bolo`).
 * 16: spec 032, comprar e comer (o comando `vila` ganhou o `comprar` e perdeu a `vitamina`; o
 * evento `vilaCompra`; o jogador visto ganhou o `come`; comer vale no criativo e de barriga cheia,
 * uma refeição por vez; a Dona Cida, pipoqueira da pracinha; o item `algodao_doce`; as trocas de
 * comida "de graça" da Vila saíram).
 * 17: spec 034, menos é mais (saem Bruma e Luz, Planeta Vivo, Mata Encantada e Era dos Dinos:
 * criar um mundo com tema fora dos cinco é recusado por versão, e o servidor apaga os mundos
 * desses quatro; a Era dos Dinos sai da alma e do canto, e as formas, as fantasias e as peças só
 * deles saem do estilo e da aparência; o `depurar` ganhou o `relogioCansa`, atalho de teste da
 * paridade, aceito só com os atalhos de depuração ligados).
 * 18: spec 027, parte 1 (a Noite das Fantasias: o tema novo em `IDS_TEMAS`, que um servidor
 * antigo recusaria ao criar o mundo, e a planta `'baile'` no estilo; a parte 1 inteira sai nesta
 * versão: os blocos 117 a 127, a alma do mundo com as missões n1 a n5, o comando `baile`, o
 * abraço, a varinha, as comidas e as fantasias na aparência).
 *
 * Spec 036 (a lojinha maior) fica na 18 de propósito (revisão do engenheiro de núcleo e rede, 24
 * nov 2026). Ela só acrescenta à aparência os premium novos (as categorias `andar`, `chapeu` e
 * `mao`, os itens novos de `roupa`, `costas` e `bicho`) e o `montado`; nenhum comando, evento ou
 * campo de quadro novo. Quem é de antes descarta o que não conhece e segue: um navegador 18 de
 * antes vê o amigo sem o item novo e a pé; um servidor 18 de antes (se o site sair primeiro por
 * engano) passa a aparência a limpo sem eles, e nada quebra. Subir para 19 abriria, entre as duas
 * publicações, uma janela em que o site 18 seria recusado pelo servidor 19, e a 19 já é da 027
 * parte 2. O servidor publica antes do site mesmo assim (senão os amigos não veem os itens).
 * `tests/rede/versao-036.test.ts` guarda uma cópia congelada das regras da 18 de antes e prova
 * que ela lê a aparência da 036 sem quebrar. Se a 036 ganhar comando, evento ou campo de quadro,
 * esta versão sobe.
 *
 * Spec 038 (a motoquinha dourada) também fica na 18: só um item novo no catálogo, na categoria
 * `andar`. `tests/rede/versao-038.test.ts` faz o mesmo com as regras da `main` a217838
 * (`congelado037.ts`): o servidor e o site de antes tiram só a moto, e o perfil a guarda em
 * "depois" até o site de agora voltar.
 *
 * 19: spec 039, os móveis da parte 1 (os blocos 128 a 136; o `colocar` do móvel com as outras
 * células nos `extras`, até 5, conferidas pela tabela de `jogo/moveis.ts`, e a parte no
 * metadado; o `quebrar` ganhou o `tapete`; o quadro ganhou a camada dos tapetes, `tapetes` e
 * `tapetesMudados`; o `editar` do criativo leva o móvel inteiro; a cama de duas células na
 * geração e a conversão das camas de antes; sentar e deitar, com o `sentado` do jogador visto e
 * os eventos `sentou` e `levantou`, e a noite que só passa com todos deitados: a 039 sai inteira
 * nesta versão). Não há volta: um servidor 18 leria cada parte do móvel como um bloco inteiro, e
 * um navegador 18 não veria os tapetes nem teria os blocos novos. O servidor publica antes do
 * site.
 *
 * 20: spec 039b, os móveis da parte 2 (os blocos 137 a 141: o fogão, a geladeira, a mesa, a TV e
 * o som). As uniões que crescem: o `ConteinerVisto` ganhou `'geladeira'` (com `slots`) e `'fogao'`
 * (com `fogao`); o `LocalSlot` da transação ganhou `'gel'` e `'fog'`; o `MotivoProtecao` da recusa
 * ganhou `'geladeira'` e `'fogao'`. A T01b acrescenta nesta mesma versão o `slot` do `usar` (a
 * mesa) e o `moveisLigados` do quadro: a 039b sai inteira na 20. Não há volta para a 19 depois da
 * publicação: um navegador 19 não conhece os ids novos nem o contêiner novo, e um servidor 19
 * recusaria a transação da geladeira. O servidor publica antes do site. A 027 (partes 2 e 3)
 * fica com a 21 e a 22.
 *
 * 21: spec 027, parte 2 (a Noite das Fantasias por dentro). O plano da festa ganhou o lado de
 * dentro (as salas de ar, o `Bloco.SOFA` da Vovó, o vão e a janela da torre, as portas da Vovó,
 * da Loja e do Castelinho sem colisão); o comando `baile` ganhou o `cabide` (a arara 0 a 5), a
 * `torre` (o pé da escada) e o `orgao` (a nota 0 a 7); os eventos ganharam o `baileCabide` e o
 * `baileOrgao`; na T29 (as missões n6 a n8), o `baile` ganhou a `hortela`, a `maca`, o
 * `caldeirao`, o `espelho` e o `instrumento` (0 a 2), os eventos o `baileFruta`, o
 * `baileCaldeirao`, o `baileInstrumento` e o `baileFesta`, e a vista o `fs` (a festa do palco) e o
 * `dp` (o passo da n7); a vista da festa ganhou o `tr`
 * (quem está no passeio da torre); a n5 entrega na sala; e os mundos da parte 1 passam pela
 * conversão de uma vez (`extras.baile.v`, a devolução em `extras.baile.dv`). Não há volta: um
 * servidor 20 geraria as casas fechadas e recusaria os comandos novos, e um navegador 20
 * preveria as paredes da parte 1. O servidor publica antes do site. A parte 3 fica com a 23 (a
 * 22 ficou com a 041).
 * Vai junto, na mesma versão, o conserto do balão de presente da Dona Flor (Vila Neon, f6): o
 * comando `vila` ganhou o `soltarBalao`, os eventos ganharam o `vilaBalaoSolto` e o
 * `vilaBalaoNovo` (o toque na Dona Flor dá outro a quem já fez a f6).
 *
 * 22: spec 041 (Brincar junto). O saguão: os pedidos `olhar` (com o filtro, a página e as portas
 * visitadas) e `bater`, as respostas `lista` (a página de 6, o total de páginas, os "já brinquei
 * aqui", as abas e os esmaecidos), `porta`, `batida` e `batidaSaiu`; a resposta do dono
 * `{ t: 'dono', acao: 'porta', id, abrir }`; o `entrar { porta }` só para os convidados; a recusa
 * `semDono`; o `EstadoSala` sem código para quem não é o dono (`EstadoSalaVisita`) e com o
 * `brasao` da bandeirinha; o `criar` com o `brasao` pedido de volta e o `devolvido` com o brasão
 * do mundo. Não há volta: um servidor 21 não conhece o saguão nem a porta, e um navegador 21
 * contaria com o código no estado da sala. O servidor publica antes do site. A 027, parte 3,
 * passa para a 23.
 *
 * 23: spec 027, parte 3 (Os passeios), numa publicação só (dono, 7 dez, D2). T32: a `vassoura`
 * na aparência (a vassoura-patinete do porta-vassouras; o núcleo a tira fora da Noite das
 * Fantasias, e a varinha não age com ela). Um servidor 22 tiraria a vassoura da aparência (os
 * amigos veriam a criança a pé), e um navegador 22 não desenha ninguém nela: por isso a parte 3
 * sobe a versão inteira. As próximas tarefas da parte 3 (o sentar nos brinquedos, o trem, a n9 e a
 * n10) somam aqui, sem subir de novo. O servidor publica antes do site.
 * T33: o comando `baile` ganhou o `sentar` (o passeio 0 a 2; o 0 é o trem) e o `sair`, os
 * eventos o `baileSentou` e o `baileDesceu`, e a vista da festa o `pa` (a partida do trem e quem
 * está em qual lugar).
 * T34: sem mensagem nova. O laço do trem no plano (a cerca que segura, as paredes do túnel e os
 * postes do arco são sólidos para o núcleo e para a tela; o volume do laço é `PASSAGEM`); os
 * mundos passam pela conversão 3 (`extras.baile.v`: o laço; o mundo com 2 passa só por ela); e
 * quem pisa no laço fora do trem volta à estação pelo `teleporte` de sempre.
 * T36: as missões n9 e n10. O comando `baile` ganhou o `tchau` (sem campos; o núcleo confere pelo
 * relógio se o lugar dela no trem está na janela do túnel, e o "acenar" da roda vale o mesmo), os
 * eventos o `baileArco` (o arco `i` acendeu ou piscou; `conta` quando contou) e o `baileTchau` (o
 * fantasminha acenou de volta; `conta` quando contou o embarque), e a vista da festa o `ar` (os
 * arcos acesos), o `am` (os que contaram para ela nesta rodada) e o `tv` (a volta do trem em que o
 * tchau dela contou), todos opcionais. Os três arcos estão no plano (`passeios.arcos`, fora do
 * hash), sólidos para o núcleo e para a tela, com o volume `PASSAGEM` e na conversão 3.
 */
export const VERSAO_REDE = 23;
/** Jogadores por mundo. */
export const MAX_JOGADORES = 8;

/** Quem joga: identidade anônima do aparelho (a chave nunca sai do navegador, só o pedido). */
export interface Identidade {
  id: string;
  chave: string;
  apelido: string;
  aparencia: Record<string, unknown>;
}

/** O que define um mundo na nuvem. */
export interface MundoNuvem {
  id: string;
  nome: string;
  semente: number;
  tema: string;
  modo: ModoJogo;
  versaoMundo: number;
  estilo: EstiloMundo;
}

export type PedidoCliente =
  | {
      t: 'entrar';
      versao: number;
      jogador: Identidade;
      /** Entrar num mundo que já existe. */
      codigo?: string;
      /**
       * Spec 041: ou pela porta, depois do verde do dono (só quem está nos convidados dele, com
       * a mesma chave); a reconexão e a recarga de quem entrou assim também usam a porta.
       */
      porta?: string;
      /** Ou criar um (com os dados de um mundo local, para levar para a nuvem). */
      criar?: Omit<MundoNuvem, 'id'> & {
        dados?: DadosMundo;
        /** Spec 041: o brasão que o mundo tinha (guardado no aparelho): volta com ele, se livre. */
        brasao?: Brasao;
      };
    }
  | { t: 'dono'; acao: 'expulsar'; id: string }
  | { t: 'dono'; acao: 'trocarCodigo' }
  | { t: 'dono'; acao: 'fechar'; fechado: boolean }
  | { t: 'dono'; acao: 'construir'; pode: boolean }
  /** Parar de jogar com amigos (spec 011): o mundo volta inteiro para o aparelho do dono. */
  | { t: 'dono'; acao: 'devolver' }
  /**
   * Spec 041: a resposta do dono ao cartão da batida (o id é o da batida): verde abre a porta,
   * o ✗ diz "agora não".
   */
  | { t: 'dono'; acao: 'porta'; id: string; abrir: boolean }
  /** Diário e mapa do jogador (guardados com os dados dele neste mundo). */
  | { t: 'guardar'; dados: unknown }
  /**
   * Spec 041: o saguão do "Brincar junto", antes de entrar numa sala: olhar a lista dos mundos
   * abertos (ela chega e volta a chegar quando muda) e bater na porta de um deles.
   */
  | {
      t: 'olhar';
      versao: number;
      jogador: Identidade;
      /** Spec 041 (2b): só um tema, um bicho e uma cor (o enfeite não entra no filtro). */
      filtro?: FiltroLista;
      /** A página aberta (de 0); o "ao vivo" vale só para ela. */
      pagina?: number;
      /** As portas onde a criança já entrou (as VISITADOS_MAX mais recentes do aparelho). */
      visitados?: string[];
    }
  | { t: 'bater'; porta: string }
  /** Spec 041: a visita desistiu de esperar (tocou em voltar): a batida sai na hora. */
  | { t: 'desistir' }
  | Comando;

/** Spec 041 (2b): o filtro da lista (cada parte é opcional). */
export interface FiltroLista {
  tema?: string;
  bicho?: IdBicho;
  cor?: IdCor;
}
/** Spec 041 (2b): cartões por página, mundos na conta da lista e portas visitadas no `olhar`. */
export const POR_PAGINA = 6;
export const MAX_NA_LISTA = 200;
export const VISITADOS_MAX = 20;

/**
 * Spec 041: um mundo aberto na lista do "Brincar junto". Exatamente estas chaves: nada de nome,
 * apelido, boneco, código nem id do mundo (quem olha não sabe quem está lá dentro).
 */
export interface MundoAberto {
  porta: string;
  bicho: IdBicho;
  cor: IdCor;
  enfeite: IdEnfeite;
  tema: string;
  /** Quantos estão no mundo agora. */
  gente: number;
}
export const CHAVES_MUNDO_ABERTO = ['porta', 'bicho', 'cor', 'enfeite', 'tema', 'gente'] as const;

export type MotivoRecusa =
  | 'codigo'
  | 'cheio'
  | 'fechado'
  | 'expulso'
  | 'versao'
  | 'limite'
  | 'identidade'
  /**
   * Spec 041: a convidada voltou pela porta com o dono fora do mundo: "agora não", sem
   * bloqueio (o mundo só existe para os outros com o dono lá; o convite continua valendo).
   */
  | 'semDono'
  | 'erro';

/** Estado da sala que o dono controla (todos recebem; o código, só o dono). */
export interface EstadoSala {
  codigo: string;
  fechado: boolean;
  constroem: boolean;
  dono: string;
  /**
   * Spec 041: o brasão que o mundo mostra agora (o da bandeirinha): o dele, ou o emprestado
   * enquanto outro da lista mostra o mesmo. Muda ao vivo (chega um `sala` novo).
   */
  brasao?: Brasao;
}

/**
 * Spec 041: o estado da sala para quem não é o dono, sem o código (entrar num mundo de outra
 * pessoa é só pelo "Brincar junto"; o código é do dono, para levar o mundo e voltar a ele).
 */
export interface EstadoSalaVisita extends Omit<EstadoSala, 'codigo'> {
  codigo?: undefined;
}

/** O estado da sala que chega a cada um: o do dono (com código) ou o da visita (sem). */
export type EstadoSalaRecebido = EstadoSala | EstadoSalaVisita;

export type RespostaServidor =
  | {
      t: 'bemvindo';
      mundo: MundoNuvem;
      sala: EstadoSalaRecebido;
      voce: string;
      /** Muda quando a sala é aberta de novo (servidor recomeçou): o navegador recarrega. */
      instancia?: string;
      /** Diário e mapa deste jogador neste mundo. */
      guardado?: unknown;
      /** Edições de blocos do mundo e regiões sem povoado (o navegador monta o terreno igual). */
      edicoes: Record<string, Array<[number, number]>>;
      /** Spec 016: quem colocou os blocos ([id, apelido] na ordem dos índices das edições). */
      donos: DonosExportados;
      semPovoado: string[];
      /** Spec 031: o lugar do canto das missões (0 o melhor, -1 nenhum; o navegador gera igual). */
      canto?: number;
      /** Spec 014: as obras do canteiro da cidade (só quando alguma começou). */
      obras?: Record<string, ObraSalva>;
      /** Onde este jogador estava (ou o nascimento). */
      pos: { x: number; y: number; z: number; yaw: number; pitch: number };
    }
  | { t: 'recusado'; motivo: MotivoRecusa }
  | { t: 'sala'; sala: EstadoSalaRecebido }
  | { t: 'expulso' }
  /** O mundo voltou para o aparelho do dono: os dados para gravar lá (só o dono recebe). */
  | {
      t: 'devolvido';
      dados: DadosMundo;
      /** Spec 041: o brasão do mundo, que o aparelho guarda e pede de volta no próximo `criar`. */
      brasao?: Brasao;
    }
  /** O dono parou de jogar com amigos: a sala acabou (os outros recebem). */
  | { t: 'encerrada' }
  /** O mesmo jogador abriu o mundo em outra aba ou aparelho: esta conexão para (sem reconectar). */
  | { t: 'substituido' }
  /** Spec 041: a lista dos mundos abertos (no saguão; chega de novo quando muda, até 1 por s). */
  | {
      t: 'lista';
      /** Os itens da página aberta (até POR_PAGINA; os lotados no fim da página). */
      mundos: MundoAberto[];
      /** A página mandada (de 0) e quantas há (com o filtro de agora). */
      pagina: number;
      paginas: number;
      /** Spec 041 (2b): os "já brinquei aqui" abertos agora (das portas visitadas). */
      jaBrinquei: MundoAberto[];
      /** Os temas com algum mundo aberto (as abas que aparecem), sem o filtro de tema. */
      temas: string[];
      /**
       * Spec 041 (T03c): as portas desta resposta que aparecem esmaecidas para quem olha (o ✗
       * de menos de 3 min ou a expulsão daquele mundo); tocar nelas não faz nada. Fora dos
       * itens, que continuam com as chaves de `MundoAberto`.
       */
      esmaecidos?: string[];
    }
  /**
   * Spec 041: a resposta da porta a quem bateu (nada de quem está lá dentro). `porta` ecoa a
   * porta em que ela bateu (vazia, se a pedida não tinha o formato): o navegador descarta a
   * resposta de outra porta (a corrida entre o `desistir` e uma batida nova).
   */
  | { t: 'porta'; estado: EstadoPorta; porta: string }
  /**
   * Spec 041: alguém bateu na porta (só o dono recebe): o apelido e o boneco de quem bateu,
   * sem o nome livre do personagem. O `id` é só da batida, nunca o id do jogador.
   */
  | { t: 'batida'; id: string; apelido: string; aparencia: Record<string, unknown> }
  /** Spec 041: a batida saiu (quem bateu foi embora ou ela acabou): o cartão some. */
  | { t: 'batidaSaiu'; id: string }
  | Mensagem;

export type EstadoPorta = 'esperando' | 'aceito' | 'agoraNao';
