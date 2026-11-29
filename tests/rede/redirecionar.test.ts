import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { ENDERECO_NOVO, ENDERECOS_ANTIGOS } from '../../src/rede/enderecos';

/**
 * Spec 028 (T05, "big bang"): o primeiro script do `index.html` leva os endereços antigos ao
 * `https://kubitoy.com` com o mesmo caminho, a consulta e o fragmento. Aqui roda o script de
 * verdade (tirado do arquivo) com uma janela de mentira, e a lista dele tem de ser a de
 * `src/rede/enderecos.ts`.
 */
const HTML = readFileSync(join(__dirname, '../../index.html'), 'utf8');
const scripts = [...HTML.matchAll(/<script>([\s\S]*?)<\/script>/g)];
const doRedirecionar = scripts.find((m) => m[1].includes('kubitoy.com'));

/** A janela da última volta (para ver a marca `__kubitoyIndo`). */
let ultima: Record<string, unknown> = {};

function rodar(href: string, extra: Record<string, unknown> = {}): string[] {
  const u = new URL(href);
  const idas: string[] = [];
  const janela: Record<string, unknown> = {
    location: {
      origin: u.origin,
      pathname: u.pathname,
      search: u.search,
      hash: u.hash,
      replace: (destino: string) => idas.push(destino),
    },
    ...extra,
  };
  runInNewContext(doRedirecionar![1], { window: janela, Array });
  ultima = janela;
  return idas;
}

describe('o redirecionamento dos endereços antigos (index.html)', () => {
  it('é o primeiro script da página, antes de qualquer outro script, folha ou ícone', () => {
    expect(doRedirecionar, 'o script do redirecionamento no index.html').toBeDefined();
    const pos = doRedirecionar!.index!;
    const head = HTML.slice(0, HTML.indexOf('</head>'));
    expect(pos).toBeLessThan(HTML.indexOf('</head>'));
    const antes = head.slice(0, pos);
    expect(antes).not.toMatch(/<script|<link|<style/);
  });

  it('a lista do script é a de src/rede/enderecos.ts', () => {
    const codigo = doRedirecionar![1];
    const lista = /var antigos = (\[[^\]]*\]);/.exec(codigo);
    const novo = /var novo = '([^']+)';/.exec(codigo);
    expect(lista && JSON.parse(lista[1].replace(/'/g, '"'))).toEqual([...ENDERECOS_ANTIGOS]);
    expect(novo?.[1]).toBe(ENDERECO_NOVO);
  });

  it('cada endereço antigo vai ao kubitoy.com com o caminho, a consulta e o fragmento', () => {
    for (const antigo of ENDERECOS_ANTIGOS) {
      expect(rodar(`${antigo}/`)).toEqual(['https://kubitoy.com/']);
      expect(rodar(`${antigo}/?sala=AB12&mundo=x#y`)).toEqual(['https://kubitoy.com/?sala=AB12&mundo=x#y']);
      expect(rodar(`${antigo}/index.html?mundo=abc`)).toEqual(['https://kubitoy.com/index.html?mundo=abc']);
    }
  });

  it('indo, marca __kubitoyIndo (o jogo antigo não arranca e a vigia não recarrega); ficando, não', () => {
    rodar('https://terrario.tmdevlab.com/?sala=AB12');
    expect(ultima.__kubitoyIndo).toBe(true);
    rodar('https://kubitoy.com/?sala=AB12');
    expect(ultima.__kubitoyIndo).toBeUndefined();
    rodar('https://terrario.tmdevlab.com/', { __kubitoyFicar: true });
    expect(ultima.__kubitoyIndo).toBeUndefined();
  });

  it('o jogo e a vigia respeitam a marca', () => {
    const main = readFileSync(join(__dirname, '../../src/main.ts'), 'utf8');
    expect(main).toMatch(/__kubitoyIndo\?: boolean \}\)\.__kubitoyIndo === true;\nconst app = indo \? null :/);
    const vigia = scripts.find((m) => m[1].includes('terrario:vigia'));
    expect(vigia?.[1]).toContain('if (feito || window.__kubitoyIndo) return;');
  });

  it('o novo, o www, a própria máquina e endereços parecidos ficam onde estão', () => {
    for (const href of [
      'https://kubitoy.com/?sala=AB12',
      'https://www.kubitoy.com/',
      'http://127.0.0.1:4173/',
      'http://localhost:5174/',
      'http://terrario.tmdevlab.com/',
      'https://terrario.tmdevlab.com.evil.example/',
      'https://x.terrario.tmdevlab.com/',
    ])
      expect(rodar(href), href).toEqual([]);
  });

  it('o e2e desliga com window.__kubitoyFicar', () => {
    expect(rodar('https://terrario.tmdevlab.com/', { __kubitoyFicar: true })).toEqual([]);
  });

  it('o e2e liga uma origem de teste só na própria máquina, e nunca em laço', () => {
    const teste = { antigos: ['http://127.0.0.1:4173', 'https://evil.example'], novo: 'http://localhost:4174' };
    expect(rodar('http://127.0.0.1:4173/?sala=Z#k', { __kubitoyEnderecos: teste })).toEqual([
      'http://localhost:4174/?sala=Z#k',
    ]);
    // a origem de fora da máquina na lista de teste não vale
    expect(rodar('https://evil.example/', { __kubitoyEnderecos: teste })).toEqual([]);
    // no ar, a lista de teste não muda o destino
    expect(rodar('https://terrario.tmdevlab.com/', { __kubitoyEnderecos: teste })).toEqual([
      'https://kubitoy.com/',
    ]);
    // novo de fora da máquina é ignorado
    expect(
      rodar('http://127.0.0.1:4173/', {
        __kubitoyEnderecos: { antigos: ['http://127.0.0.1:4173'], novo: 'https://evil.example' },
      }),
    ).toEqual(['https://kubitoy.com/']);
    // o antigo de teste igual ao novo não vira laço
    expect(
      rodar('http://localhost:4174/', {
        __kubitoyEnderecos: { antigos: ['http://localhost:4174'], novo: 'http://localhost:4174' },
      }),
    ).toEqual([]);
    expect(rodar('http://127.0.0.1:4173/', { __kubitoyEnderecos: 'lixo' })).toEqual([]);
  });
});
