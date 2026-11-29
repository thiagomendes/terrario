import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CREDITOS_SONS } from '../../src/audio/creditosSons';

const RAIZ = join(__dirname, '../..');
const ler = (arq: string) => readFileSync(join(RAIZ, arq), 'utf8');

/**
 * Spec 028 (T03): o nome é Kubitoy, e nada de "Terrário" que o jogador veja. O `index.html` e o
 * manifesto, sem distinguir maiúscula nem acento. No `index.html` contam o que aparece e as
 * metatags: os scripts e os comentários ficam de fora, porque os ganchos da vigia
 * (`__terrarioCarregando`, `__terrarioSair`) são nomes internos, como as chaves `terrario:`.
 */
const TERRARIO = /terr[aá]rio/i;
const html = ler('index.html');
const manifesto = ler('public/manifest.webmanifest');
const visivel = html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<!--[\s\S]*?-->/g, '');

describe('o nome Kubitoy (spec 028)', () => {
  it('nada de Terrário no index.html (o que aparece e as metatags) nem no manifesto', () => {
    expect(visivel.match(TERRARIO)?.[0] ?? null).toBeNull();
    expect(manifesto.match(TERRARIO)?.[0] ?? null).toBeNull();
  });

  it('o título, as metatags e o nome do atalho dizem Kubitoy', () => {
    expect(html).toContain('<title>Kubitoy</title>');
    expect(html).toContain('<meta property="og:title" content="Kubitoy" />');
    expect(html).toContain('<meta name="apple-mobile-web-app-title" content="Kubitoy" />');
  });

  it('og:image e og:url absolutos em https://kubitoy.com', () => {
    const og = (p: string) => html.match(new RegExp(`<meta property="${p}" content="([^"]+)"`))?.[1];
    expect(og('og:image')).toBe('https://kubitoy.com/compartilhar.jpg');
    expect(og('og:url')).toBe('https://kubitoy.com/');
  });

  it('o manifesto: id "/", o nome e os ícones any (192 e 512) e o maskable à parte', () => {
    const m = JSON.parse(manifesto) as {
      id: string;
      name: string;
      short_name: string;
      icons: { src: string; sizes: string; purpose: string }[];
    };
    expect(m.id).toBe('/');
    expect(m.name).toBe('Kubitoy');
    expect(m.short_name).toBe('Kubitoy');
    const de = (purpose: string) => m.icons.filter((i) => i.purpose === purpose).map((i) => i.sizes).sort();
    expect(de('any')).toEqual(['192x192', '512x512']);
    expect(de('maskable')).toEqual(['512x512']);
    // (cada ícone com um propósito só: "any maskable" junto recorta o ícone de uso comum)
    for (const i of m.icons) expect(i.purpose.split(/\s+/)).toHaveLength(1);
  });

  it('os créditos trazem a Baloo 2 com a licença OFL, e a licença vai junto com o jogo', () => {
    const texto = CREDITOS_SONS.map((g) => g.texto).join(' ');
    expect(texto).toContain('Baloo 2');
    expect(texto).toContain('Open Font License');
    expect(texto).toContain('fontes/baloo2-OFL.txt');
    expect(ler('public/fontes/baloo2-OFL.txt')).toContain('SIL Open Font License, Version 1.1');
  });

  it('a resposta 404 do servidor diz Kubitoy', () => {
    const fonte = ler('servidor/src/index.ts');
    expect(fonte).toContain("'Kubitoy: nada aqui.'");
    expect(fonte).not.toContain('Terrário: nada aqui');
  });
});
