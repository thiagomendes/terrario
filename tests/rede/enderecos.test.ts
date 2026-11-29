import { afterEach, describe, expect, it } from 'vitest';
import {
  ENDERECO_NOVO,
  ENDERECOS,
  ENDERECOS_ANTIGOS,
  ehEnderecoAntigo,
  enderecosComTeste,
  enderecosDaPagina,
  origemDoConvite,
} from '../../src/rede/enderecos';
import { linkDoMundo } from '../../src/ui/amigos';

/** Spec 028 (T05): os endereços do jogo num lugar só, e o convite que leva ao endereço certo. */
describe('os endereços do jogo', () => {
  it('o novo é o kubitoy.com; os antigos são o domínio do Terrário e o da Azure', () => {
    expect(ENDERECO_NOVO).toBe('https://kubitoy.com');
    expect(ENDERECOS_ANTIGOS).toEqual([
      'https://terrario.tmdevlab.com',
      'https://yellow-field-0d32c420f.5.azurestaticapps.net',
    ]);
  });

  it('antigo é a origem exata (com caminho ou não); o resto não', () => {
    expect(ehEnderecoAntigo('https://terrario.tmdevlab.com')).toBe(true);
    expect(ehEnderecoAntigo('https://terrario.tmdevlab.com/?sala=ABCD#x')).toBe(true);
    expect(ehEnderecoAntigo('https://yellow-field-0d32c420f.5.azurestaticapps.net/')).toBe(true);
    for (const o of [
      'https://kubitoy.com',
      'http://terrario.tmdevlab.com',
      'https://terrario.tmdevlab.com.evil.example',
      'https://x.terrario.tmdevlab.com',
      'http://localhost:4173',
      'lixo',
      '',
    ])
      expect(ehEnderecoAntigo(o), o).toBe(false);
  });

  it('o convite: num antigo, leva ao novo; no novo e na própria máquina, fica onde está', () => {
    expect(origemDoConvite('https://terrario.tmdevlab.com')).toBe(ENDERECO_NOVO);
    expect(origemDoConvite('https://yellow-field-0d32c420f.5.azurestaticapps.net')).toBe(ENDERECO_NOVO);
    expect(origemDoConvite('https://kubitoy.com')).toBe('https://kubitoy.com');
    expect(origemDoConvite('http://127.0.0.1:4173')).toBe('http://127.0.0.1:4173');
    expect(origemDoConvite('http://localhost:5174/')).toBe('http://localhost:5174');
  });

  it('a origem de teste só liga numa página da própria máquina, e só com origens dela', () => {
    const teste = { antigos: ['http://127.0.0.1:4173', 'https://evil.example'], novo: 'http://localhost:4174' };
    const local = enderecosComTeste('http://localhost:4174', teste);
    expect(local.novo).toBe('http://localhost:4174');
    expect(local.antigos).toEqual([...ENDERECOS_ANTIGOS, 'http://127.0.0.1:4173']);
    expect(origemDoConvite('http://127.0.0.1:4173', local)).toBe('http://localhost:4174');
    // no ar, o que a página puser não muda nada
    expect(enderecosComTeste('https://kubitoy.com', teste)).toBe(ENDERECOS);
    expect(enderecosComTeste('https://terrario.tmdevlab.com', teste)).toBe(ENDERECOS);
    // novo de fora da máquina é ignorado
    expect(enderecosComTeste('http://127.0.0.1:4173', { novo: 'https://evil.example' }).novo).toBe(
      ENDERECO_NOVO,
    );
    expect(enderecosComTeste('http://127.0.0.1:4173', 'lixo')).toBe(ENDERECOS);
  });

  describe('na página', () => {
    const g = globalThis as { location?: unknown; __kubitoyEnderecos?: unknown };
    afterEach(() => {
      delete g.location;
      delete g.__kubitoyEnderecos;
    });

    it('fora do navegador, a lista de sempre', () => {
      expect(enderecosDaPagina()).toBe(ENDERECOS);
    });

    it('lê a origem de teste posta antes do jogo', () => {
      g.location = { origin: 'http://127.0.0.1:4173' };
      g.__kubitoyEnderecos = { antigos: ['http://127.0.0.1:4173'], novo: 'http://localhost:4174' };
      expect(enderecosDaPagina().novo).toBe('http://localhost:4174');
      expect(linkDoMundo('ABCD', 'http://127.0.0.1:4173/?mundo=x#y')).toBe(
        'http://localhost:4174/?sala=ABCD',
      );
    });
  });

  it('o link do convite: no antigo vai ao kubitoy.com, sem a consulta nem o fragmento de antes', () => {
    expect(linkDoMundo('ABCD', 'https://terrario.tmdevlab.com/?mundo=1#mudanca-x')).toBe(
      'https://kubitoy.com/?sala=ABCD',
    );
    expect(linkDoMundo('ABCD', 'https://kubitoy.com/?sala=ZZZZ')).toBe('https://kubitoy.com/?sala=ABCD');
    expect(linkDoMundo('AB CD', 'http://localhost:4173/')).toBe('http://localhost:4173/?sala=AB+CD');
  });

  it('um caminho que começa com "//" continua caminho e nunca troca de máquina', () => {
    for (const href of [
      'https://kubitoy.com//outro.site/x',
      'https://terrario.tmdevlab.com//outro.site/',
      'http://localhost:4173//outro.site/a?b=1#c',
    ]) {
      const u = new URL(linkDoMundo('ABCD', href));
      expect(u.hostname, href).not.toBe('outro.site');
      expect(u.searchParams.get('sala')).toBe('ABCD');
    }
    expect(linkDoMundo('ABCD', 'https://terrario.tmdevlab.com//outro.site/')).toBe(
      'https://kubitoy.com//outro.site/?sala=ABCD',
    );
  });
});
