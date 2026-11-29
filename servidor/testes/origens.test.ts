import { describe, expect, it } from 'vitest';
import { lerOrigens, origemPermitida } from '../src/origens';

/**
 * Spec 028 (T05): quem pode abrir o WebSocket e pedir a prévia, lido de `TERRARIO_ORIGENS` como o
 * servidor no ar lê. O e2e passa sempre pela própria máquina, então só este teste pega uma origem
 * faltando na lista de produção.
 */
describe('as origens do servidor (TERRARIO_ORIGENS)', () => {
  const env = {
    TERRARIO_ORIGENS:
      ' https://kubitoy.com, https://terrario.tmdevlab.com ,,https://yellow-field-0d32c420f.5.azurestaticapps.net ',
  };

  it('lê a lista da variável, sem espaços nem itens vazios', () => {
    expect(lerOrigens(env)).toEqual([
      'https://kubitoy.com',
      'https://terrario.tmdevlab.com',
      'https://yellow-field-0d32c420f.5.azurestaticapps.net',
    ]);
    expect(lerOrigens({})).toEqual([]);
  });

  it('aceita o endereço novo e os antigos da lista', () => {
    const lista = lerOrigens(env);
    expect(origemPermitida('https://kubitoy.com', lista)).toBe(true);
    expect(origemPermitida('https://terrario.tmdevlab.com', lista)).toBe(true);
    expect(origemPermitida('https://yellow-field-0d32c420f.5.azurestaticapps.net', lista)).toBe(true);
  });

  it('recusa o que não está na lista: o www, o http, outra porta, outro site e sem origem', () => {
    const lista = lerOrigens(env);
    for (const o of [
      'https://www.kubitoy.com',
      'http://kubitoy.com',
      'https://kubitoy.com:8443',
      'https://kubitoy.com.br',
      'https://kubitoy.com.evil.example',
      'null',
      '',
      undefined,
    ])
      expect(origemPermitida(o, lista), String(o)).toBe(false);
    // sem a variável, no ar ninguém entra (a própria máquina continua valendo)
    expect(origemPermitida('https://kubitoy.com', lerOrigens({}))).toBe(false);
  });

  it('a própria máquina vale sempre (desenvolvimento e testes), com ou sem porta', () => {
    for (const o of ['http://localhost:4173', 'http://127.0.0.1', 'https://localhost:8080'])
      expect(origemPermitida(o, []), o).toBe(true);
    expect(origemPermitida('http://localhost.evil.example', [])).toBe(false);
    expect(origemPermitida('http://127.0.0.1.evil.example:80', [])).toBe(false);
  });
});
