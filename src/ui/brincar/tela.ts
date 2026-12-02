/**
 * Spec 041 (T06): a tela do "Brincar junto" para quem procura um mundo, sem uma palavra para a
 * criança ler (o nome pequeno de cada mundo é para os adultos):
 * - **a lista**, ao vivo: um cartão por mundo aberto (o brasão, a miniatura do tema e as 8
 *   bolinhas de quantos estão lá), o lotado apagado com o cadeadinho, os esmaecidos, a fileira
 *   "já brinquei aqui", a lupa dos bichos e das cores, as abas dos temas e as páginas de 6 (com
 *   o deslizar para o lado e as bolinhas); vazia, um desenho gentil;
 * - **a batida:** a criança diante da porta com o brasão, a campainha e a espera;
 * - **as respostas:** aceito (a porta abre e ela entra) e o "agora não" gentil, que volta à lista.
 */
import type { MundoAberto, EstadoPorta, FiltroLista } from '../../rede/protocolo';
import {
  BICHOS,
  brasaoValido,
  NOME_DA_COR,
  NOME_DO_BICHO,
  nomeDoMundo,
  type Brasao,
  type IdBicho,
} from '../../rede/brasao';
import { MAX_JOGADORES } from '../../rede/protocolo';
import type { ConexaoSaguao, ListaSaguao } from '../../cliente/saguao';
import type { Aparencia } from '../../personagem/aparencia';
import { fotografarBoneco } from '../../render/fotoBoneco';
import { tocarSomInterface } from '../../audio/somInterface';
import { obterTema, temaExiste } from '../../temas';
import { CORES_DA_LUPA, LILAS, MEL, svgBichoDaLupa, svgBrasao, COR_DO_BRASAO } from './brasao';
import {
  CORACAO,
  DESENHO_VAZIO,
  ICONE_CADEADO,
  ICONE_CAMPAINHA,
  ICONE_JA_BRINQUEI,
  ICONE_LUPA,
  ICONE_TODOS,
  ICONE_VOLTAR,
  ICONE_X_NOITE,
  amigosDaMarca,
  estiloBrincar,
  htmlPorta,
  marcaBrincarJunto,
  miniaturaDoTema,
  pedirFotosDosAmigos,
} from './marca';
import { recarregar } from '../../pagina';

/** O "agora não" volta sozinho à lista depois deste tempo. */
export const VOLTA_DO_RECUSADO = 3500;
/** A porta abrindo e a criança entrando antes de ir para o mundo. */
/**
 * A porta abre e a criança entra (o esboço aprovado); depois a página vai para o mundo. A medida
 * da spec 041 conta a entrada a partir da saída da página, e a animação tem o teto dela (1 s).
 */
export const TEMPO_DO_ACEITO = 1000;

export interface OpcoesBrincarJunto {
  /** Abre a conexão do saguão (com as portas visitadas deste aparelho). */
  conectar(): ConexaoSaguao;
  /** A aparência da criança (o boneco diante da porta). */
  aparencia(): Aparencia;
  /** O dono abriu a porta: entra no mundo por ela. */
  aoAceito(porta: string, tema: string): void;
  /** Fechou a tela (o voltar da lista). */
  aoFechar?(): void;
}

export interface TelaBrincarJunto {
  abrir(): void;
  fechar(): void;
  readonly aberta: boolean;
}

const brasaoDe = (m: MundoAberto): Brasao => ({ bicho: m.bicho, cor: m.cor, enfeite: m.enfeite });

export function criarTelaBrincarJunto(op: OpcoesBrincarJunto): TelaBrincarJunto {
  estiloBrincar();
  // (B6: a foto dos dois amigos sai daqui, com o título na tela; nunca dentro do mundo)
  pedirFotosDosAmigos();
  const tela = document.createElement('div');
  tela.className = 'bj-tela';
  tela.hidden = true;
  tela.setAttribute('data-brincar-junto-tela', '');
  tela.setAttribute('role', 'dialog');
  tela.setAttribute('aria-label', 'Brincar junto');
  document.body.append(tela);

  let conexao: ConexaoSaguao | null = null;
  let filtro: FiltroLista = {};
  let pagina = 0;
  let paginas = 1;
  /** A próxima lista vem de uma troca (página, filtro ou aba): refaz a grade inteira. */
  let refazer: 'esq' | 'dir' | 'tudo' | null = 'tudo';
  let esmaecidos = new Set<string>();
  /** Os mundos da lista de agora, pela porta (o "ao vivo" acerta só o que mudou). */
  const cartoes = new Map<string, HTMLButtonElement>();
  let modo: 'lista' | 'espera' | 'aceito' | 'recusado' = 'lista';
  let mundoDaBatida: MundoAberto | null = null;
  let voltaRecusado: ReturnType<typeof setTimeout> | undefined;
  let idaAceito: ReturnType<typeof setTimeout> | undefined;

  // ---------------------------------------------------------------- a moldura
  const fundo = document.createElement('div');
  fundo.className = 'fundo-ceu';
  const voltar = botaoRedondo('voltar', ICONE_VOLTAR, 'Voltar');
  voltar.setAttribute('data-bj-voltar', '');
  voltar.addEventListener('click', () => (modo === 'lista' ? fechar() : voltarParaLista(true)));
  const topo = document.createElement('div');
  topo.className = 'topo';
  const selo = document.createElement('div');
  selo.className = 'selo-topo';
  selo.append(marcaBrincarJunto());
  topo.append(selo);
  const lupa = botaoRedondo('lupa', ICONE_LUPA, 'Achar pelo bicho');
  lupa.setAttribute('data-bj-lupa', '');
  lupa.addEventListener('click', () => abrirLupa());
  const tirarFiltro = botaoRedondo('tirar-filtro', ICONE_X_NOITE, 'Mostrar todos');
  tirarFiltro.setAttribute('data-bj-tirar-filtro', '');
  tirarFiltro.hidden = true;
  tirarFiltro.addEventListener('click', () => trocarFiltro({ ...filtro, bicho: undefined, cor: undefined }));

  // ---------------------------------------------------------------- a lista
  const corpo = document.createElement('div');
  corpo.className = 'corpo';
  const faixas = document.createElement('div');
  faixas.className = 'faixas';
  const ja = document.createElement('div');
  ja.className = 'faixa ja';
  ja.setAttribute('data-bj-ja-brinquei', '');
  ja.hidden = true;
  const abas = document.createElement('div');
  abas.className = 'faixa abas';
  abas.setAttribute('data-bj-abas', '');
  abas.hidden = true;
  // (o "x" do filtro mora numa casa própria, no fim da linha das abas: ao lado, nunca por cima)
  const linhaAbas = document.createElement('div');
  linhaAbas.className = 'linha-abas';
  linhaAbas.append(abas, tirarFiltro);
  faixas.append(ja, linhaAbas);
  const vista = document.createElement('div');
  vista.className = 'grade-vista';
  let grade = novaGrade();
  const vazio = document.createElement('div');
  vazio.className = 'vazio';
  vazio.setAttribute('data-bj-vazio', '');
  vazio.hidden = true;
  vazio.innerHTML = DESENHO_VAZIO;
  vista.append(grade, vazio);
  const pontos = document.createElement('div');
  pontos.className = 'pontos';
  pontos.setAttribute('data-bj-paginas', '');
  corpo.append(faixas, vista, pontos);

  // ---------------------------------------------------------------- a lupa
  const painelLupa = document.createElement('div');
  painelLupa.className = 'painel-lupa';
  painelLupa.hidden = true;
  painelLupa.setAttribute('data-bj-painel-lupa', '');
  painelLupa.addEventListener('click', (e) => {
    if (e.target === painelLupa) painelLupa.hidden = true;
  });

  // ---------------------------------------------------------------- a porta (espera e respostas)
  const palco = document.createElement('div');
  palco.className = 'palco-porta';
  palco.hidden = true;
  const crianca = document.createElement('canvas');
  crianca.className = 'crianca';
  const nuvens = document.createElement('div');
  for (const [x, y, w] of [
    [8, 14, 26],
    [62, 8, 30],
    [40, 30, 20],
  ])
    nuvens.insertAdjacentHTML(
      'beforeend',
      `<div class="nuvem" style="left:${x}%;top:${y}%;width:${w}vmin"></div>`,
    );
  nuvens.hidden = true;
  const sino = document.createElement('div');
  sino.className = 'campainha';
  sino.innerHTML = `<div class="ondas"></div>${ICONE_CAMPAINHA}`;
  sino.hidden = true;
  const brilhos = document.createElement('div');
  brilhos.className = 'brilhos';
  const voltarLista = document.createElement('button');
  voltarLista.type = 'button';
  voltarLista.className = 'voltar-lista';
  voltarLista.setAttribute('aria-label', 'Voltar para os mundos');
  voltarLista.setAttribute('data-bj-voltar-lista', '');
  // (4º portão: a mesma faixa do "Brincar junto" de todas as telas)
  voltarLista.append(marcaBrincarJunto());
  voltarLista.addEventListener('click', () => voltarParaLista(false));

  tela.append(fundo, nuvens, corpo, palco, sino, brilhos, voltarLista, topo, voltar, lupa, painelLupa);

  // ---------------------------------------------------------------- o deslizar das páginas
  let inicioX: number | null = null;
  let inicioY = 0;
  vista.addEventListener('pointerdown', (e) => {
    // (um deslizar no toque não gera clique: o próximo toque num cartão vale)
    arrastou = false;
    inicioX = e.clientX;
    inicioY = e.clientY;
  });
  vista.addEventListener('pointerup', (e) => {
    if (inicioX === null) return;
    const dx = e.clientX - inicioX;
    const dy = e.clientY - inicioY;
    inicioX = null;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    irParaPagina(pagina + (dx < 0 ? 1 : -1));
  });
  vista.addEventListener('pointercancel', () => (inicioX = null));
  // (o deslizar não vira toque no cartão)
  vista.addEventListener(
    'click',
    (e) => {
      if (arrastou) {
        e.stopPropagation();
        e.preventDefault();
        arrastou = false;
      }
    },
    true,
  );
  let arrastou = false;
  vista.addEventListener('pointermove', (e) => {
    if (inicioX !== null && Math.abs(e.clientX - inicioX) > 20) arrastou = true;
  });

  const teclas = (e: KeyboardEvent) => {
    if (tela.hidden) return;
    if (e.key === 'Escape') {
      e.stopPropagation();
      if (!painelLupa.hidden) painelLupa.hidden = true;
      else if (modo === 'lista') fechar();
      else voltarParaLista(true);
    } else if (modo === 'lista' && painelLupa.hidden && e.key === 'ArrowRight') irParaPagina(pagina + 1);
    else if (modo === 'lista' && painelLupa.hidden && e.key === 'ArrowLeft') irParaPagina(pagina - 1);
  };

  function botaoRedondo(classe: string, svg: string, rotulo: string): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `redondo ${classe}`;
    b.setAttribute('aria-label', rotulo);
    b.innerHTML = svg;
    return b;
  }

  function novaGrade(): HTMLDivElement {
    const g = document.createElement('div');
    g.className = 'grade';
    g.setAttribute('data-bj-grade', '');
    return g;
  }

  // ---------------------------------------------------------------- olhar e trocar
  function olhar(): void {
    conexao?.olhar(filtro, pagina);
  }
  function irParaPagina(p: number): void {
    if (modo !== 'lista' || p < 0 || p >= paginas || p === pagina) return;
    refazer = p > pagina ? 'esq' : 'dir';
    pagina = p;
    olhar();
  }
  function trocarFiltro(f: FiltroLista): void {
    filtro = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined)) as FiltroLista;
    pagina = 0;
    refazer = 'tudo';
    olhar();
    desenharFiltro();
  }
  function desenharFiltro(): void {
    const comBrasao = !!(filtro.bicho && filtro.cor);
    tirarFiltro.hidden = !comBrasao;
    lupa.innerHTML = comBrasao
      ? svgBrasao({ bicho: filtro.bicho!, cor: filtro.cor!, enfeite: 'nenhum' })
      : ICONE_LUPA;
    lupa.toggleAttribute('data-bj-filtrando', comBrasao);
  }

  // ---------------------------------------------------------------- a lista que chega
  /** B4: um item com brasão desconhecido (de um servidor mais novo, ou lixo) sai sem derrubar a lista. */
  const itemBom = (m: MundoAberto) =>
    !!m && typeof m.porta === 'string' && brasaoValido({ bicho: m.bicho, cor: m.cor, enfeite: m.enfeite });

  function aoLista(l: ListaSaguao): void {
    const daPagina = (l.mundos ?? []).filter(itemBom);
    esmaecidos = new Set(l.esmaecidos ?? []);
    paginas = Math.max(1, Number(l.paginas) || 1);
    pagina = Math.min(Number(l.pagina) || 0, paginas - 1);
    desenharJa((l.jaBrinquei ?? []).filter(itemBom));
    desenharAbas((l.temas ?? []).filter((t) => typeof t === 'string'));
    desenharPontos();
    const troca = refazer;
    refazer = null;
    if (troca) refazerGrade(daPagina, troca);
    else acertarGrade(daPagina);
    vazio.hidden = daPagina.length > 0;
    tela.setAttribute('data-bj-pronta', '');
  }

  /**
   * M2: o servidor recusou o saguão com a lista já aberta: versão nova, a página recarrega (o
   * jogo novo traz o saguão novo); o limite, o desenho da lista vazia (sem bater em nada).
   */
  function aoRecusa(motivo: string): void {
    if (motivo === 'versao') {
      recarregar();
      return;
    }
    refazerGrade([], 'tudo');
    desenharJa([]);
    desenharAbas([]);
    paginas = 1;
    pagina = 0;
    desenharPontos();
    vazio.hidden = false;
    tela.setAttribute('data-bj-pronta', '');
  }

  function refazerGrade(mundos: MundoAberto[], troca: 'esq' | 'dir' | 'tudo'): void {
    cartoes.clear();
    const velha = grade;
    grade = novaGrade();
    for (const m of mundos) grade.append(cartao(m, false));
    if (troca === 'tudo') {
      velha.replaceWith(grade);
      return;
    }
    // a página nova entra deslizando do lado de onde a criança puxou
    grade.classList.add(troca === 'esq' ? 'sai-dir' : 'sai-esq');
    vista.insertBefore(grade, vazio);
    velha.classList.add(troca === 'esq' ? 'sai-esq' : 'sai-dir');
    requestAnimationFrame(() => requestAnimationFrame(() => grade.classList.remove('sai-esq', 'sai-dir')));
    setTimeout(() => velha.remove(), 320);
  }

  /** O "ao vivo": quem saiu some com um fade, quem chegou entra no fim, a contagem acerta. */
  function acertarGrade(mundos: MundoAberto[]): void {
    const agora = new Set(mundos.map((m) => m.porta));
    for (const [porta, c] of cartoes)
      if (!agora.has(porta)) {
        cartoes.delete(porta);
        c.classList.add('saindo');
        c.removeAttribute('data-bj-porta');
        setTimeout(() => c.remove(), 420);
      }
    for (const m of mundos) {
      const c = cartoes.get(m.porta);
      if (c) acertarCartao(c, m);
      else grade.append(cartao(m, true));
    }
  }

  function cartao(m: MundoAberto, chegando: boolean): HTMLButtonElement {
    const c = document.createElement('button');
    c.type = 'button';
    c.className = 'cartao-mundo';
    if (chegando) c.classList.add('chegando');
    c.setAttribute('data-bj-porta', m.porta);
    const b = brasaoDe(m);
    c.setAttribute('aria-label', nomeDoMundo(b));
    const mini = document.createElement('div');
    mini.className = 'miniatura';
    mini.style.backgroundImage = `url('${miniaturaDoTema(m.tema)}')`;
    const gente = document.createElement('div');
    gente.className = 'gente';
    gente.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < MAX_JOGADORES; i++) gente.append(document.createElement('i'));
    const n = document.createElement('b');
    gente.append(n);
    // (5º portão: o cadeado do lotado preso ao brasão, no canto de baixo dele: o mesmo lugar em
    // todas as telas, seja qual for o tamanho do cartão)
    mini.innerHTML = `<div class="veu"></div><div class="selo-cartao">${svgBrasao(b)}<div class="cadeado">${ICONE_CADEADO}</div></div><div class="coracao">${CORACAO}</div>`;
    mini.prepend(gente);
    const nome = document.createElement('div');
    nome.className = 'nome-mundo';
    nome.textContent = nomeDoMundo(b);
    c.append(mini, nome);
    c.addEventListener('click', () => tocarNoMundo(c));
    cartoes.set(m.porta, c);
    acertarCartao(c, m);
    return c;
  }

  function acertarCartao(c: HTMLButtonElement, m: MundoAberto): void {
    const gente = Math.max(0, Math.min(MAX_JOGADORES, m.gente));
    c.querySelectorAll('.gente i').forEach((i, k) => i.classList.toggle('acesa', k < gente));
    c.querySelector('.gente b')!.textContent = `${gente}/${MAX_JOGADORES}`;
    c.classList.toggle('lotado', gente >= MAX_JOGADORES);
    c.toggleAttribute('data-bj-lotado', gente >= MAX_JOGADORES);
    const esm = esmaecidos.has(m.porta);
    c.classList.toggle('esmaecido', esm);
    c.toggleAttribute('data-bj-esmaecido', esm);
    c.setAttribute('aria-disabled', String(esm));
    mundos.set(m.porta, m);
  }
  /** O último item de cada porta (a batida leva o brasão e o tema para a porta). */
  const mundos = new Map<string, MundoAberto>();

  function tocarNoMundo(c: HTMLElement): void {
    const porta = c.getAttribute('data-bj-porta');
    const m = porta ? mundos.get(porta) : undefined;
    if (!m || modo !== 'lista') return;
    // esmaecido: o ✗ de menos de 3 min ou a expulsão; tocar não faz nada
    if (esmaecidos.has(m.porta)) return;
    // lotado: a porta balança de leve e nada acontece
    if (m.gente >= MAX_JOGADORES) {
      c.classList.remove('balanca');
      void c.offsetWidth;
      c.classList.add('balanca');
      return;
    }
    bater(m);
  }

  function desenharJa(lista: MundoAberto[]): void {
    ja.replaceChildren();
    ja.hidden = lista.length === 0;
    if (!lista.length) return;
    ja.insertAdjacentHTML('beforeend', `<span class="icone-ja" aria-hidden="true">${ICONE_JA_BRINQUEI}</span>`);
    for (const m of lista) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-bj-porta', m.porta);
      b.setAttribute('aria-label', nomeDoMundo(brasaoDe(m)));
      b.innerHTML = svgBrasao(brasaoDe(m));
      const esm = esmaecidos.has(m.porta);
      b.classList.toggle('esmaecido', esm);
      b.toggleAttribute('data-bj-esmaecido', esm);
      mundos.set(m.porta, m);
      b.addEventListener('click', () => tocarNoMundo(b));
      ja.append(b);
    }
  }

  function desenharAbas(temas: string[]): void {
    const mostrar = temas.length > 0;
    abas.hidden = !mostrar;
    const chave = temas.join(',') + '|' + (filtro.tema ?? '');
    if (abas.dataset.chave === chave) return;
    abas.dataset.chave = chave;
    abas.replaceChildren();
    if (!mostrar) return;
    // (a aba escolhida continua, mesmo que o tema fique sem mundo agora)
    const ids = filtro.tema && !temas.includes(filtro.tema) ? [...temas, filtro.tema] : temas;
    const aba = (id: string | undefined, conteudo: string | HTMLElement, rotulo: string) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', rotulo);
      b.setAttribute('aria-pressed', String((filtro.tema ?? undefined) === id));
      b.setAttribute('data-bj-aba', id ?? 'todos');
      if (typeof conteudo === 'string') b.innerHTML = conteudo;
      else b.append(conteudo);
      b.addEventListener('click', () => {
        if (filtro.tema === id) return;
        trocarFiltro({ ...filtro, tema: id });
      });
      abas.append(b);
    };
    aba(undefined, ICONE_TODOS, 'Todos os mundos');
    for (const id of ids) {
      const mini = document.createElement('span');
      mini.className = 'mini-tema';
      mini.style.backgroundImage = `url('${miniaturaDoTema(id)}')`;
      aba(id, mini, temaExiste(id) ? obterTema(id).nome : id);
    }
  }

  function desenharPontos(): void {
    pontos.replaceChildren();
    if (paginas <= 1) return;
    for (let p = 0; p < paginas; p++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', `Página ${p + 1}`);
      if (p === pagina) b.setAttribute('aria-current', 'true');
      b.addEventListener('click', () => irParaPagina(p));
      pontos.append(b);
    }
  }

  // ---------------------------------------------------------------- a lupa: bicho e depois cor
  function abrirLupa(): void {
    desenharBichos();
    painelLupa.hidden = false;
  }
  function caixaDaLupa(voltarPara?: () => void): HTMLElement {
    const caixa = document.createElement('div');
    caixa.className = 'caixa';
    const linha = document.createElement('div');
    linha.className = 'linha-lupa';
    const atras = botaoRedondo('', ICONE_VOLTAR, 'Voltar para os bichos');
    atras.hidden = !voltarPara;
    if (voltarPara) atras.addEventListener('click', voltarPara);
    const ic = document.createElement('span');
    ic.className = 'icone-lupa';
    ic.innerHTML = ICONE_LUPA;
    const fecharLupa = botaoRedondo('', ICONE_X_NOITE, 'Fechar a lupa');
    fecharLupa.setAttribute('data-bj-fechar-lupa', '');
    fecharLupa.addEventListener('click', () => (painelLupa.hidden = true));
    linha.append(atras, ic, fecharLupa);
    caixa.append(linha);
    painelLupa.replaceChildren(caixa);
    return caixa;
  }
  function desenharBichos(): void {
    const caixa = caixaDaLupa();
    const g = document.createElement('div');
    g.className = 'bichos';
    for (const bicho of BICHOS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'escolha';
      b.setAttribute('data-bj-bicho', bicho);
      b.setAttribute('aria-label', NOME_DO_BICHO[bicho].nome);
      b.innerHTML = svgBichoDaLupa(bicho);
      b.addEventListener('click', () => desenharCores(bicho));
      g.append(b);
    }
    caixa.append(g);
  }
  function desenharCores(bicho: IdBicho): void {
    const caixa = caixaDaLupa(desenharBichos);
    const g = document.createElement('div');
    g.className = 'cores';
    for (const cor of CORES_DA_LUPA) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'escolha';
      b.setAttribute('data-bj-cor', cor);
      b.setAttribute('aria-label', NOME_DA_COR[cor].m);
      b.innerHTML = svgBrasao({ bicho, cor, enfeite: 'nenhum' });
      b.addEventListener('click', () => {
        painelLupa.hidden = true;
        trocarFiltro({ ...filtro, bicho, cor });
      });
      g.append(b);
    }
    caixa.append(g);
  }

  // ---------------------------------------------------------------- bater na porta
  function mostrarLista(): void {
    modo = 'lista';
    tela.classList.remove('aceito', 'recusado', 'na-porta');
    tela.removeAttribute('data-bj-estado');
    corpo.hidden = false;
    topo.hidden = false;
    lupa.hidden = false;
    desenharFiltro();
    palco.hidden = true;
    nuvens.hidden = true;
    sino.hidden = true;
  }

  function bater(m: MundoAberto): void {
    if (!conexao) return;
    modo = 'espera';
    mundoDaBatida = m;
    tela.setAttribute('data-bj-estado', 'esperando');
    corpo.hidden = true;
    topo.hidden = true;
    lupa.hidden = true;
    tirarFiltro.hidden = true;
    painelLupa.hidden = true;
    palco.replaceChildren();
    palco.insertAdjacentHTML('beforeend', htmlPorta(svgBrasao(brasaoDe(m)), COR_DO_BRASAO[m.cor].hex));
    fotografarBoneco(crianca, op.aparencia(), 'corpo', 420, { giro: -0.5 });
    palco.prepend(crianca);
    palco.hidden = false;
    nuvens.hidden = false;
    sino.hidden = false;
    // os brilhos de quando a porta se abre, nas cores do mundo
    brilhos.replaceChildren();
    const cores = [MEL, LILAS, '#fff', COR_DO_BRASAO[m.cor].hex];
    for (let k = 0; k < 14; k++) {
      const b = document.createElement('i');
      b.style.left = `${38 + ((k * 37) % 30)}%`;
      b.style.top = `${30 + ((k * 23) % 40)}%`;
      b.style.background = cores[k % cores.length];
      b.style.animationDelay = `${(k % 7) * 0.18}s`;
      brilhos.append(b);
    }
    requestAnimationFrame(() => {
      // a campainha no alto do batente, à direita (sempre dentro da tela)
      const p = palco.querySelector<HTMLElement>('.porta')?.getBoundingClientRect();
      const s = sino.getBoundingClientRect();
      if (!p) return;
      // (5º portão: com o anel das ondas, que cresce até uns 55% da campainha para cada lado)
      sino.style.left = `${Math.min(window.innerWidth - s.width * 1.6 - 6, p.right - s.width * 0.35)}px`;
      sino.style.top = `${p.top - s.height * 0.75}px`;
    });
    tocarSomInterface('dimDom');
    conexao.bater(m.porta);
  }

  function aoPorta(e: EstadoPorta): void {
    if (modo !== 'espera' || !mundoDaBatida) return;
    if (e === 'esperando') return;
    if (e === 'aceito') return aceito(mundoDaBatida);
    recusado();
  }

  function aceito(m: MundoAberto): void {
    modo = 'aceito';
    tela.setAttribute('data-bj-estado', 'aceito');
    // a criança anda até o vão da porta
    const p = palco.querySelector<HTMLElement>('.porta');
    if (p) {
      const rc = crianca.getBoundingClientRect();
      const rp = p.getBoundingClientRect();
      tela.style.setProperty('--ate-a-porta', `${rp.left + rp.width / 2 - (rc.left + rc.width / 2)}px`);
    }
    tela.classList.add('aceito');
    tocarSomInterface('festa');
    clearTimeout(idaAceito);
    // (só nos testes de tela: a foto do aceito segura a ida um instante, para a porta aberta
    // sair na foto em qualquer máquina; `__bjSegurarAceito` volta a falso e a página segue)
    const ir = () => {
      const w = window as unknown as { __bjSegurarAceito?: boolean };
      if (navigator.webdriver && w.__bjSegurarAceito) idaAceito = setTimeout(ir, 100);
      else op.aoAceito(m.porta, m.tema);
    };
    idaAceito = setTimeout(ir, TEMPO_DO_ACEITO);
  }

  function recusado(): void {
    modo = 'recusado';
    tela.setAttribute('data-bj-estado', 'recusado');
    tela.classList.add('recusado');
    clearTimeout(voltaRecusado);
    // (nos testes de tela, `__bjSegurarAceito` segura também esta volta, para as fotos)
    const voltar = () => {
      const w = window as unknown as { __bjSegurarAceito?: boolean };
      if (navigator.webdriver && w.__bjSegurarAceito) voltaRecusado = setTimeout(voltar, 100);
      else if (modo === 'recusado') voltarParaLista(false);
    };
    voltaRecusado = setTimeout(voltar, VOLTA_DO_RECUSADO);
  }

  /** De volta à lista (da espera, desistindo, ou do "agora não"). */
  function voltarParaLista(desistindo: boolean): void {
    if (modo === 'aceito') return;
    clearTimeout(voltaRecusado);
    if (desistindo && modo === 'espera') conexao?.desistir();
    mundoDaBatida = null;
    mostrarLista();
    // a lista de agora (os esmaecidos podem ter mudado)
    refazer = 'tudo';
    olhar();
  }

  // ---------------------------------------------------------------- abrir e fechar
  function abrir(): void {
    if (!tela.hidden) return;
    tela.hidden = false;
    document.body.setAttribute('data-brincar-junto', '');
    filtro = {};
    pagina = 0;
    refazer = 'tudo';
    tela.removeAttribute('data-bj-pronta');
    mostrarLista();
    cartoes.clear();
    // (B5: os mundos de uma abertura antiga não valem para esta)
    mundos.clear();
    grade.replaceChildren();
    vazio.hidden = true;
    conexao = op.conectar();
    conexao.aoLista(aoLista);
    conexao.aoPorta(aoPorta);
    conexao.aoRecusa(aoRecusa);
    window.addEventListener('keydown', teclas, true);
  }

  function fechar(): void {
    if (tela.hidden) return;
    clearTimeout(voltaRecusado);
    clearTimeout(idaAceito);
    conexao?.fechar();
    conexao = null;
    tela.hidden = true;
    painelLupa.hidden = true;
    document.body.removeAttribute('data-brincar-junto');
    window.removeEventListener('keydown', teclas, true);
    op.aoFechar?.();
  }

  return {
    abrir,
    fechar,
    get aberta() {
      return !tela.hidden;
    },
  };
}
