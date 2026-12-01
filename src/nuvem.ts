/**
 * Mundos com amigos (spec 010), do lado da página: entrar pelo código (com tela de
 * carregamento de verdade), levar um mundo do aparelho para a nuvem, o painel do
 * convite e do dono, os avisos de conexão e o diário e o mapa que vão junto.
 */
import { conexaoNuvem, type BemVindo, type ConexaoNuvem } from './cliente/conexaoNuvem';
import {
  definirApelido,
  identidade,
  limparApelido,
  nomeSugerido,
  urlServidor,
} from './cliente/identidade';
import { rotuloDoModelo, semDesbloqueios } from './personagem/aparencia';
import { carregarAparencia } from './personagem/persistencia';
import { estiloMundo } from './world/chunk';
import type { EstiloMundo } from './temas/tipos';
import { normalizarCodigo } from './jogo/codigos';
import type { DadosMundo, MetaMundo, RepositorioMundos } from './jogo/mundos';
import { notificar } from './ui/interface';
import { navegar, recarregar } from './pagina';
import { enderecoDireto, podeRecarregar } from './cliente/recarregarUmaVez';
import {
  CSS_AMIGOS,
  TEXTO_RECUSA,
  TEXTO_RECUSA_PORTA,
  criarAvisoConexao,
  criarBotaoAmigos,
  criarBotaoPorta,
  criarPainelAmigos,
} from './ui/amigos';
import { CSS_BRINQUEDO } from './ui/brinquedo';
import { TEMA_PADRAO, obterTema, temaExiste } from './temas';
import type { MotivoRecusa } from './rede/protocolo';
import type { Brasao } from './rede/brasao';
import { conexaoSaguao } from './cliente/saguao';
import { guardarVisitado, lerVisitados } from './cliente/visitados';
import { criarTelaBrincarJunto, type TelaBrincarJunto } from './ui/brincar/tela';
import { criarCartaoDono } from './ui/brincar/cartaoDono';
import { EVENTO_BRINCAR_JUNTO } from './ui/brincar/eventos';
import { colocarBandeirinha } from './render/bandeirinha';
import type { criarCena } from './render/cena';

type Cena = ReturnType<typeof criarCena>;

let estiloPronto = false;
function estilo(): void {
  if (estiloPronto) return;
  estiloPronto = true;
  const e = document.createElement('style');
  // a base de brinquedo (letras, cores, botões-peça) vem junto: estas telas podem aparecer
  // antes do resto da interface (entrar pelo link)
  e.textContent =
    CSS_BRINQUEDO +
    CSS_AMIGOS +
    `
.carregando-nuvem {
  position: fixed; inset: 0; z-index: 80; display: grid; place-items: center; padding: 24px;
  background: linear-gradient(180deg, #a9d4ff, #dcefff 60%, #fff4dc); color: #3b2a1e;
  font: 700 1.05rem var(--jogo, system-ui, sans-serif); text-align: center;
}
/* cartão creme de brinquedo; as cores vão escritas porque esta tela pode vir antes do resto */
.carregando-nuvem .cartao {
  display: grid; gap: 14px; justify-items: center; width: min(420px, 100%); box-sizing: border-box; padding: 26px 22px 28px;
  border-radius: 24px; background: #fffaf0; box-shadow: 0 8px 0 #f0d9b0, 0 22px 40px rgba(40, 25, 10, 0.25);
}
.carregando-nuvem h2 { margin: 0; font: 700 1.6rem/1.1 var(--display, system-ui, sans-serif); color: #b5531a; }
.carregando-nuvem p { margin: 0; color: #3b2a1e; }
.carregando-nuvem .barra { width: min(260px, 100%); height: 14px; border-radius: 999px; background: #f3e6cc; box-shadow: inset 0 3px 0 rgba(120, 80, 30, 0.14); overflow: hidden; }
.carregando-nuvem .barra i { display: block; height: 100%; width: 0; border-radius: 999px; background: linear-gradient(90deg, #ffd45a, #ff9b2f); transition: width 0.4s ease; }
.carregando-nuvem .btn { min-height: 50px; padding: 0 20px; }
`;
  document.head.appendChild(e);
}

/** Tela de entrada no mundo: nome, progresso de verdade e o erro explicado, se houver. */
function telaCarregando(texto: string) {
  estilo();
  const el = document.createElement('div');
  el.className = 'carregando-nuvem';
  el.setAttribute('role', 'status');
  el.setAttribute('data-carregando-nuvem', '');
  const c = document.createElement('div');
  c.className = 'cartao';
  const h = document.createElement('h2');
  h.textContent = texto;
  const p = document.createElement('p');
  p.textContent = 'Conectando…';
  const barra = document.createElement('div');
  barra.className = 'barra';
  const i = document.createElement('i');
  barra.appendChild(i);
  c.append(h, p, barra);
  el.appendChild(c);
  document.body.appendChild(el);
  return {
    passo(t: string, fracao: number) {
      p.textContent = t;
      i.style.width = `${Math.round(fracao * 100)}%`;
    },
    /**
     * `jogarAqui`: um botão a mais que recarrega e entra de novo neste aparelho. `voltar`: para
     * onde o botão de voltar leva (spec 041: a visita volta à lista do "Brincar junto").
     */
    erro(t: string, jogarAqui = false, voltar: () => void = voltarAoLocal) {
      p.textContent = t;
      barra.remove();
      if (jogarAqui) {
        const a = document.createElement('button');
        a.type = 'button';
        a.className = 'btn primario';
        a.textContent = 'Jogar aqui';
        a.setAttribute('data-jogar-aqui', '');
        a.addEventListener('click', () => recarregar());
        c.appendChild(a);
      }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn primario';
      b.textContent = 'Voltar ao meu mundo';
      b.setAttribute('data-voltar-meu-mundo', '');
      b.addEventListener('click', () => voltar());
      c.appendChild(b);
      b.focus();
    },
    fechar: () => el.remove(),
  };
}

/** Os parâmetros da sala na página (saem juntos ao voltar ao mundo do aparelho). */
const PARAMETROS_DA_SALA = ['sala', 'novo', 'direto', 'porta', 'quieto', 'brincar'];

function voltarAoLocal(): void {
  const u = new URL(location.href);
  for (const p of PARAMETROS_DA_SALA) u.searchParams.delete(p);
  navegar(u.toString());
}

/**
 * Spec 041: volta ao título com a lista do "Brincar junto" aberta (o "agora não" na volta pela
 * porta, um link antigo com `?sala=`).
 */
function voltarParaALista(): void {
  const u = new URL(location.href);
  for (const p of PARAMETROS_DA_SALA) u.searchParams.delete(p);
  u.searchParams.set('brincar', '1');
  navegar(u.toString());
}

/**
 * Vai para o mundo da nuvem do próprio dono (spec 041: entrar no mundo de outra pessoa é só
 * pelo "Brincar junto"). `novo`: quem acabou de criar (o convite abre no mundo, menos com
 * `quieto`, o botão de porta, que leva o mundo num toque).
 */
function irParaSala(codigo: string, novo = false, direto = false, quieto = false): void {
  const u = new URL(location.href);
  u.search = '';
  u.searchParams.set('sala', codigo);
  if (novo) u.searchParams.set('novo', '1');
  if (novo && quieto) u.searchParams.set('quieto', '1');
  if (novo || direto) u.searchParams.set('direto', '1');
  navegar(u.toString());
}

/** Spec 041: o tema do mundo da porta, guardado na sessão para o apelido sugerido (M4). */
const CHAVE_TEMA_DA_PORTA = 'terrario:porta-tema';

/** Spec 041: o dono abriu a porta: entra no mundo dele por ela. */
function irPelaPorta(porta: string, tema?: string): void {
  try {
    if (tema) window.sessionStorage.setItem(CHAVE_TEMA_DA_PORTA, tema);
  } catch {
    // sem a sessão: o apelido sugerido sai sem o tema
  }
  const u = new URL(location.href);
  u.search = '';
  u.searchParams.set('porta', porta);
  u.searchParams.set('direto', '1');
  navegar(u.toString());
}

function jogador(apelido: string) {
  const id = identidade();
  let aparencia: Record<string, unknown> = {};
  try {
    // spec 014: o que a criança ganhou (os desbloqueios) fica no aparelho, não vai à sala
    aparencia = semDesbloqueios(carregarAparencia(window.localStorage)) as unknown as Record<
      string,
      unknown
    >;
  } catch {
    // sem armazenamento: aparência padrão
  }
  return { id: id.id, chave: id.chave, apelido: apelidoOuSugerido(apelido), aparencia };
}

/**
 * Spec 041: quem olha a lista (o saguão): o apelido de sempre ou o sugerido, sem gravar nada
 * (M4: só a entrada pela porta grava, com o tema do mundo), e o boneco sem o nome livre do
 * personagem (B3).
 */
function jogadorDoSaguao() {
  const j = jogador(apelidoOuSugerido(undefined));
  const { nome: _nome, ...aparencia } = j.aparencia as Record<string, unknown> & { nome?: unknown };
  void _nome;
  return { ...j, aparencia };
}

function textoDoErro(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  return TEXTO_RECUSA[m as MotivoRecusa] ?? TEXTO_RECUSA.servidor;
}

type TelaProgresso = { passo(t: string, f: number): void; erro(t: string): void; fechar(): void };

/**
 * Conecta e espera o "bem-vindo" (até 15 s). Rejeita com o motivo do servidor. Pelo código (o
 * dono, no mundo dele) ou pela porta (spec 041: a visita que o dono deixou entrar).
 */
async function conectar(
  entrada: { codigo: string } | { porta: string },
  apelido: string,
  tela: TelaProgresso,
  repo?: RepositorioMundos,
): Promise<{ conexao: ConexaoNuvem; bv: BemVindo }> {
  if (!navigator.onLine) throw new Error('sem-internet');
  tela.passo('Conectando ao servidor…', 0.2);
  const conexao = conexaoNuvem({ url: urlServidor(), jogador: jogador(apelido), ...entrada });
  const codigo = 'codigo' in entrada ? entrada.codigo : '';
  // o dono que caiu enquanto trazia o mundo para o aparelho recebe o mundo ao voltar
  if (repo && codigo)
    conexao.aoDevolvido((dados, brasao) => {
      tela.passo('Trazendo o mundo para o aparelho…', 0.9);
      void abrirDevolvido(repo, codigo, dados, brasao).catch(() =>
        tela.erro('Não deu para guardar o mundo no aparelho. Tente de novo.'),
      );
    });
  const prazo = new Promise<never>((_, rej) =>
    setTimeout(() => rej(new Error('servidor')), 15_000),
  );
  try {
    tela.passo('Acordando o mundo…', 0.5);
    const bv = await Promise.race([conexao.pronta, prazo]);
    tela.passo('Montando o terreno…', 0.85);
    return { conexao, bv };
  } catch (e) {
    conexao.encerrar();
    throw e;
  }
}

/** Texto para a criança, a partir do motivo (recusa do servidor, sem internet...). */
function textoDoMotivo(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  return (TEXTO_RECUSA as Record<string, string>)[m] ?? TEXTO_RECUSA.servidor;
}

/** Spec 041: o apelido de sempre, sem perguntar (o do aparelho ou o sugerido, já guardado). */
function apelidoSemPerguntar(tema?: string): string {
  const apelido = apelidoOuSugerido(undefined, tema);
  if (!identidade().apelido) definirApelido(apelido);
  return apelido;
}

/**
 * Spec 041: entra pela porta, depois do verde do dono (ou de volta, numa queda ou recarga). O
 * apelido entra sem perguntar, e nada fala de código. Sem dar, a criança volta à lista.
 */
export async function entrarPelaPorta(
  porta: string,
): Promise<{ conexao: ConexaoNuvem; bv: BemVindo; fecharTela: () => void } | null> {
  // (M4: o apelido é guardado só aqui, na entrada, com o tema do mundo da porta)
  let tema: string | undefined;
  try {
    tema = window.sessionStorage.getItem(CHAVE_TEMA_DA_PORTA) ?? undefined;
  } catch {
    tema = undefined;
  }
  const apelido = apelidoSemPerguntar(tema && temaExiste(tema) ? tema : undefined);
  const tela = telaCarregando('Entrando no mundo do amigo');
  try {
    const { conexao, bv } = await conectar({ porta }, apelido, tela);
    // a fileira "já brinquei aqui" lembra esta porta (só neste aparelho)
    try {
      guardarVisitado(window.localStorage, porta);
    } catch {
      // sem armazenamento: só não lembra
    }
    return { conexao, bv, fecharTela: tela.fechar };
  } catch (e) {
    const m = e instanceof Error ? e.message : String(e);
    tela.erro(
      (TEXTO_RECUSA_PORTA as Record<string, string>)[m] ?? TEXTO_RECUSA_PORTA.servidor,
      false,
      voltarParaALista,
    );
    return null;
  }
}

/**
 * Entra no mundo da sala do próprio dono (o código é dele): devolve a conexão e o mundo, ou
 * mostra o erro e para. Spec 041: o apelido entra sem perguntar.
 */
export async function entrarNaSala(
  codigo: string,
  repo?: RepositorioMundos,
): Promise<{ conexao: ConexaoNuvem; bv: BemVindo; fecharTela: () => void } | null> {
  const apelido = apelidoSemPerguntar();
  const tela = telaCarregando('Abrindo o mundo');
  try {
    const { conexao, bv } = await conectar({ codigo }, apelido, tela, repo);
    return { conexao, bv, fecharTela: tela.fechar };
  } catch (e) {
    // mundo deste aparelho preso a um código que deixou de valer: abre o do aparelho
    if (
      repo &&
      e instanceof Error &&
      e.message === 'codigo' &&
      (await soltarCodigoMorto(repo, codigo))
    )
      return null;
    // M3: um endereço antigo com o código (de outra pessoa, ou um mundo que não está neste
    // aparelho): o código não é dela; volta para a lista do "Brincar junto", sem mensagem falsa
    if (e instanceof Error && e.message === 'codigo') {
      tela.fechar();
      voltarParaALista();
      return null;
    }
    tela.erro(textoDoMotivo(e));
    return null;
  }
}

/** Dados iniciais da cena a partir do "bem-vindo" (terreno igual ao do servidor). */
export function dadosDaSala(bv: BemVindo): { mundo: MetaMundo; dados: DadosMundo } {
  const g = (bv.guardado ?? {}) as Record<string, unknown>;
  const agora = Date.now();
  return {
    mundo: {
      id: `nuvem:${bv.mundo.id}`,
      nome: bv.mundo.nome,
      semente: bv.mundo.semente,
      modo: bv.mundo.modo,
      tema: bv.mundo.tema,
      versao: bv.mundo.versaoMundo,
      criadoEm: agora,
      jogadoEm: agora,
      // spec 041 (B10): quem entrou pela porta não recebe o código, mas está na nuvem do mesmo
      // jeito (a porta marca o mundo dela como da nuvem)
      nuvem: bv.sala.codigo ?? `porta:${new URLSearchParams(location.search).get('porta') ?? ''}`,
    },
    dados: {
      versao: 1,
      edicoes: bv.edicoes,
      jogador: bv.pos,
      hora: -1,
      extras: {
        povoados: { semPovoado: bv.semPovoado },
        // spec 031: o lugar do canto das missões (a cena gera o mesmo que o servidor)
        ...(bv.canto !== undefined ? { canto: { escolha: bv.canto } } : {}),
        // spec 014: as obras do canteiro (a cena gera a cidade com as feitas)
        ...(bv.obras ? { obras: bv.obras } : {}),
        // spec 016: quem colocou os blocos (a cena monta a cópia com os mesmos donos)
        ...(bv.donos.length ? { donos: bv.donos } : {}),
        ...(g.diario ? { diario: g.diario } : {}),
        ...(g.marcadores ? { marcadores: g.marcadores } : {}),
      },
    },
  };
}

export interface OpcoesAmigos {
  repo: RepositorioMundos;
  /** Fechou o convite com "Começar a jogar": entra no jogo (mouse preso, som). */
  comecar?(): void;
  /** Mundo do aparelho aberto agora (para levar para a nuvem). */
  mundo?: MetaMundo;
  /** Mundo da nuvem aberto agora. */
  nuvem?: { conexao: ConexaoNuvem; bv: BemVindo; novo: boolean };
}

/**
 * Spec 041: a lista do "Brincar junto" na tela de título (o toque no botão, ou um link antigo
 * com `?sala=`). A conexão do saguão abre com a lista e fecha com ela.
 */
let telaBrincar: TelaBrincarJunto | null = null;

declare global {
  interface Window {
    /** Spec 041: o brasão do mundo da nuvem aberto e o lugar do mastro (testes e fotos). */
    __brincarJunto?: { brasao(): Brasao | null; mastro(): [number, number, number] | null };
    /** Spec 041 (só nos testes de tela): põe a bandeirinha num mundo do aparelho. */
    __bandeirinhaDeTeste?: (b: Brasao) => void;
  }
}
export function ligarBrincarJunto(): { abrir(): void; preparar(): void } {
  /** Monta a tela antes do toque (a lista abre só com a conexão; spec 041: 1,5 s na rede lenta). */
  const preparar = () => {
    telaBrincar ??= criarTelaBrincarJunto({
      conectar: () => {
        let armazem: Storage | null = null;
        try {
          armazem = window.localStorage;
        } catch {
          armazem = null;
        }
        return conexaoSaguao({
          url: urlServidor(),
          // (M4: olhar não grava o apelido; B3: o nome livre do personagem não vai)
          jogador: jogadorDoSaguao(),
          visitados: lerVisitados(armazem),
        });
      },
      aparencia: () => {
        try {
          return semDesbloqueios(carregarAparencia(window.localStorage));
        } catch {
          return semDesbloqueios(carregarAparencia(null));
        }
      },
      aoAceito: (porta, tema) => irPelaPorta(porta, tema),
    });
    return telaBrincar;
  };
  const abrir = () => preparar().abrir();
  window.addEventListener(EVENTO_BRINCAR_JUNTO, abrir);
  return { abrir, preparar: () => void preparar() };
}

/** Painel "Jogar com amigos", avisos e o diário que vai junto. */
let prazoDevolver: ReturnType<typeof setTimeout> | undefined;

export function ligarAmigos(raiz: HTMLElement, cena: Cena, op: OpcoesAmigos): void {
  estilo();
  const nv = op.nuvem;
  const painel = criarPainelAmigos(raiz, {
    abrirParaAmigos: nv ? undefined : () => levarParaNuvem(cena, op),
    dono: nv
      ? {
          expulsar: (id) => nv.conexao.pedir({ t: 'dono', acao: 'expulsar', id }),
          fechar: (fechado) => nv.conexao.pedir({ t: 'dono', acao: 'fechar', fechado }),
          construir: (pode) => nv.conexao.pedir({ t: 'dono', acao: 'construir', pode }),
          devolver: () => {
            // o diário e o mapa de agora vão junto; a criança vê que está acontecendo
            nv.conexao.pedir({ t: 'guardar', dados: cena.extrasDoCliente() });
            nv.conexao.pedir({ t: 'dono', acao: 'devolver' });
            const t = telaCarregando('Trazendo o mundo para o aparelho…');
            t.passo('Guardando tudo o que vocês construíram…', 0.4);
            prazoDevolver = setTimeout(
              () =>
                t.erro('O servidor não respondeu. O mundo continua com os amigos; tente de novo.'),
              30_000,
            );
          },
        }
      : undefined,
    aoComecar: () => op.comecar?.(),
  });
  window.addEventListener('brumaluz:amigos', () => {
    document.exitPointerLock?.();
    painel.abrir();
  });
  window.addEventListener('brumaluz:sonoEspera', (e) => {
    const faltam = (e as CustomEvent<number>).detail;
    notificar(
      `Ponto de renascer definido. A noite passa quando todos deitarem (${faltam === 1 ? 'falta 1' : `faltam ${faltam}`}).`,
    );
  });
  if (!nv) {
    // spec 041: no mundo do aparelho, o botão só de ícone (a porta aberta) leva o mundo para a
    // nuvem num toque, sem pedir nome; aí os amigos já acham o mundo no "Brincar junto"
    if (op.mundo) {
      const porta = criarBotaoPorta(raiz, async () => {
        document.exitPointerLock?.();
        await levarParaNuvem(cena, op, true);
      });
      void porta;
      // (só nos testes de tela: a bandeirinha posta num mundo do aparelho, para conferir o
      // lugar do mastro nos seis temas sem criar uma sala por tema, que tem limite por endereço)
      if (typeof navigator !== 'undefined' && navigator.webdriver === true) {
        const m = op.mundo;
        let teste: ReturnType<typeof colocarBandeirinha> | null = null;
        window.__bandeirinhaDeTeste = (b) => {
          teste ??= colocarBandeirinha(cena, m.semente);
          teste.definir(b);
          window.__brincarJunto = { brasao: () => teste!.brasao, mastro: () => teste!.onde() };
        };
      }
    }
    return;
  }

  // mundo da nuvem: quem está, a conexão e o diário que vai junto
  const voce = nv.bv.voce;
  const apelido = identidade().apelido || 'Você';
  painel.definirSala(nv.bv.sala, voce);
  // spec 041: a bandeirinha com o brasão perto do ponto de chegada (só enfeite do navegador)
  const bandeirinha = colocarBandeirinha(cena, nv.bv.mundo.semente);
  if (nv.bv.sala.brasao) bandeirinha.definir(nv.bv.sala.brasao);
  // (para os testes e as fotos: o brasão de agora e onde o mastro ficou; nada de código)
  window.__brincarJunto = { brasao: () => bandeirinha.brasao, mastro: () => bandeirinha.onde() };
  // spec 041: o cartão do aceite, só no dono (quem bateu na porta, com o verde e o ✗)
  const ehDono = nv.bv.sala.dono === voce;
  if (ehDono) {
    const cartao = criarCartaoDono({
      responder: (id, abrir) => nv.conexao.pedir({ t: 'dono', acao: 'porta', id, abrir }),
    });
    nv.conexao.aoBatida((b) => cartao.mostrar(b));
    nv.conexao.aoBatidaSaiu((id) => cartao.tirar(id));
    // caiu: o cartão some; na volta, o servidor manda de novo o que ainda estiver pendente
    nv.conexao.aoEstado((e) => {
      if (e !== 'conectado') cartao.tirarTodos();
    });
  }
  // botão fixo de amigos: quantos estão no mundo e o mesmo cartão do convite
  const botaoAmigos = criarBotaoAmigos(raiz, () => {
    document.exitPointerLock?.();
    painel.abrir();
  });
  const atualizarLista = () => {
    const lista = [
      { id: voce, apelido },
      ...(cena.estado.outrosJogadores?.() ?? []).map((o) => ({ id: o.id, apelido: o.apelido })),
    ];
    painel.definirJogadores(lista);
    botaoAmigos.definir(lista.length);
  };
  atualizarLista();
  window.addEventListener('brumaluz:entrou', () => setTimeout(atualizarLista, 150));
  window.addEventListener('brumaluz:saiu', () => setTimeout(atualizarLista, 150));
  setInterval(atualizarLista, 1000);
  // códigos deste mundo nesta visita (o dono pode trocar): o mundo do aparelho é achado por eles
  // (spec 041: a visita não recebe código; o dono, sempre)
  const codigos: string[] = nv.bv.sala.codigo ? [nv.bv.sala.codigo] : [];
  // parar de jogar com amigos: o mundo volta inteiro para o aparelho e abre aqui
  nv.conexao.aoDevolvido((dados, brasao) => {
    clearTimeout(prazoDevolver);
    const t = telaCarregando('Trazendo o mundo para o aparelho…');
    t.passo('Guardando no aparelho…', 0.8);
    void guardarDevolvido(op.repo, nv.bv.mundo, codigos, dados, brasao)
      .then((id) => {
        const u = new URL(location.href);
        u.search = '';
        u.searchParams.set('mundo', id);
        navegar(u.toString());
      })
      .catch(() =>
        t.erro(
          'Não deu para guardar o mundo no aparelho agora. Recarregue a página: o mundo continua guardado na nuvem por alguns minutos.',
        ),
      );
  });
  nv.conexao.aoSala((s) => {
    painel.definirSala(s, voce);
    // (o brasão pode mudar ao vivo: o emprestado enquanto outro da lista mostra o mesmo)
    if (s.brasao) bandeirinha.definir(s.brasao);
    // spec 041: só o dono recebe o código (a visita fica com o endereço da porta)
    const novoCodigo = s.codigo;
    if (!novoCodigo) return;
    if (!codigos.includes(novoCodigo)) codigos.push(novoCodigo);
    // o código mudou: o endereço da página e o mundo do aparelho acompanham
    const u = new URL(location.href);
    const antigo = u.searchParams.get('sala');
    if (antigo !== novoCodigo) {
      u.searchParams.set('sala', novoCodigo);
      history.replaceState(null, '', u.toString());
      // o mundo do aparelho que foi para a nuvem passa a abrir pelo código novo
      void op.repo.listar().then(async (ms) => {
        for (const m of ms)
          if (m.nuvem && antigo && normalizarCodigo(m.nuvem) === normalizarCodigo(antigo))
            await op.repo.marcarNuvem(m.id, novoCodigo);
      });
    }
  });
  // o servidor recomeçou (nova versão): abre o mundo de novo, do jeito que ficou guardado
  nv.conexao.aoReaberta(() => {
    telaCarregando('Atualizando o mundo…');
    setTimeout(() => recarregar(), 300);
  });
  // spec 035: a volta (queda ou ressincronização) acerta os blocos que mudaram com a criança fora
  nv.conexao.aoBemVindo((bv) => {
    cena.aplicarVolta(bv);
    // spec 036 (T04): a aparência de agora (montada, de patins) vai de novo depois do bem-vindo
    cena.reenviarAparencia();
  });
  const aviso = criarAvisoConexao(raiz);
  // spec 041: a visita que entrou pela porta não recebe o código
  const pelaPorta = !nv.bv.sala.codigo;
  // achar os amigos (spec 021): as carinhas na borda vêm da cena; a seta de texto saiu
  let caiu = false;
  nv.conexao.aoEstado((e, motivo) => {
    // spec 035: a ressincronização ('ressincronizando' e o 'conectado' depois dela) fica
    // calada: o aviso só aparece no 'reconectando', e o "Voltamos!" só depois de uma queda
    aviso.mostrar(e);
    if (e === 'reconectando') caiu = true;
    else if (e === 'conectado' && caiu) {
      caiu = false;
      cena.reconferir();
      notificar('Voltamos! A conexão está de pé de novo.');
    } else if (e === 'expulso') {
      telaCarregando('Você saiu deste mundo').erro(TEXTO_RECUSA.expulso);
    } else if (e === 'encerrada') {
      telaCarregando('O passeio acabou').erro(TEXTO_RECUSA.encerrada);
    } else if (e === 'substituido') {
      telaCarregando('Aberto em outro lugar').erro(TEXTO_RECUSA.substituido, true);
    } else if (e === 'recusado') {
      // spec 041 (B10): quem entrou pela porta ouve a recusa sem código e volta à lista
      if (pelaPorta)
        telaCarregando('Não deu para voltar').erro(
          TEXTO_RECUSA_PORTA[motivo ?? 'erro'],
          false,
          voltarParaALista,
        );
      else telaCarregando('Não deu para voltar').erro(TEXTO_RECUSA[motivo ?? 'erro']);
    }
  });
  // diário e mapa vão com o jogador para a nuvem
  const guardar = () => nv.conexao.pedir({ t: 'guardar', dados: cena.extrasDoCliente() });
  setInterval(guardar, 20_000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') guardar();
  });
  // spec 035: travou de novo depois das 2 ressincronizações: guarda o diário e o mapa e
  // recarrega uma vez, direto no mesmo mundo (a marca de 10 min impede o laço; sem ela, segue)
  cena.aoDesistir(() => {
    guardar();
    // a marca é do mundo (o id fica), não do código da sala, que o dono pode trocar
    const mundo = nv.bv.mundo.id;
    let armazem: Storage | null = null;
    try {
      armazem = window.sessionStorage;
    } catch {
      armazem = null;
    }
    if (!podeRecarregar(() => armazem, mundo, Date.now())) return;
    // um tempinho para o `guardar` sair antes de a página ir embora
    setTimeout(() => navegar(enderecoDireto(location.href)), 300);
  });
  // primeira vez no mundo que acabou de ir para a nuvem: o convite já aberto, com o mundo atrás
  // (só nesta entrada: recarregar a página não abre de novo)
  if (nv.novo) {
    const u = new URL(location.href);
    // spec 041: pelo botão de porta (`quieto`), o mundo foi para a nuvem num toque e a criança
    // segue brincando, sem o convite na frente
    const quieto = u.searchParams.get('quieto') === '1';
    u.searchParams.delete('novo');
    u.searchParams.delete('quieto');
    history.replaceState(null, '', u.toString());
    if (quieto) return;
    const abrirQuandoPronto = () =>
      cena.estado.ready ? painel.abrirConvite() : setTimeout(abrirQuandoPronto, 150);
    abrirQuandoPronto();
  }
}

/**
 * Grava no aparelho o mundo que voltou da nuvem: no mesmo mundo de onde ele saiu (se este
 * aparelho o levou) ou num mundo novo com o nome e a semente dele. Devolve o id.
 */
export async function guardarDevolvido(
  repo: RepositorioMundos,
  mundo: { nome: string; semente: number; modo: MetaMundo['modo']; tema: string },
  codigos: string[],
  dados: DadosMundo,
  /** Spec 041: o brasão do mundo na nuvem (guardado para pedir de volta). */
  brasao?: Brasao,
): Promise<string> {
  // o código de agora e os anteriores (o dono pode ter trocado o código no meio)
  const conhecidos = new Set(codigos.map((c) => normalizarCodigo(c)).filter(Boolean));
  const lista = await repo.listar();
  let m = lista.find((x) => x.nuvem && conhecidos.has(normalizarCodigo(x.nuvem)));
  const bv = { mundo };
  if (!m) m = await repo.criar(bv.mundo.nome, bv.mundo.semente, bv.mundo.modo, bv.mundo.tema);
  await gravarConferido(repo, m.id, dados);
  if (brasao) await repo.guardarBrasao(m.id, brasao);
  await repo.desmarcarNuvem(m.id);
  return m.id;
}

/**
 * Grava o mundo devolvido e confere lendo de volta: só depois disso o código é esquecido e o
 * mundo abre (o servidor guarda o mundo uns minutos; recarregar tenta de novo).
 */
async function gravarConferido(
  repo: RepositorioMundos,
  id: string,
  dados: DadosMundo,
): Promise<void> {
  await repo.salvar(id, dados);
  const lido = await repo.carregar(id);
  const n = (e: DadosMundo['edicoes'] | undefined) => Object.keys(e ?? {}).length;
  if (n(lido.edicoes) !== n(dados.edicoes)) throw new Error('gravou pela metade');
}

/** Grava o mundo devolvido no mundo do aparelho que tinha este código e abre ele. */
async function abrirDevolvido(
  repo: RepositorioMundos,
  codigo: string,
  dados: DadosMundo,
  brasao?: Brasao,
): Promise<void> {
  const c = normalizarCodigo(codigo);
  const m = (await repo.listar()).find((x) => x.nuvem && normalizarCodigo(x.nuvem) === c);
  if (!m) throw new Error('sem mundo');
  await gravarConferido(repo, m.id, dados);
  if (brasao) await repo.guardarBrasao(m.id, brasao);
  await repo.desmarcarNuvem(m.id);
  abrirMundoDoAparelho(m.id);
}

/** O código não vale mais e um mundo do aparelho apontava para ele: desmarca e abre. */
async function soltarCodigoMorto(repo: RepositorioMundos, codigo: string): Promise<boolean> {
  const c = normalizarCodigo(codigo);
  const m = (await repo.listar()).find((x) => x.nuvem && normalizarCodigo(x.nuvem) === c);
  if (!m) return false;
  await repo.desmarcarNuvem(m.id);
  abrirMundoDoAparelho(m.id);
  return true;
}

function abrirMundoDoAparelho(id: string): void {
  const u = new URL(location.href);
  u.search = '';
  u.searchParams.set('mundo', id);
  navegar(u.toString());
}

/** O nome do personagem deste aparelho (para sugerir o apelido). */
function personagemDoAparelho(): string {
  try {
    const a = carregarAparencia(window.localStorage);
    return a.nome || rotuloDoModelo(a);
  } catch {
    return '';
  }
}

/** Apelido a usar: o escrito, o do aparelho ou o sugerido do tema (nunca "Jogador"). */
export function apelidoOuSugerido(escrito: string | undefined, tema?: string): string {
  return (
    limparApelido(escrito ?? '') ||
    identidade().apelido ||
    nomeSugerido(personagemDoAparelho(), tema)
  );
}

/** Sugestão para o campo "Seu nome" (o do aparelho ou o do tema). */
export function sugestaoDeApelido(tema?: string): string {
  return identidade().apelido || nomeSugerido(personagemDoAparelho(), tema);
}

/**
 * Mundo novo já com amigos (spec 011, T01): nasce direto na nuvem (sem passar pelo aparelho)
 * e a página entra nele com o convite aberto.
 */
export async function criarMundoComAmigos(
  repo: RepositorioMundos,
  meta: MetaMundo,
  apelido: string,
): Promise<void> {
  const nome = apelidoOuSugerido(apelido, meta.tema);
  definirApelido(nome);
  // o terreno é o do tema escolhido (não o do mundo aberto agora na página); sem tema, o padrão
  await subirParaNuvem(repo, meta, undefined, nome, obterTema(meta.tema).mundo);
}

/** Nome para os amigos: spec 041, o do aparelho ou o sugerido do tema, sem perguntar. */
async function apelidoParaAmigos(tema?: string): Promise<string> {
  return apelidoSemPerguntar(tema);
}

/**
 * Da lista de mundos (spec 011): um mundo do aparelho passa a ser com amigos. Vai para a nuvem
 * com tudo o que tem e abre já com o convite.
 */
export async function levarMundoParaAmigos(
  repo: RepositorioMundos,
  meta: MetaMundo,
): Promise<void> {
  const apelido = await apelidoParaAmigos(meta.tema);
  const dados = await repo.carregar(meta.id);
  await subirParaNuvem(repo, meta, dados, apelido, obterTema(meta.tema).mundo);
}

/**
 * Da lista de mundos (spec 011): o dono traz o mundo com amigos de volta para o aparelho sem
 * precisar entrar nele. Conecta, confere que é o dono, pede o mundo e grava aqui.
 */
export async function pararMundoComAmigos(repo: RepositorioMundos, meta: MetaMundo): Promise<void> {
  if (!meta.nuvem) return;
  if (!navigator.onLine) throw new Error(TEXTO_RECUSA['sem-internet']);
  const codigo = meta.nuvem;
  const conexao = conexaoNuvem({
    url: urlServidor(),
    jogador: jogador(identidade().apelido),
    codigo,
  });
  const prazo = (ms: number) =>
    new Promise<never>((_, rej) => setTimeout(() => rej(new Error('servidor')), ms));
  // (spec 041: o brasão vem junto, para o mundo pedir de volta quando for de novo à nuvem)
  let brasaoDevolvido: Brasao | undefined;
  const devolvido = new Promise<DadosMundo>((res) =>
    conexao.aoDevolvido((d, b) => {
      brasaoDevolvido = b;
      res(d);
    }),
  );
  try {
    const bv = await Promise.race([conexao.pronta, devolvido.then(() => null), prazo(15_000)]);
    if (bv && bv.sala.dono !== bv.voce) {
      conexao.encerrar();
      throw new Error('Só quem criou o mundo pode parar de jogar com amigos.');
    }
    if (bv) conexao.pedir({ t: 'dono', acao: 'devolver' });
    const dados = await Promise.race([devolvido, prazo(30_000)]);
    await guardarDevolvido(
      repo,
      {
        nome: meta.nome,
        semente: meta.semente,
        modo: meta.modo,
        tema: meta.tema && temaExiste(meta.tema) ? meta.tema : TEMA_PADRAO,
      },
      // (o dono recebe o código; ver acima, quem não é dono não chega aqui)
      [codigo, ...(bv?.sala.codigo ? [bv.sala.codigo] : [])],
      dados,
      brasaoDevolvido,
    );
  } catch (e) {
    conexao.encerrar();
    // o código não vale mais: o mundo volta a ser só do aparelho (com o que tinha aqui)
    if (e instanceof Error && e.message === 'codigo') {
      await repo.desmarcarNuvem(meta.id);
      return;
    }
    if (e instanceof Error && !(e.message in TEXTO_RECUSA)) throw e;
    throw new Error(textoDoMotivo(e));
  }
}

/**
 * Leva o mundo do aparelho para a nuvem e entra nele pelo código novo. `quieto` (spec 041, o
 * botão de porta): num toque, sem o convite na frente ao chegar.
 */
async function levarParaNuvem(cena: Cena, op: OpcoesAmigos, quieto = false): Promise<void> {
  const m = op.mundo;
  if (!m) throw new Error('Abra um mundo primeiro.');
  const apelido = await apelidoParaAmigos(m.tema);
  await subirParaNuvem(op.repo, m, await cena.dadosAtuais(), apelido, estiloMundo(), quieto);
}

/** Cria a sala na nuvem com este mundo (e os dados dele, se houver) e entra pelo código. */
async function subirParaNuvem(
  repo: RepositorioMundos,
  m: MetaMundo,
  dados: DadosMundo | undefined,
  apelido: string,
  estilo: EstiloMundo,
  quieto = false,
): Promise<void> {
  if (!navigator.onLine) throw new Error(TEXTO_RECUSA['sem-internet']);
  const conexao = conexaoNuvem({
    url: urlServidor(),
    jogador: jogador(apelido),
    criar: {
      nome: m.nome,
      semente: m.semente,
      tema: m.tema && temaExiste(m.tema) ? m.tema : TEMA_PADRAO,
      modo: m.modo,
      versaoMundo: m.versao ?? 1,
      estilo,
      ...(dados ? { dados } : {}),
      // spec 041: o brasão que o mundo já teve na nuvem volta com ele (se ninguém o pegou)
      ...(m.brasao ? { brasao: m.brasao } : {}),
    },
  });
  const prazo = new Promise<never>((_, rej) =>
    setTimeout(() => rej(new Error('servidor')), 20_000),
  );
  try {
    const bv = await Promise.race([conexao.pronta, prazo]);
    // quem cria é o dono, e o dono sempre recebe o código (spec 041); sem ele, é erro do servidor
    const codigoNovo = bv.sala.codigo;
    if (!codigoNovo) throw new Error('erro');
    await repo.marcarNuvem(m.id, codigoNovo);
    conexao.encerrar();
    irParaSala(codigoNovo, true, true, quieto);
  } catch (e) {
    conexao.encerrar();
    throw new Error(textoDoErro(e));
  }
}

export { irParaSala };
