/**
 * Spec 041 (T06): o cartão do aceite, por cima do jogo do dono (o jogo não pausa). A carinha e o
 * apelido de quem bateu, a campainha e dois botões grandes, só com ícone e cor: o verde com a
 * porta abrindo e o vermelho suave com o ✗.
 * - Tocar fora do cartão só o esconde num sininho na borda, sem recusar; o sininho reabre o
 *   cartão até o prazo e some no prazo vencido (o `batidaSaiu`).
 * - A resposta fecha o cartão na hora (o servidor não manda `batidaSaiu` depois dela).
 * - O mesmo id que chega de novo (o dono voltou de uma queda) não toca a campainha outra vez.
 */
import { normalizarAparencia } from '../../personagem/aparencia';
import { fotografarBoneco } from '../../render/fotoBoneco';
import { tocarSomInterface } from '../../audio/somInterface';
import { ICONE_CAMPAINHA, ICONE_PORTA_ABRINDO, ICONE_X, estiloBrincar } from './marca';

/** O prazo do cartão no servidor é de 30 s: sem o `batidaSaiu`, o sininho some sozinho depois. */
export const PRAZO_LOCAL_DO_CARTAO = 32_000;

export interface BatidaNoDono {
  id: string;
  apelido: string;
  aparencia: Record<string, unknown>;
}

export function criarCartaoDono(op: { responder(id: string, abrir: boolean): void }) {
  estiloBrincar();
  const fundo = document.createElement('div');
  fundo.className = 'bj-dono';
  fundo.hidden = true;
  fundo.setAttribute('data-bj-cartao-dono', '');
  fundo.setAttribute('role', 'dialog');
  fundo.setAttribute('aria-label', 'Alguém bateu na porta');
  const cartao = document.createElement('div');
  cartao.className = 'cartao';
  const quemCol = document.createElement('div');
  quemCol.className = 'quem-col';
  const quem = document.createElement('div');
  quem.className = 'quem';
  const cara = document.createElement('canvas');
  quem.append(cara);
  quem.insertAdjacentHTML('beforeend', `<div class="campainha-dono">${ICONE_CAMPAINHA}</div>`);
  const apelido = document.createElement('div');
  apelido.className = 'apelido';
  apelido.setAttribute('data-bj-apelido', '');
  quemCol.append(quem, apelido);
  const botoes = document.createElement('div');
  botoes.className = 'botoes';
  const sim = document.createElement('button');
  sim.type = 'button';
  sim.className = 'sim';
  sim.setAttribute('aria-label', 'Deixar entrar');
  sim.setAttribute('data-bj-sim', '');
  sim.innerHTML = ICONE_PORTA_ABRINDO;
  const nao = document.createElement('button');
  nao.type = 'button';
  nao.className = 'nao';
  nao.setAttribute('aria-label', 'Agora não');
  nao.setAttribute('data-bj-nao', '');
  nao.innerHTML = ICONE_X;
  botoes.append(sim, nao);
  cartao.append(quemCol, botoes);
  fundo.append(cartao);
  const sininho = document.createElement('button');
  sininho.type = 'button';
  sininho.className = 'bj-sininho';
  sininho.hidden = true;
  sininho.setAttribute('aria-label', 'Alguém bateu na porta');
  sininho.setAttribute('data-bj-sininho', '');
  sininho.innerHTML = ICONE_CAMPAINHA;
  document.body.append(fundo, sininho);

  /** A batida no cartão agora (aberto ou no sininho). */
  let atual: BatidaNoDono | null = null;
  let prazo: ReturnType<typeof setTimeout> | undefined;
  /** As que já tocaram a campainha (a volta de uma queda manda o mesmo id de novo). */
  const tocadas = new Set<string>();

  /**
   * No computador, com o mouse preso na mira, o cartão solta o mouse para o dono tocar nele, sem
   * abrir a pausa (o `data-solto`, como a roda); a resposta prende de novo (o toque é o gesto).
   */
  let soltou = false;
  const soltarMouse = () => {
    if (!document.pointerLockElement) return;
    soltou = true;
    document.body.dataset.solto = 'porta';
    document.exitPointerLock?.();
  };
  const prenderDeNovo = (comGesto: boolean) => {
    if (!soltou) return;
    soltou = false;
    if (document.body.dataset.solto === 'porta') delete document.body.dataset.solto;
    if (comGesto) void document.getElementById('cena')?.requestPointerLock?.()?.catch?.(() => undefined);
  };
  // preso de novo (um clique no jogo com o cartão no sininho): o Esc volta a abrir a pausa
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement && document.body.dataset.solto === 'porta') {
      delete document.body.dataset.solto;
      soltou = false;
    }
  });
  const abrirCartao = () => {
    soltarMouse();
    fundo.hidden = false;
    sininho.hidden = true;
    document.body.setAttribute('data-bj-batida', '');
  };
  const esconderNoSininho = () => {
    if (!atual) return;
    fundo.hidden = true;
    sininho.hidden = false;
    // (no computador o mouse fica solto, para alcançar o sininho; um clique no jogo prende de novo)
  };
  const limpar = (comGesto = false) => {
    clearTimeout(prazo);
    atual = null;
    fundo.hidden = true;
    sininho.hidden = true;
    document.body.removeAttribute('data-bj-batida');
    prenderDeNovo(comGesto);
  };
  const responder = (abrir: boolean) => {
    if (!atual) return;
    op.responder(atual.id, abrir);
    if (abrir) tocarSomInterface('festa');
    limpar(true);
  };
  sim.addEventListener('click', (e) => {
    e.stopPropagation();
    responder(true);
  });
  nao.addEventListener('click', (e) => {
    e.stopPropagation();
    responder(false);
  });
  // tocar fora do cartão: esconde no sininho (não recusa)
  fundo.addEventListener('click', (e) => {
    if (e.target === fundo) esconderNoSininho();
  });
  fundo.addEventListener('pointerdown', (e) => e.stopPropagation());
  /** B2: o cartão estava no sininho quando a conexão caiu (na volta, ele volta para lá). */
  let noSininhoAntes: string | null = null;
  sininho.addEventListener('click', (e) => {
    e.stopPropagation();
    if (atual) abrirCartao();
  });

  return {
    mostrar(b: BatidaNoDono) {
      // (o mesmo cartão que chega de novo: só volta a aparecer, sem campainha)
      const novo = !tocadas.has(b.id);
      tocadas.add(b.id);
      if (tocadas.size > 50) tocadas.delete(tocadas.values().next().value as string);
      atual = { id: b.id, apelido: b.apelido, aparencia: b.aparencia };
      apelido.textContent = b.apelido;
      fotografarBoneco(cara, normalizarAparencia(b.aparencia), 'cabeca', 360);
      clearTimeout(prazo);
      prazo = setTimeout(limpar, PRAZO_LOCAL_DO_CARTAO);
      if (novo) {
        abrirCartao();
        tocarSomInterface('dimDom');
      } else if (fundo.hidden && sininho.hidden) {
        // (B2: o cartão que estava guardado no sininho antes da queda volta ao sininho)
        if (noSininhoAntes === b.id) sininho.hidden = false;
        else abrirCartao();
      }
      noSininhoAntes = null;
    },
    /** A batida saiu (quem bateu foi embora, o prazo venceu): o cartão e o sininho somem. */
    tirar(id: string) {
      if (atual?.id === id) limpar();
    },
    /** A conexão caiu: some tudo (na volta, o servidor manda de novo o que ainda vale). */
    tirarTodos: () => {
      // (o aviso de queda chega mais de uma vez: só a primeira, com o cartão, conta)
      if (atual) noSininhoAntes = !sininho.hidden ? atual.id : null;
      limpar();
    },
    get aberto() {
      return !fundo.hidden;
    },
  };
}
