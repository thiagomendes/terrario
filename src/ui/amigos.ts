import { perguntar } from './dialogo';
/**
 * Jogar com amigos (spec 010): quem está no mundo, o painel do dono e os avisos de conexão.
 * Tudo com textos para crianças: nada de "erro 1006". Spec 041: o código, o link, o QR e o
 * "Entrar com código" saíram (entrar no mundo de outra pessoa é só pelo "Brincar junto"), e o
 * mundo do aparelho ganhou o botão de porta.
 */
import { criarModal } from './mundos';
import { tocarSomInterface } from '../audio/somInterface';
import { estiloBrincar, ICONE_PORTA_ABERTA } from './brincar/marca';
import type { EstadoSalaRecebido, MotivoRecusa } from '../rede/protocolo';
import type { EstadoConexao } from '../cliente/conexaoNuvem';
import { enderecosDaPagina, origemDoConvite } from '../rede/enderecos';

export const CSS_AMIGOS = `
.amigos .campo { display: grid; gap: 6px; margin: 0 0 14px; }
.amigos label { font-weight: 800; color: var(--tinta); }
.amigos input[type=text] {
  font: 900 1.5rem var(--jogo); letter-spacing: 0.08em; text-transform: uppercase;
  padding: 12px 14px; min-height: 56px; border-radius: 16px; border: 0;
  background: var(--poco); color: var(--tinta); width: 100%; box-sizing: border-box; box-shadow: var(--sombra-poco);
}
.amigos input[type=text]::placeholder { color: var(--tinta-suave); letter-spacing: 0.04em; }
.amigos input.apelido { text-transform: none; font: 800 1.2rem var(--jogo); letter-spacing: 0; }
.amigos input:focus-visible { outline: 3px solid var(--azul); outline-offset: 2px; }
.amigos .erro { min-height: 1.4em; color: var(--vermelha); font-weight: 800; }
.amigos .dica { color: var(--tinta-suave); font-weight: 600; margin: 0 0 12px; line-height: 1.45; }
.amigos .acoes { display: flex; flex-wrap: wrap; gap: 12px; margin: 8px 0 4px; }
.amigos .acoes .btn { min-height: 50px; padding: 0 20px; }
.amigos .btn { min-height: 44px; }
/* código do mundo: cada pedaço é uma peça amarela */
.amigos .codigo { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center; margin: 4px 0 16px; }
.amigos .peca {
  font: 700 clamp(1.4rem, 5vw, 2.2rem) var(--display); letter-spacing: 0.06em; color: var(--tinta);
  background: linear-gradient(to bottom, #ffe39a, var(--amarela) 55%, #f5b42e); padding: 8px 14px; border-radius: 14px;
  box-shadow: 0 5px 0 var(--amarela-fundo), 0 9px 14px rgba(60, 35, 10, 0.2), inset 0 2px 0 rgba(255, 255, 255, 0.6);
}
.amigos .ponto { font-size: 1.6rem; font-weight: 900; color: var(--tinta-suave); }
.amigos .qr { display: grid; justify-items: center; gap: 6px; margin: 6px 0 14px; }
.amigos .qr img { width: 168px; height: 168px; image-rendering: pixelated; background: #fff; padding: 10px; border-radius: 16px; box-shadow: 0 4px 0 var(--painel-borda); }
.amigos .qr small { color: var(--tinta-suave); font-weight: 700; }
.amigos .lista { list-style: none; margin: 0 0 12px; padding: 0; display: grid; gap: 8px; }
.amigos .lista li { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: 14px; background: var(--poco); box-shadow: var(--sombra-poco); }
.amigos .lista .nome { flex: 1; font-weight: 800; color: var(--tinta); }
.amigos .lista .tag { font-size: 0.8rem; color: var(--tinta); background: #ffe39a; border-radius: 999px; padding: 2px 10px; font-weight: 800; }
.amigos .chave { display: flex; align-items: center; gap: 10px; min-height: 48px; cursor: pointer; font-weight: 800; color: var(--tinta); }
.amigos .chave input { width: 24px; height: 24px; accent-color: var(--azul-peca); }
.amigos .passos { margin: 0 0 14px; padding-left: 1.3em; display: grid; gap: 8px; color: var(--tinta); font-weight: 600; }
/* convite no mundo (spec 011): quem chega brilha; o botão de começar fica grande */
.amigos .lista li.chegou { animation: chegou 1.6s ease-out; }
@keyframes chegou { 0% { box-shadow: 0 0 0 0 rgba(255, 212, 90, 0.9); background: #fff1b8; } 100% { box-shadow: var(--sombra-poco); } }
.amigos .esperando { display: flex; align-items: center; gap: 10px; color: var(--tinta-suave); font-weight: 700; padding: 10px 12px; border-radius: 14px; background: var(--poco); }
.amigos .esperando i { width: 10px; height: 10px; border-radius: 50%; background: var(--amarela-fundo); animation: piscar 1.2s infinite; }
.amigos .comecar { width: 100%; min-height: 56px; font-size: 1.15rem; margin-top: 6px; }
.amigos .devolver { margin-top: 10px; }
@media (prefers-reduced-motion: reduce) { .amigos .lista li.chegou, .amigos .esperando i { animation: none; } }
/* botão fixo de amigos: ícone redondo de convidar, com o número de quem está num selo */
.botao-amigos {
  position: fixed; z-index: 7; right: max(16px, env(safe-area-inset-right)); top: 226px;
  display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%;
  background: rgba(255, 250, 240, 0.95); cursor: pointer;
  box-shadow: 0 3px 0 rgba(150, 110, 60, 0.35), 0 6px 12px rgba(40, 25, 10, 0.2);
}
.botao-amigos svg { width: 26px; height: 26px; }
.botao-amigos:focus-visible { outline: 3px solid var(--azul); outline-offset: 2px; }
.botao-amigos .selo {
  position: absolute; top: -4px; right: -4px; min-width: 20px; height: 20px; padding: 0 5px; box-sizing: border-box;
  border-radius: 999px; background: #4caa3a; color: #fff; font: 800 0.75rem/20px var(--jogo); text-align: center;
  box-shadow: 0 2px 0 rgba(30, 70, 20, 0.4);
}
.botao-amigos .selo[hidden] { display: none; }
body[data-overlay] .botao-amigos, body.tela-titulo .botao-amigos, body.modo-foto .botao-amigos { display: none; }
/* celular: no canto de cima, ao lado do botão de informação (sem cobrir o mundo nem os botões) */
@media (orientation: portrait) and (max-width: 700px) {
  .botao-amigos { top: calc(8px + env(safe-area-inset-top)); right: auto; left: calc(62px + env(safe-area-inset-left)); }
}
/* celular deitado: ao lado da coluna de botões de toque da direita */
@media (orientation: landscape) and (max-height: 520px) {
  .botao-amigos { top: calc(156px + env(safe-area-inset-top)); right: max(66px, calc(env(safe-area-inset-right) + 56px)); }
}
/* entrar no mundo de alguém (link ou QR): o tema do mundo em cima, o nome e um botão */
.tela-entrar {
  position: fixed; inset: 0; z-index: 80; display: grid; padding: 16px; overflow: auto;
  background: linear-gradient(180deg, #a9d4ff, #dcefff 60%, #fff4dc); font: 700 1rem var(--jogo, system-ui, sans-serif); color: #3b2a1e;
}
.tela-entrar .cartao {
  margin: auto; width: min(440px, 100%); box-sizing: border-box; border-radius: 24px; overflow: hidden; background: #fffaf0;
  box-shadow: 0 8px 0 #f0d9b0, 0 22px 40px rgba(40, 25, 10, 0.25);
}
.tela-entrar .arte { height: 150px; background: #cfe9fb center / cover no-repeat; position: relative; }
.tela-entrar .arte .chip-tema {
  position: absolute; left: 14px; bottom: 12px; padding: 4px 12px; border-radius: 999px; font: 800 0.82rem var(--jogo, system-ui);
  background: rgba(255, 250, 240, 0.92); color: #3b2a1e;
}
.tela-entrar .miolo { display: grid; gap: 12px; padding: 18px 20px 22px; }
.tela-entrar h2 { margin: 0; font: 700 1.5rem/1.15 var(--display, system-ui, sans-serif); color: #b5531a; overflow-wrap: anywhere; }
.tela-entrar .nome-mundo { margin: -6px 0 0; font-weight: 700; color: #6b5a4a; overflow-wrap: anywhere; }
.tela-entrar .quem { margin: 0; color: #6b5a4a; font-weight: 600; line-height: 1.4; }
.tela-entrar label { display: grid; gap: 6px; font-weight: 800; }
.tela-entrar input {
  min-height: 52px; padding: 10px 14px; box-sizing: border-box; border: 0; border-radius: 14px; width: 100%;
  background: #f3e6cc; color: #3b2a1e; font: 800 1.15rem var(--jogo, system-ui); box-shadow: inset 0 3px 0 rgba(120, 80, 30, 0.12);
}
.tela-entrar input:focus-visible { outline: 3px solid #5aa7ff; outline-offset: 2px; }
.tela-entrar .btn { min-height: 56px; font-size: 1.15rem; }
.tela-entrar .erro { color: #c0392b; font-weight: 800; }
.tela-entrar .erro:empty { display: none; }
/* celular deitado: arte do lado, o resto ao lado dela, tudo cabe sem rolar */
@media (max-height: 520px) and (min-width: 560px) {
  .tela-entrar { padding: 10px; }
  .tela-entrar .cartao { width: min(720px, 100%); display: grid; grid-template-columns: 38% 1fr; }
  .tela-entrar .arte { height: auto; min-height: 100%; }
  .tela-entrar .miolo { gap: 8px; padding: 14px 18px 16px; }
  .tela-entrar h2 { font-size: 1.25rem; }
  .tela-entrar input { min-height: 46px; }
  .tela-entrar .btn { min-height: 48px; }
}
@media (max-height: 520px) and (max-width: 559px) { .tela-entrar .arte { height: 90px; } }
.tela-entrar .barra { height: 14px; border-radius: 999px; background: #f3e6cc; box-shadow: inset 0 3px 0 rgba(120, 80, 30, 0.14); overflow: hidden; }
.tela-entrar .barra[hidden] { display: none; }
.tela-entrar .barra i { display: block; height: 100%; width: 0; border-radius: 999px; background: linear-gradient(90deg, #ffd45a, #ff9b2f); transition: width 0.4s ease; }
/* avisos de conexão: pílula creme com a bolinha piscando */
.aviso-conexao {
  position: fixed; left: 50%; top: 12px; transform: translateX(-50%); z-index: 60;
  display: flex; align-items: center; gap: 10px; padding: 10px 18px; border-radius: 999px;
  background: rgba(255, 250, 240, 0.96); color: var(--tinta); font: 800 0.95rem var(--jogo);
  box-shadow: 0 3px 0 rgba(150, 110, 60, 0.35), 0 8px 18px rgba(40, 25, 10, 0.25); pointer-events: none;
}
.aviso-conexao[hidden] { display: none; }
.aviso-conexao .bolinha { width: 11px; height: 11px; border-radius: 50%; background: var(--amarela-fundo); animation: piscar 1s infinite; }
@keyframes piscar { 50% { opacity: 0.3; } }
@media (prefers-reduced-motion: reduce) { .aviso-conexao .bolinha { animation: none; } }
`;

/** O que dizer para cada recusa do servidor, do jeito de uma criança entender. */
export const TEXTO_RECUSA: Record<
  MotivoRecusa | 'sem-internet' | 'servidor' | 'encerrada' | 'substituido',
  string
> = {
  // (spec 041: o código é só do dono, para abrir o mundo dele; nenhum texto pede código)
  codigo: 'Este mundo não está mais com os amigos. Ele abre no seu aparelho.',
  semDono: 'O dono deste mundo não está nele agora. Tente de novo daqui a pouco.',
  cheio: 'O mundo está cheio (8 amigos). Tenta daqui a pouco.',
  fechado: 'O dono fechou este mundo para visitas por enquanto.',
  expulso: 'O dono pediu para você sair deste mundo. Que tal jogar no seu?',
  versao: 'Tem uma versão nova do jogo. Recarregue a página para entrar.',
  limite: 'Muitas tentativas. Espere uns minutos e tente de novo.',
  identidade: 'Não deu para entrar com este aparelho.',
  erro: 'Algo deu errado do nosso lado. Tente de novo daqui a pouco.',
  'sem-internet': 'Você está sem internet, mas seus mundos do aparelho continuam aqui.',
  substituido: 'Este mundo foi aberto em outra aba ou em outro aparelho.',
  encerrada: 'O dono levou este mundo de volta para o aparelho dele. Obrigado por jogar junto!',
  servidor: 'O servidor dos mundos com amigos não respondeu. Tente de novo daqui a pouco.',
};

/**
 * Spec 041 (B10 da revisão): a recusa de quem entra pela porta (depois do verde do dono, ou de
 * volta de uma queda). Nada fala de código: a criança volta à lista e bate de novo.
 */
export const TEXTO_RECUSA_PORTA: typeof TEXTO_RECUSA = {
  ...TEXTO_RECUSA,
  codigo: 'A porta deste mundo fechou. Bata de novo para entrar.',
  identidade: 'Não deu para entrar com este aparelho. Bata de novo para entrar.',
};

/**
 * O link do convite: o caminho de agora na origem do convite (spec 028: aberto num endereço
 * antigo, leva ao `https://kubitoy.com`; na própria máquina, continua nela). Spec 041: o painel
 * não mostra mais o link; um link antigo com `?sala=` abre o título com a lista do "Brincar
 * junto".
 */
export function linkDoMundo(codigo: string, href = location.href): string {
  const atual = new URL(href);
  // o caminho entra como caminho (um "//outro.site/" resolvido como endereço trocaria de máquina)
  const u = new URL(origemDoConvite(atual.origin, enderecosDaPagina()));
  u.pathname = atual.pathname;
  u.searchParams.set('sala', codigo);
  return u.toString();
}

export interface JogadorNaLista {
  id: string;
  apelido: string;
}

export interface OpcoesPainelAmigos {
  /** Mundo local: leva para a nuvem e devolve quando estiver pronto. */
  abrirParaAmigos?(): Promise<void>;
  /** Mundo na nuvem: comandos do dono. */
  dono?: {
    expulsar(id: string): void;
    fechar(fechado: boolean): void;
    construir(pode: boolean): void;
    /** Parar de jogar com amigos: o mundo volta inteiro para o aparelho. */
    devolver(): void;
  };
  /** Fechou o convite pelo "Começar a jogar" (o toque serve de gesto: mouse e som). */
  aoComecar?(): void;
}

/**
 * "Jogar com amigos": quem está no mundo e o painel do dono. Spec 041: sem código, link, QR nem
 * "Copiar convite" para ninguém (entrar no mundo de outra pessoa é só pelo "Brincar junto").
 */
export function criarPainelAmigos(raiz: HTMLElement, op: OpcoesPainelAmigos) {
  const m = criarModal('Jogar com amigos', 'data-painel-amigos', 'amigos');
  m.corpo.classList.add('amigos');
  raiz.appendChild(m.fundo);
  // tocar fora do cartão fecha (o mundo já está atrás)
  m.fundo.addEventListener('click', (e) => {
    if (e.target === m.fundo) m.fechar();
  });
  let sala: EstadoSalaRecebido | null = null;
  let eu = '';
  let jogadores: JogadorNaLista[] = [];
  /** Convite de quem acabou de criar: título de boas-vindas e o botão de começar. */
  let modoConvite = false;
  /** Quem já estava na lista (quem chega depois brilha). */
  const vistos = new Set<string>();

  function botao(rot: string, f: () => void, attr: string, classe = 'btn'): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = classe;
    b.textContent = rot;
    b.setAttribute(attr, '');
    b.addEventListener('click', f);
    return b;
  }

  /** Redesenha e devolve o foco ao mesmo botão (pelo atributo dele), se ele ainda existir. */
  function desenharMantendoFoco(): void {
    const ativo = document.activeElement;
    const attr =
      ativo instanceof HTMLElement && m.corpo.contains(ativo)
        ? [...ativo.attributes].find((a) => a.name.startsWith('data-'))?.name
        : undefined;
    desenhar();
    if (attr) m.corpo.querySelector<HTMLElement>(`[${attr}]`)?.focus();
  }

  function desenhar(): void {
    m.corpo.replaceChildren();
    if (!sala) {
      // mundo do aparelho: explica em três passos e leva para a nuvem
      const p = document.createElement('p');
      p.className = 'dica';
      p.textContent =
        'Seus amigos entram no seu mundo e todo mundo joga junto, cada um no seu aparelho.';
      const passos = document.createElement('ol');
      passos.className = 'passos';
      for (const t of [
        'Toque em “Abrir para amigos”: o mundo vai para a nuvem e ganha uma bandeirinha.',
        'Os amigos tocam em “Brincar junto” na tela de início e acham a bandeirinha.',
        'Eles batem na porta, e você toca no verde para abrir. Pronto!',
      ]) {
        const li = document.createElement('li');
        li.textContent = t;
        passos.appendChild(li);
      }
      const erro = document.createElement('div');
      erro.className = 'erro';
      erro.setAttribute('role', 'alert');
      const acoes = document.createElement('div');
      acoes.className = 'acoes';
      const abrir = botao(
        'Abrir para amigos',
        async () => {
          abrir.disabled = true;
          abrir.textContent = 'Levando o mundo para a nuvem…';
          try {
            await op.abrirParaAmigos?.();
          } catch (e) {
            // desistiu no diálogo do apelido: só volta o botão
            const msg = e instanceof Error ? e.message : String(e);
            erro.textContent = msg === 'cancelado' ? '' : msg;
            abrir.disabled = false;
            abrir.textContent = 'Abrir para amigos';
          }
        },
        'data-abrir-para-amigos',
        'btn primario',
      );
      acoes.appendChild(abrir);
      m.corpo.append(p, passos, erro, acoes);
      return;
    }
    const quem = document.createElement('p');
    quem.className = 'dica';
    quem.textContent = 'No mundo agora:';
    const lista = document.createElement('ul');
    lista.className = 'lista';
    lista.setAttribute('data-lista-jogadores', '');
    const souDono = sala.dono === eu;
    for (const j of jogadores) {
      const li = document.createElement('li');
      li.setAttribute('data-jogador', j.id);
      if (vistos.size && !vistos.has(j.id)) li.classList.add('chegou');
      const n = document.createElement('span');
      n.className = 'nome';
      n.textContent = j.id === eu ? `${j.apelido} (você)` : j.apelido;
      li.appendChild(n);
      if (j.id === sala.dono) {
        const t = document.createElement('span');
        t.className = 'tag';
        t.textContent = 'dono';
        li.appendChild(t);
      } else if (souDono && op.dono) {
        const b = botao(
          'Pedir para sair',
          async () => {
            const ok = await perguntar({
              titulo: 'Pedir para sair',
              texto: `Pedir para ${j.apelido} sair do mundo? Quem sair não volta mais a este mundo.`,
              confirmar: 'Pedir para sair',
              perigo: true,
            });
            if (ok === true) op.dono!.expulsar(j.id);
          },
          'data-expulsar',
        );
        b.setAttribute('aria-label', `Pedir para ${j.apelido} sair`);
        li.appendChild(b);
      }
      lista.appendChild(li);
    }
    for (const j of jogadores) vistos.add(j.id);
    m.corpo.append(quem, lista);
    if (jogadores.length <= 1) {
      const esp = document.createElement('div');
      esp.className = 'esperando';
      esp.setAttribute('data-esperando', '');
      const bol = document.createElement('i');
      esp.append(bol, 'Esperando os amigos…');
      m.corpo.append(esp);
    }
    if (modoConvite) {
      const comecar = botao(
        'Começar a jogar',
        () => {
          m.fechar();
          op.aoComecar?.();
        },
        'data-comecar-a-jogar',
        'btn primario comecar',
      );
      m.corpo.append(comecar);
    }
    if (souDono && op.dono) {
      const d = op.dono;
      const chave = (rot: string, marcado: boolean, f: (v: boolean) => void, attr: string) => {
        const l = document.createElement('label');
        l.className = 'chave';
        const c = document.createElement('input');
        c.type = 'checkbox';
        c.checked = marcado;
        c.setAttribute(attr, '');
        c.addEventListener('change', () => f(c.checked));
        l.append(c, rot);
        return l;
      };
      const t = document.createElement('p');
      t.className = 'dica';
      t.textContent = 'Você é o dono deste mundo:';
      m.corpo.append(
        t,
        chave(
          'Visitantes podem construir',
          sala.constroem,
          (v) => d.construir(v),
          'data-constroem',
        ),
        chave('Fechar para novas visitas', sala.fechado, (v) => d.fechar(v), 'data-fechado'),
        botao(
          'Parar de jogar com amigos',
          async () => {
            const ok = await perguntar({
              titulo: 'Parar de jogar com amigos',
              texto:
                'O mundo volta inteiro para este aparelho, com tudo o que os amigos construíram. O código deixa de valer e quem estiver no mundo recebe um aviso.',
              confirmar: 'Trazer o mundo de volta',
              perigo: true,
            });
            if (ok === true) d.devolver();
          },
          'data-devolver-mundo',
          'btn devolver',
        ),
      );
    }
  }

  return {
    abrir() {
      modoConvite = false;
      desenhar();
      m.abrir();
    },
    /** O convite de quem acabou de criar o mundo (com "Começar a jogar"). */
    abrirConvite() {
      modoConvite = true;
      desenhar();
      m.abrir();
      requestAnimationFrame(() =>
        m.corpo.querySelector<HTMLButtonElement>('[data-comecar-a-jogar]')?.focus(),
      );
    },
    fechar: () => m.fechar(),
    get aberto() {
      return m.aberto;
    },
    definirSala(s: EstadoSalaRecebido, voce: string) {
      // só redesenha se algo mudou (redesenhar tira o foco e corta o "Copiado!")
      const igual = JSON.stringify(s) === JSON.stringify(sala) && voce === eu;
      sala = s;
      eu = voce;
      if (m.aberto && !igual) desenhar();
    },
    definirJogadores(lista: JogadorNaLista[]) {
      const igual = JSON.stringify(lista) === JSON.stringify(jogadores);
      jogadores = lista;
      if (m.aberto && !igual) desenharMantendoFoco();
    },
  };
}

/** Aviso discreto de conexão: "Reconectando…" com o mundo ainda visível atrás. */
export function criarAvisoConexao(raiz: HTMLElement) {
  const el = document.createElement('div');
  el.className = 'aviso-conexao';
  el.hidden = true;
  el.setAttribute('role', 'status');
  el.setAttribute('data-aviso-conexao', '');
  const b = document.createElement('span');
  b.className = 'bolinha';
  const t = document.createElement('span');
  el.append(b, t);
  raiz.appendChild(el);
  return {
    mostrar(e: EstadoConexao) {
      if (e === 'reconectando') {
        t.textContent = 'A internet caiu. Reconectando…';
        el.hidden = false;
      } else el.hidden = true;
    },
  };
}

/** Botão fixo de amigos: quantos estão no mundo e o mesmo cartão do convite. */
export function criarBotaoAmigos(raiz: HTMLElement, aoClicar: () => void) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'botao-amigos';
  b.setAttribute('data-botao-amigos', '');
  // dois bonequinhos com um "+" (convidar): linguagem sem palavras
  b.innerHTML =
    '<svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="9" cy="8" r="4" fill="#7cc6ff"/><path d="M2.5 21c0-4 3-6.5 6.5-6.5s6.5 2.5 6.5 6.5z" fill="#7cc6ff"/><circle cx="16.5" cy="9" r="3.4" fill="#ffb347"/><path d="M11.5 21c.4-3.4 2.6-5.4 5-5.4 2.6 0 4.7 2 5 5.4z" fill="#ffb347"/><circle cx="21" cy="5" r="4" fill="#4caa3a"/><path d="M21 3v4M19 5h4" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>';
  const selo = document.createElement('span');
  selo.className = 'selo';
  selo.hidden = true;
  b.appendChild(selo);
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    aoClicar();
  });
  raiz.appendChild(b);
  const definir = (n: number) => {
    selo.hidden = n <= 1;
    selo.textContent = String(n);
    b.setAttribute('data-quantos', String(n));
    b.setAttribute(
      'aria-label',
      n <= 1 ? 'Convidar amigos' : `${n} pessoas no mundo: ver e convidar amigos`,
    );
  };
  definir(1);
  return { definir };
}

/**
 * Spec 041: no mundo do aparelho, o botão só de ícone (a porta aberta) que leva o mundo para a
 * nuvem num toque, sem pedir nome. No mesmo lugar do botão de amigos dos mundos da nuvem.
 */
export function criarBotaoPorta(raiz: HTMLElement, aoTocar: () => Promise<void>) {
  estiloBrincar();
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'botao-amigos botao-porta';
  b.setAttribute('data-botao-porta', '');
  b.setAttribute('aria-label', 'Abrir para os amigos');
  b.innerHTML = ICONE_PORTA_ABERTA;
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    if (b.disabled) return;
    b.disabled = true;
    b.classList.add('levando');
    tocarSomInterface('dimDom');
    aoTocar().catch(() => {
      // sem internet ou o servidor sem resposta: a porta volta, para tentar de novo
      b.disabled = false;
      b.classList.remove('levando');
    });
  });
  raiz.appendChild(b);
  return b;
}
